import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Ban,
  Bot,
  Building2,
  CheckCircle2,
  Download,
  FileText,
  Gift,
  Layers,
  MapPin,
  Megaphone,
  MessageSquareWarning,
  Plus,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Users2,
  Wallet,
  X,
} from 'lucide-react';
import { downloadCsv } from '../../lib/exportCsv';
import { formatINR } from '../../lib/firestoreService';
import {
  ADMIN_800_CATEGORIES,
  DEFAULT_ADMIN_EXTENDED_SETTINGS,
  TOTAL_ADMIN_FEATURES_COUNT,
  exportAdminFullBackupJson,
  importAdminFullBackupJson,
  loadCampaigns,
  loadCategories,
  loadCollections,
  loadComplaints,
  loadDocs,
  loadFraudRules,
  loadHubs,
  loadPincodes,
  loadReturns,
  loadStaff,
  loadWalletEntries,
  saveCampaigns,
  saveCategories,
  saveCollections,
  saveComplaints,
  saveDocs,
  saveFraudRules,
  saveHubs,
  savePincodes,
  saveReturns,
  saveStaff,
  saveWalletEntries,
  type AdminCategoryItem,
  type AdminCollectionEntry,
  type AdminComplaintItem,
  type AdminContentLegalDoc,
  type AdminExtendedSettings,
  type AdminFraudRule,
  type AdminHubWarehouse,
  type AdminMarketingCampaign,
  type AdminPincodeRule,
  type AdminReturnItem,
  type AdminStaffRecord,
  type AdminTabExtended,
  type AdminWalletEntry,
  type CategoryCommissionMap,
} from '../../lib/adminHub';

interface CommonProps {
  darkMode: boolean;
  onToast: (msg: string) => void;
}

const cardCls = (dark: boolean) =>
  dark
    ? 'rounded-2xl border border-slate-700 bg-slate-900 text-slate-100'
    : 'rounded-2xl border border-[#DCE2F0] bg-white text-[#141932]';

const inputCls = (dark: boolean) =>
  dark
    ? 'w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-100 placeholder-slate-400 focus:border-blue-500 focus:outline-none'
    : 'w-full rounded-xl border border-[#DCE2F0] bg-white px-3 py-2 text-xs text-[#141932] placeholder-slate-400 focus:border-blue-500 focus:outline-none';

const subtleText = (dark: boolean) => (dark ? 'text-slate-400' : 'text-slate-500');
const headRow = (dark: boolean) =>
  dark
    ? 'border-b border-slate-700 bg-slate-800/80 text-xs font-semibold text-slate-300'
    : 'border-b border-[#DCE2F0] bg-[#F8FAFE] text-xs font-semibold text-slate-600';
const bodyDiv = (dark: boolean) => (dark ? 'divide-y divide-slate-800' : 'divide-y divide-[#EEF1F8]');

