import React from '../../template/node_modules/react/index.js';
import {registerRoot} from '../../template/node_modules/remotion/dist/esm/index.mjs';
import {defineFilm} from '../../template/src/core/index.ts';
import {ConceptCard, StudioSubtitles} from '../../template/src/styles/studio-host/index.ts';

const first = 'Open and Open';
const long = 'Try a simple example in the terminal and then read the result before you decide which command to use next.';
const subs = [
  {from: 1, to: 10, text: first, chars: Array.from(first, () => 1), secondaryText: '打开，再打开。',
    words: [{startChar: 0, endChar: 4, from: 2, to: 4}, {startChar: 9, endChar: 13, from: 6, to: 9}]},
  {from: 11, to: 19, text: long, chars: Array.from(long, (_, i) => 11 + Math.floor(i / 13)),
    secondaryText: '在终端里试着运行一个简单的例子，等到看到完整的输出之后，再根据实际结果来决定下一步应该使用哪一条命令。使用帮助选项可以查看每个参数的具体用途。'},
];
const timeline = {
  fps: 30, totalFrames: 20, beats: [{id: 'b', from: 1, to: 20, sentenceStartIdx: 0, sentenceCount: 1}],
  sentences: [{id: 's', beatId: 'b', text: first + long, from: 1, to: 19, subs}],
};
const {Root} = defineFilm({
  slug: 'pixels', style: 'studio-host', defaultAudioSrc: '',
  defaultScript: {version: 3, beats: []}, defaultTimeline: timeline,
  buildManifest() {},
  Component: () => React.createElement('div', {style: {position: 'absolute', inset: 0, background: '#123456'}},
    React.createElement(ConceptCard, {card: {label: 'In the terminal', title: 'dsh --help'}, age: 15}),
    React.createElement(StudioSubtitles)),
});
registerRoot(Root);
