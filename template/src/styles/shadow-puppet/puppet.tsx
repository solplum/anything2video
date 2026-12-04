import React from 'react';
import {fbm1, useFilm} from '../../core';
import {SHADOW_COLORS, type LacquerTone} from './palette';
import {usePuppetLight} from './stage';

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

type Point = readonly [number, number];

function downFrom([x, y]: Point, length: number, degrees: number): Point {
  const radians = degrees * Math.PI / 180;
  return [x - length * Math.sin(radians), y + length * Math.cos(radians)];
}

const joint = (x: number, y: number) => (
  <circle cx={x} cy={y} r={4} fill="#e1ae56" stroke={SHADOW_COLORS.ink} strokeWidth={1.5} />
);

function Leg({x, hip, knee, footFacing, color}: {x: number; hip: number; knee: number; footFacing: number; color: string}) {
  return (
    <g transform={`translate(${x} 116) rotate(${hip})`}>
      <path d="M-16-6Q0-14 17-7L13 75Q0 85-13 75Z M-5 25L0 19L5 25L0 32Z"
        fill={color} fillOpacity={0.8} fillRule="evenodd" />
      <g transform={`translate(0 71) rotate(${knee})`}>
        <path d="M-13-8Q0-15 13-7L9 59H-10Z M-4 20L2 15L5 29L0 36Z"
          fill={SHADOW_COLORS.ink} fillRule="evenodd" />
        <path d="M-10 51H10L14 55Q39 47 40 60L22 67H-13Z" fill={SHADOW_COLORS.ink}
          transform={`scale(${footFacing} 1)`} />
        <path d="M-9 43H9" fill="none" stroke="#dd981e" strokeWidth={2.5} />
        {joint(0, 0)}
      </g>
    </g>
  );
}

function Arm({x, angle, elbow, wrist, sleeveDrag = 0, color}: {
  x: number; angle: number; elbow: number; wrist: number; sleeveDrag?: number; color: string;
}) {
  return (
    <g transform={`translate(${x} 8) rotate(${angle})`}>
      <path d="M-12-9Q4-17 17-7L13 61Q0 73-13 61Z M-6 16L0 10L7 16L0 25Z M-6 37L1 31L7 38L1 47Z"
        fill={color} fillOpacity={0.76} fillRule="evenodd" />
      <path d="M-9 51H9" fill="none" stroke="#f5b74b" strokeWidth={2} />
      <g transform={`translate(0 55) rotate(${elbow})`}>
        {/* Flowing carved leather water-sleeve draping behind forearm with follow-through drag */}
        <path
          d={`M-10 8 Q${-18 - sleeveDrag * 0.45} 34 ${-26 - sleeveDrag * 0.9} 66 L${-6 - sleeveDrag * 0.55} 62 Q-4 36 4 12 Z`}
          fill={color}
          fillOpacity={0.58}
          stroke={SHADOW_COLORS.ink}
          strokeWidth={1.6}
        />
        <path d="M-10-7Q0-12 10-7L9 44L5 55H-6L-10 44Z M-4 14L1 10L5 19L0 25Z M-3 31L1 27L4 34L0 39Z"
          fill={SHADOW_COLORS.turquoise} fillOpacity={0.78} fillRule="evenodd" />
        <path d="M-6-17L-4-6L-8 1L-3 9H4L12 0L11-6L7-4L6-17Z" fill={SHADOW_COLORS.gold} fillOpacity={0.86}
          transform={`translate(0 59) rotate(${wrist + sleeveDrag * 0.35})`} />
        {joint(0, 0)}
        {joint(0, 59)}
      </g>
      {joint(0, 0)}
    </g>
  );
}

