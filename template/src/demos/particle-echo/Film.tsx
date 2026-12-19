import React from 'react';
import {defineFilm, useFilm, type BuildManifestContext, type ScriptJson, type Timeline} from '../../core';
import {
  ParticleStage,
  EchoSubtitles,
  curve,
  ease,
  onSurface,
  echoPulse,
  marineSnow,
  risingSilt,
  type ParticleShot,
} from '../../styles/particle-echo';
import {
  humpback,
  mineralRidge,
  abyssEye,
  wetRim,
  type Gaze,
  whaleMouth,
  shoal,
  type WhalePose,
} from './subjects';
import {paths} from './paths';

import script from './script.json';

export const DEFAULT_SCRIPT = script as ScriptJson;
const marks = [0, 3, 6, 8, 11, 14];
export const DEFAULT_TIMELINE: Timeline = {
  fps: 30,
  totalFrames: 14 * 30,
  sentences: [],
  beats: DEFAULT_SCRIPT.beats.map(({id, intent}, i) => ({
    id,
    intent,
    from: 1 + 30 * marks[i],
    to: 30 * marks[i + 1],
    sentenceStartIdx: 0,
    sentenceCount: 0,
  })),
};

export function buildManifest({timeline, manifest}: BuildManifestContext) {
  const beats = timeline.beats;
  if (beats.length !== marks.length - 1) throw new Error('The abyss demo is choreographed for five beats.');
  const beatFrame = (i: number, frac: number) => beats[i].from + Math.floor(frac * (beats[i].to + 1 - beats[i].from));
  manifest.shotStarts(...beats.map((b) => b.from), beatFrame(3, 0.55), beatFrame(4, 0.56), beatFrame(4, 0.71));
  manifest.event({frame: beats[1].from, type: 'harmonic_ping', gain: 0.07});
  manifest.event({frame: beats[2].from, type: 'heartbeat_pulse', gain: 0.12});
  manifest.event({frame: beats[3].from, type: 'menacing_rumble', gain: 0.1});
  manifest.event({frame: beats[4].from, type: 'ink_bloom', gain: 0.08});
}

export function storyTime(timeline: Timeline, frame: number) {
  const i = timeline.beats.findIndex((b) => frame < b.to + 1);
  if (i < 0) return marks[marks.length - 1];
  const {from, to} = timeline.beats[i];
  return marks[i] + ((marks[i + 1] - marks[i]) * Math.max(0, frame - from)) / (to + 1 - from);
}

export function actor(t: number): WhalePose {
  const c = (k: keyof typeof paths) => curve(t, paths[k]);
  return {
    time: t,
    center: [c('px'), c('py')],
    scale: 1620 / Math.exp(c('baseZ')),
    pitch: c('pitch'),
    yaw: c('whaleYaw'),
    roll: c('bank'),
    turn: c('turn'),
    stroke: t * 1.837 + 0.44 * Math.sin(0.791 * t) + 0.371 + 0.414 * ease(7.03, 8.672, t),
    thrust:
      0.87 +
      0.26 * ease(4.72, 5.88, t) -
      0.49 * ease(6.05, 7.03, t) +
      0.37 * ease(7.76, 8.53, t) -
      0.33 * ease(12.16, 13.36, t),
    spread: ease(0.35, 2.55, t) * ease(5.94, 3.58, t),
    brake: ease(5.54, 6.53, t) * ease(7.89, 7.21, t),
    flare: ease(10.77, 12.46, t) * ease(14.43, 13.05, t),
    song: ease(2.45, 3.27, t) * ease(6.06, 5.25, t),
    reflected: ease(3.02, 3.87, t) * ease(6.9, 6, t),
  };
}

const bell = (x: number) => Math.pow(Math.max(0, 1 - 0.208 * x * x), 4);

