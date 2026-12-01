import React, {createContext, useContext, useMemo} from 'react';
import {Audio, Composition, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ManifestBuilder} from './manifest';
import {collectHanziFromStrings, loadHanziChars} from './strokes';
import {Fonts} from './text';
import {createTimeHelper, type TimeHelper} from './time';
import type {FilmManifest, FilmProps, HanziCharData, ScriptJson, Timeline} from './types';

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
  defaultScript: ScriptJson;
  defaultTimeline: Timeline;
  collectHanziChars?: (ctx: {script: ScriptJson; timeline: Timeline; time: TimeHelper}) => Iterable<string>;
  buildManifest: (ctx: BuildManifestContext) => void;
  Component: React.FC;
}

export function defineFilm(options: DefineFilmOptions): {
  Root: React.FC;
  FilmView: React.FC<FilmProps>;
  defaultProps: FilmProps;
} {
  const {
    style,
    slug,
    defaultScript,
    defaultTimeline,
    collectHanziChars,
    buildManifest,
    Component,
  } = options;

  const computeManifest = (script: ScriptJson, timeline: Timeline): FilmManifest => {
    const fps = 30;
    const width = 1920;
    const height = 1080;
    const time = createTimeHelper(timeline);
    const builder = new ManifestBuilder();
    buildManifest({script, timeline, time, fps, width, height, manifest: builder});
    return builder.build({
      style,
      slug,
      durationInFrames: Math.max(1, timeline.totalFrames),
      fps,
      width,
      height,
    });
  };

  const FilmView: React.FC<FilmProps> = (props) => {
    const frame = useCurrentFrame();
    const {fps, width, height} = useVideoConfig();
    const time = useMemo(() => createTimeHelper(props.timeline), [props.timeline]);
    const manifest = useMemo(
      () => props.manifest ?? computeManifest(props.script, props.timeline),
      [props.manifest, props.script, props.timeline]
    );
    const hanziData = props.hanziData ?? {};

    const value = useMemo<FilmContextValue>(
      () => ({
        ...props,
        frame,
        t: frame / fps,
        fps,
        width,
        height,
        time,
        manifest,
        hanziData,
      }),
      [props, frame, fps, width, height, time, manifest, hanziData]
    );

    return (
      <FilmContext.Provider value={value}>
        <Fonts />
        <Audio src={staticFile(props.audioSrc || 'audio.wav')} />
        <Component />
      </FilmContext.Provider>
    );
  };

  const defaultProps: FilmProps = {
    style,
    slug,
    script: defaultScript,
    timeline: defaultTimeline,
  };

  const Root: React.FC = () => (
    <Composition
      id="Film"
      component={FilmView}
      durationInFrames={Math.max(1, defaultTimeline.totalFrames)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={defaultProps}
      calculateMetadata={async ({props}) => {
        const script = props.script ?? defaultScript;
        const timeline = props.timeline ?? defaultTimeline;
        const time = createTimeHelper(timeline);
        const manifest = computeManifest(script, timeline);

        const baseTexts: Array<string | undefined> = [
          script.title,
          ...script.beats.flatMap((b) => b.narration),
          ...manifest.texts.map((tb) => tb.text),
        ];
        const charSet = new Set<string>(collectHanziFromStrings(baseTexts));
        if (collectHanziChars) {
          for (const ch of collectHanziChars({script, timeline, time})) {
            for (const c of Array.from(ch)) charSet.add(c);
          }
        }
        const hanziData = await loadHanziChars(charSet);

        return {
          durationInFrames: Math.max(1, timeline.totalFrames),
          fps: 30,
          width: 1920,
          height: 1080,
          props: {
            ...props,
            style: props.style ?? style,
            slug: props.slug ?? slug,
            script,
            timeline,
            manifest,
            hanziData,
          },
        };
      }}
    />
  );

  return {Root, FilmView, defaultProps};
}
