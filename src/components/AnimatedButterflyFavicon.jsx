import { useEffect } from 'react';

const FRAME_COUNT = 28;
const ICON_SIZE = 64;
const ACTIVE_MS = 65; // ~15.4 fps smooth active wingbeat
const IDLE_MS = 115; // gentle resting flutter while tab stays open
const ACTIVE_WINDOW_MS = 6500;

/**
 * Draw one crystal-orchid faceted butterfly keyframe onto a 64x64 offscreen canvas.
 * phase in [0, 2*PI) controls horizontal wing fold + subtle vertical flight lift + crystal glint.
 */
function drawButterflyFrame(ctx, phase) {
  const cx = ICON_SIZE * 0.5;
  const beat = (Math.cos(phase) + 1) * 0.5; // 1 = open, 0 = folded inward
  const wingScaleX = 0.4 + 0.6 * beat;
  const wingTiltY = (1 - beat) * -2.2;
  const floatY = Math.sin(phase) * 2.1;
  const cy = ICON_SIZE * 0.53 + floatY;

  ctx.clearRect(0, 0, ICON_SIZE, ICON_SIZE);

  // Soft ambient blush-cocoa aura behind wings (keeps contour clear on dark/light tabs)
  const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 30);
  aura.addColorStop(0, 'rgba(244, 203, 215, 0.42)');
  aura.addColorStop(0.65, 'rgba(68, 46, 42, 0.16)');
  aura.addColorStop(1, 'rgba(7, 14, 14, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fill();

  const drawWingPair = (side) => {
    ctx.save();
    ctx.translate(cx + side * 2.4, cy + wingTiltY);
    ctx.scale(side * wingScaleX, 1);

    // Forewing gradient (THRFTS & FTS Blush, Cocoa & Cream)
    const foreGrad = ctx.createLinearGradient(0, -24, 28, 12);
    foreGrad.addColorStop(0, '#fef7ec');
    foreGrad.addColorStop(0.38, '#f4cbd7');
    foreGrad.addColorStop(0.78, '#845c56');
    foreGrad.addColorStop(1, '#442e2a');

    // Upper forewing silhouette
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(9, -23, 25, -26, 27, -14);
    ctx.bezierCurveTo(28, -3, 19, 8, 1, 7);
    ctx.closePath();
    ctx.fillStyle = foreGrad;
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = '#fffdf9';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Inner diamond facet on forewing (shimmers with wing angle)
    const glintAlpha = 0.25 + 0.55 * Math.pow(beat, 1.4);
    ctx.beginPath();
    ctx.moveTo(3, -3);
    ctx.lineTo(18, -17);
    ctx.lineTo(23, -8);
    ctx.lineTo(5, 3);
    ctx.closePath();
    ctx.fillStyle = `rgba(254, 247, 236, ${glintAlpha.toFixed(2)})`;
    ctx.fill();

    // Lower hindwing gradient
    const hindGrad = ctx.createLinearGradient(2, 4, 22, 26);
    hindGrad.addColorStop(0, '#f4cbd7');
    hindGrad.addColorStop(0.55, '#5c3f3a');
    hindGrad.addColorStop(1, '#070e0e');

    // Lower hindwing silhouette
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(15, 7, 23, 17, 17, 25);
    ctx.bezierCurveTo(12, 31, 3, 23, 0, 12);
    ctx.closePath();
    ctx.fillStyle = hindGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fffdf9';
    ctx.stroke();

    // Hindwing jewel facet
    ctx.beginPath();
    ctx.moveTo(3, 9);
    ctx.lineTo(15, 16);
    ctx.lineTo(13, 22);
    ctx.closePath();
    ctx.fillStyle = `rgba(244, 203, 215, ${(0.28 + 0.28 * beat).toFixed(2)})`;
    ctx.fill();

    ctx.restore();
  };

  drawWingPair(-1);
  drawWingPair(1);

  // Delicate luminous cocoa-blush antennae (high contrast on both light and dark browser tabs)
  ctx.save();
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#845c56';
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(cx + side * 1.4, cy - 11);
    ctx.quadraticCurveTo(cx + side * 5, cy - 19, cx + side * 10, cy - 22);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + side * 10.4, cy - 22.3, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#f4cbd7';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#442e2a';
    ctx.stroke();
  });
  ctx.restore();

  // Central sculpted espresso-cocoa body
  const bodyGrad = ctx.createLinearGradient(cx - 3, cy - 13, cx + 3, cy + 16);
  bodyGrad.addColorStop(0, '#fef7ec');
  bodyGrad.addColorStop(0.5, '#442e2a');
  bodyGrad.addColorStop(1, '#070e0e');

  ctx.beginPath();
  ctx.roundRect(cx - 3, cy - 12, 6, 26, 3);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#fffdf9';
  ctx.stroke();

  // 4-point diamond sparkle accent cleanly clear of the upper-right wingtip
  const starScale = 0.45 + 0.55 * ((Math.sin(phase + 0.8) + 1) * 0.5);
  const sx = cx + 23.5;
  const sy = cy - 22.5;
  const rOuter = 4.2 * starScale;
  const rInner = 1.2 * starScale;

  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const angle = (i * Math.PI) / 4;
    const px = sx + Math.cos(angle) * r;
    const py = sy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = `rgba(244, 203, 215, ${(0.72 + 0.28 * starScale).toFixed(2)})`;
  ctx.fill();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = 'rgba(68, 46, 42, 0.85)';
  ctx.stroke();
}

