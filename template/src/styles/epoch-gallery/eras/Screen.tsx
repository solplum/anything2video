import React from 'react';
import {actionAt} from '../../../core/narrative/action';
import {FONT_MONO} from '../../../core';
import {stairAxle, TUNABLES as T} from '../tunables';
import {Surface, useArtId} from './Surface';
import type {EraBackdropProps} from './spec';

export function Noir({triggerProgress: p, triggered, lod}: EraBackdropProps) {
  const id = useArtId();
  return <>
    <defs>
      <radialGradient id={id} r=".65">
        <stop offset=".42" stopOpacity="0"/><stop offset=".81" stopOpacity=".25"/><stop offset="1" stopOpacity=".95"/>
      </radialGradient>
    </defs>
    <rect width="1040" height="740" fill="#18181a"/>
    <path d="M0 50L324 0L416 571L45 670ZM499 418L609 27L715 0L632 364L934 37L1040 88V410Z" fill="#69696a"/>
    <path d="M0 350L150 263L122 584L0 666ZM299 0L438 348L475 0ZM640 396L879 0H781ZM715 402L982 163L1030 390Z" fill="#09090b"/>
    <path d="M170 251L274 217L1040 373V740H359Z" fill="#e7e4d8"/>
    <path d="M216 241L225 237L983 733L838 740ZM177 246L256 227L927 448Z" fill="#55555a"/>
    <path d="M164 257L153 141Q169 91 209 47L252 132L276 223Z" stroke="#0a0a0a" strokeWidth="12" fill="#fffceb"/>
    <path d="M209 56L222 248M157 162L260 141M164 207L268 183" stroke="#171617" strokeWidth="8"/>
    <path d="M0 659L1040 394V740H0Z" fill="#101013"/>
    {Array.from({length:13}, (_,i) => <g key={i} transform={`translate(${80*i} ${stairAxle(80*i)+31})`}>
      <path d="M0 0H80V-21H91V32L-38 100Z" fill="#323236"/>
      <path d="M0 0H80L12 36H-66Z" fill={i%3 ? '#868584':'#bcbab3'}/>
      <path d="M0 0H80V-21" stroke="#e1ded7" strokeWidth="3" fill="none"/>
    </g>)}
    <g transform={`translate(803 452) rotate(${Math.sin(p*Math.PI)*21})`} fill="#080809">
      <path d="M-19 0L-14 -103L8 -126L23 -8Z"/>
      <circle cy="-142" r="18"/>
      <path d="M-30 -153H30M-3 -153V-181" stroke="black" strokeWidth="12"/>
      <path d={triggered?'M-38 -151L-4 -98L38 -166':'M-22 -54L-4 -98L28 -68'} stroke="black" strokeWidth="8" fill="none"/>
      <ellipse cy="-138" rx="4" ry={triggered ? 8 : 2} fill="#faf6ec"/>
    </g>
    <path d="M47 29L51 450M958 0L954 433M936 720L934 553M391 38L390 152" stroke="#e2dfda" opacity=".46"/>
    <rect width="1040" height="740" fill={`url(#${id})`}/>
    {lod !== 'overview' && <Surface kind="film" strength={T.media.silver}/>}
  </>;
}

const hud = {fontFamily:FONT_MONO, fontWeight:900, color:'#fff', textShadow:'3px 3px #141426'};

