import {useLayoutEffect, useMemo} from 'react';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {ExtrudeGeometry, Float32BufferAttribute, Shape, type Vector3Tuple} from 'three';
import {MACHINED} from '../palette';
import {Finish, useSurface} from '../materials/Surfaces';

type Metal = keyof typeof MACHINED;
type HousingProps = {material?: Metal; position?: Vector3Tuple; rotation?: Vector3Tuple} & (
  | {form?: 'cylinder'; radius?: number; height?: number; wall?: number; startAngle?: number; sweep?: number}
  | {form: 'box'; size: Vector3Tuple; wall?: number}
);

function sector(radius: number, wall: number, start: number, sweep: number) {
  const shape = new Shape();
  shape.absarc(0, 0, radius, start, start + sweep, false);
  shape.absarc(0, 0, radius - wall, start + sweep, start, true);
  shape.closePath();
  return shape;
}

function CylinderHousing({
  radius,
  height,
  wall,
  start,
  sweep,
  material,
}: {
  radius: number;
  height: number;
  wall: number;
  start: number;
  sweep: number;
  material: Metal;
}) {
  const brush = useSurface('brushed');
  const geometry = useMemo(() => {
    const bevel = Math.min(0.018, height / 6, wall / 5, (radius - wall) / 4);
    const body = new ExtrudeGeometry(sector(radius, wall, start, sweep), {
      depth: height, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 80,
    });
    const {position, normal} = body.attributes;
    const colors = new Float32Array(position.count * 3);
    // Radial normals distinguish the dark cavity from the two bright saw cuts.
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const radial = (x * normal.getX(i) + y * normal.getY(i)) / Math.hypot(x, y);
      const gain = Math.abs(normal.getZ(i)) > 0.1 ? 1.32 : radial < -0.9 ? 0.53 : radial > 0.9 ? 1 : 1.85;
      colors.fill(gain, i * 3, i * 3 + 3);
    }
    body.setAttribute('color', new Float32BufferAttribute(colors, 3));
    return body;
  }, [radius, wall, start, sweep, height]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  const rimInset = Math.min(0.08, height / 4);
  return (
    <group position={[0, -height / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh castShadow receiveShadow geometry={geometry}>
        <Finish attach="material-0" metal={material} cut="geneva" />
        <meshStandardMaterial attach="material-1" {...MACHINED[material]} vertexColors
          roughnessMap={brush} bumpMap={brush} bumpScale={0.0012} />
      </mesh>
      {[rimInset, height - rimInset].map((z, i) => (
        <mesh castShadow receiveShadow key={i} position={[0, 0, z]} rotation={[0, 0, start]}>
          <torusGeometry args={[radius + 0.012, Math.min(0.028, height / 16), 10, 96, sweep]} />
          <meshStandardMaterial {...MACHINED.steel} />
        </mesh>
      ))}
    </group>
  );
}

function Panel({size: [w, h, d], material}: {size: Vector3Tuple; material: Metal}) {
  const geometry = useMemo(() => new RoundedBoxGeometry(w, h, d, 2, Math.min(0.024, w / 6, h / 6, d / 6)), [w, h, d]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh castShadow receiveShadow geometry={geometry}>
      <Finish metal={material} />
    </mesh>
  );
}

function BoxHousing({size: [width, height, depth], wall, material}: {size: Vector3Tuple; wall: number; material: Metal}) {
  const panels: Array<[Vector3Tuple, Vector3Tuple]> = [
    [[0, -(height - wall) / 2, 0], [width, wall, depth]],
    [[0, (height - wall) / 2, 0], [width, wall, depth]],
    [[-(width - wall) / 2, 0, 0], [wall, height - 2 * wall, depth]],
    [[(width - wall) / 2, 0, 0], [wall, height - 2 * wall, depth]],
    [[0, 0, -(depth - wall) / 2], [width - 2 * wall, height - 2 * wall, wall]],
    [[-(width - wall * 4) / 2, 0, (depth - wall) / 2], [wall * 2, height - 2 * wall, wall]],
    [[(width - wall * 4) / 2, 0, (depth - wall) / 2], [wall * 2, height - 2 * wall, wall]],
  ];
  return (
    <>
      {panels.map(([position, dimensions], i) => (
        <group key={i} position={position}>
          <Panel size={dimensions} material={material} />
        </group>
      ))}
    </>
  );
}

export function CutawayHousing(props: HousingProps) {
  const {position, rotation, material = 'aluminum'} = props;
  if (props.form === 'box') {
    const wall = props.wall ?? Math.min(...props.size) * 0.09;
    if (wall <= 0 || wall >= Math.min(props.size[0] / 6, props.size[1] / 2, props.size[2])) {
      throw new Error('CutawayHousing box wall must fit the side panels and front opening');
    }
    return (
      <group position={position} rotation={rotation}>
        <BoxHousing size={props.size} wall={wall} material={material} />
      </group>
    );
  }
  const {radius = 2.1, height = 0.62, wall = 0.16, startAngle = -0.16, sweep = 3.8} = props;
  if (wall <= 0 || wall >= radius || height <= 0 || sweep <= 0 || sweep >= Math.PI * 2) {
    throw new Error('CutawayHousing cylinder requires a positive wall, height and open arc');
  }
  return (
    <group position={position} rotation={rotation}>
      <CylinderHousing radius={radius} height={height} wall={wall} start={startAngle} sweep={sweep} material={material} />
    </group>
  );
}
