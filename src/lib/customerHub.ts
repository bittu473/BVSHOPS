import type { CartItem, Product } from './types';

export interface WalletTxn {
  id: string;
  label: string;
  amount: number;
  type: 'credit' | 'debit';
  category: 'Add Money' | 'Order' | 'Cashback' | 'Refund' | 'Reward' | 'Gift Card';
  date: string;
}

export interface CustomerWalletState {
  balance: number;
  monthlyBudget: number;
  transactions: WalletTxn[];
}

export interface CustomerSettingsState {
  darkMode: boolean;
  pushAlerts: boolean;
  smsAlerts: boolean;
  whatsappAlerts: boolean;
  twoFactorEnabled: boolean;
  priceDropAlerts: boolean;
  favBrand: string;
  favShade: string;
  savedSize: string;
  membershipActive: boolean;
  birthdayMonth: string;
}

export interface GroceryCheckItem {
  id: string;
  name: string;
  qty: string;
  checked: boolean;
  frequency: 'Once' | 'Daily' | 'Weekly';
}

export interface CustomerRewardsState {
  scratchRevealed: boolean;
  scratchRewardText: string;
  lastSpinDate: string;
  lastSpinResult: string;
  claimedGiftCards: string[];
}

export interface LoginHistoryEntry {
  id: string;
  device: string;
  location: string;
  time: string;
}

const KEYS = {
  wallet: 'bv_cust_wallet_v1',
  settings: 'bv_cust_settings_v1',
  rewards: 'bv_cust_rewards_v1',
  grocery: 'bv_cust_grocery_list_v1',
  recent: 'bv_cust_recently_viewed_v1',
  searches: 'bv_cust_search_history_v1',
  saveLater: 'bv_cust_save_for_later_v1',
  follows: 'bv_cust_followed_shops_v1',
  logins: 'bv_cust_login_history_v1',
  returnPhotos: 'bv_cust_return_photos_v1',
};

export function loadWalletState(): CustomerWalletState {
  try {
    const raw = localStorage.getItem(KEYS.wallet);
    if (raw) return JSON.parse(raw) as CustomerWalletState;
  } catch {
    // ignore
  }
  return {
    balance: 250,
    monthlyBudget: 3000,
    transactions: [
      {
        id: 'txn_welcome',
        label: 'BV Shop Welcome Bonus',
        amount: 250,
        type: 'credit',
        category: 'Reward',
        date: new Date().toLocaleDateString('en-IN'),
      },
    ],
  };
}

