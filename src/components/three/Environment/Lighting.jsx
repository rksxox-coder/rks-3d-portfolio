import { useLayoutEffect, useRef } from 'react';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';

import { usePerfBudget } from '@hooks/usePerfTier';

/**
 * @file Lighting rig. Three-light setup tuned for the dark HUD palette:
 *
 *   1. Ambient fill        - lifts the shadow side just enough to read.
 *   2. Directional key     - the only shadow-caster. Sun-like, set well
 *                            back so its orthographic shadow frustum
 *                            covers the whole stage at high resolution.
 *   3. Desk spotlight      - localized cone aimed at where the desk +
 *                            monitor live. Adds the "studio over the
 *                            workspace" feel that anchors the scene.
 *
 *   + drei `<Environment />` for image-based reflections on the
 *     monitor bezel and any future metal/glass models.
 *
 * Performance budget
 * ------------------
 * Shadow map resolution and the IBL `<Environment />` are both read
 * from the perf budget (`usePerfBudget`). The shadow map size is set
 * once at mount (changing it mid-session would force a render-target
 * rebuild) - we key the directional light on the size so the React
 * tree re-mounts cleanly if the tier was demoted before this
 * subtree's first render.
 */

/** Where the desk model will sit. The spotlight aims slightly above
 *  this so the cone covers both desk surface and the monitor bezel. */
const DESK_TARGET = /** @type {const} */ ([0, 0.6, 0]);

export function Lighting() {
  const spotRef = useRef(/** @type {THREE.SpotLight | null} */ (null));
  const { shadowMapSize, environmentMap } = usePerfBudget();

  useLayoutEffect(() => {
    const spot = spotRef.current;
    if (!spot) return;
    spot.target.position.set(...DESK_TARGET);
    spot.target.updateMatrixWorld();
  }, []);

  return (
    <>
      {/* 1. Ambient fill - keeps shadow side from going pure black. */}
      <ambientLight intensity={0.28} color="#cfe7ff" />

      {/* 2. Key / sun - the scene's only shadow-caster.
            Keyed on shadowMapSize so a tier change before first
            render re-mounts with the correct resolution. After mount
            the tier is locked, so this is a one-time cost. */}
      <directionalLight
        key={`key-${shadowMapSize}`}
        position={[6, 8, 4]}
        intensity={1.4}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        // Tight orthographic frustum around the workspace - smaller
        // frustum = higher effective shadow resolution per texel.
        shadow-camera-near={0.5}
        shadow-camera-far={30}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        // Combat self-shadowing acne without floating contact shadows.
        shadow-bias={-0.0002}
        shadow-normalBias={0.04}
      />

      {/* 3. Localized desk spotlight - the "studio lamp" over the rig. */}
      <spotLight
        ref={spotRef}
        position={[1.6, 3.2, 1.6]}
        angle={Math.PI / 7}
        penumbra={0.55}
        intensity={28}
        distance={9}
        decay={2}
        color="#7cf3ff"
        castShadow={false}
      />

      {/* IBL for subtle reflections on bezels / metal surfaces.
          Skipped on the lowest tier since the HDRI decode is
          measurable on cold mobile starts. */}
      {environmentMap ? <Environment preset="city" /> : null}
    </>
  );
}
