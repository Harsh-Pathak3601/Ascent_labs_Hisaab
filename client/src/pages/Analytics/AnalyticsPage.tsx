import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHisaab } from '../../context/HisaabContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { AnalyticsResponse } from '../../types';
import { formatCurrency } from '../../utils/format';
import { EmptyState } from '../../components/ui/EmptyState';

const CHART_PALETTE = ['#702C43', '#B8755A', '#C58F91', '#352A28', '#9A5B6B', '#D4BFA4'];

type DateRangeKey = '7d' | '30d' | '90d' | 'all' | 'custom';

export const AnalyticsPage: React.FC = () => {
  const { squads } = useHisaab();
  const { showToast } = useToast();

  const [selectedSquadId, setSelectedSquadId] = useState<string>('all');
  const [range, setRange] = useState<DateRangeKey>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (range === 'custom' && !startDate && !endDate) return;
    let mounted = true;
    setLoading(true);

    api
      .getAnalytics({
        squadId: selectedSquadId,
        range,
        startDate: range === 'custom' ? startDate : undefined,
        endDate: range === 'custom' ? endDate : undefined,
      })
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch((err) => {
        if (mounted) {
          showToast(
            'Analytics error',
            err instanceof Error ? err.message : 'Unable to load analytics.',
            'error'
          );
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedSquadId, range, startDate, endDate, showToast]);

  return (
    <div className="space-y-9">
      {/* Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#352A28]/15">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#702C43] font-semibold">
            Financial Editorial
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#352A28] mt-1">
            Spending Analytics
          </h1>
          <p className="text-sm text-[#352A28]/70 mt-1">
            Aggregated directly from your stored squad expenses and completed settlements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedSquadId}
            onChange={(e) => setSelectedSquadId(e.target.value)}
            className="px-3.5 py-2 bg-[#F4EEE5] border border-[#352A28]/25 text-xs font-medium text-[#352A28] focus:outline-none focus:border-[#702C43]"
          >
            <option value="all">All Squads Combined</option>
            {squads.map((sq) => (
              <option key={sq.id} value={sq.id}>
                {sq.name}
              </option>
            ))}
          </select>

          <select
            value={range}
            onChange={(e) => setRange(e.target.value as DateRangeKey)}
            className="px-3.5 py-2 bg-[#F4EEE5] border border-[#352A28]/25 text-xs font-medium text-[#352A28] focus:outline-none focus:border-[#702C43]"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
            <option value="custom">Custom range</option>
          </select>

          {range === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1.5 bg-[#F4EEE5] border border-[#352A28]/25 text-xs text-[#352A28]"
              />
              <span className="text-xs text-[#352A28]/60">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1.5 bg-[#F4EEE5] border border-[#352A28]/25 text-xs text-[#352A28]"
              />
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#352A28]/65">
          Calculating ledger aggregations...
        </div>
      ) : !data || data.summary.expenseCount === 0 ? (
        <EmptyState
          title="No expense data in this range"
          description="Log expenses in your squads or widen the date filter to view analytics."
        />
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-[#352A28] text-[#F4EEE5] p-6">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#C58F91] font-semibold">
                Total Squad Spending
              </p>
              <p className="font-editorial text-3xl sm:text-4xl font-semibold mt-2 tabular-nums">
                {formatCurrency(data.summary.totalSquadSpending)}
              </p>
              <p className="text-xs text-[#E6D5BE]/70 mt-1.5">
                {data.summary.expenseCount} logged bills
              </p>
            </div>

            <div className="bg-[#E6D5BE]/60 border border-[#352A28]/15 p-6">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#702C43] font-semibold">
                Personal Contribution
              </p>
              <p className="font-editorial text-3xl sm:text-4xl font-semibold text-[#352A28] mt-2 tabular-nums">
                {formatCurrency(data.summary.personalContribution)}
              </p>
              <p className="text-xs text-[#352A28]/70 mt-1.5">
                Your share: {formatCurrency(data.summary.personalShare)}
              </p>
            </div>

            <div className="bg-[#F4EEE5] border border-[#352A28]/20 p-6">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#702C43] font-semibold">
                Amount Receivable
              </p>
              <p className="font-editorial text-3xl sm:text-4xl font-semibold text-[#702C43] mt-2 tabular-nums">
                {formatCurrency(data.summary.amountReceivable)}
              </p>
              <p className="text-xs text-[#352A28]/70 mt-1.5">Owed to you</p>
            </div>

            <div className="bg-[#F4EEE5] border border-[#352A28]/20 p-6">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#B8755A] font-semibold">
                Amount Owed
              </p>
              <p className="font-editorial text-3xl sm:text-4xl font-semibold text-[#B8755A] mt-2 tabular-nums">
                {formatCurrency(data.summary.amountOwed)}
              </p>
              <p className="text-xs text-[#352A28]/70 mt-1.5">Pending outgoing</p>
            </div>
          </div>

          {/* Charts Row 1: Category Donut & Monthly Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            <div className="lg:col-span-5 min-w-0 border border-[#352A28]/18 bg-[#F4EEE5] p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
                  Spending by Category
                </h2>
                <p className="text-xs text-[#352A28]/65">Expense distribution</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.spendingByCategory}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={2}
                    >
                      {data.spendingByCategory.map((_, index) => (
                        <Cell
                          key={index}
                          fill={CHART_PALETTE[index % CHART_PALETTE.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val ?? 0))}
                      contentStyle={{
                        backgroundColor: '#F4EEE5',
                        borderColor: '#352A28',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 pt-2 border-t border-[#352A28]/10">
                {data.spendingByCategory.slice(0, 5).map((cat, idx) => (
                  <div
                    key={cat.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 inline-block"
                        style={{
                          backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length],
                        }}
                      />
                      <span className="text-[#352A28]">{cat.name}</span>
                      <span className="text-[#352A28]/55">({cat.percentage}%)</span>
                    </div>
                    <span className="font-ledger font-semibold text-[#352A28]">
                      {formatCurrency(cat.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 min-w-0 border border-[#352A28]/18 bg-[#F4EEE5] p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
                  Monthly Spending
                </h2>
                <p className="text-xs text-[#352A28]/65">
                  Aggregate shared spending by month
                </p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlySpending}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(53,42,40,0.12)" />
                    <XAxis dataKey="month" tick={{ fill: '#352A28', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#352A28', fontSize: 11 }} />
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val ?? 0))}
                      contentStyle={{
                        backgroundColor: '#F4EEE5',
                        borderColor: '#352A28',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="amount" fill="#702C43" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts Row 2: Individual Member Spending & Weekly Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            <div className="lg:col-span-6 min-w-0 border border-[#352A28]/18 bg-[#F4EEE5] p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
                  Individual Member Spending
                </h2>
                <p className="text-xs text-[#352A28]/65">
                  Total fronted by each squad member
                </p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.memberSpending} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(53,42,40,0.12)" />
                    <XAxis type="number" tick={{ fill: '#352A28', fontSize: 11 }} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={75}
                      tick={{ fill: '#352A28', fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val ?? 0))}
                      contentStyle={{
                        backgroundColor: '#F4EEE5',
                        borderColor: '#352A28',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="paid" fill="#B8755A" radius={[0, 2, 2, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0 border border-[#352A28]/18 bg-[#E6D5BE]/30 p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#352A28]">
                  Weekly Spending Trend
                </h2>
                <p className="text-xs text-[#352A28]/65">
                  Week-over-week expense velocity
                </p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.weeklySpending}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(53,42,40,0.12)" />
                    <XAxis dataKey="week" tick={{ fill: '#352A28', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#352A28', fontSize: 11 }} />
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val ?? 0))}
                      contentStyle={{
                        backgroundColor: '#F4EEE5',
                        borderColor: '#352A28',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="amount"
                      stroke="#702C43"
                      strokeWidth={2.5}
                      dot={{ fill: '#702C43', r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
