import React from 'react';
import {easeInOutCubic, easeOutCubic, seg, useFilm} from '../../core';
import {SKETCH_COLORS, resolveSketchColor, type SketchToneKey} from './palette';
import {PenPath, PenText} from './penStroke';

/** Native move 1: Technical leader line with anchor dot & elbow shelf */
export const CalloutLeader: React.FC<{
  ax: number;
  ay: number;
  ex: number;
  ey: number;
  shelfWidth?: number;
  label: string;
  labelSize?: number;
  startFrame: number;
  endFrame: number;
  tone?: SketchToneKey | string;
}> = ({
  ax,
  ay,
  ex,
  ey,
  shelfWidth = 220,
  label,
  labelSize = 48,
  startFrame,
  endFrame,
  tone = 'ink',
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const col = resolveSketchColor(tone);
  const dotP = easeOutCubic(seg(frame, startFrame, startFrame + 8));
  const dir = ex >= ax ? 1 : -1;
  const sx = ex + dir * shelfWidth;
  const d = `M ${ax} ${ay} L ${ex} ${ey} L ${sx} ${ey}`;
  const len = Math.hypot(ex - ax, ey - ay) + Math.abs(sx - ex);
  const textStart = startFrame + Math.round((endFrame - startFrame) * 0.45);
  const labelX = dir > 0 ? ex + 12 : sx + 12;

  return (
    <g>
      <circle cx={ax} cy={ay} r={9 * dotP} fill={col} />
      <circle cx={ax} cy={ay} r={16 * dotP} fill="none" stroke={col} strokeWidth={2.5} opacity={0.6} />
      <PenPath d={d} length={len} startFrame={startFrame + 4} endFrame={textStart + 4} tone={col} strokeWidth={4} />
      <PenText
        text={label}
        x={labelX}
        y={ey - labelSize - 10}
        size={labelSize}
        startFrame={textStart}
        endFrame={endFrame}
        tone={col}
      />
    </g>
  );
};

/** Native move 2: Twin-extension bidirectional dimension line with centered label */
export const DimensionLine: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  labelSize?: number;
  ext?: number;
  startFrame: number;
  endFrame: number;
  tone?: SketchToneKey | string;
}> = ({x1, y1, x2, y2, label, labelSize = 46, ext = 34, startFrame, endFrame, tone = 'red'}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const col = resolveSketchColor(tone);
  const mid = startFrame + Math.round((endFrame - startFrame) * 0.55);
  const extP = seg(frame, startFrame, startFrame + 10);
  const lineP = easeOutCubic(seg(frame, startFrame + 6, mid));
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / L;
  const uy = dy / L;
  const nx = -uy;
  const ny = ux;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  const leftEnd = {x: mx - ux * (L * 0.5 * lineP), y: my - uy * (L * 0.5 * lineP)};
  const rightEnd = {x: mx + ux * (L * 0.5 * lineP), y: my + uy * (L * 0.5 * lineP)};
  const ah = 14;

  return (
    <g>
      <line
        x1={x1 - nx * ext * 0.5}
        y1={y1 - ny * ext * 0.5}
        x2={x1 + nx * ext * 0.5 * extP}
        y2={y1 + ny * ext * 0.5 * extP}
        stroke={col}
        strokeWidth={3}
      />
      <line
        x1={x2 - nx * ext * 0.5}
        y1={y2 - ny * ext * 0.5}
        x2={x2 + nx * ext * 0.5 * extP}
        y2={y2 + ny * ext * 0.5 * extP}
        stroke={col}
        strokeWidth={3}
      />
      {lineP > 0.02 ? (
        <g stroke={col} strokeWidth={3.5} strokeLinecap="round" fill="none">
          <line x1={leftEnd.x} y1={leftEnd.y} x2={rightEnd.x} y2={rightEnd.y} />
          <path
            d={`M ${leftEnd.x + ux * ah + nx * 8} ${leftEnd.y + uy * ah + ny * 8} L ${leftEnd.x} ${leftEnd.y} L ${leftEnd.x + ux * ah - nx * 8} ${leftEnd.y + uy * ah - ny * 8}`}
          />
          <path
            d={`M ${rightEnd.x - ux * ah + nx * 8} ${rightEnd.y - uy * ah + ny * 8} L ${rightEnd.x} ${rightEnd.y} L ${rightEnd.x - ux * ah - nx * 8} ${rightEnd.y - uy * ah - ny * 8}`}
          />
        </g>
      ) : null}
      <PenText
        text={label}
        x={mx}
        y={my - labelSize - 12}
        size={labelSize}
        align="center"
        startFrame={mid - 4}
        endFrame={endFrame}
        tone={col}
      />
    </g>
  );
};

