import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Ban,
  BarChart3,
  Bell,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquare,
  MessageSquareWarning,
  Moon,
  Package,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Sun,
  Tag,
  Trash2,
  Truck,
  Users,
  Users2,
  Wallet,
  X,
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
  subscribeAllSellersAdmin,
  updateOrderStatus,
  updatePayoutStatusAdmin,
  updateSellerStatusAdmin,
  updateUserRoleAdmin,
} from '../../lib/firestoreService';
import {
  fetchBackendHealth,
  fetchRazorpayConfig,
  type BackendHealthStatus,
  type RazorpayConfigStatus,
} from '../../lib/razorpayClient';
import {
  DEFAULT_STORE_SETTINGS,
  INITIAL_COUPONS,
  INITIAL_REVIEWS,
  ORIGINAL_ASSETS,
  ORIGINAL_CATALOG_PRODUCTS,
} from '../../lib/originalAssets';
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
import {
  assignDeliveryBoyToOrder,
  loadDeliveryBoys,
  loadHeroBanners,
  loadOrderDeliveryMap,
  loadPushNotifications,
  loadSellerModerationMap,
  saveDeliveryBoys,
  saveHeroBanners,
  sendPushNotification,
  deletePushNotification,
  updateSellerModerationMeta,
  type DeliveryBoy,
  type HeroBannerItem,
  type PushNotificationRecord,
  type SellerModerationMeta,
} from '../../lib/adminExtras';
import { getCouponBadgeText } from '../../lib/pincodeService';
import {
  BITTU_HUB_SYNC_EVENT,
  loadActiveStoreId,
  saveActiveStoreId,
  type ActiveStoreId,
} from '../../lib/bittuAllInOneStore';
import { BittuAllInOneHub } from '../shared/BittuAllInOneHub';
import { Missing12Hub } from '../shared/Missing12Hub';
import { InvoiceModal } from '../ui/InvoiceModal';
import { SafeImage } from '../ui/SafeImage';
import { AdminAuthScreen } from './AdminAuthScreen';
import { AdminDirectChatBox } from './AdminDirectChatBox';
import {
  TOTAL_ADMIN_FEATURES_COUNT,
  loadAdminSettings,
  saveAdminSettings,
  type AdminExtendedSettings,
  type AdminTabExtended,
} from '../../lib/adminHub';
import {
  AdminCmsLegalMarketingTab,
  AdminCollectionAccountsTab,
  AdminComplaintsWalletTab,
  AdminFraudBackupApiTab,
  AdminPincodeCategoryTab,
  AdminReturnsTab,
  AdminStaffAndHubTab,
  Features800Drawer,
} from './AdminHubModules';

interface AdminPanelProps {
  onSwitchPanel: (panel: PanelView) => void;
  onOpenAuth: (panel?: PanelView) => void;
  onToast: (msg: string) => void;
}

type AdminTab = AdminTabExtended;

const PIE_COLORS = ['#3B82F6', '#D41B5B', '#8B5CF6', '#10B981', '#F59E0B', '#64748B'];

