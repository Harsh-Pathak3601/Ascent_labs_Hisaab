import { describe, expect, it } from 'vitest';
import {
  computeSquadMemberBalances,
  formatCurrency,
  getInitials,
  simplifySquadDebts,
} from '../format';
import type { Expense, Settlement, Squad } from '../../types';

describe('HISAAB Frontend Utilities', () => {
  it('formats INR currency with optional sign', () => {
    expect(formatCurrency(3000)).toBe('₹3,000');
    expect(formatCurrency(19700, true)).toBe('+₹19,700');
    expect(formatCurrency(-850, true)).toBe('-₹850');
  });

  it('extracts up to 2 uppercase initials', () => {
    expect(getInitials('Harshvardhan Mehta')).toBe('HM');
    expect(getInitials('Ananya')).toBe('A');
  });

  it('computes squad balances and simplifies debts to zero', () => {
    const squad: Squad = {
      id: 'sq1',
      name: 'Test Squad',
      description: '',
      themeVariant: 'burgundy',
      inviteCode: 'HISAAB-TEST01',
      membershipRule: 'instant',
      createdAt: '2026-12-01T00:00:00Z',
      createdBy: 'u1',
      members: [
        { userId: 'u1', name: 'Harsh', email: 'h@h.in', initials: 'H', role: 'owner', joinedAt: '' },
        { userId: 'u2', name: 'Ananya', email: 'a@h.in', initials: 'A', role: 'member', joinedAt: '' },
        { userId: 'u3', name: 'Kabir', email: 'k@h.in', initials: 'K', role: 'member', joinedAt: '' },
      ],
    };

    const expenses: Expense[] = [
      {
        id: 'e1',
        squadId: 'sq1',
        title: 'Dinner',
        amount: 3000,
        paidBy: 'u1',
        participants: ['u1', 'u2', 'u3'],
        splitMethod: 'equal',
        splits: [
          { userId: 'u1', amount: 1000 },
          { userId: 'u2', amount: 1000 },
          { userId: 'u3', amount: 1000 },
        ],
        category: 'Dining & Drinks',
        date: '2026-12-01',
        createdAt: '',
        createdBy: 'u1',
      },
    ];

    const settlements: Settlement[] = [
      {
        id: 's1',
        squadId: 'sq1',
        fromUserId: 'u2',
        toUserId: 'u1',
        amount: 1000,
        status: 'completed',
        createdAt: '',
      },
    ];

    const balances = computeSquadMemberBalances(squad, expenses, settlements);
    expect(balances.u1).toBe(1000);
    expect(balances.u2).toBe(0);
    expect(balances.u3).toBe(-1000);

    const debts = simplifySquadDebts(balances);
    expect(debts).toEqual([{ fromUserId: 'u3', toUserId: 'u1', amount: 1000 }]);
  });
});
