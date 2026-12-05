import { describe, expect, it } from 'vitest';
import { computeSplits } from '../src/services/splitEngine.js';
import { calculateBalancesFromRecords } from '../src/services/balanceService.js';
import { simplifyDebts } from '../src/services/debtSimplifier.js';
import { toPaise } from '../src/utils/money.js';
import { createApp } from '../src/app.js';

describe('Financial Engine & Debt Simplification', () => {
  it('Equal split distributes remainder paise accurately', () => {
    const splits = computeSplits({
      totalAmount: 100,
      splitType: 'equal',
      participants: [{ userId: 'u1' }, { userId: 'u2' }, { userId: 'u3' }],
    });

    expect(splits[0].shareAmount).toBe(33.34);
    expect(splits[1].shareAmount).toBe(33.33);
    expect(splits[2].shareAmount).toBe(33.33);

    const sumPaise = splits.reduce((acc, s) => acc + toPaise(s.shareAmount), 0);
    expect(sumPaise).toBe(10000);
  });

  it('Exact split validates sum equals totalAmount', () => {
    const valid = computeSplits({
      totalAmount: 1500,
      splitType: 'exact',
      participants: [
        { userId: 'u1', shareAmount: 1000 },
        { userId: 'u2', shareAmount: 500 },
      ],
    });
    expect(valid).toHaveLength(2);

    expect(() =>
      computeSplits({
        totalAmount: 1500,
        splitType: 'exact',
        participants: [
          { userId: 'u1', shareAmount: 900 },
          { userId: 'u2', shareAmount: 500 },
        ],
      })
    ).toThrow(/must equal totalAmount/);
  });

  it('Percentage split validates 100% and handles rounding', () => {
    const splits = computeSplits({
      totalAmount: 1000,
      splitType: 'percentage',
      participants: [
        { userId: 'u1', percentage: 33.33 },
        { userId: 'u2', percentage: 33.33 },
        { userId: 'u3', percentage: 33.34 },
      ],
    });

    const sumPaise = splits.reduce((acc, s) => acc + toPaise(s.shareAmount), 0);
    expect(sumPaise).toBe(100000);

    expect(() =>
      computeSplits({
        totalAmount: 1000,
        splitType: 'percentage',
        participants: [
          { userId: 'u1', percentage: 50 },
          { userId: 'u2', percentage: 40 },
        ],
      })
    ).toThrow(/must sum to 100%/);
  });

  it('Shares-based split computes ₹1,200 across 2:1:1 shares', () => {
    const splits = computeSplits({
      totalAmount: 1200,
      splitType: 'shares',
      participants: [
        { userId: 'harsh', shares: 2 },
        { userId: 'a', shares: 1 },
        { userId: 'b', shares: 1 },
      ],
    });

    expect(splits.map((s) => s.shareAmount)).toEqual([600, 300, 300]);
  });

  it('Balance calculation and debt simplification zero out circular debts', () => {
    const expenses = [
      {
        paidBy: 'a',
        totalAmount: 500,
        participants: [{ userId: 'harsh', shareAmount: 500 }],
      },
      {
        paidBy: 'b',
        totalAmount: 300,
        participants: [{ userId: 'a', shareAmount: 300 }],
      },
      {
        paidBy: 'harsh',
        totalAmount: 200,
        participants: [{ userId: 'b', shareAmount: 200 }],
      },
    ];

    const balances = calculateBalancesFromRecords({
      memberIds: ['harsh', 'a', 'b'],
      expenses,
      settlements: [
        { fromUser: 'harsh', toUser: 'a', amount: 100, status: 'pending' },
      ],
    });

    expect(balances.harsh.netBalance).toBe(-300);
    expect(balances.a.netBalance).toBe(200);
    expect(balances.b.netBalance).toBe(100);

    const suggestions = simplifyDebts(balances);
    expect(suggestions).toHaveLength(2);

    const simulated = {
      harsh: balances.harsh.netPaise,
      a: balances.a.netPaise,
      b: balances.b.netPaise,
    };

    for (const s of suggestions) {
      expect(s.fromUser).not.toBe(s.toUser);
      expect(s.amountPaise).toBeGreaterThan(0);
      simulated[s.fromUser] += s.amountPaise;
      simulated[s.toUser] -= s.amountPaise;
    }

    expect(simulated.harsh).toBe(0);
    expect(simulated.a).toBe(0);
    expect(simulated.b).toBe(0);
  });

  it('Express app initializes cleanly with all routes', () => {
    const app = createApp();
    expect(app).toBeTruthy();
  });
});
