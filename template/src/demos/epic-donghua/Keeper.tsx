import React from 'react';
import {EpicGaze} from '../../styles/epic-donghua';

export const Lamp: React.FC<{f: number; power: number}> = ({f, power}) => {
  const light = power * (0.97 + 0.03 * Math.cos(f * 0.6));
  return (
    <g>
      <circle r={181 + 6 * Math.sin(f * 0.21)} fill="url(#aura)" opacity={light} />
      <path d="M-30 -53 Q0 -185 30 -53" fill="none" stroke="#331c16" strokeWidth="4" />
      <path d="M-47 -47L0 -77 47 -47 52 29 23 53 -23 53 -52 29Z" fill="#44211c" stroke="#efa94f" strokeWidth="2" />
      <g opacity={light}>
        <path d="M-45 -44L-19 -39 18 -39 45 -44 50 27 19 46 -19 46 -50 27Z" fill="url(#lamp)" />
        <path d={`M-12 24Q-24 6 -4 -7Q-7 -18 ${9 * Math.sin(f * 0.18)} -35Q4 -15 12 -7T9 24Z`} fill="#fffee7" />
        {[-28, -18, -8, 2, 12, 22].map((y) => (
          <path key={y} d={`M-46 ${y}Q0 ${y + 10} 46 ${y}`} stroke="#9f3213" opacity=".36" fill="none" />
        ))}
      </g>
      <path
        d="M-45 -45L-19 -39H19L45 -45 M-18 -40L-21 46M17 -40L21 46M-50 27L-21 46H21L50 27M0 51V73"
        stroke="#3c1a13"
        fill="none"
        strokeWidth="3"
      />
      <path
        d="M-56 -44Q-19 -54 -4 -74L0 -84L5 -74Q23 -51 56 -44Q15 -30 -56 -44"
        fill="#241921"
        stroke="#e4a853"
        strokeWidth="2"
      />
      <path d="M-26 49H26L19 59H-19Z" fill="#472720" stroke="#f2a348" strokeWidth="2" />
      <circle cy="69" r="5" fill="#feb54c" />
      <path
        d={`M-4 75Q-3 96 ${12 + Math.sin(f * 0.13) * 12} 119L${24 + Math.sin(f * 0.13) * 16} 114L4 75Z`}
        fill="#ac2816"
      />
    </g>
  );
};

// Pinned ends, travelling waves. Layers have different drag and a deliberately ragged silhouette.
const Locks: React.FC<{f: number}> = ({f}) => (
  <>
    {Array.from({length: 26}, (_, i) => {
      const t = f * 0.105 + i * 0.81;
      const x = 350 + i * 19;
      const y = -194 + 12 * i + Math.sin(t - 2) * 63;
      const a = -270 + i * 9 + Math.sin(t) * 43;
      const b = -192 + i * 14 + Math.cos(t - 1) * 45;
      const w = 18 + 30 * Math.sin(i * 87) ** 2;
      return (
        <path
          key={i}
          d={`M42 -138C201 ${a} ${x * 0.62} ${b} ${x} ${y}
      C${x * 0.62 - 35} ${b + w} 172 ${a + w * 2} 28 -18Z`}
          fill={['#140f1a', '#21151d', '#09101a', '#34202a'][i % 4]}
          stroke={i % 3 ? '#0e101b' : '#c27643'}
          strokeWidth={i % 3 ? 1.4 : 0.9}
        />
      );
    })}
    {Array.from({length: 15}, (_, i) => (
      <path
        key={i}
        d={`M36 -162Q192 ${-290 + i * 14 + Math.sin(f * 0.1 + i) * 45} 322 ${-144 + i * 13}
    T${490 + i * 16} ${-194 + i * 20 + Math.cos(f * 0.12 - i) * 42}`}
        stroke={i % 2 ? '#15121c' : '#f0b36b'}
        opacity=".84"
        strokeWidth={i % 2 ? 2 : 0.7}
        fill="none"
      />
    ))}
  </>
);

