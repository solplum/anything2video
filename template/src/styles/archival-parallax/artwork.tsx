import React from 'react';
import {hashSeed} from '../../core/rand';
import {ARCHIVAL_COLORS as C} from './palette';

export type ArchivalArtworkVariant = 'scroll' | 'architecture' | 'portrait' | 'battle-etching' | 'manuscript';

const tone = (seed: number, detail: string) => hashSeed(seed, detail) / 0x100000000;

function Mountains() {
  return <>
    <circle cx="670" cy="166" r="65" fill="#bc6144" opacity="0.39" />
    <path d="M0 282L90 201 139 225 216 142 283 201 334 157 432 244 532 222 610 286 748 195 834 225 960 158V374H0Z"
      fill="#9b9e89" opacity="0.59" />
    <path d="M0 354L122 268 211 207 252 239 192 325 259 351 324 297 414 382 498 357 656 436 770 364 817 282 960 349V508H0Z"
      fill={C.patina} opacity="0.72" />
    <g fill="none" stroke="#675b44" strokeWidth="1.5" opacity="0.45">
      {Array.from({length: 18}, (_, i) => <path key={i}
        d={`M${60 + i * 8} ${359 + tone(i, 'ledge') * 25}q${112 - i * 4} -${64 + i * 3} ${146 - i * 3} -${125 - i * 3}`} />)}
    </g>
    <path d="M-20 472Q141 407 287 439T526 430 731 466 982 393M-20 490Q124 449 253 467T518 444 716 494 982 423"
      fill="none" stroke="#f3e5c7" strokeWidth="18" opacity="0.52" />
    <path d="M0 506l91-54 85 15 71-34 120 73 81 15 101 79H0Zm960-12-55-30-90 40-70 96h215Z" fill="#3e5047" />
    <path d="M386 499q61 22 117-3l-23 19h-68Zm53-4 18-54 8 51m-9-51-27 47h27Z"
      fill="#825339" stroke="#3f3629" strokeWidth="2" />
    <path d="M443 527q49 9 93-10m-116 21q36 7 68-3m54-22 44-4" fill="none" stroke="#7d8171" strokeWidth="2" />
  </>;
}

function Gatehouse() {
  return <>
    <path d="M0 338Q124 222 280 282T564 309Q743 208 960 250V490H0Z" fill="#9a9d86" opacity="0.58" />
    <path d="M0 408l118-46 226 4 121-21 213 28 282-44v271H0Z" fill="#b5a583" />
    <path d="M374 448h211l181 152H195Z" fill="#d6bd8c" stroke="#8b7150" strokeWidth="2" />
    <g fill="none" stroke="#7d684c" strokeWidth="1.5" opacity="0.6">
      {Array.from({length: 13}, (_, i) => <path key={i} d={`M${371 - i ** 2 * 1.17} ${452 + i ** 2}H${588 + i ** 2 * 1.17}`} />)}
      <path d="M447 448 401 600m111-152 47 152M379 474l-79 126m285-126 79 126" />
    </g>
    <path d="M0 388l220-59 94 13v122L0 517Zm960 0-220-59-94 13v122l314 53Z" fill="#9c7554" stroke="#563d2b" strokeWidth="4" />
    <path d="M0 408l219-59 94 11m647 48-219-59-94 11M0 470l219-51 94 9m647 42-219-51-94 9" fill="none" stroke="#e2c79b" strokeWidth="3" />
    <path d="M227 444v-96h506v96l-67 30H294Zm67 30V363m372 111V363" fill="#b2895a" stroke="#543d2e" strokeWidth="5" />
    <path d="M394 473v-62a86 55 0 0 1 172 0v62Z" fill="#433d31" stroke="#694c34" strokeWidth="6" />
    <path d="M412 473v-59a68 45 0 0 1 136 0v59l-48-15h-40Z" fill="#251f19" />
    <path d="M440 471v-57h80v57m-40-57v51" fill="#745138" stroke="#a27a51" strokeWidth="3" />
    <path d="M327 248H633V339H327ZM395 153H565V228H395Z" fill="#a96e46" stroke="#553c2e" strokeWidth="4" />
    {[355, 401, 447, 493, 539, 585].map((x) => <path key={x}
      d={`M${x} 265h20v66h-20z m6 0v66m8-66v66`} fill="#514839" stroke="#c4a777" strokeWidth="2.5" />)}
    {[409, 454, 499, 544].map((x) => <path key={x} d={`M${x} 164v49`} stroke="#503629" strokeWidth="5" />)}
    {[[480, 113, 211, 55], [480, 206, 348, 67], [480, 306, 559, 59]].map(([x, y, w, h]) => <g key={y}>
      <path d={`M${x - w / 2} ${y + h * 0.64}Q${x - w * 0.22} ${y + h * 0.74} ${x - w * 0.2} ${y}h${w * 0.4}Q${x + w * 0.22} ${y + h * 0.74} ${x + w / 2} ${y + h * 0.64}l-${w * 0.08} ${h * 0.36}h-${w * 0.84}Z`}
        fill="#4f5648" stroke="#352e23" strokeWidth="3" />
      {Array.from({length: 19}, (_, i) => <path key={i} d={`M${x + (i - 9) * w * 0.021} ${y + 3}q${(i - 9) * w * 0.009} ${h / 2} ${(i - 9) * w * 0.024} ${h - 5}`}
        fill="none" stroke="#c6a777" strokeWidth="1.4" opacity="0.78" />)}
      <path d={`M${x - w * 0.42} ${y + h}h${w * 0.84}`} stroke="#825332" strokeWidth="6" />
    </g>)}
    <path d="M446 107q34 8 68 0m-43-5 9-15 9 15m-177 346 69-4m200 0 67 4" fill="none" stroke="#603f2a" strokeWidth="4" />
  </>;
}

