import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const LEAVE_MS = 650;

/**
 * The intro plays on every full page load / reload. It is mounted once by App,
 * so in-app navigation (Shop, About, back to Home) never replays it.
 */
export function shouldPlayIntro() {
  return true;
}

function markSeen() {
  /* intentionally empty: nothing is persisted, so every reload replays the intro */
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/** Masked line whose letters are revealed individually. Hidden from AT; the parent heading carries aria-label. */
function SplitLine({ text, accent = false }) {
  const words = text.split(' ');
  return (
    <span className="ix-line" aria-hidden="true">
      <span className={`ix-line-inner${accent ? ' is-accent' : ''}`}>
        {words.map((word, wi) => (
          <React.Fragment key={`${word}-${wi}`}>
            <span className="ix-word">
              {Array.from(word).map((ch, ci) => (
                <span className="ix-letter" key={ci}>
                  {ch}
                </span>
              ))}
            </span>
            {wi < words.length - 1 ? ' ' : null}
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}

const SPARKS = [
  { x: 14, y: 26, s: 12 },
  { x: 83, y: 20, s: 14 },
  { x: 22, y: 74, s: 10 },
  { x: 78, y: 70, s: 12 },
  { x: 50, y: 12, s: 9 },
  { x: 91, y: 52, s: 9 }
];

function Spark({ size }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 0.8C12.55 7.4 16.6 11.45 23.2 12C16.6 12.55 12.55 16.6 12 23.2C11.45 16.6 7.4 12.55 0.8 12C7.4 11.45 11.45 7.4 12 0.8Z" />
    </svg>
  );
}

/**
 * Editorial campaign intro: "YOUR STYLE. YOUR STORY."
 * Four scenes sequenced with Anime.js, plain CSS silk layers and restrained sparkles.
 * No WebGL is used here: Three.js is reserved for the hero butterflies.
 */
export default function LuxuryBrandIntro({ onRevealStart, onComplete }) {
  const [reduced] = useState(prefersReducedMotion);
  const [leaving, setLeaving] = useState(false);
  const rootRef = useRef(null);
  const skipRef = useRef(null);
  const tlRef = useRef(null);
  const finishedRef = useRef(false);
  const timersRef = useRef([]);
  const cbRef = useRef({ onRevealStart, onComplete });
  cbRef.current = { onRevealStart, onComplete };

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    markSeen();
    tlRef.current?.pause();
    timersRef.current.forEach((t) => window.clearTimeout(t));
    document.documentElement.style.overflow = '';
    setLeaving(true);
    cbRef.current.onRevealStart?.();
    timersRef.current = [
      window.setTimeout(() => cbRef.current.onComplete?.(), LEAVE_MS + 20)
    ];
  }, []);

  // Lock page scroll while the campaign plays; move focus to the skip control; Escape skips.
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    skipRef.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
    };
  }, [finish]);

  useEffect(() => {
    markSeen();

    // Reduced motion: one static message, no movement, auto-dismisses.
    if (reduced) {
      const t = window.setTimeout(finish, 3400);
      return () => window.clearTimeout(t);
    }

    let cancelled = false;

    (async () => {
      try {
        const { createTimeline, stagger, cubicBezier } = await import('animejs');
        if (cancelled || !rootRef.current) return;

        const root = rootRef.current;
        const $ = (sel) => Array.from(root.querySelectorAll(sel));
        const out = cubicBezier(0.16, 1, 0.3, 1);
        const soft = cubicBezier(0.45, 0, 0.2, 1);
        const compact = window.innerWidth < 640;

        const tl = createTimeline({ defaults: { ease: out } });
        tlRef.current = tl;

        // Ambient: silk-like drifting light, one slow pass across the whole intro
        tl.add($('.ix-silk-a'), { opacity: [0, 1], duration: 1400, ease: soft }, 0)
          .add(
            $('.ix-silk-a'),
            { translateX: ['-6%', '9%'], duration: 7400, ease: 'linear' },
            0
          )
          .add($('.ix-silk-b'), { opacity: [0, 1], duration: 1800, ease: soft }, 300)
          .add(
            $('.ix-silk-b'),
            { translateX: ['7%', '-8%'], duration: 7200, ease: 'linear' },
            300
          )
          .add(
            $('.ix-sheen'),
            { translateX: ['-110%', '110%'], opacity: [0, 1, 0], duration: 1900, ease: soft },
            300
          );

        // Restrained sparkles: two controlled passes
        const sparks = $('.ix-spark');
        const sparkStep = compact ? 260 : 190;
        tl.add(
          sparks,
          {
            opacity: [0, 0.85, 0],
            scale: [0.6, 1, 0.7],
            rotate: [-12, 10],
            duration: 1500,
            delay: stagger(sparkStep)
          },
          250
        ).add(
          sparks,
          {
            opacity: [0, 0.8, 0],
            scale: [0.6, 1, 0.7],
            rotate: [-8, 14],
            duration: 1500,
            delay: stagger(sparkStep, { from: 'last' })
          },
          5250
        );

        // Scene 2: "FASHION IS MORE THAN WHAT YOU WEAR."
        tl.add($('.ix-scene-a'), { opacity: [0, 1], duration: 260 }, 400)
          .add(
            $('.ix-scene-a .ix-letter'),
            {
              translateY: ['108%', '0%'],
              opacity: [0, 1],
              duration: 820,
              delay: stagger(compact ? 18 : 24)
            },
            420
          )
          .add(
            $('.ix-scene-a .ix-line-inner'),
            { letterSpacing: ['0.14em', '0.05em'], duration: 1700, ease: soft },
            420
          )
          .add(
            $('.ix-scene-a'),
            { opacity: [1, 0], translateY: [0, -14], duration: 520, ease: soft },
            2350
          );

        // Scene 3: "IT'S HOW YOU EXPRESS WHO YOU ARE." + supporting line
        tl.add($('.ix-scene-b'), { opacity: [0, 1], duration: 260 }, 2950)
          .add(
            $('.ix-scene-b .ix-letter'),
            {
              translateY: ['108%', '0%'],
              opacity: [0, 1],
              duration: 820,
              delay: stagger(compact ? 18 : 24)
            },
            2970
          )
          .add(
            $('.ix-scene-b .ix-line-inner'),
            { letterSpacing: ['0.14em', '0.05em'], duration: 1700, ease: soft },
            2970
          )
          .add(
            $('.ix-support'),
            { opacity: [0, 1], translateY: [10, 0], duration: 700 },
            3750
          )
          .add(
            $('.ix-scene-b'),
            { opacity: [1, 0], translateY: [0, -14], duration: 520, ease: soft },
            5050
          );

        // Scene 4: "YOUR STYLE. YOUR STORY. YOUR STATEMENT." + call to action
        tl.add($('.ix-scene-c'), { opacity: [0, 1], duration: 260 }, 5250)
          .add(
            $('.ix-scene-c .ix-letter'),
            {
              translateY: ['108%', '0%'],
              opacity: [0, 1],
              duration: 820,
              delay: stagger(compact ? 14 : 18)
            },
            5270
          )
          .add(
            $('.ix-sheen'),
            { translateX: ['-110%', '110%'], opacity: [0, 1, 0], duration: 1700, ease: soft },
            5250
          )
          .add(
            $('.ix-cta'),
            { opacity: [0, 1], translateY: [14, 0], duration: 700 },
            6100
          );

        // Hand off to the homepage: overlay dissolves while the hero begins its entrance beneath it
        tl.call(() => finish(), 7600);
      } catch {
        if (!cancelled) finish();
      }
    })();

    return () => {
      cancelled = true;
      tlRef.current?.pause();
      tlRef.current?.revert();
      tlRef.current = null;
    };
  }, [reduced, finish]);

  const node = (
    <div
      ref={rootRef}
      className={`ix-root${reduced ? ' ix-root--static' : ''}${leaving ? ' is-leaving' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Thrifts and Fits by Hershe: Your style. Your story. Your statement."
    >
      <div className="ix-silk ix-silk-a" aria-hidden="true" />
      <div className="ix-silk ix-silk-b" aria-hidden="true" />
      <div className="ix-sheen" aria-hidden="true" />

      <div className="ix-sparks" aria-hidden="true">
        {SPARKS.map((sp, i) => (
          <span
            key={i}
            className="ix-spark"
            style={{ left: `${sp.x}%`, top: `${sp.y}%` }}
          >
            <Spark size={sp.s} />
          </span>
        ))}
      </div>

      {!reduced && (
        <>
          <div className="ix-scene ix-scene-a">
            <h2 className="ix-head" aria-label="Fashion is more than what you wear.">
              <SplitLine text="FASHION IS MORE" />
              <SplitLine text="THAN WHAT YOU WEAR." />
            </h2>
          </div>

          <div className="ix-scene ix-scene-b">
            <h2 className="ix-head" aria-label="It's how you express who you are.">
              <SplitLine text="IT'S HOW YOU EXPRESS" />
              <SplitLine text="WHO YOU ARE." accent />
            </h2>
            <p className="ix-support">
              Discover pieces that reflect your style, your personality, and your
              story.
            </p>
          </div>
        </>
      )}

      <div className="ix-scene ix-scene-c">
        <h2
          className="ix-head ix-head--final"
          aria-label="Your style. Your story. Your statement."
        >
          <SplitLine text="YOUR STYLE." />
          <SplitLine text="YOUR STORY." />
          <SplitLine text="YOUR STATEMENT." accent />
        </h2>
        <button type="button" className="ix-cta" onClick={finish}>
          DISCOVER THE COLLECTION
        </button>
      </div>

      <button ref={skipRef} type="button" className="ix-skip" onClick={finish}>
        Skip Intro
      </button>
    </div>
  );

  return createPortal(node, document.body);
}
