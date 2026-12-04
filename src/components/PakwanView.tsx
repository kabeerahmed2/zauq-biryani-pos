import React, { useMemo, useState } from 'react';
import {
  Plus,
  ChefHat,
  Phone,
  Calendar,
  MapPin,
  Printer,
  Wallet,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, ItemUnit, PakwanBooking, PakwanStatus } from '../types';
import { addDays, formatQty, formatRs, toLocalDateKey, uid } from '../utils/format';

interface PakwanViewProps {
  bookings: PakwanBooking[];
  onAddBooking: (
    data: Omit<PakwanBooking, 'id' | 'bookingNumber' | 'createdAt'>
  ) => PakwanBooking;
  onUpdateStatus: (id: string, status: PakwanStatus) => void;
  onRecordPayment: (id: string, amount: number, note?: string) => void;
  onDeleteBooking: (id: string) => void;
  onShowSlip: (booking: PakwanBooking) => void;
}

const STATUS_BADGE: Record<PakwanStatus, string> = {
  Booked: 'bg-amber-100 text-amber-900 border-amber-300',
  Preparing: 'bg-sky-100 text-sky-900 border-sky-300',
  Ready: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Delivered: 'bg-zinc-200 text-zinc-800 border-zinc-300',
  Cancelled: 'bg-rose-100 text-rose-800 border-rose-300',
};

const QUICK_DAIG_ITEMS: { name: string; unit: ItemUnit; price: number }[] = [
  { name: 'Beef Biryani 10 KG Daig', unit: 'Daig', price: 11000 },
  { name: 'Chicken Biryani 10 KG Daig', unit: 'Daig', price: 9500 },
  { name: 'Zarda 5 KG Daig', unit: 'Daig', price: 4500 },
  { name: 'Daig Packing / Raita / Salad', unit: 'Daig', price: 800 },
];

