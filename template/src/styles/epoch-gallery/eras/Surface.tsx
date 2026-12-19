import React from 'react';

export function useArtId() {
  return 'eg' + React.useId().replace(/:/g, '');
}

// An irregular tile of broken strokes. The same pigment stays put at every magnification.
function strokes(seed: number, count: number, length: number) {
  let n = seed;
  const sample = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  let d = '';
  for (let i = 0; i < count; i++) {
    const dx = +(1 + sample() * length).toFixed(1);
    d += `M${Math.floor(sample() * (157 - dx))} ${2 + Math.floor(sample() * 147)}l${dx} ${(sample() * 3 - 1.5).toFixed(1)}`;
  }
  return d;
}

const grain = [strokes(71, 540, 2), strokes(312, 280, 3)];
const fibers = [strokes(22, 150, 12), strokes(94, 80, 16)];

export function Surface({strength, kind = 'fiber'}: {strength: number; kind?: 'rock' | 'silk' | 'fiber' | 'film'}) {
  const id = useArtId();
  const paths = kind === 'fiber' || kind === 'silk' ? fibers : grain;
  return <>
    <defs>
      <pattern id={id} patternUnits="userSpaceOnUse" width="157" height="151" patternTransform="rotate(-7)">
        <path d={paths[0]} stroke="#261a12" strokeWidth={kind === 'rock' ? 1.8 : .85} opacity=".53"/>
        <path d={paths[1]} stroke="#fff9df" strokeWidth="1.25" opacity=".78"/>
      </pattern>
      {kind === 'silk' && <pattern id={id+'warp'} patternUnits="userSpaceOnUse" width="4" height="4">
        <path d="M0 1H4M1 0V4" stroke="#594522" strokeWidth=".46"/>
        <path d="M0 3H4M3 0V4" stroke="#fff9db" strokeWidth=".8"/>
      </pattern>}
    </defs>
    <rect width="1040" height="740" fill={`url(#${id})`} opacity={strength}/>
    {kind === 'silk' && <rect width="1040" height="740" fill={`url(#${id}warp)`} opacity={strength * .62}/>}
  </>;
}
