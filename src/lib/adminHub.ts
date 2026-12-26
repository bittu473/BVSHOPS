export type AdminTabExtended =
  | 'dashboard'
  | 'analytics'
  | 'orders'
  | 'products'
  | 'sellers'
  | 'delivery'
  | 'notifications'
  | 'users'
  | 'coupons'
  | 'payouts'
  | 'reviews'
  | 'settings'
  | 'system'
  | 'returns'
  | 'staff'
  | 'collection'
  | 'pincodes'
  | 'complaints'
  | 'fraud'
  | 'cms';

export interface BackupHistoryEntry {
  id: string;
  label: string;
  createdAt: string;
  sizeKb: number;
  type: 'Manual JSON' | 'Auto Snapshot' | 'Restored';
}

export interface CategoryCommissionMap {
  Grocery: number;
  Beauty: number;
  Combos: number;
  Electronics: number;
  Fashion: number;
  Home: number;
}

export interface AdminExtendedSettings {
  darkMode: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  codEnabled: boolean;
  upiEnabled: boolean;
  cardEnabled: boolean;
  walletEnabled: boolean;
  autoFaqBot: boolean;
  autoTrackBot: boolean;
  autoOrderConfirmRule: boolean;
  botWelcomeMsg: string;
  botAutoReplyDelaySec: number;
  botEscalationPhone: string;
  appVersion: string;
  minAppVersion: string;
  forceUpdate: boolean;
  pushSoundEnabled: boolean;
  siteDomain: string;
  defaultDeliveryDays: number;
  freeDeliveryAbove: number;
  taxGstPercent: number;
  codRiskThreshold: number;
  walletPointValueRs: number;
  wholesaleMinQty: number;
  wholesaleDiscountPct: number;
  categoryCommissions: CategoryCommissionMap;
  backupHistory: BackupHistoryEntry[];
}

export interface AdminStaffRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: 'Super' | 'Hub' | 'Call' | 'Packer' | 'Driver' | 'Accounts' | 'Read';
  hub: string;
  dutyOn: boolean;
  salary: number;
  leaveCount: number;
  presentDays: number;
  status: 'Active' | 'On Leave' | 'Suspended';
}

export interface AdminPincodeRule {
  pin: string;
  area: string;
  city: string;
  state: string;
  deliveryDays: number;
  deliveryCharge: number;
  codAllowed: boolean;
  assignedBoy: string;
  active: boolean;
}

export interface AdminReturnItem {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  productName: string;
  reason: string;
  pickupBoy: string;
  damageCheck: 'Pending' | 'Good Condition' | 'Damaged' | 'Missing Item';
  status: 'Requested' | 'Pickup Scheduled' | 'Approved' | 'Rejected' | 'Refunded' | 'Exchanged';
  refundAmount: number;
  lossAmount: number;
  date: string;
}

export interface AdminComplaintItem {
  id: string;
  byRole: 'Customer' | 'Seller' | 'Delivery Boy';
  name: string;
  phone: string;
  subject: string;
  message: string;
  assignedStaff: string;
  priority: 'High' | 'Normal' | 'Low';
  status: 'Open' | 'Pending' | 'Solved';
  resolutionNote: string;
  date: string;
}

export interface AdminWalletEntry {
  id: string;
  userLabel: string;
  contact: string;
  type: 'Add' | 'Deduct' | 'Gift Card' | 'Points Conversion';
  amount: number;
  giftCode?: string;
  reason: string;
  date: string;
}

export interface AdminFraudRule {
  id: string;
  entityType: 'Seller' | 'Product' | 'Review' | 'Customer COD' | 'Order';
  entityName: string;
  reason: string;
  riskScore: number;
  status: 'Flagged' | 'Blocked' | 'Cleared';
  detectedAt: string;
}

export interface AdminHubWarehouse {
  id: string;
  name: string;
  address: string;
  pincode: string;
  manager: string;
  stockCount: number;
  staffCount: number;
  vehiclesCount: number;
  rentExpense: number;
  cctvStatus: 'Online' | 'Offline' | 'Maintenance';
}

export interface AdminContentLegalDoc {
  id: string;
  type: 'Policy' | 'Agreement' | 'License';
  title: string;
  refNumber: string;
  expiryDate: string;
  status: 'Active' | 'Expiring Soon' | 'Draft';
  content: string;
  updatedAt: string;
}

export interface AdminCategoryItem {
  id: string;
  nameEn: string;
  nameHi: string;
  subCategories: string;
  commissionPercent: number;
  active: boolean;
  sortOrder: number;
}

export interface AdminMarketingCampaign {
  id: string;
  name: string;
  channel: 'WhatsApp' | 'SMS' | 'Email' | 'Instagram' | 'Facebook' | 'Lucky Draw' | 'Spin & Win';
  budget: number;
  spent: number;
  reach: number;
  conversions: number;
  status: 'Draft' | 'Active' | 'Completed';
}

export interface AdminCollectionEntry {
  id: string;
  boyName: string;
  phone: string;
  route: string;
  expectedAmount: number;
  collectedAmount: number;
  mode: 'Cash' | 'UPI' | 'Bank';
  verified: boolean;
  date: string;
}

export interface AdminFeatureSection {
  id: number;
  title: string;
  range: string;
  tab: AdminTabExtended;
  badgeColor: string;
  features: string[];
}

const KEYS = {
  settings: 'bv_admin_hub_settings_v1',
  staff: 'bv_admin_hub_staff_v1',
  pincodes: 'bv_admin_hub_pincodes_v1',
  returns: 'bv_admin_hub_returns_v1',
  complaints: 'bv_admin_hub_complaints_v1',
  wallet: 'bv_admin_hub_wallet_v1',
  fraud: 'bv_admin_hub_fraud_v1',
  hubs: 'bv_admin_hub_hubs_v1',
  docs: 'bv_admin_hub_docs_v1',
  categories: 'bv_admin_hub_categories_v1',
  campaigns: 'bv_admin_hub_campaigns_v1',
  collections: 'bv_admin_hub_collections_v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export const DEFAULT_ADMIN_EXTENDED_SETTINGS: AdminExtendedSettings = {
  darkMode: false,
  maintenanceMode: false,
  maintenanceMessage: 'BV Shop is upgrading for a faster shopping experience. Back shortly!',
  codEnabled: true,
  upiEnabled: true,
  cardEnabled: true,
  walletEnabled: true,
  autoFaqBot: true,
  autoTrackBot: true,
  autoOrderConfirmRule: false,
  botWelcomeMsg: 'Namaste! BV Shop Support mein aapka swagat hai. Order track ya help ke liye option chunein.',
  botAutoReplyDelaySec: 2,
  botEscalationPhone: '+91 8294903200',
  appVersion: '3.4.0',
  minAppVersion: '3.0.0',
  forceUpdate: false,
  pushSoundEnabled: true,
  siteDomain: 'bittubhaishop.netlify.app',
  defaultDeliveryDays: 2,
  freeDeliveryAbove: 499,
  taxGstPercent: 18,
  codRiskThreshold: 3000,
  walletPointValueRs: 0.5,
  wholesaleMinQty: 10,
  wholesaleDiscountPct: 15,
  categoryCommissions: {
    Grocery: 5,
    Beauty: 10,
    Combos: 8,
    Electronics: 7,
    Fashion: 12,
    Home: 9,
  },
  backupHistory: [
    {
      id: 'bkp-seed-1',
      label: 'Initial Hub Snapshot',
      createdAt: '2026-12-26 07:00',
      sizeKb: 148,
      type: 'Auto Snapshot',
    },
  ],
};

