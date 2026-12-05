import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Paperclip } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHisaab } from '../../context/HisaabContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { ExpenseCategory, ExpenseSplit, SplitMethod } from '../../types';
import { formatCurrency } from '../../utils/format';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';

const CATEGORIES: ExpenseCategory[] = [
  'Dining & Drinks',
  'Travel & Stay',
  'Groceries',
  'Utilities & Rent',
  'Entertainment',
  'Shopping',
  'Transport',
  'Other',
];

export const AddExpensePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { squads, addExpense } = useHisaab();
  const { showToast } = useToast();

  const initialSquadId = searchParams.get('squadId') || squads[0]?.id || '';

  const [squadId, setSquadId] = useState(initialSquadId);
  const selectedSquad = squads.find((s) => s.id === squadId) || squads[0];

  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [paidBy, setPaidBy] = useState(user?.id || 'u1');
  const [participants, setParticipants] = useState<string[]>(
    () => selectedSquad?.members.map((m) => m.userId) || []
  );
  const [category, setCategory] = useState<ExpenseCategory>('Dining & Drinks');
  const [date, setDate] = useState('2026-12-05');
  const [notes, setNotes] = useState('');
  const [receiptName, setReceiptName] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('equal');

  // Custom values per participant
  const [exactValues, setExactValues] = useState<Record<string, string>>({});
  const [percentValues, setPercentValues] = useState<Record<string, string>>({});
  const [shareValues, setShareValues] = useState<Record<string, string>>({});

  // Sync participants when squad changes
  useEffect(() => {
    if (selectedSquad) {
      const ids = selectedSquad.members.map((m) => m.userId);
      setParticipants(ids);
      if (!ids.includes(paidBy)) {
        setPaidBy(ids[0] || '');
      }
      const initialShares: Record<string, string> = {};
      ids.forEach((id) => {
        initialShares[id] = '1';
      });
      setShareValues(initialShares);
    }
  }, [selectedSquad?.id]);

  const totalAmount = parseFloat(amountStr) || 0;

  const toggleParticipant = (uid: string) => {
    setParticipants((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  // Compute live split preview
  const splitPreview = useMemo(() => {
    const activeMembers =
      selectedSquad?.members.filter((m) => participants.includes(m.userId)) || [];

    if (activeMembers.length === 0 || totalAmount <= 0) {
      return {
        splits: [] as ExpenseSplit[],
        allocatedTotal: 0,
        isValid: false,
        validationMessage:
          activeMembers.length === 0
            ? 'Select at least one participant.'
            : 'Enter a valid expense amount greater than ₹0.',
      };
    }

    if (splitMethod === 'equal') {
      const each = Math.round((totalAmount / activeMembers.length) * 100) / 100;
      const splits: ExpenseSplit[] = activeMembers.map((m, idx) => {
        // Adjust rounding difference on the last participant
        if (idx === activeMembers.length - 1) {
          const prevSum = each * (activeMembers.length - 1);
          return {
            userId: m.userId,
            amount: Math.round((totalAmount - prevSum) * 100) / 100,
          };
        }
        return { userId: m.userId, amount: each };
      });
      return {
        splits,
        allocatedTotal: totalAmount,
        isValid: true,
        validationMessage: 'Splits match total expense.',
      };
    }

    if (splitMethod === 'exact') {
      const splits: ExpenseSplit[] = activeMembers.map((m) => ({
        userId: m.userId,
        amount: parseFloat(exactValues[m.userId] || '0') || 0,
      }));
      const sum = Math.round(splits.reduce((acc, s) => acc + s.amount, 0) * 100) / 100;
      const diff = Math.round((totalAmount - sum) * 100) / 100;
      return {
        splits,
        allocatedTotal: sum,
        isValid: Math.abs(diff) < 0.05,
        validationMessage:
          Math.abs(diff) < 0.05
            ? 'Exact amounts match total expense.'
            : diff > 0
            ? `${formatCurrency(diff)} remaining to allocate.`
            : `Over-allocated by ${formatCurrency(Math.abs(diff))}.`,
      };
    }

    if (splitMethod === 'percentage') {
      const totalPct = activeMembers.reduce(
        (acc, m) => acc + (parseFloat(percentValues[m.userId] || '0') || 0),
        0
      );
      const splits: ExpenseSplit[] = activeMembers.map((m) => {
        const pct = parseFloat(percentValues[m.userId] || '0') || 0;
        return {
          userId: m.userId,
          percentage: pct,
          amount: Math.round(((totalAmount * pct) / 100) * 100) / 100,
        };
      });
      const sum = Math.round(splits.reduce((acc, s) => acc + s.amount, 0) * 100) / 100;
      const valid = Math.abs(totalPct - 100) < 0.05;
      return {
        splits,
        allocatedTotal: sum,
        isValid: valid,
        validationMessage: valid
          ? 'Percentages total 100%.'
          : `Current total: ${totalPct.toFixed(1)}% (must equal 100%).`,
      };
    }

    // Shares-based split
    const totalShares = activeMembers.reduce(
      (acc, m) => acc + (parseFloat(shareValues[m.userId] || '1') || 0),
      0
    );
    if (totalShares <= 0) {
      return {
        splits: [],
        allocatedTotal: 0,
        isValid: false,
        validationMessage: 'Total shares must be greater than 0.',
      };
    }
    const splits: ExpenseSplit[] = activeMembers.map((m) => {
      const sh = parseFloat(shareValues[m.userId] || '1') || 0;
      return {
        userId: m.userId,
        shares: sh,
        amount: Math.round(((totalAmount * sh) / totalShares) * 100) / 100,
      };
    });
    const sum = Math.round(splits.reduce((acc, s) => acc + s.amount, 0) * 100) / 100;
    return {
      splits,
      allocatedTotal: sum,
      isValid: true,
      validationMessage: `Split across ${totalShares} total share(s).`,
    };
  }, [
    selectedSquad,
    participants,
    totalAmount,
    splitMethod,
    exactValues,
    percentValues,
    shareValues,
  ]);

  const handleReceiptChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingReceipt(true);
    try {
      const uploaded = await api.uploadReceipt(file);
      setReceiptName(file.name);
      setReceiptUrl(uploaded.url);
      showToast('Receipt uploaded', file.name);
    } catch (err) {
      showToast(
        'Upload failed',
        err instanceof Error ? err.message : 'Invalid receipt file.',
        'error'
      );
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSquad) return;
    if (!title.trim()) {
      showToast('Title required', 'Please enter an expense title.', 'error');
      return;
    }
    if (!splitPreview.isValid) {
      showToast('Split mismatch', splitPreview.validationMessage, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await addExpense({
        squadId: selectedSquad.id,
        title: title.trim(),
        amount: totalAmount,
        paidBy,
        splitMethod,
        splits: splitPreview.splits,
        category,
        date,
        notes: notes.trim() || undefined,
        receiptUrl: receiptUrl || undefined,
      });

      showToast(
        'Expense logged',
        `${title.trim()} (${formatCurrency(totalAmount)}) added to ${selectedSquad.name}.`
      );
      navigate(`/squads/${selectedSquad.id}`);
    } catch (err) {
      showToast(
        'Could not save expense',
        err instanceof Error ? err.message : 'Please try again.',
        'error'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!selectedSquad) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="font-editorial text-3xl">Create a squad first</h2>
        <p className="text-sm text-[#352A28]/70">
          You need at least one squad before logging shared expenses.
        </p>
        <Button onClick={() => navigate('/squads')}>Go to My Squads</Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/expenses"
          className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#352A28]/70 hover:text-[#702C43]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Expenses</span>
        </Link>
        <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#352A28] mt-3">
          Log a Shared Expense
        </h1>
        <p className="text-sm text-[#352A28]/70 mt-1">
          Enter the bill details, choose how to split it, and verify the live ledger
          preview before saving.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left Form Column */}
        <div className="lg:col-span-7 space-y-6 bg-[#F4EEE5] border border-[#352A28]/18 p-6 sm:p-8 shadow-editorial-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Squad *
              </label>
              <select
                value={selectedSquad.id}
                onChange={(e) => setSquadId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              >
                {squads.map((sq) => (
                  <option key={sq.id} value={sq.id}>
                    {sq.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
            <div className="sm:col-span-7">
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Expense Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Pali Village Cafe Dinner"
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Amount (₹) *
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="3000"
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 font-ledger text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Paid By
              </label>
              <select
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              >
                {selectedSquad.members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>
          </div>

          {/* Participants */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-2">
              Participants ({participants.length} selected)
            </label>
            <div className="flex flex-wrap gap-2">
              {selectedSquad.members.map((m) => {
                const selected = participants.includes(m.userId);
                return (
                  <button
                    key={m.userId}
                    type="button"
                    onClick={() => toggleParticipant(m.userId)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#702C43] text-[#F4EEE5] border-[#702C43]'
                        : 'bg-[#F4EEE5] text-[#352A28] border-[#352A28]/20 hover:bg-[#E6D5BE]/50'
                    }`}
                  >
                    <Avatar
                      name={m.name}
                      initials={m.initials}
                      src={m.avatarUrl}
                      size="xs"
                    />
                    <span>{m.name.split(' ')[0]}</span>
                    {selected && <Check className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Splitting Method */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-2">
              Splitting Method
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { key: 'equal', label: 'Equal Split' },
                  { key: 'exact', label: 'Exact Amounts' },
                  { key: 'percentage', label: 'Percentage (%)' },
                  { key: 'shares', label: 'Shares' },
                ] as { key: SplitMethod; label: string }[]
              ).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setSplitMethod(m.key)}
                  className={`py-2.5 px-3 text-xs font-medium border transition-colors cursor-pointer ${
                    splitMethod === m.key
                      ? 'bg-[#352A28] text-[#F4EEE5] border-[#352A28]'
                      : 'bg-[#E6D5BE]/40 text-[#352A28] border-[#352A28]/15 hover:bg-[#E6D5BE]/70'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Per-participant inputs for non-equal methods */}
          {splitMethod !== 'equal' && participants.length > 0 && (
            <div className="bg-[#E6D5BE]/35 border border-[#352A28]/15 p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#702C43]">
                {splitMethod === 'exact'
                  ? 'Enter Exact Amount (₹) per Member'
                  : splitMethod === 'percentage'
                  ? 'Enter Percentage (%) per Member'
                  : 'Enter Share Weight per Member'}
              </p>
              <div className="space-y-2.5">
                {selectedSquad.members
                  .filter((m) => participants.includes(m.userId))
                  .map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between gap-4"
                    >
                      <span className="text-sm text-[#352A28]">{m.name}</span>
                      <input
                        type="number"
                        min="0"
                        step={splitMethod === 'shares' ? '1' : '0.01'}
                        value={
                          splitMethod === 'exact'
                            ? exactValues[m.userId] || ''
                            : splitMethod === 'percentage'
                            ? percentValues[m.userId] || ''
                            : shareValues[m.userId] || '1'
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (splitMethod === 'exact') {
                            setExactValues((p) => ({ ...p, [m.userId]: val }));
                          } else if (splitMethod === 'percentage') {
                            setPercentValues((p) => ({ ...p, [m.userId]: val }));
                          } else {
                            setShareValues((p) => ({ ...p, [m.userId]: val }));
                          }
                        }}
                        placeholder={splitMethod === 'shares' ? '1' : '0'}
                        className="w-32 px-3 py-1.5 bg-[#F4EEE5] border border-[#352A28]/25 font-ledger text-xs text-right text-[#352A28] focus:outline-none focus:border-[#702C43]"
                      />
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Notes & Optional Receipt */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional context or bill note"
                className="w-full px-3.5 py-2.5 bg-[#F4EEE5] border border-[#352A28]/25 text-sm text-[#352A28] focus:outline-none focus:border-[#702C43]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#352A28]/75 mb-1.5">
                Receipt Attachment (Optional)
              </label>
              <label className="flex items-center gap-2 px-3.5 py-2.5 bg-[#E6D5BE]/40 border border-dashed border-[#352A28]/30 text-xs text-[#352A28]/80 cursor-pointer hover:bg-[#E6D5BE]/60">
                <Paperclip className="w-3.5 h-3.5 text-[#702C43]" />
                <span className="truncate">
                  {isUploadingReceipt
                    ? 'Uploading receipt...'
                    : receiptName || 'Attach bill photo or PDF'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.pdf"
                  className="hidden"
                  onChange={handleReceiptChange}
                />
              </label>
            </div>
          </div>

          <div className="pt-3 border-t border-[#352A28]/12 flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              disabled={!splitPreview.isValid || isUploadingReceipt}
              leftIcon={<Check className="w-4 h-4" />}
            >
              Save Expense
            </Button>
          </div>
        </div>

        {/* Right Live Split Preview Receipt */}
        <aside className="lg:col-span-5 bg-[#352A28] text-[#F4EEE5] p-5 sm:p-8 shadow-editorial lg:sticky lg:top-24">
          <div className="border-b border-dashed border-[#E6D5BE]/25 pb-4 mb-5 flex items-start justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#C58F91] font-semibold">
                Live Split Preview
              </p>
              <h2 className="font-editorial text-2xl font-semibold mt-1">
                {title.trim() || 'Untitled Expense'}
              </h2>
              <p className="text-xs text-[#E6D5BE]/70 mt-0.5">
                {selectedSquad.name} · {splitMethod.toUpperCase()}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-[#E6D5BE]/60">
                Total
              </p>
              <p className="font-ledger text-2xl font-semibold text-[#F4EEE5]">
                {formatCurrency(totalAmount)}
              </p>
            </div>
          </div>

          <div className="space-y-3 mb-6">
            {splitPreview.splits.length === 0 ? (
              <p className="text-xs text-[#E6D5BE]/65 py-4 text-center">
                Enter an amount and select participants to preview each person’s
                share.
              </p>
            ) : (
              splitPreview.splits.map((sp) => {
                const member = selectedSquad.members.find(
                  (m) => m.userId === sp.userId
                );
                return (
                  <div
                    key={sp.userId}
                    className="flex items-center justify-between text-sm py-1.5 border-b border-[#E6D5BE]/10"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        name={member?.name || 'Member'}
                        initials={member?.initials || 'M'}
                        src={member?.avatarUrl}
                        size="xs"
                      />
                      <span className="text-[#F4EEE5]">
                        {member?.name || 'Member'}
                      </span>
                    </div>
                    <span className="font-ledger text-sm font-medium text-[#E6D5BE]">
                      {formatCurrency(sp.amount)}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <div
            className={`p-3.5 text-xs border ${
              splitPreview.isValid
                ? 'bg-[#702C43]/35 border-[#C58F91]/40 text-[#F4EEE5]'
                : 'bg-[#B8755A]/25 border-[#B8755A]/50 text-[#E6D5BE]'
            }`}
          >
            <p className="font-medium">{splitPreview.validationMessage}</p>
            {totalAmount > 0 && (
              <p className="text-[11px] text-[#E6D5BE]/80 mt-1 font-ledger">
                Allocated: {formatCurrency(splitPreview.allocatedTotal)} /{' '}
                {formatCurrency(totalAmount)}
              </p>
            )}
          </div>
        </aside>
      </form>
    </div>
  );
};
