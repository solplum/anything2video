import React from 'react';
import {FONT_SERIF} from '../../../core';
import {TUNABLES as T} from '../tunables';
import {GALLERY_PALETTE as P} from '../palette';
import {useArtId} from './Surface';
import type {EraBackdropProps} from './spec';

export function Podium({frame, lod, triggerProgress}: EraBackdropProps) {
  const id = useArtId();
  const elapsed = triggerProgress * T.reactionFrames;
  return <>
    <defs>
      <linearGradient id={id}>
        <stop stopColor="#0d1830"/><stop offset=".28" stopColor="#274571"/>
        <stop offset=".46" stopColor="#3b5a80"/><stop offset=".68" stopColor="#182d50"/>
        <stop offset=".86" stopColor="#0b1629"/><stop offset="1" stopColor="#112140"/>
      </linearGradient>
      <radialGradient id={id+'wash'} cy=".34" r=".62">
        <stop stopColor="#ffeccd" stopOpacity=".24"/><stop offset=".7" stopColor="#030815" stopOpacity=".13"/>
        <stop offset="1" stopColor="#040913" stopOpacity=".77"/>
      </radialGradient>
      <linearGradient id={id+'desk'} x2="0" y2="1">
        <stop stopColor="#994e2e"/><stop offset=".1" stopColor="#391808"/>
        <stop offset=".36" stopColor="#70381e"/><stop offset="1" stopColor="#2a120a"/>
      </linearGradient>
      <radialGradient id={id+'flash'}>
        <stop stopColor="#fff"/><stop offset=".24" stopColor="#ecf6ff" stopOpacity=".81"/>
        <stop offset="1" stopColor="#cbdfff" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1040" height="740" fill={P.eras.podium.curtainFold}/>
    {Array.from({length: 16}, (_,i) => <path key={i} transform={`translate(${i*65})`}
      d={`M0 0H66L${66+(i-8)*5} 560H${(i-8)*5}Z`} fill={`url(#${id})`}/>)}
    <rect width="1040" height="740" fill={`url(#${id}wash)`}/>
    <g transform="translate(520 135)" fill="none" stroke={P.brassBright} opacity=".78">
      <circle r="62" strokeWidth="2"/><circle r="55" strokeDasharray="1 4"/>
      <path d="M-39 13Q-20 5 -17 -14Q-16 -28 -3 -28L31 -17L1 -15Q-7 -10 3 10Q-4 38 -39 13ZM-34 12L-9 5M-10 24V33H6" strokeWidth="3"/>
      <path d="M-170 0H-82M82 0H170"/>
    </g>
    <rect x="386" y="238" width="268" height="180" rx="34" fill="#2c150f" stroke="#b07146" strokeWidth="5"/>
    <rect x="402" y="251" width="236" height="161" rx="27" fill="#5d2d21" stroke="#d68c57" strokeDasharray="3 4"/>
    {[436,492,548,604].map(x => <circle key={x} cx={x} cy="299" r="5" fill="#2d130e" stroke="#915338"/>)}
    <path d="M186 369H854L904 409H136Z" fill="#965b38"/>
    <rect x="136" y="406" width="768" height="188" fill={`url(#${id}desk)`} stroke="#552a15" strokeWidth="5"/>
    <path d="M136 408H904M157 573V433H883V573Z" fill="none" stroke="#bb7b44" strokeWidth="3"/>
    <rect x="324" y="452" width="392" height="76" fill="#27140c"/>
    <rect x="324" y="447" width="392" height="72" fill="#ece1c6" stroke={P.brass} strokeWidth="5"/>
    <foreignObject x="324" y="447" width="392" height="72">
      <div style={{fontFamily: FONT_SERIF,fontSize:38,fontWeight:700,lineHeight:'72px',color:'#221a12',textAlign:'center',letterSpacing:'.08em'}}>
        鹈鹕（本人）
      </div>
    </foreignObject>
    {[288,394,520,646,752].map((x,i) => <g key={x} transform={`translate(${x} 397)`}>
      <ellipse rx="33" ry="6" fill="#18181e"/>
      <g transform={`rotate(${(2-i)*16})`}>
        <path d="M0 0V-78" stroke="#0b0e15" strokeWidth="8"/>
        <path d="M-2 0V-66" stroke="#b7b2aa" strokeWidth="1.6"/>
        <rect x="-12" y="-98" width="24" height="36" rx="9" fill={i===2?'#ab3422':'#19202c'} stroke="#888588"/>
        <path d="M-8 -91H8M-9 -86H9M-9 -81H9M-9 -76H9" stroke="#ece9dd" opacity=".4"/>
        <circle cy="-57" r="2.8" fill="#ff6d4f"/>
      </g>
    </g>)}
    <path d="M0 581H1040V740H0Z" fill="#121928"/>
    {[55,180,330,470,632,796,955].map((x,i) =>
      <g key={x} transform={`translate(${x} ${633+i%3*22+Math.sin(frame*.063+i)*3})`}>
        <path d="M-102 113Q-101 4 -24 0L-21 -23H19L25 0Q96 7 105 113Z" fill="#060810"/>
        <ellipse cy="-46" rx="42" ry="54" fill="#070a12" stroke="#222a3a" strokeWidth="2"/>
        <g transform={`translate(${i%2?-59:63} -72) rotate(${i%2?8:-3})`}>
          <path d="M0 0L7 82" stroke="#080c15" strokeWidth="22"/>
          <rect x="-16" y="-27" width="32" height="56" rx="5" fill="#0b0c11" stroke="#66718a"/>
          <path d="M-12 -19H12V16H-12Z" fill="#5776a6"/>
          <path d="M-9 1H9V9H-9Z" fill="#a47858"/>
          <circle cy="22" r="3" fill="#efa989"/>
        </g>
      </g>)}
    {lod === 'detail' && T.shutterFrames.map((hit,i) => {
      const brightness = Math.max(0, 1 - Math.abs(elapsed-hit)/4);
      return brightness > 0 && <g key={hit} opacity={brightness} transform={`translate(${i?788:222} 555)`}>
        <circle r="155" fill={`url(#${id}flash)`}/>
        <path d="M0 -99L6 -7L130 0L6 7L0 99L-6 7L-130 0L-6 -7Z" fill="white"/>
      </g>;
    })}
  </>;
}
