import React, { useEffect, useId, useRef } from 'react';
import { formatCurrency, useStore } from '../context/StoreContext';
import { CloseIcon } from './Icons';

export default function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    storeInfo,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
    navigate
  } = useStore();

  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const handleBackdropClick = (e) => {
        if (e.target === dialog) dialog.close();
      };
      dialog.addEventListener('click', handleBackdropClick);
      return () => dialog.removeEventListener('click', handleBackdropClick);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isCartOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isCartOpen && dialog.open) {
      dialog.close();
    }
  }, [isCartOpen]);

  const estimatedTotal = cartSubtotal;

  return (
    <dialog
      ref={dialogRef}
      className="cart-drawer-dialog"
      aria-labelledby={titleId}
      onClose={() => setIsCartOpen(false)}
      {...{ closedby: 'any' }}
    >
      <div className="cart-drawer-sheet">
        <div className="cart-drawer-header">
          <div>
            <h2 id={titleId} className="cart-drawer-title">
              Shopping Bag
            </h2>
            <p className="cart-drawer-subtitle">
              {cartCount} {cartCount === 1 ? 'piece' : 'pieces'} selected
            </p>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Close shopping bag"
            onClick={() => dialogRef.current?.close()}
          >
            <CloseIcon />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="cart-shipping-meter">
            <p className="cart-shipping-loyalty-note">
              <strong>Loyalty Rewards:</strong> Free shipping unlocks every 3 qualifying orders, plus automatic VIP discounts at 10 orders.
            </p>
          </div>
        )}

        <div className="cart-drawer-body">
          {cart.length === 0 ? (
            <div className="cart-empty-state">
              <div className="cart-empty-orb" aria-hidden="true">
                <img
                  src="/images/hero-pink-bag.png"
                  alt=""
                  width="120"
                  height="110"
                />
              </div>
              <h3>Your shopping bag is empty</h3>
              <p>
                Explore our sculpted bowlers, mirror-chrome editions, and pastel
                mini pouches.
              </p>
              <button
                type="button"
                className="ecom-primary-btn"
                onClick={() => {
                  dialogRef.current?.close();
                  navigate('/shop');
                }}
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <ul className="cart-items-list">
              {cart.map((item) => (
                <li key={item.cartKey} className="cart-item-row">
                  <button
                    type="button"
                    className="cart-item-thumb-wrap"
                    onClick={() => {
                      dialogRef.current?.close();
                      navigate(`/product/${item.slug}`);
                    }}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="cart-item-thumb"
                      width="76"
                      height="76"
                    />
                  </button>

                  <div className="cart-item-details">
                    <div className="cart-item-top">
                      <button
                        type="button"
                        className="cart-item-name"
                        onClick={() => {
                          dialogRef.current?.close();
                          navigate(`/product/${item.slug}`);
                        }}
                      >
                        {item.name}
                      </button>
                      <button
                        type="button"
                        className="cart-item-remove"
                        aria-label={`Remove ${item.name} from bag`}
                        onClick={() => removeFromCart(item.cartKey)}
                      >
                        Remove
                      </button>
                    </div>

                    <div className="cart-item-submeta">
                      <span
                        className={`cart-collection-badge is-${item.collectionKey || 'thrifts-and-fits'}`}
                      >
                        {item.collectionLabel || 'THRFTS & FTS'}
                      </span>
                      <span className="cart-item-variant">{item.variationName}</span>
                    </div>

                    <div className="cart-item-bottom">
                      <div className="qty-stepper" role="group" aria-label="Quantity">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            updateCartQuantity(item.cartKey, item.quantity - 1)
                          }
                        >
                          −
                        </button>
                        <span className="qty-val">{item.quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label="Increase quantity"
                          disabled={item.quantity >= item.maxStock}
                          onClick={() =>
                            updateCartQuantity(item.cartKey, item.quantity + 1)
                          }
                        >
                          +
                        </button>
                      </div>

                      <span className="cart-item-price">
                        {formatCurrency(item.lineTotal)}
                      </span>
                    </div>
                    {item.quantity >= item.maxStock && item.maxStock > 0 && (
                      <span className="cart-stock-note">
                        Max available stock ({item.maxStock}) selected
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-drawer-footer">
            <div className="cart-summary-lines">
              <div className="cart-summary-line">
                <span>Subtotal</span>
                <span>{formatCurrency(cartSubtotal)}</span>
              </div>
              <div className="cart-summary-line">
                <span>Shipping</span>
                <span>Calculated by destination</span>
              </div>
              <div className="cart-summary-line is-total">
                <span>Estimated Total</span>
                <span>{formatCurrency(estimatedTotal)}</span>
              </div>
            </div>

            <div className="cart-drawer-actions">
              <button
                type="button"
                className="ecom-primary-btn cart-checkout-btn"
                onClick={() => {
                  dialogRef.current?.close();
                  navigate('/checkout');
                }}
              >
                Proceed to Checkout · {formatCurrency(estimatedTotal)}
              </button>
              <button
                type="button"
                className="ecom-secondary-btn"
                onClick={() => {
                  dialogRef.current?.close();
                  navigate('/shop');
                }}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
