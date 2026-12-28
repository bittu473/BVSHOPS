export type ActiveStoreId = 'bvshop' | 'bittu_all_in_one';

export type AllInOneCategory =
  | 'All'
  | 'Grocery & Ration'
  | 'Mobiles & Tech'
  | 'Fashion'
  | 'Home & Kitchen'
  | 'Health & Daily'
  | 'Hardware & Tools'
  | 'Kids & Stationery';

export interface AllInOneProduct {
  id: string;
  title: string;
  category: Exclude<AllInOneCategory, 'All'>;
  price: number;
  mrp: number;
  stock: number;
  unit: string;
  sellerName: string;
  rating: number;
  badge?: string;
  image: string;
  active: boolean;
}

export interface AllInOneOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  itemSummary: string;
  total: number;
  paymentMethod: 'UPI' | 'COD' | 'Card';
  status: 'pending' | 'confirmed' | 'packed' | 'shipped' | 'delivered';
  createdAt: string;
}

export interface BittuAllInOneState {
  products: AllInOneProduct[];
  orders: AllInOneOrder[];
  storeName: string;
  announcement: string;
  commissionPercent: number;
  upiId: string;
  codEnabled: boolean;
}

const STATE_KEY = 'bv_bittu_all_in_one_state_v1';
const ACTIVE_STORE_KEY = 'bv_active_store_v1';
export const BITTU_HUB_SYNC_EVENT = 'bv_bittu_all_in_one_sync_v1';

export const ALL_IN_ONE_CATEGORIES: AllInOneCategory[] = [
  'All',
  'Grocery & Ration',
  'Mobiles & Tech',
  'Fashion',
  'Home & Kitchen',
  'Health & Daily',
  'Hardware & Tools',
  'Kids & Stationery',
];

