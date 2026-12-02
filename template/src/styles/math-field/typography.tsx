import React from 'react';
import {seg, smooth, useFilm, type ManifestBuilder} from '../../core';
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
  const {frame, width, safeBottom, timeline} = useFilm();
  const first = steps[0]?.frame ?? Infinity;
  const last = toFrame ?? timeline.totalFrames;
  if (frame < first || frame > last) return null;

  const nextIndex = steps.findIndex((step) => step.frame > frame);
  const index = (nextIndex < 0 ? steps.length : nextIndex) - 1;
  const now = steps[index];
  const before = steps[index - 1];
  const p = smooth(seg(frame, now.frame, settleAt(steps, index, settleFrames, last)));
  const previous = new Map(before?.terms.map((term) => [term.id, term]));
  const current = new Map(now.terms.map((term) => [term.id, term]));
  const ids = new Set([...current.keys(), ...previous.keys()]);
  const fontSize = size ?? Math.min(78, width * 0.061);
  const interpolate = (a: number, b: number) => a + (b - a) * p;

  return (
    <div style={{
      position: 'absolute', left: x ?? width * 0.09, top: y ?? safeBottom * 0.09,
      fontFamily: MATH_FONT, fontSize, fontVariantNumeric: 'lining-nums',
      lineHeight: 1.2, whiteSpace: 'pre', pointerEvents: 'none',
    }}>
      {[...ids].map((id) => {
        const old = previous.get(id);
        const next = current.get(id);
        const target = next ?? old;
        if (!target || (!next && p === 1) || (!old && p === 0)) return null;
        const a = old ?? target;
        const b = next ?? target;
        const fromColor = a.tone ? MATH_COLORS[a.tone] : MATH_COLORS.text;
        const toColor = b.tone ? MATH_COLORS[b.tone] : MATH_COLORS.text;
        const scale = interpolate(old?.scale ?? (old ? 1 : 0.78), next?.scale ?? (next ? 1 : 0.82));
        const left = interpolate(a.x, b.x);
        const top = interpolate(old ? a.y ?? 0 : (b.y ?? 0) + 0.38, next ? b.y ?? 0 : (a.y ?? 0) - 0.25);
        const swapping = old && next && (old.text !== next.text || old.italic !== next.italic);
        return (
          <span key={id} style={{
            position: 'absolute', left: `${left}em`, top: `${top}em`, transformOrigin: 'left center',
            transform: `scale(${scale})`, opacity: old && next ? 1 : next ? p : 1 - p,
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
