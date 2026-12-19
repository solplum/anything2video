import {useEffect, useMemo} from 'react';
import {Shape, SphereGeometry, type Vector3Tuple} from 'three';
import {extrusion, sculptCrown} from './geometry';
import {ContactShade} from './lighting';
import {useStudioMaterials} from './materials';
import {DIORAMA} from './palette';
import {FinishedSlab} from './plinth';

const WHEEL_RADIUS = 0.09;
const SIDES = [-1, 1];
const FOLIAGE: {position: Vector3Tuple; scale: Vector3Tuple; color: string}[] = [
  {position: [0.018, 0.68, -0.025], scale: [0.19, 0.226, 0.172], color: '#8db171'},
  {position: [-0.136, 0.55, 0.012], scale: [0.174, 0.188, 0.149], color: '#659773'},
  {position: [0.148, 0.527, 0.048], scale: [0.16, 0.173, 0.149], color: '#759e65'},
  {position: [0.012, 0.554, 0.155], scale: [0.143, 0.172, 0.133], color: '#83a976'},
  {position: [-0.061, 0.506, -0.13], scale: [0.154, 0.178, 0.143], color: '#517e62'},
  {position: [0.129, 0.605, -0.114], scale: [0.136, 0.166, 0.134], color: DIORAMA.sage},
];

function Crown({seed, color, position, scale}: typeof FOLIAGE[number] & {seed: number}) {
  const material = useStudioMaterials().get('clay', color);
  const geometry = useMemo(() => {
    const sphere = new SphereGeometry(1, 28, 20);
    sculptCrown(sphere, seed);
    return sphere;
  }, [seed]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh castShadow receiveShadow {...{geometry, position, scale, material}} />;
}

export function ModelTree({seed, sway}: {seed: number; sway: number}) {
  const materials = useStudioMaterials();
  const bark = materials.get('wood', '#80513a');
  return <>
    <ContactShade width={0.16} depth={0.16} radius={0.08} feather={0.24} strength={0.55} />
    <group rotation={[0, 0, sway]}>
      <mesh castShadow receiveShadow position={[0, 0.24, 0]} material={bark}>
        <cylinderGeometry args={[0.036, 0.067, 0.48, 14]} />
      </mesh>
      {[0, 2.2, 4.4].map((yaw) => <group key={yaw} rotation={[0, yaw, 0]}>
        <mesh castShadow receiveShadow position={[0.07, 0.345, 0]} rotation={[0, 0, -0.66]} material={bark}>
          <cylinderGeometry args={[0.016, 0.034, 0.238, 9]} />
        </mesh>
      </group>)}
      {FOLIAGE.map((cluster, i) => <Crown key={i} seed={seed + i * 13} {...cluster} />)}
    </group>
    {Array.from({length: 9}, (_, i) => <group key={i} rotation={[0, i * 2.4, 0]}>
      <mesh castShadow receiveShadow position={[0.088, 0.034, 0]} rotation={[0, 0, -0.56 - (i % 3) * 0.2]}
        material={materials.get('clay', i % 2 ? '#8eac58' : '#577b47')}>
        <coneGeometry args={[0.028, 0.09 + (i % 4) * 0.017, 5]} />
      </mesh>
    </group>)}
  </>;
}

function Wheel({side, z, angle}: {side: number; z: number; angle: number}) {
  const materials = useStudioMaterials();
  return <group position={[side * 0.202, WHEEL_RADIUS, z]} rotation={[angle, 0, 0]}>
    <mesh castShadow receiveShadow rotation={[0, 0, Math.PI / 2]} material={materials.get('rubber')}>
      <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, 0.056, 28]} />
    </mesh>
    <mesh position={[side * 0.029, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.get('trim')}>
      <cylinderGeometry args={[0.055, 0.055, 0.009, 24]} />
    </mesh>
    <mesh position={[side * 0.035, 0, 0]} material={materials.get('iron')}>
      <boxGeometry args={[0.006, 0.018, 0.084]} />
    </mesh>
    <mesh position={[side * 0.039, 0, 0]} material={materials.get('brass')}>
      <sphereGeometry args={[0.023, 12, 8]} />
    </mesh>
  </group>;
}

// The local X axis of the cabin profile points toward the back of the car.
const CABIN = new Shape();
CABIN.moveTo(-0.17, 0.257);
CABIN.lineTo(-0.067, 0.394);
CABIN.lineTo(0.174, 0.394);
CABIN.lineTo(0.24, 0.257);
CABIN.closePath();
const CABIN_OPTIONS = extrusion(0.337, 0.008);

