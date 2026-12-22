import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { formatCurrency, isGymWearProduct, useStore } from '../context/StoreContext';
import { CloseIcon } from './Icons';

export default function SearchDialog() {
  const {
    products,
    isSearchOpen,
    setIsSearchOpen,
    navigate,
    setQuickViewProduct
  } = useStore();

  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const titleId = useId();
  const [query, setQuery] = useState('');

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

    if (isSearchOpen && !dialog.open) {
      dialog.showModal();
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else if (!isSearchOpen && dialog.open) {
      dialog.close();
    }
  }, [isSearchOpen]);

  const results = useMemo(() => {
    const thriftOnly = products.filter((item) => !isGymWearProduct(item));
    const q = query.trim().toLowerCase();
    if (!q) return thriftOnly.slice(0, 6);
    return thriftOnly.filter(
      (item) =>
        (item.fullName || item.name).toLowerCase().includes(q) ||
        (item.material || '').toLowerCase().includes(q) ||
        (item.collection || '').toLowerCase().includes(q) ||
        (item.categoryKey || '').toLowerCase().includes(q)
    );
  }, [products, query]);

  const handleSubmitSearch = (e) => {
    e.preventDefault();
    dialogRef.current?.close();
    const trimmed = query.trim();
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
  };

  return (
    <dialog
      ref={dialogRef}
      className="hush-dialog search-dialog"
      aria-labelledby={titleId}
      onClose={() => setIsSearchOpen(false)}
      {...{ closedby: 'any' }}
    >
      <div className="dialog-inner">
        <div className="dialog-header">
          <h2 id={titleId} className="dialog-title">
            Search Thrifts &amp; Fits
          </h2>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Close search dialog"
            onClick={() => dialogRef.current?.close()}
          >
            <CloseIcon />
          </button>
        </div>

        <search className="search-input-wrap">
          <form method="GET" action="/shop" onSubmit={handleSubmitSearch} className="search-form-row">
            <input
              ref={inputRef}
              type="search"
              name="q"
              aria-label="Search products"
              className="search-input"
              placeholder="Search bags, colors, materials, or collections..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" className="ecom-primary-btn search-submit-btn">
              Search
            </button>
          </form>
        </search>

        <ul className="search-results-list">
          {results.map((item) => (
            <li key={item.id} className="search-result-item">
              <div className="search-result-row">
                <a
                  href={`/product/${item.slug}`}
                  className="search-result-btn"
                  onClick={(e) => {
                    e.preventDefault();
                    dialogRef.current?.close();
                    navigate(`/product/${item.slug}`);
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.fullName || item.name}
                    className="search-result-thumb"
                    loading="lazy"
                    width="56"
                    height="56"
                  />
                  <span className="search-result-meta">
                    <span className="search-result-name">
                      {item.fullName || item.name}
                    </span>
                    <span className="search-result-sub">
                      {item.collection} · {item.stock > 0 ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </span>
                  <span className="search-result-price">
                    {formatCurrency(item.priceNumber)}
                  </span>
                </a>
                <button
                  type="button"
                  className="search-quick-btn"
                  onClick={() => {
                    dialogRef.current?.close();
                    setQuickViewProduct(item);
                  }}
                >
                  Quick View
                </button>
              </div>
            </li>
          ))}
          {results.length === 0 && (
            <li className="search-empty">
              No matching pieces found for &ldquo;{query}&rdquo;.
            </li>
          )}
        </ul>
      </div>
    </dialog>
  );
}
