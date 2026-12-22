import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  OFFICIAL_INSTAGRAM_URL,
  formatCurrency,
  isGymWearProduct,
  useStore
} from '../context/StoreContext';
import GymWearChromeBar from '../components/GymWearChromeBar';
import { CloseIcon, HeartIcon } from '../components/Icons';
import { InstagramIcon } from '../components/SocialIcons';

export default function GymWearShopPage() {
  const {
    products,
    addToCart,
    wishlist,
    toggleWishlist,
    igFollowUnlocked,
    claimIgFollowDiscount,
    navigate,
    loadingStore
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedVariations, setSelectedVariations] = useState({});
  const [lightboxItem, setLightboxItem] = useState(null);
  const savedScrollY = useRef(0);

  // Strict Collection Isolation: GYM WEAR products only
  const gymWearProducts = useMemo(
    () => products.filter((p) => isGymWearProduct(p)),
    [products]
  );

  const filteredGymProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return gymWearProducts.filter((item) => {
      if (inStockOnly && Number(item.stock || 0) <= 0) return false;
      if (q) {
        const hay = `${item.fullName} ${item.name} ${item.description} ${item.material}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [gymWearProducts, searchQuery, inStockOnly]);

  const openLightbox = useCallback((imageSrc, title, caption) => {
    savedScrollY.current = window.scrollY;
    setLightboxItem({ src: imageSrc, title, caption });
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxItem(null);
    const restoreY = savedScrollY.current;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: restoreY, behavior: 'instant' });
    });
  }, []);

  useEffect(() => {
    if (!lightboxItem) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem, closeLightbox]);

  if (loadingStore && gymWearProducts.length === 0) {
    return (
      <div className="gw-shop-page">
        <GymWearChromeBar activeRoute="shop" />
        <div className="gw-shop-loading">Loading Gym Wear collection...</div>
      </div>
    );
  }

  return (
    <div className="gw-shop-page">
      <GymWearChromeBar activeRoute="shop" />

      <section className="gw-shop-hero" aria-labelledby="gw-shop-title">
        <div className="gw-shop-hero-inner">
          <div className="gw-shop-hero-grid">
            <div>
              <span className="gw-shop-kicker">HERSHE CHOCO · ACTIVEWEAR</span>
              <h1 id="gw-shop-title" className="gw-shop-headline">
                Gym Wear Collection
              </h1>
              <p className="gw-shop-lead">
                Athletic apparel designed around self-love, discipline, mental
                well-being, and confident movement.
              </p>
            </div>

            <div className="gw-shop-toolbar-card">
              <div className="gw-shop-filter-row">
                <input
                  type="search"
                  className="gw-shop-search-input"
                  aria-label="Search Gym Wear pieces"
                  placeholder="Search Gym Wear..."
                  spellCheck={false}
                  autoCorrect="off"
                  autoCapitalize="none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button
                  type="button"
                  className={`gw-shop-filter-pill ${inStockOnly ? 'is-active' : ''}`}
                  aria-pressed={inStockOnly}
                  onClick={() => setInStockOnly((v) => !v)}
                >
                  In Stock Only
                </button>
              </div>
              <p className="gw-shop-isolation-note">
                {filteredGymProducts.length}{' '}
                {filteredGymProducts.length === 1 ? 'piece' : 'pieces'} available · All prices in HKD
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="gw-shop-catalog" aria-label="Gym Wear Products">
        <div className="gw-shop-container">
          <div className={`ig-follow-strip is-gym ${igFollowUnlocked ? 'is-unlocked' : ''}`}>
            <div className="ig-follow-copy">
              <strong>Follow @tnf_hershechoco &amp; Get 10% Off</strong>
              <span>
                {igFollowUnlocked
                  ? '10% Instagram follow discount unlocked — applies automatically at checkout.'
                  : 'Click Follow to open @tnf_hershechoco on Instagram and unlock 10% off your bag.'}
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
          {filteredGymProducts.length === 0 ? (
            <div className="gw-empty-placeholder">
              <h2>No matching Gym Wear pieces found</h2>
              <p>
                {gymWearProducts.length === 0
                  ? 'Add Gym Wear items from Store Admin to publish them here.'
                  : 'Try another search term or clear your active filter.'}
              </p>
              {gymWearProducts.length > 0 && (
                <button
                  type="button"
                  className="gw-empty-reset-btn"
                  onClick={() => {
                    setSearchQuery('');
                    setInStockOnly(false);
                  }}
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="gw-shop-grid">
              {filteredGymProducts.map((item) => {
                const vars = Array.isArray(item.variations) ? item.variations : [];
                const selectedVarId =
                  selectedVariations[item.id] || vars[0]?.id || null;
                const activeVar =
                  vars.find((v) => v.id === selectedVarId) || vars[0] || null;
                const displayImage = activeVar?.image || item.image;
                const availableStock = activeVar
                  ? Number(activeVar.stock || 0)
                  : Number(item.stock || 0);
                const wished = wishlist.includes(item.id);
                const cleanTitle = (item.fullName || item.name).replace(
                  /\s*\(Editable Placeholder\)\s*/i,
                  ''
                );

                return (
                  <article key={item.id} className="gw-product-card gw-shop-card">
                    <button
                      type="button"
                      className="gw-product-media-btn"
                      aria-label={`View larger photo of ${cleanTitle}`}
                      onClick={() =>
                        openLightbox(displayImage, cleanTitle, item.description)
                      }
                    >
                      <img
                        src={displayImage}
                        alt={cleanTitle}
                        className="gw-product-media-img"
                        loading="lazy"
                        width="360"
                        height="380"
                      />
                    </button>

                    <div className="gw-product-body">
                      <div className="gw-product-top">
                        <div>
                          <span className="gw-shop-collection-tag">GYM WEAR</span>
                          <a
                            href={`/product/${item.slug}`}
                            className="gw-product-name"
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`/product/${item.slug}`);
                            }}
                          >
                            {cleanTitle}
                          </a>
                        </div>
                        <span className="gw-product-price">
                          {formatCurrency(item.priceNumber)}
                        </span>
                      </div>

                      <p className="gw-product-desc">{item.description}</p>

                      <div className="gw-shop-meta-specs">
                        <span>{item.dimensions || 'Configurable sizes'}</span>
                        <span>
                          {availableStock > 0
                            ? `${availableStock} in stock`
                            : 'Out of stock'}
                        </span>
                      </div>

                      {vars.length > 0 && (
                        <div className="gw-shop-swatches" role="group" aria-label="Color options">
                          {vars.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              className={`gw-swatch-pill ${
                                activeVar?.id === v.id ? 'is-selected' : ''
                              }`}
                              onClick={() =>
                                setSelectedVariations((prev) => ({
                                  ...prev,
                                  [item.id]: v.id
                                }))
                              }
                            >
                              <span
                                className="gw-swatch-dot"
                                style={{ backgroundColor: v.colorHex || '#6e564d' }}
                                aria-hidden="true"
                              />
                              <span>{v.name}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="gw-product-actions">
                        <button
                          type="button"
                          className="gw-add-btn"
                          disabled={availableStock <= 0}
                          onClick={() =>
                            addToCart(item, activeVar?.id || null, 1, true)
                          }
                        >
                          {availableStock <= 0 ? 'Out of Stock' : 'Add to Bag'}
                        </button>
                        <button
                          type="button"
                          className="gw-details-btn"
                          onClick={() => navigate(`/product/${item.slug}`)}
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          className={`gw-wish-btn ${wished ? 'is-active' : ''}`}
                          aria-label={
                            wished
                              ? `Remove ${cleanTitle} from wishlist`
                              : `Save ${cleanTitle} to wishlist`
                          }
                          aria-pressed={wished}
                          onClick={() => toggleWishlist(item.id)}
                        >
                          <HeartIcon filled={wished} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {lightboxItem && (
        <div
          className="gw-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={closeLightbox}
        >
          <div
            className="gw-lightbox-stage"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="gw-lightbox-close"
              aria-label="Close enlarged image"
              onClick={closeLightbox}
            >
              <CloseIcon />
            </button>
            <img
              src={lightboxItem.src}
              alt={lightboxItem.title}
              className="gw-lightbox-img"
            />
            <div className="gw-lightbox-caption">
              <strong>{lightboxItem.title}</strong>
              {lightboxItem.caption && <p>{lightboxItem.caption}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
