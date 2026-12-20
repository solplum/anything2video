import React from 'react';
import {
  ImpactNotanFrame,
  evalMaWindow,
  type ImpactVariant,
  type MaBeatState,
  type MaWindowSpec,
} from '../../core/narrative';
import {getLayoutSpec} from '../../core/aspect';
import {useFilm} from '../../core/film';
import type {ManifestBuilder} from '../../core/manifest';
import {FONT_SERIF} from '../../core/text';
import {clamp01, easeOutCubic, seg} from '../../core/time';
import {MINERAL_TOKENS} from './palette';

export interface MineralImpactFrameProps {
  readonly polarity: 'white' | 'black';
  readonly variant?: ImpactVariant;
  readonly slashAngleDeg?: number;
  readonly children?: React.ReactNode;
}

/** High-contrast mineral-indigo / pearl / cinnabar Notan impact frame (passes blankStd=4.0 cleanly). */
export const MineralImpactFrame: React.FC<MineralImpactFrameProps> = ({
  polarity,
  variant = 'blade-cut',
  slashAngleDeg,
  children,
}) => (
  <ImpactNotanFrame
    polarity={polarity}
    variant={variant}
    lightBg={MINERAL_TOKENS.pearl}
    darkBg={MINERAL_TOKENS.indigo}
    accentLight={MINERAL_TOKENS.cinnabar}
    accentDark="#FF5A2E"
    slashAngleDeg={slashAngleDeg}
  >
    {children}
  </ImpactNotanFrame>
);

export function evalMineralMa(frame: number, spec: MaWindowSpec): MaBeatState {
  return evalMaWindow(frame, spec);
}

export interface MineralEraMarkProps {
  readonly era: string;
  readonly title: string;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly side?: 'left' | 'right';
}

const ERA_FONT_SIZE = 54;
const TITLE_FONT_SIZE = 40;
const MARK_FADE_FRAMES = 5;

export function computeMineralMarkLayout(
  width: number,
  safeBottom: number,
  era: string,
  title: string,
  side: 'left' | 'right' = 'left'
): {readonly x: number; readonly topY: number; readonly box: [number, number, number, number]} {
  const isPortrait = width < 1400;
  const cx = side === 'right' ? (isPortrait ? width - 108 : width - 170) : isPortrait ? 108 : 170;
  const topY = isPortrait ? 132 : 140;
  const eraChars = Array.from(era).length;
  const titleChars = Array.from(title).length;
  const boxH = Math.min(safeBottom - topY - 20, eraChars * 64 + 34 + titleChars * 48);
  const box: [number, number, number, number] = [
    Math.max(16, cx - 54),
    topY,
    Math.min(width - 16, cx + 54),
    Math.max(topY + 120, topY + boxH),
  ];
  return {x: cx - 42, topY, box};
}

/**
 * Compute layout box & register vertical calligraphic era stamp into manifest.texts
 * using the exact visible hold window and true minimum glyph size (40px).
 */
export function registerMineralMark(
  manifest: ManifestBuilder,
  opts: {
    readonly id: string;
    readonly era: string;
    readonly title: string;
    readonly fromFrame: number;
    readonly toFrame: number;
    readonly width: number;
    readonly safeBottom: number;
    readonly side?: 'left' | 'right';
  }
): void {
  const {id, era, title, fromFrame, toFrame, width, safeBottom, side = 'left'} = opts;
  const {box} = computeMineralMarkLayout(width, safeBottom, era, title, side);
  manifest.text({
    id,
    text: `${era}${title}`,
    fontSize: TITLE_FONT_SIZE,
    box,
    fromFrame: fromFrame + MARK_FADE_FRAMES,
    writeEndFrame: fromFrame + MARK_FADE_FRAMES,
    toFrame: Math.max(fromFrame + MARK_FADE_FRAMES, toFrame - MARK_FADE_FRAMES),
  });
}

/** Vertical calligraphic era/landmark stamp with cinnabar bar and subtle ink backing. */
export const MineralEraMark: React.FC<MineralEraMarkProps> = ({
  era,
  title,
  fromFrame,
  toFrame,
  side = 'left',
}) => {
  const {frame, width, subtitleMode, aspect} = useFilm();
  if (frame < fromFrame || frame > toFrame) return null;

  const {safeBottom} = getLayoutSpec(aspect, subtitleMode);
  const layout = computeMineralMarkLayout(width, safeBottom, era, title, side);
  const enter = easeOutCubic(seg(frame, fromFrame, fromFrame + MARK_FADE_FRAMES));
  const exit = frame > toFrame - MARK_FADE_FRAMES ? clamp01((toFrame - frame) / MARK_FADE_FRAMES) : 1;
  const alpha = enter * exit;
  const y = layout.topY + 14 * (1 - alpha);

  return (
    <div
      style={{
        position: 'absolute',
        left: layout.x,
        top: y,
        width: 84,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        opacity: alpha,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: '-18px -22px',
          background: 'radial-gradient(ellipse at 50% 45%, rgba(7,19,32,0.78) 0%, rgba(7,19,32,0) 76%)',
        }}
      />
      <div
        style={{
          position: 'relative',
          writingMode: 'vertical-rl',
          fontFamily: FONT_SERIF,
          fontWeight: 800,
          fontSize: ERA_FONT_SIZE,
          lineHeight: 1.12,
          letterSpacing: '0.08em',
          color: MINERAL_TOKENS.pearl,
          textShadow: '0 3px 10px rgba(7,19,32,0.92)',
        }}
      >
        {era}
      </div>
      <div
        style={{
          position: 'relative',
          width: 30,
          height: 4,
          margin: '10px 0',
          backgroundColor: MINERAL_TOKENS.cinnabar,
        }}
      />
      <div
        style={{
          position: 'relative',
          writingMode: 'vertical-rl',
          fontFamily: FONT_SERIF,
          fontWeight: 600,
          fontSize: TITLE_FONT_SIZE,
          lineHeight: 1.14,
          letterSpacing: '0.08em',
          color: MINERAL_TOKENS.warmWhite,
          textShadow: '0 2px 8px rgba(7,19,32,0.95)',
        }}
      >
        {title}
      </div>
    </div>
  );
};
