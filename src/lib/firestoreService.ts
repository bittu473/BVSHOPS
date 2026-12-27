import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_STORE_SETTINGS,
  INITIAL_COUPONS,
  INITIAL_REVIEWS,
  OFFICIAL_SELLER_ID,
  OFFICIAL_SELLER_NAME,
  ORIGINAL_CATALOG_PRODUCTS,
} from './originalAssets';
import {
  SCHEMA_LIMITS,
  type CartItem,
  type Coupon,
  type Order,
  type OrderLineItem,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
  type Payout,
  type PayoutStatus,
  type Product,
  type ProductCategory,
  type ProductStatus,
  type Review,
  type SellerStatus,
  type SellerStore,
  type StoreSettings,
  type UserPrivateInfo,
  type UserProfile,
  type UserRole,
  type WishlistItem,
} from './types';

function clampString(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `id-${Date.now()}`;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}-${Date.now()}-${rand}`);
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDateShort(value: unknown): string {
  if (!value) return 'Just now';
  try {
    if (typeof value === 'object' && value !== null && 'toDate' in value) {
      const d = (value as { toDate: () => Date }).toDate();
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    if (value instanceof Date) {
      return value.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  } catch {
    // ignore malformed timestamp
  }
  return 'Recent';
}

// =========================
// Store Settings
// =========================
export async function loadStoreSettings(): Promise<StoreSettings> {
  const path = 'settings/global';
  try {
    const snap = await getDoc(doc(db, 'settings', 'global'));
    if (snap.exists()) {
      return snap.data() as StoreSettings;
    }
    return DEFAULT_STORE_SETTINGS;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreSettings(settings: Omit<StoreSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/global';
  try {
    await setDoc(doc(db, 'settings', 'global'), {
      storeName: clampString(settings.storeName, 80) || 'BV Shop',
      tagline: clampString(settings.tagline, SCHEMA_LIMITS.TAGLINE_MAX),
      announcementText: clampString(settings.announcementText, SCHEMA_LIMITS.ANNOUNCEMENT_MAX),
      freeShippingThreshold: Math.max(0, Math.min(50000, Number(settings.freeShippingThreshold) || 0)),
      commissionPercent: Math.max(0, Math.min(50, Number(settings.commissionPercent) || 0)),
      supportEmail: clampString(settings.supportEmail, 160),
      catalogSeeded: Boolean(settings.catalogSeeded),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =========================
// User Profile & Private PII
// =========================
export async function ensureUserProfile(
  uid: string,
  displayName: string,
  email: string,
  photoURL: string,
  isBootstrappedAdmin: boolean
): Promise<UserProfile> {
  const userPath = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    let profile: UserProfile;
    if (snap.exists()) {
      profile = snap.data() as UserProfile;
    } else {
      const initialRole: UserRole = isBootstrappedAdmin ? 'admin' : 'customer';
      const newProfile = {
        uid,
        displayName: clampString(displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX) || 'BV Shop Guest',
        photoURL: clampString(photoURL, SCHEMA_LIMITS.IMAGE_URL_MAX),
        role: initialRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, newProfile);
      profile = { ...newProfile, createdAt: new Date(), updatedAt: new Date() };
    }

    const privateRef = doc(db, 'users', uid, 'private', 'info');
    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists() && email) {
      await setDoc(privateRef, {
        uid,
        email: clampString(email, 180),
        updatedAt: serverTimestamp(),
      });
    }
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function loadPrivateInfo(uid: string): Promise<UserPrivateInfo | null> {
  const path = `users/${uid}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    return snap.exists() ? (snap.data() as UserPrivateInfo) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePrivateInfo(uid: string, info: Omit<UserPrivateInfo, 'uid' | 'updatedAt'>): Promise<void> {
  const path = `users/${uid}/private/info`;
  try {
    await setDoc(doc(db, 'users', uid, 'private', 'info'), {
      uid,
      email: clampString(info.email, 180),
      phone: clampString(info.phone, SCHEMA_LIMITS.PHONE_MAX),
      address: clampString(info.address, SCHEMA_LIMITS.ADDRESS_MAX),
      city: clampString(info.city, SCHEMA_LIMITS.CITY_MAX),
      pincode: clampString(info.pincode, SCHEMA_LIMITS.PINCODE_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadAllUsersAdmin(): Promise<(UserProfile & { isAdminRecord?: boolean })[]> {
  const path = 'users';
  try {
    const [usersSnap, adminsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'admins'), limit(50))),
    ]);
    const adminSet = new Set(adminsSnap.docs.map((d) => d.id));
    return usersSnap.docs.map((d) => ({
      ...(d.data() as UserProfile),
      isAdminRecord: adminSet.has(d.id),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserRoleAdmin(targetUser: UserProfile, nextRole: UserRole): Promise<void> {
  const path = `users/${targetUser.uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', targetUser.uid), {
      role: nextRole,
      updatedAt: serverTimestamp(),
    });
    const adminRef = doc(db, 'admins', targetUser.uid);
    if (nextRole === 'admin') {
      const privateSnap = await getDoc(doc(db, 'users', targetUser.uid, 'private', 'info'));
      const email = privateSnap.exists()
        ? String((privateSnap.data() as UserPrivateInfo).email || 'admin@bvshop.local')
        : 'admin@bvshop.local';
      batch.set(adminRef, {
        uid: targetUser.uid,
        email: clampString(email, 180),
        displayName: clampString(targetUser.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
        createdAt: serverTimestamp(),
      });
    } else {
      batch.delete(adminRef);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================
// Sellers
// =========================
export async function loadSeller(sellerId: string): Promise<SellerStore | null> {
  const path = `sellers/${sellerId}`;
  try {
    const snap = await getDoc(doc(db, 'sellers', sellerId));
    return snap.exists() ? ({ id: snap.id, ...(snap.data() as Omit<SellerStore, 'id'>) }) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadAllSellersAdmin(): Promise<SellerStore[]> {
  const path = 'sellers';
  try {
    const snap = await getDocs(query(collection(db, 'sellers'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SellerStore, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertSellerStore(
  uid: string,
  payload: {
    storeName: string;
    tagline: string;
    ownerName: string;
    category: ProductCategory | 'All Beauty';
    gstNumber: string;
    upiId: string;
  },
  existingStore: SellerStore | null,
  isAdmin: boolean
): Promise<SellerStore> {
  const path = `sellers/${uid}`;
  try {
    const ref = doc(db, 'sellers', uid);
    const cleaned = {
      storeName: clampString(payload.storeName, SCHEMA_LIMITS.STORE_NAME_MAX),
      tagline: clampString(payload.tagline, SCHEMA_LIMITS.TAGLINE_MAX),
      ownerName: clampString(payload.ownerName, 100),
      category: payload.category,
      gstNumber: clampString(payload.gstNumber, SCHEMA_LIMITS.GST_MAX),
      upiId: clampString(payload.upiId, SCHEMA_LIMITS.UPI_MAX),
    };

    if (existingStore) {
      await updateDoc(ref, {
        ...cleaned,
        updatedAt: serverTimestamp(),
      });
      return { ...existingStore, ...cleaned };
    }

    const initialStatus: SellerStatus = isAdmin ? 'active' : 'pending';
    await setDoc(ref, {
      ownerId: uid,
      ...cleaned,
      status: initialStatus,
      rating: 4.8,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: uid,
      ownerId: uid,
      ...cleaned,
      status: initialStatus,
      rating: 4.8,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateSellerStatusAdmin(sellerId: string, status: SellerStatus): Promise<void> {
  const path = `sellers/${sellerId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'sellers', sellerId), {
      status,
      updatedAt: serverTimestamp(),
    });
    // Sync user role atomically (never downgrade an admin)
    const userRef = doc(db, 'users', sellerId);
    const userSnap = await getDoc(userRef).catch(() => null);
    if (userSnap?.exists()) {
      const currentRole = (userSnap.data() as UserProfile).role;
      if (currentRole !== 'admin') {
        batch.update(userRef, {
          role: status === 'active' ? 'seller' : 'customer',
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAllSellersAdmin(onData: (sellers: SellerStore[]) => void): Unsubscribe {
  const q = query(collection(db, 'sellers'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SellerStore, 'id'>) })));
    },
    (error) => {
      console.error('Sellers live listener error:', error);
    }
  );
}

// =========================
// Products
// =========================
export async function loadActiveProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const snap = await getDocs(
      query(collection(db, 'products'), where('status', '==', 'active'), limit(150))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadSellerProducts(sellerId: string): Promise<Product[]> {
  const path = 'products';
  try {
    const snap = await getDocs(
      query(collection(db, 'products'), where('sellerId', '==', sellerId), limit(100))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllProductsAdmin(): Promise<Product[]> {
  const path = 'products';
  try {
    const snap = await getDocs(query(collection(db, 'products'), limit(150)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProduct(
  product: {
    id?: string;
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
  },
  isNew: boolean
): Promise<string> {
  const productId = product.id ? sanitizeId(product.id) : generateId('prod');
  const path = `products/${productId}`;
  const price = Math.max(1, Math.min(500000, Math.round(Number(product.price) || 1)));
  const mrp = Math.max(price, Math.min(500000, Math.round(Number(product.mrp) || price)));
  const stock = Math.max(0, Math.min(100000, Math.round(Number(product.stock) || 0)));

  const baseData: Record<string, unknown> = {
    title: clampString(product.title, SCHEMA_LIMITS.PRODUCT_TITLE_MAX),
    brand: clampString(product.brand, SCHEMA_LIMITS.BRAND_MAX) || 'BV Shop',
    category: product.category,
    description: clampString(product.description, SCHEMA_LIMITS.DESCRIPTION_MAX),
    price,
    mrp,
    stock,
    image: clampString(product.image, SCHEMA_LIMITS.IMAGE_URL_MAX),
    sellerName: clampString(product.sellerName, 100) || OFFICIAL_SELLER_NAME,
    status: product.status,
    highlight: clampString(product.highlight, SCHEMA_LIMITS.HIGHLIGHT_MAX),
    shadeOrSize: clampString(product.shadeOrSize, SCHEMA_LIMITS.SHADE_MAX),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'products', productId), {
        ...baseData,
        sellerId: sanitizeId(product.sellerId),
        rating: 4.8,
        reviewCount: 0,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'products', productId), baseData);
    }
    return productId;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================
// Wishlist & Cart
// =========================
export async function loadWishlist(uid: string): Promise<WishlistItem[]> {
  const path = `users/${uid}/wishlist`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'wishlist'), limit(60)));
    return snap.docs.map((d) => d.data() as WishlistItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addToWishlist(uid: string, product: Product): Promise<void> {
  const path = `users/${uid}/wishlist/${product.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'wishlist', sanitizeId(product.id)), {
      productId: sanitizeId(product.id),
      title: clampString(product.title, SCHEMA_LIMITS.PRODUCT_TITLE_MAX),
      price: product.price,
      mrp: product.mrp,
      image: clampString(product.image, SCHEMA_LIMITS.IMAGE_URL_MAX),
      category: product.category,
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFromWishlist(uid: string, productId: string): Promise<void> {
  const path = `users/${uid}/wishlist/${productId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'wishlist', sanitizeId(productId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadCart(uid: string): Promise<CartItem[]> {
  const path = `users/${uid}/cart`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'cart'), limit(40)));
    return snap.docs.map((d) => d.data() as CartItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCartItem(uid: string, item: Omit<CartItem, 'updatedAt'>, isNew: boolean): Promise<void> {
  const pid = sanitizeId(item.productId);
  const path = `users/${uid}/cart/${pid}`;
  const qty = Math.max(1, Math.min(50, Math.round(item.quantity)));
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'cart', pid), {
        productId: pid,
        title: clampString(item.title, SCHEMA_LIMITS.PRODUCT_TITLE_MAX),
        price: item.price,
        mrp: item.mrp,
        image: clampString(item.image, SCHEMA_LIMITS.IMAGE_URL_MAX),
        sellerId: sanitizeId(item.sellerId),
        sellerName: clampString(item.sellerName, 100),
        quantity: qty,
        shadeOrSize: clampString(item.shadeOrSize, SCHEMA_LIMITS.SHADE_MAX),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'cart', pid), {
        quantity: qty,
        shadeOrSize: clampString(item.shadeOrSize, SCHEMA_LIMITS.SHADE_MAX),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeCartItem(uid: string, productId: string): Promise<void> {
  const path = `users/${uid}/cart/${productId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cart', sanitizeId(productId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================
// Orders
// =========================
export async function placeOrder(params: {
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
  items: OrderLineItem[];
}): Promise<Order> {
  const orderId = generateId('ord');
  const orderNumber = `BV-${String(Date.now()).slice(-6)}`;
  const path = `orders/${orderId}`;
  const sellerIds = Array.from(new Set(params.items.map((i) => sanitizeId(i.sellerId)))).slice(0, 20);
  const boundedItems = params.items.slice(0, 20);
  const resolvedPaymentStatus: PaymentStatus =
    params.paymentStatus || (params.paymentMethod === 'COD' ? 'cod' : 'pending');

  const payload = {
    orderNumber,
    customerId: sanitizeId(params.customerId),
    customerName: clampString(params.customerName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
    shippingPhone: clampString(params.shippingPhone, SCHEMA_LIMITS.PHONE_MAX),
    shippingAddress: clampString(params.shippingAddress, SCHEMA_LIMITS.ADDRESS_MAX),
    shippingCity: clampString(params.shippingCity, SCHEMA_LIMITS.CITY_MAX),
    pincode: clampString(params.pincode, SCHEMA_LIMITS.PINCODE_MAX),
    paymentMethod: params.paymentMethod,
    paymentStatus: resolvedPaymentStatus,
    ...(params.razorpayOrderId ? { razorpayOrderId: clampString(params.razorpayOrderId, 64) } : {}),
    ...(params.razorpayPaymentId ? { razorpayPaymentId: clampString(params.razorpayPaymentId, 64) } : {}),
    subtotal: Math.max(0, Number(params.subtotal)),
    discount: Math.max(0, Math.min(Number(params.subtotal), Number(params.discount))),
    shippingFee: Math.max(0, Number(params.shippingFee)),
    total: Math.max(0, Number(params.total)),
    couponCode: clampString(params.couponCode, 32),
    status: 'pending' as OrderStatus,
    items: boundedItems,
    sellerIds,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), payload);
    // Clear user's cart atomically
    for (const item of boundedItems) {
      batch.delete(doc(db, 'users', params.customerId, 'cart', sanitizeId(item.productId)));
    }
    await batch.commit();
    return { id: orderId, ...payload, createdAt: new Date(), updatedAt: new Date() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadCustomerOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), where('customerId', '==', uid), limit(50))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadSellerOrders(sellerId: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), where('sellerIds', 'array-contains', sellerId), limit(60))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllOrdersAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeCustomerOrders(uid: string, onData: (orders: Order[]) => void): Unsubscribe {
  const q = query(collection(db, 'orders'), where('customerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
        .sort((a, b) => {
          const ta = a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt ? (a.createdAt as { toMillis: () => number }).toMillis() : 0;
          const tb = b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt ? (b.createdAt as { toMillis: () => number }).toMillis() : 0;
          return tb - ta;
        });
      onData(list);
    },
    (error) => {
      console.error('Customer orders live listener error:', error);
    }
  );
}

export function subscribeSellerOrders(
  sellerId: string,
  includeAllForAdmin: boolean,
  onData: (orders: Order[]) => void
): Unsubscribe {
  const q = includeAllForAdmin
    ? query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100))
    : query(collection(db, 'orders'), where('sellerIds', 'array-contains', sellerId), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
        .sort((a, b) => {
          const ta = a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt ? (a.createdAt as { toMillis: () => number }).toMillis() : 0;
          const tb = b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt ? (b.createdAt as { toMillis: () => number }).toMillis() : 0;
          return tb - ta;
        });
      onData(list);
    },
    (error) => {
      console.error('Seller orders live listener error:', error);
    }
  );
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================
// Coupons
// =========================
export async function loadActiveCoupons(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const snap = await getDocs(query(collection(db, 'coupons'), where('active', '==', true), limit(40)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadSellerCoupons(sellerId: string): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const snap = await getDocs(query(collection(db, 'coupons'), where('sellerId', '==', sellerId), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllCouponsAdmin(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const snap = await getDocs(query(collection(db, 'coupons'), limit(60)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCoupon(
  coupon: {
    id?: string;
    code: string;
    sellerId: string;
    discountPercent: number;
    minOrder: number;
    active: boolean;
    description: string;
  },
  isNew: boolean
): Promise<void> {
  const couponId = coupon.id ? sanitizeId(coupon.id) : generateId('cpn');
  const path = `coupons/${couponId}`;
  const cleanCode = coupon.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, SCHEMA_LIMITS.COUPON_CODE_MAX);
  const data = {
    code: cleanCode,
    discountPercent: Math.max(1, Math.min(80, Math.round(Number(coupon.discountPercent) || 10))),
    minOrder: Math.max(0, Math.min(100000, Number(coupon.minOrder) || 0)),
    active: Boolean(coupon.active),
    description: clampString(coupon.description, SCHEMA_LIMITS.COUPON_DESC_MAX),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'coupons', couponId), {
        ...data,
        sellerId: sanitizeId(coupon.sellerId),
        usageCount: 0,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'coupons', couponId), data);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCouponDoc(couponId: string): Promise<void> {
  const path = `coupons/${couponId}`;
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================
// Reviews
// =========================
export async function loadReviews(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const snap = await getDocs(query(collection(db, 'reviews'), limit(80)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addReview(payload: {
  productId: string;
  productTitle: string;
  sellerId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<Review> {
  const reviewId = generateId('rev');
  const path = `reviews/${reviewId}`;
  const docData = {
    productId: sanitizeId(payload.productId),
    productTitle: clampString(payload.productTitle, SCHEMA_LIMITS.PRODUCT_TITLE_MAX),
    sellerId: sanitizeId(payload.sellerId),
    authorId: sanitizeId(payload.authorId),
    authorName: clampString(payload.authorName, 100),
    rating: Math.max(1, Math.min(5, Math.round(payload.rating))),
    comment: clampString(payload.comment, SCHEMA_LIMITS.REVIEW_COMMENT_MAX),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reviews', reviewId), docData);
    return { id: reviewId, ...docData, createdAt: new Date(), updatedAt: new Date() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function replyToReview(reviewId: string, sellerReply: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      sellerReply: clampString(sellerReply, SCHEMA_LIMITS.SELLER_REPLY_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================
// Payouts
// =========================
export async function loadSellerPayouts(sellerId: string): Promise<Payout[]> {
  const path = 'payouts';
  try {
    const snap = await getDocs(
      query(collection(db, 'payouts'), where('sellerId', '==', sellerId), limit(50))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Payout, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllPayoutsAdmin(): Promise<Payout[]> {
  const path = 'payouts';
  try {
    const snap = await getDocs(query(collection(db, 'payouts'), limit(80)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Payout, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function requestPayout(payload: {
  sellerId: string;
  sellerName: string;
  amount: number;
  upiId: string;
}): Promise<void> {
  const payoutId = generateId('pay');
  const path = `payouts/${payoutId}`;
  try {
    await setDoc(doc(db, 'payouts', payoutId), {
      sellerId: sanitizeId(payload.sellerId),
      sellerName: clampString(payload.sellerName, 100),
      amount: Math.max(100, Math.min(5000000, Number(payload.amount))),
      upiId: clampString(payload.upiId, SCHEMA_LIMITS.UPI_MAX),
      status: 'pending' as PayoutStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePayoutStatusAdmin(
  payoutId: string,
  status: PayoutStatus,
  referenceNote: string
): Promise<void> {
  const path = `payouts/${payoutId}`;
  try {
    await updateDoc(doc(db, 'payouts', payoutId), {
      status,
      referenceNote: clampString(referenceNote, SCHEMA_LIMITS.PAYOUT_NOTE_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================
// One-time Controlled Seed (Admin Action Only)
// =========================
export async function publishInitialCatalogToFirestore(adminUid: string): Promise<void> {
  const path = 'products (batch seed)';
  try {
    const batch = writeBatch(db);
    // Use adminUid as sellerId for official catalog so admin also manages it cleanly in Seller Panel
    for (const prod of ORIGINAL_CATALOG_PRODUCTS) {
      const { id, ...rest } = prod;
      batch.set(doc(db, 'products', id), {
        ...rest,
        sellerId: adminUid || OFFICIAL_SELLER_ID,
        sellerName: OFFICIAL_SELLER_NAME,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const coupon of INITIAL_COUPONS) {
      const { id, ...rest } = coupon;
      batch.set(doc(db, 'coupons', id), {
        ...rest,
        sellerId: adminUid || OFFICIAL_SELLER_ID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const rev of INITIAL_REVIEWS) {
      const { id, ...rest } = rev;
      batch.set(doc(db, 'reviews', id), {
        ...rest,
        authorId: adminUid,
        sellerId: adminUid || OFFICIAL_SELLER_ID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'settings', 'global'), {
      ...DEFAULT_STORE_SETTINGS,
      catalogSeeded: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function initializeAllFirestoreCollections(
  adminUid: string,
  adminEmail: string,
  adminName: string
): Promise<{ created: string[]; skipped: number }> {
  const path = 'firestore (initialize all 12 collections)';
  const safeName = clampString(adminName || 'Bittu Kumar', 100) || 'Bittu Kumar';
  const safeEmail = clampString(adminEmail || 'bittukumarparewa91029@gmail.com', 180);

  try {
    const sampleWish = ORIGINAL_CATALOG_PRODUCTS[0];
    const sampleCart = ORIGINAL_CATALOG_PRODUCTS[1];

    const entries: { col: string; id: string; ref: ReturnType<typeof doc>; data: Record<string, unknown> }[] = [
      {
        col: 'admins',
        id: adminUid,
        ref: doc(db, 'admins', adminUid),
        data: {
          uid: adminUid,
          email: safeEmail,
          displayName: safeName,
          createdAt: serverTimestamp(),
        },
      },
      {
        col: 'users',
        id: adminUid,
        ref: doc(db, 'users', adminUid),
        data: {
          uid: adminUid,
          displayName: safeName,
          role: 'admin',
          sellerStoreName: 'BV Glow Studio',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      },
      {
        col: 'users/{uid}/private',
        id: 'info',
        ref: doc(db, 'users', adminUid, 'private', 'info'),
        data: {
          uid: adminUid,
          email: safeEmail,
          phone: '8294903200',
          address: 'Main Market Road, Japla',
          city: 'Jopla',
          pincode: '822116',
          updatedAt: serverTimestamp(),
        },
      },
      {
        col: 'users/{uid}/wishlist',
        id: sampleWish.id,
        ref: doc(db, 'users', adminUid, 'wishlist', sampleWish.id),
        data: {
          productId: sampleWish.id,
          title: clampString(sampleWish.title, SCHEMA_LIMITS.PRODUCT_TITLE_MAX),
          price: sampleWish.price,
          mrp: sampleWish.mrp,
          image: clampString(sampleWish.image, SCHEMA_LIMITS.IMAGE_URL_MAX),
          category: sampleWish.category,
          addedAt: serverTimestamp(),
        },
      },
      {
        col: 'users/{uid}/cart',
        id: sampleCart.id,
        ref: doc(db, 'users', adminUid, 'cart', sampleCart.id),
        data: {
          productId: sampleCart.id,
          title: clampString(sampleCart.title, SCHEMA_LIMITS.PRODUCT_TITLE_MAX),
          price: sampleCart.price,
          mrp: sampleCart.mrp,
          image: clampString(sampleCart.image, SCHEMA_LIMITS.IMAGE_URL_MAX),
          sellerId: adminUid,
          sellerName: 'BV Glow Studio',
          quantity: 1,
          shadeOrSize: clampString(sampleCart.shadeOrSize, SCHEMA_LIMITS.SHADE_MAX),
          updatedAt: serverTimestamp(),
        },
      },
      {
        col: 'sellers',
        id: adminUid,
        ref: doc(db, 'sellers', adminUid),
        data: {
          ownerId: adminUid,
          storeName: 'BV Glow Studio',
          tagline: 'Premium Seller · Original BV Shop Beauty',
          ownerName: safeName,
          category: 'All Beauty',
          status: 'active',
          rating: 4.8,
          gstNumber: '',
          upiId: 'bvshop@okaxis',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      },
      ...ORIGINAL_CATALOG_PRODUCTS.map(({ id, ...rest }) => ({
        col: 'products',
        id,
        ref: doc(db, 'products', id),
        data: {
          ...rest,
          sellerId: adminUid,
          sellerName: OFFICIAL_SELLER_NAME,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      })),
      ...INITIAL_COUPONS.map(({ id, ...rest }) => ({
        col: 'coupons',
        id,
        ref: doc(db, 'coupons', id),
        data: {
          ...rest,
          sellerId: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      })),
      ...INITIAL_REVIEWS.map(({ id, ...rest }) => ({
        col: 'reviews',
        id,
        ref: doc(db, 'reviews', id),
        data: {
          ...rest,
          authorId: adminUid,
          sellerId: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      })),
      {
        col: 'orders',
        id: 'bv-order-1001',
        ref: doc(db, 'orders', 'bv-order-1001'),
        data: {
          orderNumber: 'BV-100101',
          customerId: adminUid,
          customerName: safeName,
          shippingPhone: '8294903200',
          shippingAddress: 'Main Market Road, Japla',
          shippingCity: 'Jopla',
          pincode: '822116',
          paymentMethod: 'UPI',
          subtotal: 499,
          discount: 0,
          shippingFee: 0,
          total: 499,
          couponCode: '',
          status: 'pending',
          items: [
            {
              productId: sampleWish.id,
              title: sampleWish.title,
              price: sampleWish.price,
              mrp: sampleWish.mrp,
              quantity: 1,
              image: sampleWish.image,
              sellerId: adminUid,
              sellerName: 'BV Glow Studio',
              shadeOrSize: sampleWish.shadeOrSize || '',
            },
          ],
          sellerIds: [adminUid],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      },
      {
        col: 'payouts',
        id: 'bv-payout-1001',
        ref: doc(db, 'payouts', 'bv-payout-1001'),
        data: {
          sellerId: adminUid,
          sellerName: 'BV Glow Studio',
          amount: 1500,
          upiId: 'bvshop@okaxis',
          status: 'pending',
          referenceNote: 'Initial sample payout entry',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      },
      {
        col: 'settings',
        id: 'global',
        ref: doc(db, 'settings', 'global'),
        data: {
          ...DEFAULT_STORE_SETTINGS,
          catalogSeeded: true,
          updatedAt: serverTimestamp(),
        },
      },
    ];

    const snaps = await Promise.all(entries.map((e) => getDoc(e.ref).catch(() => null)));
    const batch = writeBatch(db);
    const createdSet = new Set<string>();
    let skipped = 0;

    entries.forEach((entry, idx) => {
      if (snaps[idx]?.exists()) {
        skipped += 1;
        return;
      }
      batch.set(entry.ref, entry.data);
      createdSet.add(entry.col);
    });

    if (createdSet.size > 0) {
      await batch.commit();
    }

    return {
      created: Array.from(createdSet),
      skipped,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
