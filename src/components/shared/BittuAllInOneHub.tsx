import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Link2,
  MessageCircle,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  ALL_IN_ONE_CATEGORIES,
  BITTU_HUB_SYNC_EVENT,
  loadBittuAllInOneState,
  saveBittuAllInOneState,
  type AllInOneCategory,
  type AllInOneOrder,
  type AllInOneProduct,
  type BittuAllInOneState,
} from '../../lib/bittuAllInOneStore';
import { formatINR } from '../../lib/firestoreService';
import { buildUpiPayLink } from '../../lib/hub12Store';
import { SafeImage } from '../ui/SafeImage';

interface BittuAllInOneHubProps {
  mode: 'customer' | 'seller' | 'admin';
  onSwitchToBvShop: () => void;
  onOpen12Hub: () => void;
  onToast: (msg: string) => void;
}

export function BittuAllInOneHub({
  mode,
  onSwitchToBvShop,
  onOpen12Hub,
  onToast,
}: BittuAllInOneHubProps) {
  const [state, setState] = useState<BittuAllInOneState>(() => loadBittuAllInOneState());
  const [category, setCategory] = useState<AllInOneCategory>('All');
  const [query, setQuery] = useState('');
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'products' | 'orders' | 'settings'>(
    mode === 'customer' ? 'products' : 'overview'
  );

  // Add Product Form (Seller & Admin)
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<Exclude<AllInOneCategory, 'All'>>('Grocery & Ration');
  const [newPrice, setNewPrice] = useState('299');
  const [newMrp, setNewMrp] = useState('499');
  const [newStock, setNewStock] = useState('25');
  const [newUnit, setNewUnit] = useState('1 Pack');
  const [newSeller, setNewSeller] = useState('Bittu Yadav Hub');

  // Quick Customer Checkout Modal State
  const [checkoutProduct, setCheckoutProduct] = useState<AllInOneProduct | null>(null);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custCity, setCustCity] = useState('Motihari (845418)');
  const [custPay, setCustPay] = useState<'UPI' | 'COD' | 'Card'>('UPI');

  useEffect(() => {
    const sync = () => setState(loadBittuAllInOneState());
    window.addEventListener(BITTU_HUB_SYNC_EVENT, sync);
    return () => window.removeEventListener(BITTU_HUB_SYNC_EVENT, sync);
  }, []);

  const updateState = (next: BittuAllInOneState) => {
    setState(next);
    saveBittuAllInOneState(next);
  };

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.products.filter((p) => {
      if (mode === 'customer' && !p.active) return false;
      if (category !== 'All' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sellerName.toLowerCase().includes(q)
      );
    });
  }, [state.products, category, query, mode]);

  const totalRevenue = useMemo(
    () => state.orders.reduce((sum, o) => sum + o.total, 0),
    [state.orders]
  );

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: AllInOneProduct = {
      id: `baio-${Date.now()}`,
      title: newTitle.trim(),
      category: newCat,
      price: Math.max(1, Number(newPrice) || 199),
      mrp: Math.max(1, Number(newMrp) || Number(newPrice) || 299),
      stock: Math.max(0, Number(newStock) || 10),
      unit: newUnit.trim() || '1 Piece',
      sellerName: newSeller.trim() || 'Bittu Yadav Hub',
      rating: 4.8,
      badge: 'New',
      image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=500&q=80',
      active: true,
    };
    updateState({ ...state, products: [item, ...state.products] });
    setNewTitle('');
    onToast(`Added "${item.title}" to BITTU YADAV ALL IN ONE!`);
  };

  const handlePlaceQuickOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutProduct || !custName.trim() || !custPhone.trim()) return;
    const ord: AllInOneOrder = {
      id: `baio-ord-${Date.now()}`,
      orderNumber: `BY-${String(Date.now()).slice(-4)}`,
      customerName: custName.trim(),
      phone: custPhone.trim(),
      city: custCity.trim() || 'Motihari',
      itemSummary: `${checkoutProduct.title} × 1`,
      total: checkoutProduct.price,
      paymentMethod: custPay,
      status: 'pending',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    updateState({ ...state, orders: [ord, ...state.orders] });
    setCheckoutProduct(null);
    setCustName('');
    setCustPhone('');
    onToast(`Order #${ord.orderNumber} placed on BITTU YADAV ALL IN ONE! (Synced to Admin & Seller)`);
  };

  const updateOrderStatus = (id: string, status: AllInOneOrder['status']) => {
    updateState({
      ...state,
      orders: state.orders.map((o) => (o.id === id ? { ...o, status } : o)),
    });
    onToast(`Order updated to ${status}`);
  };

  return (
    <div className="space-y-5">
      {/* Bold Thick-Bordered Unified Store Banner — Zero 404, Same Domain */}
      <div className="rounded-3xl border-4 border-[#141932] bg-gradient-to-r from-[#FFEB3B] via-[#FF9800] to-[#E91E63] p-5 shadow-[0_8px_0_#141932]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#141932] bg-white px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#141932]">
              Store #2 · Same Domain (No 404)
            </span>
            <h2 className="mt-2 flex items-center gap-2 font-display text-2xl font-black text-[#141932] sm:text-3xl">
              <Sparkles className="h-6 w-6 shrink-0" />
              BITTU YADAV ALL IN ONE
            </h2>
            <p className="mt-1 max-w-2xl text-xs font-bold text-[#141932]/90">
              {state.announcement}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpen12Hub}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#141932] bg-white px-4 py-2 text-xs font-black text-[#141932] shadow-xs hover:bg-amber-50"
            >
              <Sparkles className="h-4 w-4 text-[#D41B5B]" />
              12 Pro Hub
            </button>
            <button
              type="button"
              onClick={onSwitchToBvShop}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#141932] bg-[#141932] px-4 py-2 text-xs font-black text-[#FEF08A] hover:opacity-90"
            >
              <Store className="h-4 w-4" />
              Switch to #1 BV SHOP
            </button>
          </div>
        </div>
      </div>

      {/* Sub-navigation for Admin / Seller */}
      {mode !== 'customer' && (
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'overview', label: 'Overview', icon: Store },
              { id: 'products', label: `Products (${state.products.length})`, icon: Package },
              { id: 'orders', label: `Orders (${state.orders.length})`, icon: Truck },
              { id: 'settings', label: 'Store Settings', icon: Settings },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSubTab(t.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs font-extrabold transition ${
                  activeSubTab === t.id
                    ? 'border-[#141932] bg-[#141932] text-[#FEF08A]'
                    : 'border-slate-300 bg-white text-slate-800 hover:border-[#141932]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Admin / Seller Overview KPIs */}
      {mode !== 'customer' && activeSubTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border-2 border-[#141932] bg-white p-4">
              <p className="text-[11px] font-bold text-slate-500">Store #2 Revenue</p>
              <p className="mt-1 font-mono text-2xl font-black text-[#141932]">{formatINR(totalRevenue)}</p>
            </div>
            <div className="rounded-2xl border-2 border-[#141932] bg-white p-4">
              <p className="text-[11px] font-bold text-slate-500">Active Products</p>
              <p className="mt-1 font-mono text-2xl font-black text-emerald-700">
                {state.products.filter((p) => p.active).length} / {state.products.length}
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[#141932] bg-white p-4">
              <p className="text-[11px] font-bold text-slate-500">Total Orders</p>
              <p className="mt-1 font-mono text-2xl font-black text-indigo-700">{state.orders.length}</p>
            </div>
            <div className="rounded-2xl border-2 border-[#141932] bg-white p-4">
              <p className="text-[11px] font-bold text-slate-500">Commission / UPI</p>
              <p className="mt-1 font-mono text-sm font-black text-[#D41B5B]">{state.commissionPercent}% · {state.upiId}</p>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-950">
            <p className="flex items-center gap-1.5 font-extrabold">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              Single Domain Unified Architecture Active
            </p>
            <p className="mt-1">
              Ab dono stores — <strong>1. BV SHOP</strong> aur <strong>2. BITTU YADAV ALL IN ONE</strong> — ek hi domain ke andar chal rahe hain (koi alag Netlify 404 nahi). Customer, Seller, aur Admin teenon me orders &amp; products live sync hote hain.
            </p>
          </div>
        </div>
      )}

      {/* Add Product Form (Seller & Admin) */}
      {mode !== 'customer' && activeSubTab === 'products' && (
        <form
          onSubmit={handleAddProduct}
          className="grid grid-cols-1 gap-2.5 rounded-2xl border-2 border-[#141932] bg-white p-4 sm:grid-cols-4"
        >
          <p className="sm:col-span-4 text-xs font-black text-[#141932]">
            + Add Product to Store #2 (BITTU YADAV ALL IN ONE)
          </p>
          <input
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Product Name"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
          />
          <select
            value={newCat}
            onChange={(e) => setNewCat(e.target.value as Exclude<AllInOneCategory, 'All'>)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            {ALL_IN_ONE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            value={newSeller}
            onChange={(e) => setNewSeller(e.target.value)}
            placeholder="Seller Name"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input type="number" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="Price ₹" className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
          <input type="number" value={newMrp} onChange={(e) => setNewMrp(e.target.value)} placeholder="MRP ₹" className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
          <input type="number" value={newStock} onChange={(e) => setNewStock(e.target.value)} placeholder="Stock" className="rounded-xl border border-slate-300 px-3 py-2 text-xs" />
          <div className="flex gap-2">
            <input value={newUnit} onChange={(e) => setNewUnit(e.target.value)} placeholder="Unit / Size" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <button type="submit" className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#D41B5B] px-3.5 py-2 text-xs font-bold text-white">
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </form>
      )}

      {/* Search + Category Filter + Product Grid (Customer always, Seller/Admin on products tab) */}
      {(mode === 'customer' || activeSubTab === 'products') && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search grocery, mobiles, fashion, kitchen, tools..."
                className="w-full rounded-xl border-2 border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#141932]"
              />
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {ALL_IN_ONE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`cursor-pointer whitespace-nowrap rounded-full border-2 px-3 py-1 text-[11px] font-bold transition ${
                  category === c
                    ? 'border-[#141932] bg-[#141932] text-[#FEF08A]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-[#141932]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((p) => {
              const disc = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
              const upiHref = buildUpiPayLink(state.upiId, p.price, `BittuAllInOne ${p.title}`);
              const waText = encodeURIComponent(
                `Hello BITTU YADAV ALL IN ONE! I want to order: ${p.title} (${formatINR(p.price)}) · Seller: ${p.sellerName}`
              );
              return (
                <div
                  key={p.id}
                  className="flex flex-col overflow-hidden rounded-2xl border-2 border-slate-200 bg-white shadow-xs transition hover:border-[#141932]"
                >
                  <div className="relative bg-slate-100">
                    <SafeImage
                      src={p.image}
                      alt={p.title}
                      fallbackLabel={p.title}
                      className="aspect-square w-full object-cover"
                    />
                    {p.badge && (
                      <span className="absolute left-2 top-2 rounded-full bg-[#141932] px-2 py-0.5 text-[9px] font-black text-[#FEF08A]">
                        {p.badge}
                      </span>
                    )}
                    {disc > 0 && (
                      <span className="absolute right-2 top-2 rounded-full bg-[#D41B5B] px-2 py-0.5 text-[9px] font-black text-white">
                        {disc}% OFF
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3">
                    <p className="text-[10px] font-bold text-indigo-700">{p.category}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs font-extrabold text-slate-900">{p.title}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{p.unit} · {p.sellerName}</p>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="font-mono text-sm font-black text-slate-900">{formatINR(p.price)}</span>
                      {p.mrp > p.price && (
                        <span className="font-mono text-[10px] text-slate-400 line-through">{formatINR(p.mrp)}</span>
                      )}
                    </div>

                    {mode === 'customer' ? (
                      <div className="mt-auto space-y-1.5 pt-2.5">
                        <button
                          type="button"
                          onClick={() => setCheckoutProduct(p)}
                          className="flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#D41B5B] py-2 text-[11px] font-bold text-white hover:bg-[#B8164E]"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          Order Now
                        </button>
                        <div className="grid grid-cols-2 gap-1">
                          <a
                            href={upiHref}
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 py-1.5 text-[10px] font-bold text-white"
                          >
                            <Link2 className="h-3 w-3" /> UPI Pay
                          </a>
                          <a
                            href={`https://wa.me/918294903200?text=${waText}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-[10px] font-bold text-white"
                          >
                            <MessageCircle className="h-3 w-3" /> WhatsApp
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-auto flex items-center justify-between gap-1.5 pt-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            updateState({
                              ...state,
                              products: state.products.map((x) =>
                                x.id === p.id ? { ...x, active: !x.active } : x
                              ),
                            });
                          }}
                          className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            p.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {p.active ? `Live (${p.stock})` : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateState({
                              ...state,
                              products: state.products.filter((x) => x.id !== p.id),
                            });
                            onToast(`Removed ${p.title}`);
                          }}
                          className="cursor-pointer rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          aria-label="Delete product"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Orders Tab (Admin & Seller) */}
      {mode !== 'customer' && activeSubTab === 'orders' && (
        <div className="space-y-2.5">
          {state.orders.length === 0 ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
              No orders yet for Store #2.
            </p>
          ) : (
            state.orders.map((ord) => (
              <div
                key={ord.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-white p-4 text-xs"
              >
                <div>
                  <p className="font-mono font-black text-slate-900">
                    #{ord.orderNumber} · {ord.customerName} ({ord.phone})
                  </p>
                  <p className="text-slate-600">{ord.itemSummary}</p>
                  <p className="text-[11px] text-slate-500">
                    {ord.city} · {ord.paymentMethod} · <strong className="font-mono text-slate-900">{formatINR(ord.total)}</strong> · {ord.createdAt}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={ord.status}
                    onChange={(e) => updateOrderStatus(ord.id, e.target.value as AllInOneOrder['status'])}
                    className="rounded-xl border-2 border-[#141932] bg-white px-2.5 py-1.5 text-xs font-bold capitalize"
                  >
                    {(['pending', 'confirmed', 'packed', 'shipped', 'delivered'] as const).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Settings Tab (Admin & Seller) */}
      {mode !== 'customer' && activeSubTab === 'settings' && (
        <div className="grid grid-cols-1 gap-4 rounded-2xl border-2 border-[#141932] bg-white p-5 sm:grid-cols-2">
          <div>
            <label className="text-xs font-bold text-slate-700">Store #2 Display Name</label>
            <input
              value={state.storeName}
              onChange={(e) => updateState({ ...state, storeName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">Direct UPI ID</label>
            <div className="mt-1 flex gap-2">
              <input
                value={state.upiId}
                onChange={(e) => updateState({ ...state, upiId: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(state.upiId);
                  onToast(`Copied ${state.upiId}`);
                }}
                className="cursor-pointer rounded-xl bg-[#141932] px-3 py-2 text-white"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-bold text-slate-700">Store Announcement Banner</label>
            <input
              value={state.announcement}
              onChange={(e) => updateState({ ...state, announcement: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">Commission %</label>
            <input
              type="number"
              min={0}
              max={50}
              value={state.commissionPercent}
              onChange={(e) => updateState({ ...state, commissionPercent: Number(e.target.value) || 0 })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 pt-5 text-xs font-bold text-slate-800">
            <input
              type="checkbox"
              checked={state.codEnabled}
              onChange={(e) => updateState({ ...state, codEnabled: e.target.checked })}
              className="accent-[#D41B5B]"
            />
            Cash on Delivery (COD) Enabled
          </label>
        </div>
      )}

      {/* Quick Customer Checkout Modal for Store #2 */}
      {checkoutProduct && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setCheckoutProduct(null)}
        >
          <form
            onSubmit={handlePlaceQuickOrder}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-3xl border-4 border-[#141932] bg-white p-6 shadow-2xl"
          >
            <h3 className="font-display text-xl font-black text-[#141932]">
              Order on BITTU YADAV ALL IN ONE
            </h3>
            <p className="rounded-xl bg-amber-50 p-3 text-xs font-bold text-[#141932]">
              {checkoutProduct.title} · <span className="font-mono text-[#D41B5B]">{formatINR(checkoutProduct.price)}</span>
            </p>
            <input required value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Your Full Name" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs" />
            <input required value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="10-digit Mobile Number" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs" />
            <input required value={custCity} onChange={(e) => setCustCity(e.target.value)} placeholder="Village / City / Pincode" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs" />
            <div className="grid grid-cols-3 gap-2">
              {(['UPI', 'COD', 'Card'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCustPay(m)}
                  className={`cursor-pointer rounded-xl border-2 py-2 text-xs font-black ${
                    custPay === m ? 'border-[#141932] bg-[#141932] text-[#FEF08A]' : 'border-slate-200 text-slate-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setCheckoutProduct(null)} className="flex-1 cursor-pointer rounded-xl border border-slate-300 py-2.5 text-xs font-bold">
                Cancel
              </button>
              <button type="submit" className="flex-1 cursor-pointer rounded-xl bg-[#D41B5B] py-2.5 text-xs font-black text-white">
                Confirm Order ({formatINR(checkoutProduct.price)})
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
