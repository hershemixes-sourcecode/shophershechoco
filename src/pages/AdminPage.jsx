import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  NO_RETURN_POLICY_COPY,
  formatCurrency,
  isGymWearProduct,
  useStore
} from '../context/StoreContext';
import { AlertIcon, CheckIcon, CloseIcon } from '../components/Icons';

const TOKEN_KEY = 'tfh_admin_token_v1';

const ORDER_STATUS_OPTIONS = [
  'Pending',
  'Awaiting Payment',
  'Payment Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled'
];

const PAYMENT_STATUS_OPTIONS = [
  'Pending Payment',
  'Pending Verification',
  'Paid',
  'Payment Rejected',
  'Cancelled',
  'Pay on Delivery',
  'Refunded'
];

function emptyProductDraft(defaultCat = 'bowler') {
  return {
    id: '',
    fullName: '',
    name: '',
    categoryKey: defaultCat,
    collection: 'New Arrivals',
    priceNumber: 1450,
    compareAtPrice: '',
    stock: 10,
    badgeTag: 'NEW',
    isFeatured: true,
    isNewArrival: true,
    isArchived: false,
    fullBleed: false,
    material: '',
    dimensions: '',
    description: '',
    shippingInfo: '',
    images: ['/images/hero-pink-bag.png'],
    variations: [
      {
        id: `var-${Date.now()}`,
        name: 'Signature Blush',
        colorHex: '#E5B0BC',
        stock: 10,
        image: '/images/hero-pink-bag.png'
      }
    ]
  };
}

function emptyCategoryDraft(nextSort = 6) {
  return {
    key: '',
    title: '',
    description: '',
    image: '/images/hero-pink-bag.png',
    sortOrder: nextSort
  };
}

function getStockBadgeMeta(product) {
  if (product.isArchived) {
    return { tone: 'out', label: 'Archived' };
  }
  const qty = Number(product.stock || 0);
  if (qty <= 0) {
    return { tone: 'out', label: 'Out of Stock' };
  }
  if (qty <= 3) {
    return { tone: 'warn', label: `Low (${qty})` };
  }
  return { tone: 'in', label: `In Stock (${qty})` };
}

function getPaymentStatusTone(status = '') {
  const s = String(status).toLowerCase();
  if (s === 'paid') return 'in';
  if (s.includes('pending') || s.includes('awaiting') || s.includes('delivery')) {
    return 'warn';
  }
  if (s.includes('reject') || s.includes('cancel') || s.includes('refund')) {
    return 'out';
  }
  return 'neutral';
}