export function Pixel({frame, triggered, triggerProgress: p, lod}: EraBackdropProps) {
  const id = useArtId();
  const block = actionAt(p * T.reactionFrames, 4, 'elastic', {drive: 4, prep: 0, lag: 2});
  const bounce = triggered ? Math.round(24 * block.pose * (1 - Math.min(1, p / .32) ** 2)) : 0;
  return <g shapeRendering="crispEdges">
    <defs>
      <pattern id={id} width="80" height="64" patternUnits="userSpaceOnUse">
        <rect width="80" height="64" fill="#502544"/>
        <path d="M0 0H76V28H0ZM0 32H36V60H0ZM40 32H80V60H40Z" fill="#ae4b32"/>
        <path d="M0 4H72M0 36H32M40 36H80" stroke="#f09752" strokeWidth="8"/>
        <path d="M12 16H20M28 48H36M48 48H64" stroke="#823133" strokeWidth="8"/>
      </pattern>
      <pattern id={id+'lines'} width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 0H4" stroke="#161d3d" strokeWidth="2"/>
      </pattern>
    </defs>
    <rect width="1040" height="740" fill="#3666cc"/>
    <path d="M0 176H1040V520H0Z" fill="#458de3"/>
    <path d="M0 304H1040V520H0Z" fill="#73c6f5"/>
    {[128,704].map((x,i) => <g key={x} transform={`translate(${x+Math.round(Math.sin(frame*.035)*4)*8} ${144+i*40})`}>
      <path d="M0 0H24V-16H48V-40H112V-16H144V0H168V24H0Z" fill="#fffced"/>
      <path d="M0 16H168V32H0Z" fill="#abd7ff"/>
    </g>)}
    {[-64,168,528,744].map((x,i) => <g key={x} transform={`translate(${x} ${248+(i%3)*48})`}>
      <path d="M0 280V128H32V96H64V64H96V32H128V0H192V32H224V64H256V96H288V128H320V280Z" fill="#2262a7"/>
      <path d="M0 280V128H32V96H64V64H96V32H128V0H176V48H144V80H112V128H80V280Z" fill="#359cbb"/>
    </g>)}
    <rect x="424" y="520" width="192" height="220" fill="#233c91"/>
    {Array.from({length:12},(_,i) => <g key={i} transform={`translate(${424+i*16} 520)`}>
      <rect width="16" height="224" fill={['#39bee7','#2075cd','#85e5fa','#2c8edf'][i%4]}/>
      {[0,1].map(j => <rect key={j} width="8" height={16+(i%4)*8}
        y={((frame*(1+i%2)+i*13+j*14)%28)*8} fill="#d8f8ff"/>)}
    </g>)}
    {[0,616].map(x => <g key={x} transform={`translate(${x} 520)`}>
      <rect width="424" height="224" fill={`url(#${id})`}/>
      <path d="M0 0H424V40H0Z" fill="#26764c"/>
      <path d="M0 0H424V16H0Z" fill="#a2ef54"/>
      <path d="M0 20H424" stroke="#56bd43" strokeWidth="16" strokeDasharray="24 8"/>
    </g>)}
    {[200,280,360,688,768,848].map(x => <g key={x} transform={`translate(${x} 316)`}>
      <path d="M0 0H20V8H28V36H20V44H0V36H-8V8H0Z" fill="#ffc02e" stroke="#72381f" strokeWidth="5"/>
      <path d="M4 8V32M12 8H20" stroke="#fffba2" strokeWidth="6"/>
    </g>)}
    <g transform={`translate(504 ${164-bounce})`}>
      <rect width="56" height="56" fill="#ffbb28" stroke="#24172a" strokeWidth="6"/>
      <path d="M4 52V4H52" stroke="#fff49b" fill="none" strokeWidth="6"/>
      <path d="M16 24V16H40V28H28V36M28 40V46" fill="none" stroke="#331a28" strokeWidth="7"/>
    </g>
    {triggered && <foreignObject x="460" y={98-p*48} width="150" height="45">
      <div style={{...hud,color:'#fff278',fontSize:32,textAlign:'center'}}>+1UP</div>
    </foreignObject>}
    {lod !== 'overview' && <foreignObject x="46" y="38" width="948" height="40">
      <div style={{...hud,display:'flex',justifyContent:'space-between',fontSize:23}}>
        <span>WORLD 06-1980s</span><span>{triggered ? 'SCORE 021000' : 'SCORE 019800'}</span>
      </div>
    </foreignObject>}
    <rect width="1040" height="740" fill={`url(#${id}lines)`} opacity={T.media.scan}/>
  </g>;
}

const spiral = 'M200 520A300 300 0 0 1 500 220A186 186 0 0 1 686 406A114 114 0 0 1 572 520A72 72 0 0 1 500 448A42 42 0 0 1 542 406A30 30 0 0 1 572 436A12 12 0 0 1 560 448';

export function Vector({frame, triggered}: EraBackdropProps) {
  const id = useArtId();
  return <>
    <defs>
      <pattern id={id} patternUnits="userSpaceOnUse" width="100" height="100">
        <path d="M0 0H100V100H0Z" fill="#081424" stroke="#1f466b" strokeWidth="2"/>
        <path d="M25 0V100M50 0V100M75 0V100M0 25H100M0 50H100M0 75H100" stroke="#142942"/>
        <path d="M50 46V54M46 50H54" stroke="#416489"/>
      </pattern>
    </defs>
    <rect width="1040" height="740" fill={`url(#${id})`}/>
    <g transform="translate(243 -91)">
      <path d="M200 520V220H686V520ZM500 220V520M500 406H686M572 406V520M500 448H572" stroke="#e5a143" strokeWidth="1.4" fill="none"/>
      {[9,4,1.7].map((w,i) => <path key={w} d={spiral} fill="none" stroke="#65ecff" strokeWidth={w} opacity={[.1,.22,1][i]}/>)}
      {[[200,520],[500,220],[686,406],[572,520],[500,448],[542,406]].map(([x,y]) =>
        <circle key={x+'-'+y} cx={x} cy={y} r="5" fill="#ffbd57" stroke="#fff1ce"/>)}
    </g>
    <path d="M0 522H1040M78 594H960" stroke="#62d9ff" strokeWidth="2"/>
    <path d="M78 600H960" stroke="#62d9ff" strokeWidth="13" strokeDasharray="1 9"/>
    <path d="M165 520L421 349L816 553L964 310" stroke="#54b1db" strokeDasharray="4 8" strokeDashoffset={-frame%12} fill="none"/>
    <g transform="translate(57 72)">
      <rect width="497" height="208" rx="8" fill="#0e2037" fillOpacity=".95" stroke="#4d708f" strokeWidth="2"/>
      {['#e05c4e','#e5b742','#46b86c'].map((fill,i) => <circle key={fill} cx={24+20*i} cy="22" r="6" fill={fill}/>)}
      <foreignObject x="21" y="49" width="460" height="145">
        <div style={{fontFamily:FONT_MONO,fontSize:18,lineHeight:1.7,color:'#a0e6ff',whiteSpace:'nowrap'}}>
          <div>&lt;PortalWindow rect={'{era.bounds}'}&gt;</div>
          <div style={{paddingLeft:18,color:'#ffbe4f'}}>&lt;PelicanRider x={'{'+Math.round(frame*3.5)+'}'} /&gt;</div>
          <div style={{paddingLeft:18,color:triggered?'#6ee7b7':'#8ba4c7'}}>
            {triggered ? '// [READY] 30fps phase-locked' : '// compiling path geometry...'}
          </div>
          <div>&lt;/PortalWindow&gt;</div>
        </div>
      </foreignObject>
    </g>
  </>;
}