function buildButterflyFrames() {
  if (typeof document === 'undefined') return [];
  try {
    const canvas = document.createElement('canvas');
    canvas.width = ICON_SIZE;
    canvas.height = ICON_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];

    // Polyfill-safe fallback in case an older embedded WebView lacks CanvasRenderingContext2D.roundRect
    if (typeof ctx.roundRect !== 'function') {
      ctx.roundRect = function fallbackRect(x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        this.moveTo(x + radius, y);
        this.arcTo(x + w, y, x + w, y + h, radius);
        this.arcTo(x + w, y + h, x, y + h, radius);
        this.arcTo(x, y + h, x, y, radius);
        this.arcTo(x, y, x + w, y, radius);
      };
    }

    const frames = [];
    for (let i = 0; i < FRAME_COUNT; i++) {
      const phase = (i / FRAME_COUNT) * Math.PI * 2;
      drawButterflyFrame(ctx, phase);
      frames.push(canvas.toDataURL('image/png'));
    }
    return frames;
  } catch {
    return [];
  }
}

export default function AnimatedButterflyFavicon() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const frames = buildButterflyFrames();
    if (!frames.length) return undefined;

    // Consolidate to a single primary icon link so browser tabs update without duplicate-tag conflict
    const existingIcons = Array.from(
      document.head.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="alternate icon"]')
    );
    const originalHref = existingIcons[0]?.getAttribute('href') || '/favicon.svg?v=3';
    const originalType = existingIcons[0]?.getAttribute('type') || 'image/svg+xml';

    const iconLink = existingIcons[0] || document.createElement('link');
    iconLink.setAttribute('rel', 'icon');
    iconLink.setAttribute('type', 'image/png');
    iconLink.setAttribute('sizes', `${ICON_SIZE}x${ICON_SIZE}`);
    iconLink.dataset.butterflyFavicon = 'active';
    if (!iconLink.parentNode) {
      document.head.appendChild(iconLink);
    }
    for (let i = 1; i < existingIcons.length; i++) {
      existingIcons[i].remove();
    }

    let reducedMotion = false;
    let mql = null;
    try {
      mql = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotion = mql.matches;
    } catch {
      reducedMotion = false;
    }

    let frameIdx = 0;
    let timerId = null;
    let disposed = false;
    let lastActiveAt = Date.now();
    let lastSetHref = '';

    const setFrame = (index) => {
      const next = frames[index];
      if (next && next !== lastSetHref) {
        iconLink.setAttribute('href', next);
        lastSetHref = next;
      }
    };

    const stopTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const tick = () => {
      if (disposed) return;
      if (reducedMotion || document.visibilityState !== 'visible') {
        setFrame(0);
        stopTimer();
        return;
      }

      setFrame(frameIdx);
      frameIdx = (frameIdx + 1) % frames.length;

      const isActivelyUsed =
        document.hasFocus() || Date.now() - lastActiveAt < ACTIVE_WINDOW_MS;
      const delay = isActivelyUsed ? ACTIVE_MS : IDLE_MS;
      timerId = window.setTimeout(tick, delay);
    };

    const markActive = () => {
      lastActiveAt = Date.now();
      if (!disposed && !reducedMotion && document.visibilityState === 'visible' && timerId === null) {
        tick();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !reducedMotion) {
        lastActiveAt = Date.now();
        if (timerId === null) tick();
      } else {
        stopTimer();
        setFrame(0);
      }
    };

    const onMotionChange = (e) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        stopTimer();
        setFrame(0);
      } else if (document.visibilityState === 'visible' && timerId === null) {
        tick();
      }
    };

    // Set initial open butterfly immediately, then start flight when tab is active/visible
    setFrame(0);
    if (!reducedMotion && document.visibilityState === 'visible') {
      timerId = window.setTimeout(tick, ACTIVE_MS);
    }

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', markActive, { passive: true });
    window.addEventListener('pointermove', markActive, { passive: true });
    window.addEventListener('pointerdown', markActive, { passive: true });
    window.addEventListener('scroll', markActive, { passive: true });
    window.addEventListener('keydown', markActive, { passive: true });
    if (mql?.addEventListener) {
      mql.addEventListener('change', onMotionChange);
    }

    return () => {
      disposed = true;
      stopTimer();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', markActive);
      window.removeEventListener('pointermove', markActive);
      window.removeEventListener('pointerdown', markActive);
      window.removeEventListener('scroll', markActive);
      window.removeEventListener('keydown', markActive);
      if (mql?.removeEventListener) {
        mql.removeEventListener('change', onMotionChange);
      }
      iconLink.setAttribute('type', originalType);
      iconLink.setAttribute('href', originalHref);
    };
  }, []);

  return null;
}
