import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  ExternalLink,
  Headphones,
  ImagePlus,
  Link2,
  MapPin,
  MessageCircle,
  PackagePlus,
  Percent,
  Phone,
  Search,
  ShoppingCart,
  Sparkles,
  Truck,
  UserCog,
  X,
} from 'lucide-react';
import { compressImageFileToDataUrl } from '../../lib/customerExtras';
import { formatINR } from '../../lib/firestoreService';
import {
  buildUpiPayLink,
  HUB12_FEATURE_META,
  HUB12_SYNC_EVENT,
  loadHub12State,
  saveHub12State,
  type Hub12State,
  type StaffDepartment,
} from '../../lib/hub12Store';
import type { Order, OrderStatus, Product } from '../../lib/types';

interface Missing12HubProps {
  open: boolean;
  context: 'admin' | 'seller' | 'customer';
  products: Product[];
  orders?: Order[];
  onClose: () => void;
  onUpdateOrderStatus?: (orderId: string, status: OrderStatus) => Promise<void> | void;
  onApplyProductImage?: (productId: string, dataUrl: string) => void;
  onOpenAllInOneStore?: () => void;
  onToast: (msg: string) => void;
}

const ICONS = {
  1: Headphones,
  2: ShoppingCart,
  3: PackagePlus,
  4: UserCog,
  5: CreditCard,
  6: Percent,
  7: Clock,
  8: CalendarClock,
  9: ClipboardList,
  10: MapPin,
  11: ImagePlus,
  12: Link2,
} as const;

