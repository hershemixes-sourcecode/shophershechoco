import React, { useEffect, useState } from 'react';
import { formatCurrency, useStore } from '../context/StoreContext';
import { CheckIcon } from '../components/Icons';

const ORDER_STATUS_STEPS = [
  'Pending',
  'Awaiting Payment',
  'Payment Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Delivered'
];

export default function OrderConfirmationPage({ referenceNumber }) {
  const { searchParams, navigate, showToast } = useStore();
  const emailParam = searchParams.get('email') || '';

  const [order, setOrder] = useState(() => {
    try {
      const cached = window.sessionStorage.getItem(
        `tfh_order_${referenceNumber}`
      );
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(!order);
  const [error, setError] = useState('');

  useEffect(() => {
    const emailToQuery = emailParam || order?.customerEmail;
    if (!referenceNumber || !emailToQuery) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/orders/track?ref=${encodeURIComponent(
            referenceNumber
          )}&email=${encodeURIComponent(emailToQuery)}`
        );
        const data = await res.json();
        if (!active) return;
        if (res.ok && data.order) {
          setOrder(data.order);
        } else if (!order) {
          setError(data.error || 'Could not retrieve order confirmation.');
        }
      } catch {
        if (!order && active) {
          setError('Unable to load order details right now.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [referenceNumber, emailParam]);

  if (loading) {
    return (
      <div className="ecom-page confirmation-page">
        <div className="pdp-loading-shell">Preparing your order confirmation...</div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="ecom-page confirmation-page">
        <div className="catalog-empty-state">
          <h1>Lookup Your Order Confirmation</h1>
          <p>
            {error ||
              'Enter your order reference number and email address on our Track Order page to view your full receipt.'}
          </p>
          <button
            type="button"
            className="ecom-primary-btn"
            onClick={() =>
              navigate(
                `/track-order?ref=${encodeURIComponent(referenceNumber || '')}`
              )
            }
          >
            Go to Order Tracking
          </button>
        </div>
      </div>
    );
  }

  const currentStepIdx = ORDER_STATUS_STEPS.indexOf(order.orderStatus);

  return (
    <div className="ecom-page confirmation-page">
      <div className="confirmation-container">
        <div className="confirmation-hero-card">
          <span className="confirmation-check-badge" aria-hidden="true">
            <CheckIcon />
          </span>
          <span className="detail-kicker">Order Confirmed</span>
          <h1 className="subpage-serif-heading">
            Thank You, {order.customerName}
          </h1>
          <p className="confirmation-lead">
            Your Thrifts &amp; Fits by Hershe order has been recorded. Save your
            unique Order Reference Number below to check real-time fulfillment
            updates anytime.
          </p>

          <div className="order-ref-banner">
            <div>
              <span className="order-ref-label">Order Reference Number</span>
              <strong className="order-ref-code">{order.referenceNumber}</strong>
            </div>
            <button
              type="button"
              className="ecom-secondary-btn"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(order.referenceNumber);
                  showToast('Order reference copied to clipboard.');
                } catch {
                  // Ignore
                }
              }}
            >
              Copy Reference
            </button>
          </div>

          {/* Live Status Tracker */}
          {order.orderStatus === 'Cancelled' ? (
            <div className="ecom-alert-banner is-error">
              Order Status: <strong>Cancelled</strong>
            </div>
          ) : (
            <div className="status-timeline-bar" aria-label="Order status">
              {ORDER_STATUS_STEPS.map((st, idx) => {
                const isDone = currentStepIdx !== -1 && idx <= currentStepIdx;
                const isCurrent = st === order.orderStatus;
                return (
                  <div
                    key={st}
                    className={`status-timeline-node ${isDone ? 'is-done' : ''} ${
                      isCurrent ? 'is-current' : ''
                    }`}
                  >
                    <span className="timeline-dot" />
                    <span className="timeline-label">{st}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="confirmation-details-grid">
          <section className="confirmation-panel">
            <h2>Payment &amp; Delivery Information</h2>
            <dl className="confirmation-dl">
              <div>
                <dt>Order Status</dt>
                <dd>
                  <span className="status-badge-pill">{order.orderStatus}</span>
                </dd>
              </div>
              <div>
                <dt>Payment Status</dt>
                <dd>
                  <span className="status-badge-pill is-soft">
                    {order.paymentStatus}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Payment Method</dt>
                <dd>{order.paymentMethod}</dd>
              </div>
              {order.paymentReference && (
                <div>
                  <dt>Submitted Reference</dt>
                  <dd>
                    <code>{order.paymentReference}</code>
                  </dd>
                </div>
              )}
              {order.paymentProofImage && (
                <div>
                  <dt>Payment Proof Screenshot</dt>
                  <dd>
                    <img
                      src={order.paymentProofImage}
                      alt="Submitted payment confirmation screenshot"
                      className="confirmation-proof-thumb"
                    />
                  </dd>
                </div>
              )}
              <div>
                <dt>Recipient</dt>
                <dd>
                  {order.customerName} ({order.customerPhone})
                </dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{order.customerEmail}</dd>
              </div>
              <div>
                <dt>Delivery Address ({order.countryCode || order.destinationZone || 'Verified'})</dt>
                <dd>
                  {order.addressStreet}, {order.addressCity},{' '}
                  {order.addressProvince} {order.addressPostal}
                </dd>
              </div>
              {order.rewardSummary && (
                <div>
                  <dt>Order Reward Tier</dt>
                  <dd>
                    <strong>{order.rewardSummary}</strong> ({order.qualifyingOrdersAtCheckout || 0} qualifying orders)
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="confirmation-panel">
            <h2>Purchased Pieces</h2>
            <ul className="review-items-list">
              {order.items.map((item, i) => (
                <li key={`${item.productId}-${i}`} className="review-item-row">
                  <img
                    src={item.image}
                    alt={item.name}
                    width="60"
                    height="60"
                    className="review-item-thumb"
                  />
                  <div className="review-item-meta">
                    <strong>{item.name}</strong>
                    <span>
                      {item.collectionLabel ||
                        (item.collection === 'gym-wear' ? 'GYM WEAR' : 'THRFTS & FTS')}{' '}
                      · {item.variationName} · Qty {item.quantity}
                    </span>
                  </div>
                  <span className="review-item-total">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="cart-summary-lines checkout-totals-block">
              <div className="cart-summary-line">
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="cart-summary-line is-discount">
                  <span>Automatic Loyalty Discount</span>
                  <span>−{formatCurrency(order.discountAmount)}</span>
                </div>
              )}
              <div className="cart-summary-line">
                <span>Shipping</span>
                <span>
                  {order.shippingFee === 0
                    ? 'FREE'
                    : formatCurrency(order.shippingFee)}
                </span>
              </div>
              <div className="cart-summary-line is-total">
                <span>Total (Currency: {order.currency || 'HKD'})</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>

            <div className="policy-summary-callout">
              <strong>No Refund &amp; No Return Policy</strong>
              <p>
                All purchases are final. We do not accept returns, exchanges, or refunds once an order has been confirmed and processed, subject to mandatory consumer protections under applicable Hong Kong law.
              </p>
            </div>
          </section>
        </div>

        <div className="confirmation-bottom-actions">
          <button
            type="button"
            className="ecom-secondary-btn"
            onClick={() =>
              navigate(
                `/track-order?ref=${encodeURIComponent(
                  order.referenceNumber
                )}&email=${encodeURIComponent(order.customerEmail)}`
              )
            }
          >
            Track Order Status
          </button>
          <button
            type="button"
            className="ecom-primary-btn"
            onClick={() => navigate('/shop')}
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}
