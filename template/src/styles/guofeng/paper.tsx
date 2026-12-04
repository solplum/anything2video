import React from 'react';
import {cameraCssTransform, EASE, hashSeed, mulberry32, seg, useFilm, type CameraState} from '../../core';
import {GUOFENG_COLORS} from './palette';

export const WuSiLanColumns: React.FC<{
  x: number;
  y: number;
  colWidth: number;
  cols: number;
  height: number;
  opacity?: number;
  startFrame?: number;
  endFrame?: number;
}> = ({x, y, colWidth, cols, height, opacity = 0.45, startFrame, endFrame}) => {
  const {frame} = useFilm();
  const hasReveal = startFrame !== undefined && endFrame !== undefined && endFrame > startFrame;
  const revealSpan = hasReveal ? endFrame - startFrame : 1;
  const prog = (index: number, count: number) => {
    if (!hasReveal) return 1;
    const t0 = startFrame + (index / Math.max(1, count)) * revealSpan * 0.55;
    const t1 = Math.min(endFrame, t0 + revealSpan * 0.45);
    const r = seg(frame, t0, t1);
    return 0.78 * r + 0.22 * EASE.standard(r);
  };

  const lines: React.ReactNode[] = [];
  for (let i = 0; i <= cols; i++) {
    const lx = x + i * colWidth;
    const p = prog(i, cols + 2);
    if (p <= 0) continue;
    lines.push(
      <line
        key={i}
        x1={lx}
        y1={y}
        x2={lx}
        y2={y + height}
        stroke={GUOFENG_COLORS.ruleLine}
        strokeWidth={2}
        strokeDasharray={height + 8}
        strokeDashoffset={(height + 8) * (1 - p)}
        opacity={opacity}
      />
    );
  }
  const topP = prog(cols, cols + 2);
  const botP = prog(cols + 1, cols + 2);
  const totalW = cols * colWidth;
  return (
    <g>
      {topP > 0 && (
        <line x1={x} y1={y} x2={x + totalW} y2={y} stroke={GUOFENG_COLORS.ruleLine} strokeWidth={2.5}
          strokeDasharray={totalW + 8} strokeDashoffset={(totalW + 8) * (1 - topP)} opacity={opacity} />
      )}
      {botP > 0 && (
        <line x1={x} y1={y + height} x2={x + totalW} y2={y + height} stroke={GUOFENG_COLORS.ruleLine} strokeWidth={2.5}
          strokeDasharray={totalW + 8} strokeDashoffset={(totalW + 8) * (1 - botP)} opacity={opacity} />
      )}
      {lines}
    </g>
  );
};

