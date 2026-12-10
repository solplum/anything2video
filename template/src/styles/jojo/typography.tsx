import React from 'react';
import {
  anticipateOvershoot,
  boil,
  easeOutCubic,
  followChain,
  FONT_SANS,
  laggedWave,
  seg,
  SPRING,
  useFilm,
  velocityStretch,
  type ManifestBuilder,
} from '../../core';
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
  const {width, height, safeBottom} = useFilm();
  const frame = useMangaFrame();
  const colors = useMangaPalette();
  const {startFrame, toFrame} = timing;
  const active = frame >= startFrame && frame <= toFrame;
  const elapsed = frame - startFrame;
  const baseTop = y ?? safeBottom * 0.25;
  const portrait = height > width;
  // Keep vertical entry trajectory within visible top bounds when placed near the top edge in 9:16.
  const entryDropY = portrait && baseTop < 90 ? 18 : -64;
  const p = active ? seg(frame, startFrame, impactEnd(timing)) : 1;
  const damping = (1 - p) ** 2;
  const joltX = 24 * damping * Math.cos(elapsed * 2.4);
  const joltY = -16 * damping * Math.cos(elapsed * 3.0);
  const glyphs = Array.from(text);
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
            display: 'flex',
            alignItems: 'baseline',
            transform: `rotate(${tilt}deg)`,
            transformOrigin: 'left center',
            pointerEvents: 'none',
          }}
        >
          {glyphs.map((ch, idx) => {
            const gStart = startFrame + idx * 1.1;
            const gEnd = gStart + 12;
            const gp = anticipateOvershoot(frame, gStart, gEnd, {
              pullback: 0.14,
              anticipateRatio: 0.2,
              springCfg: SPRING.stamp,
            });
            const prevGp = anticipateOvershoot(frame - 1, gStart, gEnd, {
              pullback: 0.14,
              anticipateRatio: 0.2,
              springCfg: SPRING.stamp,
            });
            const flyX = (1 - gp) * -14;
            const flyY = (1 - gp) * entryDropY;
            const prevFlyX = (1 - prevGp) * -14;
            const prevFlyY = (1 - prevGp) * -64;
            const stretch = velocityStretch(flyX - prevFlyX, flyY - prevFlyY, {
              gain: 0.015,
              maxStretch: 1.32,
              threshold: 2.5,
            });
            const shear = -10 - (stretch.sx - 1) * 20;
            const afterPulse = elapsed > 12 ? 1 + 0.022 * Math.sin(elapsed * 0.35 + idx * 0.4) : 1;
            const scaleBase = (0.78 + 0.22 * gp) * (1 + laggedWave(frame, startFrame, idx, glyphs.length, 10, 0.24) * 0.05) * afterPulse;

            return (
              <span
                key={idx}
                style={{
                  display: 'inline-block',
                  transform: `translate(${flyX.toFixed(1)}px, ${flyY.toFixed(1)}px) skewX(${shear.toFixed(1)}deg) scale(${(scaleBase * stretch.sy).toFixed(4)}, ${(scaleBase * stretch.sx).toFixed(4)})`,
                  transformOrigin: 'center bottom',
                  fontFamily: FONT_SANS,
                  fontSize: size ?? Math.min(154, width * 0.14),
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: '-0.045em',
                  whiteSpace: 'pre',
                  color: colors.accent,
                  WebkitTextStroke: `7px ${colors.ink}`,
                  paintOrder: 'stroke fill',
                  textShadow: extrusion,
                }}
              >
                {ch}
              </span>
            );
          })}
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
        const evalGlyph = (f: number) => {
          const theta = ((f - startFrame + delay) / 60) * Math.PI * 2;
          const b = boil(`aura-${glyph}-${i}`, f, {fps: 12, amp: 2.8});
          return {
            left: x * width + b.dx,
            top: (y - 0.022 * Math.sin(theta)) * safeBottom + b.dy,
            rot: tilt + 4.5 * Math.cos(theta),
            scale: 1 + 0.14 * (0.5 + 0.5 * Math.sin(theta)),
            vis: (0.86 + 0.14 * Math.sin(theta)) * segment,
          };
        };
        const chain = followChain(frame, evalGlyph, 3, 2.2);
        return chain
          .slice()
          .reverse()
          .map(({value, index, alpha}) => (
            <span
              key={`${i}-${index}`}
              style={{
                position: 'absolute',
                left: value.left,
                top: value.top,
                transform: `rotate(${value.rot.toFixed(1)}deg) skewX(-13deg) scale(${value.scale.toFixed(3)})`,
                opacity: index === 0 ? value.vis : value.vis * alpha * 0.42,
                fontFamily: FONT_SANS,
                fontSize: Math.min(width, safeBottom) * 0.128 * size,
                fontWeight: 900,
                lineHeight: 1,
                color: index === 0 ? (i % 2 === 0 ? colors.sfxFill : colors.sfxEdge) : colors.counter,
                WebkitTextStroke: `7px ${colors.ink}`,
                paintOrder: 'stroke fill',
                textShadow: index === 0 ? `-6px 6px 0 ${colors.ink}, -11px 11px 0 ${colors.field}` : undefined,
              }}
            >
              {glyph}
            </span>
          ));
      })}
    </div>
  );
};
