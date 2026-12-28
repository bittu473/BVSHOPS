export type StaffDepartment = 'Packer' | 'Driver' | 'Accounts';

export interface CallLogItem {
  id: string;
  customerName: string;
  phone: string;
  note: string;
  status: 'Open' | 'Callback Scheduled' | 'Resolved';
  time: string;
}

export interface AbandonedCartLead {
  id: string;
  customerName: string;
  phone: string;
  itemTitle: string;
  cartValue: number;
  reminded: boolean;
  updatedAt: string;
}

export interface StockPurchaseOrder {
  id: string;
  productTitle: string;
  supplierName: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  status: 'Ordered' | 'In Transit' | 'Received';
  date: string;
}

export interface RoleStaffMember {
  id: string;
  name: string;
  phone: string;
  role: StaffDepartment;
  shift: 'Morning' | 'Evening' | 'Full Day';
  active: boolean;
}

export interface SlotBookingRecord {
  id: string;
  customerName: string;
  phone: string;
  date: string;
  slot: string;
  note: string;
  status: 'Booked' | 'Dispatched' | 'Completed';
}

export interface Hub12State {
  callLogs: CallLogItem[];
  abandonedCarts: AbandonedCartLead[];
  purchaseOrders: StockPurchaseOrder[];
  roleStaff: RoleStaffMember[];
  clearanceIds: string[];
  slotBookings: SlotBookingRecord[];
  customImages: Record<string, string>;
  upiId: string;
  gatewayEnabled: boolean;
}

const KEY = 'bv_hub12_all_in_one_v1';
export const HUB12_SYNC_EVENT = 'bv_hub12_sync_v1';

export const NETLIFY_PROJECT_URL = 'https://app.netlify.com/projects/bittuyadav-shopping-7477a3';
export const NETLIFY_SITE_DOMAIN = 'bittuyadav-shopping-7477a3.netlify.app';

export const DEFAULT_HUB12_STATE: Hub12State = {
  callLogs: [
    {
      id: 'call-1',
      customerName: 'Riya Kumari',
      phone: '9876543210',
      note: 'Asked for Same Day delivery in Motihari',
      status: 'Callback Scheduled',
      time: '10:30 AM',
    },
  ],
  abandonedCarts: [
    {
      id: 'ab-1',
      customerName: 'Ananya Verma',
      phone: '9123456780',
      itemTitle: 'Glow Naturally Vitamin C Serum',
      cartValue: 499,
      reminded: false,
      updatedAt: 'Today',
    },
  ],
  purchaseOrders: [
    {
      id: 'po-1',
      productTitle: 'Glow Naturally Vitamin C Serum',
      supplierName: 'BV Skincare Distributors Patna',
      quantity: 50,
      unitCost: 260,
      totalCost: 13000,
      status: 'In Transit',
      date: new Date().toISOString().slice(0, 10),
    },
  ],
  roleStaff: [
    { id: 'st-1', name: 'Suresh Yadav', phone: '9835011122', role: 'Packer', shift: 'Full Day', active: true },
    { id: 'st-2', name: 'Rahul Kumar', phone: '9835033344', role: 'Driver', shift: 'Morning', active: true },
    { id: 'st-3', name: 'Priya Singh', phone: '9835055566', role: 'Accounts', shift: 'Full Day', active: true },
  ],
  clearanceIds: ['bv-sk-03-spf50-sunscreen', 'bv-sk-07-kumkumadi-oil', 'bv-mk-08-eyeshadow-12', 'bv-cb-01-bridal-kit'],
  slotBookings: [
    {
      id: 'sb-1',
      customerName: 'Amit Kumar',
      phone: '9934012345',
      date: new Date().toISOString().slice(0, 10),
      slot: 'Evening 4-8 PM',
      note: 'Open Box Delivery requested',
      status: 'Booked',
    },
  ],
  customImages: {},
  upiId: '8294903200@sbi',
  gatewayEnabled: true,
};

