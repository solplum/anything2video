import React from 'react';
import {actionAt} from '../../../core/narrative/action';
import {TUNABLES as T} from '../tunables';
import {Surface, useArtId} from './Surface';
import type {EraBackdropProps} from './spec';

const bison = 'M-94 -5Q-88 -53 -31 -47Q25 -96 61 -55L90 -51L110 -15L95 -1L70 -6L59 17L43 22L63 66L54 66L22 23Q-20 39 -45 17L-71 61L-81 56L-66 10L-87 22ZM73 -48Q101 -78 80 -90Q121 -82 82 -41M-89 -24L-118 26L-100 -11';

export function Sandstone({frame, triggerProgress: p}: EraBackdropProps) {
  const id = useArtId();
  return <>
    <defs>
      <radialGradient id={id} cx=".44" cy=".42" r=".71">
        <stop stopColor="#e4b173"/><stop offset=".64" stopColor="#ae6537"/><stop offset="1" stopColor="#532c1b"/>
      </radialGradient>
    </defs>
    <rect width="1040" height="740" fill={`url(#${id})`}/>
    {Array.from({length: 23}, (_,i) =>
      <path key={i} transform={`translate(${i*177%1160-200} ${i*97%730}) rotate(${-14 + i%5*3})`}
        d="M-48 38L68 -10L182 8L302 -26L402 -4L291 1L228 38L136 33L49 68Z"
        fill={i%3 ? '#521e0e' : '#ffdf9f'} opacity={.055 + i%5*.027}/>)}
    <path d="M0 70L163 0L243 12L207 30L86 58L45 191L0 346ZM0 578L175 529L316 562L498 534L722 553L1040 505V740H0Z"
      fill="#3b1f15" opacity=".54"/>
    <path d="M66 0L114 137L82 188L149 257L106 333M82 188L46 214L13 288M781 0L722 83L738 147L690 216M728 99L831 67L957 93M838 740L789 614L818 578L713 502M127 740L263 574L340 554"
      fill="none" stroke="#381806" strokeWidth="4" opacity=".48"/>
    {[[185,152,19],[268,104,4],[838,175,-16],[912,216,-3]].map(([x,y,r]) =>
      <g key={x} transform={`translate(${x} ${y}) rotate(${r})`} fill="#832b16" opacity=".72">
        <path d="M-16 32L-23 4L-38 -20L-33 -26L-16 -11L-21 -46L-14 -50L-9 -17L-6 -61L2 -60L3 -20L10 -52L16 -50L13 -13L23 -37L29 -33L18 10L11 38Z"/>
      </g>)}
    {[[453,209,1.34],[714,284,.78],[318,314,.58],[527,619,.54],[703,637,.38]].map(([x,y,s],i) =>
      <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
        <path d={bison} fill={i%2 ? '#762b12' : '#482012'} stroke="#311b10" strokeWidth="5"/>
        <path d={bison} transform="translate(-5 -3)" stroke="#f1bd78" fill="none" strokeWidth="3" strokeDasharray="54 6 19 3"/>
        <circle cx="83" cy="-30" r="3" fill="#fadca0"/>
      </g>)}
    {[148,283,669,829,908].map((x,i) => {
      const leap = Math.sin(p*Math.PI);
      return <g key={x} transform={`translate(${x} ${418+i%2*24-leap*(16+i*6)}) rotate(12)`}
        stroke="#381b10" strokeWidth="5" fill="none" strokeLinecap="round">
        <circle cy="-51" r="8" fill="#381b10"/>
        <path d="M0 -40L-5 0L-29 25L-41 23M-5 0L16 12L12 37M0 -38L-23 -34L-39 -19"/>
        <g transform={`rotate(${-55*leap+Math.sin(frame*.06+i)*3} 0 -36)`}>
          <path d="M0 -36L29 -46L42 -42M-16 -54L83 -34" strokeWidth="3.8"/>
          <path d="M81 -40L100 -31L78 -29Z" fill="#351b10" strokeWidth="2"/>
        </g>
      </g>;
    })}
    <path d="M9 528L133 521L188 525L343 519L620 526L756 517L864 524L1033 519" stroke="#efc187" strokeWidth="5" fill="none" strokeDasharray="66 5 19 2"/>
    <Surface kind="rock" strength={T.media.sandstone}/>
  </>;
}

