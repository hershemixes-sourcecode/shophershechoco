import React, { useEffect, useId, useRef, useState } from 'react';
import { formatCurrency, useStore } from '../context/StoreContext';
import { ArrowRightIcon, CloseIcon } from './Icons';

export default function DetailDialog() {
  const {
    quickViewProduct: item,
    setQuickViewProduct,
    addToCart,
    navigate
  } = useStore();

  const dialogRef = useRef(null);
  const titleId = useId();

  const [selectedVarId, setSelectedVarId] = useState(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (item) {
      const firstVar =
        Array.isArray(item.variations) && item.variations.length > 0
          ? item.variations.find((v) => Number(v.stock) > 0) || item.variations[0]
          : null;
      setSelectedVarId(firstVar ? firstVar.id : null);
      setQty(1);
    }
  }, [item]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const handleBackdropClick = (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isDialogContent =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!isDialogContent) {
          dialog.close();
        }
      };
      dialog.addEventListener('click', handleBackdropClick);
      return () => dialog.removeEventListener('click', handleBackdropClick);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (item && !dialog.open) {
      dialog.showModal();
    } else if (!item && dialog.open) {
      dialog.close();
    }
  }, [item]);

  const activeVariation =
    item && Array.isArray(item.variations) && item.variations.length > 0
      ? item.variations.find((v) => v.id === selectedVarId) || item.variations[0]
      : null;

  const availableStock = item
    ? activeVariation
      ? Math.max(0, Number(activeVariation.stock || 0))
      : Math.max(0, Number(item.stock || 0))
    : 0;

  const displayImage = activeVariation?.image || item?.image;

  return (
    <dialog
      ref={dialogRef}
      className="hush-dialog detail-dialog"
      aria-labelledby={titleId}
      onClose={() => setQuickViewProduct(null)}
      {...{ closedby: 'any' }}
    >
      {item && (
        <div className="dialog-inner detail-dialog-grid">
          <div className="detail-visual">
            <img
              src={displayImage}
              alt={item.fullName || item.name}
              className="detail-image"
              width="380"
              height="340"
            />
          </div>

          <div className="detail-content">
            <div className="dialog-header">
              <div>
                <span className="detail-kicker">
                  {item.collection || 'Signature Edition'} ·{' '}
                  {availableStock > 0 ? `${availableStock} in stock` : 'Out of Stock'}
                </span>
                <h2 id={titleId} className="dialog-title">
                  {item.fullName || item.name}
                </h2>
                <p className="detail-price-line">
                  <strong>{formatCurrency(item.priceNumber)}</strong>
                  {item.compareAtPrice > item.priceNumber && (
                    <span className="detail-compare-price">
                      {formatCurrency(item.compareAtPrice)}
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                className="dialog-close-btn"
                aria-label="Close quick view"
                onClick={() => dialogRef.current?.close()}
              >
                <CloseIcon />
              </button>
            </div>

            <p className="detail-description">{item.description}</p>

            {Array.isArray(item.variations) && item.variations.length > 0 && (
              <div className="detail-variants-block">
                <span className="detail-variants-label">
                  Color / Finish: <strong>{activeVariation?.name}</strong>
                </span>
                <div className="variant-swatches-row">
                  {item.variations.map((v) => {
                    const isSelected = v.id === activeVariation?.id;
                    const out = Number(v.stock || 0) <= 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        className={`variant-chip-btn ${isSelected ? 'is-selected' : ''} ${
                          out ? 'is-out' : ''
                        }`}
                        onClick={() => {
                          setSelectedVarId(v.id);
                          setQty(1);
                        }}
                      >
                        <span
                          className="variant-color-dot"
                          style={{ backgroundColor: v.colorHex || '#E5B0BC' }}
                          aria-hidden="true"
                        />
                        <span>{v.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <dl className="detail-specs">
              {item.material && (
                <div>
                  <dt>Material</dt>
                  <dd>{item.material}</dd>
                </div>
              )}
              {item.dimensions && (
                <div>
                  <dt>Dimensions</dt>
                  <dd>{item.dimensions}</dd>
                </div>
              )}
            </dl>

            <div className="detail-actions detail-actions-ecom">
              <div className="qty-stepper" role="group" aria-label="Quantity">
                <button
                  type="button"
                  className="qty-btn"
                  aria-label="Decrease quantity"
                  disabled={qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                >
                  −
                </button>
                <span className="qty-val">{qty}</span>
                <button
                  type="button"
                  className="qty-btn"
                  aria-label="Increase quantity"
                  disabled={qty >= availableStock}
                  onClick={() => setQty((q) => Math.min(availableStock, q + 1))}
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="ecom-primary-btn"
                disabled={availableStock <= 0}
                onClick={() => {
                  const ok = addToCart(item, activeVariation?.id, qty, true);
                  if (ok) dialogRef.current?.close();
                }}
              >
                {availableStock > 0 ? 'Add to Bag' : 'Out of Stock'}
              </button>

              <a
                href={`/product/${item.slug}`}
                className="detail-fullpage-link"
                onClick={(e) => {
                  e.preventDefault();
                  dialogRef.current?.close();
                  navigate(`/product/${item.slug}`);
                }}
              >
                <span>View Full Details</span>
                <ArrowRightIcon />
              </a>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
