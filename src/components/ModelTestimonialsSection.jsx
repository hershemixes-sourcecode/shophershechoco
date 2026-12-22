import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext';

const BUYER_STORIES = [
  {
    id: 'story-nightline',
    indexLabel: '01',
    category: 'Nightline Edition',
    productName: 'Sculpted Blush Bowler',
    quote:
      'Every piece from Thrifts & Fits by Hershe carries effortless attitude. Structured enough for city nights, refined enough for any room.',
    author: 'Clarisse V.',
    image: '/images/model-look-1.jpg',
    focal: '50% 48%',
    alt: 'Model styling evening leather fit against twilight skyline'
  },
  {
    id: 'story-vinyl-studio',
    indexLabel: '02',
    category: 'Atelier Edit',
    productName: 'Wireframes Chrome Bowler',
    quote:
      'The leather structure and clean chrome hardware instantly pull an entire look together. Easily my most reached-for boutique piece.',
    author: 'Mikaela R.',
    image: '/images/model-look-3.jpg',
    focal: '48% 42%',
    alt: 'Editorial look in cropped moto jacket at vinyl listening lounge'
  },
  {
    id: 'story-crimson-mood',
    indexLabel: '03',
    category: 'Evening Capsule',
    productName: 'Plissé Metallic Duo',
    quote:
      'Minimal details, sculpted silhouette, zero clutter. It catches evening light without trying too hard and holds everything neatly.',
    author: 'Sienna L.',
    image: '/images/model-look-4.jpg',
    focal: '52% 24%',
    alt: 'Model backlit in crimson glow over dark skyline'
  },
  {
    id: 'story-pastel-street',
    indexLabel: '04',
    category: 'Pastel Street Edit',
    productName: 'Handoff Pastel Dome',
    quote:
      'What I love most is how timeless yet personal every item feels. You can wear it relaxed over denim or dressed up cleanly.',
    author: 'Camille D.',
    image: '/images/model-look-5.jpg',
    focal: '50% 62%',
    alt: 'Model wearing oversized jacket against pastel mural'
  },
  {
    id: 'story-vinyl-classic',
    indexLabel: '05',
    category: 'Collectors Choice',
    productName: 'Prototypes Pearl Bag',
    quote:
      'From unboxing to daily wear, the attention to proportion and texture stands out right away. Curated pieces made to keep.',
    author: 'Noelle T.',
    image: '/images/model-look-7.jpg',
    focal: '50% 50%',
    alt: 'Editorial portrait browsing vintage records in studio lookbook'
  }
];

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Asymmetric 5-column editorial lookbook mosaic showcasing real model & buyer
 * styling stories with calibrated focal crops and calm Anime.js entrance.
 */