export function ModelCar({bob, travelledDistance}: {bob: number; travelledDistance: number}) {
  const materials = useStudioMaterials();
  const angle = travelledDistance / WHEEL_RADIUS;
  return <>
    <ContactShade width={0.4} depth={0.739} radius={0.097} feather={0.126} strength={0.58} />
    {SIDES.flatMap((side) => [-0.235, 0.235].map((z) =>
      <Wheel key={side + z} side={side} z={z} angle={angle} />))}
    <group position={[0, bob, 0]}>
      <FinishedSlab size={[0.42, 0.18, 0.82]} position={[0, 0.18, 0]} finish="paint" bevel={0.055} />
      <mesh position={[-0.1605, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow material={materials.get('glass')}>
        <extrudeGeometry args={[CABIN, CABIN_OPTIONS]} />
      </mesh>
      <FinishedSlab size={[0.349, 0.036, 0.265]} position={[0, 0.399, -0.054]} finish="trim" bevel={0.012} />
      {SIDES.map((side) => <group key={side}>
        <FinishedSlab size={[0.414, 0.04, 0.047]} position={[0, 0.121, side * 0.401]} finish="trim" bevel={0.012} />
        <FinishedSlab size={[0.078, 0.048, 0.022]} position={[side * 0.13, 0.198, 0.407]} finish="opal" />
        <FinishedSlab size={[0.068, 0.042, 0.021]} position={[side * 0.137, 0.192, -0.407]} finish="tail" />
        <FinishedSlab size={[0.063, 0.035, 0.045]} position={[side * 0.202, 0.293, 0.11]} finish="paint" />
        <group position={[side * 0.168, 0.33, 0]}>
          <mesh castShadow position={[0, 0, -0.057]} material={materials.get('paint')}>
            <boxGeometry args={[0.016, 0.13, 0.023]} />
          </mesh>
          <mesh position={[0, 0, 0.116]} rotation={[-0.645, 0, 0]} material={materials.get('trim')}>
            <boxGeometry args={[0.018, 0.164, 0.018]} />
          </mesh>
          <mesh position={[0, 0, -0.205]} rotation={[0.45, 0, 0]} material={materials.get('trim')}>
            <boxGeometry args={[0.018, 0.146, 0.018]} />
          </mesh>
        </group>
      </group>)}
    </group>
  </>;
}

export function MiniatureLamp({position}: {position: Vector3Tuple}) {
  const materials = useStudioMaterials();
  const iron = materials.get('iron');
  const brass = materials.get('brass');
  return <group position={position}>
    <ContactShade width={0.16} depth={0.16} radius={0.08} strength={0.48} feather={0.1} />
    <mesh castShadow receiveShadow position={[0, 0.025, 0]} material={iron}>
      <cylinderGeometry args={[0.077, 0.091, 0.05, 20]} />
    </mesh>
    <mesh castShadow receiveShadow position={[0, 0.084, 0]} material={iron}>
      <cylinderGeometry args={[0.044, 0.066, 0.078, 16]} />
    </mesh>
    <mesh castShadow receiveShadow position={[0, 0.362, 0]} material={iron}>
      <cylinderGeometry args={[0.022, 0.036, 0.503, 16]} />
    </mesh>
    {[0.123, 0.572].map((y) => <mesh key={y} position={[0, y, 0]} material={brass}>
      <cylinderGeometry args={[0.046, 0.046, 0.026, 16]} />
    </mesh>)}
    <mesh castShadow position={[0, 0.61, 0]} material={iron}>
      <cylinderGeometry args={[0.086, 0.04, 0.04, 8]} />
    </mesh>
    <mesh position={[0, 0.689, 0]} material={materials.get('opal')}>
      <cylinderGeometry args={[0.073, 0.06, 0.14, 12]} />
    </mesh>
    {SIDES.flatMap((x) => SIDES.map((z) =>
      <mesh key={x + 2 * z} position={[x * 0.052, 0.693, z * 0.052]} material={iron} castShadow>
        <boxGeometry args={[0.012, 0.143, 0.012]} />
      </mesh>))}
    <mesh castShadow receiveShadow position={[0, 0.78, 0]} material={iron}>
      <cylinderGeometry args={[0.032, 0.114, 0.061, 8]} />
    </mesh>
    <mesh position={[0, 0.819, 0]} material={brass}>
      <sphereGeometry args={[0.021, 12, 8]} />
    </mesh>
  </group>;
}
