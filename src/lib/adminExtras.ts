import { ORIGINAL_ASSETS } from './originalAssets';
import type { ProductCategory } from './types';

export interface DeliveryBoy {
  id: string;
  name: string;
  phone: string;
  vehicle: 'Bike' | 'Scooter' | 'E-Rickshaw' | 'Van';
  pincodes: string;
  status: 'Active' | 'On Delivery' | 'Offline';
  deliveredCount: number;
  createdAt: string;
}

export interface PushNotificationRecord {
  id: string;
  title: string;
  message: string;
  audience: 'All Customers' | 'Approved Sellers' | 'Active Orders';
  sentAt: string;
}

export interface HeroBannerItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  ctaCategory: ProductCategory;
  active: boolean;
}

export interface SellerModerationMeta {
  rejectReason?: string;
  isFakeBlocked?: boolean;
  blockReason?: string;
  commissionOverride?: number;
  updatedAt: string;
}

const DELIVERY_BOYS_KEY = 'bv_admin_delivery_boys_v1';
const ORDER_DELIVERY_MAP_KEY = 'bv_order_delivery_boy_map_v1';
const NOTIFICATIONS_KEY = 'bv_admin_push_notifications_v1';
const NOTIF_READ_KEY = 'bv_customer_notif_read_ts_v1';
const BANNERS_KEY = 'bv_admin_hero_banners_v1';
const SELLER_META_KEY = 'bv_admin_seller_moderation_v1';

export const ADMIN_EXTRAS_EVENT = 'bv-admin-extras-updated';

function emitAdminSync() {
  try {
    window.dispatchEvent(new CustomEvent(ADMIN_EXTRAS_EVENT));
  } catch {
    // ignore
  }
}

export const DEFAULT_DELIVERY_BOYS: DeliveryBoy[] = [
  {
    id: 'db_1',
    name: 'Rakesh Kumar Yadav',
    phone: '+91 98765 11223',
    vehicle: 'Bike',
    pincodes: '845418, 845401',
    status: 'Active',
    deliveredCount: 48,
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'db_2',
    name: 'Santosh Paswan',
    phone: '+91 91234 55678',
    vehicle: 'Scooter',
    pincodes: '847211, 847212',
    status: 'On Delivery',
    deliveredCount: 31,
    createdAt: '2026-12-05T08:00:00.000Z',
  },
];

export const DEFAULT_HERO_BANNERS: HeroBannerItem[] = [
  {
    id: 'cherry',
    image: ORIGINAL_ASSETS.heroVitaminCCherry,
    title: 'Glow Naturally Vitamin C Serum',
    subtitle: 'Brightening · Even Tone · 30 ml — From ₹499',
    ctaCategory: 'Skin Care',
    active: true,
  },
  {
    id: 'rainbow',
    image: ORIGINAL_ASSETS.heroVitaminCGlow,
    title: '20% Vitamin C Brightening Care',
    subtitle: 'Radiance & Daily Hydration — Up to 38% OFF',
    ctaCategory: 'Skin Care',
    active: true,
  },
  {
    id: 'luxury',
    image: ORIGINAL_ASSETS.prodLuxurySkincareSet,
    title: 'Signature Pink Glow Gift Set',
    subtitle: '4-Piece Curated Routine with Rose Quartz Gua Sha',
    ctaCategory: 'Combos',
    active: true,
  },
];

export function loadDeliveryBoys(): DeliveryBoy[] {
  try {
    const raw = localStorage.getItem(DELIVERY_BOYS_KEY);
    if (!raw) return DEFAULT_DELIVERY_BOYS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DeliveryBoy[]) : DEFAULT_DELIVERY_BOYS;
  } catch {
    return DEFAULT_DELIVERY_BOYS;
  }
}

export function saveDeliveryBoys(list: DeliveryBoy[]): void {
  try {
    localStorage.setItem(DELIVERY_BOYS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
  emitAdminSync();
}

export function loadOrderDeliveryMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(ORDER_DELIVERY_MAP_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function assignDeliveryBoyToOrder(orderId: string, deliveryBoyId: string): Record<string, string> {
  const map = { ...loadOrderDeliveryMap() };
  if (!deliveryBoyId) {
    delete map[orderId];
  } else {
    map[orderId] = deliveryBoyId;
  }
  try {
    localStorage.setItem(ORDER_DELIVERY_MAP_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
  emitAdminSync();
  return map;
}

export function loadPushNotifications(): PushNotificationRecord[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    if (!raw) {
      return [
        {
          id: 'notif_init_1',
          title: 'BITTU100 Coupon Live!',
          message: 'Get FLAT ₹100 OFF on all orders above ₹299. Fast delivery to 845418 & 847211!',
          audience: 'All Customers',
          sentAt: new Date().toISOString(),
        },
      ];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PushNotificationRecord[]) : [];
  } catch {
    return [];
  }
}

export function sendPushNotification(
  input: Omit<PushNotificationRecord, 'id' | 'sentAt'>
): PushNotificationRecord[] {
  const list = [
    {
      ...input,
      id: `notif_${Date.now()}`,
      sentAt: new Date().toISOString(),
    },
    ...loadPushNotifications(),
  ].slice(0, 30);
  try {
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
  emitAdminSync();
  return list;
}

export function deletePushNotification(id: string): PushNotificationRecord[] {
  const list = loadPushNotifications().filter((n) => n.id !== id);
  try {
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
  emitAdminSync();
  return list;
}

export function getLastNotificationReadTs(): number {
  try {
    return Number(localStorage.getItem(NOTIF_READ_KEY) || '0');
  } catch {
    return 0;
  }
}

export function markAllNotificationsRead(): void {
  try {
    localStorage.setItem(NOTIF_READ_KEY, String(Date.now()));
  } catch {
    // ignore
  }
  emitAdminSync();
}

export function loadHeroBanners(): HeroBannerItem[] {
  try {
    const raw = localStorage.getItem(BANNERS_KEY);
    if (!raw) return DEFAULT_HERO_BANNERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as HeroBannerItem[])
      : DEFAULT_HERO_BANNERS;
  } catch {
    return DEFAULT_HERO_BANNERS;
  }
}

export function saveHeroBanners(banners: HeroBannerItem[]): void {
  try {
    localStorage.setItem(BANNERS_KEY, JSON.stringify(banners));
  } catch {
    // ignore
  }
  emitAdminSync();
}

export function loadSellerModerationMap(): Record<string, SellerModerationMeta> {
  try {
    const raw = localStorage.getItem(SELLER_META_KEY);
    return raw ? (JSON.parse(raw) as Record<string, SellerModerationMeta>) : {};
  } catch {
    return {};
  }
}

export function updateSellerModerationMeta(
  sellerId: string,
  patch: Partial<Omit<SellerModerationMeta, 'updatedAt'>>
): Record<string, SellerModerationMeta> {
  const current = loadSellerModerationMap();
  const next = {
    ...current,
    [sellerId]: {
      ...current[sellerId],
      ...patch,
      updatedAt: new Date().toISOString(),
    },
  };
  try {
    localStorage.setItem(SELLER_META_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  emitAdminSync();
  return next;
}
