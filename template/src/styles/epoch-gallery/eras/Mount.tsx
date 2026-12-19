import React from 'react';
import {FONT_SANS} from '../../../core';
import {GALLERY_PALETTE as P} from '../palette';
import {TUNABLES as T} from '../tunables';
import type {EraFrameSpec} from './spec';
import {useArtId} from './Surface';

const finishes = {
  'ochre-petroglyph': ['#382d24','#857250','#473428'],
  'song-bridge': ['#2c201d','#d1b77d','#e8d9b8'],
  'shadow-stage': ['#501910','#c99144','#421308'],
  'ukiyo-rain': ['#9e7444','#e1bc7c','#f5e7ca'],
  'noir-stairs': ['#29292b','#b6b4b5','#131417'],
  'pixel-quest': ['#383e47','#7b8994','#1d212b'],
  'vector-code': ['#1f2e37','#79e5f6','#0b1727'],
  'press-podium': ['#342724','#af946f','#191515'],
  prologue: ['#382a1c','#907849','#d8c494'],
};

export function Mount({spec, compact}: {spec: EraFrameSpec; compact: boolean}) {
  const id = useArtId();
  const [body, edge, liner] = finishes[spec.id];
  const metal = `url(#${id})`;
  const outer = compact ? 10 : 14;
  const mat = spec.id === 'song-bridge' || spec.id === 'ukiyo-rain' ? 15 : 6;
  const rim = (inset: number, thickness: number, color: string) => (
    <rect x={inset} y={inset} width={1040 - 2*inset} height={740 - 2*inset}
      stroke={color} strokeWidth={thickness} fill="none"/>
  );
  return <>
    <defs>
      <linearGradient id={id} x2=".92" y2=".5">
        {['#483826',edge,'#f8e5b5',edge,'#493725',edge,'#372b23'].map((c,i) =>
          <stop key={i} offset={[0,.17,.19,.24,.49,.86,1][i]} stopColor={c}/>)}
      </linearGradient>
      <pattern id={id+'grain'} width="92" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 2Q28 4 64 2T92 3M0 6H70" stroke="#fff1c8" opacity=".12" fill="none"/>
      </pattern>
    </defs>
    {rim(0, outer * 2, '#120f0d')}
    {rim(-1, outer * 2 - 5, body)}
    {rim(-1, outer * 2 - 5, `url(#${id}grain)`)}
    <path d="M-10 750V-10H1050L1044 -4H-4V744Z" fill="#fff1d4" opacity=".2"/>
    <path d="M-10 750H1050V-10L1043 -3V743H-3Z" opacity=".48"/>
    {rim(3, 4, metal)}
    {rim(9, 7, '#130f0c')}
    {rim(12 + mat/2, mat, liner)}
    {rim(12 + mat, 1.8, edge)}
    {spec.id === 'pixel-quest' && [0, 740].map(cy =>
      <path key={cy} d={`M58 ${cy-4}h184m556 0h184`} stroke="#11151a" strokeWidth="6" strokeDasharray="4 6"/>)}
    {(spec.id === 'ochre-petroglyph' || spec.id === 'shadow-stage') &&
      [[0,0],[1040,0],[0,740],[1040,740]].map(([x,y]) =>
        <g key={x+'-'+y} transform={`translate(${x} ${y}) scale(${x?-1:1} ${y?-1:1})`}>
          <path d="M-8 -8H62L41 9H9V41L-8 62Z" fill={metal} stroke="#1c1612"/>
          <circle r="5" fill="#3c2b18" stroke="#ceac75"/>
        </g>)}
  </>;
}

export function Plaque({spec, compact, w, h}: {spec: EraFrameSpec; compact: boolean; w: number; h: number}) {
  const id = useArtId();
  const width = compact ? 268 : T.plaque.width;
  const height = compact ? 27 : T.plaque.height;
  const y = h + (compact ? 9 : T.plaque.gap);
  return <g transform={`translate(${(w-width)/2} ${y})`}>
    <defs>
      <linearGradient id={id} x2="1" y2=".16">
        {['#281d12','#5b4326','#725636','#392817','#61462a','#302318'].map((c,i) =>
          <stop key={i} offset={i*.2} stopColor={c}/>)}
      </linearGradient>
      <pattern id={id+'brush'} width="48" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 1H48M7 3H37" stroke="#ffe4a2" opacity=".16" strokeWidth=".7"/>
      </pattern>
    </defs>
    <rect y="3" width={width} height={height} fill="#110d09" rx="2"/>
    <rect width={width} height={height} fill={`url(#${id})`} stroke={P.brass} rx="2"/>
    <rect width={width} height={height} fill={`url(#${id}brush)`}/>
    <path d={`M2 1H${width-2}`} stroke={P.brassBright} opacity=".68"/>
    {[11, width-11].map(x => <g key={x} transform={`translate(${x} ${height/2})`}>
      <circle r="3.25" stroke={P.brass} fill="#2b2119"/><path d="M-2 1L2 -1" stroke="#e3bd83"/>
    </g>)}
    <foreignObject x="22" width={width - 44} height={height}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',height,
        fontFamily:FONT_SANS,fontWeight:600,color:P.brassBright,fontSize:compact?15:19,textShadow:'0 1px 1px #100d09'}}>
        <span>{spec.indexLabel}</span>
        <span style={{color:'#fff6df',fontSize:compact?17:23,letterSpacing:'.05em'}}>{spec.title}</span>
        <span>{spec.year}</span>
      </div>
    </foreignObject>
  </g>;
}
