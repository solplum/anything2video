import {useMemo, type ReactNode} from 'react';
import {Path, Shape, type Vector3Tuple} from 'three';
import {breathe, EASE, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../core';
import {explodeOffset} from '../../core/three';
import {ANATOMY, MACHINED} from './palette';

export interface AssemblyPart {id: string; base: Vector3Tuple; axis: Vector3Tuple; travel: number; children: ReactNode}
export interface AssemblyTravel {startFrame: number; endFrame: number}

export function ExplodedAssembly({parts, startFrame, endFrame, position, reverse = false}: AssemblyTravel & {
  parts: readonly AssemblyPart[]; position?: Vector3Tuple; reverse?: boolean;
}) {
  const {frame} = useFilm();
  const span = Math.max(1, endFrame - startFrame);
  return (
    <group position={position}>
      {parts.map(({id, base, axis, travel: distance, children}, idx) => {
        const delay = (idx / Math.max(1, parts.length)) * Math.min(20, span * 0.25);
        const f0 = startFrame + delay;
        const f1 = Math.max(f0 + 1, endFrame - Math.min(10, span * 0.1));
        const raw = seg(frame, f0, f1);
        const spr = springTo(frame, f0, 0, 1, SPRING.gentle);
        const travel = span <= 2 ? raw : (0.55 * spr + 0.45 * (0.72 * raw + 0.28 * EASE.standard(raw)));
        const factor = reverse ? Math.max(0, 1 - travel) : travel;
        return <group key={id} position={explodeOffset(base, axis, distance * factor)}>{children}</group>;
      })}
    </group>
  );
}

export function emitAssemblyEvents(manifest: ManifestBuilder, {startFrame, endFrame}: AssemblyTravel) {
  manifest.event({type: 'servo_slide', frame: startFrame, gain: 0.64, duration: Math.max(1, endFrame - startFrame) / 30});
}

type Metal = keyof typeof MACHINED;
type HousingProps = {material?: Metal; position?: Vector3Tuple; rotation?: Vector3Tuple} & (
  {form?: 'cylinder'; radius?: number; height?: number; wall?: number; startAngle?: number; sweep?: number} |
  {form: 'box'; size: Vector3Tuple; wall?: number}
);

function sector(radius: number, wall: number, start: number, sweep: number) {
  const shape = new Shape();
  shape.absarc(0, 0, radius, start, start + sweep, false);
  shape.absarc(0, 0, radius - wall, start + sweep, start, true);
  shape.closePath();
  return shape;
}

function CylinderHousing({radius, height, wall, start, sweep, material}: {
  radius: number; height: number; wall: number; start: number; sweep: number; material: Metal;
}) {
  const shape = useMemo(() => sector(radius, wall, start, sweep), [radius, wall, start, sweep]);
  const options = useMemo(() => ({depth: height, bevelEnabled: false, curveSegments: 64}), [height]);
  const rimInset = Math.min(0.08, height / 4);
  return (
    <group position={[0, -height / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <extrudeGeometry args={[shape, options]} />
        <meshStandardMaterial {...MACHINED[material]} />
      </mesh>
      {[rimInset, height - rimInset].map((z, i) => (
        <mesh key={i} position={[0, 0, z]} rotation={[0, 0, start]}>
          <torusGeometry args={[radius + 0.008, Math.min(0.03, height / 16), 8, 96, sweep]} />
          <meshStandardMaterial {...MACHINED.steel} />
        </mesh>
      ))}
    </group>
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
  return <>{panels.map(([position, dimensions], i) => (
    <mesh key={i} position={position}>
      <boxGeometry args={dimensions} />
      <meshStandardMaterial {...MACHINED[material]} />
    </mesh>
  ))}</>;
}

export function CutawayHousing(props: HousingProps) {
  const {position, rotation, material = 'aluminum'} = props;
  if (props.form === 'box') {
    const wall = props.wall ?? Math.min(...props.size) * 0.09;
    if (wall <= 0 || wall >= Math.min(props.size[0] / 6, props.size[1] / 2, props.size[2])) {
      throw new Error('CutawayHousing box wall must fit the side panels and front opening');
    }
    return <group position={position} rotation={rotation}><BoxHousing size={props.size} wall={wall} material={material} /></group>;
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

export interface XrayTiming {startFrame: number; endFrame: number}
export function XrayHighlightPart({startFrame, endFrame, position, radius = 0.72, tone = 'cyan', children}: XrayTiming & {
  position?: Vector3Tuple; radius?: number; tone?: 'cyan' | 'amber';
  children?: (material: {emissive: string; emissiveIntensity: number}) => ReactNode;
}) {
  const {frame} = useFilm();
  const ramp = Math.min(10, Math.max(1, (endFrame - startFrame) / 2));
  const rise = springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const fallRaw = seg(frame, endFrame - ramp, endFrame);
  const fall = 1 - (0.72 * fallRaw + 0.28 * EASE.standard(fallRaw));
  const wave = breathe(19, frame - startFrame, 0.09, 1.9);
  const pulse = Math.max(0, rise * fall) * (0.76 + 0.24 * Math.cos((frame - startFrame) * Math.PI / 11));
  const material = {emissive: ANATOMY[tone], emissiveIntensity: pulse * 1.35};
  return <group position={position}>
    {children?.(material)}
    {pulse > 0.01 && <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[wave, wave, 1]}>
        <torusGeometry args={[radius, 0.028, 8, 80]} />
        <meshStandardMaterial color={ANATOMY[tone]} {...material} transparent opacity={Math.min(1, pulse * 0.9)} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, frame * 0.05]} scale={[1.18 - 0.1 * wave, 1.18 - 0.1 * wave, 1]}>
        <torusGeometry args={[radius * 1.12, 0.014, 6, 48]} />
        <meshStandardMaterial color={ANATOMY[tone]} {...material} transparent opacity={Math.min(1, pulse * 0.48)} depthWrite={false} />
      </mesh>
    </>}
  </group>;
}

export function emitXrayEvents(manifest: ManifestBuilder, {startFrame, endFrame}: XrayTiming) {
  manifest.event({type: 'xray_hum', frame: startFrame, gain: 0.42, duration: Math.max(1, endFrame - startFrame) / 30});
}

export function MachinedGear({radius, bore, teeth, depth = 0.14, material = 'brass', angle = 0}: {
  radius: number; bore: number; teeth: number; depth?: number; material?: Metal; angle?: number;
}) {
  if (bore <= 0 || bore >= radius * 0.84 || !Number.isInteger(teeth) || teeth < 6 || depth <= 0) {
    throw new Error('MachinedGear requires an interior bore, at least six teeth and positive depth');
  }
  const shape = useMemo(() => {
    const profile = new Shape();
    for (let tooth = 0; tooth < teeth; tooth++) {
      [0, 0.2, 0.37, 0.65, 0.82].forEach((fraction, i) => {
        const a = (tooth + fraction) * Math.PI * 2 / teeth;
        const r = radius * (i === 2 || i === 3 ? 1 : 0.88);
        const x = r * Math.cos(a);
        const y = r * Math.sin(a);
        if (tooth === 0 && i === 0) profile.moveTo(x, y);
        else profile.lineTo(x, y);
      });
    }
    profile.closePath();
    const hole = new Path();
    hole.absarc(0, 0, bore, 0, Math.PI * 2, true);
    profile.holes.push(hole);
    return profile;
  }, [radius, bore, teeth]);
  const bevel = Math.min(radius * 0.014, depth * 0.16, (radius * 0.88 - bore) * 0.2);
  const options = useMemo(() => ({depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 2, curveSegments: 32}), [depth, bevel]);
  return <group rotation={[0, angle, 0]}>
    <mesh position={[0, -depth / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <extrudeGeometry args={[shape, options]} />
      <meshStandardMaterial {...MACHINED[material]} />
    </mesh>
    {[0.34, 0.68].map((fraction) => (
      <mesh key={fraction} position={[0, depth / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[bore + (radius * 0.84 - bore) * fraction, 0.012, 6, 72]} />
        <meshStandardMaterial {...MACHINED[material]} roughness={0.52} />
      </mesh>
    ))}
  </group>;
}
