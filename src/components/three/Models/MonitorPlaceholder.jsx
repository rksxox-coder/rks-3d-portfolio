import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { useStore } from '@state/useStore';
import { VIEWS } from '@utils/constants';

/**
 * Placeholder for the monitor model that will eventually display the
 * `activeProject` media. Bezel + stand cast shadows; the screen face
 * itself is emissive so it reads as "lit from within" and doesn't
 * fight the directional light.
 */
export function MonitorPlaceholder() {
  const screenRef = useRef(/** @type {THREE.MeshStandardMaterial | null} */ (null));
  const activeProject = useStore((s) => s.activeProject);
  const currentView = useStore((s) => s.currentView);

  // Subtle pulse when zoomed-in, brighter when a project is selected.
  useFrame((state) => {
    if (!screenRef.current) return;
    const t = state.clock.elapsedTime;
    const base = activeProject ? 1.2 : 0.6;
    const pulse =
      currentView === VIEWS.MONITOR ? 0.15 * Math.sin(t * 1.4) : 0.0;
    screenRef.current.emissiveIntensity = base + pulse;
  });

  return (
    <group position={[0, 1.2, 0]}>
      {/* Bezel - opaque, casts shadow. */}
      <mesh castShadow position={[0, 0, -0.02]}>
        <boxGeometry args={[1.6, 1.0, 0.05]} />
        <meshStandardMaterial color="#0b0f17" metalness={0.4} roughness={0.6} />
      </mesh>

      {/* Screen face - emissive; no shadow casting (it would self-shadow). */}
      <mesh>
        <planeGeometry args={[1.5, 0.9]} />
        <meshStandardMaterial
          ref={screenRef}
          color="#06121a"
          emissive="#7cf3ff"
          emissiveIntensity={0.6}
          roughness={0.25}
          metalness={0.1}
        />
      </mesh>

      {/* Stand neck */}
      <mesh castShadow position={[0, -0.6, 0]}>
        <cylinderGeometry args={[0.15, 0.2, 0.2, 24]} />
        <meshStandardMaterial color="#0b0f17" metalness={0.4} roughness={0.6} />
      </mesh>

      {/* Stand base */}
      <mesh castShadow receiveShadow position={[0, -0.72, 0]}>
        <boxGeometry args={[0.6, 0.04, 0.4]} />
        <meshStandardMaterial color="#0b0f17" metalness={0.4} roughness={0.6} />
      </mesh>
    </group>
  );
}
