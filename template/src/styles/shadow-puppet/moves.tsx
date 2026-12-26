import React from 'react';
import {SPRING, fbm1, seg, springStep, useFilm, type ManifestBuilder} from '../../core';
import {SHADOW_COLORS} from './palette';
import {DEFAULT_PUPPET_LAMP, PuppetScreenStage, type PuppetLamp} from './stage';

type ShadowSound = 'screen_rustle' | 'wood_clack' | 'gong_hit' | 'drum_roll';

const gains = {screen_rustle: 0.47, wood_clack: 0.53, gong_hit: 0.65, drum_roll: 0.59};

export function emitShadowMoveEvent(manifest: ManifestBuilder, type: ShadowSound, frame: number, pan = 0): void {
  manifest.event({type, frame, pan, gain: gains[type]});
}

export const LampShiftTransition: React.FC<{
  startFrame: number;
  endFrame: number;
  from?: PuppetLamp;
  to: PuppetLamp;
  children: React.ReactNode;
}> = ({startFrame, endFrame, from = DEFAULT_PUPPET_LAMP, to, children}) => {
  const {frame, fps = 30} = useFilm();
  const spanSec = Math.max(0.4, (endFrame - startFrame) / fps);
  const rawSec = frame <= startFrame ? 0 : (frame - startFrame) / fps;
  // Scale elapsed time so SPRING.gentle reaches settle across the requested span with gentle overshoot inertia
  const p = frame <= startFrame ? 0 : springStep((rawSec / spanSec) * 1.15, SPRING.gentle);
  const breath = 0.008 * fbm1('lamp-shift-breath', frame / 24, 2);
  const lamp = {
    x: from.x + (to.x - from.x) * p + breath,
    y: from.y + (to.y - from.y) * p + breath * 0.6,
    intensity: (from.intensity ?? 1) * (1 - p) + (to.intensity ?? 1) * p,
  };
  return <PuppetScreenStage lamp={lamp}>{children}</PuppetScreenStage>;
};

export const PercussionPulseRing: React.FC<{
  startFrame: number;
  sound?: 'gong_hit' | 'drum_roll';
  x?: number;
  y?: number;
  durationFrames?: number;
}> = ({startFrame, sound = 'gong_hit', x, y, durationFrames}) => {
  const {frame, fps, width, safeBottom} = useFilm();
  const duration = durationFrames ?? Math.round((sound === 'gong_hit' ? 0.94 : 0.43) * fps);
  const hits = sound === 'gong_hit' ? [0] : [0, 0.23, 0.50, 0.88].map((onset) => Math.round(onset * 0.64 * fps));
  const radius = Math.min(width, safeBottom) * 0.76;
  const cx = x ?? width * 0.5;
  const cy = y ?? safeBottom * 0.5;
  if (frame < startFrame || frame >= startFrame + duration + hits[hits.length - 1]) return null;

  return (
    <svg width={width} height={safeBottom} aria-hidden="true" style={{position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none'}}>
      {hits.flatMap((offset) => {
        const elapsed = frame - startFrame - offset;
        if (elapsed < 0 || elapsed >= duration) return [];
        const p = elapsed / duration;
        const rx = 24 + radius * p;
        const ry = 19 + radius * p * 0.78;
        return (
          <g key={offset} fill="none" opacity={Number(((1 - p) ** 2).toFixed(3))}>
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} stroke={SHADOW_COLORS.wood} strokeWidth={2.8 - p} />
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx + 5}
              ry={ry + 4}
              stroke={SHADOW_COLORS.brassHighlight}
              strokeWidth={2.2}
              strokeDasharray="23 4 5 8"
            />
            {sound === 'gong_hit' && (
              <ellipse
                cx={cx}
                cy={cy}
                rx={rx * 0.68}
                ry={ry * 0.68}
                stroke={SHADOW_COLORS.crimson}
                strokeWidth={1.6}
                strokeDasharray="10 14"
                opacity={0.7}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};
