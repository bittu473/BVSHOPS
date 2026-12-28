import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  Fingerprint,
  Gift,
  Globe,
  Heart,
  HelpCircle,
  Home,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Mic,
  Moon,
  Navigation,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Scale,
  ScanBarcode,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Sun,
  Tag,
  Truck,
  User,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  addToWishlist,
  formatDateShort,
  formatINR,
  loadActiveCoupons,
  loadActiveProducts,
  loadCart,
  loadCustomerOrders,
  loadReviews,
  loadStoreSettings,
  loadWishlist,
  removeCartItem,
  removeFromWishlist,
  savePrivateInfo,
  subscribeCustomerOrders,
  updateOrderStatus,
  upsertCartItem,
} from '../../lib/firestoreService';
import {
  CATEGORY_SHOWCASE,
  DEFAULT_STORE_SETTINGS,
  INITIAL_COUPONS,
  INITIAL_REVIEWS,
  ORIGINAL_ASSETS,
  ORIGINAL_CATALOG_PRODUCTS,
} from '../../lib/originalAssets';
import type {
  CartItem,
  Coupon,
  Order,
  OrderStatus,
  PanelView,
  Product,
  ProductCategory,
  Review,
  StoreSettings,
  WishlistItem,
} from '../../lib/types';
import {
  compressImageFileToDataUrl,
  loadCancelReasons,
  loadReturnRequests,
  saveCancelReason,
  saveReturnRequest,
  type CancelReasonRecord,
  type ReturnRequestRecord,
} from '../../lib/customerExtras';
import {
  addWalletTransaction,
  GROCERY_AND_HOME_ESSENTIALS,
  loadCustomerSettings,
  loadGroceryList,
  loadRecentlyViewedIds,
  loadRewardsState,
  loadSearchHistory,
  loadWalletState,
  pushRecentlyViewed,
  pushSearchHistory,
  saveCustomerSettings,
  saveGroceryList,
  saveReturnPhotos,
  type CustomerRewardsState,
  type CustomerSettingsState,
  type CustomerWalletState,
  type FeatureCategoryGroup,
  type GroceryCheckItem,
  type QuickEssentialItem,
} from '../../lib/customerHub';
import {
  checkPincode,
  getCouponBadgeText,
  getOrderEtaDate,
  getSavedPincode,
  type PincodeCheckResult,
} from '../../lib/pincodeService';
import {
  ADMIN_EXTRAS_EVENT,
  DEFAULT_HERO_BANNERS,
  getLastNotificationReadTs,
  loadHeroBanners,
  loadPushNotifications,
  markAllNotificationsRead,
  type HeroBannerItem,
  type PushNotificationRecord,
} from '../../lib/adminExtras';
import { formatFullAddressLine } from '../../lib/addressBook';
import { InvoiceModal } from '../ui/InvoiceModal';
import { SafeImage } from '../ui/SafeImage';
import { AddressBookManager } from './AddressBookManager';
import { CartDrawer } from './CartDrawer';
import {
  Features400Drawer,
  OfferRewardsHub,
  SettingsAndPersonalHub,
  WalletHubSection,
} from './CustomerHubModules';
import {
  DISCOVER_8_CATEGORIES,
  SUPPORTED_LANGUAGES,
  TOTAL_CUSTOMER_175_COUNT,
  loadCompareIds,
  loadNamedWishlists,
  loadSuperMember,
  saveCompareIds,
  saveNamedWishlists,
  saveOfflineWishlistSnapshot,
  saveSuperMember,
  type NamedWishlist,
  type SuperFeatureJump,
  type SuperMemberState,
} from '../../lib/customerSuperHub';
import {
  BVSuperServicesSection,
  CompareProductsModal,
  Features175Drawer,
  MultipleWishlistsPanel,
  VoiceBarcodePhotoSearchModal,
} from './CustomerSuperHub';
import { CustomerAccountHub } from './CustomerAccountHub';
import { DirectSellerChatModal, type DirectChatTarget } from './DirectSellerChatModal';
import { LiveTrackingModal } from './LiveTrackingModal';
import {
  BITTU_HUB_SYNC_EVENT,
  loadActiveStoreId,
  saveActiveStoreId,
  type ActiveStoreId,
} from '../../lib/bittuAllInOneStore';
import { BittuAllInOneHub } from '../shared/BittuAllInOneHub';
import { Missing12Hub } from '../shared/Missing12Hub';
import { PolicyModal, type PolicyDocKey } from './PolicyModal';
import { ProductModal } from './ProductModal';
import { StoreFooter } from './StoreFooter';
import { SupportChatWidget } from './SupportChatWidget';
import {
  HUB12_SYNC_EVENT,
  loadHub12State,
  type Hub12State,
} from '../../lib/hub12Store';

interface StorePanelProps {
  onSwitchPanel: (panel: PanelView) => void;
  onOpenAuth: (panel?: PanelView) => void;
  onToast: (msg: string) => void;
}

const LOCAL_CART_KEY = 'bv_shop_guest_bag';
const userCartCacheKey = (uid: string) => `bv_shop_bag_${uid}`;

