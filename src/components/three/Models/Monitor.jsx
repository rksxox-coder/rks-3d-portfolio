import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

import { useStore } from '@state/useStore';
import { VIEWS } from '@utils/constants';
import { Dashboard } from '@ui/Dashboard/Dashboard.jsx';

/**
 * @file Monitor. The focal 3D object: a desktop monitor whose screen
 * face is a fully interactive React/Tailwind dashboard portalled in
 * via drei `<Html transform>`.
 *
 * Geometry contract (so CameraController and Lighting stay in sync)
 * -----------------------------------------------------------------
 *   group origin       = (0, 1.2, 0)         // world position
 *   screen face        = local z = +0.001    // flush with bezel front
 *   html portal        = local z = +0.002    // just in front of screen
 *   screen world size  = 1.6 (W) x 0.9 (H)   // 16:9
 *
 * Pointer-event handoff (the trick that makes both interactions work)
 * -------------------------------------------------------------------
 *   currentView === 'global'   : Html.pointerEvents = 'none'
 *     -> clicks on the screen area fall through to the canvas
 *        raycaster, hit the bezel mesh's onClick, and trigger
 *        setView('monitor'), which the CameraController picks up.
 *   currentView === 'monitor'  : Html.pointerEvents = 'auto'
 *     -> dashboard buttons (e.g. "Back to Overview") work normally;
 *        the bezel onClick early-returns since we're already there.
 *
 * No conditional rendering needed - the dashboard stays mounted
 * across view transitions, so React state inside it never resets.
 */

/* ----------------------------- constants ----------------------------- */

const SCREEN_W = 1.6;
const SCREEN_H = 0.9;
const BEZEL_W = 1.72;
const BEZEL_H = 1.02;
const BEZEL_D = 0.06;

/** Pixel size of the dashboard root <div>, matched to SCREEN_W/SCREEN_H
 *  so `scale` cleanly maps DOM pixels to world units. */
const DASHBOARD_PX_W = 1600;
const DASHBOARD_PX_H = 900;

/** `1600 px * 0.001 = 1.6 world units` -> dashboard fills screen face. */
const HTML_SCALE = SCREEN_W / DASHBOARD_PX_W; // = 0.001

/* ------------------------------ component ---------------------------- */

export function Monitor() {
  const groupRef = useRef(/** @type {THREE.Group | null} */ (null));
  const screenMatRef = useRef(/** @type {THREE.MeshStandardMaterial | null} */ (null));

  const [hovered, setHovered] = useState(false);

  const currentView = useStore((s) => s.currentView);
  const activeProject = useStore((s) => s.activeProject);
  const setView = useStore((s) => s.setView);

  const inMonitorView = currentView === VIEWS.MONITOR;

  /* --- Hover / click only matter while we're zoomed out (global view).
   *     Once the user is already focused on the monitor, we let the
   *     dashboard own all interactions. */
  const interactive = !inMonitorView;

  const handlePointerOver = (e) => {
    if (!interactive) return;
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e) => {
    if (!interactive) return;
    e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = '';
  };

  const handleClick = (e) => {
    if (!interactive) return;
    e.stopPropagation();
    setView(VIEWS.MONITOR);
  };

  /* --- Subtle screen "alive" pulse + hover invitation.
   *     Lerps the emissive intensity each frame so the response is
   *     smooth even when hovered/active flip between frames. */
  useFrame((state, delta) => {
    const mat = screenMatRef.current;
    if (!mat) return;

    let target = activeProject ? 1.1 : 0.55;
    if (hovered && interactive) target += 0.35;
    if (inMonitorView) {
      target += 0.1 * Math.sin(state.clock.elapsedTime * 1.4);
    }

    // Frame-rate-independent damping to the target intensity.
    const dt = Math.min(delta, 0.1);
    const alpha = 1 - Math.exp(-8 * dt);
    mat.emissiveIntensity = THREE.MathUtils.lerp(
      mat.emissiveIntensity,
      target,
      alpha,
    );
  });

  return (
    <group ref={groupRef} position={[0, 1.2, 0]}>
      {/* ---- Bezel: rounded rectangular frame, owns the click handler.
       *     `RoundedBox` from drei keeps edges soft so the bezel reads
       *     as a real product enclosure, not a CAD primitive. */}
      <RoundedBox
        args={[BEZEL_W, BEZEL_H, BEZEL_D]}
        radius={0.025}
        smoothness={4}
        castShadow
        receiveShadow
        position={[0, 0, -BEZEL_D / 2]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshStandardMaterial
          color={hovered && interactive ? '#11161f' : '#0b0f17'}
          metalness={0.55}
          roughness={0.45}
        />
      </RoundedBox>

      {/* ---- Screen face: emissive plane, flush with bezel front. */}
      <mesh position={[0, 0, 0.001]}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
        <meshStandardMaterial
          ref={screenMatRef}
          color="#04080d"
          emissive="#7cf3ff"
          emissiveIntensity={0.55}
          roughness={0.18}
          metalness={0.0}
          // Slight transparency lets the underlying CSS3D layer pop.
          transparent
          opacity={0.92}
          // Cheap "screen door" effect on grazing angles.
          envMapIntensity={0.35}
        />
      </mesh>

      {/* ---- HTML portal: dashboard rendered as CSS3D, perspective-
       *      correct in the scene. Z slightly forward of the screen
       *      mesh to avoid any z-fighting. */}
      <Html
        transform
        // Distance scaling helps drei pick a reasonable DOM resolution
        // when the camera is close. Pairs nicely with HTML_SCALE.
        distanceFactor={1.15}
        position={[0, 0, 0.002]}
        scale={HTML_SCALE}
        // `none` while in global view -> clicks fall through to the
        // bezel mesh, triggering the zoom-in. Switches to `auto` once
        // we're focused on the monitor so dashboard buttons work.
        pointerEvents={inMonitorView ? 'auto' : 'none'}
        // Keep the wrapper out of the document flow / no extra padding.
        wrapperClass="monitor-html"
        // Render the screen content in front of any default Html layer.
        zIndexRange={[0, 0]}
      >
        <div
          // Explicit pixel size paired with HTML_SCALE = 1 / DASHBOARD_PX_W
          // gives us a deterministic mapping: 1 DOM px == HTML_SCALE units.
          style={{ width: DASHBOARD_PX_W, height: DASHBOARD_PX_H }}
        >
          <Dashboard />
        </div>
      </Html>

      {/* ---- Power LED below the bezel - tiny detail that sells the
       *      "real product" read at glance. */}
      <mesh position={[BEZEL_W / 2 - 0.06, -BEZEL_H / 2 + 0.025, 0.002]}>
        <circleGeometry args={[0.006, 16]} />
        <meshStandardMaterial
          color="#5ef0a0"
          emissive="#5ef0a0"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      {/* ---- Stand neck */}
      <mesh castShadow position={[0, -BEZEL_H / 2 - 0.12, -0.05]}>
        <cylinderGeometry args={[0.035, 0.06, 0.22, 24]} />
        <meshStandardMaterial color="#0b0f17" metalness={0.55} roughness={0.45} />
      </mesh>

      {/* ---- Stand base: low-poly trapezoidal disc; receives the
       *      desk spotlight nicely. */}
      <mesh
        castShadow
        receiveShadow
        position={[0, -BEZEL_H / 2 - 0.24, -0.05]}
      >
        <cylinderGeometry args={[0.22, 0.26, 0.025, 32]} />
        <meshStandardMaterial color="#0b0f17" metalness={0.55} roughness={0.45} />
      </mesh>
    </group>
  );
}

export default Monitor;
