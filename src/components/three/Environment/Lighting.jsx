import { Environment } from '@react-three/drei';

/**
 * Baseline lighting + IBL. Kept tiny and replaceable: the moment a
 * real desk/room model lands we can swap `Environment` for a baked
 * lightmap and remove the directional rim.
 */
export function Lighting() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[5, 6, 4]}
        intensity={1.1}
        color="#cfe7ff"
        castShadow={false}
      />
      {/* Cool back-rim to separate models from the dark backdrop */}
      <directionalLight position={[-3, 2, -4]} intensity={0.4} color="#7cf3ff" />
      <Environment preset="city" />
    </>
  );
}