function Head({angle}: {angle: number}) {
  return (
    <g transform={`translate(0 -10) rotate(${angle})`}>
      <path d="M-11 10L-8-22H11L14 9Z" fill={SHADOW_COLORS.gold} fillOpacity={0.86} />
      <path d="M-27-59Q-4-84 26-64L28-49L40-39L33-34L32-24L20-14L7-20L-17-18L-24-34Z
        M16-52Q23-57 28-51L25-47Z M27-33L33-33L28-30Z"
        fill="#cd7726" fillOpacity={0.89} fillRule="evenodd" />
      <path d="M-32-46Q-43-64-35-79Q-55-86-62-110L-36-94Q-49-111-38-128Q-30-100-16-94
        Q-6-118 12-127L8-99Q36-117 47-105L31-85L33-65Q10-80-16-64L-21-44Z
        M-35-89L-28-83L-31-72L-36-77Z M-16-85L-9-91L-1-88L-5-80L-14-77Z
        M10-89L22-98L25-93L20-84L12-82Z"
        fill={SHADOW_COLORS.crimson} fillOpacity={0.87} fillRule="evenodd" />
      <path d="M-43-92Q-16-81 31-96M-30-67Q-4-86 30-71" fill="none" stroke="#e99c2e" strokeWidth={3} />
      <path d="M-23-53Q-27-27-20-11L-10-16L-19-52Z" fill={SHADOW_COLORS.ink} />
      <circle cx="18" cy="-51" r="1.7" fill={SHADOW_COLORS.ink} />
    </g>
  );
}

