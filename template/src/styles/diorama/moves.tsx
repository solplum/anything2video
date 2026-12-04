import {useMemo, type ReactNode} from 'react';
import {Shape, type Vector3Tuple} from 'three';
import {EASE, fbm1, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../core';
import {DIORAMA} from './palette';

function bevelProfile(width: number, depth: number, radius: number) {
  const shape = new Shape();
  const x = width / 2;
  const y = depth / 2;
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius);
  shape.quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(-x + radius, y);
  shape.quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius);
  shape.quadraticCurveTo(-x, -y, -x + radius, -y);
  return shape;
}

export function ClaySlab({size: [width, height, depth], position, color = DIORAMA.sand, bevel = 0.07, roughness = 0.88}: {
  size: Vector3Tuple; position?: Vector3Tuple; color?: string; bevel?: number; roughness?: number;
}) {
  const edge = Math.min(bevel, width / 10, height / 3, depth / 10);
  const shape = useMemo(() => bevelProfile(width - edge * 2, depth - edge * 2, edge * 2), [width, depth, edge]);
  const meshOptions = useMemo(() => ({depth: height - edge * 2, bevelEnabled: edge > 0,
    bevelThickness: edge, bevelSize: edge, bevelSegments: 3, curveSegments: 6}), [edge, height]);
  return <group position={position}>
    <mesh position={[0, -height / 2 + edge, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <extrudeGeometry args={[shape, meshOptions]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  </group>;
}

export interface TurntableTiming {startFrame: number; endFrame: number}
export function MiniaturePlinth({size = [7.6, 5.9], azimuth = 0, turn = -0.32, startFrame, endFrame, children}: TurntableTiming & {
  size?: [width: number, depth: number]; azimuth?: number; turn?: number; children?: ReactNode;
}) {
  const {frame} = useFilm();
  const raw = seg(frame, startFrame, endFrame);
  const p = 0.82 * raw + 0.18 * EASE.standard(raw);
  const [width, depth] = size;
  return (
    <group rotation={[0, azimuth + turn * p, 0]}>
      <ClaySlab size={[width - 0.2, 0.14, depth - 0.2]} position={[0, -0.64, 0]} color={DIORAMA.mortar} bevel={0.04} roughness={0.94} />
      <ClaySlab size={[width, 0.55, depth]} position={[0, -0.295, 0]} color={DIORAMA.sand} bevel={0.12} roughness={0.92} />
      <ClaySlab size={[width - 0.14, 0.06, depth - 0.14]} position={[0, -0.03, 0]} color={DIORAMA.cream} bevel={0.018} roughness={0.95} />
      {children}
    </group>
  );
}

export function emitTurntableEvents(manifest: ManifestBuilder, {startFrame, endFrame}: TurntableTiming) {
  manifest.event({type: 'turntable_whir', frame: startFrame, gain: 0.42,
    duration: Math.max(1, endFrame - startFrame) / 30});
}

export function PlasterHouse({color = DIORAMA.terracotta}: {color?: string}) {
  return <>
    <ClaySlab size={[1.15, 0.85, 0.88]} position={[0, 0.425, 0]} color={color} roughness={0.93} />
    <ClaySlab size={[1.21, 0.09, 0.94]} position={[0, 0.045, 0]} color={DIORAMA.mortar} bevel={0.015} roughness={0.96} />
    <mesh position={[0, 0.97, 0]} rotation={[0, 0, Math.PI / 4]}>
      <boxGeometry args={[0.81, 0.81, 0.98]} />
      <meshStandardMaterial color={DIORAMA.slate} roughness={0.9} />
    </mesh>
    <ClaySlab size={[0.19, 0.36, 0.21]} position={[0.28, 1.37, -0.16]} color={DIORAMA.mortar} bevel={0.035} roughness={0.95} />
    {[-0.32, 0.32].map((x) => <group key={x} position={[x, 0.61, 0.444]}>
      <ClaySlab size={[0.23, 0.27, 0.032]} color={DIORAMA.cream} bevel={0.006} roughness={0.92} />
      <ClaySlab size={[0.147, 0.18, 0.012]} position={[0, 0.012, 0.018]} color={DIORAMA.slate} bevel={0.002} roughness={0.55} />
    </group>)}
    <ClaySlab size={[0.24, 0.4, 0.035]} position={[0, 0.2, 0.444]} color={DIORAMA.darkWood} bevel={0.012} roughness={0.94} />
  </>;
}

function ModelTree() {
  return <>
    <mesh position={[0, 0.22, 0]}>
      <cylinderGeometry args={[0.045, 0.073, 0.44, 12]} />
      <meshStandardMaterial color={DIORAMA.darkWood} roughness={1} />
    </mesh>
    {([[0, 0.61, 0], [-0.13, 0.51, 0.03], [0.13, 0.52, 0.03]] as Vector3Tuple[]).map((position, i) => (
      <mesh key={i} position={position} scale={[1, 1.2, 1]}>
        <sphereGeometry args={[i === 0 ? 0.24 : 0.17, 20, 14]} />
        <meshStandardMaterial color={i === 0 ? DIORAMA.sage : '#7ea28a'} roughness={0.95} />
      </mesh>
    ))}
  </>;
}

function ModelCar() {
  return <>
    <ClaySlab size={[0.42, 0.18, 0.82]} position={[0, 0.18, 0]} color={DIORAMA.terracotta} bevel={0.055} />
    <ClaySlab size={[0.34, 0.16, 0.36]} position={[0, 0.33, -0.05]} color={DIORAMA.slate} bevel={0.05} />
    {[-0.2, 0.2].flatMap((x) => [-0.235, 0.235].map((z) => (
      <mesh key={`${x},${z}`} position={[x, 0.09, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.09, 0.09, 0.055, 20]} />
        <meshStandardMaterial color={DIORAMA.darkWood} roughness={0.93} />
      </mesh>
    )))}
    {[-0.13, 0.13].map((x) => <mesh key={x} position={[x, 0.177, 0.407]}>
      <boxGeometry args={[0.085, 0.049, 0.017]} />
      <meshStandardMaterial color={DIORAMA.cream} emissive={DIORAMA.amber} emissiveIntensity={0.32} />
    </mesh>)}
  </>;
}

export function MiniatureLamp({position}: {position: Vector3Tuple}) {
  return <group position={position}>
    <mesh position={[0, 0.34, 0]}>
      <cylinderGeometry args={[0.027, 0.04, 0.68, 12]} />
      <meshStandardMaterial color={DIORAMA.slate} roughness={0.72} />
    </mesh>
    <mesh position={[0, 0.7, 0]}>
      <sphereGeometry args={[0.082, 16, 12]} />
      <meshStandardMaterial color="#ffe5a1" emissive={DIORAMA.amber} emissiveIntensity={0.72} roughness={0.52} />
    </mesh>
    <mesh position={[0, 0.78, 0]}>
      <coneGeometry args={[0.11, 0.089, 12]} />
      <meshStandardMaterial color={DIORAMA.slate} roughness={0.72} />
    </mesh>
  </group>;
}

export interface PopTiming {startFrame: number; settleFrame: number}
export interface VehicleWaypoint {frame: number; position: Vector3Tuple}

function isLegMoving(leg: {a: Vector3Tuple; b: Vector3Tuple}): boolean {
  return Math.hypot(leg.b[0] - leg.a[0], leg.b[2] - leg.a[2]) > 1e-4;
}

function evalWaypointsPos(frame: number, path: readonly VehicleWaypoint[]): Vector3Tuple {
  const nextIndex = path.findIndex((point) => point.frame > frame);
  const i = nextIndex === -1 ? path.length - 1 : Math.max(0, nextIndex - 1);
  const a = path[i];
  const b = path[i + 1] ?? a;
  const dx = b.position[0] - a.position[0];
  const dy = b.position[1] - a.position[1];
  const dz = b.position[2] - a.position[2];
  const raw = seg(frame, a.frame, b.frame);
  const prevMoves = i > 0 && isLegMoving({a: path[i - 1].position, b: a.position});
  const nextMoves = i + 2 < path.length && isLegMoving({a: b.position, b: path[i + 2].position});
  // Accelerate/decelerate only at true stops; keep continuous drive through pass-through bends.
  let p = raw;
  if (!prevMoves && !nextMoves) p = EASE.standard(raw);
  else if (!prevMoves) p = 0.55 * raw + 0.45 * raw * raw;
  else if (!nextMoves) p = 1 - (0.55 * (1 - raw) + 0.45 * (1 - raw) * (1 - raw));
  return [a.position[0] + dx * p, a.position[1] + dy * p, a.position[2] + dz * p];
}

function modelPose(frame: number, origin: Vector3Tuple, path: readonly VehicleWaypoint[], yaw: number) {
  if (path.length === 0) return {position: origin, yaw};
  const position = evalWaypointsPos(frame, path);
  const ahead = evalWaypointsPos(frame + 6, path);
  const behind = evalWaypointsPos(Math.max(path[0].frame, frame - 6), path);
  const vx = ahead[0] - behind[0];
  const vz = ahead[2] - behind[2];
  const moving = Math.hypot(vx, vz) > 1e-3;
  let smoothYaw = yaw;
  if (moving) {
    smoothYaw = Math.atan2(vx, vz);
  } else {
    const nextIndex = path.findIndex((point) => point.frame > frame);
    const i = nextIndex === -1 ? path.length - 1 : Math.max(0, nextIndex - 1);
    for (let k = i; k >= 1; k--) {
      const lx = path[k].position[0] - path[k - 1].position[0];
      const lz = path[k].position[2] - path[k - 1].position[2];
      if (Math.hypot(lx, lz) > 1e-4) { smoothYaw = Math.atan2(lx, lz); break; }
    }
  }
  const bob = moving ? Math.abs(Math.sin(frame * 0.45)) * 0.008 : Math.sin(frame * 0.25) * 0.004;
  return {position: [position[0], position[1] + bob, position[2]] as Vector3Tuple, yaw: smoothYaw};
}

export function ClayBlockPop({startFrame, settleFrame, position = [0, 0, 0], yaw = 0, path = [], kind = 'house', children}: PopTiming & {
  position?: Vector3Tuple; yaw?: number; kind?: 'house' | 'tree' | 'vehicle';
  path?: readonly VehicleWaypoint[]; children?: ReactNode;
}) {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  const popSpan = Math.max(1, settleFrame - startFrame);
  const scale = frame >= settleFrame + 16 ? 1
    : springTo(frame, startFrame, 0.22, 1.0, {...SPRING.bouncy, f: SPRING.bouncy.f * (26 / popSpan)});
  const current = modelPose(frame, position, path, yaw);
  const swayZ = kind === 'tree' ? fbm1(Math.round(position[0] * 17), frame * 0.04) * 0.035 : 0;
  return <group position={current.position} rotation={[0, current.yaw, swayZ]} scale={scale}>
    {children ?? (kind === 'house' ? <PlasterHouse /> : kind === 'tree' ? <ModelTree /> : <ModelCar />)}
  </group>;
}

export function emitClayPopEvents(manifest: ManifestBuilder, {startFrame, settleFrame}: PopTiming) {
  manifest.event({type: 'mini_pop', frame: startFrame, gain: 0.46});
  manifest.event({type: 'clay_settle', frame: settleFrame, gain: 0.39});
}
