import React from 'react';
import {
  FONT_SANS,
  FONT_SERIF,
  ManifestBuilder,
  clamp01,
  hashSeed,
  springStep,
  SPRING,
  useFilm,
  projectRectToScreen,
  type CameraState,
} from '../../core';
import {COLLAGE_COLORS, paperForeground, resolvePaperColor, type PaperToneKey} from './palette';

export function emitCollageTextEvents(
  manifest: ManifestBuilder,
  opts: {
    id: string;
    text: string;
    x: number;
    y: number;
    size: number;
    startFrame: number;
    endFrame: number;
    toFrame: number;
    align?: 'left' | 'center' | 'right';
    pan?: number;
    pass?: boolean;
    sound?: 'paper_tear' | 'paper_flip' | 'tape_pull' | 'click' | 'thud' | 'none';
    cam?: CameraState;
  }
): void {
  const {
    id,
    text,
    x,
    y,
    size,
    startFrame,
    endFrame,
    toFrame,
    align = 'left',
    pan = 0,
    pass = false,
    sound = 'paper_tear',
    cam,
  } = opts;

  if (sound !== 'none') {
    manifest.event({
      frame: Math.round(startFrame),
      type: sound,
      gain: sound === 'paper_tear' ? 0.7 : 0.65,
      pan,
      duration: sound === 'tape_pull' ? 0.25 : 0.35,
    });
  }

  const chars = Array.from(text);
  let w = 0;
  for (const ch of chars) {
    w += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.35 : size * 0.62;
  }
  const wx0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const wy0 = y;
  const box = projectRectToScreen([wx0, wy0, wx0 + w, wy0 + size * 1.18], cam);
  const screenSize = cam ? size * cam.zoom : size;

  manifest.text({
    id,
    text,
    fromFrame: startFrame,
    toFrame,
    writeEndFrame: endFrame,
    fontSize: Math.round(screenSize),
    box,
    pass,
  });
}

function buildStripTornPoly(width: number, height: number, seed: number): string {
  const cols = Math.max(5, Math.floor(width / 26));
  const rows = Math.max(3, Math.floor(height / 20));
  const dx = width / cols;
  const dy = height / rows;
  const pts: string[] = [];
  for (let i = 0; i <= cols; i++) {
    const j = i === 0 || i === cols ? 0 : ((hashSeed(seed, 't', i) % 8) - 4);
    pts.push(`${(i * dx).toFixed(1)},${j.toFixed(1)}`);
  }
  for (let i = 1; i <= rows; i++) {
    const j = i === rows ? 0 : ((hashSeed(seed, 'r', i) % 10) - 5);
    pts.push(`${(width + j).toFixed(1)},${(i * dy).toFixed(1)}`);
  }
  for (let i = cols - 1; i >= 0; i--) {
    const j = i === 0 ? 0 : ((hashSeed(seed, 'b', i) % 8) - 4);
    pts.push(`${(i * dx).toFixed(1)},${(height + j).toFixed(1)}`);
  }
  for (let i = rows - 1; i >= 1; i--) {
    const j = ((hashSeed(seed, 'l', i) % 10) - 5);
    pts.push(`${j.toFixed(1)},${(i * dy).toFixed(1)}`);
  }
  return pts.join(' ');
}

/** 12fps stepped hand-torn paper label strip (true serrated polygon, never a flat CSS card) */
export const CutoutHeadline: React.FC<{
  text: string;
  x: number;
  y: number;
  size: number;
  startFrame: number;
  endFrame: number;
  paper?: PaperToneKey | string;
  textColor?: string;
  tiltDeg?: number;
  sans?: boolean;
  align?: 'left' | 'center' | 'right';
}> = ({
  text,
  x,
  y,
  size,
  startFrame,
  endFrame,
  paper = 'cream',
  textColor,
  tiltDeg = -1.2,
  sans = false,
  align = 'left',
}) => {
  const {frame} = useFilm();

  const chars = Array.from(text);
  let textW = 0;
  for (const ch of chars) {
    textW += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.35 : size * 0.62;
  }
  const boxW = Math.round(textW + 64);
  const boxH = Math.round(size * 1.24 + 26);
  const seed = hashSeed('cutout-strip', text, Math.round(x), Math.round(y));
  const poly = React.useMemo(() => buildStripTornPoly(boxW, boxH, seed), [boxW, boxH, seed]);
  if (frame < startFrame) return null;

  const steppedF = Math.floor((frame * 12) / 30) * 2.5;
  const sp = springStep(Math.max(0, steppedF - startFrame) / 30, SPRING.bouncy);
  const bg = resolvePaperColor(paper);
  const col = textColor ?? paperForeground(bg);
  const left = align === 'center' ? x - boxW / 2 : align === 'right' ? x - boxW : x;
  const airborne = 1 - clamp01(sp);
  const slideY = (1 - sp) * -32;
  const scale = 1 + 0.04 * airborne;
  const boil = (((hashSeed('hl-boil', seed, Math.floor((frame * 12) / 30) % 6) % 100) / 50) - 1) * 0.45;

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: y,
        width: boxW,
        height: boxH,
        transform: `translateY(${slideY.toFixed(1)}px) scale(${scale.toFixed(4)}) rotate(${(tiltDeg + boil).toFixed(2)}deg)`,
        pointerEvents: 'none',
      }}
    >
      <svg width={boxW} height={boxH} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <g transform={`translate(${(6 + 12 * airborne).toFixed(1)}, ${(8 + 14 * airborne).toFixed(1)})`} opacity={0.22 + 0.06 * airborne}>
          <polygon points={poly} fill={COLLAGE_COLORS.espresso} />
        </g>
        <polygon points={poly} fill={bg} stroke={COLLAGE_COLORS.espresso} strokeWidth={2.5} strokeLinejoin="round" />
      </svg>
      <div
        style={{
          position: 'relative',
          width: boxW,
          height: boxH,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: sans ? FONT_SANS : FONT_SERIF,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.15,
          color: col,
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    </div>
  );
};
