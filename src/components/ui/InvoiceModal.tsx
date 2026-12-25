import { Printer, X } from 'lucide-react';
import { formatDateShort, formatINR } from '../../lib/firestoreService';
import { ORIGINAL_ASSETS } from '../../lib/originalAssets';
import type { Order } from '../../lib/types';

interface InvoiceModalProps {
  order: Order | null;
  mode?: 'invoice' | 'slip';
  onClose: () => void;
}

export function InvoiceModal({ order, mode = 'invoice', onClose }: InvoiceModalProps) {
  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="bv-scroll max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between border-b border-[#EFDCE4] pb-4 print:hidden">
          <p className="text-sm font-semibold text-[#2B2B2B]">
            {mode === 'slip' ? 'Packing & Shipping Slip' : 'Tax Invoice'} · #{order.orderNumber}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-1.5 bg-[#D41B5B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B8164E]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
            <button
              onClick={onClose}
              className="cursor-pointer p-1.5 text-[#66585E] hover:bg-[#FFF0F6]"
              aria-label="Close invoice"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-6 text-sm text-[#2B2B2B]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={ORIGINAL_ASSETS.iconPink}
                alt="BV Shop"
                className="h-12 w-12 rounded-xl object-cover"
              />
              <div>
                <p className="font-display text-2xl font-bold text-[#D41B5B]">BV Shop</p>
                <p className="text-xs text-[#66585E]">Skin · Hair · Beauty · Fragrance</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-base font-bold">#{order.orderNumber}</p>
              <p className="text-xs text-[#66585E]">Date: {formatDateShort(order.createdAt)}</p>
              <p className="mt-1 text-xs font-semibold uppercase text-[#D41B5B]">{order.status}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-y border-[#EFDCE4] py-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#66585E]">
                Deliver To
              </p>
              <p className="mt-1 font-semibold">{order.customerName}</p>
              <p className="text-xs text-[#52454B]">{order.shippingAddress}</p>
              <p className="text-xs text-[#52454B]">
                {order.shippingCity} — {order.pincode}
              </p>
              <p className="mt-1 font-mono text-xs">{order.shippingPhone}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#66585E]">
                Payment Details
              </p>
              <p className="mt-1 font-semibold">{order.paymentMethod}</p>
              {order.couponCode && (
                <p className="text-xs text-emerald-700">Promo applied: {order.couponCode}</p>
              )}
              <p className="mt-1 text-xs text-[#66585E]">
                {mode === 'slip' ? 'Verify fragile seal before dispatch' : 'Includes applicable GST'}
              </p>
            </div>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#EFDCE4] bg-[#FFF7FA] text-[#66585E]">
              <tr>
                <th className="px-3 py-2">Item</th>
                <th className="px-3 py-2 text-center">Qty</th>
                <th className="px-3 py-2 text-right">Unit</th>
                <th className="px-3 py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2E0E8]">
              {order.items.map((item) => (
                <tr key={item.productId}>
                  <td className="px-3 py-2.5 font-medium">
                    {item.title}
                    {item.shadeOrSize && (
                      <span className="ml-1 text-[#66585E]">({item.shadeOrSize})</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {formatINR(item.price)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums">
                    {formatINR(item.price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto w-full max-w-xs space-y-1.5 text-xs">
            <div className="flex justify-between text-[#66585E]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-mono tabular-nums">−{formatINR(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#66585E]">
              <span>Shipping</span>
              <span className="font-mono tabular-nums">
                {order.shippingFee === 0 ? 'Free' : formatINR(order.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#EFDCE4] pt-2 text-sm font-bold text-[#2B2B2B]">
              <span>Grand Total</span>
              <span className="font-mono tabular-nums">{formatINR(order.total)}</span>
            </div>
          </div>

          <p className="border-t border-[#F2E0E8] pt-3 text-center text-[11px] text-[#66585E]">
            Thank you for shopping with BV Shop — Your Beauty, Delivered.
          </p>
        </div>
      </div>
    </div>
  );
}
