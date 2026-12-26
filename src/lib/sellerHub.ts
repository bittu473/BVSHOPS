export interface SellerExtendedSettings {
  darkMode: boolean;
  soundAlerts: boolean;
  language: 'en' | 'hi';
  twoFactorEnabled: boolean;
  holidayMode: boolean;
  openTime: string;
  closeTime: string;
  deliveryPins: string;
  minOrderAmount: number;
  monthlyTarget: number;
  autoReplyText: string;
  autoReplyEnabled: boolean;
  sellerTier: 'Bronze' | 'Silver' | 'Gold';
}

export interface ProductExtraMeta {
  hindiName: string;
  sku: string;
  hsn: string;
  gstPercent: number;
  weight: string;
  expiry: string;
  barcode: string;
  warranty: string;
  returnable: boolean;
  fragile: boolean;
  perishable: boolean;
  costPrice: number;
}

export interface SellerReturnItem {
  id: string;
  orderNumber: string;
  customerName: string;
  productTitle: string;
  reason: string;
  amount: number;
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Refunded' | 'Exchanged';
  pickupBoy: string;
  damageNote: string;
  date: string;
}

export interface SupplierRecord {
  id: string;
  name: string;
  phone: string;
  address: string;
  gst: string;
  products: string;
  paymentDue: number;
  rating: number;
  blacklisted: boolean;
}

export interface SellerDeliveryBoy {
  id: string;
  name: string;
  phone: string;
  bikeNumber: string;
  area: string;
  aadhaarVerified: boolean;
  dlNumber: string;
  salary: number;
  onDuty: boolean;
  assignedOrders: number;
  cashCollected: number;
}

export interface SellerChatMsg {
  id: string;
  channel: 'Customer' | 'Admin' | 'Delivery Boy' | 'Supplier';
  sender: string;
  text: string;
  time: string;
  unread?: boolean;
}

export interface SellerStaffMember {
  id: string;
  name: string;
  phone: string;
  role: 'Manager' | 'Packer' | 'Cashier' | 'Delivery';
  branch: string;
  active: boolean;
}

export interface PosBillRecord {
  id: string;
  billNo: string;
  customerName: string;
  phone: string;
  mode: 'POS Walk-in' | 'Barcode Bill' | 'Phone Order' | 'Wholesale B2B';
  total: number;
  itemsSummary: string;
  date: string;
}

export interface SellerFeatureGroup {
  num: number;
  range: string;
  title: string;
  actionTab:
    | 'dashboard'
    | 'kyc'
    | 'myshop'
    | 'products'
    | 'orders'
    | 'returns'
    | 'earnings'
    | 'payouts'
    | 'coupons'
    | 'analytics'
    | 'customers'
    | 'stock'
    | 'delivery'
    | 'chat'
    | 'notifications'
    | 'reviews'
    | 'settings'
    | 'help'
    | 'pos';
  features: string[];
}

const KEYS = {
  settings: 'bv_seller_hub_settings_v1',
  meta: 'bv_seller_product_meta_v1',
  returns: 'bv_seller_returns_v1',
  suppliers: 'bv_seller_suppliers_v1',
  boys: 'bv_seller_delivery_boys_v1',
  chats: 'bv_seller_chats_v1',
  staff: 'bv_seller_staff_v1',
  pos: 'bv_seller_pos_bills_v1',
  blockedCustomers: 'bv_seller_blocked_cust_v1',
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
    // ignore quota errors
  }
}

export function loadSellerHubSettings(): SellerExtendedSettings {
  return readJson<SellerExtendedSettings>(KEYS.settings, {
    darkMode: false,
    soundAlerts: true,
    language: 'en',
    twoFactorEnabled: false,
    holidayMode: false,
    openTime: '08:00',
    closeTime: '21:00',
    deliveryPins: '845418, 845401, 845420, 847211',
    minOrderAmount: 99,
    monthlyTarget: 100000,
    autoReplyText: 'Namaste! BV Shop me aapka swagat hai. Aapka order jald pack karke bheja jayega.',
    autoReplyEnabled: true,
    sellerTier: 'Gold',
  });
}

