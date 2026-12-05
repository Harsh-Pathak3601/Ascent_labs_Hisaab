import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Receipt, Search } from 'lucide-react';
import { useHisaab } from '../../context/HisaabContext';
import { formatCurrency, formatDate } from '../../utils/format';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';

export const ExpensesPage: React.FC = () => {
  const { squads, expenses } = useHisaab();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [squadFilter, setSquadFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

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

  const filtered = useMemo(() => {
    return [...expenses]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .filter((e) => {
        const matchSearch =
          !search.trim() ||
          e.title.toLowerCase().includes(search.toLowerCase()) ||
          (e.notes || '').toLowerCase().includes(search.toLowerCase());
        const matchSquad = squadFilter === 'All' || e.squadId === squadFilter;
        const matchCat = categoryFilter === 'All' || e.category === categoryFilter;
        return matchSearch && matchSquad && matchCat;
      });
  }, [expenses, search, squadFilter, categoryFilter]);

  const totalFiltered = filtered.reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#352A28]/15">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold">
            Master Expense Ledger
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#352A28] mt-1">
            Expenses
          </h1>
          <p className="text-sm text-[#352A28]/70 mt-1">
            Showing {filtered.length} entries totaling{' '}
            <span className="font-ledger font-semibold text-[#352A28]">
              {formatCurrency(totalFiltered)}
            </span>
          </p>
        </div>

        <Button
          onClick={() => navigate('/expenses/new')}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Expense
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#E6D5BE]/35 border border-[#352A28]/15 p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#352A28]/50 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expense title or notes..."
            className="w-full pl-9 pr-3 py-2 bg-[#F4EEE5] border border-[#352A28]/20 text-xs text-[#352A28] focus:outline-none focus:border-[#702C43]"
          />
        </div>

        <select
          value={squadFilter}
          onChange={(e) => setSquadFilter(e.target.value)}
          className="px-3 py-2 bg-[#F4EEE5] border border-[#352A28]/20 text-xs text-[#352A28] focus:outline-none focus:border-[#702C43]"
        >
          <option value="All">All Squads</option>
          {squads.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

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
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No expenses match your filters"
          description="Adjust your search or add a new shared expense."
          action={
            <Button onClick={() => navigate('/expenses/new')}>Add Expense</Button>
          }
        />
      ) : (
        <div className="border border-[#352A28]/15 bg-[#F4EEE5] divide-y divide-[#352A28]/12">
          {filtered.map((exp) => {
            const sq = squads.find((s) => s.id === exp.squadId);
            const payer = sq?.members.find((m) => m.userId === exp.paidBy);
            return (
              <div
                key={exp.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#E6D5BE]/20 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 bg-[#E6D5BE]/65 border border-[#352A28]/15 flex items-center justify-center shrink-0 text-[#702C43]">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#352A28]">
                        {exp.title}
                      </h3>
                      <Badge variant="champagne">{exp.category}</Badge>
                      <Badge variant="rose">{exp.splitMethod}</Badge>
                    </div>
                    <p className="text-xs text-[#352A28]/65 mt-0.5">
                      Paid by{' '}
                      <span className="font-medium text-[#352A28]">
                        {payer?.name || 'Member'}
                      </span>{' '}
                      · {exp.participants.length} participants ·{' '}
                      {sq && (
                        <Link
                          to={`/squads/${sq.id}`}
                          className="text-[#702C43] hover:underline font-medium"
                        >
                          {sq.name}
                        </Link>
                      )}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right flex sm:block items-center justify-between">
                  <p className="font-ledger text-base font-semibold text-[#352A28]">
                    {formatCurrency(exp.amount)}
                  </p>
                  <p className="text-[11px] text-[#352A28]/55">
                    {formatDate(exp.date, 'medium')}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
