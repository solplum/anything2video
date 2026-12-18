import React from 'react';
import {mulberry32, seg, smooth} from '../../core';
import {Lamp} from './Keeper';

const noise = (() => {
  const r = mulberry32(43752);
  return Array.from({length: 280}, () => ({x: r(), y: r(), z: r(), a: r() * 6.28}));
})();

export const Pigments = () => (
  <defs>
    {[
      ['night', '#040e19', '#143843', '#73a6a2', '#98beb1'],
      ['dawn', '#081c2b', '#4d3842', '#f47838', '#fada8c'],
      ['ocean', '#345960', '#143241', '#0a2331', '#020e1a'],
      ['moon', '#fffbe1', '#fff0bd', '#feb66a', '#d65020'],
      ['skin', '#ffe1a1', '#ed975b', '#b0492d', '#411c28'],
      ['robe', '#374554', '#15212c', '#141527', '#070c18'],
      ['lamp', '#fffcd0', '#ffd364', '#fa6920', '#911815'],
      ['ice', '#9fd3ce', '#477082', '#223848', '#0a1628'],
    ].map(([id, a, b, c, d]) => (
      <linearGradient id={id} key={id} x1="0" y1="0" x2={id === 'skin' ? '1' : '.1'} y2={id === 'skin' ? '.32' : '1'}>
        <stop stopColor={a} />
        <stop offset=".42" stopColor={b} />
        <stop offset=".82" stopColor={c} />
        <stop offset="1" stopColor={d} />
      </linearGradient>
    ))}
    {[
      ['aura', '#fffed0', '#ff9d26', '#fb4210'],
      ['fog', '#f2fff5', '#adebde', '#85cfda'],
    ].map(([id, a, b, c]) => (
      <radialGradient key={id} id={id}>
        <stop stopColor={a} />
        <stop offset=".27" stopColor={b} stopOpacity=".63" />
        <stop offset="1" stopColor={c} stopOpacity="0" />
      </radialGradient>
    ))}
  </defs>
);

const Hills: React.FC<{n: number}> = ({n}) => {
  const ridge = noise
    .slice(n * 50, n * 50 + 50)
    .map(({x, y}, i) => {
      const y0 =
        674 +
        n * 68 -
        (Math.cos(i * 0.39 + n * 2.5) + 1) * 67 -
        56 * y -
        43 * Math.cos(i * 0.61 + n) -
        (183 * Math.abs(i - 25)) / 25;
      return `L${i * 49 - 200} ${y0 + 25}l${14 + 25 * x} -${26 * y}l5 -${14 * x}l11 7`;
    })
    .join('');
  return <path d={`M-240 1150${ridge}V1150Z`} fill={['#345060', '#1b3542', '#0a202e'][n]} opacity={0.51 + 0.18 * n} />;
};

export const Sky: React.FC<{f: number; heat: number; sun?: number; cy?: number}> = ({f, heat, sun = 253, cy = 385}) => (
  <>
    <rect width="1920" height="1080" fill="url(#night)" />
    <rect width="1920" height="1080" fill="url(#dawn)" opacity={heat} />
    <g transform={`translate(960 ${cy})`}>
      <circle r={sun * 2.7} fill="url(#fog)" opacity={0.52 - heat * 0.34} />
      <circle r={sun * 2.33} fill="url(#aura)" opacity={heat} />
      <circle r={sun} fill="#bee1d8" opacity=".85" />
      <circle r={sun} fill="url(#moon)" opacity={heat} />
      {heat > 0.24 &&
        [1.025, 1.043, 1.16].map((r, i) => (
          <circle
            key={i}
            r={sun * r}
            stroke="#ffe4a3"
            strokeWidth={i === 1 ? 3 : 1.5}
            opacity={heat * 0.79}
            fill="none"
          />
        ))}
      {heat > 0.24 && (
        <g transform={`rotate(${f * 0.046})`} opacity=".47">
          {noise.slice(0, 68).map(({y}, i) => (
            <path
              key={i}
              transform={`rotate(${(i * 360) / 68})`}
              d={`M0 -${sun * 1.042}l-3 -${6 + y * 31} 6 0Z`}
              fill="#fff0b5"
            />
          ))}
        </g>
      )}
    </g>
    {noise.slice(0, 43).map(({x, y, z, a}, i) => {
      const u = ((x * 3400 + f * (0.57 + z) + 3400) % 3400) - 750;
      const v = 19 + y * 555;
      return (
        <path
          key={i}
          transform={`translate(${u} ${v}) skewX(-32) scale(${0.46 + z * 1.2} ${0.3 + z})`}
          d={`M-390 28Q-193 4 -121 6Q-49 -21 34 -9L142 -34L62 -7L${425 + 62 * Math.sin(f * 0.026 + a)} -46Q326 -13 14 11L121 6L-171 22L-126 14Z`}
          fill={i % 4 ? '#061624' : heat > 0.43 ? '#ffdb92' : '#e4fff5'}
          opacity={0.09 + z * 0.25}
        />
      );
    })}
    {[0, 1, 2].map((n) => (
      <Hills key={n} n={n} />
    ))}
  </>
);