export const XuanScrollStage: React.FC<{
  cam: CameraState;
  worldWidth?: number;
  deskColor?: string;
  children: React.ReactNode;
}> = ({cam, worldWidth = 5400, deskColor = '#e3d8c1', children}) => {
  const {width, height} = useFilm();
  const stageId = React.useId().replace(/:/g, '');
  const mottleIds = [`${stageId}-m0`, `${stageId}-m1`, `${stageId}-m2`];
  const edgeShadeId = `${stageId}-edge`;
  const sheenId = `${stageId}-sheen`;

  const paperTexture = React.useMemo(() => {
    const rng = mulberry32(hashSeed('xuan', worldWidth));
    const mottleCount = Math.max(48, Math.round(worldWidth / 16));
    const mottles = Array.from({length: mottleCount}, () => {
      const cx = rng() * worldWidth;
      const cy = 32 + rng() * Math.max(200, height - 64);
      const rx = 50 + rng() * 145;
      const ry = rx * (0.42 + rng() * 0.45);
      const rot = (rng() - 0.5) * 180;
      const gradIdx = Math.floor(rng() * 3);
      const op = 0.55 + rng() * 0.3;
      return {cx, cy, rx, ry, rot, gradIdx, op};
    });

    const fiberCount = Math.max(120, Math.round(worldWidth / 6));
    const fibers = Array.from({length: fiberCount}, (_, idx) => {
      const fx = rng() * worldWidth;
      const fy = 36 + rng() * Math.max(180, height - 72);
      const len = 32 + rng() * 115;
      const deg = (rng() - 0.5) * 56; // organic varied orientations centered near horizontal
      const rad = (deg * Math.PI) / 180;
      const ex = fx + Math.cos(rad) * len;
      const ey = fy + Math.sin(rad) * len;
      const bow = (rng() - 0.5) * 20;
      const qx = (fx + ex) / 2 - Math.sin(rad) * bow;
      const qy = (fy + ey) / 2 + Math.cos(rad) * bow;
      const isTan = idx % 16 === 0;
      const strokeWidth = isTan ? 2.1 : 1.0 + rng() * 1.1;
      const stroke = isTan ? '#b7a278' : rng() > 0.5 ? '#c6b38b' : '#bca97f';
      const op = isTan ? 0.62 : 0.38 + rng() * 0.32;
      const extraLen = isTan ? 1.35 : 1;
      const tx = fx + Math.cos(rad) * len * extraLen;
      const ty = fy + Math.sin(rad) * len * extraLen;
      const d = `M${fx.toFixed(1)} ${fy.toFixed(1)}Q${qx.toFixed(1)} ${qy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
      return {d, strokeWidth, stroke, op};
    });

    return {mottles, fibers};
  }, [worldWidth, height]);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: deskColor,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: worldWidth,
          height,
          transformOrigin: '0 0',
          transform: cameraCssTransform(cam, width, height),
        }}
      >
        <svg
          width={worldWidth + 1200}
          height={height + 520}
          viewBox={`-600 -260 ${worldWidth + 1200} ${height + 520}`}
          style={{position: 'absolute', left: -600, top: -260, overflow: 'visible'}}
        >
          <defs>
            <radialGradient id={mottleIds[0]} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#d9c8a4" stopOpacity="1" />
              <stop offset="68%" stopColor="#dfd1b2" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#dfd1b2" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={mottleIds[1]} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#dfd0ae" stopOpacity="1" />
              <stop offset="68%" stopColor="#e4d6b9" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#e4d6b9" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={mottleIds[2]} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#d2be94" stopOpacity="1" />
              <stop offset="68%" stopColor="#dac8a3" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#dac8a3" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={edgeShadeId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d4c5a8" stopOpacity="0.48" />
              <stop offset="14%" stopColor="#f2ead9" stopOpacity="0" />
              <stop offset="82%" stopColor="#f2ead9" stopOpacity="0" />
              <stop offset="100%" stopColor="#cfc0a0" stopOpacity="0.44" />
            </linearGradient>
            <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e8dbc0" stopOpacity="0.32" />
              <stop offset="28%" stopColor="#f2ead9" stopOpacity="0" />
              <stop offset="56%" stopColor="#e6d7b9" stopOpacity="0.28" />
              <stop offset="82%" stopColor="#f2ead9" stopOpacity="0" />
              <stop offset="100%" stopColor="#e5d5b5" stopOpacity="0.3" />
            </linearGradient>
          </defs>

          {/* Desk surface outside scroll bounds */}
          <rect x={-600} y={-260} width={worldWidth + 1200} height={height + 520} fill={deskColor} />

          {/* Brocade scroll margins + main Xuan paper surface */}
          <rect x={-90} y={16} width={worldWidth + 180} height={height - 32} rx={4} fill={GUOFENG_COLORS.brocade} stroke={GUOFENG_COLORS.ruleLine} strokeWidth={3} />
          <rect x={0} y={32} width={worldWidth} height={height - 64} fill={GUOFENG_COLORS.paper} />
          <rect x={0} y={32} width={worldWidth} height={height - 64} fill={`url(#${sheenId})`} />

          {/* Seeded, non-repeating organic paper mottling & mulberry fibers */}
          <g aria-hidden="true">
            {paperTexture.mottles.map((m, i) => (
              <ellipse
                key={`m-${i}`}
                cx={m.cx.toFixed(1)}
                cy={m.cy.toFixed(1)}
                rx={m.rx.toFixed(1)}
                ry={m.ry.toFixed(1)}
                transform={`rotate(${m.rot.toFixed(1)} ${m.cx.toFixed(1)} ${m.cy.toFixed(1)})`}
                fill={`url(#${mottleIds[m.gradIdx]})`}
                opacity={m.op.toFixed(2)}
              />
            ))}
            {paperTexture.fibers.map((f, i) => (
              <path
                key={`f-${i}`}
                d={f.d}
                fill="none"
                stroke={f.stroke}
                strokeWidth={f.strokeWidth.toFixed(2)}
                strokeLinecap="round"
                opacity={f.op.toFixed(2)}
              />
            ))}
          </g>

          <rect x={0} y={32} width={worldWidth} height={height - 64} fill={`url(#${edgeShadeId})`} />

          {children}
        </svg>
      </div>
    </div>
  );
};
