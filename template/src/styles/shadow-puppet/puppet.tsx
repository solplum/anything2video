import React from 'react';
import {fbm1, useFilm} from '../../core';
import {LACQUER_GRADIENT_STOPS, SHADOW_COLORS, type LacquerTone} from './palette';
import {usePuppetLight} from './stage';

export interface PuppetPose {
  head?: number;
  leftArm?: number;
  leftElbow?: number;
  leftWrist?: number;
  rightArm?: number;
  rightElbow?: number;
  rightWrist?: number;
  leftLeg?: number;
  leftKnee?: number;
  rightLeg?: number;
  rightKnee?: number;
}

type Point = readonly [number, number];

function downFrom([x, y]: Point, length: number, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return [x - length * Math.sin(radians), y + length * Math.cos(radians)];
}

const BrassRivet: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 4.2}) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={SHADOW_COLORS.brass} stroke={SHADOW_COLORS.ink} strokeWidth={1.6} />
    <circle cx={x - r * 0.25} cy={y - r * 0.25} r={r * 0.32} fill={SHADOW_COLORS.brassHighlight} stroke="none" />
  </g>
);

function Leg({
  x,
  hip,
  knee,
  footFacing,
  fillUrl,
}: {
  x: number;
  hip: number;
  knee: number;
  footFacing: number;
  fillUrl: string;
}) {
  return (
    <g transform={`translate(${x} 116) rotate(${hip})`}>
      {/* Armored thigh guard with diamond & petal openwork */}
      <path
        d="M-16-6 Q0-14 17-7 L13 74 Q0 84 -13 74 Z M-5 21 L0 14 L5 21 L0 29 Z M-4 46 L0 39 L4 46 L0 54 Z"
        fill={fillUrl}
        fillOpacity={0.88}
        fillRule="evenodd"
      />
      <path d="M-11 61 H11" fill="none" stroke={SHADOW_COLORS.brass} strokeWidth={2.2} />
      <g transform={`translate(0 71) rotate(${knee})`}>
        {/* Greave & carved opera war boot ("厚底战靴") */}
        <path
          d="M-13-8 Q0-15 13-7 L10 56 H-10 Z M-4 19 L1 13 L5 27 L0 34 Z"
          fill={SHADOW_COLORS.ink}
          fillOpacity={0.94}
          fillRule="evenodd"
        />
        <path
          d="M-11 49 H11 L15 54 Q29 51 39 45 Q44 43 42 54 Q36 63 22 66 H-14 L-12 58 Z"
          fill={SHADOW_COLORS.ink}
          transform={`scale(${footFacing} 1)`}
        />
        {/* Boot sole gold trim */}
        <path
          d="M-12 62 H21 Q33 60 39 52"
          fill="none"
          stroke={SHADOW_COLORS.brassHighlight}
          strokeWidth={2}
          transform={`scale(${footFacing} 1)`}
        />
        <path d="M-9 41 H9" fill="none" stroke={SHADOW_COLORS.brass} strokeWidth={2.5} />
        <BrassRivet x={0} y={0} />
      </g>
    </g>
  );
}

