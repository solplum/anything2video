export type Mood = 'tech' | 'upbeat' | 'knowledge' | 'epic' | 'calm';

export type StyleId =
  | 'chalkboard'
  | 'sand'
  | 'guofeng'
  | 'sketch'
  | 'dark-tech'
  | 'flat'
  | 'retro-crt'
  | 'paper-collage'
  | 'kinetic-type'
  | 'print';

export type MusicSpec =
  | {mode: 'none'}
  | {mode: 'auto'; mood: Mood}
  | {mode: 'file'; path: string};

export type SourceRef = {
  id: string;
  title: string;
  url: string;
};

export type SceneBase = {
  id: string;
  narration: string[];
  sourceIds?: string[];
  icon?: string;
};

export type TitleScene = SceneBase & {
  type: 'title';
  heading: string;
  sub?: string;
};

export type PointScene = SceneBase & {
  type: 'point';
  heading: string;
  body?: string;
};

export type ListScene = SceneBase & {
  type: 'list';
  heading: string;
  items: {text: string; icon?: string}[];
};

export type CompareScene = SceneBase & {
  type: 'compare';
  heading?: string;
  left: {label: string; points: string[]};
  right: {label: string; points: string[]};
};

export type StepsScene = SceneBase & {
  type: 'steps';
  heading?: string;
  steps: {text: string; icon?: string}[];
};

export type StatScene = SceneBase & {
  type: 'stat';
  value: number;
  decimals?: number;
  prefix?: string;
  unit?: string;
  label: string;
};

export type TimelineScene = SceneBase & {
  type: 'timeline';
  heading?: string;
  events: {when: string; text: string}[];
};

export type QuoteScene = SceneBase & {
  type: 'quote';
  text: string;
  by: string;
};

export type EndScene = SceneBase & {
  type: 'end';
  heading: string;
  takeaway: string;
};

export type Scene =
  | TitleScene
  | PointScene
  | ListScene
  | CompareScene
  | StepsScene
  | StatScene
  | TimelineScene
  | QuoteScene
  | EndScene;

export type Plan = {
  version: 1;
  topic: string;
  lang: 'zh';
  title: string;
  music: MusicSpec;
  sources: SourceRef[];
  scenes: Scene[];
};

export type TimelineSentence = {
  id: string;
  chapter: number;
  from: number;
  to: number;
  text: string;
  subs: Array<{from: number; to: number; text: string; chars?: number[]}>;
};

export type TimelineChapter = {
  n: number;
  title: string;
  from: number;
};

export type SceneSpan = {
  id: string;
  from: number;
  to: number;
  sentenceStartIdx: number;
  sentenceCount: number;
};

export type Timeline = {
  fps: number;
  totalFrames: number;
  sentences: TimelineSentence[];
  chapters: TimelineChapter[];
  sceneSpans: SceneSpan[];
};

export type RenderProps = {
  plan: Plan;
  timeline: Timeline;
  style: StyleId;
};
