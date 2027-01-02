import type {AspectRatio} from './aspect';
import type {BeatEra, BeatScoreCue, FilmContract, SubtitleMode} from './contract';
import type {FoleyType} from './foleyTypes';

export type {AspectRatio} from './aspect';
export type {FoleyType} from './foleyTypes';

export type Mood = 'tech' | 'upbeat' | 'knowledge' | 'epic' | 'calm';

/** Code points [startChar, endChar), authored frames [from, to]. */
export interface WordTiming {
  startChar: number;
  endChar: number;
  from: number;
  to: number;
}

/** Authored spans include both endpoints. chars holds one onset per Unicode code point. */
export interface TimelineSub {
  from: number;
  to: number;
  text: string;
  chars: number[];
  secondaryText?: string;
  words?: WordTiming[];
}

export interface TimelineSentence {
  id: string;
  beatId: string;
  from: number;
  to: number;
  text: string;
  subs: TimelineSub[];
}

export interface TimelineBeat {
  id: string;
  intent: string;
  from: number;
  to: number;
  sentenceStartIdx: number;
  sentenceCount: number;
}

export interface BeatGrid {
  bpm: number;
  beats_s: number[];
  downbeats_s: number[];
  reliable?: boolean;
  track?: string;
}

export interface Timeline {
  fps: number;
  totalFrames: number;
  sentences: TimelineSentence[];
  beats: TimelineBeat[];
  beatGrid?: BeatGrid;
}

export interface ScriptBeat {
  id: string;
  intent: string;
  narration: string[];
  translation?: string[];
  sourceIds: string[];
  visual: string;
  durationSec?: number;
  score?: BeatScoreCue;
  era?: BeatEra;
}

export interface ScriptSource {
  id: string;
  title: string;
  url: string;
}

export interface ScriptJson {
  version: 3;
  topic: string;
  title: string;
  mood: Mood;
  sources: ScriptSource[];
  beats: ScriptBeat[];
}

export interface SoundEvent {
  /** Authored frame in 1..durationInFrames. */
  frame: number;
  type: FoleyType;
  gain?: number;
  pan?: number;
  duration?: number;
  pitch?: number;
  meta?: Record<string, unknown>;
}

export interface TextBlock {
  id: string;
  text: string;
  fromFrame: number;
  toFrame: number;
  writeEndFrame: number;
  fontSize: number;
  box: [number, number, number, number];
  pass?: boolean;
}

export interface DeclaredHold {
  fromFrame: number;
  toFrame: number;
  reason: string;
  kind?: 'hold' | 'blank';
}

/** A one-dimensional, normalized physical approach. 0 = departure, 1 = target.
 * Samples are made by the same pure function that drives the subject on screen. */
export interface ActionTrace {
  id: string;
  from: number;
  contact: number;
  samples: number[];
  follow?: number[];
  sound?: FoleyType;
  soundOffset?: number;
  matchCut?: number;
  constantSpeed?: boolean;
}

export interface FilmManifest {
  actions?: ActionTrace[];
  style: string;
  slug: string;
  durationInFrames: number;
  fps: number;
  width: number;
  height: number;
  events: SoundEvent[];
  texts: TextBlock[];
  holds?: DeclaredHold[];
  shotStarts?: number[];
}

export interface HanziCharData {
  strokes: string[];
  medians: [number, number][][];
  radStrokes?: number[];
}

export interface AssetRecord {
  id: string;
  kind: 'image' | 'video' | 'code' | 'document' | 'ai-image';
  path: string;
  publicPath?: string;
  source: string;
  license: string;
  attribution?: string;
  provider?: string;
  model?: string;
  prompt?: string;
  sha256?: string;
  width?: number;
  height?: number;
  durationSec?: number;
  hasAudio?: boolean;
  fps?: number;
}

export interface AssetsManifest {
  version: number;
  policy: 'procedural' | 'real-assets' | 'ai-images' | 'hybrid';
  assets: AssetRecord[];
}

export interface FilmProps extends Record<string, unknown> {
  style: string;
  slug: string;
  script: ScriptJson;
  timeline: Timeline;
  audioSrc?: string;
  noSubtitles?: boolean;
  subtitleMode?: SubtitleMode;
  contract?: FilmContract;
  manifest?: FilmManifest;
  hanziData?: Record<string, HanziCharData>;
  aspect?: AspectRatio;
  assetsManifest?: AssetsManifest;
}

export interface ResolvedFilmProps extends FilmProps {
  manifest: FilmManifest;
  hanziData: Record<string, HanziCharData>;
}
