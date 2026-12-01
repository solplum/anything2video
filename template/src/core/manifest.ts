import type {FilmManifest, SoundEvent, TextBlock} from './types';

export class ManifestBuilder {
  private readonly events: SoundEvent[] = [];
  private readonly texts: TextBlock[] = [];

  event(ev: SoundEvent): this {
    if (!Number.isFinite(ev.frame)) throw new Error(`Invalid event frame for ${ev.type}`);
    if (!ev.type || !ev.type.trim()) throw new Error('SoundEvent type must be non-empty');
    this.events.push({...ev, frame: Math.round(ev.frame)});
    return this;
  }

  eventsMany(evs: SoundEvent[]): this {
    for (const ev of evs) this.event(ev);
    return this;
  }

  text(block: TextBlock): this {
    if (!block.id || !block.id.trim()) throw new Error('TextBlock id must be non-empty');
    this.texts.push({
      ...block,
      fromFrame: Math.round(block.fromFrame),
      toFrame: Math.round(block.toFrame),
      writeEndFrame: Math.round(block.writeEndFrame),
    });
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
    const events = [...this.events].sort((a, b) => a.frame - b.frame);
    const texts = [...this.texts].sort((a, b) => a.fromFrame - b.fromFrame);
    return {
      style: meta.style,
      slug: meta.slug,
      durationInFrames: Math.max(1, Math.round(meta.durationInFrames)),
      fps: meta.fps ?? 30,
      width: meta.width ?? 1920,
      height: meta.height ?? 1080,
      events,
      texts,
    };
  }
}
