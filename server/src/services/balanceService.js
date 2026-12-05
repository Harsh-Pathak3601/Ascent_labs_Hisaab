import { fromPaise, toPaise } from '../utils/money.js';

/**
 * Pure balance computation in integer paise.
 * Net balance = (Total paid in expenses - Total owed in expense shares)
 *             + (Completed settlements paid by user - Completed settlements received by user)
 *
 * Positive netBalance -> member is owed money (creditor).
 * Negative netBalance -> member owes money (debtor).
 */
export function calculateBalancesFromRecords({ memberIds, expenses, settlements }) {
  const ledger = new Map();

  const ensureMember = (uid) => {
    const key = String(uid);
    if (!ledger.has(key)) {
      ledger.set(key, {
        userId: key,
        paidPaise: 0,
        owedPaise: 0,
        settledOutPaise: 0,
        settledInPaise: 0,
      });
    }
    return ledger.get(key);
  };

  memberIds.forEach(ensureMember);

  for (const exp of expenses) {
    const payer = ensureMember(exp.paidBy);
    payer.paidPaise += toPaise(exp.totalAmount);

    for (const part of exp.participants || []) {
      const participant = ensureMember(part.userId);
      participant.owedPaise += toPaise(part.shareAmount);
    }
  }

  for (const st of settlements) {
    if (st.status !== 'completed') continue;
    const amtPaise = toPaise(st.amount);
    const from = ensureMember(st.fromUser);
    const to = ensureMember(st.toUser);
    from.settledOutPaise += amtPaise;
    to.settledInPaise += amtPaise;
  }

  const balances = {};
  for (const [uid, entry] of ledger.entries()) {
    const netPaise =
      entry.paidPaise - entry.owedPaise + entry.settledOutPaise - entry.settledInPaise;
    balances[uid] = {
      userId: uid,
      totalPaid: fromPaise(entry.paidPaise),
      totalOwed: fromPaise(entry.owedPaise),
      settledPaid: fromPaise(entry.settledOutPaise),
      settledReceived: fromPaise(entry.settledInPaise),
      netPaise,
      netBalance: fromPaise(netPaise),
      status: netPaise > 0 ? 'owed' : netPaise < 0 ? 'owes' : 'settled',
    };
  }

  return balances;
}
