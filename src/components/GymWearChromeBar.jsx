import React from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../context/StoreContext';

const EASE_SWISS = [0.22, 1, 0.36, 1];

export default function GymWearChromeBar({
  activeRoute = 'lookbook',
  isHidden = false
}) {
  const { cartCount, isCartOpen, setIsCartOpen, navigate } = useStore();

  return (
    <motion.header
      className={`gw-clean-nav ${activeRoute === 'shop' ? 'is-solid' : ''}`}
      aria-label="Gym Wear navigation"
      initial={false}
      animate={{
        opacity: isHidden ? 0 : 1,
        y: isHidden ? -8 : 0
      }}
      transition={{ duration: 0.4, ease: EASE_SWISS }}
      style={{ pointerEvents: isHidden ? 'none' : 'auto' }}
    >
      <div className="gw-clean-nav-inner">
        <a
          href="/others/gym-wear"
          className="gw-clean-brand"
          onClick={(e) => {
            e.preventDefault();
            navigate('/others/gym-wear');
          }}
        >
          Hershe Choco
        </a>

        <nav className="gw-clean-links" aria-label="Gym Wear editorial and store links">
          <a
            href="/others/gym-wear"
            className={`gw-clean-link ${activeRoute === 'lookbook' ? 'is-active' : ''}`}
            aria-current={activeRoute === 'lookbook' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate('/others/gym-wear');
            }}
          >
            Gallery
          </a>
          <a
            href="#self-love-discipline"
            className="gw-clean-link"
            onClick={(e) => {
              e.preventDefault();
              const el = document.getElementById('card-self-love-discipline');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              } else {
                navigate('/others/gym-wear');
              }
            }}
          >
            Stories
          </a>
          <a
            href="/others/gym-wear/shop"
            className={`gw-clean-link ${activeRoute === 'shop' ? 'is-active' : ''}`}
            aria-current={activeRoute === 'shop' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate('/others/gym-wear/shop');
            }}
          >
            Gym Wear Store
          </a>
          <a
            href="/shop"
            className="gw-clean-link"
            onClick={(e) => {
              e.preventDefault();
              navigate('/shop');
            }}
          >
            THRFTS &amp; FTS
          </a>
          <button
            type="button"
            className="gw-clean-cart-btn"
            aria-label={`Open shared shopping bag (${cartCount} items)`}
            aria-expanded={isCartOpen}
            onClick={() => setIsCartOpen(true)}
          >
            <span>Cart</span>
            <span className="gw-clean-cart-dot" aria-hidden="true">
              ·
            </span>
            <span aria-live="polite">{cartCount}</span>
          </button>
        </nav>
      </div>
    </motion.header>
  );
}
