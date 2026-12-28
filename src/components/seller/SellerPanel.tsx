import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck2,
  Flame,
  Grid,
  Headphones,
  HelpCircle,
  LayoutDashboard,
  List,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Palette,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Sun,
  Tag,
  Trash2,
  Truck,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
  Zap,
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
  loadReviews,
  loadSellerCoupons,
  loadSellerOrders,
  loadSellerPayouts,
  loadSellerProducts,
  replyToReview,
  requestPayout,
  saveCoupon,
  saveProduct,
  subscribeSellerOrders,
  updateOrderStatus,
  upsertSellerStore,
} from '../../lib/firestoreService';
import {
  IMAGE_PRESET_OPTIONS,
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
  type Product,
  type ProductCategory,
  type ProductStatus,
  type Review,
} from '../../lib/types';
import {
  loadBlockedCustomers,
  loadPosBills,
  loadProductMetaMap,
  loadSellerChats,
  loadSellerDeliveryBoys,
  loadSellerHubSettings,
  loadSellerReturns,
  loadSellerStaff,
  loadSuppliers,
  playOrderTing,
  saveProductMeta,
  saveSellerHubSettings,
  type PosBillRecord,
  type ProductExtraMeta,
  type SellerChatMsg,
  type SellerDeliveryBoy,
  type SellerExtendedSettings,
  type SellerReturnItem,
  type SellerStaffMember,
  type SupplierRecord,
} from '../../lib/sellerHub';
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
import {
  Features500Drawer,
  SellerChatCenterTab,
  SellerCustomersTab,
  SellerDeliveryBoysTab,
  SellerPosAdvanceTab,
  SellerReturnsTab,
  SellerStockSuppliersTab,
} from './SellerHubModules';
import { SellerOnboarding } from './SellerOnboarding';
import {
  createDefaultSellerKyc,
  getKycCompletionChecks,
  loadSellerKyc,
  saveSellerKyc,
  type SellerKycRecord,
} from './sellerKycStorage';

interface SellerPanelProps {
  onSwitchPanel: (panel: PanelView) => void;
  onOpenAuth: (panel?: PanelView) => void;
  onToast: (msg: string) => void;
}

type SellerTab =
  | 'dashboard'
  | 'kyc'
  | 'myshop'
  | 'products'
  | 'orders'
  | 'returns'
  | 'earnings'
  | 'payouts'
  | 'coupons'
  | 'analytics'
  | 'customers'
  | 'stock'
  | 'delivery'
  | 'chat'
  | 'reviews'
  | 'notifications'
  | 'settings'
  | 'help'
  | 'pos';

const PIE_COLORS = ['#E91E63', '#FF5C9E', '#7C3AED', '#059669', '#F59E0B', '#64748B'];

