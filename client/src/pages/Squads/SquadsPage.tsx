import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Copy,
  Edit3,
  LogOut,
  Plus,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHisaab } from '../../context/HisaabContext';
import { useToast } from '../../context/ToastContext';
import type { Squad, SquadThemeVariant } from '../../types';
import {
  computeSquadMemberBalances,
  formatCurrency,
  formatDate,
  formatRelativeTime,
} from '../../utils/format';
import { AvatarStack } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { CreateSquadModal, JoinSquadModal } from '../../components/squads/SquadModals';

const THEME_ACCENTS: Record<
  SquadThemeVariant,
  { bar: string; tagBg: string; tagText: string }
> = {
  burgundy: {
    bar: 'bg-[#702C43]',
    tagBg: 'bg-[#702C43]/12 border-[#702C43]/25',
    tagText: 'text-[#702C43]',
  },
  champagne: {
    bar: 'bg-[#E6D5BE]',
    tagBg: 'bg-[#E6D5BE]/75 border-[#352A28]/20',
    tagText: 'text-[#352A28]',
  },
  clay: {
    bar: 'bg-[#B8755A]',
    tagBg: 'bg-[#B8755A]/15 border-[#B8755A]/30',
    tagText: 'text-[#7A442E]',
  },
  rose: {
    bar: 'bg-[#C58F91]',
    tagBg: 'bg-[#C58F91]/25 border-[#C58F91]/45',
    tagText: 'text-[#352A28]',
  },
  espresso: {
    bar: 'bg-[#352A28]',
    tagBg: 'bg-[#352A28] border-[#352A28]',
    tagText: 'text-[#F4EEE5]',
  },
};