function readCachedCart(key: string): CartItem[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeCachedCart(key: string, items: CartItem[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

const HERO_SLIDES = [
  {
    id: 'cherry',
    image: ORIGINAL_ASSETS.heroVitaminCCherry,
    alt: 'BV Shop Glow Naturally Vitamin C Serum — Cherry Pink Edition',
    title: 'Glow Naturally Vitamin C Serum',
    subtitle: 'Brightening · Even Tone · 30 ml — From ₹499',
    ctaCategory: 'Skin Care' as ProductCategory,
  },
  {
    id: 'rainbow',
    image: ORIGINAL_ASSETS.heroVitaminCGlow,
    alt: 'BV Shop 20% Vitamin C Brightening Serum — Radiant Edition',
    title: '20% Vitamin C Brightening Care',
    subtitle: 'Radiance & Daily Hydration — Up to 38% OFF',
    ctaCategory: 'Skin Care' as ProductCategory,
  },
  {
    id: 'luxury',
    image: ORIGINAL_ASSETS.prodLuxurySkincareSet,
    alt: 'BV Shop Signature Pink Glow Gift Set',
    title: 'Signature Pink Glow Gift Set',
    subtitle: '4-Piece Curated Routine with Rose Quartz Gua Sha',
    ctaCategory: 'Combos' as ProductCategory,
  },
];

const ORDER_STEPS: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];

export function StorePanel({ onSwitchPanel, onOpenAuth, onToast }: StorePanelProps) {
  const { user, profile, privateInfo, isAdmin, refreshPrivateInfo } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'home' | 'shop' | 'categories' | 'offers' | 'wishlist' | 'account' | 'help'>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState(2000);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating' | 'discount' | 'newest'>('featured');
  const [discoverShelf, setDiscoverShelf] = useState<'deals' | 'top' | 'bestsellers' | 'new' | 'trending' | 'recommended'>('bestsellers');
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [selectedColorFilter, setSelectedColorFilter] = useState<string>('All');
  const [searchFocused, setSearchFocused] = useState(false);
  const [biometricLocked, setBiometricLocked] = useState(false);
  const [priceAlertIds, setPriceAlertIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('bv_cust_price_alerts_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => readCachedCart(LOCAL_CART_KEY));
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyDocKey | null>(null);

  // Account & Support state
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');
  const [tickets, setTickets] = useState<{ id: string; subject: string; date: string; status: string }[]>(() => {
    try {
      const saved = localStorage.getItem('bv_support_tickets');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Pincode check, Live Tracking, Cancel Reason & Return / Refund states
  const [pinInput, setPinInput] = useState(() => getSavedPincode());
  const [pinInfo, setPinInfo] = useState<PincodeCheckResult | null>(null);
  const [pinChecking, setPinChecking] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [cancelOrderTarget, setCancelOrderTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('Ordered by mistake');
  const [cancelRecords, setCancelRecords] = useState<Record<string, CancelReasonRecord>>(() =>
    loadCancelReasons()
  );
  const [returnOrderTarget, setReturnOrderTarget] = useState<Order | null>(null);
  const [returnReason, setReturnReason] = useState('Damaged or leaking item');
  const [returnRefundMode, setReturnRefundMode] = useState<'UPI' | 'Original Payment' | 'Exchange'>('UPI');
  const [returnUpiId, setReturnUpiId] = useState('');
  const [returnPhotos, setReturnPhotos] = useState<string[]>([]);
  const [returnRecords, setReturnRecords] = useState<Record<string, ReturnRequestRecord>>(() =>
    loadReturnRequests()
  );

  // Customer-Only 400 Features Hub state (Wallet, Rewards, Settings, Dark Mode, Grocery, Flash Sale)
  const [wallet, setWallet] = useState<CustomerWalletState>(() => loadWalletState());
  const [customerSettings, setCustomerSettings] = useState<CustomerSettingsState>(() => loadCustomerSettings());
  const [rewards, setRewards] = useState<CustomerRewardsState>(() => loadRewardsState());
  const [groceryList, setGroceryList] = useState<GroceryCheckItem[]>(() => loadGroceryList());
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentlyViewedIds());
  const [searchHistory, setSearchHistory] = useState<string[]>(() => loadSearchHistory());
  const [show400Drawer, setShow400Drawer] = useState(false);
  const [accountSubTab, setAccountSubTab] = useState<'orders' | 'wallet' | 'settings'>('orders');
  const [minDiscountPct, setMinDiscountPct] = useState(0);
  const [flashSeconds, setFlashSeconds] = useState(3 * 3600 + 27 * 60 + 45);
  const [listeningVoice, setListeningVoice] = useState(false);
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');

  // BV SHOP 175-Feature Super Customer Hub state
  const [superMember, setSuperMember] = useState<SuperMemberState>(() => loadSuperMember());
  const [namedWishlists, setNamedWishlists] = useState<NamedWishlist[]>(() => loadNamedWishlists());
  const [compareIds, setCompareIds] = useState<string[]>(() => loadCompareIds());
  const [show175Drawer, setShow175Drawer] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [searchToolMode, setSearchToolMode] = useState<'voice' | 'barcode' | 'photo' | null>(null);
  const [directChatTarget, setDirectChatTarget] = useState<DirectChatTarget | null>(null);
  const [showHub12, setShowHub12] = useState(false);
  const [hub12, setHub12] = useState<Hub12State>(() => loadHub12State());
  const [activeStore, setActiveStore] = useState<ActiveStoreId>(() => loadActiveStoreId());

  useEffect(() => {
    const syncHub = () => setHub12(loadHub12State());
    const syncStore = () => setActiveStore(loadActiveStoreId());
    window.addEventListener(HUB12_SYNC_EVENT, syncHub);
    window.addEventListener(BITTU_HUB_SYNC_EVENT, syncStore);
    return () => {
      window.removeEventListener(HUB12_SYNC_EVENT, syncHub);
      window.removeEventListener(BITTU_HUB_SYNC_EVENT, syncStore);
    };
  }, []);

  const switchStore = (id: ActiveStoreId) => {
    setActiveStore(id);
    saveActiveStoreId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    onToast(id === 'bittu_all_in_one' ? 'Opened Store #2: BITTU YADAV ALL IN ONE' : 'Switched back to Store #1: BV SHOP');
  };

  useEffect(() => {
    saveOfflineWishlistSnapshot(
      wishlist.map((w) => ({ id: w.productId, title: w.title, price: w.price, image: w.image }))
    );
  }, [wishlist]);

  const handleUpdateSuperMember = (next: SuperMemberState) => {
    setSuperMember(next);
    saveSuperMember(next);
  };

  const handleUpdateNamedWishlists = (next: NamedWishlist[]) => {
    setNamedWishlists(next);
    saveNamedWishlists(next);
  };

  const handleToggleCompare = (product: Product) => {
    setCompareIds((prev) => {
      let next: string[];
      if (prev.includes(product.id)) {
        next = prev.filter((id) => id !== product.id);
        onToast(`Removed ${product.title} from Compare.`);
      } else if (prev.length >= 3) {
        onToast('You can compare up to 3 products at a time.');
        return prev;
      } else {
        next = [...prev, product.id];
        onToast(`Added ${product.title} to Compare (${next.length}/3).`);
      }
      saveCompareIds(next);
      return next;
    });
  };

  const handleJump175 = (target: SuperFeatureJump, featureId?: number) => {
    const openFeaturedProduct = (note: string) => {
      if (products.length > 0) {
        setSelectedProduct(products[0]);
        onToast(note);
        return;
      }
      setActiveTab('shop');
    };

    if (featureId) {
      // Account / Login (#1–#7)
      if (featureId >= 1 && featureId <= 7) {
        onOpenAuth('store');
        return;
      }
      // Profile, Addresses, Login History, Biometric Lock, Delete, Logout All (#8–#15)
      if (featureId >= 8 && featureId <= 15) {
        if (!user) {
          onOpenAuth('store');
          return;
        }
        setAccountSubTab('settings');
        setActiveTab('account');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      // Offers / Deals (#17–#22)
      if (featureId >= 17 && featureId <= 19) {
        setActiveTab('offers');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      // BV Live Video Shopping / BV Play Game (#29–#30, #165–#167)
      if (featureId === 29 || featureId === 30 || (featureId >= 156 && featureId <= 174)) {
        setActiveTab('home');
        window.setTimeout(() => {
          document.getElementById('bv-super-services-zone')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
        return;
      }
      // Voice / Barcode / Photo Search (#32, #33, #34, #164)
      if (featureId === 32) {
        setSearchToolMode('voice');
        return;
      }
      if (featureId === 33) {
        setSearchToolMode('barcode');
        return;
      }
      if (featureId === 34 || featureId === 164) {
        setSearchToolMode('photo');
        return;
      }
      // Specific Shop Filters & Sort (#37–#43)
      if (featureId === 37) {
        setSortBy('price-asc');
        setActiveTab('shop');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        onToast('Sorted: Price Low to High');
        return;
      }
      if (featureId === 38) {
        setSortBy('price-desc');
        setActiveTab('shop');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        onToast('Sorted: Price High to Low');
        return;
      }
      if (featureId === 39) {
        setMinRating(4);
        setActiveTab('shop');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        onToast('Filtered: Rating 4+ Stars');
        return;
      }
      if (featureId === 40) {
        setMinDiscountPct(50);
        setActiveTab('shop');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        onToast('Filtered: Discount 50%+');
        return;
      }
      if (featureId === 42) {
        handleUpdateSuperMember({ ...superMember, bvAssuredOnly: true });
        setActiveTab('shop');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        onToast('Filtered: BV Assured Products');
        return;
      }
      if (featureId === 43) {
        setSortBy('discount');
        setActiveTab('shop');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      // Product Page features (#44–#63, #65)
      if ((featureId >= 44 && featureId <= 63) || featureId === 65) {
        openFeaturedProduct(`Opened live product view for feature #${featureId}`);
        return;
      }
      // Compare 2–3 Products (#64)
      if (featureId === 64) {
        setShowCompareModal(true);
        return;
      }
      // Cart & Checkout / All Payment Gateways (#66–#69, #74–#95)
      if ((featureId >= 66 && featureId <= 69) || (featureId >= 74 && featureId <= 95)) {
        setCartOpen(true);
        return;
      }
      // Wishlists & Offline Wishlist (#70–#73, #175)
      if ((featureId >= 70 && featureId <= 73) || featureId === 175) {
        setActiveTab('wishlist');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      // Orders / Tracking / Returns / Refunds (#96–#125)
      if (featureId >= 96 && featureId <= 125) {
        if (!user) {
          onOpenAuth('store');
          return;
        }
        setAccountSubTab('orders');
        setActiveTab('account');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      // Rewards / SuperCoins / Plus / VIP / Coupons / Scratch Card (#126–#140)
      if (featureId >= 126 && featureId <= 140) {
        if (!user) {
          setActiveTab('offers');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        setAccountSubTab('wallet');
        setActiveTab('account');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      // Policies (#148–#151)
      if (featureId === 148) {
        setActivePolicy('delivery');
        return;
      }
      if (featureId === 149) {
        setActivePolicy('return');
        return;
      }
      if (featureId === 150) {
        setActivePolicy('privacy');
        return;
      }
      if (featureId === 151) {
        setActivePolicy('terms');
        return;
      }
      // Language / Dark Mode / Notifications / Version (#152–#155)
      if (featureId >= 152 && featureId <= 155) {
        if (!user) {
          setActiveTab('help');
        } else {
          setAccountSubTab('settings');
          setActiveTab('account');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      // Support / Help (#141–#147)
      if (featureId >= 141 && featureId <= 147) {
        setActiveTab('help');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    if (target === 'compare') {
      setShowCompareModal(true);
      return;
    }
    if (target === 'policies') {
      setActivePolicy('privacy');
      return;
    }
    if (target === 'superhub') {
      setActiveTab('home');
      window.setTimeout(() => {
        document.getElementById('bv-super-services-zone')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    if (target === 'cart') {
      setCartOpen(true);
      return;
    }
    if (target === 'auth') {
      onOpenAuth('store');
      return;
    }
    if (target === 'settings' || target === 'wallet') {
      if (!user) {
        onOpenAuth('store');
        return;
      }
      setAccountSubTab(target);
      setActiveTab('account');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if ((target === 'wishlist' || target === 'account') && !user) {
      onOpenAuth('store');
      return;
    }
    if (target === 'account') setAccountSubTab('orders');
    setActiveTab(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      setFlashSeconds((s) => (s > 0 ? s - 1 : 4 * 3600));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-resolve saved pincode (default 847211 Madhubani, Bihar) on mount
  useEffect(() => {
    void checkPincode(getSavedPincode())
      .then((res) => {
        setPinInfo(res);
        setPinInput(res.pincode);
      })
      .catch(() => undefined);
  }, []);

  // Live Admin-managed Hero Banners & Push Notifications
  const [heroBanners, setHeroBanners] = useState<HeroBannerItem[]>(() => {
    const active = loadHeroBanners().filter((b) => b.active);
    return active.length > 0 ? active : DEFAULT_HERO_BANNERS;
  });
  const [pushNotifs, setPushNotifs] = useState<PushNotificationRecord[]>(() => loadPushNotifications());
  const [notifOpen, setNotifOpen] = useState(false);
  const [lastReadTs, setLastReadTs] = useState<number>(() => getLastNotificationReadTs());

  useEffect(() => {
    const syncExtras = () => {
      const active = loadHeroBanners().filter((b) => b.active);
      setHeroBanners(active.length > 0 ? active : DEFAULT_HERO_BANNERS);
      setPushNotifs(loadPushNotifications());
      setLastReadTs(getLastNotificationReadTs());
    };
    window.addEventListener(ADMIN_EXTRAS_EVENT, syncExtras);
    return () => window.removeEventListener(ADMIN_EXTRAS_EVENT, syncExtras);
  }, []);

  const unreadNotifCount = pushNotifs.filter(
    (n) => new Date(n.sentAt).getTime() > lastReadTs
  ).length;

  // Auto rotate hero banner every 6 seconds
  useEffect(() => {
    const count = heroBanners.length || 1;
    const id = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % count);
    }, 6000);
    return () => window.clearInterval(id);
  }, [heroBanners.length]);

  useEffect(() => {
    let active = true;
    async function loadStoreData() {
      setLoadingCatalog(true);
      try {
        const [dbProducts, dbCoupons, dbReviews, dbSettings] = await Promise.all([
          loadActiveProducts().catch(() => []),
          loadActiveCoupons().catch(() => []),
          loadReviews().catch(() => []),
          loadStoreSettings().catch(() => DEFAULT_STORE_SETTINGS),
        ]);
        if (!active) return;

        const catalogMap = new Map<string, Product>();
        for (const p of ORIGINAL_CATALOG_PRODUCTS) {
          catalogMap.set(p.id, { ...p });
        }
        for (const dbp of dbProducts) {
          catalogMap.set(dbp.id, dbp);
        }
        setProducts(Array.from(catalogMap.values()));
        const mergedCoupons =
          dbCoupons.length > 0 ? [...dbCoupons] : INITIAL_COUPONS.map((c) => ({ ...c }));
        for (const requiredCode of ['BVSHOP50', 'BITTU100']) {
          const found = INITIAL_COUPONS.find((c) => c.code.toUpperCase() === requiredCode);
          if (found && !mergedCoupons.some((c) => c.code.toUpperCase() === requiredCode)) {
            mergedCoupons.unshift({ ...found });
          }
        }
        setCoupons(mergedCoupons);
        setReviews(
          dbReviews.length > 0
            ? dbReviews
            : INITIAL_REVIEWS.map((r) => ({ ...r }))
        );
        setSettings(dbSettings);
      } finally {
        if (active) setLoadingCatalog(false);
      }
    }
    void loadStoreData();
    return () => {
      active = false;
    };
  }, []);

  // Persistent cart + guest-to-account merge + live order tracking
  useEffect(() => {
    if (!user) {
      setCartItems(readCachedCart(LOCAL_CART_KEY));
      setWishlist([]);
      setOrders([]);
      return;
    }

    // Instantly hydrate from user cache so refresh never flickers empty
    const cachedUserCart = readCachedCart(userCartCacheKey(user.uid));
    if (cachedUserCart.length > 0) {
      setCartItems(cachedUserCart);
    }

    let active = true;
    async function loadUserData() {
      const guestItems = readCachedCart(LOCAL_CART_KEY);
      const [dbCart, dbWish] = await Promise.all([
        loadCart(user!.uid).catch(() => cachedUserCart),
        loadWishlist(user!.uid).catch(() => []),
      ]);
      if (!active) return;

      // Merge any items added while signed out into the user's synced Firestore bag
      let mergedCart = [...dbCart];
      if (guestItems.length > 0) {
        for (const guestItem of guestItems) {
          const existingIdx = mergedCart.findIndex((i) => i.productId === guestItem.productId);
          if (existingIdx >= 0) {
            const combined: CartItem = {
              ...mergedCart[existingIdx],
              quantity: Math.min(50, mergedCart[existingIdx].quantity + guestItem.quantity),
            };
            mergedCart[existingIdx] = combined;
            void upsertCartItem(user!.uid, combined, false).catch(() => undefined);
          } else {
            mergedCart.push(guestItem);
            void upsertCartItem(user!.uid, guestItem, true).catch(() => undefined);
          }
        }
        localStorage.removeItem(LOCAL_CART_KEY);
      }

      setCartItems(mergedCart);
      writeCachedCart(userCartCacheKey(user!.uid), mergedCart);
      setWishlist(dbWish);
    }
    void loadUserData();

    // Real-time customer order tracking listener
    const unsubOrders = subscribeCustomerOrders(user.uid, (liveOrders) => {
      if (active) setOrders(liveOrders);
    });

    return () => {
      active = false;
      unsubOrders();
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    setPhone(privateInfo?.phone || '');
    setAddress(privateInfo?.address || '');
    setCity(privateInfo?.city || '');
    setPincode(privateInfo?.pincode || '');
  }, [user, privateInfo]);

  const handleTogglePriceAlert = (product: Product) => {
    setPriceAlertIds((prev) => {
      const exists = prev.includes(product.id);
      const next = exists ? prev.filter((id) => id !== product.id) : [...prev, product.id];
      try {
        localStorage.setItem('bv_cust_price_alerts_v1', JSON.stringify(next));
      } catch {
        // ignore quota
      }
      onToast(
        exists
          ? `Price drop alert removed for ${product.title}.`
          : `Price drop alert ON for ${product.title}! We'll highlight drops in Wishlist.`
      );
      return next;
    });
  };

  const availableBrands = useMemo(() => {
    const set = new Set<string>(['BV Shop']);
    products.forEach((p) => {
      if (p.brand && p.brand.trim()) set.add(p.brand.trim());
    });
    return ['All', ...Array.from(set).slice(0, 6)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchBrand = selectedBrand === 'All' || (p.brand || 'BV Shop').toLowerCase() === selectedBrand.toLowerCase();
      const matchColor =
        selectedColorFilter === 'All' ||
        `${p.title} ${p.shadeOrSize || ''} ${p.description}`.toLowerCase().includes(selectedColorFilter.toLowerCase());
      const matchPrice = p.price <= maxPrice;
      const matchRating = (p.rating ?? 4.8) >= minRating;
      const disc = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
      const matchDiscount = disc >= minDiscountPct;
      const matchAssured = !superMember.bvAssuredOnly || (p.rating ?? 4.8) >= 4.2;
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchBrand && matchColor && matchPrice && matchRating && matchDiscount && matchAssured && matchSearch;
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    if (sortBy === 'discount') {
      const d = (p: Product) => (p.mrp > p.price ? ((p.mrp - p.price) / p.mrp) * 100 : 0);
      return [...list].sort((a, b) => d(b) - d(a));
    }
    if (sortBy === 'newest') return [...list].reverse();
    return list;
  }, [products, selectedCategory, selectedBrand, selectedColorFilter, maxPrice, minRating, minDiscountPct, superMember.bvAssuredOnly, searchQuery, sortBy]);

  const discoverShelfProducts = useMemo(() => {
    const base = [...products];
    if (discoverShelf === 'deals') {
      return base.sort((a, b) => ((b.mrp - b.price) / Math.max(1, b.mrp)) - ((a.mrp - a.price) / Math.max(1, a.mrp))).slice(0, 8);
    }
    if (discoverShelf === 'top') {
      return base.filter((p) => p.mrp > p.price).sort((a, b) => (b.mrp - b.price) - (a.mrp - a.price)).slice(0, 8);
    }
    if (discoverShelf === 'new') {
      return [...base].reverse().slice(0, 8);
    }
    if (discoverShelf === 'trending') {
      return base.sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0)).slice(0, 8);
    }
    if (discoverShelf === 'recommended') {
      const preferredCat = products.find((x) => x.id === recentIds[0])?.category || wishlist[0]?.category || 'Skin Care';
      return base.sort((a, b) => (a.category === preferredCat ? -1 : b.category === preferredCat ? 1 : 0)).slice(0, 8);
    }
    return filteredProducts.slice(0, 8);
  }, [products, discoverShelf, filteredProducts, wishlist, recentIds]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products
      .filter((p) => p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.brand || '').toLowerCase().includes(q))
      .slice(0, 5);
  }, [products, searchQuery]);

  const bagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const rewardPoints = orders.filter((o) => o.status !== 'cancelled').length * 120;
  const wishSet = useMemo(() => new Set(wishlist.map((w) => w.productId)), [wishlist]);

  const handleAddToCart = async (product: Product, qty = 1) => {
    const existing = cartItems.find((i) => i.productId === product.id);
    const nextQty = Math.min(50, (existing?.quantity ?? 0) + qty);
    const nextItem: CartItem = {
      productId: product.id,
      title: product.title,
      price: product.price,
      mrp: product.mrp,
      image: product.image,
      sellerId: product.sellerId,
      sellerName: product.sellerName,
      quantity: nextQty,
      shadeOrSize: product.shadeOrSize || '',
    };

    const nextCart = existing
      ? cartItems.map((i) => (i.productId === product.id ? nextItem : i))
      : [...cartItems, nextItem];
    setCartItems(nextCart);
    onToast(`Added ${product.title} to your bag.`);

    if (user) {
      writeCachedCart(userCartCacheKey(user.uid), nextCart);
      await upsertCartItem(user.uid, nextItem, !existing).catch(() => {
        onToast('Saved locally; will sync bag when back online.');
      });
    } else {
      writeCachedCart(LOCAL_CART_KEY, nextCart);
    }
  };

  const handleUpdateQty = async (productId: string, delta: number) => {
    const target = cartItems.find((i) => i.productId === productId);
    if (!target) return;
    const nextQty = target.quantity + delta;
    if (nextQty <= 0) {
      await handleRemoveCartItem(productId);
      return;
    }
    const updated = { ...target, quantity: Math.min(50, nextQty) };
    const nextCart = cartItems.map((i) => (i.productId === productId ? updated : i));
    setCartItems(nextCart);
    if (user) {
      writeCachedCart(userCartCacheKey(user.uid), nextCart);
      await upsertCartItem(user.uid, updated, false).catch(() => undefined);
    } else {
      writeCachedCart(LOCAL_CART_KEY, nextCart);
    }
  };

  const handleRemoveCartItem = async (productId: string) => {
    const nextCart = cartItems.filter((i) => i.productId !== productId);
    setCartItems(nextCart);
    if (user) {
      writeCachedCart(userCartCacheKey(user.uid), nextCart);
      await removeCartItem(user.uid, productId).catch(() => undefined);
    } else {
      writeCachedCart(LOCAL_CART_KEY, nextCart);
    }
  };

  const handleToggleWishlist = async (product: Product) => {
    if (!user) {
      onOpenAuth('store');
      return;
    }
    const isSaved = wishSet.has(product.id);
    if (isSaved) {
      setWishlist((prev) => prev.filter((w) => w.productId !== product.id));
      await removeFromWishlist(user.uid, product.id).catch(() => undefined);
      onToast('Removed from wishlist.');
    } else {
      const item: WishlistItem = {
        productId: product.id,
        title: product.title,
        price: product.price,
        mrp: product.mrp,
        image: product.image,
        category: product.category,
      };
      setWishlist((prev) => [item, ...prev]);
      await addToWishlist(user.uid, product).catch(() => undefined);
      onToast('Saved to wishlist.');
    }
  };

  const handleSavePrivateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      await savePrivateInfo(user.uid, {
        email: user.email || '',
        phone,
        address,
        city,
        pincode,
      });
      await refreshPrivateInfo();
      onToast('Shipping details saved securely.');
    } catch {
      onToast('Could not save address details.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCheckStorePincode = async (overridePin?: string) => {
    const targetPin = overridePin ?? pinInput;
    setPinChecking(true);
    try {
      const res = await checkPincode(targetPin);
      setPinInfo(res);
      setPinInput(res.pincode);
      onToast(
        lang === 'hi'
          ? `${res.city} (${res.pincode}) पर डिलीवरी ${res.estimatedDate} तक उपलब्ध!`
          : `Delivering to ${res.city} (${res.pincode}) by ${res.estimatedDate}`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Enter a valid 6-digit pincode (e.g. 847211).');
    } finally {
      setPinChecking(false);
    }
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancelOrderTarget) return;
    const orderId = cancelOrderTarget.id;
    try {
      await updateOrderStatus(orderId, 'cancelled');
      const rec: CancelReasonRecord = {
        orderId,
        reason: cancelReason,
        cancelledAt: new Date().toISOString(),
      };
      saveCancelReason(rec);
      setCancelRecords((prev) => ({ ...prev, [orderId]: rec }));
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)));
      setCancelOrderTarget(null);
      onToast(lang === 'hi' ? 'ऑर्डर सफलतापूर्वक रद्द किया गया।' : 'Order cancelled with reason saved.');
    } catch {
      onToast(
        lang === 'hi'
          ? 'केवल Pending ऑर्डर ही रद्द किए जा सकते हैं।'
          : 'Only pending orders can be cancelled.'
      );
      setCancelOrderTarget(null);
    }
  };

  const handleConfirmReturnOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnOrderTarget) return;
    if (returnRefundMode === 'UPI' && !returnUpiId.includes('@')) {
      onToast(lang === 'hi' ? 'कृपया सही UPI ID दर्ज करें (जैसे name@upi)' : 'Please enter a valid UPI ID (e.g. name@upi).');
      return;
    }
    const modeLabel = returnRefundMode === 'Exchange' ? 'Original Payment' : returnRefundMode;
    const rec: ReturnRequestRecord = {
      orderId: returnOrderTarget.id,
      orderNumber: returnOrderTarget.orderNumber,
      reason: returnRefundMode === 'Exchange' ? `${returnReason} (Exchange Requested)` : returnReason,
      refundMode: modeLabel,
      upiId: returnRefundMode === 'UPI' ? returnUpiId.trim() : undefined,
      status: 'Pickup Scheduled',
      requestedAt: new Date().toISOString(),
    };
    saveReturnRequest(rec);
    if (returnPhotos.length > 0) {
      saveReturnPhotos(returnOrderTarget.id, returnPhotos);
    }
    setReturnRecords((prev) => ({ ...prev, [returnOrderTarget.id]: rec }));
    setReturnOrderTarget(null);
    setReturnUpiId('');
    setReturnPhotos([]);
    onToast(
      lang === 'hi'
        ? `ऑर्डर #${rec.orderNumber} के लिए ${returnRefundMode === 'Exchange' ? 'एक्सचेंज' : 'रिटर्न पिकअप'} शेड्यूल हो गया!`
        : `${returnRefundMode === 'Exchange' ? 'Exchange' : 'Return pickup'} scheduled for #${rec.orderNumber}!`
    );
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    setRecentIds(pushRecentlyViewed(product.id));
  };

  const handleAddEssentialToBag = async (item: QuickEssentialItem) => {
    const existing = cartItems.find((i) => i.productId === item.id);
    const nextQty = Math.min(50, (existing?.quantity ?? 0) + 1);
    const nextItem: CartItem = {
      productId: item.id,
      title: item.title,
      price: item.price,
      mrp: item.mrp,
      image: item.image || ORIGINAL_ASSETS.iconPink,
      sellerId: 'bv-official',
      sellerName: 'BV Shop Parewa Hub',
      quantity: nextQty,
      shadeOrSize: item.unitLabel,
    };
    const nextCart = existing
      ? cartItems.map((i) => (i.productId === item.id ? nextItem : i))
      : [...cartItems, nextItem];
    setCartItems(nextCart);
    onToast(`Added ${item.title} (${item.unitLabel}) to your bag!`);
    if (user) {
      writeCachedCart(userCartCacheKey(user.uid), nextCart);
      await upsertCartItem(user.uid, nextItem, !existing).catch(() => undefined);
    } else {
      writeCachedCart(LOCAL_CART_KEY, nextCart);
    }
  };

  const handleVoiceSearch = () => {
    const SR = (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!SR) {
      onToast('Voice search not supported in this browser — try typing or quick chips.');
      return;
    }
    try {
      const recog = new SR();
      recog.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
      setListeningVoice(true);
      recog.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setSearchQuery(transcript);
          setSearchHistory(pushSearchHistory(transcript));
          setActiveTab('shop');
          onToast(`Searching for "${transcript}"`);
        }
      };
      recog.onerror = () => {
        onToast('Could not capture voice — please check mic permission.');
      };
      recog.onend = () => setListeningVoice(false);
      recog.start();
    } catch {
      setListeningVoice(false);
    }
  };

  const handleJumpToFeature = (target: FeatureCategoryGroup['actionTab']) => {
    if (target === 'auth') {
      onOpenAuth('store');
      return;
    }
    if (target === 'cart') {
      setCartOpen(true);
      return;
    }
    if (target === 'settings' || target === 'wallet') {
      if (!user) {
        onOpenAuth('store');
        return;
      }
      setAccountSubTab(target);
      setActiveTab('account');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if ((target === 'wishlist' || target === 'account') && !user) {
      onOpenAuth('store');
      return;
    }
    if (target === 'account') setAccountSubTab('orders');
    setActiveTab(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReorder = async (order: Order) => {
    let added = 0;
    for (const it of order.items || []) {
      const matched = products.find((p) => p.id === it.productId);
      if (matched) {
        await handleAddToCart(matched, it.quantity || 1);
        added++;
      }
    }
    setCartOpen(true);
    onToast(added > 0 ? `Added ${added} item(s) back to your bag!` : 'Opened your bag.');
  };

  const flashH = String(Math.floor(flashSeconds / 3600)).padStart(2, '0');
  const flashM = String(Math.floor((flashSeconds % 3600) / 60)).padStart(2, '0');
  const flashS = String(flashSeconds % 60).padStart(2, '0');
  const recentlyViewedProducts = recentIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMsg.trim()) return;
    const next = [
      {
        id: `TKT-${String(Date.now()).slice(-5)}`,
        subject: ticketSubject.trim(),
        date: new Date().toLocaleDateString('en-IN'),
        status: 'Open',
      },
      ...tickets,
    ];
    setTickets(next);
    localStorage.setItem('bv_support_tickets', JSON.stringify(next));
    setTicketSubject('');
    setTicketMsg('');
    onToast('Support ticket submitted! Our team will respond shortly.');
  };

  const renderProductCard = (product: Product) => {
    const discountPct =
      product.mrp > product.price
        ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
        : 0;
    const wishlisted = wishSet.has(product.id);
    return (
      <article
        key={product.id}
        className="group flex flex-col overflow-hidden rounded-2xl border border-[#F2DCE6] bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
      >
        <div
          className="relative cursor-pointer overflow-hidden bg-gradient-to-b from-[#FFF5F9] to-white"
          onClick={() => handleOpenProduct(product)}
        >
          <SafeImage
            src={hub12.customImages[product.id] || product.image}
            alt={product.title}
            fallbackLabel={product.title}
            className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {hub12.clearanceIds.includes(product.id) ? (
            <span className="absolute left-3 top-3 rounded-full bg-gradient-to-r from-rose-600 to-orange-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
              50% Clearance
            </span>
          ) : product.highlight ? (
            <span className="absolute left-3 top-3 rounded-full bg-gradient-to-r from-[#D41B5B] to-[#FF4D8D] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              {product.highlight}
            </span>
          ) : null}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void handleToggleWishlist(product);
            }}
            aria-label="Save to wishlist"
            className="absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#66585E] shadow-sm transition-colors hover:text-[#D41B5B]"
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-[#D41B5B] text-[#D41B5B]' : ''}`} />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-[#9A7A87]">
            {product.category}
            {product.shadeOrSize ? ` · ${product.shadeOrSize}` : ''}
          </p>
          <button
            type="button"
            onClick={() => handleOpenProduct(product)}
            className="mt-1 line-clamp-1 cursor-pointer text-left text-sm font-semibold text-[#2B2B2B] hover:text-[#D41B5B] sm:text-[15px]"
          >
            {product.title}
          </button>
          <div className="mt-1.5 flex items-center gap-1 text-xs tabular-nums">
            <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            <span className="font-semibold text-[#2B2B2B]">{(product.rating ?? 4.8).toFixed(1)}</span>
            <span className="text-[#8B7B82]">
              ({(product.reviewCount ?? 0).toLocaleString('en-IN')})
            </span>
          </div>

          <div className="mt-auto flex items-end justify-between gap-2 pt-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-base font-bold text-[#2B2B2B] tabular-nums">
                  {formatINR(product.price)}
                </span>
                {product.mrp > product.price && (
                  <span className="font-mono text-xs text-[#9C8B92] line-through tabular-nums">
                    {formatINR(product.mrp)}
                  </span>
                )}
              </div>
              {discountPct > 0 && (
                <p className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                  {discountPct}% OFF
                </p>
              )}
              {pinInfo && (
                <p className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-[#6E5C63]">
                  <Truck className="h-3 w-3 shrink-0 text-[#D41B5B]" />
                  <span>
                    {t('deliveryBy')} {pinInfo.estimatedDate}
                  </span>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleAddToCart(product, 1)}
              aria-label={`Add ${product.title} to bag`}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#FF4D8D] to-[#D41B5B] text-white shadow-md transition-transform hover:scale-105"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div
      className={`min-h-screen pb-20 transition-colors md:pb-0 ${
        customerSettings.darkMode
          ? 'bg-[#17121A] text-[#F7EFF4] [&_main_.bg-white]:bg-[#231B29] [&_main_.bg-white]:border-[#3D2E49] [&_main_.text-\\[\\#2B2B2B\\]]:text-[#F9F2F6] [&_main_.text-\\[\\#5E4F55\\]]:text-[#D8C7D6] [&_main_.text-\\[\\#66585E\\]]:text-[#C9B6C7]'
          : 'bg-[#FFF7FA] text-[#2B2B2B]'
      }`}
    >
      {/* Top Cherry-Pink Free Shipping Banner (EXACT match to WA8224!) */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#C81D52] via-[#E91E63] to-[#FF5C9E] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20">
              <Truck className="h-4 w-4" />
            </span>
            <p className="truncate text-xs font-medium sm:text-sm">
              <span className="font-bold">FREE SHIPPING</span> ·{' '}
              {settings.announcementText || `On all orders above ${formatINR(settings.freeShippingThreshold)}`}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setShow175Drawer(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#D41B5B] shadow-xs hover:bg-[#FFF0F6] sm:px-3 sm:text-[11px]"
            >
              <Sparkles className="h-3 w-3" />
              175 Features
            </button>
            <button
              type="button"
              onClick={() => setShowHub12(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2.5 py-1 text-[10px] font-extrabold text-[#1A1215] shadow-xs hover:opacity-95 sm:px-3 sm:text-[11px]"
            >
              12 Hub
            </button>
            <button
              type="button"
              onClick={() => onSwitchPanel('seller')}
              className="hidden cursor-pointer rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/30 sm:inline-flex"
            >
              Seller (500)
            </button>
            <button
              type="button"
              onClick={() => onSwitchPanel('admin')}
              className="hidden cursor-pointer rounded-full bg-[#17121A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#2E2235] sm:inline-flex"
            >
              Admin (800)
            </button>
          </div>
        </div>
      </div>

      {/* Main Branded Header (with ORIGINAL BV Shop Logo + Live Search + Wishlist + Bag + Account) */}
      <header className="sticky top-0 z-30 border-b border-[#F2DCE6] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {/* Original BV Shop Logo */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex shrink-0 cursor-pointer items-center gap-2.5"
          >
            <img
              src={ORIGINAL_ASSETS.iconPink}
              alt="BV Shop"
              className="h-10 w-10 rounded-xl object-cover shadow-xs"
            />
            <div className="hidden text-left sm:block">
              <span className="block font-display text-xl font-bold leading-none text-[#D41B5B]">
                BV Shop
              </span>
              <span className="block text-[9px] font-semibold tracking-[0.2em] text-[#6E5C63]">
                BEAUTY · CARE · GLOW
              </span>
            </div>
          </button>

          {/* Search Bar with Voice, Photo & Barcode Search (Features 41-44) */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D41B5B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab === 'home' && e.target.value.trim()) setActiveTab('shop');
              }}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  setSearchHistory(pushSearchHistory(searchQuery));
                  setSearchFocused(false);
                  setActiveTab('shop');
                }
              }}
              placeholder={t('searchPlaceholder')}
              className="w-full rounded-full border border-[#F0D5E1] bg-[#FFF8FB] py-2.5 pl-10 pr-24 text-sm text-[#2B2B2B] outline-none transition-colors focus:border-[#D41B5B] focus:bg-white"
            />
            {searchFocused && (searchSuggestions.length > 0 || searchHistory.length > 0) && (
              <div className="absolute left-0 right-0 top-12 z-40 rounded-2xl border border-[#F2DCE6] bg-white p-2.5 shadow-xl">
                {searchHistory.length > 0 && !searchQuery.trim() && (
                  <div className="mb-2 border-b border-[#F7E8EF] pb-2">
                    <p className="mb-1 px-1 text-[10px] font-bold uppercase text-[#6E5C63]">Recent Searches</p>
                    <div className="flex flex-wrap gap-1">
                      {searchHistory.slice(0, 5).map((term) => (
                        <button
                          key={term}
                          type="button"
                          onMouseDown={() => {
                            setSearchQuery(term);
                            setActiveTab('shop');
                            setSearchFocused(false);
                          }}
                          className="cursor-pointer rounded-full bg-[#FFF0F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#D41B5B]"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <p className="mb-1 px-1 text-[10px] font-bold uppercase text-[#6E5C63]">Suggestions</p>
                <div className="space-y-1">
                  {searchSuggestions.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={() => {
                        setSelectedProduct(p);
                        setSearchFocused(false);
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left text-xs hover:bg-[#FFF0F6]"
                    >
                      <span className="truncate font-semibold text-[#2B2B2B]">{p.title}</span>
                      <span className="shrink-0 font-mono text-[11px] font-bold text-[#D41B5B]">{formatINR(p.price)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
              <button
                type="button"
                onClick={handleVoiceSearch}
                title="Voice Search"
                aria-label="Voice Search"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors ${
                  listeningVoice ? 'animate-pulse bg-[#D41B5B] text-white' : 'text-[#D41B5B] hover:bg-[#FFF0F6]'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
              </button>
              <label
                title="Photo Search"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#D41B5B] hover:bg-[#FFF0F6]"
              >
                <Camera className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const name = e.target.files?.[0]?.name?.replace(/\.[^/.]+$/, '') || 'Serum';
                    const cleaned = name.replace(/[-_]/g, ' ').slice(0, 18);
                    setSearchQuery(cleaned.toLowerCase().includes('lip') ? 'Lipstick' : 'Serum');
                    setActiveTab('shop');
                    onToast('Photo matched similar BV Shop beauty products!');
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => setBarcodeOpen((v) => !v)}
                title="Barcode Search"
                aria-label="Barcode Search"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#D41B5B] hover:bg-[#FFF0F6]"
              >
                <ScanBarcode className="h-3.5 w-3.5" />
              </button>
            </div>
            {barcodeOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = barcodeInput.trim();
                  if (!q) return;
                  setSearchQuery(q.startsWith('890') ? 'Vitamin C' : q);
                  setSearchHistory(pushSearchHistory(q));
                  setBarcodeOpen(false);
                  setBarcodeInput('');
                  setActiveTab('shop');
                  onToast(`Barcode ${q} scanned!`);
                }}
                className="absolute right-0 top-12 z-40 flex w-64 gap-1.5 rounded-xl border border-[#F2DCE6] bg-white p-2 shadow-xl"
              >
                <input
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Enter barcode (e.g. 890123)"
                  className="flex-1 rounded-lg border border-[#E7CED9] px-2.5 py-1.5 font-mono text-xs text-[#2B2B2B] outline-none"
                />
                <button type="submit" className="cursor-pointer rounded-lg bg-[#D41B5B] px-3 py-1.5 text-xs font-bold text-white">
                  Go
                </button>
              </form>
            )}
          </div>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Customer Dark Mode Quick Toggle (Feature 222) */}
            <button
              type="button"
              onClick={() => {
                const next = { ...customerSettings, darkMode: !customerSettings.darkMode };
                setCustomerSettings(next);
                saveCustomerSettings(next);
              }}
              title="Toggle Customer Dark Mode"
              aria-label="Toggle Dark Mode"
              className="hidden h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#F0D5E1] bg-[#FFF8FB] text-[#D41B5B] hover:bg-[#FFF0F6] sm:flex"
            >
              {customerSettings.darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {/* Hindi / English Toggle */}
            <button
              type="button"
              onClick={toggleLang}
              title="Switch Language (Hindi / English)"
              className="flex h-10 cursor-pointer items-center gap-1 rounded-full border border-[#F0D5E1] bg-[#FFF8FB] px-3 text-xs font-bold text-[#D41B5B] hover:border-[#D41B5B] hover:bg-[#FFF0F6]"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{lang === 'en' ? 'हिंदी' : 'EN'}</span>
            </button>

            {/* Live Push Notification Bell (Admin broadcasts) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  if (next) {
                    markAllNotificationsRead();
                    setLastReadTs(Date.now());
                  }
                }}
                title="Notifications"
                aria-label="Notifications"
                className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#FFF0F6] text-[#D41B5B] hover:bg-[#FFD6E8]"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 font-mono text-[10px] font-bold text-white">
                    {unreadNotifCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div
                  className="absolute right-0 top-12 z-40 w-72 rounded-2xl border border-[#F2DCE6] bg-white p-3 shadow-2xl sm:w-80"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-[#F7E8EF] pb-2">
                    <p className="text-xs font-bold text-[#2B2B2B]">BV Shop Alerts</p>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="cursor-pointer text-[11px] font-semibold text-[#D41B5B]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="bv-scroll mt-2 max-h-60 space-y-2 overflow-y-auto">
                    {pushNotifs.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#6E5C63]">No notifications yet.</p>
                    ) : (
                      pushNotifs.map((n) => (
                        <div key={n.id} className="rounded-xl bg-[#FFFAFC] p-2.5 text-xs">
                          <p className="font-bold text-[#2B2B2B]">{n.title}</p>
                          <p className="mt-0.5 text-[#5E4F55]">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCompareModal(true)}
                title="Compare Products"
                className="flex h-10 cursor-pointer items-center gap-1 rounded-full border border-[#E2CCD5] bg-white px-3 text-xs font-bold text-[#7C3AED] hover:bg-[#F5F3FF]"
              >
                <Scale className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Compare</span>
                <span className="font-mono">({compareIds.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('offers')}
              title="Coupons & Offers"
              className="hidden h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#FFF0F6] text-[#D41B5B] hover:bg-[#FFD6E8] md:flex"
            >
              <Tag className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => (user ? setActiveTab('wishlist') : onOpenAuth('store'))}
              title="Wishlist"
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#FFF0F6] text-[#D41B5B] hover:bg-[#FFD6E8]"
            >
              <Heart className="h-4 w-4" />
              {wishlist.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#D41B5B] font-mono text-[10px] font-bold text-white">
                  {wishlist.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              title="Shopping Bag"
              className="relative flex h-10 cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#D41B5B] to-[#FF4D8D] px-3.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden tabular-nums sm:inline">
                {t('bag')} ({bagCount})
              </span>
              <span className="font-mono sm:hidden">{bagCount}</span>
            </button>
            <button
              type="button"
              onClick={() => (user ? setActiveTab('account') : onOpenAuth('store'))}
              className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#F0D5E1] bg-white px-3.5 text-xs font-semibold text-[#2B2B2B] hover:border-[#D41B5B] sm:flex"
            >
              <User className="h-3.5 w-3.5 text-[#D41B5B]" />
              {user ? profile?.displayName?.split(' ')[0] || t('account') : t('signIn')}
            </button>
          </div>
        </div>

        {/* Always-Visible Mobile Quick Bar (175 Features, Super App, Search Tools, Seller, Admin) */}
        <div className="flex items-center gap-2 overflow-x-auto border-t border-[#F7E8EF] bg-[#FFFCFD] px-3 py-2 text-[11px] font-bold md:hidden">
          <button
            type="button"
            onClick={() => setShow175Drawer(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-3 py-1.5 text-white shadow-xs"
          >
            <Sparkles className="h-3 w-3" />
            All {TOTAL_CUSTOMER_175_COUNT} Features (1–175)
          </button>
          <button
            type="button"
            onClick={() => handleJump175('superhub')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#FFF0F6] px-3 py-1.5 text-[#D41B5B]"
          >
            BV Super App
          </button>
          <button
            type="button"
            onClick={() => setSearchToolMode('voice')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#F0D5E1] bg-white px-2.5 py-1.5 text-[#2B2B2B]"
          >
            <Mic className="h-3 w-3 text-[#D41B5B]" /> Voice
          </button>
          <button
            type="button"
            onClick={() => setSearchToolMode('barcode')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#F0D5E1] bg-white px-2.5 py-1.5 text-[#2B2B2B]"
          >
            <ScanBarcode className="h-3 w-3 text-purple-600" /> Barcode
          </button>
          <button
            type="button"
            onClick={() => setSearchToolMode('photo')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#F0D5E1] bg-white px-2.5 py-1.5 text-[#2B2B2B]"
          >
            <Camera className="h-3 w-3 text-blue-600" /> Photo
          </button>
          <button
            type="button"
            onClick={() => setShowCompareModal(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#F0D5E1] bg-white px-2.5 py-1.5 text-[#7C3AED]"
          >
            <Scale className="h-3 w-3" /> Compare ({compareIds.length})
          </button>
          <button
            type="button"
            onClick={() => setShow400Drawer(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-[#D41B5B] to-[#7C3AED] px-3 py-1.5 text-white"
          >
            400 Features
          </button>
          <button
            type="button"
            onClick={() => onSwitchPanel('seller')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1.5 text-emerald-700"
          >
            Seller
          </button>
          <button
            type="button"
            onClick={() => onSwitchPanel('admin')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1.5 text-indigo-700"
          >
            Admin
          </button>
        </div>

        {/* Clean Desktop Sub-Navigation Bar */}
        <div className="hidden border-t border-[#F7E8EF] bg-[#FFFCFD] md:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-6 py-2 text-xs font-semibold text-[#5E4F55]">
              {(
                [
                  { id: 'home', label: t('home') },
                  { id: 'shop', label: t('shopAll') },
                  { id: 'categories', label: t('categories') },
                  { id: 'offers', label: t('offersCoupons') },
                  { id: 'wishlist', label: t('wishlist') },
                  { id: 'account', label: t('ordersAccount') },
                  { id: 'help', label: t('helpCenter') },
                ] as const
              ).map((nav) => (
                <button
                  key={nav.id}
                  onClick={() => {
                    if ((nav.id === 'wishlist' || nav.id === 'account') && !user) {
                      onOpenAuth('store');
                      return;
                    }
                    setActiveTab(nav.id);
                  }}
                  className={`cursor-pointer whitespace-nowrap pb-1 transition-colors hover:text-[#D41B5B] ${
                    activeTab === nav.id
                      ? 'border-b-2 border-[#D41B5B] text-[#D41B5B]'
                      : 'border-b-2 border-transparent'
                  }`}
                >
                  {nav.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-2.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setShow175Drawer(true)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-3 py-1 text-white shadow-xs hover:opacity-95"
              >
                <Sparkles className="h-3 w-3" />
                {TOTAL_CUSTOMER_175_COUNT} Features (1–175)
              </button>
              <button
                type="button"
                onClick={() => setShow400Drawer(true)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-[#D41B5B] to-[#7C3AED] px-3 py-1 text-white shadow-xs hover:opacity-95"
              >
                <Sparkles className="h-3 w-3" />
                400 Features (20×20)
              </button>
              <button
                onClick={() => onSwitchPanel('seller')}
                className="inline-flex cursor-pointer items-center gap-1 text-[#0D7A5F] hover:underline"
              >
                <Store className="h-3.5 w-3.5" />
                {t('sellerPanel')}
              </button>
              <button
                onClick={() => onSwitchPanel('admin')}
                className="inline-flex cursor-pointer items-center gap-1 text-[#2E3A87] hover:underline"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {t('adminPanel')}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Global Pincode Check & Estimated Delivery Bar (Default 847211 Madhubani, Bihar) */}
      <div className="border-b border-[#F2DCE6] bg-[#FFF2F7]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 text-[#4E3E44]">
            <span className="inline-flex items-center gap-1 font-bold text-[#D41B5B]">
              <MapPin className="h-3.5 w-3.5" />
              {t('deliveryTo')}:
            </span>
            {pinInfo ? (
              <span>
                <strong className="font-mono text-[#2B2B2B]">{pinInfo.pincode}</strong> ({pinInfo.city},{' '}
                {pinInfo.state}) ·{' '}
                <span className="font-semibold text-emerald-700">
                  {t('deliveryBy')} {pinInfo.estimatedDate}
                </span>
                {pinInfo.codAvailable ? ` · ${t('codAvailable')}` : ''}
              </span>
            ) : (
              <span>{lang === 'hi' ? '6 अंकों का पिनकोड चेक करें (जैसे 847211)' : 'Check delivery date for your pincode'}</span>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleCheckStorePincode();
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="847211"
              aria-label="Enter delivery pincode"
              className="w-24 rounded-full border border-[#E7CED9] bg-white px-3 py-1 font-mono text-xs font-semibold tracking-wider outline-none focus:border-[#D41B5B]"
            />
            <button
              type="submit"
              disabled={pinChecking}
              className="cursor-pointer rounded-full bg-[#2B2B2B] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#D41B5B] disabled:opacity-60"
            >
              {pinChecking ? '...' : t('check')}
            </button>
          </form>
        </div>
      </div>

      {/* Unified Same-Domain Dual Store Switcher (1. BV SHOP | 2. BITTU YADAV ALL IN ONE) */}
      <div className="border-b-2 border-[#141932] bg-[#FFF8FB]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => switchStore('bvshop')}
              className={`cursor-pointer rounded-xl border-2 px-3.5 py-1.5 text-[11px] font-black transition ${
                activeStore === 'bvshop'
                  ? 'border-[#141932] bg-[#D41B5B] text-white'
                  : 'border-slate-300 bg-white text-[#141932] hover:border-[#141932]'
              }`}
            >
              1. BV SHOP (Beauty)
            </button>
            <button
              type="button"
              onClick={() => switchStore('bittu_all_in_one')}
              className={`cursor-pointer rounded-xl border-2 px-3.5 py-1.5 text-[11px] font-black transition ${
                activeStore === 'bittu_all_in_one'
                  ? 'border-[#141932] bg-gradient-to-r from-[#FFEB3B] via-[#FF9800] to-[#E91E63] text-[#141932]'
                  : 'border-[#141932] bg-amber-100 text-[#141932] hover:bg-amber-200'
              }`}
            >
              2. BITTU YADAV ALL IN ONE
            </button>
          </div>
          <span className="hidden text-[10px] font-extrabold text-emerald-700 sm:inline">
            ● Same Domain Unified Hub (No 404)
          </span>
        </div>
      </div>

      {activeStore === 'bittu_all_in_one' && (
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <BittuAllInOneHub
            mode="customer"
            onSwitchToBvShop={() => switchStore('bvshop')}
            onOpen12Hub={() => setShowHub12(true)}
            onToast={onToast}
          />
        </main>
      )}

      {/* ==================== TAB VIEWS ==================== */}
      <div className={activeStore === 'bittu_all_in_one' ? 'hidden' : ''}>
      {activeTab === 'home' && (
        <main className="mx-auto max-w-7xl space-y-10 px-4 py-6 sm:px-6 lg:px-8">
          {/* 1. Original BV Shop Hero Banner Carousel */}
          <section className="relative overflow-hidden rounded-3xl border border-[#F2DCE6] bg-white shadow-md">
            <div className="relative aspect-[16/8.2] min-h-[260px] max-h-[480px] w-full overflow-hidden sm:aspect-[16/6.6]">
              {heroBanners.map((slide, idx) => (
                <div
                  key={slide.id}
                  className={`absolute inset-0 transition-opacity duration-700 ${
                    idx === heroIndex % heroBanners.length ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                >
                  <SafeImage
                    src={slide.image}
                    alt={slide.title}
                    fallbackLabel={slide.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4 text-white sm:bottom-8 sm:left-8">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FFD6E8]">
                        BV Shop Featured Edit
                      </p>
                      <h1 className="mt-1 font-display text-2xl font-bold sm:text-4xl">
                        {slide.title}
                      </h1>
                      <p className="mt-1 text-xs text-white/90 sm:text-sm">{slide.subtitle}</p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedCategory(slide.ctaCategory);
                        setActiveTab('shop');
                      }}
                      className="cursor-pointer rounded-full bg-gradient-to-r from-[#D41B5B] to-[#FF4D8D] px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105"
                    >
                      Shop Now →
                    </button>
                  </div>
                </div>
              ))}

              <button
                onClick={() => setHeroIndex((i) => (i - 1 + heroBanners.length) % heroBanners.length)}
                className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/80 text-[#2B2B2B] shadow hover:bg-white"
                aria-label="Previous banner"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => setHeroIndex((i) => (i + 1) % heroBanners.length)}
                className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/80 text-[#2B2B2B] shadow hover:bg-white"
                aria-label="Next banner"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
                {heroBanners.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() => setHeroIndex(i)}
                    aria-label={`Slide ${i + 1}`}
                    className={`h-2 cursor-pointer rounded-full transition-all ${
                      i === heroIndex % heroBanners.length ? 'w-7 bg-[#FF5C9E]' : 'w-2 bg-white/70'
                    }`}
                  />
                ))}
              </div>
            </div>
          </section>

          {/* 1b. Prominent BV SHOP 175-Features Launch Card (Visible Above the Fold on Mobile & Desktop) */}
          <section className="rounded-3xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#D41B5B] p-4 text-white shadow-md sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200">
                  BV SHOP · 11 Sections · Live
                </p>
                <h2 className="mt-0.5 font-display text-xl font-bold sm:text-2xl">
                  All {TOTAL_CUSTOMER_175_COUNT} Customer Features (1–175)
                </h2>
                <p className="mt-0.5 text-[11px] text-white/90">
                  Minutes 10–15m · Health+ · Travel · Live · Play · Voice/Barcode/Photo · Compare · EMI · Price Graph · SuperCoins · Pay Later
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShow175Drawer(true)}
                className="cursor-pointer rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#7C3AED] shadow-sm transition-transform hover:scale-105"
              >
                Open 1–175 Checklist →
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => handleJump175('superhub')}
                className="cursor-pointer rounded-full bg-white/20 px-3 py-1 hover:bg-white/30"
              >
                ⚡ BV Minutes &amp; Super App
              </button>
              <button
                type="button"
                onClick={() => setSearchToolMode('voice')}
                className="cursor-pointer rounded-full bg-white/20 px-3 py-1 hover:bg-white/30"
              >
                🎙 Voice
              </button>
              <button
                type="button"
                onClick={() => setSearchToolMode('barcode')}
                className="cursor-pointer rounded-full bg-white/20 px-3 py-1 hover:bg-white/30"
              >
                ▥ Barcode
              </button>
              <button
                type="button"
                onClick={() => setSearchToolMode('photo')}
                className="cursor-pointer rounded-full bg-white/20 px-3 py-1 hover:bg-white/30"
              >
                📷 Photo
              </button>
              <button
                type="button"
                onClick={() => setShowCompareModal(true)}
                className="cursor-pointer rounded-full bg-white/20 px-3 py-1 hover:bg-white/30"
              >
                ⚖ Compare ({compareIds.length})
              </button>
              <button
                type="button"
                onClick={() => handleJump175('wishlist')}
                className="cursor-pointer rounded-full bg-white/20 px-3 py-1 hover:bg-white/30"
              >
                ♥ Multi-Wishlist
              </button>
              <button
                type="button"
                onClick={() => handleJump175('help')}
                className="cursor-pointer rounded-full bg-white/20 px-3 py-1 hover:bg-white/30"
              >
                🌐 10+ Languages
              </button>
            </div>
          </section>

          {/* 2. Shop by Category Circular Row (exact match to WA8224/WA0056!) */}
          <section>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#2B2B2B]">Shop by Category</h2>
              <button
                onClick={() => setActiveTab('categories')}
                className="cursor-pointer text-sm font-semibold text-[#D41B5B] hover:underline"
              >
                See All →
              </button>
            </div>
            <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
              {CATEGORY_SHOWCASE.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setActiveTab('shop');
                  }}
                  className="group flex cursor-pointer flex-col items-center text-center"
                >
                  <div className="overflow-hidden rounded-full bg-gradient-to-tr from-[#FF5C9E] via-[#FFD6E8] to-[#7C3AED] p-[3px] shadow-sm transition-transform duration-200 group-hover:scale-105">
                    <div className="overflow-hidden rounded-full bg-white p-1">
                      <SafeImage
                        src={cat.image}
                        alt={cat.name}
                        className="h-20 w-20 rounded-full object-cover sm:h-28 sm:w-28"
                      />
                    </div>
                  </div>
                  <span className="mt-2.5 text-sm font-semibold text-[#2B2B2B] group-hover:text-[#D41B5B]">
                    {cat.name}
                  </span>
                  <span className="text-[11px] text-[#7A6A70]">{cat.subtitle}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 2b. Discover 8 Categories + Shop by Price (₹99 / ₹199 / ₹499 / ₹999) + Super Search Tools */}
          <section className="space-y-4 rounded-3xl border border-[#F2DCE6] bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#2B2B2B]">
                Explore All Categories & Smart Search
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(['voice', 'barcode', 'photo'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSearchToolMode(m)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#F0D5E1] bg-[#FFF8FB] px-3 py-1 text-[11px] font-bold capitalize text-[#D41B5B] hover:bg-[#FFF0F6]"
                  >
                    {m === 'voice' ? <Mic className="h-3 w-3" /> : m === 'barcode' ? <ScanBarcode className="h-3 w-3" /> : <Camera className="h-3 w-3" />}
                    {m} Search
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
              {DISCOVER_8_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.mapped);
                    setActiveTab('shop');
                  }}
                  className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border border-[#F7E8EF] bg-[#FFFAFC] px-2 py-2.5 text-center transition-colors hover:border-[#D41B5B] hover:bg-[#FFF0F6]"
                >
                  <span className="text-xl">{cat.emoji}</span>
                  <span className="text-[11px] font-semibold text-[#2B2B2B]">{cat.label}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="font-bold text-[#66585E]">Shop by Price:</span>
              {[99, 199, 499, 999].map((priceCap) => (
                <button
                  key={priceCap}
                  type="button"
                  onClick={() => {
                    setMaxPrice(priceCap);
                    setSelectedCategory('All');
                    setActiveTab('shop');
                    onToast(`Showing products under ₹${priceCap}`);
                  }}
                  className="cursor-pointer rounded-full bg-[#FFF0F6] px-3 py-1 font-mono text-[11px] font-bold text-[#D41B5B] hover:bg-[#FFD6E8]"
                >
                  Under ₹{priceCap}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShow175Drawer(true)}
                className="ml-auto cursor-pointer rounded-full bg-[#2B2B2B] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#D41B5B]"
              >
                All {TOTAL_CUSTOMER_175_COUNT} Features →
              </button>
            </div>
          </section>

          {/* 2c. BV Super App Services Hub (Minutes, Health+, Travel, Live, Play, Creators, Group Buy, Protect, Finder) */}
          <div id="bv-super-services-zone">
            <BVSuperServicesSection
              products={products}
              superMember={superMember}
              onUpdateSuperMember={handleUpdateSuperMember}
              onOpenProduct={(p) => setSelectedProduct(p)}
              onAddToCart={(p) => void handleAddToCart(p, 1)}
              onToast={onToast}
            />
          </div>

          {/* 3. Interactive Discover Shelves (#17-#22, #24, #26, #28) */}
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img src={ORIGINAL_ASSETS.iconPink} alt="" className="h-7 w-7 rounded-lg object-cover" />
                <h2 className="font-display text-2xl font-bold text-[#2B2B2B]">
                  {discoverShelf === 'deals'
                    ? 'Deals of the Day'
                    : discoverShelf === 'top'
                    ? 'Top Offers'
                    : discoverShelf === 'new'
                    ? 'New Arrivals'
                    : discoverShelf === 'trending'
                    ? 'Trending Products'
                    : discoverShelf === 'recommended'
                    ? 'Recommended For You'
                    : 'Best Sellers'}
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'bestsellers', label: 'Best Sellers' },
                    { id: 'deals', label: 'Deals of the Day' },
                    { id: 'top', label: 'Top Offers' },
                    { id: 'new', label: 'New Arrivals' },
                    { id: 'trending', label: 'Trending' },
                    { id: 'recommended', label: 'For You' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDiscoverShelf(tab.id)}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                      discoverShelf === tab.id
                        ? 'bg-[#D41B5B] text-white'
                        : 'bg-white text-[#5E4F55] ring-1 ring-[#F2DCE6] hover:bg-[#FFF0F6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Shop by Brand & Recently Searched Strip (#24, #28) */}
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#F2DCE6] bg-white px-4 py-2.5 text-[11px]">
              <span className="font-bold text-[#66585E]">Shop by Brand:</span>
              {availableBrands.map((br) => (
                <button
                  key={br}
                  type="button"
                  onClick={() => {
                    setSelectedBrand(br);
                    if (br !== 'All') setActiveTab('shop');
                  }}
                  className={`cursor-pointer rounded-full px-2.5 py-1 font-semibold ${
                    selectedBrand === br ? 'bg-[#2B2B2B] text-white' : 'bg-[#FFF0F6] text-[#D41B5B] hover:bg-[#FFD6E8]'
                  }`}
                >
                  {br}
                </button>
              ))}
              {searchHistory.length > 0 && (
                <>
                  <span className="ml-auto font-bold text-[#66585E]">Recent:</span>
                  {searchHistory.slice(0, 3).map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setSearchQuery(term);
                        setActiveTab('shop');
                      }}
                      className="cursor-pointer rounded-full border border-[#E7CED9] bg-[#FFFAFC] px-2.5 py-0.5 text-[#5E4F55] hover:border-[#D41B5B]"
                    >
                      {term}
                    </button>
                  ))}
                </>
              )}
            </div>

            {loadingCatalog ? (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-72 animate-pulse rounded-2xl bg-white" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {discoverShelfProducts.map(renderProductCard)}
              </div>
            )}

            <div className="mt-6 text-center">
              <button
                onClick={() => setActiveTab('shop')}
                className="cursor-pointer rounded-full border-2 border-[#D41B5B] bg-white px-7 py-2.5 text-sm font-semibold text-[#D41B5B] transition-colors hover:bg-[#D41B5B] hover:text-white"
              >
                Explore All {products.length} Products →
              </button>
            </div>
          </section>

          {/* Flash Sale Live Countdown + Shop by Price (₹99/₹199/₹499) + Shop by Brand */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#D41B5B] via-[#E91E63] to-[#7C3AED] p-5 text-white shadow-sm lg:col-span-2">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-pink-100">
                  <Clock className="h-3.5 w-3.5" />
                  Flash Sale · Daily Deals
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold">Flat ₹100 OFF (BITTU100) · ₹50 OFF (BVSHOP50)</h3>
                <p className="mt-0.5 text-xs text-pink-100">Express dispatch from Parewa, Motihari (845418)</p>
              </div>
              <div className="flex items-center gap-2 font-mono text-xl font-bold">
                <span className="rounded-xl bg-white/20 px-3 py-2">{flashH}</span>:
                <span className="rounded-xl bg-white/20 px-3 py-2">{flashM}</span>:
                <span className="rounded-xl bg-white/20 px-3 py-2">{flashS}</span>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#F2DCE6] bg-white p-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D41B5B]">Shop by Price</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[99, 199, 499].map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() => {
                        setMaxPrice(cap < 250 ? 250 : cap);
                        setActiveTab('shop');
                      }}
                      className="cursor-pointer rounded-xl bg-[#FFF0F6] py-2.5 text-center font-mono text-xs font-bold text-[#D41B5B] hover:bg-[#D41B5B] hover:text-white"
                    >
                      ₹{cap}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#66585E]">Top Brands: BV Shop · Glow Studio</span>
                <button
                  type="button"
                  onClick={() => setShow400Drawer(true)}
                  className="cursor-pointer font-bold text-[#D41B5B] hover:underline"
                >
                  All 400 Features →
                </button>
              </div>
            </div>
          </section>

          {/* Grocery (261-280) & Home/Kitchen Essentials (301-320) Quick-Add Grid */}
          <section className="rounded-3xl border border-[#F2DCE6] bg-white p-6 shadow-xs">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                  Daily Essentials · Parewa Quick Delivery (845418)
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#2B2B2B]">
                  Grocery (261–280) &amp; Home / Kitchen (301–320)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    onOpenAuth('store');
                    return;
                  }
                  setAccountSubTab('settings');
                  setActiveTab('account');
                }}
                className="cursor-pointer rounded-full border border-[#D41B5B] px-4 py-1.5 text-xs font-bold text-[#D41B5B] hover:bg-[#FFF0F6]"
              >
                Open Grocery List ({groceryList.length}) →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {GROCERY_AND_HOME_ESSENTIALS.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#F2DCE6] bg-[#FFFAFC] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-3xl">{item.emoji}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#D41B5B] ring-1 ring-[#F2DCE6]">
                        {item.section}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-sm font-bold text-[#2B2B2B]">{item.title}</h3>
                    <p className="text-[11px] text-[#66585E]">{item.unitLabel} · {item.subtitle}</p>
                    <p className="mt-1 text-[10px] font-semibold text-emerald-700">{item.meta} · {item.bulkDiscount}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F2E0E8] pt-2.5">
                    <div>
                      <span className="font-mono text-sm font-bold text-[#2B2B2B]">{formatINR(item.price)}</span>
                      <span className="ml-1 font-mono text-[11px] text-[#9A7A87] line-through">{formatINR(item.mrp)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleAddEssentialToBag(item)}
                      className="cursor-pointer rounded-full bg-[#D41B5B] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#B8164E]"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Recently Viewed Strip (Feature 35, 250) */}
          {recentlyViewedProducts.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-2xl font-bold text-[#2B2B2B]">Recently Viewed</h2>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {recentlyViewedProducts.slice(0, 4).map(renderProductCard)}
              </div>
            </section>
          )}

          {/* Social Share / Family Cart Bar (Features 321-340) */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Social Shopping · Family Cart</p>
              <p className="mt-0.5 text-sm font-semibold text-[#2B2B2B]">
                Share BV Shop with friends &amp; family — both save flat ₹50 with <strong>BVSHOP50</strong>!
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  'Shop Beauty, Grocery & Home items on BV SHOP (Parewa, Motihari)! Use BVSHOP50 for FLAT ₹50 OFF. bittubhaishop.netlify.app'
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText('https://bittubhaishop.netlify.app').catch(() => undefined);
                  onToast('Group order / shop link copied!');
                }}
                className="cursor-pointer rounded-full border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-800"
              >
                Copy Group Link
              </button>
            </div>
          </section>

          {/* 4. Original Dual Promotional Banners (EXACT from WA8224!) */}
          <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <button
              onClick={() => {
                setSelectedCategory('Makeup');
                setActiveTab('shop');
              }}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-[#F2DCE6] bg-white shadow-sm"
            >
              <SafeImage
                src={ORIGINAL_ASSETS.bannerMakeupSale}
                alt="Makeup Sale Up to 40% Off"
                className="aspect-[16/5] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
            <button
              onClick={() => {
                setSelectedCategory('Skin Care');
                setActiveTab('shop');
              }}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-[#F2DCE6] bg-white shadow-sm"
            >
              <SafeImage
                src={ORIGINAL_ASSETS.bannerCherryCream}
                alt="Cherry Cream Collection New Arrivals"
                className="aspect-[16/5] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
          </section>

          {/* 5. Complete 3-Panel Ecosystem Showcase (Poster Overview + Original Sheets!) */}
          <section className="rounded-3xl border border-[#F2DCE6] bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#D41B5B]">
                  BV Shop Full-Stack Ecosystem
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#2B2B2B] sm:text-3xl">
                  Store · Seller · Admin — All Authenticated in One App
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div className="flex flex-col justify-between rounded-2xl border border-[#FFD6E8] bg-gradient-to-br from-[#FFF0F6] to-white p-5">
                <div>
                  <span className="inline-block rounded-full bg-[#D41B5B] px-3 py-1 text-[11px] font-bold text-white">
                    1. STORE PANEL
                  </span>
                  <h3 className="mt-3 font-display text-xl font-bold text-[#2B2B2B]">
                    Customer Shopping Experience
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5E4F55]">
                    Hero carousel, category circles, multi-filter catalog, reviews, wishlist sync, coupon hub, multi-step UPI/COD checkout, tracking & invoices.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('shop')}
                  className="mt-5 cursor-pointer rounded-full bg-[#D41B5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8164E]"
                >
                  Open Full Catalog →
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-[#BFE6D9] bg-gradient-to-br from-[#ECFDF5] to-white p-5">
                <div>
                  <span className="inline-block rounded-full bg-[#059669] px-3 py-1 text-[11px] font-bold text-white">
                    2. SELLER PANEL
                  </span>
                  <h3 className="mt-3 font-display text-xl font-bold text-[#2B2B2B]">
                    Sell, Manage & Grow Business
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5E4F55]">
                    12 merchant modules: Dashboard goals, My Shop theme, Products CRUD, Orders & Packing slips, Earnings/GST/TDS, UPI Payouts, Coupons, Analytics & Reviews.
                  </p>
                </div>
                <button
                  onClick={() => onSwitchPanel('seller')}
                  className="mt-5 cursor-pointer rounded-full bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857]"
                >
                  Open Seller Panel →
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-[#C7D2FE] bg-gradient-to-br from-[#17121A] to-[#262040] p-5 text-white">
                <div>
                  <span className="inline-block rounded-full bg-[#4F46E5] px-3 py-1 text-[11px] font-bold text-white">
                    3. ADMIN PANEL
                  </span>
                  <h3 className="mt-3 font-display text-xl font-bold">
                    Executive Command Center
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#D8CEE0]">
                    11 command modules: Revenue & traffic analytics, Order overrides, Catalog moderation, Seller approvals, Role RBAC, Payout queue, Coupons, Reviews & Settings.
                  </p>
                </div>
                <button
                  onClick={() => onSwitchPanel('admin')}
                  className="mt-5 cursor-pointer rounded-full bg-[#D41B5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8164E]"
                >
                  Open Admin Panel →
                </button>
              </div>
            </div>

            {/* Original Reference Gallery */}
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                { src: ORIGINAL_ASSETS.sheetOverviewPoster, title: '3-Panel Blueprint (395 Screens)' },
                { src: ORIGINAL_ASSETS.sheetBrandingGuide, title: 'BV Shop Pink Brand Guide' },
                { src: ORIGINAL_ASSETS.sheetStoreCherry, title: 'Cherry Pink Mobile Store' },
                { src: ORIGINAL_ASSETS.sheetSellerGrid, title: 'Seller Panel 120 Screens' },
              ].map((sheet) => (
                <button
                  key={sheet.title}
                  onClick={() => setLightboxImage(sheet)}
                  className="group cursor-pointer overflow-hidden rounded-xl border border-[#F2DCE6] bg-[#FFF8FB] text-left"
                >
                  <SafeImage
                    src={sheet.src}
                    alt={sheet.title}
                    className="aspect-[4/3] w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                  <p className="truncate px-2.5 py-2 text-[11px] font-semibold text-[#5E4F55]">
                    {sheet.title}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {activeTab === 'shop' && (
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold text-[#2B2B2B]">
                {selectedCategory === 'All' ? 'All Beauty Products' : selectedCategory}
              </h1>
              <p className="mt-1 text-sm text-[#66585E] tabular-nums">
                {filteredProducts.length} original BV Shop items
              </p>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-full border border-[#E7CED9] bg-white px-4 py-2 text-xs font-semibold outline-none focus:border-[#D41B5B]"
            >
              <option value="featured">Sort: Popular / Featured</option>
              <option value="newest">Sort: New Arrivals</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="discount">Highest Discount %</option>
              <option value="rating">Highest Rated (4★+)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
            {/* Multi-Filter Sidebar */}
            <aside className="space-y-6 rounded-2xl border border-[#F2DCE6] bg-white p-5 lg:col-span-1">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#66585E]">Category</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(['All', 'Skin Care', 'Makeup', 'Hair Care', 'Body Care', 'Combos'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold ${
                        selectedCategory === cat
                          ? 'bg-[#D41B5B] text-white'
                          : 'bg-[#FFF0F6] text-[#5E4F55] hover:bg-[#FFD6E8]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold">
                  <span className="uppercase tracking-wider text-[#66585E]">Max Price</span>
                  <span className="font-mono text-[#D41B5B]">{formatINR(maxPrice)}</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={2500}
                  step={50}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="mt-3 w-full accent-[#D41B5B]"
                />
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#66585E]">Min Rating</h3>
                <div className="mt-2 flex gap-2">
                  {[0, 4, 4.5, 4.8].map((r) => (
                    <button
                      key={r}
                      onClick={() => setMinRating(r)}
                      className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold ${
                        minRating === r ? 'bg-[#2B2B2B] text-white' : 'bg-[#FFF0F6] text-[#5E4F55]'
                      }`}
                    >
                      {r === 0 ? 'All' : `${r}★+`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#66585E]">Min Discount</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[0, 20, 30, 50].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setMinDiscountPct(d)}
                      className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold ${
                        minDiscountPct === d ? 'bg-[#D41B5B] text-white' : 'bg-[#FFF0F6] text-[#5E4F55]'
                      }`}
                    >
                      {d === 0 ? 'All' : `${d}%+ OFF`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-blue-900">
                  <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                  BV Assured Only
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateSuperMember({
                      ...superMember,
                      bvAssuredOnly: !superMember.bvAssuredOnly,
                    })
                  }
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    superMember.bvAssuredOnly ? 'bg-blue-600 text-white' : 'bg-white text-blue-700 ring-1 ring-blue-200'
                  }`}
                >
                  {superMember.bvAssuredOnly ? 'ON' : 'OFF'}
                </button>
              </div>

              {searchHistory.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#66585E]">Recent Searches</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {searchHistory.slice(0, 6).map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setSearchQuery(term)}
                        className="cursor-pointer rounded-full border border-[#F2DCE6] bg-[#FFFAFC] px-2.5 py-1 text-[11px] font-medium text-[#5E4F55] hover:border-[#D41B5B]"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#66585E]">Brand</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {availableBrands.map((br) => (
                    <button
                      key={br}
                      type="button"
                      onClick={() => setSelectedBrand(br)}
                      className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        selectedBrand === br ? 'bg-[#2B2B2B] text-white' : 'bg-[#FFF0F6] text-[#5E4F55]'
                      }`}
                    >
                      {br}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#66585E]">Colour / Shade</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {['All', 'Pink', 'Rose', 'Gold', 'Berry', 'Vitamin'].map((clr) => (
                    <button
                      key={clr}
                      type="button"
                      onClick={() => setSelectedColorFilter(clr)}
                      className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        selectedColorFilter === clr ? 'bg-[#7C3AED] text-white' : 'bg-[#F5F3FF] text-[#5E4F55]'
                      }`}
                    >
                      {clr}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedBrand('All');
                  setSelectedColorFilter('All');
                  setMaxPrice(2000);
                  setMinRating(0);
                  setMinDiscountPct(0);
                  handleUpdateSuperMember({ ...superMember, bvAssuredOnly: false });
                  setSearchQuery('');
                }}
                className="w-full cursor-pointer rounded-full border border-[#E7CED9] py-2 text-xs font-semibold text-[#66585E] hover:border-[#D41B5B] hover:text-[#D41B5B]"
              >
                Reset All Filters
              </button>
            </aside>

            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:col-span-3">
              {filteredProducts.length === 0 ? (
                <div className="col-span-full rounded-2xl border border-[#F2DCE6] bg-white p-12 text-center text-sm text-[#66585E]">
                  No products match those filters. Try widening the price range.
                </div>
              ) : (
                filteredProducts.map(renderProductCard)
              )}
            </div>
          </div>
        </main>
      )}

      {activeTab === 'categories' && (
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-bold text-[#2B2B2B]">Explore Beauty Categories</h1>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_SHOWCASE.map((cat) => {
              const count = products.filter((p) => p.category === cat.name).length;
              return (
                <button
                  key={cat.name}
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setActiveTab('shop');
                  }}
                  className="group flex cursor-pointer items-center gap-5 rounded-2xl border border-[#F2DCE6] bg-white p-4 text-left shadow-xs transition-all hover:border-[#D41B5B] hover:shadow-md"
                >
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    className="h-24 w-24 shrink-0 rounded-2xl object-cover"
                  />
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#2B2B2B] group-hover:text-[#D41B5B]">
                      {cat.name}
                    </h2>
                    <p className="text-xs text-[#66585E]">{cat.subtitle}</p>
                    <p className="mt-2 text-xs font-semibold text-[#D41B5B] tabular-nums">
                      {count} Products →
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      )}

      {activeTab === 'offers' && (
        <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#2B2B2B]">Offers, Flash Sales & Coupons</h1>
            <p className="mt-1 text-sm text-[#66585E]">Scratch cards, Spin & Win, Gift Cards, BV VIP Membership &amp; coupon codes.</p>
          </div>

          <OfferRewardsHub
            rewards={rewards}
            setRewards={setRewards}
            setWallet={setWallet}
            settings={customerSettings}
            setSettings={setCustomerSettings}
            onToast={onToast}
          />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {coupons.map((cpn) => (
              <div
                key={cpn.id}
                className="rounded-2xl border border-dashed border-[#D41B5B] bg-gradient-to-br from-[#FFF0F6] to-white p-6"
              >
                <div className="flex items-center justify-between">
                  <Gift className="h-6 w-6 text-[#D41B5B]" />
                  <span className="font-mono text-2xl font-bold text-[#D41B5B]">
                    {getCouponBadgeText(cpn)}
                  </span>
                </div>
                <p className="mt-3 font-mono text-lg font-bold tracking-wider text-[#2B2B2B]">
                  {cpn.code}
                </p>
                <p className="mt-1 text-xs text-[#66585E]">
                  {cpn.description || `Minimum order ${formatINR(cpn.minOrder)}`}
                </p>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(cpn.code).catch(() => undefined);
                    onToast(`Copied ${cpn.code}! Apply it inside your bag.`);
                  }}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#D41B5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8164E]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Code
                </button>
              </div>
            ))}
          </div>
        </main>
      )}

      {activeTab === 'wishlist' && (
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-bold text-[#2B2B2B]">
            Saved Wishlist ({wishlist.length})
          </h1>
          {wishlist.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[#F2DCE6] bg-white p-14 text-center">
              <Heart className="mx-auto h-10 w-10 text-[#D9A7BC]" />
              <p className="mt-3 text-sm text-[#66585E]">Tap the heart icon on any product to save favorites.</p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {wishlist.map((item) => {
                const full = products.find((p) => p.id === item.productId);
                return (
                  <article key={item.productId} className="overflow-hidden rounded-2xl border border-[#F2DCE6] bg-white">
                    <SafeImage src={item.image} alt={item.title} className="aspect-square w-full object-cover" />
                    <div className="p-4">
                      <h3 className="truncate text-sm font-semibold">{item.title}</h3>
                      <p className="mt-1 font-mono font-bold text-[#2B2B2B] tabular-nums">
                        {formatINR(item.price)}
                      </p>
                      <div className="mt-3 flex gap-2">
                        {full && (
                          <button
                            onClick={() => void handleAddToCart(full, 1)}
                            className="flex-1 cursor-pointer rounded-full bg-[#D41B5B] py-2 text-xs font-semibold text-white"
                          >
                            Add to Bag
                          </button>
                        )}
                        <button
                          onClick={() => full && void handleToggleWishlist(full)}
                          className="cursor-pointer rounded-full border border-[#E7CED9] px-3 py-2 text-xs text-[#66585E]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Price Drop Alerts Monitor (#73) */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs">
            <div>
              <p className="font-bold text-amber-950">🔔 Price Drop Alerts ({priceAlertIds.length} active)</p>
              <p className="text-amber-800">
                {priceAlertIds.length === 0
                  ? 'Tap "Price Drop Alert" on any product to track price drops here.'
                  : 'Watching your selected items for instant discount alerts.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onToast(
                  priceAlertIds.length > 0
                    ? `Checked ${priceAlertIds.length} alert(s) — best BV SHOP deals are live now!`
                    : 'Add a Price Drop Alert from any product page first.'
                )
              }
              className="cursor-pointer rounded-full bg-amber-600 px-3.5 py-1.5 font-bold text-white hover:bg-amber-700"
            >
              Check Price Drops
            </button>
          </div>

          <div className="mt-6">
            <MultipleWishlistsPanel
              wishlists={namedWishlists}
              products={products}
              onUpdateWishlists={handleUpdateNamedWishlists}
              onAddToCart={(p) => void handleAddToCart(p, 1)}
              onOpenProduct={(p) => setSelectedProduct(p)}
              onToast={onToast}
            />
          </div>
        </main>
      )}

      {activeTab === 'account' && (
        <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#F2DCE6] bg-gradient-to-r from-[#FFF0F6] to-white p-6">
            <div className="flex items-center gap-4">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-full object-cover" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D41B5B] text-white">
                  <User className="h-6 w-6" />
                </div>
              )}
              <div>
                <h1 className="font-display text-2xl font-bold text-[#2B2B2B]">
                  {profile?.displayName || user?.displayName || 'Customer Account'}
                </h1>
                <p className="text-xs text-[#66585E]">
                  {user?.email} · Role: {isAdmin ? 'Admin' : profile?.role || 'customer'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-[#F2DCE6] bg-white px-4 py-2 text-center">
                <p className="text-[10px] font-semibold uppercase text-[#66585E]">Glow Coins</p>
                <p className="font-mono text-sm font-bold text-[#D41B5B] tabular-nums">
                  <Wallet className="mr-1 inline h-3.5 w-3.5" />
                  {rewardPoints}
                </p>
              </div>
              <button
                onClick={() => onOpenAuth('store')}
                className="cursor-pointer rounded-full bg-[#2B2B2B] px-4 py-2 text-xs font-semibold text-white"
              >
                Account / Sign Out
              </button>
            </div>
          </div>

          {/* Complete Editable Profile, Photo, DOB/Gender, Login History, Biometric Lock, Logout All & Delete (#8–#15) */}
          <CustomerAccountHub
            superMember={superMember}
            onUpdateSuperMember={handleUpdateSuperMember}
            onToast={onToast}
            onLockNow={() => setBiometricLocked(true)}
          />

          {/* Customer Account Sub-Tabs (Orders / Wallet & Budget / Settings & Grocery List) */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'orders', label: `Orders & Addresses (${orders.length})` },
                { id: 'wallet', label: `Wallet & Budget (${formatINR(wallet.balance)})` },
                { id: 'settings', label: `Settings & Grocery List (${groceryList.length})` },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setAccountSubTab(sub.id)}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                  accountSubTab === sub.id
                    ? 'bg-[#D41B5B] text-white'
                    : 'bg-white text-[#5E4F55] ring-1 ring-[#F2DCE6] hover:bg-[#FFF0F6]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {accountSubTab === 'wallet' && (
            <WalletHubSection
              wallet={wallet}
              setWallet={setWallet}
              totalOrderSavings={orders.reduce((s, o) => s + (o.discount || 0), 0)}
              onToast={onToast}
            />
          )}

          {accountSubTab === 'settings' && (
            <SettingsAndPersonalHub
              settings={customerSettings}
              setSettings={setCustomerSettings}
              groceryList={groceryList}
              setGroceryList={setGroceryList}
              onLogoutClick={() => onOpenAuth('store')}
              onToast={onToast}
            />
          )}

          {accountSubTab === 'orders' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <AddressBookManager
                uid={user?.uid}
                initialName={profile?.displayName || user?.displayName || ''}
                initialPhone={phone}
                onDefaultChanged={(addr) => {
                  setPhone(addr.phone);
                  setAddress(formatFullAddressLine(addr));
                  setCity(addr.city);
                  setPincode(addr.pincode);
                  if (user) {
                    void savePrivateInfo(user.uid, {
                      email: user.email || '',
                      phone: addr.phone,
                      address: formatFullAddressLine(addr),
                      city: addr.city,
                      pincode: addr.pincode,
                    })
                      .then(() => refreshPrivateInfo())
                      .catch(() => undefined);
                  }
                }}
                onToast={onToast}
              />
            </div>

            <section className="space-y-4 lg:col-span-3">
              <h2 className="font-display text-xl font-bold">Order Tracking ({orders.length})</h2>
              {orders.length === 0 ? (
                <div className="rounded-2xl border border-[#F2DCE6] bg-white p-12 text-center">
                  <Package className="mx-auto h-9 w-9 text-[#D9A7BC]" />
                  <p className="mt-2 text-sm text-[#66585E]">You have no orders yet.</p>
                </div>
              ) : (
                orders.map((ord) => {
                  const stepIdx = ORDER_STEPS.indexOf(ord.status);
                  const eta = getOrderEtaDate(ord.createdAt, ord.pincode);
                  const cancelRec = cancelRecords[ord.id];
                  const returnRec = returnRecords[ord.id];
                  return (
                    <div key={ord.id} className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold">#{ord.orderNumber}</span>
                          <span className="mx-2 text-[#C9A8B7]">·</span>
                          <span className="text-xs text-[#66585E]">{formatDateShort(ord.createdAt)}</span>
                          {ord.status !== 'cancelled' && (
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                              <Truck className="h-3 w-3" />
                              {ord.status === 'delivered'
                                ? lang === 'hi'
                                  ? 'डिलीवर हो गया'
                                  : 'Delivered'
                                : `${t('deliveryBy')} ${eta}`}{' '}
                              · {ord.shippingCity} ({ord.pincode})
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(ord)}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#D41B5B] hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            {t('invoice')}
                          </button>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                              ord.status === 'cancelled'
                                ? 'bg-red-50 text-red-700'
                                : returnRec
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'bg-[#FFF0F6] text-[#D41B5B]'
                            }`}
                          >
                            {returnRec ? `Return: ${returnRec.status}` : ord.status}
                          </span>
                        </div>
                      </div>

                      {ord.status !== 'cancelled' && (
                        <div className="mt-4 grid grid-cols-5 gap-1">
                          {ORDER_STEPS.map((st, idx) => (
                            <div key={st} className="text-center">
                              <div
                                className={`h-1.5 rounded-full ${
                                  idx <= stepIdx ? 'bg-[#D41B5B]' : 'bg-[#F2E0E8]'
                                }`}
                              />
                              <p className="mt-1 text-[10px] capitalize text-[#66585E]">{st}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {ord.status === 'cancelled' && cancelRec && (
                        <p className="mt-3 rounded-lg bg-red-50 px-3 py-1.5 text-[11px] font-medium text-red-700">
                          {lang === 'hi' ? 'रद्द करने का कारण' : 'Cancelled reason'}: {cancelRec.reason}
                        </p>
                      )}

                      {returnRec && (
                        <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-1.5 text-[11px] font-medium text-indigo-800">
                          {lang === 'hi' ? 'रिटर्न / रिफ़ंड' : 'Return / Refund'}: {returnRec.reason} ·{' '}
                          {returnRec.refundMode}
                          {returnRec.upiId ? ` (${returnRec.upiId})` : ''}
                        </p>
                      )}

                      {ord.status !== 'cancelled' && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FFFAFC] px-3 py-2 text-[11px] text-[#5E4F55] ring-1 ring-[#F7E8EF]">
                          <span>
                            Delivery Partner: <strong>Rakesh Kumar Yadav</strong> ·{' '}
                            <a href="tel:+919876511223" className="font-mono font-semibold text-[#D41B5B] hover:underline">
                              +91 98765 11223
                            </a>
                          </span>
                          <span className="font-mono font-bold text-[#2B2B2B]">
                            OTP: {String((ord.orderNumber || '4821').replace(/\D/g, '').slice(-4) || '4821').padStart(4, '2')}
                          </span>
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F7E8EF] pt-3 text-sm">
                        <span className="font-mono font-semibold tabular-nums">
                          {formatINR(ord.total)} · {ord.paymentMethod}
                          {ord.paymentStatus === 'paid' && (
                            <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 font-sans text-[10px] font-bold text-emerald-700">
                              Paid
                            </span>
                          )}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleReorder(ord)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E7CED9] bg-white px-3 py-1.5 text-xs font-semibold text-[#2B2B2B] hover:border-[#D41B5B] hover:text-[#D41B5B]"
                          >
                            <ShoppingBag className="h-3 w-3" />
                            Re-Order
                          </button>
                          <button
                            type="button"
                            onClick={() => setTrackingOrder(ord)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FFF0F6] px-3 py-1.5 text-xs font-semibold text-[#D41B5B] hover:bg-[#FFD6E8]"
                          >
                            <Navigation className="h-3 w-3" />
                            {t('trackLive')}
                          </button>
                          {(ord.status === 'pending' || ord.status === 'confirmed') && (
                            <button
                              type="button"
                              onClick={() => setCancelOrderTarget(ord)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="h-3 w-3" />
                              {t('cancelOrder')}
                            </button>
                          )}
                          {ord.status === 'delivered' && !returnRec && (
                            <button
                              type="button"
                              onClick={() => setReturnOrderTarget(ord)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              <RotateCcw className="h-3 w-3" />
                              {t('returnOrder')}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </div>
          )}
        </main>
      )}

      {activeTab === 'help' && (
        <main className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-4 py-8 sm:px-6 md:grid-cols-2 lg:px-8">
          <div className="space-y-5 rounded-2xl border border-[#F2DCE6] bg-white p-6">
            <div className="flex items-center gap-2 text-[#D41B5B]">
              <HelpCircle className="h-5 w-5" />
              <h1 className="font-display text-2xl font-bold text-[#2B2B2B]">Help Center</h1>
            </div>
            {/* Direct Call & WhatsApp Support (Features 203-204) */}
            <div className="flex flex-wrap gap-2">
              <a
                href="tel:+918294903200"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2B2B2B] px-4 py-2 text-xs font-bold text-white hover:bg-[#D41B5B]"
              >
                <Phone className="h-3.5 w-3.5" />
                Call +91 8294903200
              </a>
              <a
                href="https://wa.me/918294903200?text=Hello%20BV%20Shop%20Support%2C%20I%20need%20help%20with%20my%20order."
                target="_blank"
                rel="noreferrer"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp Support
              </a>
              <button
                type="button"
                onClick={() => setDirectChatTarget({ scope: 'admin' })}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Chat with Admin Support
              </button>
              <button
                type="button"
                onClick={() =>
                  setDirectChatTarget({
                    scope: 'seller',
                    sellerId: products[0]?.sellerId || 'bv_official_store',
                    sellerName: products[0]?.sellerName || 'BV Shop Official',
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#6D28D9] px-4 py-2 text-xs font-bold text-white hover:bg-[#5B21B6]"
              >
                <Store className="h-3.5 w-3.5" />
                Chat with Seller (Separate)
              </button>
            </div>
            <div className="space-y-4 text-sm">
              {[
                {
                  q: 'When will my order ship?',
                  a: 'All orders are packed within 24 hours from Parewa, East Champaran (845418) and delivered across India in 2–5 business days.',
                },
                {
                  q: 'Do you support Cash on Delivery, UPI & Wallet?',
                  a: 'Yes! Choose COD, UPI (8294903200@sbi), Card, Net Banking, or BV Wallet right inside checkout.',
                },
                {
                  q: 'What is the Return & Refund policy?',
                  a: '7-day easy return or exchange with pickup scheduling and direct UPI / Wallet refund.',
                },
              ].map((faq) => (
                <div key={faq.q} className="border-b border-[#F2E0E8] pb-3">
                  <p className="font-semibold text-[#2B2B2B]">{faq.q}</p>
                  <p className="mt-1 text-xs text-[#66585E]">{faq.a}</p>
                </div>
              ))}
            </div>
            {/* Policy Cards (Features 210-215) */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {([
                { label: 'Delivery Info (2–4d)', key: 'delivery' },
                { label: '7-Day Return Policy', key: 'return' },
                { label: 'Privacy Policy', key: 'privacy' },
                { label: 'Terms & Conditions', key: 'terms' },
              ] as const).map((pol) => (
                <button
                  key={pol.key}
                  type="button"
                  onClick={() => setActivePolicy(pol.key)}
                  className="cursor-pointer rounded-xl bg-[#FFFAFC] px-3 py-2 text-left font-semibold text-[#5E4F55] ring-1 ring-[#F2DCE6] transition-colors hover:border-[#D41B5B] hover:bg-[#FFF0F6] hover:text-[#D41B5B]"
                >
                  ✓ {pol.label}
                </button>
              ))}
            </div>

            {/* 10+ Languages, Biometric Lock, DOB/Gender & App Version (Features #10, #13, #152, #155) */}
            <div className="space-y-3 rounded-xl border border-[#F2DCE6] bg-[#FFFAFC] p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-bold text-[#2B2B2B]">App Language (10+ Languages)</label>
                <select
                  value={superMember.appLanguage}
                  onChange={(e) => {
                    handleUpdateSuperMember({ ...superMember, appLanguage: e.target.value });
                    onToast(`Language updated to ${e.target.value}`);
                  }}
                  className="rounded-lg border border-[#E7CED9] bg-white px-2.5 py-1 text-xs outline-none focus:border-[#D41B5B]"
                >
                  {SUPPORTED_LANGUAGES.map((ln) => (
                    <option key={ln} value={ln}>
                      {ln}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-bold text-[#2B2B2B]">Biometric App Lock</label>
                <button
                  type="button"
                  onClick={() => {
                    handleUpdateSuperMember({ ...superMember, biometricLock: !superMember.biometricLock });
                    onToast(`Biometric lock ${!superMember.biometricLock ? 'enabled' : 'disabled'}.`);
                  }}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold ${
                    superMember.biometricLock ? 'bg-emerald-600 text-white' : 'bg-white text-[#5E4F55] ring-1 ring-[#E2CCD5]'
                  }`}
                >
                  {superMember.biometricLock ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#66585E]">Date of Birth</span>
                  <input
                    type="date"
                    value={superMember.dob}
                    onChange={(e) => handleUpdateSuperMember({ ...superMember, dob: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-[#E7CED9] bg-white px-2 py-1 text-[11px] outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-semibold text-[#66585E]">Gender</span>
                  <select
                    value={superMember.gender}
                    onChange={(e) =>
                      handleUpdateSuperMember({
                        ...superMember,
                        gender: e.target.value as SuperMemberState['gender'],
                      })
                    }
                    className="mt-0.5 w-full rounded-lg border border-[#E7CED9] bg-white px-2 py-1 text-[11px] outline-none"
                  >
                    <option value="">Select</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
              </div>
              <div className="flex items-center justify-between border-t border-[#F2E0E8] pt-2 text-[11px] text-[#66585E]">
                <span>BV SHOP Customer App</span>
                <span className="rounded-full bg-[#FFF0F6] px-2.5 py-0.5 font-mono font-bold text-[#D41B5B]">
                  v3.5.0 · 175 Features
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#F2DCE6] bg-white p-6">
            <h2 className="font-display text-xl font-bold text-[#2B2B2B]">Raise a Support Ticket</h2>
            <form onSubmit={handleSupportSubmit} className="mt-4 space-y-3">
              <input
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Subject (e.g., Order delivery update)"
                className="w-full rounded-xl border border-[#E7CED9] px-3.5 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
              />
              <textarea
                required
                rows={3}
                value={ticketMsg}
                onChange={(e) => setTicketMsg(e.target.value)}
                placeholder="Describe your question..."
                className="w-full rounded-xl border border-[#E7CED9] px-3.5 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
              />
              <button
                type="submit"
                className="w-full cursor-pointer rounded-full bg-[#D41B5B] py-2.5 text-sm font-semibold text-white"
              >
                Submit Ticket
              </button>
            </form>

            {tickets.length > 0 && (
              <div className="mt-5 space-y-2">
                <p className="text-xs font-semibold text-[#66585E]">Your Recent Tickets</p>
                {tickets.map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-xl bg-[#FFF7FA] px-3 py-2 text-xs">
                    <span className="truncate font-medium">{t.subject}</span>
                    <span className="ml-2 shrink-0 font-mono text-[#D41B5B]">{t.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      )}

      {/* Brand Footer (BV SHOP — BITTU YADAV SHOP) */}
      </div>
      <StoreFooter
        onNavigateShop={() => {
          setActiveTab('shop');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateHelp={() => {
          setActiveTab('help');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenDeliveryInfo={() => setActivePolicy('delivery')}
        onOpenPolicy={(key) => setActivePolicy(key)}
      />

      {/* Persistent Mobile Bottom Tab Bar (EXACT match to WA8224/WA0056!) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#F2DCE6] bg-white/95 py-2 backdrop-blur-md md:hidden">
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'shop', label: 'Shop', icon: ShoppingBag },
            { id: 'categories', label: 'Categories', icon: LayoutGrid },
            { id: 'wishlist', label: 'Wishlist', icon: Heart },
            { id: 'account', label: 'Account', icon: User },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                if ((item.id === 'wishlist' || item.id === 'account') && !user) {
                  onOpenAuth('store');
                  return;
                }
                setActiveTab(item.id);
              }}
              className={`flex cursor-pointer flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-semibold ${
                active ? 'text-[#D41B5B]' : 'text-[#6E5C63]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Drawers */}
      <ProductModal
        product={selectedProduct}
        allProducts={products}
        reviews={reviews}
        isWishlisted={selectedProduct ? wishSet.has(selectedProduct.id) : false}
        isCompared={selectedProduct ? compareIds.includes(selectedProduct.id) : false}
        bvPlusActive={superMember.bvPlusActive}
        priceAlertOn={selectedProduct ? priceAlertIds.includes(selectedProduct.id) : false}
        onTogglePriceAlert={handleTogglePriceAlert}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onToggleCompare={handleToggleCompare}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(p, q) => void handleAddToCart(p, q)}
        onBuyNow={(p, q) => {
          void handleAddToCart(p, q);
          setCartOpen(true);
        }}
        onToggleWishlist={(p) => void handleToggleWishlist(p)}
        onReviewAdded={(r) => setReviews((prev) => [r, ...prev])}
        onChatSeller={(sellerId, sellerName, product) => {
          setDirectChatTarget({
            scope: 'seller',
            sellerId,
            sellerName,
            productId: product.id,
            productTitle: product.title,
          });
        }}
        onRequireAuth={() => onOpenAuth('store')}
        onToast={onToast}
      />

      {/* Real Interactive Biometric Lock Overlay (#13) */}
      {biometricLocked && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#17121A]/95 p-4 text-white backdrop-blur-md">
          <div className="w-full max-w-sm space-y-4 rounded-3xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#D41B5B]">
              <Fingerprint className="h-10 w-10 text-white" />
            </div>
            <h2 className="font-display text-2xl font-bold">BV SHOP Locked</h2>
            <p className="text-xs text-white/80">
              Biometric security screen is active. Tap below to unlock your account.
            </p>
            <button
              type="button"
              onClick={() => {
                setBiometricLocked(false);
                onToast('BV SHOP unlocked!');
              }}
              className="w-full cursor-pointer rounded-full bg-white py-3 text-sm font-bold text-[#2B2B2B] hover:bg-[#FFF0F6]"
            >
              Unlock with Fingerprint / Face
            </button>
          </div>
        </div>
      )}

      <PolicyModal
        activePolicy={activePolicy}
        onClose={() => setActivePolicy(null)}
        onSwitchPolicy={(key) => setActivePolicy(key)}
      />

      <DirectSellerChatModal
        target={directChatTarget}
        customerId={user?.uid || 'guest-customer'}
        customerName={profile?.displayName || user?.displayName || 'Customer'}
        onClose={() => setDirectChatTarget(null)}
        onToast={onToast}
      />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        coupons={coupons}
        settings={settings}
        walletBalance={wallet.balance}
        onSpendWallet={(amount, label) => {
          if (wallet.balance < amount) return false;
          const next = addWalletTransaction(label, amount, 'debit', 'Order');
          setWallet(next);
          return true;
        }}
        onRestoreSavedItem={(item) => {
          const nextCart = [...cartItems.filter((i) => i.productId !== item.productId), item];
          setCartItems(nextCart);
          if (user) {
            writeCachedCart(userCartCacheKey(user.uid), nextCart);
            void upsertCartItem(user.uid, item, true).catch(() => undefined);
          } else {
            writeCachedCart(LOCAL_CART_KEY, nextCart);
          }
          onToast(`Moved "${item.title}" back to bag!`);
        }}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(pid, delta) => void handleUpdateQty(pid, delta)}
        onRemoveItem={(pid) => void handleRemoveCartItem(pid)}
        onChatSeller={(sellerId, sellerName, productTitle, productId) => {
          setDirectChatTarget({
            scope: 'seller',
            sellerId,
            sellerName,
            productId,
            productTitle,
          });
        }}
        onOrderPlaced={(order) => {
          setOrders((prev) => (prev.some((o) => o.id === order.id) ? prev : [order, ...prev]));
          setCartItems([]);
          localStorage.removeItem(LOCAL_CART_KEY);
          if (user) localStorage.removeItem(userCartCacheKey(user.uid));
          onToast(`Order #${order.orderNumber} placed!`);
        }}
        onRequireAuth={() => {
          setCartOpen(false);
          onOpenAuth('store');
        }}
        onToast={onToast}
      />

      <Features400Drawer
        open={show400Drawer}
        onClose={() => setShow400Drawer(false)}
        onJumpToFeature={handleJumpToFeature}
      />

      <Features175Drawer
        open={show175Drawer}
        onClose={() => setShow175Drawer(false)}
        onJump={handleJump175}
      />

      <CompareProductsModal
        open={showCompareModal}
        products={compareIds.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p))}
        onClose={() => setShowCompareModal(false)}
        onRemove={(id) => {
          const next = compareIds.filter((c) => c !== id);
          setCompareIds(next);
          saveCompareIds(next);
        }}
        onAddToCart={(p) => void handleAddToCart(p, 1)}
      />

      <VoiceBarcodePhotoSearchModal
        mode={searchToolMode}
        products={products}
        onClose={() => setSearchToolMode(null)}
        onApplySearch={(q) => {
          setSearchQuery(q);
          setSearchHistory(pushSearchHistory(q));
          setActiveTab('shop');
        }}
        onOpenProduct={(p) => setSelectedProduct(p)}
        onToast={onToast}
      />

      <InvoiceModal order={invoiceOrder} mode="invoice" onClose={() => setInvoiceOrder(null)} />

      {/* Live Tracking Map Modal */}
      <LiveTrackingModal
        order={trackingOrder}
        cancelRecord={trackingOrder ? cancelRecords[trackingOrder.id] : undefined}
        returnRecord={trackingOrder ? returnRecords[trackingOrder.id] : undefined}
        onClose={() => setTrackingOrder(null)}
        onOpenInvoice={(ord) => {
          setTrackingOrder(null);
          setInvoiceOrder(ord);
        }}
        onRequestCancel={(ord) => setCancelOrderTarget(ord)}
        onRequestReturn={(ord) => setReturnOrderTarget(ord)}
      />

      {/* Cancel Order Reason Modal */}
      {cancelOrderTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={() => setCancelOrderTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#F2DCE6] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#2B2B2B]">
                {lang === 'hi' ? 'ऑर्डर रद्द करें' : 'Cancel Order'} #{cancelOrderTarget.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setCancelOrderTarget(null)}
                className="cursor-pointer p-1 text-[#66585E]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-[#66585E]">
              {lang === 'hi' ? 'कृपया रद्द करने का कारण चुनें:' : 'Please choose a reason for cancellation:'}
            </p>
            <div className="mt-4 space-y-2">
              {[
                'Ordered by mistake',
                'Need to change delivery address',
                'Found better price / coupon',
                'Delivery time is too long',
              ].map((reason) => (
                <label
                  key={reason}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    cancelReason === reason
                      ? 'border-[#D41B5B] bg-[#FFF0F6] text-[#D41B5B]'
                      : 'border-[#E7CED9] text-[#2B2B2B]'
                  }`}
                >
                  <input
                    type="radio"
                    name="cancelReason"
                    checked={cancelReason === reason}
                    onChange={() => setCancelReason(reason)}
                    className="accent-[#D41B5B]"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelOrderTarget(null)}
                className="cursor-pointer rounded-full border border-[#E7CED9] px-4 py-2 text-xs font-semibold text-[#5E4F55]"
              >
                {lang === 'hi' ? 'वापस जाएं' : 'Keep Order'}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmCancelOrder()}
                className="cursor-pointer rounded-full bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                {lang === 'hi' ? 'हाँ, रद्द करें' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Return / Refund Request Modal */}
      {returnOrderTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={() => setReturnOrderTarget(null)}
        >
          <form
            onSubmit={handleConfirmReturnOrder}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#F2DCE6] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#2B2B2B]">
                {lang === 'hi' ? 'रिटर्न / रिफ़ंड अनुरोध' : 'Return / Refund'} #{returnOrderTarget.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setReturnOrderTarget(null)}
                className="cursor-pointer p-1 text-[#66585E]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5E4F55]">
                {lang === 'hi' ? 'रिटर्न का कारण' : 'Reason for return'}
              </label>
              <select
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7CED9] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
              >
                <option value="Damaged or leaking item">Damaged or leaking item</option>
                <option value="Wrong shade or product delivered">Wrong shade or product delivered</option>
                <option value="Missing item from package">Missing item from package</option>
                <option value="Product quality issue">Product quality issue</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5E4F55]">
                {lang === 'hi' ? 'रिफ़ंड का तरीका' : 'Refund mode'}
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(['UPI', 'Original Payment', 'Exchange'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setReturnRefundMode(mode)}
                    className={`cursor-pointer rounded-xl border py-2 text-[11px] font-semibold ${
                      returnRefundMode === mode
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-[#E7CED9] text-[#5E4F55]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7CED9] bg-[#FFFAFC] px-3 py-1.5 text-xs font-semibold text-[#D41B5B] hover:border-[#D41B5B]">
                <Camera className="h-3.5 w-3.5" />
                <span>Upload Return Photos ({returnPhotos.length}/3)</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={returnPhotos.length >= 3}
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []).slice(0, 3 - returnPhotos.length);
                    if (!files.length) return;
                    void Promise.all(files.map((f) => compressImageFileToDataUrl(f, 480, 0.7))).then((imgs) => {
                      setReturnPhotos((prev) => [...prev, ...imgs].slice(0, 3));
                    });
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
              {returnPhotos.length > 0 && (
                <div className="mt-2 flex gap-2">
                  {returnPhotos.map((src, i) => (
                    <img key={i} src={src} alt="Return proof" className="h-12 w-12 rounded-lg border border-[#E7CED9] object-cover" />
                  ))}
                </div>
              )}
            </div>
            {returnRefundMode === 'UPI' && (
              <div>
                <label className="block text-xs font-semibold text-[#5E4F55]">UPI ID</label>
                <input
                  required
                  value={returnUpiId}
                  onChange={(e) => setReturnUpiId(e.target.value)}
                  placeholder="yourname@okaxis / @ybl"
                  className="mt-1 w-full rounded-xl border border-[#E7CED9] px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReturnOrderTarget(null)}
                className="cursor-pointer rounded-full border border-[#E7CED9] px-4 py-2 text-xs font-semibold text-[#5E4F55]"
              >
                {lang === 'hi' ? 'रद्द करें' : 'Close'}
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-full bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                {lang === 'hi' ? 'पिकअप शेड्यूल करें' : 'Schedule Return Pickup'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating BV Care Bilingual Support Chat Widget */}
      <SupportChatWidget
        orders={orders}
        activePincode={pinInfo?.pincode || pinInput || '847211'}
        onOpenAccount={() => {
          if (!user) {
            onOpenAuth('store');
            return;
          }
          setActiveTab('account');
        }}
        onOpenOffers={() => setActiveTab('offers')}
        onPincodeChecked={(pin) => void handleCheckStorePincode(pin)}
      />

      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-h-[92vh] max-w-4xl overflow-auto rounded-2xl bg-white p-3" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between px-2 py-1">
              <p className="text-sm font-semibold text-[#2B2B2B]">{lightboxImage.title}</p>
              <button onClick={() => setLightboxImage(null)} className="cursor-pointer p-1">
                <X className="h-5 w-5" />
              </button>
            </div>
            <img src={lightboxImage.src} alt={lightboxImage.title} className="max-h-[80vh] w-auto object-contain" />
          </div>
        </div>
      )}
      <Missing12Hub
        open={showHub12}
        context="customer"
        products={products}
        orders={orders}
        onClose={() => setShowHub12(false)}
        onApplyProductImage={(productId, dataUrl) => {
          setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, image: dataUrl } : p)));
        }}
        onOpenAllInOneStore={() => switchStore('bittu_all_in_one')}
        onToast={onToast}
      />
    </div>
  );
}
