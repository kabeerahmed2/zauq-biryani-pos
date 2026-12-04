import { useMemo, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { Layout } from './components/Layout';
import { LedgersView } from './components/LedgersView';
import { MenuView } from './components/MenuView';
import { PakwanView } from './components/PakwanView';
import { PosView } from './components/PosView';
import { ReceiptModal } from './components/ReceiptModal';
import { useZauqStore } from './store/useZauqStore';
import type { Bill, CartItem, NavTab, PakwanBooking } from './types';
import { addDays, toLocalDateKey } from './utils/format';

export function App() {
  const {
    menuItems,
    bills,
    pakwanBookings,
    addBill,
    recordBillPayment,
    deleteBill,
    addPakwanBooking,
    updatePakwanStatus,
    recordPakwanPayment,
    deletePakwanBooking,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    resetMenuToDefault,
  } = useZauqStore();

  const [activeTab, setActiveTab] = useState<NavTab>('pos');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [receiptBill, setReceiptBill] = useState<Bill | null>(null);
  const [receiptPakwan, setReceiptPakwan] = useState<PakwanBooking | null>(null);

  const todayKey = toLocalDateKey(new Date());
  const tomorrowKey = toLocalDateKey(addDays(new Date(), 1));

  const upcomingPakwanCount = useMemo(
    () =>
      pakwanBookings.filter(
        (pk) =>
          pk.status !== 'Cancelled' &&
          pk.status !== 'Delivered' &&
          (pk.dueDate === todayKey || pk.dueDate === tomorrowKey)
      ).length,
    [pakwanBookings, todayKey, tomorrowKey]
  );

  const pendingBillsCount = useMemo(
    () => bills.filter((b) => b.pendingBalance > 0).length,
    [bills]
  );

  const cartCount = useMemo(
    () => Math.round(cart.reduce((s, i) => s + i.quantity, 0) * 100) / 100,
    [cart]
  );

  return (
    <>
      <Layout
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cartCount={cartCount}
        upcomingPakwanCount={upcomingPakwanCount}
        pendingBillsCount={pendingBillsCount}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            bills={bills}
            pakwanBookings={pakwanBookings}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'pos' && (
          <PosView
            menuItems={menuItems}
            cart={cart}
            setCart={setCart}
            onCompleteBill={addBill}
            onShowReceipt={(bill) => {
              setReceiptPakwan(null);
              setReceiptBill(bill);
            }}
          />
        )}

        {activeTab === 'pakwan' && (
          <PakwanView
            bookings={pakwanBookings}
            onAddBooking={addPakwanBooking}
            onUpdateStatus={updatePakwanStatus}
            onRecordPayment={recordPakwanPayment}
            onDeleteBooking={deletePakwanBooking}
            onShowSlip={(pk) => {
              setReceiptBill(null);
              setReceiptPakwan(pk);
            }}
          />
        )}

        {activeTab === 'ledgers' && (
          <LedgersView
            bills={bills}
            onRecordPayment={recordBillPayment}
            onDeleteBill={deleteBill}
            onShowReceipt={(bill) => {
              setReceiptPakwan(null);
              setReceiptBill(bill);
            }}
          />
        )}

        {activeTab === 'menu' && (
          <MenuView
            menuItems={menuItems}
            onAddMenuItem={addMenuItem}
            onUpdateMenuItem={updateMenuItem}
            onDeleteMenuItem={deleteMenuItem}
            onResetMenu={resetMenuToDefault}
          />
        )}
      </Layout>

      {(receiptBill || receiptPakwan) && (
        <ReceiptModal
          bill={receiptBill}
          pakwan={receiptPakwan}
          onClose={() => {
            setReceiptBill(null);
            setReceiptPakwan(null);
          }}
        />
      )}
    </>
  );
}

export default App;