export default function ModelTestimonialsSection() {
  const { navigate } = useStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSwitching, setIsSwitching] = useState(false);

  const sectionRef = useRef(null);
  const revealedRef = useRef(false);
  const switchTimerRef = useRef(null);

  const activeStory = BUYER_STORIES[activeIndex] || BUYER_STORIES[0];

  const selectStory = useCallback(
    (nextIndex) => {
      const normalized =
        (nextIndex + BUYER_STORIES.length) % BUYER_STORIES.length;
      if (normalized === activeIndex) return;

      if (switchTimerRef.current) {
        window.clearTimeout(switchTimerRef.current);
      }

      if (prefersReducedMotion()) {
        setActiveIndex(normalized);
        return;
      }

      setIsSwitching(true);
      switchTimerRef.current = window.setTimeout(() => {
        setActiveIndex(normalized);
        setIsSwitching(false);
      }, 170);
    },
    [activeIndex]
  );

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    if (prefersReducedMotion()) {
      revealedRef.current = true;
      return undefined;
    }

    let disposed = false;
    let animeMod = null;
    import('animejs')
      .then((m) => {
        animeMod = m;
      })
      .catch(() => {});

    const tiles = Array.from(section.querySelectorAll('[data-tm-reveal]'));
    const rect = section.getBoundingClientRect();
    const alreadyInView = rect.top < window.innerHeight * 0.92;

    if (!alreadyInView) {
      tiles.forEach((el) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(14px)';
      });
    } else {
      revealedRef.current = true;
    }

    const runReveal = async () => {
      if (revealedRef.current || disposed) return;
      revealedRef.current = true;

      try {
        const mod = animeMod || (await import('animejs'));
        if (disposed || !sectionRef.current) return;
        const { animate, stagger, cubicBezier } = mod;

        animate(tiles, {
          opacity: [0, 1],
          translateY: [14, 0],
          duration: 620,
          delay: stagger(50, { from: 'center' }),
          ease: cubicBezier(0.23, 1, 0.32, 1)
        });
      } catch {
        tiles.forEach((el) => {
          el.style.opacity = '1';
          el.style.transform = 'none';
        });
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          observer.disconnect();
          window.removeEventListener('scroll', checkVisible);
          runReveal();
        }
      },
      { threshold: 0.12 }
    );

    const checkVisible = () => {
      if (revealedRef.current || disposed || !sectionRef.current) return;
      const r = sectionRef.current.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92 && r.bottom > 0) {
        observer.disconnect();
        window.removeEventListener('scroll', checkVisible);
        runReveal();
      }
    };

    if (!alreadyInView) {
      observer.observe(section);
      window.addEventListener('scroll', checkVisible, { passive: true });
    }

    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('scroll', checkVisible);
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="client-stories"
      className="tm-section"
      aria-label="Client and Model Testimonials"
    >
      {/* Large Y2K Liquid Chrome Ornaments in Outer Lookbook Margins */}
      <img
        src="/images/decor-chrome-cyber.png"
        alt=""
        aria-hidden="true"
        className="decor-ornament decor-tm-cyber"
        width="340"
        height="288"
        loading="lazy"
      />

      <img
        src="/images/decor-chrome-butterfly.png"
        alt=""
        aria-hidden="true"
        className="decor-ornament decor-tm-butterfly"
        width="360"
        height="310"
        loading="lazy"
      />

      <div className="tm-inner">
        {/* Subtle Right-Edge Wireframe Wave Ornament */}
        <svg
          className="decor-wave-svg decor-wave-svg--lookbook"
          viewBox="0 0 260 220"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M0 30 C75 50, 125 110, 200 95 C232 88, 250 65, 270 46"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M0 60 C72 82, 122 140, 202 125 C234 118, 252 95, 270 76"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <path
            d="M0 90 C68 114, 120 170, 204 155 C236 148, 254 125, 270 108"
            stroke="currentColor"
            strokeWidth="0.75"
          />
        </svg>

        {/* Top Row: Lookbook Archive Badge + Centered Display Heading + Stacked Buyer Avatars */}
        <header className="tm-header" data-tm-reveal>
          <div className="tm-header-badge" aria-hidden="true">
            <img
              src="/images/decor-chrome-star.png"
              alt=""
              className="tm-badge-star"
              width="265"
              height="278"
              loading="lazy"
            />
            <span>LOOKBOOK · 27</span>
          </div>

          <h2 className="tm-heading">
            Elevate Your Style With
            <br />
            <em>Sculpted Luxury</em>
          </h2>

          <button
            type="button"
            className="tm-avatars-cluster"
            aria-label="Cycle featured client testimonials"
            onClick={() => selectStory(activeIndex + 1)}
          >
            <img
              src="/images/model-look-3.jpg"
              alt="Buyer preview 1"
              style={{ objectPosition: '48% 36%' }}
              width="36"
              height="36"
              loading="lazy"
            />
            <img
              src="/images/model-look-5.jpg"
              alt="Buyer preview 2"
              style={{ objectPosition: '50% 42%' }}
              width="36"
              height="36"
              loading="lazy"
            />
            <img
              src="/images/model-look-7.jpg"
              alt="Buyer preview 3"
              style={{ objectPosition: '50% 38%' }}
              width="36"
              height="36"
              loading="lazy"
            />
            <span className="tm-avatars-plus" aria-hidden="true">
              +
            </span>
          </button>
        </header>

        {/* 5-Column Staggered Editorial Portrait Grid */}
        <div className="tm-mosaic">
          {BUYER_STORIES.map((story, idx) => (
            <div
              key={story.id}
              className={`tm-col ${idx % 2 === 0 ? 'tm-col-down' : 'tm-col-up'}`}
            >
              <button
                type="button"
                className={`tm-card tm-card-editorial ${
                  activeIndex === idx ? 'is-selected' : ''
                }`}
                data-tm-reveal
                aria-label={`View ${story.author}'s ${story.category} look`}
                onClick={() => selectStory(idx)}
              >
                <img
                  src={story.image}
                  alt={story.alt}
                  style={{ objectPosition: story.focal }}
                  loading="lazy"
                  width="440"
                  height="660"
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
