import crypto from 'crypto';
import { Squad } from '../models/Squad.js';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCode(length = 6) {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CHARS[bytes[i] % CHARS.length];
  }
  return `HISAAB-${code}`;
}

export async function generateUniqueInviteCode(session = null) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = randomCode(6);
    const query = Squad.exists({ inviteCode: candidate });
    if (session) query.session(session);
    const exists = await query;
    if (!exists) return candidate;
  }
  throw new Error('Failed to generate a unique invitation code');
}
