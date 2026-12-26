export interface ReturnRequestRecord {
  orderId: string;
  orderNumber: string;
  reason: string;
  refundMode: 'UPI' | 'Original Payment';
  upiId?: string;
  note?: string;
  status: 'Pickup Scheduled' | 'Approved' | 'Refund Initiated';
  requestedAt: string;
}

export interface CancelReasonRecord {
  orderId: string;
  reason: string;
  cancelledAt: string;
}

const REVIEW_PHOTOS_KEY = 'bv_review_photos_v1';
const RETURNS_KEY = 'bv_return_requests_v1';
const CANCELS_KEY = 'bv_cancel_reasons_v1';

export function loadReviewPhotosMap(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(REVIEW_PHOTOS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}

export function saveReviewPhotos(reviewId: string, photos: string[]): void {
  if (!photos.length) return;
  try {
    const map = loadReviewPhotosMap();
    map[reviewId] = photos.slice(0, 3);
    localStorage.setItem(REVIEW_PHOTOS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function compressImageFileToDataUrl(file: File, maxSize = 480, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function loadReturnRequests(): Record<string, ReturnRequestRecord> {
  try {
    const raw = localStorage.getItem(RETURNS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ReturnRequestRecord>) : {};
  } catch {
    return {};
  }
}

export function saveReturnRequest(record: ReturnRequestRecord): void {
  try {
    const map = loadReturnRequests();
    map[record.orderId] = record;
    localStorage.setItem(RETURNS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function loadCancelReasons(): Record<string, CancelReasonRecord> {
  try {
    const raw = localStorage.getItem(CANCELS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CancelReasonRecord>) : {};
  } catch {
    return {};
  }
}

export function saveCancelReason(record: CancelReasonRecord): void {
  try {
    const map = loadCancelReasons();
    map[record.orderId] = record;
    localStorage.setItem(CANCELS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}