function Portrait({hatch}: {hatch: string}) {
  return <>
    <ellipse cx="480" cy="303" rx="189" ry="224" fill="#9b8964" stroke="#68472e" strokeWidth="4" />
    <ellipse cx="480" cy="303" rx="175" ry="211" fill={hatch} stroke="#e5cca0" strokeWidth="2" />
    <path d="M321 463q29-59 98-88l18-38 69 1 18 35q62 24 108 79-43 62-151 66-103-3-160-55Z"
      fill="#4d6056" stroke="#47382a" strokeWidth="4" />
    <path d="M424 369l56 65 43-64 38 23-46 108-38 14-62-125Zm-75 86 53-42-15 72m231-29-53-43 21 73"
      fill="#b28c59" stroke="#342e25" strokeWidth="3" />
    <path d="M418 269q-18-12-17 14t19 21q7 50 49 72 45-3 65-64l10-62-36-60-67 9Z"
      fill="#d9ae79" stroke="#523824" strokeWidth="4" />
    <path d="M465 315q26-15 53-7l-12 15-26 2-22 21 8-26m-18 26 28-8 26 3q-14 30-34 32-14-6-20-27Z"
      fill="#544031" />
    <path d="M427 272q13-10 30-1m33-3q14-12 31-4m-45 4-10 28 16 1m-58-4 2 28m98-30-8 22"
      fill="none" stroke="#584130" strokeWidth="3" strokeLinecap="round" />
    <path d="M404 261q-24-52 23-78l12-29 48-12 37 16 27 78-24 17-33-21-56 19-11 24Z"
      fill="#423d32" stroke="#2d281f" strokeWidth="4" />
    <path d="M414 231q46-37 114-24m-85-48 10 32m34-40 9 32m-34 215 38 47-31 59m65-95-28 59"
      fill="none" stroke="#dfc49b" strokeWidth="2" opacity="0.64" />
    <path d="M287 407q-39-26-56 0 11 35 87 38m357-43q38-26 55 0-11 35-86 46M254 192h36m379 0h36"
      fill="none" stroke="#9f6949" strokeWidth="3" />
  </>;
}

function BattleEtching() {
  return <>
    <path d="M0 293 141 209 222 237 302 172 423 250 518 178 662 252 756 186 960 268V477H0Z" fill="#9c9e88" />
    <path d="M0 373q218-64 429 21 218 87 531-19v225H0Z" fill="#706a54" />
    <path d="M0 439q192-92 416 10 245 110 544-34v185H0Z" fill="#b3a178" />
    <g fill="none" stroke="#574530" strokeWidth="1.6" opacity="0.58">
      {Array.from({length: 19}, (_, i) => <path key={i}
        d={`M${i * 54 - 36} ${505 + tone(i, 'field') * 89}q34 -${12 + (i % 5) * 3} 87 -${tone(i, 'grass') * 20}m-37 16 45-7`} />)}
    </g>
    {Array.from({length: 18}, (_, i) => {
      const flank = i < 9 ? -1 : 1;
      const rank = i % 9;
      const scale = 0.56 + 0.075 * rank;
      return <g key={i} transform={`translate(${480 + flank * (76 + rank * 32)} ${378 + rank * 13}) scale(${scale * flank} ${scale})`}>
        {rank % 3 === 2 && <path d="M-12 4v-115m0 6q27-5 48 4l-13 14 13 11q-24-10-48-3"
          fill={flank === -1 ? '#925137' : '#4e6258'} stroke="#503b2c" strokeWidth="2.5" />}
        <path d="M-18 55-10 8 8 7 14 35 19 53 11 54 4 38 0 61h-8l-1-25-4 19Z" fill="#4d4333" />
        <path d="M-10 10l-10 28 7 5L0 21 12 25 17 18 7 10m-16-14q2-13 16-11l7 11-8 5H-5Z" fill="#674a35" />
        <path d="M10 50 31-43m-1 7 6-13" stroke="#493628" strokeWidth="2.5" />
        <path d="M-11 14l16 1-1 12-15-4Z" fill="#bd9d68" />
      </g>;
    })}
    <path d="M41 374q92-11 177-53t128-31m164 10q58-35 130-18t217-40" stroke="#f5e9cc" strokeWidth="20" opacity="0.38" fill="none" />
  </>;
}

