import React from 'react';
import {FONT_SERIF} from '../../../core';
import {Surface, useArtId} from '../eras/Surface';
import {GALLERY_PALETTE as P} from '../palette';
import {PelicanRider} from '../pelican';
import {TUNABLES as T} from '../tunables';
import {book, type GalleryScene} from './scene';

export function Rail({lamps}: Pick<GalleryScene,'lamps'>) {
  const id = useArtId();
  return <g transform={`translate(0 ${T.railY})`}>
    <defs>
      <linearGradient id={id}>
        <stop stopColor="#090a0b"/><stop offset=".22" stopColor="#484644"/>
        <stop offset=".48" stopColor="#292725"/><stop offset="1" stopColor="#090909"/>
      </linearGradient>
    </defs>
    <path d="M-2000 0H9200" stroke="#0b0a09" strokeWidth="9"/>
    <path d="M-2000 -4H9200" stroke="#797065" strokeWidth="1.2"/>
    {lamps.map(({x,w,era}) => <g key={era} transform={`translate(${x+w/2-T.lighting.lampOffset} 0)`}>
      <path d="M-21 -6H18L13 7H-18Z" fill="#100f0e" stroke="#514942"/>
      <path d="M-11 0V-60M10 0V-60" stroke="#191714" strokeWidth="3"/>
      <g transform="rotate(-9)">
        <rect x="-16" y="3" width="26" height="24" rx="4" fill={`url(#${id})`}/>
        <circle cx="-13" cy="11" r="3" fill="#af9676"/>
        <ellipse cx="-3" cy="26" rx="13" ry="5" fill="#87552e" stroke="#13110f" strokeWidth="2"/>
        <ellipse cx="-3" cy="27" rx="10" ry="3.5" fill="#fff1cb"/>
      </g>
    </g>)}
  </g>;
}

export function Catalogue({scene, quote, credit}: {scene: GalleryScene; quote: string; credit: string}) {
  const id = useArtId();
  return <g transform={`translate(${book.x} ${book.y})`}>
    <defs>
      <linearGradient id={id}>
        <stop stopColor="#856746"/><stop offset=".025" stopColor="#e1d1b4"/>
        <stop offset=".04" stopColor="#bba688"/><stop offset=".07" stopColor={P.ivoryPaper}/>
        <stop offset=".32" stopColor="#faf4e6"/><stop offset="1" stopColor="#d9c9ac"/>
      </linearGradient>
    </defs>
    <rect x="2" y="10" width="1100" height="780" rx="5" fill="#231812"/>
    <rect y="5" width="1100" height="780" rx="4" fill="#af9d7d"/>
    <rect width="1100" height="780" rx="4" fill={`url(#${id})`}/>
    <g transform="scale(1.058 1.054)"><Surface strength={.23}/></g>
    <g fill="none" stroke="#79603d">
      <rect x="66" y="34" width="998" height="712" strokeWidth="1.8"/>
      <rect x="72" y="40" width="986" height="700" opacity=".6"/>
      <path d="M112 183H236m-124 5h62M112 576H546M112 581H430"/>
      <path d="M106 59l10 10-10 10-10-10zM1024 701l10 10-10 10-10-10z" fill="#897052"/>
    </g>
    <g transform="translate(656 100)">
      <rect width="356" height="244" fill="#faf5e9" stroke="#8c7f6c" strokeWidth="2"/>
      <rect x="7" y="7" width="342" height="230" stroke="#beac8d" fill="none"/>
      <path d="M36 163H320M78 167H256M110 136H264M178 22V169" stroke="#ad9575" strokeDasharray="12 4 2 4"/>
      {scene.sketch && <PelicanRider era="prologue" x={178} y={134} crankAngle={scene.crankAngle} scale={1.05}/>}
      <foreignObject x="10" y="200" width="336" height="36">
        <div style={{fontFamily: FONT_SERIF, fontSize: 20, color: P.ivoryMuted, textAlign: 'center'}}>图一 · 鹈鹕骑行图（草本）</div>
      </foreignObject>
    </g>
    <foreignObject x="104" y="245" width="532" height="306">
      <div style={{opacity: scene.intro, fontFamily: FONT_SERIF, color: P.ivoryInk}}>
        <div style={{fontSize: 42, fontWeight: 700, lineHeight: 1.55, marginBottom: 24}}>{quote}</div>
        <div style={{fontSize: 24, color: P.ivoryMuted, lineHeight: 1.55}}>{credit}</div>
      </div>
    </foreignObject>
    <path transform="translate(924 590) rotate(-6)" stroke={P.crimsonAccent} fill="none" strokeWidth="5"
      d="M0 0H62V68H0ZM10 11H52M30 10V56H10V24H20V46M39 22H52V57H41V34"/>
  </g>;
}
