import { Check, Copy, Mail, Phone, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

interface StoreFooterProps {
  onNavigateShop: () => void;
  onNavigateHelp: () => void;
  onOpenDeliveryInfo: () => void;
  onOpenPolicy?: (key: 'privacy' | 'terms' | 'return' | 'delivery') => void;
}

const BUSINESS_UPI = '8294903200@sbi';

export function StoreFooter({
  onNavigateShop,
  onNavigateHelp,
  onOpenDeliveryInfo,
  onOpenPolicy,
}: StoreFooterProps) {
  const [copiedUpi, setCopiedUpi] = useState(false);

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(BUSINESS_UPI).catch(() => undefined);
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 1800);
  };

  return (
    <footer className="mt-14 bg-[#2C211B] text-[#EFE6DF]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-12 md:grid-cols-3 lg:px-8">
        {/* Column 1: Brand & Legal */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold tracking-wide text-white">
            BV SHOP — BITTU YADAV SHOP
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-[#D8CBC2]">
            Premium shopping destination from East Champaran, Bihar. Shop with confidence and
            contact us for assistance.
          </p>
          <div className="space-y-1 pt-2 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-white">
              BV SHOPPING GROUP
            </p>
            <p className="text-[#D8CBC2]">
              Registration Code: <span className="font-mono text-[#F5EDE7]">457898647</span>
            </p>
            <p className="text-[#D8CBC2]">
              VAT ID: <span className="font-mono text-[#F5EDE7]">LT100058875525</span>
            </p>
          </div>
        </div>

        {/* Column 2: Contact & Address */}
        <div className="space-y-3">
          <h3 className="font-display text-2xl font-bold text-white">Contact &amp; Address</h3>
          <address className="space-y-1 not-italic text-sm leading-relaxed text-[#E3D8D0]">
            <p>AT PAREWA, PS SHIKARGANJ</p>
            <p>PIN 845418, EAST CHAMPARAN</p>
            <p>MOTIHARI, BIHAR, INDIA</p>
          </address>
          <div className="space-y-2 pt-2 text-sm">
            <a
              href="tel:+918294903200"
              className="flex items-center gap-2 text-[#F5EDE7] transition-colors hover:text-[#FF8EB8]"
            >
              <Phone className="h-4 w-4 text-[#FF8EB8]" />
              <span>Phone: +91 8294903200</span>
            </a>
            <a
              href="mailto:bittukumarparewa91029@gmail.com"
              className="flex items-center gap-2 break-all text-[#F5EDE7] transition-colors hover:text-[#FF8EB8]"
            >
              <Mail className="h-4 w-4 shrink-0 text-[#FF8EB8]" />
              <span>bittukumarparewa91029@gmail.com</span>
            </a>
          </div>
        </div>

        {/* Column 3: Payment & Help */}
        <div className="space-y-4">
          <h3 className="font-display text-2xl font-bold text-white">Payment &amp; Help</h3>
          <div className="flex flex-wrap items-center gap-2 text-sm text-[#F5EDE7]">
            <span>
              UPI: <span className="font-mono font-semibold text-white">{BUSINESS_UPI}</span>
            </span>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-white/20"
            >
              {copiedUpi ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
              {copiedUpi ? 'Copied' : 'Copy'}
            </button>
          </div>

          <div className="flex flex-col items-start gap-2 text-sm text-[#E3D8D0]">
            <button
              type="button"
              onClick={onNavigateShop}
              className="cursor-pointer transition-colors hover:text-white hover:underline"
            >
              Shop Store
            </button>
            <button
              type="button"
              onClick={onNavigateHelp}
              className="cursor-pointer transition-colors hover:text-white hover:underline"
            >
              Contact Us
            </button>
            <button
              type="button"
              onClick={onOpenDeliveryInfo}
              className="cursor-pointer transition-colors hover:text-white hover:underline"
            >
              Delivery Information
            </button>
            {onOpenPolicy && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('privacy')}
                  className="cursor-pointer transition-colors hover:text-white hover:underline"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('terms')}
                  className="cursor-pointer transition-colors hover:text-white hover:underline"
                >
                  Terms &amp; Conditions
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('return')}
                  className="cursor-pointer transition-colors hover:text-white hover:underline"
                >
                  Return &amp; Refund Policy
                </button>
              </>
            )}
          </div>

          <p className="flex items-start gap-2 pt-1 text-xs leading-relaxed text-[#C9BBB1]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              UPI payment is initiated on your device. Order confirmation requires backend
              verification.
            </span>
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 bg-[#231A15]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-6 py-4 text-xs text-[#C9BBB1] lg:px-8">
          <p>© 2026 BV SHOP. All rights reserved.</p>
          <p className="font-medium text-[#E3D8D0]">BV Shopping Group · East Champaran, Bihar</p>
        </div>
      </div>
    </footer>
  );
}
