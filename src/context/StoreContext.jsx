import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import {
  HERO_PRODUCT,
  SHOP_CATEGORIES,
  VISION_SHOWCASE_PRODUCTS
} from '../data/products';

const StoreContext = createContext(null);

const CART_STORAGE_KEY = 'thrifts_fits_hershe_cart_v1';
const WISHLIST_STORAGE_KEY = 'thrifts_fits_hershe_wishlist_v1';
const IG_FOLLOW_STORAGE_KEY = 'tfh_ig_follow_10_v1';
const STORE_SYNC_CHANNEL = 'tfh_store_sync_v1';
const STORE_SYNC_STORAGE_KEY = 'tfh_store_sync_ts';
export const OFFICIAL_INSTAGRAM_URL = 'https://www.instagram.com/tnf_hershechoco/';

function parsePriceNumber(val) {
  if (typeof val === 'number') return val;
  const cleaned = String(val || '').replace(/[^0-9.]/g, '');
  return Number(cleaned) || 0;
}

const FALLBACK_PRODUCTS = VISION_SHOWCASE_PRODUCTS.map((p) => ({
  ...p,
  slug:
    p.slug ||
    String(p.fullName || p.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-'),
  fullName: p.fullName || p.name,
  priceNumber: parsePriceNumber(p.price),
  stock: 10,
  variations: [
    {
      id: `${p.id}-default`,
      name: 'Signature Finish',
      colorHex: '#E5B0BC',
      stock: 10,
      image: p.image
    }
  ],
  images: [p.image],
  isFeatured: true,
  isNewArrival: true
}));

const FALLBACK_CATEGORIES = SHOP_CATEGORIES.map((c, idx) => ({
  key: c.key,
  title: c.title,
  description: '',
  image: c.image,
  bg: c.bg,
  fullBleed: Boolean(c.fullBleed),
  sortOrder: idx + 1
}));

export const NO_RETURN_POLICY_COPY =
  'All purchases are final. We do not accept returns, exchanges, or refunds once an order has been confirmed and processed. Customers are responsible for reviewing their selected products, sizes, quantities, shipping information, and order details before completing their purchase. Nothing in this policy limits statutory rights under applicable Hong Kong law.';

export function isGymWearProduct(item) {
  if (!item) return false;
  const cat = String(item.categoryKey || item.category_key || '').toLowerCase();
  const col = String(item.collection || item.collectionKey || '').toLowerCase();
  return cat === 'gym-wear' || col === 'gym-wear' || col === 'gym wear';
}

export function getCollectionMeta(item) {
  if (isGymWearProduct(item)) {
    return { collectionKey: 'gym-wear', collectionLabel: 'GYM WEAR' };
  }
  return { collectionKey: 'thrifts-and-fits', collectionLabel: 'THRFTS & FTS' };
}

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `HK$${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function StoreProvider({ children }) {
  // Router state
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || ''
  }));

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || ''
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to, options = {}) => {
    const url = new URL(to, window.location.origin);
    if (options.replace) {
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    } else {
      window.history.pushState({}, '', url.pathname + url.search + url.hash);
    }
    setLocationState({
      pathname: url.pathname || '/',
      search: url.search || ''
    });
    if (!options.preserveScroll) {
      if (url.hash) {
        window.requestAnimationFrame(() => {
          document.querySelector(url.hash)?.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  }, []);

  // Store catalog & configuration from SQLite API
  const [storeInfo, setStoreInfo] = useState({
    storeName: 'Thrifts & Fits by Hershe',
    shortName: 'Hershe',
    tagline: 'Soft Luxury · Sculptural Modern Craft',
    heroKickerLight: 'Our process.',
    heroKickerBold: 'What we create.',
    heroDescription: HERO_PRODUCT.description,
    shippingFlatFee: 25,
    freeShippingThreshold: 2000,
    contactEmail: 'aeloveu1994@gmail.com',
    contactPhone: '+852 97664217',
    whatsappUrl: 'https://wa.me/85297664217',
    telegramHandle: '@hershe_choco',
    telegramUrl: 'https://t.me/hershe_choco',
    facebookUrl: 'https://www.facebook.com/share/18eHLu4xwj/?mibextid=wwXIfr',
    instagramUrl: 'https://www.instagram.com/tnf_hershechoco/',
    faqs: [],
    policies: {}
  });
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [promotions, setPromotions] = useState([]);
  const [rewardConfig, setRewardConfig] = useState({
    freeShippingMilestone: 3,
    discountMilestone: 10,
    discountType: 'percent',
    discountValue: 15
  });
  const [shippingConfig, setShippingConfig] = useState({
    HK: { enabled: true, label: 'Hong Kong', rate: 25, codEnabled: true },
    PH: { enabled: true, label: 'Philippines', rate: 45, codEnabled: false },
    INTL: { enabled: true, label: 'Other International', rate: 95, codEnabled: false }
  });
  const [supportedCountries, setSupportedCountries] = useState([
    { code: 'HK', name: 'Hong Kong', zone: 'HK' },
    { code: 'PH', name: 'Philippines', zone: 'PH' },
    { code: 'SG', name: 'Singapore', zone: 'INTL' },
    { code: 'JP', name: 'Japan', zone: 'INTL' },
    { code: 'US', name: 'United States', zone: 'INTL' },
    { code: 'GB', name: 'United Kingdom', zone: 'INTL' }
  ]);
  const [paymentMethods, setPaymentMethods] = useState([
    {
      key: 'fps_qr',
      label: 'Bank Transfer QR Code',
      providerName: 'HSBC',
      isMain: true,
      currency: 'HKD',
      merchantLocation: 'Hong Kong',
      qrImage: '/images/fps-hk-qr.jpg',
      accountName: 'Thrifts & Fits by Hershe',
      accountNumber: '+852 97664217',
      requiresReference: true,
      instructions:
        'Scan the HSBC QR code using your supported banking application or transfer the exact amount through FPS. After completing your payment, enter your transaction reference number below.'
    },
    {
      key: 'alipay_fps',
      label: 'Alipay',
      providerName: 'Alipay',
      accountName: 'Thrifts & Fits by Hershe',
      merchantLocation: 'Hong Kong',
      accountNumber: '+852 97664217',
      currency: 'HKD',
      requiresReference: true,
      instructions:
        'Send your exact HKD payment via Alipay or FPS to +852 97664217, then enter your Alipay transaction reference ID below for verification.'
    },
    {
      key: 'mastercard',
      label: 'Mastercard',
      providerName: 'Mastercard',
      accountName: 'Thrifts & Fits by Hershe',
      merchantLocation: 'Hong Kong',
      currency: 'HKD',
      requiresCardForm: true,
      requiresReference: false,
      isGateway: true,
      gatewayReady: false,
      instructions:
        'Enter your Mastercard details below. Card details are validated securely and never stored in our application database.'
    },
    {
      key: 'unionpay',
      label: 'UnionPay',
      providerName: 'UnionPay',
      accountName: 'Thrifts & Fits by Hershe',
      merchantLocation: 'Hong Kong',
      currency: 'HKD',
      requiresReference: false,
      isGateway: true,
      gatewayReady: false,
      instructions:
        'Proceed with UnionPay in HKD through our configured Hong Kong gateway or concierge verification (+852 97664217).'
    },
    {
      key: 'cod',
      label: 'Cash on Delivery',
      requiresReference: false,
      instructions: 'Pay in cash in HKD directly upon delivery or Hong Kong meetup.'
    }
  ]);
  const [loadingStore, setLoadingStore] = useState(true);
  const [igFollowUnlocked, setIgFollowUnlocked] = useState(() => {
    try {
      return window.localStorage.getItem(IG_FOLLOW_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const refreshStore = useCallback(async ({ broadcast = false } = {}) => {
    try {
      const res = await fetch('/api/store', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load store data');
      const data = await res.json();
      if (data.storeInfo) setStoreInfo(data.storeInfo);
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
      if (Array.isArray(data.products)) {
        setProducts(data.products);
        setQuickViewProduct((cur) =>
          cur ? data.products.find((p) => p.id === cur.id) || null : null
        );
      }
      if (Array.isArray(data.promotions)) {
        setPromotions(data.promotions);
      }
      if (data.rewardConfig) {
        setRewardConfig(data.rewardConfig);
      }
      if (data.shippingConfig) {
        setShippingConfig(data.shippingConfig);
      }
      if (Array.isArray(data.supportedCountries)) {
        setSupportedCountries(data.supportedCountries);
      }
      if (Array.isArray(data.paymentMethods)) {
        setPaymentMethods(data.paymentMethods);
      }
      if (broadcast) {
        try {
          window.localStorage.setItem(STORE_SYNC_STORAGE_KEY, String(Date.now()));
        } catch {
          // Ignore storage errors
        }
        try {
          if (typeof window.BroadcastChannel === 'function') {
            const ch = new window.BroadcastChannel(STORE_SYNC_CHANNEL);
            ch.postMessage({ type: 'store-updated', ts: Date.now() });
            ch.close();
          }
        } catch {
          // Ignore BroadcastChannel errors
        }
      }
    } catch {
      // Keep fallback seed inventory if API temporarily unreachable
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshStore();
      }
    };

    const onStorage = (ev) => {
      if (ev.key === STORE_SYNC_STORAGE_KEY) {
        refreshStore();
      }
    };

    let channel = null;
    try {
      if (typeof window.BroadcastChannel === 'function') {
        channel = new window.BroadcastChannel(STORE_SYNC_CHANNEL);
        channel.onmessage = (ev) => {
          if (ev?.data?.type === 'store-updated') {
            refreshStore();
          }
        };
      }
    } catch {
      channel = null;
    }

    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshStore();
      }
    }, 15000);

    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('storage', onStorage);

    return () => {
      window.clearInterval(pollTimer);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('storage', onStorage);
      if (channel) {
        try {
          channel.close();
        } catch {
          // Ignore
        }
      }
    };
  }, [refreshStore]);

  // Persistent Shopping Cart
  const [cart, setCart] = useState(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  // Persistent Wishlist
  const [wishlist, setWishlist] = useState(() => {
    try {
      const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore
    }
  }, [wishlist]);

  // UI overlays & notifications
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, type, id: Date.now() });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  const claimIgFollowDiscount = useCallback(() => {
    setIgFollowUnlocked(true);
    try {
      window.localStorage.setItem(IG_FOLLOW_STORAGE_KEY, '1');
    } catch {
      // Ignore storage error
    }
    showToast('10% Instagram follow discount unlocked for @tnf_hershechoco!');
  }, [showToast]);

  const toggleWishlist = useCallback(
    (productId) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists
          ? prev.filter((id) => id !== productId)
          : [...prev, productId];
        showToast(
          exists ? 'Removed from your saved wishlist.' : 'Saved to your wishlist.'
        );
        return next;
      });
    },
    [showToast]
  );

  // Get live max stock for a product + variation
  const getAvailableStock = useCallback(
    (productId, variationId) => {
      const prod = products.find((p) => p.id === productId);
      if (!prod) return 0;
      if (Array.isArray(prod.variations) && prod.variations.length > 0) {
        const v =
          prod.variations.find((item) => item.id === variationId) || prod.variations[0];
        return Math.max(0, Number(v?.stock || 0));
      }
      return Math.max(0, Number(prod.stock || 0));
    },
    [products]
  );

  const addToCart = useCallback(
    (product, variationId = null, quantity = 1, openDrawer = false) => {
      if (!product) return false;
      const chosenVar =
        Array.isArray(product.variations) && product.variations.length > 0
          ? product.variations.find((v) => v.id === variationId) || product.variations[0]
          : null;

      const resolvedVarId = chosenVar ? chosenVar.id : 'default';
      const maxStock = chosenVar
        ? Math.max(0, Number(chosenVar.stock || 0))
        : Math.max(0, Number(product.stock || 0));

      if (maxStock < 1) {
        showToast('This piece is currently out of stock.', 'error');
        return false;
      }

      const qtyToAdd = Math.max(1, Math.floor(Number(quantity || 1)));
      let capped = false;

      setCart((prev) => {
        const key = `${product.id}::${resolvedVarId}`;
        const existingIdx = prev.findIndex((item) => item.cartKey === key);
        if (existingIdx !== -1) {
          const next = [...prev];
          const desired = next[existingIdx].quantity + qtyToAdd;
          if (desired > maxStock) capped = true;
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: Math.min(maxStock, desired)
          };
          return next;
        }
        if (qtyToAdd > maxStock) capped = true;
        return [
          ...prev,
          {
            cartKey: key,
            productId: product.id,
            slug: product.slug,
            name: product.fullName || product.name,
            categoryKey: product.categoryKey || '',
            collectionKey: getCollectionMeta(product).collectionKey,
            collectionLabel: getCollectionMeta(product).collectionLabel,
            variationId: chosenVar ? chosenVar.id : null,
            variationName: chosenVar ? chosenVar.name : 'Signature Finish',
            price: Number(product.priceNumber ?? parsePriceNumber(product.price)),
            image: chosenVar?.image || product.image,
            quantity: Math.min(maxStock, qtyToAdd)
          }
        ];
      });

      if (capped) {
        showToast(`Maximum available stock (${maxStock}) reached in your bag.`, 'info');
      } else {
        showToast(`Added ${product.fullName || product.name} to your bag.`);
      }
      if (openDrawer) setIsCartOpen(true);
      return true;
    },
    [showToast]
  );

  const updateCartQuantity = useCallback(
    (cartKey, nextQuantity) => {
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.cartKey !== cartKey) return item;
            const qty = Math.floor(Number(nextQuantity || 0));
            if (qty <= 0) return null;
            const maxStock = getAvailableStock(item.productId, item.variationId);
            if (maxStock === 0) return null;
            if (qty > maxStock) {
              showToast(`Only ${maxStock} available in stock.`, 'info');
              return { ...item, quantity: maxStock };
            }
            return { ...item, quantity: qty };
          })
          .filter(Boolean)
      );
    },
    [getAvailableStock, showToast]
  );

  const removeFromCart = useCallback((cartKey) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  // Reconcile cart item prices, names, images & stock with live catalog updates
  const enrichedCart = useMemo(() => {
    return cart
      .map((item) => {
        const liveProd = products.find((p) => p.id === item.productId);
        if (!loadingStore && (!liveProd || liveProd.isArchived)) {
          return null;
        }
        const liveVar =
          liveProd && Array.isArray(liveProd.variations) && liveProd.variations.length > 0
            ? liveProd.variations.find((v) => v.id === item.variationId) ||
              liveProd.variations[0]
            : null;
        const maxStock = getAvailableStock(item.productId, item.variationId);
        const unitPrice = liveProd ? liveProd.priceNumber : Number(item.price || 0);
        const colMeta = getCollectionMeta(liveProd || item);
        const qty =
          maxStock > 0 ? Math.min(item.quantity, maxStock) : item.quantity;
        return {
          ...item,
          name: liveProd ? liveProd.fullName || liveProd.name : item.name,
          slug: liveProd ? liveProd.slug : item.slug,
          categoryKey: liveProd ? liveProd.categoryKey : item.categoryKey || '',
          collectionKey: colMeta.collectionKey,
          collectionLabel: colMeta.collectionLabel,
          variationName: liveVar ? liveVar.name : item.variationName,
          image: liveVar?.image || liveProd?.image || item.image,
          price: unitPrice,
          maxStock,
          quantity: qty,
          lineTotal: Math.round(unitPrice * qty * 100) / 100
        };
      })
      .filter(Boolean);
  }, [cart, products, loadingStore, getAvailableStock]);

  const cartCount = useMemo(
    () => enrichedCart.reduce((sum, item) => sum + item.quantity, 0),
    [enrichedCart]
  );

  const cartSubtotal = useMemo(
    () =>
      Math.round(
        enrichedCart.reduce((sum, item) => sum + item.lineTotal, 0) * 100
      ) / 100,
    [enrichedCart]
  );

  const shippingFee = useMemo(() => {
    if (enrichedCart.length === 0) return 0;
    const freeThreshold = Number(storeInfo.freeShippingThreshold ?? 2000);
    const flat = Number(storeInfo.shippingFlatFee ?? 25);
    return cartSubtotal >= freeThreshold ? 0 : flat;
  }, [enrichedCart.length, cartSubtotal, storeInfo]);

  const searchParams = useMemo(
    () => new URLSearchParams(locationState.search),
    [locationState.search]
  );

  const value = useMemo(
    () => ({
      pathname: locationState.pathname,
      search: locationState.search,
      searchParams,
      navigate,
      storeInfo,
      rewardConfig,
      shippingConfig,
      supportedCountries,
      categories,
      products,
      promotions,
      paymentMethods,
      loadingStore,
      refreshStore,
      cart: enrichedCart,
      cartCount,
      cartSubtotal,
      shippingFee,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      getAvailableStock,
      wishlist,
      toggleWishlist,
      isCartOpen,
      setIsCartOpen,
      isSearchOpen,
      setIsSearchOpen,
      quickViewProduct,
      setQuickViewProduct,
      igFollowUnlocked,
      claimIgFollowDiscount,
      toast,
      showToast
    }),
    [
      locationState.pathname,
      locationState.search,
      searchParams,
      navigate,
      storeInfo,
      rewardConfig,
      shippingConfig,
      supportedCountries,
      categories,
      products,
      promotions,
      paymentMethods,
      loadingStore,
      refreshStore,
      enrichedCart,
      cartCount,
      cartSubtotal,
      shippingFee,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      getAvailableStock,
      wishlist,
      toggleWishlist,
      isCartOpen,
      isSearchOpen,
      quickViewProduct,
      igFollowUnlocked,
      claimIgFollowDiscount,
      toast,
      showToast
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
