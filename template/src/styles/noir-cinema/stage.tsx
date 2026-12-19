import React from 'react';
import {useFilm} from '../../core';
import {NOIR_COLORS as C, NOIR_TINTS} from './palette';
import {TUNABLES as T} from './tunables';
import {cutProgress, noirAperture, sampleBlinds, sampleGateWeave, StageContext} from './stageGeometry';
import {FilmGrainOverlay} from './FilmGrainOverlay';
import {NoirOpticalBackground} from './optics/NoirOpticalBackground';
import {MontageCutTransition, shutterEdge} from './moves/MontageCutTransition';
import {VenetianBlindLight} from './moves/VenetianBlindLight';

export {noirAperture, FilmGrainOverlay};

type Beam = ReturnType<typeof sampleBlinds>;
type Lighting = {light: Beam; incoming?: Beam; edge?: number};

// Both halves of a moving shutter project onto the same negative.
function sceneLighting(nodes: React.ReactNode, frame: number): Lighting | undefined {
  for (const node of React.Children.toArray(nodes)) {
    if (!React.isValidElement<{children?: React.ReactNode}>(node)) continue;
    if (node.type === VenetianBlindLight) {
      const cue = node.props as React.ComponentProps<typeof VenetianBlindLight>;
      return {light: sampleBlinds(frame, cue)};
    }
    if (node.type === MontageCutTransition) {
      const {outgoing, children, startFrame, endFrame = startFrame + 12, mode} =
        node.props as React.ComponentProps<typeof MontageCutTransition>;
      if (frame < startFrame) return sceneLighting(outgoing, frame);
      if (mode === 'hard' || frame >= endFrame) return sceneLighting(children, frame);
      const before = sceneLighting(outgoing, frame);
      const after = sceneLighting(children, frame);
      if (mode === 'shutter' && before && after) {
        return {light: before.light, incoming: after.light, edge: shutterEdge(cutProgress(frame, startFrame, endFrame))};
      }
      return before ?? after;
    }
    if (node.props.children && node.type !== 'svg') {
      const cue = sceneLighting(node.props.children, frame);
      if (cue) return cue;
    }
  }
}

export const LetterboxStage: React.FC<{
  children: React.ReactNode;
  tone?: keyof typeof NOIR_TINTS;
  grain?: number;
  weave?: number;
}> = ({children, tone = 'neutral', grain = T.grain.strength, weave = T.gate.weave}) => {
  const {frame, width, height} = useFilm();
  const picture = noirAperture(width, height);
  const shift = sampleGateWeave(frame, weave);
  const lighting = sceneLighting(children, frame) ?? {light: sampleBlinds(frame)};
  const crop = {position: 'absolute', left: 0, ...picture, overflow: 'hidden'} as const;
  return (
    <div style={{position: 'absolute', inset: 0, background: C.matte, isolation: 'isolate'}}>
      <NoirOpticalBackground {...{frame, width, height, picture, weave: shift, ...lighting}} />
      <div style={{...crop, isolation: 'isolate'}}>
        <StageContext.Provider value={picture}>
          <div style={{position: 'absolute', inset: 0, transform: `translate(${shift.x}px, ${shift.y}px)`}}>
            {children}
          </div>
        </StageContext.Provider>
      </div>
      {/* Expose the combined negative to the grain, including the canvas behind the isolated aperture. */}
      <div aria-hidden="true" style={{...crop, pointerEvents: 'none'}}>
        {tone !== 'neutral' && <div style={{position: 'absolute', inset: 0, mixBlendMode: 'color',
          opacity: T.gate.tint, background: NOIR_TINTS[tone]}} />}
        <FilmGrainOverlay strength={grain} />
        <div style={{position: 'absolute', inset: 0,
          boxShadow: `inset 0 0 0 1px rgba(232,231,227,${T.gate.edge}), inset 0 0 13px #03030361`,
          background: 'radial-gradient(ellipse at 50% 47%, transparent 52%, #03030361 100%)'}} />
      </div>
    </div>
  );
};