export function SellerPanel({ onSwitchPanel, onOpenAuth, onToast }: SellerPanelProps) {
  const {
    user,
    profile,
    sellerStore,
    isAdmin,
    refreshSellerStore,
    signInWithGoogle,
    signInWithEmail,
    authBusy,
    authError,
  } = useAuth();
  const [tab, setTab] = useState<SellerTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [productViewMode, setProductViewMode] = useState<'grid' | 'table'>('table');
  const [productStockFilter, setProductStockFilter] = useState<'all' | 'low' | 'active'>('all');
  const [slipOrder, setSlipOrder] = useState<Order | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  // Seller Store profile & theme
  const [storeName, setStoreName] = useState('');
  const [tagline, setTagline] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [storeCategory, setStoreCategory] = useState<ProductCategory | 'All Beauty'>('All Beauty');
  const [gstNumber, setGstNumber] = useState('');
  const [upiId, setUpiId] = useState('');
  const [shopAnnouncement, setShopAnnouncement] = useState('Free shipping on orders above ₹499');
  const [shopAccent, setShopAccent] = useState('#E91E63');
  const [savingStore, setSavingStore] = useState(false);

  // WA0083 Login UI visual state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPw, setLoginPw] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [rememberSeller, setRememberSeller] = useState(true);

  // Seller KYC Record (persisted locally + metadata synced to Firestore /sellers/{uid})
  const [sellerKyc, setSellerKyc] = useState<SellerKycRecord | null>(null);

  // Add/Edit Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pTitle, setPTitle] = useState('');
  const [pBrand, setPBrand] = useState('BV Shop');
  const [pCategory, setPCategory] = useState<ProductCategory>('Skin Care');
  const [pDesc, setPDesc] = useState('');
  const [pPrice, setPPrice] = useState('499');
  const [pMrp, setPMrp] = useState('799');
  const [pStock, setPStock] = useState('50');
  const [pImage, setPImage] = useState<string>(ORIGINAL_ASSETS.prodVitaminCSerum);
  const [pShade, setPShade] = useState('');
  const [pHighlight, setPHighlight] = useState('');
  const [pStatus, setPStatus] = useState<ProductStatus>('active');
  const [savingProduct, setSavingProduct] = useState(false);

  // Coupon & Flash Sale
  const [cCode, setCCode] = useState('');
  const [cPercent, setCPercent] = useState('15');
  const [cMinOrder, setCMinOrder] = useState('499');
  const [cDesc, setCDesc] = useState('');

  // Payout form
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawUpi, setWithdrawUpi] = useState('');

  // Review replies
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Courier assignment local preferences
  const [courierMap, setCourierMap] = useState<Record<string, string>>({});

  // Seller 500 Features Hub state (all persisted in localStorage, isolated to Seller Panel)
  const [hubSettings, setHubSettings] = useState<SellerExtendedSettings>(() => loadSellerHubSettings());
  const [show500Drawer, setShow500Drawer] = useState(false);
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
    onToast(id === 'bittu_all_in_one' ? 'Seller switched to Store #2: BITTU YADAV ALL IN ONE' : 'Seller switched to Store #1: BV SHOP');
  };
  const [productSearch, setProductSearch] = useState('');
  const [productMetaMap, setProductMetaMap] = useState<Record<string, ProductExtraMeta>>(() => loadProductMetaMap());
  const [returnsList, setReturnsList] = useState<SellerReturnItem[]>(() => loadSellerReturns());
  const [suppliersList, setSuppliersList] = useState<SupplierRecord[]>(() => loadSuppliers());
  const [deliveryBoys, setDeliveryBoys] = useState<SellerDeliveryBoy[]>(() => loadSellerDeliveryBoys());
  const [sellerChats, setSellerChats] = useState<SellerChatMsg[]>(() => loadSellerChats());
  const [staffList, setStaffList] = useState<SellerStaffMember[]>(() => loadSellerStaff());
  const [posBills, setPosBills] = useState<PosBillRecord[]>(() => loadPosBills());
  const [blockedCust, setBlockedCust] = useState<string[]>(() => loadBlockedCustomers());
  const [boxSizeMap, setBoxSizeMap] = useState<Record<string, string>>({});
  const [orderNoteMap, setOrderNoteMap] = useState<Record<string, string>>({});
  const [calcSell, setCalcSell] = useState('499');
  const [calcCost, setCalcCost] = useState('260');
  const [calcGst, setCalcGst] = useState('18');
  // Extra Product Meta inputs inside Add/Edit modal
  const [pHindi, setPHindi] = useState('');
  const [pSku, setPSku] = useState('');
  const [pHsn, setPHsn] = useState('3304');
  const [pGst, setPGst] = useState('18');
  const [pWeight, setPWeight] = useState('100g');
  const [pExpiry, setPExpiry] = useState('Dec 2027');
  const [pBarcode, setPBarcode] = useState('');
  const [pReturnable, setPReturnable] = useState(true);
  const [pFragile, setPFragile] = useState(false);
  const [pPerishable, setPPerishable] = useState(false);
  const [pCost, setPCost] = useState('250');

  const patchHubSettings = <K extends keyof SellerExtendedSettings>(key: K, val: SellerExtendedSettings[K]) => {
    setHubSettings((prev) => {
      const next = { ...prev, [key]: val };
      saveSellerHubSettings(next);
      return next;
    });
  };

  useEffect(() => {
    if (sellerStore) {
      setStoreName(sellerStore.storeName);
      setTagline(sellerStore.tagline || '');
      setOwnerName(sellerStore.ownerName);
      setStoreCategory(sellerStore.category);
      setGstNumber(sellerStore.gstNumber || '');
      setUpiId(sellerStore.upiId || '');
      setWithdrawUpi(sellerStore.upiId || '');
    } else if (profile || user) {
      setOwnerName(profile?.displayName || user?.displayName || '');
    }
    if (user) {
      const existing = loadSellerKyc(user.uid);
      if (existing) {
        setSellerKyc(existing);
      } else {
        setSellerKyc(
          createDefaultSellerKyc(user.uid, {
            shopName: sellerStore?.storeName || 'BV Glow Studio',
            ownerName: sellerStore?.ownerName || profile?.displayName || 'Bittu Kumar',
            email: user.email || '',
            phone: '8294903200',
            storeCategory: sellerStore?.category || 'All Beauty',
            tagline: sellerStore?.tagline || 'Premium Seller · Genuine Beauty Products',
            gstNumber: sellerStore?.gstNumber || '',
            upiId: sellerStore?.upiId || '',
          })
        );
      }
      if (sessionStorage.getItem('bv_open_seller_kyc') === '1') {
        sessionStorage.removeItem('bv_open_seller_kyc');
        setTab('kyc');
      }
    }
  }, [sellerStore, profile, user]);

  const prevOrderIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!user) {
      prevOrderIdsRef.current = null;
      return;
    }
    let active = true;
    async function loadSellerData() {
      setLoading(true);
      try {
        const [p, o, c, pay, rev] = await Promise.all([
          loadSellerProducts(user!.uid).catch(() => []),
          loadSellerOrders(user!.uid).catch(() => []),
          loadSellerCoupons(user!.uid).catch(() => []),
          loadSellerPayouts(user!.uid).catch(() => []),
          loadReviews().catch(() => []),
        ]);
        if (!active) return;
        setProducts(p);
        setOrders(o);
        setCoupons(c);
        setPayouts(pay);
        setReviews(rev.filter((r) => r.sellerId === user!.uid));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadSellerData();

    // Real-time incoming order feed so every new customer order reaches Seller instantly
    const unsubOrders = subscribeSellerOrders(user.uid, isAdmin, (liveOrders) => {
      if (!active) return;
      if (prevOrderIdsRef.current !== null) {
        const fresh = liveOrders.find((ord) => !prevOrderIdsRef.current!.has(ord.id));
        if (fresh) {
          if (hubSettings.soundAlerts) playOrderTing();
          onToast(`🔔 New Order #${fresh.orderNumber} received from ${fresh.customerName}!`);
        }
      }
      prevOrderIdsRef.current = new Set(liveOrders.map((ord) => ord.id));
      setOrders(liveOrders);
    });

    return () => {
      active = false;
      unsubOrders();
    };
  }, [user, isAdmin, onToast]);

  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const revenue = validOrders.reduce((s, o) => s + o.total, 0);
    const commission = Math.round(revenue * 0.1);
    const tds = Math.round(revenue * 0.01);
    const withdrawn = payouts
      .filter((p) => p.status !== 'rejected')
      .reduce((s, p) => s + p.amount, 0);
    const available = Math.max(0, revenue - commission - tds - withdrawn);
    const lowStockCount = products.filter((p) => p.stock < 15).length;
    const goalTarget = 100000;
    const goalPct = Math.min(100, Math.round((revenue / goalTarget) * 100));
    const avgRating =
      reviews.length > 0
        ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
        : sellerStore?.rating ?? 4.8;
    return { revenue, commission, tds, orderCount: orders.length, available, lowStockCount, goalPct, goalTarget, avgRating };
  }, [orders, payouts, products, reviews, sellerStore]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchFilter =
        productStockFilter === 'low' ? p.stock < 15 : productStockFilter === 'active' ? p.status === 'active' : true;
      const matchQ = !q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return matchFilter && matchQ;
    });
  }, [products, productStockFilter, productSearch]);

  const categoryChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) counts[p.category] = (counts[p.category] || 0) + 1;
    return PRODUCT_CATEGORIES.map((name) => ({ name: name.replace(' Care', ''), value: counts[name] || 0 }));
  }, [products]);

  const topCities = useMemo(() => {
    const map: Record<string, number> = {};
    for (const o of orders) {
      map[o.shippingCity] = (map[o.shippingCity] || 0) + 1;
    }
    return Object.entries(map)
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [orders]);

  const starDistribution = useMemo(() => {
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => r.rating === star).length,
    }));
  }, [reviews]);

  const orderRevenueTrend = useMemo(() => {
    if (orders.length === 0) {
      return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({ day, sales: 0 }));
    }
    return orders.slice(0, 12).map((o, idx) => ({
      day: `#${o.orderNumber.slice(-3) || idx + 1}`,
      sales: o.status === 'cancelled' ? 0 : o.total,
    }));
  }, [orders]);

  const notifications = useMemo(() => {
    const list: { title: string; detail: string; kind: 'order' | 'stock' | 'payout' }[] = [];
    for (const o of orders.filter((x) => x.status === 'pending').slice(0, 4)) {
      list.push({
        title: `New Order #${o.orderNumber}`,
        detail: `${o.customerName} (${o.shippingCity}) · ${formatINR(o.total)}`,
        kind: 'order',
      });
    }
    for (const p of products.filter((x) => x.stock < 15).slice(0, 4)) {
      list.push({
        title: `Low Stock Alert: ${p.title}`,
        detail: `Only ${p.stock} units remaining — restock soon`,
        kind: 'stock',
      });
    }
    for (const pay of payouts.slice(0, 3)) {
      list.push({
        title: `Payout ${pay.status.toUpperCase()}`,
        detail: `${formatINR(pay.amount)} to ${pay.upiId}`,
        kind: 'payout',
      });
    }
    return list;
  }, [orders, products, payouts]);

  const openNewProductModal = () => {
    setEditingProduct(null);
    setPTitle('');
    setPBrand(sellerStore?.storeName || 'BV Shop');
    setPCategory('Skin Care');
    setPDesc('');
    setPPrice('499');
    setPMrp('799');
    setPStock('40');
    setPImage(ORIGINAL_ASSETS.prodVitaminCSerum);
    setPShade('');
    setPHighlight('');
    setPStatus('active');
    setPHindi('');
    setPSku(`SKU-${String(Date.now()).slice(-4)}`);
    setPHsn('3304');
    setPGst('18');
    setPWeight('100g');
    setPExpiry('Dec 2027');
    setPBarcode('');
    setPReturnable(true);
    setPFragile(false);
    setPPerishable(false);
    setPCost('250');
    setProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setPTitle(prod.title);
    setPBrand(prod.brand);
    setPCategory(prod.category);
    setPDesc(prod.description);
    setPPrice(String(prod.price));
    setPMrp(String(prod.mrp));
    setPStock(String(prod.stock));
    setPImage(prod.image);
    setPShade(prod.shadeOrSize || '');
    setPHighlight(prod.highlight || '');
    setPStatus(prod.status);
    const meta = productMetaMap[prod.id];
    setPHindi(meta?.hindiName || '');
    setPSku(meta?.sku || `SKU-${prod.id.slice(-4).toUpperCase()}`);
    setPHsn(meta?.hsn || '3304');
    setPGst(String(meta?.gstPercent ?? 18));
    setPWeight(meta?.weight || '100g');
    setPExpiry(meta?.expiry || 'Dec 2027');
    setPBarcode(meta?.barcode || '');
    setPReturnable(meta?.returnable ?? true);
    setPFragile(meta?.fragile ?? false);
    setPPerishable(meta?.perishable ?? false);
    setPCost(String(meta?.costPrice ?? Math.round(prod.price * 0.55)));
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onToast('Preview Mode: Sign in with Google to save live products to Firestore.');
      return;
    }
    if (pDesc.trim().length < 10) {
      onToast('Product description must be at least 10 characters.');
      return;
    }
    setSavingProduct(true);
    try {
      const sellerName = sellerStore?.storeName || profile?.displayName || 'BV Seller';
      const saved = await saveProduct(
        {
          id: editingProduct?.id,
          title: pTitle,
          brand: pBrand,
          category: pCategory,
          description: pDesc,
          price: Number(pPrice),
          mrp: Number(pMrp),
          stock: Number(pStock),
          image: pImage,
          sellerId: user.uid,
          sellerName,
          status: pStatus,
          shadeOrSize: pShade,
          highlight: pHighlight,
        },
        !editingProduct
      );
      const metaId = saved || editingProduct?.id || pTitle;
      const metaObj: ProductExtraMeta = {
        hindiName: pHindi.trim(),
        sku: pSku.trim() || `SKU-${String(Date.now()).slice(-4)}`,
        hsn: pHsn.trim() || '3304',
        gstPercent: Number(pGst) || 18,
        weight: pWeight.trim(),
        expiry: pExpiry.trim(),
        barcode: pBarcode.trim(),
        warranty: '7-day seller check',
        returnable: pReturnable,
        fragile: pFragile,
        perishable: pPerishable,
        costPrice: Number(pCost) || Math.round(Number(pPrice) * 0.55),
      };
      saveProductMeta(metaId, metaObj);
      setProductMetaMap((prev) => ({ ...prev, [metaId]: metaObj }));
      setProducts(await loadSellerProducts(user.uid));
      setProductModalOpen(false);
      onToast(editingProduct ? 'Product updated with SKU/GST metadata.' : 'Product published live!');
    } catch {
      onToast('Could not save product. Verify all fields.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onToast('Preview Mode: Sign in with Google to save live shop settings.');
      return;
    }
    setSavingStore(true);
    try {
      await upsertSellerStore(
        user.uid,
        {
          storeName: storeName.trim(),
          tagline: tagline.trim(),
          ownerName: ownerName.trim() || user.displayName || 'Seller',
          category: storeCategory,
          gstNumber: gstNumber.trim(),
          upiId: upiId.trim(),
        },
        sellerStore,
        isAdmin
      );
      await refreshSellerStore();
      onToast('Seller storefront settings saved!');
    } catch {
      onToast('Could not save seller store profile.');
    } finally {
      setSavingStore(false);
    }
  };

  const handleKycSubmitAll = async (finalRecord: SellerKycRecord) => {
    if (!user) {
      setSellerKyc(finalRecord);
      saveSellerKyc(finalRecord);
      onToast('Preview Mode: KYC draft saved locally. Sign in with Google to submit live.');
      return;
    }
    setSellerKyc(finalRecord);
    saveSellerKyc(finalRecord);
    try {
      await upsertSellerStore(
        user.uid,
        {
          storeName: finalRecord.shopName.trim(),
          tagline: finalRecord.tagline.trim() || 'Verified BV Shop Seller',
          ownerName: finalRecord.ownerName.trim(),
          category: (finalRecord.storeCategory as ProductCategory | 'All Beauty') || 'All Beauty',
          gstNumber: finalRecord.gstNumber.trim(),
          upiId: finalRecord.upiId.trim(),
        },
        sellerStore,
        isAdmin
      );
      await refreshSellerStore();
      onToast('Seller KYC & Verification submitted! Store metadata synced.');
      setTab('dashboard');
    } catch {
      onToast('KYC saved locally, but could not sync store profile to cloud. Check fields.');
    }
  };

  const enterSellerPreview = () => {
    setPreviewMode(true);
    setStoreName('BV Shop Preview Store');
    setOwnerName('Preview Seller');
    setTagline('Local Sandbox Mode · 500 Seller Tools');
    setProducts(
      ORIGINAL_CATALOG_PRODUCTS.slice(0, 25).map((p, idx) => ({
        ...p,
        id: `preview-seller-prod-${idx + 1}`,
        createdAt: null,
        updatedAt: null,
      })) as Product[]
    );
    setOrders([]);
    setCoupons([]);
    setPayouts([]);
    setReviews([]);
    onToast('Seller Preview Mode active — exploring locally (no live Firestore writes).');
  };

  if (!user && !previewMode) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#F4EEFF] via-[#FFF9FC] to-[#EBF9FF] px-4 py-10">
        {/* Soft rainbow decorative waves matching WA0083 */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gradient-to-br from-[#FF5C9E]/30 via-[#FBBF24]/25 to-[#7C3AED]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-gradient-to-tr from-[#38BDF8]/30 via-[#34D399]/25 to-[#F472B6]/30 blur-3xl" />

        <div className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/80 bg-white/95 p-6 shadow-2xl backdrop-blur-md sm:p-8">
          <div className="flex items-start justify-between gap-2">
            <div>
              <img
                src={ORIGINAL_ASSETS.logoBvRainbow}
                alt="BV Shop"
                className="h-10 w-auto rounded-lg object-contain mix-blend-multiply"
              />
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#E6D9F5] bg-[#FAF7FF] px-3 py-1 text-[11px] font-bold text-[#5B21B6]">
                <Store className="h-3.5 w-3.5" />
                Seller Panel
              </span>
            </div>
            <img
              src={ORIGINAL_ASSETS.sellerLoginArt}
              alt="BV Shop Seller Growth"
              className="h-24 w-auto rounded-xl object-contain mix-blend-multiply"
            />
          </div>

          <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-[#141932]">
            Welcome Back
            <span className="block bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] bg-clip-text text-transparent">
              Seller
            </span>
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#5A4B51]">
            Sign in to your BV SHOP Seller Panel to manage your store, KYC verification, orders and grow your business.
          </p>

          {authError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {authError}
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (loginEmail.trim() && loginPw.length >= 6) {
                await signInWithEmail(loginEmail.trim(), loginPw);
                return;
              }
              onOpenAuth('seller');
            }}
            className="mt-5 space-y-3.5"
          >
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-[#141932]">
                <Mail className="h-3.5 w-3.5" />
                Email Address
              </label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#E7E0F3] bg-[#F8F6FC] px-3 py-2.5">
                <Mail className="h-4 w-4 text-[#E91E63]" />
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full bg-transparent text-sm text-[#141932] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-[#141932]">
                <Lock className="h-3.5 w-3.5" />
                Password
              </label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-[#E7E0F3] bg-[#F8F6FC] px-3 py-2.5">
                <Lock className="h-4 w-4 text-[#7C3AED]" />
                <input
                  type={showLoginPw ? 'text' : 'password'}
                  value={loginPw}
                  onChange={(e) => setLoginPw(e.target.value)}
                  placeholder="Enter password (min 6 chars)"
                  className="w-full bg-transparent text-sm text-[#141932] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPw((v) => !v)}
                  className="cursor-pointer text-[#7A6A80]"
                  aria-label="Toggle password visibility"
                >
                  {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex cursor-pointer items-center gap-1.5 text-[#5A4B51]">
                <input
                  type="checkbox"
                  checked={rememberSeller}
                  onChange={(e) => setRememberSeller(e.target.checked)}
                  className="accent-[#7C3AED]"
                />
                Remember Me
              </label>
              <button
                type="button"
                onClick={() => onOpenAuth('seller')}
                className="cursor-pointer font-semibold text-[#7C3AED] hover:underline"
              >
                Register / Forgot?
              </button>
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] py-3.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60"
            >
              {authBusy ? 'Signing In...' : 'Sign In'}
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/25">
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[11px] text-[#7A6A80]">
            <div className="h-px flex-1 bg-[#EAE2F2]" />
            <span>Or continue with</span>
            <div className="h-px flex-1 bg-[#EAE2F2]" />
          </div>

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl border border-[#E2D9EE] bg-white py-3 text-sm font-bold text-[#141932] shadow-xs hover:bg-[#FAF7FF]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.49 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.44c-.28 1.5-1.12 2.77-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.83z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0012 24z" />
              <path fill="#FBBC05" d="M5.28 14.3A7.2 7.2 0 014.9 12c0-.8.14-1.57.38-2.3V6.59H1.28A12 12 0 000 12c0 1.94.46 3.77 1.28 5.41l4-3.11z" />
              <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 001.28 6.59l4 3.11C6.23 6.86 8.88 4.75 12 4.75z" />
            </svg>
            Continue with Google
          </button>

          <button
            type="button"
            onClick={enterSellerPreview}
            className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
          >
            <Eye className="h-4 w-4" />
            Enter Seller Preview Mode (Skip Login · Local Demo)
          </button>

          <p className="mt-4 text-center text-xs text-[#5A4B51]">
            Don&apos;t have a seller account?{' '}
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem('bv_open_seller_kyc', '1');
                void signInWithGoogle();
              }}
              className="cursor-pointer font-bold text-[#7C3AED] underline decoration-[#FF5C9E] underline-offset-4"
            >
              Register as Seller →
            </button>
          </p>

          {/* Seller Benefits Box (matching WA0083) */}
          <div className="mt-5 rounded-2xl border border-[#EFE6FA] bg-gradient-to-br from-[#F8F5FF] to-[#FFF5FA] p-4">
            <p className="text-center text-xs font-bold text-[#141932]">
              Seller Benefits <Star className="ml-0.5 inline h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            </p>
            <div className="mt-3 grid grid-cols-2 divide-x divide-[#E8DCF5] text-center">
              <div className="px-2">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-[#E91E63] to-[#F59E0B] text-white shadow-sm">
                  <Wallet className="h-5 w-5" />
                </div>
                <p className="mt-1.5 text-xs font-bold text-[#141932]">Fast Payouts</p>
                <p className="text-[10px] text-[#66585E]">Quick & secure payments</p>
              </div>
              <div className="px-2">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-[#3B82F6] to-[#7C3AED] text-white shadow-sm">
                  <Headphones className="h-5 w-5" />
                </div>
                <p className="mt-1.5 text-xs font-bold text-[#141932]">24/7 Support</p>
                <p className="text-[10px] text-[#66585E]">We&apos;re here to help you</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              enterSellerPreview();
              switchStore('bittu_all_in_one');
            }}
            className="mt-4 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-4 border-[#141932] bg-gradient-to-r from-[#FFEB3B] via-[#FF9800] to-[#E91E63] px-4 py-3.5 text-left shadow-[0_6px_0_#141932] transition hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_#141932]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#141932] bg-white text-[#141932]">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-black tracking-wide text-[#141932]">
                  BITTU YADAV ALL IN ONE
                </p>
                <p className="text-[11px] font-bold text-[#141932]/90">
                  Same Domain Store #2 + 12 Pro Features →
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#141932]" />
          </button>

          <button
            type="button"
            onClick={() => onSwitchPanel('store')}
            className="mt-4 w-full cursor-pointer text-center text-xs font-semibold text-[#66585E] hover:text-[#D41B5B]"
          >
            ← Back to BV Shop Storefront
          </button>
        </div>
      </div>
    );
  }

  const kycChecks = getKycCompletionChecks(sellerKyc);
  const kycCompletedCount = kycChecks.filter((c) => c.done).length;
  const kycPercent = Math.round((kycCompletedCount / kycChecks.length) * 100);
  const displayAvatar = sellerKyc?.ownerPhoto?.dataUrl || ORIGINAL_ASSETS.sellerProfileBittu;
  const displayOwner = sellerKyc?.ownerName || profile?.displayName || 'Bittu Kumar';
  const displayShop = sellerKyc?.shopName || sellerStore?.storeName || 'BV Glow Studio';
  const displayPhone = sellerKyc?.phone || '8294903200';
  const displayLocation = `${sellerKyc?.location?.city || 'Jopla'}, ${sellerKyc?.location?.state || 'Jharkhand'}`;

  const navItems: { id: SellerTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'kyc', label: 'Profile & KYC', icon: ShieldCheck },
    { id: 'myshop', label: 'My Shop & QR', icon: Palette },
    { id: 'products', label: 'Products & SEO', icon: Package },
    { id: 'orders', label: 'Orders & Packing', icon: ShoppingBag },
    { id: 'returns', label: 'Returns & Damage', icon: RotateCcw },
    { id: 'stock', label: 'Stock & Suppliers', icon: Package },
    { id: 'delivery', label: 'Delivery Boys', icon: Truck },
    { id: 'customers', label: 'Customers CRM', icon: Users },
    { id: 'earnings', label: 'Paisa & Profit', icon: BarChart3 },
    { id: 'payouts', label: 'Payouts & UPI', icon: Wallet },
    { id: 'coupons', label: 'Coupons & Promo', icon: Tag },
    { id: 'analytics', label: 'Reports & Target', icon: Flame },
    { id: 'chat', label: 'Chat Center', icon: MessageSquare },
    { id: 'reviews', label: 'Ratings & Trust', icon: Star },
    { id: 'notifications', label: 'Alerts & Ting', icon: Bell },
    { id: 'pos', label: 'POS, B2B & Staff', icon: Printer },
    { id: 'settings', label: 'Settings & Dark', icon: Settings },
    { id: 'help', label: 'Help & Training', icon: HelpCircle },
  ];

  const SidebarContent = (
    <div className="bv-scroll flex h-full flex-col justify-between overflow-y-auto bg-gradient-to-b from-[#FFF5F9] to-white p-4">
      <div>
        <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#E91E63] to-[#FF5C9E] p-3 text-white shadow-sm">
          <img src={ORIGINAL_ASSETS.iconLight} alt="" className="h-9 w-9 rounded-xl object-cover" />
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-bold leading-none">BV Seller</p>
            <p className="mt-0.5 truncate text-[10px] text-white/90">
              {sellerStore?.storeName || 'Setup Your Shop'}
            </p>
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
                  active
                    ? 'bg-[#E91E63] text-white shadow-xs'
                    : 'text-[#5A4B51] hover:bg-[#FFE6F0] hover:text-[#D41B5B]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.id === 'orders' && orders.filter((o) => o.status === 'pending').length > 0 && (
                  <span className="ml-auto rounded-full bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#141932]">
                    {orders.filter((o) => o.status === 'pending').length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-2 border-t border-[#F2DCE6] pt-4">
        <button
          onClick={() => onSwitchPanel('store')}
          className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#F2DCE6] bg-white px-3 py-2 text-xs font-semibold text-[#2B2B2B] hover:border-[#D41B5B]"
        >
          <span>Store Panel</span>
          <ExternalLink className="h-3.5 w-3.5 text-[#D41B5B]" />
        </button>
        {isAdmin && (
          <button
            onClick={() => onSwitchPanel('admin')}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#141932] px-3 py-2 text-xs font-semibold text-white hover:bg-[#222B54]"
          >
            <span>Admin Panel</span>
            <Store className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={`flex min-h-screen transition-colors ${
        hubSettings.darkMode
          ? 'bg-[#14101C] text-[#F5EFFC] [&_main_.bg-white]:bg-[#211A2E] [&_main_.bg-white]:border-[#3B2E52] [&_main_.text-\\[\\#2B2B2B\\]]:text-[#F9F2FF] [&_main_.text-\\[\\#141932\\]]:text-[#F9F2FF] [&_main_.text-\\[\\#66585E\\]]:text-[#C9B8DC]'
          : 'bg-[#FFF7FA] text-[#2B2B2B]'
      }`}
    >
      <aside className="hidden w-64 shrink-0 border-r border-[#F2DCE6] lg:block">{SidebarContent}</aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 bg-white shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[#F2DCE6] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="cursor-pointer p-1.5 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-sm text-[#66585E]">
              Seller Suite <span className="mx-1.5">/</span>
              <span className="font-bold capitalize text-[#D41B5B]">{tab}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShow500Drawer(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#E91E63] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">500 Features (25×20)</span>
              <span className="sm:hidden">500</span>
            </button>
            <button
              type="button"
              onClick={() => setShowHub12(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-[#D41B5B] to-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              <span className="hidden sm:inline">12 Pro Hub</span>
              <span className="sm:hidden">12</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !hubSettings.soundAlerts;
                patchHubSettings('soundAlerts', next);
                if (next) playOrderTing();
                onToast(next ? '🔔 Order Ting sound ON' : 'Order sound muted');
              }}
              title="Toggle New Order Ting Sound"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#F2DCE6] text-[#6D28D9] hover:bg-[#F3E8FF]"
            >
              {hubSettings.soundAlerts ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => patchHubSettings('darkMode', !hubSettings.darkMode)}
              title="Toggle Seller Dark Mode"
              className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#F2DCE6] text-[#6D28D9] hover:bg-[#F3E8FF] sm:flex"
            >
              {hubSettings.darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() =>
                downloadCsv(
                  'bv-seller-products.csv',
                  products.map((p) => ({
                    ID: p.id,
                    Title: p.title,
                    Category: p.category,
                    Price: p.price,
                    MRP: p.mrp,
                    Stock: p.stock,
                    Status: p.status,
                  }))
                )
              }
              className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-[#F2DCE6] px-3 py-1.5 text-xs font-semibold text-[#5A4B51] hover:border-[#D41B5B] md:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
            <button
              onClick={openNewProductModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#D41B5B] to-[#FF5C9E] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
            <button
              onClick={() => onOpenAuth('seller')}
              className="hidden cursor-pointer rounded-full border border-[#F2DCE6] px-3 py-2 text-xs font-semibold hover:bg-[#FFF0F6] sm:inline-block"
            >
              {profile?.displayName?.split(' ')[0] || 'Account'}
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
                    ? 'bg-[#D41B5B] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                1. BV SHOP Seller (Main)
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
                2. BITTU YADAV ALL IN ONE Seller
              </button>
            </div>
            <span className="px-2 text-[10px] font-bold text-emerald-700">
              ● Same Domain Active (Zero 404)
            </span>
          </div>

          {activeStore === 'bittu_all_in_one' && (
            <BittuAllInOneHub
              mode="seller"
              onSwitchToBvShop={() => switchStore('bvshop')}
              onOpen12Hub={() => setShowHub12(true)}
              onToast={onToast}
            />
          )}

          <div className={activeStore === 'bittu_all_in_one' ? 'hidden' : ''}>
          {previewMode && !user && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
              <span>
                <strong>Preview Mode (No Login)</strong> — Exploring all 500 Seller features locally. Live Firestore reads/writes stay protected until you sign in.
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onOpenAuth('seller')}
                  className="cursor-pointer rounded-full bg-[#D41B5B] px-3.5 py-1.5 text-[11px] font-bold text-white"
                >
                  Sign In as Seller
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
          {loading ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-28 animate-pulse rounded-2xl bg-white" />
              ))}
            </div>
          ) : tab === 'dashboard' ? (
            <div className="space-y-6">
              {/* WA0817 Seller Profile Card + Quick KYC Progress */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="overflow-hidden rounded-3xl border border-[#EFE2F8] bg-[#FFF5FA] shadow-md xl:col-span-5">
                  <div className="bg-[#6D28D9] px-5 pt-4 pb-8 text-white">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/95">
                      BV SHOP - SELLER PANEL
                    </p>
                    <div className="mt-4 flex items-center gap-4">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-white/80 bg-[#5B21B6] shadow-md">
                        <img
                          src={displayAvatar}
                          alt={displayOwner}
                          className="h-full w-full scale-105 object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0">
                        <h1 className="truncate font-display text-2xl font-bold leading-tight">
                          {displayOwner}
                        </h1>
                        <p className="truncate text-xs text-white/90">
                          {displayShop} - Premium Seller
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-white/85">
                          {displayPhone} | {displayLocation}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="-mt-4 space-y-2 px-4 pb-5">
                    {[
                      { label: 'Total Sales', value: formatINR(metrics.revenue) },
                      { label: 'Total Orders', value: metrics.orderCount.toLocaleString('en-IN') },
                      { label: 'Products', value: String(products.length) },
                      { label: 'Rating', value: metrics.avgRating.toFixed(1) },
                      { label: 'Earning', value: formatINR(metrics.revenue - metrics.commission) },
                      { label: 'Available Payout', value: formatINR(metrics.available) },
                      { label: 'Next Payout', value: '25 Dec' },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between rounded-xl border border-[#EFE2E8] bg-white px-4 py-2.5 shadow-2xs"
                      >
                        <span className="text-xs font-bold text-[#141932]">{row.label}</span>
                        <span className="font-mono text-xs font-bold text-[#D41B5B]">{row.value}</span>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => openNewProductModal()}
                      className="mt-2 w-full cursor-pointer rounded-full bg-gradient-to-r from-[#E91E63] to-[#FF3E78] py-3 text-xs font-bold text-white shadow-md hover:opacity-95"
                    >
                      Add Product &nbsp;+&nbsp; Withdraw Payout
                    </button>
                  </div>
                </div>

                {/* Right column: Target banner + KYC Verification Checklist */}
                <div className="space-y-5 xl:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#E91E63] via-[#FF4D8D] to-[#FF7EB3] p-6 text-white shadow-md">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-white/85">
                        Good morning, {displayOwner.split(' ')[0]}
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
                        {displayShop}
                      </h2>
                      <p className="mt-1 text-xs text-white/90">
                        Status:{' '}
                        <span className="font-bold uppercase">
                          {sellerStore?.status || sellerKyc?.verificationStatus || 'Setup Pending'}
                        </span>{' '}
                        · {metrics.lowStockCount} low-stock alerts
                      </p>
                    </div>
                    <div className="flex items-center gap-4 rounded-2xl bg-white/15 p-4 backdrop-blur-sm">
                      <div className="relative h-16 w-16">
                        <svg className="h-16 w-16 -rotate-90" viewBox="0 0 36 36">
                          <path
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="rgba(255,255,255,0.3)"
                            strokeWidth="3.5"
                          />
                          <path
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="3.5"
                            strokeDasharray={`${metrics.goalPct}, 100`}
                          />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center font-mono text-xs font-bold">
                          {metrics.goalPct}%
                        </span>
                      </div>
                      <div className="text-xs">
                        <p className="font-semibold">Monthly Target</p>
                        <p className="font-mono text-white/90">{formatINR(metrics.goalTarget)}</p>
                      </div>
                    </div>
                  </div>

                  {/* KYC Verification Status Card */}
                  <div className="rounded-3xl border border-[#EFE2F8] bg-white p-5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-bold text-[#141932]">
                          <ShieldCheck className="h-4 w-4 text-[#7C3AED]" />
                          Seller KYC Verification ({kycCompletedCount}/{kycChecks.length})
                        </p>
                        <p className="text-xs text-[#66585E]">
                          Live Camera Photo, Store Photo, UIDAI Aadhaar, PAN, GST, Electricity Bill, Map & Signature
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('kyc')}
                        className="cursor-pointer rounded-full bg-gradient-to-r from-[#7C3AED] to-[#E91E63] px-4 py-2 text-xs font-bold text-white shadow-xs"
                      >
                        {kycPercent === 100 ? 'View / Edit KYC' : 'Complete KYC →'}
                      </button>
                    </div>

                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F3EBF8]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#E91E63] to-[#F59E0B] transition-all"
                        style={{ width: `${kycPercent}%` }}
                      />
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {kycChecks.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setTab('kyc')}
                          className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                            item.done
                              ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800'
                              : 'border-[#F2DCE6] bg-[#FFFBFD] text-[#5A4B51] hover:border-[#7C3AED]'
                          }`}
                        >
                          <span className="truncate font-medium">{item.label}</span>
                          {item.done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <span className="rounded-full bg-[#FFE6F0] px-2 py-0.5 text-[10px] font-bold text-[#D41B5B]">
                              Add
                            </span>
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Quick Preview Thumbnails of uploaded assets */}
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-[#F7E8EF] pt-3">
                      {sellerKyc?.storePhoto?.dataUrl && (
                        <div className="flex items-center gap-2 rounded-xl bg-[#FFF5F9] px-2.5 py-1.5 text-[11px]">
                          <img src={sellerKyc.storePhoto.dataUrl} alt="Store" className="h-8 w-12 rounded object-cover" />
                          <span className="font-semibold text-[#2B2B2B]">Store Photo</span>
                        </div>
                      )}
                      {sellerKyc?.ownerPhoto?.dataUrl && (
                        <div className="flex items-center gap-2 rounded-xl bg-[#F5F0FF] px-2.5 py-1.5 text-[11px]">
                          <img src={sellerKyc.ownerPhoto.dataUrl} alt="Owner" className="h-8 w-8 rounded-full object-cover" />
                          <span className="font-semibold text-[#2B2B2B]">25% Live Photo</span>
                        </div>
                      )}
                      {sellerKyc?.signatureDataUrl && (
                        <div className="flex items-center gap-2 rounded-xl border border-[#E7CED9] bg-white px-2.5 py-1.5 text-[11px]">
                          <img src={sellerKyc.signatureDataUrl} alt="Signature" className="h-7 w-16 object-contain" />
                          <span className="font-semibold text-[#2B2B2B]">Signature</span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setTab('kyc')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#DFC7F2] bg-[#F8F5FF] px-3 py-1.5 text-[11px] font-semibold text-[#6D28D9]"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        {displayLocation}
                      </button>
                      {sellerKyc?.electricityBill?.consumerNumber && (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800">
                          <Zap className="h-3.5 w-3.5" />
                          Bill #{sellerKyc.electricityBill.consumerNumber}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                  <h2 className="text-sm font-bold text-[#2B2B2B]">Sales Trend</h2>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={orderRevenueTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F7E4EC" />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#66585E' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#66585E' }} />
                        <Tooltip formatter={(val) => formatINR(Number(val))} />
                        <Area type="monotone" dataKey="sales" stroke="#E91E63" fill="#FFD6E8" strokeWidth={2.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                  <h2 className="text-sm font-bold text-[#2B2B2B]">Inventory by Category</h2>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F7E4EC" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#66585E' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#66585E' }} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#D41B5B" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'kyc' && sellerKyc ? (
            <SellerOnboarding
              kyc={sellerKyc}
              onChange={(next) => setSellerKyc(next)}
              onSubmitAll={handleKycSubmitAll}
              onClose={() => setTab('dashboard')}
              onToast={onToast}
            />
          ) : tab === 'myshop' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-6">
                <h1 className="font-display text-2xl font-bold">My Shop Theme Customizer</h1>
                <div>
                  <label className="text-xs font-semibold text-[#66585E]">Store Announcement Banner</label>
                  <input
                    value={shopAnnouncement}
                    onChange={(e) => setShopAnnouncement(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#66585E]">Brand Accent Color</label>
                  <div className="mt-2 flex gap-3">
                    {['#E91E63', '#D41B5B', '#7C3AED', '#059669', '#D97706'].map((color) => (
                      <button
                        key={color}
                        onClick={() => setShopAccent(color)}
                        style={{ backgroundColor: color }}
                        className={`h-8 w-8 cursor-pointer rounded-full ${
                          shopAccent === color ? 'ring-2 ring-offset-2 ring-[#2B2B2B]' : ''
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#66585E]">Open Time</label>
                    <input
                      type="time"
                      value={hubSettings.openTime}
                      onChange={(e) => patchHubSettings('openTime', e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#66585E]">Close Time</label>
                    <input
                      type="time"
                      value={hubSettings.closeTime}
                      onChange={(e) => patchHubSettings('closeTime', e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#66585E]">Delivery PIN Codes &amp; Min Order ₹</label>
                  <div className="mt-1 flex gap-2">
                    <input
                      value={hubSettings.deliveryPins}
                      onChange={(e) => patchHubSettings('deliveryPins', e.target.value)}
                      className="flex-1 rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs"
                    />
                    <input
                      type="number"
                      value={hubSettings.minOrderAmount}
                      onChange={(e) => patchHubSettings('minOrderAmount', Number(e.target.value))}
                      className="w-24 rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>
                <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#FAF7FF] px-3 py-2.5 text-xs font-semibold">
                  <span>Holiday Mode (Pause New Orders)</span>
                  <input
                    type="checkbox"
                    checked={hubSettings.holidayMode}
                    onChange={(e) => patchHubSettings('holidayMode', e.target.checked)}
                    className="accent-[#6D28D9]"
                  />
                </label>
                <button
                  onClick={() => onToast('Shop theme, timings & delivery PINs saved!')}
                  className="cursor-pointer rounded-full bg-[#D41B5B] px-5 py-2 text-xs font-semibold text-white"
                >
                  Save Shop Settings
                </button>
              </div>

              {/* Live Storefront Preview + Visiting Card / QR Code */}
              <div className="overflow-hidden rounded-3xl border border-[#F2DCE6] bg-white shadow-md">
                <div style={{ backgroundColor: shopAccent }} className="p-4 text-center text-xs font-semibold text-white">
                  {hubSettings.holidayMode ? '⏸ SHOP ON HOLIDAY MODE' : shopAnnouncement}
                </div>
                <div className="p-6 text-center">
                  <img src={ORIGINAL_ASSETS.iconPink} alt="" className="mx-auto h-16 w-16 rounded-2xl object-cover shadow" />
                  <h2 className="mt-3 font-display text-2xl font-bold">{storeName || 'Your BV Beauty Shop'}</h2>
                  <p className="text-xs text-[#66585E]">{tagline || 'Clean, genuine beauty formulas delivered fast'}</p>
                  <p className="mt-1 text-[11px] font-semibold text-[#6D28D9]">
                    Hours: {hubSettings.openTime} – {hubSettings.closeTime} · Min {formatINR(hubSettings.minOrderAmount)}
                  </p>
                  <div className="mt-4 flex justify-center gap-3 text-xs font-semibold">
                    <span>{products.length} Products</span>
                    <span>·</span>
                    <span>{metrics.avgRating.toFixed(1)}★ Rating</span>
                    <span>·</span>
                    <span className="text-amber-600">{hubSettings.sellerTier} Tier</span>
                  </div>
                  <div className="mt-4 inline-block rounded-2xl border-2 border-dashed border-[#6D28D9] bg-[#FAF7FF] px-5 py-3 text-[11px]">
                    <p className="font-mono font-bold text-[#6D28D9]">QR VISITING CARD · 845418</p>
                    <p className="text-[#5A4B51]">bittubhaishop.netlify.app · {displayPhone}</p>
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'products' ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold">Products, SEO &amp; Inventory ({filteredProducts.length})</h1>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search product / SKU..."
                    className="rounded-full border border-[#E7CED9] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#6D28D9]"
                  />
                  {(['all', 'active', 'low'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setProductStockFilter(f)}
                      className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                        productStockFilter === f ? 'bg-[#D41B5B] text-white' : 'bg-white ring-1 ring-[#F2DCE6]'
                      }`}
                    >
                      {f === 'low' ? 'Low Stock' : f}
                    </button>
                  ))}
                  <button
                    onClick={() => setProductViewMode(productViewMode === 'grid' ? 'table' : 'grid')}
                    className="cursor-pointer rounded-full bg-white p-2 ring-1 ring-[#F2DCE6]"
                    aria-label="Toggle view"
                  >
                    {productViewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Bulk CSV / Excel Product Upload (#18) + Low Stock Alert (#19) */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E9D5FF] bg-gradient-to-r from-[#FAF5FF] to-[#FFF0F6] p-4 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-bold text-amber-900">
                    <Bell className="h-3.5 w-3.5" />
                    Low Stock Alerts: {products.filter((p) => p.stock <= 15).length}
                  </span>
                  <span className="text-[#52454B]">
                    Bulk CSV / Excel Upload: Import multiple products at once into your catalog.
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      downloadCsv('bv-seller-bulk-template.csv', [
                        {
                          title: 'Sample Glow Face Wash',
                          brand: 'BV Shop',
                          category: 'Skin Care',
                          price: 199,
                          mrp: 349,
                          stock: 50,
                          shadeOrSize: '100 ml Tube',
                          description: 'Gentle daily brightening cleanser for smooth fresh skin.',
                        },
                      ]);
                      onToast('Downloaded sample CSV template!');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#6D28D9] bg-white px-3 py-1.5 font-bold text-[#6D28D9]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Sample CSV
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#6D28D9] px-3 py-1.5 font-bold text-white hover:bg-[#5B21B6]">
                    <Plus className="h-3.5 w-3.5" />
                    Bulk Upload CSV
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          const text = await file.text();
                          const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
                          if (lines.length < 2) {
                            onToast('CSV must contain a header row and at least 1 product row.');
                            return;
                          }
                          const rows = lines.slice(1, 101);
                          const imported: Product[] = [];
                          for (let i = 0; i < rows.length; i++) {
                            const cols = rows[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
                            if (!cols[0]) continue;
                            const price = Math.max(1, Number(cols[3]) || 199);
                            const mrp = Math.max(price, Number(cols[4]) || Math.round(price * 1.4));
                            const rawCat = cols[2] as ProductCategory;
                            const category: ProductCategory = PRODUCT_CATEGORIES.includes(rawCat) ? rawCat : 'Skin Care';
                            imported.push({
                              id: `bulk-${Date.now()}-${i}`,
                              title: cols[0].slice(0, 120),
                              brand: (cols[1] || 'BV Shop').slice(0, 60),
                              category,
                              price,
                              mrp,
                              stock: Math.max(0, Math.round(Number(cols[5]) || 25)),
                              shadeOrSize: (cols[6] || 'Standard').slice(0, 60),
                              description: (cols[7] || 'Quality verified BV Shop beauty product.').slice(0, 500),
                              image: ORIGINAL_ASSETS.prodVitaminCSerum,
                              sellerId: user?.uid || 'bv_official_store',
                              sellerName: storeName || 'BV Shop Official',
                              status: 'active',
                              rating: 4.7,
                              reviewCount: 0,
                              createdAt: null,
                              updatedAt: null,
                            });
                          }
                          if (imported.length === 0) {
                            onToast('No valid rows found in CSV.');
                            return;
                          }
                          setProducts((prev) => [...imported, ...prev]);
                          if (user) {
                            let savedCount = 0;
                            for (const item of imported.slice(0, 20)) {
                              try {
                                await saveProduct(
                                  {
                                    title: item.title,
                                    brand: item.brand,
                                    category: item.category,
                                    description: item.description,
                                    price: item.price,
                                    mrp: item.mrp,
                                    stock: item.stock,
                                    image: item.image,
                                    sellerId: user.uid,
                                    sellerName: storeName || 'BV Seller',
                                    status: 'active',
                                    shadeOrSize: item.shadeOrSize,
                                  },
                                  false
                                );
                                savedCount += 1;
                              } catch {
                                // continue remaining items
                              }
                            }
                            onToast(`Imported ${imported.length} products (${savedCount} saved to Firestore)!`);
                          } else {
                            onToast(`Preview Mode: Imported ${imported.length} products locally!`);
                          }
                        } catch {
                          onToast('Could not read CSV file.');
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl border border-[#F2DCE6] bg-white p-12 text-center text-sm text-[#66585E]">
                  No products found. Click <strong>Add Product</strong> to publish using original BV Shop images!
                </div>
              ) : productViewMode === 'grid' ? (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                  {filteredProducts.map((p) => (
                    <div key={p.id} className="overflow-hidden rounded-2xl border border-[#F2DCE6] bg-white">
                      <SafeImage src={p.image} alt={p.title} className="aspect-square w-full object-cover" />
                      <div className="p-3.5">
                        <p className="truncate text-sm font-semibold">{p.title}</p>
                        <p className="mt-1 font-mono text-sm font-bold text-[#D41B5B]">{formatINR(p.price)}</p>
                        <p className="mt-0.5 text-[11px] text-[#66585E]">Stock: {p.stock}</p>
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() => openEditProductModal(p)}
                            className="flex-1 cursor-pointer rounded-full bg-[#FFF0F6] py-1.5 text-xs font-semibold text-[#D41B5B]"
                          >
                            Edit
                          </button>
                          <button
                            onClick={async () => {
                              await deleteProductDoc(p.id);
                              setProducts((prev) => prev.filter((x) => x.id !== p.id));
                            }}
                            className="cursor-pointer rounded-full border border-[#F2DCE6] px-2.5 text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#F2DCE6] bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#F2DCE6] bg-[#FFF5F9] text-xs font-semibold text-[#66585E]">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3 text-right">Price</th>
                        <th className="px-4 py-3 text-right">Stock</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F7E8EF]">
                      {filteredProducts.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <SafeImage src={p.image} alt={p.title} className="h-10 w-10 rounded-lg object-cover" />
                              <span className="font-medium">{p.title}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#66585E]">{p.category}</td>
                          <td className="px-4 py-3 text-right font-mono">{formatINR(p.price)}</td>
                          <td className="px-4 py-3 text-right">
                            <span className={`font-mono font-semibold ${p.stock < 15 ? 'text-red-600' : 'text-emerald-700'}`}>
                              {p.stock}
                            </span>
                          </td>
                          <td className="px-4 py-3 capitalize">{p.status}</td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={() => openEditProductModal(p)} className="mr-3 cursor-pointer text-xs font-semibold text-[#D41B5B]">
                              Edit
                            </button>
                            <button
                              onClick={async () => {
                                await deleteProductDoc(p.id);
                                setProducts((prev) => prev.filter((x) => x.id !== p.id));
                              }}
                              className="cursor-pointer text-[#8B7B82] hover:text-red-600"
                            >
                              <Trash2 className="inline h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : tab === 'orders' ? (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold">Orders & Courier Shipping ({orders.length})</h1>
              <div className="overflow-x-auto rounded-2xl border border-[#F2DCE6] bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#F2DCE6] bg-[#FFF5F9] text-xs font-semibold text-[#66585E]">
                    <tr>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Courier</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Slip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F7E8EF]">
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-[#66585E]">
                          No orders assigned to your shop yet.
                        </td>
                      </tr>
                    ) : (
                      orders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3 font-mono font-bold">#{o.orderNumber}</td>
                          <td className="px-4 py-3">
                            {o.customerName}
                            <span className="block text-[11px] text-[#66585E]">{o.shippingCity}</span>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={courierMap[o.id] || 'Delhivery'}
                              onChange={(e) => setCourierMap((prev) => ({ ...prev, [o.id]: e.target.value }))}
                              className="rounded-lg border border-[#E7CED9] bg-white px-2 py-1 text-xs"
                            >
                              <option>Delhivery</option>
                              <option>BlueDart</option>
                              <option>DTDC</option>
                              <option>Ecom Express</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right font-mono">{formatINR(o.total)}</td>
                          <td className="px-4 py-3">
                            <select
                              value={o.status}
                              disabled={o.status === 'delivered' || o.status === 'cancelled'}
                              onChange={async (e) => {
                                const st = e.target.value as OrderStatus;
                                await updateOrderStatus(o.id, st);
                                setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: st } : x)));
                                onToast(`Order #${o.orderNumber} updated to ${st}`);
                              }}
                              className="rounded-lg border border-[#E7CED9] bg-white px-2 py-1 text-xs capitalize"
                            >
                              {(['pending', 'confirmed', 'packed', 'shipped', 'delivered'] as OrderStatus[]).map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <select
                                value={boxSizeMap[o.id] || 'Box M'}
                                onChange={(e) => setBoxSizeMap((prev) => ({ ...prev, [o.id]: e.target.value }))}
                                className="rounded-lg border border-[#E7CED9] bg-white px-1.5 py-1 text-[10px]"
                              >
                                <option>Box S</option>
                                <option>Box M</option>
                                <option>Box L</option>
                              </select>
                              <input
                                value={orderNoteMap[o.id] || ''}
                                onChange={(e) => setOrderNoteMap((prev) => ({ ...prev, [o.id]: e.target.value }))}
                                placeholder="Note"
                                className="w-16 rounded-lg border border-[#E7CED9] px-1.5 py-1 text-[10px]"
                              />
                              <button
                                onClick={() => setSlipOrder(o)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FFF0F6] px-2.5 py-1 text-[11px] font-semibold text-[#D41B5B]"
                              >
                                <Printer className="h-3 w-3" />
                                Slip
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'returns' ? (
            <SellerReturnsTab returns={returnsList} setReturns={setReturnsList} onToast={onToast} />
          ) : tab === 'stock' ? (
            <SellerStockSuppliersTab
              products={products}
              suppliers={suppliersList}
              setSuppliers={setSuppliersList}
              onAdjustStock={async (p, delta) => {
                const nextStock = Math.max(0, p.stock + delta);
                await saveProduct({ ...p, stock: nextStock }, false).catch(() => undefined);
                setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, stock: nextStock } : x)));
                onToast(`${p.title} stock → ${nextStock}`);
              }}
              onToast={onToast}
            />
          ) : tab === 'delivery' ? (
            <SellerDeliveryBoysTab boys={deliveryBoys} setBoys={setDeliveryBoys} onToast={onToast} />
          ) : tab === 'customers' ? (
            <SellerCustomersTab orders={orders} blocked={blockedCust} setBlocked={setBlockedCust} onToast={onToast} />
          ) : tab === 'chat' ? (
            <SellerChatCenterTab
              chats={sellerChats}
              setChats={setSellerChats}
              settings={hubSettings}
              sellerId={user?.uid || 'bv_official_store'}
              sellerName={storeName || 'BV Shop Official'}
              onToast={onToast}
            />
          ) : tab === 'pos' ? (
            <SellerPosAdvanceTab bills={posBills} setBills={setPosBills} staff={staffList} setStaff={setStaffList} onToast={onToast} />
          ) : tab === 'earnings' ? (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold">Paisa, Commission, GST &amp; Profit Calculator (201–220)</h1>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                  <p className="text-xs text-[#66585E]">Gross Earnings</p>
                  <p className="mt-2 font-mono text-2xl font-bold">{formatINR(metrics.revenue)}</p>
                </div>
                <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                  <p className="text-xs text-[#66585E]">Platform Fee (10%)</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-amber-700">−{formatINR(metrics.commission)}</p>
                </div>
                <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                  <p className="text-xs text-[#66585E]">TDS Deduction (1%)</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#66585E]">−{formatINR(metrics.tds)}</p>
                </div>
                <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                  <p className="text-xs text-[#66585E]">Net Withdrawable</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-emerald-700">{formatINR(metrics.available)}</p>
                </div>
              </div>

              {/* Profit & GST Margin Calculator */}
              <div className="rounded-2xl border border-[#F2DCE6] bg-white p-6">
                <h2 className="font-display text-xl font-bold">Instant Profit &amp; GST Calculator</h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div>
                    <label className="text-xs font-semibold text-[#66585E]">Selling Price ₹</label>
                    <input type="number" value={calcSell} onChange={(e) => setCalcSell(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#66585E]">Purchase Cost ₹</label>
                    <input type="number" value={calcCost} onChange={(e) => setCalcCost(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#66585E]">GST %</label>
                    <input type="number" value={calcGst} onChange={(e) => setCalcGst(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-sm" />
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-3 text-center">
                    <p className="text-[11px] font-semibold text-emerald-800">Estimated Net Profit</p>
                    <p className="mt-0.5 font-mono text-xl font-bold text-emerald-700">
                      {formatINR(
                        Math.round(
                          Number(calcSell || 0) -
                            Number(calcCost || 0) -
                            Number(calcSell || 0) * 0.1 -
                            (Number(calcSell || 0) * Number(calcGst || 0)) / (100 + Number(calcGst || 0))
                        )
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'payouts' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!user) return;
                  await requestPayout({
                    sellerId: user.uid,
                    sellerName: sellerStore?.storeName || profile?.displayName || 'BV Seller',
                    amount: Number(withdrawAmount),
                    upiId: withdrawUpi.trim(),
                  });
                  setPayouts(await loadSellerPayouts(user.uid));
                  setWithdrawAmount('');
                  onToast('UPI Payout requested!');
                }}
                className="space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-6 lg:col-span-2"
              >
                <p className="text-xs text-[#66585E]">Available Balance</p>
                <p className="font-mono text-3xl font-bold text-[#D41B5B]">{formatINR(metrics.available)}</p>
                <input
                  type="number"
                  min={100}
                  required
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="Amount (min ₹100)"
                  className="w-full rounded-xl border border-[#E7CED9] px-3 py-2.5 font-mono text-sm"
                />
                <input
                  required
                  value={withdrawUpi}
                  onChange={(e) => setWithdrawUpi(e.target.value)}
                  placeholder="UPI ID (e.g., name@okaxis)"
                  className="w-full rounded-xl border border-[#E7CED9] px-3 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="w-full cursor-pointer rounded-full bg-[#D41B5B] py-2.5 text-sm font-semibold text-white"
                >
                  Withdraw via UPI
                </button>
              </form>

              <div className="overflow-x-auto rounded-2xl border border-[#F2DCE6] bg-white lg:col-span-3">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#F2DCE6] bg-[#FFF5F9] text-xs font-semibold text-[#66585E]">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">UPI ID</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F7E8EF]">
                    {payouts.length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-10 text-center text-[#66585E]">No payout history yet.</td></tr>
                    ) : (
                      payouts.map((pay) => (
                        <tr key={pay.id}>
                          <td className="px-4 py-3 text-[#66585E]">{formatDateShort(pay.createdAt)}</td>
                          <td className="px-4 py-3 font-mono text-xs">{pay.upiId}</td>
                          <td className="px-4 py-3 text-right font-mono">{formatINR(pay.amount)}</td>
                          <td className="px-4 py-3 capitalize font-semibold">{pay.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'coupons' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!user) return;
                  await saveCoupon(
                    {
                      code: cCode,
                      sellerId: user.uid,
                      discountPercent: Number(cPercent),
                      minOrder: Number(cMinOrder),
                      active: true,
                      description: cDesc || `${cPercent}% off`,
                    },
                    true
                  );
                  setCoupons(await loadSellerCoupons(user.uid));
                  setCCode('');
                  setCDesc('');
                  onToast('Coupon published!');
                }}
                className="space-y-3 rounded-2xl border border-[#F2DCE6] bg-white p-6 lg:col-span-2"
              >
                <h2 className="font-display text-xl font-bold">Create Promo Code</h2>
                <input
                  required
                  value={cCode}
                  onChange={(e) => setCCode(e.target.value.toUpperCase())}
                  placeholder="FESTIVE15"
                  className="w-full rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-sm uppercase"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min={1}
                    max={80}
                    value={cPercent}
                    onChange={(e) => setCPercent(e.target.value)}
                    placeholder="% off"
                    className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    value={cMinOrder}
                    onChange={(e) => setCMinOrder(e.target.value)}
                    placeholder="Min ₹"
                    className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <input
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                  placeholder="Description"
                  className="w-full rounded-xl border border-[#E7CED9] px-3 py-2 text-sm"
                />
                <button type="submit" className="w-full cursor-pointer rounded-full bg-[#D41B5B] py-2.5 text-sm font-semibold text-white">
                  Publish Coupon
                </button>
              </form>

              <div className="space-y-3 lg:col-span-3">
                {coupons.map((cpn) => (
                  <div key={cpn.id} className="flex items-center justify-between rounded-2xl border border-[#F2DCE6] bg-white p-4">
                    <div>
                      <p className="font-mono text-base font-bold text-[#D41B5B]">{cpn.code}</p>
                      <p className="text-xs text-[#66585E]">{cpn.discountPercent}% off · Min {formatINR(cpn.minOrder)}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await deleteCouponDoc(cpn.id);
                        setCoupons((prev) => prev.filter((c) => c.id !== cpn.id));
                      }}
                      className="cursor-pointer text-[#8B7B82] hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'analytics' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                <h2 className="text-sm font-bold">Category Share</h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryChartData.filter((x) => x.value > 0)} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                        {categoryChartData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                <h2 className="text-sm font-bold">Top Customer Cities</h2>
                <div className="mt-4 space-y-3">
                  {topCities.length === 0 ? (
                    <p className="text-sm text-[#66585E]">City insights appear once orders arrive.</p>
                  ) : (
                    topCities.map((row) => (
                      <div key={row.city} className="flex items-center justify-between text-sm">
                        <span>{row.city}</span>
                        <span className="font-mono font-bold text-[#D41B5B]">{row.count} orders</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : tab === 'reviews' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                <p className="text-xs text-[#66585E]">Average Store Rating</p>
                <p className="mt-1 font-mono text-4xl font-bold text-[#2B2B2B]">
                  {metrics.avgRating.toFixed(1)}
                  <Star className="ml-1 inline h-6 w-6 fill-[#F59E0B] text-[#F59E0B]" />
                </p>
                <div className="mt-4 space-y-2">
                  {starDistribution.map((s) => (
                    <div key={s.star} className="flex items-center gap-2 text-xs">
                      <span className="w-6 font-mono">{s.star}★</span>
                      <div className="h-2 flex-1 rounded-full bg-[#F7E8EF]">
                        <div
                          className="h-2 rounded-full bg-[#E91E63]"
                          style={{ width: `${reviews.length ? (s.count / reviews.length) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="w-6 text-right font-mono">{s.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4 lg:col-span-2">
                {reviews.length === 0 ? (
                  <p className="rounded-2xl border border-[#F2DCE6] bg-white p-8 text-sm text-[#66585E]">
                    Customer reviews for your products will appear here.
                  </p>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev.id} className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold">{rev.authorName} · {rev.productTitle}</span>
                        <span className="font-mono text-[#D41B5B]">{rev.rating}/5</span>
                      </div>
                      <p className="mt-2 text-sm text-[#52454B]">{rev.comment}</p>
                      {rev.sellerReply ? (
                        <p className="mt-3 rounded-xl bg-[#FFF0F6] px-3 py-2 text-xs">
                          <strong>Reply: </strong>{rev.sellerReply}
                        </p>
                      ) : (
                        <div className="mt-3 flex gap-2">
                          <input
                            value={replyDrafts[rev.id] || ''}
                            onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))}
                            placeholder="Reply to customer..."
                            className="flex-1 rounded-xl border border-[#E7CED9] px-3 py-1.5 text-xs"
                          />
                          <button
                            onClick={async () => {
                              const r = (replyDrafts[rev.id] || '').trim();
                              if (!r) return;
                              await replyToReview(rev.id, r);
                              setReviews((prev) => prev.map((x) => (x.id === rev.id ? { ...x, sellerReply: r } : x)));
                              onToast('Reply published.');
                            }}
                            className="cursor-pointer rounded-full bg-[#D41B5B] px-4 py-1.5 text-xs font-semibold text-white"
                          >
                            Reply
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : tab === 'notifications' ? (
            <div className="max-w-3xl space-y-3">
              <h1 className="font-display text-2xl font-bold">Alerts & Notifications</h1>
              {notifications.length === 0 ? (
                <p className="rounded-2xl border border-[#F2DCE6] bg-white p-8 text-sm text-[#66585E]">
                  All caught up — no pending alerts.
                </p>
              ) : (
                notifications.map((n, idx) => (
                  <div key={idx} className="rounded-2xl border border-[#F2DCE6] bg-white p-4">
                    <p className="text-sm font-semibold text-[#2B2B2B]">{n.title}</p>
                    <p className="text-xs text-[#66585E]">{n.detail}</p>
                  </div>
                ))
              )}
            </div>
          ) : tab === 'help' ? (
            <div className="max-w-3xl space-y-5 rounded-2xl border border-[#F2DCE6] bg-white p-6">
              <h1 className="font-display text-2xl font-bold">Seller Help, Tutorials &amp; Certificate (421–440)</h1>
              <div className="flex flex-wrap gap-2">
                <a href="tel:+918294903200" className="inline-flex items-center gap-1.5 rounded-full bg-[#6D28D9] px-4 py-2 text-xs font-bold text-white">
                  <Phone className="h-3.5 w-3.5" />
                  Call Admin (+91 8294903200)
                </a>
                <a
                  href="https://wa.me/918294903200?text=Hello%20BV%20Shop%20Admin%2C%20Seller%20support%20needed."
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                >
                  WhatsApp Support
                </a>
              </div>
              <ul className="space-y-2.5 text-sm text-[#52454B]">
                <li>1. Use high-contrast original BV Shop product photography to lift conversions.</li>
                <li>2. Create festive promo codes (<code>GLOW20</code>, <code>FESTIVE15</code>) to boost orders.</li>
                <li>3. Dispatch orders quickly via Delhivery / BlueDart / local riders and print slips from Orders.</li>
                <li>4. Reply to customer reviews within 24 hours to keep your <strong>{hubSettings.sellerTier} Trusted Badge</strong>.</li>
              </ul>
              <div className="rounded-2xl border-2 border-dashed border-[#6D28D9] bg-[#FAF7FF] p-4 text-xs">
                <p className="font-bold text-[#6D28D9]">🏆 VERIFIED SELLER CERTIFICATE</p>
                <p className="mt-1">Awarded to <strong>{displayShop}</strong> ({displayOwner}) — BV SHOP Hub, Parewa, Shikarganj, East Champaran (845418).</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveStore} className="max-w-2xl space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-6">
              <h1 className="font-display text-2xl font-bold">Store Settings, Security &amp; Preferences (401–420)</h1>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input required value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="Store Name" className="rounded-xl border border-[#E7CED9] px-3 py-2.5 text-sm" />
                <input required value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Owner Name" className="rounded-xl border border-[#E7CED9] px-3 py-2.5 text-sm" />
              </div>
              <input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Store tagline" className="w-full rounded-xl border border-[#E7CED9] px-3 py-2.5 text-sm" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <select value={storeCategory} onChange={(e) => setStoreCategory(e.target.value as ProductCategory | 'All Beauty')} className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2.5 text-sm">
                  <option value="All Beauty">All Beauty</option>
                  {PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} placeholder="GSTIN" className="rounded-xl border border-[#E7CED9] px-3 py-2.5 font-mono text-sm" />
                <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="Payout UPI ID" className="rounded-xl border border-[#E7CED9] px-3 py-2.5 text-sm" />
              </div>
              <div className="grid grid-cols-1 gap-2 pt-2 text-xs sm:grid-cols-2">
                {[
                  { key: 'darkMode' as const, label: 'Dark Mode (Seller Panel)' },
                  { key: 'soundAlerts' as const, label: 'New Order Ting Sound' },
                  { key: 'twoFactorEnabled' as const, label: '2-Step Verify (OTP Lock)' },
                  { key: 'autoReplyEnabled' as const, label: 'Chat Auto-Reply ON' },
                ].map((opt) => (
                  <label key={opt.key} className="flex cursor-pointer items-center justify-between rounded-xl border border-[#F2DCE6] bg-[#FAF7FF] px-3 py-2 font-semibold">
                    <span>{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(hubSettings[opt.key])}
                      onChange={(e) => patchHubSettings(opt.key, e.target.checked)}
                      className="accent-[#6D28D9]"
                    />
                  </label>
                ))}
              </div>
              <button type="submit" disabled={savingStore} className="cursor-pointer rounded-full bg-[#D41B5B] px-6 py-2.5 text-sm font-semibold text-white">
                {savingStore ? 'Saving...' : 'Save Seller Profile'}
              </button>
            </form>
          )}
          </div>
        </main>
      </div>

      {/* Add/Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setProductModalOpen(false)}>
          <div className="bv-scroll max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#F2DCE6] pb-3">
              <h2 className="font-display text-xl font-bold">{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
              <button onClick={() => setProductModalOpen(false)} className="cursor-pointer p-1"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSaveProduct} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input required value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="Product title" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-sm" />
                <input required value={pBrand} onChange={(e) => setPBrand(e.target.value)} placeholder="Brand" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <select value={pCategory} onChange={(e) => setPCategory(e.target.value as ProductCategory)} className="rounded-xl border border-[#E7CED9] bg-white px-2.5 py-2 text-sm">
                  {PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input type="number" min={1} required value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="Price ₹" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-sm" />
                <input type="number" min={1} required value={pMrp} onChange={(e) => setPMrp(e.target.value)} placeholder="MRP ₹" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-sm" />
                <input type="number" min={0} required value={pStock} onChange={(e) => setPStock(e.target.value)} placeholder="Stock" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-sm" />
              </div>
              <textarea required minLength={10} rows={3} value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Ingredients, benefits, and usage instructions..." className="w-full rounded-xl border border-[#E7CED9] px-3 py-2 text-sm" />
              <div>
                <p className="text-xs font-semibold text-[#66585E]">Original BV Shop Product Images</p>
                <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {IMAGE_PRESET_OPTIONS.map((opt) => (
                    <button
                      key={opt.url}
                      type="button"
                      onClick={() => setPImage(opt.url)}
                      className={`cursor-pointer overflow-hidden rounded-lg border-2 p-0.5 ${pImage === opt.url ? 'border-[#D41B5B]' : 'border-transparent'}`}
                    >
                      <img src={opt.url} alt={opt.label} className="aspect-square w-full rounded object-cover" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input value={pShade} onChange={(e) => setPShade(e.target.value)} placeholder="Shade / Size" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-sm" />
                <input value={pHighlight} onChange={(e) => setPHighlight(e.target.value)} placeholder="Tag (e.g. New)" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-sm" />
                <select value={pStatus} onChange={(e) => setPStatus(e.target.value as ProductStatus)} className="rounded-xl border border-[#E7CED9] bg-white px-3 py-2 text-sm">
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="paused">Paused</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <input value={pHindi} onChange={(e) => setPHindi(e.target.value)} placeholder="Hindi Name" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
                <input value={pSku} onChange={(e) => setPSku(e.target.value)} placeholder="SKU" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs" />
                <input value={pHsn} onChange={(e) => setPHsn(e.target.value)} placeholder="HSN" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs" />
                <input type="number" value={pGst} onChange={(e) => setPGst(e.target.value)} placeholder="GST %" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <input value={pWeight} onChange={(e) => setPWeight(e.target.value)} placeholder="Weight" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
                <input value={pExpiry} onChange={(e) => setPExpiry(e.target.value)} placeholder="Expiry" className="rounded-xl border border-[#E7CED9] px-3 py-2 text-xs" />
                <input value={pBarcode} onChange={(e) => setPBarcode(e.target.value)} placeholder="Barcode" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs" />
                <input type="number" value={pCost} onChange={(e) => setPCost(e.target.value)} placeholder="Cost ₹" className="rounded-xl border border-[#E7CED9] px-3 py-2 font-mono text-xs" />
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#5A4B51]">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input type="checkbox" checked={pReturnable} onChange={(e) => setPReturnable(e.target.checked)} className="accent-[#6D28D9]" />
                  Returnable
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input type="checkbox" checked={pFragile} onChange={(e) => setPFragile(e.target.checked)} className="accent-[#6D28D9]" />
                  Fragile
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input type="checkbox" checked={pPerishable} onChange={(e) => setPPerishable(e.target.checked)} className="accent-[#6D28D9]" />
                  Perishable
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setProductModalOpen(false)} className="cursor-pointer rounded-full border border-[#E7CED9] px-4 py-2 text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" disabled={savingProduct} className="cursor-pointer rounded-full bg-[#D41B5B] px-5 py-2 text-xs font-semibold text-white">
                  {savingProduct ? 'Saving...' : 'Publish Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Features500Drawer
        open={show500Drawer}
        onClose={() => setShow500Drawer(false)}
        onJumpToFeature={(target) => {
          setTab(target);
          setMobileNavOpen(false);
        }}
      />

      <InvoiceModal order={slipOrder} mode="slip" onClose={() => setSlipOrder(null)} />

      <Missing12Hub
        open={showHub12}
        context="seller"
        products={products}
        orders={orders}
        onClose={() => setShowHub12(false)}
        onUpdateOrderStatus={async (orderId, st) => {
          if (user) {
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
