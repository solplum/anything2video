import React from 'react';
import {bridgeAxle, TUNABLES as T} from '../tunables';
import {Surface, useArtId} from './Surface';
import type {EraBackdropProps} from './spec';

function Crag({x, y, scale, opacity}: {x: number; y: number; scale: number; opacity: number}) {
  const id = useArtId();
  return <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
    <defs>
      <linearGradient id={id} x2=".12" y2="1">
        <stop stopColor="#345651"/><stop offset=".37" stopColor="#738578"/>
        <stop offset=".9" stopColor="#b7bba6" stopOpacity=".15"/><stop offset="1" stopColor="#eee4cd" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <path d="M-192 292L-142 205L-128 192L-112 145L-89 138L-68 83L-44 66L-28 10L-18 16L-5 -4L23 4L38 50L54 62L84 163L133 183L205 301Z"
      fill={`url(#${id})`}/>
    <path d="M-126 197L-98 146L-81 153L-50 81L-17 38L-6 2L-9 68L-38 104L-58 179Z" fill="#f6e5c7" opacity=".31"/>
    <path d="M17 9L41 69L56 79L82 174L51 126L19 102Z" fill="#244d4c" opacity=".46"/>
    {Array.from({length: 21}, (_,i) => {
      const dx = i * 5 - 53;
      const dy = Math.abs(dx) * 1.55 + Math.sin(i * 3) * 8;
      const run = dx > 6 ? 1 : -1;
      return <path key={i} transform={`translate(${dx} ${dy}) scale(${run} 1)`}
        d={`M0 0l4 24 14 18 5 22 17 ${15 + i%6*9} 10 34m-24 -65l16 28 13 7`}
        stroke={i%4 ? '#213d34' : '#f8edda'} strokeWidth={.6+i%3*.6} opacity=".33" fill="none" strokeDasharray="22 3 7 2 33"/>
    })}
    {Array.from({length: 25}, (_,i) => <ellipse key={i} cx={i*3-38} cy={Math.abs(i-12)*4 + Math.sin(i*7)*7}
      rx={1.6+i%3} ry={1.3+i%2} fill="#273a2b" opacity=".7"/>)}
  </g>;
}

function Pine({x, y, size}: {x: number; y: number; size: number}) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-14 0Q14 -45 -10 -94T33 -175Q1 -143 -1 -112Q30 -39 6 0Z" fill="#332f23"/>
    <path d="M-1 -5Q11 -49 -4 -98L-35 -123M1 -75L43 -96L76 -96M3 -133L52 -140M11 -124L-21 -155"
      fill="none" stroke="#403728" strokeWidth="4"/>
    {[[34,-174],[-23,-154],[62,-144],[-39,-121],[73,-98]].map(([px,py]) =>
      <g key={px} transform={`translate(${px} ${py})`}>
        {Array.from({length: 9}, (_,i) => <path key={i}
          d={`M${i*8-44} 0q8 ${-18+i%3*4} 15 -9l9 5 -8 3 11 3 -22 3Z`}
          fill={i%2 ? '#23372e' : '#47573e'} opacity=".91"/>)}
        <path d="M-35 4Q-4 9 33 0M-14 4L-4 -7M14 4L19 -6" stroke="#312e20" fill="none" strokeWidth="2"/>
      </g>)}
  </g>;
}

const deck = (x: number) => bridgeAxle(x) + T.rider.songScale * (T.rider.wheel + 1.7);
const span = Array.from({length: 53}, (_,i) => `${i*20},${deck(i*20).toFixed(2)}`).join(' ');

