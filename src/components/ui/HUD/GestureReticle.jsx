import { useEffect, useRef } from 'react';

import { useStore } from '@state/useStore';

/**
 * A reticle that follows the gesture stream. Subscribes imperatively
 * via `useStore.subscribe` so 60-120Hz pointer/hand updates write
 * directly to the DOM without re-rendering React.
 *
 * Gesture coords are in [-1, 1]; we map them to viewport pixels.
 */
export function GestureReticle() {
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const apply = (
      /** @type {{ x: number; y: number; active: boolean }} */ g,
    ) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const px = ((g.x + 1) / 2) * w;
      const py = ((1 - g.y) / 2) * h; // y is up in gesture space
      el.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%)`;
      el.style.opacity = g.active ? '1' : '0';
    };

    apply(useStore.getState().gestureData);

    return useStore.subscribe(
      (state) => state.gestureData,
      (g) => apply(g),
    );
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 h-8 w-8 -translate-x-1/2 -translate-y-1/2 opacity-0 transition-opacity duration-150 will-change-transform"
    >
      <svg viewBox="0 0 32 32" className="h-full w-full">
        <circle
          cx="16"
          cy="16"
          r="10"
          fill="none"
          stroke="rgba(124, 243, 255, 0.85)"
          strokeWidth="1"
        />
        <circle cx="16" cy="16" r="1.5" fill="rgba(124, 243, 255, 0.95)" />
        <line x1="16" y1="0" x2="16" y2="6" stroke="rgba(124, 243, 255, 0.6)" />
        <line x1="16" y1="26" x2="16" y2="32" stroke="rgba(124, 243, 255, 0.6)" />
        <line x1="0" y1="16" x2="6" y2="16" stroke="rgba(124, 243, 255, 0.6)" />
        <line x1="26" y1="16" x2="32" y2="16" stroke="rgba(124, 243, 255, 0.6)" />
      </svg>
    </div>
  );
}
