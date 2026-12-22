import React, { useCallback, useEffect, useId, useState } from 'react';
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

  const [activeTab, setActiveTab] = useState('orders');
  const [overview, setOverview] = useState(null);
  const [loadingData, setLoadingData] = useState(false);

  // Product Editor State
  const [editingProduct, setEditingProduct] = useState(null);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [productCollectionFilter, setProductCollectionFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingProductId, setDeletingProductId] = useState(null);

  // Category Draft
  const [catDraft, setCatDraft] = useState({
    key: '',
    title: '',
    description: '',
    image: '/images/hero-pink-bag.png',
    sortOrder: 6
  });

  // Settings Draft
  const [settingsStore, setSettingsStore] = useState(null);
  const [settingsPayments, setSettingsPayments] = useState(null);
  const [settingsRewards, setSettingsRewards] = useState(null);
  const [settingsShipping, setSettingsShipping] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const loginId = useId();

  const adminFetch = useCallback(
    async (url, options = {}) => {
      const res = await fetch(url, {
        ...options,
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
    } catch (err) {
      showToast(err.message || 'Failed to load admin data.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [token, adminFetch, showToast]);

  useEffect(() => {
    if (token) {
      loadOverview();
    }
  }, [token, loadOverview]);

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
    try {
      window.sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore
    }
  };

  // Order status & manual payment verification
  const handleOrderPatch = async (orderId, patch) => {
    try {
      await adminFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      await Promise.all([loadOverview(), refreshStore()]);
      showToast('Order updated.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Image file upload -> base64 -> /api/admin/upload
  const handleUploadFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingImg(true);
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
      showToast(err.message || 'Upload failed.', 'error');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingProduct(true);
    try {
      await adminFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...editingProduct,
          name: editingProduct.name || editingProduct.fullName,
          priceNumber: Number(editingProduct.priceNumber || 0),
          compareAtPrice: editingProduct.compareAtPrice
            ? Number(editingProduct.compareAtPrice)
            : null,
          stock: Number(editingProduct.stock || 0)
        })
      });
      setEditingProduct(null);
      await Promise.all([loadOverview(), refreshStore()]);
      showToast('Product saved and published to storefront.');
    } catch (err) {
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
      await Promise.all([loadOverview(), refreshStore()]);
      showToast('Product updated.');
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
      await Promise.all([loadOverview(), refreshStore()]);
      showToast('Product deleted.');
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
      await Promise.all([loadOverview(), refreshStore()]);
      showToast('Category deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify(catDraft)
      });
      setCatDraft({
        key: '',
        title: '',
        description: '',
        image: '/images/hero-pink-bag.png',
        sortOrder: (overview?.categories?.length || 5) + 1
      });
      await Promise.all([loadOverview(), refreshStore()]);
      showToast('Category saved.');
    } catch (err) {
      showToast(err.message, 'error');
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
      await Promise.all([loadOverview(), refreshStore()]);
      showToast('Store, rewards & shipping settings saved.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  if (!token) {
    return (
      <div className="ecom-page admin-login-page">
        <div className="admin-login-card">
          <span className="detail-kicker">Store Management</span>
          <h1 className="subpage-serif-heading">Hershe Admin Portal</h1>
          <p className="admin-login-sub">
            Sign in with your administrator passcode to manage products,
            inventory, promotions, payment methods, and customer orders.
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
              className="ecom-primary-btn admin-signin-btn"
            >
              {loggingIn ? 'Signing In...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const orders = overview?.orders || [];
  const products = overview?.products || [];
  const categories = overview?.categories || [];
  const customerRewards = overview?.customerRewards || [];
  const rewardTransactions = overview?.rewardTransactions || [];
  const inquiries = overview?.inquiries || [];
  const subscribers = overview?.subscribers || [];
  const hkCodCount = orders.filter(
    (o) =>
      o.countryCode === 'HK' &&
      (o.paymentMethodKey === 'cod' || /Cash on Delivery/i.test(o.paymentMethod || ''))
  ).length;

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .reduce((s, o) => s + Number(o.total || 0), 0);

  const filteredProducts = products.filter((p) => {
    const isGym = isGymWearProduct(p);
    if (productCollectionFilter === 'thrifts' && (isGym || p.isArchived)) return false;
    if (productCollectionFilter === 'gym' && (!isGym || p.isArchived)) return false;
    if (productCollectionFilter === 'archived' && !p.isArchived) return false;
    const q = productSearch.trim().toLowerCase();
    if (q) {
      const hay = `${p.fullName} ${p.name} ${p.slug} ${p.categoryKey} ${p.collection} ${p.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="ecom-page admin-page">
      <div className="admin-container">
        <header className="admin-header-bar">
          <div>
            <span className="detail-kicker">
              Thrifts &amp; Fits by Hershe ·{' '}
              {overview?.database === 'mysql' ? 'Hostinger MySQL Connected' : 'SQLite Local DB'}
            </span>
            <h1 className="subpage-serif-heading">Store Administration</h1>
          </div>
          <div className="admin-header-actions">
            <button
              type="button"
              className="ecom-secondary-btn"
              onClick={() => navigate('/shop')}
            >
              View Storefront
            </button>
            <button
              type="button"
              className="ecom-secondary-btn"
              onClick={loadOverview}
            >
              {loadingData ? 'Refreshing...' : 'Refresh'}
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

        {/* KPI Metrics Strip */}
        <div className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <span>Total Orders</span>
            <strong>{orders.length}</strong>
          </div>
          <div className="admin-kpi-card">
            <span>Active Revenue</span>
            <strong>{formatCurrency(totalRevenue)}</strong>
          </div>
          <div className="admin-kpi-card">
            <span>Catalog Products</span>
            <strong>
              {products.filter((p) => !p.isArchived).length} active /{' '}
              {products.length} total
            </strong>
          </div>
          <div className="admin-kpi-card">
            <span>HK COD &amp; Tracked Loyalty</span>
            <strong>
              {hkCodCount} HK COD · {customerRewards.length} buyers
            </strong>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="admin-tabs-bar" role="tablist" aria-label="Admin sections">
          {[
            { id: 'orders', label: `Orders (${orders.length})` },
            { id: 'rewards', label: `Rewards & Shipping (${customerRewards.length})` },
            { id: 'products', label: `Products & Stock (${products.length})` },
            { id: 'categories', label: 'Categories' },
            { id: 'settings', label: 'Payments & Store Config' },
            { id: 'inbox', label: `Customer Inbox (${inquiries.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`admin-tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: ORDERS & MANUAL PAYMENT VERIFICATION */}
        {activeTab === 'orders' && (
          <section className="admin-panel">
            <h2 className="ecom-legend">Customer Orders &amp; Fulfillment</h2>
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
                        <span className="admin-order-date">
                          {new Date(order.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="admin-order-total-chip">
                        {formatCurrency(order.total)}
                      </div>
                    </div>

                    <div className="admin-order-columns">
                      <div>
                        <h4>Customer</h4>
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
                              <span className="stock-status-pill is-in">HK COD</span>
                            )}
                        </p>
                        {order.rewardSummary && (
                          <p className="review-note-line">
                            Reward: <strong>{order.rewardSummary}</strong> ({order.qualifyingOrdersAtCheckout || 0} qualifying)
                          </p>
                        )}
                        {order.paymentReference && (
                          <p>
                            Ref #: <code>{order.paymentReference}</code>
                          </p>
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
                              className="ecom-primary-btn admin-verify-btn"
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
                        <h4>Order Status &amp; Items</h4>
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
          </section>
        )}

        {/* TAB 2: AUTOMATED REWARDS, SHIPPING ZONES & LEDGER */}
        {activeTab === 'rewards' && settingsRewards && settingsShipping && (
          <div className="admin-rewards-stack">
            <form onSubmit={handleSaveSettings} className="admin-panel">
              <div className="admin-panel-header">
                <div>
                  <h2 className="ecom-legend">
                    Automated Order Rewards &amp; Shipping Zones
                  </h2>
                  <p className="payment-section-sub">
                    Manual promo codes are permanently disabled. Configure milestone counts,
                    10-order loyalty discount, destination rates, and Hong Kong COD availability.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="ecom-primary-btn"
                >
                  {savingSettings ? 'Saving...' : 'Save Reward & Shipping Config'}
                </button>
              </div>

              <div className="admin-sub-box">
                <h4>10-Order Milestone Discount &amp; Order Milestones</h4>
                <div className="form-grid-4">
                  <div className="form-field">
                    <label className="form-label" htmlFor="adm-fs-ms">
                      Free Shipping Milestone (Orders)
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
                      Discount Milestone Cycle (Orders)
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
                      10-Order Discount Type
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
                      Discount Value (
                      {settingsRewards.discountType === 'fixed' ? 'HK$' : '%'})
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
                <h4>Shipping Zone Rates &amp; HK-Only COD Rule</h4>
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
                          Destination shipping active
                        </label>
                        <div className="form-field">
                          <label className="form-label">Shipping Rate (HK$)</label>
                          <input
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
                            Enable Cash on Delivery (Hong Kong only)
                          </label>
                        ) : (
                          <p className="admin-zone-cod-locked">
                            Cash on Delivery permanently disabled outside HK
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </form>

            <section className="admin-panel">
              <h2 className="ecom-legend">
                Customer Qualifying Order Progress ({customerRewards.length})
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
                        <th>Qualifying Orders</th>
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
                            <span className="admin-count-pill">
                              {c.qualifyingOrders}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`admin-reward-pill is-${c.rewardTier || 'regular'}`}
                            >
                              {c.eligibleTier}
                            </span>
                          </td>
                          <td>{c.lastCountryCode || c.lastDestination || 'Not recorded'}</td>
                          <td>{formatCurrency(c.totalSpent)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="admin-panel">
              <h2 className="ecom-legend">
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
                        <th>Milestone Count</th>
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
                          <td>{formatCurrency(tx.discount_amount)}</td>
                          <td>{formatCurrency(tx.shipping_saved)}</td>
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

        {/* TAB 3: PRODUCTS & INVENTORY MANAGEMENT */}
        {activeTab === 'products' && (
          <section className="admin-panel">
            <div className="admin-panel-header">
              <div>
                <h2 className="ecom-legend">Product Catalog &amp; Inventory</h2>
                <p className="payment-section-sub">
                  Manage all THRFTS &amp; FTS and Gym Wear items, pricing in HKD, stock levels, images, and descriptions.
                </p>
              </div>
              <button
                type="button"
                className="ecom-primary-btn"
                onClick={() =>
                  setEditingProduct(
                    emptyProductDraft(categories[0]?.key || 'bowler')
                  )
                }
              >
                + Add New Product
              </button>
            </div>

            <div className="admin-sub-box">
              <div className="form-grid-2">
                <div className="form-field">
                  <label className="form-label" htmlFor="adm-prod-search">
                    Search Products
                  </label>
                  <input
                    id="adm-prod-search"
                    type="search"
                    placeholder="Filter by product name, category, collection, or description..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="ecom-input"
                  />
                </div>
                <div className="form-field">
                  <span className="form-label">Filter Storefront Collection</span>
                  <div className="admin-row-btns">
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
                        className={
                          productCollectionFilter === flt.id
                            ? 'ecom-primary-btn'
                            : 'ecom-secondary-btn'
                        }
                        onClick={() => setProductCollectionFilter(flt.id)}
                      >
                        {flt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {editingProduct && (
              <form
                onSubmit={handleSaveProduct}
                className="admin-product-editor-card"
              >
                <div className="admin-panel-header">
                  <h3>
                    {editingProduct.id ? 'Edit Product' : 'Create New Product'}
                  </h3>
                  <button
                    type="button"
                    className="ecom-secondary-btn"
                    onClick={() => setEditingProduct(null)}
                  >
                    Cancel
                  </button>
                </div>

                <div className="form-grid-3">
                  <div className="form-field">
                    <label className="form-label">Full Product Name</label>
                    <input
                      type="text"
                      required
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
                    <label className="form-label">Short Editorial Name</label>
                    <input
                      type="text"
                      value={editingProduct.name}
                      onChange={(e) =>
                        setEditingProduct((p) => ({ ...p, name: e.target.value }))
                      }
                      className="ecom-input"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Category</label>
                    <select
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

                <div className="form-grid-3">
                  <div className="form-field">
                    <label className="form-label">Price (HK$)</label>
                    <input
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
                    <label className="form-label">Compare-At Price (HK$)</label>
                    <input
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
                    <label className="form-label">Storefront Collection</label>
                    <select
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
                                ? categories.find((c) => c.key !== 'gym-wear')?.key || 'bowler'
                                : p.categoryKey,
                            collection:
                              p.collection === 'Gym Wear' ? 'New Arrivals' : p.collection
                          }));
                        }
                      }}
                    >
                      <option value="THRFTS & FTS">THRFTS &amp; FTS Shop (/shop)</option>
                      <option value="Gym Wear">Gym Wear Store (/others/gym-wear/shop)</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-3">
                  <div className="form-field">
                    <label className="form-label">Collection Label</label>
                    <input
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
                    <label className="form-label">Badge Tag</label>
                    <input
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
                  <div className="form-field">
                    <label className="form-label">
                      Base Stock {(editingProduct.variations?.length || 0) > 0 ? '(Summed from Variants)' : ''}
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={(editingProduct.variations?.length || 0) > 0}
                      value={
                        (editingProduct.variations?.length || 0) > 0
                          ? editingProduct.variations.reduce(
                              (sum, v) => sum + Math.max(0, Number(v.stock || 0)),
                              0
                            )
                          : Number(editingProduct.stock || 0)
                      }
                      onChange={(e) =>
                        setEditingProduct((p) => ({
                          ...p,
                          stock: Math.max(0, Math.floor(Number(e.target.value || 0)))
                        }))
                      }
                      className="ecom-input"
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-label">Material / Composition</label>
                    <input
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
                    <label className="form-label">Dimensions / Sizing</label>
                    <input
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

                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-label">Description</label>
                    <textarea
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
                    <label className="form-label">Shipping Notes</label>
                    <textarea
                      rows={3}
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
                    <span>Archived (Hidden from Storefront)</span>
                  </label>
                </div>

                {/* Image Gallery Upload & Management */}
                <div className="admin-sub-box">
                  <h4>Product Images</h4>
                  <div className="admin-images-strip">
                    {(editingProduct.images || []).map((img, idx) => (
                      <div key={`${img}-${idx}`} className="admin-img-chip">
                        <img src={img} alt="" width="64" height="64" />
                        <button
                          type="button"
                          aria-label="Remove image"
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

                {/* Variations & Per-Variant Inventory */}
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
                        aria-label="Swatch color"
                        value={v.colorHex || '#E5B0BC'}
                        onChange={(e) => {
                          const next = [...editingProduct.variations];
                          next[idx] = { ...next[idx], colorHex: e.target.value };
                          setEditingProduct((p) => ({ ...p, variations: next }));
                        }}
                        className="admin-color-picker"
                      />
                      <input
                        type="number"
                        min="0"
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
                        className="ecom-secondary-btn"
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

                <div className="admin-editor-footer">
                  <button
                    type="submit"
                    disabled={savingProduct}
                    className="ecom-primary-btn"
                  >
                    {savingProduct ? 'Saving...' : 'Save Product'}
                  </button>
                </div>
              </form>
            )}

            <div className="admin-products-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Piece</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Total Stock</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="admin-empty-msg">
                        No products match the current search or collection filter.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div className="admin-prod-cell">
                            <img src={p.image} alt="" width="44" height="44" />
                            <div>
                              <strong>{p.fullName}</strong>
                              <span>
                                {isGymWearProduct(p) ? 'GYM WEAR' : 'THRFTS & FTS'} · {p.collection}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>{p.categoryKey}</td>
                        <td>
                          <strong>{formatCurrency(p.priceNumber)}</strong>
                          {p.compareAtPrice ? (
                            <div className="review-note-line">
                              Compare: {formatCurrency(p.compareAtPrice)}
                            </div>
                          ) : null}
                        </td>
                        <td>
                          <strong>{p.stock}</strong> ({p.variations?.length || 0}{' '}
                          variants)
                        </td>
                        <td>
                          {p.isArchived ? (
                            <span className="stock-status-pill is-out">
                              Archived
                            </span>
                          ) : (
                            <span className="stock-status-pill is-in">Active</span>
                          )}
                        </td>
                        <td>
                          <div className="admin-row-btns">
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
                                setEditingProduct({
                                  ...p,
                                  compareAtPrice: p.compareAtPrice || ''
                                })
                              }
                            >
                              Edit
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
                                  {deletingProductId === p.id ? 'Deleting...' : 'Confirm'}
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
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 3: CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="admin-two-col-panels">
            <section className="admin-panel">
              <h2 className="ecom-legend">Categories ({categories.length})</h2>
              <ul className="admin-simple-list">
                {categories.map((c) => (
                  <li key={c.key} className="admin-panel-header">
                    <div>
                      <strong>{c.title}</strong> <code>({c.key})</code>
                      <p>{c.description}</p>
                    </div>
                    <button
                      type="button"
                      className="ecom-secondary-btn is-danger"
                      onClick={() => handleDeleteCategory(c.key)}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleSaveCategory} className="admin-sub-box">
                <h4>Add or Update Category</h4>
                <div className="form-field">
                  <label className="form-label">Category Title</label>
                  <input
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
                  <label className="form-label">Description</label>
                  <input
                    type="text"
                    value={catDraft.description}
                    onChange={(e) =>
                      setCatDraft((c) => ({ ...c, description: e.target.value }))
                    }
                    className="ecom-input"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Image URL</label>
                  <input
                    type="text"
                    value={catDraft.image}
                    onChange={(e) =>
                      setCatDraft((c) => ({ ...c, image: e.target.value }))
                    }
                    className="ecom-input"
                  />
                </div>
                <button type="submit" className="ecom-primary-btn">
                  Save Category
                </button>
              </form>
            </section>

            <section className="admin-panel">
              <h2 className="ecom-legend">Automated Loyalty Policy</h2>
              <p className="payment-section-sub">
                Manual promo codes have been completely removed. Customer rewards
                (Free Shipping at 3+ qualifying paid orders and Free Shipping +
                Loyalty Discount every 10th qualifying order) are calculated
                automatically on the server and tracked in{' '}
                <strong>Rewards &amp; Shipping</strong>.
              </p>
              <button
                type="button"
                className="ecom-secondary-btn"
                onClick={() => setActiveTab('rewards')}
              >
                Open Rewards &amp; Shipping Settings
              </button>
            </section>
          </div>
        )}

        {/* TAB 4: PAYMENT METHODS & STORE CONFIGURATION */}
        {activeTab === 'settings' && settingsStore && settingsPayments && (
          <form onSubmit={handleSaveSettings} className="admin-panel">
            <h2 className="ecom-legend">
              Configured HKD Payment Methods &amp; Store Policies
            </h2>
            <p className="payment-section-sub">
              Store Currency: <strong>HKD (HK$)</strong> · Stripe HKD Card &amp; UnionPay Gateway:{' '}
              <strong>
                {overview?.cardGatewayConfigured
                  ? 'Active (STRIPE_SECRET_KEY configured)'
                  : 'Not connected locally (Configure STRIPE_SECRET_KEY on server for automated Mastercard & UnionPay settlement)'}
              </strong>
            </p>

            <div className="admin-two-col-panels">
              {Object.entries(settingsPayments).map(([key, cfg]) => (
                <div key={key} className="admin-sub-box">
                  <label className="filter-checkbox-row">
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
                      <label className="form-label">Merchant Account Name</label>
                      <input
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
                      <label className="form-label">FPS / Account Number</label>
                      <input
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
                    <label className="form-label">Customer Instructions</label>
                    <textarea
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
              <h4>Store Contact &amp; HKD Defaults</h4>
              <div className="form-grid-3">
                <div className="form-field">
                  <label className="form-label">Contact Email</label>
                  <input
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
                  <label className="form-label">Contact Phone</label>
                  <input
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
                <div className="form-field">
                  <label className="form-label">HK Flat Rate Reference (HK$)</label>
                  <input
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
              <h4>Refund, Return &amp; Terms Policies</h4>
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

            <button
              type="submit"
              disabled={savingSettings}
              className="ecom-primary-btn"
            >
              {savingSettings ? 'Saving...' : 'Save Configuration'}
            </button>
          </form>
        )}

        {/* TAB 5: CUSTOMER INBOX & NEWSLETTER */}
        {activeTab === 'inbox' && (
          <div className="admin-two-col-panels">
            <section className="admin-panel">
              <h2 className="ecom-legend">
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
              <h2 className="ecom-legend">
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
    </div>
  );
}