export const DEFAULT_STAFF: AdminStaffRecord[] = [
  {
    id: 'stf-1',
    name: 'Bittu Yadav',
    phone: '8294903200',
    email: 'bittukumarparewa91029@gmail.com',
    role: 'Super',
    hub: 'Parewa Main Hub',
    dutyOn: true,
    salary: 0,
    leaveCount: 0,
    presentDays: 26,
    status: 'Active',
  },
  {
    id: 'stf-2',
    name: 'Ramesh Kumar',
    phone: '9876501122',
    email: 'ramesh.hub@bvshop.in',
    role: 'Hub',
    hub: 'Parewa Main Hub',
    dutyOn: true,
    salary: 18000,
    leaveCount: 1,
    presentDays: 24,
    status: 'Active',
  },
  {
    id: 'stf-3',
    name: 'Priya Singh',
    phone: '9812345670',
    email: 'priya.call@bvshop.in',
    role: 'Call',
    hub: 'Motihari Desk',
    dutyOn: true,
    salary: 12000,
    leaveCount: 2,
    presentDays: 23,
    status: 'Active',
  },
  {
    id: 'stf-4',
    name: 'Vikash Paswan',
    phone: '9708123456',
    email: 'vikash.pack@bvshop.in',
    role: 'Packer',
    hub: 'Parewa Main Hub',
    dutyOn: false,
    salary: 10500,
    leaveCount: 0,
    presentDays: 25,
    status: 'Active',
  },
  {
    id: 'stf-5',
    name: 'Sanjay Verma',
    phone: '9934509876',
    email: 'sanjay.acc@bvshop.in',
    role: 'Accounts',
    hub: 'Motihari Desk',
    dutyOn: true,
    salary: 22000,
    leaveCount: 1,
    presentDays: 24,
    status: 'Active',
  },
];

export const DEFAULT_PINCODES: AdminPincodeRule[] = [
  {
    pin: '845418',
    area: 'Parewa / Shikarganj',
    city: 'Motihari (East Champaran)',
    state: 'Bihar',
    deliveryDays: 1,
    deliveryCharge: 0,
    codAllowed: true,
    assignedBoy: 'Raju Rider',
    active: true,
  },
  {
    pin: '845401',
    area: 'Motihari Main Market',
    city: 'Motihari (East Champaran)',
    state: 'Bihar',
    deliveryDays: 1,
    deliveryCharge: 20,
    codAllowed: true,
    assignedBoy: 'Manoj Express',
    active: true,
  },
  {
    pin: '845420',
    area: 'Shikarganj Chowk',
    city: 'East Champaran',
    state: 'Bihar',
    deliveryDays: 2,
    deliveryCharge: 30,
    codAllowed: true,
    assignedBoy: 'Raju Rider',
    active: true,
  },
  {
    pin: '847211',
    area: 'Madhubani Town',
    city: 'Madhubani',
    state: 'Bihar',
    deliveryDays: 3,
    deliveryCharge: 49,
    codAllowed: true,
    assignedBoy: 'Bihar Courier Hub',
    active: true,
  },
  {
    pin: '845416',
    area: 'Chakia Bazar',
    city: 'East Champaran',
    state: 'Bihar',
    deliveryDays: 2,
    deliveryCharge: 40,
    codAllowed: true,
    assignedBoy: 'Manoj Express',
    active: true,
  },
  {
    pin: '845429',
    area: 'Raxaul Border',
    city: 'East Champaran',
    state: 'Bihar',
    deliveryDays: 3,
    deliveryCharge: 60,
    codAllowed: false,
    assignedBoy: 'Bihar Courier Hub',
    active: false,
  },
];

export const DEFAULT_RETURNS: AdminReturnItem[] = [
  {
    id: 'ret-101',
    orderId: 'ORD-845418',
    customerName: 'Anjali Kumari',
    customerPhone: '9934122334',
    productName: 'Rose Glow Serum 30ml',
    reason: 'Seal broken during transit',
    pickupBoy: 'Raju Rider',
    damageCheck: 'Damaged',
    status: 'Pickup Scheduled',
    refundAmount: 499,
    lossAmount: 180,
    date: '2026-12-25',
  },
  {
    id: 'ret-102',
    orderId: 'ORD-845409',
    customerName: 'Rahul Verma',
    customerPhone: '9835445566',
    productName: 'Hydra Matte Lip Kit',
    reason: 'Shade mismatch requested exchange',
    pickupBoy: 'Manoj Express',
    damageCheck: 'Good Condition',
    status: 'Exchanged',
    refundAmount: 0,
    lossAmount: 45,
    date: '2026-12-24',
  },
];

export const DEFAULT_COMPLAINTS: AdminComplaintItem[] = [
  {
    id: 'cmp-1',
    byRole: 'Customer',
    name: 'Pooja Devi',
    phone: '9123456780',
    subject: 'Late delivery in Parewa',
    message: 'Order #ORD-845412 was expected yesterday evening.',
    assignedStaff: 'Priya Singh',
    priority: 'High',
    status: 'Open',
    resolutionNote: '',
    date: '2026-12-26',
  },
  {
    id: 'cmp-2',
    byRole: 'Seller',
    name: 'Champaran Beauty Mart',
    phone: '9931002211',
    subject: 'Weekly payout settlement inquiry',
    message: 'Kindly confirm UTR reference for last week settlement.',
    assignedStaff: 'Sanjay Verma',
    priority: 'Normal',
    status: 'Pending',
    resolutionNote: 'Bank verification initiated.',
    date: '2026-12-25',
  },
  {
    id: 'cmp-3',
    byRole: 'Delivery Boy',
    name: 'Raju Rider',
    phone: '9801980123',
    subject: 'Pin location mismatch',
    message: 'Customer landmark near Shikarganj chowk updated.',
    assignedStaff: 'Ramesh Kumar',
    priority: 'Low',
    status: 'Solved',
    resolutionNote: 'Landmark updated in customer profile.',
    date: '2026-12-24',
  },
];

export const DEFAULT_WALLET: AdminWalletEntry[] = [
  {
    id: 'wal-1',
    userLabel: 'Anjali Kumari',
    contact: '9934122334',
    type: 'Add',
    amount: 100,
    reason: 'Goodwill delay cashback',
    date: '2026-12-25',
  },
  {
    id: 'wal-2',
    userLabel: 'Festival Gift Batch',
    contact: 'ALL',
    type: 'Gift Card',
    amount: 250,
    giftCode: 'BVGIFT250',
    reason: 'New Year Promo Voucher',
    date: '2026-12-26',
  },
];

export const DEFAULT_FRAUD: AdminFraudRule[] = [
  {
    id: 'frd-1',
    entityType: 'Customer COD',
    entityName: 'COD Repeat Refusal (9709***21)',
    reason: '3 consecutive COD parcels refused at doorstep',
    riskScore: 86,
    status: 'Flagged',
    detectedAt: '2026-12-26',
  },
  {
    id: 'frd-2',
    entityType: 'Review',
    entityName: 'Duplicate 5-star burst on Lip Gloss',
    reason: 'Identical text posted from same IP window',
    riskScore: 72,
    status: 'Flagged',
    detectedAt: '2026-12-25',
  },
  {
    id: 'frd-3',
    entityType: 'Product',
    entityName: 'Unverified Clone Perfumes Pack',
    reason: 'MRP mismatch & missing batch/expiry image',
    riskScore: 91,
    status: 'Blocked',
    detectedAt: '2026-12-23',
  },
];

