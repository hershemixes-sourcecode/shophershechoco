import React, { useEffect, useId, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { attachFormValidationSync } from '../utils/formValidation';
import { AlertIcon } from './Icons';

/**
 * Editorial statement + THE HERSHE EDIT subscription split band placed below the
 * Sculpted Luxury lookbook grid.
 */
export default function HersheEditBanner() {
  const { showToast } = useStore();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const formRef = useRef(null);
  const emailId = useId();
  const errorId = useId();

  useEffect(() => {
    return attachFormValidationSync(formRef.current);
  }, []);

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    const form = formRef.current;
    if (form && !form.checkValidity()) {
      const firstInvalid = form.querySelector(':invalid');
      firstInvalid?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Subscription failed.');
      setNewsletterEmail('');
      form?.reset();
      showToast(data.message || 'Subscribed to newsletter.');
    } catch (err) {
      showToast(err.message || 'Could not subscribe.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="the-hershe-edit"
      className="he-section"
      aria-labelledby="hershe-edit-heading"
    >
      {/* Distinct Y2K Liquid Chrome Ornaments placed diagonally in outer margins */}
      <img
        src="/images/decor-chrome-openheart.png"
        alt=""
        aria-hidden="true"
        className="decor-ornament decor-he-openheart"
        width="437"
        height="417"
        loading="lazy"
      />
      <img
        src="/images/decor-chrome-star.png"
        alt=""
        aria-hidden="true"
        className="decor-ornament decor-he-star"
        width="265"
        height="278"
        loading="lazy"
      />

      <div className="he-inner">
        {/* Left Side: Asymmetric 3-Line Editorial Display Typography */}
        <div className="he-statement-col">
          <h2 className="he-display-headline">
            <span className="he-line">BIGGER CHECKOUTS</span>
            <span className="he-line he-line--indent">UNLOCK EXCLUSIVE</span>
            <span className="he-line">PROMO REWARDS.</span>
          </h2>
          <p className="he-promo-note">
            Special tier promos apply automatically to larger checkouts. Subscribe
            for private codes and VIP bundle perks.
          </p>
        </div>

        {/* Right Side: THE HERSHE EDIT Subscription Form */}
        <div className="he-newsletter-col">
          <h3 className="he-col-heading" id="hershe-edit-heading">
            THE HERSHE EDIT
          </h3>
          <p className="he-newsletter-copy">
            Be the first to discover new arrivals, curated finds, and exclusive
            updates from Hershe.
          </p>

          <form
            ref={formRef}
            action="/api/newsletter"
            method="POST"
            aria-labelledby="hershe-edit-heading"
            className="he-newsletter-form"
            onSubmit={handleNewsletterSubmit}
            noValidate
          >
            <div className="he-field-group">
              <label htmlFor={emailId} className="he-field-label">
                Email address
              </label>
              <div className="he-input-row">
                <input
                  type="email"
                  id={emailId}
                  name="email"
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="you@example.com"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  data-error={errorId}
                  className="he-email-input"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="he-subscribe-btn"
                >
                  {submitting ? 'Joining...' : 'Subscribe'}
                </button>
              </div>
              <div id={errorId} className="field-error-msg he-field-error">
                <AlertIcon />
                <span>Please enter a valid email address (e.g. you@example.com).</span>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