/** Native move 3: Hand-drawn circled step index (1, 2, 3...) */
export const CircledIndex: React.FC<{
  index: string | number;
  cx: number;
  cy: number;
  r?: number;
  startFrame: number;
  endFrame: number;
  tone?: SketchToneKey | string;
}> = ({index, cx, cy, r = 34, startFrame, endFrame, tone = 'cobalt'}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const col = resolveSketchColor(tone);
  const perim = Math.PI * 2 * r + 16;
  const circleP = easeOutCubic(seg(frame, startFrame, startFrame + Math.max(8, (endFrame - startFrame) * 0.6)));
  const d = `M ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx + r - 0.1} ${cy - 0.5}`;

  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={SKETCH_COLORS.paper} fillOpacity={0.85} />
      <path
        d={d}
        fill="none"
        stroke={col}
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeDasharray={perim}
        strokeDashoffset={perim * (1 - circleP)}
      />
      <PenText
        text={String(index)}
        x={cx}
        y={cy - r * 0.62}
        size={Math.max(42, Math.round(r * 1.24))}
        align="center"
        startFrame={startFrame + 6}
        endFrame={endFrame}
        tone={col}
      />
    </g>
  );
};

const HATCH_GEOMETRY_BUDGET = 10_000;

/** Native move 4: Deterministic 45/135° cross-hatching section shading clipped cleanly to rect or circle */
export const CrossHatch: React.FC<{
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  spacing?: number;
  cross?: boolean;
  startFrame: number;
  endFrame: number;
  tone?: SketchToneKey | string;
  clipPathD?: string;
}> = ({
  x,
  y,
  width,
  height,
  spacing = 22,
  cross = false,
  startFrame,
  endFrame,
  tone = 'graphite',
  clipPathD,
}) => {
  const {frame} = useFilm();
  const instanceId = React.useId();
  if (!Number.isFinite(spacing) || spacing <= 0) throw new Error('spacing must be finite and positive');
  if (!Number.isFinite(width) || width < 0) throw new Error('width must be finite and nonnegative');
  if (!Number.isFinite(height) || height < 0) throw new Error('height must be finite and nonnegative');
  const intervals = (width + 2 * height) / spacing;
  const count = Math.floor(intervals) + 1;
  if (count * (cross ? 2 : 1) > HATCH_GEOMETRY_BUDGET) {
    throw new Error(`spacing exceeds the hatch geometry budget of ${HATCH_GEOMETRY_BUDGET}`);
  }
  const p = seg(frame, startFrame, endFrame);
  if (p <= 0) return null;

  const col = resolveSketchColor(tone);
  const clipId = `hatch-clip-${instanceId}`;
  const total = Math.max(1, Math.ceil(intervals));
  const lines: React.ReactNode[] = [];

  for (let idx = 0; idx < count; idx++) {
    const offset = idx * spacing - height;
    const localP = seg(p, (idx / total) * 0.7, (idx / total) * 0.7 + 0.3);
    if (localP <= 0) continue;
    const x0 = x + offset;
    const y0 = y;
    const x1 = x + offset - height;
    const y1 = y + height;
    lines.push(
      <line
        key={`f-${idx}`}
        x1={x0}
        y1={y0}
        x2={x0 + (x1 - x0) * localP}
        y2={y0 + (y1 - y0) * localP}
        stroke={col}
        strokeWidth={2}
        opacity={0.55}
      />
    );
    if (cross) {
      lines.push(
        <line
          key={`b-${idx}`}
          x1={x0 - height}
          y1={y0}
          x2={x0 - height + height * localP}
          y2={y0 + height * localP}
          stroke={col}
          strokeWidth={1.8}
          opacity={0.38}
        />
      );
    }
  }

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          {clipPathD ? <path d={clipPathD} /> : <rect x={x} y={y} width={width} height={height} />}
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{lines}</g>
    </g>
  );
};

/** Native move 5: Non-erasing notebook page-turn revealing fresh numbered sheet */
export const NotebookPageTurn: React.FC<{
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  turnStart: number;
  turnEnd: number;
  nextContent: React.ReactNode;
}> = ({
  x = 0,
  y = 0,
  width = 3800,
  height = 2000,
  turnStart,
  turnEnd,
  nextContent,
}) => {
  const {frame} = useFilm();
  const instanceId = React.useId();
  const p = easeInOutCubic(seg(frame, turnStart, turnEnd));
  if (p <= 0.005) return null;

  const splitX = x + width * (1 - p);
  const foldW = Math.min(240, width * 0.08 * Math.sin(Math.PI * p));

  return (
    <g>
      <defs>
        <clipPath id={`page-turn-clip-${instanceId}`}>
          <rect x={splitX} y={y} width={Math.max(1, x + width - splitX)} height={height} />
        </clipPath>
      </defs>
      <g clipPath={`url(#page-turn-clip-${instanceId})`}>
        <rect x={x} y={y} width={width} height={height} fill={SKETCH_COLORS.paper} />
        <rect x={x} y={y} width={width} height={height} fill="url(#sketch-mm-grid)" />
        {nextContent}
      </g>
      {/* Fold crease highlight & shadow during turn */}
      {foldW > 2 ? (
        <g>
          <rect x={splitX - foldW * 0.25} y={y} width={foldW * 0.25} height={height} fill={SKETCH_COLORS.ink} opacity={0.14} />
          <rect x={splitX} y={y} width={foldW} height={height} fill={SKETCH_COLORS.paperMargin} opacity={0.92} />
          <line x1={splitX} y1={y} x2={splitX} y2={y + height} stroke={SKETCH_COLORS.graphite} strokeWidth={3} />
        </g>
      ) : null}
    </g>
  );
};
