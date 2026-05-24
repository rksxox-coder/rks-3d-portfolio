import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';

import { Scene } from '@three/Scene.jsx';
import { HUDShell } from '@ui/HUD/HUDShell.jsx';
import { Preloader } from '@ui/Preloader/Preloader.jsx';
import { ErrorBoundary } from '@ui/ErrorBoundary.jsx';

import { useGestureBridge } from '@hooks/useGestureBridge';
import { useStore } from '@state/useStore';

/**
 * Root application component.
 *
 * Composition rules (top -> bottom in z-order):
 *   1. Preloader (z-50)  - fades out once `isLoaded` flips.
 *   2. HUDShell  (z-10)  - 2D Tailwind overlay (top/bottom bars,
 *                          project panel, gesture reticle).
 *   3. Canvas    (z-0)   - WebGL surface that mounts <Scene />.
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

  // Bootstrapping fallback: if no loaders register within a short
  // window, complete the preloader anyway so the experience reveals.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const { loadingProgress, markLoaded } = useStore.getState();
      if (loadingProgress < 1) markLoaded();
    }, 1200);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <ErrorBoundary>
      <main className="relative h-full w-full overflow-hidden bg-hud-bg">
        {/* WebGL layer */}
        <Canvas
          className="!absolute inset-0"
          dpr={[1, 2]}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            stencil: false,
          }}
          camera={{ position: [4.5, 3.0, 6.5], fov: 38, near: 0.1, far: 100 }}
        >
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>

        {/* 2D HUD overlay */}
        <HUDShell />

        {/* Preloader sits on top of everything until isLoaded */}
        <Preloader />
      </main>
    </ErrorBoundary>
  );
}
