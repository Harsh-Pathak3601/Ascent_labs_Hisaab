import type {
  ActivityItem,
  AnalyticsResponse,
  Expense,
  NotificationItem,
  Settlement,
  SettlementStatus,
  Squad,
  SquadMember,
  SquadThemeVariant,
  User,
} from '../types';
import { getInitials } from '../utils/format';

const envApiUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL;
const isProd = (import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD;
const isLocalhostBrowser =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const sanitizedEnvUrl =
  envApiUrl && !isLocalhostBrowser && /localhost|127\.0\.0\.1/.test(envApiUrl)
    ? undefined
    : envApiUrl;

export const API_BASE_URL =
  sanitizedEnvUrl ||
  (isProd && typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000');

const TOKEN_KEY = 'hisaab_jwt_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data as T;
}

const THEME_VARIANTS: SquadThemeVariant[] = [
  'burgundy',
  'champagne',
  'clay',
  'rose',
  'espresso',
];

function pickTheme(id: string): SquadThemeVariant {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return THEME_VARIANTS[Math.abs(hash) % THEME_VARIANTS.length];
}

// Normalizers from MongoDB documents to frontend types
export function normalizeUser(raw: Record<string, unknown>): User {
  const name = String(raw.name || 'User');
  return {
    id: String(raw.id || raw._id || ''),
    name,
    email: String(raw.email || ''),
    avatarUrl: raw.profileImage ? String(raw.profileImage) : undefined,
    initials: getInitials(name),
    currency: 'INR',
    joinedAt: String(raw.createdAt || new Date().toISOString()),
  };
}

export function normalizeSquad(raw: Record<string, unknown>): Squad {
  const id = String(raw._id || raw.id || '');
  const rawMembers = Array.isArray(raw.members) ? raw.members : [];
  const members: SquadMember[] = rawMembers
    .filter((m: Record<string, unknown>) => m.membershipStatus !== 'left')
    .map((m: Record<string, unknown>) => {
      const u =
        m.userId && typeof m.userId === 'object'
          ? (m.userId as Record<string, unknown>)
          : { _id: m.userId, name: 'Member', email: '' };
      const name = String(u.name || 'Member');
      return {
        userId: String(u._id || u.id || ''),
        name,
        email: String(u.email || ''),
        avatarUrl: u.profileImage ? String(u.profileImage) : undefined,
        initials: getInitials(name),
        role: (m.role as SquadMember['role']) || 'member',
        joinedAt: String(m.joinedAt || new Date().toISOString()),
      };
    });

  return {
    id,
    name: String(raw.name || ''),
    description: String(raw.description || ''),
    coverImage: raw.image ? String(raw.image) : undefined,
    themeVariant: pickTheme(id),
    inviteCode: String(raw.inviteCode || ''),
    membershipRule: 'instant',
    members,
    createdAt: String(raw.createdAt || new Date().toISOString()),
    createdBy: String(
      typeof raw.createdBy === 'object' && raw.createdBy
        ? (raw.createdBy as Record<string, unknown>)._id
        : raw.createdBy || ''
    ),
  };
}

export function normalizeExpense(raw: Record<string, unknown>): Expense {
  const paidByObj =
    raw.paidBy && typeof raw.paidBy === 'object'
      ? (raw.paidBy as Record<string, unknown>)
      : null;
  const paidById = paidByObj ? String(paidByObj._id || paidByObj.id) : String(raw.paidBy || '');
  const rawParts = Array.isArray(raw.participants) ? raw.participants : [];

  const splits = rawParts.map((p: Record<string, unknown>) => {
    const uObj =
      p.userId && typeof p.userId === 'object'
        ? (p.userId as Record<string, unknown>)
        : null;
    const uid = uObj ? String(uObj._id || uObj.id) : String(p.userId || '');
    return {
      userId: uid,
      amount: Number(p.shareAmount ?? 0),
      percentage: p.percentage !== undefined ? Number(p.percentage) : undefined,
      shares: p.shares !== undefined ? Number(p.shares) : undefined,
    };
  });

  const receiptRaw = raw.receiptUrl ? String(raw.receiptUrl) : undefined;
  const receiptUrl =
    receiptRaw && receiptRaw.startsWith('/uploads')
      ? `${API_BASE_URL}${receiptRaw}`
      : receiptRaw;

  return {
    id: String(raw._id || raw.id || ''),
    squadId: String(raw.squadId || ''),
    title: String(raw.title || ''),
    amount: Number(raw.totalAmount ?? 0),
    paidBy: paidById,
    participants: splits.map((s) => s.userId),
    splitMethod: (raw.splitType as Expense['splitMethod']) || 'equal',
    splits,
    category: (raw.category as Expense['category']) || 'Other',
    date: String(raw.expenseDate || raw.createdAt || new Date().toISOString()).slice(0, 10),
    notes: raw.description ? String(raw.description) : undefined,
    receiptUrl,
    createdAt: String(raw.createdAt || new Date().toISOString()),
    createdBy: String(raw.createdBy || ''),
  };
}

export function normalizeSettlement(raw: Record<string, unknown>): Settlement {
  const fromObj =
    raw.fromUser && typeof raw.fromUser === 'object'
      ? (raw.fromUser as Record<string, unknown>)
      : null;
  const toObj =
    raw.toUser && typeof raw.toUser === 'object'
      ? (raw.toUser as Record<string, unknown>)
      : null;

  return {
    id: String(raw._id || raw.id || ''),
    squadId: String(raw.squadId || ''),
    fromUserId: fromObj ? String(fromObj._id || fromObj.id) : String(raw.fromUser || ''),
    toUserId: toObj ? String(toObj._id || toObj.id) : String(raw.toUser || ''),
    amount: Number(raw.amount ?? 0),
    status: (raw.status as SettlementStatus) || 'pending',
    method: raw.paymentMethod ? String(raw.paymentMethod) : undefined,
    note: raw.note ? String(raw.note) : undefined,
    createdAt: String(raw.createdAt || new Date().toISOString()),
    completedAt: raw.settledAt ? String(raw.settledAt) : undefined,
  };
}

export function normalizeActivity(raw: Record<string, unknown>): ActivityItem {
  const userObj =
    raw.userId && typeof raw.userId === 'object'
      ? (raw.userId as Record<string, unknown>)
      : null;
  const actionType = String(raw.actionType || 'expense_added');

  const typeMap: Record<string, ActivityItem['type']> = {
    squad_created: 'squad_created',
    member_joined: 'member_joined',
    member_added: 'member_joined',
    expense_added: 'expense_added',
    expense_updated: 'expense_edited',
    settlement_recorded: 'settlement_recorded',
    settlement_updated: 'settlement_completed',
  };

  return {
    id: String(raw._id || raw.id || ''),
    squadId: String(raw.squadId || ''),
    type: typeMap[actionType] || 'expense_added',
    actorId: userObj ? String(userObj._id || userObj.id) : String(raw.userId || ''),
    title: actionType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    description: String(raw.description || ''),
    timestamp: String(raw.createdAt || new Date().toISOString()),
  };
}

export function normalizeNotification(raw: Record<string, unknown>): NotificationItem {
  return {
    id: String(raw._id || raw.id || ''),
    userId: String(raw.userId || ''),
    squadId: raw.squadId ? String(raw.squadId) : undefined,
    type: raw.type as NotificationItem['type'],
    title: String(raw.title || ''),
    message: String(raw.message || ''),
    isRead: Boolean(raw.isRead),
    createdAt: String(raw.createdAt || new Date().toISOString()),
  };
}

export const api = {
  // Auth
  async register(name: string, email: string, password: string) {
    const res = await request<{ token: string; user: Record<string, unknown> }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      }
    );
    setStoredToken(res.token);
    return normalizeUser(res.user);
  },

  async login(email: string, password: string) {
    const res = await request<{ token: string; user: Record<string, unknown> }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    );
    setStoredToken(res.token);
    return normalizeUser(res.user);
  },

  async logout() {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      setStoredToken(null);
    }
  },

  async getMe(): Promise<User | null> {
    if (!getStoredToken()) return null;
    try {
      const res = await request<{ user: Record<string, unknown> }>('/api/auth/me');
      return normalizeUser(res.user);
    } catch {
      setStoredToken(null);
      return null;
    }
  },

  async updateProfile(updates: { name?: string; email?: string; profileImage?: string }) {
    const res = await request<{ user: Record<string, unknown> }>('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return normalizeUser(res.user);
  },

  async changePassword(currentPassword: string, newPassword: string) {
    return request<{ message: string }>('/api/auth/change-password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async forgotPassword(email: string) {
    return request<{ message: string; devResetToken?: string }>(
      '/api/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      }
    );
  },

  // Squads
  async getSquads() {
    const res = await request<{ squads: Record<string, unknown>[] }>('/api/squads');
    return res.squads.map(normalizeSquad);
  },

  async createSquad(input: {
    name: string;
    description: string;
    image?: string;
    memberEmails?: string[];
  }) {
    const res = await request<{
      squad: Record<string, unknown>;
      pendingInvites?: string[];
    }>('/api/squads', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return {
      squad: normalizeSquad(res.squad),
      pendingInvites: res.pendingInvites || [],
    };
  },

  async updateSquad(squadId: string, updates: { name?: string; description?: string; image?: string }) {
    const res = await request<{ squad: Record<string, unknown> }>(
      `/api/squads/${squadId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
    return normalizeSquad(res.squad);
  },

  async joinSquadByCode(inviteCode: string) {
    const res = await request<{ squad: Record<string, unknown> }>('/api/squads/join', {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    });
    return normalizeSquad(res.squad);
  },

  async leaveSquad(squadId: string) {
    return request(`/api/squads/${squadId}/leave`, { method: 'POST' });
  },

  async addMember(squadId: string, email: string) {
    const res = await request<{
      invited: boolean;
      registered: boolean;
      message?: string;
      inviteCode?: string;
      squad?: Record<string, unknown>;
    }>(`/api/squads/${squadId}/members`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    return {
      ...res,
      squad: res.squad ? normalizeSquad(res.squad) : undefined,
    };
  },

  async removeMember(squadId: string, userId: string) {
    return request(`/api/squads/${squadId}/members/${userId}`, {
      method: 'DELETE',
    });
  },

  // Expenses
  async getExpenses(params?: {
    squadId?: string;
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.squadId) qs.set('squadId', params.squadId);
    if (params?.category) qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await request<{
      expenses: Record<string, unknown>[];
      total: number;
      page: number;
      totalPages: number;
    }>(`/api/expenses${suffix}`);
    return {
      ...res,
      expenses: res.expenses.map(normalizeExpense),
    };
  },

  async createExpense(input: {
    squadId: string;
    title: string;
    description?: string;
    totalAmount: number;
    paidBy: string;
    splitType: 'equal' | 'exact' | 'percentage' | 'shares';
    participants: Array<{
      userId: string;
      shareAmount?: number;
      percentage?: number;
      shares?: number;
    }>;
    category: string;
    expenseDate: string;
    receiptUrl?: string;
  }) {
    const res = await request<{ expense: Record<string, unknown> }>('/api/expenses', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return normalizeExpense(res.expense);
  },

  async uploadReceipt(file: File) {
    const formData = new FormData();
    formData.append('receipt', file);
    const res = await request<{
      receipt: { url: string; filename: string; mimeType: string; size: number };
    }>('/api/uploads/receipt', {
      method: 'POST',
      body: formData,
    });
    return res.receipt;
  },

  // Settlements
  async getSettlements(squadId?: string) {
    const suffix = squadId ? `?squadId=${squadId}` : '';
    const res = await request<{ settlements: Record<string, unknown>[] }>(
      `/api/settlements${suffix}`
    );
    return res.settlements.map(normalizeSettlement);
  },

  async createSettlement(input: {
    squadId: string;
    fromUser: string;
    toUser: string;
    amount: number;
    status?: 'pending' | 'completed';
    paymentMethod?: string;
    note?: string;
  }) {
    const res = await request<{ settlement: Record<string, unknown> }>(
      '/api/settlements',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    return normalizeSettlement(res.settlement);
  },

  async updateSettlementStatus(settlementId: string, status: SettlementStatus) {
    const res = await request<{ settlement: Record<string, unknown> }>(
      `/api/settlements/${settlementId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
    return normalizeSettlement(res.settlement);
  },

  // Activities
  async getActivities(squadId?: string) {
    const suffix = squadId ? `?squadId=${squadId}` : '';
    const res = await request<{ activities: Record<string, unknown>[] }>(
      `/api/activities${suffix}`
    );
    return res.activities.map(normalizeActivity);
  },

  // Analytics
  async getAnalytics(params?: {
    squadId?: string;
    range?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.squadId && params.squadId !== 'all') qs.set('squadId', params.squadId);
    if (params?.range) qs.set('range', params.range);
    if (params?.startDate) qs.set('startDate', params.startDate);
    if (params?.endDate) qs.set('endDate', params.endDate);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await request<
      Omit<AnalyticsResponse, 'settlementHistory'> & {
        settlementHistory: Record<string, unknown>[];
      }
    >(`/api/analytics${suffix}`);
    return {
      ...res,
      settlementHistory: (res.settlementHistory || []).map(normalizeSettlement),
    };
  },

  // Notifications
  async getNotifications() {
    const res = await request<{
      unreadCount: number;
      notifications: Record<string, unknown>[];
    }>('/api/notifications');
    return {
      unreadCount: res.unreadCount,
      notifications: res.notifications.map(normalizeNotification),
    };
  },

  async markNotificationRead(id: string) {
    return request(`/api/notifications/${id}/read`, { method: 'PATCH' });
  },

  async markAllNotificationsRead() {
    return request('/api/notifications/read-all', { method: 'PATCH' });
  },

  async clearNotifications() {
    return request('/api/notifications', { method: 'DELETE' });
  },
};
