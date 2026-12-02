import React from 'react';
import {Vignette, cameraCssTransform, mulberry32, useFilm, type CameraState} from '../../core';
import {DARK_TECH_COLORS} from './palette';

interface DustMote {
  x: number;
  y: number;
  r: number;
  speedX: number;
  speedY: number;
  alpha: number;
  amber: boolean;
}

function buildDustMotes(worldWidth: number, worldHeight: number): DustMote[] {
  const rng = mulberry32(42071);
  const motes: DustMote[] = [];
  for (let i = 0; i < 42; i++) {
    motes.push({
      x: rng() * worldWidth,
      y: rng() * worldHeight,
      r: 1.4 + rng() * 2.4,
      speedX: (rng() - 0.5) * 0.55,
      speedY: -0.25 - rng() * 0.45,
      alpha: 0.18 + rng() * 0.36,
      amber: i % 7 === 0,
    });
  }
  return motes;
}

const GRID_GEOMETRY_BUDGET = 10_000;

export const DarkTechStage: React.FC<{
  cam: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  gridStep?: number;
  children: React.ReactNode;
}> = ({cam, worldWidth = 3400, worldHeight = 1900, gridStep = 180, children}) => {
  const {frame} = useFilm();
  if (!Number.isFinite(gridStep) || gridStep <= 0) throw new Error('gridStep must be finite and positive');
  if (!Number.isFinite(worldWidth) || worldWidth <= 0) throw new Error('worldWidth must be finite and positive');
  if (!Number.isFinite(worldHeight) || worldHeight <= 0) throw new Error('worldHeight must be finite and positive');
  const columns = Math.max(0, Math.ceil(worldWidth / gridStep) - 1);
  const rows = Math.max(0, Math.ceil(worldHeight / gridStep) - 1);
  const marks = Math.floor(columns / 2) * Math.floor(rows / 2);
  const geometryCount = columns + rows + marks;
  if (!Number.isFinite(geometryCount) || geometryCount > GRID_GEOMETRY_BUDGET) {
    throw new Error(`gridStep exceeds the grid geometry budget of ${GRID_GEOMETRY_BUDGET}`);
  }
  const motes = React.useMemo(() => buildDustMotes(worldWidth, worldHeight), [worldWidth, worldHeight]);

  const vLines = Array.from({length: columns}, (_, i) => (i + 1) * gridStep);
  const hLines = Array.from({length: rows}, (_, i) => (i + 1) * gridStep);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: DARK_TECH_COLORS.abyss,
        backgroundImage: `radial-gradient(ellipse 84% 72% at 50% 44%, #162442 0%, ${DARK_TECH_COLORS.stage} 54%, ${DARK_TECH_COLORS.abyss} 92%)`,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: worldWidth,
          height: worldHeight,
          transformOrigin: '0 0',
          transform: cameraCssTransform(cam, 1920, 1080),
        }}
      >
        {/* World horizon grid & atmospheric volumetric dust */}
        <svg
          width={worldWidth}
          height={worldHeight}
          viewBox={`0 0 ${worldWidth} ${worldHeight}`}
          style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
        >
          <defs>
            <radialGradient id="dt-floor-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={DARK_TECH_COLORS.cyan} stopOpacity="0.22" />
              <stop offset="60%" stopColor={DARK_TECH_COLORS.cyan} stopOpacity="0.07" />
              <stop offset="100%" stopColor={DARK_TECH_COLORS.cyan} stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx={worldWidth * 0.5} cy={worldHeight * 0.48} rx={worldWidth * 0.46} ry={worldHeight * 0.38} fill="url(#dt-floor-glow)" />

          {vLines.map((gx) => (
            <line key={`v-${gx}`} x1={gx} y1={0} x2={gx} y2={worldHeight} stroke="rgba(45, 226, 230, 0.13)" strokeWidth={1.2} />
          ))}
          {hLines.map((gy) => (
            <line key={`h-${gy}`} x1={0} y1={gy} x2={worldWidth} y2={gy} stroke="rgba(45, 226, 230, 0.13)" strokeWidth={1.2} />
          ))}
          {vLines
            .filter((_, i) => i % 2 === 1)
            .map((gx) =>
              hLines
                .filter((_, j) => j % 2 === 1)
                .map((gy) => (
                  <path
                    key={`x-${gx}-${gy}`}
                    d={`M ${gx - 5} ${gy} L ${gx + 5} ${gy} M ${gx} ${gy - 5} L ${gx} ${gy + 5}`}
                    stroke="rgba(45, 226, 230, 0.22)"
                    strokeWidth={1.2}
                  />
                ))
            )}

          {motes.map((m, idx) => {
            const mx = ((m.x + frame * m.speedX) % worldWidth + worldWidth) % worldWidth;
            const my = ((m.y + frame * m.speedY) % worldHeight + worldHeight) % worldHeight;
            return (
              <circle
                key={idx}
                cx={mx.toFixed(1)}
                cy={my.toFixed(1)}
                r={m.r.toFixed(1)}
                fill={m.amber ? DARK_TECH_COLORS.amber : DARK_TECH_COLORS.cyan}
                opacity={(m.alpha * (0.75 + 0.25 * Math.sin(frame * 0.05 + idx))).toFixed(2)}
              />
            );
          })}
        </svg>

        {children}
      </div>

      <Vignette strength={0.46} color="rgba(2, 4, 9, 1)" />
    </div>
  );
};
