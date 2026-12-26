import {useMemo, type ReactNode} from 'react';
import {Shape, type Vector3Tuple} from 'three';
import {EASE, seg, useFilm} from '../../core';
import {extrusion, localUV, slabProfile} from './geometry';
import {ContactShade} from './lighting';
import {useStudioMaterials, type Finish} from './materials';
import {DIORAMA} from './palette';
import type {SurfaceKind} from './textures';

const PLINTH = {wood: '#c98a54', foot: '#403330', inset: 0.2};
type SlabProps = {
  size: Vector3Tuple; position?: Vector3Tuple; color?: string; bevel?: number; roughness?: number;
};

export function FinishedSlab({size: [width, height, depth], position, color, bevel = 0.07, roughness, finish, cornerRadius}: SlabProps & {
  finish: Finish; cornerRadius?: number;
}) {
  const material = useStudioMaterials().get(finish, color, roughness);
  const edge = Math.min(bevel, width / 10, height / 3, depth / 10);
  const radius = cornerRadius === undefined ? edge * 2 : cornerRadius - edge;
  const shape = useMemo(() => slabProfile(width - edge * 2, depth - edge * 2, radius), [width, depth, edge, radius]);
  const options = useMemo(() => extrusion(height, edge), [height, edge]);
  return <group position={position}>
    <mesh castShadow receiveShadow material={material}
      position={[0, -height / 2 + edge, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <extrudeGeometry args={[shape, options]} onUpdate={localUV} />
    </mesh>
  </group>;
}

export function ClaySlab({color = DIORAMA.sand, surface, roughness = 0.88, ...props}: SlabProps & {
  surface?: SurfaceKind;
}) {
  return <FinishedSlab {...props} color={color} roughness={roughness}
    finish={surface ?? (color === DIORAMA.road ? 'asphalt' : 'clay')} />;
}

export function ClayWedge({
  topWidth,
  bottomWidth,
  height,
  depth,
  position,
  rotation,
  color = DIORAMA.sand,
  bevel = 0.035,
  roughness = 0.86,
  surface,
}: {
  topWidth: number;
  bottomWidth: number;
  height: number;
  depth: number;
  position?: Vector3Tuple;
  rotation?: Vector3Tuple;
  color?: string;
  bevel?: number;
  roughness?: number;
  surface?: SurfaceKind;
}) {
  const finish = surface ?? (color === DIORAMA.road ? 'asphalt' : 'clay');
  const material = useStudioMaterials().get(finish, color, roughness);
  const edge = Math.min(bevel, Math.min(topWidth, bottomWidth) / 8, height / 6, depth / 8);
  const shape = useMemo(() => {
    const s = new Shape();
    const tw = Math.max(0.02, topWidth - edge * 2) * 0.5;
    const bw = Math.max(0.02, bottomWidth - edge * 2) * 0.5;
    const hh = Math.max(0.02, height - edge * 2) * 0.5;
    s.moveTo(-bw, -hh);
    s.lineTo(bw, -hh);
    s.lineTo(tw, hh);
    s.lineTo(-tw, hh);
    s.closePath();
    return s;
  }, [topWidth, bottomWidth, height, edge]);
  const options = useMemo(() => extrusion(depth, edge), [depth, edge]);
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow material={material} position={[0, 0, -depth / 2 + edge]}>
        <extrudeGeometry args={[shape, options]} onUpdate={localUV} />
      </mesh>
    </group>
  );
}

export interface TurntableTiming {startFrame: number; endFrame: number}

export function MiniaturePlinth({size = [7.6, 5.9], azimuth = 0, turn = -0.32, startFrame, endFrame, children}: TurntableTiming & {
  size?: [width: number, depth: number]; azimuth?: number; turn?: number; children?: ReactNode;
}) {
  const {frame} = useFilm();
  const raw = seg(frame, startFrame, endFrame);
  const p = 0.82 * raw + 0.18 * EASE.standard(raw);
  const [width, depth] = size;
  const woodEdge = Math.min(0.12, width / 10, depth / 10);
  const w = width - PLINTH.inset;
  const d = depth - PLINTH.inset;
  return (
    <group rotation={[0, azimuth + turn * p, 0]}>
      <ContactShade width={w - 0.28} depth={d - 0.28} y={-0.937} radius={0.32} feather={0.85} strength={0.68} />
      <ClaySlab size={[w - 0.28, 0.23, d - 0.28]} position={[0, -0.825, 0]} color={PLINTH.foot} bevel={0.07} />
      <ClaySlab size={[w, 0.14, d]} position={[0, -0.64, 0]} color={DIORAMA.darkWood} bevel={0.04} surface="wood" />
      <FinishedSlab size={[w, 0.034, d]} position={[0, -0.565, 0]} finish="brass" bevel={0.01} />
      <ClaySlab size={[width, 0.55, depth]} position={[0, -0.295, 0]} color={PLINTH.wood} bevel={woodEdge} surface="wood" />
      <FinishedSlab size={[width + 0.006, 0.024, depth + 0.006]} position={[0, -0.19, 0]}
        finish="brass" bevel={0.007} cornerRadius={woodEdge * 3} />
      <ClaySlab size={[width - 0.14, 0.06, depth - 0.14]} position={[0, -0.03, 0]}
        color={DIORAMA.cream} bevel={0.018} roughness={0.95} surface="plaster" />
      {children}
    </group>
  );
}
