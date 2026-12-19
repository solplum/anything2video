import React from 'react';
import {clamp01, easeOutCubic, seg, useFilm} from '../../../core';
import {GLASS_COLORS as C} from '../palette';
import {TUNABLES} from '../tunables';
import {resolveCursorMotion} from './cursorMotion';
import type {CursorTarget} from './types';

const cursor = TUNABLES.cursor;
const pointer = 'M3 3L33 26 19 27 14 40Z';

function ClickReflection({x, y, age}: {x: number; y: number; age: number}) {
  const t = seg(age, 0, 14);
  const radius = 6 + (cursor.clickRadius - 6) * easeOutCubic(t);
  const echo = seg(age, 5, 22);
  return (
    <g transform={`translate(${x} ${y})`} fill="none" strokeLinecap="round">
      {age < 3 && <circle r={5 - age} fill="#f7fcff" />}
      <circle r={radius} pathLength={100} strokeDasharray="26 9 3 12" strokeDashoffset={8 - 15 * t}
        stroke={C.cyan} strokeWidth={2.4 - t} opacity={(1 - t) * 0.95} />
      {echo > 0 && (
        <circle r={8 + (cursor.clickRadius - 10) * easeOutCubic(echo)} pathLength={100}
          strokeDasharray="18 32" strokeDashoffset={-10} stroke={C.indigo}
          strokeWidth={1.6} opacity={0.64 * (1 - echo)} />
      )}
    </g>
  );
}

export const CursorSpotlight: React.FC<{targets: readonly CursorTarget[]; radius?: number}> = ({
  targets, radius = cursor.referenceRadius,
}) => {
  const {frame} = useFilm();
  const uid = React.useId().replace(/:/g, '');
  if (!targets.length || frame < targets[0].frame) return null;
  const {x, y, speed, tilt, scaleX, scaleY, ghosts} = resolveCursorMotion(frame, targets);
  const motion = clamp01(speed / 32);
  const glowRadius = Math.max(48, radius) * (0.94 + motion * 0.14);
  return (
    <svg aria-hidden="true" width="100%" height="100%"
      style={{position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none'}}>
      <defs>
        <radialGradient id={`${uid}-spot`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={C.cyan} stopOpacity={0.22} />
          <stop offset="38%" stopColor={C.cyan} stopOpacity={0.11} />
          <stop offset="72%" stopColor={C.indigo} stopOpacity={0.04} />
          <stop offset="100%" stopColor={C.cyan} stopOpacity={0} />
        </radialGradient>
      </defs>
      {targets.filter((t) => t.click && frame >= t.frame && frame < t.frame + 24).map((t) => (
        <ClickReflection key={t.frame} x={t.x} y={t.y} age={frame - t.frame} />
      ))}
      <g transform={`translate(${x} ${y})`}>
        <circle r={glowRadius} fill={`url(#${uid}-spot)`} />
        {ghosts.map((g, i) => (
          <path key={i} d={pointer} fill={C.cyan} opacity={g.alpha}
            transform={`translate(${g.x - 2} ${g.y - 2}) rotate(${tilt * 0.82} 4 4)`} />
        ))}
        <g transform={`translate(2 2) rotate(${tilt}) scale(${scaleX} ${scaleY}) translate(-4 -4)`}>
          <path d={pointer} transform="translate(1 3)" stroke="#01071480" strokeWidth={3} fill="#010714b0" />
          <path d={pointer} fill={C.ink} stroke="#09162d" strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M5 7L14 36 18 26Z" fill="#bbecfa" />
          <path d="M5 6L24 20" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" />
          <circle cx={3} cy={3} r={1.5} fill="#eaffff" />
        </g>
      </g>
    </svg>
  );
};
