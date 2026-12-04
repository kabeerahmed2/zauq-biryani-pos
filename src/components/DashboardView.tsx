import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  Wallet,
  CalendarClock,
  Flame,
  ArrowRight,
  Receipt,
  Calendar,
} from 'lucide-react';
import type { Bill, DashboardPeriod, NavTab, PakwanBooking } from '../types';
import {
  addDays,
  formatQty,
  formatRs,
  formatShortDay,
  toLocalDateKey,
} from '../utils/format';

interface DashboardViewProps {
  bills: Bill[];
  pakwanBookings: PakwanBooking[];
  onNavigate: (tab: NavTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  bills,
  pakwanBookings,
  onNavigate,
}) => {
  const todayKey = toLocalDateKey(new Date());
  const tomorrowKey = toLocalDateKey(addDays(new Date(), 1));

  const [period, setPeriod] = useState<DashboardPeriod>('7days');
  const [fromDate, setFromDate] = useState<string>(() =>
    toLocalDateKey(addDays(new Date(), -6))
  );
  const [toDate, setToDate] = useState<string>(todayKey);

  // Filter bills by selected period
  const filteredBills = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000 - 1;

    return bills.filter((b) => {
      const t = new Date(b.createdAt).getTime();
      if (period === 'today') {
        return t >= startOfToday && t <= endOfToday;
      }
      if (period === '7days') {
        const start7 = startOfToday - 6 * 86400000;
        return t >= start7 && t <= endOfToday;
      }
      if (period === '30days') {
        const start30 = startOfToday - 29 * 86400000;
        return t >= start30 && t <= endOfToday;
      }
      // custom
      const billKey = toLocalDateKey(b.createdAt);
      return (!fromDate || billKey >= fromDate) && (!toDate || billKey <= toDate);
    });
  }, [bills, period, fromDate, toDate]);

  // Executive KPIs
  const kpis = useMemo(() => {
    let totalSales = 0;
    let cashReceived = 0;
    let pendingBalance = 0;

    for (const b of filteredBills) {
      totalSales += b.total;
      cashReceived += b.cashReceived;
      pendingBalance += b.pendingBalance;
    }

    const upcomingPakwan = pakwanBookings.filter(
      (pk) =>
        pk.status !== 'Cancelled' &&
        pk.status !== 'Delivered' &&
        (pk.dueDate === todayKey || pk.dueDate === tomorrowKey)
    );

    return {
      totalSales,
      billsCount: filteredBills.length,
      cashReceived,
      pendingBalance,
      upcomingPakwanCount: upcomingPakwan.length,
      upcomingPakwanList: upcomingPakwan,
    };
  }, [filteredBills, pakwanBookings, todayKey, tomorrowKey]);

  // 7-day daily breakdown
  const sevenDayBreakdown = useMemo(() => {
    const days: { dateKey: string; label: string; total: number; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dk = toLocalDateKey(addDays(new Date(), -i));
      days.push({
        dateKey: dk,
        label: i === 0 ? 'Today' : i === 1 ? 'Yesterday' : formatShortDay(dk),
        total: 0,
        count: 0,
      });
    }
    const map = new Map(days.map((d) => [d.dateKey, d]));
    for (const b of bills) {
      const dk = toLocalDateKey(b.createdAt);
      const entry = map.get(dk);
      if (entry) {
        entry.total += b.total;
        entry.count += 1;
      }
    }
    const maxTotal = Math.max(1, ...days.map((d) => d.total));
    return { days, maxTotal };
  }, [bills]);

  // Top-Selling Products aggregation
  const topProducts = useMemo(() => {
    interface Agg {
      key: string;
      name: string;
      qtyTotal: number;
      kgTotal: number;
      hasWeight: boolean;
      unitLabel: string;
      revenue: number;
    }
    const map = new Map<string, Agg>();

    for (const b of filteredBills) {
      for (const item of b.items) {
        const groupKey = item.analyticsGroup || item.name;
        const existing = map.get(groupKey);
        const lineRevenue = item.quantity * item.unitPrice;
        const hasWeight = typeof item.weightKgPerUnit === 'number' && item.weightKgPerUnit > 0;
        const lineKg = hasWeight ? item.quantity * (item.weightKgPerUnit || 0) : 0;

        // Express Full/Half plates cleanly
        const plateEquivalent =
          item.portion === 'Half' ? item.quantity * 0.5 : item.quantity;

        const unitLabel =
          item.portion === 'Full' || item.portion === 'Half'
            ? 'Full Plates'
            : item.unit === 'Pcs'
              ? 'pcs'
              : item.unit;

        if (existing) {
          existing.qtyTotal += plateEquivalent;
          existing.kgTotal += lineKg;
          existing.hasWeight = existing.hasWeight || hasWeight;
          existing.revenue += lineRevenue;
        } else {
          map.set(groupKey, {
            key: groupKey,
            name: groupKey,
            qtyTotal: plateEquivalent,
            kgTotal: lineKg,
            hasWeight,
            unitLabel,
            revenue: lineRevenue,
          });
        }
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
  }, [filteredBills]);

  const periodLabel =
    period === 'today'
      ? 'Today'
      : period === '7days'
        ? 'Last 7 Days'
        : period === '30days'
          ? 'Last 30 Days'
          : `${fromDate || '...'} to ${toDate || '...'}`;

  return (
    <div className="space-y-5">
      {/* Header & Quick Period Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1A1A1D]">
            Sales &amp; Catering Overview
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500">
            Showing performance for <span className="font-semibold text-[#D9821B]">{periodLabel}</span>
          </p>
        </div>

        {/* Period Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'today', label: 'Today' },
              { id: '7days', label: 'Last 7 Days' },
              { id: '30days', label: 'Last 30 Days' },
              { id: 'custom', label: 'Custom Dates' },
            ] as { id: DashboardPeriod; label: string }[]
          ).map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                period === p.id
                  ? 'bg-[#1A1A1D] text-white shadow-md'
                  : 'bg-white text-zinc-700 border border-zinc-200 hover:border-[#D9821B]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Date Range Picker */}
      {period === 'custom' && (
        <div className="bg-white rounded-2xl p-4 border border-zinc-200 shadow-xs flex flex-wrap items-end gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#D9821B] w-full sm:w-auto">
            <Calendar className="w-4 h-4" />
            <span>Custom Range:</span>
          </div>
          <label className="flex flex-col gap-1 text-xs font-semibold text-zinc-600">
            From Date
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-zinc-300 bg-zinc-50 text-sm font-semibold text-[#1A1A1D]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-zinc-600">
            To Date
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-zinc-300 bg-zinc-50 text-sm font-semibold text-[#1A1A1D]"
            />
          </label>
        </div>
      )}

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* KPI 1: Total Sales & Bills */}
        <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Total Sales ({periodLabel})
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1D] mt-1">
                {formatRs(kpis.totalSales)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#D9821B]/15 text-[#D9821B]">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-600">
              <Receipt className="w-4 h-4 text-[#D9821B]" />
              {kpis.billsCount} {kpis.billsCount === 1 ? 'Bill' : 'Bills'} Generated
            </span>
            <button
              onClick={() => onNavigate('pos')}
              className="font-bold text-[#D9821B] hover:underline flex items-center gap-1 cursor-pointer"
            >
              New Bill <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* KPI 2: Cash Received vs Pending Balance */}
        <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Cash Received vs. Pending
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1">
                {formatRs(kpis.cashReceived)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700">
              <Wallet className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-600">
              Pending Udhaar:{' '}
              <span
                className={`font-extrabold ${
                  kpis.pendingBalance > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {formatRs(kpis.pendingBalance)}
              </span>
            </span>
            <button
              onClick={() => onNavigate('ledgers')}
              className="font-bold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Ledgers <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* KPI 3: Upcoming Pakwan Bookings */}
        <div className="bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs flex flex-col justify-between sm:col-span-2 xl:col-span-1">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Upcoming Pakwan Bookings
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1D] mt-1">
                {kpis.upcomingPakwanCount}{' '}
                <span className="text-base font-bold text-zinc-500">
                  {kpis.upcomingPakwanCount === 1 ? 'Order' : 'Orders'}
                </span>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-100 text-[#D9821B]">
              <CalendarClock className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-600">Due Today &amp; Tomorrow</span>
            <button
              onClick={() => onNavigate('pakwan')}
              className="font-bold text-[#D9821B] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Manage Pakwan <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 7-Day Breakdown & Top-Selling Products Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Daily Breakdown (Last 7 Days) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-[#1A1A1D]">
                Last 7 Days Daily Breakdown
              </h3>
              <p className="text-xs text-zinc-500">Day-by-day sales volume &amp; bill count</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-[#B86B11] text-xs font-bold">
              7-Day Trend
            </span>
          </div>

          <div className="space-y-3">
            {sevenDayBreakdown.days.map((d) => {
              const pct = Math.round((d.total / sevenDayBreakdown.maxTotal) * 100);
              const isToday = d.dateKey === todayKey;
              return (
                <div key={d.dateKey} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-bold ${
                        isToday ? 'text-[#D9821B]' : 'text-zinc-700'
                      }`}
                    >
                      {d.label}{' '}
                      <span className="font-normal text-zinc-400">({d.count} bills)</span>
                    </span>
                    <span className="font-extrabold text-[#1A1A1D]">{formatRs(d.total)}</span>
                  </div>
                  <div className="h-3 w-full bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isToday ? 'bg-[#D9821B]' : 'bg-[#1A1A1D]/80'
                      }`}
                      style={{ width: `${Math.max(pct, d.total > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top-Selling Products Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-[#1A1A1D] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#D9821B]" />
                Top-Selling Products
              </h3>
              <p className="text-xs text-zinc-500">By weight / quantity &amp; revenue ({periodLabel})</p>
            </div>
          </div>

          {topProducts.length === 0 ? (
            <div className="py-10 text-center text-sm text-zinc-400">
              No sales recorded in this period yet.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {topProducts.map((item, idx) => (
                <div
                  key={item.key}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        idx === 0
                          ? 'bg-[#D9821B] text-white'
                          : idx === 1
                            ? 'bg-[#1A1A1D] text-white'
                            : 'bg-zinc-100 text-zinc-700'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1A1A1D] truncate">{item.name}</p>
                      <p className="text-xs text-zinc-500 font-semibold">
                        {item.hasWeight
                          ? `${formatQty(item.kgTotal)} kg sold`
                          : `${formatQty(item.qtyTotal)} ${item.unitLabel} sold`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-emerald-700">
                      {formatRs(item.revenue)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