export function saveSellerHubSettings(s: SellerExtendedSettings): void {
  writeJson(KEYS.settings, s);
}

export function loadProductMetaMap(): Record<string, ProductExtraMeta> {
  return readJson<Record<string, ProductExtraMeta>>(KEYS.meta, {});
}

export function saveProductMeta(productId: string, meta: ProductExtraMeta): void {
  const cur = loadProductMetaMap();
  cur[productId] = meta;
  writeJson(KEYS.meta, cur);
}

export function loadSellerReturns(): SellerReturnItem[] {
  return readJson<SellerReturnItem[]>(KEYS.returns, [
    {
      id: 'ret-1',
      orderNumber: 'BV1042',
      customerName: 'Rahul Kumar',
      productTitle: 'Glow Naturally Vitamin C Serum',
      reason: 'Cap slightly loose on arrival',
      amount: 499,
      status: 'Pending',
      pickupBoy: 'Rakesh Yadav',
      damageNote: 'Check seal before restocking',
      date: new Date().toLocaleDateString('en-IN'),
    },
  ]);
}

export function saveSellerReturns(list: SellerReturnItem[]): void {
  writeJson(KEYS.returns, list);
}

export function loadSuppliers(): SupplierRecord[] {
  return readJson<SupplierRecord[]>(KEYS.suppliers, [
    {
      id: 'sup-1',
      name: 'Shree Ganesh Beauty Distributors',
      phone: '9876543210',
      address: 'Main Road, Motihari, Bihar (845401)',
      gst: '10AABCS1429B1Z5',
      products: 'Serums, Face Wash, Lipsticks',
      paymentDue: 12500,
      rating: 4.8,
      blacklisted: false,
    },
    {
      id: 'sup-2',
      name: 'Champaran Agro & Kirana Hub',
      phone: '9123456789',
      address: 'Shikarganj Bazar, East Champaran (845418)',
      gst: '10BBCDE8821K1Z2',
      products: 'Rice, Atta, Mustard Oil, Spices',
      paymentDue: 4800,
      rating: 4.6,
      blacklisted: false,
    },
  ]);
}

export function saveSuppliers(list: SupplierRecord[]): void {
  writeJson(KEYS.suppliers, list);
}

export function loadSellerDeliveryBoys(): SellerDeliveryBoy[] {
  return readJson<SellerDeliveryBoy[]>(KEYS.boys, [
    {
      id: 'boy-1',
      name: 'Rakesh Kumar Yadav',
      phone: '9876511223',
      bikeNumber: 'BR-05-AB-4412',
      area: 'Parewa · Shikarganj · 845418',
      aadhaarVerified: true,
      dlNumber: 'BR0520210045123',
      salary: 12000,
      onDuty: true,
      assignedOrders: 6,
      cashCollected: 3450,
    },
    {
      id: 'boy-2',
      name: 'Aman Paswan',
      phone: '9934011882',
      bikeNumber: 'BR-05-CD-9081',
      area: 'Motihari Town · 845401',
      aadhaarVerified: true,
      dlNumber: 'BR0520220012900',
      salary: 11000,
      onDuty: false,
      assignedOrders: 2,
      cashCollected: 980,
    },
  ]);
}

export function saveSellerDeliveryBoys(list: SellerDeliveryBoy[]): void {
  writeJson(KEYS.boys, list);
}

export function loadSellerChats(): SellerChatMsg[] {
  return readJson<SellerChatMsg[]>(KEYS.chats, [
    {
      id: 'msg-1',
      channel: 'Customer',
      sender: 'Priya Singh',
      text: 'Sir, mera order Parewa 845418 tak aaj evening tak mil jayega?',
      time: '10:25 AM',
      unread: true,
    },
    {
      id: 'msg-2',
      channel: 'Admin',
      sender: 'BV Admin Desk',
      text: 'Festive banner live hai. Top discount products stock me ready rakhein.',
      time: '09:40 AM',
    },
    {
      id: 'msg-3',
      channel: 'Delivery Boy',
      sender: 'Rakesh Yadav',
      text: 'Main 20 minute me shop se pickup karne pahunch raha hoon.',
      time: '11:05 AM',
    },
    {
      id: 'msg-4',
      channel: 'Supplier',
      sender: 'Shree Ganesh Dist.',
      text: 'Naya Vitamin C batch ready hai. Dispatch confirm karein.',
      time: 'Yesterday',
    },
  ]);
}

