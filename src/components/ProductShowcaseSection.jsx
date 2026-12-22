import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { NO_RETURN_POLICY_COPY, formatCurrency, useStore } from '../context/StoreContext';
import ShippingBenefitsBar from './ShippingBenefitsBar';
import { ArrowRightIcon, CloseIcon } from './Icons';

const EDITION_SIZES = [
  { code: 'XS', label: 'Micro' },
  { code: 'S', label: 'Small' },
  { code: 'M', label: 'Medium' },
  { code: 'L', label: 'Large' },
  { code: 'XL', label: 'Atelier' }
];

const CURATED_FALLBACK_THUMBS = [
  '/images/hero-pink-bag.png',
  '/images/bag-black-chrome.png',
  '/images/editorial-twin-bags.jpg',
  '/images/editorial-pink-spring.jpg',
  '/images/editorial-mannequins.jpg'
];

const DEFAULT_COLOR_SWATCHES = [
  { id: 'sw-blush', name: 'Satin Blush', colorHex: '#e9b8c8', image: '/images/hero-pink-bag.png' },
  { id: 'sw-chrome', name: 'Mirror Chrome', colorHex: '#8d929c', image: '/images/bag-black-chrome.png' },
  { id: 'sw-cream', name: 'Pearl Ivory', colorHex: '#f3e9dc', image: '/images/bag-white-silver.png' },
  { id: 'sw-noir', name: 'Espresso Noir', colorHex: '#181414', image: '/images/editorial-twin-bags.jpg' }
];

function StarRow({ rating = 5 }) {
  return (
    <span className="eds-stars" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className={`eds-star-svg ${i < Math.round(rating) ? 'is-filled' : ''}`}
        >
          <path d="M10 1.6l2.48 5.14 5.66.78-4.12 3.96 1 5.62L10 14.4l-5.02 2.7 1-5.62L1.86 7.52l5.66-.78L10 1.6z" />
        </svg>
      ))}
    </span>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden="true">
      <path d="M4.5 7h11l-.9 10H5.4L4.5 7Z" strokeLinejoin="round" />
      <path d="M7.2 7V5.4a2.8 2.8 0 0 1 5.6 0V7" strokeLinecap="round" />
    </svg>
  );
}

