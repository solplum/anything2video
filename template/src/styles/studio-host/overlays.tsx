import React from 'react';
import {easeOutCubic, FONT_SANS, seg} from '../../core';
import {STUDIO_COLORS as C, STUDIO_LAYOUT as L} from './palette';

export type Concept = {label: string; title: string; surface?: string; ink?: string; accent?: string};

export function ConceptCard({card, age}: {card: Concept; age: number}) {
  const enter = easeOutCubic(seg(age, 0, 10));
  const {x, y, width, height} = L.card;
  const ref=React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(()=>{
    const el=ref.current;
    if (el && (el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1))
      throw new Error('Shorten the concept card: '+card.title);
  },[card.title,card.label]);
  return <div data-studio-card="" ref={ref} style={{
    position: 'absolute', left: x + 22 * (1 - enter), top: y, width, height, opacity: enter,
    padding: '26px 30px', boxSizing: 'border-box', fontFamily: FONT_SANS, borderRadius: 16,
    color: card.ink ?? C.paper, background: card.surface ?? 'linear-gradient(118deg, #091721f7, #102536ee)',
    border: '1px solid #d8f4ff40', boxShadow: '0 8px 24px #01080e42',
  }}>
    <div style={{display: 'flex', alignItems: 'center', gap: 14, color: card.accent ?? C.mint,
      fontSize: 20, fontWeight: 650, letterSpacing: 3}}>
      <span style={{width: 24, height: 3, background: card.accent ?? C.mint}} />{card.label.toUpperCase()}
    </div>
    <div style={{fontSize: 42, fontWeight: 700, lineHeight: 1.35, marginTop: 9, whiteSpace: 'nowrap'}}>{card.title}</div>
  </div>;
}

export function StudioDesk({frame}: {frame: number}) {
  const meters = ['', ''];
  for (let i = 0; i < 55; i++) {
    const half = 3 + Math.round(Math.sin(Math.PI * i / 54) ** 2 * (9 + 35 * Math.sin(frame * .08 + i * .36) ** 4));
    meters[i % 11 ? 0 : 1] += 'M' + (3 + 11 * i) + ' ' + (52 - half) + 'v' + (2 * half);
  }
  return <div data-studio-demo="" style={{position: 'absolute', inset: 0, overflow: 'hidden', color: C.paper,
    background: 'radial-gradient(ellipse at 50% 43%, #28515c, #102f3a 47%, #09131d 82%)', fontFamily: FONT_SANS}}>
    {[0,1].map(side => <div key={side} style={{position: 'absolute', top: 0, bottom: 0,
      left: side ? 1480 : -60, width: 500, transform: 'perspective(900px) rotateY(' + (side ? -24 : 24) + 'deg)',
      background: 'repeating-linear-gradient(90deg, #110e0e 0px, #412c26 4px, #81513a 16px, #261b18 21px, #231a17 29px)',
      boxShadow: '0 0 90px #020810', opacity: 0.65}}>
      <div style={{position: 'absolute', left: side ? 24 : 472, width: 4, height: '100%', background: '#ffdfaa',
        boxShadow: '0 0 12px 4px #ffb669, 0 0 94px 44px #ff973773'}} />
    </div>)}
    <div style={{position: 'absolute', left: 540, top: 174, width: 840, height: 524, borderRadius: 34,
      background: '#0e222e', border: '2px solid #87b9c448',
      boxShadow: '0 35px 85px #06101ab5, inset 1px 2px #d5f9ff22', textAlign: 'center'}}>
      <div style={{fontSize: 24, fontWeight: 650, color: C.mint, letterSpacing: 7, marginTop: 74}}>COMMAND LINE</div>
      <div style={{fontSize: 168, lineHeight: 1.18, fontWeight: 750, letterSpacing: -8}}>
        <span style={{color: C.gold}}>› </span>dsh<span style={{opacity: 0.58 + 0.42 * Math.cos(frame / 7), color: C.gold}}>_</span>
      </div>
      <svg width={600} height={104} style={{marginTop: 22}} strokeWidth={5} shapeRendering="crispEdges" aria-hidden="true">
        <path d={meters[0]} stroke={C.mint} />
        <path d={meters[1]} stroke={C.gold} />
      </svg>
    </div>
    <div style={{position: 'absolute', top: 801, width: '100%', bottom: 0,
      background: 'linear-gradient(#99684a,#3b251f 20%,#170f11)', boxShadow: '0 -4px 28px #0103078c'}} />
    <div style={{position: 'absolute', left: 112, top: 128, fontWeight: 600, fontSize: 21, letterSpacing: 4,
      color: '#ffebcc', background: '#0b171dac', padding: '10px 18px'}}>STUDIO PREVIEW</div>
  </div>;
}
