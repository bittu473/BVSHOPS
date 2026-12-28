import { useEffect, useState } from 'react';
import { Bookmark, Briefcase, CheckCircle2, Gift, Home, MapPin, MessageCircle, Minus, Plus, Share2, ShieldCheck, ShoppingBag, Trash2, Truck, Wallet, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  ADDRESS_SYNC_EVENT,
  formatFullAddressLine,
  loadSavedAddresses,
  upsertSavedAddress,
  type AddressType,
  type SavedAddress,
} from '../../lib/addressBook';
import { loadSaveForLater, saveSaveForLater } from '../../lib/customerHub';
import { formatINR, placeOrder, savePrivateInfo } from '../../lib/firestoreService';
import { addSlotBookingFromCheckout } from '../../lib/hub12Store';
import {
  calculateCouponDiscount,
  checkPincode,
  getCouponBadgeText,
  getSavedPincode,
  type PincodeCheckResult,
} from '../../lib/pincodeService';
import {
  fetchRazorpayConfig,
  openRazorpayCheckout,
  type RazorpayConfigStatus,
} from '../../lib/razorpayClient';
import type { CartItem, Coupon, Order, PaymentMethod, PaymentStatus, StoreSettings } from '../../lib/types';
import { SafeImage } from '../ui/SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  coupons: Coupon[];
  settings: StoreSettings;
  walletBalance?: number;
  onSpendWallet?: (amount: number, label: string) => boolean;
  onRestoreSavedItem?: (item: CartItem) => void;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onChatSeller?: (sellerId: string, sellerName: string, productTitle: string, productId: string) => void;
  onOrderPlaced: (order: Order) => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