const Roof: React.FC<{f: number; light: number}> = ({f, light}) => (
  <>
    <path d="M-64 8H64V412H-64Z" fill="#101725" />
    <path d="M-85 72H85L60 84H-60ZM-54 94V275H-45V94ZM42 94V275H52V94Z" fill="#060f1b" />
    <path d="M-44 14H43V68H-44Z" fill="#a54220" opacity={light} />
    {[-39, -25, -11, 3, 17, 31].map((x, i) => (
      <rect
        key={x}
        x={x}
        y="20"
        width="9"
        height="41"
        fill="#ffe193"
        opacity={light * (0.76 + 0.19 * Math.sin(f * 0.12 + i))}
      />
    ))}
    <path
      d="M-109 -30Q-85 0 -37 -35L-4 -63L33 -37Q94 0 109 -31L93 -3Q0 35 -97 -3Z"
      fill="#081120"
      stroke={light > 0.3 ? '#d39251' : '#44606a'}
      strokeWidth="3"
    />
    {[-46, -34, -23, -12, 0, 12, 23, 34, 46].map((x) => (
      <path key={x} d={`M${x * 0.63} -33L${x * 1.67} 2`} stroke="#45515a" opacity=".47" strokeWidth="2" />
    ))}
    <path d="M0 -88V-55M-97 -9V76M97 -9V76" stroke="#040e17" strokeWidth="5" fill="none" />
    <ellipse cy="48" rx="140" ry="110" opacity={light * 0.5} fill="url(#aura)" />
  </>
);

export const Town: React.FC<{f: number; p: number}> = ({f, p}) => (
  <>
    {noise.slice(0, 39).map(({y, z}, i) => {
      const x = (i % 13) * 175 - 100 + Math.sin(i * 3.7) * 48;
      const row = Math.floor(i / 13);
      const light = smooth(seg(p, (1 - z) * 0.67, (1 - z) * 0.67 + 0.2));
      return (
        <g
          key={i}
          transform={`translate(${x + 32 * y} ${447 + y * 136 + row * 110}) scale(${0.55 + 0.32 * row + 0.23 * z})`}
        >
          {(i % 6 === 0 || i === 10) && (
            <>
              <g transform="translate(0 -94) scale(.8)">
                <Roof f={f} light={light} />
              </g>
              <g transform="translate(0 -162) scale(.57)">
                <Roof f={f} light={light} />
              </g>
            </>
          )}
          <Roof f={f} light={light} />
        </g>
      );
    })}
  </>
);

