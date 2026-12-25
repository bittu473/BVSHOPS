import { useEffect, useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { formatINR, placeOrder } from '../../lib/firestoreService';
import type { CartItem, Coupon, Order, PaymentMethod, StoreSettings } from '../../lib/types';
import { SafeImage } from '../ui/SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  coupons: Coupon[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onOrderPlaced: (order: Order) => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

export function CartDrawer({
  open,
  items,
  coupons,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderPlaced,
  onRequireAuth,
  onToast,
}: CartDrawerProps) {
  const { user, profile, privateInfo } = useAuth();
  const [step, setStep] = useState<'bag' | 'checkout' | 'success'>('bag');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (open && step === 'success') {
      return;
    }
    if (profile?.displayName && !customerName) setCustomerName(profile.displayName);
    if (privateInfo?.phone && !phone) setPhone(privateInfo.phone);
    if (privateInfo?.address && !address) setAddress(privateInfo.address);
    if (privateInfo?.city && !city) setCity(privateInfo.city);
    if (privateInfo?.pincode && !pincode) setPincode(privateInfo.pincode);
  }, [open, profile, privateInfo, customerName, phone, address, city, pincode, step]);

  if (!open) return null;

  const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const discount =
    appliedCoupon && subtotal >= appliedCoupon.minOrder
      ? Math.round((subtotal * appliedCoupon.discountPercent) / 100)
      : 0;
  const freeThreshold = settings.freeShippingThreshold ?? 499;
  const shippingFee = subtotal === 0 || subtotal >= freeThreshold ? 0 : 49;
  const total = Math.max(0, subtotal - discount + shippingFee);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const match = coupons.find((c) => c.active && c.code.toUpperCase() === code);
    if (!match) {
      onToast('Coupon code not found or inactive.');
      return;
    }
    if (subtotal < match.minOrder) {
      onToast(`Add ${formatINR(match.minOrder - subtotal)} more to use ${match.code}.`);
      return;
    }
    setAppliedCoupon(match);
    onToast(`Applied ${match.code} (${match.discountPercent}% off).`);
  };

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
      const order = await placeOrder({
        customerId: user.uid,
        customerName: customerName.trim(),
        shippingPhone: phone.trim(),
        shippingAddress: address.trim(),
        shippingCity: city.trim(),
        pincode: pincode.trim(),
        paymentMethod,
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
      onOrderPlaced(order);
      setStep('success');
      setAppliedCoupon(null);
      setCouponInput('');
    } catch {
      onToast('Order could not be placed. Check your connection and try again.');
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
                  <span className="font-medium text-[#2B2B2B]">{placedOrder.paymentMethod}</span>
                </div>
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
                {subtotal < freeThreshold && (
                  <p className="bg-[#FFF0F6] px-3.5 py-2.5 text-xs text-[#732342]">
                    Add <span className="font-mono font-semibold tabular-nums">{formatINR(freeThreshold - subtotal)}</span> more for free delivery.
                  </p>
                )}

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

                {/* Coupon */}
                <div className="border-t border-[#EFDCE4] pt-4">
                  <label className="text-xs font-medium text-[#66585E]">Apply Promo Code</label>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Try GLOW20 or BEAUTY10"
                      className="flex-1 border border-[#E2CCD5] px-3 py-2 text-sm uppercase outline-none focus:border-[#D41B5B]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="cursor-pointer border border-[#2B2B2B] px-4 py-2 text-xs font-semibold text-[#2B2B2B] hover:bg-[#2B2B2B] hover:text-white"
                    >
                      Apply
                    </button>
                  </div>
                  {appliedCoupon && (
                    <div className="mt-2 flex items-center justify-between text-xs text-emerald-700">
                      <span>
                        Applied {appliedCoupon.code} · {appliedCoupon.discountPercent}% off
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
                  placeholder="+91 98765 43210"
                  className="mt-1 w-full border border-[#E2CCD5] px-3 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#66585E]">Delivery Address</label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  maxLength={300}
                  placeholder="House / Flat, Street, Landmark"
                  className="mt-1 w-full border border-[#E2CCD5] px-3 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                />
              </div>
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
                  <label className="block text-xs font-medium text-[#66585E]">PIN Code</label>
                  <input
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    maxLength={12}
                    className="mt-1 w-full border border-[#E2CCD5] px-3 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#66585E]">Payment Method</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['COD', 'UPI', 'Card'] as PaymentMethod[]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`cursor-pointer border py-2.5 text-xs font-semibold transition-colors ${
                        paymentMethod === method
                          ? 'border-[#D41B5B] bg-[#FFF0F6] text-[#D41B5B]'
                          : 'border-[#E2CCD5] text-[#2B2B2B] hover:border-[#D41B5B]'
                      }`}
                    >
                      {method === 'COD' ? 'Cash on Delivery' : method}
                    </button>
                  ))}
                </div>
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
                {submitting ? 'Placing Order...' : `Confirm Order · ${formatINR(total)}`}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
