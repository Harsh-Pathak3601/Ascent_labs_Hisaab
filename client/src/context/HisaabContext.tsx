import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  ActivityItem,
  Expense,
  NotificationItem,
  NotificationPreferences,
  Settlement,
  SettlementStatus,
  Squad,
} from '../types';
import { api, normalizeNotification } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface CreateSquadInput {
  name: string;
  description: string;
  coverImage?: string;
  initialMemberEmails?: string[];
}

interface HisaabContextValue {
  squads: Squad[];
  expenses: Expense[];
  settlements: Settlement[];
  activities: ActivityItem[];
  notificationsList: NotificationItem[];
  unreadCount: number;
  notifications: NotificationPreferences;
  isLoadingData: boolean;
  refreshAll: () => Promise<void>;
  createSquad: (input: CreateSquadInput) => Promise<{ squad: Squad; pendingInvites: string[] }>;
  updateSquad: (squadId: string, updates: { name?: string; description?: string; image?: string }) => Promise<void>;
  leaveSquad: (squadId: string) => Promise<void>;
  joinSquadByCode: (code: string) => Promise<{ success: boolean; squad?: Squad; message: string }>;
  addMemberToSquad: (squadId: string, email: string) => Promise<{ invited: boolean; message?: string }>;
  removeMemberFromSquad: (squadId: string, userId: string) => Promise<void>;
  addExpense: (expense: {
    squadId: string;
    title: string;
    amount: number;
    paidBy: string;
    splitMethod: 'equal' | 'exact' | 'percentage' | 'shares';
    splits: Array<{ userId: string; amount: number; percentage?: number; shares?: number }>;
    category: string;
    date: string;
    notes?: string;
    receiptUrl?: string;
  }) => Promise<Expense>;
  recordSettlement: (settlement: {
    squadId: string;
    fromUserId: string;
    toUserId: string;
    amount: number;
    status?: 'pending' | 'completed';
    method?: string;
    note?: string;
  }) => Promise<Settlement>;
  updateSettlementStatus: (settlementId: string, status: SettlementStatus) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  clearNotifications: () => Promise<void>;
  updateNotifications: (prefs: Partial<NotificationPreferences>) => void;
}

const HisaabContext = createContext<HisaabContextValue | undefined>(undefined);

const DEFAULT_PREFS: NotificationPreferences = {
  expenseAdded: true,
  settlementReminders: true,
  squadInvites: true,
  weeklyDigest: false,
};

