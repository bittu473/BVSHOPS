export type AddressType = 'Home' | 'Office' | 'Other';

export interface SavedAddress {
  id: string;
  type: AddressType;
  fullName: string;
  phone: string;
  addressLine: string;
  landmark: string;
  pincode: string;
  city: string;
  district: string;
  state: string;
  isDefault: boolean;
  deliveryAvailable: boolean;
  estimatedDate?: string;
  codAvailable?: boolean;
  updatedAt: string;
}

const keyForUser = (uid?: string) => (uid ? `bv_addresses_${uid}` : 'bv_addresses_guest');
export const ADDRESS_SYNC_EVENT = 'bv-addresses-updated';

function emitSync() {
  try {
    window.dispatchEvent(new CustomEvent(ADDRESS_SYNC_EVENT));
  } catch {
    // ignore in non-browser contexts
  }
}

export function loadSavedAddresses(uid?: string): SavedAddress[] {
  try {
    const raw = localStorage.getItem(keyForUser(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedAddress[]) : [];
  } catch {
    return [];
  }
}

export function saveAllAddresses(list: SavedAddress[], uid?: string): SavedAddress[] {
  // Ensure at least one address is default when list is non-empty
  let normalized = list.map((a) => ({ ...a }));
  if (normalized.length > 0 && !normalized.some((a) => a.isDefault)) {
    normalized[0].isDefault = true;
  }
  try {
    localStorage.setItem(keyForUser(uid), JSON.stringify(normalized));
  } catch {
    // ignore storage quota errors
  }
  emitSync();
  return normalized;
}

export function upsertSavedAddress(
  input: Omit<SavedAddress, 'id' | 'updatedAt'> & { id?: string },
  uid?: string
): SavedAddress[] {
  const existing = loadSavedAddresses(uid);
  const id = input.id || `addr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const record: SavedAddress = {
    ...input,
    id,
    updatedAt: new Date().toISOString(),
  };

  let next: SavedAddress[];
  if (existing.some((a) => a.id === id)) {
    next = existing.map((a) => (a.id === id ? record : a));
  } else {
    next = [record, ...existing];
  }

  if (record.isDefault || next.length === 1) {
    next = next.map((a) => ({ ...a, isDefault: a.id === id }));
  }

  return saveAllAddresses(next, uid);
}

export function setDefaultSavedAddress(id: string, uid?: string): SavedAddress[] {
  const existing = loadSavedAddresses(uid);
  const next = existing.map((a) => ({ ...a, isDefault: a.id === id }));
  return saveAllAddresses(next, uid);
}

export function deleteSavedAddress(id: string, uid?: string): SavedAddress[] {
  const existing = loadSavedAddresses(uid).filter((a) => a.id !== id);
  return saveAllAddresses(existing, uid);
}

export function getDefaultSavedAddress(uid?: string): SavedAddress | null {
  const list = loadSavedAddresses(uid);
  return list.find((a) => a.isDefault) || list[0] || null;
}

export function formatFullAddressLine(addr: Pick<SavedAddress, 'addressLine' | 'landmark'>): string {
  return addr.landmark.trim()
    ? `${addr.addressLine.trim()}, Landmark: ${addr.landmark.trim()}`
    : addr.addressLine.trim();
}
