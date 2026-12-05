import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, AlertTriangle, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHisaab } from '../../context/HisaabContext';
import { useToast } from '../../context/ToastContext';
import {
  computeSquadMemberBalances,
  formatCurrency,
  formatDate,
  simplifySquadDebts,
} from '../../utils/format';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';

export const SettlementsPage: React.FC = () => {
  const { user } = useAuth();
  const {
    squads,
    expenses,
    settlements,
    recordSettlement,
    updateSettlementStatus,
  } = useHisaab();
  const { showToast } = useToast();

  const uid = user?.id || 'u1';

  const [recordOpen, setRecordOpen] = useState(false);
  const [selectedSquadId, setSelectedSquadId] = useState(squads[0]?.id || '');
  const [fromUserId, setFromUserId] = useState(uid);
  const [toUserId, setToUserId] = useState(
    squads[0]?.members.find((m) => m.userId !== uid)?.userId || ''
  );
  const [amountStr, setAmountStr] = useState('');
  const [method, setMethod] = useState('UPI');
  const [note, setNote] = useState('');

  const { totalYouOwe, totalOwedToYou, suggestedPayments } = useMemo(() => {
    let owe = 0;
    let owed = 0;
    const suggestions: Array<{
      squadId: string;
      squadName: string;
      fromUserId: string;
      toUserId: string;
      amount: number;
    }> = [];

    squads.forEach((sq) => {
      const balances = computeSquadMemberBalances(sq, expenses, settlements);
      const myBal = balances[uid] || 0;
      if (myBal > 0.5) owed += myBal;
      else if (myBal < -0.5) owe += Math.abs(myBal);

      const edges = simplifySquadDebts(balances);
      edges.forEach((e) => {
        suggestions.push({
          squadId: sq.id,
          squadName: sq.name,
          ...e,
        });
      });
    });

    return {
      totalYouOwe: owe,
      totalOwedToYou: owed,
      suggestedPayments: suggestions,
    };
  }, [squads, expenses, settlements, uid]);

  const pendingSettlements = settlements.filter((s) => s.status === 'pending');
  const completedOrHistory = settlements.filter((s) => s.status !== 'pending');

  const getMemberName = (squadId: string, memberId: string) => {
    const sq = squads.find((s) => s.id === squadId);
    return sq?.members.find((m) => m.userId === memberId)?.name || 'Member';
  };

  const selectedSquad = squads.find((s) => s.id === selectedSquadId) || squads[0];

  const handleRecordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amountStr);
    if (!selectedSquad || !amt || amt <= 0 || fromUserId === toUserId) {
      showToast(
        'Invalid settlement',
        'Please select different members and enter an amount greater than ₹0.',
        'error'
      );
      return;
    }

    try {
      await recordSettlement({
        squadId: selectedSquad.id,
        fromUserId,
        toUserId,
        amount: amt,
        method,
        note: note.trim() || undefined,
        status: 'completed',
      });

      showToast('Payment recorded', `${formatCurrency(amt)} marked as settled.`);
      setAmountStr('');
      setNote('');
      setRecordOpen(false);
    } catch (err) {
      showToast(
        'Settlement failed',
        err instanceof Error ? err.message : 'Unable to record payment.',
        'error'
      );
    }
  };

  return (
    <div className="space-y-9">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#352A28]/15">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold">
            Clear Your Ledger
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#352A28] mt-1">
            Settlements
          </h1>
          <p className="text-sm text-[#352A28]/70 mt-1">
            Record UPI or bank transfers, approve pending payments, and view your
            complete settlement history.
          </p>
        </div>

        <Button
          onClick={() => setRecordOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Record Payment
        </Button>
      </div>

      {/* Top Asymmetric Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#E6D5BE]/60 border border-[#352A28]/15 p-6 sm:p-7">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8755A] font-semibold">
            Total You Owe
          </p>
          <p className="font-editorial text-4xl sm:text-5xl font-semibold text-[#352A28] mt-2 tabular-nums">
            {formatCurrency(totalYouOwe)}
          </p>
          <p className="text-xs text-[#352A28]/70 mt-2">
            Across all squads where you have a negative net balance.
          </p>
        </div>

        <div className="bg-[#352A28] text-[#F4EEE5] p-6 sm:p-7">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#C58F91] font-semibold">
            Total Owed To You
          </p>
          <p className="font-editorial text-4xl sm:text-5xl font-semibold mt-2 tabular-nums">
            {formatCurrency(totalOwedToYou)}
          </p>
          <p className="text-xs text-[#E6D5BE]/75 mt-2">
            Balances waiting to be returned to you by squadmates.
          </p>
        </div>
      </div>

      {/* Suggested Payments + Pending Settlements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Suggested Payments */}
        <section className="lg:col-span-6 space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
            Suggested Payments
          </h2>
          {suggestedPayments.length === 0 ? (
            <EmptyState
              title="All squads are balanced"
              description="There are no outstanding simplified transfers right now."
            />
          ) : (
            <div className="border border-[#352A28]/15 bg-[#F4EEE5] divide-y divide-[#352A28]/12">
              {suggestedPayments.map((sp, i) => (
                <div
                  key={i}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#702C43] font-semibold">
                      {sp.squadName}
                    </p>
                    <p className="text-sm font-medium text-[#352A28] mt-0.5">
                      {getMemberName(sp.squadId, sp.fromUserId)} →{' '}
                      {getMemberName(sp.squadId, sp.toUserId)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span className="font-ledger text-base font-semibold text-[#702C43]">
                      {formatCurrency(sp.amount)}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        recordSettlement({
                          squadId: sp.squadId,
                          fromUserId: sp.fromUserId,
                          toUserId: sp.toUserId,
                          amount: sp.amount,
                          method: 'UPI',
                          status: 'completed',
                        });
                        showToast(
                          'Settlement completed',
                          `Recorded ${formatCurrency(sp.amount)} in ${sp.squadName}.`
                        );
                      }}
                    >
                      Mark Settled
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Pending Settlements */}
        <section className="lg:col-span-6 space-y-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
            Pending Settlements ({pendingSettlements.length})
          </h2>
          {pendingSettlements.length === 0 ? (
            <EmptyState
              title="No pending approvals"
              description="All initiated settlements have been completed or cleared."
            />
          ) : (
            <div className="space-y-3">
              {pendingSettlements.map((s) => (
                <div
                  key={s.id}
                  className="border border-[#352A28]/18 bg-[#E6D5BE]/35 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge variant="clay">Pending</Badge>
                      <p className="text-sm font-semibold text-[#352A28] mt-2">
                        {getMemberName(s.squadId, s.fromUserId)} →{' '}
                        {getMemberName(s.squadId, s.toUserId)}
                      </p>
                      <p className="text-xs text-[#352A28]/65 mt-0.5">
                        {s.method || 'UPI'} · {formatDate(s.createdAt, 'medium')}
                        {s.note ? ` · “${s.note}”` : ''}
                      </p>
                    </div>
                    <p className="font-ledger text-lg font-semibold text-[#702C43]">
                      {formatCurrency(s.amount)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#352A28]/12 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      onClick={() => {
                        updateSettlementStatus(s.id, 'completed');
                        showToast(
                          'Marked completed',
                          `${formatCurrency(s.amount)} settlement confirmed.`
                        );
                      }}
                    >
                      Mark Completed
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<AlertTriangle className="w-3.5 h-3.5" />}
                      onClick={() => {
                        updateSettlementStatus(s.id, 'disputed');
                        showToast(
                          'Settlement disputed',
                          'Flagged for review by squad members.',
                          'info'
                        );
                      }}
                    >
                      Dispute
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<XCircle className="w-3.5 h-3.5" />}
                      onClick={() => {
                        updateSettlementStatus(s.id, 'cancelled');
                        showToast('Settlement cancelled', undefined, 'info');
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Settlement History */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
          Settlement History
        </h2>
        {completedOrHistory.length === 0 ? (
          <p className="text-sm text-[#352A28]/65 border border-[#352A28]/15 p-6 bg-[#F4EEE5]">
            No completed settlements in your history yet.
          </p>
        ) : (
          <div className="border border-[#352A28]/15 bg-[#F4EEE5] divide-y divide-[#352A28]/12">
            {completedOrHistory.map((s) => (
              <div
                key={s.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#352A28]">
                      {getMemberName(s.squadId, s.fromUserId)} →{' '}
                      {getMemberName(s.squadId, s.toUserId)}
                    </p>
                    <Badge
                      variant={
                        s.status === 'completed'
                          ? 'burgundy'
                          : s.status === 'disputed'
                          ? 'clay'
                          : 'champagne'
                      }
                    >
                      {s.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#352A28]/65 mt-0.5">
                    {s.method || 'UPI'} ·{' '}
                    {formatDate(s.completedAt || s.createdAt, 'medium')}
                    {s.note ? ` · “${s.note}”` : ''}
                  </p>
                </div>
                <p className="font-ledger text-base font-semibold text-[#352A28]">
                  {formatCurrency(s.amount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Record Payment Modal */}
      <Modal
        isOpen={recordOpen}
        onClose={() => setRecordOpen(false)}
        title="Record a Settlement Payment"
        subtitle="Log an offline UPI, cash, or bank transfer between squadmates."
      >
        <form onSubmit={handleRecordSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Squad
            </label>
            <select
              value={selectedSquad?.id || ''}
              onChange={(e) => {
                const nextSq = squads.find((s) => s.id === e.target.value);
                setSelectedSquadId(e.target.value);
                if (nextSq) {
                  setFromUserId(nextSq.members[0]?.userId || '');
                  setToUserId(nextSq.members[1]?.userId || nextSq.members[0]?.userId || '');
                }
              }}
              className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28]"
            >
              {squads.map((sq) => (
                <option key={sq.id} value={sq.id}>
                  {sq.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Paid By
              </label>
              <select
                value={fromUserId}
                onChange={(e) => setFromUserId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28]"
              >
                {selectedSquad?.members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Paid To
              </label>
              <select
                value={toUserId}
                onChange={(e) => setToUserId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28]"
              >
                {selectedSquad?.members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Amount (₹)
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="1500"
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 font-ledger text-sm text-[#352A28]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Method
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28]"
              >
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Settled via GPay"
              className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRecordOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Confirm Settlement</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
