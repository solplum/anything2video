import React from 'react';
import {Img, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {defineFilm, seg, useFilm, type AssetsManifest, type DefineFilmOptions, type TimeHelper} from '../../core';
import {STUDIO_COLORS as C, STUDIO_LAYOUT as L} from './palette';
import {ConceptCard, StudioDesk, type Concept} from './overlays';
import {StudioSubtitles} from './StudioSubtitles';

type Range = {from: number; to: number};
export type ShotContext = {frame: number; localFrame: number; time: TimeHelper};
export type StudioTake = {assetId: string; sourceFrame?: number};
export type StudioShot = Range & (
  | {kind: 'host'; zoom?: number; concept?: Concept; take?: StudioTake}
  | {kind: 'broll'; assetId: string; sourceFrame?: number; transitionFrames?: number}
  | {kind: 'procedural'; render: (ctx: ShotContext) => React.ReactNode; hostPip?: boolean | StudioTake}
);

export interface StudioStageProps {
  avatarAssetId?: string;
  shots: readonly StudioShot[];
}

function videoSource(manifest: AssetsManifest | undefined, id: string, lastFrame: number): string {
  const asset = manifest?.assets.find(a => a.id === id);
  if (!id || (manifest?.policy !== 'real-assets' && manifest?.policy !== 'hybrid') ||
      asset?.kind !== 'video' || !asset.publicPath?.trim() || /(^[a-z]+:|^[/\\]|\.\.)/i.test(asset.publicPath))
    throw new Error('studio-host requires an unlocked staged video: ' + id);
  if (asset.fps !== undefined && asset.fps !== 30) throw new Error(id + ' must be normalized to 30 fps');
  if (!asset.durationSec || Math.round(asset.durationSec * 30) < lastFrame)
    throw new Error(id + ' has insufficient video for frame ' + lastFrame);
  return asset.publicPath;
}

export function resolveStudioShots({shots, avatarAssetId}: StudioStageProps, totalFrames: number, assets?: AssetsManifest) {
  let next = 1;
  let lastHostFrame = 1;
  const clips = new Map<number, string>();
  for (const shot of shots) {
    if (shot.from !== next || !Number.isInteger(shot.to) || shot.to < next || shot.to > totalFrames)
      throw new Error('Studio shots must be contiguous, starting at frame 1');
    if (shot.kind === 'broll') {
      const {sourceFrame = 1, transitionFrames = 0} = shot;
      if (!Number.isInteger(sourceFrame) || sourceFrame < 1 || !Number.isInteger(transitionFrames)
          || transitionFrames < 0 || transitionFrames * 2 > shot.to - shot.from + 1)
        throw new Error('Invalid B-roll sourceFrame or transitionFrames');
      clips.set(shot.from, videoSource(assets, shot.assetId, sourceFrame + shot.to - shot.from));
    } else if (shot.kind === 'host' || shot.kind === 'procedural') {
      if (shot.kind === 'host' && shot.zoom !== undefined && !(Number.isFinite(shot.zoom) && shot.zoom >= 1 && shot.zoom <= 1.12))
        throw new Error('Studio host zoom must be between 1 and 1.12');
      const take = shot.kind === 'host' ? shot.take : shot.hostPip;
      if (typeof take === 'object') {
        const source = take.sourceFrame ?? 1;
        if (!Number.isInteger(source) || source < 1) throw new Error('Invalid presenter sourceFrame');
        clips.set(shot.from,videoSource(assets,take.assetId,source + shot.to - shot.from));
      } else if (shot.kind === 'host' || take) lastHostFrame = shot.to;
    } else throw new Error('Invalid studio shot kind');
    next = shot.to + 1;
  }
  if (next !== totalFrames + 1) throw new Error('Studio shots must cover the full timeline');
  const avatar = avatarAssetId === undefined ? undefined : videoSource(assets, avatarAssetId, lastHostFrame);
  return {avatar, clips};
}

const cover: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover', display: 'block'};

function Footage({src, frame, trimBefore, style = cover}: {
  src: string; frame: number; trimBefore?: number; style?: React.CSSProperties;
}) {
  const {assetsManifest} = useFilm();
  const asset = assetsManifest?.assets.find(a => a.publicPath === src);
  if (asset && 'studioFrames' in asset) {
    return <Img src={staticFile(src + '.frames/' + frame + '.png')} style={style} />;
  }
  return <OffthreadVideo muted src={staticFile(src)} trimBefore={trimBefore} style={style} />;
}

function Host({src, sourceFrame, zoom = 1}: {src?: string; sourceFrame?: number; zoom?: number}) {
  const {frame} = useFilm();
  return <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
    <div style={{position: 'absolute', inset: 0, transformOrigin: '50% 38%', transform: 'scale(' + zoom + ')'}}>
      {src === undefined ? <StudioDesk frame={frame} /> : <Footage src={src} frame={sourceFrame ?? frame} />}
    </div>
  </div>;
}

export function StudioStage(props: StudioStageProps) {
  const {frame, width, height, time, assetsManifest} = useFilm();
  if (width !== L.width || height !== L.height) throw new Error('studio-host requires 16:9');
  const {avatar, clips} = resolveStudioShots(props, time.totalFrames, assetsManifest);
  const shot = props.shots.find(s => s.from <= frame && s.to >= frame)!;
  const localFrame = frame - shot.from + 1;
  const pip = L.pip;
  const presenter = (take?: StudioTake | boolean, zoom?: number) => {
    if (typeof take !== 'object') return <Host src={avatar} zoom={zoom} />;
    return <Sequence from={shot.from - (take.sourceFrame ?? 1)} layout="none">
      <Host src={clips.get(shot.from)!} sourceFrame={localFrame + (take.sourceFrame ?? 1) - 1} zoom={zoom} />
    </Sequence>;
  };
  let scene: React.ReactNode;
  if (shot.kind === 'host') {
    scene = <>
      {presenter(shot.take, shot.zoom)}
      {shot.concept && <ConceptCard card={shot.concept} age={localFrame - 1} />}
    </>;
  } else if (shot.kind === 'broll') {
    const n = shot.transitionFrames ?? 0;
    const opacity = n ? seg(Math.min(localFrame, shot.to - frame + 1), 0, n + 1) : 1;
    scene = <Sequence from={shot.from - 1} durationInFrames={shot.to - shot.from + 1}>
      <Footage src={clips.get(shot.from)!} frame={localFrame + (shot.sourceFrame ?? 1) - 1}
        trimBefore={(shot.sourceFrame ?? 1) - 1} style={{...cover, opacity}} />
    </Sequence>;
  } else {
    scene = <>
      {shot.render({frame, localFrame, time})}
      {shot.hostPip && <div data-studio-pip="" style={{position: 'absolute', left: pip.x, top: pip.y,
        width: pip.width, height: pip.height, borderRadius: 18, overflow: 'hidden', boxShadow: '0 0 0 2px #a2f2ea80'}}>
        <div style={{width, height, transformOrigin: '0 0', transform: 'scale(' + pip.width / width + ')'}}>
          {presenter(shot.hostPip)}
        </div>
      </div>}
    </>;
  }
  return <div data-studio-shot={shot.kind} style={{position: 'absolute', inset: 0, background: C.ink}}>
    {scene}
    <StudioSubtitles />
  </div>;
}

type StudioOptions = Pick<DefineFilmOptions, 'slug' | 'defaultScript' | 'defaultTimeline' | 'defaultAudioSrc'> & {
  avatarAssetId?: string;
  shots: (time: TimeHelper) => readonly StudioShot[];
  buildManifest?: DefineFilmOptions['buildManifest'];
};

export function defineStudioFilm({avatarAssetId, shots, buildManifest, ...options}: StudioOptions) {
  return defineFilm({
    ...options,
    style: 'studio-host',
    buildManifest(ctx) {
      if (ctx.width !== L.width || ctx.height !== L.height) throw new Error('studio-host requires 16:9');
      const plan = shots(ctx.time);
      resolveStudioShots({shots: plan, avatarAssetId}, ctx.time.totalFrames, ctx.assetsManifest);
      ctx.manifest.shotStarts(...plan.map(s => s.from));
      for (const shot of plan) {
        if (shot.kind !== 'host' || !shot.concept) continue;
        const {x, y, width, height} = L.card;
        ctx.manifest.text({id: 'concept-' + shot.from, text: shot.concept.title, fontSize: 42,
          fromFrame: shot.from, writeEndFrame: Math.min(shot.to, shot.from + 10), toFrame: shot.to,
          box: [x, y, x + width, y + height]});
      }
      buildManifest?.(ctx);
    },
    Component: () => {
      const {time} = useFilm();
      return <StudioStage avatarAssetId={avatarAssetId} shots={shots(time)} />;
    },
  });
}
