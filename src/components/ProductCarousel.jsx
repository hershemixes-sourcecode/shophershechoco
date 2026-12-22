import React, { useEffect, useRef, useState } from 'react';
import ProductCard from './ProductCard';

export default function ProductCarousel({
  products,
  highlightedId,
  onLearnMore
}) {
  const trackRef = useRef(null);
  const settledIndexRef = useRef(0);
  const [orderedProducts, setOrderedProducts] = useState(products);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    setOrderedProducts(products);
  }, [products]);

  // Settle tracking on scrollend (with debounced scroll fallback) for mobile/tablet scroll-snap
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    let debounceTimer = null;

    const handleSettled = () => {
      const children = Array.from(track.children);
      if (!children.length) return;
      const trackCenter = track.scrollLeft + track.clientWidth / 2;
      let nearestIdx = 0;
      let minDist = Infinity;

      children.forEach((child, idx) => {
        const childCenter = child.offsetLeft + child.offsetWidth / 2;
        const dist = Math.abs(childCenter - trackCenter);
        if (dist < minDist) {
          minDist = dist;
          nearestIdx = idx;
        }
      });

      if (nearestIdx !== settledIndexRef.current) {
        settledIndexRef.current = nearestIdx;
        setAnnouncement(`Slide ${nearestIdx + 1} of ${children.length}`);
      }
    };

    if ('onscrollend' in window) {
      track.addEventListener('scrollend', handleSettled, { passive: true });
      return () => track.removeEventListener('scrollend', handleSettled);
    }

    const onScrollFallback = () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(handleSettled, 140);
    };
    track.addEventListener('scroll', onScrollFallback, { passive: true });
    return () => {
      window.clearTimeout(debounceTimer);
      track.removeEventListener('scroll', onScrollFallback);
    };
  }, []);

  const handleNavigate = (direction) => {
    const track = trackRef.current;
    if (!track) return;

    const isScrollable = track.scrollWidth > track.clientWidth + 12;

    if (isScrollable) {
      const slides = Array.from(track.children);
      if (!slides.length) return;
      const trackCenter = track.scrollLeft + track.clientWidth / 2;
      let currentIdx = 0;
      let minDist = Infinity;
      slides.forEach((el, idx) => {
        const center = el.offsetLeft + el.offsetWidth / 2;
        const dist = Math.abs(center - trackCenter);
        if (dist < minDist) {
          minDist = dist;
          currentIdx = idx;
        }
      });

      const nextIdx =
        direction === 'next'
          ? (currentIdx + 1) % slides.length
          : (currentIdx - 1 + slides.length) % slides.length;

      const targetSlide = slides[nextIdx];
      const offset =
        targetSlide.offsetLeft +
        targetSlide.offsetWidth / 2 -
        (track.scrollLeft + track.clientWidth / 2);

      const smooth = window.matchMedia(
        '(prefers-reduced-motion: no-preference)'
      ).matches;
      track.scrollBy({ left: offset, behavior: smooth ? 'smooth' : 'auto' });
    } else {
      // On desktop where all 3 cards display in one row, rotate the showcase loop smoothly
      setOrderedProducts((prev) => {
        const next =
          direction === 'next'
            ? [...prev.slice(1), prev[0]]
            : [prev[prev.length - 1], ...prev.slice(0, prev.length - 1)];
        setAnnouncement(`Showing ${next[0].name} first`);
        return next;
      });
    }
  };

  return (
    <div
      className="carousel-region"
      role="region"
      aria-roledescription="carousel"
      aria-label="New Arrivals Handbags"
    >
      {/* Controls placed before track in DOM order per accessibility best practices */}
      <div className="carousel-controls">
        <button
          type="button"
          className="carousel-arrow carousel-arrow-prev"
          aria-label="Previous product"
          onClick={() => handleNavigate('prev')}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="12.5" y1="8" x2="3.5" y2="8" />
            <polyline points="7 4.5 3.5 8 7 11.5" />
          </svg>
        </button>

        <button
          type="button"
          className="carousel-arrow carousel-arrow-next"
          aria-label="Next product"
          onClick={() => handleNavigate('next')}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="3.5" y1="8" x2="12.5" y2="8" />
            <polyline points="9 4.5 12.5 8 9 11.5" />
          </svg>
        </button>
      </div>

      <div
        ref={trackRef}
        className="carousel-track"
        tabIndex={0}
        role="group"
        aria-label="Product slides"
      >
        {orderedProducts.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            index={index}
            total={orderedProducts.length}
            isHighlighted={highlightedId === product.id}
            onLearnMore={onLearnMore}
          />
        ))}
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
