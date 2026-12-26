import type { Coupon } from './types';

export interface PincodeCheckResult {
  pincode: string;
  serviceable: boolean;
  city: string;
  district: string;
  state: string;
  codAvailable: boolean;
  expressAvailable: boolean;
  estimatedDays: number;
  estimatedDate: string;
  source?: string;
}

const KNOWN_PINS: Record<string, { city: string; district: string; state: string; days: number }> = {
  '845418': { city: 'Shikarganj, Motihari', district: 'East Champaran', state: 'Bihar', days: 2 },
  '845401': { city: 'Motihari', district: 'East Champaran', state: 'Bihar', days: 2 },
  '847211': { city: 'Madhubani', district: 'Madhubani', state: 'Bihar', days: 3 },
  '847212': { city: 'Madhubani', district: 'Madhubani', state: 'Bihar', days: 3 },
  '822116': { city: 'Japla', district: 'Palamu', state: 'Jharkhand', days: 2 },
  '800001': { city: 'Patna', district: 'Patna', state: 'Bihar', days: 2 },
  '846004': { city: 'Darbhanga', district: 'Darbhanga', state: 'Bihar', days: 3 },
  '834001': { city: 'Ranchi', district: 'Ranchi', state: 'Jharkhand', days: 2 },
  '110001': { city: 'New Delhi', district: 'Central Delhi', state: 'Delhi', days: 3 },
  '400001': { city: 'Mumbai', district: 'Mumbai', state: 'Maharashtra', days: 4 },
};

const STORAGE_PIN_KEY = 'bv_selected_pincode';

export function getSavedPincode(): string {
  try {
    const val = localStorage.getItem(STORAGE_PIN_KEY) || '';
    return /^[1-9][0-9]{5}$/.test(val) ? val : '847211';
  } catch {
    return '847211';
  }
}

export function savePincode(pin: string): void {
  if (!/^[1-9][0-9]{5}$/.test(pin)) return;
  try {
    localStorage.setItem(STORAGE_PIN_KEY, pin);
  } catch {
    // ignore storage errors
  }
}

export function formatDeliveryDateFromDays(days: number, baseDate?: Date): string {
  const start = baseDate || new Date();
  const target = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
  return target.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function getOrderEtaDate(createdAt: unknown, pincode?: string): string {
  let base = new Date();
  try {
    if (createdAt && typeof createdAt === 'object' && 'toDate' in createdAt) {
      base = (createdAt as { toDate: () => Date }).toDate();
    } else if (createdAt instanceof Date) {
      base = createdAt;
    }
  } catch {
    base = new Date();
  }
  const cleanPin = (pincode || '').trim();
  const days = KNOWN_PINS[cleanPin]?.days ?? (cleanPin.startsWith('847') || cleanPin.startsWith('800') ? 3 : 4);
  return formatDeliveryDateFromDays(days, base);
}

export async function checkPincode(rawPin: string): Promise<PincodeCheckResult> {
  const pin = rawPin.replace(/\D/g, '').slice(0, 6);
  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    throw new Error('Enter a valid 6-digit Indian pincode (e.g. 847211).');
  }

  try {
    const res = await fetch(`/api/pincode/${pin}`);
    if (res.ok) {
      const data = (await res.json()) as PincodeCheckResult;
      if (data.serviceable) savePincode(pin);
      return data;
    }
  } catch {
    // Offline/client fallback below
  }

  const known = KNOWN_PINS[pin];
  const days = known?.days ?? (pin.startsWith('847') || pin.startsWith('822') ? 3 : 4);
  savePincode(pin);
  return {
    pincode: pin,
    serviceable: true,
    city: known?.city || `PIN ${pin}`,
    district: known?.district || 'India',
    state: known?.state || 'Pan-India Delivery',
    codAvailable: true,
    expressAvailable: days <= 3,
    estimatedDays: days,
    estimatedDate: formatDeliveryDateFromDays(days),
    source: 'BV Shop Network',
  };
}

/**
 * Computes exact discount for a coupon, supporting flat ₹100 off for BITTU100
 * while keeping percent-based coupons 100% compatible with Firestore rules.
 */
export function calculateCouponDiscount(coupon: Coupon | null, subtotal: number): number {
  if (!coupon || subtotal < coupon.minOrder) return 0;
  const code = coupon.code.toUpperCase();
  if (code === 'BITTU100') return Math.min(100, subtotal);
  if (code === 'BVSHOP50') return Math.min(50, subtotal);
  return Math.round((subtotal * coupon.discountPercent) / 100);
}

export function getCouponBadgeText(coupon: Coupon): string {
  const code = coupon.code.toUpperCase();
  if (code === 'BITTU100') return 'FLAT ₹100 OFF';
  if (code === 'BVSHOP50') return 'FLAT ₹50 OFF';
  return `${coupon.discountPercent}% OFF`;
}
