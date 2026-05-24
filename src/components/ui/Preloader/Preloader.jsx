import { useEffect, useState } from 'react';

import {
  useStore,
  selectLoadingProgress,
  selectIsLoaded,
  selectLoadingMessage,
} from '@state/useStore';

/**
 * Fullscreen preloader. Subscribes to the loading slice and fades out
 * once `isLoaded` flips. Kept fully outside the Canvas so it can render
 * even before three.js initializes.
 */
export function Preloader() {
  const progress = useStore(selectLoadingProgress);
  const isLoaded = useStore(selectIsLoaded);
  const message = useStore(selectLoadingMessage);

  // Keep the preloader mounted briefly after isLoaded for the fade-out,
  // then unmount entirely so it never receives focus.
  const [unmounted, setUnmounted] = useState(false);
  useEffect(() => {
    if (!isLoaded) return undefined;
    const t = setTimeout(() => setUnmounted(true), 700);
    return () => clearTimeout(t);
  }, [isLoaded]);

  if (unmounted) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!isLoaded}
      className={[
        'absolute inset-0 z-50 flex flex-col items-center justify-center',
        'bg-hud-bg transition-opacity duration-700',
        isLoaded ? 'pointer-events-none opacity-0' : 'opacity-100',
      ].join(' ')}
    >
      {/* Hairline progress bar */}
      <div className="relative h-px w-72 overflow-hidden bg-hud-border">
        <div
          className="absolute inset-y-0 left-0 bg-hud-accent transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-4 flex w-72 items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-hud-dim">
        <span>{message ?? 'Ready'}</span>
        <span className="tabular-nums text-hud-text">
          {progress.toString().padStart(3, '0')}%
        </span>
      </div>

      <div className="mt-10 font-display text-xs uppercase tracking-[0.4em] text-hud-dim">
        Booting experience
      </div>
    </div>
  );
}
