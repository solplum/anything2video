import {fbm1} from '../../../core';
import {actionAt} from '../../../core/narrative/action';
import {TUNABLES} from '../tunables';

export interface PuppetPose {
  head?: number;
  leftArm?: number;
  leftElbow?: number;
  leftWrist?: number;
  rightArm?: number;
  rightElbow?: number;
  rightWrist?: number;
  leftLeg?: number;
  leftKnee?: number;
  rightLeg?: number;
  rightKnee?: number;
}

export type Point = readonly [number, number];

function downFrom([x, y]: Point, length: number, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return [x - length * Math.sin(radians), y + length * Math.cos(radians)];
}

export const torsoPin: Point = [0, 6];
export const upperLength = 55;
export const foreLength = 59;

export function resolvePose(frame: number, cx: number, endY: number, pose: PuppetPose = {}, actionContactFrame?: number) {
  const {motion} = TUNABLES;
  const sway = fbm1(`puppet-sway-${cx.toFixed(0)}`, frame / motion.swayPeriod, 3);
  const angle = frame / 16 + sway * 0.28;
  const gesture = actionContactFrame === undefined ? undefined : actionAt(frame, actionContactFrame, 'gesture', {
    drive: 7, prep: 12, settle: 18, lag: 3, anticipation: 0.12,
  });
  const gesturePose = gesture?.pose ?? 0;
  const gestureFollow = gesture?.follow ?? 0;
  const arm = (side: 'l' | 'r', rotation: number, elbow: number, wrist: number) => {
    const shoulder: Point = [side === 'l' ? -34 : 34, 8];
    const joint = downFrom(shoulder, upperLength, rotation);
    const pin = downFrom(joint, foreLength, rotation + elbow);
    const drag = motion.sleeveAmplitude * fbm1(`sleeve-${side}`, (frame - motion.sleeveLag) / 14, 2)
      + (elbow + rotation) * 0.14
      + (side === 'r' ? Math.max(0, gesturePose - gestureFollow) * 9 : 0);
    return {shoulder, rotation, elbow, pin, drag, wrist: wrist + drag * 0.35};
  };
  const left = arm('l', pose.leftArm ?? 21 + 13 * Math.sin(angle),
    pose.leftElbow ?? 19 + 15 * Math.sin(angle - 0.5), pose.leftWrist ?? 8 * Math.sin(angle - 1));
  const right = arm('r', (pose.rightArm ?? -38 + 22 * Math.sin(angle + 1.9)) - 24 * gesturePose,
    (pose.rightElbow ?? -48 + 19 * Math.sin(angle + 1.1)) - 18 * gestureFollow,
    (pose.rightWrist ?? 12 * Math.sin(angle + 0.5)) - 8 * gestureFollow);

  const rod = (pin: Point, end: number, bend: number, phase: number) => ({
    pin, end, endY, bow: (pin[0] + end) / 2 + bend * Math.sin(frame * 0.14 + phase),
  });
  return {
    left, right,
    rods: [
      rod(torsoPin, -27 + sway * 4, 6, 0),
      rod(left.pin, -153 - left.drag * 0.45, -14, 1),
      rod(right.pin, 146 + right.drag * 0.45, 14, 2),
    ],
    legs: [
      {side: -1, hip: pose.leftLeg ?? 10 + 7 * Math.sin(angle), knee: pose.leftKnee ?? -12},
      {side: 1, hip: pose.rightLeg ?? -12 - 7 * Math.sin(angle), knee: pose.rightKnee ?? 13},
    ],
    head: pose.head ?? 5 * Math.sin(angle * 0.8) + sway * 3,
    plume: motion.plumeAmplitude * Math.sin(frame * 0.17 + sway) + 6 * fbm1('plume-whip', frame / 15, 2)
      + (gesture ? (gestureFollow - gesturePose) * 16 : 0),
    flags: [-1, 1].map(side => ({
      side,
      wave: Math.sin(frame * 0.21 + side) * motion.flagAmplitude + sway * 3
        + (gesture ? (gestureFollow - gesturePose) * 12 : 0),
    })),
  };
}

export type ResolvedPose = ReturnType<typeof resolvePose>;
