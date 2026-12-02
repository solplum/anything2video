import React from 'react';
import {cameraCssTransform, useFilm, type CameraState} from '../../core';
import {GUOFENG_COLORS} from './palette';

export const WuSiLanColumns: React.FC<{
  x: number;
  y: number;
  colWidth: number;
  cols: number;
  height: number;
  opacity?: number;
}> = ({x, y, colWidth, cols, height, opacity = 0.45}) => {
  const lines: React.ReactNode[] = [];
  for (let i = 0; i <= cols; i++) {
    const lx = x + i * colWidth;
    lines.push(
      <line
        key={i}
        x1={lx}
        y1={y}
        x2={lx}
        y2={y + height}
        stroke={GUOFENG_COLORS.ruleLine}
        strokeWidth={2}
        opacity={opacity}
      />
    );
  }
  return (
    <g>
      <line x1={x} y1={y} x2={x + cols * colWidth} y2={y} stroke={GUOFENG_COLORS.ruleLine} strokeWidth={2.5} opacity={opacity} />
      <line x1={x} y1={y + height} x2={x + cols * colWidth} y2={y + height} stroke={GUOFENG_COLORS.ruleLine} strokeWidth={2.5} opacity={opacity} />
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
            <pattern id="xuan-paper-fiber" width="180" height="180" patternUnits="userSpaceOnUse">
              <rect width="180" height="180" fill="transparent" />
              <path d="M 12 24 Q 44 21 78 27" stroke="#d9ccb1" strokeWidth="1.2" fill="none" opacity="0.55" />
              <path d="M 98 62 Q 132 66 164 58" stroke="#d5c6a7" strokeWidth="1.1" fill="none" opacity="0.45" />
              <path d="M 24 128 Q 62 122 92 134" stroke="#d9ccb1" strokeWidth="1.3" fill="none" opacity="0.5" />
              <path d="M 118 148 Q 146 154 172 144" stroke="#cfc09f" strokeWidth="1" fill="none" opacity="0.4" />
              <circle cx="48" cy="84" r="1.1" fill="#cbb994" opacity="0.4" />
              <circle cx="144" cy="34" r="1.2" fill="#cbb994" opacity="0.38" />
            </pattern>
            <linearGradient id="xuan-edge-shade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d9ccb2" stopOpacity="0.42" />
              <stop offset="10%" stopColor="#f2ead9" stopOpacity="0" />
              <stop offset="86%" stopColor="#f2ead9" stopOpacity="0" />
              <stop offset="100%" stopColor="#d5c7aa" stopOpacity="0.38" />
            </linearGradient>
          </defs>

          {/* Desk surface outside scroll bounds */}
          <rect x={-600} y={-260} width={worldWidth + 1200} height={height + 520} fill={deskColor} />

          {/* Brocade scroll margins + main Xuan paper surface */}
          <rect x={-90} y={16} width={worldWidth + 180} height={height - 32} rx={4} fill={GUOFENG_COLORS.brocade} stroke={GUOFENG_COLORS.ruleLine} strokeWidth={3} />
          <rect x={0} y={32} width={worldWidth} height={height - 64} fill={GUOFENG_COLORS.paper} />
          <rect x={0} y={32} width={worldWidth} height={height - 64} fill="url(#xuan-paper-fiber)" />
          <rect x={0} y={32} width={worldWidth} height={height - 64} fill="url(#xuan-edge-shade)" />

          {children}
        </svg>
      </div>
    </div>
  );
};
