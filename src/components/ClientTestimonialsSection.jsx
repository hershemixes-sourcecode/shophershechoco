import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from './Icons';

const TESTIMONIALS = [
  {
    id: 'rev-1',
    indexLabel: '01',
    category: 'Nightline Edition',
    productName: 'Sculpted Blush Bowler',
    author: 'Clarisse V.',
    rating: 5,
    ratingLabel: '5.0',
    reviewNote: 'Craftsmanship & Silhouette',
    quote:
      'Every piece from Thrifts & Fits by Hershe carries effortless attitude. Structured enough for city nights, refined enough for any room.'
  },
  {
    id: 'rev-2',
    indexLabel: '02',
    category: 'Atelier Edit',
    productName: 'Wireframes Chrome Bowler',
    author: 'Mikaela R.',
    rating: 5,
    ratingLabel: '5.0',
    reviewNote: 'Mirror Chrome Finish',
    quote:
      'The leather structure and clean chrome hardware instantly pull an entire look together. Easily my most reached-for boutique piece.'
  },
  {
    id: 'rev-3',
    indexLabel: '03',
    category: 'Evening Capsule',
    productName: 'Plissé Metallic Duo',
    author: 'Sienna L.',
    rating: 5,
    ratingLabel: '5.0',
    reviewNote: 'Minimalist Proportions',
    quote:
      'Minimal details, sculpted silhouette, zero clutter. It catches evening light without trying too hard and holds everything neatly.'
  },
  {
    id: 'rev-4',
    indexLabel: '04',
    category: 'Pastel Street Edit',
    productName: 'Handoff Pastel Dome',
    author: 'Camille D.',
    rating: 5,
    ratingLabel: '5.0',
    reviewNote: 'Everyday Luxury Feel',
    quote:
      'What I love most is how timeless yet personal every item feels. You can wear it relaxed over denim or dressed up cleanly.'
  },
  {
    id: 'rev-5',
    indexLabel: '05',
    category: 'Collectors Choice',
    productName: 'Prototypes Pearl Bag',
    author: 'Noelle T.',
    rating: 5,
    ratingLabel: '5.0',
    reviewNote: 'Curated Packaging & Fit',
    quote:
      'From unboxing to daily wear, the attention to proportion and texture stands out right away. Curated pieces made to keep.'
  }
];

function StarIcon({ filled }) {
  return (
    <svg
      className={`ct-star-svg${filled ? ' is-filled' : ''}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M12 2.2l2.92 6.06 6.68.93-4.86 4.68 1.18 6.64L12 17.34l-5.92 3.17 1.18-6.64L2.4 9.19l6.68-.93L12 2.2z" />
    </svg>
  );
}

/**
 * Dedicated client testimonials band: left-aligned verified quote + pager,
 * right-aligned 5-star editorial rating card.
 */
export default function ClientTestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSwitching, setIsSwitching] = useState(false);
  const timerRef = useRef(null);

  const active = TESTIMONIALS[activeIndex] || TESTIMONIALS[0];

  const selectReview = useCallback(
    (nextIdx) => {
      const normalized =
        (nextIdx + TESTIMONIALS.length) % TESTIMONIALS.length;
      if (normalized === activeIndex) return;
      if (timerRef.current) window.clearTimeout(timerRef.current);

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        setActiveIndex(normalized);
        return;
      }

      setIsSwitching(true);
      timerRef.current = window.setTimeout(() => {
        setActiveIndex(normalized);
        setIsSwitching(false);
      }, 150);
    },
    [activeIndex]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <section
      id="client-testimonials"
      className="ct-section"
      aria-label="Client Testimonials and Ratings"
    >
      <img
        src="/images/decor-chrome-orbit.png"
        alt=""
        aria-hidden="true"
        className="decor-ornament decor-ct-orbit"
        width="380"
        height="340"
        loading="lazy"
      />

      <div className="ct-inner">
        {/* Left Side: Editorial Testimonial Quote & Navigation */}
        <div className={`ct-left${isSwitching ? ' is-fading' : ''}`}>
          <span className="ct-eyebrow">
            <svg className="decor-eyebrow-spark" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 0.5C8.4 4.8 11.2 7.6 15.5 8C11.2 8.4 8.4 11.2 8 15.5C7.6 11.2 4.8 8.4 0.5 8C4.8 7.6 7.6 4.8 8 0.5Z" />
            </svg>
            CLIENT TESTIMONIALS
          </span>

          <blockquote className="ct-quote-block">
            <span className="ct-quote-mark" aria-hidden="true">
              &ldquo;
            </span>
            <p className="ct-quote-text">{active.quote}</p>
            <footer className="ct-quote-footer">
              <cite className="ct-quote-author">{active.author}</cite>
              <span className="ct-quote-verified">
                Verified Buyer · {active.productName}
              </span>
            </footer>
          </blockquote>

          <div className="ct-controls">
            <span className="ct-counter">
              {active.indexLabel} / 0{TESTIMONIALS.length}
            </span>
            <div className="ct-arrows">
              <button
                type="button"
                className="ct-arrow-btn"
                aria-label="Previous client testimonial"
                onClick={() => selectReview(activeIndex - 1)}
              >
                <ArrowLeftIcon />
              </button>
              <button
                type="button"
                className="ct-arrow-btn"
                aria-label="Next client testimonial"
                onClick={() => selectReview(activeIndex + 1)}
              >
                <ArrowRightIcon />
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Star Rating Showcase */}
        <aside
          className={`ct-right${isSwitching ? ' is-fading' : ''}`}
          aria-label={`Rated ${active.rating} out of 5 stars`}
        >
          <div className="ct-rating-card">
            <img
              src="/images/decor-chrome-heart.png"
              alt=""
              aria-hidden="true"
              className="decor-ornament decor-ct-heart"
              width="292"
              height="228"
              loading="lazy"
            />
            <div className="ct-stars-row" role="img" aria-label="5 out of 5 stars">
              {Array.from({ length: 5 }).map((_, i) => (
                <span
                  key={i}
                  className="ct-star-slot"
                  style={{ '--star-i': i }}
                >
                  <StarIcon filled={i < active.rating} />
                </span>
              ))}
            </div>

            <div className="ct-score-line">
              <span className="ct-score-num">{active.ratingLabel}</span>
              <span className="ct-score-max">/ 5.0</span>
            </div>

            <p className="ct-rating-note">{active.reviewNote}</p>
            <span className="ct-rating-tag">{active.category}</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
