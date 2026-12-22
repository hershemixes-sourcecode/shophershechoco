import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  OFFICIAL_INSTAGRAM_URL,
  formatCurrency,
  isGymWearProduct,
  useStore
} from '../context/StoreContext';
import ProductShowcaseSection from '../components/ProductShowcaseSection';
import { InstagramIcon } from '../components/SocialIcons';

export default function ShopPage() {
  const {
    products,
    categories,
    searchParams,
    navigate,
    wishlist,
    toggleWishlist,
    igFollowUnlocked,
    claimIgFollowDiscount,
    loadingStore
  } = useStore();

  const activeCategory = searchParams.get('category') || '';
  const activeCollection = searchParams.get('collection') || '';
  const urlQuery = searchParams.get('q') || '';
  const inStockOnly = searchParams.get('inStock') === '1';
  const newArrivalsOnly = searchParams.get('new') === '1';
  const wishlistOnly = searchParams.get('wishlist') === '1';

  const hasActiveFilter = Boolean(
    activeCategory ||
      activeCollection ||
      urlQuery ||
      inStockOnly ||
      newArrivalsOnly ||
      wishlistOnly
  );

  const [selectedSlug, setSelectedSlug] = useState('');
  const [showAllCatalog, setShowAllCatalog] = useState(hasActiveFilter);
  const [searchInput, setSearchInput] = useState(urlQuery);

  const catalogRef = useRef(null);

  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    if (hasActiveFilter) {
      setShowAllCatalog(true);
    }
  }, [hasActiveFilter]);

  const thriftProducts = useMemo(
    () => products.filter((p) => !isGymWearProduct(p)),
    [products]
  );

  const thriftCategories = useMemo(
    () => categories.filter((c) => c.key !== 'gym-wear'),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = urlQuery.trim().toLowerCase();
    return thriftProducts.filter((p) => {
      if (activeCategory && p.categoryKey !== activeCategory) return false;
      if (activeCollection && p.collection !== activeCollection) return false;
      if (inStockOnly && Number(p.stock || 0) <= 0) return false;
      if (newArrivalsOnly && !p.isNewArrival) return false;
      if (wishlistOnly && !wishlist.includes(p.id)) return false;
      if (q) {
        const hay = `${p.fullName} ${p.name} ${p.description} ${p.material} ${p.collection} ${p.categoryKey}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    thriftProducts,
    activeCategory,
    activeCollection,
    urlQuery,
    inStockOnly,
    newArrivalsOnly,
    wishlistOnly,
    wishlist
  ]);

  const activeProduct = useMemo(() => {
    if (selectedSlug) {
      const picked = thriftProducts.find(
        (p) => p.slug === selectedSlug || p.id === selectedSlug
      );
      if (picked) return picked;
    }
    return filteredProducts[0] || thriftProducts[0] || null;
  }, [selectedSlug, thriftProducts, filteredProducts]);

  const relatedProducts = useMemo(() => {
    if (!activeProduct) return [];
    return thriftProducts.filter((p) => p.id !== activeProduct.id).slice(0, 4);
  }, [thriftProducts, activeProduct]);

  const updateQueryParams = (updates) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === undefined || val === '' || val === false) {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
    const qs = next.toString();
    navigate(qs ? `/shop?${qs}` : '/shop', { replace: true, preserveScroll: true });
  };

  const handleSelectShowcaseProduct = (rel) => {
    setSelectedSlug(rel.slug || rel.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewAll = () => {
    setShowAllCatalog(true);
    window.requestAnimationFrame(() => {
      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  if (loadingStore && !activeProduct) {
    return (
      <div className="ecom-page shop-page">
        <div className="pdp-loading-shell">Loading boutique pieces...</div>
      </div>
    );
  }

  return (
    <div className="ecom-page shop-page eds-shop-page">
      <div className="eds-container">
        <div className={`ig-follow-strip ${igFollowUnlocked ? 'is-unlocked' : ''}`}>
          <div className="ig-follow-copy">
            <strong>Follow @tnf_hershechoco &amp; Get 10% Off Your Order</strong>
            <span>
              {igFollowUnlocked
                ? '10% Instagram follow discount unlocked — automatically applied at checkout.'
                : 'Follow our official boutique Instagram to unlock an instant 10% checkout discount.'}
            </span>
          </div>
          <a
            href={OFFICIAL_INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="ig-follow-btn"
            onClick={() => claimIgFollowDiscount()}
          >
            <InstagramIcon />
            <span>
              {igFollowUnlocked
                ? 'Following @tnf_hershechoco · 10% Active'
                : 'Follow @tnf_hershechoco · Get 10% Off'}
            </span>
          </a>
        </div>

        {activeProduct ? (
          <ProductShowcaseSection
            product={activeProduct}
            relatedProducts={relatedProducts}
            onSelectProduct={handleSelectShowcaseProduct}
            onViewAll={handleViewAll}
            viewAllLabel={showAllCatalog ? 'Browse All' : 'View All'}
          />
        ) : null}

        {/* Expanded Full Catalog Archive (toggled cleanly by View All or URL category/search filters) */}
        {showAllCatalog && (
          <section
            ref={catalogRef}
            className="eds-full-catalog"
            aria-label="Complete Boutique Catalog"
          >
            <div className="eds-catalog-toolbar">
              <div className="eds-cat-pills" role="group" aria-label="Filter by category">
                <button
                  type="button"
                  className={`eds-cat-pill ${!activeCategory ? 'is-active' : ''}`}
                  onClick={() => updateQueryParams({ category: null })}
                >
                  All Pieces ({thriftProducts.length})
                </button>
                {thriftCategories.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    className={`eds-cat-pill ${
                      activeCategory === cat.key ? 'is-active' : ''
                    }`}
                    onClick={() =>
                      updateQueryParams({
                        category: activeCategory === cat.key ? null : cat.key
                      })
                    }
                  >
                    {cat.title}
                  </button>
                ))}
              </div>

              <form
                className="eds-inline-search"
                onSubmit={(e) => {
                  e.preventDefault();
                  updateQueryParams({ q: searchInput.trim() || null });
                }}
              >
                <input
                  type="search"
                  aria-label="Filter boutique pieces"
                  placeholder="Search pieces..."
                  value={searchInput}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setSearchInput(nextVal);
                    updateQueryParams({ q: nextVal.trim() || null });
                  }}
                />
              </form>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="catalog-empty-state">
                <h2>No matching pieces found</h2>
                <p>Try clearing your filter to browse all signature pieces.</p>
                <button
                  type="button"
                  className="eds-add-cart-btn eds-reset-btn"
                  onClick={() => {
                    setSearchInput('');
                    navigate('/shop', { replace: true, preserveScroll: true });
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="eds-cards-grid">
                {filteredProducts.map((item) => {
                  const wished = wishlist.includes(item.id);
                  return (
                    <article key={item.id} className="eds-mini-card">
                      <a
                        href={`/product/${item.slug}`}
                        className={`eds-mini-media ${item.fullBleed ? 'is-cover' : ''}`}
                        style={{ background: item.cardGradient || '#f5f2ed' }}
                        onClick={(e) => {
                          e.preventDefault();
                          handleSelectShowcaseProduct(item);
                        }}
                      >
                        <img
                          src={item.image}
                          alt={item.fullName || item.name}
                          loading="lazy"
                          width="320"
                          height="360"
                        />
                      </a>

                      <div className="eds-mini-footer">
                        <div className="eds-mini-meta">
                          <a
                            href={`/product/${item.slug}`}
                            className="eds-mini-name"
                            onClick={(e) => {
                              e.preventDefault();
                              handleSelectShowcaseProduct(item);
                            }}
                          >
                            {item.fullName || item.name}
                          </a>
                          <span className="eds-mini-price">
                            {formatCurrency(item.priceNumber)}
                          </span>
                        </div>

                        <button
                          type="button"
                          className={`eds-mini-wish ${wished ? 'is-active' : ''}`}
                          aria-label={
                            wished
                              ? `Remove ${item.fullName || item.name} from wishlist`
                              : `Save ${item.fullName || item.name} to wishlist`
                          }
                          aria-pressed={wished}
                          onClick={() => toggleWishlist(item.id)}
                        >
                          <svg
                            viewBox="0 0 20 20"
                            fill={wished ? 'currentColor' : 'none'}
                            stroke="currentColor"
                            strokeWidth="1.65"
                            aria-hidden="true"
                          >
                            <path
                              d="M10 17.2s-6.6-4.1-6.6-8.9A3.9 3.9 0 0 1 10 5.6a3.9 3.9 0 0 1 6.6 2.7c0 4.8-6.6 8.9-6.6 8.9Z"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
