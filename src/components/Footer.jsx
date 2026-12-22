import React, { useEffect, useId, useRef, useState } from 'react';
import { NO_RETURN_POLICY_COPY, useStore } from '../context/StoreContext';
import { CloseIcon } from './Icons';
import {
  FacebookIcon,
  InstagramIcon,
  MailIcon,
  TelegramIcon,
  WhatsAppIcon
} from './SocialIcons';

const POLICY_LABELS = {
  shipping: 'Shipping Information',
  returns: 'No Refund & No Return Policy',
  privacy: 'Privacy Policy',
  terms: 'Terms & Conditions'
};

export default function Footer() {
  const { storeInfo, navigate } = useStore();
  const [activePolicyKey, setActivePolicyKey] = useState(null);

  const policyDialogRef = useRef(null);
  const policyTitleId = useId();

  useEffect(() => {
    const dialog = policyDialogRef.current;
    if (!dialog) return;
    if (activePolicyKey && !dialog.open) {
      dialog.showModal();
    } else if (!activePolicyKey && dialog.open) {
      dialog.close();
    }
  }, [activePolicyKey]);

  const policies = storeInfo?.policies || {};
  const hasPolicy = (key) => Boolean(policies[key] && String(policies[key]).trim().length > 0);

  return (
    <footer className="site-footer">
      {/* Pure-White Realistic Atmospheric Clouds across the Footer */}
      <div className="footer-clouds" aria-hidden="true">
        <img
          src="/images/hero-white-wisp-left.png"
          alt=""
          className="footer-cloud footer-cloud--left"
        />
        <img
          src="/images/hero-white-wisp-puff.png"
          alt=""
          className="footer-cloud footer-cloud--center"
        />
        <img
          src="/images/hero-white-cloud-1.png"
          alt=""
          className="footer-cloud footer-cloud--right"
        />
      </div>
      <div className="footer-container">
        {/* Column 1 — Brand Identity */}
        <div className="footer-brand-col">
          <a
            href="/"
            className="footer-logo-link"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
          >
            <img
              src="/images/footer-hc-logo-hd.png"
              alt={storeInfo.storeName || 'HersheChoco THRFTS & FTS EST. 27'}
              className="footer-logo-img"
              loading="lazy"
              width="2212"
              height="1376"
            />
          </a>

          <p className="footer-brand-desc">
            Fashion is more than what you wear. It&apos;s how you express who
            you are. Discover thoughtfully curated pieces that bring
            individuality, confidence, and character to every outfit.
          </p>
        </div>

        {/* Column 2 — Explore */}
        <div className="footer-links-col">
          <h3 className="footer-col-heading">Explore</h3>
          <ul className="footer-links-list">
            <li>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
              >
                Home
              </a>
            </li>
            <li>
              <a
                href="/shop"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/shop');
                }}
              >
                Shop All
              </a>
            </li>
            <li>
              <a
                href="/#featured-collection"
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById('featured-collection');
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  } else {
                    navigate('/shop');
                  }
                }}
              >
                Collections
              </a>
            </li>
            <li>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/about');
                }}
              >
                About Us
              </a>
            </li>
            <li>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact');
                }}
              >
                Contact Us
              </a>
            </li>
          </ul>
        </div>

        {/* Column 3 — Customer Care */}
        <div className="footer-links-col">
          <h3 className="footer-col-heading">Customer Care</h3>
          <ul className="footer-links-list">
            <li>
              <a
                href="/track-order"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/track-order');
                }}
              >
                Track Your Order
              </a>
            </li>
            <li>
              <a
                href="/contact#faq"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact#faq');
                }}
              >
                Frequently Asked Questions
              </a>
            </li>
            {hasPolicy('shipping') && (
              <li>
                <button
                  type="button"
                  className="footer-policy-btn"
                  onClick={() => setActivePolicyKey('shipping')}
                >
                  Shipping Information
                </button>
              </li>
            )}
            <li>
              <button
                type="button"
                className="footer-policy-btn"
                onClick={() => setActivePolicyKey('returns')}
              >
                No Refund &amp; No Return Policy
              </button>
            </li>
            <li>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact');
                }}
              >
                Contact Support
              </a>
            </li>
          </ul>
        </div>

        {/* Column 4 — Connect & Social Media Icons (moved into former Edit column) */}
        <div className="footer-socials-col">
          <h3 className="footer-col-heading">CONNECT WITH US</h3>
          <p className="footer-newsletter-copy">
            Follow our latest curations or message us directly for styling
            support and order assistance.
          </p>

          <div className="footer-socials" aria-label="Contact and social links">
            <a
              href={`mailto:${storeInfo.contactEmail || 'aeloveu1994@gmail.com'}`}
              className="footer-social-icon-btn"
              aria-label={`Email (${storeInfo.contactEmail || 'aeloveu1994@gmail.com'})`}
              title={storeInfo.contactEmail || 'aeloveu1994@gmail.com'}
            >
              <MailIcon className="social-brand-svg" />
            </a>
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
              title={`HK / WhatsApp: ${storeInfo.contactPhone || '+852 97664217'}`}
            >
              <WhatsAppIcon />
            </a>
          </div>
        </div>
      </div>

      <div className="footer-policy-strip">
        <p>
          <strong>No Refund &amp; No Return Policy:</strong>{' '}
          {policies.returns || NO_RETURN_POLICY_COPY}
        </p>
      </div>

      <div className="footer-bottom-bar">
        <p>
          THRFTS &amp; FTS EST. 27 by Hershe Choco. All rights reserved. Prices listed in HKD.
        </p>
        <div className="footer-bottom-meta">
          {hasPolicy('privacy') && (
            <button
              type="button"
              className="footer-bottom-link"
              onClick={() => setActivePolicyKey('privacy')}
            >
              Privacy Policy
            </button>
          )}
          {hasPolicy('terms') && (
            <button
              type="button"
              className="footer-bottom-link"
              onClick={() => setActivePolicyKey('terms')}
            >
              Terms &amp; Conditions
            </button>
          )}
          <a
            href="/admin"
            className="footer-admin-link"
            onClick={(e) => {
              e.preventDefault();
              navigate('/admin');
            }}
          >
            Store Admin
          </a>
        </div>
      </div>

      {/* Policy Modal */}
      <dialog
        ref={policyDialogRef}
        className="hush-dialog policy-dialog"
        aria-labelledby={policyTitleId}
        onClose={() => setActivePolicyKey(null)}
        {...{ closedby: 'any' }}
      >
        {activePolicyKey && (
          <div className="dialog-inner">
            <div className="dialog-header">
              <h2 id={policyTitleId} className="dialog-title">
                {POLICY_LABELS[activePolicyKey]}
              </h2>
              <button
                type="button"
                className="dialog-close-btn"
                aria-label="Close policy dialog"
                onClick={() => policyDialogRef.current?.close()}
              >
                <CloseIcon />
              </button>
            </div>
            <p className="policy-dialog-body">
              {activePolicyKey === 'returns'
                ? policies.returns || NO_RETURN_POLICY_COPY
                : policies[activePolicyKey]}
            </p>
          </div>
        )}
      </dialog>
    </footer>
  );
}
