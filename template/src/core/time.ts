import type {Timeline, TimelineBeat, TimelineSub} from './types';

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export const seg = (frame: number, f0: number, f1: number): number => {
  if (f1 <= f0) return frame >= f0 ? 1 : 0;
  return clamp01((frame - f0) / (f1 - f0));
};

export const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

export const easeInCubic = (t: number): number => {
  const x = clamp01(t);
  return x * x * x;
};

export const easeOutExpo = (t: number): number => {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
};

export const easeInExpo = (t: number): number => {
  const x = clamp01(t);
  return x === 0 ? 0 : Math.pow(2, 10 * x - 10);
};

export const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);

export const easeOutBack = (t: number, s = 1.70158): number => {
  const x = clamp01(t) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
};

export const smooth = (t: number): number => {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

export const springClosed = (sec: number, w = 15, z = 0.72): number => {
  if (sec <= 0) return 0;
  if (z >= 1) {
    return clamp01(1 - Math.exp(-w * sec) * (1 + w * sec));
  }
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * sec) * (Math.cos(wd * sec) + ((z * w) / wd) * Math.sin(wd * sec));
};

export const stepFrame = (frame: number, stepFps: number, fps = 30): number => {
  const ratio = Math.max(1, fps / Math.max(1, stepFps));
  return Math.floor(frame / ratio) * ratio;
};

export interface BeatHandle extends TimelineBeat {
  duration: number;
  progress: (frame: number) => number;
}

export interface CueMatch {
  text: string;
  from: number;
  to: number;
  chars: number[];
  sentenceId: string;
  beatId: string;
}

export interface TimeHelper {
  fps: number;
  totalFrames: number;
  beat: (idOrIndex: string | number) => BeatHandle;
  mark: (phrase: string, opts?: {beatId?: string; nth?: number}) => number;
  markEnd: (phrase: string, opts?: {beatId?: string; nth?: number}) => number;
  charFrame: (sentenceIdx: number, charIdx: number) => number;
  cueAt: (frame: number) => CueMatch | null;
}

interface IndexedSub {
  sentenceIdx: number;
  sentenceId: string;
  beatId: string;
  sub: TimelineSub;
}

function findPhraseMatch(
  timeline: Timeline,
  phrase: string,
  opts?: {beatId?: string; nth?: number}
): {sub: TimelineSub; startIdx: number; endIdx: number} {
  if (!phrase) throw new Error('mark() phrase must be non-empty');
  const nth = opts?.nth ?? 0;
  if (nth < 0) throw new Error(`mark() nth must be >= 0, got ${nth}`);

  const candidates: IndexedSub[] = [];
  timeline.sentences.forEach((sent, sentenceIdx) => {
    if (opts?.beatId && sent.beatId !== opts.beatId) return;
    for (const sub of sent.subs) {
      candidates.push({sentenceIdx, sentenceId: sent.id, beatId: sent.beatId, sub});
    }
  });

  // Search within individual subs first
  let count = 0;
  for (const item of candidates) {
    let fromIdx = 0;
    while (fromIdx < item.sub.text.length) {
      const hit = item.sub.text.indexOf(phrase, fromIdx);
      if (hit < 0) break;
      if (count === nth) {
        return {sub: item.sub, startIdx: hit, endIdx: hit + phrase.length - 1};
      }
      count++;
      fromIdx = hit + 1;
    }
  }

  // Fallback: search across concatenated subs inside each sentence (handles phrases split by '|')
  for (const sent of timeline.sentences) {
    if (opts?.beatId && sent.beatId !== opts.beatId) continue;
    const flatChars: number[] = [];
    let flatText = '';
    for (const sub of sent.subs) {
      flatText += sub.text;
      for (let i = 0; i < sub.text.length; i++) {
        flatChars.push(sub.chars[i] ?? sub.from);
      }
    }
    let fromIdx = 0;
    while (fromIdx < flatText.length) {
      const hit = flatText.indexOf(phrase, fromIdx);
      if (hit < 0) break;
      if (count === nth) {
        const startFrame = flatChars[hit] ?? sent.from;
        const endFrame = flatChars[hit + phrase.length - 1] ?? sent.to;
        return {
          sub: {from: sent.from, to: sent.to, text: flatText, chars: flatChars},
          startIdx: hit,
          endIdx: hit + phrase.length - 1,
        };
      }
      count++;
      fromIdx = hit + 1;
    }
  }

  const scope = opts?.beatId ? ` in beat "${opts.beatId}"` : '';
  throw new Error(`mark phrase not found${scope}: "${phrase}" (nth=${nth})`);
}

export function createTimeHelper(timeline: Timeline): TimeHelper {
  const fps = timeline.fps || 30;
  return {
    fps,
    totalFrames: timeline.totalFrames,
    beat(idOrIndex: string | number): BeatHandle {
      const found =
        typeof idOrIndex === 'number'
          ? timeline.beats[idOrIndex]
          : timeline.beats.find((b) => b.id === idOrIndex);
      if (!found) {
        throw new Error(`Beat not found: ${String(idOrIndex)}`);
      }
      const duration = Math.max(1, found.to - found.from + 1);
      return {
        ...found,
        duration,
        progress: (frame: number) => seg(frame, found.from, found.to),
      };
    },
    mark(phrase: string, opts?: {beatId?: string; nth?: number}): number {
      const {sub, startIdx} = findPhraseMatch(timeline, phrase, opts);
      return sub.chars[startIdx] ?? sub.from;
    },
    markEnd(phrase: string, opts?: {beatId?: string; nth?: number}): number {
      const {sub, endIdx} = findPhraseMatch(timeline, phrase, opts);
      const charF = sub.chars[endIdx] ?? sub.to;
      const nextF = sub.chars[endIdx + 1];
      if (typeof nextF === 'number' && nextF > charF) return nextF - 1;
      return Math.max(charF, sub.to);
    },
    charFrame(sentenceIdx: number, charIdx: number): number {
      const sent = timeline.sentences[sentenceIdx];
      if (!sent) throw new Error(`charFrame: sentenceIdx ${sentenceIdx} out of range`);
      const flat: number[] = [];
      for (const sub of sent.subs) {
        for (const f of sub.chars) flat.push(f);
      }
      if (charIdx < 0 || charIdx >= flat.length) {
        throw new Error(`charFrame: charIdx ${charIdx} out of range (len=${flat.length})`);
      }
      return flat[charIdx];
    },
    cueAt(frame: number): CueMatch | null {
      for (const sent of timeline.sentences) {
        for (const sub of sent.subs) {
          if (frame >= sub.from && frame <= sub.to) {
            return {
              text: sub.text,
              from: sub.from,
              to: sub.to,
              chars: sub.chars,
              sentenceId: sent.id,
              beatId: sent.beatId,
            };
          }
        }
      }
      return null;
    },
  };
}
