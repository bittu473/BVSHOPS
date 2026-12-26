export type PanelView = 'store' | 'seller' | 'admin';

export type UserRole = 'customer' | 'seller' | 'admin';

export type ProductCategory =
  | 'Skin Care'
  | 'Makeup'
  | 'Hair Care'
  | 'Body Care'
  | 'Combos'
  | 'Fragrance';

export type ProductStatus = 'active' | 'draft' | 'paused';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'UPI' | 'COD' | 'Card';

export type PaymentStatus = 'pending' | 'paid' | 'cod' | 'failed';

export type SellerStatus = 'pending' | 'active' | 'suspended';

export type PayoutStatus = 'pending' | 'approved' | 'paid' | 'rejected';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Skin Care',
  'Makeup',
  'Hair Care',
  'Body Care',
  'Combos',
  'Fragrance',
];

export const SCHEMA_LIMITS = {
  DISPLAY_NAME_MAX: 120,
  PHONE_MAX: 20,
  ADDRESS_MAX: 300,
  CITY_MAX: 80,
  PINCODE_MAX: 12,
  STORE_NAME_MAX: 100,
  TAGLINE_MAX: 160,
  GST_MAX: 30,
  UPI_MAX: 100,
  PRODUCT_TITLE_MAX: 120,
  BRAND_MAX: 60,
  DESCRIPTION_MAX: 1500,
  IMAGE_URL_MAX: 500,
  HIGHLIGHT_MAX: 32,
  SHADE_MAX: 60,
  COUPON_CODE_MAX: 24,
  COUPON_DESC_MAX: 140,
  REVIEW_COMMENT_MAX: 600,
  SELLER_REPLY_MAX: 400,
  PAYOUT_NOTE_MAX: 180,
  ANNOUNCEMENT_MAX: 180,
  COUPON_PATTERN: /^[A-Z0-9_-]+$/,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  sellerStoreName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  pincode?: string;
  updatedAt?: unknown;
}

export interface WishlistItem {
  productId: string;
  title: string;
  price: number;
  mrp?: number;
  image: string;
  category?: string;
  addedAt?: unknown;
}

export interface CartItem {
  productId: string;
  title: string;
  price: number;
  mrp: number;
  image: string;
  sellerId: string;
  sellerName?: string;
  quantity: number;
  shadeOrSize?: string;
  updatedAt?: unknown;
}

export interface SellerStore {
  id: string;
  ownerId: string;
  storeName: string;
  tagline?: string;
  ownerName: string;
  category: ProductCategory | 'All Beauty';
  status: SellerStatus;
  rating?: number;
  gstNumber?: string;
  upiId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  title: string;
  brand: string;
  category: ProductCategory;
  description: string;
  price: number;
  mrp: number;
  stock: number;
  image: string;
  sellerId: string;
  sellerName: string;
  status: ProductStatus;
  highlight?: string;
  shadeOrSize?: string;
  rating?: number;
  reviewCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderLineItem {
  productId: string;
  title: string;
  price: number;
  mrp: number;
  quantity: number;
  image: string;
  sellerId: string;
  sellerName: string;
  shadeOrSize?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  pincode: string;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  couponCode?: string;
  status: OrderStatus;
  items: OrderLineItem[];
  sellerIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  sellerId: string;
  discountPercent: number;
  minOrder: number;
  active: boolean;
  description?: string;
  usageCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  productTitle: string;
  sellerId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  sellerReply?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Payout {
  id: string;
  sellerId: string;
  sellerName: string;
  amount: number;
  upiId: string;
  status: PayoutStatus;
  referenceNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreSettings {
  storeName: string;
  tagline?: string;
  announcementText?: string;
  freeShippingThreshold: number;
  commissionPercent: number;
  supportEmail?: string;
  catalogSeeded?: boolean;
  updatedAt?: unknown;
}
