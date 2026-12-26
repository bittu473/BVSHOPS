import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type AppLang = 'en' | 'hi';

const LANG_KEY = 'bv_shop_lang';

const DICTIONARY: Record<string, { en: string; hi: string }> = {
  searchPlaceholder: {
    en: 'Search serums, lipsticks, hair care, combos...',
    hi: 'सीरम, लिपस्टिक, हेयर केयर, कॉम्बो खोजें...',
  },
  home: { en: 'Home', hi: 'होम' },
  shopAll: { en: 'Shop All', hi: 'सभी प्रोडक्ट' },
  shop: { en: 'Shop', hi: 'शॉप' },
  categories: { en: 'Categories', hi: 'कैटेगरी' },
  offersCoupons: { en: 'Offers & Coupons', hi: 'ऑफ़र व कूपन' },
  wishlist: { en: 'Wishlist', hi: 'विशलिस्ट' },
  ordersAccount: { en: 'Orders & Account', hi: 'ऑर्डर व खाता' },
  account: { en: 'Account', hi: 'खाता' },
  helpCenter: { en: 'Help Center', hi: 'सहायता केंद्र' },
  signIn: { en: 'Sign In', hi: 'साइन इन' },
  bag: { en: 'Bag', hi: 'बैग' },
  shopByCategory: { en: 'Shop by Category', hi: 'कैटेगरी के अनुसार खरीदें' },
  seeAll: { en: 'See All →', hi: 'सभी देखें →' },
  bestSellers: { en: 'Best Sellers', hi: 'बेस्ट सेलर्स' },
  shopNow: { en: 'Shop Now →', hi: 'अभी खरीदें →' },
  exploreAll: { en: 'Explore All', hi: 'सभी देखें' },
  products: { en: 'Products', hi: 'प्रोडक्ट' },
  deliveryTo: { en: 'Deliver to', hi: 'डिलीवरी स्थान' },
  check: { en: 'Check', hi: 'चेक करें' },
  deliveryBy: { en: 'Delivery by', hi: 'डिलीवरी तारीख' },
  codAvailable: { en: 'COD Available', hi: 'कैश ऑन डिलीवरी उपलब्ध' },
  freeShipping: { en: 'FREE SHIPPING', hi: 'फ्री शिपिंग' },
  addToBag: { en: 'Add to Bag', hi: 'बैग में डालें' },
  proceedCheckout: { en: 'Proceed to Checkout', hi: 'चेकआउट पर जाएं' },
  applyCoupon: { en: 'Apply Promo Code', hi: 'कूपन कोड लगाएं' },
  apply: { en: 'Apply', hi: 'लगाएं' },
  trackLive: { en: 'Live Track & Map', hi: 'लाइव ट्रैक और मैप' },
  cancelOrder: { en: 'Cancel Order', hi: 'ऑर्डर रद्द करें' },
  returnOrder: { en: 'Return / Refund', hi: 'रिटर्न / रिफ़ंड' },
  invoice: { en: 'Invoice', hi: 'इनवॉइस' },
  orderTracking: { en: 'Order Tracking', hi: 'ऑर्डर ट्रैकिंग' },
  savedAddress: { en: 'Saved Shipping Address', hi: 'सेव किया गया पता' },
  saveAddress: { en: 'Save Address', hi: 'पता सेव करें' },
  customerReviews: { en: 'Customer Reviews', hi: 'ग्राहक रिव्यू' },
  postReview: { en: 'Post Review', hi: 'रिव्यू भेजें' },
  addPhotos: { en: 'Add Photos (up to 3)', hi: 'फ़ोटो जोड़ें (अधिकतम 3)' },
  supportChat: { en: 'BV Care Chat', hi: 'BV केयर चैट' },
  sellerPanel: { en: 'Switch to Seller Panel', hi: 'सेलर पैनल खोलें' },
  adminPanel: { en: 'Switch to Admin Panel', hi: 'एडमिन पैनल खोलें' },
  resetFilters: { en: 'Reset All Filters', hi: 'फ़िल्टर रीसेट करें' },
};

interface LanguageContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
  t: (key: keyof typeof DICTIONARY) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore storage error
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'hi' : 'en');
  }, [lang, setLang]);

  const t = useCallback(
    (key: keyof typeof DICTIONARY) => {
      const entry = DICTIONARY[key];
      if (!entry) return String(key);
      return lang === 'hi' ? entry.hi : entry.en;
    },
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, toggleLang, t }),
    [lang, setLang, toggleLang, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
