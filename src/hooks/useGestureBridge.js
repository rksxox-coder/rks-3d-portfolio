import { useEffect } from 'react';

import { useStore } from '@state/useStore';

/**
 * Bridges browser pointer events into the gesture slice as a default
 * producer. Future producers (MediaPipe hand-tracker, OSC, gamepad)
 * can replace this without touching downstream consumers - they all
 * speak the same `gestureData` schema.
 *
 * Coordinates are normalized to [-1, 1] so they match the convention
 * used by `useThree().pointer` and any ML-based producer.
 *
 * @param {Object} [options]
 * @param {HTMLElement | null} [options.target=document.body]  Element to listen on.
 * @param {string}  [options.sourceLabel='pointer']            Identifier stored on `gestureSource`.
 */
export function useGestureBridge({
  target = typeof document !== 'undefined' ? document.body : null,
  sourceLabel = 'pointer',
} = {}) {
  useEffect(() => {
    if (!target) return undefined;

    const { setGesture, setGestureSource, clearGesture } = useStore.getState();
    setGestureSource(sourceLabel);

    /** @param {PointerEvent} e */
    const onMove = (e) => {
      const { innerWidth: w, innerHeight: h } = window;
      const x = (e.clientX / w) * 2 - 1;
      const y = -((e.clientY / h) * 2 - 1); // invert so up is +1
      setGesture({ x, y, active: true });
    };

    const onLeave = () => clearGesture();

    target.addEventListener('pointermove', onMove, { passive: true });
    target.addEventListener('pointerleave', onLeave, { passive: true });
    window.addEventListener('blur', onLeave);

    return () => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      clearGesture();
      setGestureSource(null);
    };
  }, [target, sourceLabel]);
}