export const HisaabProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [squads, setSquads] = useState<Squad[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [notificationsList, setNotificationsList] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationPreferences>(DEFAULT_PREFS);
  const [isLoadingData, setIsLoadingData] = useState(false);

  const refreshAll = useCallback(async () => {
    if (!isAuthenticated) {
      setSquads([]);
      setExpenses([]);
      setSettlements([]);
      setActivities([]);
      setNotificationsList([]);
      setUnreadCount(0);
      return;
    }

    setIsLoadingData(true);
    try {
      const [sqRes, expRes, setRes, actRes, notifRes] = await Promise.all([
        api.getSquads(),
        api.getExpenses({ limit: 100 }),
        api.getSettlements(),
        api.getActivities(),
        api.getNotifications(),
      ]);
      setSquads(sqRes);
      setExpenses(expRes.expenses);
      setSettlements(setRes);
      setActivities(actRes);
      setNotificationsList(notifRes.notifications);
      setUnreadCount(notifRes.unreadCount);
    } catch (err) {
      showToast(
        'Sync error',
        err instanceof Error ? err.message : 'Could not load ledger data.',
        'error'
      );
    } finally {
      setIsLoadingData(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Socket.IO real-time collaboration
  useEffect(() => {
    if (!isAuthenticated) {
      disconnectSocket();
      return;
    }

    const socket = connectSocket();
    if (!socket) return;

    const joinRooms = () => {
      squads.forEach((sq) => {
        socket.emit('squad:join', sq.id);
      });
    };

    if (socket.connected) joinRooms();
    socket.on('connect', joinRooms);

    const onExpenseAdded = () => {
      refreshAll();
    };
    const onExpenseUpdated = () => {
      refreshAll();
    };
    const onExpenseDeleted = () => {
      refreshAll();
    };
    const onSettlementEvent = () => {
      refreshAll();
    };
    const onMemberEvent = () => {
      refreshAll();
    };
    const onNewNotification = (raw: Record<string, unknown>) => {
      const item = normalizeNotification(raw);
      setNotificationsList((prev) => [item, ...prev]);
      setUnreadCount((c) => c + 1);
      showToast(item.title, item.message, 'info');
    };

    socket.on('expense:added', onExpenseAdded);
    socket.on('expense:updated', onExpenseUpdated);
    socket.on('expense:deleted', onExpenseDeleted);
    socket.on('settlement:recorded', onSettlementEvent);
    socket.on('settlement:updated', onSettlementEvent);
    socket.on('squad:member_joined', onMemberEvent);
    socket.on('squad:member_added', onMemberEvent);
    socket.on('squad:invited_added', onMemberEvent);
    socket.on('notification:new', onNewNotification);

    return () => {
      socket.off('connect', joinRooms);
      socket.off('expense:added', onExpenseAdded);
      socket.off('expense:updated', onExpenseUpdated);
      socket.off('expense:deleted', onExpenseDeleted);
      socket.off('settlement:recorded', onSettlementEvent);
      socket.off('settlement:updated', onSettlementEvent);
      socket.off('squad:member_joined', onMemberEvent);
      socket.off('squad:member_added', onMemberEvent);
      socket.off('squad:invited_added', onMemberEvent);
      socket.off('notification:new', onNewNotification);
    };
  }, [isAuthenticated, squads.map((s) => s.id).join(','), refreshAll, showToast]);

  const createSquad = async (input: CreateSquadInput) => {
    const res = await api.createSquad({
      name: input.name,
      description: input.description,
      image: input.coverImage,
      memberEmails: input.initialMemberEmails,
    });
    await refreshAll();
    return res;
  };

  const updateSquad = async (
    squadId: string,
    updates: { name?: string; description?: string; image?: string }
  ) => {
    await api.updateSquad(squadId, updates);
    await refreshAll();
  };

  const leaveSquad = async (squadId: string) => {
    await api.leaveSquad(squadId);
    await refreshAll();
  };

  const joinSquadByCode = async (code: string) => {
    try {
      const squad = await api.joinSquadByCode(code);
      await refreshAll();
      return {
        success: true,
        squad,
        message: `Joined ${squad.name}!`,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Unable to join squad.',
      };
    }
  };

  const addMemberToSquad = async (squadId: string, email: string) => {
    const res = await api.addMember(squadId, email);
    await refreshAll();
    return { invited: res.invited, message: res.message };
  };

  const removeMemberFromSquad = async (squadId: string, userId: string) => {
    await api.removeMember(squadId, userId);
    await refreshAll();
  };

  const addExpense = async (input: {
    squadId: string;
    title: string;
    amount: number;
    paidBy: string;
    splitMethod: 'equal' | 'exact' | 'percentage' | 'shares';
    splits: Array<{ userId: string; amount: number; percentage?: number; shares?: number }>;
    category: string;
    date: string;
    notes?: string;
    receiptUrl?: string;
  }) => {
    const created = await api.createExpense({
      squadId: input.squadId,
      title: input.title,
      description: input.notes,
      totalAmount: input.amount,
      paidBy: input.paidBy,
      splitType: input.splitMethod,
      participants: input.splits.map((s) => ({
        userId: s.userId,
        shareAmount: s.amount,
        percentage: s.percentage,
        shares: s.shares,
      })),
      category: input.category,
      expenseDate: input.date,
      receiptUrl: input.receiptUrl,
    });
    await refreshAll();
    return created;
  };

  const recordSettlement = async (input: {
    squadId: string;
    fromUserId: string;
    toUserId: string;
    amount: number;
    status?: 'pending' | 'completed';
    method?: string;
    note?: string;
  }) => {
    const created = await api.createSettlement({
      squadId: input.squadId,
      fromUser: input.fromUserId,
      toUser: input.toUserId,
      amount: input.amount,
      status: input.status || 'pending',
      paymentMethod: input.method,
      note: input.note,
    });
    await refreshAll();
    return created;
  };

  const updateSettlementStatus = async (
    settlementId: string,
    status: SettlementStatus
  ) => {
    await api.updateSettlementStatus(settlementId, status);
    await refreshAll();
  };

  const markNotificationRead = async (id: string) => {
    await api.markNotificationRead(id);
    setNotificationsList((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllNotificationsRead = async () => {
    await api.markAllNotificationsRead();
    setNotificationsList((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const clearNotifications = async () => {
    await api.clearNotifications();
    setNotificationsList([]);
    setUnreadCount(0);
  };

  const updateNotifications = (prefs: Partial<NotificationPreferences>) => {
    setNotifications((prev) => ({ ...prev, ...prefs }));
  };

  return (
    <HisaabContext.Provider
      value={{
        squads,
        expenses,
        settlements,
        activities,
        notificationsList,
        unreadCount,
        notifications,
        isLoadingData,
        refreshAll,
        createSquad,
        updateSquad,
        leaveSquad,
        joinSquadByCode,
        addMemberToSquad,
        removeMemberFromSquad,
        addExpense,
        recordSettlement,
        updateSettlementStatus,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        updateNotifications,
      }}
    >
      {children}
    </HisaabContext.Provider>
  );
};

export function useHisaab() {
  const ctx = useContext(HisaabContext);
  if (!ctx) throw new Error('useHisaab must be used within HisaabProvider');
  return ctx;
}