function Bridge() {
  return <g stroke="#433729" fill="none">
    {[148, 306, 734, 892].map(x => <g key={x} transform={`translate(${x} ${deck(x)})`}>
      <path d="M-7 3L-16 145M7 3L15 145M-50 8L0 56L50 8" strokeWidth="7"/>
      <path d="M-7 3L-16 145M7 3L15 145" stroke="#a58964" strokeWidth="3"/>
      <path d="M-12 60H12M-14 70H14M-28 144H40M-37 149H19" strokeWidth="3"/>
    </g>)}
    <path d="M306 536Q520 363 734 536M306 548Q520 378 734 548" strokeWidth="5"/>
    {Array.from({length: 25}, (_,i) => {
      const x = i*42+16;
      return <path key={x} d={`M${x} ${deck(x)-23}v35m-3 -34h6m-5 29l11 13`} strokeWidth="2.8"/>;
    })}
    <polyline points={span} transform="translate(0 -17)" strokeWidth="3"/>
    <polyline points={span} transform="translate(0 8)" strokeWidth="16"/>
    <polyline points={span} transform="translate(0 5)" stroke="#bc9869" strokeWidth="6" strokeDasharray="15 1.5"/>
    <polyline points={span} stroke="#241f19" strokeWidth="2"/>
  </g>;
}

export function Silk({frame, triggerProgress: p, lod}: EraBackdropProps) {
  const id = useArtId();
  return <>
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor="#d7c5a2"/><stop offset=".39" stopColor="#f6eed9"/>
        <stop offset=".64" stopColor="#e8e3c9"/><stop offset="1" stopColor="#94b1a7"/>
      </linearGradient>
    </defs>
    <rect width="1040" height="740" fill={`url(#${id})`}/>
    <circle cx="600" cy="189" r="41" fill="#c67b54" opacity=".52"/>
    {[[360,123,.92,.36],[498,174,.62,.26],[721,119,1.1,.41],[253,64,1.32,.86],[843,76,1.22,.91],
      [127,195,.93,.93],[935,219,.96,.87],[313,257,.56,.61]].map(([x,y,scale,opacity]) =>
      <Crag key={x} {...{x,y,scale,opacity}}/>)}
    <path d="M31 324Q303 296 445 329T1030 297Q837 348 690 354L347 341Z" fill="#fff9ed" opacity=".66"/>
    <path d="M777 201Q756 243 761 295L727 352L756 311L772 302L785 194Z" fill="#eee9d5"/>
    <path d="M0 453L60 365L91 380L120 337L180 407L244 424L290 486L0 584ZM1040 324L922 375L826 463L1040 568Z" fill="#5e7263"/>
    <Pine x={99} y={422} size={1.42}/><Pine x={184} y={448} size={.76}/><Pine x={934} y={413} size={.95}/>
    <g stroke="#46695f" opacity=".56" fill="none">
      {Array.from({length: lod === 'overview' ? 32 : 110}, (_,i) =>
        <path key={i} d={`M${(i*317)%1030} ${509+i*73%214}q${18+i%24} -3 ${28+i%67} 0m10 0h${i%27}`}
          strokeWidth={.7 + i%4*.34}/>)}
    </g>
    <Bridge/>
    {[0,1,2,3].map(i => {
      const wing = 8*Math.sin(frame*.21+i);
      return <path key={i} transform={`translate(${464+i*48+p*104} ${293-i%3*24-p*98}) scale(${1-i*.13})`}
        d={`M-18 ${wing}Q-6 -5 0 1Q7 -5 16 ${wing-3}Q4 0 0 6Z`} fill="#2b3027"/>;
    })}
    <g transform="translate(460 618)">
      <path d="M-60 -8Q0 0 60 -9L38 3H-39ZM-28 -5Q-16 -38 8 -24L27 -4Z" fill="#493d2b"/>
      <path d="M-2 -24L3 -5M-12 -23L-7 -4" stroke="#cbab73" strokeWidth="3"/>
      <path d="M34 -5V-26M29 -26H41L34 -31ZM32 -22L58 6" stroke="#332b20" strokeWidth="3"/>
    </g>
    <path d="M950 66H983V122H950ZM957 72H976V82H964V93H976V115H966V103H957V114M957 83V94"
      fill="none" stroke="#a63620" strokeWidth="4"/>
    <Surface kind="silk" strength={T.media.silk}/>
  </>;
}
