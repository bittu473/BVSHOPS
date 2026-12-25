import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Package,
  Printer,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { downloadCsv } from '../../lib/exportCsv';
import {
  deleteCouponDoc,
  deleteProductDoc,
  formatDateShort,
  formatINR,
  initializeAllFirestoreCollections,
  loadAllCouponsAdmin,
  loadAllOrdersAdmin,
  loadAllPayoutsAdmin,
  loadAllProductsAdmin,
  loadAllSellersAdmin,
  loadAllUsersAdmin,
  loadCart,
  loadReviews,
  loadStoreSettings,
  loadWishlist,
  publishInitialCatalogToFirestore,
  saveCoupon,
  saveStoreSettings,
  updateOrderStatus,
  updatePayoutStatusAdmin,
  updateSellerStatusAdmin,
  updateUserRoleAdmin,
} from '../../lib/firestoreService';
import { DEFAULT_STORE_SETTINGS, ORIGINAL_ASSETS } from '../../lib/originalAssets';
import {
  PRODUCT_CATEGORIES,
  type Coupon,
  type Order,
  type OrderStatus,
  type PanelView,
  type Payout,
  type PayoutStatus,
  type Product,
  type Review,
  type SellerStatus,
  type SellerStore,
  type StoreSettings,
  type UserProfile,
  type UserRole,
} from '../../lib/types';
import { InvoiceModal } from '../ui/InvoiceModal';
import { SafeImage } from '../ui/SafeImage';
import { AdminAuthScreen } from './AdminAuthScreen';

interface AdminPanelProps {
  onSwitchPanel: (panel: PanelView) => void;
  onOpenAuth: (panel?: PanelView) => void;
  onToast: (msg: string) => void;
}

type AdminTab =
  | 'dashboard'
  | 'analytics'
  | 'orders'
  | 'products'
  | 'sellers'
  | 'users'
  | 'coupons'
  | 'payouts'
  | 'reviews'
  | 'settings'
  | 'system';

const PIE_COLORS = ['#3B82F6', '#D41B5B', '#8B5CF6', '#10B981', '#F59E0B', '#64748B'];

