import React from 'react';
import {easeOutCubic, FONT_SANS, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../core';
import {emitJojoMoveEvent} from './moves';
import {useMangaFrame, useMangaPalette} from './stage';

interface SlamTiming {
  startFrame: number;
  toFrame: number;
  impactFrames?: number;
}

const impactEnd = ({startFrame, toFrame, impactFrames = 12}: SlamTiming) =>
  Math.min(startFrame + impactFrames, toFrame);

export const OnomatopoeiaSlam: React.FC<
  SlamTiming & {
    text: string;
    x?: number;
    y?: number;
    size?: number;
    tilt?: number;
    children?: React.ReactNode;
  }
> = ({text, x, y, size, tilt = -10, children, ...timing}) => {
  const {width, safeBottom} = useFilm();
  const frame = useMangaFrame();
  const colors = useMangaPalette();
  const {startFrame, toFrame} = timing;
  const active = frame >= startFrame && frame <= toFrame;
  const elapsed = frame - startFrame;
  const p = active ? seg(frame, startFrame, impactEnd(timing)) : 1;
  const damping = (1 - p) ** 2;
  const joltX = 22 * damping * Math.cos(elapsed * 2.35);
  const joltY = -14 * damping * Math.cos(elapsed * 2.95);
  const entrySpring = springTo(frame, startFrame, 0.72, 1.0, SPRING.bouncy);
  const afterPulse = active && elapsed > 12 ? 1 + 0.024 * Math.sin(elapsed * 0.35) : 1;
  const hitScale = (entrySpring + damping * 0.16 * Math.sin(elapsed * 1.4)) * afterPulse;
  const extrusion = Array.from({length: 7}, (_, i) => {
    const d = 2 + i * 2;
    return `${-d / 2}px ${d}px 0 ${i < 4 ? colors.ink : colors.counter}`;
  }).join(', ');

  return (
    <>
      {children && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: active ? `translate(${joltX}px, ${joltY}px)` : undefined,
          }}
        >
          {children}
        </div>
      )}
      {active && (
        <div
          style={{
            position: 'absolute',
            left: x ?? width * 0.19,
            top: y ?? safeBottom * 0.25,
            transform: `translate(${-30 * damping}px, ${8 * damping}px) rotate(${tilt}deg) skewX(-10deg) scale(${hitScale})`,
            transformOrigin: 'left center',
            fontFamily: FONT_SANS,
            fontSize: size ?? Math.min(154, width * 0.14),
            fontWeight: 900,
            lineHeight: 1.08,
            letterSpacing: '-0.045em',
            whiteSpace: 'nowrap',
            color: colors.accent,
            WebkitTextStroke: `7px ${colors.ink}`,
            paintOrder: 'stroke fill',
            textShadow: extrusion,
            pointerEvents: 'none',
          }}
        >
          {text}
        </div>
      )}
    </>
  );
};

export function emitJojoTextEvents(
  manifest: ManifestBuilder,
  options: SlamTiming & {
    id: string;
    text: string;
    box: [number, number, number, number];
    fontSize: number;
    pan?: number;
    sound?: 'manga_slam' | 'none';
  },
): void {
  const {id, text, box, fontSize, startFrame, toFrame, pan, sound = 'manga_slam'} = options;
  manifest.text({id, text, box, fontSize, fromFrame: startFrame, writeEndFrame: impactEnd(options), toFrame});
  if (sound !== 'none') emitJojoMoveEvent(manifest, sound, startFrame, pan);
}

const defaultGlyphs = [
  {x: 0.03, y: 0.07, size: 1.05, delay: 0, tilt: -14},
  {x: 0.39, y: 0.08, size: 0.88, delay: 14, tilt: 9},
  {x: 0.88, y: 0.09, size: 1.24, delay: 8, tilt: 12},
  {x: 0.89, y: 0.72, size: 1.1, delay: 22, tilt: -10},
  {x: 0.04, y: 0.74, size: 0.92, delay: 32, tilt: -12},
] as const;

export const MenacingAura: React.FC<{
  startFrame: number;
  toFrame: number;
  glyph?: 'ゴ' | '咚';
  slots?: ReadonlyArray<{x: number; y: number; size: number; delay: number; tilt: number}>;
}> = ({startFrame, toFrame, glyph = 'ゴ', slots = defaultGlyphs}) => {
  const frame = useMangaFrame();
  const {width, safeBottom} = useFilm();
  const colors = useMangaPalette();
  if (frame < startFrame || frame > toFrame) return null;
  const segment =
    easeOutCubic(seg(frame, startFrame, startFrame + 8)) *
    easeOutCubic(1 - seg(frame, toFrame - 7, toFrame));
  return (
    <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {slots.map(({x, y, size, delay, tilt}, i) => {
        const p = ((frame - startFrame + delay) % 72) / 72;
        const floatY = (y - 0.06 * p) * safeBottom;
        const vis = (0.86 + 0.14 * Math.sin(Math.PI * p)) * segment;
        return (
          <span
            key={i}
            style={{
              position: 'absolute',
              left: x * width,
              top: floatY,
              transform: `rotate(${tilt + 4 * Math.sin(2 * Math.PI * p)}deg) skewX(-13deg)`,
              opacity: vis,
              fontFamily: FONT_SANS,
              fontSize: Math.min(width, safeBottom) * 0.128 * size,
              fontWeight: 900,
              lineHeight: 1,
              color: i % 2 === 0 ? colors.sfxFill : colors.sfxEdge,
              WebkitTextStroke: `7px ${colors.ink}`,
              paintOrder: 'stroke fill',
              textShadow: `-6px 6px 0 ${colors.ink}, -11px 11px 0 ${colors.field}`,
            }}
          >
            {glyph}
          </span>
        );
      })}
    </div>
  );
};
