export type DirectChatScope = 'seller' | 'admin';

export interface DirectChatMessage {
  id: string;
  senderRole: 'customer' | 'seller' | 'admin';
  senderName: string;
  text: string;
  time: string;
  createdAt: number;
  productTitle?: string;
}

export interface DirectChatThread {
  id: string;
  scope: DirectChatScope;
  sellerId?: string;
  sellerName?: string;
  customerId: string;
  customerName: string;
  lastProductId?: string;
  lastProductTitle?: string;
  updatedAt: number;
  messages: DirectChatMessage[];
}

const STORAGE_KEY = 'bv_direct_chat_threads_v1';
export const DIRECT_CHAT_SYNC_EVENT = 'bv_direct_chat_sync_v1';

function nowTime() {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function readAll(): DirectChatThread[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DirectChatThread[]) : [];
  } catch {
    return [];
  }
}

function writeAll(threads: DirectChatThread[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(threads.slice(0, 120)));
    window.dispatchEvent(new CustomEvent(DIRECT_CHAT_SYNC_EVENT));
  } catch {
    // ignore quota errors
  }
}

export function loadDirectThreads(): DirectChatThread[] {
  return readAll().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function buildSellerThreadId(sellerId: string, customerId: string): string {
  return `seller__${sellerId}__${customerId}`;
}

export function buildAdminThreadId(partyId: string, roleTag: 'customer' | 'seller'): string {
  return `admin__${roleTag}__${partyId}`;
}

export function sendDirectMessage(params: {
  threadId: string;
  scope: DirectChatScope;
  sellerId?: string;
  sellerName?: string;
  customerId: string;
  customerName: string;
  senderRole: 'customer' | 'seller' | 'admin';
  senderName: string;
  text: string;
  productId?: string;
  productTitle?: string;
}): DirectChatThread[] {
  const cleanText = params.text.trim();
  if (!cleanText) return loadDirectThreads();

  const list = readAll();
  const existingIdx = list.findIndex((t) => t.id === params.threadId);
  const msg: DirectChatMessage = {
    id: `dm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    senderRole: params.senderRole,
    senderName: params.senderName,
    text: cleanText,
    time: nowTime(),
    createdAt: Date.now(),
    productTitle: params.productTitle,
  };

  if (existingIdx >= 0) {
    const prev = list[existingIdx];
    list[existingIdx] = {
      ...prev,
      sellerName: params.sellerName || prev.sellerName,
      customerName: params.customerName || prev.customerName,
      lastProductId: params.productId || prev.lastProductId,
      lastProductTitle: params.productTitle || prev.lastProductTitle,
      updatedAt: Date.now(),
      messages: [...prev.messages, msg].slice(-80),
    };
  } else {
    list.unshift({
      id: params.threadId,
      scope: params.scope,
      sellerId: params.sellerId,
      sellerName: params.sellerName,
      customerId: params.customerId,
      customerName: params.customerName,
      lastProductId: params.productId,
      lastProductTitle: params.productTitle,
      updatedAt: Date.now(),
      messages: [msg],
    });
  }

  writeAll(list);
  return loadDirectThreads();
}

export function getSellerThreads(sellerId: string): DirectChatThread[] {
  return loadDirectThreads().filter(
    (t) => t.scope === 'seller' && (!sellerId || t.sellerId === sellerId || t.sellerId === 'bv_official_store')
  );
}

export function getAdminSupportThreads(): DirectChatThread[] {
  return loadDirectThreads().filter((t) => t.scope === 'admin');
}

export function getAllSellerThreadsForMonitor(): DirectChatThread[] {
  return loadDirectThreads().filter((t) => t.scope === 'seller');
}

export function getCustomerSellerThreads(customerId: string): DirectChatThread[] {
  return loadDirectThreads().filter((t) => t.scope === 'seller' && t.customerId === customerId);
}
