import { useEffect, useState } from 'react';
import { INITIAL_MENU_ITEMS } from '../data/menu';
import { createSeedBills, createSeedPakwanBookings } from '../data/seed';
import type { Bill, MenuItem, PakwanBooking, PakwanStatus } from '../types';
import { uid } from '../utils/format';

const KEYS = {
  MENU: 'zauq_pos_menu_v1',
  BILLS: 'zauq_pos_bills_v1',
  PAKWAN: 'zauq_pos_pakwan_v1',
  BILL_SEQ: 'zauq_pos_bill_seq_v1',
  PAKWAN_SEQ: 'zauq_pos_pakwan_seq_v1',
};

function readStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // ignore corrupted storage
  }
  return fallback();
}

export function useZauqStore() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() =>
    readStorage(KEYS.MENU, () => INITIAL_MENU_ITEMS)
  );
  const [bills, setBills] = useState<Bill[]>(() =>
    readStorage(KEYS.BILLS, createSeedBills)
  );
  const [pakwanBookings, setPakwanBookings] = useState<PakwanBooking[]>(() =>
    readStorage(KEYS.PAKWAN, createSeedPakwanBookings)
  );
  const [billSeq, setBillSeq] = useState<number>(() =>
    readStorage(KEYS.BILL_SEQ, () => 1009)
  );
  const [pakwanSeq, setPakwanSeq] = useState<number>(() =>
    readStorage(KEYS.PAKWAN_SEQ, () => 204)
  );

  useEffect(() => {
    localStorage.setItem(KEYS.MENU, JSON.stringify(menuItems));
  }, [menuItems]);

  useEffect(() => {
    localStorage.setItem(KEYS.BILLS, JSON.stringify(bills));
  }, [bills]);

  useEffect(() => {
    localStorage.setItem(KEYS.PAKWAN, JSON.stringify(pakwanBookings));
  }, [pakwanBookings]);

  useEffect(() => {
    localStorage.setItem(KEYS.BILL_SEQ, JSON.stringify(billSeq));
  }, [billSeq]);

  useEffect(() => {
    localStorage.setItem(KEYS.PAKWAN_SEQ, JSON.stringify(pakwanSeq));
  }, [pakwanSeq]);

  const addBill = (newBillData: Omit<Bill, 'id' | 'billNumber' | 'createdAt'>): Bill => {
    const bill: Bill = {
      ...newBillData,
      id: uid('bill'),
      billNumber: `ZQ-${billSeq}`,
      createdAt: new Date().toISOString(),
    };
    setBillSeq((s) => s + 1);
    setBills((prev) => [bill, ...prev]);
    return bill;
  };

  const recordBillPayment = (billId: string, amount: number, note?: string) => {
    if (amount <= 0) return;
    setBills((prev) =>
      prev.map((b) => {
        if (b.id !== billId) return b;
        const applied = Math.min(amount, b.pendingBalance);
        const nextReceived = b.cashReceived + applied;
        const nextPending = Math.max(0, b.total - nextReceived);
        const nextStatus = nextPending === 0 ? 'Paid' : nextReceived > 0 ? 'Partial' : 'Unpaid';
        return {
          ...b,
          cashReceived: nextReceived,
          pendingBalance: nextPending,
          paymentStatus: nextStatus,
          payments: [
            ...b.payments,
            { id: uid('pay'), amount: applied, date: new Date().toISOString(), note },
          ],
        };
      })
    );
  };

  const deleteBill = (billId: string) => {
    setBills((prev) => prev.filter((b) => b.id !== billId));
  };

  const addPakwanBooking = (
    data: Omit<PakwanBooking, 'id' | 'bookingNumber' | 'createdAt'>
  ): PakwanBooking => {
    const booking: PakwanBooking = {
      ...data,
      id: uid('pk'),
      bookingNumber: `PK-${pakwanSeq}`,
      createdAt: new Date().toISOString(),
    };
    setPakwanSeq((s) => s + 1);
    setPakwanBookings((prev) => [booking, ...prev]);
    return booking;
  };

  const updatePakwanStatus = (bookingId: string, status: PakwanStatus) => {
    setPakwanBookings((prev) =>
      prev.map((pk) => (pk.id === bookingId ? { ...pk, status } : pk))
    );
  };

  const recordPakwanPayment = (bookingId: string, amount: number, note?: string) => {
    if (amount <= 0) return;
    setPakwanBookings((prev) =>
      prev.map((pk) => {
        if (pk.id !== bookingId) return pk;
        const applied = Math.min(amount, pk.pendingBalance);
        const nextPaid = pk.advancePaid + applied;
        const nextPending = Math.max(0, pk.totalAmount - nextPaid);
        return {
          ...pk,
          advancePaid: nextPaid,
          pendingBalance: nextPending,
          payments: [
            ...pk.payments,
            { id: uid('pkpay'), amount: applied, date: new Date().toISOString(), note },
          ],
        };
      })
    );
  };

  const deletePakwanBooking = (bookingId: string) => {
    setPakwanBookings((prev) => prev.filter((pk) => pk.id !== bookingId));
  };

  const addMenuItem = (item: Omit<MenuItem, 'id'>) => {
    setMenuItems((prev) => [...prev, { ...item, id: uid('item') }]);
  };

  const updateMenuItem = (id: string, patch: Partial<MenuItem>) => {
    setMenuItems((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const deleteMenuItem = (id: string) => {
    setMenuItems((prev) => prev.filter((m) => m.id !== id));
  };

  const resetMenuToDefault = () => {
    setMenuItems(INITIAL_MENU_ITEMS);
  };

  return {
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
  };
}