/* -------------------------------------------------------------------------- */
/* 1. RETURN ADMIN TAB (Section 9: 161-180)                                   */
/* -------------------------------------------------------------------------- */
export function AdminReturnsTab({
  darkMode,
  onToast,
  deliveryBoyNames,
}: CommonProps & { deliveryBoyNames: string[] }) {
  const [items, setItems] = useState<AdminReturnItem[]>(() => loadReturns());
  const [filter, setFilter] = useState<'All' | AdminReturnItem['status']>('All');
  const [orderId, setOrderId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [productName, setProductName] = useState('');
  const [reason, setReason] = useState('Damaged in transit');
  const [refundAmount, setRefundAmount] = useState('0');
  const [lossAmount, setLossAmount] = useState('0');

  const update = (next: AdminReturnItem[]) => {
    setItems(next);
    saveReturns(next);
  };

  const filtered = filter === 'All' ? items : items.filter((r) => r.status === filter);
  const totalRefunded = items
    .filter((r) => r.status === 'Refunded')
    .reduce((s, r) => s + r.refundAmount, 0);
  const totalLoss = items.reduce((s, r) => s + r.lossAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <RotateCcw className="h-5 w-5 text-rose-500" />
            Return Admin &amp; Loss Tracker
          </h1>
          <p className={`text-xs ${subtleText(darkMode)}`}>
            Pickup boy assignment, damage inspection, Accept/Reject/Refund/Exchange &amp; loss calculation.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              'bv-admin-returns.csv',
              items.map((r) => ({
                Order: r.orderId,
                Customer: r.customerName,
                Product: r.productName,
                Reason: r.reason,
                PickupBoy: r.pickupBoy,
                DamageCheck: r.damageCheck,
                Status: r.status,
                RefundINR: r.refundAmount,
                LossINR: r.lossAmount,
              }))
            )
          }
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Download className="h-3.5 w-3.5" />
          Export Returns CSV
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Returns', value: String(items.length), tone: 'text-blue-600' },
          { label: 'Pending / Scheduled', value: String(items.filter((i) => i.status === 'Requested' || i.status === 'Pickup Scheduled').length), tone: 'text-amber-600' },
          { label: 'Total Refunded', value: formatINR(totalRefunded), tone: 'text-rose-600' },
          { label: 'Calculated Loss', value: formatINR(totalLoss), tone: 'text-red-600' },
        ].map((k) => (
          <div key={k.label} className={`${cardCls(darkMode)} p-4`}>
            <p className={`text-xs ${subtleText(darkMode)}`}>{k.label}</p>
            <p className={`mt-1 font-mono text-xl font-bold ${k.tone}`}>{k.value}</p>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!orderId.trim() || !customerName.trim() || !productName.trim()) return;
          const next: AdminReturnItem[] = [
            {
              id: `ret-${Date.now()}`,
              orderId: orderId.trim().toUpperCase(),
              customerName: customerName.trim(),
              customerPhone: '—',
              productName: productName.trim(),
              reason: reason.trim() || 'Requested return',
              pickupBoy: deliveryBoyNames[0] || 'Unassigned',
              damageCheck: 'Pending',
              status: 'Requested',
              refundAmount: Math.max(0, Number(refundAmount) || 0),
              lossAmount: Math.max(0, Number(lossAmount) || 0),
              date: new Date().toISOString().slice(0, 10),
            },
            ...items,
          ];
          update(next);
          setOrderId('');
          setCustomerName('');
          setProductName('');
          setRefundAmount('0');
          setLossAmount('0');
          onToast('Return entry added.');
        }}
        className={`${cardCls(darkMode)} grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-6`}
      >
        <input value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="Order ID (ORD-845...)" className={inputCls(darkMode)} required />
        <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer Name" className={inputCls(darkMode)} required />
        <input value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="Product Name" className={inputCls(darkMode)} required />
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" className={inputCls(darkMode)} />
        <div className="flex gap-2">
          <input type="number" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} placeholder="Refund ₹" className={inputCls(darkMode)} />
          <input type="number" value={lossAmount} onChange={(e) => setLossAmount(e.target.value)} placeholder="Loss ₹" className={inputCls(darkMode)} />
        </div>
        <button type="submit" className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700">
          <Plus className="h-3.5 w-3.5" />
          Add Return
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {(['All', 'Requested', 'Pickup Scheduled', 'Approved', 'Rejected', 'Refunded', 'Exchanged'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold ${
              filter === st
                ? 'bg-blue-600 text-white'
                : darkMode
                ? 'bg-slate-800 text-slate-300'
                : 'bg-white text-slate-700 ring-1 ring-[#DCE2F0]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className={`${cardCls(darkMode)} overflow-x-auto`}>
        <table className="w-full text-left text-xs">
          <thead className={headRow(darkMode)}>
            <tr>
              <th className="px-4 py-3">Order / Product</th>
              <th className="px-4 py-3">Customer / Reason</th>
              <th className="px-4 py-3">Pickup Boy</th>
              <th className="px-4 py-3">Damage Check</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Refund / Loss</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className={bodyDiv(darkMode)}>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">
                  <p className="font-mono font-bold">{r.orderId}</p>
                  <p className={subtleText(darkMode)}>{r.productName}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold">{r.customerName}</p>
                  <p className={subtleText(darkMode)}>{r.reason}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={r.pickupBoy}
                    onChange={(e) => {
                      update(items.map((x) => (x.id === r.id ? { ...x, pickupBoy: e.target.value, status: 'Pickup Scheduled' } : x)));
                      onToast(`Pickup boy assigned to ${r.orderId}`);
                    }}
                    className={inputCls(darkMode)}
                  >
                    <option value="Unassigned">Unassigned</option>
                    {deliveryBoyNames.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                    <option value="Raju Rider">Raju Rider</option>
                    <option value="Manoj Express">Manoj Express</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={r.damageCheck}
                    onChange={(e) => update(items.map((x) => (x.id === r.id ? { ...x, damageCheck: e.target.value as AdminReturnItem['damageCheck'] } : x)))}
                    className={inputCls(darkMode)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Good Condition">Good Condition</option>
                    <option value="Damaged">Damaged</option>
                    <option value="Missing Item">Missing Item</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={r.status}
                    onChange={(e) => {
                      update(items.map((x) => (x.id === r.id ? { ...x, status: e.target.value as AdminReturnItem['status'] } : x)));
                      onToast(`${r.orderId} marked ${e.target.value}`);
                    }}
                    className={inputCls(darkMode)}
                  >
                    <option value="Requested">Requested</option>
                    <option value="Pickup Scheduled">Pickup Scheduled</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Refunded">Refunded</option>
                    <option value="Exchanged">Exchanged</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  <p>{formatINR(r.refundAmount)}</p>
                  <p className="text-[11px] text-rose-500">Loss {formatINR(r.lossAmount)}</p>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      update(items.filter((x) => x.id !== r.id));
                      onToast('Return entry deleted.');
                    }}
                    className="cursor-pointer text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="inline h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. STAFF, HUB & LOGISTICS TAB (Sections 12, 33, 34)                        */
/* -------------------------------------------------------------------------- */
export function AdminStaffAndHubTab({ darkMode, onToast }: CommonProps) {
  const [staff, setStaff] = useState<AdminStaffRecord[]>(() => loadStaff());
  const [hubs, setHubs] = useState<AdminHubWarehouse[]>(() => loadHubs());
  const [roleFilter, setRoleFilter] = useState<'All' | AdminStaffRecord['role']>('All');
  const [sName, setSName] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sRole, setSRole] = useState<AdminStaffRecord['role']>('Hub');
  const [sSalary, setSSalary] = useState('12000');

  const [hName, setHName] = useState('');
  const [hAddress, setHAddress] = useState('');
  const [hPin, setHPin] = useState('845418');
  const [hManager, setHManager] = useState('');
  const [hRent, setHRent] = useState('10000');

  const persistStaff = (next: AdminStaffRecord[]) => {
    setStaff(next);
    saveStaff(next);
  };
  const persistHubs = (next: AdminHubWarehouse[]) => {
    setHubs(next);
    saveHubs(next);
  };

  const filteredStaff = roleFilter === 'All' ? staff : staff.filter((s) => s.role === roleFilter);
  const totalPayroll = staff.reduce((s, m) => s + m.salary, 0);
  const totalHubStock = hubs.reduce((s, h) => s + h.stockCount, 0);
  const totalHubRent = hubs.reduce((s, h) => s + h.rentExpense, 0);
  const totalVehicles = hubs.reduce((s, h) => s + h.vehiclesCount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Users2 className="h-5 w-5 text-blue-600" />
            Staff, Hubs &amp; Logistics Control
          </h1>
          <p className={`text-xs ${subtleText(darkMode)}`}>
            Staff roles (Super/Hub/Call/Packer/Driver/Accounts/Read), duty ON/OFF, salary, leave &amp; warehouses.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              'bv-admin-staff.csv',
              staff.map((s) => ({
                Name: s.name,
                Phone: s.phone,
                Role: s.role,
                Hub: s.hub,
                Duty: s.dutyOn ? 'ON' : 'OFF',
                Salary: s.salary,
                PresentDays: s.presentDays,
                Leaves: s.leaveCount,
              }))
            )
          }
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Download className="h-3.5 w-3.5" />
          Export Staff CSV
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'On-Duty Staff', value: `${staff.filter((s) => s.dutyOn).length}/${staff.length}`, tone: 'text-emerald-600' },
          { label: 'Monthly Payroll', value: formatINR(totalPayroll), tone: 'text-blue-600' },
          { label: 'Total Hub Stock', value: `${totalHubStock.toLocaleString()} units`, tone: 'text-indigo-600' },
          { label: 'Hub Rent / Fleet', value: `${formatINR(totalHubRent)} · ${totalVehicles} bikes`, tone: 'text-amber-600' },
        ].map((k) => (
          <div key={k.label} className={`${cardCls(darkMode)} p-4`}>
            <p className={`text-xs ${subtleText(darkMode)}`}>{k.label}</p>
            <p className={`mt-1 font-mono text-lg font-bold ${k.tone}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Staff Add */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!sName.trim() || !sPhone.trim()) return;
          persistStaff([
            {
              id: `stf-${Date.now()}`,
              name: sName.trim(),
              phone: sPhone.trim(),
              email: `${sName.trim().toLowerCase().replace(/\s+/g, '.')}@bvshop.in`,
              role: sRole,
              hub: hubs[0]?.name || 'Parewa Main Hub',
              dutyOn: true,
              salary: Math.max(0, Number(sSalary) || 0),
              leaveCount: 0,
              presentDays: 1,
              status: 'Active',
            },
            ...staff,
          ]);
          setSName('');
          setSPhone('');
          onToast('Staff member added.');
        }}
        className={`${cardCls(darkMode)} grid grid-cols-1 gap-3 p-5 sm:grid-cols-5`}
      >
        <input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Staff Full Name" className={inputCls(darkMode)} required />
        <input value={sPhone} onChange={(e) => setSPhone(e.target.value)} placeholder="Phone Number" className={inputCls(darkMode)} required />
        <select value={sRole} onChange={(e) => setSRole(e.target.value as AdminStaffRecord['role'])} className={inputCls(darkMode)}>
          {(['Super', 'Hub', 'Call', 'Packer', 'Driver', 'Accounts', 'Read'] as const).map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <input type="number" value={sSalary} onChange={(e) => setSSalary(e.target.value)} placeholder="Salary ₹" className={inputCls(darkMode)} />
        <button type="submit" className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700">
          <Plus className="h-3.5 w-3.5" />
          Add Staff
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {(['All', 'Super', 'Hub', 'Call', 'Packer', 'Driver', 'Accounts', 'Read'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleFilter(r)}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold ${
              roleFilter === r
                ? 'bg-indigo-600 text-white'
                : darkMode
                ? 'bg-slate-800 text-slate-300'
                : 'bg-white text-slate-700 ring-1 ring-[#DCE2F0]'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <div className={`${cardCls(darkMode)} overflow-x-auto`}>
        <table className="w-full text-left text-xs">
          <thead className={headRow(darkMode)}>
            <tr>
              <th className="px-4 py-3">Staff</th>
              <th className="px-4 py-3">Role / Hub</th>
              <th className="px-4 py-3">Duty</th>
              <th className="px-4 py-3">Attendance / Leave</th>
              <th className="px-4 py-3 text-right">Salary</th>
              <th className="px-4 py-3 text-right">Remove</th>
            </tr>
          </thead>
          <tbody className={bodyDiv(darkMode)}>
            {filteredStaff.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{m.name}</p>
                  <p className={`font-mono ${subtleText(darkMode)}`}>{m.phone}</p>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-semibold text-indigo-500">{m.role}</span>
                  <p className={`mt-1 ${subtleText(darkMode)}`}>{m.hub}</p>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => persistStaff(staff.map((x) => (x.id === m.id ? { ...x, dutyOn: !x.dutyOn } : x)))}
                    className={`cursor-pointer rounded-full px-3 py-1 font-bold text-white ${m.dutyOn ? 'bg-emerald-600' : 'bg-slate-500'}`}
                  >
                    {m.dutyOn ? 'ON Duty' : 'OFF Duty'}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => persistStaff(staff.map((x) => (x.id === m.id ? { ...x, presentDays: x.presentDays + 1 } : x)))}
                      className="cursor-pointer rounded-lg bg-emerald-500/15 px-2 py-1 font-mono font-semibold text-emerald-600"
                    >
                      P: {m.presentDays} +
                    </button>
                    <button
                      type="button"
                      onClick={() => persistStaff(staff.map((x) => (x.id === m.id ? { ...x, leaveCount: x.leaveCount + 1 } : x)))}
                      className="cursor-pointer rounded-lg bg-amber-500/15 px-2 py-1 font-mono font-semibold text-amber-600"
                    >
                      L: {m.leaveCount} +
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-mono font-semibold">{formatINR(m.salary)}</td>
                <td className="px-4 py-3 text-right">
                  {m.role !== 'Super' && (
                    <button
                      type="button"
                      onClick={() => persistStaff(staff.filter((x) => x.id !== m.id))}
                      className="cursor-pointer text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="inline h-4 w-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Hubs & Warehouses */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold flex items-center gap-2">
          <Building2 className="h-5 w-5 text-amber-600" />
          Hubs, Warehouses &amp; Logistics
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!hName.trim() || !hPin.trim()) return;
            persistHubs([
              {
                id: `hub-${Date.now()}`,
                name: hName.trim(),
                address: hAddress.trim() || 'East Champaran, Bihar',
                pincode: hPin.trim(),
                manager: hManager.trim() || 'Assigned Manager',
                stockCount: 0,
                staffCount: 2,
                vehiclesCount: 1,
                rentExpense: Math.max(0, Number(hRent) || 0),
                cctvStatus: 'Online',
              },
              ...hubs,
            ]);
            setHName('');
            setHAddress('');
            setHManager('');
            onToast('New hub added.');
          }}
          className={`${cardCls(darkMode)} grid grid-cols-1 gap-3 p-5 sm:grid-cols-5`}
        >
          <input value={hName} onChange={(e) => setHName(e.target.value)} placeholder="Hub Name" className={inputCls(darkMode)} required />
          <input value={hAddress} onChange={(e) => setHAddress(e.target.value)} placeholder="Address" className={inputCls(darkMode)} />
          <input value={hPin} onChange={(e) => setHPin(e.target.value)} placeholder="Pincode" className={inputCls(darkMode)} required />
          <input value={hManager} onChange={(e) => setHManager(e.target.value)} placeholder="Manager Name" className={inputCls(darkMode)} />
          <div className="flex gap-2">
            <input type="number" value={hRent} onChange={(e) => setHRent(e.target.value)} placeholder="Rent ₹" className={inputCls(darkMode)} />
            <button type="submit" className="cursor-pointer rounded-xl bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700">
              Add
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {hubs.map((h) => (
            <div key={h.id} className={`${cardCls(darkMode)} space-y-2 p-5`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm">{h.name}</h3>
                  <p className={`text-[11px] ${subtleText(darkMode)}`}>{h.address} · <span className="font-mono">{h.pincode}</span></p>
                </div>
                <button
                  type="button"
                  onClick={() => persistHubs(hubs.filter((x) => x.id !== h.id))}
                  className="cursor-pointer text-slate-400 hover:text-red-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                <div><span className={subtleText(darkMode)}>Manager:</span> <span className="font-semibold">{h.manager}</span></div>
                <div><span className={subtleText(darkMode)}>Stock:</span> <span className="font-mono font-semibold">{h.stockCount}</span></div>
                <div><span className={subtleText(darkMode)}>Staff / Fleet:</span> <span className="font-mono font-semibold">{h.staffCount} / {h.vehiclesCount}</span></div>
                <div><span className={subtleText(darkMode)}>Rent:</span> <span className="font-mono font-semibold">{formatINR(h.rentExpense)}</span></div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className={`text-[11px] font-semibold ${subtleText(darkMode)}`}>CCTV Status:</span>
                <button
                  type="button"
                  onClick={() => {
                    const order: AdminHubWarehouse['cctvStatus'][] = ['Online', 'Offline', 'Maintenance'];
                    const next = order[(order.indexOf(h.cctvStatus) + 1) % order.length];
                    persistHubs(hubs.map((x) => (x.id === h.id ? { ...x, cctvStatus: next } : x)));
                  }}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white ${
                    h.cctvStatus === 'Online' ? 'bg-emerald-600' : h.cctvStatus === 'Offline' ? 'bg-red-600' : 'bg-amber-600'
                  }`}
                >
                  {h.cctvStatus}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. COLLECTION, COMMISSION & ACCOUNTS (Sections 13, 15, 35)                 */
/* -------------------------------------------------------------------------- */
export function AdminCollectionAccountsTab({
  darkMode,
  onToast,
  extSettings,
  onSaveExtSettings,
  liveRevenue,
  pendingPayoutAmount,
}: CommonProps & {
  extSettings: AdminExtendedSettings;
  onSaveExtSettings: (next: AdminExtendedSettings) => void;
  liveRevenue: number;
  pendingPayoutAmount: number;
}) {
  const [entries, setEntries] = useState<AdminCollectionEntry[]>(() => loadCollections());
  const [boyName, setBoyName] = useState('');
  const [route, setRoute] = useState('Parewa (845418)');
  const [expected, setExpected] = useState('');
  const [collected, setCollected] = useState('');
  const [mode, setMode] = useState<AdminCollectionEntry['mode']>('Cash');
  const [commissions, setCommissions] = useState<CategoryCommissionMap>(extSettings.categoryCommissions);

  const persist = (next: AdminCollectionEntry[]) => {
    setEntries(next);
    saveCollections(next);
  };

  const totalCollected = entries.reduce((s, c) => s + c.collectedAmount, 0);
  const totalExpected = entries.reduce((s, c) => s + c.expectedAmount, 0);
  const shortfall = totalExpected - totalCollected;
  const payroll = useMemo(() => loadStaff().reduce((s, m) => s + m.salary, 0), []);
  const hubRent = useMemo(() => loadHubs().reduce((s, h) => s + h.rentExpense, 0), []);
  const returnLoss = useMemo(() => loadReturns().reduce((s, r) => s + r.lossAmount, 0), []);
  const avgComm = Math.round(
    (Object.values(commissions).reduce((s, v) => s + v, 0) / Object.values(commissions).length) * 10
  ) / 10;
  const estCommissionIncome = Math.round((liveRevenue * avgComm) / 100);
  const estGst = Math.round((estCommissionIncome * extSettings.taxGstPercent) / 100);
  const netProfit = estCommissionIncome - returnLoss - Math.round((payroll + hubRent) * 0.25);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Wallet className="h-5 w-5 text-emerald-600" />
            COD Collection, Commission &amp; Accounts
          </h1>
          <p className={`text-xs ${subtleText(darkMode)}`}>
            Daily cash handover from delivery boys, category commission slabs (Grocery 5%, Beauty 10%) &amp; P&amp;L.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              'bv-admin-cash-collection.csv',
              entries.map((c) => ({
                Date: c.date,
                Boy: c.boyName,
                Route: c.route,
                Expected: c.expectedAmount,
                Collected: c.collectedAmount,
                Mode: c.mode,
                Verified: c.verified ? 'Yes' : 'No',
              }))
            )
          }
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <Download className="h-3.5 w-3.5" />
          Export Cash CSV
        </button>
      </div>

      {/* P&L Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Cash Collected', value: formatINR(totalCollected), tone: 'text-emerald-600' },
          { label: 'COD Shortfall', value: formatINR(Math.max(0, shortfall)), tone: shortfall > 0 ? 'text-red-600' : 'text-emerald-600' },
          { label: 'Est. Commission Income', value: formatINR(estCommissionIncome), tone: 'text-blue-600' },
          { label: 'GST Slab Output', value: `${extSettings.taxGstPercent}% · ${formatINR(estGst)}`, tone: 'text-indigo-600' },
        ].map((k) => (
          <div key={k.label} className={`${cardCls(darkMode)} p-4`}>
            <p className={`text-xs ${subtleText(darkMode)}`}>{k.label}</p>
            <p className={`mt-1 font-mono text-lg font-bold ${k.tone}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Category Commission Rates */}
      <div className={`${cardCls(darkMode)} p-5 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">Category Commission Slabs (%)</h2>
            <p className={`text-[11px] ${subtleText(darkMode)}`}>Default Grocery 5% · Beauty 10% · Combos 8%</p>
          </div>
          <button
            type="button"
            onClick={() => {
              onSaveExtSettings({ ...extSettings, categoryCommissions: commissions });
              onToast('Category commission slabs saved.');
            }}
            className="cursor-pointer rounded-full bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Save Slabs
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {(Object.keys(commissions) as (keyof CategoryCommissionMap)[]).map((cat) => (
            <label key={cat} className="space-y-1 text-xs">
              <span className={`font-semibold ${subtleText(darkMode)}`}>{cat} %</span>
              <input
                type="number"
                min={0}
                max={40}
                value={commissions[cat]}
                onChange={(e) =>
                  setCommissions({ ...commissions, [cat]: Math.min(40, Math.max(0, Number(e.target.value) || 0)) })
                }
                className={inputCls(darkMode)}
              />
            </label>
          ))}
        </div>
      </div>

      {/* Record Collection Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!boyName.trim() || !expected) return;
          persist([
            {
              id: `col-${Date.now()}`,
              boyName: boyName.trim(),
              phone: '—',
              route: route.trim() || 'Parewa',
              expectedAmount: Number(expected) || 0,
              collectedAmount: Number(collected || expected) || 0,
              mode,
              verified: false,
              date: new Date().toISOString().slice(0, 10),
            },
            ...entries,
          ]);
          setBoyName('');
          setExpected('');
          setCollected('');
          onToast('COD collection entry recorded.');
        }}
        className={`${cardCls(darkMode)} grid grid-cols-1 gap-3 p-5 sm:grid-cols-6`}
      >
        <input value={boyName} onChange={(e) => setBoyName(e.target.value)} placeholder="Delivery Boy Name" className={inputCls(darkMode)} required />
        <input value={route} onChange={(e) => setRoute(e.target.value)} placeholder="Route / PIN" className={inputCls(darkMode)} />
        <input type="number" value={expected} onChange={(e) => setExpected(e.target.value)} placeholder="Expected ₹" className={inputCls(darkMode)} required />
        <input type="number" value={collected} onChange={(e) => setCollected(e.target.value)} placeholder="Collected ₹" className={inputCls(darkMode)} />
        <select value={mode} onChange={(e) => setMode(e.target.value as AdminCollectionEntry['mode'])} className={inputCls(darkMode)}>
          <option value="Cash">Cash</option>
          <option value="UPI">UPI</option>
          <option value="Bank">Bank</option>
        </select>
        <button type="submit" className="cursor-pointer rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
          Record Handover
        </button>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className={`${cardCls(darkMode)} overflow-x-auto lg:col-span-2`}>
          <table className="w-full text-left text-xs">
            <thead className={headRow(darkMode)}>
              <tr>
                <th className="px-4 py-3">Date / Boy</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3 text-right">Expected / Collected</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3 text-right">Verify</th>
              </tr>
            </thead>
            <tbody className={bodyDiv(darkMode)}>
              {entries.map((c) => {
                const diff = c.expectedAmount - c.collectedAmount;
                return (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{c.boyName}</p>
                      <p className={`font-mono ${subtleText(darkMode)}`}>{c.date}</p>
                    </td>
                    <td className="px-4 py-3">{c.route}</td>
                    <td className="px-4 py-3 text-right font-mono">
                      <p>{formatINR(c.collectedAmount)} / {formatINR(c.expectedAmount)}</p>
                      {diff > 0 && <p className="text-[11px] text-red-500">Short {formatINR(diff)}</p>}
                    </td>
                    <td className="px-4 py-3">{c.mode}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => persist(entries.map((x) => (x.id === c.id ? { ...x, verified: !x.verified } : x)))}
                        className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold text-white ${
                          c.verified ? 'bg-emerald-600' : 'bg-amber-500'
                        }`}
                      >
                        {c.verified ? 'Verified' : 'Verify'}
                      </button>
                      <button
                        type="button"
                        onClick={() => persist(entries.filter((x) => x.id !== c.id))}
                        className="cursor-pointer text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="inline h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className={`${cardCls(darkMode)} p-5 space-y-3`}>
          <h2 className="text-sm font-bold">Monthly P&amp;L Snapshot</h2>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between"><span className={subtleText(darkMode)}>Gross Store Sales</span><span className="font-mono font-bold">{formatINR(liveRevenue)}</span></div>
            <div className="flex justify-between"><span className={subtleText(darkMode)}>Avg Commission ({avgComm}%)</span><span className="font-mono font-bold text-emerald-600">{formatINR(estCommissionIncome)}</span></div>
            <div className="flex justify-between"><span className={subtleText(darkMode)}>Return Losses</span><span className="font-mono text-rose-500">-{formatINR(returnLoss)}</span></div>
            <div className="flex justify-between"><span className={subtleText(darkMode)}>Staff Payroll (Full)</span><span className="font-mono text-amber-600">{formatINR(payroll)}</span></div>
            <div className="flex justify-between"><span className={subtleText(darkMode)}>Hub Rent (Full)</span><span className="font-mono text-amber-600">{formatINR(hubRent)}</span></div>
            <div className="flex justify-between"><span className={subtleText(darkMode)}>Pending Seller Payouts</span><span className="font-mono text-blue-500">{formatINR(pendingPayoutAmount)}</span></div>
            <div className="border-t border-slate-500/20 pt-2 flex justify-between font-bold text-sm">
              <span>Net Operating Est.</span>
              <span className={`font-mono ${netProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{formatINR(netProfit)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. CATEGORY & PINCODE TAB (Sections 20, 21)                                */
/* -------------------------------------------------------------------------- */
export function AdminPincodeCategoryTab({ darkMode, onToast }: CommonProps) {
  const [pincodes, setPincodes] = useState<AdminPincodeRule[]>(() => loadPincodes());
  const [categories, setCategories] = useState<AdminCategoryItem[]>(() => loadCategories());
  const [pinQuery, setPinQuery] = useState('');

  const [pin, setPin] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('Motihari');
  const [days, setDays] = useState('2');
  const [charge, setCharge] = useState('30');
  const [boy, setBoy] = useState('Raju Rider');

  const [catEn, setCatEn] = useState('');
  const [catHi, setCatHi] = useState('');
  const [catSub, setCatSub] = useState('');
  const [catComm, setCatComm] = useState('10');

  const persistPins = (next: AdminPincodeRule[]) => {
    setPincodes(next);
    savePincodes(next);
  };
  const persistCats = (next: AdminCategoryItem[]) => {
    setCategories(next);
    saveCategories(next);
  };

  const filteredPins = pincodes.filter(
    (p) =>
      p.pin.includes(pinQuery.trim()) ||
      p.area.toLowerCase().includes(pinQuery.trim().toLowerCase()) ||
      p.city.toLowerCase().includes(pinQuery.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-teal-600" />
            Pincodes &amp; Bilingual Categories
          </h1>
          <p className={`text-xs ${subtleText(darkMode)}`}>
            Configure delivery areas (845418, 845401, 845420, 847211), charges, COD &amp; Hindi/English categories.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              'bv-admin-pincodes.csv',
              pincodes.map((p) => ({
                PIN: p.pin,
                Area: p.area,
                City: p.city,
                Days: p.deliveryDays,
                Charge: p.deliveryCharge,
                COD: p.codAllowed ? 'Yes' : 'No',
                Boy: p.assignedBoy,
                Active: p.active ? 'Yes' : 'No',
              }))
            )
          }
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
        >
          <Download className="h-3.5 w-3.5" />
          Export Pincodes CSV
        </button>
      </div>

      {/* Pincode CRUD */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const clean = pin.replace(/\D/g, '').slice(0, 6);
          if (clean.length !== 6 || !area.trim()) {
            onToast('Enter a valid 6-digit PIN and area name.');
            return;
          }
          const exists = pincodes.some((p) => p.pin === clean);
          const rule: AdminPincodeRule = {
            pin: clean,
            area: area.trim(),
            city: city.trim() || 'East Champaran',
            state: 'Bihar',
            deliveryDays: Math.max(1, Number(days) || 2),
            deliveryCharge: Math.max(0, Number(charge) || 0),
            codAllowed: true,
            assignedBoy: boy.trim() || 'Raju Rider',
            active: true,
          };
          persistPins(exists ? pincodes.map((p) => (p.pin === clean ? rule : p)) : [rule, ...pincodes]);
          setPin('');
          setArea('');
          onToast(`Pincode ${clean} saved.`);
        }}
        className={`${cardCls(darkMode)} grid grid-cols-1 gap-3 p-5 sm:grid-cols-6`}
      >
        <input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="6-digit PIN" className={inputCls(darkMode)} required />
        <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Village / Area" className={inputCls(darkMode)} required />
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className={inputCls(darkMode)} />
        <div className="flex gap-2">
          <input type="number" value={days} onChange={(e) => setDays(e.target.value)} placeholder="Days" className={inputCls(darkMode)} />
          <input type="number" value={charge} onChange={(e) => setCharge(e.target.value)} placeholder="₹" className={inputCls(darkMode)} />
        </div>
        <input value={boy} onChange={(e) => setBoy(e.target.value)} placeholder="Assigned Boy" className={inputCls(darkMode)} />
        <button type="submit" className="cursor-pointer rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700">
          Save Pincode
        </button>
      </form>

      <div className="flex items-center gap-2">
        <Search className={`h-4 w-4 ${subtleText(darkMode)}`} />
        <input
          value={pinQuery}
          onChange={(e) => setPinQuery(e.target.value)}
          placeholder="Search PIN, village or city..."
          className={`${inputCls(darkMode)} max-w-xs`}
        />
      </div>

      <div className={`${cardCls(darkMode)} overflow-x-auto`}>
        <table className="w-full text-left text-xs">
          <thead className={headRow(darkMode)}>
            <tr>
              <th className="px-4 py-3">PIN / Area</th>
              <th className="px-4 py-3">City / State</th>
              <th className="px-4 py-3">Days / Charge</th>
              <th className="px-4 py-3">COD</th>
              <th className="px-4 py-3">Assigned Boy</th>
              <th className="px-4 py-3 text-right">Status / Del</th>
            </tr>
          </thead>
          <tbody className={bodyDiv(darkMode)}>
            {filteredPins.map((p) => (
              <tr key={p.pin}>
                <td className="px-4 py-3">
                  <p className="font-mono font-bold text-teal-600">{p.pin}</p>
                  <p className={subtleText(darkMode)}>{p.area}</p>
                </td>
                <td className="px-4 py-3">{p.city}, {p.state}</td>
                <td className="px-4 py-3 font-mono">{p.deliveryDays}d · {p.deliveryCharge === 0 ? 'FREE' : formatINR(p.deliveryCharge)}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => persistPins(pincodes.map((x) => (x.pin === p.pin ? { ...x, codAllowed: !x.codAllowed } : x)))}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 font-bold ${
                      p.codAllowed ? 'bg-emerald-500/15 text-emerald-600' : 'bg-red-500/15 text-red-500'
                    }`}
                  >
                    {p.codAllowed ? 'COD ON' : 'Prepaid'}
                  </button>
                </td>
                <td className="px-4 py-3">{p.assignedBoy}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => persistPins(pincodes.map((x) => (x.pin === p.pin ? { ...x, active: !x.active } : x)))}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white ${
                      p.active ? 'bg-emerald-600' : 'bg-slate-500'
                    }`}
                  >
                    {p.active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => persistPins(pincodes.filter((x) => x.pin !== p.pin))}
                    className="cursor-pointer text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="inline h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Categories Master */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold flex items-center gap-2">
          <Layers className="h-5 w-5 text-indigo-600" />
          Categories (English / Hindi)
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!catEn.trim()) return;
            persistCats([
              ...categories,
              {
                id: `cat-${Date.now()}`,
                nameEn: catEn.trim(),
                nameHi: catHi.trim() || catEn.trim(),
                subCategories: catSub.trim() || 'General',
                commissionPercent: Math.max(0, Number(catComm) || 10),
                active: true,
                sortOrder: categories.length + 1,
              },
            ]);
            setCatEn('');
            setCatHi('');
            setCatSub('');
            onToast('Category added.');
          }}
          className={`${cardCls(darkMode)} grid grid-cols-1 gap-3 p-5 sm:grid-cols-5`}
        >
          <input value={catEn} onChange={(e) => setCatEn(e.target.value)} placeholder="Name (English)" className={inputCls(darkMode)} required />
          <input value={catHi} onChange={(e) => setCatHi(e.target.value)} placeholder="नाम (हिंदी)" className={inputCls(darkMode)} />
          <input value={catSub} onChange={(e) => setCatSub(e.target.value)} placeholder="Sub-categories" className={inputCls(darkMode)} />
          <input type="number" value={catComm} onChange={(e) => setCatComm(e.target.value)} placeholder="Commission %" className={inputCls(darkMode)} />
          <button type="submit" className="cursor-pointer rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            Add Category
          </button>
        </form>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <div key={c.id} className={`${cardCls(darkMode)} flex flex-col justify-between gap-2 p-4`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">{c.nameEn}</p>
                    <p className={`text-xs ${subtleText(darkMode)}`}>{c.nameHi}</p>
                  </div>
                  <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-500">
                    {c.commissionPercent}%
                  </span>
                </div>
                <p className={`mt-2 text-[11px] ${subtleText(darkMode)}`}>Sub: {c.subCategories}</p>
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => persistCats(categories.map((x) => (x.id === c.id ? { ...x, active: !x.active } : x)))}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white ${
                    c.active ? 'bg-emerald-600' : 'bg-slate-500'
                  }`}
                >
                  {c.active ? 'Active' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => persistCats(categories.filter((x) => x.id !== c.id))}
                  className="cursor-pointer text-slate-400 hover:text-red-500"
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

