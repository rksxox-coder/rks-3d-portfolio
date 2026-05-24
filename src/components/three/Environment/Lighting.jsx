import { useLayoutEffect, useRef } from 'react';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';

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
 * The actual floor / ContactShadows / Grid live in <Floor /> so this
 * file stays focused on light sources.
 */

/** Where the desk model will sit. The spotlight aims slightly above
 *  this so the cone covers both desk surface and the monitor bezel. */
const DESK_TARGET = /** @type {const} */ ([0, 0.6, 0]);

export function Lighting() {
  const spotRef = useRef(/** @type {THREE.SpotLight | null} */ (null));

  // SpotLight aims at its `.target` Object3D. We position the target
  // imperatively in a layout effect so the first frame already has
  // the correct world matrix - doing this in useEffect would produce
  // one frame of "spotlight pointing at origin".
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

      {/* 2. Key / sun - the scene's only shadow-caster. */}
      <directionalLight
        position={[6, 8, 4]}
        intensity={1.4}
        color="#ffffff"
        castShadow
        // 2K shadow map: sharp enough for the close-up monitor view,
        // cheap enough for mid-range mobile.
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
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
        angle={Math.PI / 7}     // ~25 degree cone
        penumbra={0.55}         // soft cone edges
        intensity={28}          // physical-ish; tone-mapped down by ACES
        distance={9}
        decay={2}               // physically correct inverse-square falloff
        color="#7cf3ff"
        castShadow={false}      // directional already handles shadows
      />

      {/* IBL for subtle reflections on bezels / future metal surfaces.
          `city` reads as neutral cool against the HUD palette. */}
      <Environment preset="city" />
    </>
  );
}
