export type NavTab = 'dashboard' | 'pos' | 'pakwan' | 'ledgers' | 'menu';

export type MenuCategory =
  | 'Biryani & Rice'
  | 'BBQ & Tikka'
  | 'Rolls'
  | 'Tandoor, Sides & Drinks';

export type ItemUnit = 'Plate' | 'Pcs' | 'KG' | 'Gram' | 'Daig' | 'Bottle' | 'Cup';

export type PortionType = 'Full' | 'Half' | 'Standard';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  fullPrice: number;
  halfPrice: number | null; // null when Half is N/A
  defaultUnit: ItemUnit;
  /** Optional kg equivalent per 1 unit for weight-based top-selling aggregation (e.g. 0.25 for 250g, 0.5 for 500g) */
  weightKgPerUnit?: number;
  /** Optional group name for aggregating variants like 250g & 500g Beef Biryani */
  analyticsGroup?: string;
  isActive: boolean;
}

export interface CartItem {
  lineId: string;
  menuItemId?: string;
  name: string;
  category: MenuCategory | 'Custom / Daig';
  portion: PortionType;
  quantity: number;
  unit: ItemUnit;
  unitPrice: number;
  halfPriceAvailable: number | null;
  fullPriceRef: number;
  weightKgPerUnit?: number;
  analyticsGroup?: string;
  isCustom?: boolean;
}

export type BillType = 'Dine-In' | 'Takeaway' | 'Delivery';

export type PaymentStatus = 'Paid' | 'Partial' | 'Unpaid';

export interface PaymentEntry {
  id: string;
  amount: number;
  date: string; // ISO string
  note?: string;
}

export interface Bill {
  id: string;
  billNumber: string; // e.g., ZQ-1042
  createdAt: string; // ISO string
  billType: BillType;
  customerName?: string;
  customerPhone?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  cashReceived: number;
  changeReturned: number;
  pendingBalance: number;
  paymentStatus: PaymentStatus;
  payments: PaymentEntry[];
  notes?: string;
}

export type PakwanStatus = 'Booked' | 'Preparing' | 'Ready' | 'Delivered' | 'Cancelled';

export interface PakwanBooking {
  id: string;
  bookingNumber: string; // e.g., PK-208
  createdAt: string; // ISO string
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  customerName: string;
  customerPhone: string;
  deliveryType: 'Self-Pickup' | 'Delivery';
  deliveryAddress?: string;
  items: CartItem[];
  totalAmount: number;
  advancePaid: number;
  pendingBalance: number;
  status: PakwanStatus;
  payments: PaymentEntry[];
  notes?: string;
}

export type DashboardPeriod = 'today' | '7days' | '30days' | 'custom';
