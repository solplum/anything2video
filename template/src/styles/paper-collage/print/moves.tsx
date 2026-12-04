import React from 'react';
import {easeInOutCubic, easeOutQuint, hashSeed, jitter, seg, useFilm, type ManifestBuilder} from '../../../core';
import {WOODCUT_COLORS as colors} from './palette';

interface PressFrames {
  startFrame: number;
  endFrame: number;
}

interface PlateRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function emitWoodcutMove(
  manifest: ManifestBuilder,
  {type, startFrame, endFrame, pan = 0}: PressFrames & {
    type: 'wood_carve' | 'press_stamp' | 'ink_roll';
    pan?: number;
  },
): void {
  manifest.event(type === 'press_stamp'
    ? {type, frame: endFrame, gain: 0.74, pan}
    : {type, frame: startFrame, gain: 0.64, pan, duration: Math.max(0.1, (endFrame - startFrame) / 30)});
}

interface CarvedBlockProps extends PlateRect, PressFrames {
  /** Local silhouette in a box starting at (0, 0). */
  d?: string;
  ink?: string;
  seed?: number;
  cuts?: number;
}

export const CarvedBlockReveal: React.FC<CarvedBlockProps> = ({
  x, y, width, height, startFrame, endFrame, d, ink = colors.ink, seed = 0, cuts = 24,
}) => {
  const {frame} = useFilm();
  const id = React.useId();
  if (frame < startFrame) return null;

  const progress = seg(frame, startFrame, endFrame);
  const edge = width * progress;
  const teeth = Array.from({length: 10}, (_, i) => edge - Math.min(edge, Math.abs(jitter(hashSeed(seed, i), 12))));
  const front = teeth.map((tx, i) => `L${tx} ${i * height / (teeth.length - 1)}`).join(' ');
  const reveal = progress === 1 ? `M0 0H${width}V${height}H0Z` : `M0 0 ${front} H0Z`;
  const silhouette = d ?? `M0 ${height * 0.035} L${width * 0.38} 0 L${width * 0.73} ${height * 0.018}
    L${width * 0.994} 0 L${width} ${height * 0.53} L${width * 0.985} ${height * 0.978}
    L${width * 0.63} ${height * 0.97} L${width * 0.28} ${height} L0 ${height * 0.974}Z`;

  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <clipPath id={`wood-front-${id}`}><path d={reveal} /></clipPath>
        <mask id={`wood-gouges-${id}`} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height}>
          <rect width={width} height={height} fill="white" />
          {Array.from({length: cuts}, (_, i) => {
            const t = (i + 0.5) / cuts;
            const sx = width * (0.78 * t - 0.13);
            const sy = height * (1.08 - t * 0.39);
            const dx = width * (0.18 + jitter(hashSeed(seed, 'length', i), 0.078));
            const dy = height * (0.68 + jitter(hashSeed(seed, 'angle', i), 0.22));
            const tip = 1 + width / cuts * (0.10 + Math.abs(jitter(hashSeed(seed, 'gouge', i), 0.14)));
            return <path key={i} fill="black" d={`M${sx} ${sy}
              Q${sx + dx * 0.6} ${sy - dy * 0.32} ${sx + dx} ${sy - dy}
              Q${sx + dx * 0.6 + tip} ${sy - dy * 0.32} ${sx + tip * 1.7} ${sy}Z`} />;
          })}
        </mask>
      </defs>
      <path d={silhouette} fill={ink} opacity={0.10} />
      <g clipPath={`url(#wood-front-${id})`}>
        <path d={silhouette} fill={ink} mask={`url(#wood-gouges-${id})`} />
      </g>
      {progress > 0 && progress < 1 && (
        <path d={`M${teeth[0]} 0 ${front}`} fill="none" stroke={colors.ochre} strokeWidth={2} strokeDasharray="8 10" />
      )}
    </g>
  );
};

export const RisoMisregisterPlate: React.FC<PressFrames & {
  snapStart?: number;
  dx?: number;
  dy?: number;
  renderPlate: (tone: 'vermilion' | 'prussian' | 'ochre') => React.ReactNode;
  overprint?: boolean;
}> = ({startFrame, endFrame, snapStart = startFrame, dx = 24, dy = -13, renderPlate, overprint = false}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const shift = 1 - easeOutQuint(seg(frame, snapStart, endFrame));
  return (
    <g>
      <g transform={`translate(${dx * shift} ${dy * shift})`}>{renderPlate('vermilion')}</g>
      <g transform={`translate(${-dx * shift * 0.4} ${-dy * shift * 0.4})`}
        style={{mixBlendMode: 'multiply'}}>{renderPlate('prussian')}</g>
      {overprint && <g style={{mixBlendMode: 'multiply'}}>{renderPlate('ochre')}</g>}
    </g>
  );
};

export const HalftonePlate: React.FC<PlateRect & PressFrames & {
  ink?: string;
  cols?: number;
  rows?: number;
  density?: (u: number, v: number) => number;
}> = ({x, y, width, height, startFrame, endFrame, ink = colors.ink, cols = 18, rows = 12, density}) => {
  const {frame} = useFilm();
  const progress = seg(frame, startFrame, endFrame);
  const dx = width / (cols + 0.5);
  const dy = height / rows;
  const radius = Math.min(dx, dy) * 0.48;

  return (
    <g fill={ink} transform={`translate(${x} ${y})`}>
      {Array.from({length: rows}, (_, row) => Array.from({length: cols}, (_, col) => {
        const cx = (col + 0.5 + (row % 2) * 0.5) * dx;
        const cy = (row + 0.5) * dy;
        const u = cx / width;
        const v = cy / height;
        const tone = density?.(u, v) ?? Math.max(0.08, 1 - Math.hypot((u - 0.36) * 1.22, (v - 0.42) * 1.3));
        const growth = seg(progress, u * 0.65, u * 0.65 + 0.35);
        const r = radius * Math.sqrt(seg(tone, 0, 1)) * growth;
        return r > 0 ? <circle key={`${row}-${col}`} cx={cx} cy={cy} r={r} /> : null;
      }))}
    </g>
  );
};

export const InkBrayerWipe: React.FC<PlateRect & PressFrames & {
  ink?: string;
  children: React.ReactNode;
}> = ({x, y, width, height, startFrame, endFrame, ink = colors.ink, children}) => {
  const {frame} = useFilm();
  const clipId = `brayer-${React.useId()}`;
  if (frame < startFrame) return null;

  const edge = y + height * easeInOutCubic(seg(frame, startFrame, endFrame));
  return (
    <g>
      <defs>
        <clipPath id={clipId}><rect x={x} y={y} width={width} height={edge - y} /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{children}</g>
      {frame < endFrame && (
        <g transform={`translate(${x} ${edge})`}>
          <path d={`M-26 -8H${width + 26} M${width / 2} -8v-37`}
            fill="none" stroke={colors.lead} strokeWidth={8} strokeLinecap="round" />
          <rect x={-9} y={-17} width={width + 18} height={33} rx={11} fill={ink} />
          <path d={`M5 -9H${width - 5}`} stroke={colors.paper} strokeWidth={2} opacity={0.4} />
          <path d={`M${width / 2} -42v-25`} stroke="#754628" strokeWidth={19} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};
