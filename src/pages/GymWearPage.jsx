import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform
} from 'framer-motion';
import { useStore } from '../context/StoreContext';
import { GYM_WEAR_GALLERY_ITEMS } from '../data/gymWearGalleryData';
import GymWearChromeBar from '../components/GymWearChromeBar';
import { ArrowLeftIcon, CloseIcon } from '../components/Icons';
import { FacebookIcon, InstagramIcon } from '../components/SocialIcons';

const EASE_SWISS = [0.22, 1, 0.36, 1];

const detailContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: 0.28,
      staggerChildren: 0.08
    }
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.24, ease: EASE_SWISS }
  }
};

const detailItemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.56, ease: EASE_SWISS }
  },
  exit: {
    opacity: 0,
    y: 10,
    transition: { duration: 0.2, ease: EASE_SWISS }
  }
};

function MasonryPlateCard({
  item,
  isHidden,
  onSelect,
  onHoverChange
}) {
  const cardRef = useRef(null);

  // Track plate lifecycle from entering bottom edge ('start end') until clearing cleanly below navbar ('end 250px')
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start end', 'end 250px']
  });

  // Full opacity at rest (progress <= 0.81), smoothly vanishing cleanly to 0 before touching navbar
  const scrollFadeOpacity = useTransform(
    scrollYProgress,
    [0, 0.12, 0.81, 0.96, 1],
    [0, 1, 1, 0, 0]
  );

  // Smoothed differential parallax speeds for image, index digit, and caption
  const rawImageY = useTransform(
    scrollYProgress,
    [0, 1],
    item.column === 'left' ? [22, -28] : [54, -56]
  );
  const rawNumberY = useTransform(
    scrollYProgress,
    [0, 1],
    item.column === 'left' ? [34, -40] : [68, -72]
  );
  const rawCaptionY = useTransform(
    scrollYProgress,
    [0, 1],
    item.column === 'left' ? [14, -18] : [36, -38]
  );

  const imageY = useSpring(rawImageY, { stiffness: 160, damping: 28, mass: 0.5 });
  const numberY = useSpring(rawNumberY, { stiffness: 160, damping: 28, mass: 0.5 });
  const captionY = useSpring(rawCaptionY, { stiffness: 160, damping: 28, mass: 0.5 });

  return (
    <motion.article
      ref={cardRef}
      id={`card-${item.id}`}
      className={`gw-plate gw-plate--${item.column}`}
      initial={false}
      animate={{ opacity: isHidden ? 0 : 1 }}
      transition={{ duration: 0.4, ease: EASE_SWISS }}
      style={{ pointerEvents: isHidden ? 'none' : 'auto' }}
    >
      <motion.div
        className="gw-plate-fade-shell"
        style={{ opacity: scrollFadeOpacity }}
      >
        <div className="gw-plate-stage">
          <div className="gw-plate-visual-wrap">
            <motion.span
              className="gw-plate-number"
              aria-hidden="true"
              style={{ y: numberY }}
            >
              {item.number}
            </motion.span>

            <motion.div
              style={{ y: imageY }}
              className="gw-plate-parallax-frame"
            >
              <motion.button
                type="button"
                layoutId={`gallery-media-${item.id}`}
                className={`gw-plate-frame ${item.ratioClass} ${
                  item.monochrome ? 'is-mono' : ''
                }`}
                aria-label={`Open ${item.title} editorial detail view`}
                onMouseEnter={() => onHoverChange(true)}
                onMouseLeave={() => onHoverChange(false)}
                onClick={() => onSelect(item.id)}
                whileHover={{ y: -6, scale: 1.015 }}
                transition={{ duration: 0.38, ease: EASE_SWISS }}
              >
                <img
                  src={item.image}
                  alt={item.alt}
                  className="gw-plate-img"
                  loading={item.number === '1' || item.number === '2' ? 'eager' : 'lazy'}
                />
                <span className="gw-plate-vertical-tag" aria-hidden="true">
                  {item.verticalTag}
                </span>
              </motion.button>
            </motion.div>
          </div>

          <motion.div
            className="gw-plate-side-caption"
            style={{ y: captionY }}
          >
            <button
              type="button"
              className="gw-plate-caption-btn"
              onClick={() => onSelect(item.id)}
            >
              <strong className="gw-plate-cap-title">
                {item.sideCaptionTitle || item.title}
              </strong>
              <span className="gw-plate-cap-sub">
                {item.sideCaptionSub || item.date}
              </span>
              <span className="gw-plate-cap-counter">
                {item.displayNum} <small>· Open</small>
              </span>
            </button>
          </motion.div>
        </div>
      </motion.div>
    </motion.article>
  );
}

