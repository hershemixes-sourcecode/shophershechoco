import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';

const CARD_EDITORIAL_THEMES = [
  {
    pill: 'Blush',
    bg: 'linear-gradient(155deg, #fffdf9 0%, #fef7ec 55%, #f7ebda 100%)',
    shadowTone: 'rgba(7, 14, 14, 0.28)'
  },
  {
    pill: 'Chrome',
    bg: 'linear-gradient(155deg, #fffdf9 0%, #fef7ec 55%, #f7ebda 100%)',
    shadowTone: 'rgba(7, 14, 14, 0.28)'
  },
  {
    pill: 'Pearl',
    bg: 'linear-gradient(155deg, #fffdf9 0%, #fef7ec 55%, #f7ebda 100%)',
    shadowTone: 'rgba(7, 14, 14, 0.28)'
  },
  {
    pill: 'Pastel',
    bg: 'linear-gradient(155deg, #fffdf9 0%, #fef7ec 55%, #f7ebda 100%)',
    shadowTone: 'rgba(7, 14, 14, 0.28)'
  },
  {
    pill: 'Iris',
    bg: 'linear-gradient(155deg, #fffdf9 0%, #fef7ec 55%, #f7ebda 100%)',
    shadowTone: 'rgba(7, 14, 14, 0.28)'
  },
  {
    pill: 'Plissé',
    bg: 'linear-gradient(155deg, #fffdf9 0%, #fef7ec 55%, #f7ebda 100%)',
    shadowTone: 'rgba(7, 14, 14, 0.28)'
  }
];

const CENTER_STACK_Z = [3, 5, 7, 8, 6, 4];

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Compute responsive card geometry & both center-stacked and fanned-scatter
 * transform states from the live stage container width so cards never clip or overflow.
 */
function computeScatterMetrics(stageWidth, count) {
  const safeW = Math.max(260, stageWidth || 1000);
  const cardW =
    safeW < 420
      ? Math.max(70, Math.min(96, safeW * 0.255))
      : safeW < 768
        ? Math.max(96, Math.min(138, safeW * 0.21))
        : Math.max(138, Math.min(204, safeW * 0.168));
  const cardH = Math.round(cardW * 1.29);

  const usableSpan = Math.max(cardW * 1.2, safeW - (safeW < 640 ? 18 : 48));
  const idealStep = cardW * (safeW < 640 ? 0.64 : 0.87);
  const maxStep = count > 1 ? (usableSpan - cardW) / (count - 1) : idealStep;
  const stepX = Math.min(idealStep, maxStep);

  const mid = (count - 1) / 2;
  const archFactor = cardH * (safeW < 640 ? 0.028 : 0.035);
  const rotStep = safeW < 640 ? 2.6 : 3.2;

  const stack = [];
  const scatter = [];

  for (let i = 0; i < count; i += 1) {
    const t = i - mid;

    // Initial state: cards gathered together cleanly in a compact deck in the middle
    stack.push({
      x: t * (safeW < 640 ? 2.2 : 3.6),
      y: Math.abs(t) * 2.2,
      rotate: (i % 2 === 0 ? -1 : 1) * (1.2 + Math.abs(t) * 1.05),
      scale: 0.94 - Math.abs(t) * 0.015
    });

    // Scattered target state: overlapping curved horizontal fan matching editorial reference
    scatter.push({
      x: t * stepX,
      y: t * t * archFactor - cardH * 0.06,
      rotate: t * rotStep,
      scale: 1
    });
  }

  return {
    cardW: Math.round(cardW),
    cardH,
    stack,
    scatter
  };
}

/**
 * Curated Collections showcase section:
 * Cards gather cleanly in the middle and fan/scatter outward seamlessly when scrolled into view.
 */
