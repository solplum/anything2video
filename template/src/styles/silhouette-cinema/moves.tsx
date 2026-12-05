import React from 'react';
import {
  hashSeed,
  mulberry32,
  SPRING,
  springTo,
  useFilm,
  type ManifestBuilder,
} from '../../core';
import {SILHOUETTE_COLORS} from './palette';

export type SilhouetteSound = 'ember_whoosh' | 'blade_unsheathe' | 'heartbeat_pulse';

export function emitSilhouetteEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: SilhouetteSound; frame: number; gain?: number; pan?: number; duration?: number}>
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.65,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}

export interface SilhouetteActorProps {
  readonly x?: number;
  readonly y?: number;
  readonly scale?: number;
  readonly pose?: 'watcher' | 'stride' | 'salute';
  readonly accentColor?: string;
  readonly rimColor?: string;
  readonly enterFrame?: number;
}

export const SilhouetteActor: React.FC<SilhouetteActorProps> = ({
  x = 1442,
  y = 848,
  scale = 1,
  pose = 'watcher',
  accentColor = SILHOUETTE_COLORS.tealLining,
  rimColor = SILHOUETTE_COLORS.rimGold,
  enterFrame = 1,
}) => {
  const {frame} = useFilm();
  const settle = enterFrame <= 1 ? 1 : springTo(frame, enterFrame, 0, 1, SPRING.gentle);
  const wind = Math.sin(frame * 0.14);
  const wind2 = Math.cos(frame * 0.19);
  const lean = pose === 'stride' ? -7 : pose === 'salute' ? 3 : 0;

  const bodyPath = (ox: number, oy: number) => `
    M ${ox} ${-636 + oy}
    C ${-22 + ox} ${-636 + oy}, ${-34 + ox} ${-619 + oy}, ${-32 + ox} ${-598 + oy}
    L ${-38 + ox} ${-584 + oy}
    L ${-30 + ox} ${-579 + oy}
    L ${-27 + ox} ${-562 + oy}
    L ${-58 + ox} ${-542 + oy}
    C ${-78 + ox} ${-516 + oy}, ${-86 + ox} ${-464 + oy}, ${-90 + ox} ${-410 + oy}
    L ${-108 + ox} ${-344 + oy}
    L ${-180 + ox} ${-200 + wind * 14 + oy}
    Q ${-104 + ox} ${-168 + wind2 * 10 + oy} ${-38 + ox} ${-186 + oy}
    L ${-26 + ox} ${-90 + oy}
    L ${-42 + ox} ${2 + oy}
    L ${-10 + ox} ${2 + oy}
    L ${8 + ox} ${-152 + oy}
    L ${30 + ox} ${-2 + oy}
    L ${64 + ox} ${-2 + oy}
    L ${56 + ox} ${-180 + oy}
    Q ${100 + ox} ${-172 + wind2 * 8 + oy} ${134 + ox} ${-190 + wind * 12 + oy}
    L ${82 + ox} ${-376 + oy}
    C ${86 + ox} ${-458 + oy}, ${70 + ox} ${-526 + oy}, ${42 + ox} ${-552 + oy}
    L ${26 + ox} ${-574 + oy}
    C ${34 + ox} ${-608 + oy}, ${23 + ox} ${-636 + oy}, ${ox} ${-636 + oy}
    Z
  `;

  const tailPath = (ox: number, oy: number) => `
    M ${24 + ox} ${-614 + oy}
    Q ${103 + ox + wind * 16} ${-644 + oy + wind2 * 10} ${193 + ox + wind * 24} ${-600 + oy + wind2 * 14}
    Q ${116 + ox + wind * 10} ${-600 + oy + wind2 * 6} ${26 + ox} ${-594 + oy}
    Z
  `;

  return (
    <g transform={`translate(${x}, ${y + (1 - settle) * 28}) scale(${scale}) rotate(${lean})`} opacity={settle}>
      <defs>
        <filter id="sc-actor-halo" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="24" />
        </filter>
      </defs>
      <ellipse cx={-8} cy={-370} rx={210} ry={255} fill="#E86B1A" opacity={0.42} filter="url(#sc-actor-halo)" />
      <path d={bodyPath(-4, -2)} fill={rimColor} opacity={0.95} />
      <path d={tailPath(-3, -2)} fill={rimColor} opacity={0.92} />
      <path d={bodyPath(0, 0)} fill="#0D151E" />
      <path d={tailPath(0, 0)} fill="#0D151E" />
      <path
        d={`M -98 -340 L -162 ${-204 + wind * 12} Q -102 ${-180 + wind2 * 8} -50 -194 L -46 -328 Z`}
        fill={accentColor}
        opacity={0.92}
      />
      <line x1={-94} y1={-604} x2={118} y2={-220} stroke="#090F17" strokeWidth={10} strokeLinecap="round" />
      <line x1={-96} y1={-604} x2={115} y2={-220} stroke={rimColor} strokeWidth={2} opacity={0.72} />
    </g>
  );
};

