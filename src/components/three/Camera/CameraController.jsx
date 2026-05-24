import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { useStore } from '@state/useStore';
import { VIEWS } from '@utils/constants';

/**
 * @file CameraController. Single owner of the default Canvas camera.
 * Reads `currentView` from the Zustand store and smoothly interpolates
 * the camera position, look-at target, and FOV toward the matching
 * preset using `THREE.MathUtils.lerp`.
 *
 * Frame-rate independence
 * -----------------------
 * A naive `lerp(current, target, 0.1)` is frame-rate dependent: a 120Hz
 * monitor reaches the target twice as fast as a 60Hz one. We solve
 * this with the standard exponential-smoothing identity:
 *
 *     alpha = 1 - exp(-smoothing * delta)
 *
 * Then `THREE.MathUtils.lerp(a, b, alpha)` produces identical motion
 * regardless of refresh rate, browser tab throttling, or thermal
 * throttling on mobile - every refresh just contributes its share of
 * the same continuous decay curve.
 *
 * Mobile preset
 * -------------
 * The default monitor preset puts the camera ~1.05 units from a 1.6-
 * unit-wide screen with a 26-degree FOV. On portrait phones that
 * crops the screen, so when the perf slice flags `isMobile` we back
 * off and widen the cone.
 */

/**
 * @typedef {Object} CameraPreset
 * @property {[number, number, number]} position  Camera position in world space.
 * @property {[number, number, number]} lookAt    Look-at target in world space.
 * @property {number}                   fov       Vertical field of view in degrees.
 */

/** @type {Record<import('@utils/constants').ViewName, CameraPreset>} */
const PRESETS = {
  [VIEWS.GLOBAL]: {
    position: [4.8, 3.4, 6.4],
    lookAt: [0, 0.9, 0],
    fov: 38,
  },
  [VIEWS.MONITOR]: {
    position: [0, 1.2, 1.05],
    lookAt: [0, 1.2, 0],
    fov: 26,
  },
};

/** Mobile overrides. Only the monitor view changes - the global
 *  isometric framing already reads fine on portrait viewports. */
/** @type {Partial<Record<import('@utils/constants').ViewName, CameraPreset>>} */
const MOBILE_OVERRIDES = {
  [VIEWS.MONITOR]: {
    position: [0, 1.2, 1.55],
    lookAt: [0, 1.2, 0],
    fov: 36,
  },
};

/** How aggressively the camera tracks toward the target preset. */
const SMOOTHING = 4.0;

/** Squared distance below which the camera is considered "arrived". */
const ARRIVAL_EPSILON_SQ = 0.0005;

/**
 * Resolve the active preset, applying mobile overrides where defined,
 * and falling back to GLOBAL for unknown views so a typo in the store
 * never strands the camera.
 *
 * @param {import('@utils/constants').ViewName} view
 * @param {boolean} isMobile
 * @returns {CameraPreset}
 */
const resolvePreset = (view, isMobile) => {
  if (isMobile && MOBILE_OVERRIDES[view]) {
    return MOBILE_OVERRIDES[view];
  }
  return PRESETS[view] ?? PRESETS[VIEWS.GLOBAL];
};

/**
 * Renders nothing; mutates the Canvas's default camera every frame.
 *
 * Mount this once inside `<Canvas>`, after the camera is configured
 * via Canvas's `camera` prop. It does not create its own camera.
 */
export function CameraController() {
  const camera = useThree((state) => state.camera);
  const currentView = useStore((s) => s.currentView);
  const isMobile = useStore((s) => s.isMobile);
  const setTransitioning = useStore((s) => s.setTransitioning);

  // Reusable scratch state - allocating Vector3 inside useFrame would
  // generate ~120 garbage objects/second on a 120Hz display.
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const currentLook = useRef(new THREE.Vector3());

  // On mount, snap directly to the initial preset so the user never
  // sees a frame of "wrong" framing before the lerp kicks in.
  useEffect(() => {
    const preset = resolvePreset(currentView, isMobile);
    camera.position.set(...preset.position);
    currentLook.current.set(...preset.lookAt);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(currentLook.current);
    // Intentionally run only on mount - subsequent view changes are
    // handled by the lerp in useFrame below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Memoize so the perspective-camera narrowing is paid once.
  const persp = useMemo(
    () =>
      camera instanceof THREE.PerspectiveCamera
        ? /** @type {THREE.PerspectiveCamera} */ (camera)
        : null,
    [camera],
  );

  useFrame((_, delta) => {
    const preset = resolvePreset(currentView, isMobile);
    targetPos.current.set(...preset.position);
    targetLook.current.set(...preset.lookAt);

    // Frame-rate-independent smoothing factor. Clamp delta so a long
    // tab-stall (e.g. user switched tabs) doesn't snap the camera.
    const dt = Math.min(delta, 0.1);
    const alpha = 1 - Math.exp(-SMOOTHING * dt);

    // --- Position ---
    camera.position.x = THREE.MathUtils.lerp(
      camera.position.x,
      targetPos.current.x,
      alpha,
    );
    camera.position.y = THREE.MathUtils.lerp(
      camera.position.y,
      targetPos.current.y,
      alpha,
    );
    camera.position.z = THREE.MathUtils.lerp(
      camera.position.z,
      targetPos.current.z,
      alpha,
    );

    // --- Look-at target ---
    // We track our own running target (instead of reading the camera's
    // forward vector) because the camera doesn't expose where it's
    // looking - only where it is and which way it's oriented.
    currentLook.current.x = THREE.MathUtils.lerp(
      currentLook.current.x,
      targetLook.current.x,
      alpha,
    );
    currentLook.current.y = THREE.MathUtils.lerp(
      currentLook.current.y,
      targetLook.current.y,
      alpha,
    );
    currentLook.current.z = THREE.MathUtils.lerp(
      currentLook.current.z,
      targetLook.current.z,
      alpha,
    );
    camera.lookAt(currentLook.current);

    // --- FOV ---
    if (persp) {
      const nextFov = THREE.MathUtils.lerp(persp.fov, preset.fov, alpha);
      // Skip the matrix rebuild when the change is sub-pixel.
      if (Math.abs(persp.fov - nextFov) > 0.001) {
        persp.fov = nextFov;
        persp.updateProjectionMatrix();
      }
    }

    // --- Arrival detection ---
    // Flip the global isTransitioning flag so HUD elements (e.g. the
    // pulsing status dot) can react. Compare squared distance to skip
    // the sqrt on every frame.
    const distSq = camera.position.distanceToSquared(targetPos.current);
    const arrived = distSq < ARRIVAL_EPSILON_SQ;
    const wasTransitioning = useStore.getState().isTransitioning;
    if (arrived && wasTransitioning) setTransitioning(false);
    else if (!arrived && !wasTransitioning) setTransitioning(true);
  });

  return null;
}

export default CameraController;
