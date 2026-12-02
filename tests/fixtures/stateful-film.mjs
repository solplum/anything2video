import React, {useRef} from '../../template/node_modules/react/index.js';
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  useCurrentFrame,
} from '../../template/node_modules/remotion/dist/esm/index.mjs';

function Scene({stateful}) {
  const frame = useCurrentFrame();
  const history = useRef({frame, previous: null});
  if (frame !== history.current.frame) history.current = {previous: history.current.frame, frame};
  const retained = stateful && history.current.previous === frame - 1;
  return React.createElement(AbsoluteFill, {style: {backgroundColor: retained ? 'blue' : 'red'}});
}

function Root() {
  return React.createElement(Composition, {
    id: 'Film',
    width: 64,
    height: 64,
    fps: 30,
    durationInFrames: 20,
    component: Scene,
    defaultProps: {stateful: false, frames: 20},
    calculateMetadata: ({props}) => ({durationInFrames: props.frames}),
  });
}

registerRoot(Root);
