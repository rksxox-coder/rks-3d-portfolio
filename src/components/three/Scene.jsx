import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  AdaptiveDpr,
  AdaptiveEvents,
  Preload,
} from '@react-three/drei';
import * as THREE from 'three';

import { CameraController } from './Camera/CameraController.jsx';
import { Lighting } from './Environment/Lighting.jsx';
import { Floor } from './Environment/Floor.jsx';
import { GlobalStage } from './Models/GlobalStage.jsx';
import { Monitor } from './Models/Monitor.jsx';
import { LoadingBridge } from './effects/LoadingBridge.jsx';
import { ProjectParticles } from './effects/ProjectParticles.jsx';
import { PerformanceGuard } from './effects/PerformanceGuard.jsx';

/**
 * @file Scene. The complete 3D environment, including the WebGL
 * surface itself. Lazy-loaded from App.jsx; the outer React <Suspense>
 * paints the Preloader while this module's chunk is being fetched.
 *
 * Why <Canvas> lives here (and not in App.jsx)
 * --------------------------------------------
 * The HUD layer never needs to know how the renderer is configured.
 * Putting <Canvas> inside Scene.jsx keeps every WebGL concern -
 * pixelRatio, tone mapping, color space, shadow mapping, the camera
 * default, the adaptive perf helpers - in one place.
 *
 * Renderer config notes
 * ---------------------
 *   dpr={[1, 2]}           Cap pixel ratio at 2. <AdaptiveDpr> can
 *                          dynamically drop it under load.
 *   antialias: true        MSAA. Cheap on desktop, fine on modern mobile.
 *   alpha: false           Opaque canvas - faster compositing.
 *   stencil: false         We don't use stencil ops; saves attachment.
 *   toneMapping: ACES      Filmic highlight rolloff for the emissive HUD.
 *   outputColorSpace: SRGB Correct gamma for display.
 *   shadows="soft"         PCFSoft. Shadow map resolution is set per-
 *                          light and sourced from the perf budget.
 *
 * Performance posture
 * -------------------
 * <PerformanceGuard> is the first thing inside the Canvas. It picks a
 * mount-time tier (mobile / DPR / cores) and wires drei's
 * <PerformanceMonitor> to demote on sustained frame-rate decline.
 * Every tier-aware component (Lighting, Floor, ProjectParticles)
 * reads its budget from the perf slice via `usePerfBudget`.
 */
export function Scene() {
  return (
    <Canvas
      className="!absolute inset-0"
      // Cap pixelRatio at 2; <AdaptiveDpr> may reduce dynamically.
      dpr={[1, 2]}
      shadows="soft"
      gl={{
        antialias: true,
        alpha: false,
        stencil: false,
        depth: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      camera={{ position: [4.8, 3.4, 6.4], fov: 38, near: 0.1, far: 100 }}
      frameloop="always"
    >
      <PerformanceGuard>
        {/* Adaptive helpers throttle pixel-ratio + event raycasting
            when the user is interacting / the scene is heavy. They
            compose with PerformanceGuard - AdaptiveDpr handles the
            'light' touch (resolution); PerformanceGuard handles the
            'heavy' touch (tier downgrade for shadows / particles). */}
        <AdaptiveDpr pixelated />
        <AdaptiveEvents />

        {/* Camera + loader bridge are mounted unconditionally so they
            run even while assets stream in. */}
        <CameraController />
        <LoadingBridge />

        <Suspense fallback={null}>
          <Lighting />
          <Floor />
          <GlobalStage />
          <Monitor />
          {/* Atmospheric particle field. Mounted last so additive
              blending composites cleanly on top of the rest. */}
          <ProjectParticles />
          <Preload all />
        </Suspense>

        {/* Atmosphere: solid dark backdrop + distance fog so far
            objects dissolve into the void rather than popping at
            the far plane. */}
        <color attach="background" args={['#05060a']} />
        <fog attach="fog" args={['#05060a', 10, 26]} />
      </PerformanceGuard>
    </Canvas>
  );
}

export default Scene;