export default function VisionArcSection() {
  const { products, promotions, navigate, setQuickViewProduct } = useStore();

  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  const tagRefs = useRef([]);

  const animeModRef = useRef(null);
  const timelineRef = useRef(null);
  const hasScatteredRef = useRef(false);
  const isAnimatingRef = useRef(false);
  const lastStageWidthRef = useRef(0);
  const [cardDims, setCardDims] = useState({ width: 176, height: 227 });

  const collectionItems = useMemo(() => {
    const base = products.length > 0 ? products.slice(0, 6) : [];
    return base.map((item, idx) => {
      const theme = CARD_EDITORIAL_THEMES[idx % CARD_EDITORIAL_THEMES.length];
      return {
        ...item,
        pillLabel: theme.pill,
        editorialBg: theme.bg,
        shadowTone: theme.shadowTone,
        zIndex: CENTER_STACK_Z[idx] ?? idx + 1,
        tagOnLeft: idx < 3
      };
    });
  }, [products]);

  const cardCount = collectionItems.length;

  const promoBadgeText = useMemo(() => {
    const active = promotions?.[0];
    if (active?.code && active?.discountValue) {
      return `Up to ${active.discountValue}% OFF`;
    }
    return 'Up to 10% OFF';
  }, [promotions]);

  const applyPose = useCallback(
    (useScatteredPose) => {
      const stage = stageRef.current;
      if (!stage) return;
      const w = stage.clientWidth;
      lastStageWidthRef.current = w;
      const metrics = computeScatterMetrics(w, cardCount);

      setCardDims((prev) =>
        prev.width === metrics.cardW && prev.height === metrics.cardH
          ? prev
          : { width: metrics.cardW, height: metrics.cardH }
      );

      const poses = useScatteredPose ? metrics.scatter : metrics.stack;
      for (let idx = 0; idx < cardCount; idx += 1) {
        const el = cardRefs.current[idx];
        const pose = poses[idx];
        if (!el || !pose) continue;
        el.style.transform = `translateX(${pose.x}px) translateY(${pose.y}px) rotate(${pose.rotate}deg) scale(${pose.scale})`;
      }

      tagRefs.current.forEach((tag, idx) => {
        if (!tag) return;
        const rot = idx === 0 ? -8 : 8;
        tag.style.opacity = useScatteredPose ? '1' : '0';
        tag.style.transform = useScatteredPose
          ? `translateY(0px) rotate(${rot}deg) scale(1)`
          : `translateY(10px) rotate(${rot}deg) scale(0.9)`;
      });
    },
    [cardCount]
  );

  // Preload animejs immediately so scatter starts with zero fetch lag on scroll
  useEffect(() => {
    let alive = true;
    import('animejs')
      .then((mod) => {
        if (alive) animeModRef.current = mod;
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || cardCount === 0) return undefined;

    if (prefersReducedMotion()) {
      hasScatteredRef.current = true;
      applyPose(true);
      return undefined;
    }

    // Initialize cards stacked cleanly in the center before entering viewport
    applyPose(hasScatteredRef.current);

    let disposed = false;

    const triggerScatter = async () => {
      if (hasScatteredRef.current || disposed || !stageRef.current) return;
      hasScatteredRef.current = true;
      isAnimatingRef.current = true;

      try {
        const mod = animeModRef.current || (await import('animejs'));
        if (disposed || !stageRef.current) {
          isAnimatingRef.current = false;
          return;
        }

        const { createTimeline, stagger, cubicBezier } = mod;
        const metrics = computeScatterMetrics(
          stageRef.current.clientWidth,
          cardCount
        );
        const cards = cardRefs.current.slice(0, cardCount).filter(Boolean);
        const tags = tagRefs.current.filter(Boolean);

        const outExpo = cubicBezier(0.16, 1, 0.3, 1);
        const outSilk = cubicBezier(0.23, 1, 0.32, 1);

        const tl = createTimeline({
          defaults: { ease: outExpo },
          onComplete: () => {
            isAnimatingRef.current = false;
          }
        });
        timelineRef.current = tl;

        tl.add(
          cards,
          {
            translateX: (_, i) => [
              metrics.stack[i]?.x ?? 0,
              metrics.scatter[i]?.x ?? 0
            ],
            translateY: (_, i) => [
              metrics.stack[i]?.y ?? 0,
              metrics.scatter[i]?.y ?? 0
            ],
            rotate: (_, i) => [
              metrics.stack[i]?.rotate ?? 0,
              metrics.scatter[i]?.rotate ?? 0
            ],
            scale: (_, i) => [metrics.stack[i]?.scale ?? 0.92, 1],
            duration: 940,
            delay: stagger(36, { from: 'center' })
          },
          0
        );

        if (tags.length > 0) {
          tl.add(
            tags,
            {
              opacity: [0, 1],
              translateY: [10, 0],
              scale: [0.9, 1],
              rotate: (_, i) => [i === 0 ? -8 : 8, i === 0 ? -8 : 8],
              duration: 560,
              delay: stagger(90),
              ease: outSilk
            },
            320
          );
        }
      } catch {
        isAnimatingRef.current = false;
        if (!disposed) applyPose(true);
      }
    };

    const checkVisibleAndScatter = () => {
      if (hasScatteredRef.current || disposed || !stageRef.current) return false;
      const r = stageRef.current.getBoundingClientRect();
      if (r.height > 0 && r.top < window.innerHeight * 0.92 && r.bottom > 0) {
        observer.disconnect();
        window.removeEventListener('scroll', checkVisibleAndScatter);
        triggerScatter();
        return true;
      }
      return false;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          observer.disconnect();
          window.removeEventListener('scroll', checkVisibleAndScatter);
          triggerScatter();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(stage);
    window.addEventListener('scroll', checkVisibleAndScatter, { passive: true });
    checkVisibleAndScatter();

    const resizeObs =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (disposed || !stageRef.current || isAnimatingRef.current) return;
            const nextW = stageRef.current.clientWidth;
            if (Math.abs(nextW - lastStageWidthRef.current) > 4) {
              applyPose(hasScatteredRef.current);
            }
          })
        : null;
    resizeObs?.observe(stage);

    return () => {
      disposed = true;
      isAnimatingRef.current = false;
      observer.disconnect();
      window.removeEventListener('scroll', checkVisibleAndScatter);
      resizeObs?.disconnect();
      if (timelineRef.current) {
        timelineRef.current.pause();
        timelineRef.current.revert();
        timelineRef.current = null;
      }
    };
  }, [cardCount, applyPose]);

  return (
    <section
      id="about"
      className="vision-experience-root"
      aria-label="Thrifts & Fits by Hershe Collections"
    >
      <div id="featured-collection" className="clx-section">
        <div className="clx-ambient" aria-hidden="true" />

        {/* Subtle Editorial Corner Annotations & Chrome Sculptures */}
        <div className="clx-corner-mark is-top-left" aria-hidden="true">
          <svg className="decor-reticle-svg" viewBox="0 0 20 20" fill="none">
            <circle cx="10" cy="10" r="6" stroke="currentColor" strokeWidth="1.2" />
            <path d="M10 1V5M10 15V19M1 10H5M15 10H19" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          <span>DROPS · 01 to 06</span>
        </div>

        <div className="clx-corner-mark is-top-right" aria-hidden="true">
          <span className="decor-chevrons">▸▸▸</span>
          <span>RUN · 27</span>
        </div>

        <img
          src="/images/decor-chrome-star.png"
          alt=""
          aria-hidden="true"
          className="decor-ornament decor-clx-star"
          width="265"
          height="278"
          loading="lazy"
        />

        <img
          src="/images/decor-chrome-butterfly.png"
          alt=""
          aria-hidden="true"
          className="decor-ornament decor-clx-butterfly"
          width="373"
          height="256"
          loading="lazy"
        />

        <img
          src="/images/decor-chrome-cyber.png"
          alt=""
          aria-hidden="true"
          className="decor-ornament decor-clx-cyber"
          width="340"
          height="288"
          loading="lazy"
        />

        <img
          src="/images/decor-chrome-flame.png"
          alt=""
          aria-hidden="true"
          className="decor-ornament decor-clx-flame"
          width="706"
          height="879"
          loading="lazy"
        />

        <header className="clx-header">
          <p className="clx-kicker">Featured</p>
          <h2 className="clx-title">COLLECTION</h2>
        </header>

        <div ref={stageRef} className="clx-stage">
          {/* Two floating editorial pill badges framing the scattered fan */}
          <button
            ref={(el) => {
              tagRefs.current[0] = el;
            }}
            type="button"
            className="clx-float-pill is-left"
            onClick={() => navigate('/shop')}
          >
            <span>{promoBadgeText}</span>
          </button>

          <button
            ref={(el) => {
              tagRefs.current[1] = el;
            }}
            type="button"
            className="clx-float-pill is-right"
            onClick={() => navigate('/shop?category=bowler')}
          >
            <span>Bestsellers</span>
          </button>

          <div
            className="clx-cards-origin"
            style={{
              '--clx-card-w': `${cardDims.width}px`,
              '--clx-card-h': `${cardDims.height}px`
            }}
          >
            {collectionItems.map((product, index) => (
              <div
                key={product.id || index}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                className="clx-card-slot"
                style={{ zIndex: product.zIndex }}
              >
                <button
                  type="button"
                  className="clx-card"
                  style={{
                    background: product.editorialBg,
                    boxShadow: `0 16px 34px ${product.shadowTone}, inset 0 1px 0 rgba(255,255,255,0.65)`
                  }}
                  aria-label={`Quick view ${product.fullName || product.name}`}
                  onClick={() => setQuickViewProduct(product)}
                >
                  <span
                    className={`clx-card-tag ${
                      product.tagOnLeft ? 'is-left' : ''
                    }`}
                  >
                    {product.pillLabel}
                  </span>

                  <span
                    className={`clx-card-media ${
                      product.fullBleed ? 'is-cover' : ''
                    }`}
                  >
                    <img
                      src={product.image}
                      alt={product.fullName || product.name}
                      className="clx-card-img"
                      loading="lazy"
                      width="360"
                      height="360"
                    />
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="clx-footer">
          <p className="clx-desc">
            We do not divide our collections into fleeting seasons. We craft
            sculpted silhouettes with timeless character, released in curated
            runs.
          </p>

          <a
            href="/shop"
            className="clx-explore-btn"
            onClick={(e) => {
              e.preventDefault();
              navigate('/shop');
            }}
          >
            Explore More
          </a>
        </div>
      </div>
    </section>
  );
}
