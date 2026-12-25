import React, { useEffect, useId, useRef, useState } from 'react';
import { formatCurrency, useStore } from '../context/StoreContext';
import { attachFormValidationSync } from '../utils/formValidation';
import { AlertIcon } from '../components/Icons';

const ALL_STATUSES = [
  'Pending',
  'Awaiting Payment',
  'Payment Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Delivered'
];

export default function TrackOrderPage() {
  const { searchParams, navigate } = useStore();
  const initialRef = searchParams.get('ref') || '';
  const initialEmail = searchParams.get('email') || '';

  const [refInput, setRefInput] = useState(initialRef);
  const [emailInput, setEmailInput] = useState(initialEmail);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const formRef = useRef(null);
  const idBase = useId();

  useEffect(() => {
    return attachFormValidationSync(formRef.current);
  }, []);

  const lookupOrder = async (refVal, emailVal) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?ref=${encodeURIComponent(
          refVal.trim()
        )}&email=${encodeURIComponent(emailVal.trim())}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Order not found.');
      setOrder(data.order);
    } catch (err) {
      setOrder(null);
      setError(err.message || 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialRef && initialEmail) {
      lookupOrder(initialRef, initialEmail);
    }
  }, [initialRef, initialEmail]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const form = formRef.current;
    if (form && !form.checkValidity()) {
      form.querySelector(':invalid')?.focus();
      return;
    }
    lookupOrder(refInput, emailInput);
  };

  const activeIdx = order ? ALL_STATUSES.indexOf(order.orderStatus) : -1;

  return (
    <div className="ecom-page track-page">
      <section className="subpage-hero-banner">
        <div className="subpage-hero-inner">
          <span className="detail-kicker">Order Concierge</span>
          <h1 className="subpage-serif-heading">Track Your Order</h1>
          <p className="subpage-lead-copy">
            Enter your unique Order Reference Number and the email address used
            at checkout to check real-time payment and fulfillment status.
          </p>
        </div>
      </section>

      <div className="track-container">
        <form
          ref={formRef}
          method="GET"
          action="/api/orders/track"
          className="track-lookup-card"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor={`${idBase}-ref`} className="form-label">
                Order Reference Number
              </label>
              <input
                id={`${idBase}-ref`}
                name="ref"
                type="text"
                required
                autoCorrect="off"
                autoCapitalize="characters"
                placeholder="TFH-20261201-XXXXXX"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                data-error={`${idBase}-ref-err`}
                className="ecom-input"
              />
              <div id={`${idBase}-ref-err`} className="field-error-msg">
                <AlertIcon />
                <span>Enter your Order Reference Number (starts with TFH).</span>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor={`${idBase}-email`} className="form-label">
                Checkout Email Address
              </label>
              <input
                id={`${idBase}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                data-error={`${idBase}-email-err`}
                className="ecom-input"
              />
              <div id={`${idBase}-email-err`} className="field-error-msg">
                <AlertIcon />
                <span>Enter the email address used when placing your order.</span>
              </div>
            </div>
          </div>

          <div className="track-submit-row">
            <button
              type="submit"
              disabled={loading}
              className="ecom-primary-btn"
            >
              {loading ? 'Checking Status...' : 'Check Order Status'}
            </button>
          </div>

          {error && (
            <div className="ecom-alert-banner is-error" role="alert">
              {error}
            </div>
          )}
        </form>

        {order && (
          <div className="track-result-card">
            <div className="track-result-header">
              <div>
                <span className="detail-kicker">
                  Placed {new Date(order.createdAt).toLocaleDateString()}
                </span>
                <h2>Order {order.referenceNumber}</h2>
              </div>
              <div className="track-badges-pair">
                <span className="status-badge-pill">{order.orderStatus}</span>
                <span className="status-badge-pill is-soft">
                  Payment: {order.paymentStatus}
                </span>
              </div>
            </div>

            {order.orderStatus === 'Cancelled' ? (
              <div className="ecom-alert-banner is-error">
                This order has been <strong>Cancelled</strong>. If you have
                questions, please reach out via our{' '}
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/contact');
                  }}
                >
                  Contact Us
                </a>{' '}
                page.
              </div>
            ) : (
              <div className="status-timeline-bar" aria-label="Fulfillment progress">
                {ALL_STATUSES.map((st, idx) => {
                  const isDone = activeIdx !== -1 && idx <= activeIdx;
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

            <div className="confirmation-details-grid">
              <div>
                <h3 className="track-subhead">Delivery Destination</h3>
                <p>
                  <strong>{order.customerName}</strong>
                </p>
                <p>
                  {order.addressStreet}, {order.addressCity},{' '}
                  {order.addressProvince} {order.addressPostal}
                </p>
                <p className="review-note-line">
                  Payment Method: {order.paymentMethod}
                </p>
                {order.paymentReference && (
                  <p className="review-note-line">
                    Reference: <code>{order.paymentReference}</code>
                  </p>
                )}
                {order.paymentProofImage && (
                  <div className="track-proof-preview">
                    <span className="review-note-line">Saved Proof of Payment:</span>
                    <img
                      src={order.paymentProofImage}
                      alt="Saved payment confirmation screenshot"
                      className="confirmation-proof-thumb"
                    />
                  </div>
                )}
              </div>

              <div>
                <h3 className="track-subhead">Order Summary</h3>
                <ul className="review-items-list">
                  {order.items.map((it, idx) => (
                    <li key={idx} className="review-item-row">
                      <img
                        src={it.image}
                        alt={it.name}
                        width="52"
                        height="52"
                        className="review-item-thumb"
                      />
                      <div className="review-item-meta">
                        <strong>{it.name}</strong>
                        <span>
                          {it.variationName} × {it.quantity}
                        </span>
                      </div>
                      <span className="review-item-total">
                        {formatCurrency(it.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="track-total-row">
                  <span>Order Total ({order.currency || 'HKD'})</span>
                  <strong>{formatCurrency(order.total)}</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
