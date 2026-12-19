import {useMemo} from 'react';
import {BackSide, Path, Shape} from 'three';
import {Finish, useSurface} from '../materials/Surfaces';
import {MACHINED} from '../palette';
import {TUNABLES} from '../tunables';

const tau = Math.PI * 2;
const horizontal = [-Math.PI / 2, 0, 0] as const;

export function ContactAoDisc({radius, y = -0.06}: {radius: number; y?: number}) {
  const tex = useSurface('ao');
  return (
    <mesh position={[0, y, 0]} rotation={horizontal}>
      <circleGeometry args={[radius, 64]} />
      <meshBasicMaterial map={tex} color="#03070e" transparent depthWrite={false} />
    </mesh>
  );
}

// Two circular segments leave a real open slot above a dark steel floor.
function SlottedScrew({radius, depth, angle}: {radius: number; depth: number; angle: number}) {
  const {head, options} = useMemo(() => {
    const head = new Shape();
    head.absarc(0, 0, radius * 0.67, 0.16, Math.PI - 0.16, false);
    head.closePath();
    const bevel = Math.min(radius * 0.04, depth * 0.08);
    const options = {depth: depth * 0.45, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2};
    return {head, options};
  }, [radius, depth]);
  return (
    <group rotation={[0, angle, 0]}>
      <mesh receiveShadow position={[0, -depth / 2, 0]}>
        <cylinderGeometry args={[radius, radius * 0.76, depth, 40, 1, true]} />
        <meshStandardMaterial {...MACHINED.steel} side={BackSide} roughness={0.22} />
      </mesh>
      <mesh receiveShadow position={[0, -depth * 0.8, 0]}>
        <cylinderGeometry args={[radius * 0.86, radius * 0.76, depth * 0.4, 40]} />
        <meshStandardMaterial color="#0b1524" metalness={0.65} roughness={0.38} />
      </mesh>
      {[0, Math.PI].map((a) => (
        <mesh key={a} castShadow receiveShadow position={[0, -depth * 0.6, 0]} rotation={[-Math.PI / 2, 0, a]}>
          <extrudeGeometry args={[head, options]} />
          <meshStandardMaterial {...TUNABLES.blue} />
        </mesh>
      ))}
    </group>
  );
}

export function HorologicalMainplate({radius = 2.74, height = 0.24}: {radius?: number; height?: number}) {
  const top = height / 2;
  const bevel = Math.min(0.036, height * 0.18, radius * 0.03);
  const seat = radius * 0.045;
  const {face, centers} = useMemo(() => {
    const face = new Shape();
    face.absarc(0, 0, radius, 0, tau, false);
    // Three flush seats between the existing fasteners on the free side of the train.
    const centers = [0.59, 1.38, 2.16].map((a) => {
      const x = radius * 0.845 * Math.cos(a);
      const z = radius * 0.845 * Math.sin(a);
      const hole = new Path();
      hole.absarc(x, -z, seat, 0, tau, true);
      face.holes.push(hole);
      return {x, z, a};
    });
    return {face, centers};
  }, [radius, seat]);
  return (
    <group position={[0, -0.34, 0]}>
      <mesh castShadow receiveShadow position={[0, top, 0]} rotation={horizontal}>
        <shapeGeometry args={[face, 80]} />
        <Finish metal="mainplate" cut="perlage" />
      </mesh>
      {centers.map(({x, z, a}) => (
        <group key={a} position={[x, top, z]}>
          <SlottedScrew radius={seat} depth={Math.min(height * 0.4, seat * 0.53)} angle={a * 3} />
        </group>
      ))}
      <mesh castShadow receiveShadow position={[0, top - bevel / 2, 0]}>
        <cylinderGeometry args={[radius, radius + bevel, bevel, 160, 1, true]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius + bevel, radius + 0.1, height - 2 * bevel, 160, 1, true]} />
        <Finish metal="aluminum" />
      </mesh>
      <mesh castShadow receiveShadow position={[0, -top + bevel / 2, 0]}>
        <cylinderGeometry args={[radius + 0.1, radius + 0.1 - bevel, bevel, 160]} />
        <meshStandardMaterial {...MACHINED.aluminum} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, top + 0.004, 0]} rotation={horizontal}>
        <torusGeometry args={[radius - 0.06, 0.022, 10, 160]} />
        <meshStandardMaterial {...MACHINED.steel} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, -top + 0.01, 0]} rotation={horizontal}>
        <torusGeometry args={[radius + 0.09, 0.018, 8, 160]} />
        <meshStandardMaterial {...MACHINED.aluminum} />
      </mesh>
    </group>
  );
}
