import type { DebtEdge, Expense, Settlement, Squad } from '../types';

export function formatCurrency(amount: number, showSign = false): string {
  const abs = Math.abs(Math.round(amount * 100) / 100);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
  }).format(abs);

  if (showSign) {
    if (amount > 0.01) return `+₹${formatted}`;
    if (amount < -0.01) return `-₹${formatted}`;
  }
  return `₹${formatted}`;
}

export function formatDate(dateStr: string, style: 'short' | 'medium' | 'editorial' = 'medium'): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;

  if (style === 'short') {
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  if (style === 'editorial') {
    return d.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeTime(dateStr: string): string {
  const now = new Date('2026-12-05T01:44:29+05:30').getTime();
  const then = new Date(dateStr).getTime();
  const diffMins = Math.floor((now - then) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateStr, 'short');
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function generateInviteCode(squadName: string): string {
  const prefix = squadName
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 4)
    .toUpperCase()
    .padEnd(4, 'X');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${random}`;
}

/**
 * Computes net balance for every member in a squad.
 * Positive = owed to them; Negative = they owe.
 */
export function computeSquadMemberBalances(
  squad: Squad,
  expenses: Expense[],
  settlements: Settlement[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  squad.members.forEach((m) => {
    balances[m.userId] = 0;
  });

  expenses
    .filter((e) => e.squadId === squad.id)
    .forEach((expense) => {
      balances[expense.paidBy] = (balances[expense.paidBy] || 0) + expense.amount;
      expense.splits.forEach((split) => {
        balances[split.userId] = (balances[split.userId] || 0) - split.amount;
      });
    });

  settlements
    .filter((s) => s.squadId === squad.id && s.status === 'completed')
    .forEach((s) => {
      balances[s.fromUserId] = (balances[s.fromUserId] || 0) + s.amount;
      balances[s.toUserId] = (balances[s.toUserId] || 0) - s.amount;
    });

  return balances;
}

/**
 * Greedy debt simplification for a squad.
 */
export function simplifySquadDebts(balances: Record<string, number>): DebtEdge[] {
  const debtors: { userId: string; amount: number }[] = [];
  const creditors: { userId: string; amount: number }[] = [];

  Object.entries(balances).forEach(([userId, bal]) => {
    const rounded = Math.round(bal * 100) / 100;
    if (rounded < -0.5) debtors.push({ userId, amount: Math.abs(rounded) });
    else if (rounded > 0.5) creditors.push({ userId, amount: rounded });
  });

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const edges: DebtEdge[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const settleAmt = Math.round(Math.min(debtor.amount, creditor.amount) * 100) / 100;

    if (settleAmt > 0.5) {
      edges.push({
        fromUserId: debtor.userId,
        toUserId: creditor.userId,
        amount: settleAmt,
      });
    }

    debtor.amount -= settleAmt;
    creditor.amount -= settleAmt;

    if (debtor.amount < 0.5) i++;
    if (creditor.amount < 0.5) j++;
  }

  return edges;
}