/* -------------------------------------------------------------------------- */
/* 5. COMPLAINTS & WALLET TAB (Sections 24, 26)                               */
/* -------------------------------------------------------------------------- */
export function AdminComplaintsWalletTab({
  darkMode,
  onToast,
  extSettings,
  onSaveExtSettings,
}: CommonProps & {
  extSettings: AdminExtendedSettings;
  onSaveExtSettings: (next: AdminExtendedSettings) => void;
}) {
  const [complaints, setComplaints] = useState<AdminComplaintItem[]>(() => loadComplaints());
  const [wallet, setWallet] = useState<AdminWalletEntry[]>(() => loadWalletEntries());

  const [cRole, setCRole] = useState<AdminComplaintItem['byRole']>('Customer');
  const [cName, setCName] = useState('');
  const [cSubject, setCSubject] = useState('');
  const [cPriority, setCPriority] = useState<AdminComplaintItem['priority']>('High');

  const [wUser, setWUser] = useState('');
  const [wContact, setWContact] = useState('');
  const [wType, setWType] = useState<AdminWalletEntry['type']>('Add');
  const [wAmount, setWAmount] = useState('100');
  const [wReason, setWReason] = useState('Cashback adjustment');
  const [giftCode, setGiftCode] = useState('');
  const [pointRate, setPointRate] = useState(String(extSettings.walletPointValueRs));

  const persistCmp = (next: AdminComplaintItem[]) => {
    setComplaints(next);
    saveComplaints(next);
  };
  const persistWal = (next: AdminWalletEntry[]) => {
    setWallet(next);
    saveWalletEntries(next);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <MessageSquareWarning className="h-5 w-5 text-red-500" />
          Complaints Desk &amp; Wallet Manager
        </h1>
        <p className={`text-xs ${subtleText(darkMode)}`}>
          Resolve Customer/Seller/Boy tickets, assign staff, adjust wallet balance, issue Gift Cards &amp; set points value.
        </p>
      </div>

      {/* Add Complaint */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!cName.trim() || !cSubject.trim()) return;
          persistCmp([
            {
              id: `cmp-${Date.now()}`,
              byRole: cRole,
              name: cName.trim(),
              phone: '—',
              subject: cSubject.trim(),
              message: cSubject.trim(),
              assignedStaff: 'Priya Singh',
              priority: cPriority,
              status: 'Open',
              resolutionNote: '',
              date: new Date().toISOString().slice(0, 10),
            },
            ...complaints,
          ]);
          setCName('');
          setCSubject('');
          onToast('Complaint ticket logged.');
        }}
        className={`${cardCls(darkMode)} grid grid-cols-1 gap-3 p-5 sm:grid-cols-5`}
      >
        <select value={cRole} onChange={(e) => setCRole(e.target.value as AdminComplaintItem['byRole'])} className={inputCls(darkMode)}>
          <option value="Customer">Customer</option>
          <option value="Seller">Seller</option>
          <option value="Delivery Boy">Delivery Boy</option>
        </select>
        <input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Reporter Name" className={inputCls(darkMode)} required />
        <input value={cSubject} onChange={(e) => setCSubject(e.target.value)} placeholder="Complaint Subject" className={inputCls(darkMode)} required />
        <select value={cPriority} onChange={(e) => setCPriority(e.target.value as AdminComplaintItem['priority'])} className={inputCls(darkMode)}>
          <option value="High">High Priority</option>
          <option value="Normal">Normal</option>
          <option value="Low">Low</option>
        </select>
        <button type="submit" className="cursor-pointer rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700">
          Log Ticket
        </button>
      </form>

      <div className={`${cardCls(darkMode)} overflow-x-auto`}>
        <table className="w-full text-left text-xs">
          <thead className={headRow(darkMode)}>
            <tr>
              <th className="px-4 py-3">By / Name</th>
              <th className="px-4 py-3">Subject / Resolution</th>
              <th className="px-4 py-3">Assigned</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Del</th>
            </tr>
          </thead>
          <tbody className={bodyDiv(darkMode)}>
            {complaints.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-500">{c.byRole}</span>
                  <p className="mt-1 font-semibold">{c.name}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold">{c.subject}</p>
                  <input
                    defaultValue={c.resolutionNote}
                    onBlur={(e) => persistCmp(complaints.map((x) => (x.id === c.id ? { ...x, resolutionNote: e.target.value } : x)))}
                    placeholder="Add resolution note..."
                    className={`mt-1 ${inputCls(darkMode)}`}
                  />
                </td>
                <td className="px-4 py-3">
                  <select
                    value={c.assignedStaff}
                    onChange={(e) => persistCmp(complaints.map((x) => (x.id === c.id ? { ...x, assignedStaff: e.target.value } : x)))}
                    className={inputCls(darkMode)}
                  >
                    <option>Priya Singh</option>
                    <option>Ramesh Kumar</option>
                    <option>Sanjay Verma</option>
                    <option>Bittu Yadav</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={c.status}
                    onChange={(e) => {
                      persistCmp(complaints.map((x) => (x.id === c.id ? { ...x, status: e.target.value as AdminComplaintItem['status'] } : x)));
                      onToast(`Ticket marked ${e.target.value}`);
                    }}
                    className={inputCls(darkMode)}
                  >
                    <option value="Open">Open</option>
                    <option value="Pending">Pending</option>
                    <option value="Solved">Solved</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => persistCmp(complaints.filter((x) => x.id !== c.id))}
                    className="cursor-pointer text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="inline h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Wallet & Gift Cards */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <Gift className="h-5 w-5 text-emerald-600" />
            Wallet Adjust, Gift Cards &amp; Points Rate
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <span className={subtleText(darkMode)}>1 Point = ₹</span>
            <input
              type="number"
              step="0.1"
              value={pointRate}
              onChange={(e) => setPointRate(e.target.value)}
              className={`${inputCls(darkMode)} w-20`}
            />
            <button
              type="button"
              onClick={() => {
                onSaveExtSettings({ ...extSettings, walletPointValueRs: Math.max(0.1, Number(pointRate) || 0.5) });
                onToast('Points conversion rate saved.');
              }}
              className="cursor-pointer rounded-full bg-emerald-600 px-3 py-1.5 font-semibold text-white"
            >
              Save
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!wUser.trim()) return;
            persistWal([
              {
                id: `wal-${Date.now()}`,
                userLabel: wUser.trim(),
                contact: wContact.trim() || 'ALL',
                type: wType,
                amount: Math.max(0, Number(wAmount) || 0),
                giftCode: wType === 'Gift Card' ? (giftCode.trim().toUpperCase() || `BVGIFT${Math.floor(100 + Math.random() * 899)}`) : undefined,
                reason: wReason.trim() || 'Manual adjustment',
                date: new Date().toISOString().slice(0, 10),
              },
              ...wallet,
            ]);
            setWUser('');
            setWContact('');
            setGiftCode('');
            onToast(`Wallet ${wType} entry saved.`);
          }}
          className={`${cardCls(darkMode)} grid grid-cols-1 gap-3 p-5 sm:grid-cols-6`}
        >
          <input value={wUser} onChange={(e) => setWUser(e.target.value)} placeholder="Customer / Batch" className={inputCls(darkMode)} required />
          <input value={wContact} onChange={(e) => setWContact(e.target.value)} placeholder="Phone / Email" className={inputCls(darkMode)} />
          <select value={wType} onChange={(e) => setWType(e.target.value as AdminWalletEntry['type'])} className={inputCls(darkMode)}>
            <option value="Add">Add Credit</option>
            <option value="Deduct">Deduct Debit</option>
            <option value="Gift Card">Gift Card</option>
            <option value="Points Conversion">Points Conversion</option>
          </select>
          <input type="number" value={wAmount} onChange={(e) => setWAmount(e.target.value)} placeholder="Amount ₹" className={inputCls(darkMode)} />
          <input value={wType === 'Gift Card' ? giftCode : wReason} onChange={(e) => (wType === 'Gift Card' ? setGiftCode(e.target.value) : setWReason(e.target.value))} placeholder={wType === 'Gift Card' ? 'Gift Code' : 'Reason'} className={inputCls(darkMode)} />
          <button type="submit" className="cursor-pointer rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
            Apply
          </button>
        </form>

        <div className={`${cardCls(darkMode)} overflow-x-auto`}>
          <table className="w-full text-left text-xs">
            <thead className={headRow(darkMode)}>
              <tr>
                <th className="px-4 py-3">Date / User</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Reason / Code</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Del</th>
              </tr>
            </thead>
            <tbody className={bodyDiv(darkMode)}>
              {wallet.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{w.userLabel}</p>
                    <p className={`font-mono ${subtleText(darkMode)}`}>{w.date} · {w.contact}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold">{w.type}</td>
                  <td className="px-4 py-3">
                    {w.giftCode ? <span className="font-mono font-bold text-indigo-500">{w.giftCode}</span> : w.reason}
                  </td>
                  <td className={`px-4 py-3 text-right font-mono font-bold ${w.type === 'Deduct' ? 'text-red-500' : 'text-emerald-600'}`}>
                    {w.type === 'Deduct' ? '-' : '+'}{formatINR(w.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => persistWal(wallet.filter((x) => x.id !== w.id))} className="cursor-pointer text-slate-400 hover:text-red-500">
                      <Trash2 className="inline h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. FRAUD, BACKUP & AUTOMATION BOT (Sections 27, 29, 31, 39)                */
/* -------------------------------------------------------------------------- */
export function AdminFraudBackupApiTab({
  darkMode,
  onToast,
  extSettings,
  onSaveExtSettings,
}: CommonProps & {
  extSettings: AdminExtendedSettings;
  onSaveExtSettings: (next: AdminExtendedSettings) => void;
}) {
  const [fraud, setFraud] = useState<AdminFraudRule[]>(() => loadFraudRules());
  const [fType, setFType] = useState<AdminFraudRule['entityType']>('Customer COD');
  const [fName, setFName] = useState('');
  const [fReason, setFReason] = useState('');
  const [fScore, setFScore] = useState('75');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [botWelcome, setBotWelcome] = useState(extSettings.botWelcomeMsg);
  const [botDelay, setBotDelay] = useState(String(extSettings.botAutoReplyDelaySec));
  const [botPhone, setBotPhone] = useState(extSettings.botEscalationPhone);
  const [codThreshold, setCodThreshold] = useState(String(extSettings.codRiskThreshold));

  const persistFraud = (next: AdminFraudRule[]) => {
    setFraud(next);
    saveFraudRules(next);
  };

  const handleDownloadBackup = () => {
    const info = exportAdminFullBackupJson();
    const entry = {
      id: `bkp-${Date.now()}`,
      label: info.filename,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      sizeKb: info.sizeKb,
      type: 'Manual JSON' as const,
    };
    onSaveExtSettings({
      ...extSettings,
      backupHistory: [entry, ...extSettings.backupHistory].slice(0, 15),
    });
    onToast(`Backup downloaded: ${info.filename} (${info.sizeKb} KB)`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-rose-600" />
          Fraud Watch, JSON Backup &amp; Automation Rules
        </h1>
        <p className={`text-xs ${subtleText(darkMode)}`}>
          Flag fake sellers/products/reviews, COD risk control, local JSON backup/restore &amp; offline rule-based FAQ bot toggles.
        </p>
      </div>

      {/* Fraud Section */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!fName.trim()) return;
          persistFraud([
            {
              id: `frd-${Date.now()}`,
              entityType: fType,
              entityName: fName.trim(),
              reason: fReason.trim() || 'Manual fraud watch flag',
              riskScore: Math.min(100, Math.max(1, Number(fScore) || 60)),
              status: 'Flagged',
              detectedAt: new Date().toISOString().slice(0, 10),
            },
            ...fraud,
          ]);
          setFName('');
          setFReason('');
          onToast('Fraud alert added.');
        }}
        className={`${cardCls(darkMode)} grid grid-cols-1 gap-3 p-5 sm:grid-cols-5`}
      >
        <select value={fType} onChange={(e) => setFType(e.target.value as AdminFraudRule['entityType'])} className={inputCls(darkMode)}>
          <option value="Customer COD">Customer COD</option>
          <option value="Seller">Seller</option>
          <option value="Product">Product</option>
          <option value="Review">Review</option>
          <option value="Order">Order</option>
        </select>
        <input value={fName} onChange={(e) => setFName(e.target.value)} placeholder="Entity / Phone / Title" className={inputCls(darkMode)} required />
        <input value={fReason} onChange={(e) => setFReason(e.target.value)} placeholder="Risk Reason" className={inputCls(darkMode)} />
        <input type="number" min={1} max={100} value={fScore} onChange={(e) => setFScore(e.target.value)} placeholder="Score 1-100" className={inputCls(darkMode)} />
        <button type="submit" className="cursor-pointer rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700">
          Flag Risk
        </button>
      </form>

      <div className={`${cardCls(darkMode)} overflow-x-auto`}>
        <table className="w-full text-left text-xs">
          <thead className={headRow(darkMode)}>
            <tr>
              <th className="px-4 py-3">Type / Entity</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Risk Score</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className={bodyDiv(darkMode)}>
            {fraud.map((f) => (
              <tr key={f.id}>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-500">{f.entityType}</span>
                  <p className="mt-1 font-semibold">{f.entityName}</p>
                </td>
                <td className={`px-4 py-3 ${subtleText(darkMode)}`}>{f.reason}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200">
                      <div className={`h-full ${f.riskScore >= 80 ? 'bg-red-600' : f.riskScore >= 50 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${f.riskScore}%` }} />
                    </div>
                    <span className="font-mono font-bold">{f.riskScore}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    f.status === 'Blocked' ? 'bg-red-600 text-white' : f.status === 'Cleared' ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                  }`}>
                    {f.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-1.5">
                  <button type="button" onClick={() => persistFraud(fraud.map((x) => (x.id === f.id ? { ...x, status: 'Blocked' } : x)))} className="cursor-pointer rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold text-white">
                    <Ban className="inline h-3 w-3 mr-0.5" /> Block
                  </button>
                  <button type="button" onClick={() => persistFraud(fraud.map((x) => (x.id === f.id ? { ...x, status: 'Cleared' } : x)))} className="cursor-pointer rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white">
                    Clear
                  </button>
                  <button type="button" onClick={() => persistFraud(fraud.filter((x) => x.id !== f.id))} className="cursor-pointer text-slate-400 hover:text-red-500">
                    <Trash2 className="inline h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Backup & Restore + Rule-based Automation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className={`${cardCls(darkMode)} p-5 space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Archive className="h-4 w-4 text-cyan-600" />
              JSON Backup &amp; Restore
            </h2>
            <div className="flex gap-2">
              <button type="button" onClick={handleDownloadBackup} className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700">
                <Download className="h-3.5 w-3.5" />
                Backup
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">
                <Upload className="h-3.5 w-3.5" />
                Restore
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const text = await file.text();
                  const res = importAdminFullBackupJson(text);
                  onToast(res.message);
                  if (res.ok) {
                    setFraud(loadFraudRules());
                    onSaveExtSettings({
                      ...extSettings,
                      backupHistory: [
                        {
                          id: `bkp-${Date.now()}`,
                          label: file.name,
                          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
                          sizeKb: Math.max(1, Math.round(text.length / 1024)),
                          type: 'Restored' as const,
                        },
                        ...extSettings.backupHistory,
                      ].slice(0, 15),
                    });
                  }
                  e.target.value = '';
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className={subtleText(darkMode)}>COD Risk Threshold Alert (₹):</span>
            <div className="flex gap-2">
              <input type="number" value={codThreshold} onChange={(e) => setCodThreshold(e.target.value)} className={`${inputCls(darkMode)} w-24`} />
              <button
                type="button"
                onClick={() => {
                  onSaveExtSettings({ ...extSettings, codRiskThreshold: Math.max(500, Number(codThreshold) || 3000) });
                  onToast('COD risk threshold updated.');
                }}
                className="cursor-pointer rounded-full bg-slate-700 px-3 py-1 text-white"
              >
                Save
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto">
            {extSettings.backupHistory.map((b) => (
              <div key={b.id} className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${darkMode ? 'bg-slate-800' : 'bg-[#F8FAFE]'}`}>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{b.label}</p>
                  <p className={`font-mono text-[10px] ${subtleText(darkMode)}`}>{b.createdAt} · {b.type}</p>
                </div>
                <span className="font-mono text-[11px] font-bold text-cyan-600">{b.sizeKb} KB</span>
              </div>
            ))}
          </div>
        </div>

        {/* Rule-Based Local Automation Bot Config (NO external AI/LLM API calls) */}
        <div className={`${cardCls(darkMode)} p-5 space-y-4`}>
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Bot className="h-4 w-4 text-indigo-600" />
            Local Auto-Reply &amp; FAQ Rules
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
            {[
              { label: 'Auto FAQ Reply', key: 'autoFaqBot' as const },
              { label: 'Auto Track Rule', key: 'autoTrackBot' as const },
              { label: 'Auto Order Confirm', key: 'autoOrderConfirmRule' as const },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  onSaveExtSettings({ ...extSettings, [t.key]: !extSettings[t.key] });
                  onToast(`${t.label} ${!extSettings[t.key] ? 'enabled' : 'disabled'}`);
                }}
                className={`cursor-pointer rounded-xl px-3 py-2 font-semibold ${
                  extSettings[t.key] ? 'bg-emerald-600 text-white' : darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {t.label}: {extSettings[t.key] ? 'ON' : 'OFF'}
              </button>
            ))}
          </div>
          <label className="block space-y-1 text-xs">
            <span className={`font-semibold ${subtleText(darkMode)}`}>Welcome Greeting Template</span>
            <textarea rows={2} value={botWelcome} onChange={(e) => setBotWelcome(e.target.value)} className={inputCls(darkMode)} />
          </label>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className={`font-semibold ${subtleText(darkMode)}`}>Reply Delay (sec)</span>
              <input type="number" min={0} max={30} value={botDelay} onChange={(e) => setBotDelay(e.target.value)} className={inputCls(darkMode)} />
            </label>
            <label className="space-y-1">
              <span className={`font-semibold ${subtleText(darkMode)}`}>Human Support Phone</span>
              <input value={botPhone} onChange={(e) => setBotPhone(e.target.value)} className={inputCls(darkMode)} />
            </label>
          </div>
          <button
            type="button"
            onClick={() => {
              onSaveExtSettings({
                ...extSettings,
                botWelcomeMsg: botWelcome,
                botAutoReplyDelaySec: Math.max(0, Number(botDelay) || 2),
                botEscalationPhone: botPhone,
              });
              onToast('Local automation rules saved.');
            }}
            className="w-full cursor-pointer rounded-full bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Save Automation Rules
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. CMS, LEGAL, MARKETING & APP CONTROL (Sections 19, 32, 36, 37)           */
/* -------------------------------------------------------------------------- */
export function AdminCmsLegalMarketingTab({
  darkMode,
  onToast,
  extSettings,
  onSaveExtSettings,
}: CommonProps & {
  extSettings: AdminExtendedSettings;
  onSaveExtSettings: (next: AdminExtendedSettings) => void;
}) {
  const [docs, setDocs] = useState<AdminContentLegalDoc[]>(() => loadDocs());
  const [campaigns, setCampaigns] = useState<AdminMarketingCampaign[]>(() => loadCampaigns());
  const [editingDoc, setEditingDoc] = useState<AdminContentLegalDoc | null>(null);

  const [cName, setCName] = useState('');
  const [cChannel, setCChannel] = useState<AdminMarketingCampaign['channel']>('WhatsApp');
  const [cBudget, setCBudget] = useState('2500');

  const [appVer, setAppVer] = useState(extSettings.appVersion);
  const [minVer, setMinVer] = useState(extSettings.minAppVersion);

  const persistDocs = (next: AdminContentLegalDoc[]) => {
    setDocs(next);
    saveDocs(next);
  };
  const persistCamps = (next: AdminMarketingCampaign[]) => {
    setCampaigns(next);
    saveCampaigns(next);
  };

  const expiringCount = docs.filter((d) => d.status === 'Expiring Soon').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Scale className="h-5 w-5 text-indigo-600" />
            CMS Content, Legal, Marketing &amp; App Controls
          </h1>
          <p className={`text-xs ${subtleText(darkMode)}`}>
            Policies, Agreements, GST/Udyam/Trade License expiry alerts, campaigns &amp; app version rules.
          </p>
        </div>
        {expiringCount > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-600">
            <AlertTriangle className="h-3.5 w-3.5" />
            {expiringCount} License{expiringCount > 1 ? 's' : ''} Expiring Soon
          </span>
        )}
      </div>

      {/* Policies & Legal Docs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {docs.map((d) => (
          <div key={d.id} className={`${cardCls(darkMode)} flex flex-col justify-between gap-3 p-4`}>
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  d.type === 'License' ? 'bg-amber-500/15 text-amber-600' : d.type === 'Agreement' ? 'bg-blue-500/15 text-blue-600' : 'bg-indigo-500/15 text-indigo-500'
                }`}>
                  {d.type}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  d.status === 'Expiring Soon' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
                }`}>
                  {d.status}
                </span>
              </div>
              <h3 className="mt-2 font-bold text-sm">{d.title}</h3>
              <p className={`font-mono text-[10px] ${subtleText(darkMode)}`}>Ref: {d.refNumber} · Exp: {d.expiryDate}</p>
              <p className={`mt-1.5 line-clamp-2 text-xs ${subtleText(darkMode)}`}>{d.content}</p>
            </div>
            <button
              type="button"
              onClick={() => setEditingDoc(d)}
              className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-blue-500/40 px-3 py-1.5 text-xs font-semibold text-blue-500 hover:bg-blue-500/10"
            >
              <FileText className="h-3.5 w-3.5" />
              Edit Document
            </button>
          </div>
        ))}
      </div>

      {/* Marketing Campaigns */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-purple-600" />
          Marketing Campaigns (WhatsApp / SMS / Lucky Draw / Spin &amp; Win)
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!cName.trim()) return;
            persistCamps([
              {
                id: `cmpg-${Date.now()}`,
                name: cName.trim(),
                channel: cChannel,
                budget: Math.max(0, Number(cBudget) || 0),
                spent: 0,
                reach: 0,
                conversions: 0,
                status: 'Active',
              },
              ...campaigns,
            ]);
            setCName('');
            onToast('Campaign launched.');
          }}
          className={`${cardCls(darkMode)} grid grid-cols-1 gap-3 p-5 sm:grid-cols-4`}
        >
          <input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Campaign Name" className={inputCls(darkMode)} required />
          <select value={cChannel} onChange={(e) => setCChannel(e.target.value as AdminMarketingCampaign['channel'])} className={inputCls(darkMode)}>
            {(['WhatsApp', 'SMS', 'Email', 'Instagram', 'Facebook', 'Lucky Draw', 'Spin & Win'] as const).map((ch) => (
              <option key={ch} value={ch}>{ch}</option>
            ))}
          </select>
          <input type="number" value={cBudget} onChange={(e) => setCBudget(e.target.value)} placeholder="Budget ₹" className={inputCls(darkMode)} />
          <button type="submit" className="cursor-pointer rounded-xl bg-purple-600 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-700">
            Launch Campaign
          </button>
        </form>

        <div className={`${cardCls(darkMode)} overflow-x-auto`}>
          <table className="w-full text-left text-xs">
            <thead className={headRow(darkMode)}>
              <tr>
                <th className="px-4 py-3">Campaign</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3 text-right">Budget / Spent</th>
                <th className="px-4 py-3 text-right">Reach / Conv</th>
                <th className="px-4 py-3 text-right">Status / Del</th>
              </tr>
            </thead>
            <tbody className={bodyDiv(darkMode)}>
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold">{c.name}</td>
                  <td className="px-4 py-3">{c.channel}</td>
                  <td className="px-4 py-3 text-right font-mono">{formatINR(c.spent)} / {formatINR(c.budget)}</td>
                  <td className="px-4 py-3 text-right font-mono">{c.reach.toLocaleString()} / {c.conversions}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => persistCamps(campaigns.map((x) => (x.id === c.id ? { ...x, status: x.status === 'Active' ? 'Completed' : 'Active' } : x)))}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${
                        c.status === 'Active' ? 'bg-emerald-600' : 'bg-slate-500'
                      }`}
                    >
                      {c.status}
                    </button>
                    <button type="button" onClick={() => persistCamps(campaigns.filter((x) => x.id !== c.id))} className="cursor-pointer text-slate-400 hover:text-red-500">
                      <Trash2 className="inline h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* App Controls */}
      <div className={`${cardCls(darkMode)} p-5 space-y-4`}>
        <h2 className="text-sm font-bold flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-fuchsia-600" />
          App Version, Force Update &amp; Sound Preferences
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 text-xs">
          <label className="space-y-1">
            <span className={subtleText(darkMode)}>Current Version</span>
            <input value={appVer} onChange={(e) => setAppVer(e.target.value)} className={inputCls(darkMode)} />
          </label>
          <label className="space-y-1">
            <span className={subtleText(darkMode)}>Min Required Version</span>
            <input value={minVer} onChange={(e) => setMinVer(e.target.value)} className={inputCls(darkMode)} />
          </label>
          <button
            type="button"
            onClick={() => onSaveExtSettings({ ...extSettings, forceUpdate: !extSettings.forceUpdate })}
            className={`cursor-pointer self-end rounded-xl py-2 font-semibold ${
              extSettings.forceUpdate ? 'bg-red-600 text-white' : darkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Force Update: {extSettings.forceUpdate ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveExtSettings({ ...extSettings, appVersion: appVer, minAppVersion: minVer });
              onToast('App version settings saved.');
            }}
            className="cursor-pointer self-end rounded-xl bg-fuchsia-600 py-2 font-semibold text-white hover:bg-fuchsia-700"
          >
            Save App Config
          </button>
        </div>
      </div>

      {editingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className={`${cardCls(darkMode)} w-full max-w-lg p-6 space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">{editingDoc.title}</h3>
              <button type="button" onClick={() => setEditingDoc(null)} className="cursor-pointer p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <input value={editingDoc.refNumber} onChange={(e) => setEditingDoc({ ...editingDoc, refNumber: e.target.value })} placeholder="Ref Number" className={inputCls(darkMode)} />
              <input type="date" value={editingDoc.expiryDate} onChange={(e) => setEditingDoc({ ...editingDoc, expiryDate: e.target.value })} className={inputCls(darkMode)} />
            </div>
            <textarea rows={5} value={editingDoc.content} onChange={(e) => setEditingDoc({ ...editingDoc, content: e.target.value })} className={inputCls(darkMode)} />
            <div className="flex items-center justify-between">
              <select
                value={editingDoc.status}
                onChange={(e) => setEditingDoc({ ...editingDoc, status: e.target.value as AdminContentLegalDoc['status'] })}
                className={`${inputCls(darkMode)} w-40`}
              >
                <option value="Active">Active</option>
                <option value="Expiring Soon">Expiring Soon</option>
                <option value="Draft">Draft</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  persistDocs(docs.map((d) => (d.id === editingDoc.id ? { ...editingDoc, updatedAt: new Date().toISOString().slice(0, 10) } : d)));
                  setEditingDoc(null);
                  onToast('Document updated.');
                }}
                className="cursor-pointer rounded-full bg-blue-600 px-5 py-2 text-xs font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. SEARCHABLE 800-FEATURES DRAWER (40 x 20 = 800)                          */
/* -------------------------------------------------------------------------- */
export function Features800Drawer({
  open,
  darkMode,
  onClose,
  onJump,
}: {
  open: boolean;
  darkMode: boolean;
  onClose: () => void;
  onJump: (tab: AdminTabExtended) => void;
}) {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState<number | 'all'>('all');

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ADMIN_800_CATEGORIES.filter((sec) => {
      if (activeCat !== 'all' && sec.id !== activeCat) return false;
      if (!q) return true;
      return (
        sec.title.toLowerCase().includes(q) ||
        sec.features.some((f) => f.toLowerCase().includes(q))
      );
    }).map((sec) => ({
      ...sec,
      matchedFeatures: q
        ? sec.features.filter((f) => f.toLowerCase().includes(q) || sec.title.toLowerCase().includes(q))
        : sec.features,
    }));
  }, [query, activeCat]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6 backdrop-blur-sm">
      <div className={`${cardCls(darkMode)} flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden shadow-2xl`}>
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#0D1020] via-[#1C2552] to-[#2E3A87] px-5 py-4 text-white">
          <div>
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-300" />
              Admin Panel — {TOTAL_ADMIN_FEATURES_COUNT} Features (40 × 20)
            </h2>
            <p className="text-[11px] text-blue-100">
              BV SHOP · {DEFAULT_ADMIN_EXTENDED_SETTINGS.siteDomain} · Parewa, Shikarganj, 845418, Motihari, Bihar
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full bg-white/15 p-2 hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={`flex flex-col gap-3 border-b p-4 ${darkMode ? 'border-slate-700 bg-slate-900' : 'border-[#DCE2F0] bg-[#F8FAFE]'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className={`absolute left-3 top-2.5 h-3.5 w-3.5 ${subtleText(darkMode)}`} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any of the 800 features (e.g. Pincode, GST, Fraud, Backup, Return)..."
                className={`${inputCls(darkMode)} pl-8`}
              />
            </div>
            <button
              type="button"
              onClick={() => setActiveCat('all')}
              className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold ${
                activeCat === 'all' ? 'bg-blue-600 text-white' : darkMode ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-700 ring-1 ring-[#DCE2F0]'
              }`}
            >
              All 40 Sections
            </button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {ADMIN_800_CATEGORIES.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveCat(sec.id)}
                className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors ${
                  activeCat === sec.id
                    ? `${sec.badgeColor} text-white`
                    : darkMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-white text-slate-700 ring-1 ring-[#DCE2F0] hover:bg-slate-50'
                }`}
              >
                {sec.id}. {sec.title}
              </button>
            ))}
          </div>
        </div>

        <div className="bv-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredSections.map((sec) => (
              <div key={sec.id} className={`${cardCls(darkMode)} overflow-hidden`}>
                <div className={`${sec.badgeColor} flex items-center justify-between px-4 py-2.5 text-white`}>
                  <div>
                    <p className="text-xs font-bold">
                      {sec.id}. {sec.title}
                    </p>
                    <p className="font-mono text-[10px] text-white/85">Features {sec.range} · {sec.features.length} items</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onJump(sec.tab);
                      onClose();
                    }}
                    className="cursor-pointer rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold hover:bg-white/30"
                  >
                    Open →
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-3 text-[11px]">
                  {sec.matchedFeatures.map((feat, idx) => (
                    <div key={`${sec.id}-${idx}`} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                      <span>{feat}</span>
                    </div>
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
