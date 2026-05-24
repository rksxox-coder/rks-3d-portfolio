import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { useStore } from '@state/useStore';
import { usePerfBudget } from '@hooks/usePerfTier';
import { VIEWS } from '@utils/constants';

/**
 * @file ProjectParticles. The atmospheric particle field that surrounds
 * the workspace. ~2,400 GPU-rendered points, each driven by a tiny
 * CPU-side spring/velocity simulation so they:
 *
 *   1. Float gently around an anchor (rest position).
 *   2. React to the gestureData stream from the Zustand store with
 *      a swirl + attract force, like a soft magnetic field.
 *
 * Why a custom shader (and not <PointsMaterial>)
 * ----------------------------------------------
 * - Per-particle size + seed attributes for visual variety.
 * - Soft circular falloff in the fragment shader (no PNG sprite, no
 *   texture sampling, no asset to ship).
 * - Depth-based alpha so the field dissolves into the void instead of
 *   popping at the edge of the volume.
 * - Additive blending so dense clusters bloom organically through the
 *   ACES tone mapping pipeline already configured in Scene.jsx.
 *
 * Why velocity physics (and not direct displacement)
 * --------------------------------------------------
 * Velocity carries momentum across frames. When the gesture leaves a
 * region, particles don't snap back - they coast, decelerate, and
 * settle. This is what makes the field feel *alive* instead of
 * mechanical.
 *
 * Frame-rate independence
 * -----------------------
 * `delta` is clamped and used directly:
 *   - velocity decay     vel *= pow(VEL_DECAY_PER_SEC, dt)
 *   - integration        pos += vel * dt
 *   - spring/swirl       force * dt added to vel
 * Identical motion at 60 Hz / 120 Hz / after a tab-stall.
 *
 * Reading gestureData
 * -------------------
 * Subscribed imperatively into a ref so the 60-120 Hz gesture stream
 * never schedules a React render. The frame loop just reads the ref.
 */

/* -------------------------------- tuning ------------------------------- */

/** Total particle count. Cheap on a modern GPU; CPU sim stays under
 *  ~80k FLOPs per frame which is sub-millisecond on any real device. */
const DEFAULT_COUNT = 2400;

/** Cylindrical volume (radius x height) the field occupies, centered
 *  on the desk at world origin. */
const VOLUME_RADIUS = 3.5;
const VOLUME_Y_MIN = 0.25;
const VOLUME_Y_MAX = 3.0;

/** Spring constant pulling each particle toward its rest position.
 *  Higher = stiffer, more synchronized return after disturbance. */
const SPRING_K = 3.2;

/** Fraction of velocity retained after 1 second of free flight.
 *  0.05 = "settles in roughly a second". */
const VEL_DECAY_PER_SEC = 0.05;

/** Gesture influence sphere. Particles outside this radius are skipped
 *  entirely, keeping the per-frame cost predictable when the gesture
 *  bus is active. */
const INFLUENCE_RADIUS = 1.6;
const INFLUENCE_RADIUS_SQ = INFLUENCE_RADIUS * INFLUENCE_RADIUS;

/** Force magnitudes applied within the influence sphere. */
const ATTRACT_FORCE = 6.0;
const SWIRL_FORCE = 12.0;

/** Per-particle bob amplitude (world units) for the idle float. */
const FLOAT_AMP_XZ = 0.05;
const FLOAT_AMP_Y = 0.08;

/* ------------------------------- shaders ------------------------------- */

const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;

  uniform float uPixelRatio;
  uniform float uSize;

  varying float vSeed;
  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Perspective-correct point size (so particles don't grow huge as
    // the camera approaches them) + DPR-aware so points stay crisp on
    // hi-DPI displays. The 300.0 is a unit-scaling constant chosen so
    // aSize ~= 1.0 reads as a small dot at typical scene distances.
    float perspective = 300.0 / max(0.0001, -mvPosition.z);
    gl_PointSize = aSize * uSize * uPixelRatio * perspective;

    vSeed = aSeed;

    // Soft distance fade so the field dissolves into the dark
    // backdrop instead of clipping at the volume edge.
    float dist = -mvPosition.z;
    vAlpha = 1.0 - smoothstep(8.0, 18.0, dist);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;
  uniform float uOpacity;

  varying float vSeed;
  varying float vAlpha;

  void main() {
    // gl_PointCoord is [0,1] across the point sprite quad.
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);

    // Discard outside the inscribed disc -> circular sprite, no PNG.
    if (d > 0.5) discard;

    // Soft falloff with a tight bright core.
    float a = 1.0 - smoothstep(0.0, 0.5, d);
    a = pow(a, 1.8);

    // Per-particle hue jitter using the seed: 0..1 mixes core->edge.
    vec3 col = mix(uColorCore, uColorEdge, vSeed);

    gl_FragColor = vec4(col, a * uOpacity * vAlpha);
  }