const Face: React.FC<{f: number; blink: number; speak?: boolean}> = ({f, blink}) => (
  <g transform={`rotate(${-3 + 2 * Math.sin(f * 0.042)})`}>
    <path d="M-59 -32L-47 38L70 24L38 -115Z" fill="#8b3b29" />
    <path
      d="M-75 -154Q-90 -121 -83 -91L-102 -65L-91 -60L-87 -40L-72 -8Q-64 7 -45 -1L35 -41L63 -135L13 -190Z"
      fill="url(#skin)"
      stroke="#502124"
      strokeWidth="2"
    />
    <path
      d="M-77 -151L-83 -106L-53 -126L-9 -136L-27 -96L8 -65L-1 -34L-54 0L27 -32L58 -126L21 -171Z"
      fill="#843328"
      opacity=".62"
    />
    <path d="M-83 -97L-102 -65L-92 -62L-90 -68L-82 -71M-84 -42L-70 -32L-80 -36Z" fill="#fff2b5" />
    <path d="M-91 -47L-72 -49L-62 -46L-79 -45L-85 -43Z" fill="#74262a" />
    <path d="M-84 -122Q-69 -113 -33 -126L-27 -121Q-65 -103 -84 -122" fill="#2c141d" />
    <g transform="translate(-60 -98) scale(.047 .057)">
      <EpicGaze frame={f} heat={0.94} open={blink} look={-1} />
    </g>
    <path d="M-80 -93L-91 -100L-74 -105L-29 -108L-55 -104Z" fill="#1a0b14" />
    <path d="M-77 -84L-45 -81L-52 -78Z" fill="#ffc479" opacity=".8" />
    <path d="M-100 -65L-84 -96L-83 -111M-87 -54L-81 -36L-68 -12" stroke="#ffecae" strokeWidth="2.2" fill="none" />
    <path
      d="M-97 -106Q-124 -211 -15 -227Q75 -239 109 -148Q136 -50 32 -8L12 -40L24 -105L-32 -165L-85 -134Z"
      fill="#151321"
      stroke="#ffba60"
      strokeWidth="2"
    />
    <ellipse cx="67" cy="-210" rx="55" ry="48" fill="#14131d" stroke="#de8742" strokeWidth="2" />
    {Array.from({length: 7}, (_, i) => (
      <path
        key={i}
        d={`M22 -209Q${55 + i * 12} ${-282 + i * 2} 112 -196Q${59 + i * 6} ${-248 - i * 2} 22 -209`}
        fill="#4d2d2a"
      />
    ))}
    <path d="M-110 -78Q-108 -187 -27 -200Q33 -219 93 -166Q28 -194 -21 -178Q-66 -147 -110 -78Z" fill="#392331" />
    <path
      d={`M-27 -202Q-45 -138 -118 ${-107 + 7 * Math.sin(f * 0.1)}Q-78 -122 -22 -166Q-8 -112 ${14 + 14 * Math.sin(f * 0.082)} 10Q-3 -106 12 -122L39 -86L65 -142Z`}
      fill="#12111c"
    />
    <path
      d="M-110 -124Q-65 -221 27 -205Q-61 -210 -110 -124M-88 -131Q-36 -185 7 -185Q-49 -178 -88 -131Z"
      fill="#f2a04b"
    />
    <path
      d={`M-29 -192Q-53 -125 ${-121 - 23 * Math.sin(f * 0.07)} -75M-15 -178Q-23 -92 ${36 + 23 * Math.cos(f * 0.09)} 29`}
      stroke="#211522"
      strokeWidth="2"
      fill="none"
    />
    <path d="M15 -97 Q44 -121 43 -88Q41 -61 17 -60L11 -77" fill="#bc6142" stroke="#663529" strokeWidth="2" />
    <g transform={`translate(25 -63) rotate(${-9 + 7 * Math.sin(f * 0.09)})`}>
      <circle r="5" fill="#ffca69" />
      <path d="M0 0V27L-5 34L0 47L5 34L0 27" fill="#8ce4c3" stroke="#ffe89a" strokeWidth="1.5" />
    </g>
    <path d="M-8 -196Q29 -161 118 -173L133 -188L91 -181L17 -184Z" fill="#b93823" stroke="#ffb859" strokeWidth="2" />
    <g transform="translate(64 -180) rotate(16)">
      <path d="M-95 5H132" stroke="#fccc72" strokeWidth="3" />
      {[-30, 0, 30, 60, 90].map((r) => (
        <path
          key={r}
          transform={`rotate(${r})`}
          d="M0 0Q-30 -19 2 -53Q23 -22 0 0"
          fill="#df8e32"
          stroke="#fff2ac"
          strokeWidth="1.8"
        />
      ))}
      <circle r="10" fill="#bf321b" stroke="#fff1ac" strokeWidth="3" />
    </g>
  </g>
);

