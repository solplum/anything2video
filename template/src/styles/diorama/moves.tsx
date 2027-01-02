import type {ReactNode} from 'react';
import type {Vector3Tuple} from 'three';
import {EASE, fbm1, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../core';
import {actionAt} from '../../core/narrative/action';
import {PlasterHouse} from './architecture';
import {ModelCar, ModelTree} from './props';
import type {TurntableTiming} from './plinth';

export {ClaySlab, ClayWedge, MiniaturePlinth, type TurntableTiming} from './plinth';
export {PlasterHouse} from './architecture';
export {MiniatureLamp} from './props';
export type {SurfaceKind} from './textures';

const VEHICLE = {lookAhead: 6, movingBob: 0.008, idleBob: 0.004};

export function emitTurntableEvents(manifest: ManifestBuilder, {startFrame, endFrame}: TurntableTiming) {
  manifest.event({type: 'turntable_whir', frame: startFrame, gain: 0.42,
    duration: Math.max(1, endFrame - startFrame) / 30});
}

export interface PopTiming {startFrame: number; settleFrame: number}
export interface VehicleWaypoint {frame: number; position: Vector3Tuple}
export interface VehiclePathState {
  readonly position: Vector3Tuple;
  readonly progress: number;
  readonly speed: number;
  readonly braking: number;
}

function isLegMoving(leg: {a: Vector3Tuple; b: Vector3Tuple}): boolean {
  return Math.hypot(leg.b[0] - leg.a[0], leg.b[2] - leg.a[2]) > 1e-4;
}

function sampleVehiclePath(frame: number, path: readonly VehicleWaypoint[]): {position: Vector3Tuple; progress: number; leg: number} {
  if (path.length === 0) return {position: [0, 0, 0], progress: 0, leg: 0};
  if (frame < path[0].frame) return {position: [...path[0].position], progress: 0, leg: 0};
  if (frame >= path[path.length - 1].frame) {
    const last = path[path.length - 1].position;
    return {position: [last[0], last[1], last[2]], progress: 1, leg: path.length - 1};
  }
  const nextIndex = path.findIndex((point) => point.frame >= frame);
  const i = nextIndex <= 0 ? 0 : nextIndex - 1;
  const a = path[i];
  const b = path[i + 1] ?? a;
  const dx = b.position[0] - a.position[0];
  const dy = b.position[1] - a.position[1];
  const dz = b.position[2] - a.position[2];
  const raw = seg(frame, a.frame, b.frame);
  const prevMoves = i > 0 && isLegMoving({a: path[i - 1].position, b: a.position});
  const nextMoves = i + 2 < path.length && isLegMoving({a: b.position, b: path[i + 2].position});
  if (!isLegMoving({a: a.position, b: b.position})) {
    return {position: [a.position[0], a.position[1], a.position[2]], progress: raw, leg: i};
  }
  let p = raw;
  if (!prevMoves && !nextMoves) p = EASE.standard(raw);
  else if (!prevMoves) p = 0.55 * raw + 0.45 * raw * raw;
  else if (!nextMoves) p = 1 - (0.55 * (1 - raw) + 0.45 * (1 - raw) * (1 - raw));
  const legFrames = Math.max(1, b.frame - a.frame);
  const driveFrames = Math.min(18, Math.max(1, Math.round(legFrames * 0.42)));
  const drive = actionAt(frame, b.frame, 'inertia', {drive: driveFrames, prep: 0, settle: 0});
  const weight = Math.min(0.25, 0.65 * driveFrames / legFrames);
  const blended = (1 - weight) * p + weight * drive.progress;
  return {
    position: [a.position[0] + dx * blended, a.position[1] + dy * blended, a.position[2] + dz * blended],
    progress: blended,
    leg: i,
  };
}

export function evalVehiclePath(frame: number, path: readonly VehicleWaypoint[]): VehiclePathState {
  const current = sampleVehiclePath(frame, path);
  const previous = sampleVehiclePath(frame - 1, path);
  const speed = Math.hypot(
    current.position[0] - previous.position[0],
    current.position[1] - previous.position[1],
    current.position[2] - previous.position[2],
  );
  return {position: current.position, progress: current.progress, speed, braking: Math.max(0, 1 - speed * 30)};
}

function travelled(path: readonly VehicleWaypoint[], leg: number, position: Vector3Tuple) {
  let distance = 0;
  for (let i = 0; i <= leg; i++) {
    const a = path[i].position;
    const b = i === leg ? position : path[i + 1].position;
    distance += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return distance;
}

function modelPose(frame: number, origin: Vector3Tuple, path: readonly VehicleWaypoint[], yaw: number) {
  if (path.length === 0) return {position: origin, yaw, bob: 0, travelledDistance: 0};
  const {position, leg} = sampleVehiclePath(frame, path);
  const ahead = sampleVehiclePath(frame + VEHICLE.lookAhead, path).position;
  const behind = sampleVehiclePath(Math.max(path[0].frame, frame - VEHICLE.lookAhead), path).position;
  const vx = ahead[0] - behind[0];
  const vz = ahead[2] - behind[2];
  const moving = Math.hypot(vx, vz) > 1e-3;
  let smoothYaw = yaw;
  if (moving) {
    smoothYaw = Math.atan2(vx, vz);
  } else {
    for (let k = leg; k >= 1; k--) {
      const lx = path[k].position[0] - path[k - 1].position[0];
      const lz = path[k].position[2] - path[k - 1].position[2];
      if (Math.hypot(lx, lz) > 1e-4) { smoothYaw = Math.atan2(lx, lz); break; }
    }
  }
  const bob = moving ? Math.abs(Math.sin(frame * 0.45)) * VEHICLE.movingBob : Math.sin(frame * 0.25) * VEHICLE.idleBob;
  return {position, yaw: smoothYaw, bob, travelledDistance: travelled(path, leg, position)};
}

export function ClayBlockPop({startFrame, settleFrame, position = [0, 0, 0], yaw = 0, path = [], kind = 'house', children}: PopTiming & {
  position?: Vector3Tuple; yaw?: number; kind?: 'house' | 'tree' | 'vehicle';
  path?: readonly VehicleWaypoint[]; children?: ReactNode;
}) {
  const {frame} = useFilm();
  const hidden = frame < startFrame;
  const popSpan = Math.max(1, settleFrame - startFrame);
  const scale = hidden ? 0 : frame >= settleFrame + 16 ? 1
    : springTo(frame, startFrame, 0.22, 1.0, {...SPRING.bouncy, f: SPRING.bouncy.f * (26 / popSpan)});
  const current = modelPose(frame, position, path, yaw);
  const seed = Math.round(position[0] * 17);
  const swayZ = kind === 'tree' ? fbm1(seed, frame * 0.04) * 0.035 : 0;
  return <group visible={!hidden} position={current.position} rotation={[0, current.yaw, children != null ? swayZ : 0]} scale={scale}>
    {children ?? (kind === 'house' ? <PlasterHouse /> : kind === 'tree' ? <ModelTree seed={seed} sway={swayZ} />
      : <ModelCar bob={current.bob} travelledDistance={current.travelledDistance} />)}
  </group>;
}

export function emitClayPopEvents(manifest: ManifestBuilder, {startFrame, settleFrame}: PopTiming) {
  manifest.event({type: 'mini_pop', frame: startFrame, gain: 0.46});
  manifest.event({type: 'clay_settle', frame: settleFrame, gain: 0.39});
}