export function loadHub12State(): Hub12State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_HUB12_STATE;
    const parsed = JSON.parse(raw) as Partial<Hub12State>;
    return {
      ...DEFAULT_HUB12_STATE,
      ...parsed,
      callLogs: Array.isArray(parsed.callLogs) ? parsed.callLogs : DEFAULT_HUB12_STATE.callLogs,
      abandonedCarts: Array.isArray(parsed.abandonedCarts) ? parsed.abandonedCarts : DEFAULT_HUB12_STATE.abandonedCarts,
      purchaseOrders: Array.isArray(parsed.purchaseOrders) ? parsed.purchaseOrders : DEFAULT_HUB12_STATE.purchaseOrders,
      roleStaff: Array.isArray(parsed.roleStaff) ? parsed.roleStaff : DEFAULT_HUB12_STATE.roleStaff,
      clearanceIds: Array.isArray(parsed.clearanceIds) ? parsed.clearanceIds : DEFAULT_HUB12_STATE.clearanceIds,
      slotBookings: Array.isArray(parsed.slotBookings) ? parsed.slotBookings : DEFAULT_HUB12_STATE.slotBookings,
      customImages: parsed.customImages && typeof parsed.customImages === 'object' ? parsed.customImages : {},
    };
  } catch {
    return DEFAULT_HUB12_STATE;
  }
}

export function saveHub12State(state: Hub12State): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(HUB12_SYNC_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function addSlotBookingFromCheckout(booking: Omit<SlotBookingRecord, 'id' | 'status'>): void {
  const current = loadHub12State();
  const next: SlotBookingRecord = {
    ...booking,
    id: `sb-${Date.now()}`,
    status: 'Booked',
  };
  saveHub12State({
    ...current,
    slotBookings: [next, ...current.slotBookings].slice(0, 60),
  });
}

export function buildUpiPayLink(upiId: string, amount: number, note: string): string {
  const cleanAmt = Math.max(1, Math.round(amount));
  return `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent('BV Shop')}&am=${cleanAmt}&cu=INR&tn=${encodeURIComponent(note.slice(0, 40))}`;
}

export const HUB12_FEATURE_META = [
  { num: 1, title: 'Call Centre', sub: 'Support & Helpdesk', color: 'from-blue-500 to-cyan-500' },
  { num: 2, title: 'Abandoned Cart Reminder', sub: 'WhatsApp / SMS', color: 'from-amber-500 to-orange-500' },
  { num: 3, title: 'Purchasing Stock', sub: 'Inventory & Suppliers', color: 'from-emerald-500 to-green-600' },
  { num: 4, title: 'Staff Roles', sub: 'Packer, Driver, Accounts', color: 'from-violet-500 to-purple-600' },
  { num: 5, title: 'Payment Gateway', sub: 'UPI • Card • NetBanking', color: 'from-blue-600 to-indigo-600' },
  { num: 6, title: 'Clearance Deal', sub: '50 Percent Off', color: 'from-rose-500 to-pink-600' },
  { num: 7, title: 'Order Slot Booking', sub: 'Time Slot Selection', color: 'from-teal-500 to-cyan-600' },
  { num: 8, title: 'Date Time Booking', sub: 'Calendar Scheduler', color: 'from-indigo-500 to-blue-600' },
  { num: 9, title: 'Order Status Update', sub: 'Track & Notify', color: 'from-amber-500 to-yellow-600' },
  { num: 10, title: 'Live Tracking Map', sub: 'Real-time Location', color: 'from-emerald-500 to-teal-600' },
  { num: 11, title: 'Custom Product Image', sub: 'Upload & Edit', color: 'from-pink-500 to-fuchsia-600' },
  { num: 12, title: 'UPI Payment Link', sub: 'Under Every Product', color: 'from-purple-600 to-indigo-600' },
] as const;
