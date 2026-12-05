import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Plus,
  Receipt,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHisaab } from '../../context/HisaabContext';
import { useToast } from '../../context/ToastContext';
import {
  computeSquadMemberBalances,
  formatCurrency,
  formatDate,
  formatRelativeTime,
  simplifySquadDebts,
} from '../../utils/format';
import { Avatar, AvatarStack } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';

type TabKey = 'overview' | 'expenses' | 'balances' | 'members' | 'activity';

export const SquadDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    squads,
    expenses,
    settlements,
    activities,
    addMemberToSquad,
    removeMemberFromSquad,
    recordSettlement,
  } = useHisaab();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [copied, setCopied] = useState(false);

  // Expenses filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [paidByFilter, setPaidByFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  // Add Member Modal
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');

  const squad = squads.find((s) => s.id === id);
  const uid = user?.id || 'u1';

  const squadExpenses = useMemo(
    () =>
      expenses
        .filter((e) => e.squadId === id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [expenses, id]
  );

  const squadSettlements = useMemo(
    () => settlements.filter((s) => s.squadId === id),
    [settlements, id]
  );

  const squadActivities = useMemo(
    () =>
      activities
        .filter((a) => a.squadId === id)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [activities, id]
  );

  const balances = useMemo(() => {
    if (!squad) return {};
    return computeSquadMemberBalances(squad, expenses, settlements);
  }, [squad, expenses, settlements]);

  const suggestedDebts = useMemo(() => simplifySquadDebts(balances), [balances]);

  const filteredExpenses = useMemo(() => {
    return squadExpenses.filter((e) => {
      const matchesSearch =
        !searchQuery.trim() ||
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (e.notes || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === 'All' || e.category === categoryFilter;
      const matchesPayer = paidByFilter === 'All' || e.paidBy === paidByFilter;
      const matchesDate = !dateFilter || e.date === dateFilter;
      return matchesSearch && matchesCategory && matchesPayer && matchesDate;
    });
  }, [squadExpenses, searchQuery, categoryFilter, paidByFilter, dateFilter]);

  if (!squad) {
    return (
      <EmptyState
        eyebrow="404 · Ledger Not Found"
        title="We couldn’t locate that squad"
        description="It may have been archived or you may have left this squad."
        action={<Button onClick={() => navigate('/squads')}>Back to My Squads</Button>}
      />
    );
  }

  const totalExpenses = squadExpenses.reduce((acc, e) => acc + e.amount, 0);
  const myBalance = balances[uid] || 0;
  const currentUserRole =
    squad.members.find((m) => m.userId === uid)?.role || 'member';
  const canManageMembers = currentUserRole === 'owner' || currentUserRole === 'admin';

  const getMember = (memberId: string) =>
    squad.members.find((m) => m.userId === memberId);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(squad.inviteCode);
    setCopied(true);
    showToast('Invite code copied', squad.inviteCode);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberEmail.trim()) return;
    try {
      const res = await addMemberToSquad(squad.id, newMemberEmail.trim());
      if (res.invited) {
        showToast('Invite required', res.message || `Share code ${squad.inviteCode}`, 'info');
      } else {
        showToast('Member added', `${newMemberEmail.trim()} joined ${squad.name}.`);
      }
      setNewMemberEmail('');
      setAddMemberOpen(false);
    } catch (err) {
      showToast(
        'Could not add member',
        err instanceof Error ? err.message : 'Unable to add member.',
        'error'
      );
    }
  };

  const handleSettleDebt = async (fromUserId: string, toUserId: string, amount: number) => {
    try {
      await recordSettlement({
        squadId: squad.id,
        fromUserId,
        toUserId,
        amount,
        method: 'UPI',
        note: `Settled in ${squad.name}`,
        status: 'completed',
      });
      showToast(
        'Settlement recorded',
        `${getMember(fromUserId)?.name || 'Member'} settled ${formatCurrency(amount)} with ${getMember(toUserId)?.name || 'Member'}.`
      );
    } catch (err) {
      showToast(
        'Settlement error',
        err instanceof Error ? err.message : 'Could not record settlement.',
        'error'
      );
    }
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'expenses', label: `Expenses (${squadExpenses.length})` },
    { key: 'balances', label: 'Balances' },
    { key: 'members', label: `Members (${squad.members.length})` },
    { key: 'activity', label: 'Activity' },
  ];

  const categories = [
    'All',
    'Dining & Drinks',
    'Travel & Stay',
    'Groceries',
    'Utilities & Rent',
    'Entertainment',
    'Shopping',
    'Transport',
    'Other',
  ];

  return (
    <div className="space-y-8">
      {/* Back link */}
      <div>
        <Link
          to="/squads"
          className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#352A28]/70 hover:text-[#702C43]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to My Squads</span>
        </Link>
      </div>

      {/* Squad Hero Cover */}
      <section className="border border-[#352A28]/18 bg-[#F4EEE5] shadow-editorial-sm overflow-hidden">
        <div className="relative min-h-[240px] sm:h-64 bg-[#352A28] flex flex-col justify-end">
          {squad.coverImage && (
            <img
              src={squad.coverImage}
              alt={squad.name}
              className="absolute inset-0 w-full h-full object-cover opacity-75"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#352A28] via-[#352A28]/60 to-[#352A28]/20" />

          <div className="relative z-10 p-5 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4 text-[#F4EEE5]">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#E6D5BE]">
                Squad Ledger · {squad.members.length} Members
              </p>
              <h1 className="font-editorial text-3xl sm:text-5xl font-semibold mt-1">
                {squad.name}
              </h1>
              <p className="text-xs sm:text-sm text-[#E6D5BE]/85 mt-1 max-w-2xl">
                {squad.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={handleCopyCode}
                className="px-3 py-2 bg-[#F4EEE5]/95 text-[#352A28] font-ledger text-xs font-medium inline-flex items-center gap-2 hover:bg-[#F4EEE5] cursor-pointer"
              >
                <span>Code: {squad.inviteCode}</span>
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#702C43]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#702C43]" />
                )}
              </button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setAddMemberOpen(true)}
                leftIcon={<UserPlus className="w-3.5 h-3.5" />}
              >
                Add Member
              </Button>
              <Button
                size="sm"
                onClick={() => navigate(`/expenses/new?squadId=${squad.id}`)}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Add Expense
              </Button>
            </div>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#352A28]/12 bg-[#E6D5BE]/35">
          <div className="p-5 flex items-center justify-between sm:block">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#352A28]/60">
              Total Squad Expenses
            </p>
            <p className="font-editorial text-3xl font-semibold text-[#352A28] sm:mt-1 tabular-nums">
              {formatCurrency(totalExpenses)}
            </p>
          </div>
          <div className="p-5 flex items-center justify-between sm:block">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#352A28]/60">
              Your Balance
            </p>
            <p
              className={`font-editorial text-3xl font-semibold sm:mt-1 tabular-nums ${
                myBalance > 0.5
                  ? 'text-[#702C43]'
                  : myBalance < -0.5
                  ? 'text-[#B8755A]'
                  : 'text-[#352A28]'
              }`}
            >
              {Math.abs(myBalance) < 1
                ? 'Settled'
                : formatCurrency(myBalance, true)}
            </p>
          </div>
          <div className="p-5 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#352A28]/60">
                Squad Roster
              </p>
              <div className="mt-2">
                <AvatarStack members={squad.members} max={5} size="sm" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Internal Navigation Tabs */}
      <div className="border-b border-[#352A28]/15 flex items-center gap-6 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`pb-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              activeTab === t.key
                ? 'border-[#702C43] text-[#702C43]'
                : 'border-transparent text-[#352A28]/65 hover:text-[#352A28]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
                Recent Expenses
              </h2>
              <button
                onClick={() => setActiveTab('expenses')}
                className="text-xs font-semibold text-[#702C43] hover:underline cursor-pointer"
              >
                See all
              </button>
            </div>
            {squadExpenses.length === 0 ? (
              <EmptyState
                title="No expenses yet"
                description="Log the first bill for this squad to start tracking."
                action={
                  <Button
                    onClick={() => navigate(`/expenses/new?squadId=${squad.id}`)}
                  >
                    Add First Expense
                  </Button>
                }
              />
            ) : (
              <div className="border border-[#352A28]/15 divide-y divide-[#352A28]/10 bg-[#F4EEE5]">
                {squadExpenses.slice(0, 4).map((e) => (
                  <div
                    key={e.id}
                    className="p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#352A28]">
                        {e.title}
                      </p>
                      <p className="text-xs text-[#352A28]/65 mt-0.5">
                        Paid by {getMember(e.paidBy)?.name || 'Member'} ·{' '}
                        {formatDate(e.date, 'short')}
                      </p>
                    </div>
                    <p className="font-ledger text-sm font-semibold text-[#352A28]">
                      {formatCurrency(e.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="border border-[#352A28]/15 bg-[#E6D5BE]/35 p-5 space-y-3">
              <h3 className="font-editorial text-xl font-semibold text-[#352A28]">
                Squad Balance Summary
              </h3>
              <div className="space-y-2.5">
                {squad.members.map((m) => {
                  const b = balances[m.userId] || 0;
                  return (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          name={m.name}
                          initials={m.initials}
                          src={m.avatarUrl}
                          size="xs"
                        />
                        <span>{m.name}</span>
                      </div>
                      <span
                        className={`font-ledger text-xs font-semibold ${
                          b > 0.5
                            ? 'text-[#702C43]'
                            : b < -0.5
                            ? 'text-[#B8755A]'
                            : 'text-[#352A28]/60'
                        }`}
                      >
                        {Math.abs(b) < 1 ? 'Settled' : formatCurrency(b, true)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border border-[#352A28]/15 bg-[#F4EEE5] p-5 space-y-3">
              <h3 className="font-editorial text-xl font-semibold text-[#352A28]">
                Suggested Settlements
              </h3>
              {suggestedDebts.length === 0 ? (
                <p className="text-xs text-[#352A28]/65">
                  Everyone in this squad is completely settled up.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {suggestedDebts.map((d, i) => (
                    <div
                      key={i}
                      className="p-3 bg-[#E6D5BE]/35 border border-[#352A28]/12 flex items-center justify-between gap-2 text-xs"
                    >
                      <span>
                        <strong>{getMember(d.fromUserId)?.name.split(' ')[0]}</strong>{' '}
                        owes{' '}
                        <strong>{getMember(d.toUserId)?.name.split(' ')[0]}</strong>{' '}
                        <span className="font-ledger font-semibold text-[#702C43]">
                          {formatCurrency(d.amount)}
                        </span>
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleSettleDebt(d.fromUserId, d.toUserId, d.amount)
                        }
                      >
                        Settle
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EXPENSES */}
      {activeTab === 'expenses' && (
        <div className="space-y-5">
          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#E6D5BE]/35 border border-[#352A28]/15 p-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#352A28]/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search expenses..."
                className="w-full pl-9 pr-3 py-2 bg-[#F4EEE5] border border-[#352A28]/20 text-xs text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 bg-[#F4EEE5] border border-[#352A28]/20 text-xs text-[#352A28] focus:outline-none focus:border-[#702C43]"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>

            <select
              value={paidByFilter}
              onChange={(e) => setPaidByFilter(e.target.value)}
              className="px-3 py-2 bg-[#F4EEE5] border border-[#352A28]/20 text-xs text-[#352A28] focus:outline-none focus:border-[#702C43]"
            >
              <option value="All">Paid by Anyone</option>
              {squad.members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  Paid by {m.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 bg-[#F4EEE5] border border-[#352A28]/20 text-xs text-[#352A28] focus:outline-none focus:border-[#702C43]"
            />
          </div>

          {filteredExpenses.length === 0 ? (
            <EmptyState
              title="No matching expenses"
              description="Try clearing your filters or log a new expense for this squad."
            />
          ) : (
            <div className="border border-[#352A28]/15 bg-[#F4EEE5] divide-y divide-[#352A28]/12">
              {filteredExpenses.map((e) => (
                <div
                  key={e.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 bg-[#E6D5BE]/65 border border-[#352A28]/15 flex items-center justify-center shrink-0 text-[#702C43]">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-semibold text-[#352A28]">
                          {e.title}
                        </h4>
                        <Badge variant="champagne">{e.category}</Badge>
                        <Badge variant="rose">{e.splitMethod}</Badge>
                      </div>
                      <p className="text-xs text-[#352A28]/65 mt-0.5">
                        Paid by {getMember(e.paidBy)?.name || 'Member'} · Split among{' '}
                        {e.participants.length} members
                      </p>
                      {e.notes && (
                        <p className="text-xs italic text-[#352A28]/60 mt-1">
                          “{e.notes}”
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <p className="font-ledger text-base font-semibold text-[#352A28]">
                      {formatCurrency(e.amount)}
                    </p>
                    <p className="text-[11px] text-[#352A28]/55">
                      {formatDate(e.date, 'medium')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BALANCES */}
      {activeTab === 'balances' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <h3 className="font-editorial text-2xl font-semibold text-[#352A28]">
              Simplified Debt Plan
            </h3>
            {suggestedDebts.length === 0 ? (
              <EmptyState
                title="All balances settled"
                description="No member owes anything in this squad right now."
              />
            ) : (
              <div className="space-y-3">
                {suggestedDebts.map((d, idx) => (
                  <div
                    key={idx}
                    className="p-4 border border-[#352A28]/18 bg-[#F4EEE5] flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#352A28]">
                        {getMember(d.fromUserId)?.name} owes{' '}
                        {getMember(d.toUserId)?.name}
                      </p>
                      <p className="font-ledger text-lg font-semibold text-[#702C43] mt-0.5">
                        {formatCurrency(d.amount)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() =>
                        handleSettleDebt(d.fromUserId, d.toUserId, d.amount)
                      }
                    >
                      Record Settlement
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 space-y-4">
            <h3 className="font-editorial text-2xl font-semibold text-[#352A28]">
              Recorded Squad Settlements
            </h3>
            {squadSettlements.length === 0 ? (
              <p className="text-sm text-[#352A28]/65 border border-[#352A28]/15 p-6 bg-[#E6D5BE]/25">
                No settlements recorded in this squad yet.
              </p>
            ) : (
              <div className="border border-[#352A28]/15 divide-y divide-[#352A28]/10 bg-[#F4EEE5]">
                {squadSettlements.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#352A28]">
                        {getMember(s.fromUserId)?.name} →{' '}
                        {getMember(s.toUserId)?.name}
                      </p>
                      <p className="text-xs text-[#352A28]/60 mt-0.5">
                        {s.method || 'UPI'} · {formatDate(s.createdAt, 'medium')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-ledger text-sm font-semibold text-[#352A28]">
                        {formatCurrency(s.amount)}
                      </p>
                      <Badge
                        variant={s.status === 'completed' ? 'burgundy' : 'clay'}
                      >
                        {s.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: MEMBERS */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl font-semibold text-[#352A28]">
              Squad Roster
            </h3>
            <Button
              size="sm"
              onClick={() => setAddMemberOpen(true)}
              leftIcon={<UserPlus className="w-3.5 h-3.5" />}
            >
              Add Member
            </Button>
          </div>
          <div className="border border-[#352A28]/15 bg-[#F4EEE5] divide-y divide-[#352A28]/12">
            {squad.members.map((m) => {
              const bal = balances[m.userId] || 0;
              const canRemove =
                canManageMembers && m.userId !== uid && m.role !== 'owner';
              return (
                <div
                  key={m.userId}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5">
                    <Avatar
                      name={m.name}
                      initials={m.initials}
                      src={m.avatarUrl}
                      size="md"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#352A28]">
                          {m.name}
                        </p>
                        <Badge
                          variant={m.role === 'admin' ? 'burgundy' : 'champagne'}
                        >
                          {m.role}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#352A28]/60">{m.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="sm:text-right">
                      <p
                        className={`font-ledger text-sm font-semibold ${
                          bal > 0.5
                            ? 'text-[#702C43]'
                            : bal < -0.5
                            ? 'text-[#B8755A]'
                            : 'text-[#352A28]/60'
                        }`}
                      >
                        {Math.abs(bal) < 1
                          ? 'Settled'
                          : formatCurrency(bal, true)}
                      </p>
                      <p className="text-[11px] text-[#352A28]/55">
                        Joined {formatDate(m.joinedAt, 'short')}
                      </p>
                    </div>
                    {canRemove && (
                      <button
                        onClick={() => {
                          removeMemberFromSquad(squad.id, m.userId);
                          showToast(
                            'Member removed',
                            `${m.name} was removed from ${squad.name}.`,
                            'info'
                          );
                        }}
                        className="p-2 text-[#702C43]/70 hover:text-[#702C43] hover:bg-[#702C43]/10 cursor-pointer"
                        title="Remove member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: ACTIVITY */}
      {activeTab === 'activity' && (
        <div className="space-y-4">
          <h3 className="font-editorial text-2xl font-semibold text-[#352A28]">
            Squad Activity Log
          </h3>
          {squadActivities.length === 0 ? (
            <EmptyState
              title="No activity recorded"
              description="Actions like adding expenses, joining members, and settling up appear here."
            />
          ) : (
            <div className="border border-[#352A28]/15 bg-[#F4EEE5] divide-y divide-[#352A28]/10">
              {squadActivities.map((act) => (
                <div
                  key={act.id}
                  className="p-4 sm:p-5 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#352A28]">
                      {act.title}
                    </p>
                    <p className="text-xs text-[#352A28]/70 mt-0.5">
                      {act.description}
                    </p>
                  </div>
                  <span className="text-xs text-[#352A28]/55 shrink-0">
                    {formatRelativeTime(act.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Member Modal */}
      <Modal
        isOpen={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        title="Add Member to Squad"
        subtitle={`Add a registered HISAAB user by email to ${squad.name}.`}
        maxWidth="sm"
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Registered Email Address
            </label>
            <input
              type="email"
              required
              value={newMemberEmail}
              onChange={(e) => setNewMemberEmail(e.target.value)}
              placeholder="friend@domain.in"
              className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddMemberOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add to Ledger</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
