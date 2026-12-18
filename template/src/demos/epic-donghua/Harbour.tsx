import React from 'react';
import {FONT_SERIF, seg, smooth, useFilm, type TextBlock} from '../../core';
import {EpicGaze, type EpicCut, type EpicMoment} from '../../styles/epic-donghua';
import {Keeper, Lamp} from './Keeper';
import {AirLights, Pigments, Procession, Sea, Sky, Town} from './Coast';

export function titleBlock(width: number, safeBottom: number, cut: EpicCut, title: string): TextBlock {
  const fontSize = width === 1080 ? 116 : 142;
  const x = width === 1080 ? 877 : 1570;
  const y = Math.floor(safeBottom * (width === 1080 ? 0.058 : 0.15));
  return {
    id: 'epic-title',
    text: title,
    fromFrame: cut.from + 6,
    writeEndFrame: cut.from + 24,
    toFrame: cut.to,
    fontSize,
    box: [x - 100, y, x + 105, y + fontSize * 3 + 98],
  };
}

const Inscription: React.FC<{m: EpicMoment}> = ({m}) => {
  const {width, safeBottom, script} = useFilm();
  const {
    fontSize,
    box: [x, y],
    fromFrame,
  } = titleBlock(width, safeBottom, m, script.title);
  const sc = width / 1920;
  const portrait = width === 1080;
  return (
    <g
      transform={
        portrait ? `translate(${656.25 + x * 0.5625} ${y * 0.5625}) scale(.5625)` : `translate(${x} ${y}) scale(${sc})`
      }
    >
      {Array.from(script.title).map((ch, i) => {
        const k = smooth(seg(m.frame, fromFrame + i * 5, fromFrame + i * 5 + 8));
        return (
          <foreignObject key={i} x={-10} y={i * fontSize - 32 * (1 - k)} width={210} height={fontSize + 22} opacity={k}>
            <div
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 900,
                fontSize,
                lineHeight: 1.12,
                textAlign: 'center',
                color: portrait ? '#201625' : '#fff2be',
                textShadow: portrait ? '0 0 10px #ffedba' : '0 4px 9px #341824, 0 1px 4px #341824',
                transform: `rotate(${i === 1 ? 5 : -5}deg)`,
              }}
            >
              {ch}
            </div>
          </foreignObject>
        );
      })}
      <g transform={`translate(97 ${fontSize * 3 + 50})`} opacity={seg(m.frame, fromFrame + 12, fromFrame + 18)}>
        <rect x="-23" y="-23" width="46" height="46" fill="#ab2118" stroke="#ffd18b" strokeWidth="2" />
        <path d="M-17 9L-10 -11L-1 -2L7 -14L17 9L1 2Z M-17 15Q0 9 18 15" stroke="#ffe2ac" strokeWidth="3" fill="none" />
      </g>
    </g>
  );
};

const EyeCut: React.FC<{m: EpicMoment; warm: boolean; portrait: boolean}> = ({m, warm, portrait}) => {
  const {frame: f, progress: p} = m;
  const shut = warm ? 1 - smooth(seg(p, 0.1, 0.32)) + smooth(seg(p, 0.37, 0.53)) : 1 - smooth(seg(p, 0.79, 1));
  const k = (portrait ? 0.63 : 1.19) + p * 0.16;
  return (
    <>
      <rect width="1920" height="1080" fill={warm ? 'url(#skin)' : 'url(#ice)'} />
      <path d="M0 0H1920V152L1170 298L630 220L0 614Z" fill={warm ? '#762d23' : '#193045'} />
      <g transform={`translate(960 529) scale(${k}) rotate(${warm ? -7 : 9})`}>
        <path
          d={
            warm
              ? 'M-592 -339Q-389 -206 289 -367L495 -319Q219 -302 -187 -206Q-440 -159 -592 -339'
              : 'M-514 -253Q-255 -413 446 -212L260 -297Q-338 -481 -514 -253'
          }
          fill="#0d1221"
        />
        <path
          d="M-615 7Q-452 -246 144 -204Q-393 -219 -615 7M-385 166Q4 347 339 138Q12 304 -385 166"
          fill={warm ? '#833825' : '#193443'}
        />
        <EpicGaze
          frame={f}
          heat={warm ? m.heat : 0}
          open={shut}
          look={warm ? -0.64 + 0.38 * p : 0.6 - 1.06 * smooth(seg(p, 0.29, 0.53))}
          reflection={
            warm ? (
              <g transform={`scale(${0.27 + 0.42 * p})`}>
                <Lamp f={f} power={1} />
              </g>
            ) : (
              <path d="M-68 39L-44 53H51L75 31L4 40V-62L-14 -50L-50 21L-4 14V39Z" fill="#afffff" opacity=".8" />
            )
          }
        />
        {!warm && (
          <g transform={`translate(267 ${136 + 245 * p * p})`}>
            <path d="M-4 -55Q-12 0 -23 19Q-33 53 -8 66Q46 75 10 1Z" fill="#b8faf7" opacity=".57" />
            <path d="M-15 26Q-23 46 -9 54" stroke="white" strokeWidth="5" fill="none" />
          </g>
        )}
      </g>
      {Array.from({length: 11}, (_, i) => {
        const x = i < 6 ? i * 97 : 1390 + (i - 6) * 145;
        const y = 626 + 333 * Math.cos(i * 14);
        return (
          <path
            key={i}
            d={`M${x + 185} -70Q${x + 90} 360 ${x - 113 + 74 * Math.sin(f * 0.067 + i)} ${y}
        Q${x - 38} 392 ${x - 46} -70Z`}
            fill={i % 3 ? '#0a121f' : '#141b2c'}
          />
        );
      })}
      {warm && <circle cx="152" cy="889" r="760" fill="url(#aura)" opacity={p * 0.84} />}
    </>
  );
};

