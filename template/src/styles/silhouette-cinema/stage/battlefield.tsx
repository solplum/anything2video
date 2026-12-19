import React from 'react';
import {fbm1, hashSeed, mulberry32, type ActMoodSpec} from '../../../core';
import {TUNABLES} from '../tunables';

const ARMY_SPEARS = (() => {
  const rng = mulberry32(hashSeed('silhouette-cinema-army', 77));
  return Array.from({length: 28}, (_, i) => ({
    x: 410 + i * 16 + (rng() - 0.5) * 6,
    h: 24 + rng() * 44,
    lean: (rng() - 0.5) * 7,
    alpha: Math.sin(((i + 1) / 29) * Math.PI),
  }));
})();

interface SceneProps {mood: ActMoodSpec; time: number}

export function Army({mood, time}: SceneProps) {
  const flap = fbm1('sc-pennant', time * 2.3, 2) * 6;
  return (
    <g fill={mood.inkShadow}>
      <path d="M451 808 Q558 754 631 764 T824 782 L865 851H451Z" opacity={0.45} />
      {ARMY_SPEARS.map(({x, h, lean, alpha}, i) => {
        if (i === 13 || i === 21) return null;
        const y = 793 + Math.sin(x * 0.026) * 6;
        return (
          <g key={i} transform={`translate(${x} ${y})`} opacity={alpha * 0.86}>
            <path d="M-10 18L-8 -6L-4 -9V-15L-6 -16Q0 -31 6 -16L4 -15V-9L9 -6L11 20Z" />
            <g transform={`translate(7 0) rotate(${lean})`}>
              <path d={`M-1 10V${-h}h-2l3 -10 3 10H1V10Z`} />
              {i % 5 === 0 && <path d={`M0 ${-h + 3}l-26 ${flap} 9 5 -12 5 29 1Z`} />}
              {i % 3 === 0 && <path d={`M0 ${-h - 10}l3 10 -2 -1Z`} fill={mood.rimLight} />}
            </g>
          </g>
        );
      })}
    </g>
  );
}

function Smoke({mood, time}: SceneProps) {
  const id = `smoke-${React.useId().replace(/[^\w-]/g, '')}`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="1" y2="0">
          <stop stopColor={mood.accent} stopOpacity=".86" />
          <stop offset=".14" stopColor={mood.inkShadow} stopOpacity=".72" />
          <stop offset=".52" stopColor={mood.bgMid} stopOpacity=".41" />
          <stop offset="1" stopColor={mood.bgMid} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2].map((i) => {
        const wind = time * TUNABLES.landscape.smokeDrift;
        const a = fbm1(28 + i, wind * 2.4, 3) * 17 - i * 7;
        const b = fbm1(90 + i, wind + 3.5, 3) * 46 - i * 18;
        return (
          <g key={i} transform={`scale(${1 - i * 0.14} ${1 + i * 0.18})`}>
            <path fill={`url(#${id})`} opacity={0.82 - i * 0.19}
              d={`M-6 0 C${a} -32 ${a - 61} -25 ${a - 42} -76
                 C${a - 97} -119 ${b - 116} -72 ${b - 168} -146
                 C${b - 219} -131 ${b - 225} -194 ${b - 260} -220 L${b - 66} -203
                 C${b - 45} -190 ${b + 5} -178 ${b - 36} -138 Q${a - 65} -112 ${a} -79 Q${a + 21} -59 6 0Z`} />
            <path d={`M6 0 Q${a + 20} -59 ${a} -79L${a + 5} -63Z`} fill={mood.rimLight} opacity=".26" />
          </g>
        );
      })}
    </g>
  );
}

export function Beacon({mood, time, fill}: SceneProps & {fill: string}) {
  return (
    <g fill={fill}>
      {[[1388, 566, 1], [488, 614, 0.74]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <g transform="translate(0 -48)">
            <Smoke mood={mood} time={time + i * 4} />
            <path d={`M-9 0Q-3 -5 ${-6 + fbm1(i, time * 5) * 6} -21Q9 -7 8 0Z`} fill={mood.rimLight} />
          </g>
          <path d="M-31 10L-24 -39H-28V-56H-19V-48H-13V-55H-6V-48H7V-54H15L16 -48H22V-58H28V-39H24L31 10Z" />
          <path d="M-21 -38H-1L-16 -35L-25 -4ZM-9 -24H-5V-16H-9Z" fill={mood.accent} opacity=".65" />
        </g>
      ))}
    </g>
  );
}
