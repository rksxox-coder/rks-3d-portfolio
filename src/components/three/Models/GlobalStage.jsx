import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Placeholder global-view content: a slow-rotating ring of accent
 * objects that orbits the (future) desk model. The actual ground is
 * owned by <Floor /> so this group only contains things that should
 * cast shadows.
 */
export function GlobalStage() {
  const accentsRef = useRef(/** @type {THREE.Group | null} */ (null));

  useFrame((state, delta) => {
    if (!accentsRef.current) return;
    // Time-based rotation rather than `t * 0.08` so pausing the clock
    // (e.g. when the tab is hidden) doesn't cause a jump on resume.
    accentsRef.current.rotation.y += delta * 0.08;
  });

  return (
    <group ref={accentsRef}>
      {Array.from({ length: 6 }).map((_, i) => {
        const angle = (i / 6) * Math.PI * 2;
        const r = 2.6;
        return (
          <mesh
            key={i}
            castShadow
            position={[Math.cos(angle) * r, 0.6 + (i % 2) * 0.2, Math.sin(angle) * r]}
          >
            <icosahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial
              color="#7cf3ff"
              emissive="#7cf3ff"
              emissiveIntensity={0.4}
              roughness={0.3}
              metalness={0.6}
            />
          </mesh>
        );
      })}
    </group>
  );
}
