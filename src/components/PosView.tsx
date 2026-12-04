import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  X,
  Utensils,
  Package,
  Bike,
} from 'lucide-react';
import { MENU_CATEGORIES } from '../data/menu';
import type {
  Bill,
  BillType,
  CartItem,
  ItemUnit,
  MenuCategory,
  MenuItem,
  PortionType,
} from '../types';
import { formatRs, uid } from '../utils/format';

interface PosViewProps {
  menuItems: MenuItem[];
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  onCompleteBill: (billData: Omit<Bill, 'id' | 'billNumber' | 'createdAt'>) => Bill;
  onShowReceipt: (bill: Bill) => void;
}

const CUSTOM_DAIG_PRESETS: { name: string; unit: ItemUnit; price: number }[] = [
  { name: 'Chicken Biryani 10 KG Daig', unit: 'Daig', price: 9500 },
  { name: 'Beef Biryani 10 KG Daig', unit: 'Daig', price: 11000 },
  { name: 'Daig Packing / Raita / Salad', unit: 'Daig', price: 800 },
  { name: 'Zarda 5 KG Daig', unit: 'Daig', price: 4500 },
];

export const PosView: React.FC<PosViewProps> = ({
  menuItems,
  cart,
  setCart,
  onCompleteBill,
  onShowReceipt,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  // Per-card portion selection for BBQ items with Half option
  const [cardPortions, setCardPortions] = useState<Record<string, 'Full' | 'Half'>>({});

  // Mobile cart drawer toggle
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Custom / Daig modal state
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState('1');
  const [customUnit, setCustomUnit] = useState<ItemUnit>('Daig');
  const [customPrice, setCustomPrice] = useState('');

  // Checkout state
  const [billType, setBillType] = useState<BillType>('Dine-In');
  const [discountInput, setDiscountInput] = useState('');
  const [cashInput, setCashInput] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (!item.isActive) return false;
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const addMenuItemToCart = (item: MenuItem, forcedPortion?: 'Full' | 'Half') => {
    const hasHalf = item.halfPrice !== null;
    const chosenPortion: PortionType = hasHalf
      ? forcedPortion || cardPortions[item.id] || 'Full'
      : item.category === 'BBQ & Tikka'
        ? 'Full'
        : 'Standard';

    const price =
      chosenPortion === 'Half' && item.halfPrice !== null ? item.halfPrice : item.fullPrice;

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (c) => c.menuItemId === item.id && c.portion === chosenPortion && c.unitPrice === price
      );
      if (existingIdx >= 0) {
        return prev.map((c, idx) =>
          idx === existingIdx ? { ...c, quantity: Math.round((c.quantity + 1) * 100) / 100 } : c
        );
      }
      return [
        ...prev,
        {
          lineId: uid('line'),
          menuItemId: item.id,
          name: item.name,
          category: item.category,
          portion: chosenPortion,
          quantity: 1,
          unit: item.defaultUnit,
          unitPrice: price,
          halfPriceAvailable: item.halfPrice,
          fullPriceRef: item.fullPrice,
          weightKgPerUnit: item.weightKgPerUnit,
          analyticsGroup: item.analyticsGroup,
        },
      ];
    });
  };

  const updateCartRow = (lineId: string, patch: Partial<CartItem>) => {
    setCart((prev) => prev.map((c) => (c.lineId === lineId ? { ...c, ...patch } : c)));
  };

  const toggleCartRowPortion = (row: CartItem) => {
    if (row.halfPriceAvailable === null) return;
    const nextPortion: PortionType = row.portion === 'Full' ? 'Half' : 'Full';
    const nextPrice = nextPortion === 'Half' ? row.halfPriceAvailable : row.fullPriceRef;
    updateCartRow(row.lineId, { portion: nextPortion, unitPrice: nextPrice });
  };

  const removeCartRow = (lineId: string) => {
    setCart((prev) => prev.filter((c) => c.lineId !== lineId));
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(customQty) || 1;
    const price = parseFloat(customPrice) || 0;
    if (!customName.trim()) return;

    setCart((prev) => [
      ...prev,
      {
        lineId: uid('custom'),
        name: customName.trim(),
        category: 'Custom / Daig',
        portion: 'Standard',
        quantity: qty,
        unit: customUnit,
        unitPrice: price,
        halfPriceAvailable: null,
        fullPriceRef: price,
        weightKgPerUnit: customUnit === 'KG' ? 1 : undefined,
        isCustom: true,
      },
    ]);
    setCustomName('');
    setCustomQty('1');
    setCustomPrice('');
    setCustomModalOpen(false);
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
    [cart]
  );
  const discount = Math.max(0, Math.min(subtotal, parseFloat(discountInput) || 0));
  const netTotal = Math.max(0, Math.round(subtotal - discount));
  const cashReceivedRaw = cashInput === '' ? netTotal : Math.max(0, parseFloat(cashInput) || 0);
  const cashApplied = Math.min(cashReceivedRaw, netTotal);
  const changeReturned = Math.max(0, Math.round(cashReceivedRaw - netTotal));
  const pendingBalance = Math.max(0, Math.round(netTotal - cashApplied));

  const handleCheckout = (printAfter: boolean) => {
    if (cart.length === 0) return;

    const paymentStatus =
      pendingBalance === 0 ? 'Paid' : cashApplied > 0 ? 'Partial' : 'Unpaid';

    const newBill = onCompleteBill({
      billType,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      items: cart,
      subtotal: Math.round(subtotal),
      discount: Math.round(discount),
      total: netTotal,
      cashReceived: Math.round(cashApplied),
      changeReturned,
      pendingBalance,
      paymentStatus,
      payments:
        cashApplied > 0
          ? [{ id: uid('pay'), amount: Math.round(cashApplied), date: new Date().toISOString() }]
          : [],
    });

    setCart([]);
    setDiscountInput('');
    setCashInput('');
    setCustomerName('');
    setCustomerPhone('');
    setMobileCartOpen(false);

    if (printAfter) {
      onShowReceipt(newBill);
    }
  };

  const totalItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const renderCartContent = () => (
    <div className="flex flex-col h-full">
      {/* Bill Type Selector */}
      <div className="p-3 sm:p-4 border-b border-zinc-200 bg-zinc-50/80 space-y-3">
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'Dine-In', icon: Utensils },
              { id: 'Takeaway', icon: Package },
              { id: 'Delivery', icon: Bike },
            ] as { id: BillType; icon: React.ElementType }[]
          ).map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setBillType(id)}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                billType === id
                  ? 'bg-[#1A1A1D] text-white shadow'
                  : 'bg-white text-zinc-600 border border-zinc-200 hover:border-[#D9821B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {id}
            </button>
          ))}
        </div>

        {/* Optional Customer Info */}
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Customer Name (optional)"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold focus:outline-none focus:border-[#D9821B]"
          />
          <input
            type="tel"
            placeholder="Phone (for Udhaar)"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            className="px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold focus:outline-none focus:border-[#D9821B]"
          />
        </div>
      </div>

      {/* Cart Lines */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5 min-h-[180px]">
        {cart.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-10 text-zinc-400">
            <ShoppingBag className="w-10 h-10 mb-2 opacity-40" />
            <p className="text-sm font-bold text-zinc-500">Cart is empty</p>
            <p className="text-xs mt-0.5">Tap any menu item or + Custom / Daig Item</p>
          </div>
        ) : (
          cart.map((row) => (
            <div
              key={row.lineId}
              className="bg-zinc-50 border border-zinc-200/90 rounded-xl p-2.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#1A1A1D] leading-snug">
                    {row.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    {row.halfPriceAvailable !== null ? (
                      <button
                        type="button"
                        onClick={() => toggleCartRowPortion(row)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold cursor-pointer transition-colors ${
                          row.portion === 'Half'
                            ? 'bg-amber-100 text-[#B86B11] border border-amber-300'
                            : 'bg-[#1A1A1D] text-white'
                        }`}
                      >
                        {row.portion.toUpperCase()} (Tap to switch)
                      </button>
                    ) : row.portion !== 'Standard' ? (
                      <span className="px-2 py-0.5 rounded-md bg-zinc-200 text-zinc-700 text-[10px] font-bold">
                        {row.portion}
                      </span>
                    ) : null}
                    <span className="text-[11px] font-semibold text-zinc-500">
                      Unit: {row.unit}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeCartRow(row.lineId)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer shrink-0"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Qty & Editable Price Row */}
              <div className="flex items-center justify-between gap-2 pt-1">
                {/* Qty Stepper + Decimal Input */}
                <div className="flex items-center bg-white border border-zinc-300 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.max(0.25, Math.round((row.quantity - 1) * 100) / 100);
                      updateCartRow(row.lineId, { quantity: next });
                    }}
                    className="w-9 h-9 flex items-center justify-center hover:bg-zinc-100 active:bg-zinc-200 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    value={row.quantity}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!Number.isNaN(val) && val > 0) {
                        updateCartRow(row.lineId, { quantity: val });
                      }
                    }}
                    className="w-14 text-center text-sm font-extrabold text-[#1A1A1D] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateCartRow(row.lineId, {
                        quantity: Math.round((row.quantity + 1) * 100) / 100,
                      })
                    }
                    className="w-9 h-9 flex items-center justify-center hover:bg-zinc-100 active:bg-zinc-200 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Editable Unit Price */}
                <div className="flex items-center gap-1 bg-white border border-zinc-300 rounded-xl px-2 h-9">
                  <span className="text-[11px] font-bold text-zinc-400">Rs.</span>
                  <input
                    type="number"
                    min="0"
                    value={row.unitPrice}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      updateCartRow(row.lineId, {
                        unitPrice: Number.isNaN(val) ? 0 : Math.max(0, val),
                      });
                    }}
                    className="w-16 text-right text-sm font-bold text-[#1A1A1D] focus:outline-none"
                    title="Override unit price"
                  />
                </div>

                {/* Line Total */}
                <div className="text-right min-w-[74px]">
                  <p className="text-sm font-extrabold text-[#1A1A1D]">
                    {formatRs(row.quantity * row.unitPrice)}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Totals & Payment Footer */}
      <div className="p-3 sm:p-4 border-t border-zinc-200 bg-white space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] font-bold text-zinc-500">Discount (Rs.)</span>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
              className="mt-0.5 w-full px-3 py-2 rounded-xl border border-zinc-300 text-sm font-bold focus:outline-none focus:border-[#D9821B]"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-bold text-zinc-500">
              Cash Received (Blank = Exact)
            </span>
            <input
              type="number"
              min="0"
              placeholder={String(netTotal)}
              value={cashInput}
              onChange={(e) => setCashInput(e.target.value)}
              className="mt-0.5 w-full px-3 py-2 rounded-xl border border-zinc-300 text-sm font-bold focus:outline-none focus:border-emerald-600"
            />
          </label>
        </div>

        {/* Quick Cash Pills */}
        {cart.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCashInput('')}
              className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-xs font-bold cursor-pointer"
            >
              Exact
            </button>
            {[500, 1000, 2000, 5000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setCashInput(String(amt))}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-xs font-bold cursor-pointer"
              >
                {amt}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCashInput('0')}
              className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold cursor-pointer"
            >
              Udhaar (0)
            </button>
          </div>
        )}

        <div className="bg-[#1A1A1D] text-white rounded-xl p-3 space-y-1">
          <div className="flex justify-between text-xs text-zinc-300">
            <span>Subtotal</span>
            <span>{formatRs(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-xs text-rose-400">
              <span>Discount</span>
              <span>-{formatRs(discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-extrabold pt-1 border-t border-white/15">
            <span>NET TOTAL</span>
            <span className="text-[#D9821B]">{formatRs(netTotal)}</span>
          </div>
          {cart.length > 0 && changeReturned > 0 && (
            <div className="flex justify-between text-xs font-bold text-emerald-400">
              <span>Change to Return</span>
              <span>{formatRs(changeReturned)}</span>
            </div>
          )}
          {cart.length > 0 && pendingBalance > 0 && (
            <div className="flex justify-between text-xs font-bold text-rose-400">
              <span>Pending Udhaar Balance</span>
              <span>{formatRs(pendingBalance)}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-5 gap-2">
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => handleCheckout(false)}
            className="col-span-2 py-3.5 rounded-xl bg-zinc-200 hover:bg-zinc-300 disabled:opacity-40 text-[#1A1A1D] font-extrabold text-xs sm:text-sm cursor-pointer disabled:cursor-not-allowed"
          >
            Save Only
          </button>
          <button
            type="button"
            disabled={cart.length === 0}
            onClick={() => handleCheckout(true)}
            className="col-span-3 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="w-4 h-4" />
            Complete &amp; Receipt
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-5 items-start">
      {/* Left: Menu Selection */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        {/* Search & + Custom / Daig Button */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Biryani, Tikka, Roll, Kabab..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-zinc-200 text-sm font-semibold focus:outline-none focus:border-[#D9821B] shadow-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setCustomModalOpen(true)}
            className="px-4 py-3 rounded-xl bg-[#D9821B] hover:bg-[#B86B11] text-white font-extrabold text-sm shadow-md shadow-[#D9821B]/25 flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            + Custom / Daig Item
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(['All', ...MENU_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#1A1A1D] text-white shadow'
                  : 'bg-white text-zinc-700 border border-zinc-200 hover:border-[#D9821B]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
          {filteredMenu.map((item) => {
            const hasHalf = item.halfPrice !== null;
            const selectedPortion = cardPortions[item.id] || 'Full';
            const displayPrice =
              hasHalf && selectedPortion === 'Half' ? item.halfPrice! : item.fullPrice;

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-zinc-200/90 p-3 shadow-xs hover:border-[#D9821B] transition-all flex flex-col justify-between gap-2.5"
              >
                <div>
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    {item.category}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#1A1A1D] leading-snug mt-0.5">
                    {item.name}
                  </h3>
                </div>

                {/* 1-Tap FULL / HALF Toggle for BBQ items that support Half */}
                {hasHalf && (
                  <div className="grid grid-cols-2 gap-1 bg-zinc-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() =>
                        setCardPortions((prev) => ({ ...prev, [item.id]: 'Full' }))
                      }
                      className={`py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-all ${
                        selectedPortion === 'Full'
                          ? 'bg-[#1A1A1D] text-white shadow-xs'
                          : 'text-zinc-600'
                      }`}
                    >
                      FULL {item.fullPrice}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCardPortions((prev) => ({ ...prev, [item.id]: 'Half' }))
                      }
                      className={`py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-all ${
                        selectedPortion === 'Half'
                          ? 'bg-[#D9821B] text-white shadow-xs'
                          : 'text-zinc-600'
                      }`}
                    >
                      HALF {item.halfPrice}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => addMenuItemToCart(item)}
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-[#D9821B] text-[#B86B11] hover:text-white border border-amber-200/80 hover:border-[#D9821B] font-extrabold text-sm flex items-center justify-between transition-all active:scale-[0.98] cursor-pointer"
                >
                  <span>{formatRs(displayPrice)}</span>
                  <span className="inline-flex items-center gap-0.5 text-xs">
                    <Plus className="w-4 h-4" /> Add
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Desktop Sticky Cart Panel */}
      <div className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-6 bg-white rounded-2xl border border-zinc-200 shadow-lg overflow-hidden max-h-[calc(100vh-3rem)]">
        <div className="px-4 py-3 bg-[#1A1A1D] text-white flex items-center justify-between">
          <span className="font-extrabold text-sm flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#D9821B]" />
            Current Bill ({cart.length} lines)
          </span>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setCart([])}
              className="text-xs text-rose-400 hover:underline font-bold cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        {renderCartContent()}
      </div>

      {/* Mobile Floating Cart Bar */}
      {cart.length > 0 && !mobileCartOpen && (
        <div className="lg:hidden fixed bottom-[76px] inset-x-3 z-20 no-print">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-700 active:scale-[0.98] text-white shadow-2xl shadow-emerald-900/30 border border-emerald-400/30 flex items-center justify-between font-extrabold cursor-pointer transition-transform"
          >
            <span className="flex items-center gap-2 text-sm">
              <ShoppingBag className="w-5 h-5" />
              View Cart ({Math.round(totalItemsCount * 100) / 100} items)
            </span>
            <span className="text-base bg-white/15 px-3 py-1 rounded-xl">
              {formatRs(netTotal)} →
            </span>
          </button>
        </div>
      )}

      {/* Mobile Full-Height Cart Sheet */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/60 flex flex-col justify-end no-print">
          <div className="bg-white rounded-t-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3.5 bg-[#1A1A1D] text-white flex items-center justify-between">
              <span className="font-extrabold text-sm flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#D9821B]" />
                Current Bill ({cart.length} lines)
              </span>
              <div className="flex items-center gap-3">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="text-xs text-rose-400 font-bold cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(false)}
                  className="p-1 rounded-lg bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            {renderCartContent()}
          </div>
        </div>
      )}

      {/* Custom / Daig Item Modal */}
      {customModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-4 py-3.5 bg-[#1A1A1D] text-white flex items-center justify-between">
              <h3 className="font-extrabold text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D9821B]" />
                Add Custom / Daig Item
              </h3>
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomItem} className="p-4 space-y-3.5">
              {/* Quick Daig Presets */}
              <div>
                <p className="text-[11px] font-bold text-zinc-500 uppercase mb-1.5">
                  Quick Daig / Catering Templates
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CUSTOM_DAIG_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setCustomName(p.name);
                        setCustomUnit(p.unit);
                        setCustomPrice(String(p.price));
                        setCustomQty('1');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-[#B86B11] text-xs font-bold border border-amber-200 cursor-pointer"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-zinc-700">Item / Daig Description</span>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Chicken Biryani 10 KG Daig"
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-semibold focus:outline-none focus:border-[#D9821B]"
                />
              </label>

              <div className="grid grid-cols-3 gap-2.5">
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Quantity</span>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={customQty}
                    onChange={(e) => setCustomQty(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-bold focus:outline-none focus:border-[#D9821B]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Unit</span>
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value as ItemUnit)}
                    className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-zinc-300 text-sm font-bold bg-white focus:outline-none focus:border-[#D9821B]"
                  >
                    <option value="Daig">Daig</option>
                    <option value="KG">KG</option>
                    <option value="Gram">Gram</option>
                    <option value="Plate">Plate</option>
                    <option value="Pcs">Pcs</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Rate (Rs.)</span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    placeholder="9500"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-bold focus:outline-none focus:border-[#D9821B]"
                  />
                </label>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setCustomModalOpen(false)}
                  className="flex-1 py-3 rounded-xl bg-zinc-100 font-bold text-sm text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-[#D9821B] hover:bg-[#B86B11] text-white font-extrabold text-sm cursor-pointer"
                >
                  Add to Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
