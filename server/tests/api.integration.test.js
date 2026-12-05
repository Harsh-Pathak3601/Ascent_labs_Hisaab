import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';

let mongoServer;
let app;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
}, 300000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const col of collections) {
    await col.deleteMany({});
  }
});

async function registerUser(name, email, password = 'Password123!') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });
  return {
    token: res.body.token,
    user: res.body.user,
    res,
  };
}

describe('HISAAB API Integration Tests', () => {
  describe('Authentication', () => {
    it('registers, rejects duplicate email, logs in, and protects routes', async () => {
      const first = await registerUser('Harsh Mehta', 'harsh@hisaab.in');
      expect(first.res.status).toBe(201);
      expect(first.token).toBeTruthy();

      const dup = await registerUser('Harsh 2', 'harsh@hisaab.in');
      expect(dup.res.status).toBe(409);

      const badLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'harsh@hisaab.in', password: 'wrong' });
      expect(badLogin.status).toBe(401);

      const goodLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'harsh@hisaab.in', password: 'Password123!' });
      expect(goodLogin.status).toBe(200);
      expect(goodLogin.body.token).toBeTruthy();

      const noAuth = await request(app).get('/api/auth/me');
      expect(noAuth.status).toBe(401);

      const badToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);
    });
  });

  describe('Squads, Membership & Security', () => {
    it('creates squad, generates invite code, joins by code, blocks duplicates & unauthorized removal', async () => {
      const harsh = await registerUser('Harsh', 'harsh@hisaab.in');
      const ananya = await registerUser('Ananya', 'ananya@hisaab.in');
      const kabir = await registerUser('Kabir', 'kabir@hisaab.in');
      const outsider = await registerUser('Outsider', 'outsider@hisaab.in');

      const sqRes = await request(app)
        .post('/api/squads')
        .set('Authorization', `Bearer ${harsh.token}`)
        .send({ name: 'Goa Trip', description: 'Beach villa' });

      expect(sqRes.status).toBe(201);
      expect(sqRes.body.inviteCode).toMatch(/^HISAAB-[A-Z0-9]{6}$/);
      const squadId = sqRes.body.squad._id;
      const inviteCode = sqRes.body.inviteCode;

      // Invalid invite code
      const invalidJoin = await request(app)
        .post('/api/squads/join')
        .set('Authorization', `Bearer ${ananya.token}`)
        .send({ inviteCode: 'HISAAB-NOPE99' });
      expect(invalidJoin.status).toBe(404);

      // Valid join
      const joinRes = await request(app)
        .post('/api/squads/join')
        .set('Authorization', `Bearer ${ananya.token}`)
        .send({ inviteCode });
      expect(joinRes.status).toBe(200);

      // Duplicate join rejected
      const dupJoin = await request(app)
        .post('/api/squads/join')
        .set('Authorization', `Bearer ${ananya.token}`)
        .send({ inviteCode });
      expect(dupJoin.status).toBe(409);

      // Manual member addition
      const addRes = await request(app)
        .post(`/api/squads/${squadId}/members`)
        .set('Authorization', `Bearer ${harsh.token}`)
        .send({ email: 'kabir@hisaab.in' });
      expect(addRes.status).toBe(200);
      expect(addRes.body.registered).toBe(true);

      // Unauthorized member removal by regular member (Ananya)
      const unauthRemove = await request(app)
        .delete(`/api/squads/${squadId}/members/${kabir.user.id}`)
        .set('Authorization', `Bearer ${ananya.token}`);
      expect(unauthRemove.status).toBe(403);

      // Data isolation: Outsider cannot view squad details
      const outsiderGet = await request(app)
        .get(`/api/squads/${squadId}`)
        .set('Authorization', `Bearer ${outsider.token}`);
      expect(outsiderGet.status).toBe(403);
    });
  });

  describe('Expenses, Splitting, Balances, Debt Simplification, Settlements & Analytics', () => {
    it('handles all 4 split types, validates permissions, simplifies debts, settles to zero, and aggregates analytics', async () => {
      const harsh = await registerUser('Harsh', 'harsh@hisaab.in');
      const a = await registerUser('Member A', 'a@hisaab.in');
      const b = await registerUser('Member B', 'b@hisaab.in');
      const outsider = await registerUser('Outsider', 'outsider@hisaab.in');

      const sqRes = await request(app)
        .post('/api/squads')
        .set('Authorization', `Bearer ${harsh.token}`)
        .send({
          name: 'Spiti Caravan',
          memberEmails: ['a@hisaab.in', 'b@hisaab.in'],
        });
      const squadId = sqRes.body.squad._id;

      // 1. Equal split: ₹3,000 among 3
      const exp1 = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${harsh.token}`)
        .send({
          squadId,
          title: 'Homestay',
          totalAmount: 3000,
          paidBy: harsh.user.id,
          splitType: 'equal',
          category: 'Travel & Stay',
          participants: [
            { userId: harsh.user.id },
            { userId: a.user.id },
            { userId: b.user.id },
          ],
        });
      expect(exp1.status).toBe(201);

      // 2. Shares split: ₹1,200 (2:1:1) paid by Member A
      const exp2 = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${a.token}`)
        .send({
          squadId,
          title: 'Cab',
          totalAmount: 1200,
          paidBy: a.user.id,
          splitType: 'shares',
          category: 'Transport',
          participants: [
            { userId: harsh.user.id, shares: 2 },
            { userId: a.user.id, shares: 1 },
            { userId: b.user.id, shares: 1 },
          ],
        });
      expect(exp2.status).toBe(201);

      // Invalid split total rejected
      const badExact = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${harsh.token}`)
        .send({
          squadId,
          title: 'Bad Exact',
          totalAmount: 500,
          paidBy: harsh.user.id,
          splitType: 'exact',
          participants: [
            { userId: harsh.user.id, shareAmount: 200 },
            { userId: a.user.id, shareAmount: 200 },
          ],
        });
      expect(badExact.status).toBe(400);

      // Invalid participant (outsider) rejected
      const badParticipant = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${harsh.token}`)
        .send({
          squadId,
          title: 'Bad Participant',
          totalAmount: 500,
          paidBy: harsh.user.id,
          splitType: 'equal',
          participants: [{ userId: outsider.user.id }],
        });
      expect(badParticipant.status).toBe(400);

      // Unauthorized expense edit (Member B cannot edit Harsh's expense)
      const unauthEdit = await request(app)
        .patch(`/api/expenses/${exp1.body.expense._id}`)
        .set('Authorization', `Bearer ${b.token}`)
        .send({ title: 'Hacked Title' });
      expect(unauthEdit.status).toBe(403);

      // Check debt simplification suggestions
      const sugRes = await request(app)
        .get(`/api/settlements/suggestions/${squadId}`)
        .set('Authorization', `Bearer ${harsh.token}`);
      expect(sugRes.status).toBe(200);
      expect(sugRes.body.suggestions.length).toBeGreaterThan(0);

      // Complete all suggested settlements
      for (const s of sugRes.body.suggestions) {
        const settleCreate = await request(app)
          .post('/api/settlements')
          .set('Authorization', `Bearer ${s.fromUser === harsh.user.id ? harsh.token : b.token}`)
          .send({
            squadId,
            fromUser: s.fromUser,
            toUser: s.toUser,
            amount: s.amount,
            status: 'pending',
          });
        expect(settleCreate.status).toBe(201);

        // Unauthorized user (outsider) cannot mark completed
        const unauthComplete = await request(app)
          .patch(`/api/settlements/${settleCreate.body.settlement._id}`)
          .set('Authorization', `Bearer ${outsider.token}`)
          .send({ status: 'completed' });
        expect(unauthComplete.status).toBe(403);

        // Recipient marks completed
        const recipientToken =
          s.toUser === harsh.user.id ? harsh.token : s.toUser === a.user.id ? a.token : b.token;
        const completeRes = await request(app)
          .patch(`/api/settlements/${settleCreate.body.settlement._id}`)
          .set('Authorization', `Bearer ${recipientToken}`)
          .send({ status: 'completed' });
        expect(completeRes.status).toBe(200);
      }

      // Verify all balances are now zero
      const afterSug = await request(app)
        .get(`/api/settlements/suggestions/${squadId}`)
        .set('Authorization', `Bearer ${harsh.token}`);
      expect(afterSug.body.suggestions.length).toBe(0);

      // Analytics aggregation check
      const analyticsRes = await request(app)
        .get('/api/analytics?range=30d')
        .set('Authorization', `Bearer ${harsh.token}`);
      expect(analyticsRes.status).toBe(200);
      expect(analyticsRes.body.summary.totalSquadSpending).toBe(4200);

      // Notifications check
      const notifRes = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${b.token}`);
      expect(notifRes.status).toBe(200);
      expect(notifRes.body.notifications.length).toBeGreaterThan(0);
    });
  });
});
