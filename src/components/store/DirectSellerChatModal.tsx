import { useEffect, useState } from 'react';
import { MessageSquare, Send, ShieldCheck, Store, X } from 'lucide-react';
import {
  buildAdminThreadId,
  buildSellerThreadId,
  DIRECT_CHAT_SYNC_EVENT,
  loadDirectThreads,
  sendDirectMessage,
  type DirectChatScope,
  type DirectChatThread,
} from '../../lib/directChatStore';

export interface DirectChatTarget {
  scope: DirectChatScope;
  sellerId?: string;
  sellerName?: string;
  productId?: string;
  productTitle?: string;
}

export function DirectSellerChatModal({
  target,
  customerId,
  customerName,
  onClose,
  onToast,
}: {
  target: DirectChatTarget | null;
  customerId: string;
  customerName: string;
  onClose: () => void;
  onToast: (m: string) => void;
}) {
  const [threads, setThreads] = useState<DirectChatThread[]>(() => loadDirectThreads());
  const [draft, setDraft] = useState('');

  useEffect(() => {
    const sync = () => setThreads(loadDirectThreads());
    sync();
    window.addEventListener(DIRECT_CHAT_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DIRECT_CHAT_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [target]);

  if (!target) return null;

  const isSeller = target.scope === 'seller';
  const safeSellerId = target.sellerId || 'bv_official_store';
  const safeSellerName = target.sellerName || 'BV Shop Official';
  const threadId = isSeller
    ? buildSellerThreadId(safeSellerId, customerId)
    : buildAdminThreadId(customerId, 'customer');

  const activeThread = threads.find((t) => t.id === threadId);
  const messages = activeThread?.messages || [];

  const sendText = (text: string) => {
    if (!text.trim()) return;
    const next = sendDirectMessage({
      threadId,
      scope: target.scope,
      sellerId: isSeller ? safeSellerId : undefined,
      sellerName: isSeller ? safeSellerName : undefined,
      customerId,
      customerName,
      senderRole: 'customer',
      senderName: customerName,
      text,
      productId: target.productId,
      productTitle: target.productTitle,
    });
    setThreads(next);
    setDraft('');
    onToast(
      isSeller
        ? `Message sent directly to ${safeSellerName} (Seller Chat)!`
        : 'Message sent to BV Admin Support!'
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-[78vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#EFDCE4] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center justify-between px-4 py-3 text-white ${
            isSeller
              ? 'bg-gradient-to-r from-[#6D28D9] to-[#D41B5B]'
              : 'bg-gradient-to-r from-[#0D1020] to-[#2563EB]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20">
              {isSeller ? <Store className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">
                {isSeller ? safeSellerName : 'BV Shop Admin Support'}
              </p>
              <p className="truncate text-[10px] text-white/85">
                {isSeller
                  ? `Direct Seller Chat · ID: ${safeSellerId.slice(0, 14)}`
                  : 'Official Admin Helpdesk (Separate from Seller Chat)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full bg-white/20 p-1.5 hover:bg-white/30"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {target.productTitle && (
          <div className="border-b border-[#F2E0E8] bg-[#FFF7FA] px-4 py-2 text-[11px] text-[#52454B]">
            Product: <strong className="text-[#D41B5B]">{target.productTitle}</strong>
          </div>
        )}

        <div className="bv-scroll flex-1 space-y-2.5 overflow-y-auto bg-[#FFFAFC] p-4">
          {messages.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#66585E]">
              <MessageSquare className="mx-auto mb-2 h-8 w-8 text-[#D41B5B]/40" />
              <p className="font-semibold text-[#2B2B2B]">
                {isSeller
                  ? `Start chatting with ${safeSellerName}`
                  : 'Start chatting with BV Admin Support'}
              </p>
              <p className="mt-1 text-[11px]">
                {isSeller
                  ? 'Ye message sirf isi product ke Seller ke inbox me jayega — Admin chat se alag hai.'
                  : 'Order dispute, refund, ya account help ke liye seedha Admin se baat karein.'}
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const mine = m.senderRole === 'customer';
              return (
                <div
                  key={m.id}
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs shadow-2xs ${
                    mine
                      ? 'ml-auto bg-[#D41B5B] text-white'
                      : m.senderRole === 'admin'
                      ? 'bg-[#0D1020] text-white'
                      : 'border border-[#E9D5FF] bg-white text-[#2B2B2B]'
                  }`}
                >
                  <p className="text-[10px] font-bold opacity-80">
                    {m.senderName} · {m.time}
                  </p>
                  {m.productTitle && (
                    <p className="mt-0.5 text-[10px] opacity-85">Re: {m.productTitle}</p>
                  )}
                  <p className="mt-0.5 leading-snug">{m.text}</p>
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-[#F2E0E8] bg-white p-3 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {(isSeller
              ? ['Ye product stock me hai?', 'Original guarantee?', 'Best discount milega?']
              : ['Order refund status?', 'Delivery late hai', 'Seller complaint']
            ).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendText(q)}
                className="cursor-pointer rounded-full bg-[#FFF0F6] px-2.5 py-1 text-[10px] font-semibold text-[#D41B5B] hover:bg-[#FCE2ED]"
              >
                {q}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendText(draft);
            }}
            className="flex gap-2"
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={isSeller ? `Message ${safeSellerName}...` : 'Message BV Admin Support...'}
              className="flex-1 rounded-xl border border-[#E2CCD5] px-3 py-2 text-xs outline-none focus:border-[#D41B5B]"
            />
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#D41B5B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#B8164E]"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
