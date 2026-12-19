import React from 'react';
import {TUNABLES as T} from '../tunables';
import {Mount, Plaque} from './Mount';
import {GALLERY_ERAS, type EraBackdropProps} from './spec';
import {useArtId} from './Surface';
import {Sandstone, Puppet, Woodblock} from './Prints';
import {Silk} from './Silk';
import {Noir, Pixel, Vector} from './Screen';
import {Podium} from './Podium';

const paintings = {
  'ochre-petroglyph': Sandstone,
  'song-bridge': Silk,
  'shadow-stage': Puppet,
  'ukiyo-rain': Woodblock,
  'noir-stairs': Noir,
  'pixel-quest': Pixel,
  'vector-code': Vector,
  'press-podium': Podium,
  prologue: null,
};

export const EraBackdrop: React.FC<EraBackdropProps> = props => {
  const {era, x, y, width, height} = props;
  const id = useArtId();
  const spec = GALLERY_ERAS.find(e => e.id === era);
  const Art = paintings[era];
  if (!Art || !spec) return null;
  const compact = width < T.FRAME_W * .6;
  return <g transform={`translate(${x} ${y})`}>
    <g transform={`scale(${width/T.FRAME_W} ${height/T.FRAME_H})`}>
      <defs>
        <clipPath id={id}><rect width={T.FRAME_W} height={T.FRAME_H}/></clipPath>
      </defs>
      {[12,8,4].map(out => <rect key={out} x={-out} y={8-out} width={1040+2*out} height={748+2*out}
        stroke="#090705" strokeWidth={out*1.4} opacity=".28" fill="none"/>)}
      <g clipPath={`url(#${id})`}><Art {...props}/></g>
      <Mount spec={spec} compact={compact}/>
    </g>
    <Plaque spec={spec} compact={compact} w={width} h={height}/>
  </g>;
};
