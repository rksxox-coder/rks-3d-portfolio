import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';

import { useStore } from '@state/useStore';
import { MOBILE_BREAKPOINT_PX } from '@utils/constants';

/**
 * @file PerformanceGuard. Mount once inside the Canvas. Two jobs:
 *
 *   1. **Mount-time tier assessment.** Reads the canvas size + DPR
 *      from `useThree` and the device's hardware concurrency to pick
 *      a starting tier (`high` / `medium` / `low`). This runs once;
 *      everything that can be sized statically (shadow map, particle
 *      count) reads the resulting budget via `useStore`.
 *
 *   2. **Runtime guard.** drei's `<PerformanceMonitor>` watches the
 *      effective frame rate and emits stable up/down trends. We wire
 *      its callbacks to *demote* the tier if we can't sustain 60fps.
 *      Promotion is intentionally never triggered at runtime - see
 *      `perfSlice.setPerfTier({ fromMonitor: true })` for the
 *      rationale.
 *
 * Renders nothing visible (children are forwarded), so it composes
 * naturally inside `<Canvas>` without altering scene structure.
 *
 * @param {{ children?: import('react').ReactNode }} props
 */
export function PerformanceGuard({ children }) {
  const size = useThree((state) => state.size);
  const gl = useThree((state) => state.gl);
  const setPerfTier = useStore((s) => s.setPerfTier);
  const setIsMobile = useStore((s) => s.setIsMobile);

  // ---- Mount-time tier pick. -------------------------------------------
  useEffect(() => {
    const isMobile = size.width < MOBILE_BREAKPOINT_PX;
    setIsMobile(isMobile);

    // Hardware signals available cheaply at mount.
    const dpr = gl.getPixelRatio();
    const cores =
      typeof navigator !== 'undefined' && navigator.hardwareConcurrency
        ? navigator.hardwareConcurrency
        : 4;

    // Heuristic: phones almost always need at least one tier down,
    // and very dense displays (DPR >= 3) eat enough fragments that
    // medium is a safer landing spot until <PerformanceMonitor> votes.
    let tier = 'high';
    if (isMobile) tier = 'medium';
    if (dpr >= 3) tier = 'medium';
    if (isMobile && (cores <= 4 || dpr >= 3)) tier = 'low';

    setPerfTier(tier);

    if (import.meta.env.DEV) {
      // Surface the decision in dev so it's obvious why a budget was picked.
      // eslint-disable-next-line no-console
      console.info(
        `[PerformanceGuard] mount tier=${tier} mobile=${isMobile} dpr=${dpr} cores=${cores} size=${size.width}x${size.height}`,
      );
    }
    // We deliberately run only on mount - changing the canvas size
    // mid-session shouldn't restart the perf assessment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Runtime guard. --------------------------------------------------
  // PerformanceMonitor smooths fps internally; we only react to the
  // stable `onIncline` / `onDecline` / `onFallback` callbacks.
  return (
    <PerformanceMonitor
      // 60fps target. `factor` rises toward 1 when fps is healthy and
      // falls toward 0 under load.
      bounds={(refreshrate) => [50, Math.min(refreshrate, 90)]}
      flipflops={3}
      onDecline={() => {
        setPerfTier('medium', { fromMonitor: true });
      }}
      onFallback={() => {
        setPerfTier('low', { fromMonitor: true });
      }}
      // We DO NOT wire `onIncline` to setPerfTier - see perfSlice:
      // promotion at runtime would trigger expensive shadow / buffer
      // reallocations for a marginal win.
    >
      {children}
    </PerformanceMonitor>
  );
}

export default PerformanceGuard;