function Manuscript() {
  return <>
    <path d="M155 111H801V495H155Zm327 0v384m-311-359h294m34 0h284m-611 329h293m34 0h284"
      fill="none" stroke="#8b6150" strokeWidth="2" />
    <g fill="none" stroke="#65503b" strokeLinecap="round">
      {Array.from({length: 55}, (_, i) => {
        const col = Math.floor(i / 11);
        const row = i % 11;
        const x = 424 - col * 53;
        const y = 154 + row * 26;
        return <path key={i} transform={`translate(${x} ${y}) rotate(${tone(i, 'hand') * 16 - 8})`}
          d={i % 3 === 0 ? 'M-9 3l18-3m-14 8 9-2m-11 10 14-7' : `M-8 0l${7 + tone(i, 'glyph') * 10} 2m-4 2-2 12m-9-3 22-4`}
          strokeWidth={1.5 + tone(i, 'pressure')} opacity={0.53 + tone(i, 'ink') * 0.35} />;
      })}
      <circle cx="642" cy="284" r="102" />
      <circle cx="642" cy="284" r="87" />
      <circle cx="642" cy="284" r="40" />
      <path d="M642 164v240m-120-120h240m-190-70 140 140m0-140-140 140" />
      <path d="m642 198 79 132H563Zm0 172 79-132H563Z" stroke="#9e503b" strokeWidth="2" />
    </g>
    <path d="M699 402h60v43h-60Zm6 6h48v31h-48Zm8 24v-17h12v16h10v-16h11v18"
      fill="none" stroke={C.vermilion} strokeWidth="2.1" opacity="0.81" />
  </>;
}

export const EngravingPlate = React.memo(function EngravingPlate({variant}: {variant: ArchivalArtworkVariant}) {
  const id = React.useId();
  const hatch = `url(#${id}-hatch)`;
  return <svg aria-hidden="true" viewBox="0 0 960 600" preserveAspectRatio="xMidYMid slice"
    width="100%" height="100%" style={{display: 'block'}}>
    <defs>
      <radialGradient id={`${id}-paper`} cx="41%" cy="39%" r="75%">
        <stop stopColor="#ecdbb1" />
        <stop offset="0.65" stopColor="#cfb58a" />
        <stop offset="1" stopColor="#a17b55" />
      </radialGradient>
      <pattern id={`${id}-hatch`} x="2" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M-2 8 8-2M5 11l6-6" stroke="#50412f" strokeWidth="0.65" />
      </pattern>
    </defs>
    <rect width="960" height="600" fill={`url(#${id}-paper)`} />
    {variant === 'scroll' && <Mountains />}
    {variant === 'architecture' && <Gatehouse />}
    {variant === 'portrait' && <Portrait hatch={hatch} />}
    {variant === 'battle-etching' && <BattleEtching />}
    {variant === 'manuscript' && <Manuscript />}
    <rect width="960" height="600" fill={hatch} opacity="0.14" />
    <g stroke="#705239" strokeLinecap="round" fill="none">
      {Array.from({length: 132}, (_, i) => <path key={i} opacity={0.05 + tone(i, 'fiber-opacity') * 0.16}
        d={`M${tone(i, 'fiber-x') * 960} ${tone(i, 'fiber-y') * 600}l${1.5 + tone(i, 'fiber-length') * 14} ${tone(i, 'fiber-angle') * 4 - 2}`} />)}
    </g>
    <rect x="26" y="25" width="908" height="550" fill="none" stroke="#6c4d33" strokeWidth="2" opacity="0.58" />
    <rect x="32" y="31" width="896" height="538" fill="none" stroke="#f1d7a5" opacity="0.65" />
  </svg>;
});

export function SealRelief() {
  const id = React.useId();
  return <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 240 272" style={{display: 'block'}}>
    <defs>
      <linearGradient id={id} x1="12%" x2="92%" y1="5%" y2="94%">
        <stop stopColor="#e7c680" />
        <stop offset="0.48" stopColor="#a56c3d" />
        <stop offset="0.77" stopColor="#6c593e" />
        <stop offset="1" stopColor="#463a2c" />
      </linearGradient>
    </defs>
    <path d="M93 48q-11-19 0-31 27-21 54 1 11 13-1 30l-6 11 22 17 17 38 11 63 25 13-2 44-22 18-146 1-22-19v-41l27-19 12-60 15-37 23-17Z"
      fill={`url(#${id})`} stroke="#64482e" strokeWidth="3.5" />
    <path d="M95 29q25-20 51 0l-13 28h-26Zm10 40-20 20-11 33-11 55m71-47 11 46m-53 0 12-61 15-22 16 24"
      stroke="#efcb87" strokeWidth="2.5" fill="none" opacity="0.73" />
    <path d="M30 199l18-13 145-2 14 12-17 12H49Zm18 17h143v23H48Z" fill="#644334" stroke="#dbac62" strokeWidth="2" />
    <path d="M83 230v-9h16v10h14v-9h16v10h15v-10h12v8m-79-57q44-8 84-1" fill="none" stroke="#dbad66" strokeWidth="2.5" />
    <path d="M169 124q-6 24 12 55h-20l-7-27m-46-82 9 8 13-8" fill={C.patina} opacity="0.7" />
  </svg>;
}
