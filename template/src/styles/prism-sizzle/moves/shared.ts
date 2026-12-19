import {
  ManifestBuilder,
  pickBeatBoundaries,
  pickBeatHitFrame,
  type BeatCueKind,
  type BeatGrid,
  type Vec2,
} from '../../../core';
import type {PrismMediaSlot} from '../media';
import type {PrismPolarity} from '../palette';

export interface MatchCutBeat {
  polarity: PrismPolarity;
  tag: string;
  word: string;
  motif: 'grid' | 'radar' | 'bars' | 'burst';
  media?: PrismMediaSlot;
}

export const DEFAULT_MATCH_BEATS: ReadonlyArray<MatchCutBeat> = [
  {polarity: 'obsidian', tag: 'BEAT 01 // SPEED', word: 'VELOCITY', motif: 'grid'},
  {polarity: 'chalk', tag: 'BEAT 02 // OPTICS', word: 'PRECISION', motif: 'radar'},
  {polarity: 'lime', tag: 'BEAT 03 // LATENCY', word: '0.4ms', motif: 'bars'},
  {polarity: 'obsidian', tag: 'BEAT 04 // IGNITE', word: 'AETHER', motif: 'burst'},
];

export function resolveBentoHitFrame(
  startFrame: number,
  endFrame: number,
  beatGrid?: BeatGrid | null,
): number {
  if (!beatGrid) {
    return startFrame + Math.round((endFrame - startFrame) * 0.56);
  }
  return pickBeatHitFrame(beatGrid, startFrame, endFrame, 0.56, {kind: 'auto'}).frame;
}

export function getMatchCutBoundaries(
  startFrame: number,
  endFrame: number,
  count = DEFAULT_MATCH_BEATS.length,
  beatGrid?: BeatGrid | null,
  kind: BeatCueKind | 'auto' = 'auto',
): number[] {
  const {boundaries} = pickBeatBoundaries(beatGrid, startFrame, endFrame, count, {kind});
  ManifestBuilder.recordShotSequence(boundaries, endFrame);
  return [...boundaries];
}

export function regularPolygonRing(cx: number, cy: number, r: number, sides: number, rotDeg = -90): Vec2[] {
  return Array.from({length: sides}, (_, i) => {
    const a = ((rotDeg + (360 * i) / sides) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  });
}

export function starPolygonRing(cx: number, cy: number, outerR: number, innerR: number, points: number): Vec2[] {
  return Array.from({length: points * 2}, (_, i) => {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = ((-90 + (180 * i) / points) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  });
}
