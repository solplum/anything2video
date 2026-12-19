import {useMemo} from 'react';
import {Vector2, type Vector3Tuple} from 'three';
import {MACHINED} from '../palette';
import {TUNABLES} from '../tunables';

export function RubyJewelChaton({
  radius = 0.075,
  position = [0, 0, 0],
  glow = 0.2,
}: {
  radius?: number;
  position?: Vector3Tuple;
  glow?: number;
}) {
  const {seat, stone} = useMemo(() => {
    const at = (r: number, y: number) => new Vector2(r * radius, y);
    return {
      seat: [
        at(0, -0.024), at(1.56, -0.024), at(1.48, 0.004), at(1.39, 0.008),
        at(1.15, 0.008), at(1.09, 0.002), at(1.09, -0.014), at(0, -0.014),
      ],
      stone: [
        at(0.36, -0.014), at(0.89, -0.014), at(1.08, 0.002), at(1.08, 0.012),
        at(0.78, 0.03), at(0.44, 0.03), at(0.36, 0.023), at(0.36, -0.014),
      ],
    };
  }, [radius]);
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[seat, 48]} />
        <meshStandardMaterial {...TUNABLES.gold} flatShading />
      </mesh>
      <mesh receiveShadow>
        <latheGeometry args={[stone, 16]} />
        <meshPhysicalMaterial {...TUNABLES.ruby} flatShading emissive="#54061a"
          emissiveIntensity={0.08 + glow * 0.22} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.012, 0]}>
        <cylinderGeometry args={[radius * 0.34, radius * 0.34, 0.052, 32]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
    </group>
  );
}
