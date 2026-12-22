import React, { useEffect, useRef } from 'react';

const GLITTER_PALETTE = [
  { core: '#fffdf9', halo: 'rgba(244, 203, 215, 0.78)' }, // Warm ivory diamond + blush mist halo
  { core: '#f4cbd7', halo: 'rgba(68, 46, 42, 0.32)' },   // Signature blush pink + warm cocoa halo
  { core: '#f7d8e1', halo: 'rgba(208, 134, 156, 0.42)' }, // Soft silk rose glimmer
  { core: '#df9db2', halo: 'rgba(244, 203, 215, 0.52)' }, // Dusty rose shimmer
  { core: '#845c56', halo: 'rgba(244, 203, 215, 0.44)' }  // Warm cocoa rose crystal
];

/** Pre-renders an offscreen 4-point diamond star or glitter fleck bitmap for fast drawImage(). */
function makeGlintSprite(colorPair, isStar) {
  const size = isStar ? 44 : 24;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const mid = size / 2;

  const grad = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  grad.addColorStop(0, colorPair.core);
  grad.addColorStop(0.28, colorPair.halo);
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (isStar) {
    const rOuter = mid * 0.88;
    ctx.fillStyle = colorPair.core;
    ctx.beginPath();
    ctx.moveTo(mid, mid - rOuter);
    ctx.quadraticCurveTo(mid + 1.8, mid - 1.8, mid + rOuter, mid);
    ctx.quadraticCurveTo(mid + 1.8, mid + 1.8, mid, mid + rOuter);
    ctx.quadraticCurveTo(mid - 1.8, mid + 1.8, mid - rOuter, mid);
    ctx.quadraticCurveTo(mid - 1.8, mid - 1.8, mid, mid - rOuter);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = colorPair.core;
    ctx.beginPath();
    ctx.arc(mid, mid, mid * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

/**
 * Full-website JavaScript flowing glitter & sparkle canvas overlay.
 * Pre-renders cached sprites for silky performance, adapts density for mobile,
 * adds a gentle cursor sparkle trail on desktops, and pauses when tab is hidden.
 */
export default function AmbientSparkleField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Build small cached sprite bank once
    const starSprites = GLITTER_PALETTE.map((pair) => makeGlintSprite(pair, true));
    const speckSprites = GLITTER_PALETTE.map((pair) => makeGlintSprite(pair, false));

    const isCompact = width < 768;
    const baseCount = isCompact ? 24 : 48;

    const spawnGlitter = (initialSpread) => {
      const isStar = Math.random() < 0.34;
      const paletteIdx = Math.floor(Math.random() * GLITTER_PALETTE.length);
      return {
        x: Math.random() * width,
        y: initialSpread ? Math.random() * height : -12,
        vx: (Math.random() - 0.32) * 14, // gentle diagonal drift
        vy: 10 + Math.random() * 18,      // silky slow flow
        size: isStar ? 9 + Math.random() * 9 : 4.5 + Math.random() * 5.5,
        isStar,
        sprite: isStar ? starSprites[paletteIdx] : speckSprites[paletteIdx],
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.4 + Math.random() * 2.1,
        swayAmp: 8 + Math.random() * 14,
        swayFreq: 0.45 + Math.random() * 0.55,
        rot: Math.random() * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 0.55,
        baseAlpha: 0.28 + Math.random() * 0.42
      };
    };

    const glitters = Array.from({ length: baseCount }, () => spawnGlitter(true));
    const wakeGlitters = [];

    // Delicate cursor glitter wake on fine desktop pointers
    let lastWakeTime = 0;
    const canHoverFine =
      window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

    const onPointerMove = (e) => {
      if (!canHoverFine || wakeGlitters.length >= 26) return;
      const now = performance.now();
      if (now - lastWakeTime < 55) return;
      lastWakeTime = now;

      const isStar = Math.random() < 0.45;
      const paletteIdx = Math.floor(Math.random() * GLITTER_PALETTE.length);
      wakeGlitters.push({
        x: e.clientX + (Math.random() - 0.5) * 14,
        y: e.clientY + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 16,
        vy: -8 - Math.random() * 16,
        size: isStar ? 10 + Math.random() * 7 : 5 + Math.random() * 4,
        sprite: isStar ? starSprites[paletteIdx] : speckSprites[paletteIdx],
        rot: Math.random() * Math.PI,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.4
      });
    };

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const drawParticle = (sprite, x, y, size, rot, alpha) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
    };

    const frame = (now) => {
      rafId = 0;
      if (disposed || document.hidden) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      // Scroll parallax offset keeps glitter flowing naturally with page movement
      const scrollDrift = (window.scrollY || 0) * 0.14;

      for (let i = 0; i < glitters.length; i += 1) {
        const g = glitters[i];
        g.x += (g.vx + Math.sin(elapsed * g.swayFreq + g.phase) * g.swayAmp) * dt;
        g.y += g.vy * dt;
        g.rot += g.rotSpeed * dt;

        // Wrap smoothly around viewport bounds
        if (g.x < -16) g.x = width + 14;
        if (g.x > width + 16) g.x = -14;
        if (g.y > height + 18) {
          g.y = -14;
          g.x = Math.random() * width;
        }

        const renderY = ((g.y - scrollDrift) % (height + 32) + height + 32) % (height + 32) - 16;
        const wave = 0.5 + 0.5 * Math.sin(elapsed * g.twinkleSpeed + g.phase);
        const twinkle = Math.pow(wave, 2.1); // crisp momentary peak
        const alpha = g.baseAlpha * (0.18 + 0.82 * twinkle);
        const pulseScale = g.size * (0.76 + 0.34 * twinkle);

        drawParticle(g.sprite, g.x, renderY, pulseScale, g.rot, alpha);
      }

      // Interactive pointer glitter wake
      for (let i = wakeGlitters.length - 1; i >= 0; i -= 1) {
        const w = wakeGlitters[i];
        w.life += dt;
        if (w.life >= w.maxLife) {
          wakeGlitters.splice(i, 1);
          continue;
        }
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        w.rot += 0.9 * dt;
        const p = w.life / w.maxLife;
        const alpha = Math.sin(p * Math.PI) * 0.68;
        drawParticle(w.sprite, w.x, w.y, w.size * (1 - p * 0.25), w.rot, alpha);
      }

      rafId = window.requestAnimationFrame(frame);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId && !disposed) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(frame);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (canHoverFine) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    rafId = window.requestAnimationFrame(frame);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (canHoverFine) {
        window.removeEventListener('pointermove', onPointerMove);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="site-sparkle-canvas"
      aria-hidden="true"
    />
  );
}