`;

/* ------------------------------ component ----------------------------- */

/**
 * Particle count is sourced from the active perf tier unless the
 * caller explicitly overrides it. The tier is captured at mount via
 * `useState` so a runtime demotion doesn't reallocate the buffers
 * (the visible quality difference isn't worth the GC churn).
 *
 * @param {Object} [props]
 * @param {number} [props.count]   Optional override. Falls back to the
 *                                 perf budget on mount when omitted.
 */
export function ProjectParticles({ count } = {}) {
  const budgetCount = usePerfBudget().particleCount;
  // Latch the count at mount so later tier demotions don't trigger a
  // (very expensive) BufferGeometry rebuild.
  const [resolvedCount] = useState(
    () => count ?? budgetCount ?? DEFAULT_COUNT,
  );

  const pointsRef = useRef(/** @type {THREE.Points | null} */ (null));
  const positionAttrRef = useRef(/** @type {THREE.BufferAttribute | null} */ (null));

  /* --- One-time allocation of every Float32Array we'll mutate.
   *     Allocating inside useFrame (or even per render) would defeat
   *     the whole point of a pooled GPU-driven particle system. */
  const buffers = useMemo(() => {
    const positions = new Float32Array(resolvedCount * 3);
    const restPositions = new Float32Array(resolvedCount * 3);
    const velocities = new Float32Array(resolvedCount * 3);
    const sizes = new Float32Array(resolvedCount);
    const seeds = new Float32Array(resolvedCount);
    const phases = new Float32Array(resolvedCount);

    for (let i = 0; i < resolvedCount; i++) {
      // Cylindrical sampling biased toward the center -> looks like a
      // dense core fading outward, much nicer than uniform-in-box.
      const radius = Math.pow(Math.random(), 1.4) * VOLUME_RADIUS;
      const theta = Math.random() * Math.PI * 2;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;
      const y =
        VOLUME_Y_MIN + Math.random() * (VOLUME_Y_MAX - VOLUME_Y_MIN);

      const i3 = i * 3;
      restPositions[i3 + 0] = x;
      restPositions[i3 + 1] = y;
      restPositions[i3 + 2] = z;

      // Live position starts at rest; float offset will be added in
      // the first frame.
      positions[i3 + 0] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      // Velocities start at zero. The first frame's spring force will
      // wake them up gently.
      velocities[i3 + 0] = 0;
      velocities[i3 + 1] = 0;
      velocities[i3 + 2] = 0;

      // Visual variety: small dots + occasional larger embers.
      const isEmber = Math.random() < 0.08;
      sizes[i] = isEmber ? 1.6 + Math.random() * 0.8 : 0.5 + Math.random() * 0.6;

      seeds[i] = Math.random();
      phases[i] = Math.random() * Math.PI * 2;
    }

    return { positions, restPositions, velocities, sizes, seeds, phases };
  }, [resolvedCount]);

  /* --- Material uniforms. Stable references so we don't re-upload. */
  const dpr = useThree((state) => state.gl.getPixelRatio());
  const uniforms = useMemo(
    () => ({
      uColorCore: { value: new THREE.Color('#cfe7ff') },
      uColorEdge: { value: new THREE.Color('#7cf3ff') },
      uOpacity: { value: 0.85 },
      uPixelRatio: { value: dpr },
      uSize: { value: 1.0 },
    }),
    // dpr only changes if the user zooms; recompute then.
    [dpr],
  );

  /* --- Imperative gesture subscription. The store updates 60-120Hz
   *     when the user moves; piping that through React would re-render
   *     this whole component every move. Instead, we mirror the latest
   *     value into a ref and read it inside useFrame. */
  const gestureRef = useRef(useStore.getState().gestureData);
  const viewRef = useRef(useStore.getState().currentView);

  useEffect(() => {
    const unsubGesture = useStore.subscribe(
      (state) => state.gestureData,
      (g) => {
        gestureRef.current = g;
      },
    );
    const unsubView = useStore.subscribe(
      (state) => state.currentView,
      (v) => {
        viewRef.current = v;
      },
    );
    return () => {
      unsubGesture();
      unsubView();
    };
  }, []);

  /* --- The frame loop. The hot path. Keep it allocation-free. */
  useFrame((state, delta) => {
    const positionAttr = positionAttrRef.current;
    if (!positionAttr) return;

    // Clamp delta so a tab stall doesn't explode the integrator.
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    const positions = buffers.positions;
    const rest = buffers.restPositions;
    const vels = buffers.velocities;
    const phases = buffers.phases;

    // --- Resolve gesture-derived attractor in world space.
    //     gesture.{x, y} are normalized in [-1, 1] (see gestureSlice).
    //     We deliberately ignore the gesture while the camera is in the
    //     monitor view: there the user is interacting with the dashboard
    //     and the field is mostly out of frame anyway.
    const gesture = gestureRef.current;
    const inGlobalView = viewRef.current === VIEWS.GLOBAL;
    const gestureActive = gesture.active && inGlobalView;

    // Map gesture NDC -> a point inside the particle volume. The y
    // axis bias matches our volume's [Y_MIN, Y_MAX] range.
    const ax = gesture.x * VOLUME_RADIUS;
    const ay =
      VOLUME_Y_MIN +
      ((gesture.y + 1) * 0.5) * (VOLUME_Y_MAX - VOLUME_Y_MIN);
    const az = 0;

    // Frame-rate-independent velocity decay coefficient.
    // After dt seconds, vel becomes vel * pow(VEL_DECAY_PER_SEC, dt).
    const velDecay = Math.pow(VEL_DECAY_PER_SEC, dt);

    // Pre-multipliers used inside the loop.
    const springDt = SPRING_K * dt;
    const attractDt = ATTRACT_FORCE * dt;
    const swirlDt = SWIRL_FORCE * dt;

    for (let i = 0; i < resolvedCount; i++) {
      const i3 = i * 3;

      // --- Animated rest target: rest position + sine/cosine bob.
      //     Different multipliers per axis + a per-particle phase
      //     prevent the entire field from breathing in unison.
      const ph = phases[i];
      const targetX = rest[i3 + 0] + Math.sin(t * 0.6 + ph) * FLOAT_AMP_XZ;
      const targetY =
        rest[i3 + 1] + Math.cos(t * 0.4 + ph * 1.3) * FLOAT_AMP_Y;
      const targetZ =
        rest[i3 + 2] + Math.sin(t * 0.5 + ph * 0.7) * FLOAT_AMP_XZ;

      // --- Spring force toward animated target.
      let fx = (targetX - positions[i3 + 0]) * springDt;
      let fy = (targetY - positions[i3 + 1]) * springDt;
      let fz = (targetZ - positions[i3 + 2]) * springDt;

      // --- Gesture force, only for particles within the influence
      //     sphere. We branch early on the squared distance - sqrt is
      //     only paid when we actually apply force.
      if (gestureActive) {
        const dx = positions[i3 + 0] - ax;
        const dy = positions[i3 + 1] - ay;
        const dz = positions[i3 + 2] - az;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq < INFLUENCE_RADIUS_SQ) {
          const dist = Math.sqrt(distSq) || 0.0001;
          // Linear falloff in [0, 1] - peaks at the attractor center.
          const falloff = 1 - dist / INFLUENCE_RADIUS;

          // Gentle radial attract: a fraction of the swirl so particles
          // get drawn in slightly while they orbit.
          fx -= (dx / dist) * attractDt * falloff;
          fy -= (dy / dist) * attractDt * falloff;
          fz -= (dz / dist) * attractDt * falloff;

          // Swirl: tangent perpendicular to the radial vector in the
          // XZ plane (around the desk's vertical axis). This produces
          // the orbital "vortex" feel.
          fx += -dz * swirlDt * falloff;
          fz += dx * swirlDt * falloff;
        }
      }

      // --- Integrate: vel += force, then pos += vel * dt.
      //     Force was already pre-multiplied by dt, so it's accumulated
      //     directly into velocity.
      vels[i3 + 0] = (vels[i3 + 0] + fx) * velDecay;
      vels[i3 + 1] = (vels[i3 + 1] + fy) * velDecay;
      vels[i3 + 2] = (vels[i3 + 2] + fz) * velDecay;

      positions[i3 + 0] += vels[i3 + 0] * dt;
      positions[i3 + 1] += vels[i3 + 1] * dt;
      positions[i3 + 2] += vels[i3 + 2] * dt;
    }

    positionAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          ref={positionAttrRef}
          attach="attributes-position"
          args={[buffers.positions, 3]}
          usage={THREE.DynamicDrawUsage}
        />
        <bufferAttribute
          attach="attributes-aSize"
          args={[buffers.sizes, 1]}
          usage={THREE.StaticDrawUsage}
        />
        <bufferAttribute
          attach="attributes-aSeed"
          args={[buffers.seeds, 1]}
          usage={THREE.StaticDrawUsage}
        />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

export default ProjectParticles;
