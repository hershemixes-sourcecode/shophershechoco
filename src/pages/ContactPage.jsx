import React, { useEffect, useId, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { attachFormValidationSync } from '../utils/formValidation';
import { AlertIcon, CheckIcon } from '../components/Icons';
import {
  FacebookIcon,
  InstagramIcon,
  TelegramIcon,
  WhatsAppIcon
} from '../components/SocialIcons';

export default function ContactPage() {
  const { storeInfo, showToast } = useStore();

  const [formState, setFormState] = useState({
    name: '',
    email: '',
    subject: 'Order & Sizing Inquiry',
    message: '',
    website_url: '' // Honeypot
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const formRef = useRef(null);
  const idBase = useId();

  useEffect(() => {
    return attachFormValidationSync(formRef.current);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedSuccess('');
    const form = formRef.current;
    if (form && !form.checkValidity()) {
      form.querySelector(':invalid')?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formState)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send message.');

      setSubmittedSuccess(
        data.message ||
          'Thank you for reaching out. Our concierge team has received your inquiry.'
      );
      setFormState({
        name: '',
        email: '',
        subject: 'Order & Sizing Inquiry',
        message: '',
        website_url: ''
      });
      form?.reset();
      showToast('Inquiry sent to Thrifts & Fits by Hershe.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const faqs = Array.isArray(storeInfo.faqs) ? storeInfo.faqs : [];

  return (
    <div className="ecom-page contact-page">
      <section className="subpage-hero-banner">
        <div className="subpage-hero-inner">
          <span className="detail-kicker">Customer Concierge</span>
          <h1 className="subpage-serif-heading">Contact &amp; Support</h1>
          <p className="subpage-lead-copy">
            Questions about availability, order verification, or care for your
            Hershe piece? Reach out directly to our team below.
          </p>
        </div>
      </section>

      <div className="contact-container">
        <div className="contact-main-grid">
          {/* Contact Information & Social Channels */}
          <aside className="contact-info-card">
            <h2 className="ecom-legend">Direct Channels</h2>
            <p className="contact-side-copy">
              Our client care team responds to order, payment verification, and
              product inquiries Monday through Saturday.
            </p>

            <div className="contact-channels-list">
              <div className="contact-channel-item">
                <span className="contact-channel-label">Email</span>
                <a
                  href={`mailto:${storeInfo.contactEmail || 'aeloveu1994@gmail.com'}`}
                  className="contact-channel-val"
                >
                  {storeInfo.contactEmail || 'aeloveu1994@gmail.com'}
                </a>
              </div>

              <div className="contact-channel-item">
                <span className="contact-channel-label">Hong Kong Phone / WhatsApp</span>
                <a
                  href={`tel:${(storeInfo.contactPhone || '+852 97664217').replace(/\s+/g, '')}`}
                  className="contact-channel-val"
                >
                  {storeInfo.contactPhone || '+852 97664217'}
                </a>
              </div>

              <div className="contact-channel-item">
                <span className="contact-channel-label">Telegram</span>
                <a
                  href={storeInfo.telegramUrl || 'https://t.me/hershe_choco'}
                  target="_blank"
                  rel="noreferrer"
                  className="contact-channel-val"
                >
                  {storeInfo.telegramHandle || '@hershe_choco'}
                </a>
              </div>

              <div className="contact-channel-item">
                <span className="contact-channel-label">Social &amp; Messaging</span>
                <div className="footer-socials contact-socials">
                  <a
                    href={
                      storeInfo.facebookUrl ||
                      'https://www.facebook.com/share/18eHLu4xwj/?mibextid=wwXIfr'
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="footer-social-icon-btn"
                    aria-label="Facebook (Hershe Choco)"
                    title="Facebook (Hershe Choco)"
                  >
                    <FacebookIcon />
                  </a>
                  <a
                    href={
                      storeInfo.instagramUrl ||
                      'https://www.instagram.com/hershechoco.tnf?dmpr=MWY5ZmJwODFuMTJjZA%3D%3D&utm_source=qr'
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="footer-social-icon-btn"
                    aria-label="Instagram (@hershechoco.tnf)"
                    title="Instagram (@hershechoco.tnf)"
                  >
                    <InstagramIcon />
                  </a>
                  <a
                    href={storeInfo.telegramUrl || 'https://t.me/hershe_choco'}
                    target="_blank"
                    rel="noreferrer"
                    className="footer-social-icon-btn"
                    aria-label={`Telegram (${storeInfo.telegramHandle || '@hershe_choco'})`}
                    title={`Telegram (${storeInfo.telegramHandle || '@hershe_choco'})`}
                  >
                    <TelegramIcon />
                  </a>
                  <a
                    href={storeInfo.whatsappUrl || 'https://wa.me/85297664217'}
                    target="_blank"
                    rel="noreferrer"
                    className="footer-social-icon-btn"
                    aria-label={`WhatsApp (${storeInfo.contactPhone || '+852 97664217'})`}
                    title={`WhatsApp (${storeInfo.contactPhone || '+852 97664217'})`}
                  >
                    <WhatsAppIcon />
                  </a>
                </div>
              </div>
            </div>
          </aside>

          {/* Validated Customer Inquiry Form */}
          <section className="contact-form-card" aria-labelledby="inquiry-heading">
            <h2 id="inquiry-heading" className="ecom-legend">
              Send an Inquiry
            </h2>

            {submittedSuccess && (
              <div className="ecom-alert-banner is-success" role="status">
                <CheckIcon />
                <span>{submittedSuccess}</span>
              </div>
            )}
            {errorMsg && (
              <div className="ecom-alert-banner is-error" role="alert">
                <span>{errorMsg}</span>
              </div>
            )}

            <form
              ref={formRef}
              method="POST"
              action="/api/inquiries"
              onSubmit={handleSubmit}
              noValidate
            >
              {/* Invisible anti-bot honeypot field */}
              <div className="visually-hidden" aria-hidden="true">
                <label htmlFor={`${idBase}-hp`}>Website</label>
                <input
                  id={`${idBase}-hp`}
                  type="text"
                  name="website_url"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formState.website_url}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, website_url: e.target.value }))
                  }
                />
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor={`${idBase}-name`} className="form-label">
                    Full Name
                  </label>
                  <input
                    id={`${idBase}-name`}
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    placeholder="Your name"
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, name: e.target.value }))
                    }
                    data-error={`${idBase}-name-err`}
                    className="ecom-input"
                  />
                  <div id={`${idBase}-name-err`} className="field-error-msg">
                    <AlertIcon />
                    <span>Please enter your name.</span>
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor={`${idBase}-email`} className="form-label">
                    Email Address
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
                    value={formState.email}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, email: e.target.value }))
                    }
                    data-error={`${idBase}-email-err`}
                    className="ecom-input"
                  />
                  <div id={`${idBase}-email-err`} className="field-error-msg">
                    <AlertIcon />
                    <span>Please enter a valid email address.</span>
                  </div>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor={`${idBase}-subj`} className="form-label">
                  Topic
                </label>
                <select
                  id={`${idBase}-subj`}
                  name="subject"
                  className="ecom-select"
                  value={formState.subject}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, subject: e.target.value }))
                  }
                >
                  <option value="Order & Sizing Inquiry">
                    Order &amp; Sizing Inquiry
                  </option>
                  <option value="Payment Verification">
                    Payment Verification
                  </option>
                  <option value="Shipping & Delivery">
                    Shipping &amp; Delivery
                  </option>
                  <option value="Order Support & Policy Inquiry">
                    Order Support &amp; Policy Inquiry
                  </option>
                  <option value="General Question">General Question</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor={`${idBase}-msg`} className="form-label">
                  Message
                </label>
                <textarea
                  id={`${idBase}-msg`}
                  name="message"
                  rows={4}
                  required
                  minLength={8}
                  placeholder="How can we help you today? Include your order reference (TFH-...) if inquiring about an existing order."
                  value={formState.message}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, message: e.target.value }))
                  }
                  data-error={`${idBase}-msg-err`}
                  className="ecom-textarea"
                />
                <div id={`${idBase}-msg-err`} className="field-error-msg">
                  <AlertIcon />
                  <span>Please enter your message (at least 8 characters).</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="ecom-primary-btn"
              >
                {submitting ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          </section>
        </div>

        {/* Frequently Asked Questions */}
        {faqs.length > 0 && (
          <section id="faq" className="contact-faq-section" aria-labelledby="faq-heading">
            <div className="showcase-section-header">
              <h2 id="faq-heading" className="showcase-serif-title">
                Frequently Asked Questions
              </h2>
              <span className="showcase-title-underline" aria-hidden="true" />
            </div>

            <div className="faq-accordion-list">
              {faqs.map((item, idx) => (
                <details
                  key={idx}
                  className="pdp-details-panel faq-item"
                  open={idx === 0}
                >
                  <summary>{item.q}</summary>
                  <p className="pdp-shipping-copy">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
