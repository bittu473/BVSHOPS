import type { Product } from './types';

export type SuperFeatureJump =
  | 'home'
  | 'shop'
  | 'offers'
  | 'wishlist'
  | 'account'
  | 'help'
  | 'settings'
  | 'wallet'
  | 'cart'
  | 'auth'
  | 'superhub'
  | 'compare'
  | 'policies';

export interface NamedWishlist {
  id: string;
  name: string;
  productIds: string[];
}

export interface ProductQAItem {
  id: string;
  question: string;
  answer: string;
  author: string;
  date: string;
}

export interface SuperMemberState {
  superCoins: number;
  bvPlusActive: boolean;
  bvVipActive: boolean;
  payLaterLimit: number;
  payLaterUsed: number;
  giftCardBalance: number;
  biometricLock: boolean;
  biometricPay: boolean;
  appLanguage: string;
  dob: string;
  gender: 'Female' | 'Male' | 'Other' | '';
  bankOfferAutoApply: boolean;
  bvAssuredOnly: boolean;
  activeGroupDeals: string[];
  quizBestScore: number;
}

export interface Customer175Section {
  num: number;
  title: string;
  range: string;
  jump: SuperFeatureJump;
  color: string;
  items: { id: number; name: string }[];
}

const KEYS = {
  member: 'bv_cust_super_member_v1',
  wishlists: 'bv_cust_named_wishlists_v1',
  qa: 'bv_cust_product_qa_v1',
  compare: 'bv_cust_compare_ids_v1',
  offlineWish: 'bv_cust_offline_wish_snapshot_v1',
} as const;

export const SUPPORTED_LANGUAGES = [
  'English',
  'हिंदी (Hindi)',
  'भोजपुरी (Bhojpuri)',
  'বাংলা (Bengali)',
  'मराठी (Marathi)',
  'தமிழ் (Tamil)',
  'తెలుగు (Telugu)',
  'ગુજરાતી (Gujarati)',
  'ਪੰਜਾਬੀ (Punjabi)',
  'ಕನ್ನಡ (Kannada)',
] as const;

