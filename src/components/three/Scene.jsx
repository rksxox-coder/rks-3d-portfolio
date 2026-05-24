import { Suspense } from 'react';
import {
  AdaptiveDpr,
  AdaptiveEvents,
  Preload,
} from '@react-three/drei';

import { CameraRig } from './Camera/CameraRig.jsx';
import { Lighting } from './Environment/Lighting.jsx';
import { GlobalStage } from './Models/GlobalStage.jsx';
import { MonitorPlaceholder } from './Models/MonitorPlaceholder.jsx';
import { LoadingBridge } from './effects/LoadingBridge.jsx';

/**
 * Top-level scene composer. This is the only component the App needs
 * to mount inside `<Canvas>`. It owns:
 *
 *  - Camera rig (reads currentView from the store)
 *  - Lighting + IBL
 *  - Static stage geometry (GlobalStage)
 *  - Project surfaces (MonitorPlaceholder)
 *  - The drei -> store loading bridge
 *  - drei adaptive perf helpers
 *
 * Heavier subtrees should be wrapped in their own Suspense boundary so
 * one slow asset doesn't block the rest of the scene from streaming in.
 */
export function Scene() {
  return (
    <>
      {/* Adaptive helpers throttle pixel-ratio + event raycasting while
          the user is interacting / the scene is heavy. */}
      <AdaptiveDpr pixelated />
      <AdaptiveEvents />

      <CameraRig />
      <LoadingBridge />

      <Suspense fallback={null}>
        <Lighting />
        <GlobalStage />
        <MonitorPlaceholder />
        <Preload all />
      </Suspense>

      <fog attach="fog" args={['#05060a', 8, 22]} />
      <color attach="background" args={['#05060a']} />
    </>
  );
}

export default Scene;
