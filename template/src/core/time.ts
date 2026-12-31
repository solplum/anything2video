import type {BeatGrid, Timeline, TimelineBeat, TimelineSub, WordTiming} from './types';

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
  if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(z) || z < 0)
    throw new Error('springClosed requires finite w > 0 and z >= 0');
  if (sec <= 0) return 0;
  if (z > 1) {
    const factor = z + Math.sqrt(z - 1) * Math.sqrt(z + 1);
    const slow = -w / factor;
    const fast = -w * factor;
    return 1 - Math.exp(slow * sec) + (Math.exp(fast * sec) - Math.exp(slow * sec)) / (factor * factor - 1);
  }
  if (z === 1) {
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

export interface CueMatch extends TimelineSub {
  sentenceId: string;
  beatId: string;
}

type BeatKind = 'beat' | 'downbeat';

export interface TimeHelper {
  fps: number;
  totalFrames: number;
  beat: (idOrIndex: string | number) => BeatHandle;
  mark: (phrase: string, opts?: {beatId?: string; nth?: number}) => number;
  markEnd: (phrase: string, opts?: {beatId?: string; nth?: number}) => number;
  charFrame: (sentenceIdx: number, charIdx: number) => number;
  cueAt: (frame: number) => CueMatch | null;
  beatGrid: BeatGrid | null;
  beatsIn: (fromFrame: number, toFrame: number, kind?: BeatKind) => number[];
  nearestBeat: (frame: number, kind?: BeatKind) => number | null;
  isOnBeat: (frame: number, toleranceFrames?: number, kind?: BeatKind) => boolean;
}

type TimedChar = {ch: string; sub: TimelineSub; offset: number};

function checkSpan(span: {from: number; to: number}, first: number, last: number, label: string) {
  if (![span.from, span.to].every(Number.isInteger) || !(first <= span.from && span.from <= span.to && span.to <= last))
    throw new Error(`Invalid ${label} span [${span.from},${span.to}] within [${first},${last}]`);
}

export function resolveWordSpans(sub: TimelineSub): WordTiming[] {
  if (sub.words !== undefined) return sub.words;
  const spans: WordTiming[] = [];
  let offset = 0;
  const tokens = /[\p{L}\p{N}][\p{L}\p{M}\p{N}_]*(?:['’\-][\p{L}\p{N}][\p{L}\p{M}\p{N}_]*)*|./gsu;
  for (const [token] of sub.text.matchAll(tokens)) {
    const startChar = offset;
    offset += Array.from(token).length;
    if (!/^[\p{L}\p{N}]/u.test(token)) continue;
    const last = sub.chars[offset - 1];
    let next = offset;
    while (next < sub.chars.length && sub.chars[next] === last) next++;
    spans.push({startChar, endChar: offset, from: sub.chars[startChar], to: (sub.chars[next] ?? sub.to + 1) - 1});
  }
  return spans;
}

function validateCueExtras(sub: TimelineSub, id: string, points: string[]) {
  if (sub.secondaryText !== undefined && (typeof sub.secondaryText !== 'string' || !sub.secondaryText.trim()
      || /[\r\n\u0085\u2028\u2029]/u.test(sub.secondaryText)))
    throw new Error('Invalid secondaryText in ' + id);
  if (sub.words === undefined) return;
  if (!Array.isArray(sub.words)) throw new Error('Invalid words in ' + id);
  let firstChar = 0;
  let firstFrame = sub.from;
  for (const word of sub.words) {
    if (!word || !Number.isInteger(word.startChar) || !Number.isInteger(word.endChar)
        || word.startChar < firstChar || word.startChar >= word.endChar || word.endChar > points.length
        || points.slice(word.startChar, word.endChar).some(ch => /\s/u.test(ch)))
      throw new Error('Invalid word offsets in ' + id);
    checkSpan(word, firstFrame, sub.to, 'word in ' + id);
    firstChar = word.endChar;
    firstFrame = word.to + 1;
  }
}

export function createTimeHelper(timeline: Timeline): TimeHelper {
  const {fps, totalFrames} = timeline;
  if (fps !== 30) throw new Error('Timeline requires 30 fps');
  if (!Number.isInteger(totalFrames) || totalFrames < 1) throw new Error(`Invalid totalFrames: ${totalFrames}`);
  const beats = new Map<string, TimelineBeat>();
  let previousEnd = 0;
  let nextSentence = 0;
  for (const beat of timeline.beats) {
    checkSpan(beat, previousEnd + 1, totalFrames, `beat ${beat.id}`);
    if (beats.has(beat.id)) throw new Error(`Duplicate beat ${beat.id}`);
    if (beat.sentenceStartIdx !== nextSentence || !Number.isInteger(beat.sentenceCount) || beat.sentenceCount < 0)
      throw new Error(`Invalid sentence indices for beat ${beat.id}`);
    nextSentence += beat.sentenceCount;
    beats.set(beat.id, beat);
    previousEnd = beat.to;
  }

  if (nextSentence !== timeline.sentences.length) throw new Error('Beat sentence counts do not match timeline');
  const cues: CueMatch[] = [];
  previousEnd = 0;
  const sentences = timeline.sentences.map((sent, index) => {
    const beat = beats.get(sent.beatId);
    if (!beat || index < beat.sentenceStartIdx || index >= beat.sentenceStartIdx + beat.sentenceCount)
      throw new Error(`Invalid beat for sentence ${sent.id}`);
    checkSpan(sent, Math.max(beat.from, previousEnd + 1), beat.to, `sentence ${sent.id}`);
    previousEnd = sent.to;
    let nextStart = sent.from;
    const chars: TimedChar[] = [];
    for (const sub of sent.subs) {
      checkSpan(sub, nextStart, sent.to, `cue in ${sent.id}`);
      nextStart = sub.to + 1;
      if (typeof sub.text !== 'string' || !Array.isArray(sub.chars)) throw new Error(`Invalid subtitle in ${sent.id}`);
      const points = Array.from(sub.text);
      if (points.length !== sub.chars.length)
        throw new Error(`Expected one timestamp per code point in ${sent.id}: ${sub.text}`);
      validateCueExtras(sub, sent.id, points);
      let lastOnset = sub.from;
      points.forEach((ch, offset) => {
        const onset = sub.chars[offset];
        if (!Number.isInteger(onset) || onset < lastOnset || onset > sub.to)
          throw new Error(`Invalid onset in ${sent.id}: ${sub.text}`);
        lastOnset = onset;
        chars.push({ch, sub, offset});
      });
      cues.push({...sub, sentenceId: sent.id, beatId: sent.beatId});
    }
    return {beatId: sent.beatId, chars};
  });
  function match(phrase: string, opts?: {beatId?: string; nth?: number}) {
    const needle = Array.from(phrase);
    if (!needle.length) throw new Error('mark() phrase must be non-empty');
    let remaining = opts?.nth ?? 0;
    if (!Number.isInteger(remaining) || remaining < 0) throw new Error('mark() nth must be a non-negative integer');
    for (const {beatId, chars} of sentences) {
      if (opts?.beatId !== undefined && beatId !== opts.beatId) continue;
      for (let i = 0; i <= chars.length - needle.length; i++) {
        if (!needle.every((ch, j) => ch === chars[i + j].ch)) continue;
        if (remaining === 0) return {first: chars[i], last: chars[i + needle.length - 1]};
        remaining--;
      }
    }
    throw new Error(`mark phrase not found: "${phrase}" (nth=${opts?.nth ?? 0}, beat=${opts?.beatId ?? 'all'})`);
  }

  const beatGrid = timeline.beatGrid ?? null;
  const toAuthoredFrames = (seconds: number[]) => seconds
    .map((second) => {
      if (!Number.isFinite(second) || second < 0) throw new Error(`Invalid beat grid time: ${second}`);
      return Math.round(second * fps) + 1;
    })
    .filter((frame) => frame <= totalFrames)
    .sort((a, b) => a - b);
  const beatFrames = beatGrid
    ? {beat: toAuthoredFrames(beatGrid.beats_s), downbeat: toAuthoredFrames(beatGrid.downbeats_s)}
    : {beat: [], downbeat: []};

  function nearestBeat(frame: number, kind: BeatKind = 'beat'): number | null {
    if (!Number.isFinite(frame)) return null;
    const frames = beatFrames[kind];
    const i = frames.findIndex((beat) => beat >= frame);
    if (i === -1) return frames.at(-1) ?? null;
    const previous = frames[i - 1];
    const next = frames[i];
    return previous !== undefined && frame - previous <= next - frame ? previous : next;
  }

  return {
    fps,
    totalFrames,
    beat(idOrIndex) {
      const found = typeof idOrIndex === 'number' ? timeline.beats[idOrIndex] : beats.get(idOrIndex);
      if (!found) throw new Error(`Beat not found: ${idOrIndex}`);
      return {...found, duration: found.to - found.from + 1, progress: (frame) => seg(frame, found.from, found.to)};
    },
    mark(phrase, opts) {
      const {sub, offset} = match(phrase, opts).first;
      return sub.chars[offset];
    },
    markEnd(phrase, opts) {
      const {sub, offset} = match(phrase, opts).last;
      const onset = sub.chars[offset];
      for (let i = offset + 1; i < sub.chars.length; i++) {
        if (sub.chars[i] > onset) return sub.chars[i] - 1;
      }
      return sub.to;
    },
    charFrame(sentenceIdx, charIdx) {
      const sentence = sentences[sentenceIdx];
      if (!Number.isInteger(sentenceIdx) || !sentence) throw new Error(`charFrame: invalid sentenceIdx ${sentenceIdx}`);
      const char = sentence.chars[charIdx];
      if (!Number.isInteger(charIdx) || !char) throw new Error(`charFrame: invalid charIdx ${charIdx}`);
      return char.sub.chars[char.offset];
    },
    cueAt(frame) {
      if (!Number.isInteger(frame) || frame < 1 || frame > totalFrames) return null;
      let lo = 0;
      let hi = cues.length - 1;
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        const cue = cues[mid];
        if (frame < cue.from) hi = mid - 1;
        else if (frame > cue.to) lo = mid + 1;
        else return cue;
      }
      return null;
    },
    beatGrid,
    beatsIn(fromFrame, toFrame, kind = 'beat') {
      return beatFrames[kind].filter((frame) => frame >= fromFrame && frame <= toFrame);
    },
    nearestBeat,
    isOnBeat(frame, toleranceFrames = 0, kind = 'beat') {
      const nearest = nearestBeat(frame, kind);
      return nearest !== null && Math.abs(frame - nearest) <= toleranceFrames;
    },
  };
}
