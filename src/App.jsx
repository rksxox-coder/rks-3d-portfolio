import { lazy, Suspense, useEffect } from 'react';

import { HUDShell } from '@ui/HUD/HUDShell.jsx';
import { Preloader } from '@ui/Preloader/Preloader.jsx';
import { ErrorBoundary } from '@ui/ErrorBoundary.jsx';

import { useGestureBridge } from '@hooks/useGestureBridge';
import { useStore } from '@state/useStore';

/**
 * Lazy-load the entire 3D bundle. The Preloader paints immediately on
 * cold start while the WebGL chunk is fetched in the background; the
 * <Suspense> boundary below catches the dynamic import.
 *
 * This is what makes the React Suspense boundary do real work: the
 * in-Canvas Suspense (inside Scene) gates *asset* streaming; the outer
 * Suspense gates the *bundle* loading itself.
 */
const Scene = lazy(() =>
  import('@three/Scene.jsx').then((m) => ({ default: m.Scene })),
);

/**
 * Root application component.
 *
 * Composition (top -> bottom in z-order):
 *   1. Preloader (z-50)  - fades out once `isLoaded` flips.
 *   2. HUDShell  (z-10)  - 2D Tailwind overlay (top/bottom bars,
 *                          project panel, gesture reticle).
 *   3. Scene     (z-0)   - the entire WebGL stack, lazy-loaded.
 *
 * Side effects:
 *   - Initializes the default gesture producer (pointer -> store).
 *   - Bootstraps the loader so the Preloader self-completes when the
 *     scene has nothing to load (dev / cold-start scenarios).
 */
export default function App() {
  // Default gesture source: browser pointer. Swappable later for a
  // MediaPipe / WebRTC hand-tracker without touching consumers.
  useGestureBridge();

  // Long-tail safety net: if the lazy Scene chunk never resolves
  // (offline, blocked CDN, etc.) the LoadingBridge inside the Canvas
  // never mounts. After 8 seconds we surrender and reveal whatever
  // WAS able to load - in practice that's the HUD over a black
  // background, which is at least better than hanging on the
  // Preloader forever. The ErrorBoundary takes over for crashes.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const state = useStore.getState();
      if (!state.isLoaded) state.markLoaded();
    }, 8000);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <ErrorBoundary>
      <main className="relative h-full w-full overflow-hidden bg-hud-bg">
        {/* WebGL layer (Canvas + everything inside it).
            Suspense `fallback={null}` because the Preloader already
            owns the visual fallback. */}
        <Suspense fallback={null}>
          <Scene />
        </Suspense>

        {/* 2D HUD overlay */}
        <HUDShell />

        {/* Preloader sits on top of everything until isLoaded */}
        <Preloader />
      </main>
    </ErrorBoundary>
  );
}