export function Puppet({frame, triggerProgress: p}: EraBackdropProps) {
  const id = useArtId();
  const pulse = Math.sin(p * Math.PI) * (1-p);
  return <>
    <defs>
      <radialGradient id={id} cx=".49" cy=".48" r={.59 + pulse*.16 + .008*Math.sin(frame*.1)}>
        <stop stopColor="#fff4bd"/><stop offset=".38" stopColor="#ffda7f"/>
        <stop offset=".78" stopColor="#b85316"/><stop offset="1" stopColor="#501805"/>
      </radialGradient>
      <pattern id={id+'key'} patternUnits="userSpaceOnUse" width="62" height="62">
        <path d="M0 5H56V55H8V16H44V43H20V28H32" fill="none" stroke="#2d0d04" strokeWidth="8"/>
      </pattern>
    </defs>
    <rect width="1040" height="740" fill={`url(#${id})`}/>
    <path fill="#7b2d0e" opacity=".34" d="M0 520L224 369L267 404L337 384L515 506L704 369L776 413L908 319L1040 468V520Z"/>
    {[0,1].map(i => <g key={i} transform={i ? 'translate(1040) scale(-1 1)' : undefined}>
      <path d="M42 59H399Q347 151 231 129Q156 222 45 240ZM63 520L89 232L164 198L119 367L145 520Z"
        fill="#801d0a" stroke="#351004" strokeWidth="8"/>
      <path d="M45 213Q169 193 215 106Q313 132 368 61M83 484L116 241" stroke="#ed9432" fill="none" strokeWidth="7" strokeDasharray="7 5"/>
      <g transform="translate(250 118)" stroke="#3d1604" strokeWidth="4">
        <path d="M0 0V52M0 115V159M-5 129V156M5 129V156"/>
        <ellipse cy="86" rx="39" ry="36" fill="#ac290d"/>
        <ellipse cy="86" rx="19" ry="36" fill="#ee6513"/>
        <path d="M-22 50H22M-22 121H22" strokeWidth="9"/>
      </g>
    </g>)}
    <path d="M0 521H1040V740H0Z" fill="#3a1005"/>
    <path d="M0 544H1040V613H0ZM0 0H1040V65H0Z" fill="#b95617"/>
    <path d="M0 553H1040V611H0ZM0 0H1040V64H0Z" fill={`url(#${id}key)`}/>
    <g transform={`translate(805 522) rotate(${-Math.sin(p*Math.PI)*17})`} stroke="#371205" strokeWidth="5">
      <path d="M12 -198L29 172M-68 -141L-35 167" strokeWidth="3"/>
      <path d="M-33 -155L-14 -195L-37 -199L-11 -222L34 -207L18 -162L42 -89L18 -67L43 -7H-40L-19 -84L-57 -74L-74 -135Z" fill="#973212"/>
      <path d="M-13 -189L-48 -175L-39 -169L-44 -157L-28 -130L9 -157L2 -190Z" fill="#f1b736"/>
      <path d="M-25 -128L-36 -63L8 -28L25 -124L-15 -91Z" fill="#5c1405"/>
      <circle cx="-24" cy="-175" r="3"/>
      {[-121,-89,-55,-23].map(cy => <circle key={cy} cy={cy} r="8" fill="#ffc866"/>)}
    </g>
    <Surface strength={T.media.oilPaper}/>
  </>;
}

