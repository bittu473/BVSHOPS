import { useEffect, useRef, useState } from 'react';
import { Headphones, MessageCircle, Send, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { checkPincode } from '../../lib/pincodeService';
import type { Order } from '../../lib/types';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  time: string;
}

interface SupportChatWidgetProps {
  orders: Order[];
  activePincode: string;
  onOpenAccount: () => void;
  onOpenOffers: () => void;
  onPincodeChecked?: (pin: string) => void;
}

const CHAT_STORAGE_KEY = 'bv_support_chat_v1';

function nowTime() {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function SupportChatWidget({
  orders,
  activePincode,
  onOpenAccount,
  onOpenOffers,
  onPincodeChecked,
}: SupportChatWidgetProps) {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(CHAT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [
      {
        id: 'welcome-1',
        sender: 'bot',
        text:
          lang === 'hi'
            ? 'नमस्ते! BV Care सपोर्ट में आपका स्वागत है। अपना 6 अंकों का पिनकोड (जैसे 847211), ऑर्डर ट्रैकिंग, BITTU100 कूपन या रिटर्न सहायता के लिए नीचे बटन चुनें या लिखें।'
            : 'Hi! Welcome to BV Care Support. Type any 6-digit pincode (e.g. 847211), or tap a quick option below for live tracking, BITTU100 coupon, or return help.',
        time: nowTime(),
      },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore storage errors
    }
  }, [messages]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, typing]);

  const appendMessage = (sender: 'bot' | 'user', text: string) => {
    setMessages((prev) => [
      ...prev,
      { id: `${sender}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, sender, text, time: nowTime() },
    ]);
  };

  const replyForQuery = async (query: string) => {
    setTyping(true);
    const lower = query.toLowerCase();
    const pinMatch = query.match(/\b([1-9][0-9]{5})\b/);

    try {
      if (pinMatch) {
        const res = await checkPincode(pinMatch[1]);
        onPincodeChecked?.(res.pincode);
        appendMessage(
          'bot',
          lang === 'hi'
            ? `पिनकोड ${res.pincode} (${res.city}, ${res.state}) पर डिलीवरी उपलब्ध है!\nअनुमानित डिलीवरी: ${res.estimatedDate}\nCOD: ${res.codAvailable ? 'उपलब्ध ✅' : 'उपलब्ध नहीं'}`
            : `Delivery is available to ${res.pincode} (${res.city}, ${res.state})!\nEstimated Delivery: ${res.estimatedDate}\nCOD: ${res.codAvailable ? 'Available ✅' : 'Prepaid only'}`
        );
        return;
      }

      if (lower.includes('track') || lower.includes('order') || lower.includes('ऑर्डर')) {
        if (orders.length > 0) {
          const latest = orders[0];
          appendMessage(
            'bot',
            lang === 'hi'
              ? `आपके कुल ${orders.length} ऑर्डर हैं। नवीनतम ऑर्डर #${latest.orderNumber} की स्थिति अभी "${latest.status}" है। Account → Live Track & Map पर क्लिक करके पूरा रूट देखें।`
              : `You have ${orders.length} order(s). Latest order #${latest.orderNumber} is currently "${latest.status}". Open Account → Live Track & Map to inspect the full route.`
          );
        } else {
          appendMessage(
            'bot',
            lang === 'hi'
              ? 'अभी कोई ऑर्डर नहीं मिला। साइन इन करके अपना पहला ऑर्डर प्लेस करें — BITTU100 से ₹100 की छूट पाएं!'
              : 'No orders found yet. Place your first order and use BITTU100 for flat ₹100 OFF!'
          );
        }
        return;
      }

      if (lower.includes('bittu') || lower.includes('coupon') || lower.includes('offer') || lower.includes('कूपन')) {
        appendMessage(
          'bot',
          lang === 'hi'
            ? '🔥 कूपन BITTU100 से ₹299 या उससे ऊपर के ऑर्डर पर सीधी ₹100 की छूट (Flat ₹100 OFF) मिलेगी। इसके अलावा GLOW20 (20% OFF) और BEAUTY10 (10% OFF) भी उपलब्ध हैं।'
            : '🔥 Use coupon BITTU100 for FLAT ₹100 OFF on orders ₹299+. You can also use GLOW20 (20% OFF) or BEAUTY10 (10% OFF) in your Shopping Bag!'
        );
        return;
      }

      if (lower.includes('cancel') || lower.includes('return') || lower.includes('refund') || lower.includes('रिटर्न')) {
        appendMessage(
          'bot',
          lang === 'hi'
            ? 'Account → Order Tracking में जाकर आप "Pending / Confirmed" ऑर्डर को कारण सहित तुरंत रद्द (Cancel) कर सकते हैं, और डिलीवर ऑर्डर पर 7 दिन के अंदर UPI / Original Payment रिफ़ंड के लिए Return Request डाल सकते हैं।'
            : 'In Account → Order Tracking, you can Cancel pending/confirmed orders with a reason, or request a 7-day Return / Refund to UPI or Original Payment for delivered orders.'
        );
        return;
      }

      if (lower.includes('pay') || lower.includes('razorpay') || lower.includes('upi') || lower.includes('cod')) {
        appendMessage(
          'bot',
          lang === 'hi'
            ? 'हम Cash on Delivery (COD), UPI, और कार्ड (Razorpay Checkout) सपोर्ट करते हैं। सभी प्रीपेड पेमेंट सर्वर द्वारा सत्यापित होते हैं।'
            : 'We support Cash on Delivery (COD), UPI, and Card payments via Razorpay Checkout with server-side signature verification.'
        );
        return;
      }

      appendMessage(
        'bot',
        lang === 'hi'
          ? 'मैं पिनकोड चेक (जैसे 847211), ऑर्डर ट्रैकिंग, BITTU100 कूपन, कैंसल/रिटर्न और पेमेंट में तुरंत मदद कर सकता हूँ। कृपया नीचे दिए गए बटन चुनें या 6 अंकों का पिनकोड लिखें।'
          : 'I can help right away with pincode checks (e.g. 847211), order tracking, BITTU100 coupon, cancellations/returns, and payment info. Tap a quick topic below or send any 6-digit pincode!'
      );
    } finally {
      setTyping(false);
    }
  };

  const handleSend = (textToSend?: string) => {
    const clean = (textToSend ?? input).trim();
    if (!clean) return;
    appendMessage('user', clean);
    setInput('');
    window.setTimeout(() => {
      void replyForQuery(clean);
    }, 280);
  };

  const quickReplies = [
    { label: lang === 'hi' ? `पिनकोड ${activePincode}` : `Check ${activePincode}`, value: `Check pincode ${activePincode}` },
    { label: lang === 'hi' ? 'BITTU100 कूपन' : 'BITTU100 Coupon', value: 'BITTU100 coupon details' },
    { label: lang === 'hi' ? 'मेरा ऑर्डर ट्रैक करें' : 'Track my order', value: 'Track my order' },
    { label: lang === 'hi' ? 'कैंसल / रिटर्न' : 'Cancel / Return', value: 'How to cancel or return order' },
  ];

  return (
    <div className="fixed bottom-20 right-4 z-40 md:bottom-5 md:right-5">
      {open ? (
        <div className="flex h-[460px] w-[330px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#EFDCE4] bg-white shadow-2xl sm:w-[360px]">
          {/* Chat Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#D41B5B] via-[#E91E63] to-[#7C3AED] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
                <Headphones className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">BV Care Support</p>
                <p className="text-[11px] text-white/85">
                  {lang === 'hi' ? 'तुरंत सहायता · हिंदी / EN' : 'Instant Help · EN / हिंदी'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="bv-scroll flex-1 space-y-3 overflow-y-auto bg-[#FFFAFC] p-3.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-xs ${
                    m.sender === 'user'
                      ? 'rounded-br-sm bg-[#D41B5B] text-white'
                      : 'rounded-bl-sm border border-[#F2DCE6] bg-white text-[#2B2B2B]'
                  }`}
                >
                  {m.text}
                </div>
                <span className="mt-1 px-1 text-[10px] text-[#9A7A87]">{m.time}</span>
              </div>
            ))}
            {typing && (
              <div className="inline-block rounded-2xl border border-[#F2DCE6] bg-white px-3 py-2 text-xs text-[#7A6A70]">
                {lang === 'hi' ? 'जांच रहे हैं...' : 'Checking...'}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Actions */}
          <div className="border-t border-[#F2DCE6] bg-white px-3 pt-2.5 pb-2">
            <div className="flex flex-wrap gap-1.5">
              {quickReplies.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => handleSend(q.value)}
                  className="cursor-pointer rounded-full border border-[#F0D5E1] bg-[#FFF5F9] px-2.5 py-1 text-[11px] font-semibold text-[#D41B5B] hover:bg-[#FFD6E8]"
                >
                  {q.label}
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-2 text-[10px] font-semibold">
              <button
                type="button"
                onClick={() => {
                  onOpenAccount();
                  setOpen(false);
                }}
                className="cursor-pointer text-[#5E4F55] underline hover:text-[#D41B5B]"
              >
                {lang === 'hi' ? 'मेरे ऑर्डर खोलें' : 'Open My Orders'}
              </button>
              <span className="text-[#D4C3CA]">·</span>
              <button
                type="button"
                onClick={() => {
                  onOpenOffers();
                  setOpen(false);
                }}
                className="cursor-pointer text-[#5E4F55] underline hover:text-[#D41B5B]"
              >
                {lang === 'hi' ? 'सभी कूपन देखें' : 'View Offers'}
              </button>
            </div>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t border-[#F2DCE6] bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={lang === 'hi' ? 'पिनकोड या सवाल लिखें...' : 'Type pincode or question...'}
              className="flex-1 rounded-full border border-[#E7CED9] bg-[#FFF8FB] px-3.5 py-2 text-xs outline-none focus:border-[#D41B5B]"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#D41B5B] text-white hover:bg-[#B8164E]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open BV Care Support Chat"
          className="flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#D41B5B] to-[#7C3AED] px-4 py-3 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105"
        >
          <MessageCircle className="h-4 w-4" />
          <span>{lang === 'hi' ? 'चैट सहायता' : 'BV Care Chat'}</span>
        </button>
      )}
    </div>
  );
}