function HeartIcon({ filled }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.65"
      aria-hidden="true"
    >
      <path
        d="M10 17.2s-6.6-4.1-6.6-8.9A3.9 3.9 0 0 1 10 5.6a3.9 3.9 0 0 1 6.6 2.7c0 4.8-6.6 8.9-6.6 8.9Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Editorial luxury product showcase layout featuring a left vertical thumbnail rail,
 * rounded main visual stage with lightbox zoom, swatch & size controls,
 * and a 4-column "You May Also Like" recommendation shelf using store photography.
 */
export default function ProductShowcaseSection({
  product,
  relatedProducts = [],
  onSelectProduct,
  onViewAll,
  viewAllLabel = 'View All'
}) {
  const { addToCart, wishlist, toggleWishlist, rewardConfig, shippingConfig, storeInfo } = useStore();

  const [selectedVarId, setSelectedVarId] = useState(null);
  const [selectedSize, setSelectedSize] = useState('M');
  const [activeThumbIdx, setActiveThumbIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const zoomDialogRef = useRef(null);
  const sizeDialogRef = useRef(null);
  const zoomTitleId = useId();
  const sizeTitleId = useId();

  useEffect(() => {
    if (!product) return;
    const defaultVar =
      Array.isArray(product.variations) && product.variations.length > 0
        ? product.variations.find((v) => Number(v.stock) > 0) || product.variations[0]
        : null;
    setSelectedVarId(defaultVar ? defaultVar.id : null);
    setActiveThumbIdx(0);
    setSelectedSize('M');
  }, [product?.id]);

  useEffect(() => {
    const dlg = zoomDialogRef.current;
    if (!dlg) return;
    if (zoomOpen && !dlg.open) dlg.showModal();
    else if (!zoomOpen && dlg.open) dlg.close();
  }, [zoomOpen]);

  useEffect(() => {
    const dlg = sizeDialogRef.current;
    if (!dlg) return;
    if (sizeGuideOpen && !dlg.open) dlg.showModal();
    else if (!sizeGuideOpen && dlg.open) dlg.close();
  }, [sizeGuideOpen]);

  const variationsList = useMemo(() => {
    if (Array.isArray(product?.variations) && product.variations.length > 1) {
      return product.variations;
    }
    const primary = product?.variations?.[0];
    if (!primary) return DEFAULT_COLOR_SWATCHES;
    const extras = DEFAULT_COLOR_SWATCHES.filter(
      (s) => s.colorHex.toLowerCase() !== String(primary.colorHex || '').toLowerCase()
    ).slice(0, 3);
    return [primary, ...extras];
  }, [product]);

  const activeVariation = useMemo(() => {
    return (
      variationsList.find((v) => v.id === selectedVarId) ||
      variationsList[0] ||
      null
    );
  }, [variationsList, selectedVarId]);

  const galleryImages = useMemo(() => {
    if (!product) return CURATED_FALLBACK_THUMBS.slice(0, 4);
    const list = [];
    const pushUnique = (src) => {
      if (src && !list.includes(src)) list.push(src);
    };
    if (activeVariation?.image) pushUnique(activeVariation.image);
    pushUnique(product.image);
    if (Array.isArray(product.images)) product.images.forEach(pushUnique);
    if (Array.isArray(product.variations)) {
      product.variations.forEach((v) => pushUnique(v.image));
    }
    CURATED_FALLBACK_THUMBS.forEach((fallback) => {
      if (list.length < 4) pushUnique(fallback);
    });
    return list.slice(0, 4);
  }, [product, activeVariation]);

  if (!product) return null;

  const mainImage =
    galleryImages[activeThumbIdx] || activeVariation?.image || product.image;

  const isWished = wishlist.includes(product.id);
  const badgeLabel = product.badgeTag || (product.isNewArrival ? 'New Arrival' : 'Signature Edition');
  const priceNum = Number(product.priceNumber || 0);
  const compareNum = Number(product.compareAtPrice || 0);
  const hasDiscount = compareNum > priceNum && priceNum > 0;
  const discountPct = hasDiscount
    ? Math.round(((compareNum - priceNum) / compareNum) * 100)
    : 0;

  const variantStock = activeVariation?.stock != null
    ? Math.max(0, Number(activeVariation.stock))
    : Math.max(0, Number(product.stock ?? 10));

  const handleCycleNextThumb = () => {
    setActiveThumbIdx((prev) => (prev + 1) % galleryImages.length);
  };

  const handleAdd = () => {
    const matchedRealVar = Array.isArray(product.variations)
      ? product.variations.find((v) => v.id === activeVariation?.id)
      : null;
    addToCart(product, matchedRealVar ? matchedRealVar.id : null, 1, true);
  };

  return (
    <div className="eds-showcase">
      {/* Row 1: Vertical Thumbnails + Main Tall Image Stage + Purchase Controls */}
      <div className="eds-upper-grid">
        {/* Left Vertical Thumbnail Rail */}
        <div className="eds-thumb-rail" aria-label="Product angles">
          {galleryImages.map((imgUrl, idx) => (
            <button
              key={`${imgUrl}-${idx}`}
              type="button"
              className={`eds-thumb-btn ${activeThumbIdx === idx ? 'is-active' : ''}`}
              aria-label={`View gallery photo ${idx + 1}`}
              aria-pressed={activeThumbIdx === idx}
              onClick={() => setActiveThumbIdx(idx)}
            >
              <img
                src={imgUrl}
                alt=""
                className={imgUrl.endsWith('.jpg') ? 'is-cover' : ''}
                width="80"
                height="80"
                loading="lazy"
              />
            </button>
          ))}
          <button
            type="button"
            className="eds-thumb-next-btn"
            aria-label="Next product image"
            onClick={handleCycleNextThumb}
          >
            ↓
          </button>
        </div>

        {/* Center Main Rounded Showcase Stage */}
        <div
          className="eds-stage-card"
          style={{ background: product.cardGradient || '#f5f2ed' }}
        >
          <img
            src={mainImage}
            alt={product.fullName || product.name}
            className={`eds-stage-img ${mainImage.endsWith('.jpg') ? 'is-cover' : ''}`}
            fetchPriority="high"
            width="520"
            height="680"
          />
          <button
            type="button"
            className="eds-zoom-btn"
            aria-label="Zoom product photograph"
            onClick={() => setZoomOpen(true)}
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden="true">
              <circle cx="9" cy="9" r="5.5" />
              <path d="M13.2 13.2L17 17" strokeLinecap="round" />
              <path d="M9 6.8v4.4M6.8 9h4.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Right Purchase Panel */}
        <div className="eds-buy-panel">
          <span className="eds-badge-pill">{badgeLabel}</span>

          <h1 className="eds-product-title">
            {product.fullName || product.name}
          </h1>

          <div className="eds-rating-line">
            <StarRow rating={product.rating || 5} />
            <span className="eds-rating-text">
              {(product.rating || 4.9).toFixed(1)} ({product.reviews || 128} reviews)
            </span>
          </div>

          <div className="eds-price-row">
            <span className="eds-price-main">{formatCurrency(priceNum)}</span>
            {hasDiscount && (
              <>
                <span className="eds-price-compare">
                  {formatCurrency(compareNum)}
                </span>
                <span className="eds-discount-pill">{discountPct}% OFF</span>
              </>
            )}
          </div>

          <p className="eds-short-desc">{product.description}</p>

          {/* Circular Color / Finish Swatches */}
          <div className="eds-option-group">
            <div className="eds-option-header">
              <span className="eds-option-label">
                Color: <strong>{activeVariation?.name || 'Signature'}</strong>
              </span>
            </div>
            <div className="eds-swatches-row">
              {variationsList.map((sw) => {
                const selected = sw.id === activeVariation?.id;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    className={`eds-swatch-circle ${selected ? 'is-selected' : ''}`}
                    title={sw.name}
                    aria-label={`Select color ${sw.name}`}
                    aria-pressed={selected}
                    onClick={() => {
                      setSelectedVarId(sw.id);
                      setActiveThumbIdx(0);
                    }}
                  >
                    <span style={{ backgroundColor: sw.colorHex || '#e9b8c8' }} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rounded Rectangular Size Selector + Size Guide */}
          <div className="eds-option-group">
            <div className="eds-option-header">
              <span className="eds-option-label">
                Size: <strong>{selectedSize}</strong>
              </span>
              <button
                type="button"
                className="eds-size-guide-btn"
                onClick={() => setSizeGuideOpen(true)}
              >
                <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                  <rect x="2" y="5.5" width="14" height="7" rx="1.5" />
                  <path d="M5.5 5.5v3M9 5.5v2.2M12.5 5.5v3" strokeLinecap="round" />
                </svg>
                <span>Size Guide</span>
              </button>
            </div>
            <div className="eds-sizes-row">
              {EDITION_SIZES.map((sz) => (
                <button
                  key={sz.code}
                  type="button"
                  className={`eds-size-pill ${selectedSize === sz.code ? 'is-selected' : ''}`}
                  aria-pressed={selectedSize === sz.code}
                  onClick={() => setSelectedSize(sz.code)}
                >
                  {sz.code}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Add to Cart + Square Wishlist Row */}
          <div className="eds-cta-row">
            <button
              type="button"
              className="eds-add-cart-btn"
              disabled={variantStock <= 0}
              onClick={handleAdd}
            >
              <BagIcon />
              <span>{variantStock <= 0 ? 'Sold Out' : 'Add to Cart'}</span>
            </button>

            <button
              type="button"
              className={`eds-wishlist-square ${isWished ? 'is-active' : ''}`}
              aria-label={isWished ? 'Remove from wishlist' : 'Add to wishlist'}
              aria-pressed={isWished}
              onClick={() => toggleWishlist(product.id)}
            >
              <HeartIcon filled={isWished} />
            </button>
          </div>

          {/* 3-Column Store Assurance & Shipping Benefits Strip */}
          <ShippingBenefitsBar
            compact
            freeShippingMilestone={rewardConfig?.freeShippingMilestone || 3}
            discountMilestone={rewardConfig?.discountMilestone || 10}
            hkShippingRate={shippingConfig?.HK?.rate ?? 25}
          />

          <div className="pdp-policy-note" role="note">
            <strong>No Refund &amp; No Return Policy:</strong>{' '}
            {storeInfo?.policies?.returns || NO_RETURN_POLICY_COPY}
          </div>
        </div>
      </div>

      {/* Row 2: "You May Also Like" 4-Column Minimalist Product Grid */}
      {relatedProducts.length > 0 && (
        <section className="eds-related-section" aria-labelledby="eds-related-heading">
          <div className="eds-related-header">
            <h2 id="eds-related-heading" className="eds-related-title">
              You May Also Like
            </h2>
            {onViewAll && (
              <button
                type="button"
                className="eds-view-all-btn"
                onClick={onViewAll}
              >
                <span>{viewAllLabel}</span>
                <ArrowRightIcon />
              </button>
            )}
          </div>

          <div className="eds-cards-grid">
            {relatedProducts.slice(0, 4).map((rel) => {
              const relWished = wishlist.includes(rel.id);
              return (
                <article key={rel.id} className="eds-mini-card">
                  <a
                    href={`/product/${rel.slug}`}
                    className={`eds-mini-media ${rel.fullBleed ? 'is-cover' : ''}`}
                    style={{ background: rel.cardGradient || '#f5f2ed' }}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectProduct?.(rel);
                    }}
                  >
                    <img
                      src={rel.image}
                      alt={rel.fullName || rel.name}
                      loading="lazy"
                      width="320"
                      height="360"
                    />
                  </a>

                  <div className="eds-mini-footer">
                    <div className="eds-mini-meta">
                      <a
                        href={`/product/${rel.slug}`}
                        className="eds-mini-name"
                        onClick={(e) => {
                          e.preventDefault();
                          onSelectProduct?.(rel);
                        }}
                      >
                        {rel.fullName || rel.name}
                      </a>
                      <span className="eds-mini-price">
                        {formatCurrency(rel.priceNumber)}
                      </span>
                    </div>

                    <button
                      type="button"
                      className={`eds-mini-wish ${relWished ? 'is-active' : ''}`}
                      aria-label={
                        relWished
                          ? `Remove ${rel.fullName || rel.name} from wishlist`
                          : `Save ${rel.fullName || rel.name} to wishlist`
                      }
                      aria-pressed={relWished}
                      onClick={() => toggleWishlist(rel.id)}
                    >
                      <HeartIcon filled={relWished} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Lightbox Zoom Dialog */}
      <dialog
        ref={zoomDialogRef}
        className="hush-dialog eds-zoom-dialog"
        aria-labelledby={zoomTitleId}
        onClose={() => setZoomOpen(false)}
        {...{ closedby: 'any' }}
      >
        <div className="dialog-inner">
          <div className="dialog-header">
            <h2 id={zoomTitleId} className="dialog-title">
              {product.fullName || product.name}
            </h2>
            <button
              type="button"
              className="dialog-close-btn"
              aria-label="Close zoom preview"
              onClick={() => setZoomOpen(false)}
            >
              <CloseIcon />
            </button>
          </div>
          <div className="eds-zoom-canvas">
            <img src={mainImage} alt={product.fullName || product.name} />
          </div>
        </div>
      </dialog>

      {/* Size & Dimensions Guide Dialog */}
      <dialog
        ref={sizeDialogRef}
        className="hush-dialog policy-dialog"
        aria-labelledby={sizeTitleId}
        onClose={() => setSizeGuideOpen(false)}
        {...{ closedby: 'any' }}
      >
        <div className="dialog-inner">
          <div className="dialog-header">
            <h2 id={sizeTitleId} className="dialog-title">
              Atelier Edition Size Guide
            </h2>
            <button
              type="button"
              className="dialog-close-btn"
              aria-label="Close size guide"
              onClick={() => setSizeGuideOpen(false)}
            >
              <CloseIcon />
            </button>
          </div>
          <div className="eds-size-guide-body">
            <p>
              All silhouettes are curated in Hong Kong with balanced daily carry proportions:
            </p>
            <ul className="eds-size-table">
              <li><strong>XS (Micro):</strong> 22 × 14 × 9 cm · Cardholder, keys &amp; lip balm</li>
              <li><strong>S (Small):</strong> 27 × 17 × 11 cm · Compact smartphone &amp; essentials</li>
              <li><strong>M (Medium):</strong> 32 × 21 × 14 cm · Signature everyday bowler fit</li>
              <li><strong>L (Large):</strong> 37 × 24 × 16 cm · Tablet &amp; studio carry</li>
              <li><strong>XL (Atelier):</strong> 42 × 27 × 18 cm · Overnight &amp; travel edition</li>
            </ul>
          </div>
        </div>
      </dialog>
    </div>
  );
}
