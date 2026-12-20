import React from 'react';
import {seg, smooth} from '../../core/time';

export interface EpicGazeProps {
  frame: number;
  /** 0 is moonlight, 1 is the reflection of a flame. */
  heat: number;
  open?: number;
  look?: number;
  reflection?: React.ReactNode;
}

/** The iris follows the gaze independently of the eyelids and reflected subject. */
export const EpicGaze: React.FC<EpicGazeProps> = ({frame, heat, open = 1, look = 0, reflection}) => {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const ref = (key: string) => `url(#${id}${key})`;
  const d = `M-498 53 C-361 ${22 - open * 190} -170 ${-39 - open * 186} 37 ${-27 - open * 145}
    Q315 ${-10 - open * 129} 473 -52 C360 ${62 + open * 93} 164 ${76 + open * 146} -40 ${56 + open * 117} Q-300 ${46 + open * 105} -498 53Z`;
  const x = look * 136 - 10;
  const glow = smooth(seg(heat, 0.1, 0.95));
  return (
    <g data-gaze="iris">
      <defs>
        <clipPath id={id + 'lid'}>
          <path d={d} />
        </clipPath>
        <linearGradient id={id + 'white'} x2="0.1" y2="1">
          <stop stopColor="#070f1d" />
          <stop offset=".48" stopColor={heat > 0.4 ? '#d88a5e' : '#668b96'} />
          <stop offset="1" stopColor={heat > 0.4 ? '#ffedca' : '#cfe1db'} />
        </linearGradient>
        {['sea', 'sun'].map((tone, i) => (
          <radialGradient key={tone} id={id + tone} cy=".63" r=".56">
            <stop stopColor="#fff8d3" />
            <stop offset=".44" stopColor={i ? '#fff59d' : '#acfff5'} />
            <stop offset=".59" stopColor={i ? '#fab126' : '#429394'} />
            <stop offset=".8" stopColor={i ? '#a73a11' : '#124057'} />
            <stop offset="1" stopColor="#070f19" />
          </radialGradient>
        ))}
      </defs>
      <path d={d} fill={ref('white')} />
      <g clipPath={ref('lid')}>
        <g transform={`translate(${x} ${6 - 18 * open})`}>
          <circle r="211" fill={ref('sea')} stroke="#0a1019" strokeWidth="16" />
          <circle r="211" fill={ref('sun')} opacity={glow} />
          {Array.from({length: 108}, (_, i) => (
            <path
              key={i}
              d={`M0 ${106 + ((i * 7) % 50)}l${(i % 4) * 3} ${22 + ((i * 13) % 56)} -9 -13Z`}
              transform={`rotate(${i * 3.333})`}
              fill={i % 3 ? '#22191a' : '#ffedbc'}
              opacity={0.12 + (i % 7) * 0.028}
            />
          ))}
          <circle r={104 - 31 * heat} fill="#070e18" stroke="#160f16" strokeWidth="10" />
          <circle r={90 - 30 * heat} fill="none" stroke="#484048" strokeWidth="2" />
          <path d="M-199 38Q-135 189 55 168Q-143 221 -199 38" fill="#ffedab" opacity=".77" />
          <g transform={`translate(${-x * 0.35 + 8} ${12 + 3 * Math.sin(frame * 0.14)})`}>{reflection}</g>
          <path d="M-146 -83Q-113 -114 -58 -109L-37 -82L-102 -39Q-142 -44 -146 -83" fill="#fff9dd" opacity=".93" />
          <circle cx="-50" cy="-27" r="9" fill="#fffae1" />
          <circle cx="98" cy="109" r="13" fill="#fffbde" opacity=".9" />
        </g>
        <path d="M-500 -400H500V-24Q161 -132 -500 58" fill="#060b16" opacity=".41" />
      </g>
      <path
        d={`M-508 63Q-400 ${-22 - open * 232} -64 ${-53 - open * 160} Q305 ${-18 - open * 146} 507 -120L453 -47
      C165 ${-7 - open * 164} -212 ${-81 - open * 220} -508 63`}
        fill="#100f18"
      />
      <path d={`M-392 86Q147 ${96 + open * 254} 473 -52Q180 ${116 + open * 280} -392 86`} fill="#311a1e" />
      <path
        d={`M-314 ${95 + open * 42} Q-119 ${155 + open * 72} 95 ${88 + open * 87}`}
        fill="none"
        stroke="#ffe5bd"
        strokeWidth="6"
        opacity=".63"
      />
    </g>
  );
};
