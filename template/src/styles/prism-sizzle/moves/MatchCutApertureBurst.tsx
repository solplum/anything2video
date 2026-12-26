import React from 'react';
import {
  EASE,
  FONT_MONO,
  FONT_NUM,
  FONT_SANS,
  chromaticShiftOffsets,
  clamp01,
  evalBeatPulse,
  evalBeatSegment,
  seg,
  shockwaveRing,
  useFilm,
  velocityStretch,
  type BeatCueKind,
  type BeatGrid,
} from '../../../core';
import {PrismMediaPlate, assertUniqueAudibleVideoSlots, resolvePrismMedia} from '../media';
import {PRISM_COLORS, type PrismPolarity} from '../palette';
import {DEFAULT_MATCH_BEATS, type MatchCutBeat} from './shared';
import {estimatePrismTextUnits} from './bentoTiles';

export type {MatchCutBeat};

export interface MatchCutApertureBurstProps {
  startFrame: number;
  endFrame: number;
  beats?: ReadonlyArray<MatchCutBeat>;
  beatKind?: BeatCueKind | 'auto';
  beatSync?: boolean;
}


export function getMatchCutPolarity(
  frame: number,
  startFrame: number,
  endFrame: number,
  beats: ReadonlyArray<MatchCutBeat> = DEFAULT_MATCH_BEATS,
  beatGrid?: BeatGrid | null,
  beatKind: BeatCueKind | 'auto' = 'auto',
): PrismPolarity {
  if (frame < startFrame || frame > endFrame) return 'obsidian';
  const segState = evalBeatSegment(frame, startFrame, endFrame, beats.length, beatGrid, {kind: beatKind});
  return beats[segState.index].polarity;
}

/**
 * Rapid beat-synced match-cut polarity burst around a screen-locked central aperture reticle.
 */
export const MatchCutApertureBurst: React.FC<MatchCutApertureBurstProps> = ({
  startFrame,
  endFrame,
  beats = DEFAULT_MATCH_BEATS,
  beatKind = 'auto',
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, time, assetsManifest} = useFilm();
  for (const beat of beats) {
    if (beat.media) resolvePrismMedia(assetsManifest, beat.media, fps);
  }
  if (frame < startFrame || frame > endFrame) return null;

  const useGrid = beatSync ? time.beatGrid : null;
  const segState = evalBeatSegment(frame, startFrame, endFrame, beats.length, useGrid, {kind: beatKind});
  const idx = segState.index;
  const segLocal = segState.segmentLocal;
  const segLen = segState.segmentLength;
  const segStart = frame - segLocal;
  const segEnd = segStart + segLen - 1;
  const active = beats[idx];

  const cx = width * 0.5;
  const cy = safeBottom * 0.5;
  const reticleR = Math.round(Math.min(width, safeBottom) * 0.23);
  const stretch = velocityStretch(28 * (1 - clamp01(segLocal / Math.max(1, segLen))), 0, {
    gain: 0.012,
    maxStretch: 1.22,
  });
  const shock = shockwaveRing(segLocal, 0, {
    durationFrames: Math.max(6, Math.round(segLen * 0.8)),
    baseRadius: reticleR * 0.45,
    maxRadius: reticleR * 2.1,
    maxStroke: 10,
  });
  const beatPulse = 1 - clamp01(segLocal / 8);

  const fg =
    active.polarity === 'chalk'
      ? PRISM_COLORS.cobalt
      : active.polarity === 'lime'
        ? PRISM_COLORS.ink
        : idx === beats.length - 1
          ? PRISM_COLORS.magenta
          : PRISM_COLORS.lime;
  const sub = active.polarity === 'chalk' || active.polarity === 'lime' ? PRISM_COLORS.ink : PRISM_COLORS.white;
  const baseWordSize = 144;
  const wordUnits = estimatePrismTextUnits(active.word, 1.12, 0.8);
  const fittedWordSize = Math.floor((width * 0.78) / (1.22 * wordUnits));
  const wordSize = Math.max(44, Math.min(baseWordSize, fittedWordSize));
  const hasCjkWord = /[\u2e80-\u9fff\uf900-\ufaff]/.test(active.word);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {active.media && (
        <div style={{position: 'absolute', inset: 0}}>
          <PrismMediaPlate
            slot={{...active.media, scrim: active.media.scrim ?? 0.56}}
            width={width}
            height={safeBottom}
            radius={0}
            beatPulse={beatPulse}
            zoomProgress={segState.segmentProgress}
            startFrame={segStart}
            endFrame={segEnd}
          />
        </div>
      )}
      <svg width={width} height={safeBottom} viewBox={`0 0 ${width} ${safeBottom}`} style={{position: 'absolute', inset: 0}}>
        {active.motif === 'grid' &&
          Array.from({length: 12}, (_, i) => (
            <line
              key={i}
              x1={i * (width / 10)}
              y1={0}
              x2={i * (width / 10) - 220}
              y2={safeBottom}
              stroke={PRISM_COLORS.lime}
              strokeOpacity={0.18}
              strokeWidth={3}
            />
          ))}
        {active.motif === 'radar' &&
          [0.75, 1.2, 1.65, 2.1].map((mult, i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={reticleR * mult + segLocal * 4.5}
              fill="none"
              stroke={PRISM_COLORS.cobalt}
              strokeOpacity={0.28}
              strokeWidth={3}
            />
          ))}
        {active.motif === 'bars' &&
          Array.from({length: 8}, (_, i) => (
            <rect
              key={i}
              x={(width / 8) * i + 24}
              y={safeBottom * (i % 2 === 0 ? 0.16 : 0.78)}
              width={width / 12}
              height={14}
              fill={PRISM_COLORS.ink}
              opacity={0.24}
            />
          ))}
        {shock.active && (
          <circle
            cx={cx}
            cy={cy}
            r={shock.radius}
            fill="none"
            stroke={fg}
            strokeWidth={shock.strokeWidth}
            opacity={shock.opacity}
          />
        )}
        <circle cx={cx} cy={cy} r={reticleR} fill="none" stroke={fg} strokeWidth={5} opacity={0.92} />
        <circle cx={cx} cy={cy} r={reticleR + 26} fill="none" stroke={fg} strokeWidth={1.5} strokeDasharray="12 10" />
      </svg>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: '0 64px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${stretch.sx.toFixed(3)}, ${stretch.sy.toFixed(3)})`,
        }}
      >
        <div
          style={{
            fontFamily: /[\u2e80-\u9fff]/.test(active.tag) ? FONT_SANS : FONT_MONO,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '0.22em',
            color: sub,
            marginBottom: 14,
            whiteSpace: 'nowrap',
          }}
        >
          {active.tag}
        </div>
        <div
          style={{
            fontFamily: hasCjkWord ? FONT_SANS : FONT_NUM,
            fontSize: wordSize,
            fontWeight: 900,
            letterSpacing: hasCjkWord ? '0.04em' : '0.06em',
            color: fg,
            lineHeight: 1.04,
            whiteSpace: 'nowrap',
          }}
        >
          {active.word}
        </div>
      </div>
    </div>
  );
};
