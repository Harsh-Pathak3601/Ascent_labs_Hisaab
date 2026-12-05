export type SplitMethod = 'equal' | 'exact' | 'percentage' | 'shares';

export type ExpenseCategory =
  | 'Dining & Drinks'
  | 'Travel & Stay'
  | 'Groceries'
  | 'Utilities & Rent'
  | 'Entertainment'
  | 'Shopping'
  | 'Transport'
  | 'Other';

export type SquadThemeVariant =
  | 'burgundy'
  | 'champagne'
  | 'clay'
  | 'espresso'
  | 'rose';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  initials: string;
  bio?: string;
  upiId?: string;
  currency: string;
  joinedAt: string;
}

export interface SquadMember {
  userId: string;
  name: string;
  email: string;
  avatarUrl?: string;
  initials: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
}

export interface Squad {
  id: string;
  name: string;
  description: string;
  coverImage?: string;
  themeVariant: SquadThemeVariant;
  inviteCode: string;
  membershipRule: 'instant' | 'approval';
  members: SquadMember[];
  createdAt: string;
  createdBy: string;
}

export interface ExpenseSplit {
  userId: string;
  amount: number;
  percentage?: number;
  shares?: number;
}

export interface Expense {
  id: string;
  squadId: string;
  title: string;
  amount: number;
  paidBy: string;
  participants: string[];
  splitMethod: SplitMethod;
  splits: ExpenseSplit[];
  category: ExpenseCategory;
  date: string;
  notes?: string;
  receiptUrl?: string;
  createdAt: string;
  createdBy: string;
}

export type SettlementStatus = 'pending' | 'completed' | 'disputed' | 'cancelled';

export interface Settlement {
  id: string;
  squadId: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  status: SettlementStatus;
  method?: string;
  note?: string;
  createdAt: string;
  completedAt?: string;
}

export type ActivityType =
  | 'expense_added'
  | 'expense_edited'
  | 'settlement_recorded'
  | 'settlement_completed'
  | 'member_joined'
  | 'squad_created';

export interface ActivityItem {
  id: string;
  squadId: string;
  type: ActivityType;
  actorId: string;
  title: string;
  description: string;
  amount?: number;
  timestamp: string;
}

export interface NotificationPreferences {
  expenseAdded: boolean;
  settlementReminders: boolean;
  squadInvites: boolean;
  weeklyDigest: boolean;
}

export interface DebtEdge {
  fromUserId: string;
  toUserId: string;
  amount: number;
}

export interface NotificationItem {
  id: string;
  userId: string;
  squadId?: string;
  type:
    | 'member_joined'
    | 'expense_added'
    | 'expense_updated'
    | 'settlement_reminder'
    | 'settlement_completed'
    | 'squad_invitation';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AnalyticsResponse {
  summary: {
    totalSquadSpending: number;
    personalContribution: number;
    personalShare: number;
    amountOwed: number;
    amountReceivable: number;
    expenseCount: number;
  };
  spendingByCategory: Array<{
    name: string;
    value: number;
    count: number;
    percentage: number;
  }>;
  monthlySpending: Array<{ month: string; amount: number; count: number }>;
  weeklySpending: Array<{ week: string; amount: number; count: number }>;
  memberSpending: Array<{
    userId: string;
    name: string;
    fullName: string;
    paid: number;
    count: number;
  }>;
  settlementHistory: Settlement[];
}
