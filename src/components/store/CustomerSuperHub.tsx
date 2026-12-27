import { useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  Gamepad2,
  Heart,
  Mic,
  Plane,
  Play,
  Plus,
  ScanBarcode,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Stethoscope,
  Trash2,
  Users,
  Video,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { formatINR } from '../../lib/firestoreService';
import {
  CUSTOMER_175_SECTIONS,
  TOTAL_CUSTOMER_175_COUNT,
  loadOfflineWishlistSnapshot,
  type NamedWishlist,
  type SuperFeatureJump,
  type SuperMemberState,
} from '../../lib/customerSuperHub';
import type { Product } from '../../lib/types';
import { SafeImage } from '../ui/SafeImage';

/* -------------------------------------------------------------------------- */
/* 1. SUPER SERVICES HUB (Minutes, Grocery, Health+, Travel, Live, Play, AI*) */
/* -------------------------------------------------------------------------- */
export function BVSuperServicesSection({
  products,
  superMember,
  onUpdateSuperMember,
  onOpenProduct,
  onAddToCart,
  onToast,
}: {
  products: Product[];
  superMember: SuperMemberState;
  onUpdateSuperMember: (next: SuperMemberState) => void;
  onOpenProduct: (p: Product) => void;
  onAddToCart: (p: Product) => void;
  onToast: (msg: string) => void;
}) {
  const [activeTile, setActiveTile] = useState<
    'minutes' | 'health' | 'travel' | 'live' | 'play' | 'creator' | 'group' | 'protect' | 'finder'
  >('minutes');

  // Smart Shopping Finder (client-side budget + keyword matcher)
  const [finderBudget, setFinderBudget] = useState('500');
  const [finderQuery, setFinderQuery] = useState('');

  // Old Phone Exchange Estimator
  const [phoneModel, setPhoneModel] = useState('Redmi Note 11');
  const [phoneCond, setPhoneCond] = useState<'Good' | 'Average' | 'Cracked'>('Good');
  const exchangeValue =
    phoneModel === 'iPhone 13'
      ? phoneCond === 'Good' ? 24500 : phoneCond === 'Average' ? 18500 : 11000
      : phoneModel === 'Samsung A54'
      ? phoneCond === 'Good' ? 13200 : phoneCond === 'Average' ? 9200 : 5400
      : phoneCond === 'Good' ? 6800 : phoneCond === 'Average' ? 4600 : 2200;

  // BV Play Mini Quiz
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);

  const finderResults = useMemo(() => {
    const maxP = Number(finderBudget) || 5000;
    const q = finderQuery.trim().toLowerCase();
    return products
      .filter((p) => p.price <= maxP && (!q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)))
      .sort((a, b) => a.price - b.price)
      .slice(0, 4);
  }, [products, finderBudget, finderQuery]);

  const tiles = [
    { id: 'minutes', label: 'BV Minutes', sub: '10–15 Min', icon: Zap, color: 'from-amber-400 to-orange-500' },
    { id: 'health', label: 'BV Health+', sub: 'Pharmacy', icon: Stethoscope, color: 'from-emerald-500 to-teal-600' },
    { id: 'travel', label: 'BV Travel', sub: 'Flight/Hotel', icon: Plane, color: 'from-sky-500 to-blue-600' },
    { id: 'live', label: 'BV Live', sub: 'Video Shop', icon: Video, color: 'from-pink-500 to-rose-600' },
    { id: 'play', label: 'BV Play', sub: 'Win Coins', icon: Gamepad2, color: 'from-purple-500 to-indigo-600' },
    { id: 'creator', label: 'Creators', sub: 'Top Picks', icon: Sparkles, color: 'from-fuchsia-500 to-pink-600' },
    { id: 'group', label: 'Group Buy', sub: 'Save 15%', icon: Users, color: 'from-rose-500 to-amber-500' },
    { id: 'protect', label: 'Protect & Ex', sub: 'Warranty', icon: Smartphone, color: 'from-slate-600 to-slate-800' },
    { id: 'finder', label: 'Smart Finder', sub: 'Best Deal', icon: Search, color: 'from-[#D41B5B] to-[#7C3AED]' },
  ] as const;

  return (
    <section className="rounded-3xl border border-[#F2DCE6] bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#2B2B2B]">
            BV Super App Zone
          </h2>
          <p className="text-xs text-[#66585E]">
            Minutes 10–15m · Health+ · Travel · Live Shopping · Play · Pay Later · Smart Finder
          </p>
        </div>

        {/* SuperCoins + Plus / VIP Pass Strip */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 font-mono font-bold text-amber-900">
            <Coins className="h-3.5 w-3.5 text-amber-600" />
            {superMember.superCoins} SuperCoins
          </span>
          <button
            type="button"
            onClick={() => {
              const next = { ...superMember, bvPlusActive: !superMember.bvPlusActive };
              onUpdateSuperMember(next);
              onToast(next.bvPlusActive ? 'BV Plus activated! Free delivery + 2X Coins.' : 'BV Plus paused.');
            }}
            className={`cursor-pointer rounded-full px-3 py-1.5 font-bold ${
              superMember.bvPlusActive ? 'bg-[#D41B5B] text-white' : 'bg-[#FFF0F6] text-[#D41B5B]'
            }`}
          >
            <Crown className="mr-1 inline h-3 w-3" />
            Plus {superMember.bvPlusActive ? 'ON' : 'Join'}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = { ...superMember, bvVipActive: !superMember.bvVipActive };
              onUpdateSuperMember(next);
              onToast(next.bvVipActive ? 'BV VIP activated! Priority support + Early Access.' : 'BV VIP paused.');
            }}
            className={`cursor-pointer rounded-full px-3 py-1.5 font-bold ${
              superMember.bvVipActive ? 'bg-indigo-700 text-white' : 'bg-indigo-50 text-indigo-700'
            }`}
          >
            VIP {superMember.bvVipActive ? 'ACTIVE' : 'Upgrade'}
          </button>
        </div>
      </div>

      {/* Pay Later / Gift Card / Bank Offer Mini Strip */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs">
          <div>
            <p className="font-bold text-indigo-950">BV Pay Later Limit</p>
            <p className="font-mono text-indigo-700">
              {formatINR(Math.max(0, superMember.payLaterLimit - superMember.payLaterUsed))} available
            </p>
          </div>
          <CreditCard className="h-5 w-5 text-indigo-600" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-xs">
          <div>
            <p className="font-bold text-emerald-950">BV Gift Card Balance</p>
            <p className="font-mono text-emerald-700">{formatINR(superMember.giftCardBalance)}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateSuperMember({ ...superMember, giftCardBalance: superMember.giftCardBalance + 100 });
              onToast('Added ₹100 BV Gift Card credit!');
            }}
            className="cursor-pointer rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white"
          >
            + Add ₹100
          </button>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-pink-100 bg-[#FFF0F6] px-4 py-3 text-xs">
          <div>
            <p className="font-bold text-[#2B2B2B]">BV Axis Bank Card Offer</p>
            <p className="text-[#D41B5B] font-semibold">10% Instant Discount · 5% Cashback</p>
          </div>
          <ShieldCheck className="h-5 w-5 text-[#D41B5B]" />
        </div>
      </div>

      {/* Tile Picker */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {tiles.map((t) => {
          const Icon = t.icon;
          const active = activeTile === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTile(t.id)}
              className={`flex shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                active
                  ? 'border-[#D41B5B] bg-[#FFF0F6] shadow-xs'
                  : 'border-[#EFDCE4] bg-white hover:border-[#D41B5B]/50'
              }`}
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${t.color} text-white`}>
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#2B2B2B]">{t.label}</p>
                <p className="text-[10px] text-[#66585E]">{t.sub}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Tile Content */}
      <div className="mt-4 rounded-2xl border border-[#F2DCE6] bg-[#FFFAFC] p-4 text-xs">
        {activeTile === 'minutes' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#2B2B2B]">⚡ BV Minutes — 10–15 Min Fast Delivery</p>
              <p className="mt-1 text-[#66585E]">
                Daily groceries, fresh milk, snacks &amp; emergency skincare delivered in 10–15 minutes around Parewa (845418) &amp; Motihari (845401).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToast('BV Minutes slot locked for Parewa 845418 (ETA 14 mins)!')}
              className="cursor-pointer rounded-full bg-amber-500 px-4 py-2 font-bold text-white hover:bg-amber-600"
            >
              Book 15-Min Slot
            </button>
          </div>
        )}

        {activeTile === 'health' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { name: 'Vitamin D3 + Zinc Immunity', price: 249, note: 'OTC Wellness' },
              { name: 'First Aid Antiseptic Kit', price: 189, note: 'Home Essential' },
              { name: 'Herbal Cough Relief Syrup', price: 125, note: 'Fast Dispatch' },
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between rounded-xl border border-emerald-100 bg-white p-3">
                <div>
                  <p className="font-bold text-[#2B2B2B]">{item.name}</p>
                  <p className="text-[11px] text-emerald-700">{item.note} · {formatINR(item.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToast(`Reserved ${item.name} via BV Health+`)}
                  className="cursor-pointer rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white"
                >
                  Order
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTile === 'travel' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#2B2B2B]">✈️ BV Travel — Flights &amp; Hotels Inquiry</p>
              <p className="mt-1 text-[#66585E]">
                Patna / Darbhanga / Delhi flights &amp; Motihari/Bihar hotels with flat 8% off using SuperCoins.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToast('BV Travel desk ready! Call +91 8294903200 for instant booking quotes.')}
              className="cursor-pointer rounded-full bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700"
            >
              Get Travel Quote
            </button>
          </div>
        )}

        {activeTile === 'live' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {products.slice(0, 2).map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl border border-rose-200 bg-white p-3">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                  <SafeImage src={p.image} alt={p.title} className="h-full w-full object-cover" />
                  <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded bg-red-600 px-1 py-0.5 text-[8px] font-bold text-white">
                    <Play className="h-2 w-2 fill-white" /> LIVE
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-[#2B2B2B]">{p.title}</p>
                  <p className="text-[11px] text-[#66585E]">Demo by BV Creator · {formatINR(p.price)}</p>
                  <button
                    type="button"
                    onClick={() => onOpenProduct(p)}
                    className="mt-1 cursor-pointer text-[11px] font-bold text-[#D41B5B] underline"
                  >
                    Watch &amp; Buy →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTile === 'play' && (
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-[#2B2B2B]">🎮 BV Play — Daily Trivia Quiz (Win +20 SuperCoins)</p>
            <p className="text-[#5E4F55]">Which PIN code gets 1-day Parewa local priority delivery on BV Shop?</p>
            <div className="flex flex-wrap gap-2">
              {['845418', '110001', '400001'].map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setQuizAnswer(idx);
                    if (idx === 0) {
                      onUpdateSuperMember({
                        ...superMember,
                        superCoins: superMember.superCoins + 20,
                        quizBestScore: superMember.quizBestScore + 20,
                      });
                      onToast('Correct! +20 BV SuperCoins credited!');
                    } else {
                      onToast('Try again! Hint: East Champaran Parewa PIN.');
                    }
                  }}
                  className={`cursor-pointer rounded-full px-4 py-1.5 font-mono font-bold ${
                    quizAnswer === idx
                      ? idx === 0
                        ? 'bg-emerald-600 text-white'
                        : 'bg-red-500 text-white'
                      : 'border border-[#E2CCD5] bg-white text-[#2B2B2B] hover:border-[#D41B5B]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTile === 'creator' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {products.slice(0, 3).map((p, i) => (
              <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#EFDCE4] bg-white p-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-fuchsia-600">@bv_creator_{i + 1} pick</p>
                  <p className="truncate font-bold text-[#2B2B2B]">{p.title}</p>
                  <p className="font-mono text-[11px] text-[#D41B5B]">{formatINR(p.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onAddToCart(p)}
                  className="shrink-0 cursor-pointer rounded-full bg-[#D41B5B] px-3 py-1 text-[10px] font-bold text-white"
                >
                  Add
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTile === 'group' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#2B2B2B]">👥 Group Shopping — Save Extra 15%</p>
              <p className="mt-1 text-[#66585E]">
                Share any product link with 2 friends on WhatsApp to unlock group discount pricing.
              </p>
            </div>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                'Join my BV SHOP Group Deal and save 15%! bittubhaishop.netlify.app'
              )}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700"
            >
              Invite Friends on WhatsApp
            </a>
          </div>
        )}

        {activeTile === 'protect' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="font-bold text-[#2B2B2B]">🛡️ BV Protect — Extended Warranty &amp; Insurance</p>
              <p className="mt-1 text-[#66585E]">
                1-Year screen damage, liquid protection &amp; priority doorstep pickup starting at ₹149.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={phoneModel}
                onChange={(e) => setPhoneModel(e.target.value)}
                className="rounded-xl border border-[#E2CCD5] bg-white px-3 py-1.5 font-semibold"
              >
                <option>Redmi Note 11</option>
                <option>Samsung A54</option>
                <option>iPhone 13</option>
              </select>
              <select
                value={phoneCond}
                onChange={(e) => setPhoneCond(e.target.value as 'Good' | 'Average' | 'Cracked')}
                className="rounded-xl border border-[#E2CCD5] bg-white px-3 py-1.5 font-semibold"
              >
                <option>Good</option>
                <option>Average</option>
                <option>Cracked</option>
              </select>
              <span className="rounded-full bg-emerald-100 px-3 py-1.5 font-mono font-bold text-emerald-800">
                Est. Exchange: {formatINR(exchangeValue)}
              </span>
            </div>
          </div>
        )}

        {activeTile === 'finder' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={finderQuery}
                onChange={(e) => setFinderQuery(e.target.value)}
                placeholder="What are you looking for? (e.g. serum, lip, combo)"
                className="flex-1 min-w-[180px] rounded-xl border border-[#E2CCD5] bg-white px-3 py-2 outline-none focus:border-[#D41B5B]"
              />
              <input
                type="number"
                value={finderBudget}
                onChange={(e) => setFinderBudget(e.target.value)}
                placeholder="Max ₹"
                className="w-28 rounded-xl border border-[#E2CCD5] bg-white px-3 py-2 font-mono outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {finderResults.length === 0 ? (
                <p className="text-[#66585E]">No products under {formatINR(Number(finderBudget) || 0)} — try increasing budget.</p>
              ) : (
                finderResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onOpenProduct(p)}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#EFDCE4] bg-white p-2 text-left hover:border-[#D41B5B]"
                  >
                    <SafeImage src={p.image} alt={p.title} className="h-10 w-10 rounded-lg object-cover" />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#2B2B2B]">{p.title}</p>
                      <p className="font-mono text-[11px] font-bold text-[#D41B5B]">{formatINR(p.price)}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. COMPARE PRODUCTS MODAL (2-3 side-by-side)                               */
/* -------------------------------------------------------------------------- */
export function CompareProductsModal({
  open,
  products,
  onClose,
  onRemove,
  onAddToCart,
}: {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onAddToCart: (p: Product) => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs" onClick={onClose}>
      <div className="bv-scroll max-h-[88vh] w-full max-w-4xl overflow-auto rounded-2xl border border-[#EFDCE4] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-4 border-b border-[#F2E0E8]">
          <h2 className="font-display text-2xl font-bold text-[#2B2B2B]">
            Compare Products ({products.length}/3)
          </h2>
          <button type="button" onClick={onClose} className="cursor-pointer rounded-full p-2 hover:bg-[#FFF0F6]">
            <X className="h-4 w-4" />
          </button>
        </div>

        {products.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#66585E]">
            Add 2–3 products using the Compare button inside any product details modal.
          </p>
        ) : (
          <table className="mt-4 w-full text-left text-xs">
            <thead>
              <tr>
                <th className="py-2 pr-4 text-[#66585E]">Feature</th>
                {products.map((p) => (
                  <th key={p.id} className="min-w-[170px] px-3 py-2 align-top">
                    <div className="space-y-2">
                      <SafeImage src={p.image} alt={p.title} className="h-24 w-24 rounded-xl object-cover" />
                      <p className="font-bold text-[#2B2B2B]">{p.title}</p>
                      <button type="button" onClick={() => onRemove(p.id)} className="cursor-pointer text-[10px] font-semibold text-red-600 underline">
                        Remove
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2E0E8]">
              <tr><td className="py-2.5 font-semibold">Price</td>{products.map((p) => <td key={p.id} className="px-3 font-mono font-bold text-[#D41B5B]">{formatINR(p.price)}</td>)}</tr>
              <tr><td className="py-2.5 font-semibold">MRP</td>{products.map((p) => <td key={p.id} className="px-3 font-mono line-through text-[#8B7B82]">{formatINR(p.mrp)}</td>)}</tr>
              <tr><td className="py-2.5 font-semibold">Discount</td>{products.map((p) => <td key={p.id} className="px-3 font-bold text-emerald-700">{p.mrp > p.price ? `${Math.round(((p.mrp - p.price) / p.mrp) * 100)}% OFF` : '—'}</td>)}</tr>
              <tr><td className="py-2.5 font-semibold">Rating</td>{products.map((p) => <td key={p.id} className="px-3 font-mono">⭐ {(p.rating ?? 4.8).toFixed(1)}</td>)}</tr>
              <tr><td className="py-2.5 font-semibold">Stock</td>{products.map((p) => <td key={p.id} className="px-3">{p.stock > 0 ? `${p.stock} left` : 'Out of stock'}</td>)}</tr>
              <tr><td className="py-2.5 font-semibold">BV Assured</td>{products.map((p) => <td key={p.id} className="px-3 text-emerald-700 font-bold">✓ Verified</td>)}</tr>
              <tr>
                <td className="py-3 font-semibold">Action</td>
                {products.map((p) => (
                  <td key={p.id} className="px-3">
                    <button
                      type="button"
                      onClick={() => onAddToCart(p)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#D41B5B] px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      <ShoppingBag className="h-3 w-3" /> Add to Cart
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. VOICE / BARCODE / PHOTO SEARCH MODAL                                    */
/* -------------------------------------------------------------------------- */
export function VoiceBarcodePhotoSearchModal({
  mode,
  products,
  onClose,
  onApplySearch,
  onOpenProduct,
  onToast,
}: {
  mode: 'voice' | 'barcode' | 'photo' | null;
  products: Product[];
  onClose: () => void;
  onApplySearch: (query: string) => void;
  onOpenProduct: (p: Product) => void;
  onToast: (msg: string) => void;
}) {
  const [barcode, setBarcode] = useState('');
  const [listening, setListening] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoMatch, setPhotoMatch] = useState<Product | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!mode) return null;

  const startVoice = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; start: () => void; onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void; onerror: () => void; onend: () => void }; webkitSpeechRecognition?: new () => { lang: string; start: () => void; onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void; onerror: () => void; onend: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; start: () => void; onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void; onerror: () => void; onend: () => void } }).webkitSpeechRecognition;

    if (!SpeechRec) {
      onToast('Voice search unavailable in this browser. Try typing "Serum" or "Lipstick".');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    setListening(true);
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      onApplySearch(text);
      onToast(`Voice searched: "${text}"`);
      setListening(false);
      onClose();
    };
    rec.onerror = () => {
      setListening(false);
      onToast('Could not hear speech clearly. Please try again.');
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs" onClick={onClose}>
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#EFDCE4] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-[#2B2B2B] flex items-center gap-2">
            {mode === 'voice' ? <Mic className="h-5 w-5 text-[#D41B5B]" /> : mode === 'barcode' ? <ScanBarcode className="h-5 w-5 text-purple-600" /> : <Camera className="h-5 w-5 text-blue-600" />}
            {mode === 'voice' ? 'Voice Search' : mode === 'barcode' ? 'Barcode Lookup' : 'Photo Search'}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer p-1"><X className="h-4 w-4" /></button>
        </div>

        {mode === 'voice' && (
          <div className="space-y-4 text-center">
            <button
              type="button"
              onClick={startVoice}
              className={`mx-auto flex h-20 w-20 cursor-pointer items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-105 ${
                listening ? 'animate-pulse bg-red-600' : 'bg-[#D41B5B]'
              }`}
            >
              <Mic className="h-8 w-8" />
            </button>
            <p className="text-xs text-[#66585E]">
              {listening ? 'Listening... Say "Vitamin C Serum" or "Lipstick"' : 'Tap mic to speak your search query'}
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {['Serum', 'Lipstick', 'Combo', 'Perfume'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    onApplySearch(q);
                    onClose();
                  }}
                  className="cursor-pointer rounded-full bg-[#FFF0F6] px-3 py-1 text-[11px] font-semibold text-[#D41B5B]"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'barcode' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = barcode.trim();
              const match = products.find((p) => p.id.toLowerCase().includes(clean.toLowerCase()) || p.title.toLowerCase().includes(clean.toLowerCase())) || products[0];
              if (match) {
                onOpenProduct(match);
                onClose();
                onToast(`Matched barcode to ${match.title}`);
              }
            }}
            className="space-y-3"
          >
            <input
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Enter barcode / SKU (e.g. 890123456)"
              className="w-full rounded-xl border border-[#E2CCD5] px-3.5 py-2.5 font-mono text-sm outline-none focus:border-purple-600"
              required
            />
            <button type="submit" className="w-full cursor-pointer rounded-full bg-purple-600 py-2.5 text-sm font-bold text-white">
              Search Product Barcode
            </button>
          </form>
        )}

        {mode === 'photo' && (
          <div className="space-y-3 text-center">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setPhotoPreview(URL.createObjectURL(file));
                const lower = file.name.toLowerCase();
                const hit =
                  products.find((p) => p.title.toLowerCase().split(' ').some((w) => w.length > 3 && lower.includes(w))) ||
                  products[0] ||
                  null;
                setPhotoMatch(hit);
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full cursor-pointer rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 py-6 text-xs font-semibold text-blue-700"
            >
              Upload / Pick Product Photo
            </button>
            {photoPreview && <img src={photoPreview} alt="Search upload" className="mx-auto h-28 w-28 rounded-xl object-cover" />}
            {photoMatch && (
              <button
                type="button"
                onClick={() => {
                  onOpenProduct(photoMatch);
                  onClose();
                }}
                className="w-full cursor-pointer rounded-full bg-blue-600 py-2 text-xs font-bold text-white"
              >
                View Match: {photoMatch.title}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. MULTIPLE NAMED WISHLISTS + OFFLINE SNAPSHOT                             */
/* -------------------------------------------------------------------------- */
export function MultipleWishlistsPanel({
  wishlists,
  products,
  onUpdateWishlists,
  onAddToCart,
  onOpenProduct,
  onToast,
}: {
  wishlists: NamedWishlist[];
  products: Product[];
  onUpdateWishlists: (next: NamedWishlist[]) => void;
  onAddToCart: (p: Product) => void;
  onOpenProduct: (p: Product) => void;
  onToast: (msg: string) => void;
}) {
  const [newName, setNewName] = useState('');
  const [selectedListId, setSelectedListId] = useState(wishlists[0]?.id || '');
  const offlineCount = loadOfflineWishlistSnapshot().length;

  const activeList = wishlists.find((w) => w.id === selectedListId) || wishlists[0];
  const matchedProducts = products.filter((p) => activeList?.productIds.includes(p.id));

  return (
    <div className="space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-[#2B2B2B] flex items-center gap-2">
            <Heart className="h-4 w-4 text-[#D41B5B]" />
            Multiple Wishlists
          </h3>
          <p className="text-[11px] text-[#66585E]">Organize products into named collections (offline ready).</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
          <WifiOff className="h-3 w-3" />
          Offline Cached: {offlineCount}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {wishlists.map((wl) => (
          <button
            key={wl.id}
            type="button"
            onClick={() => setSelectedListId(wl.id)}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold ${
              activeList?.id === wl.id ? 'bg-[#D41B5B] text-white' : 'bg-[#FFF0F6] text-[#D41B5B]'
            }`}
          >
            {wl.name} ({wl.productIds.length})
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newName.trim()) return;
          const created: NamedWishlist = { id: `wl-${Date.now()}`, name: newName.trim(), productIds: [] };
          onUpdateWishlists([...wishlists, created]);
          setSelectedListId(created.id);
          setNewName('');
          onToast(`Created wishlist "${created.name}"`);
        }}
        className="flex gap-2"
      >
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New wishlist name (e.g. Wedding Kit)"
          className="flex-1 rounded-xl border border-[#E2CCD5] px-3 py-1.5 text-xs outline-none focus:border-[#D41B5B]"
        />
        <button type="submit" className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#2B2B2B] px-3 py-1.5 text-xs font-semibold text-white">
          <Plus className="h-3 w-3" /> Create
        </button>
      </form>

      {activeList && matchedProducts.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FFFAFC] p-3 text-xs text-[#66585E]">
          <span>No items in &ldquo;{activeList.name}&rdquo; yet. Tap any product quick-add below:</span>
          {products.slice(0, 2).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onUpdateWishlists(
                  wishlists.map((w) =>
                    w.id === activeList.id && !w.productIds.includes(p.id)
                      ? { ...w, productIds: [...w.productIds, p.id] }
                      : w
                  )
                );
                onToast(`Saved ${p.title} to ${activeList.name}`);
              }}
              className="cursor-pointer rounded-full border border-[#E2CCD5] bg-white px-2.5 py-1 text-[10px] font-bold text-[#D41B5B]"
            >
              + {p.title.slice(0, 18)}
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {matchedProducts.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#EFDCE4] p-2.5 text-xs">
              <button type="button" onClick={() => onOpenProduct(p)} className="flex min-w-0 cursor-pointer items-center gap-2 text-left">
                <SafeImage src={p.image} alt={p.title} className="h-10 w-10 rounded-lg object-cover" />
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#2B2B2B]">{p.title}</p>
                  <p className="font-mono text-[#D41B5B]">{formatINR(p.price)}</p>
                </div>
              </button>
              <div className="flex shrink-0 gap-1.5">
                <button type="button" onClick={() => onAddToCart(p)} className="cursor-pointer rounded-full bg-[#D41B5B] px-2.5 py-1 text-[10px] font-bold text-white">
                  Cart
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWishlists(
                      wishlists.map((w) =>
                        w.id === activeList.id
                          ? { ...w, productIds: w.productIds.filter((id) => id !== p.id) }
                          : w
                      )
                    )
                  }
                  className="cursor-pointer text-slate-400 hover:text-red-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. SEARCHABLE 175-FEATURES DRAWER (1–175 Exact Checklist)                  */
/* -------------------------------------------------------------------------- */
export function Features175Drawer({
  open,
  onClose,
  onJump,
}: {
  open: boolean;
  onClose: () => void;
  onJump: (target: SuperFeatureJump, featureId?: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [catNum, setCatNum] = useState<number | 'all'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CUSTOMER_175_SECTIONS.filter((sec) => {
      if (catNum !== 'all' && sec.num !== catNum) return false;
      if (!q) return true;
      return sec.title.toLowerCase().includes(q) || sec.items.some((it) => it.name.toLowerCase().includes(q) || String(it.id) === q);
    }).map((sec) => ({
      ...sec,
      matched: q
        ? sec.items.filter((it) => it.name.toLowerCase().includes(q) || sec.title.toLowerCase().includes(q) || String(it.id) === q)
        : sec.items,
    }));
  }, [query, catNum]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6 backdrop-blur-xs" onClick={onClose}>
      <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#EFDCE4] bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#D41B5B] via-[#9333EA] to-[#2563EB] px-5 py-4 text-white">
          <div>
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-300" />
              BV SHOP Customer Panel — All {TOTAL_CUSTOMER_175_COUNT} Features (1–175)
            </h2>
            <p className="text-[11px] text-white/85">Tap any numbered feature (1 to 175) to launch it live right now.</p>
          </div>
          <button type="button" onClick={onClose} className="cursor-pointer rounded-full bg-white/20 p-2 hover:bg-white/30">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 border-b border-[#F2E0E8] bg-[#FFFAFC] p-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8B7B82]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search feature #1 to #175 (e.g. Voice, EMI, SuperCoins, Minutes, Open Box, Privacy)..."
              className="w-full rounded-xl border border-[#E2CCD5] bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-[#D41B5B]"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCatNum('all')}
              className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-bold ${
                catNum === 'all' ? 'bg-[#D41B5B] text-white' : 'bg-white text-[#52454B] ring-1 ring-[#E2CCD5]'
              }`}
            >
              All 11 Sections
            </button>
            {CUSTOMER_175_SECTIONS.map((s) => (
              <button
                key={s.num}
                type="button"
                onClick={() => setCatNum(s.num)}
                className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-bold ${
                  catNum === s.num ? `${s.color} text-white` : 'bg-white text-[#52454B] ring-1 ring-[#E2CCD5]'
                }`}
              >
                {s.num}. {s.title}
              </button>
            ))}
          </div>
        </div>

        <div className="bv-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((sec) => (
              <div key={sec.num} className="overflow-hidden rounded-2xl border border-[#EFDCE4] bg-white">
                <div className={`${sec.color} flex items-center justify-between px-4 py-2.5 text-white`}>
                  <div>
                    <p className="text-xs font-bold">{sec.num}. {sec.title}</p>
                    <p className="font-mono text-[10px] text-white/85">#{sec.range} ({sec.items.length} items)</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onJump(sec.jump);
                      onClose();
                    }}
                    className="cursor-pointer rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold hover:bg-white/30"
                  >
                    Open →
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-1.5 p-3 text-[11px] sm:grid-cols-2">
                  {sec.matched.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onJump(sec.jump, item.id);
                        onClose();
                      }}
                      className="group flex w-full cursor-pointer items-center justify-between gap-1.5 rounded-lg border border-transparent bg-[#FFFAFC] px-2 py-1.5 text-left transition hover:border-[#D41B5B]/40 hover:bg-[#FFF0F6]"
                    >
                      <span className="flex min-w-0 items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                        <span className="leading-snug text-[#2B2B2B] group-hover:text-[#D41B5B]">
                          <strong className="font-mono text-[#66585E]">{item.id}.</strong> {item.name}
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] font-bold text-[#D41B5B] opacity-60 transition group-hover:opacity-100">
                        Open →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