export interface EmberFieldProps {
  readonly count?: number;
  readonly seed?: string;
  readonly color?: string;
}

export const EmberField: React.FC<EmberFieldProps> = ({
  count = 36,
  seed = 'silhouette-embers',
  color = '#FFD27A',
}) => {
  const {frame} = useFilm();
  const particles = React.useMemo(() => {
    const rng = mulberry32(hashSeed('ember-field', seed, count));
    return Array.from({length: count}, (_, i) => ({
      x: rng() * 1920,
      y: 90 + rng() * 760,
      r: i < Math.floor(count * 0.28) ? 18 + rng() * 42 : 2.2 + rng() * 4.2,
      bokeh: i < Math.floor(count * 0.28),
      vx: 0.7 + rng() * 1.5,
      vy: -0.6 - rng() * 1.5,
      phase: rng() * Math.PI * 2,
      alpha: i < Math.floor(count * 0.28) ? 0.16 + rng() * 0.22 : 0.45 + rng() * 0.45,
    }));
  }, [count, seed]);

  return (
    <g>
      <defs>
        <filter id="sc-ember-bokeh" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
      </defs>
      {particles.map((e, i) => {
        const ex = (((e.x + frame * e.vx) % 1980) + 1980) % 1980 - 30;
        const ey = (((e.y + frame * e.vy) % 880) + 880) % 880;
        const pulse = 0.72 + 0.28 * Math.sin(frame * 0.1 + e.phase);
        return (
          <circle
            key={i}
            cx={ex}
            cy={ey}
            r={e.r}
            fill={e.bokeh ? '#F5B256' : color}
            opacity={e.alpha * pulse}
            filter={e.bokeh ? 'url(#sc-ember-bokeh)' : undefined}
          />
        );
      })}
    </g>
  );
};

export interface MemoryGlowFigureProps {
  readonly x: number;
  readonly y: number;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly glowColor?: string;
}

export const MemoryGlowFigure: React.FC<MemoryGlowFigureProps> = ({
  x,
  y,
  startFrame,
  endFrame,
  glowColor = '#FFCA6B',
}) => {
  const {frame} = useFilm();
  if (frame < startFrame || frame > endFrame) return null;
  const fadeIn = springTo(frame, startFrame, 0, 1, SPRING.gentle);
  const shimmer = 0.78 + 0.22 * Math.sin(frame * 0.12);
  return (
    <g transform={`translate(${x}, ${y})`} opacity={fadeIn * shimmer}>
      <defs>
        <radialGradient id="sc-mem-aura" cx="0.5" cy="0.45" r="0.55">
          <stop offset="0%" stopColor={glowColor} stopOpacity="0.88" />
          <stop offset="55%" stopColor="#E88628" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#E88628" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={-160} rx={155} ry={220} fill="url(#sc-mem-aura)" />
      <path
        d="M0 -310 C-24 -310 -34 -288 -26 -262 L-56 -220 L-76 -110 L-44 -110 L-36 -20 L36 -20 L44 -110 L76 -110 L56 -220 L26 -262 C34 -288 24 -310 0 -310 Z"
        fill="#FFF3D2"
        opacity={0.78}
      />
    </g>
  );
};

export interface ShutterWindowLightProps {
  readonly cx?: number;
  readonly cy?: number;
  readonly radius?: number;
  readonly beamAngle?: number;
}

export const ShutterWindowLight: React.FC<ShutterWindowLightProps> = ({
  cx = 960,
  cy = 340,
  radius = 220,
  beamAngle = 0,
}) => {
  const {frame} = useFilm();
  const breath = 1 + 0.03 * Math.sin(frame * 0.06);
  return (
    <g transform={`rotate(${beamAngle}, ${cx}, ${cy})`}>
      <defs>
        <linearGradient id="sc-win-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DCE8F8" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#1B2A42" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cy} r={radius * breath} fill="#C6DCF4" opacity={0.22} />
      <polygon
        points={`${cx - radius * 0.72},${cy} ${cx + radius * 0.72},${cy} ${cx + radius * 1.9},${cy + 580} ${cx - radius * 1.9},${cy + 580}`}
        fill="url(#sc-win-beam)"
      />
      <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke="#0B1320" strokeWidth={8} />
      <line x1={cx} y1={cy - radius} x2={cx} y2={cy + radius} stroke="#0B1320" strokeWidth={8} />
    </g>
  );
};
