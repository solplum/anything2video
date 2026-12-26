import type {ReactNode} from 'react';
import type {Vector3Tuple} from 'three';
import {EASE, fbm1, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../core';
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

function isLegMoving(leg: {a: Vector3Tuple; b: Vector3Tuple}): boolean {
  return Math.hypot(leg.b[0] - leg.a[0], leg.b[2] - leg.a[2]) > 1e-4;
}

function samplePath(frame: number, path: readonly VehicleWaypoint[]) {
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
  const position: Vector3Tuple = [a.position[0] + dx * p, a.position[1] + dy * p, a.position[2] + dz * p];
  return {position, leg: i};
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
  const {position, leg} = samplePath(frame, path);
  const ahead = samplePath(frame + VEHICLE.lookAhead, path).position;
  const behind = samplePath(Math.max(path[0].frame, frame - VEHICLE.lookAhead), path).position;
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
