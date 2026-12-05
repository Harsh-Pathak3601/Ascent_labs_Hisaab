import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Plus,
  Receipt,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHisaab } from '../../context/HisaabContext';
import {
  computeSquadMemberBalances,
  formatCurrency,
  formatDate,
  formatRelativeTime,
} from '../../utils/format';
import { Avatar, AvatarStack } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { CreateSquadModal, JoinSquadModal } from '../../components/squads/SquadModals';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { squads, expenses, settlements, activities } = useHisaab();
  const navigate = useNavigate();

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const uid = user?.id || 'u1';

  const summary = useMemo(() => {
    let totalOwedToYou = 0;
    let totalYouOwe = 0;
    let totalShared = 0;

    expenses.forEach((e) => {
      totalShared += e.amount;
    });

    squads.forEach((sq) => {
      const balances = computeSquadMemberBalances(sq, expenses, settlements);
      const myBal = balances[uid] || 0;
      if (myBal > 0.5) totalOwedToYou += myBal;
      else if (myBal < -0.5) totalYouOwe += Math.abs(myBal);
    });

    return {
      totalOwedToYou,
      totalYouOwe,
      netBalance: totalOwedToYou - totalYouOwe,
      totalShared,
    };
  }, [squads, expenses, settlements, uid]);

  const pendingSettlements = useMemo(
    () => settlements.filter((s) => s.status === 'pending'),
    [settlements]
  );

  const recentExpenses = useMemo(
    () =>
      [...expenses]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [expenses]
  );

  const todayFormatted = formatDate(new Date().toISOString(), 'editorial');

  const getMemberName = (squadId: string, memberId: string) => {
    const sq = squads.find((s) => s.id === squadId);
    return sq?.members.find((m) => m.userId === memberId)?.name || 'Member';
  };

  return (
    <div className="space-y-10">
      {/* WELCOME & QUICK ACTIONS */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#352A28]/15"
      >
        <div className="flex items-start sm:items-center gap-4">
          <Avatar
            name={user?.name || 'Harsh'}
            initials={user?.initials || 'HM'}
            src={user?.avatarUrl}
            size="lg"
          />
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold">
              {todayFormatted}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#352A28] mt-0.5">
              Good evening, {user?.name.split(' ')[0] || 'Harsh'}.
            </h1>
            <p className="text-sm text-[#352A28]/70 mt-0.5">
              Across {squads.length} active squads and {expenses.length} logged bills.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <Button
            size="sm"
            onClick={() => navigate('/expenses/new')}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Add Expense
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setCreateOpen(true)}
            leftIcon={<Users className="w-3.5 h-3.5" />}
          >
            Create Squad
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setJoinOpen(true)}
            leftIcon={<UserPlus className="w-3.5 h-3.5" />}
          >
            Join Squad
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/settlements')}
            leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
          >
            Settle Balance
          </Button>
        </div>
      </motion.section>

      {/* ASYMMETRIC FINANCIAL OVERVIEW */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Oversized Net Balance Hero Ledger Block */}
        <div className="lg:col-span-6 bg-[#352A28] text-[#F4EEE5] p-6 sm:p-9 flex flex-col justify-between shadow-editorial">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#C58F91] font-semibold">
              Your Net Ledger Position
            </span>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1.5 text-xs text-[#E6D5BE] hover:text-[#F4EEE5] transition-colors shrink-0"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Insights</span>
            </Link>
          </div>

          <div className="my-5 sm:my-7">
            <p className="font-editorial text-4xl sm:text-6xl font-semibold tracking-tight tabular-nums">
              {formatCurrency(summary.netBalance, true)}
            </p>
            <p className="text-sm text-[#E6D5BE]/75 mt-2">
              {summary.netBalance >= 0
                ? 'Overall, your squads owe you more than you owe.'
                : 'Overall, you owe a net balance across your squads.'}
            </p>
          </div>

          <div className="pt-5 border-t border-[#E6D5BE]/15 flex items-center justify-between text-xs text-[#E6D5BE]/80">
            <span>Total Shared Volume</span>
            <span className="font-ledger text-sm font-medium text-[#F4EEE5]">
              {formatCurrency(summary.totalShared)}
            </span>
          </div>
        </div>

        {/* Right Asymmetric Breakdown */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="bg-[#E6D5BE]/65 border border-[#352A28]/18 p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:border-[#702C43] hover:shadow-[5px_5px_0px_0px_#702C43]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#702C43] font-semibold">
                Owed To You
              </p>
              <p className="font-editorial text-4xl font-semibold text-[#352A28] mt-3 tabular-nums">
                {formatCurrency(summary.totalOwedToYou)}
              </p>
              <p className="text-xs text-[#352A28]/70 mt-2 leading-relaxed">
                Combined positive balances across squads where you fronted expenses.
              </p>
            </div>
            <Link
              to="/settlements"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#702C43] hover:underline"
            >
              <span>Review incoming</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-[#F4EEE5] border border-[#352A28]/20 p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:border-[#702C43] hover:shadow-[5px_5px_0px_0px_#B8755A]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8755A] font-semibold">
                You Owe
              </p>
              <p className="font-editorial text-4xl font-semibold text-[#352A28] mt-3 tabular-nums">
                {formatCurrency(summary.totalYouOwe)}
              </p>
              <p className="text-xs text-[#352A28]/70 mt-2 leading-relaxed">
                {summary.totalYouOwe < 1
                  ? 'You are all squared up on your outgoing balances.'
                  : 'Clear these effortlessly with one-tap settlement.'}
              </p>
            </div>
            <Link
              to="/settlements"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#352A28] hover:text-[#702C43]"
            >
              <span>Settle up now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* SQUAD OVERVIEW + PENDING SETTLEMENTS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Squads */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-end justify-between border-b border-[#352A28]/12 pb-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#702C43] font-semibold">
                Your Circles
              </p>
              <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
                Active Squads
              </h2>
            </div>
            <Link
              to="/squads"
              className="text-xs font-semibold text-[#702C43] hover:underline inline-flex items-center gap-1"
            >
              <span>All Squads</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#352A28]/12 border border-[#352A28]/15 bg-[#F4EEE5]">
            {squads.slice(0, 4).map((sq) => {
              const sqExpenses = expenses.filter((e) => e.squadId === sq.id);
              const total = sqExpenses.reduce((acc, e) => acc + e.amount, 0);
              const balances = computeSquadMemberBalances(sq, expenses, settlements);
              const myBal = balances[uid] || 0;

              return (
                <Link
                  key={sq.id}
                  to={`/squads/${sq.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 hover:bg-[#E6D5BE]/35 transition-colors group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-14 bg-[#E6D5BE] border border-[#352A28]/15 overflow-hidden shrink-0">
                      {sq.coverImage ? (
                        <img
                          src={sq.coverImage}
                          alt={sq.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-editorial text-xl text-[#702C43]">
                          {sq.name[0]}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-editorial text-xl font-semibold text-[#352A28] truncate group-hover:text-[#702C43] transition-colors">
                        {sq.name}
                      </h3>
                      <div className="flex items-center gap-3 mt-1">
                        <AvatarStack members={sq.members} max={3} size="xs" />
                        <span className="text-xs text-[#352A28]/65">
                          Total {formatCurrency(total)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p
                      className={`font-ledger text-sm font-semibold ${
                        myBal > 0.5
                          ? 'text-[#702C43]'
                          : myBal < -0.5
                          ? 'text-[#B8755A]'
                          : 'text-[#352A28]/65'
                      }`}
                    >
                      {Math.abs(myBal) < 1
                        ? 'Settled'
                        : formatCurrency(myBal, true)}
                    </p>
                    <p className="text-[11px] text-[#352A28]/55 mt-0.5">
                      {myBal > 0.5
                        ? 'owed to you'
                        : myBal < -0.5
                        ? 'you owe'
                        : 'all square'}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Pending Settlements & Recent Squad Activities */}
        <div className="lg:col-span-5 space-y-6">
          {/* Pending Settlements */}
          <div className="border border-[#352A28]/15 bg-[#E6D5BE]/35 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-xl font-semibold text-[#352A28]">
                Pending Settlements
              </h3>
              <Badge variant="clay">{pendingSettlements.length} open</Badge>
            </div>

            {pendingSettlements.length === 0 ? (
              <p className="text-xs text-[#352A28]/65 py-2">
                No pending settlements right now. Everyone is squared up.
              </p>
            ) : (
              <div className="space-y-2.5">
                {pendingSettlements.map((s) => (
                  <div
                    key={s.id}
                    className="bg-[#F4EEE5] border border-[#352A28]/12 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#352A28] truncate">
                        {getMemberName(s.squadId, s.fromUserId)} →{' '}
                        {getMemberName(s.squadId, s.toUserId)}
                      </p>
                      <p className="text-[11px] text-[#352A28]/60 mt-0.5">
                        {s.method || 'UPI'} · {formatDate(s.createdAt, 'short')}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-ledger text-sm font-semibold text-[#702C43]">
                        {formatCurrency(s.amount)}
                      </p>
                      <Link
                        to="/settlements"
                        className="text-[11px] text-[#702C43] hover:underline"
                      >
                        Manage
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Squad Activities */}
          <div className="border border-[#352A28]/15 bg-[#F4EEE5] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-xl font-semibold text-[#352A28]">
                Squad Pulse
              </h3>
              <Link to="/activity" className="text-xs text-[#702C43] hover:underline">
                Full feed
              </Link>
            </div>
            <div className="space-y-3.5">
              {activities.slice(0, 4).map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-3 text-xs pb-3 border-b border-[#352A28]/10 last:border-b-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium text-[#352A28]">{act.title}</p>
                    <p className="text-[#352A28]/65 mt-0.5 leading-relaxed">
                      {act.description}
                    </p>
                  </div>
                  <span className="text-[11px] text-[#352A28]/50 shrink-0">
                    {formatRelativeTime(act.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* RECENT EXPENSES LEDGER */}
      <section className="space-y-4">
        <div className="flex items-end justify-between border-b border-[#352A28]/12 pb-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#702C43] font-semibold">
              Latest Entries
            </p>
            <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
              Recent Expenses
            </h2>
          </div>
          <Link
            to="/expenses"
            className="text-xs font-semibold text-[#702C43] hover:underline inline-flex items-center gap-1"
          >
            <span>View All Expenses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="border border-[#352A28]/15 bg-[#F4EEE5] divide-y divide-[#352A28]/10">
          {recentExpenses.map((exp) => {
            const sq = squads.find((s) => s.id === exp.squadId);
            const payer = sq?.members.find((m) => m.userId === exp.paidBy);
            return (
              <div
                key={exp.id}
                className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#E6D5BE]/25 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-9 h-9 bg-[#E6D5BE]/70 border border-[#352A28]/15 flex items-center justify-center shrink-0 text-[#702C43]">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#352A28]">
                        {exp.title}
                      </p>
                      <Badge variant="champagne">{exp.category}</Badge>
                    </div>
                    <p className="text-xs text-[#352A28]/65 mt-0.5">
                      Paid by <span className="font-medium text-[#352A28]">{payer?.name || 'Member'}</span> ·{' '}
                      {exp.participants.length} involved · {sq?.name}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right flex sm:block items-center justify-between">
                  <p className="font-ledger text-base font-semibold text-[#352A28]">
                    {formatCurrency(exp.amount)}
                  </p>
                  <p className="text-[11px] text-[#352A28]/55">
                    {formatDate(exp.date, 'short')}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <CreateSquadModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
      <JoinSquadModal isOpen={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
};
