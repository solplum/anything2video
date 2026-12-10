import React from 'react';
import {staticFile} from 'remotion';
import {breathe, cameraCssTransform, drift, useFilm, usePreloadTexture, type CameraState} from '../../core';

export const CHALK_COLORS = {
  slate: '#14261c',
  slateDark: '#0e1b13',
  slateBack: '#172c21',
  wood: '#6b472b',
  woodLight: '#8c5f3b',
  woodDark: '#422814',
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

export const ChalkEraserClouds: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
}> = ({x, y, width, height}) => (
  <g pointerEvents="none">
    <ellipse cx={x + width * 0.24} cy={y + height * 0.34} rx={width * 0.22} ry={height * 0.22} fill="url(#chalk-eraser-haze)" opacity={0.34} />
    <ellipse cx={x + width * 0.56} cy={y + height * 0.52} rx={width * 0.28} ry={height * 0.24} fill="url(#chalk-eraser-haze)" opacity={0.3} />
    <ellipse cx={x + width * 0.78} cy={y + height * 0.36} rx={width * 0.18} ry={height * 0.2} fill="url(#chalk-eraser-haze)" opacity={0.28} />
    {/* Soft diagonal felt-eraser sweep arcs */}
    <path
      d={`M ${x + width * 0.14} ${y + height * 0.44} Q ${x + width * 0.32} ${y + height * 0.24} ${x + width * 0.52} ${y + height * 0.46}`}
      fill="none"
      stroke="#dce6dd"
      strokeWidth={74}
      strokeLinecap="round"
      opacity={0.045}
      filter="url(#chalk-wipe-blur)"
    />
    <path
      d={`M ${x + width * 0.46} ${y + height * 0.62} Q ${x + width * 0.68} ${y + height * 0.38} ${x + width * 0.88} ${y + height * 0.58}`}
      fill="none"
      stroke="#dce6dd"
      strokeWidth={86}
      strokeLinecap="round"
      opacity={0.042}
      filter="url(#chalk-wipe-blur)"
    />
    {/* Faint ghosted grid & erased math remnants */}
    <g opacity={0.055} stroke="#edf1ec" fill="none" strokeLinecap="round">
      <line x1={x + width * 0.12} y1={y + height * 0.26} x2={x + width * 0.4} y2={y + height * 0.26} strokeWidth={2} strokeDasharray="12 16" />
      <line x1={x + width * 0.62} y1={y + height * 0.72} x2={x + width * 0.88} y2={y + height * 0.72} strokeWidth={2} strokeDasharray="8 14" />
      <circle cx={x + width * 0.82} cy={y + height * 0.28} r={46} strokeWidth={2.4} strokeDasharray="18 12" />
    </g>
  </g>
);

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

      {/* Outer wooden frame with beveled trim */}
      <rect
        x={-54}
        y={-54}
        width={4908}
        height={1808}
        rx={10}
        fill={CHALK_COLORS.wood}
        stroke={CHALK_COLORS.woodDark}
        strokeWidth={10}
      />
      <rect
        x={-22}
        y={-22}
        width={4844}
        height={1744}
        rx={4}
        fill="none"
        stroke={CHALK_COLORS.woodLight}
        strokeWidth={4}
        opacity={0.55}
      />

      {/* Matte slate surface with feathered tonal wear, eraser clouds & slate tooth */}
      <rect x={0} y={0} width={4800} height={1700} fill={CHALK_COLORS.slate} />
      <ellipse cx={640} cy={430} rx={680} ry={390} fill="url(#chalk-wear-light)" opacity={0.32} />
      <ellipse cx={1280} cy={760} rx={860} ry={460} fill="url(#chalk-wear-dark)" opacity={0.34} />
      <ellipse cx={1820} cy={460} rx={620} ry={340} fill="url(#chalk-wear-light)" opacity={0.28} />
      <ellipse cx={1620} cy={1040} rx={720} ry={400} fill="url(#chalk-wear-light)" opacity={0.3} />
      <ellipse cx={3080} cy={490} rx={780} ry={420} fill="url(#chalk-wear-light)" opacity={0.32} />
      <ellipse cx={3560} cy={980} rx={980} ry={540} fill="url(#chalk-wear-dark)" opacity={0.34} />
      <ChalkEraserClouds x={2410} y={0} width={2390} height={1700} />
      <rect x={0} y={0} width={4800} height={1700} fill="url(#chalk-slate-grain-a)" opacity={0.52} />
      <rect x={0} y={0} width={4800} height={1700} fill="url(#chalk-slate-grain-b)" opacity={0.48} />
      <rect x={0} y={0} width={4800} height={1700} fill="url(#chalk-slate-grain-c)" opacity={0.44} />

      {/* Center board seam / wooden mullion */}
      <rect x={2388} y={0} width={24} height={1700} fill={CHALK_COLORS.woodDark} />
      <rect x={2394} y={0} width={12} height={1700} fill={CHALK_COLORS.woodLight} opacity={0.62} />

      {/* Soft window falloff across the classroom wall and board */}
      <rect x={0} y={0} width={4800} height={1700} fill="url(#chalk-window-light)" opacity={0.26} />

      {/* Chalk tray + powdery chalk residue + chalk sticks + felt eraser */}
      <rect x={-56} y={1700} width={4912} height={72} rx={4} fill={CHALK_COLORS.woodLight} stroke={CHALK_COLORS.woodDark} strokeWidth={5} />
      <rect x={-56} y={1744} width={4912} height={28} fill={CHALK_COLORS.woodDark} opacity={0.65} />
      <rect x={160} y={1702} width={2100} height={8} fill={CHALK_COLORS.white} opacity={0.24} />
      <rect x={2540} y={1702} width={1960} height={8} fill={CHALK_COLORS.white} opacity={0.2} />
      <rect x={460} y={1686} width={118} height={16} rx={5} fill={CHALK_COLORS.white} />
      <rect x={602} y={1688} width={96} height={14} rx={4} fill={CHALK_COLORS.white} opacity={0.92} />
      <rect x={2080} y={1687} width={74} height={15} rx={4} fill={CHALK_COLORS.accent} />
      <rect x={3120} y={1688} width={88} height={14} rx={4} fill={CHALK_COLORS.second} />
      <g transform="translate(2620, 1666)">
        <rect x={0} y={0} width={196} height={24} rx={4} fill="#5c3b20" stroke={CHALK_COLORS.woodDark} strokeWidth={2} />
        <rect x={6} y={22} width={184} height={14} rx={2} fill="#252c28" />
        <rect x={18} y={32} width={160} height={4} fill={CHALK_COLORS.white} opacity={0.45} />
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
  usePreloadTexture('textures/dust.png');
  const {frame, width, height, safeBottom} = useFilm();
  const beamBreath = breathe('chalk-beam', frame, 0.35, 0.28);
  const mote1 = drift('chalk-mote-1', frame, {amp: 24, freq: 0.22});
  const mote2 = drift('chalk-mote-2', frame, {amp: 30, freq: 0.17});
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
            <radialGradient id="chalk-wear-light" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2a4b39" stopOpacity="1" />
              <stop offset="55%" stopColor="#1c3528" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#14261c" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="chalk-wear-dark" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#08110c" stopOpacity="1" />
              <stop offset="60%" stopColor="#0e1b13" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#14261c" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="chalk-eraser-haze" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#d9e4db" stopOpacity="0.18" />
              <stop offset="52%" stopColor="#c7d5c9" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#14261c" stopOpacity="0" />
            </radialGradient>
            <pattern id="chalk-slate-grain-a" width="137" height="137" patternUnits="userSpaceOnUse">
              <rect width="137" height="137" fill="transparent" />
              <circle cx="19" cy="27" r="1.4" fill="#325743" opacity="0.48" />
              <circle cx="67" cy="19" r="1.2" fill="#070e0a" opacity="0.46" />
              <circle cx="113" cy="53" r="1.5" fill="#2e523f" opacity="0.46" />
              <circle cx="38" cy="89" r="1.3" fill="#070e0a" opacity="0.44" />
              <circle cx="94" cy="112" r="1.6" fill="#315440" opacity="0.42" />
              <path d="M 14 68 Q 56 62 96 71" stroke="#284636" strokeWidth="2.0" fill="none" opacity="0.28" />
            </pattern>
            <pattern id="chalk-slate-grain-b" width="211" height="211" patternUnits="userSpaceOnUse">
              <rect width="211" height="211" fill="transparent" />
              <circle cx="31" cy="44" r="1.7" fill="#305440" opacity="0.46" />
              <circle cx="109" cy="28" r="1.4" fill="#070e0a" opacity="0.48" />
              <circle cx="176" cy="79" r="1.8" fill="#345a45" opacity="0.42" />
              <circle cx="52" cy="148" r="1.4" fill="#070e0a" opacity="0.44" />
              <circle cx="144" cy="178" r="1.6" fill="#2c4c3b" opacity="0.44" />
              <path d="M 48 118 Q 108 110 172 124" stroke="#08110c" strokeWidth="2.6" fill="none" opacity="0.28" />
            </pattern>
            <pattern id="chalk-slate-grain-c" width="293" height="293" patternUnits="userSpaceOnUse">
              <rect width="293" height="293" fill="transparent" />
              <circle cx="47" cy="61" r="1.9" fill="#355b46" opacity="0.42" />
              <circle cx="163" cy="43" r="1.6" fill="#060d09" opacity="0.44" />
              <circle cx="249" cy="127" r="1.8" fill="#2e503d" opacity="0.4" />
              <circle cx="88" cy="219" r="1.6" fill="#060d09" opacity="0.42" />
              <circle cx="211" cy="241" r="1.8" fill="#325743" opacity="0.38" />
              <path d="M 76 164 Q 152 174 236 158" stroke="#284636" strokeWidth="2.4" fill="none" opacity="0.26" />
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
          <g pointerEvents="none" opacity={0.2 * beamBreath}>
            <polygon points="0,0 1350,0 2050,1700 300,1700" fill="url(#chalk-window-light)" />
          </g>
          {children}
          <g pointerEvents="none" opacity={0.36}>
            <circle cx={680 + mote1.dx} cy={360 + mote1.dy} r={3.2} fill={CHALK_COLORS.second} opacity={0.45} />
            <circle cx={1420 + mote2.dx} cy={620 + mote2.dy} r={2.6} fill={CHALK_COLORS.white} opacity={0.38} />
            <circle cx={2980 - mote1.dx * 0.8} cy={440 + mote2.dy} r={3} fill={CHALK_COLORS.white} opacity={0.35} />
          </g>
        </svg>
      </div>

      {/* Viewport-level fine chalk dust tooth & overhead classroom lamp falloff (consistent at every zoom) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height: safeBottom,
          backgroundImage: `url("${staticFile('textures/dust.png')}")`,
          backgroundSize: '480px 480px',
          opacity: 0.24,
          mixBlendMode: 'screen',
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
            'radial-gradient(ellipse 68% 58% at 50% 14%, rgba(225, 240, 224, 0.14) 0%, rgba(20, 38, 28, 0) 68%)',
            'radial-gradient(ellipse 84% 78% at 50% 48%, rgba(0, 0, 0, 0) 48%, rgba(4, 10, 7, 0.56) 100%)',
          ].join(', '),
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
