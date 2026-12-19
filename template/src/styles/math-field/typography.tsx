import React from 'react';
import {
  easeInOutCubic,
  laggedWave,
  pathArcPoint,
  seg,
  smoothBump,
  useFilm,
  velocityStretch,
  type ManifestBuilder,
  type Vec2,
} from '../../core';
import {MATH_COLORS, MATH_FONT, type MathTone} from './palette';
import {emitMathMoveEvent} from './moves';
import {TUNABLES} from './tunables';

const motion = TUNABLES.formula;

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
  const {frame, width, safeBottom, timeline} = useFilm();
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
      isolation: 'isolate', textShadow: `0 1px 2px #020712bf, 0 0 10px rgba(94,196,242,${motion.glow})`,
      lineHeight: 1.2, whiteSpace: 'pre', pointerEvents: 'none',
    }}>
      {ids.map((id, termIdx) => {
        const old = previous.get(id);
        const next = current.get(id);
        const target = next ?? old;
        if (!target) return null;
        const progress = (f: number) => transitionDur === 0 || f >= now.frame + transitionDur
          ? 1
          : laggedWave(f, now.frame, termIdx, ids.length, transitionDur, motion.stagger, easeInOutCubic);
        const p = progress(frame);
        if ((!next && p === 1) || (!old && p === 0)) return null;

        const a = old ?? target;
        const b = next ?? target;
        const fromColor = a.tone ? MATH_COLORS[a.tone] : MATH_COLORS.text;
        const toColor = b.tone ? MATH_COLORS[b.tone] : MATH_COLORS.text;
        const start: Vec2 = [a.x, (a.y ?? 0) + (old ? 0 : motion.enterOffset)];
        const end: Vec2 = [b.x, (b.y ?? 0) - (next ? 0 : motion.exitOffset)];
        const arc = old && next ? (termIdx % 2 ? motion.arc : -motion.arc) : 0;
        const [left, top] = p === 1 ? end : pathArcPoint(start, end, p, arc);
        const [prevX, prevY] = pathArcPoint(start, end, progress(frame - 1), arc);
        const stretch = old && next && p < 1
          ? velocityStretch((left - prevX) * fontSize, (top - prevY) * fontSize,
            {gain: 0.012, maxStretch: motion.maxStretch, threshold: 3})
          : {sx: 1, sy: 1};
        const declared = (a.scale ?? 1) * (1 - p) + (b.scale ?? 1) * p;
        const enter = old ? 1 : motion.enterScale + (1 - motion.enterScale) * p;
        const pop = old && next && p < 1 ? motion.pop * smoothBump(seg(p, 0.68, 1)) : 0;
        const scale = declared * (enter + pop);
        const swapping = old && next && (old.text !== next.text || old.italic !== next.italic);
        const blend = easeInOutCubic(seg(p, 0.23, 0.77));
        return (
          <span key={id} style={{
            position: 'absolute', left: `${left}em`, top: `${top}em`, transformOrigin: 'left center',
            transform: scale === 1 && stretch.sx === 1 ? undefined : `scale(${scale * stretch.sx}, ${scale * stretch.sy})`,
            opacity: old && next ? 1 : next ? 0.25 + 0.75 * p : 1 - p,
            clipPath: !old && p < 1 ? `inset(-15% ${(1 - p) * 100}% -15% -5%)` : undefined,
            color: fromColor === toColor || p === 1 ? toColor : `color-mix(in srgb, ${fromColor} ${(1 - p) * 100}%, ${toColor})`,
          }}>
            {swapping && blend < 1 && (
              <span style={{position: 'absolute', left: 0, opacity: 1 - blend, fontStyle: old.italic ? 'italic' : undefined}}>
                {old.text}
              </span>
            )}
            <span style={{opacity: swapping ? blend : 1, fontStyle: target.italic ? 'italic' : undefined}}>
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
