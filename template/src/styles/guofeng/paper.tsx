import React from 'react';
import {staticFile} from 'remotion';
import {EASE, hashSeed, mulberry32, seg, useFilm, usePreloadTexture, type CameraState} from '../../core';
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
        stroke={GUOFENG_COLORS.silkTrim}
        strokeWidth={1.8}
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
        <line x1={x} y1={y} x2={x + totalW} y2={y} stroke={GUOFENG_COLORS.silkTrim} strokeWidth={2.5}
          strokeDasharray={totalW + 8} strokeDashoffset={(totalW + 8) * (1 - topP)} opacity={opacity} />
      )}
      {botP > 0 && (
        <line x1={x} y1={y + height} x2={x + totalW} y2={y + height} stroke={GUOFENG_COLORS.silkTrim} strokeWidth={2.5}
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
}> = ({cam, worldWidth = 5400, deskColor = '#e2d5bc', children}) => {
  usePreloadTexture('textures/rice_paper.png');
  const {width, height, safeBottom = 910} = useFilm();
  const stageId = React.useId().replace(/:/g, '');
  const mottleIds = [`${stageId}-m0`, `${stageId}-m1`, `${stageId}-m2`];
  const edgeShadeId = `${stageId}-edge`;
  const sheenId = `${stageId}-sheen`;

  const paperDetails = React.useMemo(() => {
    const rng = mulberry32(hashSeed('xuan-v2', worldWidth));
    const mottleCount = Math.max(36, Math.round(worldWidth / 85));
    const mottles = Array.from({length: mottleCount}, () => {
      const cx = rng() * worldWidth;
      const cy = 60 + rng() * Math.max(200, height - 140);
      const rx = 180 + rng() * 280;
      const ry = rx * (0.45 + rng() * 0.38);
      const rot = (rng() - 0.5) * 140;
      const gradIdx = Math.floor(rng() * 3);
      const op = 0.22 + rng() * 0.18;
      return {cx, cy, rx, ry, rot, gradIdx, op};
    });

    const fleckCount = Math.max(70, Math.round(worldWidth / 38));
    const goldFlecks = Array.from({length: fleckCount}, () => {
      const fx = 60 + rng() * (worldWidth - 120);
      const fy = 68 + rng() * Math.max(200, safeBottom - 130);
      const w = 3 + rng() * 6.5;
      const h = 2 + rng() * 4.5;
      const rot = (rng() - 0.5) * 180;
      const op = 0.2 + rng() * 0.28;
      return {fx, fy, w, h, rot, op};
    });

    return {mottles, goldFlecks};
  }, [worldWidth, height, safeBottom]);

  const rot = cam.rot ? ` rotate(${cam.rot.toFixed(4)})` : '';
  const svgCamTransform = `translate(${(width / 2).toFixed(2)} ${(height / 2).toFixed(2)})${rot} scale(${cam.zoom}) translate(${(-cam.cx).toFixed(2)} ${(-cam.cy).toFixed(2)})`;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: deskColor,
        overflow: 'hidden',
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0, display: 'block'}}
      >
        <defs>
          <radialGradient id={mottleIds[0]} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#dfd0b0" stopOpacity="0.8" />
            <stop offset="65%" stopColor="#e5d7ba" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f2ead9" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={mottleIds[1]} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e6d9be" stopOpacity="0.7" />
            <stop offset="65%" stopColor="#ece0c7" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#f2ead9" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={mottleIds[2]} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#d7c49e" stopOpacity="0.7" />
            <stop offset="65%" stopColor="#e1d1b1" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#f2ead9" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={edgeShadeId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbb996" stopOpacity="0.48" />
            <stop offset="14%" stopColor="#f2ead9" stopOpacity="0" />
            <stop offset="82%" stopColor="#f2ead9" stopOpacity="0" />
            <stop offset="100%" stopColor="#c5b28e" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e8dbc0" stopOpacity="0.3" />
            <stop offset="28%" stopColor="#f5eedf" stopOpacity="0" />
            <stop offset="56%" stopColor="#e6d7b9" stopOpacity="0.24" />
            <stop offset="82%" stopColor="#f5eedf" stopOpacity="0" />
            <stop offset="100%" stopColor="#e5d5b5" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        <rect x={0} y={0} width={width} height={height} fill={deskColor} />

        <g transform={svgCamTransform}>
          {/* Desk surface outside scroll bounds */}
          <rect x={-600} y={-260} width={worldWidth + 1200} height={height + 520} fill={deskColor} />

          {/* Brocade scroll margins + main antique Xuan paper surface */}
          <rect x={-90} y={16} width={worldWidth + 180} height={height - 32} rx={4} fill={GUOFENG_COLORS.brocade} stroke={GUOFENG_COLORS.silkTrim} strokeWidth={3} />
          <rect x={0} y={32} width={worldWidth} height={height - 64} fill={GUOFENG_COLORS.paper} />
          <rect x={0} y={32} width={worldWidth} height={height - 64} fill={`url(#${sheenId})`} />

          <g aria-hidden="true">
            {paperDetails.mottles.map((m, i) => (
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
            {paperDetails.goldFlecks.map((g, i) => (
              <rect
                key={`gf-${i}`}
                x={g.fx.toFixed(1)}
                y={g.fy.toFixed(1)}
                width={g.w.toFixed(1)}
                height={g.h.toFixed(1)}
                rx={0.8}
                transform={`rotate(${g.rot.toFixed(1)} ${g.fx.toFixed(1)} ${g.fy.toFixed(1)})`}
                fill={GUOFENG_COLORS.goldBright}
                opacity={g.op.toFixed(2)}
              />
            ))}
          </g>

          {/* Song-dynasty brocade header & footer border mounting ("天头地脚双丝边") */}
          <rect x={0} y={32} width={worldWidth} height={44} fill={GUOFENG_COLORS.silkBorder} opacity={0.78} />
          <rect x={0} y={842} width={worldWidth} height={46} fill={GUOFENG_COLORS.silkBorder} opacity={0.78} />
          <line x1={80} y1={76} x2={worldWidth - 80} y2={76} stroke={GUOFENG_COLORS.silkTrim} strokeWidth={2.5} opacity={0.76} />
          <line x1={80} y1={84} x2={worldWidth - 80} y2={84} stroke={GUOFENG_COLORS.silkTrim} strokeWidth={1.2} opacity={0.56} />
          <line x1={80} y1={834} x2={worldWidth - 80} y2={834} stroke={GUOFENG_COLORS.silkTrim} strokeWidth={1.2} opacity={0.56} />
          <line x1={80} y1={842} x2={worldWidth - 80} y2={842} stroke={GUOFENG_COLORS.silkTrim} strokeWidth={2.5} opacity={0.76} />

          <rect x={0} y={32} width={worldWidth} height={height - 64} fill={`url(#${edgeShadeId})`} />

          {children}
        </g>
      </svg>

      {/* Authentic tileable Xuan paper fiber tooth + soft classical scroll reading light */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height: safeBottom,
          backgroundImage: `url("${staticFile('textures/rice_paper.png')}")`,
          backgroundSize: '460px 460px',
          opacity: 0.62,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height: safeBottom,
          background: [
            'radial-gradient(ellipse 68% 60% at 50% 42%, rgba(255, 250, 238, 0.22) 0%, rgba(242, 234, 217, 0) 70%)',
            'radial-gradient(ellipse 84% 78% at 50% 48%, rgba(0, 0, 0, 0) 56%, rgba(120, 98, 66, 0.24) 100%)',
          ].join(', '),
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
