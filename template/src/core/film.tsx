import React, {createContext, useContext, useMemo} from 'react';
import {Audio, Composition, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ManifestBuilder} from './manifest';
import {collectHanziFromStrings, loadHanziChars} from './strokes';
import {Fonts} from './text';
import {createTimeHelper, type TimeHelper} from './time';
import type {FilmManifest, FilmProps, ResolvedFilmProps, HanziCharData, ScriptJson, Timeline} from './types';

export interface FilmContextValue extends FilmProps {
  frame: number;
  t: number;
  fps: number;
  width: number;
  height: number;
  time: TimeHelper;
  manifest: FilmManifest;
  hanziData: Record<string, HanziCharData>;
}

const FilmContext = createContext<FilmContextValue | null>(null);

export function useFilm(): FilmContextValue {
  const ctx = useContext(FilmContext);
  if (!ctx) {
    throw new Error('useFilm() must be called inside a component wrapped by defineFilm()');
  }
  return ctx;
}

export interface BuildManifestContext {
  script: ScriptJson;
  timeline: Timeline;
  time: TimeHelper;
  fps: number;
  width: number;
  height: number;
  manifest: ManifestBuilder;
}

export interface DefineFilmOptions {
  style: string;
  slug: string;
  defaultAudioSrc?: string;
  defaultScript: ScriptJson;
  defaultTimeline: Timeline;
  collectHanziChars?: (ctx: {
    script: ScriptJson;
    timeline: Timeline;
    time: TimeHelper;
    manifest: FilmManifest;
  }) => Iterable<string>;
  buildManifest: (ctx: BuildManifestContext) => void;
  Component: React.FC;
}

export function defineFilm(options: DefineFilmOptions): {
  Root: React.FC<{compositionId?: string}>;
  FilmView: React.FC<ResolvedFilmProps>;
  resolveProps: (props?: Partial<FilmProps>) => Promise<ResolvedFilmProps>;
  defaultProps: FilmProps;
} {
  const {style, slug, defaultScript, defaultTimeline, collectHanziChars, buildManifest, Component} = options;

  const defaultProps = {
    style,
    slug,
    script: defaultScript,
    timeline: defaultTimeline,
    audioSrc: options.defaultAudioSrc ?? 'audio.wav',
  };

  async function resolveProps(props: Partial<FilmProps> = {}): Promise<ResolvedFilmProps> {
    const resolvedSlug = props.slug === undefined ? slug : props.slug;
    if (props.style !== undefined && props.style !== style)
      throw new Error(`Expected style ${style}, received ${props.style}`);
    const script = props.script === undefined ? defaultScript : props.script;
    const timeline = props.timeline === undefined ? defaultTimeline : props.timeline;
    const time = createTimeHelper(timeline);
    const builder = new ManifestBuilder();
    buildManifest({script, timeline, time, fps: time.fps, width: 1920, height: 1080, manifest: builder});
    const meta = {style, slug: resolvedSlug, durationInFrames: time.totalFrames};
    const additional = collectHanziChars?.({script, timeline, time, manifest: builder.declaredManifest(meta)}) ?? [];
    const hanziData = await loadHanziChars(collectHanziFromStrings([...builder.handwritingTexts, ...additional]));
    const manifest = builder.build(meta, hanziData);
    return {
      ...props, style, slug: resolvedSlug, script, timeline, manifest, hanziData,
      audioSrc: props.audioSrc ?? defaultProps.audioSrc,
    };
  }

  const FilmView: React.FC<FilmProps> = (props) => {
    const remotionFrame = useCurrentFrame();
    const frame = remotionFrame + 1;
    const {fps, width, height} = useVideoConfig();
    const time = useMemo(() => createTimeHelper(props.timeline), [props.timeline]);
    const {manifest, hanziData} = props;
    if (!manifest || !hanziData) throw new Error('FilmView requires props from resolveProps() or calculateMetadata');

    const value = useMemo<FilmContextValue>(
      () => ({
        ...props,
        frame,
        t: remotionFrame / fps,
        fps,
        width,
        height,
        time,
        manifest,
        hanziData,
      }),
      [props, remotionFrame, frame, fps, width, height, time, manifest, hanziData]
    );

    return (
      <FilmContext.Provider value={value}>
        <Audio src={staticFile(props.audioSrc ?? defaultProps.audioSrc)} />
        <Fonts>
          <Component />
        </Fonts>
      </FilmContext.Provider>
    );
  };

  const Root: React.FC<{compositionId?: string}> = ({compositionId = 'Film'} = {}) => (
    <Composition
      id={compositionId}
      component={FilmView}
      durationInFrames={defaultTimeline.totalFrames}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={defaultProps}
      calculateMetadata={async ({props}) => {
        const resolved = await resolveProps(props);
        return {durationInFrames: resolved.timeline.totalFrames, fps: 30, width: 1920, height: 1080, props: resolved};
      }}
    />
  );

  return {Root, FilmView, resolveProps, defaultProps};
}