export const DEFAULT_HUBS: AdminHubWarehouse[] = [
  {
    id: 'hub-1',
    name: 'Parewa Main Hub',
    address: 'AT Parewa, PS Shikarganj, East Champaran',
    pincode: '845418',
    manager: 'Ramesh Kumar',
    stockCount: 4820,
    staffCount: 9,
    vehiclesCount: 5,
    rentExpense: 18000,
    cctvStatus: 'Online',
  },
  {
    id: 'hub-2',
    name: 'Motihari Dispatch Desk',
    address: 'Main Road, Near Chhatauni Chowk, Motihari',
    pincode: '845401',
    manager: 'Sanjay Verma',
    stockCount: 1640,
    staffCount: 5,
    vehiclesCount: 3,
    rentExpense: 14500,
    cctvStatus: 'Online',
  },
  {
    id: 'hub-3',
    name: 'Madhubani Mini Point',
    address: 'Station Road, Madhubani Town',
    pincode: '847211',
    manager: 'Deepak Jha',
    stockCount: 620,
    staffCount: 2,
    vehiclesCount: 1,
    rentExpense: 7500,
    cctvStatus: 'Maintenance',
  },
];

export const DEFAULT_DOCS: AdminContentLegalDoc[] = [
  {
    id: 'doc-1',
    type: 'Policy',
    title: 'Privacy Policy',
    refNumber: 'POL-PRIV-2026',
    expiryDate: '2027-12-31',
    status: 'Active',
    content: 'BV Shop respects user privacy. Data is used strictly for order fulfillment and account security.',
    updatedAt: '2026-12-20',
  },
  {
    id: 'doc-2',
    type: 'Policy',
    title: 'Terms & Conditions',
    refNumber: 'POL-TNC-2026',
    expiryDate: '2027-12-31',
    status: 'Active',
    content: 'All orders placed on BV Shop (bittubhaishop.netlify.app) are subject to local jurisdiction of Motihari, Bihar.',
    updatedAt: '2026-12-20',
  },
  {
    id: 'doc-3',
    type: 'Policy',
    title: 'Return & Delivery Policy',
    refNumber: 'POL-RET-2026',
    expiryDate: '2027-12-31',
    status: 'Active',
    content: '7-day easy return for damaged or wrong beauty items with unboxing photo. Fast local delivery in 845418 & 845401.',
    updatedAt: '2026-12-22',
  },
  {
    id: 'doc-4',
    type: 'Agreement',
    title: 'Seller Partner Agreement',
    refNumber: 'AGR-SLR-04',
    expiryDate: '2027-06-30',
    status: 'Active',
    content: 'Standard marketplace terms, commission slab (Grocery 5%, Beauty 10%), and genuine product compliance.',
    updatedAt: '2026-12-15',
  },
  {
    id: 'doc-5',
    type: 'Agreement',
    title: 'Delivery Boy & Staff Agreement',
    refNumber: 'AGR-DLV-02',
    expiryDate: '2027-06-30',
    status: 'Active',
    content: 'COD cash handover within 24 hours, valid DL/ID proof, and customer courtesy guidelines.',
    updatedAt: '2026-12-15',
  },
  {
    id: 'doc-6',
    type: 'License',
    title: 'Business Registration & VAT ID',
    refNumber: '457898647 / LT100058875525',
    expiryDate: '2028-03-31',
    status: 'Active',
    content: 'Registered business record for BV Shopping Group, AT Parewa, PS Shikarganj, Motihari, Bihar.',
    updatedAt: '2026-12-01',
  },
  {
    id: 'doc-7',
    type: 'License',
    title: 'Udyam / MSME Registration',
    refNumber: 'UDYAM-BR-26-004812',
    expiryDate: '2027-03-15',
    status: 'Expiring Soon',
    content: 'MSME certificate renewal reminder scheduled 60 days prior to expiry.',
    updatedAt: '2026-11-10',
  },
  {
    id: 'doc-8',
    type: 'License',
    title: 'Shop Act / FSSAI / Trade License',
    refNumber: 'BR-MOT-TL-2026-881',
    expiryDate: '2027-01-31',
    status: 'Expiring Soon',
    content: 'Local grocery & cosmetic retail trade permit for East Champaran dispatch hub.',
    updatedAt: '2026-10-02',
  },
];

export const DEFAULT_CATEGORIES: AdminCategoryItem[] = [
  { id: 'cat-1', nameEn: 'Beauty & Skincare', nameHi: 'ब्यूटी और स्किनकेयर', subCategories: 'Serums, Lipsticks, Sunscreen, Face Wash', commissionPercent: 10, active: true, sortOrder: 1 },
  { id: 'cat-2', nameEn: 'Grocery & Daily Needs', nameHi: 'किराना और डेली जरूरत', subCategories: 'Soap, Shampoo, Oil, Household', commissionPercent: 5, active: true, sortOrder: 2 },
  { id: 'cat-3', nameEn: 'Festive Combos', nameHi: 'कॉम्बो पैक', subCategories: 'Bridal Kit, Glow Kit, Gift Hampers', commissionPercent: 8, active: true, sortOrder: 3 },
  { id: 'cat-4', nameEn: 'Hair Care', nameHi: 'हेयर केयर', subCategories: 'Shampoo, Serum, Hair Oil, Masks', commissionPercent: 10, active: true, sortOrder: 4 },
  { id: 'cat-5', nameEn: 'Fragrance & Body', nameHi: 'परफ्यूम और बॉडी', subCategories: 'EDP, Body Mist, Deodorants, Lotion', commissionPercent: 11, active: true, sortOrder: 5 },
];

export const DEFAULT_CAMPAIGNS: AdminMarketingCampaign[] = [
  { id: 'cmpg-1', name: 'New Year Parewa Mega Sale', channel: 'WhatsApp', budget: 5000, spent: 2200, reach: 6400, conversions: 214, status: 'Active' },
  { id: 'cmpg-2', name: 'BVSHOP100 SMS Blast', channel: 'SMS', budget: 3000, spent: 1450, reach: 9200, conversions: 148, status: 'Active' },
  { id: 'cmpg-3', name: 'Spin & Win Beauty Wheel', channel: 'Spin & Win', budget: 8000, spent: 4100, reach: 5120, conversions: 390, status: 'Active' },
  { id: 'cmpg-4', name: 'Motihari Bridal Reel Boost', channel: 'Instagram', budget: 6000, spent: 6000, reach: 28500, conversions: 312, status: 'Completed' },
];

export const DEFAULT_COLLECTIONS: AdminCollectionEntry[] = [
  { id: 'col-1', boyName: 'Raju Rider', phone: '9801980123', route: 'Parewa - Shikarganj (845418)', expectedAmount: 8450, collectedAmount: 8450, mode: 'Cash', verified: true, date: '2026-12-26' },
  { id: 'col-2', boyName: 'Manoj Express', phone: '9934099340', route: 'Motihari Town (845401)', expectedAmount: 11200, collectedAmount: 10900, mode: 'UPI', verified: false, date: '2026-12-26' },
  { id: 'col-3', boyName: 'Santosh Fleet', phone: '9708097080', route: 'Chakia Route (845416)', expectedAmount: 5300, collectedAmount: 5300, mode: 'Bank', verified: true, date: '2026-12-25' },
];

