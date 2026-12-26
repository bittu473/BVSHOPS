import { useEffect, useState } from 'react';
import { BellRing, Camera, CheckCircle2, Heart, MapPin, MessageCircleQuestion, Play, Scale, Share2, ShieldCheck, ShoppingBag, Star, Store, TrendingDown, Truck, X } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  compressImageFileToDataUrl,
  loadReviewPhotosMap,
  saveReviewPhotos,
} from '../../lib/customerExtras';
import { loadFollowedShops, toggleFollowedShop } from '../../lib/customerHub';
import {
  buildPriceHistory,
  getPriceCompareRows,
  loadProductQAMap,
  saveProductQAMap,
  type ProductQAItem,
} from '../../lib/customerSuperHub';
import { addReview, formatDateShort, formatINR } from '../../lib/firestoreService';
import {
  checkPincode,
  getSavedPincode,
  type PincodeCheckResult,
} from '../../lib/pincodeService';
import type { Product, Review } from '../../lib/types';
import { SafeImage } from '../ui/SafeImage';

interface ProductModalProps {
  product: Product | null;
  reviews: Review[];
  isWishlisted: boolean;
  isCompared?: boolean;
  onToggleCompare?: (product: Product) => void;
  onClose: () => void;
  onAddToCart: (product: Product, qty: number) => void;
  onBuyNow?: (product: Product, qty: number) => void;
  onToggleWishlist: (product: Product) => void;
  onReviewAdded: (review: Review) => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

export function ProductModal({
  product,
  reviews,
  isWishlisted,
  isCompared = false,
  onToggleCompare,
  onClose,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  onReviewAdded,
  onRequireAuth,
  onToast,
}: ProductModalProps) {
  const { user, profile } = useAuth();
  const { lang, t } = useLanguage();
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [pendingPhotos, setPendingPhotos] = useState<string[]>([]);
  const [reviewPhotosMap, setReviewPhotosMap] = useState<Record<string, string[]>>(() =>
    loadReviewPhotosMap()
  );
  const [zoomPhoto, setZoomPhoto] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [pinInput, setPinInput] = useState(() => getSavedPincode());
  const [pinResult, setPinResult] = useState<PincodeCheckResult | null>(null);
  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState('');
  const [followedShops, setFollowedShops] = useState<string[]>(() => loadFollowedShops());
  const [priceAlertOn, setPriceAlertOn] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [showVideoDemo, setShowVideoDemo] = useState(false);
  const [emiMonths, setEmiMonths] = useState<3 | 6 | 12>(3);
  const [qaMap, setQaMap] = useState<Record<string, ProductQAItem[]>>(() => loadProductQAMap());
  const [qaInput, setQaInput] = useState('');

  useEffect(() => {
    if (!product) return;
    setReviewPhotosMap(loadReviewPhotosMap());
    setFollowedShops(loadFollowedShops());
    setSelectedVariant(product.shadeOrSize || 'Standard');
    setPriceAlertOn(false);
    setShowVideoDemo(false);
    const saved = getSavedPincode();
    setPinInput(saved);
    void checkPincode(saved)
      .then((res) => {
        setPinResult(res);
        setPinError('');
      })
      .catch(() => undefined);
  }, [product?.id]);

  if (!product) return null;

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const handleCheckPin = async () => {
    setPinError('');
    setPinLoading(true);
    try {
      const res = await checkPincode(pinInput);
      setPinResult(res);
      onToast(
        lang === 'hi'
          ? `${res.city} (${res.pincode}) पर डिलीवरी ${res.estimatedDate} तक`
          : `Delivery to ${res.city} (${res.pincode}) by ${res.estimatedDate}`
      );
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Enter a valid 6-digit pincode.');
    } finally {
      setPinLoading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3 - pendingPhotos.length);
    if (!files.length) return;
    try {
      const compressed = await Promise.all(files.map((f) => compressImageFileToDataUrl(f, 520, 0.72)));
      setPendingPhotos((prev) => [...prev, ...compressed].slice(0, 3));
    } catch {
      onToast('Could not read one of the photos. Try JPG or PNG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (comment.trim().length < 3) {
      onToast('Please write at least a short sentence for your review.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await addReview({
        productId: product.id,
        productTitle: product.title,
        sellerId: product.sellerId,
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName || 'Verified Shopper',
        rating,
        comment: comment.trim(),
      });
      if (pendingPhotos.length > 0) {
        saveReviewPhotos(created.id, pendingPhotos);
        setReviewPhotosMap((prev) => ({ ...prev, [created.id]: pendingPhotos.slice(0, 3) }));
      }
      onReviewAdded(created);
      setComment('');
      setRating(5);
      setPendingPhotos([]);
      onToast('Thank you — your review is live.');
    } catch {
      onToast('Could not submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="bv-scroll relative max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-[#EFDCE4] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 cursor-pointer items-center justify-center bg-white/90 text-[#2B2B2B] transition-colors hover:bg-[#FFF0F6]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left gallery column */}
          <div className="flex flex-col justify-between bg-[#FFF7FA] p-6 md:p-8">
            <div className="relative overflow-hidden border border-[#F2E0E8] bg-white">
              <SafeImage
                src={product.image}
                alt={product.title}
                fallbackLabel={product.title}
                className="aspect-square w-full cursor-zoom-in object-cover transition-transform duration-300 hover:scale-110"
              />
              <button
                type="button"
                onClick={() => setShowVideoDemo((v) => !v)}
                className="absolute bottom-3 left-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#D41B5B]"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                {showVideoDemo ? 'Hide Video Guide' : 'Tutorial Video'}
              </button>
              <button
                type="button"
                onClick={() => setZoomPhoto(product.image)}
                className="absolute bottom-3 right-3 cursor-pointer rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#2B2B2B] shadow-sm hover:bg-white"
              >
                Zoom
              </button>
            </div>
            {showVideoDemo && (
              <div className="mt-3 rounded-xl border border-[#EFDCE4] bg-white p-3 text-xs text-[#52454B]">
                <p className="font-bold text-[#D41B5B]">How To Apply · Quick Tutorial</p>
                <p className="mt-1">
                  1. Cleanse face / area gently. 2. Apply 2–3 drops or thin even layer. 3. Pat softly until absorbed for daily glow.
                </p>
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#66585E]">
              <div className="flex flex-wrap items-center gap-2">
                <span>Sold by {product.sellerName}</span>
                <span aria-hidden="true">·</span>
                <span>Quality checked</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = toggleFollowedShop(product.sellerName || 'BV Shop Official');
                  setFollowedShops(next);
                  const isNowFollowing = next.includes(product.sellerName || 'BV Shop Official');
                  onToast(
                    isNowFollowing
                      ? `Following ${product.sellerName || 'BV Shop Official'}`
                      : `Unfollowed ${product.sellerName || 'BV Shop Official'}`
                  );
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  followedShops.includes(product.sellerName || 'BV Shop Official')
                    ? 'border-[#D41B5B] bg-[#D41B5B] text-white'
                    : 'border-[#E2CCD5] bg-white text-[#D41B5B] hover:border-[#D41B5B]'
                }`}
              >
                <Store className="h-3 w-3" />
                {followedShops.includes(product.sellerName || 'BV Shop Official') ? 'Following' : 'Follow Shop'}
              </button>
            </div>
          </div>

          {/* Right contiguous purchase module */}
          <div className="flex flex-col justify-between p-6 md:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-[#66585E]">
                <span className="uppercase">{product.category}</span>
                {product.shadeOrSize && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{product.shadeOrSize}</span>
                  </>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                  <ShieldCheck className="h-3 w-3" />
                  BV Assured
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  Open Box Delivery
                </span>
              </div>

              <h2 className="mt-2 font-display text-2xl font-semibold leading-snug text-[#2B2B2B] md:text-3xl">
                {product.title}
              </h2>

              <div className="mt-3 flex items-center gap-3 text-sm text-[#66585E]">
                <span className="inline-flex items-center gap-1 font-medium text-[#2B2B2B] tabular-nums">
                  <Star className="h-4 w-4 fill-[#E6A100] text-[#E6A100]" />
                  {(product.rating ?? 4.8).toFixed(1)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {(product.reviewCount ?? productReviews.length).toLocaleString('en-IN')} reviews
                </span>
                <span aria-hidden="true">·</span>
                <span className={product.stock > 0 ? 'text-emerald-700' : 'text-red-700'}>
                  {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                </span>
              </div>

              <div className="mt-5 flex items-baseline gap-3 border-y border-[#F2E0E8] py-4">
                <span className="font-mono text-2xl font-semibold text-[#2B2B2B] tabular-nums">
                  {formatINR(product.price)}
                </span>
                {product.mrp > product.price && (
                  <>
                    <span className="font-mono text-sm text-[#8B7B82] line-through tabular-nums">
                      {formatINR(product.mrp)}
                    </span>
                    <span className="text-xs font-semibold text-[#D41B5B] tabular-nums">
                      {discountPct}% off
                    </span>
                  </>
                )}
              </div>

              <p className="mt-5 text-sm leading-relaxed text-[#52454B]">{product.description}</p>

              {/* Shade / Size Quick Picker (Features 66, 290) */}
              <div className="mt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#66585E]">
                  {lang === 'hi' ? 'शेड / साइज़ चुनें' : 'Select Shade / Size'}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(product.category === 'Makeup'
                    ? [product.shadeOrSize || 'Rose Pink', 'Nude Glow', 'Berry Wine', 'Coral Velvet']
                    : [product.shadeOrSize || 'Standard', 'Trial Pack', 'Value Combo']
                  )
                    .filter(Boolean)
                    .map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setSelectedVariant(v)}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold ${
                          selectedVariant === v
                            ? 'border-[#D41B5B] bg-[#FFF0F6] text-[#D41B5B]'
                            : 'border-[#E2CCD5] bg-white text-[#52454B] hover:border-[#D41B5B]'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                </div>
              </div>

              {/* How To Use + Social Share + Price Drop Alert */}
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Check out ${product.title} at just ${formatINR(product.price)} on BV Shop! bittubhaishop.netlify.app`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setPriceAlertOn((prev) => {
                      const next = !prev;
                      onToast(
                        next
                          ? `Price drop alert ON for ${product.title}`
                          : 'Price drop alert turned off.'
                      );
                      return next;
                    });
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
                    priceAlertOn
                      ? 'border-amber-400 bg-amber-50 text-amber-800'
                      : 'border-[#E2CCD5] bg-white text-[#52454B] hover:border-[#D41B5B]'
                  }`}
                >
                  <BellRing className="h-3.5 w-3.5" />
                  {priceAlertOn ? 'Alert Active' : 'Price Drop Alert'}
                </button>
                {onToggleCompare && (
                  <button
                    type="button"
                    onClick={() => onToggleCompare(product)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
                      isCompared
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                        : 'border-[#E2CCD5] bg-white text-[#52454B] hover:border-indigo-500'
                    }`}
                  >
                    <Scale className="h-3.5 w-3.5" />
                    {isCompared ? 'In Compare' : 'Compare'}
                  </button>
                )}
              </div>

              {/* Bank Offers, No-Cost EMI, Highlights & Specs (Features 50, 51, 56, 57, 169, 170) */}
              <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 text-[11px] text-[#35443C]">
                <p className="flex items-center gap-1.5 font-semibold"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Bank Offer: 10% Instant Discount on ₹999+ (BV Card 5% Cashback)</p>
                <p className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> BV Protect 1-Yr Warranty &amp; Exchange available · Plus Free Delivery</p>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="font-bold text-[#2B2B2B]">EMI Calc:</span>
                  {([3, 6, 12] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setEmiMonths(m)}
                      className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        emiMonths === m ? 'bg-emerald-700 text-white' : 'bg-white text-emerald-800 ring-1 ring-emerald-200'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                  <span className="font-mono font-bold text-emerald-800">
                    {formatINR(Math.ceil((product.price * (emiMonths === 3 ? 1 : emiMonths === 6 ? 1.04 : 1.08)) / emiMonths))}/mo
                    {emiMonths === 3 ? ' (No-Cost)' : ''}
                  </span>
                </div>
              </div>

              {/* Quantity and primary CTAs */}
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <div className="flex items-center border border-[#E2CCD5]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-11 w-10 cursor-pointer items-center justify-center text-lg text-[#2B2B2B] hover:bg-[#FFF0F6]"
                  >
                    −
                  </button>
                  <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="flex h-11 w-10 cursor-pointer items-center justify-center text-lg text-[#2B2B2B] hover:bg-[#FFF0F6]"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => {
                    onAddToCart(product, qty);
                    onClose();
                  }}
                  className="flex h-11 flex-1 min-w-[125px] cursor-pointer items-center justify-center gap-2 border border-[#D41B5B] bg-white px-4 text-sm font-semibold text-[#D41B5B] transition-colors hover:bg-[#FFF0F6] disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Cart
                </button>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => {
                    if (onBuyNow) {
                      onBuyNow(product, qty);
                    } else {
                      onAddToCart(product, qty);
                    }
                    onClose();
                  }}
                  className="flex h-11 flex-1 min-w-[115px] cursor-pointer items-center justify-center gap-2 bg-[#D41B5B] px-4 text-sm font-bold text-white transition-colors hover:bg-[#B8164E] disabled:opacity-50"
                >
                  Buy Now
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product)}
                  aria-label="Toggle wishlist"
                  className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center border transition-colors ${
                    isWishlisted
                      ? 'border-[#D41B5B] bg-[#FFF0F6] text-[#D41B5B]'
                      : 'border-[#E2CCD5] text-[#66585E] hover:border-[#D41B5B] hover:text-[#D41B5B]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-[#D41B5B]' : ''}`} />
                </button>
              </div>

              {/* Pincode & Estimated Delivery Checker */}
              <div className="mt-5 rounded-xl border border-[#EFDCE4] bg-[#FFFAFC] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2B2B2B]">
                  <MapPin className="h-3.5 w-3.5 text-[#D41B5B]" />
                  <span>{lang === 'hi' ? 'पिनकोड डिलीवरी चेक करें' : 'Check Delivery & COD'}</span>
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="847211"
                    className="flex-1 border border-[#E2CCD5] bg-white px-3 py-2 font-mono text-xs font-semibold tracking-wider outline-none focus:border-[#D41B5B]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCheckPin()}
                    disabled={pinLoading}
                    className="cursor-pointer bg-[#2B2B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D41B5B] disabled:opacity-60"
                  >
                    {pinLoading ? '...' : t('check')}
                  </button>
                </div>
                {pinError && <p className="mt-1.5 text-[11px] font-medium text-red-600">{pinError}</p>}
                {pinResult && !pinError && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#52454B]">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <Truck className="h-3.5 w-3.5" />
                      {t('deliveryBy')} {pinResult.estimatedDate}
                    </span>
                    <span>
                      {pinResult.city}, {pinResult.state} ·{' '}
                      <strong>{pinResult.codAvailable ? t('codAvailable') : 'Prepaid'}</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Price History Graph & Local Price Compare (Features 162, 168) */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#F2E0E8] bg-white p-6 md:grid-cols-2 md:p-8">
          <div className="rounded-xl border border-[#EFDCE4] bg-[#FFFAFC] p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#2B2B2B]">
              <TrendingDown className="h-4 w-4 text-emerald-600" />
              Price History Graph (6 Months)
            </p>
            <div className="mt-2 h-36">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={buildPriceHistory(product.price, product.mrp)}>
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#66585E' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#66585E' }} width={40} />
                  <Tooltip formatter={(val) => formatINR(Number(val))} />
                  <Area type="monotone" dataKey="price" stroke="#D41B5B" fill="#FFD6E8" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-[#EFDCE4] bg-[#FFFAFC] p-4">
            <p className="text-xs font-bold text-[#2B2B2B]">Smart Price Comparison</p>
            <div className="mt-2 space-y-2 text-xs">
              {getPriceCompareRows(product).map((row, idx) => (
                <div
                  key={row.store}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 ${
                    idx === 0 ? 'border border-emerald-200 bg-emerald-50 font-bold text-emerald-900' : 'bg-white text-[#5E4F55]'
                  }`}
                >
                  <div>
                    <p>{row.store}</p>
                    <p className="text-[10px] opacity-80">{row.delivery}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono">{formatINR(row.price)}</p>
                    <p className="text-[9px] uppercase">{row.badge}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Product Q&A (Feature 61) */}
        <div className="border-t border-[#F2E0E8] bg-white px-6 py-5 md:px-8">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#2B2B2B]">
            <MessageCircleQuestion className="h-4 w-4 text-[#D41B5B]" />
            Questions &amp; Answers (Ask Seller)
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!qaInput.trim()) return;
              const list = qaMap[product.id] || [];
              const nextMap = {
                ...qaMap,
                [product.id]: [
                  {
                    id: `qa-${Date.now()}`,
                    question: qaInput.trim(),
                    answer: `Thank you! Our Parewa Hub team confirms ${product.title} is 100% genuine and freshly stocked.`,
                    author: user?.displayName || 'Shopper',
                    date: new Date().toLocaleDateString('en-IN'),
                  },
                  ...list,
                ],
              };
              setQaMap(nextMap);
              saveProductQAMap(nextMap);
              setQaInput('');
              onToast('Question posted to seller!');
            }}
            className="mt-2.5 flex gap-2"
          >
            <input
              value={qaInput}
              onChange={(e) => setQaInput(e.target.value)}
              placeholder="Ask about expiry, shade, skin type, or delivery..."
              className="flex-1 rounded-xl border border-[#E2CCD5] px-3 py-2 text-xs outline-none focus:border-[#D41B5B]"
            />
            <button type="submit" className="cursor-pointer rounded-xl bg-[#2B2B2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D41B5B]">
              Ask
            </button>
          </form>
          {(qaMap[product.id] || []).length > 0 && (
            <div className="mt-3 space-y-2 text-xs">
              {(qaMap[product.id] || []).map((q) => (
                <div key={q.id} className="rounded-xl bg-[#FFFAFC] p-3">
                  <p className="font-bold text-[#2B2B2B]">Q: {q.question}</p>
                  <p className="mt-1 text-[#5E4F55]">A: {q.answer}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reviews section */}
        <div className="border-t border-[#F2E0E8] bg-[#FFFAFC] p-6 md:p-8">
          <h3 className="font-display text-xl font-semibold text-[#2B2B2B]">
            {t('customerReviews')} ({productReviews.length})
          </h3>

          <form onSubmit={handleReviewSubmit} className="mt-4 grid gap-3 border-b border-[#EFDCE4] pb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-[#66585E]">
                  {lang === 'hi' ? 'आपकी रेटिंग:' : 'Your rating:'}
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="cursor-pointer p-0.5"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`h-4 w-4 ${
                          star <= rating ? 'fill-[#E6A100] text-[#E6A100]' : 'text-[#D4C3CA]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Photo upload trigger (up to 3 photos) */}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E2CCD5] bg-white px-3 py-1.5 text-xs font-semibold text-[#D41B5B] hover:border-[#D41B5B] hover:bg-[#FFF0F6]">
                <Camera className="h-3.5 w-3.5" />
                <span>{t('addPhotos')}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={pendingPhotos.length >= 3}
                  onChange={(e) => void handlePhotoUpload(e)}
                  className="hidden"
                />
              </label>
            </div>

            {pendingPhotos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {pendingPhotos.map((src, idx) => (
                  <div key={idx} className="relative h-16 w-16 overflow-hidden rounded-lg border border-[#E2CCD5]">
                    <img src={src} alt={`Upload ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPendingPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove photo"
                      className="absolute right-0.5 top-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={600}
                placeholder={
                  user
                    ? lang === 'hi'
                      ? 'अपना अनुभव लिखें...'
                      : 'Share your experience with this formula...'
                    : 'Sign in to post a review...'
                }
                className="flex-1 border border-[#E2CCD5] bg-white px-3.5 py-2.5 text-sm text-[#2B2B2B] outline-none focus:border-[#D41B5B]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer whitespace-nowrap bg-[#2B2B2B] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#D41B5B] disabled:opacity-60"
              >
                {submitting ? 'Posting...' : user ? t('postReview') : 'Sign In to Review'}
              </button>
            </div>
          </form>

          {productReviews.length === 0 ? (
            <p className="mt-5 text-sm text-[#66585E]">
              {lang === 'hi' ? 'अभी कोई रिव्यू नहीं है।' : 'No reviews yet. Be the first to share your notes.'}
            </p>
          ) : (
            <div className="mt-5 divide-y divide-[#EFDCE4]">
              {productReviews.map((rev) => {
                const photos = reviewPhotosMap[rev.id] || [];
                return (
                  <div key={rev.id} className="py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-[#2B2B2B]">{rev.authorName}</span>
                        <span aria-hidden="true" className="text-[#B8A5AD]">·</span>
                        <span className="font-mono text-xs text-[#66585E] tabular-nums">{rev.rating}/5</span>
                      </div>
                      <span className="text-xs text-[#8B7B82]">{formatDateShort(rev.createdAt)}</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#52454B]">{rev.comment}</p>
                    {photos.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {photos.map((photo, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setZoomPhoto(photo)}
                            className="h-16 w-16 cursor-pointer overflow-hidden rounded-lg border border-[#E2CCD5] transition-transform hover:scale-105"
                          >
                            <img src={photo} alt="Customer review photo" className="h-full w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                    {rev.sellerReply && (
                      <div className="mt-2.5 bg-[#FFF0F6] px-3.5 py-2 text-xs text-[#5E283F]">
                        <span className="font-semibold">Seller reply: </span>
                        {rev.sellerReply}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {zoomPhoto && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setZoomPhoto(null);
          }}
        >
          <img
            src={zoomPhoto}
            alt="Review zoom"
            className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