function Arm({
  x,
  angle,
  elbow,
  wrist,
  sleeveDrag = 0,
  fillUrl,
  sleeveFill,
}: {
  x: number;
  angle: number;
  elbow: number;
  wrist: number;
  sleeveDrag?: number;
  fillUrl: string;
  sleeveFill: string;
}) {
  return (
    <g transform={`translate(${x} 8) rotate(${angle})`}>
      {/* Upper arm & pauldron trim with twin carved cutouts */}
      <path
        d="M-13-10 Q4-18 18-8 L13 60 Q0 72 -13 60 Z M-6 15 L0 9 L7 15 L0 24 Z M-6 36 L1 30 L7 37 L1 46 Z"
        fill={fillUrl}
        fillOpacity={0.86}
        fillRule="evenodd"
      />
      <path d="M-10 49 H10" fill="none" stroke={SHADOW_COLORS.brassHighlight} strokeWidth={2} />
      <g transform={`translate(0 55) rotate(${elbow})`}>
        {/* Flowing carved leather water-sleeve ("水袖") with layered translucency */}
        <path
          d={`M-10 8 Q${-20 - sleeveDrag * 0.55} 34 ${-30 - sleeveDrag * 1.05} 68 L${-7 - sleeveDrag * 0.6} 64 Q-4 37 4 12 Z`}
          fill={sleeveFill}
          fillOpacity={0.56}
          stroke={SHADOW_COLORS.ink}
          strokeWidth={1.6}
        />
        <path
          d={`M-7 16 Q${-14 - sleeveDrag * 0.35} 36 ${-20 - sleeveDrag * 0.72} 59`}
          fill="none"
          stroke={SHADOW_COLORS.brassHighlight}
          strokeWidth={1.2}
          opacity={0.75}
        />
        {/* Forearm bracer */}
        <path
          d="M-10-7 Q0-12 10-7 L9 44 L5 55 H-6 L-10 44 Z M-4 14 L1 10 L5 19 L0 25 Z M-3 31 L1 27 L4 34 L0 39 Z"
          fill={fillUrl}
          fillOpacity={0.88}
          fillRule="evenodd"
        />
        {/* Sculpted puppet hand with expressive fingers */}
        <path
          d="M-5-14 L-6-4 L-9 2 L-4 9 L1 12 L7 8 L13 -1 L11 -6 L6 -2 L5 -14 Z"
          fill="#ebaf52"
          fillOpacity={0.92}
          transform={`translate(0 59) rotate(${wrist + sleeveDrag * 0.35})`}
        />
        <BrassRivet x={0} y={0} />
        <BrassRivet x={0} y={59} r={3.6} />
      </g>
      <BrassRivet x={0} y={0} />
    </g>
  );
}