export function Woodblock({frame, triggerProgress: p, lod}: EraBackdropProps) {
  const id = useArtId();
  const gust = actionAt(p * T.reactionFrames, 9, 'inertia', {drive: 9, prep: 0, lag: 3});
  const hatX = -10 + 60 * gust.pose + 164 * p;
  const hatY = -131 - 98 * gust.pose - 390 * p + 398 * p * p;
  const crest = 'M-8 34Q33 37 72 8Q100 -11 126 8L139 24L123 15L129 24L109 16Q92 40 65 47L2 54Z';
  return <>
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor="#183956"/><stop offset=".25" stopColor="#6c92a0"/><stop offset=".72" stopColor="#f0e2be"/><stop offset="1" stopColor="#e5ad77"/>
      </linearGradient>
    </defs>
    <rect width="1040" height="380" fill={`url(#${id})`}/>
    <circle cx="764" cy="202" r="71" fill="#bf4934"/>
    <path d="M37 365L264 292L393 208L489 117L546 122L622 198L755 293L943 366Z" fill="#435778" stroke="#17273b" strokeWidth="4"/>
    <path d="M347 239L491 115L548 121L650 222L564 173L594 221L538 187L508 200L488 168L456 215L453 186Z" fill="#f8f1d8"/>
    <path d="M0 299L157 277L257 316L362 284L467 331L675 284L755 300L983 249L1040 280V400H0Z" fill="#2b5351"/>
    <path d="M0 353H1040V523H0Z" fill="#204269"/>
    {[0,1,2].map(j => <g key={j} transform={`translate(${-91+j*31+Math.sin(frame*.08)*6} ${367+j*50})`}>
      {Array.from({length:9},(_,i) => <g key={i} transform={`translate(${i*133} ${i%3*7})`}>
        <path d={crest} fill="#eee3c8" stroke="#17263c" strokeWidth="2"/>
        <path d={crest} transform="translate(1.2 8)" fill={j%2?'#2a5876':'#417d90'}/>
        <path d="M8 50Q48 57 88 22M33 52Q76 46 95 27" fill="none" stroke="#15375a" strokeWidth="3"/>
      </g>)}
    </g>)}
    <path d="M0 458Q511 479 1040 457V740H0Z" fill="#d7bf8f" stroke="#22242a" strokeWidth="5"/>
    <path d="M0 515Q255 530 544 521T1040 518" stroke="#967844" fill="none" strokeWidth="2" strokeDasharray="71 14 18 9"/>
    <path d="M0 650Q376 478 1040 596V760H0Z" fill="#967844"/>
    <path d="M0 693Q376 502 1040 638" stroke="#2b342f" fill="none" strokeWidth="4"/>
    <path d="M66 524Q140 429 94 310T311 131Q77 166 124 311T97 524Z" fill="#684028" stroke="#20292a" strokeWidth="5"/>
    {[[137,183],[253,135],[116,302],[215,175]].map(([x,y]) => <path key={x} transform={`translate(${x} ${y})`}
      d="M-80 9Q-99 -6 -61 -16Q-38 -43 2 -28Q51 -41 57 -18Q107 2 54 11Z" fill="#204339" stroke="#14282a" strokeWidth="4"/>)}
    <g transform="translate(740 464) scale(.88)" stroke="#17232b" strokeWidth="4">
      <path d="M-20 0L-3 -61L34 -6M-29 -79L-66 2" fill="none"/>
      <path d="M-11 -112L15 -105L46 -26L-9 -16L-15 -70L-54 -59L-48 -83Z" fill="#b75533"/>
      <circle cx="-11" cy="-122" r="14" fill="#efd5ab"/>
      <g transform={`translate(${hatX} ${hatY}) rotate(${120 * gust.follow + 430 * p})`}>
        <path d="M-42 2L0 -27L42 2Z" fill="#e9b553"/>
        <path d="M-19 0L0 -23L18 0" fill="none" strokeWidth="2"/>
      </g>
    </g>
    {[0,1,2].map(j => <g key={j} stroke={j===1?'#fbefd2':'#152b43'} strokeWidth={1+j*.58} opacity=".41">
      {Array.from({length:lod === 'overview'?18:52},(_,i) => {
        const dx = frame * (3+j);
        return <path key={i} d={`M${(i*167+j*33-dx%1170+1170)%1170} ${(i*83+j*231+dx*2)%900-149}l${-26-j*22} ${52+j*44}`}/>;
      })}
    </g>)}
    <Surface strength={T.media.washi}/>
  </>;
}
