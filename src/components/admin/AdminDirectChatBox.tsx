import { useEffect, useState } from 'react';
import { MessageSquare, Send, ShieldCheck, Store } from 'lucide-react';
import {
  DIRECT_CHAT_SYNC_EVENT,
  getAdminSupportThreads,
  getAllSellerThreadsForMonitor,
  sendDirectMessage,
  type DirectChatThread,
} from '../../lib/directChatStore';

export function AdminDirectChatBox({
  darkMode,
  onToast,
}: {
  darkMode: boolean;
  onToast: (m: string) => void;
}) {
  const [view, setView] = useState<'admin' | 'sellers'>('admin');
  const [adminThreads, setAdminThreads] = useState<DirectChatThread[]>(() => getAdminSupportThreads());
  const [sellerThreads, setSellerThreads] = useState<DirectChatThread[]>(() => getAllSellerThreadsForMonitor());
  const [selectedId, setSelectedId] = useState<string>('');
  const [reply, setReply] = useState('');

  useEffect(() => {
    const sync = () => {
      const adm = getAdminSupportThreads();
      const sel = getAllSellerThreadsForMonitor();
      setAdminThreads(adm);
      setSellerThreads(sel);
    };
    sync();
    window.addEventListener(DIRECT_CHAT_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DIRECT_CHAT_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const list = view === 'admin' ? adminThreads : sellerThreads;
  const active = list.find((t) => t.id === selectedId) || list[0] || null;

  const sendAdminReply = () => {
    if (!active || active.scope !== 'admin' || !reply.trim()) return;
    sendDirectMessage({
      threadId: active.id,
      scope: 'admin',
      customerId: active.customerId,
      customerName: active.customerName,
      senderRole: 'admin',
      senderName: 'BV Admin Support',
      text: reply.trim(),
    });
    setReply('');
    setAdminThreads(getAdminSupportThreads());
    onToast(`Replied to ${active.customerName}!`);
  };

  return (
    <div
      className={`rounded-2xl border p-5 ${
        darkMode ? 'border-white/10 bg-[#141932] text-white' : 'border-[#DCE2F0] bg-white text-[#141932]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold">
            Live Chat Center — Admin Support vs Seller Chats (Separate)
          </h2>
          <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            Admin support chats are strictly separated from direct Seller–Customer product chats.
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              setView('admin');
              setSelectedId('');
            }}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              view === 'admin' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Inbox ({adminThreads.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setView('sellers');
              setSelectedId('');
            }}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              view === 'sellers' ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Store className="h-3.5 w-3.5" />
            Seller Chats ({sellerThreads.length})
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
          <MessageSquare className="mx-auto mb-2 h-6 w-6 opacity-50" />
          {view === 'admin'
            ? 'No Admin Support messages yet. Messages from Customers/Sellers to Admin appear here.'
            : 'No direct Seller–Customer product chats yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="space-y-2 md:col-span-4">
            {list.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full cursor-pointer rounded-xl border p-3 text-left text-xs transition ${
                  active?.id === t.id
                    ? view === 'admin'
                      ? 'border-blue-500 bg-blue-50 text-slate-900'
                      : 'border-purple-500 bg-purple-50 text-slate-900'
                    : darkMode
                    ? 'border-white/10 bg-white/5 text-white'
                    : 'border-[#DCE2F0] bg-slate-50 text-slate-800'
                }`}
              >
                <p className="font-bold">
                  {view === 'admin'
                    ? t.customerName
                    : `${t.customerName} → ${t.sellerName || 'Seller'}`}
                </p>
                {t.lastProductTitle && (
                  <p className="truncate text-[10px] text-purple-700">Item: {t.lastProductTitle}</p>
                )}
                <p className="mt-0.5 truncate text-[11px] opacity-75">
                  {t.messages[t.messages.length - 1]?.text}
                </p>
              </button>
            ))}
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#DCE2F0] bg-slate-50 p-3 text-slate-900 md:col-span-8">
            <div className="bv-scroll max-h-64 space-y-2 overflow-y-auto pb-2">
              {active?.messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-xs ${
                    m.senderRole === 'admin'
                      ? 'ml-auto bg-blue-600 text-white'
                      : m.senderRole === 'seller'
                      ? 'bg-purple-100 text-purple-950'
                      : 'bg-white text-slate-800 shadow-2xs'
                  }`}
                >
                  <p className="text-[10px] font-bold opacity-80">
                    {m.senderName} ({m.senderRole}) · {m.time}
                  </p>
                  <p className="mt-0.5">{m.text}</p>
                </div>
              ))}
            </div>

            {view === 'admin' && active ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendAdminReply();
                }}
                className="mt-2 flex gap-2 border-t border-slate-200 pt-2"
              >
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={`Reply as BV Admin to ${active.customerName}...`}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Reply
                </button>
              </form>
            ) : (
              <p className="mt-2 border-t border-slate-200 pt-2 text-[10px] text-slate-500">
                Read-only monitor: Direct Seller–Customer chats are handled exclusively by the product&apos;s Seller.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
