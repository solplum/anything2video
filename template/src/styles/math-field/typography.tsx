import React from 'react';
import {
  EASE,
  SPRING,
  clamp01,
  easeOutCubic,
  laggedWave,
  pathArcPoint,
  seg,
  smoothBump,
  springStep,
  useFilm,
  velocityStretch,
  type ManifestBuilder,
  type Vec2,
} from '../../core';
import {MATH_COLORS, MATH_FONT, type MathTone} from './palette';
import {emitMathMoveEvent} from './moves';

export interface FormulaTerm {
  id: string;
  text: string;
  x: number;
  y?: number;
  scale?: number;
  tone?: MathTone;
  italic?: boolean;
}

export interface FormulaStep {
  frame: number;
  terms: readonly FormulaTerm[];
}

interface FormulaTiming {
  steps: readonly FormulaStep[];
  settleFrames?: number;
  toFrame?: number;
}

function settleAt(steps: readonly FormulaStep[], index: number, settleFrames: number, toFrame: number): number {
  return Math.min(steps[index].frame + settleFrames, (steps[index + 1]?.frame ?? toFrame + 1) - 1);
}

export const FormulaMorph: React.FC<FormulaTiming & {
  x?: number;
  y?: number;
  size?: number;
}> = ({steps, settleFrames = 14, toFrame, x, y, size}) => {
  const {frame, fps, width, safeBottom, timeline} = useFilm();
  const first = steps[0]?.frame ?? Infinity;
  const last = toFrame ?? timeline.totalFrames;
  if (frame < first || frame > last) return null;

  const nextIndex = steps.findIndex((step) => step.frame > frame);
  const index = (nextIndex < 0 ? steps.length : nextIndex) - 1;
  const now = steps[index];
  const before = steps[index - 1];
  const transitionDur = Math.max(0, settleAt(steps, index, settleFrames, last) - now.frame);
  const previous = new Map(before?.terms.map((term) => [term.id, term]));
  const current = new Map(now.terms.map((term) => [term.id, term]));
  const ids = [...new Set([...previous.keys(), ...current.keys()])];
  const fontSize = size ?? Math.min(78, width * 0.061);

  return (
    <div style={{
      position: 'absolute', left: x ?? width * 0.09, top: y ?? safeBottom * 0.09,
      fontFamily: MATH_FONT, fontSize, fontVariantNumeric: 'lining-nums',
      lineHeight: 1.2, whiteSpace: 'pre', pointerEvents: 'none',
    }}>
      {ids.map((id, termIdx) => {
        const old = previous.get(id);
        const next = current.get(id);
        const target = next ?? old;
        if (!target) return null;
        const p = before && transitionDur > 0
          ? laggedWave(frame, now.frame, termIdx, ids.length, transitionDur, 0.2, EASE.emphasizedDecel)
          : 1;
        const prevP = before && transitionDur > 0
          ? laggedWave(frame - 1, now.frame, termIdx, ids.length, transitionDur, 0.2, EASE.emphasizedDecel)
          : 1;
        if ((!next && p >= 0.99) || (!old && p <= 0.01)) return null;

        const a = old ?? target;
        const b = next ?? target;
        const fromColor = a.tone ? MATH_COLORS[a.tone] : MATH_COLORS.text;
        const toColor = b.tone ? MATH_COLORS[b.tone] : MATH_COLORS.text;
        const localWrite = !old && next
          ? clamp01(easeOutCubic(seg(frame, now.frame + termIdx, now.frame + termIdx + Math.max(5, Math.round(settleFrames * 0.45)))))
          : p;
        const sp = !old && next
          ? springStep(Math.max(0, frame - (now.frame + termIdx)) / fps, SPRING.snappy)
          : p;
        const arcRad = old && next ? (termIdx % 2 === 0 ? -0.58 : 0.58) : 0.28;
        const fromPos: Vec2 = [a.x, a.y ?? 0];
        const toPos: Vec2 = [b.x, b.y ?? 0];
        const [arcX, arcY] = old && next ? pathArcPoint(fromPos, toPos, p, arcRad) : [b.x, b.y ?? 0];
        const [prevArcX, prevArcY] = old && next ? pathArcPoint(fromPos, toPos, prevP, arcRad) : [b.x, b.y ?? 0];
        const left = old && next ? arcX : b.x;
        const top = old && next
          ? arcY
          : next
            ? (b.y ?? 0) + (1 - sp) * 0.24
            : (a.y ?? 0) - p * 0.22;
        const settlePop = old && next && p > 0.72 ? 1 + 0.1 * smoothBump(seg(p, 0.72, 1)) : 1;
        const baseScale = old && next
          ? (a.scale ?? 1) + ((b.scale ?? 1) - (a.scale ?? 1)) * p
          : next
            ? 0.86 + 0.14 * sp
            : 1 - 0.18 * p;
        const stretch = old && next
          ? velocityStretch((arcX - prevArcX) * fontSize, (arcY - prevArcY) * fontSize, {gain: 0.012, maxStretch: 1.24, threshold: 3})
          : {angleDeg: 0, sx: 1, sy: 1};
        const tiltBlend = clamp01((stretch.sx - 1) / 0.1);
        const tiltDeg = stretch.angleDeg * 0.22 * tiltBlend;
        const swapping = old && next && (old.text !== next.text || old.italic !== next.italic);
        const clipPct = !old && next ? ((1 - localWrite) * 100).toFixed(1) : '0';
        return (
          <span key={id} style={{
            position: 'absolute', left: `${left}em`, top: `${top}em`, transformOrigin: 'left center',
            transform: `rotate(${tiltDeg.toFixed(2)}deg) scale(${(baseScale * settlePop * stretch.sx).toFixed(4)}, ${(baseScale * settlePop * stretch.sy).toFixed(4)})`,
            opacity: old && next ? 1 : next ? clamp01(0.25 + 0.75 * localWrite) : 1 - p,
            clipPath: !old && next && localWrite < 0.99 ? `inset(-8% ${clipPct}% -8% 0)` : undefined,
            color: fromColor === toColor ? toColor : `color-mix(in srgb, ${fromColor} ${(1 - p) * 100}%, ${toColor})`,
          }}>
            {swapping && p < 1 && (
              <span style={{position: 'absolute', left: 0, opacity: 1 - p, fontStyle: old.italic ? 'italic' : undefined}}>
                {old.text}
              </span>
            )}
            <span style={{opacity: swapping ? p : 1, fontStyle: target.italic ? 'italic' : undefined}}>
              {target.text}
            </span>
          </span>
        );
      })}
    </div>
  );
};

export function emitMathTextEvents(manifest: ManifestBuilder, options: FormulaTiming & {
  id: string;
  toFrame: number;
  box: [number, number, number, number];
  fontSize: number;
  pan?: number;
  sound?: 'harmonic_ping' | 'none';
}): void {
  const {id, steps, toFrame, settleFrames = 14, box, fontSize, pan, sound = 'harmonic_ping'} = options;
  steps.forEach(({frame, terms}, index) => {
    manifest.text({
      id: `${id}-${index + 1}`, text: terms.map(({text}) => text).join(' '),
      fromFrame: frame, writeEndFrame: settleAt(steps, index, settleFrames, toFrame),
      toFrame: (steps[index + 1]?.frame ?? toFrame + 1) - 1,
      box, fontSize: Math.round(fontSize * Math.min(...terms.map((term) => term.scale ?? 1))),
    });
    if (sound !== 'none') emitMathMoveEvent(manifest, sound, frame, pan);
  });
}