export default function AdminPage() {
  const { refreshStore, showToast, navigate } = useStore();

  const [token, setToken] = useState(() => {
    try {
      return window.sessionStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState('products');
  const [overview, setOverview] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState('');

  // Product Editor Drawer State
  const [editingProduct, setEditingProduct] = useState(null);
  const [productFormError, setProductFormError] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [productCollectionFilter, setProductCollectionFilter] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingProductId, setDeletingProductId] = useState(null);

  // Category Draft & Delete Confirm
  const [catDraft, setCatDraft] = useState(() => emptyCategoryDraft(6));
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [confirmDeleteCatKey, setConfirmDeleteCatKey] = useState(null);

  // Settings Draft
  const [settingsStore, setSettingsStore] = useState(null);
  const [settingsPayments, setSettingsPayments] = useState(null);
  const [settingsRewards, setSettingsRewards] = useState(null);
  const [settingsShipping, setSettingsShipping] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [previewProof, setPreviewProof] = useState(null);

  const loginId = useId();
  const drawerHeadingId = useId();

  const adminFetch = useCallback(
    async (url, options = {}) => {
      const res = await fetch(url, {
        ...options,
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {})
        }
      });
      if (res.status === 401) {
        setToken('');
        try {
          window.sessionStorage.removeItem(TOKEN_KEY);
        } catch {
          // Ignore
        }
        throw new Error('Session expired. Please sign in again.');
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Admin request failed.');
      return data;
    },
    [token]
  );

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const data = await adminFetch('/api/admin/overview');
      setOverview(data);
      setSettingsStore(data.storeInfo || {});
      setSettingsPayments(data.paymentMethods || {});
      setSettingsRewards(
        data.rewardConfig || {
          freeShippingMilestone: 3,
          discountMilestone: 10,
          discountType: 'percent',
          discountValue: 15
        }
      );
      setSettingsShipping(
        data.shippingConfig || {
          HK: { enabled: true, label: 'Hong Kong', rate: 25, codEnabled: true },
          PH: { enabled: true, label: 'Philippines', rate: 45, codEnabled: false },
          INTL: { enabled: true, label: 'Other International', rate: 95, codEnabled: false }
        }
      );
      setLastSyncedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    } catch (err) {
      showToast(err.message || 'Failed to load admin data.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [token, adminFetch, showToast]);

  const syncAdminAndStorefront = useCallback(async () => {
    await Promise.all([loadOverview(), refreshStore({ broadcast: true })]);
  }, [loadOverview, refreshStore]);

  useEffect(() => {
    if (token) {
      loadOverview();
    }
  }, [token, loadOverview]);

  // Close product drawer cleanly on Escape & lock background scroll
  useEffect(() => {
    if (!editingProduct) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (ev) => {
      if (ev.key === 'Escape' && !savingProduct) {
        setEditingProduct(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [editingProduct, savingProduct]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid passcode.');
      setToken(data.token);
      try {
        window.sessionStorage.setItem(TOKEN_KEY, data.token);
      } catch {
        // Ignore
      }
      setPasscode('');
      showToast('Signed in to Store Admin.');
    } catch (err) {
      setLoginError(err.message || 'Sign-in failed.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setToken('');
    setOverview(null);
    setEditingProduct(null);
    try {
      window.sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore
    }
  };

  const handleOrderPatch = async (orderId, patch) => {
    try {
      await adminFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      await syncAdminAndStorefront();
      showToast('Order updated and synced.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUploadFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingImg(true);
    setProductFormError('');
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read image file.'));
        reader.readAsDataURL(file);
      });
      const res = await adminFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl })
      });
      setEditingProduct((prev) => ({
        ...prev,
        images: [...(prev.images || []), res.url]
      }));
      showToast('Product image uploaded.');
    } catch (err) {
      setProductFormError(err.message || 'Upload failed.');
      showToast(err.message || 'Upload failed.', 'error');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    setProductFormError('');

    const fullName = String(editingProduct.fullName || editingProduct.name || '').trim();
    const parsedPrice = Number(editingProduct.priceNumber);
    if (!fullName) {
      setProductFormError('Please enter a product name.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setProductFormError('Please enter a valid HKD price (0 or above).');
      return;
    }

    setSavingProduct(true);
    try {
      await adminFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...editingProduct,
          fullName,
          name: String(editingProduct.name || fullName).trim(),
          priceNumber: parsedPrice,
          compareAtPrice: editingProduct.compareAtPrice
            ? Number(editingProduct.compareAtPrice)
            : null,
          stock: Math.max(0, Math.floor(Number(editingProduct.stock || 0)))
        })
      });
      setEditingProduct(null);
      await syncAdminAndStorefront();
      showToast('Saved & published automatically to the storefront.');
    } catch (err) {
      setProductFormError(err.message || 'Could not save product.');
      showToast(err.message, 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductQuick = async (prod, patch) => {
    try {
      await adminFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({ ...prod, ...patch })
      });
      await syncAdminAndStorefront();
      showToast(
        patch.isArchived ? 'Product archived from storefront.' : 'Product restored to storefront.'
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProduct = async (prodId) => {
    setDeletingProductId(prodId);
    try {
      await adminFetch(`/api/admin/products/${encodeURIComponent(prodId)}`, {
        method: 'DELETE'
      });
      setConfirmDeleteId(null);
      if (editingProduct?.id === prodId) {
        setEditingProduct(null);
      }
      await syncAdminAndStorefront();
      showToast('Product permanently removed from catalog.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeletingProductId(null);
    }
  };

  const handleDeleteCategory = async (catKey) => {
    try {
      await adminFetch(`/api/admin/categories/${encodeURIComponent(catKey)}`, {
        method: 'DELETE'
      });
      setConfirmDeleteCatKey(null);
      if (isEditingCategory && catDraft.key === catKey) {
        setIsEditingCategory(false);
        setCatDraft(emptyCategoryDraft((overview?.categories?.length || 5) + 1));
      }
      await syncAdminAndStorefront();
      showToast('Category deleted.');
    } catch (err) {
      setConfirmDeleteCatKey(null);
      showToast(err.message, 'error');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!String(catDraft.title || '').trim()) {
      showToast('Category title is required.', 'error');
      return;
    }
    setSavingCategory(true);
    try {
      await adminFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify(catDraft)
      });
      setIsEditingCategory(false);
      setCatDraft(emptyCategoryDraft((overview?.categories?.length || 5) + 1));
      await syncAdminAndStorefront();
      showToast('Category updated on storefront.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await adminFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          storeInfo: settingsStore,
          paymentMethods: settingsPayments,
          rewardConfig: settingsRewards,
          shippingConfig: settingsShipping
        })
      });
      await syncAdminAndStorefront();
      showToast('Store settings synced automatically across all pages.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const orders = overview?.orders || [];
  const products = overview?.products || [];
  const categories = overview?.categories || [];
  const customerRewards = overview?.customerRewards || [];
  const rewardTransactions = overview?.rewardTransactions || [];
  const paymentTransactions = overview?.paymentTransactions || [];
  const inquiries = overview?.inquiries || [];
  const subscribers = overview?.subscribers || [];

  const hkCodCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.countryCode === 'HK' &&
          (o.paymentMethodKey === 'cod' || /Cash on Delivery/i.test(o.paymentMethod || ''))
      ).length,
    [orders]
  );

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.orderStatus !== 'Cancelled')
        .reduce((s, o) => s + Number(o.total || 0), 0),
    [orders]
  );

  const lowStockCount = useMemo(
    () => products.filter((p) => !p.isArchived && Number(p.stock || 0) <= 3).length,
    [products]
  );

  const pendingOrdersCount = useMemo(
    () =>
      orders.filter((o) =>
        ['Pending Verification', 'Awaiting Verification', 'Pending Payment'].includes(
          o.paymentStatus
        )
      ).length,
    [orders]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const isGym = isGymWearProduct(p);
      if (productCollectionFilter === 'thrifts' && (isGym || p.isArchived)) return false;
      if (productCollectionFilter === 'gym' && (!isGym || p.isArchived)) return false;
      if (productCollectionFilter === 'archived' && !p.isArchived) return false;
      if (lowStockOnly && (p.isArchived || Number(p.stock || 0) > 3)) return false;
      const q = productSearch.trim().toLowerCase();
      if (q) {
        const hay = `${p.fullName} ${p.name} ${p.slug} ${p.categoryKey} ${p.collection} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, productCollectionFilter, lowStockOnly, productSearch]);

  if (!token) {
    return (
      <div className="admin-surface admin-login-page">
        <div className="admin-login-card">
          <div className="admin-login-badge">Thrifts &amp; Fits by Hershe</div>
          <h1 className="admin-login-title">Store Administration</h1>
          <p className="admin-login-sub">
            Sign in to manage products, pricing in HKD, stock levels, store settings, and customer orders. Changes sync automatically to the live shop.
          </p>

          {loginError && (
            <div className="ecom-alert-banner is-error" role="alert">
              <AlertIcon />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="admin-login-form">
            <div className="form-field">
              <label htmlFor={loginId} className="form-label">
                Administrator Passcode
              </label>
              <div className="password-input-row">
                <input
                  id={loginId}
                  name="passcode"
                  type={showPasscode ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter admin passcode"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="ecom-input"
                />
                <button
                  type="button"
                  className="ecom-secondary-btn password-toggle-btn"
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  aria-pressed={showPasscode}
                  onClick={() => setShowPasscode((s) => !s)}
                >
                  {showPasscode ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="admin-btn-primary admin-signin-btn"
            >
              {loggingIn ? 'Signing In...' : 'Sign In to Dashboard'}
            </button>

            <button
              type="button"
              className="ecom-secondary-btn admin-back-store-btn"
              onClick={() => navigate('/shop')}
            >
              Back to Storefront
            </button>
          </form>
        </div>
      </div>
    );
  }

  const drawerComputedStock = editingProduct
    ? (editingProduct.variations?.length || 0) > 0
      ? editingProduct.variations.reduce(
          (sum, v) => sum + Math.max(0, Number(v.stock || 0)),
          0
        )
      : Math.max(0, Number(editingProduct.stock || 0))
    : 0;

  return (
    <div className="admin-surface admin-page">
      <div className="admin-container">
        {/* Clean Sticky-Style Top Header */}
        <header className="admin-header-bar">
          <div className="admin-header-title-group">
            <div className="admin-meta-pills">
              <span
                className={`admin-db-pill ${
                  overview?.database === 'mysql' ? 'is-mysql' : 'is-sqlite'
                }`}
              >
                {overview?.database === 'mysql'
                  ? 'Hostinger MySQL Live'
                  : 'SQLite Active'}
              </span>
              {lastSyncedAt && (
                <span className="admin-sync-pill">Auto-sync · {lastSyncedAt}</span>
              )}
            </div>
            <h1 className="admin-page-title">Store Administration</h1>
          </div>

          <div className="admin-header-actions">
            <button
              type="button"
              className="admin-btn-primary"
              onClick={() => {
                setProductFormError('');
                setActiveTab('products');
                setEditingProduct(emptyProductDraft(categories[0]?.key || 'bowler'));
              }}
            >
              + New Product
            </button>
            <button
              type="button"
              className="ecom-secondary-btn"
              onClick={() => navigate('/shop')}
            >
              View Shop
            </button>
            <button
              type="button"
              className="ecom-secondary-btn"
              onClick={loadOverview}
              disabled={loadingData}
            >
              {loadingData ? 'Syncing...' : 'Refresh'}
            </button>
            <button
              type="button"
              className="ecom-secondary-btn"
              onClick={handleLogout}
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Clean 4-Metric KPI Overview */}
        <div className="admin-kpi-grid" aria-label="Key store metrics">
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Active Catalog</span>
            <strong className="admin-kpi-value">
              {products.filter((p) => !p.isArchived).length} pieces
            </strong>
            <span className="admin-kpi-sub">
              {lowStockCount > 0 ? `${lowStockCount} low or out of stock` : 'All stock healthy'}
            </span>
          </div>

          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Total Orders</span>
            <strong className="admin-kpi-value">{orders.length}</strong>
            <span className="admin-kpi-sub">
              {pendingOrdersCount > 0
                ? `${pendingOrdersCount} awaiting verification`
                : 'No pending verifications'}
            </span>
          </div>

          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Gross Revenue</span>
            <strong className="admin-kpi-value">{formatCurrency(totalRevenue)}</strong>
            <span className="admin-kpi-sub">HKD excl. cancelled orders</span>
          </div>

          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Loyalty &amp; HK COD</span>
            <strong className="admin-kpi-value">
              {customerRewards.length} buyers
            </strong>
            <span className="admin-kpi-sub">{hkCodCount} Hong Kong COD orders</span>
          </div>
        </div>

        {/* Clean Segmented Navigation Tabs (Scrollable on Mobile) */}
        <div className="admin-tabs-scroll">
          <div className="admin-tabs-bar" role="tablist" aria-label="Admin sections">
            {[
              { id: 'products', label: 'Products', count: products.length },
              { id: 'orders', label: 'Orders', count: orders.length },
              { id: 'categories', label: 'Categories', count: categories.length },
              { id: 'rewards', label: 'Rewards & Shipping', count: customerRewards.length },
              { id: 'settings', label: 'Store & Payments' },
              { id: 'inbox', label: 'Inbox', count: inquiries.length }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`admin-tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="admin-tab-count">{tab.count}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* TAB: PRODUCTS & INVENTORY MANAGEMENT */}
        {activeTab === 'products' && (
          <section className="admin-panel" aria-label="Product catalog and inventory">
            <div className="admin-panel-header">
              <div>
                <h2 className="admin-section-title">Product Catalog &amp; Stock</h2>
                <p className="admin-section-sub">
                  Add, edit, archive, or delete items. Any saved change publishes live across Shop, Gym Wear, Search, and Cart immediately.
                </p>
              </div>
              <button
                type="button"
                className="admin-btn-primary"
                onClick={() => {
                  setProductFormError('');
                  setEditingProduct(emptyProductDraft(categories[0]?.key || 'bowler'));
                }}
              >
                + Add New Product
              </button>
            </div>

            <div className="admin-toolbar-card">
              <div className="admin-search-wrap">
                <label className="sr-only" htmlFor="adm-prod-search">
                  Search products
                </label>
                <input
                  id="adm-prod-search"
                  type="search"
                  placeholder="Search by piece name, SKU, category, or collection..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="ecom-input"
                />
                {productSearch && (
                  <button
                    type="button"
                    className="admin-clear-search-btn"
                    aria-label="Clear search"
                    onClick={() => setProductSearch('')}
                  >
                    <CloseIcon />
                  </button>
                )}
              </div>

              <div className="admin-filter-pills" role="group" aria-label="Collection filter">
                {[
                  { id: 'all', label: `All (${products.length})` },
                  {
                    id: 'thrifts',
                    label: `THRFTS & FTS (${products.filter((p) => !isGymWearProduct(p) && !p.isArchived).length})`
                  },
                  {
                    id: 'gym',
                    label: `Gym Wear (${products.filter((p) => isGymWearProduct(p) && !p.isArchived).length})`
                  },
                  {
                    id: 'archived',
                    label: `Archived (${products.filter((p) => p.isArchived).length})`
                  }
                ].map((flt) => (
                  <button
                    key={flt.id}
                    type="button"
                    className={`admin-filter-chip ${
                      productCollectionFilter === flt.id ? 'is-selected' : ''
                    }`}
                    onClick={() => setProductCollectionFilter(flt.id)}
                  >
                    {flt.label}
                  </button>
                ))}
                <button
                  type="button"
                  className={`admin-filter-chip ${lowStockOnly ? 'is-selected' : ''}`}
                  onClick={() => setLowStockOnly((v) => !v)}
                >
                  Low / Out of Stock ({lowStockCount})
                </button>
              </div>
            </div>

            {/* Desktop Table */}
            <div className="admin-products-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Piece</th>
                    <th>Storefront &amp; Category</th>
                    <th>Price</th>
                    <th>Inventory</th>
                    <th>Status</th>
                    <th className="admin-th-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="admin-empty-msg">
                        No products match your current search or filter.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const stockMeta = getStockBadgeMeta(p);
                      const isGym = isGymWearProduct(p);
                      return (
                        <tr key={p.id}>
                          <td>
                            <div className="admin-prod-cell">
                              <img src={p.image} alt="" width="48" height="48" />
                              <div className="admin-prod-meta">
                                <strong>{p.fullName}</strong>
                                <span>{p.collection}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="admin-store-cell">
                              <span
                                className={`admin-store-badge ${
                                  isGym ? 'is-gym' : 'is-thrifts'
                                }`}
                              >
                                {isGym ? 'GYM WEAR' : 'THRFTS & FTS'}
                              </span>
                              <span className="admin-cat-sub">{p.categoryKey}</span>
                            </div>
                          </td>
                          <td className="admin-tabular">
                            <strong>{formatCurrency(p.priceNumber)}</strong>
                            {p.compareAtPrice ? (
                              <div className="admin-compare-sub">
                                Was {formatCurrency(p.compareAtPrice)}
                              </div>
                            ) : null}
                          </td>
                          <td className="admin-tabular">
                            <strong>{p.stock}</strong> units
                            <div className="admin-compare-sub">
                              {p.variations?.length || 0} variants
                            </div>
                          </td>
                          <td>
                            <span className={`admin-pill is-${stockMeta.tone}`}>
                              {stockMeta.label}
                            </span>
                          </td>
                          <td>
                            <div className="admin-row-btns">
                              <button
                                type="button"
                                className="ecom-secondary-btn"
                                onClick={() => {
                                  setProductFormError('');
                                  setEditingProduct({
                                    ...p,
                                    compareAtPrice: p.compareAtPrice || ''
                                  });
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="ecom-secondary-btn"
                                onClick={() => navigate(`/product/${p.slug}`)}
                              >
                                View
                              </button>
                              <button
                                type="button"
                                className="ecom-secondary-btn"
                                onClick={() =>
                                  handleToggleProductQuick(p, {
                                    isArchived: !p.isArchived
                                  })
                                }
                              >
                                {p.isArchived ? 'Restore' : 'Archive'}
                              </button>
                              {confirmDeleteId === p.id ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={deletingProductId === p.id}
                                    className="ecom-secondary-btn is-danger"
                                    onClick={() => handleDeleteProduct(p.id)}
                                  >
                                    {deletingProductId === p.id ? 'Removing...' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    className="ecom-secondary-btn"
                                    onClick={() => setConfirmDeleteId(null)}
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  className="ecom-secondary-btn is-danger"
                                  onClick={() => setConfirmDeleteId(p.id)}
                                >
                                  Delete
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

            {/* Mobile Product Cards (Clean Stacked Layout below 900px) */}
            <div className="admin-mobile-cards" aria-label="Product list">
              {filteredProducts.length === 0 ? (
                <p className="admin-empty-msg">
                  No products match your current search or filter.
                </p>
              ) : (
                filteredProducts.map((p) => {
                  const stockMeta = getStockBadgeMeta(p);
                  const isGym = isGymWearProduct(p);
                  return (
                    <article key={p.id} className="admin-mobile-prod-card">
                      <div className="admin-mobile-prod-head">
                        <img src={p.image} alt="" width="56" height="56" />
                        <div className="admin-mobile-prod-info">
                          <div className="admin-mobile-badges">
                            <span
                              className={`admin-store-badge ${
                                isGym ? 'is-gym' : 'is-thrifts'
                              }`}
                            >
                              {isGym ? 'GYM WEAR' : 'THRFTS & FTS'}
                            </span>
                            <span className={`admin-pill is-${stockMeta.tone}`}>
                              {stockMeta.label}
                            </span>
                          </div>
                          <strong>{p.fullName}</strong>
                          <span className="admin-tabular">
                            {formatCurrency(p.priceNumber)} · {p.categoryKey}
                          </span>
                        </div>
                      </div>
                      <div className="admin-mobile-card-actions">
                        <button
                          type="button"
                          className="admin-btn-primary"
                          onClick={() => {
                            setProductFormError('');
                            setEditingProduct({
                              ...p,
                              compareAtPrice: p.compareAtPrice || ''
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="ecom-secondary-btn"
                          onClick={() => navigate(`/product/${p.slug}`)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="ecom-secondary-btn"
                          onClick={() =>
                            handleToggleProductQuick(p, {
                              isArchived: !p.isArchived
                            })
                          }
                        >
                          {p.isArchived ? 'Restore' : 'Archive'}
                        </button>
                        {confirmDeleteId === p.id ? (
                          <button
                            type="button"
                            disabled={deletingProductId === p.id}
                            className="ecom-secondary-btn is-danger"
                            onClick={() => handleDeleteProduct(p.id)}
                          >
                            {deletingProductId === p.id ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="ecom-secondary-btn is-danger"
                            onClick={() => setConfirmDeleteId(p.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* TAB: ORDERS & MANUAL PAYMENT VERIFICATION */}
        {activeTab === 'orders' && (
          <section className="admin-panel" aria-label="Customer orders">
            <div className="admin-panel-header">
              <div>
                <h2 className="admin-section-title">Customer Orders &amp; Fulfillment</h2>
                <p className="admin-section-sub">
                  Verify manual FPS / Alipay transfers and update delivery progress. Marking an order Paid automatically updates customer loyalty rewards.
                </p>
              </div>
            </div>

            {orders.length === 0 ? (
              <p className="admin-empty-msg">No customer orders placed yet.</p>
            ) : (
              <div className="admin-orders-stack">
                {orders.map((order) => (
                  <article key={order.id} className="admin-order-card">
                    <div className="admin-order-top">
                      <div>
                        <strong className="admin-order-ref">
                          {order.referenceNumber}
                        </strong>
                        <span
                          className={`admin-pill is-${getPaymentStatusTone(
                            order.paymentStatus
                          )}`}
                        >
                          {order.paymentStatus}
                        </span>
                        <span className="admin-order-date">
                          {new Date(order.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="admin-order-total-chip admin-tabular">
                        {formatCurrency(order.total)}
                      </div>
                    </div>

                    <div className="admin-order-columns">
                      <div>
                        <h4>Customer &amp; Destination</h4>
                        <p>
                          <strong>{order.customerName}</strong>
                        </p>
                        <p>{order.customerEmail}</p>
                        <p>{order.customerPhone}</p>
                        <p className="review-note-line">
                          <strong>{order.countryCode || order.destinationZone || 'N/A'}</strong> ·{' '}
                          {order.addressStreet}, {order.addressCity},{' '}
                          {order.addressProvince} {order.addressPostal}
                        </p>
                      </div>

                      <div>
                        <h4>Payment &amp; Rewards</h4>
                        <p>
                          Method: {order.paymentMethod}{' '}
                          {order.countryCode === 'HK' &&
                            (order.paymentMethodKey === 'cod' ||
                              /Cash on Delivery/i.test(order.paymentMethod || '')) && (
                              <span className="admin-pill is-in">HK COD</span>
                            )}
                        </p>
                        {order.rewardSummary && (
                          <p className="review-note-line">
                            Reward: <strong>{order.rewardSummary}</strong> (
                            {order.qualifyingOrdersAtCheckout || 0} qualifying)
                          </p>
                        )}
                        {order.paymentReference && (
                          <p>
                            Ref #: <code>{order.paymentReference}</code>
                          </p>
                        )}
                        {order.paymentProofImage && (
                          <div className="admin-proof-box">
                            <span className="admin-proof-label">Payment Proof Screenshot:</span>
                            <button
                              type="button"
                              className="admin-proof-thumb-btn"
                              onClick={() =>
                                setPreviewProof({
                                  ref: order.referenceNumber,
                                  method: order.paymentMethod,
                                  total: order.total,
                                  src: order.paymentProofImage
                                })
                              }
                            >
                              <img
                                src={order.paymentProofImage}
                                alt={`Payment proof for ${order.referenceNumber}`}
                              />
                              <span>View Full Screenshot</span>
                            </button>
                          </div>
                        )}
                        <div className="admin-inline-controls">
                          <label className="filter-mini-label">
                            Payment Status
                            <select
                              className="ecom-select"
                              value={order.paymentStatus}
                              onChange={(e) =>
                                handleOrderPatch(order.id, {
                                  paymentStatus: e.target.value
                                })
                              }
                            >
                              {PAYMENT_STATUS_OPTIONS.map((ps) => (
                                <option key={ps} value={ps}>
                                  {ps}
                                </option>
                              ))}
                            </select>
                          </label>

                          {(order.paymentStatus === 'Pending Verification' ||
                            order.paymentStatus === 'Awaiting Verification') && (
                            <button
                              type="button"
                              className="admin-btn-primary admin-verify-btn"
                              onClick={() =>
                                handleOrderPatch(order.id, {
                                  paymentStatus: 'Paid',
                                  orderStatus: 'Payment Confirmed'
                                })
                              }
                            >
                              <CheckIcon />
                              <span>Verify Manual Payment</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4>Fulfillment &amp; Items</h4>
                        <label className="filter-mini-label">
                          Fulfillment Status
                          <select
                            className="ecom-select"
                            value={order.orderStatus}
                            onChange={(e) =>
                              handleOrderPatch(order.id, {
                                orderStatus: e.target.value
                              })
                            }
                          >
                            {ORDER_STATUS_OPTIONS.map((os) => (
                              <option key={os} value={os}>
                                {os}
                              </option>
                            ))}
                          </select>
                        </label>
                        <ul className="admin-order-items-mini">
                          {order.items.map((it, i) => (
                            <li key={i}>
                              {it.quantity}× {it.name} ({it.variationName})
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="admin-sub-box admin-payment-ledger-box">
              <h4>Saved Payment Transactions Ledger ({paymentTransactions.length})</h4>
              {paymentTransactions.length === 0 ? (
                <p className="admin-empty-msg">
                  No payment transactions saved yet.
                </p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>Order Ref</th>
                        <th>Customer</th>
                        <th>Method</th>
                        <th>Amount</th>
                        <th>Ref #</th>
                        <th>Proof Image</th>
                        <th>Status</th>
                        <th>Recorded At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentTransactions.map((ptx) => (
                        <tr key={ptx.id}>
                          <td>
                            <code>{ptx.order_ref}</code>
                          </td>
                          <td>
                            <strong>{ptx.customer_name}</strong>
                            <div className="admin-cat-sub">{ptx.customer_email}</div>
                          </td>
                          <td>{ptx.payment_method_label}</td>
                          <td className="admin-tabular">
                            <strong>{formatCurrency(ptx.amount_hkd)}</strong>
                          </td>
                          <td>
                            <code>{ptx.payment_reference || '—'}</code>
                          </td>
                          <td>
                            {ptx.proof_image_data ? (
                              <button
                                type="button"
                                className="admin-proof-mini-btn"
                                onClick={() =>
                                  setPreviewProof({
                                    ref: ptx.order_ref,
                                    method: ptx.payment_method_label,
                                    total: ptx.amount_hkd,
                                    src: ptx.proof_image_data
                                  })
                                }
                              >
                                <img
                                  src={ptx.proof_image_data}
                                  alt={`Receipt for ${ptx.order_ref}`}
                                  width="36"
                                  height="36"
                                />
                                <span>Inspect</span>
                              </button>
                            ) : (
                              <span className="admin-cat-sub">No upload</span>
                            )}
                          </td>
                          <td>
                            <span
                              className={`admin-pill is-${getPaymentStatusTone(ptx.status)}`}
                            >
                              {ptx.status}
                            </span>
                          </td>
                          <td>{new Date(ptx.created_at).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB: CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="admin-two-col-panels">
            <section className="admin-panel" aria-label="Categories list">
              <div className="admin-panel-header">
                <div>
                  <h2 className="admin-section-title">
                    Categories ({categories.length})
                  </h2>
                  <p className="admin-section-sub">
                    Edit existing categories or create new product groups.
                  </p>
                </div>
              </div>

              <ul className="admin-simple-list">
                {categories.map((c) => (
                  <li key={c.key} className="admin-cat-list-row">
                    <div className="admin-cat-row-main">
                      <img src={c.image} alt="" width="40" height="40" />
                      <div>
                        <strong>{c.title}</strong> <code>{c.key}</code>
                        {c.description && <p>{c.description}</p>}
                      </div>
                    </div>
                    <div className="admin-row-btns">
                      <button
                        type="button"
                        className="ecom-secondary-btn"
                        onClick={() => {
                          setIsEditingCategory(true);
                          setCatDraft({
                            key: c.key,
                            title: c.title || '',
                            description: c.description || '',
                            image: c.image || '/images/hero-pink-bag.png',
                            sortOrder: Number(c.sortOrder || 1)
                          });
                        }}
                      >
                        Edit
                      </button>
                      {confirmDeleteCatKey === c.key ? (
                        <>
                          <button
                            type="button"
                            className="ecom-secondary-btn is-danger"
                            onClick={() => handleDeleteCategory(c.key)}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className="ecom-secondary-btn"
                            onClick={() => setConfirmDeleteCatKey(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="ecom-secondary-btn is-danger"
                          onClick={() => setConfirmDeleteCatKey(c.key)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="admin-panel" aria-label="Category editor">
              <form onSubmit={handleSaveCategory}>
                <div className="admin-panel-header">
                  <div>
                    <h2 className="admin-section-title">
                      {isEditingCategory ? `Edit "${catDraft.key}"` : 'Add New Category'}
                    </h2>
                    <p className="admin-section-sub">
                      Saved categories update storefront filters automatically.
                    </p>
                  </div>
                  {isEditingCategory && (
                    <button
                      type="button"
                      className="ecom-secondary-btn"
                      onClick={() => {
                        setIsEditingCategory(false);
                        setCatDraft(emptyCategoryDraft(categories.length + 1));
                      }}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="adm-cat-title">
                    Category Title
                  </label>
                  <input
                    id="adm-cat-title"
                    type="text"
                    required
                    placeholder="e.g. Evening Clutches"
                    value={catDraft.title}
                    onChange={(e) =>
                      setCatDraft((c) => ({ ...c, title: e.target.value }))
                    }
                    className="ecom-input"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="adm-cat-desc">
                    Description
                  </label>
                  <input
                    id="adm-cat-desc"
                    type="text"
                    value={catDraft.description}
                    onChange={(e) =>
                      setCatDraft((c) => ({ ...c, description: e.target.value }))
                    }
                    className="ecom-input"
                  />
                </div>
                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-label" htmlFor="adm-cat-img">
                      Image URL
                    </label>
                    <input
                      id="adm-cat-img"
                      type="text"
                      value={catDraft.image}
                      onChange={(e) =>
                        setCatDraft((c) => ({ ...c, image: e.target.value }))
                      }
                      className="ecom-input"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="adm-cat-sort">
                      Sort Order
                    </label>
                    <input
                      id="adm-cat-sort"
                      type="number"
                      min="1"
                      value={catDraft.sortOrder}
                      onChange={(e) =>
                        setCatDraft((c) => ({
                          ...c,
                          sortOrder: Number(e.target.value || 1)
                        }))
                      }
                      className="ecom-input"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="admin-btn-primary"
                >
                  {savingCategory
                    ? 'Saving...'
                    : isEditingCategory
                      ? 'Update Category'
                      : 'Add Category'}
                </button>
              </form>
            </section>
          </div>
        )}

        {/* TAB: AUTOMATED REWARDS, SHIPPING ZONES & LEDGER */}
        {activeTab === 'rewards' && settingsRewards && settingsShipping && (
          <div className="admin-rewards-stack">
            <form onSubmit={handleSaveSettings} className="admin-panel">
              <div className="admin-panel-header">
                <div>
                  <h2 className="admin-section-title">
                    Automated Rewards &amp; Shipping Zones
                  </h2>
                  <p className="admin-section-sub">
                    Configure free shipping milestones, loyalty discounts, regional HKD rates, and Hong Kong Cash on Delivery.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="admin-btn-primary"
                >
                  {savingSettings ? 'Saving...' : 'Save Rewards & Shipping'}
                </button>
              </div>

              <div className="admin-sub-box">
                <h4>Order Milestone Rules</h4>
                <div className="form-grid-4">
                  <div className="form-field">
                    <label className="form-label" htmlFor="adm-fs-ms">
                      Free Shipping (Orders)
                    </label>
                    <input
                      id="adm-fs-ms"
                      type="number"
                      min="1"
                      max="50"
                      value={settingsRewards.freeShippingMilestone ?? 3}
                      onChange={(e) =>
                        setSettingsRewards((r) => ({
                          ...r,
                          freeShippingMilestone: Math.max(1, Number(e.target.value) || 3)
                        }))
                      }
                      className="ecom-input"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="adm-disc-ms">
                      Discount Cycle (Orders)
                    </label>
                    <input
                      id="adm-disc-ms"
                      type="number"
                      min="2"
                      max="100"
                      value={settingsRewards.discountMilestone ?? 10}
                      onChange={(e) =>
                        setSettingsRewards((r) => ({
                          ...r,
                          discountMilestone: Math.max(2, Number(e.target.value) || 10)
                        }))
                      }
                      className="ecom-input"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="adm-disc-type">
                      Discount Type
                    </label>
                    <select
                      id="adm-disc-type"
                      className="ecom-select"
                      value={settingsRewards.discountType || 'percent'}
                      onChange={(e) =>
                        setSettingsRewards((r) => ({
                          ...r,
                          discountType: e.target.value
                        }))
                      }
                    >
                      <option value="percent">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (HK$)</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="adm-disc-val">
                      Discount ({settingsRewards.discountType === 'fixed' ? 'HK$' : '%'})
                    </label>
                    <input
                      id="adm-disc-val"
                      type="number"
                      min="0"
                      step="1"
                      value={settingsRewards.discountValue ?? 15}
                      onChange={(e) =>
                        setSettingsRewards((r) => ({
                          ...r,
                          discountValue: Math.max(0, Number(e.target.value) || 0)
                        }))
                      }
                      className="ecom-input"
                    />
                  </div>
                </div>
              </div>

              <div className="admin-sub-box">
                <h4>Destination Rates &amp; COD Policy</h4>
                <div className="admin-zones-grid">
                  {['HK', 'PH', 'INTL'].map((zoneKey) => {
                    const z = settingsShipping[zoneKey] || {
                      enabled: true,
                      label: zoneKey,
                      rate: 0,
                      codEnabled: false
                    };
                    return (
                      <div key={zoneKey} className="admin-zone-card">
                        <div className="admin-zone-head">
                          <strong>{z.label || zoneKey}</strong>
                          <code>{zoneKey}</code>
                        </div>
                        <label className="admin-checkbox-label">
                          <input
                            type="checkbox"
                            checked={Boolean(z.enabled)}
                            onChange={(e) =>
                              setSettingsShipping((prev) => ({
                                ...prev,
                                [zoneKey]: { ...z, enabled: e.target.checked }
                              }))
                            }
                          />
                          <span>Destination shipping active</span>
                        </label>
                        <div className="form-field">
                          <label className="form-label" htmlFor={`adm-rate-${zoneKey}`}>
                            Shipping Rate (HK$)
                          </label>
                          <input
                            id={`adm-rate-${zoneKey}`}
                            type="number"
                            min="0"
                            step="1"
                            value={z.rate ?? 0}
                            onChange={(e) =>
                              setSettingsShipping((prev) => ({
                                ...prev,
                                [zoneKey]: {
                                  ...z,
                                  rate: Math.max(0, Number(e.target.value) || 0)
                                }
                              }))
                            }
                            className="ecom-input"
                          />
                        </div>
                        {zoneKey === 'HK' ? (
                          <label className="admin-checkbox-label">
                            <input
                              type="checkbox"
                              checked={z.codEnabled !== false}
                              onChange={(e) =>
                                setSettingsShipping((prev) => ({
                                  ...prev,
                                  HK: { ...z, codEnabled: e.target.checked }
                                }))
                              }
                            />
                            <span>Enable Cash on Delivery (HK only)</span>
                          </label>
                        ) : (
                          <p className="admin-zone-cod-locked">
                            Cash on Delivery locked to Hong Kong only
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </form>

            <section className="admin-panel">
              <h2 className="admin-section-title">
                Customer Qualifying Progress ({customerRewards.length})
              </h2>
              {customerRewards.length === 0 ? (
                <p className="admin-empty-msg">
                  No paid qualifying orders recorded yet. Mark orders as Paid in the Orders tab to increment loyalty counts.
                </p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Orders</th>
                        <th>Reward Eligibility</th>
                        <th>Zone</th>
                        <th>Total Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerRewards.map((c) => (
                        <tr key={c.customerEmail}>
                          <td>
                            <strong>{c.customerName}</strong>
                          </td>
                          <td>{c.customerEmail}</td>
                          <td>{c.customerPhone || 'Not provided'}</td>
                          <td>
                            <span className="admin-count-pill">{c.qualifyingOrders}</span>
                          </td>
                          <td>
                            <span
                              className={`admin-reward-pill is-${c.rewardTier || 'regular'}`}
                            >
                              {c.eligibleTier}
                            </span>
                          </td>
                          <td>{c.lastCountryCode || c.lastDestination || 'N/A'}</td>
                          <td className="admin-tabular">{formatCurrency(c.totalSpent)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="admin-panel">
              <h2 className="admin-section-title">
                Reward Redemption Ledger ({rewardTransactions.length})
              </h2>
              {rewardTransactions.length === 0 ? (
                <p className="admin-empty-msg">
                  No automated reward transactions recorded yet.
                </p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>Order Ref</th>
                        <th>Customer Email</th>
                        <th>Reward Type</th>
                        <th>Milestone</th>
                        <th>Discount Saved</th>
                        <th>Shipping Waived</th>
                        <th>Status</th>
                        <th>Recorded At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rewardTransactions.map((tx) => (
                        <tr key={tx.id}>
                          <td>
                            <code>{tx.order_ref}</code>
                          </td>
                          <td>{tx.customer_email}</td>
                          <td>{tx.reward_type}</td>
                          <td>{tx.milestone_index}</td>
                          <td className="admin-tabular">
                            {formatCurrency(tx.discount_amount)}
                          </td>
                          <td className="admin-tabular">
                            {formatCurrency(tx.shipping_saved)}
                          </td>
                          <td>
                            <span
                              className={`admin-status-chip is-${(tx.status || '').toLowerCase()}`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td>{new Date(tx.created_at).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB: PAYMENT METHODS & STORE CONFIGURATION */}
        {activeTab === 'settings' && settingsStore && settingsPayments && (
          <form onSubmit={handleSaveSettings} className="admin-panel">
            <div className="admin-panel-header">
              <div>
                <h2 className="admin-section-title">
                  Store Identity, Socials &amp; HKD Payments
                </h2>
                <p className="admin-section-sub">
                  Currency: <strong>HKD (HK$)</strong> · Card Gateway:{' '}
                  <strong>
                    {overview?.cardGatewayConfigured
                      ? 'Active (STRIPE_SECRET_KEY configured)'
                      : 'Configure STRIPE_SECRET_KEY on server for automated card settlement'}
                  </strong>
                </p>
              </div>
              <button
                type="submit"
                disabled={savingSettings}
                className="admin-btn-primary"
              >
                {savingSettings ? 'Saving...' : 'Save Store Configuration'}
              </button>
            </div>

            <div className="admin-two-col-panels">
              {Object.entries(settingsPayments).map(([key, cfg]) => (
                <div key={key} className="admin-sub-box">
                  <label className="filter-checkbox-row admin-pay-toggle">
                    <input
                      type="checkbox"
                      checked={Boolean(cfg.enabled)}
                      onChange={(e) =>
                        setSettingsPayments((prev) => ({
                          ...prev,
                          [key]: { ...prev[key], enabled: e.target.checked }
                        }))
                      }
                    />
                    <strong>{cfg.label}</strong>
                  </label>

                  {'accountName' in cfg && (
                    <div className="form-field">
                      <label className="form-label" htmlFor={`pay-name-${key}`}>
                        Merchant Account Name
                      </label>
                      <input
                        id={`pay-name-${key}`}
                        type="text"
                        value={cfg.accountName || ''}
                        onChange={(e) =>
                          setSettingsPayments((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              accountName: e.target.value
                            }
                          }))
                        }
                        className="ecom-input"
                      />
                    </div>
                  )}

                  {'accountNumber' in cfg && (
                    <div className="form-field">
                      <label className="form-label" htmlFor={`pay-num-${key}`}>
                        FPS / Account Number
                      </label>
                      <input
                        id={`pay-num-${key}`}
                        type="text"
                        value={cfg.accountNumber || ''}
                        onChange={(e) =>
                          setSettingsPayments((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              accountNumber: e.target.value
                            }
                          }))
                        }
                        className="ecom-input"
                      />
                    </div>
                  )}

                  <div className="form-field">
                    <label className="form-label" htmlFor={`pay-inst-${key}`}>
                      Customer Instructions
                    </label>
                    <textarea
                      id={`pay-inst-${key}`}
                      rows={2}
                      value={cfg.instructions || ''}
                      onChange={(e) =>
                        setSettingsPayments((prev) => ({
                          ...prev,
                          [key]: { ...prev[key], instructions: e.target.value }
                        }))
                      }
                      className="ecom-textarea"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="admin-sub-box">
              <h4>Store Contact, Social Links &amp; Brand Copy</h4>
              <div className="form-grid-3">
                <div className="form-field">
                  <label className="form-label" htmlFor="adm-store-name">
                    Store Name
                  </label>
                  <input
                    id="adm-store-name"
                    type="text"
                    value={settingsStore.storeName || ''}
                    onChange={(e) =>
                      setSettingsStore((s) => ({
                        ...s,
                        storeName: e.target.value
                      }))
                    }
                    className="ecom-input"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="adm-store-email">
                    Contact Email
                  </label>
                  <input
                    id="adm-store-email"
                    type="email"
                    value={settingsStore.contactEmail || ''}
                    onChange={(e) =>
                      setSettingsStore((s) => ({
                        ...s,
                        contactEmail: e.target.value
                      }))
                    }
                    className="ecom-input"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="adm-store-phone">
                    Contact Phone / WhatsApp
                  </label>
                  <input
                    id="adm-store-phone"
                    type="text"
                    value={settingsStore.contactPhone || ''}
                    onChange={(e) =>
                      setSettingsStore((s) => ({
                        ...s,
                        contactPhone: e.target.value
                      }))
                    }
                    className="ecom-input"
                  />
                </div>
              </div>

              <div className="form-grid-3">
                <div className="form-field">
                  <label className="form-label" htmlFor="adm-store-ig">
                    Instagram URL
                  </label>
                  <input
                    id="adm-store-ig"
                    type="url"
                    value={settingsStore.instagramUrl || ''}
                    onChange={(e) =>
                      setSettingsStore((s) => ({
                        ...s,
                        instagramUrl: e.target.value
                      }))
                    }
                    className="ecom-input"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="adm-store-fb">
                    Facebook URL
                  </label>
                  <input
                    id="adm-store-fb"
                    type="url"
                    value={settingsStore.facebookUrl || ''}
                    onChange={(e) =>
                      setSettingsStore((s) => ({
                        ...s,
                        facebookUrl: e.target.value
                      }))
                    }
                    className="ecom-input"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="adm-store-tg">
                    Telegram URL
                  </label>
                  <input
                    id="adm-store-tg"
                    type="url"
                    value={settingsStore.telegramUrl || ''}
                    onChange={(e) =>
                      setSettingsStore((s) => ({
                        ...s,
                        telegramUrl: e.target.value
                      }))
                    }
                    className="ecom-input"
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label className="form-label" htmlFor="adm-store-tgh">
                    Telegram Handle
                  </label>
                  <input
                    id="adm-store-tgh"
                    type="text"
                    value={settingsStore.telegramHandle || ''}
                    onChange={(e) =>
                      setSettingsStore((s) => ({
                        ...s,
                        telegramHandle: e.target.value
                      }))
                    }
                    className="ecom-input"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="adm-store-fee">
                    HK Flat Rate Reference (HK$)
                  </label>
                  <input
                    id="adm-store-fee"
                    type="number"
                    min="0"
                    value={settingsStore.shippingFlatFee ?? 25}
                    onChange={(e) =>
                      setSettingsStore((s) => ({
                        ...s,
                        shippingFlatFee: Number(e.target.value || 0)
                      }))
                    }
                    className="ecom-input"
                  />
                </div>
              </div>
            </div>

            <div className="admin-sub-box">
              <h4>Refund, Return &amp; Shipping Policies</h4>
              <div className="form-field">
                <label className="form-label" htmlFor="adm-pol-returns">
                  No Refund and No Return Policy
                </label>
                <textarea
                  id="adm-pol-returns"
                  rows={3}
                  value={settingsStore.policies?.returns ?? NO_RETURN_POLICY_COPY}
                  onChange={(e) =>
                    setSettingsStore((s) => ({
                      ...s,
                      policies: {
                        ...(s.policies || {}),
                        returns: e.target.value
                      }
                    }))
                  }
                  className="ecom-textarea"
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="adm-pol-shipping">
                  Shipping Policy Summary
                </label>
                <textarea
                  id="adm-pol-shipping"
                  rows={2}
                  value={settingsStore.policies?.shipping || ''}
                  onChange={(e) =>
                    setSettingsStore((s) => ({
                      ...s,
                      policies: {
                        ...(s.policies || {}),
                        shipping: e.target.value
                      }
                    }))
                  }
                  className="ecom-textarea"
                />
              </div>
            </div>

            <div className="admin-panel-footer-actions">
              <button
                type="submit"
                disabled={savingSettings}
                className="admin-btn-primary"
              >
                {savingSettings ? 'Saving...' : 'Save Store Configuration'}
              </button>
            </div>
          </form>
        )}

        {/* TAB: CUSTOMER INBOX & NEWSLETTER */}
        {activeTab === 'inbox' && (
          <div className="admin-two-col-panels">
            <section className="admin-panel">
              <h2 className="admin-section-title">
                Customer Inquiries ({inquiries.length})
              </h2>
              {inquiries.length === 0 ? (
                <p className="admin-empty-msg">No inquiries received yet.</p>
              ) : (
                <ul className="admin-simple-list">
                  {inquiries.map((inq) => (
                    <li key={inq.id}>
                      <strong>{inq.subject}</strong> · {inq.name} ({inq.email})
                      <p>{inq.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="admin-panel">
              <h2 className="admin-section-title">
                Newsletter Subscribers ({subscribers.length})
              </h2>
              {subscribers.length === 0 ? (
                <p className="admin-empty-msg">No subscribers yet.</p>
              ) : (
                <ul className="admin-simple-list">
                  {subscribers.map((sub) => (
                    <li key={sub.id}>
                      <strong>{sub.email}</strong> ·{' '}
                      <span>
                        {new Date(sub.created_at).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>

      {/* SLIDE-OVER DRAWER: ADD / EDIT PRODUCT */}
      {editingProduct && (
        <div
          className="admin-drawer-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingProduct) {
              setEditingProduct(null);
            }
          }}
        >
          <div
            className="admin-drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={drawerHeadingId}
          >
            <div className="admin-drawer-header">
              <div className="admin-drawer-preview">
                <img
                  src={editingProduct.images?.[0] || '/images/hero-pink-bag.png'}
                  alt=""
                  width="52"
                  height="52"
                />
                <div>
                  <span className="admin-drawer-kicker">
                    {isGymWearProduct(editingProduct)
                      ? 'Gym Wear Storefront'
                      : 'THRFTS & FTS Storefront'}
                  </span>
                  <h2 id={drawerHeadingId} className="admin-drawer-title">
                    {editingProduct.id
                      ? editingProduct.fullName || 'Edit Product'
                      : 'Create New Product'}
                  </h2>
                  <span className="admin-drawer-meta admin-tabular">
                    {formatCurrency(editingProduct.priceNumber || 0)} · {drawerComputedStock}{' '}
                    in stock
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="admin-drawer-close"
                aria-label="Close product editor"
                disabled={savingProduct}
                onClick={() => setEditingProduct(null)}
              >
                <CloseIcon />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="admin-drawer-form">
              <div className="admin-drawer-body">
                {productFormError && (
                  <div className="ecom-alert-banner is-error" role="alert">
                    <AlertIcon />
                    <span>{productFormError}</span>
                  </div>
                )}

                <div className="admin-sub-box">
                  <h4>Product Identity</h4>
                  <div className="form-grid-2">
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-full-name">
                        Full Product Name
                      </label>
                      <input
                        id="ed-full-name"
                        type="text"
                        required
                        placeholder="e.g. Sculpted Leather Tote"
                        value={editingProduct.fullName}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            fullName: e.target.value,
                            name: p.name || e.target.value
                          }))
                        }
                        className="ecom-input"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-short-name">
                        Short Editorial Name
                      </label>
                      <input
                        id="ed-short-name"
                        type="text"
                        placeholder="Optional short title"
                        value={editingProduct.name}
                        onChange={(e) =>
                          setEditingProduct((p) => ({ ...p, name: e.target.value }))
                        }
                        className="ecom-input"
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-storefront">
                        Storefront Destination
                      </label>
                      <select
                        id="ed-storefront"
                        className="ecom-select"
                        value={
                          isGymWearProduct(editingProduct)
                            ? 'Gym Wear'
                            : 'THRFTS & FTS'
                        }
                        onChange={(e) => {
                          const targetStore = e.target.value;
                          if (targetStore === 'Gym Wear') {
                            setEditingProduct((p) => ({
                              ...p,
                              categoryKey: 'gym-wear',
                              collection: 'Gym Wear'
                            }));
                          } else {
                            setEditingProduct((p) => ({
                              ...p,
                              categoryKey:
                                p.categoryKey === 'gym-wear'
                                  ? categories.find((c) => c.key !== 'gym-wear')?.key ||
                                    'bowler'
                                  : p.categoryKey,
                              collection:
                                p.collection === 'Gym Wear'
                                  ? 'New Arrivals'
                                  : p.collection
                            }));
                          }
                        }}
                      >
                        <option value="THRFTS & FTS">THRFTS &amp; FTS Shop (/shop)</option>
                        <option value="Gym Wear">
                          Gym Wear Store (/others/gym-wear/shop)
                        </option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-category">
                        Category
                      </label>
                      <select
                        id="ed-category"
                        className="ecom-select"
                        value={editingProduct.categoryKey}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            categoryKey: e.target.value
                          }))
                        }
                      >
                        {categories.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="admin-sub-box">
                  <h4>HKD Pricing &amp; Inventory</h4>
                  <div className="form-grid-3">
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-price">
                        Price (HK$)
                      </label>
                      <input
                        id="ed-price"
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={editingProduct.priceNumber}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            priceNumber: e.target.value
                          }))
                        }
                        className="ecom-input"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-compare">
                        Compare-At Price (HK$)
                      </label>
                      <input
                        id="ed-compare"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Optional"
                        value={editingProduct.compareAtPrice || ''}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            compareAtPrice: e.target.value
                          }))
                        }
                        className="ecom-input"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-stock">
                        Stock{' '}
                        {(editingProduct.variations?.length || 0) > 0
                          ? '(Summed)'
                          : '(Base)'}
                      </label>
                      <input
                        id="ed-stock"
                        type="number"
                        min="0"
                        disabled={(editingProduct.variations?.length || 0) > 0}
                        value={drawerComputedStock}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            stock: Math.max(
                              0,
                              Math.floor(Number(e.target.value || 0))
                            )
                          }))
                        }
                        className="ecom-input"
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-collection">
                        Collection Label
                      </label>
                      <input
                        id="ed-collection"
                        type="text"
                        value={editingProduct.collection}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            collection: e.target.value
                          }))
                        }
                        className="ecom-input"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-badge">
                        Badge Tag
                      </label>
                      <input
                        id="ed-badge"
                        type="text"
                        placeholder="NEW, BESTSELLER, LIMITED"
                        value={editingProduct.badgeTag || ''}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            badgeTag: e.target.value
                          }))
                        }
                        className="ecom-input"
                      />
                    </div>
                  </div>

                  <div className="admin-checkbox-strip">
                    <label className="filter-checkbox-row">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.isFeatured)}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            isFeatured: e.target.checked
                          }))
                        }
                      />
                      <span>Featured on Homepage</span>
                    </label>
                    <label className="filter-checkbox-row">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.isNewArrival)}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            isNewArrival: e.target.checked
                          }))
                        }
                      />
                      <span>New Arrival</span>
                    </label>
                    <label className="filter-checkbox-row">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.isArchived)}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            isArchived: e.target.checked
                          }))
                        }
                      />
                      <span>Archived (Hidden from Shop)</span>
                    </label>
                  </div>
                </div>

                <div className="admin-sub-box">
                  <h4>Materials, Sizing &amp; Description</h4>
                  <div className="form-grid-2">
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-material">
                        Material / Composition
                      </label>
                      <input
                        id="ed-material"
                        type="text"
                        value={editingProduct.material}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            material: e.target.value
                          }))
                        }
                        className="ecom-input"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label" htmlFor="ed-dims">
                        Dimensions / Sizing
                      </label>
                      <input
                        id="ed-dims"
                        type="text"
                        value={editingProduct.dimensions}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            dimensions: e.target.value
                          }))
                        }
                        className="ecom-input"
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="ed-desc">
                      Description
                    </label>
                    <textarea
                      id="ed-desc"
                      rows={3}
                      value={editingProduct.description}
                      onChange={(e) =>
                        setEditingProduct((p) => ({
                          ...p,
                          description: e.target.value
                        }))
                      }
                      className="ecom-textarea"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="ed-ship">
                      Shipping Notes
                    </label>
                    <textarea
                      id="ed-ship"
                      rows={2}
                      placeholder="Optional item shipping notes"
                      value={editingProduct.shippingInfo || ''}
                      onChange={(e) =>
                        setEditingProduct((p) => ({
                          ...p,
                          shippingInfo: e.target.value
                        }))
                      }
                      className="ecom-textarea"
                    />
                  </div>
                </div>

                <div className="admin-sub-box">
                  <h4>Product Images</h4>
                  <div className="admin-images-strip">
                    {(editingProduct.images || []).map((img, idx) => (
                      <div key={`${img}-${idx}`} className="admin-img-chip">
                        <img src={img} alt="" width="68" height="68" />
                        <button
                          type="button"
                          aria-label={`Remove image ${idx + 1}`}
                          onClick={() =>
                            setEditingProduct((p) => ({
                              ...p,
                              images: p.images.filter((_, i) => i !== idx)
                            }))
                          }
                        >
                          <CloseIcon />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="admin-img-upload-controls">
                    <label className="ecom-secondary-btn admin-file-btn">
                      {uploadingImg ? 'Uploading...' : 'Upload Image File'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        onChange={handleUploadFile}
                      />
                    </label>
                    <input
                      type="text"
                      aria-label="Paste image path or URL"
                      placeholder="Or paste image path (/images/...)"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      className="ecom-input"
                    />
                    <button
                      type="button"
                      className="ecom-secondary-btn"
                      onClick={() => {
                        if (!newImageUrl.trim()) return;
                        setEditingProduct((p) => ({
                          ...p,
                          images: [...(p.images || []), newImageUrl.trim()]
                        }));
                        setNewImageUrl('');
                      }}
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                <div className="admin-sub-box">
                  <div className="admin-panel-header">
                    <h4>Color / Finish Variations &amp; Stock</h4>
                    <button
                      type="button"
                      className="ecom-secondary-btn"
                      onClick={() =>
                        setEditingProduct((p) => ({
                          ...p,
                          variations: [
                            ...(p.variations || []),
                            {
                              id: `var-${Date.now()}`,
                              name: 'New Finish',
                              colorHex: '#E5B0BC',
                              stock: 5,
                              image:
                                p.images?.[0] || '/images/hero-pink-bag.png'
                            }
                          ]
                        }))
                      }
                    >
                      + Add Variation
                    </button>
                  </div>

                  {(editingProduct.variations || []).map((v, idx) => (
                    <div key={v.id} className="admin-variation-row">
                      <input
                        type="text"
                        aria-label={`Variation ${idx + 1} name`}
                        placeholder="Finish Name"
                        value={v.name}
                        onChange={(e) => {
                          const next = [...editingProduct.variations];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setEditingProduct((p) => ({ ...p, variations: next }));
                        }}
                        className="ecom-input"
                      />
                      <input
                        type="color"
                        aria-label={`Variation ${idx + 1} color`}
                        value={v.colorHex || '#E5B0BC'}
                        onChange={(e) => {
                          const next = [...editingProduct.variations];
                          next[idx] = {
                            ...next[idx],
                            colorHex: e.target.value
                          };
                          setEditingProduct((p) => ({ ...p, variations: next }));
                        }}
                        className="admin-color-picker"
                      />
                      <input
                        type="number"
                        min="0"
                        aria-label={`Variation ${idx + 1} stock`}
                        placeholder="Stock"
                        value={v.stock}
                        onChange={(e) => {
                          const next = [...editingProduct.variations];
                          next[idx] = {
                            ...next[idx],
                            stock: Math.max(0, Number(e.target.value || 0))
                          };
                          setEditingProduct((p) => ({ ...p, variations: next }));
                        }}
                        className="ecom-input admin-stock-input"
                      />
                      <input
                        type="text"
                        aria-label={`Variation ${idx + 1} image URL`}
                        placeholder="Variant image URL"
                        value={v.image || ''}
                        onChange={(e) => {
                          const next = [...editingProduct.variations];
                          next[idx] = { ...next[idx], image: e.target.value };
                          setEditingProduct((p) => ({ ...p, variations: next }));
                        }}
                        className="ecom-input"
                      />
                      <button
                        type="button"
                        className="ecom-secondary-btn is-danger"
                        onClick={() =>
                          setEditingProduct((p) => ({
                            ...p,
                            variations: p.variations.filter((_, i) => i !== idx)
                          }))
                        }
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="admin-drawer-footer">
                <button
                  type="button"
                  disabled={savingProduct}
                  className="ecom-secondary-btn"
                  onClick={() => setEditingProduct(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="admin-btn-primary"
                >
                  {savingProduct ? 'Saving & Syncing...' : 'Save & Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT PROOF SCREENSHOT LIGHTBOX */}
      {previewProof && (
        <div
          className="admin-proof-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Payment proof screenshot for ${previewProof.ref}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewProof(null);
          }}
        >
          <div className="admin-proof-modal-card">
            <div className="admin-drawer-header">
              <div>
                <span className="admin-drawer-kicker">{previewProof.method}</span>
                <h3 className="admin-drawer-title">
                  Proof · {previewProof.ref} ({formatCurrency(previewProof.total)})
                </h3>
              </div>
              <button
                type="button"
                className="admin-drawer-close"
                aria-label="Close payment screenshot"
                onClick={() => setPreviewProof(null)}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="admin-proof-modal-body">
              <img
                src={previewProof.src}
                alt={`Full payment proof for ${previewProof.ref}`}
                className="admin-proof-full-img"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
