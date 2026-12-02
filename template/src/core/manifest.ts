import type {FilmManifest, SoundEvent, TextBlock} from './types';

export class ManifestBuilder {
  private readonly events: SoundEvent[] = [];
  private readonly texts: TextBlock[] = [];

  event(ev: SoundEvent): this {
    if (typeof ev.type !== 'string' || !ev.type.trim()) throw new Error('SoundEvent type must be non-empty');
    if (!Number.isInteger(ev.frame) || ev.frame < 1) throw new Error(`Invalid frame ${ev.frame} for event ${ev.type}`);
    for (const key of ['gain', 'pan', 'pitch', 'duration'] as const) {
      if (key in ev && !Number.isFinite(ev[key])) throw new Error(`Invalid ${key} for event ${ev.type}`);
    }
    this.events.push({...ev});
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

  build(meta: {
    style: string;
    slug: string;
    durationInFrames: number;
    fps?: number;
    width?: number;
    height?: number;
  }): FilmManifest {
    const {durationInFrames} = meta;
    for (const key of ['style', 'slug'] as const) {
      if (typeof meta[key] !== 'string' || !meta[key].trim()) throw new Error(`Film ${key} must be non-empty`);
    }
    if (!Number.isInteger(durationInFrames) || durationInFrames < 1)
      throw new Error(`Invalid durationInFrames: ${durationInFrames}`);
    if (meta.fps !== undefined && meta.fps !== 30) throw new Error('Manifest requires 30 fps');
    for (const ev of this.events) {
      if (ev.frame > durationInFrames)
        throw new Error(`Event ${ev.type} at ${ev.frame} exceeds ${durationInFrames} frames`);
    }
    for (const block of this.texts) {
      if (block.toFrame > durationInFrames)
        throw new Error(`Text ${block.id} ends at ${block.toFrame}, after ${durationInFrames}`);
    }
    return {
      ...meta,
      fps: meta.fps ?? 30,
      width: meta.width ?? 1920,
      height: meta.height ?? 1080,
      events: [...this.events].sort((a, b) => a.frame - b.frame),
      texts: [...this.texts].sort((a, b) => a.fromFrame - b.fromFrame),
    };
  }
}
