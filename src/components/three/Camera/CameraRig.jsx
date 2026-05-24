import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { useStore } from '@state/useStore';
import { VIEWS } from '@utils/constants';
import { damp } from '@utils/math';

/**
 * Camera presets per named view. Tweak position/lookAt here without
 * touching the rest of the scene graph.
 *
 * @type {Record<import('@utils/constants').ViewName, {
 *   position: [number, number, number];
 *   lookAt: [number, number, number];
 *   fov: number;
 * }>}
 */
const PRESETS = {
  [VIEWS.GLOBAL]: {
    position: [4.5, 3.0, 6.5],
    lookAt: [0, 0.5, 0],
    fov: 38,
  },
  [VIEWS.MONITOR]: {
    position: [0, 1.2, 1.6],
    lookAt: [0, 1.2, 0],
    fov: 28,
  },
};

/**
 * Drives the default Canvas camera between named view presets. Reads
 * `currentView` from the store and damps position / lookAt / fov toward
 * the target preset every frame.
 */
export function CameraRig() {
  const camera = useThree((state) => state.camera);
  const currentView = useStore((s) => s.currentView);
  const setTransitioning = useStore((s) => s.setTransitioning);

  // Reusable scratch vectors - allocating inside useFrame is a perf trap.
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const currentLook = useRef(new THREE.Vector3());

  // Initialize the camera and the running lookAt target from the
  // initial preset so the first frame isn't a snap.
  useEffect(() => {
    const preset = PRESETS[currentView] ?? PRESETS[VIEWS.GLOBAL];
    camera.position.set(...preset.position);
    currentLook.current.set(...preset.lookAt);
    if ('fov' in camera) {
      /** @type {THREE.PerspectiveCamera} */ (camera).fov = preset.fov;
      /** @type {THREE.PerspectiveCamera} */ (camera).updateProjectionMatrix();
    }
    camera.lookAt(currentLook.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const arrivalEpsilon = useMemo(() => 0.005, []);

  useFrame((_, delta) => {
    const preset = PRESETS[currentView] ?? PRESETS[VIEWS.GLOBAL];
    targetPos.current.set(...preset.position);
    targetLook.current.set(...preset.lookAt);

    // Damp position
    camera.position.x = damp(camera.position.x, targetPos.current.x, 4, delta);
    camera.position.y = damp(camera.position.y, targetPos.current.y, 4, delta);
    camera.position.z = damp(camera.position.z, targetPos.current.z, 4, delta);

    // Damp lookAt
    currentLook.current.x = damp(
      currentLook.current.x,
      targetLook.current.x,
      4,
      delta,
    );
    currentLook.current.y = damp(
      currentLook.current.y,
      targetLook.current.y,
      4,
      delta,
    );
    currentLook.current.z = damp(
      currentLook.current.z,
      targetLook.current.z,
      4,
      delta,
    );
    camera.lookAt(currentLook.current);

    // Damp FOV (perspective camera only)
    if ('fov' in camera) {
      const persp = /** @type {THREE.PerspectiveCamera} */ (camera);
      const nextFov = damp(persp.fov, preset.fov, 4, delta);
      if (Math.abs(persp.fov - nextFov) > 0.001) {
        persp.fov = nextFov;
        persp.updateProjectionMatrix();
      }
    }

    // Detect arrival to flip isTransitioning off.
    const arrived =
      camera.position.distanceToSquared(targetPos.current) < arrivalEpsilon;
    const wasTransitioning = useStore.getState().isTransitioning;
    if (arrived && wasTransitioning) setTransitioning(false);
    if (!arrived && !wasTransitioning) setTransitioning(true);
  });

  return null;
}