export function Missing12Hub({
  open,
  context,
  products,
  orders = [],
  onClose,
  onUpdateOrderStatus,
  onApplyProductImage,
  onOpenAllInOneStore,
  onToast,
}: Missing12HubProps) {
  const [state, setState] = useState<Hub12State>(() => loadHub12State());
  const [activeNum, setActiveNum] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  // Form states
  const [callName, setCallName] = useState('');
  const [callPhone, setCallPhone] = useState('');
  const [callNote, setCallNote] = useState('');

  const [abName, setAbName] = useState('');
  const [abPhone, setAbPhone] = useState('');
  const [abItem, setAbItem] = useState('');
  const [abVal, setAbVal] = useState('499');

  const [poTitle, setPoTitle] = useState('');
  const [poSupplier, setPoSupplier] = useState('');
  const [poQty, setPoQty] = useState('25');
  const [poCost, setPoCost] = useState('200');

  const [stName, setStName] = useState('');
  const [stPhone, setStPhone] = useState('');
  const [stRole, setStRole] = useState<StaffDepartment>('Packer');

  const [bookName, setBookName] = useState('');
  const [bookPhone, setBookPhone] = useState('');
  const [bookDate, setBookDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bookSlot, setBookSlot] = useState('Evening 4-8 PM');
  const [bookNote, setBookNote] = useState('');

  const [selectedProdId, setSelectedProdId] = useState<string>('');
  const [upiPreviewProdId, setUpiPreviewProdId] = useState<string>('');
  const [trackCity, setTrackCity] = useState('Motihari, East Champaran');
  const [trackStage, setTrackStage] = useState(2);

  useEffect(() => {
    const sync = () => setState(loadHub12State());
    sync();
    window.addEventListener(HUB12_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(HUB12_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [open]);

  const updateState = (next: Hub12State) => {
    setState(next);
    saveHub12State(next);
  };

  const filteredMeta = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return HUB12_FEATURE_META;
    return HUB12_FEATURE_META.filter(
      (f) => f.title.toLowerCase().includes(q) || f.sub.toLowerCase().includes(q) || String(f.num) === q
    );
  }, [search]);

  if (!open) return null;

  const activeMeta = HUB12_FEATURE_META.find((f) => f.num === activeNum) || null;
  const activeProd = products.find((p) => p.id === (selectedProdId || products[0]?.id)) || products[0];
  const upiProd = products.find((p) => p.id === (upiPreviewProdId || products[0]?.id)) || products[0];

  const renderDetail = () => {
    if (!activeNum) return null;

    if (activeNum === 1) {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <a
              href="tel:+918294903200"
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white"
            >
              <Phone className="h-3.5 w-3.5" /> Call Desk (+91 8294903200)
            </a>
            <a
              href="https://wa.me/918294903200?text=Hello%20BV%20Shop%20Call%20Centre"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Desk
            </a>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!callName.trim() || !callPhone.trim()) return;
              updateState({
                ...state,
                callLogs: [
                  {
                    id: `call-${Date.now()}`,
                    customerName: callName.trim(),
                    phone: callPhone.trim(),
                    note: callNote.trim() || 'General inquiry',
                    status: 'Open',
                    time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                  },
                  ...state.callLogs,
                ],
              });
              setCallName('');
              setCallPhone('');
              setCallNote('');
              onToast('Call Centre ticket logged!');
            }}
            className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-4"
          >
            <input required value={callName} onChange={(e) => setCallName(e.target.value)} placeholder="Customer Name" className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs" />
            <input required value={callPhone} onChange={(e) => setCallPhone(e.target.value)} placeholder="Mobile Number" className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs" />
            <input value={callNote} onChange={(e) => setCallNote(e.target.value)} placeholder="Issue / Callback Note" className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs" />
            <button type="submit" className="cursor-pointer rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white">Log Call</button>
          </form>
          <div className="space-y-2">
            {state.callLogs.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">{c.customerName} · {c.phone} <span className="font-normal text-slate-500">({c.time})</span></p>
                  <p className="text-slate-600">{c.note}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <a href={`tel:${c.phone}`} className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">Call</a>
                  <button
                    type="button"
                    onClick={() => {
                      updateState({
                        ...state,
                        callLogs: state.callLogs.map((x) =>
                          x.id === c.id ? { ...x, status: x.status === 'Resolved' ? 'Open' : 'Resolved' } : x
                        ),
                      });
                    }}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      c.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {c.status}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeNum === 2) {
      return (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!abName.trim() || !abPhone.trim()) return;
              updateState({
                ...state,
                abandonedCarts: [
                  {
                    id: `ab-${Date.now()}`,
                    customerName: abName.trim(),
                    phone: abPhone.trim(),
                    itemTitle: abItem.trim() || 'Beauty Essentials',
                    cartValue: Math.max(1, Number(abVal) || 499),
                    reminded: false,
                    updatedAt: 'Just now',
                  },
                  ...state.abandonedCarts,
                ],
              });
              setAbName('');
              setAbPhone('');
              setAbItem('');
              onToast('Abandoned cart lead added!');
            }}
            className="grid grid-cols-1 gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 sm:grid-cols-5"
          >
            <input required value={abName} onChange={(e) => setAbName(e.target.value)} placeholder="Customer Name" className="rounded-lg border border-amber-300 bg-white px-2.5 py-2 text-xs" />
            <input required value={abPhone} onChange={(e) => setAbPhone(e.target.value)} placeholder="Phone" className="rounded-lg border border-amber-300 bg-white px-2.5 py-2 text-xs" />
            <input value={abItem} onChange={(e) => setAbItem(e.target.value)} placeholder="Pending Product" className="rounded-lg border border-amber-300 bg-white px-2.5 py-2 text-xs" />
            <input type="number" value={abVal} onChange={(e) => setAbVal(e.target.value)} placeholder="₹ Value" className="rounded-lg border border-amber-300 bg-white px-2.5 py-2 text-xs" />
            <button type="submit" className="cursor-pointer rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white">Add Lead</button>
          </form>
          <div className="space-y-2">
            {state.abandonedCarts.map((a) => {
              const sms = `Namaste ${a.customerName}! Aapka "${a.itemTitle}" (${formatINR(a.cartValue)}) BV Shop cart me wait kar raha hai. Code BVSHOP50 lagaye aur ₹50 bachaye!`;
              return (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{a.customerName} · {a.phone} · {formatINR(a.cartValue)}</p>
                    <p className="text-slate-600">{a.itemTitle} ({a.updatedAt})</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <a
                      href={`https://wa.me/91${a.phone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(sms)}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() =>
                        updateState({
                          ...state,
                          abandonedCarts: state.abandonedCarts.map((x) => (x.id === a.id ? { ...x, reminded: true } : x)),
                        })
                      }
                      className="rounded-full bg-emerald-600 px-3 py-1 text-[10px] font-bold text-white"
                    >
                      WhatsApp Remind
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(sms);
                        updateState({
                          ...state,
                          abandonedCarts: state.abandonedCarts.map((x) => (x.id === a.id ? { ...x, reminded: true } : x)),
                        });
                        onToast('SMS reminder text copied!');
                      }}
                      className="cursor-pointer rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold text-amber-900"
                    >
                      {a.reminded ? 'Reminded ✓' : 'Copy SMS'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (activeNum === 3) {
      return (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!poTitle.trim() || !poSupplier.trim()) return;
              const qty = Math.max(1, Number(poQty) || 1);
              const unitCost = Math.max(1, Number(poCost) || 1);
              updateState({
                ...state,
                purchaseOrders: [
                  {
                    id: `po-${Date.now()}`,
                    productTitle: poTitle.trim(),
                    supplierName: poSupplier.trim(),
                    quantity: qty,
                    unitCost,
                    totalCost: qty * unitCost,
                    status: 'Ordered',
                    date: new Date().toISOString().slice(0, 10),
                  },
                  ...state.purchaseOrders,
                ],
              });
              setPoTitle('');
              setPoSupplier('');
              onToast('Stock Purchase Order created!');
            }}
            className="grid grid-cols-1 gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 sm:grid-cols-5"
          >
            <input required value={poTitle} onChange={(e) => setPoTitle(e.target.value)} placeholder="Product Name" className="rounded-lg border border-emerald-300 bg-white px-2.5 py-2 text-xs" />
            <input required value={poSupplier} onChange={(e) => setPoSupplier(e.target.value)} placeholder="Supplier Name" className="rounded-lg border border-emerald-300 bg-white px-2.5 py-2 text-xs" />
            <input type="number" min={1} value={poQty} onChange={(e) => setPoQty(e.target.value)} placeholder="Qty" className="rounded-lg border border-emerald-300 bg-white px-2.5 py-2 text-xs" />
            <input type="number" min={1} value={poCost} onChange={(e) => setPoCost(e.target.value)} placeholder="Unit ₹" className="rounded-lg border border-emerald-300 bg-white px-2.5 py-2 text-xs" />
            <button type="submit" className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Order Stock</button>
          </form>
          <div className="space-y-2">
            {state.purchaseOrders.map((po) => (
              <div key={po.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">{po.productTitle} — {po.quantity} pcs ({formatINR(po.totalCost)})</p>
                  <p className="text-slate-600">Supplier: {po.supplierName} · {po.date}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextStatus = po.status === 'Ordered' ? 'In Transit' : po.status === 'In Transit' ? 'Received' : 'Ordered';
                    updateState({
                      ...state,
                      purchaseOrders: state.purchaseOrders.map((x) => (x.id === po.id ? { ...x, status: nextStatus } : x)),
                    });
                    onToast(`Stock status: ${nextStatus}`);
                  }}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[10px] font-bold ${
                    po.status === 'Received' ? 'bg-emerald-100 text-emerald-800' : po.status === 'In Transit' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {po.status}
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeNum === 4) {
      return (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!stName.trim() || !stPhone.trim()) return;
              updateState({
                ...state,
                roleStaff: [
                  { id: `st-${Date.now()}`, name: stName.trim(), phone: stPhone.trim(), role: stRole, shift: 'Full Day', active: true },
                  ...state.roleStaff,
                ],
              });
              setStName('');
              setStPhone('');
              onToast(`Added ${stRole}: ${stName.trim()}`);
            }}
            className="grid grid-cols-1 gap-2 rounded-xl border border-purple-200 bg-purple-50 p-3 sm:grid-cols-4"
          >
            <input required value={stName} onChange={(e) => setStName(e.target.value)} placeholder="Staff Name" className="rounded-lg border border-purple-300 bg-white px-2.5 py-2 text-xs" />
            <input required value={stPhone} onChange={(e) => setStPhone(e.target.value)} placeholder="Mobile Number" className="rounded-lg border border-purple-300 bg-white px-2.5 py-2 text-xs" />
            <select value={stRole} onChange={(e) => setStRole(e.target.value as StaffDepartment)} className="rounded-lg border border-purple-300 bg-white px-2.5 py-2 text-xs font-semibold">
              <option value="Packer">Packer</option>
              <option value="Driver">Driver</option>
              <option value="Accounts">Accounts</option>
            </select>
            <button type="submit" className="cursor-pointer rounded-lg bg-purple-600 px-3 py-2 text-xs font-bold text-white">Add Staff</button>
          </form>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(['Packer', 'Driver', 'Accounts'] as const).map((role) => (
              <div key={role} className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-xs font-bold text-purple-800">{role} ({state.roleStaff.filter((s) => s.role === role).length})</p>
                <div className="mt-2 space-y-1.5">
                  {state.roleStaff.filter((s) => s.role === role).map((s) => (
                    <div key={s.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]">
                      <div>
                        <p className="font-semibold text-slate-900">{s.name}</p>
                        <p className="text-[10px] text-slate-500">{s.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateState({
                            ...state,
                            roleStaff: state.roleStaff.map((x) => (x.id === s.id ? { ...x, active: !x.active } : x)),
                          })
                        }
                        className={`cursor-pointer rounded-full px-2 py-0.5 text-[9px] font-bold ${
                          s.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {s.active ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeNum === 5) {
      return (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 p-4">
            <div>
              <p className="font-bold text-blue-950">All Payment Gateways Active</p>
              <p className="text-[11px] text-blue-800">10 UPI Apps · 6 Card Networks · 20 Indian Banks · 6 Wallets · EMI · Pay Later · COD</p>
            </div>
            <button
              type="button"
              onClick={() => {
                updateState({ ...state, gatewayEnabled: !state.gatewayEnabled });
                onToast(`Payment Gateway toggled ${!state.gatewayEnabled ? 'ON' : 'OFF'}`);
              }}
              className={`cursor-pointer rounded-full px-4 py-1.5 font-bold text-white ${
                state.gatewayEnabled ? 'bg-emerald-600' : 'bg-slate-500'
              }`}
            >
              {state.gatewayEnabled ? 'Gateway ON ✓' : 'Gateway OFF'}
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <label className="block font-bold text-slate-800">Official Store UPI ID (used under every product)</label>
            <div className="flex gap-2">
              <input
                value={state.upiId}
                onChange={(e) => updateState({ ...state, upiId: e.target.value })}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(state.upiId);
                  onToast(`Copied UPI ID: ${state.upiId}`);
                }}
                className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 font-bold text-white"
              >
                Copy UPI
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (activeNum === 6) {
      return (
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Toggle any product into the live <strong>Clearance Deal — 50% OFF</strong> campaign ({state.clearanceIds.length} active).
          </p>
          <div className="bv-scroll max-h-80 space-y-2 overflow-y-auto">
            {products.slice(0, 30).map((p) => {
              const isClear = state.clearanceIds.includes(p.id);
              return (
                <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{p.title}</p>
                    <p className="text-[11px] text-slate-500">₹{p.price} / MRP ₹{p.mrp}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIds = isClear
                        ? state.clearanceIds.filter((id) => id !== p.id)
                        : [...state.clearanceIds, p.id];
                      updateState({ ...state, clearanceIds: nextIds });
                      onToast(isClear ? 'Removed from 50% Clearance' : `${p.title} added to 50% Clearance!`);
                    }}
                    className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-[10px] font-bold ${
                      isClear ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                    }`}
                  >
                    {isClear ? '50% OFF Live ✓' : 'Set 50% Off'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (activeNum === 7 || activeNum === 8) {
      return (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!bookName.trim()) return;
              updateState({
                ...state,
                slotBookings: [
                  {
                    id: `sb-${Date.now()}`,
                    customerName: bookName.trim(),
                    phone: bookPhone.trim() || '—',
                    date: bookDate,
                    slot: bookSlot,
                    note: bookNote.trim() || 'Standard slot booking',
                    status: 'Booked',
                  },
                  ...state.slotBookings,
                ],
              });
              setBookName('');
              setBookPhone('');
              setBookNote('');
              onToast(`Slot booked for ${bookDate} · ${bookSlot}`);
            }}
            className="grid grid-cols-1 gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 sm:grid-cols-2"
          >
            <input required value={bookName} onChange={(e) => setBookName(e.target.value)} placeholder="Customer Name" className="rounded-lg border border-teal-300 bg-white px-2.5 py-2 text-xs" />
            <input value={bookPhone} onChange={(e) => setBookPhone(e.target.value)} placeholder="Mobile Number" className="rounded-lg border border-teal-300 bg-white px-2.5 py-2 text-xs" />
            <input type="date" value={bookDate} onChange={(e) => setBookDate(e.target.value)} className="rounded-lg border border-teal-300 bg-white px-2.5 py-2 text-xs" />
            <select value={bookSlot} onChange={(e) => setBookSlot(e.target.value)} className="rounded-lg border border-teal-300 bg-white px-2.5 py-2 text-xs font-semibold">
              <option value="Morning 7-11 AM">Morning 7–11 AM</option>
              <option value="Afternoon 12-4 PM">Afternoon 12–4 PM</option>
              <option value="Evening 4-8 PM">Evening 4–8 PM</option>
              <option value="Express 2H Slot">Express 2H Slot</option>
            </select>
            <input value={bookNote} onChange={(e) => setBookNote(e.target.value)} placeholder="Delivery / Pickup note" className="rounded-lg border border-teal-300 bg-white px-2.5 py-2 text-xs sm:col-span-2" />
            <button type="submit" className="cursor-pointer rounded-lg bg-teal-600 px-3 py-2 text-xs font-bold text-white sm:col-span-2">
              <Calendar className="mr-1 inline h-3.5 w-3.5" /> Confirm Date &amp; Time Slot
            </button>
          </form>
          <div className="space-y-2">
            {state.slotBookings.map((sb) => (
              <div key={sb.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">{sb.customerName} ({sb.phone})</p>
                  <p className="text-slate-600">{sb.date} · <strong>{sb.slot}</strong> — {sb.note}</p>
                </div>
                <span className="rounded-full bg-teal-100 px-2.5 py-1 text-[10px] font-bold text-teal-800">{sb.status}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeNum === 9) {
      return (
        <div className="space-y-2.5">
          {orders.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
              No live orders loaded right now. Sign in as Admin/Seller to bulk-update customer order statuses.
            </p>
          ) : (
            orders.slice(0, 20).map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
                <div>
                  <p className="font-bold">#{o.orderNumber} · {o.customerName}</p>
                  <p className="text-slate-500">{o.shippingCity} · {formatINR(o.total)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={o.status}
                    onChange={(e) => void onUpdateOrderStatus?.(o.id, e.target.value as OrderStatus)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold capitalize"
                  >
                    {(['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'] as const).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <a
                    href={`https://wa.me/91${o.shippingPhone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`BV Shop Update: Your order #${o.orderNumber} status is now ${o.status.toUpperCase()}.`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white"
                  >
                    Notify
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      );
    }

    if (activeNum === 10) {
      const stages = ['Parewa Hub Packed', 'Dispatched', 'On The Way', 'Out for Delivery', 'Delivered'];
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-emerald-950">Live Delivery Route Tracker</p>
                <p className="text-[11px] text-emerald-800">Origin: Parewa, East Champaran (845418) → {trackCity}</p>
              </div>
              <input
                value={trackCity}
                onChange={(e) => setTrackCity(e.target.value)}
                className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px]"
                placeholder="Destination City"
              />
            </div>
            <div className="mt-5 flex items-center justify-between gap-1">
              {stages.map((st, idx) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTrackStage(idx)}
                  className="flex flex-1 cursor-pointer flex-col items-center text-center"
                >
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                      idx <= trackStage ? 'bg-emerald-600 text-white shadow' : 'bg-white text-slate-400 ring-1 ring-slate-200'
                    }`}
                  >
                    {idx === trackStage ? <Truck className="h-4 w-4" /> : idx + 1}
                  </div>
                  <span className={`mt-1 text-[9px] font-semibold ${idx <= trackStage ? 'text-emerald-900' : 'text-slate-400'}`}>
                    {st}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-slate-600">
            Delivery Boy: <strong>Rahul Kumar (+91 9835033344)</strong> · Tap any stage above to update live route status.
          </p>
        </div>
      );
    }

    if (activeNum === 11) {
      return (
        <div className="space-y-4">
          <div className="rounded-xl border border-pink-200 bg-pink-50 p-4 space-y-3 text-xs">
            <label className="block font-bold text-pink-950">Select Product &amp; Upload Custom Image</label>
            <select
              value={activeProd?.id || ''}
              onChange={(e) => setSelectedProdId(e.target.value)}
              className="w-full rounded-lg border border-pink-300 bg-white px-3 py-2 text-xs"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.title} (₹{p.price})</option>
              ))}
            </select>
            {activeProd && (
              <div className="flex flex-wrap items-center gap-4">
                <img
                  src={state.customImages[activeProd.id] || activeProd.image}
                  alt={activeProd.title}
                  className="h-24 w-24 rounded-xl border border-pink-200 object-cover"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-pink-600 px-4 py-2 text-xs font-bold text-white hover:bg-pink-700">
                  <ImagePlus className="h-4 w-4" />
                  Upload Device Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file || !activeProd) return;
                      try {
                        const dataUrl = await compressImageFileToDataUrl(file);
                        updateState({
                          ...state,
                          customImages: { ...state.customImages, [activeProd.id]: dataUrl },
                        });
                        onApplyProductImage?.(activeProd.id, dataUrl);
                        onToast(`Custom image saved for ${activeProd.title}!`);
                      } catch {
                        onToast('Could not process image.');
                      }
                    }}
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      );
    }

    // Feature #12: UPI Payment Link Generator
    const link = upiProd ? buildUpiPayLink(state.upiId, upiProd.price, upiProd.title) : '';
    return (
      <div className="space-y-3 text-xs">
        <label className="block font-bold text-purple-950">Pick Any Product to Generate Direct UPI Payment Link</label>
        <select
          value={upiProd?.id || ''}
          onChange={(e) => setUpiPreviewProdId(e.target.value)}
          className="w-full rounded-lg border border-purple-300 bg-white px-3 py-2 text-xs"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.title} — ₹{p.price}</option>
          ))}
        </select>
        {upiProd && (
          <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 space-y-2.5">
            <p className="font-bold text-purple-950">{upiProd.title} · {formatINR(upiProd.price)}</p>
            <p className="break-all rounded-lg border border-purple-200 bg-white p-2 font-mono text-[10px] text-slate-700">{link}</p>
            <div className="flex flex-wrap gap-2">
              <a href={link} className="rounded-full bg-purple-700 px-4 py-2 text-xs font-bold text-white">
                Pay Now via UPI App
              </a>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(link);
                  onToast('UPI payment link copied!');
                }}
                className="cursor-pointer rounded-full border border-purple-600 bg-white px-4 py-2 text-xs font-bold text-purple-700"
              >
                Copy Link
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Pay ${formatINR(upiProd.price)} for ${upiProd.title} via BV Shop UPI (${state.upiId}): ${link}`)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
              >
                Share on WhatsApp
              </a>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/65 p-3 sm:p-6 backdrop-blur-xs" onClick={onClose}>
      <div
        className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-4 border-[#141932] bg-[#F5F7FF] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Gradient Header matching screenshot */}
        <div className="bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#D41B5B] px-5 py-4 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {activeNum && (
                <button
                  type="button"
                  onClick={() => setActiveNum(null)}
                  className="cursor-pointer rounded-full bg-white/20 p-1.5 hover:bg-white/30"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
              <div>
                <h2 className="flex flex-wrap items-center gap-2 font-display text-lg font-black sm:text-xl">
                  <Sparkles className="h-5 w-5 text-amber-300" />
                  {activeMeta
                    ? `${activeMeta.num}. ${activeMeta.title}`
                    : `BITTU YADAV ALL IN ONE — 12 Hub (${context.toUpperCase()})`}
                </h2>
                <p className="text-[11px] text-white/85">
                  {activeMeta
                    ? activeMeta.sub
                    : 'All 12 requested Admin, Seller & Customer missing features are LIVE & ACTIVE below.'}
                </p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="cursor-pointer rounded-full bg-white/20 p-2 hover:bg-white/30">
              <X className="h-4 w-4" />
            </button>
          </div>
          {!activeNum && (
            <div className="relative mt-3">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 12 features (Call Centre, Abandoned Cart, Stock, Staff, Clearance, Slot, UPI Link)..."
                className="w-full rounded-xl bg-white py-2 pl-8 pr-3 text-xs text-slate-900 outline-none"
              />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="bv-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          {activeNum ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
              {renderDetail()}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {filteredMeta.map((f) => {
                  const Icon = ICONS[f.num as keyof typeof ICONS];
                  return (
                    <button
                      key={f.num}
                      type="button"
                      onClick={() => setActiveNum(f.num)}
                      className="group relative flex cursor-pointer flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md"
                    >
                      <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-md bg-slate-100 font-mono text-[10px] font-bold text-slate-700 group-hover:bg-indigo-600 group-hover:text-white">
                        {f.num}
                      </span>
                      <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${f.color} text-white shadow-sm`}>
                        <Icon className="h-6 w-6" />
                      </div>
                      <p className="mt-2.5 text-xs font-bold leading-snug text-slate-900">{f.title}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">{f.sub}</p>
                      <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-2.5 w-2.5" /> Active
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Thick-Bordered BITTU YADAV ALL IN ONE Quick Click Hub — Same Domain (No 404!) */}
              <div className="rounded-2xl border-4 border-[#141932] bg-gradient-to-r from-[#FFEB3B] via-[#FF9800] to-[#E91E63] p-4 shadow-[0_6px_0_#141932]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-base font-black tracking-wide text-[#141932]">
                      <Sparkles className="h-5 w-5" />
                      BITTU YADAV ALL IN ONE
                    </p>
                    <p className="text-[11px] font-bold text-[#141932]/90">
                      Same Domain Unified Hub · Store #1 BV SHOP &amp; Store #2 BITTU YADAV ALL IN ONE (No 404)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveNum(12)}
                      className="cursor-pointer rounded-xl border-2 border-[#141932] bg-white px-3 py-1.5 text-[11px] font-black text-[#141932] hover:bg-amber-50"
                    >
                      UPI Link #12
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveNum(1)}
                      className="cursor-pointer rounded-xl border-2 border-[#141932] bg-white px-3 py-1.5 text-[11px] font-black text-[#141932] hover:bg-amber-50"
                    >
                      Call Centre #1
                    </button>
                    {onOpenAllInOneStore && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenAllInOneStore();
                          onClose();
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border-2 border-[#141932] bg-[#141932] px-3 py-1.5 text-[11px] font-black text-[#FEF08A]"
                      >
                        Open Store #2 Now
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-[10px] font-bold text-[#141932]/85">
                  Both stores now work inside this single domain across Customer, Seller, and Admin panels.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
