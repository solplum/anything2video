import {Path, Shape} from 'three';
import {extrusion, localUV} from './geometry';
import {ContactShade} from './lighting';
import {useStudioMaterials} from './materials';
import {DIORAMA} from './palette';
import {ClaySlab, FinishedSlab} from './plinth';

const HOUSE = {halfWidth: 0.575, halfDepth: 0.44, eave: 0.85, ridge: 1.425, windowY: 0.565};
const WINDOWS = [-0.32, 0.32];
const ROOF = {run: 0.66, depth: 1.04, courses: 7, colors: ['#445467', '#4d5e70', '#47586a']};
const WALL_OPTIONS = extrusion(2 * HOUSE.halfDepth, 0.006);

function gableProfile() {
  const {halfWidth: x, ridge, eave, windowY} = HOUSE;
  const shape = new Shape();
  shape.moveTo(-x, 0.06);
  shape.lineTo(x, 0.06);
  shape.lineTo(x, eave);
  shape.lineTo(0, ridge);
  shape.lineTo(-x, eave);
  shape.closePath();
  for (const cx of WINDOWS) {
    const hole = new Path();
    hole.moveTo(cx - 0.112, windowY - 0.132);
    hole.lineTo(cx - 0.112, windowY + 0.132);
    hole.lineTo(cx + 0.112, windowY + 0.132);
    hole.lineTo(cx + 0.112, windowY - 0.132);
    hole.closePath();
    shape.holes.push(hole);
  }
  return shape;
}
const GABLE = gableProfile();

function Window({x}: {x: number}) {
  const materials = useStudioMaterials();
  const trim = materials.get('trim');
  return <group position={[x, HOUSE.windowY, 0]}>
    <mesh receiveShadow position={[0, 0, -0.044]} material={materials.get('glass')}>
      <boxGeometry args={[0.222, 0.262, 0.018]} />
    </mesh>
    {[-1, 1].map((sign) => <group key={sign}>
      <mesh castShadow receiveShadow position={[sign * 0.115, 0, 0.004]} material={trim}>
        <boxGeometry args={[0.027, 0.29, 0.038]} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, sign * 0.133, 0.004]} material={trim}>
        <boxGeometry args={[0.206, 0.027, 0.038]} />
      </mesh>
    </group>)}
    <mesh receiveShadow position={[0, 0, -0.018]} material={trim}>
      <boxGeometry args={[0.014, 0.26, 0.024]} />
    </mesh>
    <mesh receiveShadow position={[0, 0.018, -0.018]} material={trim}>
      <boxGeometry args={[0.21, 0.014, 0.024]} />
    </mesh>
    <FinishedSlab size={[0.303, 0.032, 0.095]} position={[0, -0.156, 0.021]} finish="trim" bevel={0.008} />
  </group>;
}

function FrontDoor() {
  const materials = useStudioMaterials();
  return <group position={[0, 0.278, HOUSE.halfDepth]}>
    <FinishedSlab size={[0.293, 0.46, 0.042]} finish="trim" bevel={0.012} />
    <ClaySlab size={[0.244, 0.424, 0.026]} position={[0, -0.013, 0.028]} color={DIORAMA.darkWood} surface="wood" />
    {[-2, -1, 0, 1, 2].map((i) => <group key={i} rotation={[0, 0, Math.PI / 2]}>
      <ClaySlab size={[0.405, 0.042, 0.014]} position={[-0.014, i * 0.046, 0.043]}
        surface="wood" color={i % 2 === 0 ? '#885439' : '#975e3c'} bevel={0.004} />
    </group>)}
    <mesh castShadow position={[0.078, -0.02, 0.058]} material={materials.get('brass')}>
      <sphereGeometry args={[0.021, 14, 10]} />
    </mesh>
    <ClaySlab size={[0.345, 0.063, 0.133]} position={[0, -0.246, 0.059]} color={DIORAMA.mortar} surface="plaster" />
  </group>;
}

function Roof() {
  const materials = useStudioMaterials();
  const {run, depth, courses, colors} = ROOF;
  const length = run * Math.SQRT2;
  const step = length / courses;
  return <>
    {[-1, 1].map((side) => <group key={side} rotation={[0, side < 0 ? Math.PI : 0, 0]}>
      <group position={[run / 2, HOUSE.ridge - run / 2, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <ClaySlab size={[length, 0.053, depth]} color={DIORAMA.slate} bevel={0.009} />
        {[-1, 1].map((end) => <mesh key={end} position={[0, -0.011, end * depth / 2]} castShadow
          receiveShadow material={materials.get('trim')}>
          <boxGeometry args={[length, 0.058, 0.028]} />
        </mesh>)}
        {Array.from({length: courses}, (_, i) =>
          <group key={i} position={[(i + 0.5) * step - length / 2, 0.037, 0]} rotation={[0, 0, 0.083]}>
            <ClaySlab size={[step + 0.01, 0.021, depth + 0.042]} color={colors[i % colors.length]} bevel={0.005} />
          </group>)}
      </group>
    </group>)}
    <ClaySlab size={[0.114, 0.075, 1.095]} position={[0, HOUSE.ridge + 0.043, 0]}
      color="#384858" bevel={0.024} />
    <group position={[0.28, 1.29, -0.16]}>
      <ClaySlab size={[0.19, 0.45, 0.21]} color={DIORAMA.mortar} surface="plaster" bevel={0.018} />
      <ClaySlab size={[0.235, 0.058, 0.255]} position={[0, 0.23, 0]} color="#a15b42" bevel={0.012} />
      <FinishedSlab size={[0.13, 0.01, 0.15]} position={[0, 0.258, 0]} finish="iron" bevel={0.003} />
    </group>
  </>;
}

export function PlasterHouse({color = DIORAMA.terracotta}: {color?: string}) {
  const materials = useStudioMaterials();
  return <>
    <ContactShade width={1.2} depth={0.935} radius={0.05} feather={0.19} strength={0.47} />
    <ClaySlab size={[1.21, 0.09, 0.94]} position={[0, 0.045, 0]} color={DIORAMA.mortar}
      surface="plaster" bevel={0.015} />
    <mesh castShadow receiveShadow position={[0, 0, -HOUSE.halfDepth + 0.006]} material={materials.get('plaster', color)}>
      <extrudeGeometry args={[GABLE, WALL_OPTIONS]} onUpdate={localUV} />
    </mesh>
    {[0, Math.PI].map((yaw) => <group key={yaw} rotation={[0, yaw, 0]}>
      <group position={[0, 0, HOUSE.halfDepth]}>
        {WINDOWS.map((x) => <Window key={x} x={x} />)}
        <mesh position={[0, 0.98, 0.003]} rotation={[Math.PI / 2, 0, 0]} material={materials.get('trim')} castShadow>
          <cylinderGeometry args={[0.093, 0.093, 0.029, 24]} />
        </mesh>
        <mesh position={[0, 0.98, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={materials.get('glass')}>
          <cylinderGeometry args={[0.065, 0.065, 0.009, 24]} />
        </mesh>
      </group>
    </group>)}
    <FrontDoor />
    <Roof />
  </>;
}
