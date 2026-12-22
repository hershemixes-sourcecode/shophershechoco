import React, { useEffect, useRef } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], summary, label, select, [tabindex]:not([tabindex="-1"]), .arrivals-card, .hx-card, .clx-card';
const TEXT_INPUT_SELECTOR =
  'input[type="text"], input[type="email"], input[type="search"], input[type="tel"], input[type="url"], input[type="password"], input[type="number"], textarea, [contenteditable="true"]';

export default function ButterflyCursor() {
  const rootRef = useRef(null);
  const creatureRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    let finePointerMql = null;
    let reducedMql = null;
    try {
      finePointerMql = window.matchMedia('(hover: hover) and (pointer: fine)');
      reducedMql = window.matchMedia('(prefers-reduced-motion: reduce)');
    } catch {
      return undefined;
    }

    if (!finePointerMql.matches || reducedMql.matches) {
      return undefined;
    }

    const root = rootRef.current;
    const creature = creatureRef.current;
    if (!root || !creature) return undefined;

    // Promote into browser top-layer when supported so the butterfly stays above native <dialog> modals
    try {
      if (typeof root.showPopover === 'function' && root.hasAttribute('popover')) {
        root.showPopover();
      }
    } catch {
      // Fallback to fixed z-index layer
    }

    let pointerX = -100;
    let pointerY = -100;
    let prevX = -100;
    let tilt = -20;
    let targetTilt = -20;
    let visible = false;
    let hovering = false;
    let pressing = false;
    let pressTimeout = null;
    let settleRaf = null;

    const setSystemCursorHidden = (hide) => {
      document.documentElement.classList.toggle('has-butterfly-cursor', hide);
    };

    const applyCreatureTransform = () => {
      const hoverScale = pressing ? 0.88 : hovering ? 1.12 : 1;
      creature.style.transform = `rotate(${tilt.toFixed(2)}deg) scale(${hoverScale})`;
    };

    const settleTilt = () => {
      tilt += (targetTilt - tilt) * 0.22;
      applyCreatureTransform();
      if (Math.abs(targetTilt - tilt) > 0.15 && visible) {
        settleRaf = window.requestAnimationFrame(settleTilt);
      } else {
        tilt = targetTilt;
        applyCreatureTransform();
        settleRaf = null;
      }
    };

    const kickTiltSettle = () => {
      if (settleRaf === null) {
        settleRaf = window.requestAnimationFrame(settleTilt);
      }
    };

    const updateStates = (target) => {
      if (!target || typeof target.closest !== 'function') {
        hovering = false;
        root.classList.remove('is-hovering', 'is-text');
        return;
      }
      hovering = Boolean(target.closest(INTERACTIVE_SELECTOR));
      const isText = Boolean(target.closest(TEXT_INPUT_SELECTOR));
      root.classList.toggle('is-hovering', hovering);
      root.classList.toggle('is-text', isText);
    };

    const showAt = (x, y, target) => {
      if (!visible) {
        visible = true;
        prevX = x;
        root.classList.add('is-visible');
        setSystemCursorHidden(true);
      }
      const vx = x - prevX;
      prevX = x;
      pointerX = x;
      pointerY = y;

      // Exact 1:1 pointer coordinates with zero input lag
      root.style.transform = `translate3d(${pointerX.toFixed(1)}px, ${pointerY.toFixed(1)}px, 0)`;

      targetTilt = Math.max(-34, Math.min(-6, -20 + vx * 0.35));
      updateStates(target);
      kickTiltSettle();
    };

    const hideCursor = () => {
      if (!visible) return;
      visible = false;
      if (settleRaf !== null) {
        window.cancelAnimationFrame(settleRaf);
        settleRaf = null;
      }
      root.classList.remove('is-visible', 'is-hovering', 'is-pressing', 'is-text');
      setSystemCursorHidden(false);
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') {
        hideCursor();
        return;
      }
      showAt(e.clientX, e.clientY, e.target);
    };

    const onPointerDown = (e) => {
      if (e.pointerType === 'touch') return;
      showAt(e.clientX, e.clientY, e.target);
      pressing = true;
      root.classList.add('is-pressing');
      applyCreatureTransform();
      if (pressTimeout) window.clearTimeout(pressTimeout);
      pressTimeout = window.setTimeout(() => {
        pressing = false;
        root.classList.remove('is-pressing');
        applyCreatureTransform();
      }, 180);
    };

    const onDocumentLeave = (e) => {
      if (!e.relatedTarget && !e.toElement) {
        hideCursor();
      }
    };

    const onCapabilityChange = () => {
      if (!finePointerMql.matches || reducedMql.matches) {
        hideCursor();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('blur', hideCursor);
    document.addEventListener('mouseout', onDocumentLeave, { passive: true });
    finePointerMql.addEventListener?.('change', onCapabilityChange);
    reducedMql.addEventListener?.('change', onCapabilityChange);

    return () => {
      if (settleRaf !== null) window.cancelAnimationFrame(settleRaf);
      if (pressTimeout) window.clearTimeout(pressTimeout);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('blur', hideCursor);
      document.removeEventListener('mouseout', onDocumentLeave);
      finePointerMql.removeEventListener?.('change', onCapabilityChange);
      reducedMql.removeEventListener?.('change', onCapabilityChange);
      setSystemCursorHidden(false);
      try {
        if (typeof root.hidePopover === 'function' && root.matches(':popover-open')) {
          root.hidePopover();
        }
      } catch {
        // Ignore teardown popover cleanup errors
      }
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="bfly-cursor"
      popover="manual"
      aria-hidden="true"
    >
      {/* Pure sculptural butterfly oriented so upper-left wingtip aligns directly at click hotspot (0, 0) */}
      <div ref={creatureRef} className="bfly-cursor-creature">
        <svg
          className="bfly-cursor-svg"
          viewBox="0 0 64 64"
          width="30"
          height="30"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="bflyWingHi" x1="10%" y1="10%" x2="90%" y2="90%">
              <stop offset="0%" stopColor="#fef7ec" />
              <stop offset="38%" stopColor="#f4cbd7" />
              <stop offset="78%" stopColor="#845c56" />
              <stop offset="100%" stopColor="#442e2a" />
            </linearGradient>
            <linearGradient id="bflyWingLow" x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#f4cbd7" />
              <stop offset="55%" stopColor="#5c3f3a" />
              <stop offset="100%" stopColor="#070e0e" />
            </linearGradient>
            <linearGradient id="bflyBody" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef7ec" />
              <stop offset="50%" stopColor="#442e2a" />
              <stop offset="100%" stopColor="#070e0e" />
            </linearGradient>
          </defs>

          {/* Left wings */}
          <g className="bfly-cursor-wing bfly-cursor-wing--left">
            <path
              d="M31 28 C23 13, 8 8, 5 17 C2 25, 11 36, 29 34 Z"
              fill="url(#bflyWingHi)"
              stroke="#fff7ff"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <polygon points="29,29 12,15 8,22 27,32" fill="#ffffff" fillOpacity="0.4" />
            <path
              d="M29 35 C17 36, 8 45, 13 53 C18 60, 27 53, 30 39 Z"
              fill="url(#bflyWingLow)"
              stroke="#fff7ff"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </g>

          {/* Right wings */}
          <g className="bfly-cursor-wing bfly-cursor-wing--right">
            <path
              d="M33 28 C41 13, 56 8, 59 17 C62 25, 53 36, 35 34 Z"
              fill="url(#bflyWingHi)"
              stroke="#fff7ff"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <polygon points="35,29 52,15 56,22 37,32" fill="#ffffff" fillOpacity="0.4" />
            <path
              d="M35 35 C47 36, 56 45, 51 53 C46 60, 37 53, 34 39 Z"
              fill="url(#bflyWingLow)"
              stroke="#fff7ff"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </g>

          {/* Antennae & sculpted chrome-plum body */}
          <path
            d="M31 21 C29 14, 25 11, 21 10 M33 21 C35 14, 39 11, 43 10"
            stroke="#442e2a"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle cx="21" cy="10" r="1.7" fill="#f4cbd7" stroke="#442e2a" strokeWidth="0.7" />
          <circle cx="43" cy="10" r="1.7" fill="#f4cbd7" stroke="#442e2a" strokeWidth="0.7" />

          <rect
            x="29.6"
            y="20"
            width="4.8"
            height="22"
            rx="2.4"
            fill="url(#bflyBody)"
            stroke="#fff8ff"
            strokeWidth="1.2"
          />
        </svg>
      </div>
    </div>
  );
}
