import React from 'react';
import {cameraCssTransform, useFilm, type CameraState} from '../../core';

export const CHALK_COLORS = {
  slate: '#14261c',
  slateDark: '#0e1b13',
  slateBack: '#172c21',
  wood: '#6b472b',
  woodLight: '#845937',
  woodDark: '#472d18',
  wall: '#e6dfd0',
  dado: '#263c30',
  white: '#edf1ec',
  accent: '#f08a38',
  second: '#e8dfa0',
  grid: 'rgba(237, 241, 236, 0.13)',
} as const;

export type ChalkColorKey = 'white' | 'accent' | 'second';

export const resolveChalkColor = (key: ChalkColorKey | string): string => {
  if (key === 'white') return CHALK_COLORS.white;
  if (key === 'accent') return CHALK_COLORS.accent;
  if (key === 'second') return CHALK_COLORS.second;
  return key;
};

export const TianziGrid: React.FC<{
  x: number;
  y: number;
  size: number;
  cols?: number;
  rows?: number;
  opacity?: number;
}> = ({x, y, size, cols = 1, rows = 1, opacity = 0.14}) => {
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = x + c * size;
      const cy = y + r * size;
      cells.push(
        <g key={`${r}-${c}`} opacity={opacity} stroke={CHALK_COLORS.white} fill="none">
          <rect x={cx} y={cy} width={size} height={size} strokeWidth={2.5} />
          <line x1={cx + size / 2} y1={cy} x2={cx + size / 2} y2={cy + size} strokeWidth={1.6} strokeDasharray="10 10" />
          <line x1={cx} y1={cy + size / 2} x2={cx + size} y2={cy + size / 2} strokeWidth={1.6} strokeDasharray="10 10" />
        </g>
      );
    }
  }
  return <>{cells}</>;
};

const ClassroomBackdrop: React.FC<{clockHour?: number; clockMinute?: number}> = ({
  clockHour = 9,
  clockMinute = 42,
}) => {
  const minDeg = clockMinute * 6;
  const hourDeg = (clockHour % 12) * 30 + clockMinute * 0.5;
  return (
    <g>
      {/* Classroom wall & dado */}
      <rect x={-1800} y={-950} width={8400} height={3600} fill={CHALK_COLORS.wall} />
      <rect x={-1800} y={1350} width={8400} height={1300} fill={CHALK_COLORS.dado} />
      <rect x={-1800} y={1336} width={8400} height={18} fill={CHALK_COLORS.woodDark} />

      {/* Wall clock centered above board */}
      <g transform="translate(2400, -210)">
        <circle r={118} fill="#f7f4ec" stroke={CHALK_COLORS.woodDark} strokeWidth={14} />
        {Array.from({length: 12}).map((_, idx) => {
          const a = (idx * Math.PI) / 6;
          return (
            <line
              key={idx}
              x1={Math.sin(a) * 86}
              y1={-Math.cos(a) * 86}
              x2={Math.sin(a) * 100}
              y2={-Math.cos(a) * 100}
              stroke="#2d332f"
              strokeWidth={idx % 3 === 0 ? 5 : 2.5}
              strokeLinecap="round"
            />
          );
        })}
        <line
          x1={0}
          y1={8}
          x2={Math.sin((hourDeg * Math.PI) / 180) * 56}
          y2={-Math.cos((hourDeg * Math.PI) / 180) * 56}
          stroke="#1f2622"
          strokeWidth={7}
          strokeLinecap="round"
        />
        <line
          x1={0}
          y1={12}
          x2={Math.sin((minDeg * Math.PI) / 180) * 82}
          y2={-Math.cos((minDeg * Math.PI) / 180) * 82}
          stroke="#1f2622"
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <circle r={6} fill={CHALK_COLORS.accent} />
      </g>

      {/* Outer wooden frame */}
      <rect
        x={-48}
        y={-48}
        width={4896}
        height={1796}
        rx={8}
        fill={CHALK_COLORS.wood}
        stroke={CHALK_COLORS.woodDark}
        strokeWidth={8}
      />

      {/* Matte slate surface */}
      <rect x={0} y={0} width={4800} height={1700} fill={CHALK_COLORS.slate} />
      {/* Subtle mineral mottling bands (static world-space, zero flicker) */}
      <ellipse cx={1150} cy={620} rx={980} ry={520} fill="#14261d" opacity={0.45} />
      <ellipse cx={3520} cy={980} rx={1100} ry={610} fill="#0c1711" opacity={0.5} />
      <rect x={0} y={0} width={4800} height={1700} fill="url(#chalk-slate-grain)" opacity={0.28} />

      {/* Center board seam / wooden mullion */}
      <rect x={2390} y={0} width={20} height={1700} fill={CHALK_COLORS.woodDark} />
      <rect x={2395} y={0} width={10} height={1700} fill={CHALK_COLORS.woodLight} opacity={0.55} />

      {/* Gentle window falloff on left edge */}
      <rect x={0} y={0} width={4800} height={1700} fill="url(#chalk-window-light)" opacity={0.14} />

      {/* Chalk tray + chalk sticks + felt eraser */}
      <rect x={-56} y={1700} width={4912} height={68} rx={4} fill={CHALK_COLORS.woodLight} stroke={CHALK_COLORS.woodDark} strokeWidth={5} />
      <rect x={-56} y={1742} width={4912} height={26} fill={CHALK_COLORS.woodDark} opacity={0.6} />
      {/* White chalk sticks */}
      <rect x={460} y={1686} width={118} height={16} rx={5} fill={CHALK_COLORS.white} />
      <rect x={602} y={1688} width={96} height={14} rx={4} fill={CHALK_COLORS.white} opacity={0.92} />
      {/* Orange chalk stub */}
      <rect x={2080} y={1687} width={74} height={15} rx={4} fill={CHALK_COLORS.accent} />
      {/* Pale yellow chalk stick */}
      <rect x={3120} y={1688} width={88} height={14} rx={4} fill={CHALK_COLORS.second} />
      {/* Felt eraser resting on tray */}
      <g transform="translate(2620, 1666)">
        <rect x={0} y={0} width={196} height={24} rx={4} fill="#5c3b20" stroke={CHALK_COLORS.woodDark} strokeWidth={2} />
        <rect x={6} y={22} width={184} height={14} rx={2} fill="#252c28" />
      </g>
    </g>
  );
};

