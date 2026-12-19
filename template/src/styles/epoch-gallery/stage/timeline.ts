import {
  clamp01, collectProximityEvents, type ManifestBuilder, type ProximityTriggerSpec, type SoundEvent, type Timeline,
} from '../../../core';
import {GALLERY_ERAS} from '../eras/spec';
import {TUNABLES} from '../tunables';

export const {FRAME_W, FRAME_H, FRAME_STEP, FRAME_TOP_Y, PROLOGUE_X} = TUNABLES;

/** Returns world X origin for gallery frame index 0..7. */
export function frameLeftX(index: number): number {
  return index * FRAME_STEP;
}

/** Deterministic beat-locked Pelican X trajectory along the exhibition gallery track. */
export function makePelicanTrajectory(timeline: Timeline): (frame: number) => number {
  const beats = timeline.beats;
  const b0 = beats[0] ?? {from: 1, to: 210};
  const exitStart = b0.from + Math.round((b0.to - b0.from) * 0.56);

  return (frame: number) => {
    if (frame <= exitStart) return -410;
    if (frame <= b0.to) {
      const p = clamp01((frame - exitStart) / Math.max(1, b0.to - exitStart));
      return -280 + 280 * p;
    }
    for (let idx = 0; idx < 7; idx++) {
      const b = beats[idx + 1];
      if (!b) break;
      if (frame <= b.to) {
        const p = clamp01((frame - b.from) / Math.max(1, b.to - b.from));
        return frameLeftX(idx) + FRAME_STEP * p;
      }
    }
    return frameLeftX(6) + FRAME_STEP;
  };
}

export function buildGalleryTriggers(timeline: Timeline): ProximityTriggerSpec[] {
  return GALLERY_ERAS.slice(0, 7).map((era, idx) => ({
    id: era.id,
    triggerX: frameLeftX(idx) + FRAME_W * 0.5,
    durationFrames: TUNABLES.reactionFrames,
    foley: era.foley,
    gain: 0.72,
  }));
}

export function emitGalleryEvents({
  manifest,
  timeline,
  extraEvents = [],
}: {
  manifest: ManifestBuilder;
  timeline: Timeline;
  extraEvents?: readonly SoundEvent[];
}): void {
  const traj = makePelicanTrajectory(timeline);
  const triggers = buildGalleryTriggers(timeline);
  const prox = collectProximityEvents(triggers, traj, timeline.totalFrames);

  const b0 = timeline.beats[0] ?? {from: 1, to: 210};
  const bFin = timeline.beats.at(-1) ?? {from: 1471, to: timeline.totalFrames};
  const finMid = bFin.from + Math.round((bFin.to - bFin.from) * TUNABLES.finaleRatio);

  manifest.eventsMany([
    {frame: Math.max(1, b0.from + 8), type: 'page_turn', gain: 0.6},
    ...prox,
    {frame: Math.min(timeline.totalFrames, bFin.from + 4), type: 'archival_swell', gain: 0.68},
    {frame: Math.min(timeline.totalFrames, finMid + TUNABLES.shutterFrames[0]), type: 'camera_shutter', gain: 0.75},
    {frame: Math.min(timeline.totalFrames, finMid + TUNABLES.shutterFrames[1]), type: 'camera_shutter', gain: 0.72},
    {frame: Math.min(timeline.totalFrames, bFin.to - 24), type: 'ding', gain: 0.65},
    ...extraEvents,
  ]);
}

export interface GalleryWallProps {
  readonly prologueQuote?: string;
  readonly prologueCredit?: string;
  readonly overviewCaption?: string;
  readonly finaleCaption?: string;
  readonly finaleDelayRatio?: number;
}

export function registerGalleryTexts(manifest: ManifestBuilder, timeline: Timeline, safeBottom = 1080): void {
  const b0 = timeline.beats[0] ?? {from: 1, to: 210};
  const bFin = timeline.beats.at(-1) ?? {from: 1531, to: timeline.totalFrames};
  const finDur = Math.max(60, bFin.to - bFin.from + 1);
  const finOverviewEnd = bFin.from + Math.round(finDur * TUNABLES.finaleRatio);
  const capBottom = Math.min(safeBottom - 16, 860);
  const capTop = capBottom - 120;

  manifest.text({
    id: 'gallery-prologue-quote',
    text: '「人类自古以来就痴迷于画鹈鹕骑自行车。」',
    fromFrame: b0.from,
    writeEndFrame: Math.min(b0.to, b0.from + 34),
    toFrame: b0.to,
    fontSize: 42,
    box: [180, 320, 920, 480],
  });
  manifest.text({
    id: 'gallery-overview-caption',
    text: '「截至目前，人类共提交了 7 份答卷。」',
    fromFrame: bFin.from,
    writeEndFrame: Math.min(bFin.to, bFin.from + 20),
    toFrame: Math.min(bFin.to, finOverviewEnd + 10),
    fontSize: 44,
    box: [420, capTop, 1500, capBottom],
  });
  manifest.text({
    id: 'gallery-finale-twist',
    text: '「鹈鹕本人对此尚未发表评论。」',
    fromFrame: Math.min(bFin.to, finOverviewEnd + 18),
    writeEndFrame: Math.min(bFin.to, finOverviewEnd + 28),
    toFrame: bFin.to,
    fontSize: 44,
    box: [420, capTop, 1500, capBottom],
  });
}