export function saveSellerChats(list: SellerChatMsg[]): void {
  writeJson(KEYS.chats, list);
}

export function loadSellerStaff(): SellerStaffMember[] {
  return readJson<SellerStaffMember[]>(KEYS.staff, [
    {
      id: 'stf-1',
      name: 'Suman Devi',
      phone: '9801122334',
      role: 'Packer',
      branch: 'Parewa Main Branch',
      active: true,
    },
    {
      id: 'stf-2',
      name: 'Vikas Kumar',
      phone: '9708844551',
      role: 'Cashier',
      branch: 'Parewa Main Branch',
      active: true,
    },
  ]);
}

export function saveSellerStaff(list: SellerStaffMember[]): void {
  writeJson(KEYS.staff, list);
}

export function loadPosBills(): PosBillRecord[] {
  return readJson<PosBillRecord[]>(KEYS.pos, [
    {
      id: 'pos-1',
      billNo: 'POS-901',
      customerName: 'Walk-in Customer',
      phone: '9876500001',
      mode: 'POS Walk-in',
      total: 699,
      itemsSummary: 'Vitamin C Serum x1, Lip Gloss x1',
      date: new Date().toLocaleDateString('en-IN'),
    },
  ]);
}

export function savePosBills(list: PosBillRecord[]): void {
  writeJson(KEYS.pos, list);
}

export function loadBlockedCustomers(): string[] {
  return readJson<string[]>(KEYS.blockedCustomers, []);
}

export function saveBlockedCustomers(list: string[]): void {
  writeJson(KEYS.blockedCustomers, list);
}

// Gentle Web Audio "New Order Ting!" chime
export function playOrderTing(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // ignore autoplay restriction
  }
}

