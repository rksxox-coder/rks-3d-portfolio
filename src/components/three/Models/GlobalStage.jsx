import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Placeholder global stage: a ground plane + a few floating accent
 * objects so we have something visible while the real desk/room model
 * is in production.
 */
export function GlobalStage() {
  const accentsRef = useRef(/** @type {THREE.Group | null} */ (null));

  useFrame((state) => {
    if (!accentsRef.current) return;
    const t = state.clock.elapsedTime;
    accentsRef.current.rotation.y = t * 0.08;
  });

  return (
    <group>
      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
        <circleGeometry args={[8, 64]} />
        <meshStandardMaterial color="#0a0f17" roughness={0.9} metalness={0.1} />
      </mesh>

      {/* Floating accents */}
      <group ref={accentsRef}>
        {Array.from({ length: 6 }).map((_, i) => {
          const angle = (i / 6) * Math.PI * 2;
          const r = 2.6;
          return (
            <mesh
              key={i}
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
    </group>
  );
}