export const Harbour: React.FC<{m: EpicMoment; portrait: boolean; shot: number}> = ({m, portrait, shot}) => {
  const {frame: f, progress: p, heat} = m;
  const last = shot === 8;
  const raised = last ? 1 : smooth(seg(p, 0, 0.63));
  const size = last ? (portrait ? 0.76 : 1.14) - 0.12 * p : (portrait ? 0.82 : 1.47) + 0.12 * p;
  return (
    <>
      <Pigments />
      {(shot === 0 || shot === 7) && (
        <>
          <Sky f={f} heat={heat} sun={shot === 0 ? 155 : 312} cy={shot === 0 ? 314 : 402} />
          {shot === 7 && (
            <>
              <Town f={f} p={1} />
              <AirLights f={f} amount={0.66 + p * 0.34} />
            </>
          )}
          <Sea f={f} p={p} lit={shot === 7} />
        </>
      )}
      {(shot === 1 || shot === 4) && <EyeCut m={m} warm={shot === 4} portrait={portrait} />}
      {shot === 2 && (
        <>
          <Sky f={f} heat={0} sun={231} cy={541} />
          <path d="M947 70V320M969 70V320" stroke="#1c141b" strokeWidth="9" />
          <g transform={`translate(960 530) rotate(${7 * Math.sin(f * 0.17)}) scale(${3.3 + 1.92 * p})`}>
            <Lamp f={f} power={0.06 + 0.86 * (1 - p) ** 2} />
          </g>
        </>
      )}
      {shot === 3 && (
        <>
          <Sky f={f} heat={heat} sun={470} cy={492} />
          <g
            transform={`translate(${1100 + p * 51} ${portrait ? 740 : 835}) scale(${(portrait ? 2.61 : 3.18) + p * 0.23})`}
          >
            <Keeper f={f} lift={0.15} blink={smooth(seg(p, 0, 0.39))} />
          </g>
        </>
      )}
      {shot === 6 && (
        <>
          <Sky f={f} heat={heat * 0.61} sun={188} cy={315} />
          <g transform={`translate(${38 - 70 * p} ${20 * p})`}>
            <Town f={f} p={p} />
          </g>
          <AirLights f={f} amount={p * 0.96} />
          <g transform={`translate(${-110 + 108 * p} 0)`}>
            <Procession f={f} p={p} />
          </g>
        </>
      )}
      {(shot === 5 || last) && (
        <>
          <Sky f={f} heat={heat} sun={last ? 392 + 18 * p : 327 + 83 * raised} cy={last ? 448 : 497} />
          {last && <Town f={f} p={1} />}
          <AirLights f={f} amount={last ? 1 : p} />
          <g transform={`translate(${portrait ? 1050 : 1080} ${last ? 454 : 513}) scale(${size})`}>
            <Keeper f={f} lift={raised} />
          </g>
          <ellipse
            cx={portrait ? 823 : 612}
            cy={last ? 542 : 612}
            rx="450"
            ry="390"
            fill="url(#aura)"
            opacity={0.26 * raised}
            style={{mixBlendMode: 'screen'}}
          />
          {last && <Inscription m={m} />}
        </>
      )}
    </>
  );
};