function Head({
  angle,
  plumeWhip,
  crimsonFill,
  goldFill,
}: {
  angle: number;
  plumeWhip: number;
  crimsonFill: string;
  goldFill: string;
}) {
  return (
    <g transform={`translate(0 -10) rotate(${angle})`}>
      {/* Neck pivot */}
      <path d="M-10 10 L-8-22 H11 L13 9 Z" fill={goldFill} fillOpacity={0.88} />
      {/* Sculpted classical general profile ("凤眼悬鼻") */}
      <path
        d="M-25-58 Q-3-82 26-63 L28-50 L39-40 L33-34 L34-27 L27-24 L29-18 L18-13 L6-19 L-16-18 L-24-34 Z
           M12-52 Q21-58 28-52 Q22-46 12-52 Z M26-31 L33-31 L27-28 Z"
        fill="#d98532"
        fillOpacity={0.9}
        fillRule="evenodd"
      />
      {/* Mustache / beard shadow line & crisp pupil */}
      <path d="M-22-52 Q-26-26 -19-10 L-9-15 L-18-50 Z" fill={SHADOW_COLORS.ink} />
      <circle cx="19.5" cy="-52" r="1.8" fill={SHADOW_COLORS.ink} />

      {/* Twin sweeping pheasant-tail plumes ("雉鸡翎") */}
      {[0, 1].map((pIdx) => {
        const bend = plumeWhip * (pIdx === 0 ? 1 : 1.35) + (pIdx === 0 ? 0 : 12);
        return (
          <g key={pIdx}>
            <path
              d={`M-26-96 Q${-66 - bend * 0.45} ${-154 + bend * 0.3} ${-116 - bend} ${-148 + pIdx * 24 + bend * 0.55}`}
              fill="none"
              stroke={SHADOW_COLORS.ink}
              strokeWidth={4.2}
              strokeLinecap="round"
            />
            <path
              d={`M-26-96 Q${-66 - bend * 0.45} ${-154 + bend * 0.3} ${-116 - bend} ${-148 + pIdx * 24 + bend * 0.55}`}
              fill="none"
              stroke={SHADOW_COLORS.brassHighlight}
              strokeWidth={1.8}
              strokeDasharray="9 7"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Ornate carved general helmet ("帅盔") with cloud scrollwork & jade crest */}
      <path
        d="M-32-46 Q-43-64 -35-80 Q-56-88 -62-112 L-36-96 Q-49-114 -37-130 Q-29-102 -15-96
           Q-6-122 12-129 L8-100 Q37-118 48-106 L31-85 L34-65 Q10-80 -16-64 L-21-44 Z
           M-35-89 L-28-83 L-31-72 L-36-77 Z
           M-16-85 L-8-92 L-1-88 L-5-80 L-14-77 Z
           M10-89 L22-98 L25-93 L20-84 L12-82 Z"
        fill={crimsonFill}
        fillOpacity={0.9}
        fillRule="evenodd"
      />
      {/* Helmet crest pearl & gold filigree brow band */}
      <circle cx="0" cy="-124" r="6" fill={SHADOW_COLORS.brassHighlight} stroke={SHADOW_COLORS.ink} strokeWidth={1.8} />
      <path d="M-43-92 Q-16-80 32-96 M-30-67 Q-4-86 31-71" fill="none" stroke={SHADOW_COLORS.brassHighlight} strokeWidth={2.8} />
    </g>
  );
}

export const ArticulatedPuppet: React.FC<{
  x?: number;
  y?: number;
  scale?: number;
  facing?: 'left' | 'right';
  distance?: number;
  lacquer?: LacquerTone;
  pose?: PuppetPose;
  rods?: boolean;
  flags?: boolean;
}> = ({
  x,
  y,
  scale,
  facing = 'right',
  distance = 32,
  lacquer = 'crimson',
  pose,
  rods = true,
  flags = false,
}) => {
  const {frame, width, safeBottom} = useFilm();
  const light = usePuppetLight();
  const uid = React.useId().replace(/:/g, '');
  const silhouette = `${uid}-sil-f${frame}`;
  const gradId = (t: LacquerTone) => `${uid}-g-${t}`;
  const size = scale ?? Math.min(width, safeBottom) / 505;
  const cx = x ?? width * 0.5;
  const cy = y ?? safeBottom * 0.42;
  const direction = facing === 'right' ? 1 : -1;
  if (!Number.isFinite(distance) || distance < 0 || distance >= light.depth) {
    throw new Error(`Puppet distance must be in [0, ${light.depth}) screen pixels`);
  }
  const sway = fbm1(`puppet-sway-${cx.toFixed(0)}`, frame / 18, 3);
  const angle = frame / 16 + sway * 0.28;
  const left = pose?.leftArm ?? 21 + 13 * Math.sin(angle);
  const leftElbow = pose?.leftElbow ?? 19 + 15 * Math.sin(angle - 0.5);
  const right = pose?.rightArm ?? -38 + 22 * Math.sin(angle + 1.9);
  const rightElbow = pose?.rightElbow ?? -48 + 19 * Math.sin(angle + 1.1);
  const leftSleeveDrag = 7 * fbm1('sleeve-l', (frame - 4) / 14, 2) + (leftElbow + left) * 0.14;
  const rightSleeveDrag = 7 * fbm1('sleeve-r', (frame - 4) / 14, 2) + (rightElbow + right) * 0.14;
  const plumeWhip = 8 * Math.sin(frame * 0.17 + sway) + 6 * fbm1('plume-whip', frame / 15, 2);
  const leftWrist = downFrom(downFrom([-34, 8], 55, left), 59, left + leftElbow);
  const rightWrist = downFrom(downFrom([34, 8], 55, right), 59, right + rightElbow);
  const mainFill = `url(#${gradId(lacquer)})`;
  const accentFill = `url(#${gradId(lacquer === 'turquoise' ? 'gold' : 'turquoise')})`;
  const crimsonFill = `url(#${gradId('crimson')})`;
  const goldFill = `url(#${gradId('gold')})`;

  const projection = light.depth / (light.depth - distance);
  const distNorm = Math.min(1, distance / light.depth);
  const shadowX = light.x + (cx - light.x) * projection;
  const shadowY = light.y + (cy - light.y) * projection;
  const penumbraSpread = Math.max(0, (distance - 16) * 0.00085);
  const place = (px: number, py: number, s: number) => `translate(${px} ${py}) scale(${s * direction} ${s})`;

  return (
    <svg width={width} height={safeBottom} aria-hidden="true" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs>
        {(Object.keys(LACQUER_GRADIENT_STOPS) as LacquerTone[]).map((tone) => {
          const stop = LACQUER_GRADIENT_STOPS[tone];
          return (
            <radialGradient key={tone} id={gradId(tone)} cx="50%" cy="42%" r="65%">
              <stop offset="0%" stopColor={stop.core} />
              <stop offset="62%" stopColor={stop.mid} />
              <stop offset="100%" stopColor={stop.edge} />
            </radialGradient>
          );
        })}

        <g id={silhouette} stroke={SHADOW_COLORS.ink} strokeWidth={2.2} strokeLinejoin="round">
          {/* Twin crossed back war-flags ("靠旗") behind the general's shoulders (clear of face profile) */}
          {flags && [-1, 1].map((side) => {
            const wave = Math.sin(frame * 0.21 + side) * 4 + sway * 3;
            return (
              <React.Fragment key={side}>
                <path
                  d={`M${side * 12} 36 L${side * 78} -74 M${side * 76} -71 L${side * 108} ${-40 + wave * 0.5} L${side * 88} ${-28 + wave * 0.35} L${side * 102} ${-12 + wave * 0.5} L${side * 56} -38 Z`}
                  fill={crimsonFill}
                  fillOpacity={0.88}
                  stroke={SHADOW_COLORS.ink}
                  strokeWidth={2}
                />
                <path
                  d={`M${side * 72} -64 L${side * 92} ${-38 + wave * 0.4} L${side * 61} -40`}
                  fill="none"
                  stroke={SHADOW_COLORS.brassHighlight}
                  strokeWidth={1.5}
                />
                <circle cx={side * 79} cy={-76} r={3.4} fill={SHADOW_COLORS.brassHighlight} />
              </React.Fragment>
            );
          })}

          {/* Control bamboo rods ("竹签") */}
          {rods && (
            <g fill="none" stroke={SHADOW_COLORS.bamboo} strokeWidth={2.4} opacity={0.84}>
              {([[0, 5], leftWrist, rightWrist] as const).map(([rx, ry], i) => {
                const end = [-27, -153, 146][i] + (i === 1 ? -leftSleeveDrag * 0.45 : i === 2 ? rightSleeveDrag * 0.45 : sway * 4);
                const bowX = (rx + end) * 0.5 + (i === 1 ? -14 : i === 2 ? 14 : 6) * Math.sin(frame * 0.14 + i);
                const nodeY = (ry + 440) * 0.5;
                return (
                  <g key={i}>
                    <path
                      d={`M${rx} ${ry} Q${bowX.toFixed(1)} ${nodeY.toFixed(1)} ${end.toFixed(1)} 440`}
                    />
                    <path
                      d={`M${(bowX - 3.5).toFixed(1)} ${nodeY.toFixed(1)}h7`}
                      stroke={SHADOW_COLORS.brassHighlight}
                      strokeWidth={2}
                    />
                    <circle cx={rx} cy={ry} r={2.8} fill={SHADOW_COLORS.brass} stroke={SHADOW_COLORS.ink} strokeWidth={1.2} />
                  </g>
                );
              })}
            </g>
          )}

          <Leg
            x={-21}
            hip={pose?.leftLeg ?? 10 + 7 * Math.sin(angle)}
            knee={pose?.leftKnee ?? -12}
            footFacing={-1}
            fillUrl={accentFill}
          />
          <Leg
            x={21}
            hip={pose?.rightLeg ?? -12 - 7 * Math.sin(angle)}
            knee={pose?.rightKnee ?? 13}
            footFacing={1}
            fillUrl={accentFill}
          />
          <Arm
            x={-34}
            angle={left}
            elbow={leftElbow}
            wrist={pose?.leftWrist ?? 8 * Math.sin(angle - 1)}
            sleeveDrag={leftSleeveDrag}
            fillUrl={accentFill}
            sleeveFill={SHADOW_COLORS.turquoise}
          />
          <Head
            angle={pose?.head ?? 5 * Math.sin(angle * 0.8) + sway * 3}
            plumeWhip={plumeWhip}
            crimsonFill={crimsonFill}
            goldFill={goldFill}
          />

          {/* Carved general armor ("扎靠") with floral openwork & scalloped skirt */}
          <path
            d="M-39 2 L-13-12 Q0 2 13-12 L41 4 L27 66 L57 139 Q34 157 18 148 Q0 162 -18 148 Q-36 158 -58 141 L-26 65 Z
               M0 20 Q5 12 11 18 Q12 25 2 28 Q9 31 7 38 Q0 42 -3 33 Q-10 37 -14 31 Q-16 25 -7 24 Q-13 18 -7 14 Q-1 14 0 20 Z
               M-31 92 L-20 82 L-12 96 L-24 105 Z M-12 119 L0 108 L12 119 L0 131 Z M12 96 L21 82 L32 92 L24 105 Z
               M-18 52 L-8 44 L0 54 L-9 63 Z M8 52 L18 44 L26 54 L16 63 Z
               M-38 122 L-28 112 L-19 124 L-29 133 Z M19 124 L28 112 L38 122 L29 133 Z"
            fill={mainFill}
            fillOpacity={0.86}
            fillRule="evenodd"
          />

          {/* Scalloped cloud collar ("云肩") */}
          <path
            d="M-36 4 Q-20 20 0 10 Q20 20 37 4 L26 -4 Q0 6 -26 -4 Z"
            fill={goldFill}
            fillOpacity={0.88}
          />

          {/* Jade waist belt ("玉带") & gold filigree chest piping */}
          <path
            d="M-28 64 Q0 74 29 64 L32 76 Q0 86 -31 75 Z"
            fill={goldFill}
            fillOpacity={0.9}
          />
          <rect x={-9} y={64} width={18} height={11} rx={3} fill={SHADOW_COLORS.turquoise} />
          <path
            d="M-51 132 Q-23 148 0 137 Q23 149 49 131 M-33 8 L0 50 L32 9"
            fill="none"
            stroke={SHADOW_COLORS.brassHighlight}
            strokeWidth={2.8}
          />
          {[-34, -17, 0, 17, 34].map((tip) => (
            <path key={tip} d={`M${tip - 5} 138 q5 -8 10 0 q-5 9 -10 0 Z`} fill={SHADOW_COLORS.brassHighlight} strokeWidth={0.9} />
          ))}
          <BrassRivet x={0} y={6} />
          <Arm
            x={34}
            angle={right}
            elbow={rightElbow}
            wrist={pose?.rightWrist ?? 12 * Math.sin(angle + 0.5)}
            sleeveDrag={rightSleeveDrag}
            fillUrl={mainFill}
            sleeveFill={SHADOW_COLORS[lacquer]}
          />
        </g>
      </defs>

      {/* 2-shell optical backlit penumbra projection when puppet pulls away from oiled screen */}
      {distance > 36 && (
        <g>
          <use
            href={`#${silhouette}`}
            transform={place(shadowX, shadowY, size * projection * (1 + Math.min(0.06, penumbraSpread * 1.4)))}
            opacity={Number(Math.min(0.18, 0.07 + light.intensity * distNorm * 0.2).toFixed(3))}
          />
          <use
            href={`#${silhouette}`}
            transform={place(shadowX, shadowY, size * projection)}
            opacity={Number(Math.min(0.32, 0.12 + light.intensity * distNorm * 0.42).toFixed(3))}
          />
        </g>
      )}
      <use href={`#${silhouette}`} transform={place(cx, cy, size)} />
    </svg>
  );
};
