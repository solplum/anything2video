import React from 'react';
import {Composition} from 'remotion';
import type {RenderProps} from './plan';
import {Video} from './Video';

const DEFAULT_PROPS: RenderProps = {
  style: 'dark-tech',
  plan: {
    version: 1,
    topic: 'Demo',
    lang: 'zh',
    title: 'Demo',
    music: {mode: 'none'},
    sources: [],
    scenes: [
      {id: 'S01', type: 'title', heading: 'Demo', narration: ['这是一段演示。']},
      {id: 'S02', type: 'end', heading: '总结', takeaway: '演示结束', narration: ['感谢观看。']},
    ],
  },
  timeline: {
    fps: 30,
    totalFrames: 90,
    sentences: [],
    chapters: [],
    sceneSpans: [
      {id: 'S01', from: 1, to: 45, sentenceStartIdx: 0, sentenceCount: 1},
      {id: 'S02', from: 46, to: 90, sentenceStartIdx: 1, sentenceCount: 1},
    ],
  },
};

export const Root: React.FC = () => (
  <Composition
    id="Video"
    component={Video}
    durationInFrames={90}
    fps={30}
    width={1280}
    height={720}
    defaultProps={DEFAULT_PROPS}
    calculateMetadata={({props}) => ({
      durationInFrames: Math.max(1, props.timeline.totalFrames),
      fps: props.timeline.fps || 30,
      width: 1280,
      height: 720,
    })}
  />
);
