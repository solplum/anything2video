import {useSurface} from '../materials/Surfaces';
import {TUNABLES} from '../tunables';

const {bench} = TUNABLES;
const rise = bench.dialY - bench.y;

export function InspectionBench() {
  const dial = useSurface('dial');
  const brushed = useSurface('brushed');
  return (
    <group>
      <mesh receiveShadow position={[0, bench.y - bench.thickness / 2, 0]}>
        <boxGeometry args={[bench.size, bench.thickness, bench.size]} />
        <meshStandardMaterial color={bench.color} metalness={0.54} roughness={bench.roughness}
          bumpMap={brushed} bumpScale={0.002} roughnessMap={brushed} />
      </mesh>
      <mesh receiveShadow position={[0, bench.y + rise / 2, 0]}>
        <cylinderGeometry args={[bench.radius, bench.radius + 0.05, rise, 160, 1, true]} />
        <meshStandardMaterial color="#354453" metalness={0.75} roughness={0.32} />
      </mesh>
      <mesh receiveShadow position={[0, bench.dialY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[bench.radius, 160]} />
        <meshStandardMaterial color="#49637a" map={dial} bumpMap={dial} bumpScale={-0.004}
          metalness={0.52} roughnessMap={brushed} roughness={bench.roughness} envMapIntensity={0.57} />
      </mesh>
    </group>
  );
}
