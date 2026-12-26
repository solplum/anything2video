import React from 'react';
import {
  EASE,
  FONT_MONO,
  FONT_NUM,
  FONT_SANS,
  FONT_SERIF,
  SPRING,
  chromaticShiftOffsets,
  evalBeatPulse,
  pickBeatHitFrame,
  seg,
  shutterSamples,
  springImpulse,
  springTo,
  useFilm,
  velocityStretch,
} from '../../../core';
import {PrismMediaPlate, resolvePrismMedia, type PrismMediaSlot} from '../media';
import {PRISM_COLORS, type PrismPolarity} from '../palette';
import {estimatePrismTextUnits} from './bentoTiles';

export interface ChromaticSlamTitleProps {
  startFrame: number;
  endFrame: number;
  title: string;
  subtitle?: string;
  backdropMedia?: PrismMediaSlot;
  slamFrame?: number;
  beatSync?: boolean;
}

/**
 * B-backbone hero slam with shutterSamples motion echoes, diagonal prism beam, and RGB chromatic aberration.
 */
export const ChromaticSlamTitle: React.FC<ChromaticSlamTitleProps> = ({
  startFrame,
  endFrame,
  title,
  subtitle = 'NEXT-GEN LAUNCH // 2026',
  backdropMedia,
  slamFrame,
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, time, assetsManifest} = useFilm();
  if (backdropMedia) resolvePrismMedia(assetsManifest, backdropMedia, fps);
  if (frame < startFrame || frame > endFrame) return null;

  const useGrid = beatSync ? time.beatGrid : null;
  const onsetFrame =
    slamFrame ??
    (useGrid
      ? pickBeatHitFrame(useGrid, startFrame, Math.min(endFrame, startFrame + 24), 0.15, {
          kind: 'auto',
          marginFrames: 0,
        }).frame
      : startFrame + 2);
  const pulseState = useGrid
    ? evalBeatPulse(frame, startFrame, endFrame, useGrid, {kind: 'beat', decayFrames: 8})
    : null;
  const beatPulse = pulseState?.pulse ?? 0;

  const evalX = (f: number) => width * 0.5 - (1 - springTo(f, onsetFrame, 0, 1, SPRING.stamp)) * (width * 0.08);
  const samples = shutterSamples(frame, {shutterAngle: 200, samples: 5});
  const chroma = chromaticShiftOffsets(
    9 * (1 - EASE.emphasizedDecel(seg(frame, onsetFrame + 1, onsetFrame + 20))) + beatPulse * 3.5,
    -12,
  );
  const slashProg = EASE.emphasizedDecel(seg(frame, startFrame, Math.max(startFrame + 8, onsetFrame + 14)));
  const enterAlpha = EASE.emphasizedDecel(seg(frame, startFrame, Math.max(startFrame + 3, onsetFrame + 1)));
  const subAlpha = EASE.emphasizedDecel(seg(frame, onsetFrame + 6, onsetFrame + 18));
  const fadeOut = 1 - EASE.emphasizedAccel(seg(frame, endFrame - 7, endFrame));

  const hasCjkTitle = /[\u2e80-\u9fff]/.test(title);
  const titleFont = hasCjkTitle ? FONT_SANS : FONT_NUM;
  const baseTitleSize = 160;
  const fittedSize = Math.floor((width * 0.78) / estimatePrismTextUnits(title, 1.12, 0.84));
  const titleSize = Math.max(40, Math.min(baseTitleSize, fittedSize));
  const titleTracking = title.length > 10 || hasCjkTitle ? '0.04em' : '0.08em';
  const titleTop = safeBottom * 0.5 - titleSize * 0.62;

  return (
    <div style={{position: 'absolute', inset: 0, opacity: enterAlpha * fadeOut}}>
      {backdropMedia && (
        <div style={{position: 'absolute', inset: 0, opacity: 0.42 + beatPulse * 0.12}}>
          <PrismMediaPlate
            slot={{...backdropMedia, scrim: backdropMedia.scrim ?? 0.72}}
            width={width}
            height={safeBottom}
            radius={0}
            beatPulse={beatPulse}
            zoomProgress={seg(frame, startFrame, endFrame)}
            startFrame={startFrame}
            endFrame={endFrame}
          />
        </div>
      )}
      <div
        style={{
          position: 'absolute',
          left: -width * 0.15,
          top: safeBottom * 0.44,
          width: width * 1.35 * slashProg,
          height: 16,
          background: `linear-gradient(90deg, ${PRISM_COLORS.cobalt}, ${PRISM_COLORS.lime}, ${PRISM_COLORS.magenta})`,
          transform: 'rotate(-13deg)',
          opacity: 0.84 + beatPulse * 0.16,
        }}
      />

      {samples.map((s, idx) => {
        const sx = evalX(s.frame);
        const isHead = idx === samples.length - 1;
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: titleTop,
              textAlign: 'center',
              transform: `translateX(${(sx - width * 0.5).toFixed(1)}px)`,
              opacity: isHead ? 1 : s.weight * 0.42,
            }}
          >
            {isHead ? (
              <div style={{position: 'relative', display: 'inline-block', whiteSpace: 'nowrap'}}>
                <span
                  style={{
                    position: 'absolute',
                    left: chroma.rx,
                    top: chroma.ry,
                    fontFamily: titleFont,
                    fontSize: titleSize,
                    fontWeight: 900,
                    letterSpacing: titleTracking,
                    color: PRISM_COLORS.magenta,
                    opacity: 0.72,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {title}
                </span>
                <span
                  style={{
                    position: 'absolute',
                    left: chroma.bx,
                    top: chroma.by,
                    fontFamily: titleFont,
                    fontSize: titleSize,
                    fontWeight: 900,
                    letterSpacing: titleTracking,
                    color: PRISM_COLORS.lime,
                    opacity: 0.72,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {title}
                </span>
                <span
                  style={{
                    position: 'relative',
                    fontFamily: titleFont,
                    fontSize: titleSize,
                    fontWeight: 900,
                    letterSpacing: titleTracking,
                    color: PRISM_COLORS.white,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {title}
                </span>
              </div>
            ) : (
              <span
                style={{
                  fontFamily: titleFont,
                  fontSize: titleSize,
                  fontWeight: 900,
                  letterSpacing: titleTracking,
                  color: PRISM_COLORS.lime,
                  whiteSpace: 'nowrap',
                }}
              >
                {title}
              </span>
            )}
          </div>
        );
      })}

      <div
        style={{
          position: 'absolute',
          left: 40,
          right: 40,
          top: titleTop + titleSize + 36,
          textAlign: 'center',
          fontFamily: /[\u2e80-\u9fff]/.test(subtitle) ? FONT_SANS : FONT_MONO,
          fontSize: 22,
          fontWeight: /[\u2e80-\u9fff]/.test(subtitle) ? 700 : undefined,
          letterSpacing: /[\u2e80-\u9fff]/.test(subtitle) ? '0.16em' : '0.26em',
          color: PRISM_COLORS.lime,
          opacity: subAlpha,
          whiteSpace: 'nowrap',
        }}
      >
        {subtitle}
      </div>
    </div>
  );
};
