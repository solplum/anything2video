import {handwritingSchedule} from '../styles/handwriting';
import {getAspectSpec} from './aspect';
import {layoutStrokeLine, type HersheyFontName} from './strokes';
import type {ActionTrace, DeclaredHold, FilmManifest, HanziCharData, SoundEvent, TextBlock} from './types';

type ManifestMeta = Pick<FilmManifest, 'style' | 'slug' | 'durationInFrames'> &
  Partial<Pick<FilmManifest, 'fps' | 'width' | 'height'>>;
type GlyphData = Record<string, HanziCharData>;
const defaultSpec = getAspectSpec();

interface HandwritingLine {
  text: string;
  x: number;
  y: number;
  size: number;
  hersheyFont?: HersheyFontName;
  startFrame: number;
  endFrame: number;
}

interface DeclaredHandwriting {
  text: string;
  sounds: (hanziData: GlyphData) => SoundEvent[];
}

function checkedEvent(ev: SoundEvent): SoundEvent {
  if (typeof ev.type !== 'string' || !ev.type.trim()) throw new Error('SoundEvent type must be non-empty');
  if (!Number.isInteger(ev.frame) || ev.frame < 1) throw new Error(`Invalid frame ${ev.frame} for event ${ev.type}`);
  for (const key of ['gain', 'pan', 'pitch', 'duration'] as const) {
    if (key in ev && !Number.isFinite(ev[key])) throw new Error(`Invalid ${key} for event ${ev.type}`);
  }
  return {...ev};
}

export class ManifestBuilder {
  private static active?: {builder: ManifestBuilder; totalFrames: number};
  private readonly entries: (SoundEvent | DeclaredHandwriting)[] = [];
  private readonly texts: TextBlock[] = [];
  private readonly holds: DeclaredHold[] = [];
  private readonly cuts = new Set<number>();
  private readonly actions: ActionTrace[] = [];

  /** Capture one authored event, not a full-frame pixel metric. Never retain callbacks in props. */
  action(config: Omit<ActionTrace, 'samples' | 'follow'> & {
    to: number; sample: (frame: number) => number; follow?: (frame: number) => number;
  }): void {
    const {to, sample, follow, ...meta} = config;
    const {id, from, contact, matchCut, soundOffset} = meta;
    if (!id?.trim() || this.actions.some(a => a.id === id)) throw new Error('Missing or duplicate action id');
    if (![from,contact,to].every(Number.isSafeInteger) || from < 1 || from >= contact || contact > to ||
        to-from > 900 || (matchCut !== undefined && (!Number.isSafeInteger(matchCut) || matchCut <= from || matchCut > to)) ||
        (soundOffset !== undefined && (!meta.sound || !Number.isSafeInteger(soundOffset))))
      throw new RangeError(`Invalid action window: ${id}`);
    const capture = (fn: (frame: number) => number) => Array.from({length:to-from+1}, (_, i) => {
      const value = fn(from+i);
      if (!Number.isFinite(value)) throw new Error(`Invalid action sample: ${id} at ${from+i}`);
      return value;
    });
    this.actions.push({...meta, samples:capture(sample), ...(follow ? {follow:capture(follow)} : {})});
  }

  // Match-cut helpers run both in synchronous buildManifest and in the per-frame scene.
  // Only the former may add metadata. Restore the outer scope even on a failed build.
  collect(totalFrames: number, build: () => void): void {
    const previous = ManifestBuilder.active;
    ManifestBuilder.active = {builder: this, totalFrames};
    try {
      build();
    } finally {
      ManifestBuilder.active = previous;
    }
  }

  static recordShotSequence(starts: readonly number[], endFrame: number): void {
    if (!ManifestBuilder.active) return;
    const {builder, totalFrames} = ManifestBuilder.active;
    builder.shotStarts(...starts);
    if (endFrame < totalFrames) builder.shotStarts(endFrame + 1);
  }

  shotStarts(...frames: number[]): this {
    for (const frame of frames) this.cuts.add(frame);
    return this;
  }

  event(ev: SoundEvent): this {
    this.entries.push(checkedEvent(ev));
    return this;
  }

  handwriting(
    {text, x, y, size, hersheyFont, startFrame, endFrame}: HandwritingLine,
    sound: (index: number, spanInFrames: number) => Omit<SoundEvent, 'frame'>
  ): this {
    if (!Number.isInteger(startFrame) || !Number.isInteger(endFrame) || startFrame < 1 || endFrame < startFrame)
      throw new Error(`Invalid handwriting frames ${startFrame}..${endFrame} for "${text}"`);
    this.entries.push({
      text,
      sounds: (hanziData) => {
        const {items} = layoutStrokeLine(text, {x, y, size, hersheyFont, hanziData});
        return handwritingSchedule(items, startFrame, endFrame).flatMap(({item, start, end, onset}, index) =>
          item.hanzi || item.hershey?.paths.length ? [checkedEvent({...sound(index, end - start), frame: onset})] : []
        );
      },
    });
    return this;
  }

  eventsMany(evs: SoundEvent[]): this {
    for (const ev of evs) this.event(ev);
    return this;
  }