export const loadAdminSettings = () => readJson<AdminExtendedSettings>(KEYS.settings, DEFAULT_ADMIN_EXTENDED_SETTINGS);
export const saveAdminSettings = (v: AdminExtendedSettings) => writeJson(KEYS.settings, v);

export const loadStaff = () => readJson<AdminStaffRecord[]>(KEYS.staff, DEFAULT_STAFF);
export const saveStaff = (v: AdminStaffRecord[]) => writeJson(KEYS.staff, v);

export const loadPincodes = () => readJson<AdminPincodeRule[]>(KEYS.pincodes, DEFAULT_PINCODES);
export const savePincodes = (v: AdminPincodeRule[]) => writeJson(KEYS.pincodes, v);

export const loadReturns = () => readJson<AdminReturnItem[]>(KEYS.returns, DEFAULT_RETURNS);
export const saveReturns = (v: AdminReturnItem[]) => writeJson(KEYS.returns, v);

export const loadComplaints = () => readJson<AdminComplaintItem[]>(KEYS.complaints, DEFAULT_COMPLAINTS);
export const saveComplaints = (v: AdminComplaintItem[]) => writeJson(KEYS.complaints, v);

export const loadWalletEntries = () => readJson<AdminWalletEntry[]>(KEYS.wallet, DEFAULT_WALLET);
export const saveWalletEntries = (v: AdminWalletEntry[]) => writeJson(KEYS.wallet, v);

export const loadFraudRules = () => readJson<AdminFraudRule[]>(KEYS.fraud, DEFAULT_FRAUD);
export const saveFraudRules = (v: AdminFraudRule[]) => writeJson(KEYS.fraud, v);

export const loadHubs = () => readJson<AdminHubWarehouse[]>(KEYS.hubs, DEFAULT_HUBS);
export const saveHubs = (v: AdminHubWarehouse[]) => writeJson(KEYS.hubs, v);

export const loadDocs = () => readJson<AdminContentLegalDoc[]>(KEYS.docs, DEFAULT_DOCS);
export const saveDocs = (v: AdminContentLegalDoc[]) => writeJson(KEYS.docs, v);

export const loadCategories = () => readJson<AdminCategoryItem[]>(KEYS.categories, DEFAULT_CATEGORIES);
export const saveCategories = (v: AdminCategoryItem[]) => writeJson(KEYS.categories, v);

export const loadCampaigns = () => readJson<AdminMarketingCampaign[]>(KEYS.campaigns, DEFAULT_CAMPAIGNS);
export const saveCampaigns = (v: AdminMarketingCampaign[]) => writeJson(KEYS.campaigns, v);

export const loadCollections = () => readJson<AdminCollectionEntry[]>(KEYS.collections, DEFAULT_COLLECTIONS);
export const saveCollections = (v: AdminCollectionEntry[]) => writeJson(KEYS.collections, v);

