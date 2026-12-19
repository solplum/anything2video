import {EASE, seg, shutterSamples, springImpulse} from '../../../core';
import {TUNABLES} from '../tunables';
import type {CursorTarget} from './types';

function cursorPosition(
  frame: number,
  targets: readonly CursorTarget[],
): {x: number; y: number; clickAge: number; activeClickFrame: number} {
  let activeClickFrame = -999;
  for (const t of targets) {
    if (t.click && t.frame <= frame && t.frame > activeClickFrame) activeClickFrame = t.frame;
  }
  const clickAge = activeClickFrame > -999 ? frame - activeClickFrame : Infinity;

  const next = targets.findIndex((target) => target.frame > frame);
  if (next === -1) {
    const last = targets[targets.length - 1];
    return {x: last.x, y: last.y, clickAge, activeClickFrame};
  }
  if (next === 0) return {x: targets[0].x, y: targets[0].y, clickAge, activeClickFrame};
  const from = targets[next - 1];
  const to = targets[next];
  const raw = seg(frame, from.frame, to.frame);
  const p = 0.15 * raw + 0.85 * EASE.emphasizedDecel(raw);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const arc = Math.sin(p * Math.PI) * Math.min(34, Math.hypot(dx, dy) * 0.09);
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  return {
    x: from.x + dx * p + nx * arc,
    y: from.y + dy * p + ny * arc,
    clickAge,
    activeClickFrame,
  };
}

export function resolveCursorMotion(frame: number, targets: readonly CursorTarget[]) {
  const cur = cursorPosition(frame, targets);
  const prev = cursorPosition(frame - 0.5, targets);
  const vx = (cur.x - prev.x) * 2;
  const vy = (cur.y - prev.y) * 2;
  const speed = Math.hypot(vx, vy);
  const rawTilt = speed > 1.5 ? Math.max(-22, Math.min(22, vx * 0.52)) : 0;
  const imp =
    cur.clickAge >= 0 && cur.clickAge < 22
      ? springImpulse(frame, cur.activeClickFrame - 1, {amp: 1, f: 4.2, zeta: 0.4})
      : 0;
  const prePress = targets.some((t) => t.click && t.frame > frame && t.frame - frame <= 2) ? 0.35 : 0;
  const pressDepth = Math.max(0, imp) + prePress * 0.45;
  const reboundPop = Math.max(0, -imp);
  const cursorScaleX = 1 + pressDepth * 0.07 - reboundPop * 0.04;
  const cursorScaleY = 1 - pressDepth * 0.2 + reboundPop * 0.08;
  const ghosts = speed > 9
    ? shutterSamples(frame, {shutterAngle: 200, samples: 5}).slice(0, -1).map((sample) => {
        const pos = cursorPosition(sample.frame, targets);
        const dx = pos.x - cur.x;
        const dy = pos.y - cur.y;
        const limit = Math.min(1, TUNABLES.cursor.maxTrailPx / Math.max(1, Math.hypot(dx, dy)));
        return {x: dx * limit, y: dy * limit, alpha: sample.weight * TUNABLES.cursor.ghostOpacity};
      })
    : [];
  return {
    x: cur.x, y: cur.y, speed, direction: speed > 1.5 ? Math.atan2(vy, vx) * 180 / Math.PI : -35,
    tilt: rawTilt, scaleX: cursorScaleX, scaleY: cursorScaleY, ghosts,
  };
}
