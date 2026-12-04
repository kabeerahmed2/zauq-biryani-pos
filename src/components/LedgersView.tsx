import React, { useMemo, useState } from 'react';
import { Search, Printer, Wallet, Trash2, ReceiptText, X } from 'lucide-react';
import type { Bill } from '../types';
import { formatDisplayDateTime, formatQty, formatRs } from '../utils/format';

interface LedgersViewProps {
  bills: Bill[];
  onRecordPayment: (billId: string, amount: number, note?: string) => void;
  onDeleteBill: (billId: string) => void;
  onShowReceipt: (bill: Bill) => void;
}

export const LedgersView: React.FC<LedgersViewProps> = ({
  bills,
  onRecordPayment,
  onDeleteBill,
  onShowReceipt,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid' | 'Dine-In' | 'Takeaway' | 'Delivery'>('all');
  const [paymentBill, setPaymentBill] = useState<Bill | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills.filter((b) => {
      if (filter === 'pending' && b.pendingBalance <= 0) return false;
      if (filter === 'paid' && b.pendingBalance > 0) return false;
      if (
        (filter === 'Dine-In' || filter === 'Takeaway' || filter === 'Delivery') &&
        b.billType !== filter
      ) {
        return false;
      }
      if (q) {
        const hay = `${b.billNumber} ${b.customerName || ''} ${b.customerPhone || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bills, search, filter]);

  const totals = useMemo(() => {
    return filteredBills.reduce(
      (acc, b) => {
        acc.billed += b.total;
        acc.received += b.cashReceived;
        acc.pending += b.pendingBalance;
        return acc;
      },
      { billed: 0, received: 0, pending: 0 }
    );
  }, [filteredBills]);

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentBill) return;
    const amt = parseFloat(payAmount) || 0;
    if (amt <= 0) return;
    onRecordPayment(paymentBill.id, amt, payNote.trim() || undefined);
    setPaymentBill(null);
    setPayAmount('');
    setPayNote('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#1A1A1D]">
          Bills &amp; Customer Ledgers
        </h2>
        <p className="text-xs sm:text-sm text-zinc-500">
          Track all counter bills, settle Udhaar / partial catering balances, and reprint receipts
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-white rounded-2xl p-3.5 border border-zinc-200/80 shadow-xs">
          <p className="text-[11px] font-bold text-zinc-500 uppercase">Total Billed</p>
          <p className="text-base sm:text-xl font-extrabold text-[#1A1A1D] mt-0.5">
            {formatRs(totals.billed)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-zinc-200/80 shadow-xs">
          <p className="text-[11px] font-bold text-zinc-500 uppercase">Cash Received</p>
          <p className="text-base sm:text-xl font-extrabold text-emerald-700 mt-0.5">
            {formatRs(totals.received)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-zinc-200/80 shadow-xs">
          <p className="text-[11px] font-bold text-zinc-500 uppercase">Pending Udhaar</p>
          <p
            className={`text-base sm:text-xl font-extrabold mt-0.5 ${
              totals.pending > 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {formatRs(totals.pending)}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Bill # (e.g., ZQ-1002), customer name, or phone..."
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-zinc-200 text-sm font-semibold focus:outline-none focus:border-[#D9821B]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'All Bills' },
              { id: 'pending', label: 'Pending / Udhaar' },
              { id: 'paid', label: 'Paid' },
              { id: 'Dine-In', label: 'Dine-In' },
              { id: 'Takeaway', label: 'Takeaway' },
              { id: 'Delivery', label: 'Delivery' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                filter === f.id
                  ? 'bg-[#1A1A1D] text-white shadow'
                  : 'bg-white text-zinc-700 border border-zinc-200 hover:border-[#D9821B]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bills List */}
      {filteredBills.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-zinc-200 text-zinc-400">
          <ReceiptText className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="font-bold text-zinc-600">No bills found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBills.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-zinc-200/90 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-[#1A1A1D] text-white">
                    {b.billNumber}
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">
                    {b.billType}
                  </span>
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                      b.paymentStatus === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : b.paymentStatus === 'Partial'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {b.paymentStatus}
                  </span>
                  <span className="text-xs text-zinc-400 font-medium">
                    {formatDisplayDateTime(b.createdAt)}
                  </span>
                </div>

                {b.customerName && (
                  <p className="text-sm font-extrabold text-[#1A1A1D]">
                    {b.customerName}{' '}
                    {b.customerPhone && (
                      <span className="text-xs font-semibold text-zinc-500">
                        • {b.customerPhone}
                      </span>
                    )}
                  </p>
                )}

                <p className="text-xs text-zinc-600 truncate">
                  {b.items
                    .map(
                      (i) =>
                        `${i.name}${i.portion !== 'Standard' ? ` (${i.portion})` : ''} × ${formatQty(i.quantity)}`
                    )
                    .join(', ')}
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 shrink-0">
                <div className="text-left sm:text-right">
                  <p className="text-base font-extrabold text-[#1A1A1D]">
                    {formatRs(b.total)}
                  </p>
                  {b.pendingBalance > 0 ? (
                    <p className="text-xs font-extrabold text-rose-600">
                      Pending: {formatRs(b.pendingBalance)}
                    </p>
                  ) : (
                    <p className="text-xs font-bold text-emerald-600">
                      Paid: {formatRs(b.cashReceived)}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {b.pendingBalance > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentBill(b);
                        setPayAmount(String(b.pendingBalance));
                      }}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      Settle
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onShowReceipt(b)}
                    className="px-3 py-2 rounded-xl bg-[#1A1A1D] hover:bg-zinc-800 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete bill ${b.billNumber}?`)) {
                        onDeleteBill(b.id);
                      }
                    }}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                    aria-label="Delete bill"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Settle Payment Modal */}
      {paymentBill && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[#1A1A1D] text-white flex items-center justify-between">
              <h3 className="font-extrabold text-sm">
                Settle Balance ({paymentBill.billNumber})
              </h3>
              <button
                type="button"
                onClick={() => setPaymentBill(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmPayment} className="p-4 space-y-3">
              <p className="text-xs text-zinc-600">
                Pending Udhaar:{' '}
                <span className="font-extrabold text-rose-600">
                  {formatRs(paymentBill.pendingBalance)}
                </span>
              </p>
              <label className="block">
                <span className="text-xs font-bold text-zinc-700">Cash Received (Rs.)</span>
                <input
                  type="number"
                  min="1"
                  max={paymentBill.pendingBalance}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-extrabold"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-zinc-700">Note (optional)</span>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Received at counter"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-zinc-300 text-xs font-semibold"
                />
              </label>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm cursor-pointer"
              >
                Record Payment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