export function exportAdminFullBackupJson(): { filename: string; sizeKb: number } {
  const payload = {
    app: 'BV SHOP Admin Panel',
    domain: 'bittubhaishop.netlify.app',
    exportedAt: new Date().toISOString(),
    settings: loadAdminSettings(),
    staff: loadStaff(),
    pincodes: loadPincodes(),
    returns: loadReturns(),
    complaints: loadComplaints(),
    wallet: loadWalletEntries(),
    fraud: loadFraudRules(),
    hubs: loadHubs(),
    docs: loadDocs(),
    categories: loadCategories(),
    campaigns: loadCampaigns(),
    collections: loadCollections(),
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const filename = `bv-shop-admin-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return { filename, sizeKb: Math.max(1, Math.round(json.length / 1024)) };
}

export function importAdminFullBackupJson(rawJson: string): { ok: boolean; message: string } {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (parsed.settings) saveAdminSettings(parsed.settings as AdminExtendedSettings);
    if (Array.isArray(parsed.staff)) saveStaff(parsed.staff as AdminStaffRecord[]);
    if (Array.isArray(parsed.pincodes)) savePincodes(parsed.pincodes as AdminPincodeRule[]);
    if (Array.isArray(parsed.returns)) saveReturns(parsed.returns as AdminReturnItem[]);
    if (Array.isArray(parsed.complaints)) saveComplaints(parsed.complaints as AdminComplaintItem[]);
    if (Array.isArray(parsed.wallet)) saveWalletEntries(parsed.wallet as AdminWalletEntry[]);
    if (Array.isArray(parsed.fraud)) saveFraudRules(parsed.fraud as AdminFraudRule[]);
    if (Array.isArray(parsed.hubs)) saveHubs(parsed.hubs as AdminHubWarehouse[]);
    if (Array.isArray(parsed.docs)) saveDocs(parsed.docs as AdminContentLegalDoc[]);
    if (Array.isArray(parsed.categories)) saveCategories(parsed.categories as AdminCategoryItem[]);
    if (Array.isArray(parsed.campaigns)) saveCampaigns(parsed.campaigns as AdminMarketingCampaign[]);
    if (Array.isArray(parsed.collections)) saveCollections(parsed.collections as AdminCollectionEntry[]);
    return { ok: true, message: 'Full Admin Hub backup restored successfully.' };
  } catch {
    return { ok: false, message: 'Invalid JSON backup file.' };
  }
}

export const ADMIN_800_CATEGORIES: AdminFeatureSection[] = [
  {
    id: 1, title: 'LOGIN', range: '1-20', tab: 'settings', badgeColor: 'bg-blue-600',
    features: [
      'Admin Email Login', 'Mobile OTP Login', 'Strong Password Check', 'Show/Hide Password',
      '2-Step Verification Flag', 'Role-Based Access Control', 'Super Admin Guard', 'Staff Login Matrix',
      'Session Timeout Control', 'Remember Device Toggle', 'Login Audit History', 'Failed Attempt Lockout',
      'IP Whitelist Config', 'Forgot Password Link', 'Reset Password Policy', 'Logout All Devices',
      'Dark Mode Login Theme', 'PIN Security Option', 'Maintenance Bypass Admin', 'Security Badge Indicator',
    ],
  },
  {
    id: 2, title: 'DASHBOARD', range: '21-40', tab: 'dashboard', badgeColor: 'bg-indigo-600',
    features: [
      'Total Revenue KPI', 'Today Orders Live', 'Total Customers Count', 'Total Sellers Count',
      'Active Delivery Boys', 'Pending Orders Alert', 'COD vs Prepaid Split', 'Order Pipeline Summary',
      'Pending Returns Counter', 'Open Complaints Counter', 'Fraud Risk Alerts', 'Live Store Sync Status',
      'Quick Action Shortcuts', 'Dark Mode Header Toggle', '800 Features Quick Drawer', 'Commission Earned Card',
      'Low Stock Watchlist', 'Parewa Hub Status Card', 'Daily Growth Percentage', 'Refresh Live Data Button',
    ],
  },
  {
    id: 3, title: 'SELLER APPROVE', range: '41-60', tab: 'sellers', badgeColor: 'bg-emerald-600',
    features: [
      'Pending Seller Queue', 'One-Click Approve', 'Reject Seller Action', 'Fake Seller Block',
      'Shop Name Verification', 'Owner Email Check', 'GST/PAN Record View', 'KYC Status Filter',
      'Commission Override', 'Re-Activation Toggle', 'Approval Timestamp', 'Rejection Reason Tag',
      'Bank Details Review', 'Aadhaar Proof Note', 'Category Access Check', 'City/Area Display',
      'Document Checklist', 'Priority Review Flag', 'Seller Contact Call', 'Approval Notification',
    ],
  },
  {
    id: 4, title: 'SELLER MANAGE', range: '61-80', tab: 'sellers', badgeColor: 'bg-teal-600',
    features: [
      'All Sellers Directory', 'Search by Name/Email', 'Filter by Status', 'Block/Suspend Seller',
      'Unblock Seller', 'Custom Commission %', 'Seller Product Count', 'Seller Revenue Snapshot',
      'Seller Payout Status', 'Verified Badge Control', 'Fake Activity Flag', 'Holiday Status View',
      'Seller Contact Quick Copy', 'Pincode Coverage View', 'Store Health Score', 'Performance Rating',
      'Seller Export CSV', 'Last Active Tracking', 'Compliance Notes', 'Live Sync Listener',
    ],
  },
  {
    id: 5, title: 'PRODUCT APPROVE', range: '81-100', tab: 'products', badgeColor: 'bg-sky-600',
    features: [
      'Pending Approval Filter', 'Approve Product Badge', 'Reject Product Flag', 'Flag Fake Product',
      'MRP vs Sale Price Check', 'Image Preview Check', 'Category Match Check', 'Stock Quantity Verify',
      'Duplicate Listing Alert', 'Brand Authenticity Check', 'Expiry Date Inspection', 'HSN/GST Rate Check',
      'Description Quality Check', 'Variant Shade Review', 'Combo Pack Verification', 'Quick Approval Action',
      'Re-review Cleared Item', 'Low Margin Alert', 'Bulk Catalog Seed', 'Quality Compliance Tag',
    ],
  },
  {
    id: 6, title: 'PRODUCT MANAGE', range: '101-120', tab: 'products', badgeColor: 'bg-cyan-600',
    features: [
      'Full Product Catalog', 'Add New Product', 'Edit Product Details', 'Delete Product Doc',
      'Search Product Title', 'Filter by Category', 'Filter by Approval State', 'Low Stock Indicator',
      'Out of Stock Tag', 'Featured Item Toggle', 'Bestseller Flag', 'MRP Discount Badge',
      'SKU Reference View', 'Seller Attribution', 'Price Update Tool', 'Stock Adjustment',
      'CSV Export Products', 'Bulk Initial Catalog', 'Quick View Thumbnail', 'Moderation Status Tag',
    ],
  },
  {
    id: 7, title: 'ORDER ALL', range: '121-140', tab: 'orders', badgeColor: 'bg-violet-600',
    features: [
      'All Orders Master List', 'Live Firestore Sync', 'Search Order ID/Name', 'Filter by Status',
      'Filter by Village/City', 'Filter by Payment Mode', 'COD Order Highlight', 'Prepaid Order Highlight',
      'Date & Time Stamp', 'Customer Phone View', 'Shipping Pincode View', 'Item Count Summary',
      'Order Total Breakdown', 'Delivery Boy Assigned', 'Status Color Pills', 'Empty State Guidance',
      'Export Orders CSV', 'High Value Order Tag', 'Quick Refresh View', 'Multi-Role Visibility',
    ],
  },
  {
    id: 8, title: 'ORDER ACTION', range: '141-160', tab: 'orders', badgeColor: 'bg-purple-600',
    features: [
      'Mark Confirmed', 'Mark Packed', 'Mark Shipped', 'Mark Out For Delivery',
      'Mark Delivered', 'Cancel Order Action', 'Assign Delivery Boy', 'View GST Invoice Modal',
      'Print Invoice View', 'Customer Address Copy', 'Order Items Expand', 'Payment Status Verify',
      'COD Verification Flag', 'Status Dropdown Switch', 'Notes & Instructions', 'Quick Call Trigger',
      'Update Status Timestamp', 'Refund Escalation Link', 'Order Timeline Check', 'Return Transfer Link',
    ],
  },
  {
    id: 9, title: 'RETURN ADMIN', range: '161-180', tab: 'returns', badgeColor: 'bg-rose-600',
    features: [
      'Return Request Queue', 'Add Return Entry', 'Reason Categorization', 'Assign Pickup Boy',
      'Damage Check Status', 'Good Condition Verify', 'Accept Return Action', 'Reject Return Action',
      'Mark Refunded', 'Mark Exchanged', 'Refund Amount Entry', 'Return Loss Calculator',
      'Total Loss KPI Card', 'Total Refunded KPI', 'Order ID Cross-Ref', 'Customer Phone Display',
      'Return Status Filter', 'Export Returns CSV', 'Delete Return Record', 'Inspection Remarks',
    ],
  },
  {
    id: 10, title: 'CUSTOMER', range: '181-200', tab: 'users', badgeColor: 'bg-pink-600',
    features: [
      'All Users Directory', 'Search Customer Name', 'Search by Email/Phone', 'Role Assignment RBAC',
      'Promote to Seller', 'Promote to Admin', 'Demote to Customer', 'Customer CSV Export',
      'Account Created Date', 'Verified Status View', 'Wallet Credit Shortcut', 'Order History Link',
      'Village/City Reference', 'Customer Count KPI', 'Active User Filter', 'Role Filter Pills',
      'Support Ticket Link', 'COD Risk Flag Link', 'Quick Email Copy', 'Admin Self-Lock Guard',
    ],
  },
  {
    id: 11, title: 'DELIVERY BOY', range: '201-220', tab: 'delivery', badgeColor: 'bg-amber-600',
    features: [
      'Delivery Fleet Roster', 'Add Delivery Boy', 'Edit Boy Details', 'Delete Boy Record',
      'Phone & Bike Number', 'Assigned Service Area', 'Active/Off Duty Toggle', 'Assign Order to Boy',
      'Live Order Count', 'COD Collection Link', 'Attendance Track Link', 'Route Pincode Mapping',
      'Fleet Status Badges', 'Performance Rating', 'Boy Contact Quick Copy', 'Salary Info Tracking',
      'Emergency Contact Note', 'Hub Assignment Tag', 'Fleet CSV Export', 'Dispatch Readiness',
    ],
  },
  {
    id: 12, title: 'STAFF', range: '221-240', tab: 'staff', badgeColor: 'bg-orange-600',
    features: [
      'Staff Directory List', 'Add New Staff', 'Role Super/Hub/Call', 'Role Packer/Driver',
      'Role Accounts/Read', 'Duty ON/OFF Toggle', 'Monthly Salary Entry', 'Total Payroll KPI',
      'Present Days Tracker', 'Leave Count Increment', 'Staff Status Switch', 'Hub Assignment Select',
      'Staff Phone & Email', 'Search Staff Member', 'Filter by Staff Role', 'Attendance Summary',
      'Active Duty Counter', 'Remove Staff Record', 'Staff CSV Export', 'Quick Call Action',
    ],
  },
  {
    id: 13, title: 'COLLECTION', range: '241-260', tab: 'collection', badgeColor: 'bg-lime-600',
    features: [
      'COD Cash Ledger', 'Record Boy Handover', 'Expected vs Collected', 'Shortage Auto-Calc',
      'Mode Cash/UPI/Bank', 'Verify Collection Tick', 'Pending Verify Filter', 'Total Collected KPI',
      'Total Pending KPI', 'Route & Area Tag', 'Boy Phone Display', 'Collection Date Log',
      'Discrepancy Alert Red', 'Mark Verified Action', 'Delete Ledger Entry', 'Export Cash CSV',
      'Daily Handover Summary', 'Bank Deposit Match', 'UPI Reference Mode', 'Accounts Sync Ready',
    ],
  },
  {
    id: 14, title: 'PAYOUT', range: '261-280', tab: 'payouts', badgeColor: 'bg-green-600',
    features: [
      'Seller Payout Queue', 'Approve Payout Request', 'Mark Paid Action', 'Reject Payout Option',
      'Bank Account Summary', 'IFSC & UPI Display', 'Commission Deducted', 'Net Payable Calc',
      'Pending Total KPI', 'Paid Total KPI', 'Payout Status Filter', 'Transaction Date View',
      'Seller Name Cross-Ref', 'UTR Reference Note', 'Settlement Batch Ready', 'Weekly Payout Cycle',
      'Payout History Log', 'Payout CSV Export', 'Live Firestore Sync', 'Dispute Flag Notice',
    ],
  },
  {
    id: 15, title: 'COMMISSION', range: '281-300', tab: 'collection', badgeColor: 'bg-emerald-700',
    features: [
      'Grocery Rate 5% Default', 'Beauty Rate 10% Default', 'Combos Rate 8% Default', 'Electronics Rate 7%',
      'Fashion Rate 12%', 'Home Rate 9%', 'Live Edit Rate Slabs', 'Save Commission Rules',
      'Seller Override Support', 'Category Revenue Split', 'Gross vs Net Margin', 'Est. Commission Earned',
      'GST Impact Preview', 'Discount Share Rule', 'Flat Fee Option Note', 'Promo Rate Override',
      'Slab Audit Timestamp', 'Commission Summary KPI', 'Slab Reset Defaults', 'Payout Auto-Link',
    ],
  },
  {
    id: 16, title: 'COUPON', range: '301-320', tab: 'coupons', badgeColor: 'bg-fuchsia-600',
    features: [
      'Create Promo Coupon', 'Code Uppercase Auto', 'Flat ₹ / Percent %', 'Min Order Value Rule',
      'Max Discount Cap', 'Expiry Date Control', 'Active/Paused Toggle', 'Delete Coupon Doc',
      'Usage Limit Tracking', 'BITTU100 Support', 'First Order Promo Tag', 'Festival Offer Label',
      'Live Firestore Sync', 'Coupon Summary KPI', 'Category Target Note', 'Instant Apply Check',
      'Active Coupons Filter', 'Expired Coupon Tag', 'Copy Coupon Code', 'Campaign Attribution',
    ],
  },
  {
    id: 17, title: 'BANNER', range: '321-340', tab: 'coupons', badgeColor: 'bg-pink-700',
    features: [
      'Hero Banner Manager', 'Add Promotional Banner', 'Banner Title & Subtitle', 'Image URL Preview',
      'CTA Button Label', 'Redirect Link Path', 'Active/Hidden Toggle', 'Banner Ordering',
      'Delete Banner Slot', 'Festival Theme Banner', 'Flash Sale Strip', 'Mobile Safe Aspect',
      'Live Store Preview', 'Multiple Slide Support', 'Instant Publish Action', 'Scheduled Promo Note',
      'Category Banner Tag', 'Brand Spotlight Banner', 'High-Contrast Copy', 'Zero-Lag Local Save',
    ],
  },
  {
    id: 18, title: 'NOTIFICATION', range: '341-360', tab: 'notifications', badgeColor: 'bg-sky-700',
    features: [
      'Broadcast Push Console', 'Target All/Customers', 'Target Sellers/Boys', 'Custom Title & Body',
      'Priority Normal/Urgent', 'Order Alert Templates', 'Festival Offer Push', 'Send Broadcast Action',
      'Sent History Log', 'Timestamp Display', 'Clear Old Broadcasts', 'Delivery Sound Toggle',
      'Push Channel Status', 'Audience Counter', 'Deep-Link Reference', 'Preview Notification',
      'Hindi/English Copy', 'SMS Fallback Note', 'WhatsApp Share Ready', 'Admin Alert Badge',
    ],
  },
  {
    id: 19, title: 'CONTENT', range: '361-380', tab: 'cms', badgeColor: 'bg-slate-600',
    features: [
      'CMS Content Manager', 'Privacy Policy Editor', 'Terms & Conditions Edit', 'Return Policy Editor',
      'Delivery Policy Editor', 'About Us Information', 'Contact Details Sync', 'Add New Policy Doc',
      'Draft / Active Status', 'Document Ref Number', 'Last Updated Stamp', 'Delete Custom Doc',
      'Site Domain Display', 'Store Tagline Control', 'Announcement Banner', 'FAQ Content Editor',
      'Seller Guidelines Doc', 'Legal Copy Export', 'Policy Preview Modal', 'Quick Edit Drawer',
    ],
  },
  {
    id: 20, title: 'CATEGORY', range: '381-400', tab: 'pincodes', badgeColor: 'bg-indigo-700',
    features: [
      'Category Master List', 'Add New Category', 'English Category Name', 'Hindi Category Name',
      'Sub-Categories List', 'Category Commission %', 'Active/Hidden Toggle', 'Sort Order Control',
      'Delete Category Row', 'Beauty & Skincare Seed', 'Grocery Seed 5%', 'Festive Combos Seed',
      'Hair Care Category', 'Fragrance Category', 'Search Category Name', 'Active Count KPI',
      'Category CSV Export', 'Commission Quick Sync', 'Bilingual Display', 'Storefront Taxonomy',
    ],
  },
  {
    id: 21, title: 'PINCODE', range: '401-420', tab: 'pincodes', badgeColor: 'bg-teal-700',
    features: [
      'Pincode Service List', '845418 Parewa Rule', '845401 Motihari Rule', '845420 Shikarganj Rule',
      '847211 Madhubani Rule', '845416 Chakia Rule', '845429 Raxaul Rule', 'Add New Pincode',
      'City & Area Name', 'State Field Support', 'Delivery Days SLA', 'Delivery Charge ₹',
      'COD Allowed Toggle', 'Assign Delivery Boy', 'Active/Paused Toggle', 'Delete Pincode Rule',
      'Search PIN or Village', 'Active Pincodes KPI', 'COD Coverage KPI', 'Export Pincodes CSV',
    ],
  },
  {
    id: 22, title: 'REPORT', range: '421-440', tab: 'analytics', badgeColor: 'bg-blue-700',
    features: [
      'Sales Analytics Report', 'Daily Revenue Breakdown', 'Order Volume Report', 'COD vs Prepaid Split',
      'Category Sales View', 'GST Calculation Summary', 'Commission Profit View', 'Return Loss Summary',
      'Cash Collection Report', 'Export Orders CSV', 'Export Products CSV', 'Export Customers CSV',
      'Export Pincodes CSV', 'Export Cash CSV', 'Export Staff CSV', 'Seller Performance View',
      'Top Products Watch', 'Delivery SLA Tracker', 'Average Order Value', 'Monthly Trend Summary',
    ],
  },
  {
    id: 23, title: 'GRAPH', range: '441-460', tab: 'analytics', badgeColor: 'bg-violet-700',
    features: [
      'Revenue Area Chart', 'Order Pipeline Bar', 'COD/Prepaid Pie Chart', 'Daily Sales Spark',
      'Responsive Recharts', 'Interactive Tooltips', 'Status Breakdown Visual', 'Category Share Bars',
      'Hub Stock Bar Visual', 'Campaign Reach Visual', 'Dark Mode Chart Style', 'Profit Margin Gauge',
      'Fraud Risk Score Bar', 'Collection Progress Bar', 'Return Rate Visual', 'Growth Trend Arrows',
      'KPI Mini Visualizers', 'Clear Legend Keys', 'Currency ₹ Formatting', 'Zero-Layout-Shift Grid',
    ],
  },
  {
    id: 24, title: 'COMPLAINT', range: '461-480', tab: 'complaints', badgeColor: 'bg-red-600',
    features: [
      'All Complaints Queue', 'Customer Complaint Tag', 'Seller Complaint Tag', 'Boy Complaint Tag',
      'Add Manual Ticket', 'Subject & Message View', 'Assign Staff Member', 'Priority High/Normal/Low',
      'Status Open/Pending', 'Mark Solved Action', 'Resolution Note Editor', 'Filter by Role',
      'Filter by Status', 'Open Tickets KPI', 'High Priority KPI', 'Solved Count KPI',
      'Phone Contact Display', 'Date Stamp View', 'Delete Ticket Action', 'Support SLA Notice',
    ],
  },
  {
    id: 25, title: 'REVIEW', range: '481-500', tab: 'reviews', badgeColor: 'bg-yellow-600',
    features: [
      'All Reviews Queue', 'Star Rating Display', 'Approve Review Action', 'Hide/Reject Review',
      'Flag Fake Review', 'Delete Review Action', 'Reviewer Name View', 'Product Title Link',
      'Comment Inspection', 'Verified Buyer Tag', 'Average Rating KPI', 'Pending Count KPI',
      '5-Star Filter Pill', 'Flagged Reviews Filter', 'Spam Keyword Alert', 'Timestamp Display',
      'Moderation Badge', 'Bulk Clear Flagged', 'Live Firestore Sync', 'Photo Review Check',
    ],
  },
  {
    id: 26, title: 'WALLET', range: '501-520', tab: 'complaints', badgeColor: 'bg-emerald-800',
    features: [
      'Admin Wallet Ledger', 'Manual Add Credit ₹', 'Manual Deduct Debit ₹', 'Create Gift Card Code',
      'Points-to-Money Rate', 'Save Conversion Rate', 'Recipient User/Phone', 'Reason Note Entry',
      'Total Credits KPI', 'Total Debits KPI', 'Gift Card Count KPI', 'Transaction Type Pill',
      'Ledger Date Stamp', 'Delete Wallet Entry', 'Export Wallet CSV', 'Goodwill Cashback Preset',
      'Promo Voucher Code', 'Bulk ALL Target', 'Instant Balance Audit', 'Wallet Toggle Setting',
    ],
  },
  {
    id: 27, title: 'FRAUD', range: '521-540', tab: 'fraud', badgeColor: 'bg-rose-700',
    features: [
      'Fraud Watch Dashboard', 'Risk Score 0-100 Bar', 'Add Fraud Alert Rule', 'Flag Fake Seller',
      'Flag Fake Product', 'Flag Duplicate Review', 'Flag High-Risk COD', 'Block Entity Action',
      'Clear / Resolve Flag', 'Re-Flag Option', 'COD Risk Threshold ₹', 'High Risk Count KPI',
      'Blocked Entities KPI', 'Cleared Count KPI', 'Detection Date Log', 'Entity Type Filter',
      'Reason Description', 'Delete Alert Record', 'Auto Warning Highlight', 'Safety Audit Trail',
    ],
  },
  {
    id: 28, title: 'SETTING', range: '541-560', tab: 'settings', badgeColor: 'bg-slate-700',
    features: [
      'Store Brand Details', 'Site Domain Setting', 'Maintenance Mode ON/OFF', 'Maintenance Notice Text',
      'COD Payment Toggle', 'UPI Payment Toggle', 'Card Payment Toggle', 'Wallet Payment Toggle',
      'Grocery Commission %', 'Beauty Commission %', 'Combos Commission %', 'Default Delivery Days',
      'Free Delivery Above ₹', 'Tax / GST % Setting', 'Dark Mode Theme Switch', 'Push Sound Toggle',
      'Business Address Sync', 'Support Phone/Email', 'UPI Handle Config', 'Save Settings Button',
    ],
  },
  {
    id: 29, title: 'BACKUP', range: '561-580', tab: 'fraud', badgeColor: 'bg-cyan-700',
    features: [
      'Download Full JSON Backup', 'Restore JSON Backup File', 'Backup History Table', 'File Size KB Display',
      'Backup Timestamp Log', 'Manual Snapshot Type', 'Auto Snapshot Record', 'Restored Event Record',
      'Include Staff & Hubs', 'Include Pincodes & CMS', 'Include Returns & Fraud', 'Include Settings & Rates',
      'Invalid JSON Error Guard', 'One-Click Export CSVs', 'Restore Status Toast', 'Backup Count KPI',
      'LocalStorage Health Check', 'Disaster Recovery Note', 'Clear Old History', 'Safe Client Execution',
    ],
  },
  {
    id: 30, title: 'API', range: '581-600', tab: 'system', badgeColor: 'bg-blue-800',
    features: [
      'Backend Health Probe', 'Razorpay Gateway Status', 'Firebase Auth Status', 'Firestore Sync Status',
      'Pincode API Endpoint', 'Payment Verify Route', 'Webhook Readiness Tag', 'API Base Status Card',
      'Latency Display Check', 'Refresh Health Button', 'Collection Initializer', '12-Collection Audit',
      'Security Rules Status', 'Domain CORS Note', 'SSL HTTPS Indicator', 'SMS Gateway Config',
      'Email SMTP Ready Tag', 'WhatsApp API Note', 'No Hardcoded Keys', 'Server Env Safe Check',
    ],
  },
  {
    id: 31, title: 'AUTOMATION BOT', range: '601-620', tab: 'fraud', badgeColor: 'bg-indigo-800',
    features: [
      'Local Auto-FAQ Toggle', 'Auto Track Reply Rule', 'Auto Order Confirm Rule', 'Welcome Greeting Text',
      'Auto Reply Delay (Sec)', 'Human Escalation Phone', 'Rule-Based Engine Only', 'Zero External LLM Calls',
      'Return Policy Auto-Hint', 'COD Rules Auto-Notice', 'Delivery Time Template', 'Business Hours Notice',
      'Parewa Hub Auto-Info', 'Quick Reply Preview', 'Save Bot Rules', 'Escalation Button Test',
      'Holiday Auto-Message', 'Complaint Routing Note', 'Fallback Phone Display', 'Safe Offline Config',
    ],
  },
  {
    id: 32, title: 'MARKETING', range: '621-640', tab: 'cms', badgeColor: 'bg-purple-700',
    features: [
      'Campaign Manager List', 'Create New Campaign', 'WhatsApp Channel', 'SMS Blast Channel',
      'Email Promo Channel', 'Instagram Boost Tag', 'Facebook Ads Tag', 'Lucky Draw Campaign',
      'Spin & Win Campaign', 'Budget vs Spent Track', 'Reach Counter Entry', 'Conversions Tracking',
      'ROAS / Cost Per Conv', 'Status Draft/Active/Done', 'Total Budget KPI', 'Total Conversions KPI',
      'Toggle Campaign Status', 'Delete Campaign Row', 'Export Marketing CSV', 'Promo Code Cross-Link',
    ],
  },
  {
    id: 33, title: 'HUB', range: '641-660', tab: 'staff', badgeColor: 'bg-amber-700',
    features: [
      'Hub & Warehouse List', 'Parewa Main Hub 845418', 'Motihari Desk 845401', 'Madhubani Point 847211',
      'Add New Hub Form', 'Hub Address & Pincode', 'Assigned Hub Manager', 'Live Stock Units Count',
      'Staff Headcount View', 'Assigned Vehicles Count', 'Monthly Rent Expense ₹', 'CCTV Status Online/Off',
      'Toggle CCTV Status', 'Total Hub Stock KPI', 'Total Hub Rent KPI', 'Delete Hub Record',
      'Hub Readiness Tag', 'Dispatch Zone Mapping', 'Warehouse CSV Export', 'Facility Maintenance',
    ],
  },
  {
    id: 34, title: 'LOGISTICS', range: '661-680', tab: 'staff', badgeColor: 'bg-orange-700',
    features: [
      'Fleet Vehicle Count', 'Route Coverage Table', 'Hub-to-Hub Dispatch', 'Local Parewa SLA 1-Day',
      'Motihari Town Dispatch', 'Courier Fallback Hub', 'Pincode Boy Assignment', 'Return Pickup Routing',
      'COD Transit Safety', 'Bag/Parcel Count Note', 'Fuel & Bike Tracking', 'Delay Alert Escalation',
      'Reschedule Delivery Tag', 'Doorstep OTP Policy', 'Fragile Item Handling', 'Box Packing Checklist',
      'Weather Delay Notice', 'RTO Reduction Target', 'Logistics KPI Summary', 'Driver Duty Alignment',
    ],
  },
  {
    id: 35, title: 'ACCOUNTS', range: '681-700', tab: 'collection', badgeColor: 'bg-green-700',
    features: [
      'P&L Summary Overview', 'Gross Revenue Card', 'Commission Income Est', 'GST Tax Slab Preview',
      'Hub Rent Expense Total', 'Staff Payroll Expense', 'Return Loss Deduction', 'Net Profit Estimate',
      'Cash-in-Hand Ledger', 'Pending Payout Liability', 'COD Shortfall Check', 'UPI Settlement Check',
      'Bank Transfer Log', 'Expense Breakdown Bars', 'Tax Rate % Live Calc', 'Seller Settlement Total',
      'Monthly Close Ready', 'Accounts CSV Export', 'Profit Margin % Calc', 'Audit Reconciliation',
    ],
  },
  {
    id: 36, title: 'LEGAL', range: '701-720', tab: 'cms', badgeColor: 'bg-slate-800',
    features: [
      'Business Reg 457898647', 'VAT LT100058875525', 'Udyam / MSME Record', 'Shop Act / Trade License',
      'FSSAI Renewal Tracker', 'Seller Agreement Doc', 'Delivery Boy Agreement', 'Staff NDA Agreement',
      'Expiry Date Alerts', 'Expiring Soon Highlight', 'Add Legal Document', 'Edit License Ref #',
      'Status Active/Expiring', 'Motihari Jurisdiction', 'Compliance Notice Log', 'Delete Legal Record',
      'Policy Reference ID', 'Renewal Reminder Days', 'Legal Pack Summary', 'Updated Timestamp',
    ],
  },
  {
    id: 37, title: 'APP', range: '721-740', tab: 'cms', badgeColor: 'bg-fuchsia-700',
    features: [
      'App Version Control', 'Min Supported Version', 'Force Update Toggle', 'Site Domain Display',
      'Push Sound Toggle', 'Dark Mode Admin Pref', 'Mobile Drawer Sidebar', 'Responsive Grid Layout',
      'Touch-Friendly Buttons', 'Quick Jump Search Bar', 'Maintenance Screen Flag', 'App Release Notes',
      'Storefront Preview Link', 'Seller Panel Switch', 'Admin Panel Header', 'Toast Feedback Alerts',
      'Zero Console Crashes', 'Safe LocalStorage IO', 'Fast Tab Switching', 'PWA-Ready Manifest',
    ],
  },
  {
    id: 38, title: 'WHOLESALE & B2B', range: '741-760', tab: 'settings', badgeColor: 'bg-teal-800',
    features: [
      'Wholesale Min Qty Rule', 'Bulk Discount % Config', 'B2B GST Invoice Ready', 'Saloon Bulk Supply',
      'Shopkeeper Tier Note', 'Save B2B Slab Config', 'Bulk Order Status Tag', 'Combo Carton Pricing',
      'Regional Distributor Note', 'Advance Payment Rule', 'B2B Credit Term Policy', 'Priority Hub Loading',
      'East Champaran Trade', 'Bulk Quote Phone Desk', 'Retail vs B2B Tag', 'Volume Margin Guard',
      'Tax Invoice Fields', 'Reseller Verification', 'Bulk Delivery Charge', 'Wholesale Notice Text',
    ],
  },
  {
    id: 39, title: 'SECURITY & AUDIT', range: '761-780', tab: 'fraud', badgeColor: 'bg-red-700',
    features: [
      'Strict Admin Isolation', 'Role Guard Enforcement', 'No Secret Key Exposure', 'Firestore Rules Live',
      'Safe HTML Escaping', 'Input Validation Checks', 'Backup Integrity Verify', 'Fraud Block Trail',
      'Self-Demote Protection', 'Session Persistence', 'Dark Mode Eye Comfort', 'Safe Delete Confirms',
      'COD Cap Safeguard', 'Duplicate Review Trap', 'Audit Date Stamps', 'Access Control Tags',
      'No External AI Calls', 'Zero Google Maps Leak', 'Clean Error Boundaries', 'Admin Only Storage Key',
    ],
  },
  {
    id: 40, title: 'HUB EXTRAS', range: '781-800', tab: 'dashboard', badgeColor: 'bg-indigo-900',
    features: [
      '40 x 20 = 800 Index', 'Search All 800 Features', 'One-Click Section Jump', 'Color-Coded Modules',
      'Parewa 845418 Ready', 'Motihari 845401 Ready', 'Shikarganj 845420 Ready', 'Madhubani 847211 Ready',
      'Bilingual Category Data', 'Instant Theme Toggle', 'Local JSON Export', 'Local JSON Restore',
      'Real-Time KPI Totals', 'Unified Admin Sidebar', 'Quick Stats Ribbon', 'Cross-Tab Navigation',
      'Zero Mock Backend Keys', 'Fast Client Performance', 'Clean Empty States', 'BV Shop Admin Complete',
    ],
  },
];

export const TOTAL_ADMIN_FEATURES_COUNT = ADMIN_800_CATEGORIES.reduce(
  (sum, section) => sum + section.features.length,
  0
);
