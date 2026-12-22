import React, { useEffect, useId, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { CloseIcon } from './Icons';

const CONFIGURED_SHOP_URL = (import.meta.env.VITE_SHOP_URL || '').trim();

const NAV_ITEMS = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'shop', label: 'Shop', path: '/shop' },
  { id: 'about', label: 'About', path: '/about' },
  { id: 'contact', label: 'Contact', path: '/contact' },
  { id: 'track', label: 'Track Order', path: '/track-order' },
  { id: 'gym-wear', label: 'Others (Gym Wear)', path: '/others/gym-wear' }
];

function resolveShopHref() {
  if (!CONFIGURED_SHOP_URL || typeof window === 'undefined') return '/shop';
  try {
    const targetUrl = new URL(CONFIGURED_SHOP_URL, window.location.origin);
    if (targetUrl.origin !== window.location.origin) {
      return targetUrl.toString();
    }
  } catch {
    // Fallback to relative /shop route
  }
  return '/shop';
}

export default function Header() {
  const {
    pathname,
    navigate,
    cartCount,
    isCartOpen,
    wishlist,
    setIsCartOpen,
    setIsSearchOpen,
    storeInfo
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileDialogRef = useRef(null);
  const mobileDrawerTitleId = useId();

  const isHomePage = pathname === '/';

  useEffect(() => {
    const dialog = mobileDialogRef.current;
    if (!dialog) return;
    if (mobileMenuOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileMenuOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileMenuOpen]);

  const isItemActive = (itemPath) => {
    if (itemPath === '/') return pathname === '/';
    if (itemPath === '/others/gym-wear') {
      return pathname.startsWith('/others/gym-wear') || pathname === '/gym-wear';
    }
    return pathname.startsWith(itemPath);
  };

  const shopHref = resolveShopHref();

  const handleNavClick = (e, item) => {
    if (item.id === 'shop' && shopHref !== '/shop') {
      return;
    }
    e.preventDefault();
    navigate(item.path);
  };

  return (
    <header className={`site-header ${isHomePage ? '' : 'site-header--subpage'}`}>
      <div className="header-left-cluster">
        {/* Mobile Menu Trigger (visible on compact phones) */}
        <button
          type="button"
          className="header-mobile-menu-btn"
          aria-label="Open navigation menu"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen(true)}
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <line x1="3" y1="6" x2="17" y2="6" />
            <line x1="3" y1="10" x2="14" y2="10" />
            <line x1="3" y1="14" x2="17" y2="14" />
          </svg>
        </button>

        {/* Left Oval Search Bar (opens product search dialog) */}
        <button
          type="button"
          className="header-search-pill"
          aria-label="Open product search"
          onClick={() => setIsSearchOpen(true)}
        >
          <svg
            className="header-search-pill-icon"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="7" cy="7" r="4.6" />
            <line x1="10.4" y1="10.4" x2="14" y2="14" />
          </svg>
          <span className="header-search-pill-text">Search pieces...</span>
        </button>
      </div>

      {/* Center Primary Navigation */}
      <nav className="header-nav" aria-label="Primary navigation">
        <ul className="header-nav-list">
          {NAV_ITEMS.map((item) => {
            const isActive = isItemActive(item.path);
            const href = item.id === 'shop' ? shopHref : item.path;
            return (
              <li key={item.id} className="header-nav-item">
                <a
                  href={href}
                  className={`header-nav-link ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => handleNavClick(e, item)}
                >
                  <span>{item.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Right Utility Controls: Saved Wishlist & Shopping Cart */}
      <div className="header-utilities">
        {wishlist.length > 0 && (
          <button
            type="button"
            className="header-icon-btn header-wishlist-btn"
            aria-label={`View ${wishlist.length} saved wishlist items`}
            onClick={() => navigate('/shop?wishlist=1')}
          >
            <svg
              className="header-search-icon"
              viewBox="0 0 18 18"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M9 15.3l-1.1-1C4 10.8 1.5 8.5 1.5 5.7 1.5 3.4 3.3 1.6 5.6 1.6c1.3 0 2.5.6 3.4 1.6.9-1 2.1-1.6 3.4-1.6 2.3 0 4.1 1.8 4.1 4.1 0 2.8-2.5 5.1-6.4 8.6L9 15.3z" />
            </svg>
            <span className="header-badge-count is-subtle">{wishlist.length}</span>
          </button>
        )}

        <button
          type="button"
          className={`header-icon-btn header-cart-btn${
            cartCount > 0 ? ' has-items' : ''
          }${isCartOpen ? ' is-checking' : ''}`}
          aria-label={`Open shopping bag (${cartCount} items)`}
          aria-expanded={isCartOpen}
          onClick={() => setIsCartOpen(true)}
        >
          <svg
            className="header-cart-icon"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4.2 6.2h9.6l.9 9.3H3.3l.9-9.3z" />
            <path d="M6.4 6.2V4.8a2.6 2.6 0 0 1 5.2 0v1.4" />
          </svg>
          {cartCount > 0 && (
            <span
              key={cartCount}
              className="header-badge-count header-cart-count"
              aria-live="polite"
            >
              {cartCount}
            </span>
          )}
        </button>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      <dialog
        ref={mobileDialogRef}
        className="mobile-nav-dialog"
        aria-labelledby={mobileDrawerTitleId}
        onClose={() => setMobileMenuOpen(false)}
        {...{ closedby: 'any' }}
      >
        <div className="mobile-nav-sheet">
          <div className="mobile-nav-top">
            <span id={mobileDrawerTitleId} className="mobile-nav-brand">
              Thrifts &amp; Fits by Hershe
            </span>
            <button
              type="button"
              className="dialog-close-btn"
              aria-label="Close navigation menu"
              onClick={() => setMobileMenuOpen(false)}
            >
              <CloseIcon />
            </button>
          </div>

          <ul className="mobile-nav-links">
            {NAV_ITEMS.map((item) => {
              const href = item.id === 'shop' ? shopHref : item.path;
              return (
                <li key={item.id}>
                  <a
                    href={href}
                    className={isItemActive(item.path) ? 'is-active' : ''}
                    onClick={(e) => {
                      setMobileMenuOpen(false);
                      handleNavClick(e, item);
                    }}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="mobile-nav-footer">
            <button
              type="button"
              className="ecom-primary-btn"
              onClick={() => {
                setMobileMenuOpen(false);
                if (shopHref !== '/shop') {
                  window.location.href = shopHref;
                } else {
                  navigate('/shop');
                }
              }}
            >
              Shop All Products
            </button>
          </div>
        </div>
      </dialog>
    </header>
  );
}
