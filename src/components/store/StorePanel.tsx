import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Gift,
  Heart,
  HelpCircle,
  Home,
  LayoutGrid,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Truck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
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
import { InvoiceModal } from '../ui/InvoiceModal';
import { SafeImage } from '../ui/SafeImage';
import { CartDrawer } from './CartDrawer';
import { ProductModal } from './ProductModal';

interface StorePanelProps {
  onSwitchPanel: (panel: PanelView) => void;
  onOpenAuth: (panel?: PanelView) => void;
  onToast: (msg: string) => void;
}

const LOCAL_CART_KEY = 'bv_shop_guest_bag';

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
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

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

  // Auto rotate hero banner every 6 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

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

        setProducts(
          dbProducts.length > 0
            ? dbProducts
            : ORIGINAL_CATALOG_PRODUCTS.map((p) => ({ ...p }))
        );
        setCoupons(
          dbCoupons.length > 0
            ? dbCoupons
            : INITIAL_COUPONS.map((c) => ({ ...c }))
        );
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

  useEffect(() => {
    if (!user) {
      try {
        const raw = localStorage.getItem(LOCAL_CART_KEY);
        if (raw) setCartItems(JSON.parse(raw) as CartItem[]);
      } catch {
        setCartItems([]);
      }
      setWishlist([]);
      setOrders([]);
      return;
    }

    let active = true;
    async function loadUserData() {
      const [dbCart, dbWish, dbOrders] = await Promise.all([
        loadCart(user!.uid).catch(() => []),
        loadWishlist(user!.uid).catch(() => []),
        loadCustomerOrders(user!.uid).catch(() => []),
      ]);
      if (!active) return;
      setCartItems(dbCart);
      setWishlist(dbWish);
      setOrders(dbOrders);
    }
    void loadUserData();
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    setPhone(privateInfo?.phone || '');
    setAddress(privateInfo?.address || '');
    setCity(privateInfo?.city || '');
    setPincode(privateInfo?.pincode || '');
  }, [user, privateInfo]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchPrice = p.price <= maxPrice;
      const matchRating = (p.rating ?? 4.8) >= minRating;
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchPrice && matchRating && matchSearch;
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    return list;
  }, [products, selectedCategory, maxPrice, minRating, searchQuery, sortBy]);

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
      await upsertCartItem(user.uid, nextItem, !existing).catch(() => {
        onToast('Saved locally; could not sync bag.');
      });
    } else {
      localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(nextCart));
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
      await upsertCartItem(user.uid, updated, false).catch(() => undefined);
    } else {
      localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(nextCart));
    }
  };

  const handleRemoveCartItem = async (productId: string) => {
    const nextCart = cartItems.filter((i) => i.productId !== productId);
    setCartItems(nextCart);
    if (user) {
      await removeCartItem(user.uid, productId).catch(() => undefined);
    } else {
      localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(nextCart));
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

  const handleCancelOrder = async (orderId: string) => {
    try {
      await updateOrderStatus(orderId, 'cancelled');
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)));
      onToast('Order cancelled.');
    } catch {
      onToast('Only pending orders can be cancelled.');
    }
  };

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
          onClick={() => setSelectedProduct(product)}
        >
          <SafeImage
            src={product.image}
            alt={product.title}
            fallbackLabel={product.title}
            className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {product.highlight && (
            <span className="absolute left-3 top-3 rounded-full bg-gradient-to-r from-[#D41B5B] to-[#FF4D8D] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              {product.highlight}
            </span>
          )}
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
            onClick={() => setSelectedProduct(product)}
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
    <div className="min-h-screen bg-[#FFF7FA] pb-20 text-[#2B2B2B] md:pb-0">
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
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => onSwitchPanel('seller')}
              className="hidden cursor-pointer rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/30 sm:inline-flex"
            >
              Seller Panel (120+)
            </button>
            <button
              onClick={() => onSwitchPanel('admin')}
              className="hidden cursor-pointer rounded-full bg-[#17121A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#2E2235] sm:inline-flex"
            >
              Admin Panel (155+)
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

          {/* Search Bar matching WA8224/WA0056 */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D41B5B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab === 'home' && e.target.value.trim()) setActiveTab('shop');
              }}
              placeholder="Search serums, lipsticks, hair care, combos..."
              className="w-full rounded-full border border-[#F0D5E1] bg-[#FFF8FB] py-2.5 pl-10 pr-4 text-sm text-[#2B2B2B] outline-none transition-colors focus:border-[#D41B5B] focus:bg-white"
            />
          </div>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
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
              <span className="hidden tabular-nums sm:inline">Bag ({bagCount})</span>
              <span className="font-mono sm:hidden">{bagCount}</span>
            </button>
            <button
              type="button"
              onClick={() => (user ? setActiveTab('account') : onOpenAuth('store'))}
              className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#F0D5E1] bg-white px-3.5 text-xs font-semibold text-[#2B2B2B] hover:border-[#D41B5B] sm:flex"
            >
              <User className="h-3.5 w-3.5 text-[#D41B5B]" />
              {user ? profile?.displayName?.split(' ')[0] || 'Account' : 'Sign In'}
            </button>
          </div>
        </div>

        {/* Clean Desktop Sub-Navigation Bar */}
        <div className="hidden border-t border-[#F7E8EF] bg-[#FFFCFD] md:block">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-6 py-2 text-xs font-semibold text-[#5E4F55]">
              {(
                [
                  { id: 'home', label: 'Home' },
                  { id: 'shop', label: 'Shop All' },
                  { id: 'categories', label: 'Categories' },
                  { id: 'offers', label: 'Offers & Coupons' },
                  { id: 'wishlist', label: 'Wishlist' },
                  { id: 'account', label: 'Orders & Account' },
                  { id: 'help', label: 'Help Center' },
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

            <div className="flex items-center gap-4 text-[11px] font-semibold">
              <button
                onClick={() => onSwitchPanel('seller')}
                className="inline-flex cursor-pointer items-center gap-1 text-[#0D7A5F] hover:underline"
              >
                <Store className="h-3.5 w-3.5" />
                Switch to Seller Panel
              </button>
              <button
                onClick={() => onSwitchPanel('admin')}
                className="inline-flex cursor-pointer items-center gap-1 text-[#2E3A87] hover:underline"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Switch to Admin Panel
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ==================== TAB VIEWS ==================== */}
      {activeTab === 'home' && (
        <main className="mx-auto max-w-7xl space-y-10 px-4 py-6 sm:px-6 lg:px-8">
          {/* 1. Original BV Shop Hero Banner Carousel */}
          <section className="relative overflow-hidden rounded-3xl border border-[#F2DCE6] bg-white shadow-md">
            <div className="relative aspect-[16/8.2] min-h-[260px] max-h-[480px] w-full overflow-hidden sm:aspect-[16/6.6]">
              {HERO_SLIDES.map((slide, idx) => (
                <div
                  key={slide.id}
                  className={`absolute inset-0 transition-opacity duration-700 ${
                    idx === heroIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                >
                  <SafeImage
                    src={slide.image}
                    alt={slide.alt}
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
                onClick={() => setHeroIndex((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/80 text-[#2B2B2B] shadow hover:bg-white"
                aria-label="Previous banner"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => setHeroIndex((i) => (i + 1) % HERO_SLIDES.length)}
                className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/80 text-[#2B2B2B] shadow hover:bg-white"
                aria-label="Next banner"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
                {HERO_SLIDES.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() => setHeroIndex(i)}
                    aria-label={`Slide ${i + 1}`}
                    className={`h-2 cursor-pointer rounded-full transition-all ${
                      i === heroIndex ? 'w-7 bg-[#FF5C9E]' : 'w-2 bg-white/70'
                    }`}
                  />
                ))}
              </div>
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
            <div className="grid grid-cols-3 gap-4 sm:grid-cols-5">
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

          {/* 3. Best Sellers Grid */}
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img src={ORIGINAL_ASSETS.iconPink} alt="" className="h-7 w-7 rounded-lg object-cover" />
                <h2 className="font-display text-2xl font-bold text-[#2B2B2B]">Best Sellers</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {(['All', 'Skin Care', 'Makeup', 'Hair Care', 'Combos'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[#D41B5B] text-white'
                        : 'bg-white text-[#5E4F55] ring-1 ring-[#F2DCE6] hover:bg-[#FFF0F6]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {loadingCatalog ? (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-72 animate-pulse rounded-2xl bg-white" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {filteredProducts.slice(0, 8).map(renderProductCard)}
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
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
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
                  min={250}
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

              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setMaxPrice(2000);
                  setMinRating(0);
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
            <p className="mt-1 text-sm text-[#66585E]">Tap any code to copy and apply in your Shopping Bag.</p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {coupons.map((cpn) => (
              <div
                key={cpn.id}
                className="rounded-2xl border border-dashed border-[#D41B5B] bg-gradient-to-br from-[#FFF0F6] to-white p-6"
              >
                <div className="flex items-center justify-between">
                  <Gift className="h-6 w-6 text-[#D41B5B]" />
                  <span className="font-mono text-2xl font-bold text-[#D41B5B]">
                    {cpn.discountPercent}% OFF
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

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <section className="rounded-2xl border border-[#F2DCE6] bg-white p-6 lg:col-span-2">
              <h2 className="font-display text-xl font-bold">Saved Shipping Address</h2>
              <form onSubmit={handleSavePrivateProfile} className="mt-4 space-y-3.5">
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone number"
                  className="w-full rounded-xl border border-[#E7CED9] px-3.5 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                />
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Flat, Street, Area"
                  className="w-full rounded-xl border border-[#E7CED9] px-3.5 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="rounded-xl border border-[#E7CED9] px-3.5 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                  />
                  <input
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="PIN Code"
                    className="rounded-xl border border-[#E7CED9] px-3.5 py-2.5 text-sm outline-none focus:border-[#D41B5B]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full cursor-pointer rounded-full bg-[#D41B5B] py-2.5 text-sm font-semibold text-white hover:bg-[#B8164E]"
                >
                  {savingProfile ? 'Saving...' : 'Save Address'}
                </button>
              </form>
            </section>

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
                  return (
                    <div key={ord.id} className="rounded-2xl border border-[#F2DCE6] bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold">#{ord.orderNumber}</span>
                          <span className="mx-2 text-[#C9A8B7]">·</span>
                          <span className="text-xs text-[#66585E]">{formatDateShort(ord.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => setInvoiceOrder(ord)}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#D41B5B] hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Invoice
                          </button>
                          <span className="rounded-full bg-[#FFF0F6] px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#D41B5B]">
                            {ord.status}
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

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F7E8EF] pt-3 text-sm">
                        <span className="font-mono font-semibold tabular-nums">
                          {formatINR(ord.total)} · {ord.paymentMethod}
                        </span>
                        {ord.status === 'pending' && (
                          <button
                            onClick={() => void handleCancelOrder(ord.id)}
                            className="cursor-pointer text-xs font-medium text-red-600 underline"
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </div>
        </main>
      )}

      {activeTab === 'help' && (
        <main className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-4 py-8 sm:px-6 md:grid-cols-2 lg:px-8">
          <div className="rounded-2xl border border-[#F2DCE6] bg-white p-6">
            <div className="flex items-center gap-2 text-[#D41B5B]">
              <HelpCircle className="h-5 w-5" />
              <h1 className="font-display text-2xl font-bold text-[#2B2B2B]">Help Center</h1>
            </div>
            <div className="mt-4 space-y-4 text-sm">
              {[
                {
                  q: 'When will my order ship?',
                  a: 'All orders are packed within 24 hours and delivered across India in 3–5 business days.',
                },
                {
                  q: 'Do you support Cash on Delivery & UPI?',
                  a: 'Yes! Choose COD, UPI, or Card right inside checkout.',
                },
                {
                  q: 'How do I become a BV Shop Seller?',
                  a: 'Click Seller Panel in the header, sign in with Google, and register your beauty shop.',
                },
              ].map((faq) => (
                <div key={faq.q} className="border-b border-[#F2E0E8] pb-3">
                  <p className="font-semibold text-[#2B2B2B]">{faq.q}</p>
                  <p className="mt-1 text-xs text-[#66585E]">{faq.a}</p>
                </div>
              ))}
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
        reviews={reviews}
        isWishlisted={selectedProduct ? wishSet.has(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(p, q) => void handleAddToCart(p, q)}
        onToggleWishlist={(p) => void handleToggleWishlist(p)}
        onReviewAdded={(r) => setReviews((prev) => [r, ...prev])}
        onRequireAuth={() => onOpenAuth('store')}
        onToast={onToast}
      />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        coupons={coupons}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(pid, delta) => void handleUpdateQty(pid, delta)}
        onRemoveItem={(pid) => void handleRemoveCartItem(pid)}
        onOrderPlaced={(order) => {
          setOrders((prev) => [order, ...prev]);
          setCartItems([]);
          localStorage.removeItem(LOCAL_CART_KEY);
          onToast(`Order #${order.orderNumber} placed!`);
        }}
        onRequireAuth={() => {
          setCartOpen(false);
          onOpenAuth('store');
        }}
        onToast={onToast}
      />

      <InvoiceModal order={invoiceOrder} mode="invoice" onClose={() => setInvoiceOrder(null)} />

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
    </div>
  );
}
