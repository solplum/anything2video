import React from 'react';
import {easeInOutCubic, fbm1, seg, useFilm} from '../../../core';
import {StageContext} from '../stageGeometry';
import type {NoirBounds} from './types';
import {NoirSilhouette} from './NoirSilhouette';
import {projectCorridor} from './corridorProjection';
import {CorridorArchitecture} from './CorridorArchitecture';
import {WetFloor} from './WetFloor';

export const VertigoLensRig: React.FC<
  NoirBounds & {
    startFrame: number;
    endFrame: number;
    direction?: 'push' | 'pull';
    subjectX?: string;
    subject?: React.ReactNode;
  }
> = ({x, y, width, height, startFrame, endFrame, direction = 'push', subjectX = '39%', subject}) => {
  const {frame} = useFilm();
  const stage = React.useContext(StageContext);
  const p = easeInOutCubic(seg(frame, startFrame, endFrame));
  const camera = projectCorridor(direction === 'push' ? p : 1-p);
  const portrait = height > width*0.6;
  return (
    <div style={{position: 'absolute', left: x, top: y, width, height, overflow: 'hidden',
      background: stage ? undefined : 'radial-gradient(ellipse at 62% 37%, #b4b4b1, #494948 42%, #090909 85%)'}}>
      <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 1000 420"
        preserveAspectRatio={portrait ? 'xMidYMid slice' : 'none'} style={{position: 'absolute', inset: 0}}>
        <WetFloor {...camera} />
        <CorridorArchitecture {...camera} />
      </svg>
      <div style={{position: 'absolute', left: subjectX, bottom: '-2.5%',
        transform: `translate(-50%, ${(fbm1('noir-breath', frame * 0.045) * 2.4).toFixed(1)}px)`,
        height: portrait ? '58%' : '71%', width: portrait ? '44%' : '33%',
        background: 'radial-gradient(ellipse 40% 10% at 50% 98%, #030303cc, transparent)'}}>
        {subject ?? <NoirSilhouette />}
      </div>
    </div>
  );
};