export function saveWalletState(state: CustomerWalletState): void {
  try {
    localStorage.setItem(KEYS.wallet, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function addWalletTransaction(
  label: string,
  amount: number,
  type: 'credit' | 'debit',
  category: WalletTxn['category']
): CustomerWalletState {
  const cur = loadWalletState();
  const nextBal = type === 'credit' ? cur.balance + amount : Math.max(0, cur.balance - amount);
  const next: CustomerWalletState = {
    ...cur,
    balance: nextBal,
    transactions: [
      {
        id: `txn_${Date.now()}`,
        label,
        amount,
        type,
        category,
        date: new Date().toLocaleDateString('en-IN'),
      },
      ...cur.transactions,
    ].slice(0, 40),
  };
  saveWalletState(next);
  return next;
}

export function loadCustomerSettings(): CustomerSettingsState {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (raw) return JSON.parse(raw) as CustomerSettingsState;
  } catch {
    // ignore
  }
  return {
    darkMode: false,
    pushAlerts: true,
    smsAlerts: true,
    whatsappAlerts: true,
    twoFactorEnabled: false,
    priceDropAlerts: true,
    favBrand: 'BV Shop Official',
    favShade: 'Warm Ivory / Rose Nude',
    savedSize: 'Standard / M',
    membershipActive: false,
    birthdayMonth: 'May',
  };
}

export function saveCustomerSettings(next: CustomerSettingsState): void {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function loadRewardsState(): CustomerRewardsState {
  try {
    const raw = localStorage.getItem(KEYS.rewards);
    if (raw) return JSON.parse(raw) as CustomerRewardsState;
  } catch {
    // ignore
  }
  return {
    scratchRevealed: false,
    scratchRewardText: '₹50 Wallet Cashback + BVSHOP50',
    lastSpinDate: '',
    lastSpinResult: '',
    claimedGiftCards: [],
  };
}

export function saveRewardsState(next: CustomerRewardsState): void {
  try {
    localStorage.setItem(KEYS.rewards, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function loadGroceryList(): GroceryCheckItem[] {
  try {
    const raw = localStorage.getItem(KEYS.grocery);
    if (raw) return JSON.parse(raw) as GroceryCheckItem[];
  } catch {
    // ignore
  }
  return [
    { id: 'gr_1', name: 'Basmati Rice (5 kg)', qty: '1 bag', checked: false, frequency: 'Weekly' },
    { id: 'gr_2', name: 'Mustard Oil / Fortune (1 L)', qty: '2 bottles', checked: false, frequency: 'Once' },
    { id: 'gr_3', name: 'Fresh Milk & Curd', qty: '1 L', checked: true, frequency: 'Daily' },
  ];
}

export function saveGroceryList(list: GroceryCheckItem[]): void {
  try {
    localStorage.setItem(KEYS.grocery, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadRecentlyViewedIds(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.recent);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(productId: string): string[] {
  const next = [productId, ...loadRecentlyViewedIds().filter((id) => id !== productId)].slice(0, 8);
  try {
    localStorage.setItem(KEYS.recent, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.searches);
    return raw ? (JSON.parse(raw) as string[]) : ['Vitamin C Serum', 'Lipstick', 'Atta 5kg', 'BITTU100'];
  } catch {
    return ['Vitamin C Serum', 'Lipstick'];
  }
}

export function pushSearchHistory(query: string): string[] {
  const clean = query.trim();
  if (clean.length < 2) return loadSearchHistory();
  const next = [clean, ...loadSearchHistory().filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
  try {
    localStorage.setItem(KEYS.searches, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadSaveForLater(): CartItem[] {
  try {
    const raw = localStorage.getItem(KEYS.saveLater);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function saveSaveForLater(items: CartItem[]): void {
  try {
    localStorage.setItem(KEYS.saveLater, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function loadFollowedShops(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.follows);
    return raw ? (JSON.parse(raw) as string[]) : ['BV Shop Official'];
  } catch {
    return ['BV Shop Official'];
  }
}

export function toggleFollowedShop(name: string): string[] {
  const cur = loadFollowedShops();
  const next = cur.includes(name) ? cur.filter((x) => x !== name) : [name, ...cur];
  try {
    localStorage.setItem(KEYS.follows, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadLoginHistory(): LoginHistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.logins);
    if (raw) return JSON.parse(raw) as LoginHistoryEntry[];
  } catch {
    // ignore
  }
  return [
    {
      id: 'lh_now',
      device: navigator.userAgent.includes('Mobile') ? 'Mobile Browser' : 'Desktop Browser',
      location: 'Motihari, East Champaran (845418)',
      time: new Date().toLocaleString('en-IN'),
    },
  ];
}

export function saveReturnPhotos(orderId: string, photos: string[]): void {
  try {
    const raw = localStorage.getItem(KEYS.returnPhotos);
    const map = raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
    map[orderId] = photos.slice(0, 3);
    localStorage.setItem(KEYS.returnPhotos, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function clearCustomerCache(): void {
  Object.values(KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}

// Curated Grocery (261-280) & Home/Kitchen (301-320) essentials displayed inside Customer Panel
export interface QuickEssentialItem {
  id: string;
  section: 'Grocery' | 'Home & Kitchen';
  title: string;
  subtitle: string;
  unitLabel: string;
  price: number;
  mrp: number;
  meta: string;
  bulkDiscount: string;
  subscription?: boolean;
  category: Product['category'];
  image: string;
  emoji: string;
}

export const GROCERY_AND_HOME_ESSENTIALS: QuickEssentialItem[] = [
  {
    id: 'ess-rice',
    section: 'Grocery',
    title: 'Royal Basmati Rice',
    subtitle: 'Long Grain · Motihari Fresh Stock',
    unitLabel: '5 kg · ₹78/kg',
    price: 389,
    mrp: 499,
    meta: 'Exp: Dec 2027',
    bulkDiscount: 'Save ₹40 on 2 packs',
    subscription: true,
    category: 'Combos',
    image: '',
    emoji: '🌾',
  },
  {
    id: 'ess-atta',
    section: 'Grocery',
    title: 'Chakki Fresh Sharbati Atta',
    subtitle: 'Stone Ground · High Fibre',
    unitLabel: '5 kg · ₹49/kg',
    price: 245,
    mrp: 299,
    meta: 'Exp: Jun 2027',
    bulkDiscount: '5% extra off monthly sub',
    subscription: true,
    category: 'Combos',
    image: '',
    emoji: '🫓',
  },
  {
    id: 'ess-oil',
    section: 'Grocery',
    title: 'Kachi Ghani Mustard Oil',
    subtitle: 'Cold Pressed Pure Masala Grade',
    unitLabel: '1 L Bottle',
    price: 165,
    mrp: 199,
    meta: 'Exp: Sep 2027',
    bulkDiscount: 'Buy 3 @ ₹152 each',
    subscription: true,
    category: 'Combos',
    image: '',
    emoji: '🫙',
  },
  {
    id: 'ess-dairy',
    section: 'Grocery',
    title: 'Daily Fresh Milk & Dairy Combo',
    subtitle: 'Morning 7 AM Delivery Slot',
    unitLabel: '1 L + 400g Curd',
    price: 95,
    mrp: 115,
    meta: 'Fresh Daily Batch',
    bulkDiscount: 'Free delivery on sub',
    subscription: true,
    category: 'Combos',
    image: '',
    emoji: '🥛',
  },
  {
    id: 'ess-cooker',
    section: 'Home & Kitchen',
    title: 'Stainless Steel Pressure Cooker',
    subtitle: 'Induction Base · ISI Certified',
    unitLabel: '3 Litre',
    price: 499,
    mrp: 1199,
    meta: '5 Yr Warranty',
    bulkDiscount: 'Free Kitchen Scrubber',
    category: 'Combos',
    image: '',
    emoji: '🍲',
  },
  {
    id: 'ess-storage',
    section: 'Home & Kitchen',
    title: 'Airtight Kitchen Storage Set',
    subtitle: 'BPA-Free Spice & Dal Jars',
    unitLabel: '6 Pc Set',
    price: 199,
    mrp: 499,
    meta: '1 Yr Replacement',
    bulkDiscount: '10% off on 2 sets',
    category: 'Combos',
    image: '',
    emoji: '🧂',
  },
  {
    id: 'ess-bedsheet',
    section: 'Home & Kitchen',
    title: 'Cotton King Bedsheet Combo',
    subtitle: 'Breathable Print + 2 Pillow Covers',
    unitLabel: '1+2 Pc',
    price: 449,
    mrp: 999,
    meta: '7 Day Easy Return',
    bulkDiscount: 'Flat ₹50 off via BVSHOP50',
    category: 'Combos',
    image: '',
    emoji: '🛏️',
  },
  {
    id: 'ess-puja',
    section: 'Home & Kitchen',
    title: 'Brass Diya & Puja Samagri Kit',
    subtitle: 'Daily Mandir & Festival Pack',
    unitLabel: '12 Item Kit',
    price: 99,
    mrp: 249,
    meta: 'Parewa Quick Dispatch',
    bulkDiscount: 'Save 20% on Combo',
    category: 'Combos',
    image: '',
    emoji: '🪔',
  },
];

// Full 20 x 20 = 400 Features Directory from CUSTOMER PANEL - PDF
export interface FeatureCategoryGroup {
  num: number;
  range: string;
  title: string;
  actionTab: 'home' | 'shop' | 'offers' | 'wishlist' | 'account' | 'help' | 'settings' | 'wallet' | 'auth' | 'cart';
  features: string[];
}

export const CUSTOMER_400_CATEGORIES: FeatureCategoryGroup[] = [
  { num: 1, range: '1–20', title: 'LOGIN', actionTab: 'auth', features: ['Mobile Signup', 'Email Signup', 'Google Login', 'OTP Login', 'Password Login', 'Forgot Password', 'DOB 18+ Check', 'Profile Photo', 'Profile Edit', '2-Step Verify', 'Login History', 'Account Delete', 'Guest Login', 'Remember Me', 'Session Lock', 'Email Verify', 'Password Strength', 'Show Password Eye', 'Role Detection', 'Auto Sign-In'] },
  { num: 2, range: '21–40', title: 'HOME', actionTab: 'home', features: ['Banner Slider', 'Best Sellers', 'New Arrivals', 'Trending', 'Category Row', 'Festival Banner', 'Flash Sale Timer', 'Shop by Brand', 'Shop Price ₹99', 'Shop Price ₹199', 'Shop Price ₹499', 'Recommended For You', 'Recently Viewed', 'Daily Deals', 'Combo Offer', 'Free Delivery Strip', 'Pincode 845418 Bar', 'Quick Category Chips', 'Curated Beauty Edit', 'Express Dispatch Banner'] },
  { num: 3, range: '41–60', title: 'SEARCH', actionTab: 'shop', features: ['Search Box', 'Voice Search', 'Photo Search', 'Barcode Search', 'Search History', 'Filter Price', 'Rating 4+ Filter', 'Discount 50% Filter', 'Filter Brand', 'Filter Colour', 'Filter Size', 'Sort Low-High', 'Sort High-Low', 'Sort Rating', 'Pincode Check 845418', 'Live Results Count', 'Clear Filters', 'Instant Autocomplete', 'Category Scope', 'Saved Queries'] },
  { num: 4, range: '61–80', title: 'PRODUCT', actionTab: 'shop', features: ['Multi-Photo View', 'Image Zoom', 'Video Preview Badge', 'Price Display', 'MRP Strikethrough', 'Discount % OFF', 'Size Selector', 'Colour/Shade Picker', 'Weight Display', 'Live Stock Status', 'Full Description', 'How To Use Guide', 'Star Rating', 'Review Photos', 'Write Review', 'Seller Reply', 'Share WhatsApp', 'Wishlist Heart', 'Delivery Date ETA', 'COD Availability'] },
  { num: 5, range: '81–100', title: 'CART', actionTab: 'cart', features: ['Add to Cart', 'Quantity +/−', 'Remove Item', 'Save For Later', 'Move to Wishlist', 'Cart Subtotal', 'Free Delivery ₹499+', 'Cart Auto-Save', 'Coupon In Cart', 'BITTU100 Support', 'BVSHOP50 Support', 'Gift Wrap Option', 'Cart Share', 'Stock Check', 'Clear Feedback', 'Pincode Check in Bag', 'Delivery Date Preview', 'Guest-to-User Merge', 'Instant Badge Count', 'One-Tap Checkout'] },
  { num: 6, range: '101–120', title: 'ADDRESS', actionTab: 'account', features: ['Add Address', 'Full Name', 'Mobile Number', 'Pincode Auto-Lookup', 'State Bihar Auto', 'City Motihari Auto', 'Village Parewa', 'House / Flat Field', 'Road / Street', 'Landmark Field', 'Home Tag', 'Office Tag', 'Other Tag', 'Default Address', 'Edit Address', 'Delete Address', 'Delivery Available Check', 'COD Service Check', 'Quick Checkout Picker', 'Firestore Sync'] },
  { num: 7, range: '121–140', title: 'PAYMENT', actionTab: 'cart', features: ['Checkout Step', 'Address Select', 'Delivery Date Pick', 'Delivery Time Slot', 'UPI 8294903200@sbi', 'PhonePe Ready', 'GPay Ready', 'Paytm Ready', 'Credit/Debit Card', 'Net Banking', 'Cash on Delivery', 'BV Wallet Pay', 'EMI Calculator', 'Coupon BITTU100', 'Coupon BVSHOP50', 'Razorpay Checkout', 'Signature Verification', 'Order Total Breakdown', 'Shipping Free Calc', 'Instant Confirmation'] },
  { num: 8, range: '141–160', title: 'ORDER', actionTab: 'account', features: ['My Orders List', 'Order ID BV12345', 'Placed Status', 'Confirmed Status', 'Packed Status', 'Shipped Status', 'Out For Delivery', 'Delivered Status', 'Live Tracking Map', 'AWB Code Display', 'Courier Partner', 'Delivery Boy Name', 'Delivery Boy Phone', 'Delivery OTP', 'Invoice PDF View', 'Order Date', 'Payment Badge', 'ETA Display', 'Status Progress Bar', 'Re-Order Button'] },
  { num: 9, range: '161–180', title: 'RETURN', actionTab: 'account', features: ['Cancel Order', 'Cancel Reason Picker', 'Return Request', 'Return Reason Select', 'Return Photo Upload', 'Refund Status Tracker', 'Refund to UPI', 'Refund to Bank/Source', 'Exchange Option', '7-Day Return Window', 'Pickup Scheduled', 'Re-Order Flow', 'Post-Order Rating', 'Complaint Ticket', 'Cancellation Badge', 'Live Toast Updates', 'UPI ID Validation', 'Return History', 'Damage Protection', 'Quality Check Note'] },
  { num: 10, range: '181–200', title: 'OFFER', actionTab: 'offers', features: ['Coupon Directory', 'BITTU100 Flat ₹100', 'BVSHOP50 Flat ₹50', 'Refer BVSHOP50', 'Glow Points Balance', 'Wallet Cashback', 'Gift Card Claim', 'Birthday Offer', 'First Order 20% OFF', 'Cashback Rewards', 'Scratch Card Game', 'Spin & Win Wheel', 'BV Membership Pass', 'Copy Code 1-Click', 'Flash Deals', 'Min Order Info', 'Combo Savings', 'Festival Offers', 'Daily Reward Reset', 'WhatsApp Offer Share'] },
  { num: 11, range: '201–220', title: 'SUPPORT', actionTab: 'help', features: ['Help Centre', 'BV Care Live Chat', 'Direct Call Button', 'WhatsApp Support', 'FAQ Accordion', 'Track Complaint', 'Raise Ticket', 'Feedback Form', 'Contact Us Details', 'Parewa Address Card', 'Email Support Link', 'Delivery Info', 'Return Policy', 'Privacy Policy', 'Terms & Conditions', 'Ticket History', 'Quick-Reply Chips', 'Bilingual Chat', 'Pincode Chat Lookup', 'Order Status Bot'] },
  { num: 12, range: '221–240', title: 'SETTINGS', actionTab: 'settings', features: ['Hindi / English Toggle', 'Dark Mode Toggle', 'Notification ON/OFF', 'SMS Alert Toggle', 'WhatsApp Alert Toggle', '2-Step Verify Toggle', 'Login History Viewer', 'Logout Control', 'Delete Account Modal', 'Clear Cache Button', 'Default Pincode Save', 'Language Persistence', 'Privacy Controls', 'Saved Brand Pref', 'Saved Shade Pref', 'Saved Size Pref', 'Birthday Month Save', 'Session Info', 'Security Badges', 'Instant Save'] },
  { num: 13, range: '241–260', title: 'PERSONAL', actionTab: 'settings', features: ['Favourite Category', 'Favourite Brand', 'Size Preference', 'Colour/Shade Save', 'Personal Grocery List', 'Smart Suggestions', 'Price Drop Alert', 'Back In Stock Alert', 'Wishlist Reminder', 'Recently Searched', 'Recently Viewed', 'Repeat Buy Chips', 'Custom Budget Target', 'Saved Delivery Slot', 'Preferred Payment', 'Quick Re-Order', 'Routine Notes', 'Skin Type Focus', 'Festival List', 'Family Essentials'] },
  { num: 14, range: '261–280', title: 'GROCERY', actionTab: 'home', features: ['Rice (Basmati)', 'Dal & Pulses', 'Chakki Fresh Atta', 'Mustard Oil', 'Pure Masala', 'Sabzi Picks', 'Fresh Milk', 'Curd & Dairy', 'Daily Snacks', 'Grocery Combo Pack', 'Daily Subscription', 'Weekly Subscription', 'Price Per Kg Label', 'Expiry Date Display', 'Bulk Discount Badge', 'Quick Delivery 845418', 'Add to List Button', 'Fresh Batch Note', 'Family Pack', 'Morning Slot'] },
  { num: 15, range: '281–300', title: 'BEAUTY', actionTab: 'shop', features: ['Skin Care', 'Hair Care', 'Face Wash', 'Vitamin C Serum', 'Day/Night Cream', 'Makeup Edit', 'Matte Lipstick', 'Luxury Perfume', 'Beauty Combo Sets', 'Shade Finder Tool', 'Tutorial Video Tag', 'Trial Pack Option', 'Expert Care Chat', 'Cruelty-Free Info', 'SPF Rating Info', 'Dermat Tested', 'Best Sellers Badge', 'How To Apply', 'Glow Routine Guide', 'Gift Set Picks'] },
  { num: 16, range: '301–320', title: 'HOME', actionTab: 'home', features: ['Kitchen Tools', 'Pressure Cooker', 'Steel Bartan', 'Airtight Storage', 'Cleaning Essentials', 'Home Decor', 'Cotton Bedsheet', 'Puja Samagri Item', 'Home Combo Pack', 'Video Demo Badge', '5 Yr Warranty Tag', 'Easy Return Policy', 'Bulk Order Discount', 'Induction Ready', 'Festival Puja Kit', 'Space Saver Jars', 'Household Value', 'Express Dispatch', 'Parewa Local Stock', 'Care Guide'] },
  { num: 17, range: '321–340', title: 'SOCIAL', actionTab: 'home', features: ['Share Product WA', 'Share Shop Link', 'Share Offer Code', 'Share App Message', 'WhatsApp Share', 'Instagram Copy', 'Facebook Copy', 'Invite Friend Bonus', 'Group Order Link', 'Family Cart Share', 'Follow BV Shop', 'Follow Seller', 'Like / Wishlist', 'Comment / Review', 'Tag Friend Note', 'Referral Tracking', 'Community Picks', 'Trending Badges', 'Top Rated Picks', 'Verified Buyers'] },
  { num: 18, range: '341–360', title: 'WALLET', actionTab: 'wallet', features: ['Wallet Balance', 'Add Money +₹100', 'Add Money +₹500', 'Add Money +₹1000', 'Transaction History', 'Monthly Spend Report', 'Budget Set Slider', 'Budget Progress Bar', 'Saving Report', 'Cashback History', 'Coupon Savings Log', 'Glow Points Log', 'Refund History', 'Wallet Checkout Pay', 'Instant Bonus Credit', 'Scratch Reward Credit', 'Spin Win Credit', 'Gift Card Credit', 'Net Savings Calc', 'Zero Fee Transfers'] },
  { num: 19, range: '361–380', title: 'DELIVERY', actionTab: 'cart', features: ['Delivery Date Pick', 'Morning Time Slot', 'Evening Time Slot', 'Express Delivery', 'Same Day Motihari', 'Next Day Bihar', 'Village Home Delivery', 'Shop Pickup Parewa', 'Free Progress ₹499+', 'Live Route Map', 'Pincode Auto-Detect', '845418 Priority', '847211 Madhubani', 'COD Check', 'Delivery Boy Contact', 'Delivery OTP', 'ETA Date Formula', 'Courier Tracking', 'Fast Packing 24h', 'Pan-India Coverage'] },
  { num: 20, range: '381–400', title: 'EXTRAS', actionTab: 'home', features: ['400-Feature PDF Hub', 'Interactive Jump Links', 'Search 400 Features', 'East Champaran Brand', 'Reg Code 457898647', 'VAT LT100058875525', 'UPI 8294903200@sbi', 'Bilingual EN / HI', 'Mobile Bottom Nav', 'Notification Bell', 'Accessibility Labels', 'Responsive Grids', 'Toast Notifications', 'SafeImage Fallbacks', 'Offline Fallback Pins', 'Local Storage Sync', 'Fast Load Build', 'Clean Print Invoice', 'Security Verified', 'Customer First UX'] },
];