export const ChalkboardStage: React.FC<{
  cam: CameraState;
  clockHour?: number;
  clockMinute?: number;
  children: React.ReactNode;
}> = ({cam, clockHour = 9, clockMinute = 42, children}) => {
  const {width, height} = useFilm();
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: CHALK_COLORS.wall,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 4800,
          height: 1700,
          transformOrigin: '0 0',
          transform: cameraCssTransform(cam, width, height),
        }}
      >
        <svg
          width={8400}
          height={3600}
          viewBox="-1800 -950 8400 3600"
          style={{position: 'absolute', left: -1800, top: -950, overflow: 'visible'}}
        >
          <defs>
            <pattern id="chalk-slate-grain" width="160" height="160" patternUnits="userSpaceOnUse">
              <rect width="160" height="160" fill="transparent" />
              <circle cx="18" cy="24" r="1.4" fill="#233b2e" />
              <circle cx="64" cy="48" r="1.1" fill="#08100b" />
              <circle cx="112" cy="20" r="1.6" fill="#21382c" />
              <circle cx="142" cy="88" r="1.2" fill="#08100b" />
              <circle cx="38" cy="116" r="1.5" fill="#253f31" />
              <circle cx="94" cy="134" r="1.1" fill="#08100b" />
              <circle cx="128" cy="148" r="1.4" fill="#1e3429" />
              <path d="M 10 80 Q 60 76 120 82" stroke="#1b3025" strokeWidth="1.2" fill="none" opacity="0.5" />
            </pattern>
            <linearGradient id="chalk-window-light" x1="0" y1="0" x2="1" y2="0.6">
              <stop offset="0%" stopColor="#fff7e2" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#fff7e2" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.35" />
            </linearGradient>
            <filter id="chalk-wipe-blur" filterUnits="userSpaceOnUse" x="-1800" y="-950" width="8400" height="3600">
              <feGaussianBlur stdDeviation="24" />
            </filter>
          </defs>
          <ClassroomBackdrop clockHour={clockHour} clockMinute={clockMinute} />
          {children}
        </svg>
      </div>
    </div>
  );
};