  text(block: TextBlock): this {
    if (typeof block.id !== 'string' || !block.id.trim()) throw new Error('TextBlock id must be non-empty');
    const {fromFrame, writeEndFrame, toFrame, box} = block;
    if (
      ![fromFrame, writeEndFrame, toFrame].every(Number.isInteger) ||
      !(1 <= fromFrame && fromFrame <= writeEndFrame && writeEndFrame <= toFrame)
    )
      throw new Error(`Invalid frame bounds for text ${block.id}`);
    if (!Number.isFinite(block.fontSize) || block.fontSize <= 0)
      throw new Error(`Invalid fontSize for text ${block.id}`);
    if (
      !Array.isArray(box) ||
      box.length !== 4 ||
      !Array.from(box).every(Number.isFinite) ||
      !(box[0] < box[2] && box[1] < box[3])
    )
      throw new Error(`Invalid box for text ${block.id}`);
    if (block.pass !== undefined && typeof block.pass !== 'boolean')
      throw new Error(`Invalid pass for text ${block.id}`);
    if (typeof block.text !== 'string' || (!block.pass && !block.text.trim()))
      throw new Error(`Invalid text for ${block.id}`);
    this.texts.push({...block, box: [...box]});
    return this;
  }

  hold(entry: DeclaredHold): this {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) throw new Error('Invalid hold entry');
    const {fromFrame, toFrame, reason, kind} = entry;
    if (!Number.isInteger(fromFrame) || !Number.isInteger(toFrame) || fromFrame < 1 || fromFrame > toFrame) {
      throw new Error(`Invalid hold frame bounds [${fromFrame}, ${toFrame}]`);
    }
    if (toFrame - fromFrame + 1 > 60) {
      throw new Error(`Declared hold [${fromFrame}, ${toFrame}] exceeds 60 frames`);
    }
    if (typeof reason !== 'string' || !reason.trim()) {
      throw new Error('Declared hold requires a non-empty reason');
    }
    if (kind !== undefined && kind !== 'hold' && kind !== 'blank') {
      throw new Error(`Invalid hold kind: ${kind}`);
    }
    if (this.holds.length >= 3) {
      throw new Error('At most 3 declared holds allowed per film');
    }
    this.holds.push({fromFrame, toFrame, reason: reason.trim(), ...(kind ? {kind} : {})});
    return this;
  }

  get handwritingTexts(): string[] {
    return this.entries.flatMap((entry) => 'sounds' in entry ? [entry.text] : []);
  }

  // Explicit glyph collectors can inspect the registered texts and already-authored events.
  declaredManifest(meta: ManifestMeta): FilmManifest {
    return this.toManifest(meta, this.entries.filter((entry): entry is SoundEvent => !('sounds' in entry)));
  }

  build(meta: ManifestMeta, hanziData: GlyphData = {}): FilmManifest {
    const events = this.entries.flatMap((entry) => 'sounds' in entry ? entry.sounds(hanziData) : [entry]);
    return this.toManifest(meta, events);
  }

  private toManifest(meta: ManifestMeta, events: SoundEvent[]): FilmManifest {
    const {durationInFrames} = meta;
    for (const key of ['style', 'slug'] as const) {
      if (typeof meta[key] !== 'string' || !meta[key].trim()) throw new Error(`Film ${key} must be non-empty`);
    }
    if (!Number.isInteger(durationInFrames) || durationInFrames < 1)
      throw new Error(`Invalid durationInFrames: ${durationInFrames}`);
    if (meta.fps !== undefined && meta.fps !== 30) throw new Error('Manifest requires 30 fps');
    for (const a of this.actions) {
      if (a.from+a.samples.length-1 > durationInFrames) throw new RangeError(`Action exceeds film: ${a.id}`);
    }
    for (const frame of this.cuts) {
      if (!Number.isInteger(frame) || frame < 1 || frame > durationInFrames)
        throw new Error(`Invalid shot start ${frame} for ${durationInFrames} frames`);
    }
    for (const ev of events) {
      if (ev.frame > durationInFrames)
        throw new Error(`Event ${ev.type} at ${ev.frame} exceeds ${durationInFrames} frames`);
    }
    for (const block of this.texts) {
      if (block.toFrame > durationInFrames)
        throw new Error(`Text ${block.id} ends at ${block.toFrame}, after ${durationInFrames}`);
    }
    for (const h of this.holds) {
      if (h.toFrame > durationInFrames)
        throw new Error(`Declared hold ends at ${h.toFrame}, after ${durationInFrames}`);
    }
    return {
      ...meta,
      fps: meta.fps ?? 30,
      width: meta.width ?? defaultSpec.width,
      height: meta.height ?? defaultSpec.height,
      ...(this.actions.length && {actions: this.actions.map(a => ({...a}))}),
      events: events.sort((a, b) => a.frame - b.frame),
      texts: [...this.texts].sort((a, b) => a.fromFrame - b.fromFrame),
      ...(this.cuts.size && {shotStarts: [...this.cuts].sort((a, b) => a - b)}),
      holds: [...this.holds].sort((a, b) => a.fromFrame - b.fromFrame),
    };
  }
}
