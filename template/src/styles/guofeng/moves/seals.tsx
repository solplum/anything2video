import React from 'react';
import {hashSeed, mulberry32, seg, SPRING, springTo, useFilm} from '../../../core';
import {GUOFENG_COLORS as c} from '../palette';
import {TUNABLES} from '../tunables';

const {chips, patches, grains, pressFrames, settleFrames} = TUNABLES.seal;

function wornPaste(seed: number) {
  const rng = mulberry32(seed);
  const edge = (t: number, inset: number) => {
    const u = t % 100;
    const point = [[u, inset], [100 - inset, u], [100 - u, 100 - inset], [inset, 100 - u]][Math.floor(t / 100)];
    return point.map(n => n.toFixed(2)).join(' ');
  };
  const border = Array.from({length: 100}, (_, i) => edge(i * 4, 2.6 + rng() * 0.92)).join('L');
  const nicks = Array.from({length: chips}, (_, i) => {
    const t = i * 400 / chips + rng() * 27;
    return `M${edge(t, -1)} L${edge(t + 1, 2 + rng() * 4)} L${edge(t + 4, -1)}Z`;
  }).join('');
  const holes = (count: number, scale: number) => Array.from({length: count}, () => {
    const size = scale * (0.3 + 0.7 * rng());
    const pos = rng() < 0.45 ? edge(rng() * 400, 1 + rng() * 7) : `${(rng()*100).toFixed(1)} ${(rng()*100).toFixed(1)}`;
    return `M${pos}l${size.toFixed(2)} -0.3l0.4 ${(size*0.72).toFixed(2)}l-${(size*1.26).toFixed(2)} 0.3Z`;
  }).join('');
  return {edge: 'M' + border + 'Z', nicks, patches: holes(patches, 2.4), grains: holes(grains, 1)};
}

const Stamp: React.FC<{
  x: number; y: number; size: number; tilt: number; frameStamp: number;
  seed: number; yin?: boolean; children: React.ReactNode;
}> = ({x, y, size, tilt, frameStamp, seed, yin, children}) => {
  const {frame} = useFilm();
  const uid = React.useId().replace(/:/g, '');
  const mask = `paste-${uid}`;
  const gradient = `cinnabar-${uid}`;
  const mark = React.useMemo(() => wornPaste(seed), [seed]);
  const age = frame - frameStamp;
  const scale = age >= settleFrames ? 1 : springTo(frame, frameStamp, 1.32, 1, SPRING.stamp);
  const press = seg(age, 0, pressFrames);
  const bleed = press * (1 - seg(age, pressFrames, settleFrames));
  const ink = yin ? 'black' : 'white';
  return (
    <g transform={`translate(${x + size / 2} ${y + size / 2}) rotate(${tilt}) scale(${size * scale / 100}) translate(-50 -50)`}>
      <defs>
        <linearGradient id={gradient} x2=".74" y2="1">
          <stop stopColor={c.cinnabarDeep} />
          <stop offset=".34" stopColor={c.vermilion} />
          <stop offset=".76" stopColor="#bc4030" />
          <stop offset="1" stopColor={c.cinnabarDeep} />
        </linearGradient>
        <mask id={mask} maskUnits="userSpaceOnUse" x="-2" y="-2" width="104" height="104">
          <path d={mark.edge} fill={yin ? 'white' : 'none'} stroke="white"
            strokeWidth={4.5 + bleed * 1.4} strokeLinejoin="round" />
          <rect x="7" y="7" width="86" height="86" rx="1.6" fill="none" stroke={ink} strokeWidth="1.35" />
          <g fill={ink} stroke={ink}>{children}</g>
          <path d={mark.nicks} fill="black" />
          <path d={mark.patches} fill="black" opacity=".56" />
          <path d={mark.grains} fill="black" />
        </mask>
      </defs>
      <g mask={`url(#${mask})`} opacity={0.74 + press * 0.21}>
        <rect x="-2" y="-2" width="104" height="104" fill={`url(#${gradient})`} />
        <path d={mark.edge} stroke={c.cinnabarDeep} strokeWidth="2.4" fill="none"
          transform="translate(.6 .8)" opacity=".39" />
      </g>
    </g>
  );
};

export const VermilionSeal: React.FC<{
  text: string;
  kind?: 'yang' | 'yin';
  x: number;
  y: number;
  size?: number;
  frameStamp: number;
  tiltDeg?: number;
}> = ({text, kind = 'yang', x, y, size = 136, frameStamp, tiltDeg = -2.2}) => {
  const {frame, hanziData} = useFilm();
  if (frame < frameStamp) return null;
  const chars = Array.from(text).slice(0, 4);
  const count = chars.length;
  const glyphSize = [0, 69, 39, 27, 38][count];
  return (
    <Stamp {...{x, y, size, frameStamp}} tilt={tiltDeg} seed={hashSeed(text, kind, size)} yin={kind === 'yin'}>
      {chars.map((ch, i) => {
        const strokes = hanziData[ch]?.strokes;
        if (!strokes?.length) throw new Error(`VermilionSeal: missing outline for "${ch}"`);
        const cx = count === 4 ? (i < 2 ? 70 : 30) : 50;
        const cy = count === 4 ? (i % 2 ? 70 : 30) : 50 + (i - (count - 1) / 2) * glyphSize;
        return (
          <g key={i} strokeWidth="14" strokeLinejoin="round"
            transform={`translate(${cx} ${cy}) scale(${glyphSize / 1024} ${-glyphSize / 1024}) translate(-512 -388)`}>
            {strokes.map((d, j) => <path key={j} d={d} />)}
          </g>
        );
      })}
    </Stamp>
  );
};

export const SealOrnament: React.FC<{
  x: number;
  y: number;
  size?: number;
  startFrame: number;
}> = ({x, y, size = 76, startFrame}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  return (
    <Stamp {...{x, y, size}} tilt={-3} frameStamp={startFrame} seed={hashSeed('ornament', size)}>
      <circle cx="50" cy="50" r="26" strokeWidth="4" fill="none" />
      <circle cx="50" cy="50" r="8" />
      <path d="M50 12V24M50 76V88M12 50H24M76 50H88" strokeWidth="3" />
    </Stamp>
  );
};
