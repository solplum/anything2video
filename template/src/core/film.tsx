import React, {createContext, useContext, useMemo} from 'react';
import {Audio, Composition, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {aspectFromDimensions, getLayoutSpec, type AspectRatio} from './aspect';
import {CLASSIC_STYLE_CONTRACT, resolveEffectiveSubtitleMode, type SubtitleMode} from './contract';
import {STYLE_CONTRACTS} from './styleContracts';
import {ManifestBuilder} from './manifest';
import {collectHanziFromStrings, loadHanziChars} from './strokes';
import {Fonts} from './text';
import {createTimeHelper, type TimeHelper} from './time';
import type {StyleId} from './styleIds';
import type {FilmManifest, FilmProps, ResolvedFilmProps, HanziCharData, ScriptJson, Timeline} from './types';

export interface FilmContextValue extends FilmProps {
  frame: number;
  t: number;
  fps: number;
  width: number;
  height: number;
  aspect: AspectRatio;
  subtitleMode: SubtitleMode;
  safeBottom: number;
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
  subtitleMode: SubtitleMode;
  safeBottom: number;
  manifest: ManifestBuilder;
}

export interface DefineFilmOptions {
  style: StyleId;
  slug: string;
  defaultAudioSrc?: string;
  defaultAspect?: AspectRatio;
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

export type FilmRootComponent = React.FC<{compositionId?: string}> & {
  resolveProps: (props?: Partial<FilmProps>) => Promise<ResolvedFilmProps>;
  defaultProps: FilmProps;
};

export function defineFilm(options: DefineFilmOptions): {
  Root: FilmRootComponent;
  FilmView: React.FC<ResolvedFilmProps>;
  resolveProps: (props?: Partial<FilmProps>) => Promise<ResolvedFilmProps>;
  defaultProps: FilmProps;
} {
  const {style, slug, defaultAspect, defaultScript, defaultTimeline, collectHanziChars, buildManifest, Component} = options;
  const styleContract = STYLE_CONTRACTS[style] ?? CLASSIC_STYLE_CONTRACT;
  const defaultSubtitleMode = options.defaultAspect ? styleContract.subtitleMode : styleContract.subtitleMode;
  const defaultSpec = getLayoutSpec(defaultAspect, defaultSubtitleMode);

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
    const aspect = props.aspect ?? defaultAspect ?? '16:9';
    const subtitleMode = resolveEffectiveSubtitleMode({
      subtitleMode: props.subtitleMode,
      contract: props.contract ?? styleContract,
      noSubtitles: props.noSubtitles,
    });
    const {width, height, safeBottom} = getLayoutSpec(aspect, subtitleMode);
    const time = createTimeHelper(timeline);
    const builder = new ManifestBuilder();
    builder.collect(time.totalFrames, () =>
      buildManifest({script, timeline, time, fps: time.fps, width, height, subtitleMode, safeBottom, manifest: builder})
    );
    const meta = {style, slug: resolvedSlug, durationInFrames: time.totalFrames, width, height};
    const additional = collectHanziChars?.({script, timeline, time, manifest: builder.declaredManifest(meta)}) ?? [];
    const hanziData = await loadHanziChars(collectHanziFromStrings([...builder.handwritingTexts, ...additional]));
    const manifest = builder.build(meta, hanziData);
    return {
      ...props, style, slug: resolvedSlug, script, timeline, aspect, subtitleMode, manifest, hanziData,
      audioSrc: props.audioSrc ?? defaultProps.audioSrc,
    };
  }

  const FilmView: React.FC<FilmProps> = (props) => {
    const remotionFrame = useCurrentFrame();
    const frame = remotionFrame + 1;
    const {fps, width, height} = useVideoConfig();
    const {aspect} = aspectFromDimensions(width, height);
    const subtitleMode = resolveEffectiveSubtitleMode({
      subtitleMode: props.subtitleMode,
      contract: props.contract ?? styleContract,
      noSubtitles: props.noSubtitles,
    });
    const {safeBottom} = getLayoutSpec(aspect, subtitleMode);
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
        aspect,
        subtitleMode,
        safeBottom,
        time,
        manifest,
        hanziData,
      }),
      [props, remotionFrame, frame, fps, width, height, aspect, subtitleMode, safeBottom, time, manifest, hanziData]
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

  const RootComponent: React.FC<{compositionId?: string}> = ({compositionId = 'Film'} = {}) => (
    <Composition
      id={compositionId}
      component={FilmView}
      durationInFrames={defaultTimeline.totalFrames}
      fps={30}
      width={defaultSpec.width}
      height={defaultSpec.height}
      defaultProps={defaultProps}
      calculateMetadata={async ({props}) => {
        const resolved = await resolveProps(props);
        const {durationInFrames, width, height} = resolved.manifest;
        return {durationInFrames, fps: 30, width, height, props: resolved};
      }}
    />
  );
  const Root: FilmRootComponent = Object.assign(RootComponent, {resolveProps, defaultProps});

  return {Root, FilmView, resolveProps, defaultProps};
}
