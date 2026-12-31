import {getStaticFiles} from 'remotion';
import {defineStudioFilm} from '../../styles/studio-host';
import {defaults, lessonManifest, terminalShot} from './Lesson';

const narration = 'demo-audio/studio-host.mp3';
const hasNarration = typeof document !== 'undefined' && getStaticFiles().some(file => file.name === narration);

export const {Root, resolveProps} = defineStudioFilm({
  ...defaults,
  slug: 'demo-studio-host',
  defaultAudioSrc: hasNarration ? narration : '',
  shots: time => [
    {...time.beat('intro'), kind: 'host', concept: {label: 'Lesson 01', title: 'Pick a profile'}},
    {...time.beat('help'), kind: 'host', zoom: 1.08, concept: {label: 'Start here', title: 'dsh --help'}},
    terminalShot(time, 'choose'),
    terminalShot(time, 'once', true),
    terminalShot(time, 'verify', true),
    {...time.beat('recap'), kind: 'host', concept: {label: 'One task', title: 'headless'}},
  ],
  buildManifest: ctx => lessonManifest(ctx, true),
});