export const ArticulatedPuppet: React.FC<{
  x?: number;
  y?: number;
  scale?: number;
  facing?: 'left' | 'right';
  distance?: number;
  lacquer?: LacquerTone;
  pose?: PuppetPose;
  rods?: boolean;
}> = ({x, y, scale, facing = 'right', distance = 32, lacquer = 'crimson', pose, rods = true}) => {
  const {frame, width, safeBottom} = useFilm();
  const light = usePuppetLight();
  const silhouette = `${React.useId()}-f${frame}`;
  const size = scale ?? Math.min(width, safeBottom) / 505;
  const cx = x ?? width * 0.5;
  const cy = y ?? safeBottom * 0.42;
  const direction = facing === 'right' ? 1 : -1;
  if (!Number.isFinite(distance) || distance < 0 || distance >= light.depth) {
    throw new Error(`Puppet distance must be in [0, ${light.depth}) screen pixels`);
  }
  const sway = fbm1(`puppet-sway-${cx.toFixed(0)}`, frame / 18, 3);
  const angle = frame / 16 + sway * 0.28;
  const left = pose?.leftArm ?? 21 + 13 * Math.sin(angle);
  const leftElbow = pose?.leftElbow ?? 19 + 15 * Math.sin(angle - 0.5);
  const right = pose?.rightArm ?? -38 + 22 * Math.sin(angle + 1.9);
  const rightElbow = pose?.rightElbow ?? -48 + 19 * Math.sin(angle + 1.1);
  const leftSleeveDrag = 7 * fbm1('sleeve-l', (frame - 4) / 14, 2) + (leftElbow + left) * 0.14;
  const rightSleeveDrag = 7 * fbm1('sleeve-r', (frame - 4) / 14, 2) + (rightElbow + right) * 0.14;
  const leftWrist = downFrom(downFrom([-34, 8], 55, left), 59, left + leftElbow);
  const rightWrist = downFrom(downFrom([34, 8], 55, right), 59, right + rightElbow);
  const color = SHADOW_COLORS[lacquer];
  const projection = light.depth / (light.depth - distance);
  const distNorm = Math.min(1, distance / light.depth);
  const shadowX = light.x + (cx - light.x) * projection;
  const shadowY = light.y + (cy - light.y) * projection;
  const place = (px: number, py: number, s: number) => `translate(${px} ${py}) scale(${s * direction} ${s})`;

  return (
    <svg width={width} height={safeBottom} aria-hidden="true" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs>
        <g id={silhouette} stroke={SHADOW_COLORS.ink} strokeWidth={2.2} strokeLinejoin="round">
          {rods && (
            <g fill="none" stroke={SHADOW_COLORS.bamboo} strokeWidth={2.2} opacity={0.78}>
              {([[0, 5], leftWrist, rightWrist] as const).map(([rx, ry], i) => {
                const end = [-27, -153, 146][i] + (i === 1 ? -leftSleeveDrag * 0.45 : i === 2 ? rightSleeveDrag * 0.45 : sway * 4);
                const bowX = (rx + end) * 0.5 + (i === 1 ? -14 : i === 2 ? 14 : 6) * Math.sin(frame * 0.14 + i);
                const nodeY = (ry + 440) * 0.5;
                return (
                  <path
                    key={i}
                    d={`M${rx} ${ry} Q${bowX.toFixed(1)} ${nodeY.toFixed(1)} ${end.toFixed(1)} 440 M${(bowX - 3).toFixed(1)} ${nodeY.toFixed(1)}h6`}
                  />
                );
              })}
            </g>
          )}
          <Leg x={-21} hip={pose?.leftLeg ?? 10 + 7 * Math.sin(angle)} knee={pose?.leftKnee ?? -12}
            footFacing={-1} color={SHADOW_COLORS.turquoise} />
          <Leg x={21} hip={pose?.rightLeg ?? -12 - 7 * Math.sin(angle)} knee={pose?.rightKnee ?? 13}
            footFacing={1} color={SHADOW_COLORS.turquoise} />
          <Arm x={-34} angle={left} elbow={leftElbow} wrist={pose?.leftWrist ?? 8 * Math.sin(angle - 1)}
            sleeveDrag={leftSleeveDrag} color={SHADOW_COLORS.turquoise} />
          <Head angle={pose?.head ?? 5 * Math.sin(angle * 0.8) + sway * 3} />
          <path d="M-39 2L-13-12Q0 1 13-12L41 4L27 67L55 139Q18 162-1 151Q-30 161-58 141L-26 65Z
            M0 20Q5 12 11 18Q12 25 2 28Q9 31 7 38Q0 42-3 33Q-10 37-14 31Q-16 25-7 24Q-13 18-7 14Q-1 14 0 20Z
            M-31 92L-20 82L-12 96L-24 105Z M-12 119L0 108L12 119L0 131Z M12 96L21 82L32 92L24 105Z
            M-18 52L-8 44L0 54L-9 63Z M8 52L18 44L26 54L16 63Z M-38 122L-28 112L-19 124L-29 133Z M19 124L28 112L38 122L29 133Z"
            fill={color} fillOpacity={0.78} fillRule="evenodd" />
          <path d="M-27 65Q0 74 28 65M-30 74Q0 84 31 74M-51 132Q-23 148 0 137Q23 149 49 131
            M-33 6L0 50L32 7" fill="none" stroke="#f3ad44" strokeWidth={3.1} />
          {[-34, -17, 0, 17, 34].map((tip) => (
            <path key={tip} d={`M${tip - 5} 138q5 -8 10 0q-5 9 -10 0Z`} fill="#eda233" strokeWidth={0.8} />
          ))}
          {joint(0, 6)}
          <Arm x={34} angle={right} elbow={rightElbow} wrist={pose?.rightWrist ?? 12 * Math.sin(angle + 0.5)}
            sleeveDrag={rightSleeveDrag} color={color} />
        </g>
      </defs>
      {/* Backlit lamp depth projection halo when puppet pulls away from screen (warm amber-sepia leather projection, zero grey CSS blur) */}
      {distance > 42 && (
        <use
          href={`#${silhouette}`}
          transform={place(shadowX, shadowY, size * projection)}
          opacity={Math.min(0.28, light.intensity * distNorm * 0.42)}
        />
      )}
      <use href={`#${silhouette}`} transform={place(cx, cy, size)} />
    </svg>
  );
};
