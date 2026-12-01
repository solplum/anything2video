import React from 'react';
import {FONT_SERIF, easeInOutCubic, easeOutBack, easeOutCubic, hashSeed, seg, useFilm} from '../../core';
import {PRINT_COLORS, resolvePrintColor, type PrintToneKey} from './palette';

/** Native move 1: Misregistered crimson & black ink plates snapping crisply into 0px alignment */
export const RegistrationSnap: React.FC<{
  dx?: number;
  dy?: number;
  startFrame: number;
  snapStart: number;
  snapEnd: number;
  renderPlate: (tone: 'ink' | 'crimson') => React.ReactNode;
}> = ({dx = 16, dy = -10, startFrame, snapStart, snapEnd, renderPlate}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const snapP = easeOutCubic(seg(frame, snapStart, snapEnd));
  const curDx = dx * (1 - snapP);
  const curDy = dy * (1 - snapP);

  return (
    <g>
      {snapP < 0.995 ? (
        <g transform={`translate(${curDx.toFixed(1)}, ${curDy.toFixed(1)})`} opacity={0.88}>
          {renderPlate('crimson')}
        </g>
      ) : null}
      <g transform={`translate(${(-curDx * 0.35).toFixed(1)}, ${(-curDy * 0.35).toFixed(1)})`}>
        {renderPlate('ink')}
      </g>
    </g>
  );
};

/** Native move 2: Press roller cylinder sweeping vertically/horizontally printing lines */
export const PressRollerPrint: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  direction?: 'down' | 'right';
  children: React.ReactNode;
}> = ({x, y, width, height, startFrame, endFrame, direction = 'down', children}) => {
  const {frame} = useFilm();
  const p = easeInOutCubic(seg(frame, startFrame, endFrame));
  if (p <= 0.005) return null;

  const clipId = `roller-clip-${hashSeed(x, y, width, height, startFrame)}`;
  const active = frame >= startFrame && frame <= endFrame;
  const rx = direction === 'right' ? x + width * p : x;
  const ry = direction === 'down' ? y + height * p : y;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          {direction === 'down' ? (
            <rect x={x - 10} y={y - 10} width={width + 20} height={Math.max(1, height * p + 10)} />
          ) : (
            <rect x={x - 10} y={y - 10} width={Math.max(1, width * p + 10)} height={height + 20} />
          )}
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{children}</g>
      {active ? (
        direction === 'down' ? (
          <g>
            <rect x={x - 16} y={ry - 14} width={width + 32} height={24} rx={4} fill={PRINT_COLORS.charcoal} stroke={PRINT_COLORS.ink} strokeWidth={2.5} />
            <rect x={x - 16} y={ry - 9} width={width + 32} height={6} fill="#766d62" opacity={0.55} />
          </g>
        ) : (
          <g>
            <rect x={rx - 14} y={y - 16} width={24} height={height + 32} rx={4} fill={PRINT_COLORS.charcoal} stroke={PRINT_COLORS.ink} strokeWidth={2.5} />
            <rect x={rx - 9} y={y - 16} width={6} height={height + 32} fill="#766d62" opacity={0.55} />
          </g>
        )
      ) : null}
    </g>
  );
};

export type HalftoneMode = 'gradient-lr' | 'gradient-tb' | 'sphere' | 'wave' | 'sky-band';

/** Native move 3: Deterministic Ben-Day halftone dot matrix growing from pinpoints to tonal mass */
export const HalftoneGrow: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  cols?: number;
  rows?: number;
  mode?: HalftoneMode;
  startFrame: number;
  endFrame: number;
  tone?: PrintToneKey | string;
  framed?: boolean;
}> = ({
  x,
  y,
  width,
  height,
  cols = 16,
  rows = 10,
  mode = 'gradient-lr',
  startFrame,
  endFrame,
  tone = 'ink',
  framed = true,
}) => {
  const {frame} = useFilm();
  const p = easeOutCubic(seg(frame, startFrame, endFrame));
  if (p <= 0) return null;

  const col = resolvePrintColor(tone);
  const dx = width / cols;
  const dy = height / rows;
  const maxR = Math.min(dx, dy) * 0.45;
  const dots: React.ReactNode[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const nx = (c + 0.5) / cols;
      const ny = (r + 0.5) / rows;
      let dens = 0.5;
      if (mode === 'gradient-lr') dens = 0.15 + 0.85 * nx;
      else if (mode === 'gradient-tb') dens = 0.9 - 0.72 * ny;
      else if (mode === 'sphere') {
        const dist = Math.hypot((nx - 0.42) * 1.25, (ny - 0.42) * 1.25);
        dens = dist > 0.68 ? 0.12 : Math.max(0.18, 0.95 - (0.68 - dist) * 1.15);
      } else if (mode === 'wave') {
        const wy = 0.5 + 0.32 * Math.sin(nx * Math.PI * 3);
        dens = Math.max(0.15, 0.95 - Math.abs(ny - wy) * 2.1);
      } else {
        // sky-band
        dens = 0.25 + 0.65 * Math.pow(1 - ny, 1.3) + 0.1 * Math.sin(nx * Math.PI * 2);
      }
      const stagger = seg(p, (c / cols) * 0.45, (c / cols) * 0.45 + 0.55);
      const rad = maxR * Math.min(1, dens) * stagger;
      if (rad > 0.7) {
        const staggerX = r % 2 === 1 ? dx * 0.14 : 0;
        dots.push(
          <circle
            key={`${r}-${c}`}
            cx={(x + (c + 0.5) * dx + staggerX).toFixed(1)}
            cy={(y + (r + 0.5) * dy).toFixed(1)}
            r={rad.toFixed(1)}
            fill={col}
          />
        );
      }
    }
  }

  return (
    <g>
      {framed ? (
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={PRINT_COLORS.newsprint}
          stroke={PRINT_COLORS.ink}
          strokeWidth={3}
        />
      ) : null}
      {dots}
    </g>
  );
};

