import { ContactShadows, Grid } from '@react-three/drei';

import { usePerfBudget } from '@hooks/usePerfTier';

/**
 * @file Floor. Three layers stacked at y = 0:
 *
 *   1. A dark physically-based plane that *receives* shadows from the
 *      directional light. This is what visually grounds objects.
 *   2. drei <ContactShadows> - cheap soft AO-style darkening directly
 *      under each object. Compensates for the relatively hard edges
 *      of map-projected shadows from the directional light. Toggled
 *      off at the lowest perf tier.
 *   3. drei <Grid> - subtle engineering blueprint look that ties into
 *      the HUD aesthetic. Fades out with distance so it never reads
 *      as a hard horizon line.
 *
 * Each layer is offset by a fraction of a unit in y to avoid z-fighting.
 */

/** World-space y of the actual floor surface. */
const FLOOR_Y = 0;

export function Floor() {
  const { contactShadows } = usePerfBudget();

  return (
    <group>
      {/* 1. The shadow receiver. Slightly desaturated so the cyan
            spotlight tint reads cleanly off it. */}
      <mesh
        receiveShadow
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, FLOOR_Y, 0]}
      >
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial
          color="#070a10"
          roughness={0.92}
          metalness={0.05}
          envMapIntensity={0.25}
        />
      </mesh>

      {/* 2. Soft contact shadows under whatever is in the scene.
            `frames={1}` bakes once at mount - perfect for our static
            stage. Off entirely on the lowest tier where the cost
            outweighs the visual gain on small / low-res viewports. */}
      {contactShadows ? (
        <ContactShadows
          position={[0, FLOOR_Y + 0.001, 0]}
          scale={14}
          resolution={1024}
          far={4}
          blur={2.4}
          opacity={0.55}
          color="#000000"
          frames={1}
        />
      ) : null}

      {/* 3. Subtle blueprint grid. `fadeDistance` keeps it from reading
            as a hard horizon line; the cell colors match the HUD accent. */}
      <Grid
        position={[0, FLOOR_Y + 0.002, 0]}
        args={[40, 40]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#1a2530"
        sectionSize={2.5}
        sectionThickness={1.0}
        sectionColor="#7cf3ff"
        fadeDistance={18}
        fadeStrength={1.2}
        infiniteGrid={false}
        followCamera={false}
      />
    </group>
  );
}