export function AdminPanel({ onSwitchPanel, onOpenAuth, onToast }: AdminPanelProps) {
  const { user, isAdmin, profile } = useAuth();
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sellers, setSellers] = useState<SellerStore[]>([]);
  const [usersList, setUsersList] = useState<(UserProfile & { isAdminRecord?: boolean })[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  const [sName, setSName] = useState(DEFAULT_STORE_SETTINGS.storeName);
  const [sTagline, setSTagline] = useState(DEFAULT_STORE_SETTINGS.tagline || '');
  const [sAnnouncement, setSAnnouncement] = useState(DEFAULT_STORE_SETTINGS.announcementText || '');
  const [sFreeShip, setSFreeShip] = useState(String(DEFAULT_STORE_SETTINGS.freeShippingThreshold));
  const [sCommission, setSCommission] = useState(String(DEFAULT_STORE_SETTINGS.commissionPercent));
  const [sEmail, setSEmail] = useState(DEFAULT_STORE_SETTINGS.supportEmail || '');

  const [newCode, setNewCode] = useState('');
  const [newPercent, setNewPercent] = useState('15');
  const [newMin, setNewMin] = useState('499');

  const fetchAllAdminData = async () => {
    setLoading(true);
    try {
      const [prods, ords, sells, usrs, cpns, pays, revs, sett, wish, cart] = await Promise.all([
        loadAllProductsAdmin().catch(() => []),
        loadAllOrdersAdmin().catch(() => []),
        loadAllSellersAdmin().catch(() => []),
        loadAllUsersAdmin().catch(() => []),
        loadAllCouponsAdmin().catch(() => []),
        loadAllPayoutsAdmin().catch(() => []),
        loadReviews().catch(() => []),
        loadStoreSettings().catch(() => DEFAULT_STORE_SETTINGS),
        user ? loadWishlist(user.uid).catch(() => []) : Promise.resolve([]),
        user ? loadCart(user.uid).catch(() => []) : Promise.resolve([]),
      ]);
      setProducts(prods);
      setOrders(ords);
      setSellers(sells);
      setUsersList(usrs);
      setCoupons(cpns);
      setPayouts(pays);
      setReviews(revs);
      setWishlistCount(wish.length);
      setCartCount(cart.length);
      setSettings(sett);
      setSName(sett.storeName);
      setSTagline(sett.tagline || '');
      setSAnnouncement(sett.announcementText || '');
      setSFreeShip(String(sett.freeShippingThreshold));
      setSCommission(String(sett.commissionPercent));
      setSEmail(sett.supportEmail || '');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || !isAdmin) return;
    void fetchAllAdminData();
  }, [user, isAdmin]);

  const metrics = useMemo(() => {
    const valid = orders.filter((o) => o.status !== 'cancelled');
    const revenue = valid.reduce((s, o) => s + o.total, 0);
    const aov = valid.length > 0 ? Math.round(revenue / valid.length) : 0;
    const commissionEarned = Math.round((revenue * (settings.commissionPercent || 10)) / 100);
    const pendingPayouts = payouts.filter((p) => p.status === 'pending').length;
    const pendingSellers = sellers.filter((s) => s.status === 'pending').length;
    return { revenue, aov, commissionEarned, orderCount: orders.length, pendingPayouts, pendingSellers };
  }, [orders, payouts, sellers, settings]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of products) map[p.category] = (map[p.category] || 0) + 1;
    return PRODUCT_CATEGORIES.map((name) => ({ name, value: map[name] || 0 })).filter((x) => x.value > 0);
  }, [products]);

  const orderStatusData = useMemo(() => {
    const statuses: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
    return statuses.map((st) => ({
      status: st,
      count: orders.filter((o) => o.status === st).length,
    }));
  }, [orders]);

  const revenueCurve = useMemo(() => {
    if (orders.length === 0) {
      return ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'].map((label) => ({ label, revenue: 0 }));
    }
    let cumulative = 0;
    return orders.slice(0, 12).map((o) => {
      if (o.status !== 'cancelled') cumulative += o.total;
      return { label: `#${o.orderNumber.slice(-3)}`, revenue: cumulative };
    });
  }, [orders]);

  const handleSeedCatalog = async () => {
    if (!user || !isAdmin) return;
    setSeeding(true);
    try {
      await publishInitialCatalogToFirestore(user.uid);
      await fetchAllAdminData();
      onToast('All 10 original BV Shop products, coupons, reviews & settings published to Firestore!');
    } catch {
      onToast('Could not publish catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleInitAllCollections = async () => {
    if (!user || !isAdmin) return;
    setSeeding(true);
    try {
      const res = await initializeAllFirestoreCollections(
        user.uid,
        user.email || 'bittukumarparewa91029@gmail.com',
        profile?.displayName || user.displayName || 'Bittu Kumar'
      );
      await fetchAllAdminData();
      if (res.created.length === 0) {
        onToast('All 12 Cloud Firestore collections are already initialized!');
      } else {
        onToast(
          `${res.created.length} Cloud Firestore collection${res.created.length === 1 ? '' : 's'} created (${res.skipped} doc${res.skipped === 1 ? '' : 's'} already existed)!`
        );
      }
    } catch {
      onToast('Could not initialize all collections. Check permissions.');
    } finally {
      setSeeding(false);
    }
  };

  if (!user || !isAdmin) {
    return (
      <AdminAuthScreen
        currentUserEmail={user?.email}
        onGoogleAuth={() => onOpenAuth('admin')}
        onReturnStore={() => onSwitchPanel('store')}
      />
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'products', label: 'Products & Stock', icon: Package },
    { id: 'sellers', label: 'Seller Approvals', icon: Store },
    { id: 'users', label: 'Customers & Roles', icon: Users },
    { id: 'coupons', label: 'Coupons & Offers', icon: Tag },
    { id: 'payouts', label: 'Payouts & Finance', icon: Wallet },
    { id: 'reviews', label: 'Reviews Moderation', icon: MessageSquare },
    { id: 'settings', label: 'Store Settings', icon: Settings },
    { id: 'system', label: 'System & Audit', icon: Activity },
  ];

  const SidebarContent = (
    <div className="bv-scroll flex h-full flex-col justify-between overflow-y-auto bg-[#0D1020] p-4 text-white">
      <div>
        <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-3 shadow-md">
          <img src={ORIGINAL_ASSETS.iconDark} alt="" className="h-9 w-9 rounded-xl object-cover" />
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-bold leading-none">BV Admin</p>
            <p className="mt-0.5 truncate text-[10px] text-blue-100">Command Console</p>
          </div>
        </div>

        <nav className="mt-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
        <button onClick={() => onSwitchPanel('store')} className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold hover:bg-white/10">
          <span>Store Panel</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
        <button onClick={() => onSwitchPanel('seller')} className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#D41B5B] px-3 py-2 text-xs font-semibold hover:bg-[#B8164E]">
          <span>Seller Panel</span>
          <Store className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F1F4FA] text-[#141932]">
      <aside className="hidden w-64 shrink-0 lg:block">{SidebarContent}</aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 bg-[#0D1020] shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[#DCE2F0] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileNavOpen(true)} className="cursor-pointer p-1.5 lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              <span>Admin Console</span>
              <span>/</span>
              <span className="font-bold capitalize text-[#141932]">{tab}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {products.length === 0 && (
              <button
                onClick={() => void handleSeedCatalog()}
                disabled={seeding}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#D41B5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8164E]"
              >
                <Database className="h-3.5 w-3.5" />
                {seeding ? 'Publishing...' : 'Publish Original Catalog'}
              </button>
            )}
            <button
              onClick={() =>
                downloadCsv(
                  'bv-admin-orders.csv',
                  orders.map((o) => ({
                    Order: o.orderNumber,
                    Customer: o.customerName,
                    City: o.shippingCity,
                    Payment: o.paymentMethod,
                    Total: o.total,
                    Status: o.status,
                  }))
                )
              }
              className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE2F0] px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
              Export Orders
            </button>
            <button
              onClick={() => onOpenAuth('admin')}
              className="cursor-pointer rounded-full bg-[#141932] px-3.5 py-2 text-xs font-semibold text-white"
            >
              {profile?.displayName?.split(' ')[0] || 'Admin'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {products.length === 0 && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50 p-4">
              <div>
                <p className="text-sm font-bold text-[#141932]">Publish BV Shop Original Catalog to Firestore</p>
                <p className="text-xs text-slate-600">
                  One click persists all 10 original beauty products, 3 coupons, 3 customer reviews, and global settings into your live database.
                </p>
              </div>
              <button
                onClick={() => void handleSeedCatalog()}
                disabled={seeding}
                className="cursor-pointer rounded-full bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                {seeding ? 'Publishing...' : 'Publish Now'}
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => <div key={n} className="h-28 animate-pulse rounded-2xl bg-white" />)}
            </div>
          ) : tab === 'dashboard' ? (
            <div className="space-y-6">
              <div className="rounded-3xl bg-gradient-to-r from-[#0D1020] via-[#1C2552] to-[#2E3A87] p-6 text-white shadow-md">
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-300">
                  Executive Overview
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
                  Total Revenue: <span className="font-mono">{formatINR(metrics.revenue)}</span>
                </h1>
                <p className="mt-1 text-xs text-blue-100">
                  {metrics.pendingSellers} seller approvals pending · {metrics.pendingPayouts} payouts queued · Avg Order Value {formatINR(metrics.aov)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  { label: 'Total Orders', value: String(metrics.orderCount), color: 'text-blue-700' },
                  { label: 'Commission Earned', value: formatINR(metrics.commissionEarned), color: 'text-emerald-700' },
                  { label: 'Catalog Products', value: String(products.length), color: 'text-[#141932]' },
                  { label: 'Active Sellers', value: String(sellers.length), color: 'text-[#D41B5B]' },
                ].map((k) => (
                  <div key={k.label} className="rounded-2xl border border-[#DCE2F0] bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">{k.label}</p>
                    <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${k.color}`}>{k.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#DCE2F0] bg-white p-5">
                  <h2 className="text-sm font-bold">Cumulative Revenue Growth</h2>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueCurve}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8EDF7" />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip formatter={(val) => formatINR(Number(val))} />
                        <Area type="monotone" dataKey="revenue" stroke="#2563EB" fill="#DBEAFE" strokeWidth={2.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="rounded-2xl border border-[#DCE2F0] bg-white p-5">
                  <h2 className="text-sm font-bold">Order Pipeline</h2>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={orderStatusData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8EDF7" />
                        <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'analytics' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#DCE2F0] bg-white p-5">
                <h2 className="text-sm font-bold">Catalog Category Share</h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={86} label>
                        {categoryBreakdown.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="space-y-4 rounded-2xl border border-[#DCE2F0] bg-white p-6">
                <h2 className="text-sm font-bold">Financial Breakdown</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span>Gross Merchandise Value</span><span className="font-mono font-bold">{formatINR(metrics.revenue)}</span></div>
                  <div className="flex justify-between"><span>Avg Order Value</span><span className="font-mono font-bold">{formatINR(metrics.aov)}</span></div>
                  <div className="flex justify-between"><span>Commission Rate</span><span className="font-mono font-bold">{settings.commissionPercent}%</span></div>
                  <div className="flex justify-between"><span>Estimated Commission</span><span className="font-mono font-bold text-emerald-700">{formatINR(metrics.commissionEarned)}</span></div>
                  <div className="flex justify-between"><span>Registered Customers</span><span className="font-mono font-bold">{usersList.length}</span></div>
                </div>
              </div>
            </div>
          ) : tab === 'orders' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold">Orders ({filteredOrders.length})</h1>
                <div className="flex flex-wrap gap-2">
                  {(['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => setOrderFilter(st)}
                      className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        orderFilter === st ? 'bg-blue-600 text-white' : 'bg-white ring-1 ring-[#DCE2F0]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#DCE2F0] bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#DCE2F0] bg-[#F8FAFE] text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">City / Mode</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1F8]">
                    {filteredOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="px-4 py-3 font-mono font-bold">#{ord.orderNumber}</td>
                        <td className="px-4 py-3">{ord.customerName}</td>
                        <td className="px-4 py-3 text-slate-500">{ord.shippingCity} · {ord.paymentMethod}</td>
                        <td className="px-4 py-3 text-right font-mono">{formatINR(ord.total)}</td>
                        <td className="px-4 py-3">
                          <select
                            value={ord.status}
                            onChange={async (e) => {
                              const st = e.target.value as OrderStatus;
                              await updateOrderStatus(ord.id, st);
                              setOrders((prev) => prev.map((o) => (o.id === ord.id ? { ...o, status: st } : o)));
                              onToast(`Order #${ord.orderNumber} set to ${st}`);
                            }}
                            className="rounded-lg border border-[#DCE2F0] bg-white px-2.5 py-1 text-xs capitalize"
                          >
                            {(['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => setInvoiceOrder(ord)} className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                            <Printer className="h-3.5 w-3.5" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'products' ? (
            <div className="overflow-x-auto rounded-2xl border border-[#DCE2F0] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DCE2F0] bg-[#F8FAFE] text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Seller</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                    <th className="px-4 py-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F8]">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <SafeImage src={p.image} alt={p.title} className="h-10 w-10 rounded-lg object-cover" />
                          <span className="font-medium">{p.title}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{p.sellerName}</td>
                      <td className="px-4 py-3 text-slate-500">{p.category}</td>
                      <td className="px-4 py-3 text-right font-mono">{formatINR(p.price)}</td>
                      <td className="px-4 py-3 text-right font-mono">{p.stock}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={async () => {
                            await deleteProductDoc(p.id);
                            setProducts((prev) => prev.filter((x) => x.id !== p.id));
                          }}
                          className="cursor-pointer text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="inline h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : tab === 'sellers' ? (
            <div className="overflow-x-auto rounded-2xl border border-[#DCE2F0] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DCE2F0] bg-[#F8FAFE] text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Store Name</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">UPI ID</th>
                    <th className="px-4 py-3">Approval</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F8]">
                  {sellers.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">No sellers registered yet.</td></tr>
                  ) : (
                    sellers.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3 font-semibold">{s.storeName}</td>
                        <td className="px-4 py-3 text-slate-500">{s.ownerName}</td>
                        <td className="px-4 py-3 text-slate-500">{s.category}</td>
                        <td className="px-4 py-3 font-mono text-xs">{s.upiId || '—'}</td>
                        <td className="px-4 py-3">
                          <select
                            value={s.status}
                            onChange={async (e) => {
                              const st = e.target.value as SellerStatus;
                              await updateSellerStatusAdmin(s.id, st);
                              setSellers((prev) => prev.map((x) => (x.id === s.id ? { ...x, status: st } : x)));
                              onToast(`${s.storeName} marked ${st}`);
                            }}
                            className="rounded-lg border border-[#DCE2F0] bg-white px-2.5 py-1 text-xs capitalize"
                          >
                            <option value="pending">pending</option>
                            <option value="active">active</option>
                            <option value="suspended">suspended</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : tab === 'users' ? (
            <div className="overflow-x-auto rounded-2xl border border-[#DCE2F0] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DCE2F0] bg-[#F8FAFE] text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3">Role (RBAC)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F8]">
                  {usersList.map((u) => (
                    <tr key={u.uid}>
                      <td className="px-4 py-3 font-medium">{u.displayName}</td>
                      <td className="px-4 py-3 text-slate-500">{formatDateShort(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <select
                          value={u.isAdminRecord ? 'admin' : u.role}
                          disabled={u.uid === user.uid}
                          onChange={async (e) => {
                            const role = e.target.value as UserRole;
                            await updateUserRoleAdmin(u, role);
                            setUsersList((prev) =>
                              prev.map((x) => (x.uid === u.uid ? { ...x, role, isAdminRecord: role === 'admin' } : x))
                            );
                            onToast(`Updated role for ${u.displayName} to ${role}`);
                          }}
                          className="rounded-lg border border-[#DCE2F0] bg-white px-2.5 py-1 text-xs capitalize"
                        >
                          <option value="customer">customer</option>
                          <option value="seller">seller</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : tab === 'coupons' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveCoupon(
                    { code: newCode, sellerId: user.uid, discountPercent: Number(newPercent), minOrder: Number(newMin), active: true, description: `${newPercent}% off storewide` },
                    true
                  );
                  setCoupons(await loadAllCouponsAdmin());
                  setNewCode('');
                  onToast('Global coupon added!');
                }}
                className="space-y-3 rounded-2xl border border-[#DCE2F0] bg-white p-6 lg:col-span-2"
              >
                <h2 className="font-display text-xl font-bold">Create Storewide Coupon</h2>
                <input required value={newCode} onChange={(e) => setNewCode(e.target.value.toUpperCase())} placeholder="WELCOME25" className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 font-mono text-sm uppercase" />
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" min={1} max={80} value={newPercent} onChange={(e) => setNewPercent(e.target.value)} className="rounded-xl border border-[#DCE2F0] px-3 py-2 font-mono text-sm" />
                  <input type="number" min={0} value={newMin} onChange={(e) => setNewMin(e.target.value)} className="rounded-xl border border-[#DCE2F0] px-3 py-2 font-mono text-sm" />
                </div>
                <button type="submit" className="w-full cursor-pointer rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white">Create Coupon</button>
              </form>
              <div className="space-y-3 lg:col-span-3">
                {coupons.map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-2xl border border-[#DCE2F0] bg-white p-4">
                    <div>
                      <p className="font-mono font-bold text-blue-700">{c.code}</p>
                      <p className="text-xs text-slate-500">{c.discountPercent}% off · Min {formatINR(c.minOrder)}</p>
                    </div>
                    <button onClick={async () => { await deleteCouponDoc(c.id); setCoupons((prev) => prev.filter((x) => x.id !== c.id)); }} className="cursor-pointer text-slate-400 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'payouts' ? (
            <div className="overflow-x-auto rounded-2xl border border-[#DCE2F0] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DCE2F0] bg-[#F8FAFE] text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Seller</th>
                    <th className="px-4 py-3">UPI ID</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F8]">
                  {payouts.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-500">No payouts requested yet.</td></tr>
                  ) : (
                    payouts.map((pay) => (
                      <tr key={pay.id}>
                        <td className="px-4 py-3 font-medium">{pay.sellerName}</td>
                        <td className="px-4 py-3 font-mono text-xs">{pay.upiId}</td>
                        <td className="px-4 py-3 text-right font-mono">{formatINR(pay.amount)}</td>
                        <td className="px-4 py-3">
                          <select
                            value={pay.status}
                            onChange={async (e) => {
                              const st = e.target.value as PayoutStatus;
                              await updatePayoutStatusAdmin(pay.id, st, `Reviewed ${new Date().toLocaleDateString()}`);
                              setPayouts((prev) => prev.map((x) => (x.id === pay.id ? { ...x, status: st } : x)));
                              onToast(`Payout marked ${st}`);
                            }}
                            className="rounded-lg border border-[#DCE2F0] bg-white px-2.5 py-1 text-xs capitalize"
                          >
                            <option value="pending">pending</option>
                            <option value="approved">approved</option>
                            <option value="paid">paid</option>
                            <option value="rejected">rejected</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : tab === 'reviews' ? (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-[#DCE2F0] bg-white p-5">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">{r.authorName} · {r.productTitle}</span>
                    <span className="font-mono text-blue-700">{r.rating}/5</span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600">{r.comment}</p>
                </div>
              ))}
            </div>
          ) : tab === 'system' ? (
            <div className="space-y-6">
              <div className="rounded-3xl border border-blue-200 bg-gradient-to-r from-[#0D1020] via-[#172145] to-[#1E3A8A] p-6 text-white shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-200">
                      <Database className="h-4 w-4" />
                      Cloud Firestore Database
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold">
                      All 12 Firestore Collections
                    </h2>
                    <p className="mt-1 text-xs text-blue-100/90">
                      Ek click me saare 12 collections Firebase Cloud Firestore me starter data ke saath create aur initialize karein.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleInitAllCollections()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold text-[#0D1020] shadow-lg transition hover:bg-blue-50 disabled:opacity-60"
                  >
                    <Database className="h-4 w-4 text-blue-600" />
                    {seeding ? 'Creating Collections...' : 'Create All 12 Collections'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { name: '/admins/{uid}', desc: 'Verified administrator allowlist', count: usersList.filter((u) => u.isAdminRecord).length || 1 },
                  { name: '/users/{uid}', desc: 'User profiles & roles', count: usersList.length },
                  { name: '/users/{uid}/private/info', desc: 'Isolated PII (email, phone, address)', count: user ? 1 : 0 },
                  { name: '/users/{uid}/wishlist/{id}', desc: 'Saved customer wishlist items', count: wishlistCount },
                  { name: '/users/{uid}/cart/{id}', desc: 'Persistent shopping bag', count: cartCount },
                  { name: '/sellers/{sellerId}', desc: 'Seller storefronts & status', count: sellers.length },
                  { name: '/products/{productId}', desc: 'Beauty product catalog', count: products.length },
                  { name: '/orders/{orderId}', desc: 'Customer orders & tracking', count: orders.length },
                  { name: '/coupons/{couponId}', desc: 'Promo codes & discount rules', count: coupons.length },
                  { name: '/reviews/{reviewId}', desc: 'Ratings, reviews & replies', count: reviews.length },
                  { name: '/payouts/{payoutId}', desc: 'Seller UPI withdrawal requests', count: payouts.length },
                  { name: '/settings/global', desc: 'Global BV Shop configuration', count: settings.catalogSeeded ? 1 : 0 },
                ].map((col) => (
                  <div
                    key={col.name}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-[#DCE2F0] bg-white p-4 shadow-2xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-bold text-[#0D1020]">{col.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{col.desc}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                        col.count > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {col.count > 0 && <CheckCircle2 className="h-3 w-3" />}
                      {col.count}
                    </span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-[#DCE2F0] bg-white p-6">
                  <h2 className="font-display text-xl font-bold">Architecture &amp; Security</h2>
                  <ul className="mt-3 space-y-2 text-sm text-slate-600">
                    <li>Firebase Project: <code className="font-mono text-xs text-blue-700">sonic-glazing-469014-j0</code></li>
                    <li>Auth: Google Sign-In unified across Store, Seller &amp; Admin</li>
                    <li>Isolated PII under <code>/users/&#123;uid&#125;/private/info</code></li>
                    <li>Security Rules: Role-based checks deployed &amp; verified</li>
                    <li>Assets: 100% original BV Shop imagery bundled locally</li>
                  </ul>
                </div>
                <div className="rounded-2xl border border-[#DCE2F0] bg-white p-6">
                  <h2 className="font-display text-xl font-bold">Original Blueprint Archive</h2>
                  <img src={ORIGINAL_ASSETS.sheetOverviewPoster} alt="BV Shop 3-Panel Overview" className="mt-3 rounded-xl border border-[#DCE2F0] object-cover" />
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const next: Omit<StoreSettings, 'updatedAt'> = {
                  storeName: sName,
                  tagline: sTagline,
                  announcementText: sAnnouncement,
                  freeShippingThreshold: Number(sFreeShip) || 0,
                  commissionPercent: Number(sCommission) || 0,
                  supportEmail: sEmail,
                  catalogSeeded: settings.catalogSeeded,
                };
                await saveStoreSettings(next);
                setSettings(next);
                onToast('Global store settings saved!');
              }}
              className="max-w-2xl space-y-4 rounded-2xl border border-[#DCE2F0] bg-white p-6"
            >
              <h1 className="font-display text-2xl font-bold">Global Store Configuration</h1>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Store Name" className="rounded-xl border border-[#DCE2F0] px-3 py-2.5 text-sm" />
                <input value={sTagline} onChange={(e) => setSTagline(e.target.value)} placeholder="Tagline" className="rounded-xl border border-[#DCE2F0] px-3 py-2.5 text-sm" />
              </div>
              <input value={sAnnouncement} onChange={(e) => setSAnnouncement(e.target.value)} placeholder="Announcement Banner" className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2.5 text-sm" />
              <div className="grid grid-cols-3 gap-3">
                <input type="number" value={sFreeShip} onChange={(e) => setSFreeShip(e.target.value)} placeholder="Free ship ₹" className="rounded-xl border border-[#DCE2F0] px-3 py-2.5 font-mono text-sm" />
                <input type="number" value={sCommission} onChange={(e) => setSCommission(e.target.value)} placeholder="Commission %" className="rounded-xl border border-[#DCE2F0] px-3 py-2.5 font-mono text-sm" />
                <input value={sEmail} onChange={(e) => setSEmail(e.target.value)} placeholder="Support Email" className="rounded-xl border border-[#DCE2F0] px-3 py-2.5 text-sm" />
              </div>
              <button type="submit" className="cursor-pointer rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white">
                Save Global Settings
              </button>
            </form>
          )}
        </main>
      </div>

      <InvoiceModal order={invoiceOrder} mode="invoice" onClose={() => setInvoiceOrder(null)} />
    </div>
  );
}
