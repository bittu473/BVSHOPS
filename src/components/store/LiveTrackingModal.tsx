import {
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Navigation,
  Package,
  RotateCcw,
  ShieldCheck,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import type { CancelReasonRecord, ReturnRequestRecord } from '../../lib/customerExtras';
import { formatDateShort, formatINR } from '../../lib/firestoreService';
import { getOrderEtaDate } from '../../lib/pincodeService';
import type { Order, OrderStatus } from '../../lib/types';

interface LiveTrackingModalProps {
  order: Order | null;
  cancelRecord?: CancelReasonRecord;
  returnRecord?: ReturnRequestRecord;
  onClose: () => void;
  onOpenInvoice: (order: Order) => void;
  onRequestCancel: (order: Order) => void;
  onRequestReturn: (order: Order) => void;
}

const STEPS: { id: OrderStatus; en: string; hi: string; hub: string }[] = [
  { id: 'pending', en: 'Order Placed', hi: 'ऑर्डर प्राप्त', hub: 'BV Shop Order Desk' },
  { id: 'confirmed', en: 'Seller Confirmed', hi: 'सेलर कन्फर्म', hub: 'Japla / Patna Hub' },
  { id: 'packed', en: 'Packed & Quality Check', hi: 'पैक हो गया', hub: 'Fulfillment Center' },
  { id: 'shipped', en: 'Out for Transit', hi: 'रास्ते में है', hub: 'Regional Sort Center' },
  { id: 'delivered', en: 'Delivered', hi: 'डिलीवर हो गया', hub: 'Destination Doorstep' },
];

export function LiveTrackingModal({
  order,
  cancelRecord,
  returnRecord,
  onClose,
  onOpenInvoice,
  onRequestCancel,
  onRequestReturn,
}: LiveTrackingModalProps) {
  const { lang } = useLanguage();

  if (!order) return null;

  const isCancelled = order.status === 'cancelled';
  const stepIndex = Math.max(
    0,
    STEPS.findIndex((s) => s.id === order.status)
  );
  const etaDate = getOrderEtaDate(order.createdAt, order.pincode);
  const progressRatio = isCancelled ? 0 : stepIndex / (STEPS.length - 1);

  // Route coordinates along the SVG path from Hub (70,155) -> Sort (260,82) -> Local (445,142) -> Customer (615,72)
  const routeStops = [
    { x: 70, y: 155, label: 'Japla Hub', sub: 'JH 822116' },
    { x: 255, y: 80, label: 'Patna Sort', sub: 'BR 800001' },
    { x: 445, y: 145, label: 'Dispatch Hub', sub: 'In Transit' },
    { x: 615, y: 74, label: order.shippingCity || 'Destination', sub: `PIN ${order.pincode || '847211'}` },
  ];

  // Interpolate courier live marker along polyline based on status
  const markerPos = (() => {
    if (isCancelled) return routeStops[0];
    const t = Math.min(1, Math.max(0, progressRatio));
    const totalSegs = routeStops.length - 1;
    const scaled = t * totalSegs;
    const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
    const localT = scaled - segIdx;
    const a = routeStops[segIdx];
    const b = routeStops[segIdx + 1];
    return {
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT,
    };
  })();

  const courierName =
    order.pincode?.startsWith('847') || order.pincode?.startsWith('800')
      ? 'BV Express · Delhivery Surface'
      : 'BV Express · BlueDart Air';
  const awbCode = `BV${order.orderNumber.replace(/\D/g, '').slice(-6) || '482910'}${
    (order.pincode || '847211').slice(-3)
  }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="bv-scroll relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#EFDCE4] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#F2DCE6] bg-white/95 px-6 py-4 backdrop-blur-md">
          <div>
            <div className="flex items-center gap-2">
              <Navigation className="h-4 w-4 text-[#D41B5B]" />
              <h2 className="font-display text-xl font-bold text-[#2B2B2B]">
                {lang === 'hi' ? 'लाइव ऑर्डर ट्रैकिंग मैप' : 'Live Order Tracking Map'}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#66585E]">
              #{order.orderNumber} · {courierName} · AWB:{' '}
              <span className="font-mono font-semibold text-[#2B2B2B]">{awbCode}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close live tracking"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#66585E] hover:bg-[#FFF0F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Top ETA + Status Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#F2DCE6] bg-[#FFFAFC] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6A70]">
                {lang === 'hi' ? 'वर्तमान स्थिति' : 'Current Status'}
              </p>
              <p
                className={`mt-1 text-sm font-bold capitalize ${
                  isCancelled
                    ? 'text-red-600'
                    : order.status === 'delivered'
                    ? 'text-emerald-700'
                    : 'text-[#D41B5B]'
                }`}
              >
                {returnRecord ? `Return: ${returnRecord.status}` : order.status}
              </p>
            </div>
            <div className="rounded-xl border border-[#F2DCE6] bg-[#FFFAFC] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6A70]">
                {order.status === 'delivered'
                  ? lang === 'hi'
                    ? 'डिलीवर हुआ'
                    : 'Delivered'
                  : lang === 'hi'
                  ? 'अनुमानित डिलीवरी'
                  : 'Estimated Delivery'}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#2B2B2B]">
                <Clock className="h-3.5 w-3.5 text-[#D41B5B]" />
                {isCancelled ? (lang === 'hi' ? 'रद्द' : 'Cancelled') : etaDate}
              </p>
            </div>
            <div className="rounded-xl border border-[#F2DCE6] bg-[#FFFAFC] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6A70]">
                {lang === 'hi' ? 'डिलीवरी पता' : 'Destination'}
              </p>
              <p className="mt-1 truncate text-sm font-bold text-[#2B2B2B]">
                {order.shippingCity}, {order.pincode}
              </p>
            </div>
          </div>

          {/* Interactive Stylized SVG Route Map */}
          <div className="relative overflow-hidden rounded-2xl border border-[#E7CED9] bg-gradient-to-br from-[#F7F9FC] via-[#FFF6FA] to-[#EEF4FF]">
            <svg
              viewBox="0 0 685 220"
              className="h-52 w-full sm:h-60"
              role="img"
              aria-label={`Live route map from Japla Hub to ${order.shippingCity} ${order.pincode}`}
            >
              {/* Soft cartographic grid */}
              <defs>
                <pattern id="bvMapGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path
                    d="M 32 0 L 0 0 0 32"
                    fill="none"
                    stroke="#E5DAE2"
                    strokeWidth="0.7"
                    opacity="0.7"
                  />
                </pattern>
                <linearGradient id="bvRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7C3AED" />
                  <stop offset="50%" stopColor="#D41B5B" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
              </defs>

              <rect width="685" height="220" fill="url(#bvMapGrid)" />

              {/* Decorative river & highway shapes */}
              <path
                d="M 0 190 Q 180 140 340 170 T 685 120"
                fill="none"
                stroke="#DBEAFE"
                strokeWidth="18"
                opacity="0.75"
              />
              <path
                d="M 20 30 Q 200 60 390 25 T 670 48"
                fill="none"
                stroke="#FDE7F1"
                strokeWidth="10"
                opacity="0.8"
              />

              {/* Full route dashed track */}
              <path
                d="M 70 155 L 255 80 L 445 145 L 615 74"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="8 8"
              />

              {/* Active completed route */}
              {!isCancelled && (
                <path
                  d="M 70 155 L 255 80 L 445 145 L 615 74"
                  fill="none"
                  stroke="url(#bvRouteGrad)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  strokeDasharray="100"
                  strokeDashoffset={Math.max(0, 100 - progressRatio * 100)}
                />
              )}

              {/* Hub Nodes */}
              {routeStops.map((stop, idx) => {
                const completed = !isCancelled && idx / (routeStops.length - 1) <= progressRatio + 0.01;
                return (
                  <g key={stop.label}>
                    <circle
                      cx={stop.x}
                      cy={stop.y}
                      r={idx === 3 ? 11 : 8}
                      fill={completed ? '#D41B5B' : '#FFFFFF'}
                      stroke={completed ? '#FFFFFF' : '#94A3B8'}
                      strokeWidth="3"
                    />
                    <rect
                      x={stop.x - 46}
                      y={stop.y + (idx % 2 === 0 ? 14 : -44)}
                      width="92"
                      height="28"
                      rx="6"
                      fill="#FFFFFF"
                      fillOpacity="0.94"
                      stroke="#EFDCE4"
                    />
                    <text
                      x={stop.x}
                      y={stop.y + (idx % 2 === 0 ? 27 : -31)}
                      textAnchor="middle"
                      fill="#2B2B2B"
                      fontSize="9.5"
                      fontWeight="700"
                    >
                      {stop.label.slice(0, 14)}
                    </text>
                    <text
                      x={stop.x}
                      y={stop.y + (idx % 2 === 0 ? 38 : -20)}
                      textAnchor="middle"
                      fill="#6E5C63"
                      fontSize="8"
                    >
                      {stop.sub}
                    </text>
                  </g>
                );
              })}

              {/* Animated Live Courier Pin */}
              {!isCancelled && (
                <g transform={`translate(${markerPos.x}, ${markerPos.y})`}>
                  <circle r="19" fill="#D41B5B" fillOpacity="0.18">
                    <animate
                      attributeName="r"
                      values="12;24;12"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.5;0.05;0.5"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle r="12" fill="#D41B5B" stroke="#FFFFFF" strokeWidth="3" />
                  <circle r="3.5" fill="#FFFFFF" />
                </g>
              )}
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFDCE4] bg-white/90 px-4 py-2 text-[11px] text-[#5E4F55]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#2B2B2B]">
                <Truck className="h-3.5 w-3.5 text-[#D41B5B]" />
                {isCancelled
                  ? lang === 'hi'
                    ? 'यह ऑर्डर रद्द कर दिया गया है'
                    : 'Shipment stopped — order cancelled'
                  : order.status === 'delivered'
                  ? lang === 'hi'
                    ? `सफलतापूर्वक ${order.shippingCity} में डिलीवर हुआ`
                    : `Package delivered to ${order.shippingCity}`
                  : lang === 'hi'
                  ? `लाइव लोकेशन: ${STEPS[stepIndex].hub}`
                  : `Live checkpoint: ${STEPS[stepIndex].hub}`}
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <ShieldCheck className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'सुरक्षित BV एक्सप्रेस ट्रैकिंग' : 'Verified BV Express Route'}
              </span>
            </div>
          </div>

          {/* Cancel / Return status banners */}
          {isCancelled && cancelRecord && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <p className="font-bold">
                  {lang === 'hi' ? 'ऑर्डर रद्द करने का कारण' : 'Cancellation Reason'}:{' '}
                  {cancelRecord.reason}
                </p>
                <p className="mt-0.5 opacity-80">
                  {new Date(cancelRecord.cancelledAt).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          )}

          {returnRecord && (
            <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-xs text-indigo-900">
              <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <div>
                <p className="font-bold">
                  {lang === 'hi' ? 'रिटर्न / रिफ़ंड अनुरोध' : 'Return / Refund Request'} —{' '}
                  {returnRecord.status}
                </p>
                <p className="mt-0.5">
                  {lang === 'hi' ? 'कारण' : 'Reason'}: {returnRecord.reason} ·{' '}
                  {returnRecord.refundMode}
                  {returnRecord.upiId ? ` (${returnRecord.upiId})` : ''}
                </p>
              </div>
            </div>
          )}

          {/* 5-step Milestone Timeline */}
          <div className="rounded-xl border border-[#F2DCE6] bg-white p-5">
            <h3 className="text-sm font-bold text-[#2B2B2B]">
              {lang === 'hi' ? 'शिप्पिंग टाइमलाइन' : 'Shipment Milestones'}
            </h3>
            <div className="mt-4 space-y-3">
              {STEPS.map((st, idx) => {
                const done = !isCancelled && idx <= stepIndex;
                return (
                  <div key={st.id} className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        done ? 'bg-[#D41B5B] text-white' : 'bg-[#F2E0E8] text-[#9A7A87]'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Package className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          done ? 'text-[#2B2B2B]' : 'text-[#9A7A87]'
                        }`}
                      >
                        {lang === 'hi' ? st.hi : st.en}
                      </p>
                      <p className="text-xs text-[#6E5C63]">
                        {st.hub} ·{' '}
                        {idx === 0
                          ? formatDateShort(order.createdAt)
                          : done
                          ? lang === 'hi'
                            ? 'पूर्ण हुआ'
                            : 'Completed'
                          : `${lang === 'hi' ? 'अनुमानित' : 'ETA'}: ${etaDate}`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Order Summary & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F2DCE6] pt-4">
            <div className="flex items-center gap-2 text-xs text-[#5E4F55]">
              <MapPin className="h-4 w-4 text-[#D41B5B]" />
              <span>
                {order.shippingAddress}, {order.shippingCity} - {order.pincode} ·{' '}
                <strong className="font-mono text-[#2B2B2B]">{formatINR(order.total)}</strong>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenInvoice(order)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7CED9] bg-white px-4 py-2 text-xs font-semibold text-[#2B2B2B] hover:border-[#D41B5B] hover:text-[#D41B5B]"
              >
                <FileText className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'इनवॉइस' : 'Invoice'}
              </button>
              {(order.status === 'pending' || order.status === 'confirmed') && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestCancel(order);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  {lang === 'hi' ? 'ऑर्डर रद्द करें' : 'Cancel Order'}
                </button>
              )}
              {order.status === 'delivered' && !returnRecord && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestReturn(order);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {lang === 'hi' ? 'रिटर्न / रिफ़ंड' : 'Return / Refund'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
