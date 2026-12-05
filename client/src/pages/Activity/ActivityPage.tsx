import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, CheckCircle2, Receipt, Users } from 'lucide-react';
import { useHisaab } from '../../context/HisaabContext';
import { formatCurrency, formatRelativeTime } from '../../utils/format';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';

export const ActivityPage: React.FC = () => {
  const { activities, squads } = useHisaab();
  const [filter, setFilter] = useState<'all' | 'expenses' | 'settlements' | 'squads'>('all');

  const filtered = useMemo(() => {
    return [...activities]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .filter((a) => {
        if (filter === 'expenses') return a.type.startsWith('expense');
        if (filter === 'settlements') return a.type.startsWith('settlement');
        if (filter === 'squads')
          return a.type === 'member_joined' || a.type === 'squad_created';
        return true;
      });
  }, [activities, filter]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#352A28]/15">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold">
            Social Feed
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#352A28] mt-1">
            Activity
          </h1>
          <p className="text-sm text-[#352A28]/70 mt-1">
            Every bill, settlement, and squad milestone in chronological order.
          </p>
        </div>

        <Link to="/analytics">
          <Button variant="outline" leftIcon={<BarChart3 className="w-4 h-4" />}>
            View Spending Analytics
          </Button>
        </Link>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'all', label: 'All Activity' },
            { key: 'expenses', label: 'Expenses' },
            { key: 'settlements', label: 'Settlements' },
            { key: 'squads', label: 'Squads & Members' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 text-xs font-medium border transition-colors cursor-pointer ${
              filter === tab.key
                ? 'bg-[#702C43] text-[#F4EEE5] border-[#702C43]'
                : 'bg-[#F4EEE5] text-[#352A28] border-[#352A28]/20 hover:bg-[#E6D5BE]/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No activity in this filter"
          description="Try switching back to All Activity to view your full feed."
        />
      ) : (
        <div className="border border-[#352A28]/15 bg-[#F4EEE5] divide-y divide-[#352A28]/12">
          {filtered.map((act) => {
            const sq = squads.find((s) => s.id === act.squadId);
            const Icon = act.type.startsWith('settlement')
              ? CheckCircle2
              : act.type.startsWith('expense')
              ? Receipt
              : Users;

            return (
              <div
                key={act.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 bg-[#E6D5BE]/65 border border-[#352A28]/15 flex items-center justify-center shrink-0 text-[#702C43]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#352A28]">
                        {act.title}
                      </p>
                      {sq && <Badge variant="champagne">{sq.name}</Badge>}
                    </div>
                    <p className="text-xs text-[#352A28]/70 mt-0.5">
                      {act.description}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right flex sm:block items-center justify-between shrink-0">
                  {act.amount !== undefined && (
                    <p className="font-ledger text-sm font-semibold text-[#702C43]">
                      {formatCurrency(act.amount)}
                    </p>
                  )}
                  <p className="text-[11px] text-[#352A28]/55">
                    {formatRelativeTime(act.timestamp)}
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