export const DEFAULT_SUPER_MEMBER: SuperMemberState = {
  superCoins: 320,
  bvPlusActive: true,
  bvVipActive: false,
  payLaterLimit: 5000,
  payLaterUsed: 0,
  giftCardBalance: 250,
  biometricLock: false,
  biometricPay: false,
  appLanguage: 'English',
  dob: '1999-05-15',
  gender: 'Male',
  bankOfferAutoApply: true,
  bvAssuredOnly: false,
  activeGroupDeals: [],
  quizBestScore: 0,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

export const loadSuperMember = () => readJson<SuperMemberState>(KEYS.member, DEFAULT_SUPER_MEMBER);
export const saveSuperMember = (v: SuperMemberState) => writeJson(KEYS.member, v);

export const loadNamedWishlists = () =>
  readJson<NamedWishlist[]>(KEYS.wishlists, [
    { id: 'wl-fav', name: 'Favorites', productIds: [] },
    { id: 'wl-fest', name: 'Festival & Gifts', productIds: [] },
    { id: 'wl-daily', name: 'Daily Essentials', productIds: [] },
  ]);
export const saveNamedWishlists = (v: NamedWishlist[]) => writeJson(KEYS.wishlists, v);

export const loadProductQAMap = () =>
  readJson<Record<string, ProductQAItem[]>>(KEYS.qa, {});
export const saveProductQAMap = (v: Record<string, ProductQAItem[]>) => writeJson(KEYS.qa, v);

export const loadCompareIds = () => readJson<string[]>(KEYS.compare, []);
export const saveCompareIds = (v: string[]) => writeJson(KEYS.compare, v.slice(0, 3));

export const saveOfflineWishlistSnapshot = (items: { id: string; title: string; price: number; image: string }[]) =>
  writeJson(KEYS.offlineWish, items.slice(0, 30));
export const loadOfflineWishlistSnapshot = () =>
  readJson<{ id: string; title: string; price: number; image: string }[]>(KEYS.offlineWish, []);

export function buildPriceHistory(currentPrice: number, mrp: number) {
  const base = mrp > currentPrice ? mrp : Math.round(currentPrice * 1.25);
  return [
    { month: 'Jul', price: Math.round(base * 0.96) },
    { month: 'Aug', price: Math.round(base * 0.91) },
    { month: 'Sep', price: Math.round(base * 0.85) },
    { month: 'Oct', price: Math.round(currentPrice * 1.08) },
    { month: 'Nov', price: Math.round(currentPrice * 1.03) },
    { month: 'Now', price: currentPrice },
  ];
}

export function getPriceCompareRows(product: Product) {
  return [
    { store: 'BV SHOP', price: product.price, delivery: 'Free (₹499+)', badge: 'Lowest Price' },
    { store: 'Market Retail', price: product.mrp > product.price ? product.mrp : Math.round(product.price * 1.22), delivery: 'Store Visit', badge: 'Standard MRP' },
    { store: 'Other Online Apps', price: Math.round(product.price * 1.09) + 40, delivery: '+₹40 Shipping', badge: 'Higher Total' },
  ];
}

export const DISCOVER_8_CATEGORIES = [
  { id: 'Mobile', label: 'Mobile', emoji: '📱', mapped: 'All' },
  { id: 'Fashion', label: 'Fashion', emoji: '👗', mapped: 'Makeup' },
  { id: 'Grocery', label: 'Grocery', emoji: '🛒', mapped: 'Combos' },
  { id: 'Beauty', label: 'Beauty', emoji: '💄', mapped: 'Skin Care' },
  { id: 'Home', label: 'Home', emoji: '🏠', mapped: 'Combos' },
  { id: 'Electronics', label: 'Electronics', emoji: '🎧', mapped: 'All' },
  { id: 'Toys', label: 'Toys', emoji: '🧸', mapped: 'All' },
  { id: 'Sports', label: 'Sports', emoji: '⚽', mapped: 'All' },
] as const;

export const CUSTOMER_175_SECTIONS: Customer175Section[] = [
  {
    num: 1, title: 'ACCOUNT / LOGIN', range: '1–15', jump: 'auth', color: 'bg-pink-600',
    items: [
      { id: 1, name: 'Mobile Number Signup' },
      { id: 2, name: 'Email Signup' },
      { id: 3, name: 'Google Login' },
      { id: 4, name: 'Mobile + OTP Auto-Fill' },
      { id: 5, name: 'Password Login' },
      { id: 6, name: 'Forgot Password' },
      { id: 7, name: 'OTP Resend Timer' },
      { id: 8, name: 'Profile Photo' },
      { id: 9, name: 'Name / Phone / Email Edit' },
      { id: 10, name: 'DOB / Gender' },
      { id: 11, name: 'Multiple Address Save (Home/Office)' },
      { id: 12, name: 'Login History (Device Log)' },
      { id: 13, name: 'Biometric Lock Security' },
      { id: 14, name: 'Account Delete' },
      { id: 15, name: 'Logout All Devices' },
    ],
  },
  {
    num: 2, title: 'HOME / DISCOVER', range: '16–30', jump: 'home', color: 'bg-rose-600',
    items: [
      { id: 16, name: 'Mega Sale Home Banner' },
      { id: 17, name: 'Offer Zone' },
      { id: 18, name: 'Deals of the Day' },
      { id: 19, name: 'Top Offers' },
      { id: 20, name: 'Best Sellers' },
      { id: 21, name: 'New Arrivals' },
      { id: 22, name: 'Trending Products' },
      { id: 23, name: 'Shop by 8 Categories' },
      { id: 24, name: 'Shop by Brand' },
      { id: 25, name: 'Shop by Price (99/199/499/999)' },
      { id: 26, name: 'Recommended Just For You' },
      { id: 27, name: 'Recently Viewed' },
      { id: 28, name: 'Recently Searched' },
      { id: 29, name: 'BV Live Video Shopping' },
      { id: 30, name: 'BV Play Game & Prizes' },
    ],
  },
  {
    num: 3, title: 'SEARCH / FILTER', range: '31–45', jump: 'shop', color: 'bg-purple-600',
    items: [
      { id: 31, name: 'Search Box' },
      { id: 32, name: 'Voice Search' },
      { id: 33, name: 'Barcode Search' },
      { id: 34, name: 'Photo Search' },
      { id: 35, name: 'Search History' },
      { id: 36, name: 'Search Suggestions' },
      { id: 37, name: 'Filter: Price Low to High' },
      { id: 38, name: 'Filter: Price High to Low' },
      { id: 39, name: 'Filter: Rating 4+ Star' },
      { id: 40, name: 'Filter: Discount 50%+' },
      { id: 41, name: 'Filter: Brand / Colour / Size' },
      { id: 42, name: 'Filter: BV Assured' },
      { id: 43, name: 'Sort: Popular / New / Price / Discount' },
      { id: 44, name: 'Pincode Delivery Check' },
      { id: 45, name: 'Similar Product Suggestions' },
    ],
  },
  {
    num: 4, title: 'PRODUCT PAGE', range: '46–65', jump: 'shop', color: 'bg-fuchsia-600',
    items: [
      { id: 46, name: 'Multi-Photo Gallery' },
      { id: 47, name: 'Photo Zoom' },
      { id: 48, name: 'Product Video Guide' },
      { id: 49, name: 'Price + MRP + Discount %' },
      { id: 50, name: 'Bank Offer (10% Instant Discount)' },
      { id: 51, name: 'No-Cost EMI Offer' },
      { id: 52, name: 'Size / Colour / Shade Select' },
      { id: 53, name: 'Live Stock Status' },
      { id: 54, name: 'Delivery Date Estimate' },
      { id: 55, name: 'Free Delivery (Plus Free)' },
      { id: 56, name: 'Full Description & Specs' },
      { id: 57, name: 'Highlights List' },
      { id: 58, name: 'Star Rating Summary' },
      { id: 59, name: 'Reviews with Photo & Video Tag' },
      { id: 60, name: 'Write Review Form' },
      { id: 61, name: 'Question & Answer (Ask Seller)' },
      { id: 62, name: 'Seller Name & Rating' },
      { id: 63, name: 'BV Assured Badge' },
      { id: 64, name: 'Compare 2–3 Products' },
      { id: 65, name: 'Share WhatsApp / Link' },
    ],
  },
  {
    num: 5, title: 'CART / WISHLIST', range: '66–75', jump: 'cart', color: 'bg-amber-600',
    items: [
      { id: 66, name: 'Add to Cart & Buy Now' },
      { id: 67, name: 'Quantity + / −' },
      { id: 68, name: 'Remove from Cart' },
      { id: 69, name: 'Save For Later' },
      { id: 70, name: 'Wishlist Heart Toggle' },
      { id: 71, name: 'Multiple Named Wishlists' },
      { id: 72, name: 'Move Wishlist to Cart' },
      { id: 73, name: 'Price Drop Alert' },
      { id: 74, name: 'Cart Total Breakdown' },
      { id: 75, name: 'Share Cart on WhatsApp' },
    ],
  },
  {
    num: 6, title: 'CHECKOUT / PAYMENT', range: '76–95', jump: 'cart', color: 'bg-emerald-600',
    items: [
      { id: 76, name: 'Checkout Page' },
      { id: 77, name: 'Delivery Address Select' },
      { id: 78, name: 'Delivery Slot Select' },
      { id: 79, name: 'UPI (PhonePe/GPay/Paytm/SBI)' },
      { id: 80, name: 'Card Payment (Debit/Credit)' },
      { id: 81, name: 'Biometric Pay Preference' },
      { id: 82, name: 'Net Banking' },
      { id: 83, name: 'COD (Cash on Delivery)' },
      { id: 84, name: 'QR-code Pay on Delivery' },
      { id: 85, name: 'BV Pay Later' },
      { id: 86, name: 'EMI (3 / 6 / 12 Months)' },
      { id: 87, name: 'No-Cost EMI Option' },
      { id: 88, name: 'Cardless Credit' },
      { id: 89, name: 'Gift Card Payment' },
      { id: 90, name: 'SuperCoins Payment Redeem' },
      { id: 91, name: 'Coupon Code Apply' },
      { id: 92, name: 'Bank Offer Auto-Apply' },
      { id: 93, name: 'Payment Success / Fail Alert' },
      { id: 94, name: 'Payment Receipt / Invoice' },
      { id: 95, name: 'Payment History' },
    ],
  },
  {
    num: 7, title: 'ORDER / TRACKING', range: '96–110', jump: 'account', color: 'bg-blue-600',
    items: [
      { id: 96, name: 'My Orders List' },
      { id: 97, name: 'Order ID' },
      { id: 98, name: 'Order Details' },
      { id: 99, name: 'Order Date' },
      { id: 100, name: 'Status: Placed' },
      { id: 101, name: 'Status: Confirmed' },
      { id: 102, name: 'Status: Packed' },
      { id: 103, name: 'Status: Shipped' },
      { id: 104, name: 'Status: Out for Delivery' },
      { id: 105, name: 'Status: Delivered' },
      { id: 106, name: 'Live Tracking Timeline' },
      { id: 107, name: 'Delivery Boy Name & Phone' },
      { id: 108, name: 'Delivery OTP' },
      { id: 109, name: 'Open Box Delivery Checklist' },
      { id: 110, name: 'Invoice Download / Print PDF' },
    ],
  },
  {
    num: 8, title: 'CANCEL / RETURN / REFUND', range: '111–125', jump: 'account', color: 'bg-orange-600',
    items: [
      { id: 111, name: 'Cancel Order' },
      { id: 112, name: 'Cancel Reason' },
      { id: 113, name: 'Return Request' },
      { id: 114, name: 'Return Reason' },
      { id: 115, name: 'Return Pickup Date' },
      { id: 116, name: 'Replacement Request' },
      { id: 117, name: 'Refund Status Tracker' },
      { id: 118, name: 'Refund to UPI / Bank / Card' },
      { id: 119, name: 'Refund Timeline (5–7 Days)' },
      { id: 120, name: 'Exchange Size / Colour' },
      { id: 121, name: 'Re-Order Button' },
      { id: 122, name: 'Order Rating' },
      { id: 123, name: 'Delivery Rating' },
      { id: 124, name: 'Product Rating' },
      { id: 125, name: 'Order Complaint Ticket' },
    ],
  },
  {
    num: 9, title: 'REWARDS / OFFER', range: '126–140', jump: 'offers', color: 'bg-teal-600',
    items: [
      { id: 126, name: 'SuperCoins Earn on Order' },
      { id: 127, name: 'SuperCoins Redeem Discount' },
      { id: 128, name: 'BV Plus Membership' },
      { id: 129, name: 'BV VIP Membership' },
      { id: 130, name: 'Plus: 2X SuperCoins' },
      { id: 131, name: 'Plus: Early Access Sale' },
      { id: 132, name: 'Plus: Priority Support' },
      { id: 133, name: 'Plus: Free Delivery' },
      { id: 134, name: 'My Coupons List' },
      { id: 135, name: 'Refer & Earn' },
      { id: 136, name: 'Gift Card Buy / Send' },
      { id: 137, name: 'Birthday Offer' },
      { id: 138, name: 'First Order Offer' },
      { id: 139, name: 'Festival Mega Offer' },
      { id: 140, name: 'Scratch Card & Spin Game' },
    ],
  },
  {
    num: 10, title: 'SUPPORT / HELP', range: '141–155', jump: 'help', color: 'bg-indigo-600',
    items: [
      { id: 141, name: 'Help Centre' },
      { id: 142, name: '24x7 Chat Support' },
      { id: 143, name: 'Direct Call Support' },
      { id: 144, name: 'FAQ Accordion' },
      { id: 145, name: 'Track Complaint' },
      { id: 146, name: 'Feedback Form' },
      { id: 147, name: 'Contact Us Details' },
      { id: 148, name: 'Delivery Info Page' },
      { id: 149, name: 'Return Policy Page' },
      { id: 150, name: 'Privacy Policy Page' },
      { id: 151, name: 'Terms & Conditions Page' },
      { id: 152, name: 'Hindi / English / 8+ Languages' },
      { id: 153, name: 'Dark Mode Toggle' },
      { id: 154, name: 'Notification ON / OFF' },
      { id: 155, name: 'App Version / About' },
    ],
  },
  {
    num: 11, title: 'EXTRA / SMART / FAST DELIVERY', range: '156–175', jump: 'superhub', color: 'bg-violet-600',
    items: [
      { id: 156, name: 'BV Minutes (10–15 Min Grocery)' },
      { id: 157, name: 'BV Grocery (Daily Need)' },
      { id: 158, name: 'BV Health+ (Pharmacy)' },
      { id: 159, name: 'BV Travel (Flight / Hotel)' },
      { id: 160, name: 'BV Pay Later' },
      { id: 161, name: 'Smart Shopping Finder' },
      { id: 162, name: 'Price Compare Matrix' },
      { id: 163, name: 'Smart Product Suggestions' },
      { id: 164, name: 'Image / Photo Search' },
      { id: 165, name: 'Live Video Shopping' },
      { id: 166, name: 'Creator / Influencer Shop' },
      { id: 167, name: 'Group Shopping Deals' },
      { id: 168, name: 'Price History Graph' },
      { id: 169, name: 'EMI Calculator (3/6/12m)' },
      { id: 170, name: 'BV Protect Warranty' },
      { id: 171, name: 'Old Phone Exchange Offer' },
      { id: 172, name: 'Buy Now Pay Later' },
      { id: 173, name: 'BV Bank Card 5% Cashback' },
      { id: 174, name: 'SMS / WhatsApp / Email Alerts' },
      { id: 175, name: 'Offline Wishlist Mode' },
    ],
  },
];

export const TOTAL_CUSTOMER_175_COUNT = CUSTOMER_175_SECTIONS.reduce(
  (sum, s) => sum + s.items.length,
  0
);