export const SquadsPage: React.FC = () => {
  const { user } = useAuth();
  const { squads, expenses, settlements, activities, updateSquad, leaveSquad } =
    useHisaab();
  const { showToast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [editingSquad, setEditingSquad] = useState<Squad | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [leavingSquad, setLeavingSquad] = useState<Squad | null>(null);

  const uid = user?.id || 'u1';

  const openEdit = (sq: Squad) => {
    setEditingSquad(sq);
    setEditName(sq.name);
    setEditDesc(sq.description);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSquad || !editName.trim()) return;
    try {
      await updateSquad(editingSquad.id, {
        name: editName.trim(),
        description: editDesc.trim(),
      });
      showToast('Squad updated', `${editName.trim()} has been saved.`);
      setEditingSquad(null);
    } catch (err) {
      showToast(
        'Update failed',
        err instanceof Error ? err.message : 'Unable to update squad.',
        'error'
      );
    }
  };

  const handleConfirmLeave = async () => {
    if (!leavingSquad) return;
    try {
      await leaveSquad(leavingSquad.id);
      showToast('Left squad', `You have left ${leavingSquad.name}.`, 'info');
      setLeavingSquad(null);
    } catch (err) {
      showToast(
        'Cannot leave squad',
        err instanceof Error ? err.message : 'Unable to leave squad.',
        'error'
      );
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    showToast('Invite code copied', code);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#352A28]/15">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold">
            Shared Ledgers
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#352A28] mt-1">
            My Squads
          </h1>
          <p className="text-sm text-[#352A28]/70 mt-1 max-w-xl">
            Every trip, apartment, and supper club with its own visual identity,
            invite code, and live balance sheet.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => setJoinOpen(true)}
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Join Squad
          </Button>
          <Button
            onClick={() => setCreateOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Squad
          </Button>
        </div>
      </div>

      {/* Squads Grid */}
      {squads.length === 0 ? (
        <EmptyState
          eyebrow="No Active Squads"
          title="Start your first shared ledger"
          description="Create a squad for your next trip or dinner, or join an existing one with an invitation code."
          action={
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setJoinOpen(true)}>
                Join with Code
              </Button>
              <Button onClick={() => setCreateOpen(true)}>Create Squad</Button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {squads.map((sq, idx) => {
            const theme = THEME_ACCENTS[sq.themeVariant] || THEME_ACCENTS.burgundy;
            const sqExpenses = expenses.filter((e) => e.squadId === sq.id);
            const totalExpenses = sqExpenses.reduce((acc, e) => acc + e.amount, 0);
            const balances = computeSquadMemberBalances(sq, expenses, settlements);
            const myBal = balances[uid] || 0;
            const latestAct = activities.find((a) => a.squadId === sq.id);

            return (
              <motion.article
                key={sq.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className="bg-[#F4EEE5] border border-[#352A28]/20 shadow-editorial-sm flex flex-col overflow-hidden group transition-all duration-300 hover:-translate-y-1.5 hover:border-[#702C43] hover:shadow-[7px_7px_0px_0px_#702C43]"
              >
                {/* Identity Strip */}
                <div className={`h-1.5 w-full ${theme.bar}`} />

                {/* Cover & Title */}
                <div className="relative h-44 bg-[#E6D5BE] overflow-hidden border-b border-[#352A28]/12">
                  {sq.coverImage ? (
                    <img
                      src={sq.coverImage}
                      alt={sq.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-editorial italic text-5xl text-[#702C43]/35">
                      {sq.name}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#352A28]/80 via-[#352A28]/25 to-transparent" />

                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <button
                      onClick={() => copyCode(sq.inviteCode)}
                      title="Copy invite code"
                      className="px-2.5 py-1 bg-[#F4EEE5]/95 text-[#352A28] border border-[#352A28]/20 font-ledger text-[11px] font-medium inline-flex items-center gap-1.5 hover:bg-[#F4EEE5] cursor-pointer"
                    >
                      <span>{sq.inviteCode}</span>
                      <Copy className="w-3 h-3 text-[#702C43]" />
                    </button>
                  </div>

                  <div className="absolute bottom-3.5 left-5 right-5 text-[#F4EEE5]">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6D5BE]">
                      Created {formatDate(sq.createdAt, 'short')}
                    </p>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold leading-tight mt-0.5">
                      {sq.name}
                    </h2>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <p className="text-sm text-[#352A28]/75 line-clamp-2 leading-relaxed">
                      {sq.description}
                    </p>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-2.5">
                        <AvatarStack members={sq.members} max={4} size="sm" />
                        <span className="text-xs text-[#352A28]/65">
                          {sq.members.length} members
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-medium px-2.5 py-0.5 border ${theme.tagBg} ${theme.tagText}`}
                      >
                        {sqExpenses.length} bills
                      </span>
                    </div>

                    {/* Financial Ledger Row */}
                    <div className="grid grid-cols-2 gap-4 py-3.5 px-4 bg-[#E6D5BE]/40 border border-[#352A28]/12">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.16em] text-[#352A28]/60">
                          Total Squad Expenses
                        </p>
                        <p className="font-ledger text-base font-semibold text-[#352A28] mt-0.5">
                          {formatCurrency(totalExpenses)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase tracking-[0.16em] text-[#352A28]/60">
                          Your Net Balance
                        </p>
                        <p
                          className={`font-ledger text-base font-semibold mt-0.5 ${
                            myBal > 0.5
                              ? 'text-[#702C43]'
                              : myBal < -0.5
                              ? 'text-[#B8755A]'
                              : 'text-[#352A28]'
                          }`}
                        >
                          {Math.abs(myBal) < 1
                            ? 'Settled'
                            : formatCurrency(myBal, true)}
                        </p>
                      </div>
                    </div>

                    {/* Recent Activity */}
                    <div className="text-xs text-[#352A28]/70">
                      <span className="font-medium text-[#352A28]">Recent: </span>
                      {latestAct ? (
                        <span>
                          {latestAct.title} ({formatRelativeTime(latestAct.timestamp)})
                        </span>
                      ) : (
                        <span>No expenses logged yet.</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-4 border-t border-[#352A28]/12 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(sq)}
                        className="p-2 text-[#352A28]/70 hover:text-[#352A28] hover:bg-[#E6D5BE]/50 border border-[#352A28]/15 transition-colors cursor-pointer"
                        title="Edit squad"
                        aria-label={`Edit ${sq.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setLeavingSquad(sq)}
                        className="p-2 text-[#702C43]/75 hover:text-[#702C43] hover:bg-[#702C43]/10 border border-[#352A28]/15 transition-colors cursor-pointer"
                        title="Leave squad"
                        aria-label={`Leave ${sq.name}`}
                      >
                        <LogOut className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <Link
                      to={`/squads/${sq.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#702C43] text-[#F4EEE5] text-xs font-medium hover:bg-[#5B2235] transition-colors"
                    >
                      <span>Open Squad</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <CreateSquadModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
      <JoinSquadModal isOpen={joinOpen} onClose={() => setJoinOpen(false)} />

      <Modal
        isOpen={Boolean(editingSquad)}
        onClose={() => setEditingSquad(null)}
        title="Edit Squad Details"
        maxWidth="sm"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Squad Name
            </label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full px-3.5 py-2 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditingSquad(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(leavingSquad)}
        onClose={() => setLeavingSquad(null)}
        title="Leave Squad"
        subtitle={`Are you sure you want to leave "${leavingSquad?.name}"?`}
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#352A28]/75">
            Make sure any open balances are settled before leaving. You can always
            rejoin later using the squad’s invite code.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setLeavingSquad(null)}>
              Stay in Squad
            </Button>
            <Button variant="clay" onClick={handleConfirmLeave}>
              Leave Squad
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