export const Keeper: React.FC<{f: number; lift: number; lampLift?: number; blink?: number}> = ({f, lift, lampLift = lift, blink = 1}) => {
  const breath = 4 * Math.sin(f * 0.078);
  const drift = Math.sin(f * 0.089);
  const angle = lift * 55 - 29;
  const sx = -67 - 258 * Math.cos((angle * Math.PI) / 180);
  const sy = 82 - 258 * Math.sin((angle * Math.PI) / 180);
  return (
    <g transform={`translate(0 ${breath})`}>
      <Locks f={f} />
      <path
        d={`M57 41Q239 46 254 246Q325 484 ${575 + 34 * drift} 389L856 1072L-347 1126Q-58 306 -117 126L-74 47Z`}
        fill="url(#robe)"
        stroke="#ee9b48"
        strokeWidth="4"
      />
      <path d="M-64 19L18 198L95 16L147 55L0 263L-91 57Z" fill="#ffe7b9" />
      <path d="M-72 61L62 222L40 260L-95 77M79 50L-76 239L-51 255L106 56" fill="#81362b" />
      <path d="M83 32Q187 58 184 144L326 433L94 364L44 173Z" fill="#111926" stroke="#bb6c39" strokeWidth="5" />
      <path d="M132 120Q181 336 372 433Q225 390 150 333M-93 281L-232 758L-91 510L-40 300" fill="#273445" />
      <path
        d="M-66 278Q20 447 -213 832L-55 805L24 422L48 677L155 883L99 411Q205 559 499 559L212 443L104 283Z"
        fill="#1d2c39"
      />
      <path
        d="M-49 278Q1 384 -154 729M-23 284Q82 478 620 502M15 282Q162 403 274 434"
        fill="none"
        stroke="#765442"
        strokeWidth="3"
      />
      <g transform="translate(97 184) rotate(-20)">
        {[-70, -35, 0, 35, 70].map((r) => (
          <path
            key={r}
            transform={`rotate(${r})`}
            d="M0 0Q-23 -19 -2 -55Q17 -13 0 0"
            stroke="#e4af60"
            strokeWidth="2.3"
            fill="#83442b"
          />
        ))}
        <circle r="7" fill="#ffbc62" />
        <path d="M-3 7L-8 40L-3 59L3 40Z" fill="#bb4325" stroke="#ebc079" strokeWidth="1" />
      </g>
      <path d="M-91 237L110 245L111 280L-94 283Z" fill="#9b291b" stroke="#e59548" strokeWidth="4" />
      <path d="M-66 267L-40 236L-9 264L-42 292Z" fill="#25626a" stroke="#ffd289" strokeWidth="6" />
      <Face f={f} blink={blink} />
      <path d="M-44 71Q-20 113 -36 148M-45 74Q-10 103 4 120" fill="none" stroke="#db9d55" strokeWidth="3" />
      {[-1, 1].map((s, i) => (
        <path
          key={i}
          d={`M-46 28C185 ${-105 + s * 29} 311 ${182 + drift * 64} 499 ${32 + s * 49}
      Q646 ${-116 + drift * 86} 879 ${-4 + s * 126}Q664 ${-32 + drift * 80} 526 ${100 + s * 56}
      C385 ${232 + drift * 90} 186 23 17 83L-79 36Z`}
          fill={i ? '#b12b20' : '#721626'}
          stroke="#ffc66e"
          strokeWidth="2"
        />
      ))}
      <path d="M-87 -5Q-32 37 101 -14L142 28Q2 57 -25 117L-100 47Z" fill="#b62a18" stroke="#ff9748" strokeWidth="3" />
      <path d="M-101 33Q-44 71 119 2Q30 70 -27 87Z" fill="#651323" />
      <path
        d={`M-61 54Q-190 ${sy + 111} ${sx + 48} ${sy - 17}L${sx + 4} ${sy + 15}Q${sx + 45} ${sy + 213} ${sx + 148} ${sy + 301 + drift * 35}Q-82 470 -21 166Z`}
        fill="url(#robe)"
        stroke="#f6b664"
        strokeWidth="4"
      />
      <path
        d={`M${sx + 26} ${sy + 13}Q${sx + 57} ${sy + 207} ${sx + 173} ${sy + 278}L${sx + 135} ${sy + 185}L${sx + 70} ${sy + 10}Z`}
        fill="#853220"
        stroke="#f7c976"
        strokeWidth="4"
      />
      <g transform={`translate(${sx} ${sy})`}>
        <g transform={`rotate(${-6 + 8 * Math.sin(f * 0.114) + 18 * Math.sin(Math.PI * lampLift)}) translate(0 117)`}>
          <Lamp f={f} power={0.45 + 0.55 * lampLift} />
        </g>
        <ellipse
          cx="0"
          cy="111"
          rx="318"
          ry="321"
          fill="url(#aura)"
          opacity={0.17 + lift * 0.19}
          style={{mixBlendMode: 'screen'}}
        />
        <path d="M48 -17L18 -21L1 -31L-18 -16L-13 8L3 12L19 0L52 13Z" fill="#df8f5d" stroke="#612127" strokeWidth="2" />
        <path d="M-18 -11L-2 0M-14 -20L3 -9M-4 -26L10 -15" fill="none" stroke="#8c442c" strokeWidth="2" />
      </g>
    </g>
  );
};
