import {EASE} from '../motion';
import {seg} from '../time';
import type {StatCurveMode, StatSeriesKey} from './types';

export function evalStatSeries(
  frame: number,
  keys: readonly StatSeriesKey[],
  mode: StatCurveMode = 'linear'
): {value: number; displayOverride?: string} {
  if (!Number.isFinite(frame)) {
    throw new Error(`evalStatSeries() expected finite frame, received ${frame}`);
  }
  if (!keys.length) {
    throw new Error('evalStatSeries() requires at least one keyframe');
  }
  for (const k of keys) {
    if (!Number.isFinite(k.frame) || !Number.isFinite(k.value)) {
      throw new Error(`evalStatSeries() invalid keyframe at frame=${k.frame}, value=${k.value}`);
    }
  }
  const sorted = [...keys].sort((a, b) => a.frame - b.frame);
  if (frame <= sorted[0].frame) {
    return {value: sorted[0].value, displayOverride: sorted[0].displayOverride};
  }
  const last = sorted[sorted.length - 1];
  if (frame >= last.frame) {
    return {value: last.value, displayOverride: last.displayOverride};
  }
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      if (frame === b.frame) {
        return {value: b.value, displayOverride: b.displayOverride};
      }
      if (frame === a.frame || mode === 'step') {
        return {value: a.value, displayOverride: a.displayOverride};
      }
      const rawP = seg(frame, a.frame, b.frame);
      const p = mode === 'ease' ? EASE.standard(rawP) : rawP;
      if (mode === 'exp' && a.value > 0 && b.value > 0) {
        return {value: a.value * Math.pow(b.value / a.value, p)};
      }
      return {value: a.value + (b.value - a.value) * p};
    }
  }
  return {value: last.value, displayOverride: last.displayOverride};
}

export function formatStatNumber(
  value: number,
  opts: {prefix?: string; suffix?: string; decimals?: number; groupThousands?: boolean} = {}
): string {
  if (!Number.isFinite(value)) {
    throw new Error(`formatStatNumber() expected finite value, received ${value}`);
  }
  const {prefix = '', suffix = '', decimals = 0, groupThousands = false} = opts;
  const fixed = value.toFixed(Math.max(0, Math.min(8, Math.trunc(decimals))));
  if (!groupThousands) {
    return `${prefix}${fixed}${suffix}`;
  }
  const neg = fixed.startsWith('-');
  const unsigned = neg ? fixed.slice(1) : fixed;
  const [intPart, fracPart] = unsigned.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const numStr = fracPart !== undefined ? `${grouped}.${fracPart}` : grouped;
  return `${prefix}${neg ? '-' : ''}${numStr}${suffix}`;
}
