import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  MessageSquare,
  Minus,
  Phone,
  Plus,
  Printer,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { downloadCsv } from '../../lib/exportCsv';
import {
  buildAdminThreadId,
  DIRECT_CHAT_SYNC_EVENT,
  getAdminSupportThreads,
  getSellerThreads,
  sendDirectMessage,
  type DirectChatThread,
} from '../../lib/directChatStore';
import { formatINR } from '../../lib/firestoreService';
import {
  saveBlockedCustomers,
  savePosBills,
  saveSellerChats,
  saveSellerDeliveryBoys,
  saveSellerReturns,
  saveSellerStaff,
  saveSuppliers,
  SELLER_500_CATEGORIES,
  type PosBillRecord,
  type SellerChatMsg,
  type SellerDeliveryBoy,
  type SellerExtendedSettings,
  type SellerFeatureGroup,
  type SellerReturnItem,
  type SellerStaffMember,
  type SupplierRecord,
} from '../../lib/sellerHub';
import type { Order, Product } from '../../lib/types';

/* ==================== 10. RETURNS & REFUNDS TAB ==================== */
export function SellerReturnsTab({
  returns,
  setReturns,
  onToast,
}: {
  returns: SellerReturnItem[];
  setReturns: (r: SellerReturnItem[]) => void;
  onToast: (m: string) => void;
}) {
  const [orderNo, setOrderNo] = useState('');
  const [cust, setCust] = useState('');
  const [item, setItem] = useState('');
  const [reason, setReason] = useState('Damaged item');
  const [amt, setAmt] = useState('499');

  const totalLoss = returns
    .filter((r) => r.status === 'Refunded' || r.status === 'Accepted')
    .reduce((s, r) => s + r.amount, 0);

  const updateStatus = (id: string, status: SellerReturnItem['status']) => {
    const next = returns.map((r) => (r.id === id ? { ...r, status } : r));
    setReturns(next);
    saveSellerReturns(next);
    onToast(`Return marked as ${status}.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Returns, Exchanges &amp; Damage Check (181–200)</h1>
          <p className="text-xs text-[#66585E]">
            Return Loss: <strong className="font-mono text-red-600">{formatINR(totalLoss)}</strong> · {returns.length} requests
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!orderNo.trim() || !cust.trim()) return;
          const next: SellerReturnItem[] = [
            {
              id: `ret-${Date.now()}`,
              orderNumber: orderNo.trim().toUpperCase(),
              customerName: cust.trim(),
              productTitle: item.trim() || 'Order Item',
              reason,
              amount: Number(amt) || 0,
              status: 'Pending',
              pickupBoy: 'Rakesh Yadav',
              damageNote: 'Pending inspection',
              date: new Date().toLocaleDateString('en-IN'),
            },
            ...returns,
          ];
          setReturns(next);
          saveSellerReturns(next);
          setOrderNo('');
          setCust('');
          setItem('');
          onToast('Return entry added.');
        }}
        className="grid grid-cols-2 gap-3 rounded-2xl border border-[#F2DCE6] bg-white p-4 sm:grid-cols-6"
      >
        <input value={orderNo} onChange={(e) => setOrderNo(e.target.value)} placeholder="Order #" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
        <input value={cust} onChange={(e) => setCust(e.target.value)} placeholder="Customer" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
        <input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Product" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
        <input type="number" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="₹ Amount" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs" />
        <button type="submit" className="cursor-pointer rounded-xl bg-[#6D28D9] px-3 py-2 text-xs font-bold text-white">
          + Log Return
        </button>
      </form>

      <div className="space-y-3">
        {returns.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F2DCE6] bg-white p-4">
            <div>
              <p className="font-mono text-sm font-bold">
                #{r.orderNumber} · {r.customerName} <span className="text-[#D41B5B]">({formatINR(r.amount)})</span>
              </p>
              <p className="text-xs text-[#66585E]">
                {r.productTitle} — {r.reason} · Pickup: <strong>{r.pickupBoy}</strong> ({r.date})
              </p>
              <p className="mt-0.5 text-[11px] text-[#7A6A80]">Damage Check: {r.damageNote}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Accepted', 'Rejected', 'Refunded', 'Exchanged'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => updateStatus(r.id, st)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-bold ${
                    r.status === st
                      ? 'border-[#6D28D9] bg-[#6D28D9] text-white'
                      : 'border-[#E7CED9] text-[#5A4B51] hover:border-[#6D28D9]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== 15. STOCK & 16. SUPPLIERS TAB ==================== */
export function SellerStockSuppliersTab({
  products,
  suppliers,
  setSuppliers,
  onAdjustStock,
  onToast,
}: {
  products: Product[];
  suppliers: SupplierRecord[];
  setSuppliers: (s: SupplierRecord[]) => void;
  onAdjustStock: (p: Product, delta: number) => void;
  onToast: (m: string) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [gst, setGst] = useState('');
  const [prods, setProds] = useState('');
  const [due, setDue] = useState('0');
  const [barcodeScan, setBarcodeScan] = useState('');

  const totalDue = suppliers.filter((s) => !s.blacklisted).reduce((sum, s) => sum + s.paymentDue, 0);
  const lowItems = products.filter((p) => p.stock < 15);
  const stockValue = products.reduce((s, p) => s + p.price * p.stock, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#F2DCE6] bg-white p-4">
          <p className="text-xs text-[#66585E]">Total Stock Value</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#6D28D9]">{formatINR(stockValue)}</p>
        </div>
        <div className="rounded-2xl border border-[#F2DCE6] bg-white p-4">
          <p className="text-xs text-[#66585E]">Low / Out Alerts</p>
          <p className="mt-1 font-mono text-2xl font-bold text-red-600">{lowItems.length}</p>
        </div>
        <div className="rounded-2xl border border-[#F2DCE6] bg-white p-4">
          <p className="text-xs text-[#66585E]">Active Suppliers</p>
          <p className="mt-1 font-mono text-2xl font-bold">{suppliers.filter((s) => !s.blacklisted).length}</p>
        </div>
        <div className="rounded-2xl border border-[#F2DCE6] bg-white p-4">
          <p className="text-xs text-[#66585E]">Supplier Payment Due</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">{formatINR(totalDue)}</p>
        </div>
      </div>

      {/* Stock +/- Manager */}
      <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold">Stock Control &amp; Auto-Order Forecast (281–300)</h2>
          <input
            value={barcodeScan}
            onChange={(e) => setBarcodeScan(e.target.value)}
            placeholder="Scan barcode / search..."
            className="rounded-full border border-[#E7CED9] px-3 py-1.5 text-xs"
          />
        </div>
        <div className="mt-3 divide-y divide-[#F7E8EF]">
          {products
            .filter((p) => !barcodeScan.trim() || p.title.toLowerCase().includes(barcodeScan.toLowerCase()))
            .slice(0, 12)
            .map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                <div>
                  <p className="font-semibold text-[#2B2B2B]">{p.title}</p>
                  <p className={p.stock < 15 ? 'font-semibold text-red-600' : 'text-emerald-700'}>
                    {p.stock === 0 ? 'OUT OF STOCK — Reorder now' : p.stock < 15 ? `LOW STOCK (${p.stock})` : `In Stock: ${p.stock} units`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAdjustStock(p, -1)}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#E7CED9] hover:bg-[#FFF0F6]"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-8 text-center font-mono font-bold">{p.stock}</span>
                  <button
                    type="button"
                    onClick={() => onAdjustStock(p, 1)}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#E7CED9] hover:bg-[#FFF0F6]"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdjustStock(p, 10)}
                    className="cursor-pointer rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700"
                  >
                    +10
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Suppliers CRUD */}
      <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
        <h2 className="font-display text-xl font-bold">Supplier Directory &amp; Payment Dues (301–320)</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !phone.trim()) return;
            const next: SupplierRecord[] = [
              {
                id: `sup-${Date.now()}`,
                name: name.trim(),
                phone: phone.trim(),
                address: address.trim() || 'Motihari, Bihar',
                gst: gst.trim(),
                products: prods.trim() || 'General Stock',
                paymentDue: Number(due) || 0,
                rating: 4.5,
                blacklisted: false,
              },
              ...suppliers,
            ];
            setSuppliers(next);
            saveSuppliers(next);
            setName('');
            setPhone('');
            setAddress('');
            setGst('');
            setProds('');
            setDue('0');
            onToast('Supplier added!');
          }}
          className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-6"
        >
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Supplier Name" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
          <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
          <input value={gst} onChange={(e) => setGst(e.target.value)} placeholder="GSTIN" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs" />
          <input type="number" value={due} onChange={(e) => setDue(e.target.value)} placeholder="Due ₹" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs" />
          <button type="submit" className="cursor-pointer rounded-xl bg-[#6D28D9] py-2 text-xs font-bold text-white">
            + Add Supplier
          </button>
        </form>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {suppliers.map((s) => (
            <div
              key={s.id}
              className={`rounded-2xl border p-4 text-xs ${
                s.blacklisted ? 'border-red-200 bg-red-50/40' : 'border-[#F2DCE6] bg-[#FFFAFC]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#2B2B2B]">{s.name}</p>
                  <p className="text-[#66585E]">{s.address} · GST: {s.gst || 'N/A'}</p>
                  <p className="mt-1 font-medium text-[#5A4B51]">Supplies: {s.products}</p>
                </div>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono font-bold text-amber-800">
                  Due: {formatINR(s.paymentDue)}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={`tel:${s.phone}`} className="rounded-full bg-[#2B2B2B] px-3 py-1 font-semibold text-white">
                  Call {s.phone}
                </a>
                {s.paymentDue > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = suppliers.map((x) => (x.id === s.id ? { ...x, paymentDue: 0 } : x));
                      setSuppliers(next);
                      saveSuppliers(next);
                      onToast(`Marked ${s.name} due as PAID.`);
                    }}
                    className="cursor-pointer rounded-full bg-emerald-600 px-3 py-1 font-semibold text-white"
                  >
                    Mark Paid
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const next = suppliers.map((x) => (x.id === s.id ? { ...x, blacklisted: !x.blacklisted } : x));
                    setSuppliers(next);
                    saveSuppliers(next);
                  }}
                  className="cursor-pointer rounded-full border border-red-200 px-3 py-1 font-semibold text-red-600"
                >
                  {s.blacklisted ? 'Restore' : 'Blacklist'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==================== 17. DELIVERY BOYS TAB ==================== */
export function SellerDeliveryBoysTab({
  boys,
  setBoys,
  onToast,
}: {
  boys: SellerDeliveryBoy[];
  setBoys: (b: SellerDeliveryBoy[]) => void;
  onToast: (m: string) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bike, setBike] = useState('');
  const [area, setArea] = useState('Parewa · 845418');
  const [salary, setSalary] = useState('12000');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Delivery Boys &amp; Cash Collect (321–340)</h1>
          <p className="text-xs text-[#66585E]">
            On Duty: <strong>{boys.filter((b) => b.onDuty).length}/{boys.length}</strong> · Cash Pending:{' '}
            <strong className="font-mono text-[#D41B5B]">
              {formatINR(boys.reduce((s, b) => s + b.cashCollected, 0))}
            </strong>
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !phone.trim()) return;
          const next: SellerDeliveryBoy[] = [
            {
              id: `boy-${Date.now()}`,
              name: name.trim(),
              phone: phone.trim(),
              bikeNumber: bike.trim() || 'BR-05-NEW',
              area: area.trim(),
              aadhaarVerified: true,
              dlNumber: 'VERIFIED',
              salary: Number(salary) || 10000,
              onDuty: true,
              assignedOrders: 0,
              cashCollected: 0,
            },
            ...boys,
          ];
          setBoys(next);
          saveSellerDeliveryBoys(next);
          setName('');
          setPhone('');
          setBike('');
          onToast('Delivery boy added to fleet!');
        }}
        className="grid grid-cols-2 gap-2.5 rounded-2xl border border-[#F2DCE6] bg-white p-4 sm:grid-cols-6"
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Boy Name" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
        <input value={bike} onChange={(e) => setBike(e.target.value)} placeholder="Bike No." className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
        <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Area" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
        <input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="Salary ₹" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs" />
        <button type="submit" className="cursor-pointer rounded-xl bg-[#6D28D9] py-2 text-xs font-bold text-white">
          + Add Boy
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {boys.map((b) => (
          <div key={b.id} className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3E8FF] text-[#6D28D9]">
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-[#2B2B2B]">{b.name}</p>
                  <p className="text-xs text-[#66585E]">{b.bikeNumber} · {b.area}</p>
                  <p className="text-[11px] text-emerald-700">✓ Aadhaar &amp; DL · Salary {formatINR(b.salary)}/mo</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = boys.map((x) => (x.id === b.id ? { ...x, onDuty: !x.onDuty } : x));
                  setBoys(next);
                  saveSellerDeliveryBoys(next);
                }}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold ${
                  b.onDuty ? 'bg-emerald-600 text-white' : 'bg-[#F2E0E8] text-[#5E4F55]'
                }`}
              >
                {b.onDuty ? 'ON DUTY' : 'OFF'}
              </button>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F7E8EF] pt-3 text-xs">
              <span>Assigned: <strong>{b.assignedOrders}</strong> · Cash: <strong className="font-mono">{formatINR(b.cashCollected)}</strong></span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = boys.map((x) => (x.id === b.id ? { ...x, assignedOrders: x.assignedOrders + 1 } : x));
                    setBoys(next);
                    saveSellerDeliveryBoys(next);
                    onToast(`Assigned order to ${b.name}!`);
                  }}
                  className="cursor-pointer rounded-full bg-[#FFF0F6] px-3 py-1 font-bold text-[#D41B5B]"
                >
                  + Assign Order
                </button>
                {b.cashCollected > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = boys.map((x) => (x.id === b.id ? { ...x, cashCollected: 0 } : x));
                      setBoys(next);
                      saveSellerDeliveryBoys(next);
                      onToast(`Settled cash from ${b.name}.`);
                    }}
                    className="cursor-pointer rounded-full bg-emerald-600 px-3 py-1 font-bold text-white"
                  >
                    Settle Cash
                  </button>
                )}
                <a href={`tel:${b.phone}`} className="rounded-full bg-[#2B2B2B] p-1.5 text-white" aria-label="Call delivery boy">
                  <Phone className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== 13. CUSTOMERS CRM TAB ==================== */
export function SellerCustomersTab({
  orders,
  blocked,
  setBlocked,
  onToast,
}: {
  orders: Order[];
  blocked: string[];
  setBlocked: (b: string[]) => void;
  onToast: (m: string) => void;
}) {
  const [search, setSearch] = useState('');
  const map = new Map<string, { name: string; phone: string; city: string; count: number; spent: number }>();
  for (const o of orders) {
    const key = o.shippingPhone || o.customerName;
    const prev = map.get(key) || { name: o.customerName, phone: o.shippingPhone, city: o.shippingCity, count: 0, spent: 0 };
    map.set(key, { ...prev, count: prev.count + 1, spent: prev.spent + o.total });
  }
  const list = Array.from(map.values()).filter(
    (c) => !search.trim() || c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">My Customers &amp; Repeat CRM (241–260)</h1>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or phone..."
          className="rounded-full border border-[#E7CED9] bg-white px-4 py-1.5 text-xs"
        />
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-[#F2DCE6] bg-white p-10 text-center text-sm text-[#66585E]">
          <Users className="mx-auto h-9 w-9 text-[#C9A8B7]" />
          <p className="mt-2">Customers will appear automatically as orders arrive.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {list.map((c) => {
            const isBlocked = blocked.includes(c.phone || c.name);
            return (
              <div key={c.phone || c.name} className="rounded-2xl border border-[#F2DCE6] bg-white p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-[#2B2B2B]">
                      {c.name}{' '}
                      <span className="ml-1 rounded-full bg-[#FFF0F6] px-2 py-0.5 text-[10px] font-bold text-[#D41B5B]">
                        {c.count > 1 ? 'Repeat' : 'New'}
                      </span>
                    </p>
                    <p className="text-xs text-[#66585E]">{c.phone} · {c.city}</p>
                    <p className="mt-1 font-mono text-xs font-bold text-emerald-700">
                      {c.count} orders · {formatINR(c.spent)} total
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const id = c.phone || c.name;
                      const next = isBlocked ? blocked.filter((x) => x !== id) : [...blocked, id];
                      setBlocked(next);
                      saveBlockedCustomers(next);
                      onToast(isBlocked ? `${c.name} unblocked.` : `${c.name} blocked.`);
                    }}
                    className="cursor-pointer rounded-full border border-red-200 px-3 py-1 text-[11px] font-semibold text-red-600"
                  >
                    {isBlocked ? 'Unblock' : 'Block'}
                  </button>
                </div>
                <div className="mt-3 flex gap-2">
                  <a
                    href={`https://wa.me/${c.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Namaste ${c.name}! BV Shop special offer: Use code BVSHOP50 for FLAT ₹50 OFF.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white"
                  >
                    Send Coupon WA
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ==================== 18. MULTI-CHANNEL CHAT CENTER ==================== */
export function SellerChatCenterTab({
  chats,
  setChats,
  settings,
  sellerId = 'bv_official_store',
  sellerName = 'BV Shop Official',
  onToast,
}: {
  chats: SellerChatMsg[];
  setChats: (c: SellerChatMsg[]) => void;
  settings: SellerExtendedSettings;
  sellerId?: string;
  sellerName?: string;
  onToast: (m: string) => void;
}) {
  const [channel, setChannel] = useState<SellerChatMsg['channel']>('Customer');
  const [draft, setDraft] = useState('');
  const [directSellerThreads, setDirectSellerThreads] = useState<DirectChatThread[]>(() =>
    getSellerThreads(sellerId)
  );
  const [directAdminThread, setDirectAdminThread] = useState<DirectChatThread | null>(
    () => getAdminSupportThreads().find((t) => t.id === buildAdminThreadId(sellerId, 'seller')) || null
  );
  const [activeCustomerThreadId, setActiveCustomerThreadId] = useState<string>('');

  useEffect(() => {
    const sync = () => {
      setDirectSellerThreads(getSellerThreads(sellerId));
      setDirectAdminThread(
        getAdminSupportThreads().find((t) => t.id === buildAdminThreadId(sellerId, 'seller')) || null
      );
    };
    sync();
    window.addEventListener(DIRECT_CHAT_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DIRECT_CHAT_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [sellerId]);

  const activeDirectThread =
    directSellerThreads.find((t) => t.id === activeCustomerThreadId) || directSellerThreads[0] || null;

  const sendMsg = (text: string) => {
    if (!text.trim()) return;
    if (channel === 'Customer' && activeDirectThread) {
      sendDirectMessage({
        threadId: activeDirectThread.id,
        scope: 'seller',
        sellerId: activeDirectThread.sellerId || sellerId,
        sellerName: activeDirectThread.sellerName || sellerName,
        customerId: activeDirectThread.customerId,
        customerName: activeDirectThread.customerName,
        senderRole: 'seller',
        senderName: sellerName,
        text: text.trim(),
      });
      setDirectSellerThreads(getSellerThreads(sellerId));
      setDraft('');
      onToast(`Replied directly to ${activeDirectThread.customerName}!`);
      return;
    }
    if (channel === 'Admin') {
      const threadId = buildAdminThreadId(sellerId, 'seller');
      sendDirectMessage({
        threadId,
        scope: 'admin',
        customerId: sellerId,
        customerName: `Seller: ${sellerName}`,
        senderRole: 'seller',
        senderName: sellerName,
        text: text.trim(),
      });
      setDirectAdminThread(getAdminSupportThreads().find((t) => t.id === threadId) || null);
      setDraft('');
      onToast('Sent to separate BV Admin Support inbox!');
      return;
    }
    const next: SellerChatMsg[] = [
      ...chats,
      {
        id: `msg-${Date.now()}`,
        channel,
        sender: 'You (Seller)',
        text: text.trim(),
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      },
    ];
    setChats(next);
    saveSellerChats(next);
    setDraft('');
    onToast(`Sent to ${channel}!`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold">Separated Seller &amp; Admin Chat Center (341–360)</h1>
          <p className="text-xs text-[#66585E]">
            Sirf aapke products ke customers ke messages <strong>Customer</strong> tab me aate hain — <strong>Admin</strong> chat bilkul alag hai.
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          Auto-Reply: {settings.autoReplyEnabled ? 'ON' : 'OFF'}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {(['Customer', 'Admin', 'Delivery Boy', 'Supplier'] as const).map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => setChannel(ch)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold ${
              channel === ch ? 'bg-[#6D28D9] text-white' : 'bg-white text-[#5A4B51] ring-1 ring-[#F2DCE6]'
            }`}
          >
            <MessageSquare className="mr-1 inline h-3.5 w-3.5" />
            {ch}
            {ch === 'Customer' && directSellerThreads.length > 0 ? ` (${directSellerThreads.length})` : ''}
            {ch === 'Admin' && directAdminThread ? ` (${directAdminThread.messages.length})` : ''}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
        {channel === 'Customer' && directSellerThreads.length > 0 && (
          <div className="mb-3 flex gap-2 overflow-x-auto border-b border-[#F7E8EF] pb-2.5">
            {directSellerThreads.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveCustomerThreadId(t.id)}
                className={`shrink-0 cursor-pointer rounded-xl border px-3 py-1.5 text-left text-[11px] ${
                  activeDirectThread?.id === t.id
                    ? 'border-[#6D28D9] bg-[#F3E8FF] font-bold text-[#6D28D9]'
                    : 'border-[#F2DCE6] bg-[#FFFAFC] text-[#52454B]'
                }`}
              >
                <p>{t.customerName}</p>
                {t.lastProductTitle && (
                  <p className="max-w-[160px] truncate text-[10px] opacity-75">{t.lastProductTitle}</p>
                )}
              </button>
            ))}
          </div>
        )}

        <div className="bv-scroll max-h-80 space-y-2.5 overflow-y-auto pb-3">
          {channel === 'Customer' && activeDirectThread ? (
            activeDirectThread.messages.map((m) => (
              <div
                key={m.id}
                className={`max-w-md rounded-2xl px-4 py-2.5 text-xs ${
                  m.senderRole === 'seller'
                    ? 'ml-auto bg-[#6D28D9] text-white'
                    : 'bg-[#FFF5F9] text-[#2B2B2B]'
                }`}
              >
                <p className="font-bold opacity-80">{m.senderName} · {m.time}</p>
                {m.productTitle && <p className="text-[10px] opacity-80">Product: {m.productTitle}</p>}
                <p className="mt-0.5">{m.text}</p>
              </div>
            ))
          ) : channel === 'Admin' && directAdminThread ? (
            directAdminThread.messages.map((m) => (
              <div
                key={m.id}
                className={`max-w-md rounded-2xl px-4 py-2.5 text-xs ${
                  m.senderRole === 'seller'
                    ? 'ml-auto bg-[#6D28D9] text-white'
                    : 'bg-[#0D1020] text-white'
                }`}
              >
                <p className="font-bold opacity-80">{m.senderName} · {m.time}</p>
                <p className="mt-0.5">{m.text}</p>
              </div>
            ))
          ) : (
            chats
              .filter((m) => m.channel === channel)
              .map((m) => (
                <div
                  key={m.id}
                  className={`max-w-md rounded-2xl px-4 py-2.5 text-xs ${
                    m.sender.startsWith('You')
                      ? 'ml-auto bg-[#6D28D9] text-white'
                      : 'bg-[#FFF5F9] text-[#2B2B2B]'
                  }`}
                >
                  <p className="font-bold opacity-80">{m.sender} · {m.time}</p>
                  <p className="mt-0.5">{m.text}</p>
                </div>
              ))
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-[#F7E8EF] py-2.5">
          {[
            'Order packed hai, pickup ready!',
            'Use BVSHOP50 for FLAT ₹50 OFF!',
            'Delivery boy 15 min me pahunchenge.',
          ].map((tpl) => (
            <button
              key={tpl}
              type="button"
              onClick={() => sendMsg(tpl)}
              className="cursor-pointer rounded-full bg-[#F3E8FF] px-3 py-1 text-[11px] font-semibold text-[#6D28D9]"
            >
              {tpl}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMsg(draft);
          }}
          className="flex gap-2"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message ${channel}...`}
            className="flex-1 rounded-full border border-[#E7CED9] px-4 py-2 text-xs outline-none focus:border-[#6D28D9]"
          />
          <button type="submit" className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#D41B5B] px-5 py-2 text-xs font-bold text-white">
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

/* ==================== 23. POS BILLING, B2B & STAFF MANAGEMENT ==================== */
export function SellerPosAdvanceTab({
  bills,
  setBills,
  staff,
  setStaff,
  onToast,
}: {
  bills: PosBillRecord[];
  setBills: (b: PosBillRecord[]) => void;
  staff: SellerStaffMember[];
  setStaff: (s: SellerStaffMember[]) => void;
  onToast: (m: string) => void;
}) {
  const [cust, setCust] = useState('Walk-in Customer');
  const [phone, setPhone] = useState('');
  const [mode, setMode] = useState<PosBillRecord['mode']>('POS Walk-in');
  const [summary, setSummary] = useState('');
  const [total, setTotal] = useState('');

  const [stfName, setStfName] = useState('');
  const [stfPhone, setStfPhone] = useState('');
  const [stfRole, setStfRole] = useState<SellerStaffMember['role']>('Packer');
  const [branch, setBranch] = useState('Parewa Main Branch');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* POS / Barcode / Wholesale B2B Billing */}
      <div className="space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">POS, Barcode &amp; B2B Billing (441–460)</h2>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'bv-seller-pos-bills.csv',
                bills.map((b) => ({ Bill: b.billNo, Customer: b.customerName, Mode: b.mode, Total: b.total, Date: b.date }))
              )
            }
            className="cursor-pointer rounded-full border border-[#E7CED9] px-3 py-1 text-[11px] font-bold"
          >
            Export CSV
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!total || Number(total) <= 0) return;
            const next: PosBillRecord[] = [
              {
                id: `pos-${Date.now()}`,
                billNo: `POS-${String(Date.now()).slice(-4)}`,
                customerName: cust.trim() || 'Walk-in',
                phone: phone.trim() || '—',
                mode,
                total: Number(total),
                itemsSummary: summary.trim() || 'Counter Sale',
                date: new Date().toLocaleDateString('en-IN'),
              },
              ...bills,
            ];
            setBills(next);
            savePosBills(next);
            setSummary('');
            setTotal('');
            onToast(`Bill ${next[0].billNo} created!`);
          }}
          className="space-y-2.5"
        >
          <div className="grid grid-cols-2 gap-2">
            <input value={cust} onChange={(e) => setCust(e.target.value)} placeholder="Customer / Shop" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={mode} onChange={(e) => setMode(e.target.value as PosBillRecord['mode'])} className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-xs">
              <option>POS Walk-in</option>
              <option>Barcode Bill</option>
              <option>Phone Order</option>
              <option>Wholesale B2B</option>
            </select>
            <input type="number" required value={total} onChange={(e) => setTotal(e.target.value)} placeholder="Total ₹" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs" />
          </div>
          <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Items / Barcode (e.g. Serum x2, Rice 5kg)" className="w-full rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
          <button type="submit" className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#6D28D9] py-2.5 text-xs font-bold text-white">
            <Printer className="h-3.5 w-3.5" />
            Generate Quick Bill
          </button>
        </form>

        <div className="divide-y divide-[#F7E8EF] text-xs">
          {bills.map((b) => (
            <div key={b.id} className="flex items-center justify-between py-2">
              <div>
                <p className="font-mono font-bold">{b.billNo} · {b.customerName} <span className="text-[#6D28D9]">({b.mode})</span></p>
                <p className="text-[#66585E]">{b.itemsSummary} · {b.date}</p>
              </div>
              <span className="font-mono font-bold text-emerald-700">{formatINR(b.total)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Multi-Branch & Staff Manager */}
      <div className="space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-5">
        <h2 className="font-display text-xl font-bold">Branches &amp; Staff Roles (446–456)</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!stfName.trim()) return;
            const next: SellerStaffMember[] = [
              {
                id: `stf-${Date.now()}`,
                name: stfName.trim(),
                phone: stfPhone.trim() || '—',
                role: stfRole,
                branch,
                active: true,
              },
              ...staff,
            ];
            setStaff(next);
            saveSellerStaff(next);
            setStfName('');
            setStfPhone('');
            onToast(`Added ${stfName} as ${stfRole}!`);
          }}
          className="grid grid-cols-2 gap-2"
        >
          <input value={stfName} onChange={(e) => setStfName(e.target.value)} placeholder="Staff Name" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
          <input value={stfPhone} onChange={(e) => setStfPhone(e.target.value)} placeholder="Phone" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
          <select value={stfRole} onChange={(e) => setStfRole(e.target.value as SellerStaffMember['role'])} className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-xs">
            <option>Manager</option>
            <option>Packer</option>
            <option>Cashier</option>
            <option>Delivery</option>
          </select>
          <input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="Branch" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
          <button type="submit" className="col-span-2 cursor-pointer rounded-full bg-[#D41B5B] py-2 text-xs font-bold text-white">
            + Add Staff Member
          </button>
        </form>

        <div className="divide-y divide-[#F7E8EF] text-xs">
          {staff.map((st) => (
            <div key={st.id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-bold text-[#2B2B2B]">{st.name} · <span className="text-[#6D28D9]">{st.role}</span></p>
                <p className="text-[#66585E]">{st.branch} · {st.phone}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = staff.map((x) => (x.id === st.id ? { ...x, active: !x.active } : x));
                    setStaff(next);
                    saveSellerStaff(next);
                  }}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    st.active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {st.active ? 'Active' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = staff.filter((x) => x.id !== st.id);
                    setStaff(next);
                    saveSellerStaff(next);
                  }}
                  className="cursor-pointer text-red-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==================== 25 x 20 = 500 FEATURES DIRECTORY DRAWER ==================== */
export function Features500Drawer({
  open,
  onClose,
  onJumpToFeature,
}: {
  open: boolean;
  onClose: () => void;
  onJumpToFeature: (tab: SellerFeatureGroup['actionTab']) => void;
}) {
  const [query, setQuery] = useState('');
  if (!open) return null;

  const q = query.trim().toLowerCase();
  const groups = SELLER_500_CATEGORIES.filter(
    (g) => !q || g.title.toLowerCase().includes(q) || g.features.some((f) => f.toLowerCase().includes(q))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#E6D9F5] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#E91E63] px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
                <Sparkles className="h-5 w-5" />
                Seller Panel — 500 Features (25 × 20)
              </h2>
              <p className="text-xs text-purple-100">
                BV SHOP · Parewa, Shikarganj, 845418, Motihari, Bihar · Tap any module to jump live
              </p>
            </div>
            <button type="button" onClick={onClose} className="cursor-pointer rounded-full p-1.5 hover:bg-white/20">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6D28D9]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any of 500 Seller features (e.g. KYC, GST, Barcode, Supplier, POS, Ting, Return)..."
              className="w-full rounded-full bg-white py-2 pl-9 pr-4 text-xs font-medium text-[#2B2B2B] outline-none"
            />
          </div>
        </div>

        <div className="bv-scroll grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((grp) => (
            <div key={grp.num} className="flex flex-col rounded-2xl border border-[#EFE2F8] bg-[#FAF7FF] p-4">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#9333EA] px-3 py-1.5 text-white">
                <span className="text-xs font-bold">
                  {grp.num}. {grp.title} ({grp.range})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToFeature(grp.actionTab);
                    onClose();
                  }}
                  className="cursor-pointer rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#6D28D9]"
                >
                  Open →
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {grp.features.map((feat) => (
                  <span
                    key={feat}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      q && feat.toLowerCase().includes(q)
                        ? 'bg-[#6D28D9] text-white'
                        : 'bg-white text-[#52454B] ring-1 ring-[#E6D9F5]'
                    }`}
                  >
                    <CheckCircle2 className="h-2.5 w-2.5 shrink-0 text-emerald-600" />
                    {feat}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Re-export Bell/ShieldCheck icon usage guard
export const _SELLER_HUB_ICON_REFS = { Bell, ShieldCheck };
