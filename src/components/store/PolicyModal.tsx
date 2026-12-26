import { ShieldCheck, X } from 'lucide-react';
import { loadDocs } from '../../lib/adminHub';

export type PolicyDocKey = 'privacy' | 'terms' | 'return' | 'delivery';

interface PolicyModalProps {
  activePolicy: PolicyDocKey | null;
  onClose: () => void;
  onSwitchPolicy: (key: PolicyDocKey) => void;
}

const DEFAULT_POLICIES: Record<PolicyDocKey, { title: string; ref: string; sections: { heading: string; body: string }[] }> = {
  privacy: {
    title: 'Privacy Policy',
    ref: 'POL-PRIV-2026',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'BV Shop (bittubhaishop.netlify.app) collects your name, email, mobile number, delivery address, and order history solely to process orders, provide live delivery tracking, and offer customer support.',
      },
      {
        heading: '2. How Your Data Is Protected',
        body: 'Authentication is handled via Firebase Auth with isolated private profile records. Payment verification runs securely on our server — we never store your card CVV or UPI PIN.',
      },
      {
        heading: '3. Data Usage & Contact',
        body: 'We do not sell personal customer data to third parties. For privacy requests or account deletion, email bittukumarparewa91029@gmail.com or call +91 8294903200.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    ref: 'POL-TNC-2026',
    sections: [
      {
        heading: '1. Marketplace Usage',
        body: 'By placing an order on BV SHOP — BITTU YADAV SHOP (BV Shopping Group), you agree to provide accurate delivery details including your 6-digit PIN code and working mobile number.',
      },
      {
        heading: '2. Pricing, Payments & Cancellation',
        body: 'All prices are listed in INR (₹). Supported modes include COD, UPI (8294903200@sbi), Card, Net Banking, and BV Wallet. Orders can be cancelled before dispatch.',
      },
      {
        heading: '3. Legal Registration & Jurisdiction',
        body: 'Registration Code: 457898647 · VAT ID: LT100058875525. Registered at AT Parewa, PS Shikarganj, PIN 845418, East Champaran, Motihari, Bihar, India.',
      },
    ],
  },
  return: {
    title: 'Return & Refund Policy',
    ref: 'POL-RET-2026',
    sections: [
      {
        heading: '1. 7-Day Easy Return Window',
        body: 'Damaged, defective, expired, or wrong items can be returned or exchanged within 7 days of delivery from your Orders → Track Order screen.',
      },
      {
        heading: '2. Pickup & Inspection',
        body: 'Our local delivery partner picks up eligible returns from your doorstep. Please keep original packaging and share an unboxing photo for faster approval.',
      },
      {
        heading: '3. Refund Processing',
        body: 'Approved refunds are credited to your original payment method, UPI handle, or BV Wallet after quality verification.',
      },
    ],
  },
  delivery: {
    title: 'Delivery Information',
    ref: 'POL-DLV-2026',
    sections: [
      {
        heading: '1. Local & Pan-India Coverage',
        body: 'Fast 1–2 day local dispatch across Parewa (845418), Motihari (845401), Shikarganj (845420), Chakia (845416), and Madhubani (847211), plus 3–5 day delivery across India.',
      },
      {
        heading: '2. Free Delivery & COD',
        body: 'Enjoy free shipping on eligible orders above ₹499. Cash on Delivery is available on serviceable PIN codes — check availability directly on any product page.',
      },
      {
        heading: '3. Live Order Tracking',
        body: 'Track every stage (Pending → Confirmed → Packed → Shipped → Out for Delivery → Delivered) inside Account / Orders → Live Tracking.',
      },
    ],
  },
};

export function PolicyModal({ activePolicy, onClose, onSwitchPolicy }: PolicyModalProps) {
  if (!activePolicy) return null;

  const cmsDocs = loadDocs();
  const cmsMatch = cmsDocs.find((d) =>
    activePolicy === 'privacy'
      ? d.title.toLowerCase().includes('privacy')
      : activePolicy === 'terms'
      ? d.title.toLowerCase().includes('terms')
      : d.title.toLowerCase().includes('return') || d.title.toLowerCase().includes('delivery')
  );
  const policy = DEFAULT_POLICIES[activePolicy];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bv-scroll flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#EFDCE4] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-[#2C211B] px-5 py-4 text-white">
          <div>
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              {policy.title}
            </h2>
            <p className="font-mono text-[10px] text-[#D8CBC2]">
              {cmsMatch?.refNumber || policy.ref} · BV Shopping Group, Motihari, Bihar
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy modal"
            className="cursor-pointer rounded-full bg-white/10 p-2 hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[#F2DCE6] bg-[#FFFAFC] px-5 py-3">
          {([
            { id: 'privacy', label: 'Privacy Policy' },
            { id: 'terms', label: 'Terms' },
            { id: 'return', label: 'Return Policy' },
            { id: 'delivery', label: 'Delivery Info' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSwitchPolicy(tab.id)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold ${
                activePolicy === tab.id
                  ? 'bg-[#D41B5B] text-white'
                  : 'bg-white text-[#52454B] ring-1 ring-[#E2CCD5] hover:bg-[#FFF0F6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="bv-scroll space-y-4 overflow-y-auto p-6 text-sm text-[#403439]">
          {cmsMatch?.content && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-950">
              <p className="font-bold">Official BV Shop Notice:</p>
              <p className="mt-1">{cmsMatch.content}</p>
            </div>
          )}

          {policy.sections.map((sec) => (
            <div key={sec.heading} className="space-y-1">
              <h3 className="font-bold text-[#2B2B2B]">{sec.heading}</h3>
              <p className="leading-relaxed text-[#5E4F55]">{sec.body}</p>
            </div>
          ))}

          <div className="border-t border-[#F2E0E8] pt-3 text-xs text-[#66585E]">
            AT PAREWA, PS SHIKARGANJ, PIN 845418, EAST CHAMPARAN, MOTIHARI, BIHAR, INDIA · Phone: +91 8294903200 · bittukumarparewa91029@gmail.com
          </div>
        </div>
      </div>
    </div>
  );
}