// Full 25 x 20 = 500 Features Directory for BV SHOP Seller Panel
export const SELLER_500_CATEGORIES: SellerFeatureGroup[] = [
  { num: 1, range: '1–20', title: 'SIGNUP', actionTab: 'kyc', features: ['Shop Name', 'Owner Name', 'Mobile OTP', 'Email Password', 'GST Input', 'PAN Number', 'Aadhaar Number', 'Bank Account', 'IFSC Code', 'Passbook Photo', 'Shop Address', 'Seller Agreement', 'KYC Submit', 'Google Sign-In', 'Remember Me', 'Eye Toggle', 'Register Shortcut', 'Location Pin', 'Electricity Bill', 'Live Selfie 25%'] },
  { num: 2, range: '21–40', title: 'KYC', actionTab: 'kyc', features: ['KYC Pending', 'KYC Approved', 'KYC Rejected', 'Reject Reason', 'Re-Upload Docs', 'Aadhaar Verify', 'PAN Verify', 'GST Verify', 'Bank Verify', 'Shop Photo Verify', 'KYC History', 'KYC Renew', 'Progress Bar', 'Checklist Grid', 'Signature Pad', 'Camera Crop', 'Map Picker', 'Cloud Metadata', 'Badge Status', 'Admin Review Sync'] },
  { num: 3, range: '41–60', title: 'SHOP', actionTab: 'myshop', features: ['Shop Edit', 'Banner Text', 'Description', 'Category Edit', 'Open Timing', 'Close Timing', 'Holiday Mode', 'Delivery Area', 'PIN List 845418', 'Min Order ₹', 'QR Code Preview', 'Visiting Card', 'Accent Color', 'Live Theme Preview', 'Logo Preview', 'Rating Summary', 'Product Count', 'Tagline Save', 'Share Shop Link', 'Storefront Link'] },
  { num: 4, range: '61–80', title: 'PRODUCT ADD', actionTab: 'products', features: ['Add Product', 'English Name', 'Hindi Name', 'Multi-Photo Pick', 'Video Link Note', 'Selling Price', 'MRP Strikethrough', 'Auto Discount %', 'Stock Quantity', 'Size/Colour/Shade', 'Weight Input', 'Description', 'Expiry Date', 'Barcode Number', 'Category Picker', 'Brand Name', 'Highlight Tag', 'Status Selector', 'Draft Mode', 'Publish Live'] },
  { num: 5, range: '81–100', title: 'PRODUCT MANAGE', actionTab: 'products', features: ['My Products List', 'Live Search', 'Edit Product', 'Delete Product', 'Active/Pause Toggle', 'Bulk CSV Export', 'Bulk Price Adjust', 'Status Approved', 'Star Rating', 'Review Count', 'Reply Trigger', 'Views Hint', 'Profit Margin %', 'Low Stock Filter', 'Active Filter', 'Grid/Table Toggle', 'Quick Image Preview', 'Duplicate Draft', 'SKU Column', 'Sync Firestore'] },
  { num: 6, range: '101–120', title: 'CATEGORY', actionTab: 'products', features: ['Category', 'Sub Category', 'Brand Tag', 'Search Tag', 'Keyword', 'SEO Title', 'SKU Code', 'HSN Code', 'GST % Slab', 'Warranty Info', 'Returnable Flag', 'Fragile Flag', 'Perishable Flag', 'Skin Care', 'Makeup', 'Hair Care', 'Body Care', 'Combos', 'Unit Type', 'Tax Inclusive'] },
  { num: 7, range: '121–140', title: 'ORDER NEW', actionTab: 'orders', features: ['New Order Ting', 'Accept Button', 'Reject Button', 'Hold Order', 'Customer Name', 'Customer Phone', 'Shipping Address', 'Ordered Items', 'COD Badge', 'Prepaid Badge', 'Print Invoice', 'Shipping Label', 'Order Note', 'Pending Badge', 'Live Firestore Feed', 'Sound Toggle', 'Order Search', 'City Filter', 'Auto Refresh', 'Courier Select'] },
  { num: 8, range: '141–160', title: 'PACKING', actionTab: 'orders', features: ['Packed Button', 'Packing Photo Note', 'Packing Video Tag', 'Box Size Picker', 'Invoice Print', 'Label Print', 'Barcode Print', 'Ready For Pickup', 'Handover Photo', 'Signature Check', 'Packing Slip Modal', 'Item Checklist', 'Weight Stamp', 'Delhivery Option', 'BlueDart Option', 'DTDC Option', 'Ecom Express', 'AWB Prep', 'Safety Seal Note', 'Fragile Label'] },
  { num: 9, range: '161–180', title: 'TRACKING', actionTab: 'orders', features: ['Status Timeline', 'Pending Step', 'Confirmed Step', 'Packed Step', 'Shipped Step', 'Out For Delivery', 'Delivered Step', 'Delivered OTP', 'Delay Flag', 'Fail Attempt', 'Reschedule Note', 'Customer Chat', 'Admin Chat', 'Delivery Boy Chat', 'Cancel Reason', 'ETA Date', 'PIN Tracking', 'Live Sync', 'Order History', 'Payment Verify'] },
  { num: 10, range: '181–200', title: 'RETURN', actionTab: 'returns', features: ['Return List', 'Return Photo', 'Accept Return', 'Reject Return', 'Pickup Date', 'Pickup Boy', 'Damage Check', 'Refund Trigger', 'Exchange Option', 'Return Loss Calc', 'Return Chat', 'Order Number', 'Reason Display', 'Status Badge', 'Restock Note', 'Auto Notify', 'Filter Pending', 'Filter Refunded', 'Loss Summary', 'Add Manual Return'] },
  { num: 11, range: '201–220', title: 'PAISA', actionTab: 'earnings', features: ['Today Sale', 'Week Sale', 'Month Sale', 'Gross Revenue', 'Commission 10%', 'TDS 1%', 'Available Balance', 'Payout Request', 'Payout History', 'Seller Wallet', 'GST Report', 'Profit Calculator', 'Net Margin Calc', 'Cost Deduction', 'Next Payout Date', 'UPI Withdraw', 'Min ₹100 Check', 'Status Tracking', 'CSV Summary', 'Instant Balance'] },
  { num: 12, range: '221–240', title: 'REPORT', actionTab: 'analytics', features: ['Sales Trend Chart', 'Day/Week/Month', 'Year Summary', 'Best Seller', 'Worst Seller', 'Category Pie Chart', 'Customer Cities', 'Village Sale Hint', 'Return % Rate', 'Cancel % Rate', 'CSV Export', 'Print PDF Report', 'Monthly Target Set', 'Target Gauge', 'Order Count Graph', 'Revenue Share', 'Low Stock Metric', 'Growth Indicator', 'Top SKU', 'Live Update'] },
  { num: 13, range: '241–260', title: 'CUSTOMER', actionTab: 'customers', features: ['My Customers', 'Search Phone', 'Search Name', 'Order History', 'Total Spent', 'Direct Chat', 'WhatsApp Link', 'Block Customer', 'Unblock Toggle', 'Repeat Badge', 'New Badge', 'Birthday List', 'Offer Send WA', 'Coupon Send', 'Complaint Note', 'City Tag', 'PIN Code View', 'Last Order Date', 'COD Count', 'Customer Notes'] },
  { num: 14, range: '261–280', title: 'PROMOTION', actionTab: 'coupons', features: ['Create Coupon', 'Promo Code Input', 'Discount %', 'Min Order ₹', 'Buy 1 Get 1 Tag', 'Flash Sale Banner', 'Festival Offer', 'Combo Offer', 'Free Delivery Tag', 'Bulk Discount', 'Promotion Result', 'Promotion Cost', 'Usage Count', 'Active Toggle', 'Delete Coupon', 'Copy Share Text', 'WhatsApp Promo', 'FESTIVE15 Ready', 'GLOW20 Ready', 'Live Store Sync'] },
  { num: 15, range: '281–300', title: 'STOCK', actionTab: 'stock', features: ['Stock List', 'Stock +1 / +10', 'Stock −1 Adjust', 'Low Stock Alert', 'Out Of Stock Alert', 'Purchase Date', 'Supplier Link', 'Bill Upload Note', 'Expiry Alert', 'Damage Log', 'Barcode Scan Input', 'Demand Forecast', 'Auto Order Flag', 'Unit Cost Track', 'Category Stock', 'Reorder Level', 'Live Save', 'Stock Value ₹', 'Batch Note', 'Quick Restock'] },
  { num: 16, range: '301–320', title: 'SUPPLIER', actionTab: 'stock', features: ['Add Supplier', 'Supplier Name', 'Phone Number', 'Address Input', 'GST Number', 'Product List', 'Price List Note', 'Bill Reference', 'Payment Due ₹', 'Mark Paid', 'Supplier Rating', 'Direct Call', 'WhatsApp Chat', 'Purchase Return', 'Blacklist Toggle', 'Active Badge', 'Delete Supplier', 'Edit Info', 'Total Dues KPI', 'Search Supplier'] },
  { num: 17, range: '321–340', title: 'DELIVERY BOY', actionTab: 'delivery', features: ['Add Boy', 'Name Input', 'Phone Number', 'Photo Avatar', 'Aadhaar Verified', 'DL Number', 'Bike Number', 'Assigned Area', 'Monthly Salary', 'Duty ON/OFF', 'Live Location Note', 'Order Assign +1', 'Cash Collected ₹', 'Settle Cash', 'Call Boy Button', 'WhatsApp Boy', 'Remove Boy', 'Fleet Summary', 'On-Duty Count', 'Parewa Coverage'] },
  { num: 18, range: '341–360', title: 'CHAT', actionTab: 'chat', features: ['Customer Chat', 'Admin Chat', 'Delivery Boy Chat', 'Supplier Chat', 'Send Text', 'Photo Note', 'Voice Note Tag', 'Quick Templates', 'Auto Reply Toggle', 'Auto Reply Edit', 'Read/Unread Badge', 'Block User', 'Order Link Send', 'Offer Code Send', 'Time Stamp', 'Channel Switcher', 'WhatsApp Hand-off', 'Message History', 'Search Chats', 'Instant Reply'] },
  { num: 19, range: '361–380', title: 'NOTIFICATION', actionTab: 'notifications', features: ['New Order Alert', 'Low Stock Alert', 'Return Alert', 'Payout Alert', 'KYC Alert', 'Admin Message', 'Customer Message', 'Rating Alert', 'Review Alert', 'Sound ON/OFF', 'Test Ting Button', 'Language Switch', 'Alert History', 'Badge Counter', 'Priority Tag', 'Timestamp', 'Mark Read', 'Clear Logs', 'Auto Trigger', 'Desktop Friendly'] },
  { num: 20, range: '381–400', title: 'RATING', actionTab: 'reviews', features: ['Shop Rating Avg', 'Product Rating', 'Review List', 'Seller Reply', 'Report Review', 'Rating Graph', '5 Star Bar', '4 Star Bar', '3 Star Bar', '2 Star Bar', '1 Star Bar', 'Trusted Badge', 'Level Bronze', 'Level Silver', 'Level Gold', 'Reply Draft Save', 'Verified Buyer', 'Response Time Tip', 'Date Stamp', 'Firestore Sync'] },
  { num: 21, range: '401–420', title: 'SETTING', actionTab: 'settings', features: ['Profile Edit', 'Store Name', 'Owner Name', 'Tagline', 'Phone/Email Info', 'Hindi/English', 'Dark Mode Toggle', '2-Step Verify', 'Sound Alerts', 'Bank/GST Change', 'UPI ID Update', 'Holiday Mode', 'Shop Close Req', 'Delete Account Req', 'Category Default', 'Auto Reply Save', 'Min Order Save', 'PIN Coverage', 'Open/Close Time', 'Save All'] },
  { num: 22, range: '421–440', title: 'HELP', actionTab: 'help', features: ['Help Centre', 'Video Tutorials', 'FAQ List', 'Admin Direct Call', 'WhatsApp Support', 'Seller Community', 'Training Guide', 'Seller Certificate', 'Guide PDF Print', 'Raise Complaint', 'Packaging Tips', 'GST Help', 'Payout SLA', 'Return Policy', '845418 Hub Info', 'Response Email', 'Growth Tips', 'Commission Info', 'Policy Docs', 'Ticket Log'] },
  { num: 23, range: '441–460', title: 'ADVANCE', actionTab: 'pos', features: ['POS Walk-in Bill', 'Barcode Billing', 'Phone Order Entry', 'Wholesale B2B', 'Bulk Order Log', 'Export Bills CSV', 'Multiple Shop', 'Branch Switcher', 'Add Staff Member', 'Staff Role Assign', 'Manager Role', 'Packer Role', 'Cashier Role', 'Delivery Role', 'Staff Toggle', 'Quick Bill Print', 'Auto Bill Number', 'Customer Phone', 'Daily POS Total', 'Sales History'] },
  { num: 24, range: '461–480', title: 'SECURITY', actionTab: 'settings', features: ['2-Step OTP Lock', 'Role Access', 'Firestore Auth', 'Owner Check', 'GST Validation', 'UPI Validation', 'Audit Log', 'KYC Data Lock', 'SafeImage Guard', 'Session Info', 'Backup CSV', 'TDS Tracking', 'Commission Lock', 'Blacklist Guard', 'Customer Block', 'Report Abuse', 'Secure Export', 'Data Privacy', 'Terms & SLA', 'Compliance Ready'] },
  { num: 25, range: '481–500', title: 'HUB EXTRAS', actionTab: 'dashboard', features: ['500-Feature Hub', 'Search 500 Items', 'Quick Jump Tabs', 'Parewa 845418', 'Motihari Bihar', 'Seller Certificate', 'Visiting Card', 'QR Standee', 'Share Store WA', 'Growth Tips', 'Dark Mode Theme', 'Mobile Drawer', 'Desktop Sidebar', 'Zero Admin Impact', 'Zero Store Impact', 'Live Listeners', 'Offline Cache', 'Fast Vite Build', 'Toast Alerts', 'Seller First UX'] },
];