const DEFAULT_PRODUCTS: AllInOneProduct[] = [
  {
    id: 'baio-01',
    title: 'Aashirvaad Shudh Chakki Atta 5kg',
    category: 'Grocery & Ration',
    price: 235,
    mrp: 270,
    stock: 48,
    unit: '5 kg Pack',
    sellerName: 'Bittu Kirana Hub',
    rating: 4.8,
    badge: 'Best Seller',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-02',
    title: 'Fortune Sunlite Refined Oil 1L',
    category: 'Grocery & Ration',
    price: 138,
    mrp: 165,
    stock: 60,
    unit: '1 Litre Pouch',
    sellerName: 'Bittu Kirana Hub',
    rating: 4.7,
    badge: 'Daily Deal',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-03',
    title: 'India Gate Basmati Rice Classic 1kg',
    category: 'Grocery & Ration',
    price: 129,
    mrp: 160,
    stock: 35,
    unit: '1 kg Pack',
    sellerName: 'Motihari Grain Depot',
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-04',
    title: 'Fast Charging 33W USB-C Power Adapter',
    category: 'Mobiles & Tech',
    price: 499,
    mrp: 999,
    stock: 22,
    unit: '1 Piece · 6 Mo Warranty',
    sellerName: 'Bittu Mobile World',
    rating: 4.6,
    badge: '50% OFF',
    image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-05',
    title: 'Wireless Bluetooth Earbuds ANC Pro',
    category: 'Mobiles & Tech',
    price: 899,
    mrp: 2499,
    stock: 18,
    unit: 'With Charging Case',
    sellerName: 'Bittu Mobile World',
    rating: 4.7,
    badge: 'Hot Deal',
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-06',
    title: 'Men Cotton Slim Fit Casual Shirt',
    category: 'Fashion',
    price: 449,
    mrp: 1199,
    stock: 30,
    unit: 'M / L / XL',
    sellerName: 'Yadav Fashion Point',
    rating: 4.5,
    badge: 'Clearance',
    image: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-07',
    title: 'Lightweight Sports Running Shoes',
    category: 'Fashion',
    price: 699,
    mrp: 1699,
    stock: 14,
    unit: 'Sizes 6–10',
    sellerName: 'Yadav Fashion Point',
    rating: 4.6,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-08',
    title: 'Stainless Steel Electric Kettle 1.8L',
    category: 'Home & Kitchen',
    price: 649,
    mrp: 1299,
    stock: 20,
    unit: '1500W · Auto Cut-off',
    sellerName: 'Parewa Home Needs',
    rating: 4.8,
    badge: '50% OFF',
    image: 'https://images.unsplash.com/photo-1544233726-9f1d2b27be8b?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-09',
    title: 'Non-Stick Cookware Tawa + Kadhai Combo',
    category: 'Home & Kitchen',
    price: 799,
    mrp: 1599,
    stock: 12,
    unit: '2-Piece Combo',
    sellerName: 'Parewa Home Needs',
    rating: 4.7,
    image: 'https://images.unsplash.com/photo-1584990347449-a8d7e1e6c93a?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-10',
    title: 'Dettol Antiseptic Liquid 550ml',
    category: 'Health & Daily',
    price: 199,
    mrp: 240,
    stock: 40,
    unit: '550 ml Bottle',
    sellerName: 'Bittu Health Care',
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-11',
    title: 'LED Rechargeable Emergency Bulb 12W',
    category: 'Hardware & Tools',
    price: 299,
    mrp: 599,
    stock: 28,
    unit: '4 Hr Backup',
    sellerName: 'Shikarganj Electric Hub',
    rating: 4.6,
    badge: 'Fast Moving',
    image: 'https://images.unsplash.com/photo-1550985543-49bee3167284?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
  {
    id: 'baio-12',
    title: 'School Backpack Water Resistant 32L',
    category: 'Kids & Stationery',
    price: 549,
    mrp: 1199,
    stock: 25,
    unit: '3 Compartment',
    sellerName: 'Bittu Book & Bag Hub',
    rating: 4.7,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=500&q=80',
    active: true,
  },
];

const DEFAULT_ORDERS: AllInOneOrder[] = [
  {
    id: 'baio-ord-1',
    orderNumber: 'BY-1041',
    customerName: 'Sandeep Kumar',
    phone: '9835099881',
    city: 'Motihari (845418)',
    itemSummary: 'Aashirvaad Atta 5kg × 1, Fortune Oil 1L × 2',
    total: 511,
    paymentMethod: 'UPI',
    status: 'confirmed',
    createdAt: new Date().toISOString().slice(0, 10),
  },
  {
    id: 'baio-ord-2',
    orderNumber: 'BY-1042',
    customerName: 'Neha Kumari',
    phone: '9123400112',
    city: 'Shikarganj (845418)',
    itemSummary: 'Wireless Bluetooth Earbuds ANC Pro × 1',
    total: 899,
    paymentMethod: 'COD',
    status: 'packed',
    createdAt: new Date().toISOString().slice(0, 10),
  },
];

export const DEFAULT_BITTU_ALL_IN_ONE_STATE: BittuAllInOneState = {
  products: DEFAULT_PRODUCTS,
  orders: DEFAULT_ORDERS,
  storeName: 'BITTU YADAV ALL IN ONE',
  announcement: 'Same Domain · Grocery, Mobiles, Fashion, Home & Daily Needs — Fast Local Delivery Motihari & All India!',
  commissionPercent: 8,
  upiId: '8294903200@sbi',
  codEnabled: true,
};

export function loadActiveStoreId(): ActiveStoreId {
  try {
    const val = localStorage.getItem(ACTIVE_STORE_KEY);
    return val === 'bittu_all_in_one' ? 'bittu_all_in_one' : 'bvshop';
  } catch {
    return 'bvshop';
  }
}

export function saveActiveStoreId(id: ActiveStoreId): void {
  try {
    localStorage.setItem(ACTIVE_STORE_KEY, id);
    window.dispatchEvent(new CustomEvent(BITTU_HUB_SYNC_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function loadBittuAllInOneState(): BittuAllInOneState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return DEFAULT_BITTU_ALL_IN_ONE_STATE;
    const parsed = JSON.parse(raw) as Partial<BittuAllInOneState>;
    return {
      ...DEFAULT_BITTU_ALL_IN_ONE_STATE,
      ...parsed,
      products: Array.isArray(parsed.products) && parsed.products.length > 0 ? parsed.products : DEFAULT_PRODUCTS,
      orders: Array.isArray(parsed.orders) ? parsed.orders : DEFAULT_ORDERS,
    };
  } catch {
    return DEFAULT_BITTU_ALL_IN_ONE_STATE;
  }
}

export function saveBittuAllInOneState(state: BittuAllInOneState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(BITTU_HUB_SYNC_EVENT));
  } catch {
    // ignore storage errors
  }
}