export function shotAt(t: number, width: number, height: number): ParticleShot {
  const whale = actor(t);
  const portrait = width < height;
  const camera: ParticleShot['camera'] = portrait
    ? [
        curve(t, [
          [0, 982],
          [2.9, 987],
          [6, 780],
          [8, 822],
          [10.35, 965],
          [11.52, 1094],
          [12.48, 1041],
          [13.36, 960],
        ]),
        540,
        (width / 1080) *
          curve(t, [
            [0, 1.15],
            [2.8, 0.96],
            [5, 0.87],
            [8, 0.95],
            [11.6, 1.13],
            [13.48, 1.28],
          ]),
        curve(t, [
          [0, -0.38],
          [3, -0.7],
          [6, -0.95],
          [8, -0.89],
          [10.8, 0],
        ]),
      ]
    : [960, 540, height / 1080, 0];
  const c = (k: keyof typeof paths) => curve(t, paths[k]);
  const relief = {
    center: [c('cx'), c('cy')] as const,
    distance: Math.exp(c('dist')),
    roll: c('roll'),
    yaw: c('yaw'),
    tilt: c('tilt'),
    opening: c('open'),
    squint: bell((t - 12.657) * 3.52),
  };
  const ridge = mineralRidge(relief, {
    time: t,
    echoAge: t - 2.98,
    bend: (t - 5.94) / 2,
    lift: (t - 7.92) / 1.77,
    kick: (t - 10.72) / 0.92,
    charge: ease(5.08, 6.041, t) * ease(10.025, 9.59, t),
    returnWave: ease(9.083, 9.66, t),
    moonlight:
      0.012 * ease(2.2, 3.85, t) + 0.047 * ease(3.02, 4.15, t) + 0.59 * ease(5.42, 6.91, t) * ease(11.91, 9.36, t),
    ember: ease(8.53, 10.4, t),
    spill: t - 7.706,
  });
  const [x, y] = onSurface(relief, whale.center);
  const lock = ease(12.68, 12.984, t),
    relax = bell((t - 13.034) * 8.4);
  const gaze: Gaze = {
    time: t,
    focus: [c('gx') * (1 - lock) + x * lock - 13 * relax, c('gy') * (1 - lock) + y * lock + 6 * relax],
    twist: -0.26 + 0.39 * ease(10.6, 12.33, t) + 0.126 * lock + 0.013 * Math.sin(2.27 * t),
    pupil: c('aperture'),
    contraction: lock,
    skin: ease(7.97, 9.98, t),
    glint: ease(9.186, 9.635, t) * ease(11.292, 10.802, t),
    advance: ease(9.28, 10.71, t),
    tear: t - 11.186,
    flash: 0.95 + 0.132 * bell((t - 11.37) * 6.1) + 0.12 * relax,
  };
  const surge = ease(7.98, 10.9, t);
  const snow = (near: boolean) =>
    marineSnow(t - 6, surge, ease(2.754, 3.43, t) * ease(6.52, 4.22, t), bell((t - 7.92) / 0.893), near);
  const pulses = [
    [2.943, 678, 1.29],
    [3.538, 594, 0.671],
    [4.543, 632, 0.843],
  ].flatMap(([start, speed, strength], seed) => {
    const age = t - start;
    const gain = ease(-0.05, 0.163, age) * ease(2.65, 1.162, age) * ease(6.39, 5.07, t) * strength;
    return gain > 0
      ? [echoPulse(whaleMouth(whale), {age, speed, gain, seed, angle: -whale.pitch * 0.864 + 0.09 * Math.sin(t * 2)})]
      : [];
  });
  return {
    camera,
    layers: [
      ...(t > 7.97 ? abyssEye(relief, gaze) : []),
      ...(t > 2.15 ? ridge : []),
      ...(t > 7.97 ? [wetRim(relief, gaze)] : []),
      ...(t > 2.21 && t < 6.46 ? [shoal(relief, t)] : []),
      ...(t > 2.78
        ? [risingSilt(relief, t, t - 2.98, ease(5.83, 7.19, t) * (0.103 + 0.22 * ease(10.7, 8.24, t)))]
        : []),
      snow(false),
      ...pulses,
      ...humpback(whale),
      snow(true),
    ],
  };
}

const Scene: React.FC = () => {
  const {timeline, width, safeBottom, subtitleMode, frame} = useFilm();
  const t = storyTime(timeline, frame);
  const fast = (t > 8.12 && t < 9.99) || (t > 10.81 && t < 11.82) || (t > 12.59 && t < 13.24);
  const rush = (t >= 8.71 && t < 9.35) || (t > 11.04 && t < 11.48) || (t > 12.66 && t < 13.05);
  const samples = rush ? 11 : fast ? 7 : t > 2.86 && t < 5.8 ? 5 : 3;
  return (
    <>
      <ParticleStage
        samples={samples}
        shutter={0.242 + 0.072 * ease(7.94, 8.73, t)}
        shot={(f) => shotAt(storyTime(timeline, f), width, safeBottom)}
      />
      {subtitleMode === 'band' && <EchoSubtitles />}
    </>
  );
};

export const {Root, FilmView, defaultProps, resolveProps} = defineFilm({
  style: 'particle-echo',
  slug: 'demo-particle-echo',
  defaultAudioSrc: 'demo-audio/particle-echo.mp3',
  defaultScript: DEFAULT_SCRIPT,
  defaultTimeline: DEFAULT_TIMELINE,
  buildManifest,
  Component: Scene,
});
