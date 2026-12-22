import React from 'react';
import { useStore } from '../context/StoreContext';

export default function AboutPage() {
  const { storeInfo, categories, navigate } = useStore();

  return (
    <div className="ecom-page about-page">
      {/* Editorial Brand Header */}
      <section className="subpage-hero-banner about-hero-banner">
        <div className="subpage-hero-inner">
          <span className="detail-kicker">
            {storeInfo.tagline || 'Soft Luxury · Sculptural Modern Craft'}
          </span>
          <h1 className="subpage-serif-heading">
            {storeInfo.storeName || 'Thrifts & Fits by Hershe'}
          </h1>
          <p className="subpage-lead-copy">
            {storeInfo.heroDescription ||
              'Each Hershe brand product is the perfect combination of research and refinement.'}
          </p>
        </div>
      </section>

      <div className="about-container">
        {/* Story & Brand Identity Grid */}
        <section className="about-story-grid" aria-labelledby="story-heading">
          <div className="about-visual-card">
            <img
              src="/images/editorial-pink-spring.jpg"
              alt="Thrifts & Fits by Hershe sculptural pink handbag craft"
              className="about-editorial-img"
              width="560"
              height="520"
            />
          </div>

          <div className="about-copy-col">
            <span className="detail-kicker">
              {storeInfo.heroKickerLight || 'Our process.'}{' '}
              {storeInfo.heroKickerBold || 'What we create.'}
            </span>
            <h2 id="story-heading" className="showcase-serif-title about-left-title">
              The Story Behind Thrifts &amp; Fits by Hershe
            </h2>
            <p className="about-body-p">
              {storeInfo.aboutStory ||
                'Our team is passionate about user experience and innovation, and we bring that passion to life in every product we design. We love experimenting with modern tools, technologies, and aesthetics to create pieces that not only meet your daily needs, but also inspire new possibilities.'}
            </p>
            <p className="about-body-p">
              {storeInfo.aboutPhilosophy ||
                'Together we explore the future of fashion and functionality, curating and crafting sculptural silhouettes that become your faithful companions in the fast-paced rhythm of modern life.'}
            </p>

            {storeInfo.ownerMessage && (
              <blockquote className="about-owner-quote">
                <p>&ldquo;{storeInfo.ownerMessage}&rdquo;</p>
                <footer>{storeInfo.shortName || 'Hershe'}</footer>
              </blockquote>
            )}
          </div>
        </section>

        {/* Product & Collection Philosophy Pillars */}
        <section className="about-pillars-section" aria-labelledby="philosophy-heading">
          <div className="showcase-section-header">
            <h2 id="philosophy-heading" className="showcase-serif-title">
              Design &amp; Collection Philosophy
            </h2>
            <span className="showcase-title-underline" aria-hidden="true" />
          </div>

          <div className="about-pillars-grid">
            <article className="about-pillar-card">
              <div className="about-pillar-img-wrap">
                <img
                  src="/images/hero-pink-bag.png"
                  alt="Sculpted Blush Bowler"
                  loading="lazy"
                  width="180"
                  height="160"
                />
              </div>
              <h3>Sculptural Silhouette</h3>
              <p>
                Anatomical seam panelling, softly structured gussets, and
                balanced twin handles designed for daily poise and comfort.
              </p>
            </article>

            <article className="about-pillar-card">
              <div className="about-pillar-img-wrap">
                <img
                  src="/images/bag-black-chrome.png"
                  alt="Mirror Chrome Series"
                  loading="lazy"
                  width="180"
                  height="160"
                />
              </div>
              <h3>Reflective Contrast</h3>
              <p>
                Soft blush, pearl white, and iris-mist leathers juxtaposed with
                liquid mirror-chrome hardware accents.
              </p>
            </article>

            <article className="about-pillar-card">
              <div className="about-pillar-img-wrap">
                <img
                  src="/images/bag-pastel-pink.png"
                  alt="Handoff Pastel Dome"
                  loading="lazy"
                  width="180"
                  height="160"
                />
              </div>
              <h3>Curated Editions</h3>
              <p>
                Thoughtfully numbered releases across {categories.length}{' '}
                distinct handbag families, from everyday bowlers to evening
                pouches.
              </p>
            </article>
          </div>

          <div className="about-cta-bar">
            <button
              type="button"
              className="ecom-primary-btn"
              onClick={() => navigate('/shop')}
            >
              Explore the Collection
            </button>
            <button
              type="button"
              className="ecom-secondary-btn"
              onClick={() => navigate('/contact')}
            >
              Get in Touch
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
