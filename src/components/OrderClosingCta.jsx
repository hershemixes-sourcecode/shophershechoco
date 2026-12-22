import React, { useEffect, useRef } from 'react';

/**
 * Editorial statement section preceding the signature collections showcase.
 */
export default function OrderClosingCta() {
  const innerRef = useRef(null);

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    let disposed = false;
    let animeMod = null;
    import('animejs')
      .then((m) => {
        animeMod = m;
      })
      .catch(() => {});

    let revealed = false;
    const isElementNearView = () => {
      const r = el.getBoundingClientRect();
      return r.top < window.innerHeight * 1.05 && r.bottom > -40;
    };

    const reveal = async () => {
      if (disposed || revealed || !innerRef.current) return;
      revealed = true;
      try {
        const mod = animeMod || (await import('animejs'));
        if (disposed || !innerRef.current) return;
        const { animate, cubicBezier } = mod;
        animate(innerRef.current, {
          opacity: [0, 1],
          translateY: [12, 0],
          duration: 540,
          ease: cubicBezier(0.23, 1, 0.32, 1)
        });
      } catch {
        if (innerRef.current) {
          innerRef.current.style.opacity = '1';
          innerRef.current.style.transform = 'none';
        }
      }
    };

    if (isElementNearView()) {
      return undefined;
    }

    el.style.opacity = '0';
    el.style.transform = 'translateY(12px)';

    const checkScrollReveal = () => {
      if (!revealed && isElementNearView()) {
        reveal();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          observer.disconnect();
          window.removeEventListener('scroll', checkScrollReveal);
          reveal();
        }
      },
      { threshold: 0.05, rootMargin: '60px 0px' }
    );
    observer.observe(el);
    window.addEventListener('scroll', checkScrollReveal, { passive: true });

    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('scroll', checkScrollReveal);
    };
  }, []);

  return (
    <section
      className="order-closing-section"
      aria-labelledby="order-closing-title"
    >
      <div className="order-closing-flutes" aria-hidden="true" />

      {/* Left-Margin Parametric Wireframe Contour (purely atmospheric edge ornament) */}
      <svg
        className="decor-wave-svg decor-wave-svg--statement"
        viewBox="0 0 260 220"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M-20 40 C55 20, 115 95, 190 78 C225 70, 248 44, 260 24"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M-20 68 C52 46, 112 118, 192 102 C226 95, 248 72, 260 54"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <path
          d="M-20 96 C48 74, 110 142, 194 128 C228 122, 248 100, 260 84"
          stroke="currentColor"
          strokeWidth="0.8"
        />
        <path
          d="M-20 124 C45 104, 108 166, 196 154 C230 148, 250 128, 260 116"
          stroke="currentColor"
          strokeWidth="0.7"
        />
        <path
          d="M-20 152 C42 136, 106 190, 198 180 C232 175, 250 158, 260 148"
          stroke="currentColor"
          strokeWidth="0.6"
        />
      </svg>

      {/* Left-Margin Large Rose-Chrome Flame & Right-Margin Chrome Halo Orbit */}
      <img
        src="/images/decor-chrome-flame.png"
        alt=""
        aria-hidden="true"
        className="decor-ornament decor-statement-flame"
        width="706"
        height="879"
        loading="lazy"
      />

      <img
        src="/images/decor-chrome-orbit.png"
        alt=""
        aria-hidden="true"
        className="decor-ornament decor-statement-orbit"
        width="383"
        height="180"
        loading="lazy"
      />

      <div ref={innerRef} className="order-closing-inner">
        <div className="decor-editorial-kicker" aria-hidden="true">
          <span className="decor-kicker-line" />
          <svg className="decor-kicker-spark" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 0.5C8.4 4.8 11.2 7.6 15.5 8C11.2 8.4 8.4 11.2 8 15.5C7.6 11.2 4.8 8.4 0.5 8C4.8 7.6 7.6 4.8 8 0.5Z" />
          </svg>
          <span>ATELIER PHILOSOPHY</span>
          <svg className="decor-kicker-spark" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 0.5C8.4 4.8 11.2 7.6 15.5 8C11.2 8.4 8.4 11.2 8 15.5C7.6 11.2 4.8 8.4 0.5 8C4.8 7.6 7.6 4.8 8 0.5Z" />
          </svg>
          <span className="decor-kicker-line" />
        </div>

        <h2 id="order-closing-title" className="order-closing-title">
          Ready to wear your statement?
        </h2>

        <p className="order-closing-copy">
          Explore sculpted handbags, mirror-chrome statement hardware, and
          limited atelier editions curated to reflect who you are. Each piece
          is crafted in intentional runs, whether you are choosing a signature
          everyday silhouette or investing in a standout collector piece.
        </p>
      </div>
    </section>
  );
}