export const Procession: React.FC<{f: number; p: number}> = ({f, p}) => (
  <>
    {noise.slice(0, 16).map(({x, y, z}, i) => {
      const u = 60 + (i % 8) * 247 + (i < 8 ? 75 : 0) + Math.sin(i * 3.72) * 39;
      const lift = smooth(seg(p, (0.42 * u) / 1920 + 0.25 * x, (0.42 * u) / 1920 + 0.25 * x + 0.27));
      const h = 23 + lift * (104 + 119 * z);
      return (
        <g
          key={i}
          transform={`translate(${u} ${645 + 131 * y + (i >= 8 ? 124 : 0) + 4 * Math.cos(f * 0.13 + i)}) scale(${(i % 5 === 1 || i % 4 === 0 ? -1 : 1) * (0.82 + 0.26 * x + (i >= 8 ? 0.35 : 0))} ${0.7 + 0.4 * z + (i >= 8 ? 0.39 : 0)}) rotate(${-6 + 12 * x})`}
        >
          <path
            d={`M-28 44Q-77 37 -86 131L-129 360H112L70 133L128 ${80 - h}L104 ${-h}L42 53Z`}
            fill={['#142334', '#0b0c17', '#3b2028', '#1c1b26'][i % 4]}
            stroke="#ed9647"
            strokeWidth="3"
          />
          <path d={`M41 60L108 ${-h}L122 ${-h + 17}L73 87Z`} fill="#642227" />
          <ellipse rx="40" ry="52" fill="#10101a" stroke="#e39857" strokeWidth="2" />
          {i % 3 ? (
            <circle cx="5" cy="-48" r={i % 2 ? 12 : 21} fill="#0a0b15" />
          ) : (
            <path d="M-76 -20L0 -65L73 -17L20 -27Z" fill="#28191f" stroke="#f9ae5e" strokeWidth="3" />
          )}
          <path d="M-51 57L-4 84L30 48L-4 101Z" fill={i % 2 ? '#a64428' : '#36505b'} />
          <g transform={`translate(109 ${49 - h}) scale(.52) rotate(${drift(f, i)})`}>
            <Lamp f={f} power={lift} />
          </g>
        </g>
      );
    })}
  </>
);
const drift = (f: number, i: number) => 9 * Math.sin(f * 0.1 + i);

export const AirLights: React.FC<{f: number; amount: number}> = ({f, amount}) => (
  <>
    {noise.slice(0, 125).map(({x, y, z, a}, i) => {
      const v = 959 - ((1030 * y + f * (0.55 + z * z * 3.3)) % 1150);
      const u = x * 2050 - 70 + 36 * Math.sin(f * 0.031 + a);
      const scale = 0.08 + 0.66 * z ** 5;
      return (
        <g
          key={i}
          transform={`translate(${u} ${v}) rotate(${drift(f, i)}) scale(${scale})`}
          opacity={seg(amount, x * 0.72, x * 0.72 + 0.22)}
        >
          <circle r="148" fill="url(#aura)" opacity=".8" />
          <path d="M-28 -22Q0 -41 28 -22L18 34H-18Z" fill="url(#lamp)" stroke="#fff0bd" strokeWidth="2" />
          <ellipse cy="31" rx="17" ry="5" fill="#fff4ac" />
        </g>
      );
    })}
  </>
);

const Vessel: React.FC<{f: number; lit: boolean}> = ({f, lit}) => (
  <g transform={`rotate(${Math.sin(f * 0.121) * (lit ? 3 : 9)})`}>
    <path
      d="M-218 -72Q-147 -14 134 -52L232 -95L169 -9Q78 29 -157 13Z"
      fill="#070f1b"
      stroke="#eab375"
      strokeWidth="4"
    />
    <path d="M-198 -50L-166 -25L155 -41L195 -63L125 -40Z" fill="#8d5339" />
    <path
      d="M-68 -29V-319M61 -36V-409M-192 -44L61 -392L204 -77M-71 -297L-202 -81"
      fill="none"
      stroke="#09111d"
      strokeWidth="5"
    />
    {[0, 1].map((i) => (
      <g key={i} transform={i ? 'translate(61 -380)' : 'translate(-67 -293) scale(.67)'}>
        <path
          d={`M-56 30L32 0Q${161 + Math.sin(f * 0.14) * 18} 116 84 266L-72 293Q-39 118 -56 30Z`}
          fill={lit ? '#ae4724' : '#1b3442'}
          stroke={lit ? '#fcad59' : '#92b5ad'}
          strokeWidth="3"
        />
        {[0, 1, 2, 3, 4, 5].map((j) => (
          <path
            key={j}
            d={`M-62 ${56 + j * 43}L${54 + 46 * Math.sin(j * 0.53)} ${31 + j * 43}L-59 ${65 + j * 43}Z`}
            fill="#151a24"
            opacity=".8"
          />
        ))}
        <path d="M-2 -4L-3 279" stroke="#080e1b" strokeWidth="6" />
      </g>
    ))}
    {lit && (
      <g transform="translate(-131 -96) scale(.45)">
        <Lamp f={f} power={1} />
      </g>
    )}
  </g>
);

