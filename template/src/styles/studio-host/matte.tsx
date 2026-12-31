import React from 'react';
import {getInputProps, registerRoot} from 'remotion';
import {defineFilm, type FilmProps} from '../../core';
import {StudioSubtitles} from './StudioSubtitles';

const {script, timeline} = getInputProps() as FilmProps;
const {Root} = defineFilm({
  slug: 'studio-matte', style: 'studio-host', defaultScript: script, defaultTimeline: timeline,
  defaultAudioSrc: '',
  buildManifest() {},
  Component: () => <div style={{position:'absolute',inset:0,background:'#091119'}}><StudioSubtitles/></div>,
});
registerRoot(Root);
