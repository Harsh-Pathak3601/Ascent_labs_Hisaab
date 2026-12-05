import { fromPaise } from '../utils/money.js';

/**
 * Greedy creditor-debtor matching algorithm operating in integer paise.
 *
 * Guarantees:
 * - Preserves total net balance (0).
 * - Never generates negative payment amounts.
 * - Never suggests a member paying themselves.
 * - Produces zero remaining net balances after all suggested transactions are applied.
 *
 * @param {Record<string, { netPaise: number }>} balancesMap
 * @returns {Array<{ fromUser: string, toUser: string, amount: number, amountPaise: number, suggestion: string }>}
 */
export function simplifyDebts(balancesMap) {
  const debtors = [];
  const creditors = [];

  for (const [userId, info] of Object.entries(balancesMap)) {
    const paise = Math.round(info.netPaise);
    if (paise < 0) {
      debtors.push({ userId, paise: Math.abs(paise) });
    } else if (paise > 0) {
      creditors.push({ userId, paise });
    }
  }

  // Sort largest amounts first for greedy matching
  debtors.sort((a, b) => b.paise - a.paise || a.userId.localeCompare(b.userId));
  creditors.sort((a, b) => b.paise - a.paise || a.userId.localeCompare(b.userId));

  const settlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];

    if (debtor.userId === creditor.userId) {
      i++;
      continue;
    }

    const transferPaise = Math.min(debtor.paise, creditor.paise);
    if (transferPaise > 0) {
      const amount = fromPaise(transferPaise);
      settlements.push({
        fromUser: debtor.userId,
        toUser: creditor.userId,
        amount,
        amountPaise: transferPaise,
        suggestion: `Pay ₹${amount.toLocaleString('en-IN')}`,
      });
    }

    debtor.paise -= transferPaise;
    creditor.paise -= transferPaise;

    if (debtor.paise === 0) i++;
    if (creditor.paise === 0) j++;
  }

  return settlements;
}
