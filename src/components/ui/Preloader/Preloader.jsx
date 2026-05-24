import { useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';

import {
  useStore,
  selectIsLoaded,
  selectLoadingMessage,
} from '@state/useStore';

/**
 * @file Preloader. The fullscreen overlay shown until the experience
 * is ready. Hooks into drei's `useProgress` directly for the live
 * progress / asset counts (yes, it works outside the Canvas - the
 * hook is backed by a global zustand store wired to
 * THREE.DefaultLoadingManager) and into our loading slice for the
 * `isLoaded` trigger.
 *
 * Two-stage fade-out
 * ------------------
 *   Stage 1 (~0-500ms after isLoaded): content slides up + fades.
 *   Stage 2 (~500-900ms): the dark backdrop fades to reveal the scene.
 * The component then unmounts entirely so it never receives focus
 * and stops paying any render cost.
 *
 * Numeric counter
 * ---------------
 * Displayed via `tabular-nums` and zero-padded so the digits don't
 * jitter the layout as they tick up. We track an internal `displayed`
 * value that lerps toward `progress` so the counter never jumps
 * backwards if drei's progress is non-monotonic across asset batches.
 */

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/**
 * Trim a URL down to a human-friendly file name for the status line.
 * @param {string} url
 */
function shortName(url) {
  if (!url) return '';
  try {
    const u = new URL(url, window.location.origin);
    return decodeURIComponent(u.pathname.split('/').pop() || url);
  } catch {
    return url;
  }
}

/**
 * Cheap rAF-driven smoothing of a noisy progress value. Keeps the
 * counter visually monotonic even when drei reports loaded counts in
 * out-of-order batches.
 * @param {number} target
 */
function useSmoothedProgress(target) {
  const [displayed, setDisplayed] = useState(0);
  const rafRef = useRef(0);
  const valueRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const v = valueRef.current;
      const t = target;
      // Exponential smoothing - this hook runs at frame rate, not in
      // a 3D scene, so a frame-rate-naive lerp is fine.
      const next = v + (t - v) * 0.15;
      const snapped = Math.abs(next - t) < 0.05 ? t : next;
      if (snapped !== v) {
        valueRef.current = snapped;
        setDisplayed(snapped);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
    };
  }, [target]);

  return displayed;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function Preloader() {
  // drei's hook - works outside the Canvas. Backed by THREE.DefaultLoadingManager.
  const { progress, loaded, total, item, active } = useProgress();

  // The bool we actually fade on. Set either by `LoadingBridge` (real
  // assets) or the App's safety-net `markLoaded()` (cold start with
  // no loaders). Either way the Preloader behaves identically.
  const isLoaded = useStore(selectIsLoaded);
  const sliceMessage = useStore(selectLoadingMessage);

  // Smooth the displayed counter so it never goes backwards.
  const displayed = useSmoothedProgress(progress);
  const displayedInt = Math.round(displayed);

  // Two-stage fade then unmount.
  const [stage, setStage] = useState(/** @type {'loading'|'fading'|'gone'} */ ('loading'));
  useEffect(() => {
    if (!isLoaded) return undefined;
    const t1 = window.setTimeout(() => setStage('fading'), 50);
    const t2 = window.setTimeout(() => setStage('gone'), 900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isLoaded]);

  if (stage === 'gone') return null;

  // Pick the most informative message available.
  const message =
    sliceMessage ??
    (item ? `Loading ${shortName(item)}` : active ? 'Streaming assets' : 'Booting');

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!isLoaded}
      className={[
        'absolute inset-0 z-50 overflow-hidden bg-hud-bg',
        // Stage 2: backdrop itself fades out.
        'transition-opacity duration-500 ease-out',
        stage === 'fading' ? 'pointer-events-none opacity-0' : 'opacity-100',
      ].join(' ')}
    >
      {/* Decorative scanline overlay - reuses the HUD's class. */}
      <div className="hud-scanlines pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* Decorative corner brackets, framed at a generous inset. */}
      <PreloaderCorners />

      {/* Main centered stack. Stage 1 fades + slides this. */}
      <div
        className={[
          'absolute inset-0 flex flex-col items-center justify-center gap-8 px-6',
          'transition-all duration-500 ease-out',
          stage === 'fading' ? 'translate-y-[-6px] opacity-0' : 'opacity-100',
        ].join(' ')}
      >
        <Wordmark />

        <div className="flex flex-col items-center gap-3">
          <div
            className="font-mono text-[10px] uppercase tracking-[0.4em] text-hud-dim"
            aria-live="polite"
          >
            {message}
          </div>

          <ProgressBar value={displayed} />

          <div className="flex w-[320px] items-baseline justify-between font-mono text-[10px] uppercase tracking-[0.22em]">
            <span className="text-hud-dim">
              {total > 0
                ? `${loaded.toString().padStart(2, '0')} / ${total
                    .toString()
                    .padStart(2, '0')} assets`
                : 'Compiling shaders'}
            </span>
            <span className="tabular-nums text-hud-text">
              {displayedInt.toString().padStart(3, '0')}%
            </span>
          </div>
        </div>
      </div>

      {/* Footer line. */}
      <div className="absolute inset-x-0 bottom-6 flex justify-center">
        <span className="font-mono text-[10px] uppercase tracking-[0.4em] text-hud-dim">
          loading sequence · v0.1
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Visual building blocks                                              */
/* ------------------------------------------------------------------ */

function Wordmark() {
  return (
    <div className="flex flex-col items-center gap-2">
      {/* Logo mark - same shape as the favicon, with a subtle pulse ring. */}
      <div className="relative flex h-12 w-12 items-center justify-center">
        <span className="absolute inset-0 rounded-md border border-hud-accent/40 animate-pulseRing" />
        <span className="relative flex h-12 w-12 items-center justify-center rounded-md border border-hud-border bg-hud-panel">
          <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
            <path
              d="M8 22V10h6.5a3.5 3.5 0 0 1 1.6 6.6L20 22h-3l-3.4-5H11v5H8zm3-7.5h3.2a1.5 1.5 0 0 0 0-3H11v3z"
              fill="#7cf3ff"
            />
          </svg>
        </span>
      </div>

      <div className="font-display text-sm uppercase tracking-[0.5em] text-hud-text">
        rks<span className="text-hud-accent">.3d</span>
      </div>
      <div className="font-mono text-[10px] uppercase tracking-[0.32em] text-hud-dim">
        portfolio · interactive build
      </div>
    </div>
  );
}

/** @param {{ value: number }} props */
function ProgressBar({ value }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className="relative h-px w-[320px] overflow-hidden bg-hud-border"
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="absolute inset-y-0 left-0 bg-hud-accent transition-[width] duration-150 ease-out"
        style={{ width: `${pct}%` }}
      />
      {/* Animated diagonal sheen so the bar reads as 'in progress'
          even when progress momentarily plateaus between asset batches. */}
      <div
        className="absolute inset-y-0 left-0 animate-scan bg-gradient-to-r from-transparent via-white/30 to-transparent"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function PreloaderCorners() {
  const stroke = 'rgba(124, 243, 255, 0.4)';
  /** @param {{ className: string; d: string }} props */
  const Corner = ({ className, d }) => (
    <svg
      className={`pointer-events-none absolute h-8 w-8 ${className}`}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path d={d} stroke={stroke} strokeWidth="1.25" strokeLinecap="square" />
    </svg>
  );

  return (
    <>
      <Corner className="left-6 top-6" d="M0 0 H24 M0 0 V24" />
      <Corner className="right-6 top-6" d="M32 0 H8 M32 0 V24" />
      <Corner className="left-6 bottom-6" d="M0 32 H24 M0 32 V8" />
      <Corner className="right-6 bottom-6" d="M32 32 H8 M32 32 V8" />
    </>
  );
}

export default Preloader;