export const Sea: React.FC<{f: number; p: number; lit: boolean}> = ({f, p, lit}) => {
  const swell = lit ? 14 : 44;
  const x = 960 + (p - 0.5) * (lit ? 212 : 118);
  const y = 739 + swell * Math.sin(f * 0.112);
  return (
    <>
      <rect y="625" width="1920" height="455" fill="url(#ocean)" />
      {noise.map(({x: xx, y: yy, z, a}, i) => {
        const v = 625 + yy * 455;
        const u = xx * 2200 - 140 + 62 * Math.sin(f * 0.067 + a);
        const reflection = Math.abs(u - 960) < 112 + yy * 285;
        return (
          <path
            key={i}
            d={`M${u} ${v}l${z * (42 + 185 * yy)} ${-6 + 9 * Math.sin(f * 0.13 + a)}l${-z * 60} 9Z`}
            fill={reflection && lit ? '#ffbe64' : reflection ? '#d2edcd' : '#91bfcb'}
            opacity={0.08 + 0.43 * z}
          />
        );
      })}
      <g transform={`translate(${x} ${y}) scale(${(lit ? 0.68 : 0.58) + p * 0.31})`}>
        <Vessel f={f} lit={lit} />
      </g>
      {[0, 1, 2].map((row) => {
        const ridge = Array.from({length: 106}, (_, j) => {
          const x = j * 20 - 72;
          const t = f * (row % 2 ? -0.088 : 0.069) + row * 4;
          const y =
            795 +
            row * 108 +
            (lit ? 0.48 : 1) *
              (Math.sin(j * 0.16 + t) * 46 + Math.sin(j * 0.049 - t * 0.66) * 34 + Math.sin(j * 0.39 + t) * 12);
          return [x, y];
        });
        const edge = ridge.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
        return (
          <g key={row}>
            <path d={edge + 'V1300H-100Z'} fill={['#123745', '#082535', '#041522'][row]} />
            <path
              d={edge}
              fill="none"
              stroke={lit ? '#ffc271' : '#8bc9ca'}
              strokeWidth={3 - row * 0.68}
              opacity=".81"
            />
            {ridge.slice(1, -1).map(([x, y], j) => {
              const {a, z} = noise[j + row * 50];
              const r = Math.sin(a + f * 0.12);
              return (
                <g key={j} transform={`translate(${x} ${y})`}>
                  {j % 4 === 1 && (
                    <path
                      d={`M-34 ${62 + z * 24}q44 ${-15 + 10 * r} 121 ${-18 + r * 15}l-45 7Z`}
                      fill={lit ? '#ffb14f' : '#6fbabc'}
                      opacity={0.13 + z * 0.3}
                    />
                  )}
                  {ridge[j + 2][1] > y && (
                    <path
                      d={`M-22 0q32 ${-13 - 10 * r} 65 ${12 + r * 5}l-16 -3 6 6Z`}
                      fill={lit ? '#ffe8aa' : '#b9e5e4'}
                      opacity={0.56 + 0.28 * r}
                    />
                  )}
                  <ellipse
                    cy={-2 - (0.5 + 0.5 * r) * z * 42}
                    cx={13 * r}
                    rx={1.5 + z * 4}
                    ry="2"
                    opacity={0.39 + 0.29 * r}
                    fill="#e4fff8"
                  />
                </g>
              );
            })}
          </g>
        );
      })}
    </>
  );
};
