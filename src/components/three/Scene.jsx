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

/**
 * @file Scene. The complete 3D environment, including the WebGL
 * surface itself. Mount it once from <App /> - everything between
 * here and the GPU is owned by this file.
 *
 * Why <Canvas> lives here (and not in App.jsx)
 * --------------------------------------------
 * The HUD layer never needs to know how the renderer is configured.
 * Putting <Canvas> inside Scene.jsx keeps every WebGL concern -
 * pixelRatio, tone mapping, color space, shadow mapping, the camera
 * default, the adaptive perf helpers - in one place. Swapping the
 * scene for a different experience (e.g. a CV demo page) means
 * dropping in a different <Scene />, nothing else.
 *
 * Renderer config notes
 * ---------------------
 *   dpr={[1, 2]}        Cap pixel ratio at 2. 4K mobile devices ship
 *                       with DPR up to 3-4; that's a 4-16x fragment
 *                       cost for differences the eye barely sees.
 *   antialias: true     MSAA. Cheap on desktop, fine on modern mobile.
 *   alpha: false        Opaque canvas - lets the browser composite
 *                       faster and avoids a transparent fallback.
 *   stencil: false      We don't use stencil ops; saves attachment.
 *   depth: true         Required for 3D draw-order correctness.
 *   toneMapping: ACESFilmicToneMapping   Filmic highlight rolloff.
 *                       Pairs with `toneMappingExposure` to give the
 *                       scene a cinematic dynamic range.
 *   outputColorSpace: SRGBColorSpace     Correct gamma for display.
 *   shadows="soft"      Enable PCFSoft shadows globally.
 */
export function Scene() {
  return (
    <Canvas
      className="!absolute inset-0"
      // Cap pixelRatio at 2 (the user's display ratio is the lower bound).
      dpr={[1, 2]}
      // Soft PCF shadows - configurable via the `shadows` prop on Canvas.
      shadows="soft"
      gl={{
        antialias: true,
        alpha: false,
        stencil: false,
        depth: true,
        powerPreference: 'high-performance',
        // Cinematic tone mapping. `1.0` exposure leaves headroom
        // for emissive accents (HUD, monitor) to bloom without clipping.
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      // Initial camera matches CameraController.PRESETS.GLOBAL so the
      // first paint is already correctly framed.
      camera={{ position: [4.8, 3.4, 6.4], fov: 38, near: 0.1, far: 100 }}
      // Stop rendering when the canvas leaves the viewport / tab is
      // hidden. The CameraController + clock pick up cleanly on resume.
      frameloop="always"
    >
      {/* Adaptive helpers throttle pixel-ratio + event raycasting
          when the user is interacting / the scene is heavy. */}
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
        {/* Atmospheric particle field. Mounted last so additive blending
            composites cleanly on top of the rest of the scene. */}
        <ProjectParticles />
        <Preload all />
      </Suspense>

      {/* Atmosphere: solid dark backdrop + distance fog so far objects
          dissolve into the void rather than popping at the far plane. */}
      <color attach="background" args={['#05060a']} />
      <fog attach="fog" args={['#05060a', 10, 26]} />
    </Canvas>
  );
}

export default Scene;