export function CartDrawer({
  open,
  items,
  coupons,
  settings,
  walletBalance = 0,
  onSpendWallet,
  onRestoreSavedItem,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onChatSeller,
  onOrderPlaced,
  onRequireAuth,
  onToast,
}: CartDrawerProps) {
  const { user, profile, privateInfo } = useAuth();
  const { lang, t } = useLanguage();
  const [step, setStep] = useState<'bag' | 'checkout' | 'success'>('bag');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(() => loadSavedAddresses(user?.uid));
  const [addressType, setAddressType] = useState<AddressType>('Home');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState(() => getSavedPincode());
  const [saveToBook, setSaveToBook] = useState(true);
  const [pinResult, setPinResult] = useState<PincodeCheckResult | null>(null);
  const [pinLoading, setPinLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [paymentChannel, setPaymentChannel] = useState<
    'COD' | 'QR on Delivery' | 'UPI' | 'PhonePe/GPay' | 'Card' | 'NetBanking' | 'Wallet' | 'Pay Later' | 'Cardless EMI' | 'Gift Card'
  >('COD');
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>('PhonePe');
  const [selectedBank, setSelectedBank] = useState('State Bank of India (SBI)');
  const [bankSearch, setBankSearch] = useState('');
  const [selectedWalletApp, setSelectedWalletApp] = useState<string>('BV Wallet');
  const [selectedCardNet, setSelectedCardNet] = useState<string>('RuPay');
  const [cardKind, setCardKind] = useState<'Debit Card' | 'Credit Card'>('Debit Card');
  const [emiTenure, setEmiTenure] = useState<3 | 6 | 9 | 12>(3);
  const [giftCardCode, setGiftCardCode] = useState('');
  const [giftCardApplied, setGiftCardApplied] = useState(false);
  const [useSuperCoins, setUseSuperCoins] = useState(false);
  const [biometricPayConfirm, setBiometricPayConfirm] = useState(false);
  const [deliverySpeed, setDeliverySpeed] = useState<'Express' | 'Same Day Motihari' | 'Next Day' | 'Shop Pickup Parewa'>('Express');
  const [deliveryDate, setDeliveryDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [deliverySlot, setDeliverySlot] = useState<'Morning 7-11 AM' | 'Afternoon 12-4 PM' | 'Evening 4-8 PM'>('Evening 4-8 PM');
  const [giftWrap, setGiftWrap] = useState(false);
  const [savedForLater, setSavedForLater] = useState<CartItem[]>(() => loadSaveForLater());
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [razorpayConfig, setRazorpayConfig] = useState<RazorpayConfigStatus>({
    configured: false,
    keyId: null,
    mode: 'unconfigured',
  });

  useEffect(() => {
    const syncAddresses = () => setSavedAddresses(loadSavedAddresses(user?.uid));
    syncAddresses();
    window.addEventListener(ADDRESS_SYNC_EVENT, syncAddresses);
    return () => window.removeEventListener(ADDRESS_SYNC_EVENT, syncAddresses);
  }, [user?.uid, open]);

  const applySavedAddress = (addr: SavedAddress) => {
    setAddressType(addr.type);
    setCustomerName(addr.fullName);
    setPhone(addr.phone);
    setAddress(addr.addressLine);
    setLandmark(addr.landmark);
    setCity(addr.city);
    setStateName(addr.state);
    setPincode(addr.pincode);
    setPinResult({
      pincode: addr.pincode,
      serviceable: addr.deliveryAvailable,
      city: addr.city,
      district: addr.district,
      state: addr.state,
      codAvailable: addr.codAvailable ?? true,
      expressAvailable: true,
      estimatedDays: 3,
      estimatedDate: addr.estimatedDate || '3 days',
    });
  };

  useEffect(() => {
    if (!open) return;
    void fetchRazorpayConfig().then(setRazorpayConfig);
    const activePin = pincode || getSavedPincode();
    if (/^[1-9][0-9]{5}$/.test(activePin)) {
      void checkPincode(activePin)
        .then((res) => {
          setPinResult(res);
          if (!city) setCity(res.city);
          if (!stateName) setStateName(res.state);
        })
        .catch(() => undefined);
    }
  }, [open]);

  useEffect(() => {
    if (open && step === 'success') {
      return;
    }
    const def = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
    if (def && !address) {
      applySavedAddress(def);
      return;
    }
    if (profile?.displayName && !customerName) setCustomerName(profile.displayName);
    if (privateInfo?.phone && !phone) setPhone(privateInfo.phone);
    if (privateInfo?.address && !address) setAddress(privateInfo.address);
    if (privateInfo?.city && !city) setCity(privateInfo.city);
    if (privateInfo?.pincode && !pincode) setPincode(privateInfo.pincode);
  }, [open, profile, privateInfo, savedAddresses, customerName, phone, address, city, pincode, step]);

  if (!open) return null;

  const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const couponDiscount = calculateCouponDiscount(appliedCoupon, subtotal);
  const bankOfferDiscount = subtotal >= 999 ? Math.min(150, Math.round(subtotal * 0.1)) : 0;
  const superCoinDiscount = useSuperCoins && subtotal >= 199 ? Math.min(50, Math.round(subtotal * 0.1)) : 0;
  const discount = couponDiscount + bankOfferDiscount + superCoinDiscount;
  const freeThreshold = settings.freeShippingThreshold ?? 499;
  const isPickup = deliverySpeed === 'Shop Pickup Parewa';
  const shippingFee = subtotal === 0 || isPickup || subtotal >= freeThreshold ? 0 : 49;
  const giftWrapFee = giftWrap && items.length > 0 ? 29 : 0;
  const total = Math.max(0, subtotal - discount + shippingFee + giftWrapFee);
  const freeProgressPct = Math.min(100, Math.round((subtotal / freeThreshold) * 100));

  const handleMoveToSaved = (item: CartItem) => {
    const nextSaved = [item, ...savedForLater.filter((x) => x.productId !== item.productId)];
    setSavedForLater(nextSaved);
    saveSaveForLater(nextSaved);
    onRemoveItem(item.productId);
    onToast(`Saved "${item.title}" for later.`);
  };

  const handleRestoreFromSaved = (item: CartItem) => {
    const nextSaved = savedForLater.filter((x) => x.productId !== item.productId);
    setSavedForLater(nextSaved);
    saveSaveForLater(nextSaved);
    onRestoreSavedItem?.(item);
  };

  const handleCheckPincode = async (overridePin?: string) => {
    const clean = (overridePin ?? pincode).replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) return;
    setPinLoading(true);
    try {
      const res = await checkPincode(clean);
      setPinResult(res);
      setCity(res.city);
      setStateName(res.state);
      setPincode(res.pincode);
      onToast(
        lang === 'hi'
          ? `${res.city} (${res.pincode}) पर डिलीवरी ${res.estimatedDate}`
          : `Delivery to ${res.city} (${res.pincode}) by ${res.estimatedDate}`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Enter a valid 6-digit pincode.');
    } finally {
      setPinLoading(false);
    }
  };

  const applyCouponByCode = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    const match = coupons.find((c) => c.active && c.code.toUpperCase() === code);
    if (!match) {
      onToast('Coupon code not found or inactive.');
      return;
    }
    if (subtotal < match.minOrder) {
      onToast(`Add ${formatINR(match.minOrder - subtotal)} more to use ${match.code}.`);
      return;
    }
    setCouponInput(match.code);
    setAppliedCoupon(match);
    onToast(`Applied ${match.code} (${getCouponBadgeText(match)}).`);
  };

  const handleApplyCoupon = () => applyCouponByCode(couponInput);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!customerName.trim() || phone.trim().length < 6 || address.trim().length < 5 || !city.trim() || pincode.trim().length < 4) {
      onToast('Please complete all delivery fields accurately.');
      return;
    }
    setSubmitting(true);
    try {
      let paymentStatus: PaymentStatus = paymentMethod === 'COD' ? 'cod' : 'pending';
      let razorpayOrderId: string | undefined;
      let razorpayPaymentId: string | undefined;

      if (paymentChannel === 'Wallet') {
        if (!onSpendWallet || !onSpendWallet(total, `Order (${items.length} items)`)) {
          onToast(`Insufficient BV Wallet balance (${formatINR(walletBalance)}). Add money in Wallet first.`);
          setSubmitting(false);
          return;
        }
        paymentStatus = 'paid';
      } else if (paymentMethod !== 'COD') {
        if (razorpayConfig.configured) {
          const rzpResult = await openRazorpayCheckout({
            amountInr: total,
            customerName: customerName.trim(),
            customerEmail: user.email || undefined,
            customerPhone: phone.trim(),
            receipt: `bv_${Date.now()}`,
          });
          paymentStatus = 'paid';
          razorpayOrderId = rzpResult.razorpayOrderId;
          razorpayPaymentId = rzpResult.razorpayPaymentId;
        } else {
          onToast(
            'Razorpay keys not configured yet — order placed as Pay on Delivery / Manual UPI pending.'
          );
          paymentStatus = 'pending';
        }
      }

      const fullAddressText = formatFullAddressLine({ addressLine: address, landmark });
      if (saveToBook) {
        const nextList = upsertSavedAddress(
          {
            type: addressType,
            fullName: customerName.trim(),
            phone: phone.trim(),
            addressLine: address.trim(),
            landmark: landmark.trim(),
            pincode: pincode.trim(),
            city: city.trim(),
            district: pinResult?.district || city.trim(),
            state: stateName.trim() || pinResult?.state || 'India',
            isDefault: savedAddresses.length === 0,
            deliveryAvailable: pinResult?.serviceable ?? true,
            estimatedDate: pinResult?.estimatedDate,
            codAvailable: pinResult?.codAvailable ?? true,
          },
          user.uid
        );
        setSavedAddresses(nextList);
        void savePrivateInfo(user.uid, {
          email: user.email || '',
          phone: phone.trim(),
          address: fullAddressText,
          city: city.trim(),
          pincode: pincode.trim(),
        }).catch(() => undefined);
      }

      const order = await placeOrder({
        customerId: user.uid,
        customerName: customerName.trim(),
        shippingPhone: phone.trim(),
        shippingAddress: fullAddressText,
        shippingCity: city.trim(),
        pincode: pincode.trim(),
        paymentMethod,
        paymentStatus,
        razorpayOrderId,
        razorpayPaymentId,
        subtotal,
        discount,
        shippingFee,
        total,
        couponCode: appliedCoupon?.code || '',
        items: items.map((i) => ({
          productId: i.productId,
          title: i.title,
          price: i.price,
          mrp: i.mrp,
          quantity: i.quantity,
          image: i.image,
          sellerId: i.sellerId,
          sellerName: i.sellerName || 'BV Shop Official',
          shadeOrSize: i.shadeOrSize || '',
        })),
      });
      setPlacedOrder(order);
      addSlotBookingFromCheckout({
        customerName: customerName.trim(),
        phone: phone.trim(),
        date: deliveryDate,
        slot: deliverySlot,
        note: `${deliverySpeed} · Order #${order.orderNumber}`,
      });
      onOrderPlaced(order);
      setStep('success');
      setAppliedCoupon(null);
      setCouponInput('');
    } catch (err) {
      onToast(
        err instanceof Error && err.message
          ? err.message
          : 'Order could not be placed. Check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const closeDrawer = () => {
    if (step === 'success') setStep('bag');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]" onClick={closeDrawer}>
      <aside
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#EFDCE4] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#D41B5B]" />
            <h2 className="font-display text-xl font-semibold text-[#2B2B2B]">
              {step === 'bag' ? `Your Bag (${items.reduce((s, i) => s + i.quantity, 0)})` : step === 'checkout' ? 'Checkout' : 'Order Confirmed'}
            </h2>
          </div>
          <button
            onClick={closeDrawer}
            aria-label="Close shopping bag"
            className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#66585E] hover:bg-[#FFF0F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="bv-scroll flex-1 overflow-y-auto px-6 py-5">
          {step === 'success' && placedOrder ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h3 className="mt-4 font-display text-2xl font-semibold text-[#2B2B2B]">
                Order #{placedOrder.orderNumber} Confirmed
              </h3>
              <p className="mt-2 text-sm text-[#66585E]">
                Preparing your shipment to {placedOrder.shippingCity}. Track updates anytime under your Account tab.
              </p>
              <div className="mt-6 border border-[#EFDCE4] bg-[#FFFAFC] p-4 text-left text-sm">
                <div className="flex justify-between py-1">
                  <span className="text-[#66585E]">Payment Method</span>
                  <span className="font-medium text-[#2B2B2B]">
                    {placedOrder.paymentMethod}
                    <span className="ml-1 text-[11px] font-normal text-[#66585E]">
                      ({paymentChannel === 'NetBanking' ? selectedBank : paymentChannel === 'PhonePe/GPay' ? selectedUpiApp : paymentChannel === 'Wallet' ? selectedWalletApp : paymentChannel === 'Card' ? selectedCardNet : paymentChannel === 'Cardless EMI' ? `${emiTenure}m No-Cost EMI` : paymentChannel})
                    </span>{' '}
                    {placedOrder.paymentStatus === 'paid' && (
                      <span className="ml-1 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Paid {placedOrder.razorpayPaymentId ? 'via Razorpay' : 'Verified'}
                      </span>
                    )}
                  </span>
                </div>
                {placedOrder.razorpayPaymentId && (
                  <div className="flex justify-between py-1 text-xs">
                    <span className="text-[#66585E]">Payment ID</span>
                    <span className="font-mono font-semibold text-[#2B2B2B]">
                      {placedOrder.razorpayPaymentId}
                    </span>
                  </div>
                )}
                <div className="flex justify-between py-1">
                  <span className="text-[#66585E]">Total Paid / Payable</span>
                  <span className="font-mono font-semibold text-[#2B2B2B] tabular-nums">
                    {formatINR(placedOrder.total)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="mt-6 w-full cursor-pointer bg-[#D41B5B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B8164E]"
              >
                Continue Shopping
              </button>
            </div>
          ) : step === 'bag' ? (
            items.length === 0 ? (
              <div className="py-16 text-center">
                <ShoppingBag className="mx-auto h-10 w-10 text-[#C9A8B7]" />
                <p className="mt-4 font-display text-xl text-[#2B2B2B]">Your bag is empty</p>
                <p className="mt-1.5 text-sm text-[#66585E]">
                  Explore serums, matte lipsticks, and argan hair care to begin your routine.
                </p>
                <button
                  onClick={closeDrawer}
                  className="mt-6 cursor-pointer bg-[#2B2B2B] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#D41B5B]"
                >
                  Browse Collection
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="rounded-xl bg-[#FFF0F6] px-3.5 py-2.5 text-xs text-[#732342]">
                  {subtotal < freeThreshold ? (
                    <p>
                      Add <span className="font-mono font-semibold tabular-nums">{formatINR(freeThreshold - subtotal)}</span> more for FREE delivery.
                    </p>
                  ) : (
                    <p className="font-semibold text-emerald-700">🎉 Free Delivery unlocked on this order!</p>
                  )}
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D41B5B] to-emerald-500 transition-all"
                      style={{ width: `${freeProgressPct}%` }}
                    />
                  </div>
                </div>

                <div className="divide-y divide-[#EFDCE4]">
                  {items.map((item) => (
                    <div key={item.productId} className="flex gap-4 py-4">
                      <SafeImage
                        src={item.image}
                        alt={item.title}
                        fallbackLabel={item.title}
                        className="h-20 w-20 shrink-0 border border-[#F2E0E8] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#2B2B2B]">{item.title}</p>
                        <p className="mt-0.5 text-xs text-[#66585E]">
                          {item.shadeOrSize || item.sellerName || 'BV Shop'}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="flex items-center border border-[#E2CCD5]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, -1)}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center hover:bg-[#FFF0F6]"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, 1)}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center hover:bg-[#FFF0F6]"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-semibold text-[#2B2B2B] tabular-nums">
                              {formatINR(item.price * item.quantity)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleMoveToSaved(item)}
                              title="Save for later"
                              className="cursor-pointer text-[#8B7B82] hover:text-[#D41B5B]"
                              aria-label="Save for later"
                            >
                              <Bookmark className="h-4 w-4" />
                            </button>
                            {onChatSeller && (
                              <button
                                type="button"
                                onClick={() =>
                                  onChatSeller(
                                    item.sellerId || 'bv_official_store',
                                    item.sellerName || 'BV Shop Official',
                                    item.title,
                                    item.productId
                                  )
                                }
                                className="inline-flex cursor-pointer items-center gap-0.5 rounded-full bg-[#F3E8FF] px-2 py-0.5 text-[10px] font-bold text-[#6D28D9] hover:bg-[#E9D5FF]"
                                title={`Chat directly with ${item.sellerName || 'Seller'}`}
                              >
                                <MessageCircle className="h-3 w-3" />
                                Seller Chat
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.productId)}
                              className="cursor-pointer text-[#8B7B82] hover:text-red-600"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pincode & Delivery Date preview */}
                <div className="border-t border-[#EFDCE4] pt-4">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#66585E]">
                    <MapPin className="h-3.5 w-3.5 text-[#D41B5B]" />
                    <span>{t('deliveryTo')}</span>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="847211"
                      className="flex-1 border border-[#E2CCD5] px-3 py-2 font-mono text-sm tracking-wider outline-none focus:border-[#D41B5B]"
                    />
                    <button
                      type="button"
                      disabled={pinLoading}
                      onClick={() => void handleCheckPincode()}
                      className="cursor-pointer border border-[#2B2B2B] px-4 py-2 text-xs font-semibold text-[#2B2B2B] hover:bg-[#2B2B2B] hover:text-white disabled:opacity-60"
                    >
                      {pinLoading ? '...' : t('check')}
                    </button>
                  </div>
                  {pinResult && (
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                      <Truck className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {t('deliveryBy')} {pinResult.estimatedDate} · {pinResult.city}, {pinResult.state}
                      </span>
                    </p>
                  )}
                </div>

                {/* Coupon */}
                <div className="border-t border-[#EFDCE4] pt-4">
                  <label className="text-xs font-medium text-[#66585E]">{t('applyCoupon')}</label>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Try BITTU100 or GLOW20"
                      className="flex-1 border border-[#E2CCD5] px-3 py-2 text-sm uppercase outline-none focus:border-[#D41B5B]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="cursor-pointer border border-[#2B2B2B] px-4 py-2 text-xs font-semibold text-[#2B2B2B] hover:bg-[#2B2B2B] hover:text-white"
                    >
                      {t('apply')}
                    </button>
                  </div>
                  {/* Quick-tap coupon chips */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {coupons.filter((c) => c.active).slice(0, 4).map((cpn) => (
                      <button
                        key={cpn.id}
                        type="button"
                        onClick={() => applyCouponByCode(cpn.code)}
                        className="cursor-pointer rounded-full border border-dashed border-[#D41B5B] bg-[#FFF5F9] px-2.5 py-1 font-mono text-[10px] font-bold text-[#D41B5B] hover:bg-[#FFD6E8]"
                      >
                        {cpn.code} · {getCouponBadgeText(cpn)}
                      </button>
                    ))}
                  </div>
                  {appliedCoupon && (
                    <div className="mt-2 flex items-center justify-between text-xs text-emerald-700">
                      <span>
                        Applied {appliedCoupon.code} · {getCouponBadgeText(appliedCoupon)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAppliedCoupon(null)}
                        className="cursor-pointer underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                {/* Gift Wrap & Share Cart (Features 90, 99, 100) */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFDCE4] pt-4">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#2B2B2B]">
                    <input
                      type="checkbox"
                      checked={giftWrap}
                      onChange={(e) => setGiftWrap(e.target.checked)}
                      className="accent-[#D41B5B]"
                    />
                    <Gift className="h-3.5 w-3.5 text-[#D41B5B]" />
                    Gift Wrap (+₹29)
                  </label>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `My BV Shop Cart (${items.length} items, ${formatINR(total)}): ${items
                        .map((i) => `${i.title} x${i.quantity}`)
                        .join(', ')}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <Share2 className="h-3 w-3" />
                    Share Cart
                  </a>
                </div>

                {/* Save For Later list */}
                {savedForLater.length > 0 && (
                  <div className="border-t border-[#EFDCE4] pt-4">
                    <p className="text-xs font-bold text-[#66585E]">Saved For Later ({savedForLater.length})</p>
                    <div className="mt-2 space-y-2">
                      {savedForLater.map((sv) => (
                        <div key={sv.productId} className="flex items-center justify-between gap-2 rounded-xl border border-[#EFDCE4] bg-[#FFFAFC] p-2 text-xs">
                          <span className="truncate font-medium text-[#2B2B2B]">{sv.title}</span>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="font-mono font-semibold">{formatINR(sv.price)}</span>
                            <button
                              type="button"
                              onClick={() => handleRestoreFromSaved(sv)}
                              className="cursor-pointer rounded-full bg-[#D41B5B] px-2.5 py-0.5 text-[10px] font-bold text-white"
                            >
                              Move to Bag
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          ) : (
            <form id="bv-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              <button
                type="button"
                onClick={() => setStep('bag')}
                className="cursor-pointer text-xs font-medium text-[#D41B5B] underline"
              >
                ← Back to Bag
              </button>
              {/* Saved Address Quick Picker */}
              {savedAddresses.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#7A6A70]">
                    {lang === 'hi' ? 'सेव किए गए पते चुनें' : 'Choose Saved Address'}
                  </p>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => applySavedAddress(addr)}
                        className={`shrink-0 cursor-pointer rounded-xl border px-3 py-2 text-left text-[11px] transition-colors ${
                          pincode === addr.pincode && address === addr.addressLine
                            ? 'border-[#D41B5B] bg-[#FFF0F6]'
                            : 'border-[#E2CCD5] bg-white hover:border-[#D41B5B]'
                        }`}
                      >
                        <span className="font-bold text-[#2B2B2B]">
                          {addr.type} {addr.isDefault ? '★' : ''}
                        </span>
                        <span className="block max-w-[140px] truncate text-[#66585E]">
                          {addr.city}, {addr.pincode}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Home / Office / Other Address Type */}
              <div>
                <label className="block text-xs font-medium text-[#66585E]">
                  {lang === 'hi' ? 'पते का प्रकार' : 'Address Type'}
                </label>
                <div className="mt-1.5 flex gap-2">
                  {(['Home', 'Office', 'Other'] as AddressType[]).map((type) => {
                    const Icon = type === 'Home' ? Home : type === 'Office' ? Briefcase : MapPin;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setAddressType(type)}
                        className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border py-1.5 text-[11px] font-semibold ${
                          addressType === type
                            ? 'border-[#D41B5B] bg-[#D41B5B] text-white'
                            : 'border-[#E2CCD5] text-[#5E4F55]'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{type}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66585E]">Full Name</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  maxLength={120}
                  className="mt-1 w-full border border-[#E2CCD5] px-3 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#66585E]">Phone Number</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={20}
                  placeholder="+91 82949 03200"
                  className="mt-1 w-full border border-[#E2CCD5] px-3 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#66585E]">PIN Code (auto-fills City &amp; State)</label>
                <div className="mt-1 flex gap-2">
                  <input
                    required
                    inputMode="numeric"
                    value={pincode}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setPincode(clean);
                      if (clean.length === 6) void handleCheckPincode(clean);
                    }}
                    maxLength={6}
                    placeholder="845418"
                    className="flex-1 border border-[#E2CCD5] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#D41B5B]"
                  />
                  <button
                    type="button"
                    disabled={pinLoading || pincode.length !== 6}
                    onClick={() => void handleCheckPincode()}
                    className="cursor-pointer bg-[#2B2B2B] px-3.5 text-xs font-semibold text-white hover:bg-[#D41B5B] disabled:opacity-50"
                  >
                    {pinLoading ? '...' : t('check')}
                  </button>
                </div>
              </div>
              {pinResult && (
                <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Truck className="h-3.5 w-3.5" />
                    Delivery Available · {t('deliveryBy')} {pinResult.estimatedDate}
                  </span>
                  <span>
                    {pinResult.city}, {pinResult.state}
                  </span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#66585E]">City</label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    maxLength={80}
                    className="mt-1 w-full border border-[#E2CCD5] px-3 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#66585E]">State</label>
                  <input
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    maxLength={80}
                    placeholder="Bihar"
                    className="mt-1 w-full border border-[#E2CCD5] px-3 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#66585E]">Delivery Address</label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  maxLength={300}
                  placeholder="House / Flat, Village / Street"
                  className="mt-1 w-full border border-[#E2CCD5] px-3 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#66585E]">
                  {lang === 'hi' ? 'लैंडमार्क (वैकल्पिक)' : 'Landmark (Optional)'}
                </label>
                <input
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  maxLength={140}
                  placeholder="Near temple, school, main chowk"
                  className="mt-1 w-full border border-[#E2CCD5] px-3 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5E4F55]">
                <input
                  type="checkbox"
                  checked={saveToBook}
                  onChange={(e) => setSaveToBook(e.target.checked)}
                  className="accent-[#D41B5B]"
                />
                <span>
                  {lang === 'hi' ? 'इस पते को Address Book में सेव करें' : 'Save this address to my Address Book'}
                </span>
              </label>
              {/* Delivery Speed & Time Slot Picker (Features 124, 361-380) */}
              <div className="space-y-2 rounded-xl border border-[#EFDCE4] bg-[#FFFAFC] p-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#7A6A70]">
                  Delivery Mode & Time Slot
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Express', 'Same Day Motihari', 'Next Day', 'Shop Pickup Parewa'] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setDeliverySpeed(sp)}
                      className={`cursor-pointer rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
                        deliverySpeed === sp
                          ? 'border-[#D41B5B] bg-[#D41B5B] text-white'
                          : 'border-[#E2CCD5] bg-white text-[#52454B]'
                      }`}
                    >
                      {sp}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label className="text-[10px] font-bold uppercase tracking-wide text-[#7A6A70]">
                    Delivery Date:
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="rounded-lg border border-[#E2CCD5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2B2B2B] outline-none focus:border-[#D41B5B]"
                  />
                </div>
                <div className="flex gap-1.5 pt-1">
                  {(['Morning 7-11 AM', 'Afternoon 12-4 PM', 'Evening 4-8 PM'] as const).map((sl) => (
                    <button
                      key={sl}
                      type="button"
                      onClick={() => setDeliverySlot(sl)}
                      className={`flex-1 cursor-pointer rounded-lg border px-1.5 py-1 text-[10px] font-semibold ${
                        deliverySlot === sl
                          ? 'border-[#2B2B2B] bg-[#2B2B2B] text-white'
                          : 'border-[#E2CCD5] bg-white text-[#52454B]'
                      }`}
                    >
                      {sl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#66585E]">Payment Method</label>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { id: 'COD', label: 'COD', method: 'COD' },
                      { id: 'QR on Delivery', label: 'QR on Delivery', method: 'COD' },
                      { id: 'UPI', label: 'UPI (82949...)', method: 'UPI' },
                      { id: 'PhonePe/GPay', label: 'PhonePe/GPay', method: 'UPI' },
                      { id: 'Card', label: 'Card / No-Cost', method: 'Card' },
                      { id: 'NetBanking', label: 'Net Banking', method: 'Card' },
                      { id: 'Wallet', label: `Wallet ${formatINR(walletBalance)}`, method: 'UPI' },
                      { id: 'Pay Later', label: 'BV Pay Later', method: 'COD' },
                      { id: 'Cardless EMI', label: 'Cardless EMI', method: 'Card' },
                      { id: 'Gift Card', label: 'Gift Card', method: 'UPI' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPaymentChannel(opt.id);
                        setPaymentMethod(opt.method);
                      }}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border px-1.5 py-2 text-[11px] font-semibold transition-colors ${
                        paymentChannel === opt.id
                          ? 'border-[#D41B5B] bg-[#FFF0F6] text-[#D41B5B]'
                          : 'border-[#E2CCD5] text-[#2B2B2B] hover:border-[#D41B5B]'
                      }`}
                    >
                      {opt.id === 'Wallet' && <Wallet className="h-3 w-3 shrink-0" />}
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>
                {/* Contextual Payment Gateway Details Panel */}
                {(paymentChannel === 'UPI' || paymentChannel === 'PhonePe/GPay') && (
                  <div className="mt-2.5 space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 text-[11px] text-[#2B2B2B]">
                    <p className="font-bold text-indigo-900">ALL UPI Apps (10 Gateways) — Pay to Official ID</p>
                    <div className="flex flex-wrap gap-1.5">
                      {['BV UPI', 'PhonePe', 'Google Pay', 'Paytm', 'BHIM', 'Amazon Pay UPI', 'CRED UPI', 'WhatsApp Pay', 'Super.money', 'FamPay'].map((app) => (
                        <button
                          key={app}
                          type="button"
                          onClick={() => setSelectedUpiApp(app)}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                            selectedUpiApp === app
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-indigo-200 bg-white text-indigo-900'
                          }`}
                        >
                          {app}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5">
                      <span className="font-mono font-bold text-indigo-900">8294903200@sbi</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText('8294903200@sbi');
                            onToast('UPI ID copied: 8294903200@sbi');
                          }}
                          className="cursor-pointer rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800 hover:bg-indigo-200"
                        >
                          Copy ID
                        </button>
                        <a
                          href={`upi://pay?pa=8294903200@sbi&pn=BV%20Shop&am=${Math.max(1, total)}&cu=INR&tn=BVShopOrder`}
                          className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-indigo-700"
                        >
                          Open {selectedUpiApp}
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {paymentChannel === 'Card' && (
                  <div className="mt-2.5 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <p className="font-bold text-slate-900">ALL Cards Gateway (Debit &amp; Credit)</p>
                      <div className="flex gap-1">
                        {(['Debit Card', 'Credit Card'] as const).map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setCardKind(k)}
                            className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold ${
                              cardKind === k ? 'bg-[#D41B5B] text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
                            }`}
                          >
                            {k}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {['Visa', 'Mastercard', 'RuPay', 'American Express', 'Diners Club', 'Maestro'].map((net) => (
                        <button
                          key={net}
                          type="button"
                          onClick={() => setSelectedCardNet(net)}
                          className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            selectedCardNet === net ? 'bg-[#2B2B2B] text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'
                          }`}
                        >
                          {net}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-600">
                      Selected: <strong>{selectedCardNet} {cardKind}</strong>. Card number/CVV is entered securely only inside Razorpay checkout after order confirmation.
                    </p>
                  </div>
                )}

                {paymentChannel === 'NetBanking' && (
                  <div className="mt-2.5 space-y-2 rounded-xl border border-sky-200 bg-sky-50/60 p-3 text-[11px]">
                    <label className="block font-bold text-sky-900">ALL Indian Banks — Net Banking (20 Banks)</label>
                    <input
                      value={bankSearch}
                      onChange={(e) => setBankSearch(e.target.value)}
                      placeholder="Search bank (e.g. SBI, HDFC, PNB, Canara)..."
                      className="w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] outline-none"
                    />
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      {[
                        'State Bank of India (SBI)',
                        'HDFC Bank',
                        'ICICI Bank',
                        'Axis Bank',
                        'Kotak Mahindra Bank',
                        'Punjab National Bank (PNB)',
                        'Bank of Baroda (BoB)',
                        'Canara Bank',
                        'Union Bank of India',
                        'IndusInd Bank',
                        'IDFC FIRST Bank',
                        'Yes Bank',
                        'Bank of India (BOI)',
                        'Central Bank of India',
                        'Indian Bank',
                        'Federal Bank',
                        'IDBI Bank',
                        'RBL Bank',
                        'UCO Bank',
                        'South Indian Bank',
                      ]
                        .filter((b) => !bankSearch.trim() || b.toLowerCase().includes(bankSearch.trim().toLowerCase()))
                        .map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                    </select>
                  </div>
                )}

                {paymentChannel === 'Wallet' && (
                  <div className="mt-2.5 space-y-1.5 rounded-xl border border-purple-200 bg-purple-50/60 p-3 text-[11px]">
                    <p className="font-bold text-purple-900">ALL Wallets Gateway (6 Wallets)</p>
                    <div className="flex flex-wrap gap-1.5">
                      {['BV Wallet', 'Paytm Wallet', 'Amazon Pay', 'PhonePe Wallet', 'Mobikwik', 'Freecharge'].map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setSelectedWalletApp(w)}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                            selectedWalletApp === w
                              ? 'border-purple-600 bg-purple-600 text-white'
                              : 'border-purple-200 bg-white text-purple-900'
                          }`}
                        >
                          {w} {w === 'BV Wallet' ? `(${formatINR(walletBalance)})` : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {paymentChannel === 'Cardless EMI' && (
                  <div className="mt-2.5 space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-[11px]">
                    <p className="font-bold text-emerald-900">EMI / No-Cost EMI Tenure Calculator</p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {([3, 6, 9, 12] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setEmiTenure(m)}
                          className={`cursor-pointer rounded-lg border px-1.5 py-1.5 text-center text-[10px] font-bold ${
                            emiTenure === m
                              ? 'border-emerald-700 bg-emerald-700 text-white'
                              : 'border-emerald-200 bg-white text-emerald-900'
                          }`}
                        >
                          {m}m
                          <span className="block font-mono font-normal">
                            {formatINR(Math.ceil(total / m))}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {paymentChannel === 'Gift Card' && (
                  <div className="mt-2.5 space-y-1.5 rounded-xl border border-pink-200 bg-pink-50/60 p-3 text-[11px]">
                    <p className="font-bold text-pink-900">Redeem BV Shop Gift Card</p>
                    <div className="flex gap-1.5">
                      <input
                        value={giftCardCode}
                        onChange={(e) => setGiftCardCode(e.target.value.toUpperCase())}
                        placeholder="Enter gift code (e.g. BVGIFT250)"
                        className="flex-1 rounded-lg border border-pink-200 bg-white px-2.5 py-1 font-mono text-xs uppercase outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!giftCardCode.trim()) {
                            onToast('Enter a gift card code first.');
                            return;
                          }
                          setGiftCardApplied(true);
                          onToast(`Gift card ${giftCardCode.trim()} attached to order checkout.`);
                        }}
                        className="cursor-pointer rounded-lg bg-[#D41B5B] px-3 py-1 text-[10px] font-bold text-white"
                      >
                        {giftCardApplied ? 'Applied ✓' : 'Apply'}
                      </button>
                    </div>
                  </div>
                )}

                {paymentChannel === 'QR on Delivery' && (
                  <div className="mt-2.5 rounded-xl border border-teal-200 bg-teal-50/60 p-3 text-[11px] text-teal-900">
                    <p className="font-bold">QR-Code Pay on Delivery (POD)</p>
                    <p className="mt-0.5 text-[10px]">
                      Pay safely after opening &amp; checking your order at doorstep by scanning the delivery executive&apos;s UPI QR or paying directly to <strong className="font-mono">8294903200@sbi</strong>.
                    </p>
                  </div>
                )}

                {paymentChannel === 'Pay Later' && (
                  <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900">
                    <p className="font-bold">BV Pay Later — Shop Now, Pay Next Month</p>
                    <p className="mt-0.5 text-[10px]">0% convenience fee if cleared before the 5th of next month. Order is confirmed with Pay on Delivery settlement.</p>
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap gap-3 text-[11px]">
                  <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-amber-800">
                    <input type="checkbox" checked={useSuperCoins} onChange={(e) => setUseSuperCoins(e.target.checked)} className="accent-amber-600" />
                    Redeem SuperCoins (up to ₹50)
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-indigo-800">
                    <input type="checkbox" checked={biometricPayConfirm} onChange={(e) => setBiometricPayConfirm(e.target.checked)} className="accent-indigo-600" />
                    Biometric Fast-Pay
                  </label>
                </div>
                {total >= 499 && (
                  <p className="mt-2 text-[11px] font-medium text-[#66585E]">
                    EMI: <strong>{emiTenure} × {formatINR(Math.ceil(total / emiTenure))}/mo</strong> ({emiTenure <= 6 ? 'No-Cost' : 'Low-Cost'}) available.
                  </p>
                )}
                {bankOfferDiscount > 0 && (
                  <p className="mt-1 text-[11px] font-bold text-emerald-700">
                    ✓ Bank Offer auto-applied: −{formatINR(bankOfferDiscount)} (10% instant discount on ₹999+)
                  </p>
                )}
                {paymentMethod !== 'COD' && paymentChannel !== 'Wallet' && (
                  <div
                    className={`mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] ${
                      razorpayConfig.configured
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      {razorpayConfig.configured
                        ? `Razorpay ${razorpayConfig.mode === 'live' ? 'Live' : 'Test'} Gateway active — server-verified UPI, Card, NetBanking & Wallets.`
                        : 'Razorpay Gateway ready — add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in Settings → Secrets for instant live capture. Until then, UPI ID (8294903200@sbi) & COD work directly.'}
                    </span>
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {step !== 'success' && items.length > 0 && (
          <div className="border-t border-[#EFDCE4] bg-[#FFFAFC] px-6 py-5">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#66585E]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="font-mono tabular-nums">−{formatINR(discount)}</span>
                </div>
              )}
              {giftWrapFee > 0 && (
                <div className="flex justify-between text-[#66585E]">
                  <span>Gift Wrap</span>
                  <span className="font-mono tabular-nums">+{formatINR(giftWrapFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#66585E]">
                <span>Shipping</span>
                <span className="font-mono tabular-nums">
                  {shippingFee === 0 ? 'Free' : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#EFDCE4] pt-2.5 text-base font-semibold text-[#2B2B2B]">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatINR(total)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    onRequireAuth();
                    return;
                  }
                  setStep('checkout');
                }}
                className="mt-4 w-full cursor-pointer bg-[#D41B5B] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B8164E]"
              >
                {user ? 'Proceed to Checkout' : 'Sign In to Checkout'}
              </button>
            ) : (
              <button
                type="submit"
                form="bv-checkout-form"
                disabled={submitting}
                className="mt-4 w-full cursor-pointer bg-[#D41B5B] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B8164E] disabled:opacity-60"
              >
                {submitting
                  ? paymentMethod !== 'COD' && razorpayConfig.configured
                    ? 'Opening Razorpay...'
                    : 'Placing Order...'
                  : paymentMethod !== 'COD' && razorpayConfig.configured
                  ? `Pay with Razorpay · ${formatINR(total)}`
                  : `Confirm Order · ${formatINR(total)}`}
              </button>
            )}
            <a
              href={`https://wa.me/918294903200?text=${encodeURIComponent(
                `Hello BV Shop! I want to order:\n${items
                  .map((i) => `- ${i.title} x${i.quantity} (${formatINR(i.price * i.quantity)})`)
                  .join('\n')}\nTotal: ${formatINR(total)}\nPayment: ${paymentChannel}${customerName ? `\nName: ${customerName}` : ''}${pincode ? `\nPIN: ${pincode}` : ''}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 flex w-full items-center justify-center gap-1.5 border border-emerald-600 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Order on WhatsApp (+91 8294903200)
            </a>
          </div>
        )}
      </aside>
    </div>
  );
}
