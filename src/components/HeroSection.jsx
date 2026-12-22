import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';

const BRAND_SWATCHES = [
  { name: 'Grey Brown', hex: '#442e2a' },
  { name: 'Cream', hex: '#fef7ec' },
  { name: 'Blush', hex: '#f4cbd7' },
  { name: 'Noir', hex: '#070e0e' }
];

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

function SparkGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 0.6C8.35 5 11 7.65 15.4 8C11 8.35 8.35 11 8 15.4C7.65 11 5 8.35 0.6 8C5 7.65 7.65 5 8 0.6Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function HeroSection({ introRevealed = true }) {
  const { navigate } = useStore();
  const rootRef = useRef(null);
  const ctaRef = useRef(null);
  const [entranceDone, setEntranceDone] = useState(false);
  const [edition, setEdition] = useState('hershe');
  const isChoco = edition === 'choco';

  // Sequenced entrance: background, headline, lede, CTA, logo, signature
  useEffect(() => {
    if (!introRevealed) return undefined;

    if (prefersReducedMotion()) {
      setEntranceDone(true);
      return undefined;
    }

    let cancelled = false;
    let tl = null;

    (async () => {
      try {
        const { createTimeline, stagger, cubicBezier } = await import('animejs');
        if (cancelled || !rootRef.current) return;

        const root = rootRef.current;
        const $ = (sel) => Array.from(root.querySelectorAll(sel));
        const out = cubicBezier(0.16, 1, 0.3, 1);

        tl = createTimeline({
          defaults: { ease: out },
          onComplete: () => {
            if (!cancelled) setEntranceDone(true);
          }
        });

        tl.add($('.hx-bg'), { opacity: [0, 1], duration: 520 }, 0)
          .add(
            $('.hx-logo-frame'),
            { opacity: [0, 1], scale: [0.95, 1], duration: 680 },
            60
          )
          .add(
            $('.hx-line-inner'),
            {
              opacity: [0, 1],
              translateY: [14, 0],
              duration: 620,
              delay: stagger(75)
            },
            100
          )
          .add(
            $('.hx-lede'),
            { opacity: [0, 1], translateY: [10, 0], duration: 560 },
            280
          )
          .add(
            $('.hx-signature'),
            { opacity: [0, 1], translateY: [8, 0], duration: 520 },
            340
          )
          .add(
            $('.hx-actions, .hx-center-action'),
            { opacity: [0, 1], translateY: [10, 0], duration: 560 },
            420
          );
      } catch {
        if (!cancelled) setEntranceDone(true);
      }
    })();

    return () => {
      cancelled = true;
      if (tl) {
        tl.pause();
        tl.revert();
      }
    };
  }, [introRevealed]);

  // Small diamond response on CTA hover (fine pointers only)
  const handleCtaEnter = useCallback(async (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (!ctaRef.current || prefersReducedMotion()) return;
    try {
      const { animate, stagger, cubicBezier } = await import('animejs');
      const sparks = ctaRef.current?.querySelectorAll('.hx-btn-spark');
      if (!sparks?.length) return;
      animate(sparks, {
        opacity: [0, 0.95, 0],
        scale: [0.5, 1.15, 0.65],
        rotate: [-10, 12],
        duration: 520,
        delay: stagger(70),
        ease: cubicBezier(0.23, 1, 0.32, 1)
      });
    } catch {
      /* non-critical */
    }
  }, []);

  return (
    <section
      ref={rootRef}
      id="hero"
      className={`hx-hero${entranceDone ? '' : ' hx-hero--pending'}${isChoco ? ' hx-hero--choco' : ''}`}
      aria-labelledby="hx-headline"
    >
      <div className="hx-bg" aria-hidden="true">
        <div className="hx-bg-choco-tint" />
        {/* Soft Horizon Cloud Mist (Blush Hershe & Cocoa Choco editions) */}
        <img
          src="/images/hero-clouds.png"
          alt=""
          className="hx-clouds-img hx-clouds-img--hershe"
          width="1376"
          height="730"
        />
        <img
          src="/images/hero-clouds-choco.png"
          alt=""
          className="hx-clouds-img hx-clouds-img--choco"
          width="1376"
          height="730"
        />
        {/* Photorealistic Pure-White Cumulus & Wispy Sky Clouds */}
        <div className="hx-sky-clouds">
          <img
            src="/images/hero-white-cloud-1.png"
            alt=""
            className="hx-sky-cloud hx-sky-cloud--top-left"
          />
          <img
            src="/images/hero-white-wisp-puff.png"
            alt=""
            className="hx-sky-cloud hx-sky-cloud--top-center"
          />
          <img
            src="/images/hero-white-cloud-2.png"
            alt=""
            className="hx-sky-cloud hx-sky-cloud--top-right"
          />
          <img
            src="/images/hero-white-cloud-3.png"
            alt=""
            className="hx-sky-cloud hx-sky-cloud--mid-bank"
          />
          <img
            src="/images/hero-white-wisp-puff.png"
            alt=""
            className="hx-sky-cloud hx-sky-cloud--mid-right"
          />
        </div>
      </div>

      {/* Left Side: Upper Brand Color Circles + Lower Editorial Serif Typography */}
      <div className="hx-side hx-side-left">
        <div
          className="hx-palette-circles"
          aria-label="Official brand color palette"
        >
          {BRAND_SWATCHES.map((swatch) => (
            <span
              key={swatch.hex}
              className="hx-palette-dot"
              title={`${swatch.name} (${swatch.hex})`}
              style={{ backgroundColor: swatch.hex }}
            />
          ))}
        </div>

        <div className="hx-ed-lockup">
          <h1 id="hx-headline" className="hx-ed-headline">
            <span className="hx-ed-row hx-ed-row--top">
              <span className="hx-line">
                <span className="hx-line-inner">Where</span>
              </span>
              <span className="hx-ed-note">
                Curated boutique editions shaped with character and timeless
                poise.
              </span>
            </span>

            <span className="hx-line">
              <span className="hx-line-inner">style and</span>
            </span>

            <span className="hx-line">
              <span className="hx-line-inner is-accent">individuality</span>
            </span>

            <span className="hx-ed-row hx-ed-row--bottom">
              <span className="hx-ed-note">
                Based in Hong Kong, styling sculptural silhouettes worldwide.
              </span>
              <span className="hx-line">
                <span className="hx-line-inner">meet</span>
              </span>
            </span>
          </h1>
        </div>
      </div>

      {/* Middle Showcase: Thrifts & Fits Hershe <-> Choco Cursor-Aligned Emblem */}
      <div className="hx-center">
        <div className="hx-visual">
          <div
            className="hx-logo-frame"
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') setEdition('choco');
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== 'touch') setEdition('hershe');
            }}
            onClick={(e) => {
              if (e.pointerType === 'touch' || window.matchMedia?.('(hover: none)').matches) {
                setEdition((prev) => (prev === 'hershe' ? 'choco' : 'hershe'));
              }
            }}
          >
            <img
              src="/images/hero-hershe-main-logo.png"
              alt={
                isChoco
                  ? 'Choco THRFTS & FTS EST. 27'
                  : 'Hershe THRFTS & FTS EST. 27'
              }
              className="hx-logo-img hx-logo-img--hershe"
              fetchPriority="high"
              width="645"
              height="303"
            />
            <img
              src="/images/hero-choco-main-logo.png"
              alt=""
              aria-hidden="true"
              className="hx-logo-img hx-logo-img--choco"
              width="645"
              height="303"
            />
          </div>
          {/* Translucent Foreground White Clouds selectively veiling outer logo edges for realistic depth */}
          <div className="hx-logo-clouds" aria-hidden="true">
            <img
              src="/images/hero-white-wisp-left.png"
              alt=""
              className="hx-logo-cloud hx-logo-cloud--left-curl"
            />
            <img
              src="/images/hero-white-wisp-topright.png"
              alt=""
              className="hx-logo-cloud hx-logo-cloud--top-right-veil"
            />
            <img
              src="/images/hero-white-wisp-puff.png"
              alt=""
              className="hx-logo-cloud hx-logo-cloud--bottom-right-puff"
            />
          </div>
        </div>

        <div className="hx-center-bottom">
          <div className="hx-signature">
            <p className="hx-signature-name">HERSHE CHOCO</p>
            <p className="hx-signature-role">CEO and ARTIST</p>
          </div>

          <div className="hx-center-action">
            <a
              ref={ctaRef}
              href="#featured-collection"
              className="hx-btn-primary"
              onPointerEnter={handleCtaEnter}
              onClick={(e) => {
                e.preventDefault();
                const target = document.getElementById('featured-collection');
                if (target) {
                  target.scrollIntoView({
                    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                    block: 'start'
                  });
                } else {
                  navigate('/shop');
                }
              }}
            >
              <span className="hx-btn-sheen" aria-hidden="true" />
              <span className="hx-btn-spark" aria-hidden="true">
                <SparkGlyph />
              </span>
              <span className="hx-btn-label">SHOP THE COLLECTION</span>
              <span className="hx-btn-spark" aria-hidden="true">
                <SparkGlyph />
              </span>
            </a>
          </div>
        </div>
      </div>

      {/* Right Side: Brand Statement & Explore Story CTA */}
      <div className="hx-side hx-side-right">
        <p className="hx-lede">
          Fashion is personal. Discover carefully selected pieces that reflect
          your individuality, celebrate your style, and make every outfit your
          own.
        </p>

        <div className="hx-actions">
          <a
            href="/about"
            className="hx-link-secondary"
            onClick={(e) => {
              e.preventDefault();
              navigate('/about');
            }}
          >
            <span className="hx-link-label">EXPLORE OUR STORY</span>
            <svg
              className="hx-link-arrow"
              viewBox="0 0 20 12"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M1 6H18.5M18.5 6L13.5 1M18.5 6L13.5 11"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        </div>
      </div>

      {/* Subtle Lower-Right Atelier Archive Barcode & Slanted Editorial Tag */}
      <div className="hx-atelier-stamp" aria-hidden="true">
        <span className="hx-atelier-slanted">CURATED EDITION · EST. 27</span>
        <svg
          className="hx-atelier-barcode"
          viewBox="0 0 120 28"
          fill="currentColor"
        >
          <rect x="0" y="0" width="3" height="22" />
          <rect x="6" y="0" width="1.5" height="22" />
          <rect x="10" y="0" width="4" height="22" />
          <rect x="17" y="0" width="1.5" height="22" />
          <rect x="21" y="0" width="2.5" height="22" />
          <rect x="27" y="0" width="5" height="22" />
          <rect x="35" y="0" width="1.5" height="22" />
          <rect x="39" y="0" width="3" height="22" />
          <rect x="45" y="0" width="2" height="22" />
          <rect x="50" y="0" width="4.5" height="22" />
          <rect x="58" y="0" width="1.5" height="22" />
          <rect x="62" y="0" width="3" height="22" />
          <rect x="68" y="0" width="1.5" height="22" />
          <rect x="73" y="0" width="4" height="22" />
          <rect x="80" y="0" width="2" height="22" />
          <rect x="85" y="0" width="3.5" height="22" />
          <rect x="92" y="0" width="1.5" height="22" />
          <rect x="97" y="0" width="4" height="22" />
          <rect x="104" y="0" width="2" height="22" />
          <rect x="109" y="0" width="3" height="22" />
          <rect x="115" y="0" width="5" height="22" />
        </svg>
        <span className="hx-atelier-code">TFH · 027 · HKG</span>
      </div>
    </section>
  );
}