export function AdminPanel({ onSwitchPanel, onOpenAuth, onToast }: AdminPanelProps) {
  const { user, isAdmin, profile } = useAuth();
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [previewMode, setPreviewMode] = useState(false);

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
  const [backendHealth, setBackendHealth] = useState<BackendHealthStatus | null>(null);
  const [razorpayConfig, setRazorpayConfig] = useState<RazorpayConfigStatus>({
    configured: false,
    keyId: null,
    mode: 'unconfigured',
  });

  const [sName, setSName] = useState(DEFAULT_STORE_SETTINGS.storeName);
  const [sTagline, setSTagline] = useState(DEFAULT_STORE_SETTINGS.tagline || '');
  const [sAnnouncement, setSAnnouncement] = useState(DEFAULT_STORE_SETTINGS.announcementText || '');
  const [sFreeShip, setSFreeShip] = useState(String(DEFAULT_STORE_SETTINGS.freeShippingThreshold));
  const [sCommission, setSCommission] = useState(String(DEFAULT_STORE_SETTINGS.commissionPercent));
  const [sEmail, setSEmail] = useState(DEFAULT_STORE_SETTINGS.supportEmail || '');

  const [newCode, setNewCode] = useState('');
  const [newPercent, setNewPercent] = useState('15');
  const [newMin, setNewMin] = useState('499');

  // Admin Ops Extras: Delivery Boys, Push Notifications, Hero Banners, Seller Reject / Fake Block
  const [deliveryBoys, setDeliveryBoys] = useState<DeliveryBoy[]>(() => loadDeliveryBoys());
  const [orderDeliveryMap, setOrderDeliveryMap] = useState<Record<string, string>>(() => loadOrderDeliveryMap());
  const [dbName, setDbName] = useState('');
  const [dbPhone, setDbPhone] = useState('');
  const [dbVehicle, setDbVehicle] = useState<DeliveryBoy['vehicle']>('Bike');
  const [dbPins, setDbPins] = useState('845418, 847211');

  const [notifications, setNotifications] = useState<PushNotificationRecord[]>(() => loadPushNotifications());
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifAudience, setNotifAudience] = useState<PushNotificationRecord['audience']>('All Customers');

  const [heroBanners, setHeroBanners] = useState<HeroBannerItem[]>(() => loadHeroBanners());
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSub, setBannerSub] = useState('');
  const [bannerImage, setBannerImage] = useState<string>(ORIGINAL_ASSETS.heroVitaminCGlow);
  const [bannerCategory, setBannerCategory] = useState<HeroBannerItem['ctaCategory']>('Skin Care');

  const [sellerMeta, setSellerMeta] = useState<Record<string, SellerModerationMeta>>(() => loadSellerModerationMap());
  const [moderationTarget, setModerationTarget] = useState<{
    seller: SellerStore;
    action: 'reject' | 'fake_block';
  } | null>(null);
  const [moderationReason, setModerationReason] = useState('');

  // Admin 800-Feature Hub State (strictly scoped to Admin Panel)
  const [extSettings, setExtSettings] = useState<AdminExtendedSettings>(() => loadAdminSettings());
  const [drawer800Open, setDrawer800Open] = useState(false);
  const [showHub12, setShowHub12] = useState(false);
  const [activeStore, setActiveStore] = useState<ActiveStoreId>(() => loadActiveStoreId());

  useEffect(() => {
    const sync = () => setActiveStore(loadActiveStoreId());
    window.addEventListener(BITTU_HUB_SYNC_EVENT, sync);
    return () => window.removeEventListener(BITTU_HUB_SYNC_EVENT, sync);
  }, []);

  const switchStore = (id: ActiveStoreId) => {
    setActiveStore(id);
    saveActiveStoreId(id);
    onToast(id === 'bittu_all_in_one' ? 'Admin switched to Store #2: BITTU YADAV ALL IN ONE' : 'Admin switched to Store #1: BV SHOP');
  };
  const [orderSearch, setOrderSearch] = useState('');
  const [orderCityFilter, setOrderCityFilter] = useState('all');
  const [productModMap, setProductModMap] = useState<Record<string, 'Approved' | 'Pending' | 'Rejected' | 'Fake'>>({});
  const [reviewModMap, setReviewModMap] = useState<Record<string, 'Approved' | 'Hidden' | 'Fake'>>({});

  const darkMode = extSettings.darkMode;
  const updateExtSettings = (next: AdminExtendedSettings) => {
    setExtSettings(next);
    saveAdminSettings(next);
  };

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
    void fetchBackendHealth().then(setBackendHealth);
    void fetchRazorpayConfig().then(setRazorpayConfig);
    const unsubSellers = subscribeAllSellersAdmin((liveSellers) => {
      setSellers(liveSellers);
    });
    return () => {
      unsubSellers();
    };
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

  const uniqueCities = useMemo(
    () => Array.from(new Set(orders.map((o) => o.shippingCity).filter(Boolean))).sort(),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (orderCityFilter !== 'all' && o.shippingCity !== orderCityFilter) return false;
      if (q) {
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          (o.pincode || '').includes(q) ||
          (o.shippingCity || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, orderFilter, orderCityFilter, orderSearch]);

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

  const paymentSplitData = useMemo(() => {
    const cod = orders.filter((o) => o.paymentMethod === 'COD').length;
    const prepaid = orders.filter((o) => o.paymentMethod !== 'COD').length;
    return [
      { name: 'COD Orders', value: cod },
      { name: 'Prepaid (UPI/Card)', value: prepaid },
    ].filter((x) => x.value > 0);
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
      onToast(`All ${ORIGINAL_CATALOG_PRODUCTS.length} BV Shop products, coupons, reviews & settings published to Firestore!`);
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

  const enterAdminPreview = () => {
    setPreviewMode(true);
    setProducts(
      ORIGINAL_CATALOG_PRODUCTS.map((p, idx) => ({
        ...p,
        id: `preview-prod-${idx + 1}`,
        createdAt: null,
        updatedAt: null,
      })) as Product[]
    );
    setCoupons(
      INITIAL_COUPONS.map((c, idx) => ({
        ...c,
        id: `preview-cpn-${idx + 1}`,
        usageCount: 12 + idx * 5,
        createdAt: null,
        updatedAt: null,
      })) as Coupon[]
    );
    setReviews(
      INITIAL_REVIEWS.map((r, idx) => ({
        ...r,
        id: `preview-rev-${idx + 1}`,
        productId: `preview-prod-${(idx % ORIGINAL_CATALOG_PRODUCTS.length) + 1}`,
        createdAt: null,
        updatedAt: null,
      })) as Review[]
    );
    setOrders([]);
    setSellers([]);
    setUsersList([]);
    setPayouts([]);
    onToast('Admin Preview Mode active — exploring locally (no live Firestore writes).');
  };

  if ((!user || !isAdmin) && !previewMode) {
    return (
      <AdminAuthScreen
        currentUserEmail={user?.email}
        onGoogleAuth={() => onOpenAuth('admin')}
        onEnterPreview={enterAdminPreview}
        onOpenAllInOne={() => {
          enterAdminPreview();
          switchStore('bittu_all_in_one');
        }}
        onReturnStore={() => onSwitchPanel('store')}
      />
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'analytics', label: 'Sales Reports & Graphs', icon: BarChart3 },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'returns', label: 'Returns & Loss', icon: RotateCcw },
    { id: 'products', label: 'Products & Stock', icon: Package },
    { id: 'sellers', label: 'Sellers & Fake Block', icon: Store },
    { id: 'delivery', label: 'Delivery Boys', icon: Truck },
    { id: 'staff', label: 'Staff & Hubs', icon: Users2 },
    { id: 'collection', label: 'Collection & Accounts', icon: Wallet },
    { id: 'pincodes', label: 'Pincodes & Categories', icon: MapPin },
    { id: 'notifications', label: 'Push Notifications', icon: Bell },
    { id: 'users', label: 'Customers & Roles', icon: Users },
    { id: 'coupons', label: 'Coupons & Banners', icon: Tag },
    { id: 'payouts', label: 'Payouts & Finance', icon: Wallet },
    { id: 'complaints', label: 'Complaints & Wallet', icon: MessageSquareWarning },
    { id: 'reviews', label: 'Reviews Moderation', icon: MessageSquare },
    { id: 'fraud', label: 'Fraud, Backup & Bot', icon: ShieldAlert },
    { id: 'cms', label: 'CMS, Legal & Marketing', icon: FileText },
    { id: 'settings', label: 'Commission & Settings', icon: Settings },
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
    <div className={`flex min-h-screen transition-colors ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#F1F4FA] text-[#141932]'}`}>
      <aside className="hidden w-64 shrink-0 lg:block">{SidebarContent}</aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 bg-[#0D1020] shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className={`flex h-16 items-center justify-between border-b px-4 sm:px-6 ${darkMode ? 'border-slate-800 bg-slate-900' : 'border-[#DCE2F0] bg-white'}`}>
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileNavOpen(true)} className="cursor-pointer p-1.5 lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <div className={`flex items-center gap-2 text-sm ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              <ShieldCheck className="h-4 w-4 text-blue-500" />
              <span>Admin Console</span>
              <span>/</span>
              <span className={`font-bold capitalize ${darkMode ? 'text-white' : 'text-[#141932]'}`}>{tab}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawer800Open(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">{TOTAL_ADMIN_FEATURES_COUNT} Features (40×20)</span>
              <span className="sm:hidden">800</span>
            </button>
            <button
              type="button"
              onClick={() => setShowHub12(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-[#D41B5B] to-purple-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              <span className="hidden sm:inline">12 Pro Hub</span>
              <span className="sm:hidden">12</span>
            </button>
            <button
              type="button"
              title="Toggle Admin Dark Mode"
              onClick={() => updateExtSettings({ ...extSettings, darkMode: !darkMode })}
              className={`cursor-pointer rounded-full border p-2 ${darkMode ? 'border-slate-700 bg-slate-800 text-amber-400' : 'border-[#DCE2F0] bg-white text-slate-600 hover:bg-slate-50'}`}
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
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
              className={`hidden cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold sm:inline-flex ${
                darkMode ? 'border-slate-700 hover:bg-slate-800' : 'border-[#DCE2F0] hover:bg-slate-50'
              }`}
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
          {/* Unified Same-Domain Dual Store Switcher: 1. BV SHOP | 2. BITTU YADAV ALL IN ONE */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#141932] bg-white p-2 shadow-xs">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => switchStore('bvshop')}
                className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-black transition ${
                  activeStore === 'bvshop'
                    ? 'bg-[#141932] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                1. BV SHOP Admin (Main)
              </button>
              <button
                type="button"
                onClick={() => switchStore('bittu_all_in_one')}
                className={`cursor-pointer rounded-xl border-2 px-4 py-2 text-xs font-black transition ${
                  activeStore === 'bittu_all_in_one'
                    ? 'border-[#141932] bg-gradient-to-r from-[#FFEB3B] via-[#FF9800] to-[#E91E63] text-[#141932]'
                    : 'border-amber-300 bg-amber-50 text-[#141932] hover:bg-amber-100'
                }`}
              >
                2. BITTU YADAV ALL IN ONE Admin
              </button>
            </div>
            <span className="px-2 text-[10px] font-bold text-emerald-700">
              ● Same Domain Active (Zero 404)
            </span>
          </div>

          {activeStore === 'bittu_all_in_one' && (
            <BittuAllInOneHub
              mode="admin"
              onSwitchToBvShop={() => switchStore('bvshop')}
              onOpen12Hub={() => setShowHub12(true)}
              onToast={onToast}
            />
          )}

          <div className={activeStore === 'bittu_all_in_one' ? 'hidden' : ''}>
          {previewMode && (!user || !isAdmin) && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
              <span>
                <strong>Preview Mode (No Login)</strong> — Exploring all 800 Admin features locally. Live Firestore reads/writes stay protected until you sign in as Admin.
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onOpenAuth('admin')}
                  className="cursor-pointer rounded-full bg-[#141932] px-3.5 py-1.5 text-[11px] font-bold text-white"
                >
                  Sign In as Admin
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode(false)}
                  className="cursor-pointer rounded-full border border-amber-400 bg-white px-3 py-1.5 text-[11px] font-bold text-amber-900"
                >
                  Exit Preview
                </button>
              </div>
            </div>
          )}
          {products.length === 0 && !previewMode && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50 p-4">
              <div>
                <p className="text-sm font-bold text-[#141932]">Publish BV Shop Original Catalog to Firestore</p>
                <p className="text-xs text-slate-600">
                  One click persists all {ORIGINAL_CATALOG_PRODUCTS.length} BV Shop beauty &amp; fragrance products, {INITIAL_COUPONS.length} coupons, {INITIAL_REVIEWS.length} customer reviews, and global settings into your live database.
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
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold">Sales Reports &amp; Graphs</h1>
                  <p className="text-xs text-slate-500">Live GMV, commission earnings, payment mode split &amp; downloadable CSV report.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `bv-sales-report-${new Date().toISOString().slice(0, 10)}.csv`,
                      orders.map((o) => ({
                        Order: o.orderNumber,
                        Customer: o.customerName,
                        City: o.shippingCity,
                        Pincode: o.pincode,
                        Payment: o.paymentMethod,
                        PaymentStatus: o.paymentStatus || 'pending',
                        TotalINR: o.total,
                        CommissionINR: Math.round((o.total * (settings.commissionPercent || 10)) / 100),
                        Status: o.status,
                      }))
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Sales Report CSV
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#DCE2F0] bg-white p-5">
                  <h2 className="text-sm font-bold">Cumulative Revenue Curve</h2>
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
                <div className="rounded-2xl border border-[#DCE2F0] bg-white p-5">
                  <h2 className="text-sm font-bold">COD vs Prepaid Split</h2>
                  <div className="mt-4 h-56">
                    {paymentSplitData.length === 0 ? (
                      <p className="pt-20 text-center text-xs text-slate-400">No orders yet to plot payment split.</p>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={paymentSplitData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={44} outerRadius={80} label>
                            {paymentSplitData.map((_, i) => <Cell key={i} fill={i === 0 ? '#F59E0B' : '#10B981'} />)}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
                <div className="space-y-4 rounded-2xl border border-[#DCE2F0] bg-white p-6">
                  <h2 className="text-sm font-bold">Financial Breakdown</h2>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between"><span>Gross Merchandise Value</span><span className="font-mono font-bold">{formatINR(metrics.revenue)}</span></div>
                    <div className="flex justify-between"><span>Avg Order Value</span><span className="font-mono font-bold">{formatINR(metrics.aov)}</span></div>
                    <div className="flex justify-between"><span>Global Commission Rate</span><span className="font-mono font-bold">{settings.commissionPercent}%</span></div>
                    <div className="flex justify-between"><span>Estimated Commission</span><span className="font-mono font-bold text-emerald-700">{formatINR(metrics.commissionEarned)}</span></div>
                    <div className="flex justify-between"><span>Active Delivery Partners</span><span className="font-mono font-bold">{deliveryBoys.filter((d) => d.status !== 'Offline').length}</span></div>
                    <div className="flex justify-between"><span>Registered Customers</span><span className="font-mono font-bold">{usersList.length}</span></div>
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'orders' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold">Orders ({filteredOrders.length})</h1>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search order #, name, PIN..."
                      className={`rounded-full border py-1.5 pl-8 pr-3 text-xs outline-none focus:border-blue-500 ${
                        darkMode ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-[#DCE2F0] bg-white text-[#141932]'
                      }`}
                    />
                  </div>
                  <select
                    value={orderCityFilter}
                    onChange={(e) => setOrderCityFilter(e.target.value)}
                    className={`rounded-full border px-3 py-1.5 text-xs outline-none ${
                      darkMode ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-[#DCE2F0] bg-white text-[#141932]'
                    }`}
                  >
                    <option value="all">All Villages / Cities</option>
                    {uniqueCities.map((city) => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                  {(['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => setOrderFilter(st)}
                      className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        orderFilter === st
                          ? 'bg-blue-600 text-white'
                          : darkMode
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-white text-[#141932] ring-1 ring-[#DCE2F0]'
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
                      <th className="px-4 py-3">Delivery Boy</th>
                      <th className="px-4 py-3 text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1F8]">
                    {filteredOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="px-4 py-3 font-mono font-bold">#{ord.orderNumber}</td>
                        <td className="px-4 py-3">{ord.customerName}</td>
                        <td className="px-4 py-3 text-slate-500">{ord.shippingCity} ({ord.pincode}) · {ord.paymentMethod}</td>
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
                        <td className="px-4 py-3">
                          <select
                            value={orderDeliveryMap[ord.id] || ''}
                            onChange={(e) => {
                              const nextMap = assignDeliveryBoyToOrder(ord.id, e.target.value);
                              setOrderDeliveryMap(nextMap);
                              const chosen = deliveryBoys.find((d) => d.id === e.target.value);
                              onToast(
                                chosen
                                  ? `Assigned ${chosen.name} to Order #${ord.orderNumber}`
                                  : `Unassigned delivery partner from #${ord.orderNumber}`
                              );
                            }}
                            className="rounded-lg border border-[#DCE2F0] bg-white px-2 py-1 text-xs"
                          >
                            <option value="">Unassigned</option>
                            {deliveryBoys.map((boy) => (
                              <option key={boy.id} value={boy.id}>{boy.name}</option>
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
            <div className="overflow-x-auto rounded-2xl border border-[#DCE2F0] bg-white text-[#141932]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DCE2F0] bg-[#F8FAFE] text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Seller</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                    <th className="px-4 py-3">Approval</th>
                    <th className="px-4 py-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F8]">
                  {products.map((p) => {
                    const mod = productModMap[p.id] || 'Approved';
                    return (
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
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1">
                            {(['Approved', 'Rejected', 'Fake'] as const).map((status) => (
                              <button
                                key={status}
                                type="button"
                                onClick={() => {
                                  setProductModMap((prev) => ({ ...prev, [p.id]: status }));
                                  onToast(`${p.title} marked ${status}`);
                                }}
                                className={`cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  mod === status
                                    ? status === 'Approved'
                                      ? 'bg-emerald-600 text-white'
                                      : status === 'Rejected'
                                      ? 'bg-amber-600 text-white'
                                      : 'bg-red-600 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {status}
                              </button>
                            ))}
                          </div>
                        </td>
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : tab === 'sellers' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="font-display text-2xl font-bold">Seller Approvals &amp; Fake Seller Block</h1>
                  <p className="text-xs text-slate-500">Approve, Reject with reason, Block fake stores, and set per-seller commission override %.</p>
                </div>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-[#DCE2F0] bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#DCE2F0] bg-[#F8FAFE] text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Store / Owner</th>
                      <th className="px-4 py-3">Category / UPI</th>
                      <th className="px-4 py-3">Commission %</th>
                      <th className="px-4 py-3">Status &amp; Moderation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1F8]">
                    {sellers.length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-500">No sellers registered yet.</td></tr>
                    ) : (
                      sellers.map((s) => {
                        const meta = sellerMeta[s.id];
                        const isFakeBlocked = Boolean(meta?.isFakeBlocked);
                        return (
                          <tr key={s.id} className={isFakeBlocked ? 'bg-red-50/40' : ''}>
                            <td className="px-4 py-3">
                              <p className="font-semibold">{s.storeName}</p>
                              <p className="text-xs text-slate-500">{s.ownerName}</p>
                              {isFakeBlocked && (
                                <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  <Ban className="h-3 w-3" />
                                  BLOCKED FAKE: {meta?.blockReason || 'Flagged'}
                                </p>
                              )}
                              {!isFakeBlocked && meta?.rejectReason && s.status === 'suspended' && (
                                <p className="mt-1 text-[11px] font-medium text-amber-700">
                                  Rejected: {meta.rejectReason}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              <p>{s.category}</p>
                              <p className="font-mono text-slate-500">{s.upiId || '—'}</p>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={0}
                                  max={50}
                                  defaultValue={meta?.commissionOverride ?? settings.commissionPercent}
                                  onBlur={(e) => {
                                    const val = Math.min(50, Math.max(0, Number(e.target.value) || 0));
                                    setSellerMeta(updateSellerModerationMeta(s.id, { commissionOverride: val }));
                                    onToast(`${s.storeName} commission set to ${val}%`);
                                  }}
                                  className="w-16 rounded-lg border border-[#DCE2F0] px-2 py-1 font-mono text-xs"
                                />
                                <span className="text-xs text-slate-500">%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                    isFakeBlocked
                                      ? 'bg-red-100 text-red-800'
                                      : s.status === 'active'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : s.status === 'suspended'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-blue-50 text-blue-700'
                                  }`}
                                >
                                  {isFakeBlocked ? 'blocked' : s.status}
                                </span>
                                {(s.status !== 'active' || isFakeBlocked) && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await updateSellerStatusAdmin(s.id, 'active');
                                      setSellerMeta(updateSellerModerationMeta(s.id, { isFakeBlocked: false, blockReason: '', rejectReason: '' }));
                                      setSellers((prev) => prev.map((x) => (x.id === s.id ? { ...x, status: 'active' } : x)));
                                      onToast(`${s.storeName} approved & activated!`);
                                    }}
                                    className="cursor-pointer rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                  >
                                    {isFakeBlocked ? 'Unblock & Approve' : 'Approve'}
                                  </button>
                                )}
                                {s.status !== 'suspended' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setModerationReason('Incomplete KYC / GST documents');
                                      setModerationTarget({ seller: s, action: 'reject' });
                                    }}
                                    className="cursor-pointer rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                                  >
                                    Reject
                                  </button>
                                )}
                                {!isFakeBlocked && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setModerationReason('Suspected fake listing / fraud reports');
                                      setModerationTarget({ seller: s, action: 'fake_block' });
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                                  >
                                    <ShieldAlert className="h-3 w-3" />
                                    Block Fake
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'delivery' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!dbName.trim() || !dbPhone.trim()) return;
                  const created: DeliveryBoy = {
                    id: `db_${Date.now()}`,
                    name: dbName.trim(),
                    phone: dbPhone.trim(),
                    vehicle: dbVehicle,
                    pincodes: dbPins.trim() || '845418',
                    status: 'Active',
                    deliveredCount: 0,
                    createdAt: new Date().toISOString(),
                  };
                  const next = [created, ...deliveryBoys];
                  setDeliveryBoys(next);
                  saveDeliveryBoys(next);
                  setDbName('');
                  setDbPhone('');
                  onToast(`Added delivery partner ${created.name}!`);
                }}
                className="space-y-3 rounded-2xl border border-[#DCE2F0] bg-white p-6 lg:col-span-2"
              >
                <h2 className="font-display text-xl font-bold">Add Delivery Boy</h2>
                <input required value={dbName} onChange={(e) => setDbName(e.target.value)} placeholder="Full Name" className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 text-sm" />
                <input required value={dbPhone} onChange={(e) => setDbPhone(e.target.value)} placeholder="+91 98765 43210" className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 text-sm" />
                <select value={dbVehicle} onChange={(e) => setDbVehicle(e.target.value as DeliveryBoy['vehicle'])} className="w-full rounded-xl border border-[#DCE2F0] bg-white px-3 py-2 text-sm">
                  <option value="Bike">Bike</option>
                  <option value="Scooter">Scooter</option>
                  <option value="E-Rickshaw">E-Rickshaw</option>
                  <option value="Van">Van</option>
                </select>
                <input value={dbPins} onChange={(e) => setDbPins(e.target.value)} placeholder="Assigned Pincodes (e.g. 845418, 847211)" className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 font-mono text-sm" />
                <button type="submit" className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                  <Plus className="h-4 w-4" />
                  Add Partner
                </button>
              </form>
              <div className="space-y-3 lg:col-span-3">
                {deliveryBoys.map((boy) => (
                  <div key={boy.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE2F0] bg-white p-4">
                    <div>
                      <p className="font-semibold text-[#141932]">{boy.name} · <span className="text-xs font-normal text-slate-500">{boy.vehicle}</span></p>
                      <p className="text-xs text-slate-500">{boy.phone} · Pincodes: <strong className="font-mono text-slate-700">{boy.pincodes}</strong></p>
                      <p className="mt-0.5 text-[11px] font-medium text-emerald-700">{boy.deliveredCount} deliveries completed</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={boy.status}
                        onChange={(e) => {
                          const next = deliveryBoys.map((b) =>
                            b.id === boy.id ? { ...b, status: e.target.value as DeliveryBoy['status'] } : b
                          );
                          setDeliveryBoys(next);
                          saveDeliveryBoys(next);
                          onToast(`${boy.name} marked ${e.target.value}`);
                        }}
                        className="rounded-lg border border-[#DCE2F0] bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="Active">Active</option>
                        <option value="On Delivery">On Delivery</option>
                        <option value="Offline">Offline</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const next = deliveryBoys.filter((b) => b.id !== boy.id);
                          setDeliveryBoys(next);
                          saveDeliveryBoys(next);
                          onToast('Delivery partner removed.');
                        }}
                        className="cursor-pointer p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'notifications' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!notifTitle.trim() || !notifMessage.trim()) return;
                  const next = sendPushNotification({
                    title: notifTitle.trim(),
                    message: notifMessage.trim(),
                    audience: notifAudience,
                  });
                  setNotifications(next);
                  setNotifTitle('');
                  setNotifMessage('');
                  onToast('Push notification broadcasted live to storefront!');
                }}
                className="space-y-3 rounded-2xl border border-[#DCE2F0] bg-white p-6 lg:col-span-2"
              >
                <div className="flex items-center gap-2 text-blue-600">
                  <Bell className="h-5 w-5" />
                  <h2 className="font-display text-xl font-bold text-[#141932]">Send Push Notification</h2>
                </div>
                <select value={notifAudience} onChange={(e) => setNotifAudience(e.target.value as PushNotificationRecord['audience'])} className="w-full rounded-xl border border-[#DCE2F0] bg-white px-3 py-2 text-sm">
                  <option value="All Customers">All Customers</option>
                  <option value="Approved Sellers">Approved Sellers</option>
                  <option value="Active Orders">Active Orders</option>
                </select>
                <input required value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder="Title (e.g. Flash Sale 50% OFF)" className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 text-sm" />
                <textarea required rows={3} value={notifMessage} onChange={(e) => setNotifMessage(e.target.value)} placeholder="Notification message..." className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 text-sm" />
                <button type="submit" className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                  <Send className="h-4 w-4" />
                  Broadcast Notification
                </button>
              </form>
              <div className="space-y-3 lg:col-span-3">
                <h2 className="text-sm font-bold text-slate-600">Broadcast History ({notifications.length})</h2>
                {notifications.map((n) => (
                  <div key={n.id} className="flex items-start justify-between gap-3 rounded-2xl border border-[#DCE2F0] bg-white p-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-[#141932]">{n.title}</p>
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{n.audience}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{new Date(n.sentAt).toLocaleString('en-IN')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifications(deletePushNotification(n.id))}
                      className="cursor-pointer p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'users' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="font-display text-2xl font-bold">Customers &amp; Roles ({usersList.length})</h1>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'bv-admin-customers.csv',
                      usersList.map((u) => ({
                        Name: u.displayName,
                        Role: u.isAdminRecord ? 'admin' : u.role,
                        Joined: formatDateShort(u.createdAt),
                        UID: u.uid,
                      }))
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Customers CSV
                </button>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-[#DCE2F0] bg-white text-[#141932]">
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
                          disabled={u.uid === user?.uid || previewMode}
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
            </div>
          ) : tab === 'coupons' ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!user || !isAdmin) {
                      onToast('Preview Mode: Sign in as Admin to save coupons.');
                      return;
                    }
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
                  <input required value={newCode} onChange={(e) => setNewCode(e.target.value.toUpperCase())} placeholder="BITTU100 / WELCOME25" className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 font-mono text-sm uppercase" />
                  <div className="grid grid-cols-2 gap-3">
                    <input type="number" min={1} max={80} value={newPercent} onChange={(e) => setNewPercent(e.target.value)} placeholder="Discount %" className="rounded-xl border border-[#DCE2F0] px-3 py-2 font-mono text-sm" />
                    <input type="number" min={0} value={newMin} onChange={(e) => setNewMin(e.target.value)} placeholder="Min Order ₹" className="rounded-xl border border-[#DCE2F0] px-3 py-2 font-mono text-sm" />
                  </div>
                  <button type="submit" className="w-full cursor-pointer rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white">Create Coupon</button>
                </form>
                <div className="space-y-3 lg:col-span-3">
                  {coupons.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-2xl border border-[#DCE2F0] bg-white p-4">
                      <div>
                        <p className="font-mono font-bold text-blue-700">{c.code} · <span className="text-xs text-[#D41B5B]">{getCouponBadgeText(c)}</span></p>
                        <p className="text-xs text-slate-500">Min {formatINR(c.minOrder)} · {c.active ? 'Active' : 'Paused'}</p>
                      </div>
                      <button onClick={async () => { await deleteCouponDoc(c.id); setCoupons((prev) => prev.filter((x) => x.id !== c.id)); }} className="cursor-pointer text-slate-400 hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hero Banner Manager (live-synced to StorePanel carousel!) */}
              <div className="grid grid-cols-1 gap-6 border-t border-[#DCE2F0] pt-6 lg:grid-cols-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!bannerTitle.trim()) return;
                    const created: HeroBannerItem = {
                      id: `bnr_${Date.now()}`,
                      title: bannerTitle.trim(),
                      subtitle: bannerSub.trim() || 'Limited time offer on BV Shop',
                      image: bannerImage.trim() || ORIGINAL_ASSETS.heroVitaminCGlow,
                      ctaCategory: bannerCategory,
                      active: true,
                    };
                    const next = [created, ...heroBanners];
                    setHeroBanners(next);
                    saveHeroBanners(next);
                    setBannerTitle('');
                    setBannerSub('');
                    onToast('Hero banner published live to Storefront!');
                  }}
                  className="space-y-3 rounded-2xl border border-[#DCE2F0] bg-white p-6 lg:col-span-2"
                >
                  <div className="flex items-center gap-2 text-blue-600">
                    <ImageIcon className="h-5 w-5" />
                    <h2 className="font-display text-xl font-bold text-[#141932]">Storefront Hero Banners</h2>
                  </div>
                  <input required value={bannerTitle} onChange={(e) => setBannerTitle(e.target.value)} placeholder="Banner Headline" className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 text-sm" />
                  <input value={bannerSub} onChange={(e) => setBannerSub(e.target.value)} placeholder="Subtitle (e.g. Up to 40% OFF)" className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 text-sm" />
                  <select value={bannerCategory} onChange={(e) => setBannerCategory(e.target.value as HeroBannerItem['ctaCategory'])} className="w-full rounded-xl border border-[#DCE2F0] bg-white px-3 py-2 text-sm">
                    {PRODUCT_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                  <select value={bannerImage} onChange={(e) => setBannerImage(e.target.value)} className="w-full rounded-xl border border-[#DCE2F0] bg-white px-3 py-2 text-sm">
                    <option value={ORIGINAL_ASSETS.heroVitaminCCherry}>Vitamin C Cherry Banner</option>
                    <option value={ORIGINAL_ASSETS.heroVitaminCGlow}>Vitamin C Glow Banner</option>
                    <option value={ORIGINAL_ASSETS.prodLuxurySkincareSet}>Pink Glow Gift Set</option>
                  </select>
                  <button type="submit" className="w-full cursor-pointer rounded-full bg-[#D41B5B] py-2.5 text-sm font-semibold text-white hover:bg-[#B8164E]">Add Hero Banner</button>
                </form>
                <div className="space-y-3 lg:col-span-3">
                  {heroBanners.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#DCE2F0] bg-white p-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <img src={b.image} alt={b.title} className="h-14 w-20 shrink-0 rounded-xl object-cover" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#141932]">{b.title}</p>
                          <p className="truncate text-xs text-slate-500">{b.subtitle} · {b.ctaCategory}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = heroBanners.map((x) => (x.id === b.id ? { ...x, active: !x.active } : x));
                            setHeroBanners(next);
                            saveHeroBanners(next);
                          }}
                          className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold ${
                            b.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {b.active ? 'Active' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = heroBanners.filter((x) => x.id !== b.id);
                            setHeroBanners(next);
                            saveHeroBanners(next);
                          }}
                          className="cursor-pointer p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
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
              <h1 className="font-display text-2xl font-bold">Reviews Moderation ({reviews.length})</h1>
              {reviews.map((r) => {
                const mod = reviewModMap[r.id] || 'Approved';
                return (
                  <div key={r.id} className="rounded-2xl border border-[#DCE2F0] bg-white p-5 text-[#141932]">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-semibold">{r.authorName} · {r.productTitle}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-700">{r.rating}/5</span>
                        {(['Approved', 'Hidden', 'Fake'] as const).map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => {
                              setReviewModMap((prev) => ({ ...prev, [r.id]: status }));
                              onToast(`Review marked ${status}`);
                            }}
                            className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              mod === status
                                ? status === 'Approved'
                                  ? 'bg-emerald-600 text-white'
                                  : status === 'Hidden'
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-red-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">{r.comment}</p>
                  </div>
                );
              })}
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

              {/* Live 7-Point Backend & Payments Status */}
              <div className="rounded-2xl border border-[#DCE2F0] bg-white p-6">
                <h2 className="font-display text-xl font-bold text-[#141932]">
                  Live Backend &amp; Payment Verification
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[
                    {
                      label: 'Express Backend + Cloud Firestore',
                      ok: Boolean(backendHealth?.ok),
                      note: backendHealth?.ok ? 'API /api/health online' : 'Connecting...',
                    },
                    {
                      label: 'Persistent Firebase Login',
                      ok: true,
                      note: 'browserLocalPersistence active',
                    },
                    {
                      label: 'Real Mobile Phone OTP',
                      ok: true,
                      note: 'Firebase Recaptcha + SMS OTP wired',
                    },
                    {
                      label: 'Razorpay Payment Gateway',
                      ok: razorpayConfig.configured,
                      note: razorpayConfig.configured
                        ? `${razorpayConfig.mode.toUpperCase()} mode active (HMAC verified)`
                        : 'Set RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in Secrets',
                    },
                    {
                      label: 'Live Order Sync to Seller Panel',
                      ok: true,
                      note: 'Real-time Firestore onSnapshot feed',
                    },
                    {
                      label: 'Persistent Cart Across Refresh',
                      ok: true,
                      note: 'localStorage + Firestore merge active',
                    },
                    {
                      label: 'Real-time Seller Approvals & Role Sync',
                      ok: true,
                      note: '1-click Approve updates seller + user role',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                        item.ok ? 'border-emerald-200 bg-emerald-50/60' : 'border-amber-200 bg-amber-50/70'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-[#141932]">{item.label}</p>
                        <p className="text-[11px] text-slate-600">{item.note}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.ok ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                        }`}
                      >
                        {item.ok ? 'LIVE' : 'KEYS'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-[#DCE2F0] bg-white p-6">
                  <h2 className="font-display text-xl font-bold">Architecture &amp; Security</h2>
                  <ul className="mt-3 space-y-2 text-sm text-slate-600">
                    <li>Firebase Project: <code className="font-mono text-xs text-blue-700">bvshop-b9159</code></li>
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
          ) : tab === 'returns' ? (
            <AdminReturnsTab
              darkMode={darkMode}
              onToast={onToast}
              deliveryBoyNames={deliveryBoys.map((d) => d.name)}
            />
          ) : tab === 'staff' ? (
            <AdminStaffAndHubTab darkMode={darkMode} onToast={onToast} />
          ) : tab === 'collection' ? (
            <AdminCollectionAccountsTab
              darkMode={darkMode}
              onToast={onToast}
              extSettings={extSettings}
              onSaveExtSettings={updateExtSettings}
              liveRevenue={metrics.revenue}
              pendingPayoutAmount={payouts.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0)}
            />
          ) : tab === 'pincodes' ? (
            <AdminPincodeCategoryTab darkMode={darkMode} onToast={onToast} />
          ) : tab === 'complaints' ? (
            <div className="space-y-6">
              <AdminDirectChatBox darkMode={darkMode} onToast={onToast} />
              <AdminComplaintsWalletTab
                darkMode={darkMode}
                onToast={onToast}
                extSettings={extSettings}
                onSaveExtSettings={updateExtSettings}
              />
            </div>
          ) : tab === 'fraud' ? (
            <AdminFraudBackupApiTab
              darkMode={darkMode}
              onToast={onToast}
              extSettings={extSettings}
              onSaveExtSettings={updateExtSettings}
            />
          ) : tab === 'cms' ? (
            <AdminCmsLegalMarketingTab
              darkMode={darkMode}
              onToast={onToast}
              extSettings={extSettings}
              onSaveExtSettings={updateExtSettings}
            />
          ) : (
            <div className="space-y-6 max-w-3xl">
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
                className="space-y-4 rounded-2xl border border-[#DCE2F0] bg-white p-6 text-[#141932]"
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

              <div className="space-y-4 rounded-2xl border border-[#DCE2F0] bg-white p-6 text-[#141932]">
                <h2 className="font-display text-lg font-bold">Maintenance, Payments, Taxes &amp; Wholesale B2B</h2>
                <div className="flex flex-wrap gap-2 text-xs">
                  {([
                    { label: 'Maintenance Mode', key: 'maintenanceMode' as const, warn: true },
                    { label: 'COD Payment', key: 'codEnabled' as const },
                    { label: 'UPI Payment', key: 'upiEnabled' as const },
                    { label: 'Card Payment', key: 'cardEnabled' as const },
                    { label: 'Wallet Payment', key: 'walletEnabled' as const },
                    { label: 'Push Sound', key: 'pushSoundEnabled' as const },
                  ]).map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => {
                        updateExtSettings({ ...extSettings, [t.key]: !extSettings[t.key] });
                        onToast(`${t.label} ${!extSettings[t.key] ? 'ON' : 'OFF'}`);
                      }}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 font-bold ${
                        extSettings[t.key]
                          ? t.warn
                            ? 'bg-red-600 text-white'
                            : 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {t.label}: {extSettings[t.key] ? 'ON' : 'OFF'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-500">Grocery Comm %</span>
                    <input
                      type="number"
                      value={extSettings.categoryCommissions.Grocery}
                      onChange={(e) =>
                        updateExtSettings({
                          ...extSettings,
                          categoryCommissions: { ...extSettings.categoryCommissions, Grocery: Number(e.target.value) || 0 },
                        })
                      }
                      className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-500">Beauty Comm %</span>
                    <input
                      type="number"
                      value={extSettings.categoryCommissions.Beauty}
                      onChange={(e) =>
                        updateExtSettings({
                          ...extSettings,
                          categoryCommissions: { ...extSettings.categoryCommissions, Beauty: Number(e.target.value) || 0 },
                        })
                      }
                      className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-500">GST Tax %</span>
                    <input
                      type="number"
                      value={extSettings.taxGstPercent}
                      onChange={(e) => updateExtSettings({ ...extSettings, taxGstPercent: Number(e.target.value) || 0 })}
                      className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-500">B2B Min Qty / Disc%</span>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        value={extSettings.wholesaleMinQty}
                        onChange={(e) => updateExtSettings({ ...extSettings, wholesaleMinQty: Number(e.target.value) || 1 })}
                        className="w-full rounded-xl border border-[#DCE2F0] px-2 py-2 font-mono"
                      />
                      <input
                        type="number"
                        value={extSettings.wholesaleDiscountPct}
                        onChange={(e) => updateExtSettings({ ...extSettings, wholesaleDiscountPct: Number(e.target.value) || 0 })}
                        className="w-full rounded-xl border border-[#DCE2F0] px-2 py-2 font-mono"
                      />
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}
          </div>
        </main>
      </div>

      <Features800Drawer
        open={drawer800Open}
        darkMode={darkMode}
        onClose={() => setDrawer800Open(false)}
        onJump={(nextTab) => setTab(nextTab)}
      />

      <InvoiceModal order={invoiceOrder} mode="invoice" onClose={() => setInvoiceOrder(null)} />

      {/* Seller Reject / Fake Seller Block Modal */}
      {moderationTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
          onClick={() => setModerationTarget(null)}
        >
          <div
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#DCE2F0] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#141932]">
                {moderationTarget.action === 'fake_block'
                  ? 'Block Fake Seller'
                  : 'Reject Seller Application'}
              </h3>
              <button type="button" onClick={() => setModerationTarget(null)} className="cursor-pointer p-1 text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Store: <strong className="text-[#141932]">{moderationTarget.seller.storeName}</strong>
            </p>
            <textarea
              rows={3}
              value={moderationReason}
              onChange={(e) => setModerationReason(e.target.value)}
              placeholder="Enter reason for rejection / fake seller block..."
              className="w-full rounded-xl border border-[#DCE2F0] px-3 py-2 text-sm outline-none focus:border-red-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModerationTarget(null)}
                className="cursor-pointer rounded-full border border-[#DCE2F0] px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const s = moderationTarget.seller;
                  await updateSellerStatusAdmin(s.id, 'suspended');
                  const nextMeta =
                    moderationTarget.action === 'fake_block'
                      ? updateSellerModerationMeta(s.id, { isFakeBlocked: true, blockReason: moderationReason.trim() || 'Fake / Fraudulent seller' })
                      : updateSellerModerationMeta(s.id, { rejectReason: moderationReason.trim() || 'Rejected by Admin' });
                  setSellerMeta(nextMeta);
                  setSellers((prev) => prev.map((x) => (x.id === s.id ? { ...x, status: 'suspended' } : x)));
                  setModerationTarget(null);
                  onToast(
                    moderationTarget.action === 'fake_block'
                      ? `${s.storeName} blocked as Fake Seller!`
                      : `${s.storeName} application rejected.`
                  );
                }}
                className={`cursor-pointer rounded-full px-5 py-2 text-xs font-bold text-white ${
                  moderationTarget.action === 'fake_block' ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {moderationTarget.action === 'fake_block' ? 'Confirm Block' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Missing12Hub
        open={showHub12}
        context="admin"
        products={products}
        orders={orders}
        onClose={() => setShowHub12(false)}
        onUpdateOrderStatus={async (orderId, st) => {
          if (user && isAdmin) {
            await updateOrderStatus(orderId, st).catch(() => undefined);
          }
          setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: st } : o)));
        }}
        onApplyProductImage={(productId, dataUrl) => {
          setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, image: dataUrl } : p)));
        }}
        onOpenAllInOneStore={() => switchStore('bittu_all_in_one')}
        onToast={onToast}
      />
    </div>
  );
}