export default function GymWearPage() {
  const { navigate } = useStore();
  const [selectedId, setSelectedId] = useState(null);
  const [cursorVisible, setCursorVisible] = useState(false);

  const lenisRef = useRef(null);
  const { scrollYProgress } = useScroll();
  const scaleYProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001
  });

  const rawMouseX = useMotionValue(-100);
  const rawMouseY = useMotionValue(-100);
  const smoothMouseX = useSpring(rawMouseX, { stiffness: 420, damping: 32 });
  const smoothMouseY = useSpring(rawMouseY, { stiffness: 420, damping: 32 });

  const selectedIndex =
    selectedId !== null
      ? GYM_WEAR_GALLERY_ITEMS.findIndex((i) => i.id === selectedId)
      : -1;
  const selectedItem =
    selectedIndex !== -1 ? GYM_WEAR_GALLERY_ITEMS[selectedIndex] : null;
  const hasSelection = Boolean(selectedItem);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!lenisRef.current) return;
    if (hasSelection) {
      lenisRef.current.stop();
    } else {
      lenisRef.current.start();
    }
  }, [hasSelection]);

  useEffect(() => {
    const onPointerMove = (e) => {
      rawMouseX.set(e.clientX);
      rawMouseY.set(e.clientY);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [rawMouseX, rawMouseY]);

  const handleCloseDetail = useCallback(() => {
    setSelectedId(null);
    setCursorVisible(false);
  }, []);

  const handleStep = useCallback(
    (delta) => {
      if (selectedIndex === -1) return;
      const nextIdx =
        (selectedIndex + delta + GYM_WEAR_GALLERY_ITEMS.length) %
        GYM_WEAR_GALLERY_ITEMS.length;
      setSelectedId(GYM_WEAR_GALLERY_ITEMS[nextIdx].id);
    },
    [selectedIndex]
  );

  useEffect(() => {
    if (!hasSelection) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleCloseDetail();
      else if (e.key === 'ArrowRight') handleStep(1);
      else if (e.key === 'ArrowLeft') handleStep(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasSelection, handleCloseDetail, handleStep]);

  const scrollToCard = (id) => {
    const target = document.getElementById(`card-${id}`);
    if (target) {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { offset: -130 });
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div className="gw-swiss-page">
          <GymWearChromeBar activeRoute="lookbook" isHidden={hasSelection} />

          <motion.div
            className="gw-custom-cursor"
            aria-hidden="true"
            style={{
              x: smoothMouseX,
              y: smoothMouseY
            }}
            animate={{
              opacity: cursorVisible && !hasSelection ? 1 : 0,
              scale: cursorVisible && !hasSelection ? 1 : 0.6
            }}
            transition={{ duration: 0.22, ease: EASE_SWISS }}
          >
            <span>Open</span>
          </motion.div>

          <motion.aside
            className="gw-left-spine"
            aria-label="Gallery navigation and scroll progress"
            initial={false}
            animate={{ opacity: hasSelection ? 0 : 1 }}
            transition={{ duration: 0.4, ease: EASE_SWISS }}
            style={{ pointerEvents: hasSelection ? 'none' : 'auto' }}
          >
            <div className="gw-spine-socials">
              <a
                href="https://www.instagram.com/hershechoco.tnf?dmpr=MWY5ZmJwODFuMTJjZA%3D%3D&utm_source=qr"
                target="_blank"
                rel="noreferrer"
                className="gw-spine-link"
                aria-label="Instagram (@hershechoco.tnf)"
                title="Instagram (@hershechoco.tnf)"
              >
                <InstagramIcon className="gw-spine-social-svg" />
              </a>
              <a
                href="https://www.facebook.com/share/18eHLu4xwj/?mibextid=wwXIfr"
                target="_blank"
                rel="noreferrer"
                className="gw-spine-link"
                aria-label="Facebook (Hershe Choco)"
                title="Facebook (Hershe Choco)"
              >
                <FacebookIcon className="gw-spine-social-svg" />
              </a>
            </div>

            <div className="gw-scroll-track" aria-hidden="true">
              <motion.div
                className="gw-scroll-fill"
                style={{ scaleY: scaleYProgress }}
              />
            </div>

            <div className="gw-spine-numbers">
              {[
                { label: '01', targetId: 'thrifts-fits-origin' },
                { label: '02', targetId: 'self-love-discipline' },
                { label: '03', targetId: 'the-fitness-journey' },
                { label: '04', targetId: 'move-with-confidence' }
              ].map((chapter) => (
                <button
                  key={chapter.label}
                  type="button"
                  className="gw-spine-num-btn"
                  onClick={() => scrollToCard(chapter.targetId)}
                >
                  {chapter.label}
                </button>
              ))}
            </div>
          </motion.aside>

          <motion.div
            className="gw-watermark-layer"
            aria-hidden="true"
            initial={false}
            animate={{ opacity: hasSelection ? 0 : 1 }}
            transition={{ duration: 0.4, ease: EASE_SWISS }}
          >
            <span>Move with confidence</span>
          </motion.div>

          <main className="gw-lookbook-canvas">
            <div className="gw-staggered-grid">
              {GYM_WEAR_GALLERY_ITEMS.map((item) => (
                <MasonryPlateCard
                  key={item.id}
                  item={item}
                  isHidden={hasSelection && selectedId !== item.id}
                  onSelect={(id) => {
                    setCursorVisible(false);
                    setSelectedId(id);
                  }}
                  onHoverChange={setCursorVisible}
                />
              ))}
            </div>

            <motion.section
              className="gw-closing-band"
              aria-labelledby="gw-closing-heading"
              animate={{ opacity: hasSelection ? 0 : 1 }}
              transition={{ duration: 0.4, ease: EASE_SWISS }}
            >
              <div className="gw-closing-inner">
                <span className="gw-closing-kicker">
                  PAGE 04 · HERSHE CHOCO GYM WEAR
                </span>
                <h1 id="gw-closing-heading" className="gw-closing-headline">
                  MOVE WITH CONFIDENCE.
                </h1>
                <p className="gw-closing-copy">
                  Your fitness journey is your own. Celebrate your strength,
                  embrace your individuality, and make every movement a
                  reflection of confidence.
                </p>
                <div className="gw-closing-actions">
                  <button
                    type="button"
                    className="gw-closing-cta-btn"
                    onClick={() => navigate('/others/gym-wear/shop')}
                  >
                    EXPLORE THE GYM WEAR COLLECTION
                  </button>
                  <button
                    type="button"
                    className="gw-closing-secondary-btn"
                    onClick={() => setSelectedId(GYM_WEAR_GALLERY_ITEMS[0].id)}
                  >
                    Read Full Editorial Story
                  </button>
                </div>
              </div>
            </motion.section>
          </main>

          <AnimatePresence>
            {selectedItem && (
              <motion.div
                key="detail-overlay"
                className="gw-spread-overlay"
                role="dialog"
                aria-modal="true"
                aria-label={selectedItem.title}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: EASE_SWISS }}
              >
                <div className="gw-spread-shell gw-split-5050">
                  <motion.div
                    layoutId={`gallery-media-${selectedItem.id}`}
                    className={`gw-spread-media-half ${
                      selectedItem.monochrome ? 'is-mono' : ''
                    }`}
                    transition={{ duration: 0.58, ease: EASE_SWISS }}
                  >
                    <img
                      src={selectedItem.image}
                      alt={selectedItem.alt}
                      className="gw-spread-photo"
                    />
                  </motion.div>

                  <motion.div
                    key={selectedItem.id}
                    className="gw-spread-copy-half"
                    variants={detailContainerVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                  >
                    <motion.div
                      variants={detailItemVariants}
                      className="gw-spread-topmeta"
                    >
                      <div className="gw-spread-top-left">
                        <span className="gw-spread-folio">
                          № {selectedItem.displayNum} / 0{GYM_WEAR_GALLERY_ITEMS.length}
                        </span>
                        <button
                          type="button"
                          className="gw-spread-close-x"
                          aria-label="Close detail view"
                          onClick={handleCloseDetail}
                        >
                          <CloseIcon />
                          <span>Close</span>
                        </button>
                      </div>
                      <span className="gw-spread-date">{selectedItem.date}</span>
                    </motion.div>

                    <div className="gw-spread-article">
                      <motion.h2
                        variants={detailItemVariants}
                        className="gw-spread-display-title"
                      >
                        {selectedItem.title}
                      </motion.h2>

                      <motion.p
                        variants={detailItemVariants}
                        className="gw-spread-subtitle"
                      >
                        {selectedItem.subtitle}
                      </motion.p>

                      <motion.p
                        variants={detailItemVariants}
                        className="gw-spread-lead"
                      >
                        {selectedItem.lead}
                      </motion.p>

                      <motion.div variants={detailItemVariants}>
                        {selectedItem.body.map((para, idx) => (
                          <p key={idx} className="gw-spread-body-p">
                            {para}
                          </p>
                        ))}
                      </motion.div>

                      {selectedItem.ctaLabel && selectedItem.ctaRoute && (
                        <motion.div
                          variants={detailItemVariants}
                          className="gw-spread-cta-wrap"
                        >
                          <button
                            type="button"
                            className="gw-closing-cta-btn"
                            onClick={() => {
                              setSelectedId(null);
                              navigate(selectedItem.ctaRoute);
                            }}
                          >
                            {selectedItem.ctaLabel}
                          </button>
                        </motion.div>
                      )}
                    </div>

                    <motion.div
                      variants={detailItemVariants}
                      className="gw-spread-bottombar"
                    >
                      <div className="gw-spread-bottom-left">
                        <span className="gw-spread-page-num">
                          {selectedItem.displayNum}
                          <small> / 0{GYM_WEAR_GALLERY_ITEMS.length}</small>
                        </span>
                        <button
                          type="button"
                          className="gw-spread-nav-link"
                          onClick={handleCloseDetail}
                        >
                          <ArrowLeftIcon />
                          <span>Back to Gallery</span>
                        </button>
                      </div>

                      <div className="gw-spread-bottom-right">
                        <button
                          type="button"
                          className="gw-spread-nav-link"
                          onClick={() => handleStep(-1)}
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          className="gw-spread-nav-link"
                          onClick={() => handleStep(1)}
                        >
                          Next
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}