export const PakwanView: React.FC<PakwanViewProps> = ({
  bookings,
  onAddBooking,
  onUpdateStatus,
  onRecordPayment,
  onDeleteBooking,
  onShowSlip,
}) => {
  const todayKey = toLocalDateKey(new Date());
  const tomorrowKey = toLocalDateKey(addDays(new Date(), 1));

  const [filter, setFilter] = useState<'all' | 'upcoming' | 'pending' | 'delivered'>('all');
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [paymentModal, setPaymentModal] = useState<PakwanBooking | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');

  // New Booking Form State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [dueDate, setDueDate] = useState(todayKey);
  const [dueTime, setDueTime] = useState('19:30');
  const [deliveryType, setDeliveryType] = useState<'Self-Pickup' | 'Delivery'>('Delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [advancePaid, setAdvancePaid] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<CartItem[]>([
    {
      lineId: uid('pk-i'),
      name: 'Beef Biryani 10 KG Daig',
      category: 'Custom / Daig',
      portion: 'Standard',
      quantity: 1,
      unit: 'Daig',
      unitPrice: 11000,
      halfPriceAvailable: null,
      fullPriceRef: 11000,
      isCustom: true,
    },
  ]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (filter === 'upcoming') {
        return (
          b.status !== 'Cancelled' &&
          b.status !== 'Delivered' &&
          (b.dueDate === todayKey || b.dueDate === tomorrowKey)
        );
      }
      if (filter === 'pending') return b.pendingBalance > 0 && b.status !== 'Cancelled';
      if (filter === 'delivered') return b.status === 'Delivered';
      return true;
    });
  }, [bookings, filter, todayKey, tomorrowKey]);

  const formTotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || items.length === 0) return;

    const adv = Math.max(0, Math.min(formTotal, parseFloat(advancePaid) || 0));
    const created = onAddBooking({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || 'N/A',
      dueDate,
      dueTime,
      deliveryType,
      deliveryAddress: deliveryType === 'Delivery' ? deliveryAddress.trim() : undefined,
      items,
      totalAmount: Math.round(formTotal),
      advancePaid: Math.round(adv),
      pendingBalance: Math.round(formTotal - adv),
      status: 'Booked',
      payments:
        adv > 0
          ? [{ id: uid('pkpay'), amount: Math.round(adv), date: new Date().toISOString(), note: 'Booking advance' }]
          : [],
      notes: notes.trim() || undefined,
    });

    setNewModalOpen(false);
    setCustomerName('');
    setCustomerPhone('');
    setDeliveryAddress('');
    setAdvancePaid('');
    setNotes('');
    onShowSlip(created);
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModal) return;
    const amt = parseFloat(payAmount) || 0;
    if (amt <= 0) return;
    onRecordPayment(paymentModal.id, amt, payNote.trim() || undefined);
    setPaymentModal(null);
    setPayAmount('');
    setPayNote('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1A1A1D]">
            Pakwan &amp; Daig Bookings
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500">
            Schedule bulk daigs, track advances, and manage catering deliveries
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewModalOpen(true)}
          className="px-4 py-3 rounded-xl bg-[#D9821B] hover:bg-[#B86B11] text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Pakwan Booking
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: `All (${bookings.length})` },
            { id: 'upcoming', label: 'Due Today & Tomorrow' },
            { id: 'pending', label: 'Pending Balance' },
            { id: 'delivered', label: 'Delivered' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all ${
              filter === tab.id
                ? 'bg-[#1A1A1D] text-white shadow'
                : 'bg-white text-zinc-700 border border-zinc-200 hover:border-[#D9821B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-zinc-200 text-zinc-400">
          <ChefHat className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="font-bold text-zinc-600">No Pakwan bookings match this filter</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBookings.map((pk) => (
            <div
              key={pk.id}
              className="bg-white rounded-2xl border border-zinc-200/90 p-4 shadow-xs flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-[#1A1A1D] text-white">
                        {pk.bookingNumber}
                      </span>
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[pk.status]}`}
                      >
                        {pk.status}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#1A1A1D] mt-1.5">
                      {pk.customerName}
                    </h3>
                  </div>

                  <select
                    value={pk.status}
                    onChange={(e) => onUpdateStatus(pk.id, e.target.value as PakwanStatus)}
                    className="px-2.5 py-1.5 rounded-xl border border-zinc-300 text-xs font-bold bg-zinc-50 cursor-pointer"
                  >
                    <option value="Booked">Booked</option>
                    <option value="Preparing">Preparing</option>
                    <option value="Ready">Ready</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600 font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-[#D9821B]" />
                    {pk.customerPhone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#D9821B]" />
                    {pk.dueDate === todayKey
                      ? 'Today'
                      : pk.dueDate === tomorrowKey
                        ? 'Tomorrow'
                        : pk.dueDate}{' '}
                    • {pk.dueTime}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#D9821B]" />
                    {pk.deliveryType}
                    {pk.deliveryAddress ? `: ${pk.deliveryAddress}` : ''}
                  </span>
                </div>

                {/* Items summary */}
                <div className="bg-zinc-50 rounded-xl p-2.5 space-y-1 border border-zinc-100">
                  {pk.items.map((it) => (
                    <div key={it.lineId} className="flex justify-between text-xs">
                      <span className="font-bold text-zinc-800">
                        {it.name}{' '}
                        <span className="font-semibold text-zinc-500">
                          ({formatQty(it.quantity)} {it.unit})
                        </span>
                      </span>
                      <span className="font-extrabold text-[#1A1A1D]">
                        {formatRs(it.quantity * it.unitPrice)}
                      </span>
                    </div>
                  ))}
                </div>
                {pk.notes && (
                  <p className="text-xs text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg font-medium">
                    Note: {pk.notes}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-zinc-100 space-y-2.5">
                <div className="grid grid-cols-3 gap-2 text-center bg-zinc-50 rounded-xl p-2">
                  <div>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase">Total</p>
                    <p className="text-xs sm:text-sm font-extrabold text-[#1A1A1D]">
                      {formatRs(pk.totalAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase">Advance</p>
                    <p className="text-xs sm:text-sm font-extrabold text-emerald-700">
                      {formatRs(pk.advancePaid)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase">Balance</p>
                    <p
                      className={`text-xs sm:text-sm font-extrabold ${
                        pk.pendingBalance > 0 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {formatRs(pk.pendingBalance)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {pk.pendingBalance > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentModal(pk);
                        setPayAmount(String(pk.pendingBalance));
                      }}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      Receive Payment
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onShowSlip(pk)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-[#1A1A1D] hover:bg-zinc-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Slip
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete booking ${pk.bookingNumber}?`)) {
                        onDeleteBooking(pk.id);
                      }
                    }}
                    className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                    aria-label="Delete booking"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Pakwan Booking Modal */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-auto">
            <div className="px-4 py-3.5 bg-[#1A1A1D] text-white flex items-center justify-between">
              <h3 className="font-extrabold text-sm flex items-center gap-2">
                <ChefHat className="w-4 h-4 text-[#D9821B]" />
                New Pakwan / Daig Booking
              </h3>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBooking} className="p-4 space-y-3.5 max-h-[82vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Customer Name *</span>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Haji Imran"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-semibold"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Phone Number</span>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-semibold"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Due Date</span>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-zinc-300 text-xs font-bold"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Due Time</span>
                  <input
                    type="time"
                    required
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-zinc-300 text-xs font-bold"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Method</span>
                  <select
                    value={deliveryType}
                    onChange={(e) =>
                      setDeliveryType(e.target.value as 'Self-Pickup' | 'Delivery')
                    }
                    className="mt-1 w-full px-2 py-2.5 rounded-xl border border-zinc-300 text-xs font-bold bg-white"
                  >
                    <option value="Delivery">Delivery</option>
                    <option value="Self-Pickup">Self-Pickup</option>
                  </select>
                </label>
              </div>

              {deliveryType === 'Delivery' && (
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Delivery Address</span>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Street, block, landmark..."
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-semibold"
                  />
                </label>
              )}

              {/* Quick Add Daig Presets */}
              <div>
                <span className="text-xs font-bold text-zinc-700 block mb-1.5">
                  Quick Add Daig / Catering Line
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_DAIG_ITEMS.map((q) => (
                    <button
                      key={q.name}
                      type="button"
                      onClick={() =>
                        setItems((prev) => [
                          ...prev,
                          {
                            lineId: uid('pk-i'),
                            name: q.name,
                            category: 'Custom / Daig',
                            portion: 'Standard',
                            quantity: 1,
                            unit: q.unit,
                            unitPrice: q.price,
                            halfPriceAvailable: null,
                            fullPriceRef: q.price,
                            isCustom: true,
                          },
                        ])
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-[#B86B11] text-xs font-bold border border-amber-200 cursor-pointer"
                    >
                      + {q.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Editable Booking Items */}
              <div className="space-y-2">
                {items.map((it) => (
                  <div
                    key={it.lineId}
                    className="grid grid-cols-12 gap-1.5 items-center bg-zinc-50 p-2 rounded-xl border border-zinc-200"
                  >
                    <input
                      type="text"
                      value={it.name}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) =>
                            x.lineId === it.lineId ? { ...x, name: e.target.value } : x
                          )
                        )
                      }
                      className="col-span-5 px-2 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-bold"
                    />
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      value={it.quantity}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) =>
                            x.lineId === it.lineId
                              ? { ...x, quantity: parseFloat(e.target.value) || 1 }
                              : x
                          )
                        )
                      }
                      className="col-span-2 px-2 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-bold text-center"
                    />
                    <input
                      type="number"
                      min="0"
                      value={it.unitPrice}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) =>
                            x.lineId === it.lineId
                              ? { ...x, unitPrice: parseFloat(e.target.value) || 0 }
                              : x
                          )
                        )
                      }
                      className="col-span-4 px-2 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-bold text-right"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((x) => x.lineId !== it.lineId))
                      }
                      className="col-span-1 flex justify-center text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-zinc-100 rounded-xl p-3">
                  <span className="text-[11px] font-bold text-zinc-500">Total Amount</span>
                  <p className="text-base font-extrabold text-[#1A1A1D]">
                    {formatRs(formTotal)}
                  </p>
                </div>
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Advance Paid (Rs.)</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={advancePaid}
                    onChange={(e) => setAdvancePaid(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-bold"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-zinc-700">Cooking / Spice Notes</span>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Medium spice, extra raita..."
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-zinc-300 text-xs font-semibold"
                />
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewModalOpen(false)}
                  className="flex-1 py-3 rounded-xl bg-zinc-100 font-bold text-sm text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm cursor-pointer"
                >
                  Save &amp; Print Slip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receive Payment Modal */}
      {paymentModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[#1A1A1D] text-white flex items-center justify-between">
              <h3 className="font-extrabold text-sm">
                Receive Payment ({paymentModal.bookingNumber})
              </h3>
              <button
                type="button"
                onClick={() => setPaymentModal(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmPayment} className="p-4 space-y-3">
              <p className="text-xs text-zinc-600">
                Pending Balance:{' '}
                <span className="font-extrabold text-rose-600">
                  {formatRs(paymentModal.pendingBalance)}
                </span>
              </p>
              <label className="block">
                <span className="text-xs font-bold text-zinc-700">Amount Received (Rs.)</span>
                <input
                  type="number"
                  min="1"
                  max={paymentModal.pendingBalance}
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
                  placeholder="Cash at delivery"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-zinc-300 text-xs font-semibold"
                />
              </label>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm cursor-pointer"
              >
                Confirm Payment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