/** Native move 4: Serrated newsprint clipping cutout sliding into place */
export const ClippingCutout: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  tiltDeg?: number;
  startFrame: number;
  endFrame: number;
  children: React.ReactNode;
}> = ({x, y, width, height, tiltDeg = -1.4, startFrame, endFrame, children}) => {
  const {frame} = useFilm();
  const p = easeOutCubic(seg(frame, startFrame, endFrame));
  if (p <= 0) return null;

  const dy = (1 - p) * 44;
  const tooth = 18;
  const steps = Math.max(4, Math.floor(width / tooth));
  const stepW = width / steps;
  let pts = `0,0 `;
  for (let i = 1; i <= steps; i++) {
    pts += `${(i - 0.5) * stepW},6 ${i * stepW},0 `;
  }
  pts += `${width},${height} `;
  for (let i = steps; i >= 1; i--) {
    pts += `${(i - 0.5) * stepW},${height - 6} ${(i - 1) * stepW},${height} `;
  }
  pts += `0,0`;

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${(y + dy).toFixed(1)}) rotate(${tiltDeg}, ${(width / 2).toFixed(1)}, ${(height / 2).toFixed(1)})`}
      opacity={Math.min(1, p * 1.4)}
    >
      <polygon points={pts} fill={PRINT_COLORS.clipping} stroke={PRINT_COLORS.ink} strokeWidth={2.5} />
      {children}
    </g>
  );
};

/** Native move 5: Crimson serif press stamp landing with crisp impact */
export const EditorialStamp: React.FC<{
  text: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  frameStamp: number;
  tiltDeg?: number;
}> = ({text, x, y, width = 220, height = 84, frameStamp, tiltDeg = -5}) => {
  const {frame, hanziData} = useFilm();
  if (frame < frameStamp) return null;

  const impact = seg(frame, frameStamp, frameStamp + 7);
  const scale = impact < 1 ? 1.28 - 0.28 * easeOutBack(impact) : 1;
  const chars = Array.from(text);
  const allHanzi = chars.length > 0 && chars.every((ch) => Boolean(hanziData?.[ch]?.strokes?.length));

  return (
    <g
      transform={`translate(${(x + width / 2).toFixed(1)}, ${(y + height / 2).toFixed(1)}) rotate(${tiltDeg}) scale(${scale.toFixed(4)}) translate(${(-width / 2).toFixed(1)}, ${(-height / 2).toFixed(1)})`}
    >
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        fill={PRINT_COLORS.newsprint}
        fillOpacity={0.9}
        stroke={PRINT_COLORS.crimson}
        strokeWidth={5}
      />
      <rect x={6} y={6} width={width - 12} height={height - 12} fill="none" stroke={PRINT_COLORS.crimson} strokeWidth={1.8} />
      {allHanzi ? (
        chars.map((ch, idx) => {
          const gSize = Math.min(height * 0.62, (width - 24) / Math.max(1, chars.length));
          const totalW = chars.length * gSize;
          const gx = (width - totalW) * 0.5 + idx * gSize;
          const gy = (height - gSize) * 0.5;
          const s = gSize / 1024;
          return (
            <g key={idx} transform={`translate(${gx.toFixed(1)}, ${gy.toFixed(1)}) scale(${s.toFixed(5)})`}>
              <g transform="scale(1, -1) translate(0, -900)">
                {hanziData[ch].strokes.map((d, si) => (
                  <path key={si} d={d} fill={PRINT_COLORS.crimson} />
                ))}
              </g>
            </g>
          );
        })
      ) : (
        <foreignObject x={0} y={0} width={width} height={height}>
          <div
            style={{
              width,
              height,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONT_SERIF,
              fontWeight: 700,
              fontSize: Math.round(height * 0.5),
              letterSpacing: '0.14em',
              color: PRINT_COLORS.crimson,
              whiteSpace: 'nowrap',
            }}
          >
            {text}
          </div>
        </foreignObject>
      )}
    </g>
  );
};
