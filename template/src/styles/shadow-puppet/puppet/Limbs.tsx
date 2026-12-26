import React from 'react';
import {SHADOW_COLORS as colors} from '../palette';
import {TUNABLES} from '../tunables';
import {BrassRivet} from './Hardware';
import {Hide, type Paint} from './materials';
import {diamond} from './ornaments';
import {foreLength, upperLength, type ResolvedPose} from './pose';

const {hide, hardware} = TUNABLES;

export function Leg({leg, paint}: {leg: ResolvedPose['legs'][number]; paint: Paint}) {
  const {side, hip, knee} = leg;
  return (
    <g transform={`translate(${side * 21} 116) rotate(${hip})`}>
      <Hide paint={paint} tone="accent" opacity={hide.limbOpacity}
        outline="M-16-6 Q0-14 17-7 L13 74 Q0 84 -13 74 Z"
        cuts={diamond(0, 21, 5, 8) + diamond(0, 46, 5, 8)} />
      {paint && (
        <path d="M-11 61 H11 M-10 55 L0 59 L10 55 M-10 14 L-8 48 M10 14 L8 48"
          fill="none" stroke={colors.brass} strokeWidth={1.5} />
      )}
      <g transform={`translate(0 71) rotate(${knee})`}>
        <Hide paint={paint} tone="ink" opacity={hide.bootOpacity}
          outline="M-13-8 Q0-15 13-7 L10 56 H-10 Z" cuts="M-4 19 L1 13 L5 27 L0 34 Z" />
        <g transform={`scale(${side} 1)`}>
          <Hide paint={paint} tone="ink" opacity={hide.bootOpacity}
            outline="M-11 49 H11 L15 54 Q29 51 35 44 Q45 36 42 54 Q36 63 22 66 H-14 L-12 58 Z" />
          {paint && (
            <path d="M-12 62 H21 Q33 60 39 52 M-9 41 H9 M13 56 C17 61 32 51 26 51 Q23 51 24 54 M34 49 Q39 42 39 49"
              fill="none" stroke={colors.brassHighlight} strokeWidth={1.6} />
          )}
        </g>
        <BrassRivet paint={paint} />
      </g>
    </g>
  );
}

export type PuppetHandProp = 'none' | 'fan' | 'drumstick';

export const FAN_BLADE_OUTLINE = 'M4 18 C-17 24 -23 50 -6 62 C7 70 22 57 21 38 C21 25 12 19 4 18 Z';
export const FAN_BLADE_CUTS = 'M1 29 L4 52 L7 29 Z M-8 34 L-2 51 L-3 33 Z M10 32 L11 50 L14 34 Z';

export function Arm({
  arm,
  paint,
  tone,
  handProp = 'none',
}: {
  arm: ResolvedPose['left'];
  paint: Paint;
  tone: 'main' | 'accent';
  handProp?: PuppetHandProp;
}) {
  const {shoulder: [x, y], rotation, elbow, wrist, drag} = arm;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation})`}>
      <Hide paint={paint} tone={tone} opacity={hide.limbOpacity}
        outline="M-13-10 Q4-18 18-8 L13 60 Q0 72 -13 60 Z"
        cuts={diamond(0, 16, 7, 8) + diamond(0, 36, 7, 8)} />
      {paint && (
        <g fill="none" stroke={colors.brassHighlight}>
          <path d="M-10 49 H10 M-10-5 Q0-13 14-6" strokeWidth={1.6} />
          <path d="M-9 8 V43 M11 8 L9 43" strokeDasharray="1 4" strokeLinecap="round" />
        </g>
      )}
      <g transform={`translate(0 ${upperLength}) rotate(${elbow})`}>
        <Hide paint={paint} tone={tone} opacity={hide.sleeveOpacity}
          outline={`M-10 8 Q${-20 - drag * 0.55} 34 ${-30 - drag * 1.05} 68 L${-7 - drag * 0.6} 64 Q-4 37 4 12 Z`} />
        {paint && (
          <path d={`M-7 16 Q${-14 - drag * 0.35} 36 ${-20 - drag * 0.72} 59 l${8 + drag * 0.1} -1`}
            stroke={colors.brassHighlight} fill="none" strokeWidth={1.3} />
        )}
        <Hide paint={paint} tone={tone} opacity={hide.limbOpacity}
          outline="M-10-7 Q0-12 10-7 L9 44 L5 55 H-6 L-10 44 Z"
          cuts="M-4 14 L1 10 L5 19 L0 25 Z M-3 31 L1 27 L4 34 L0 39 Z" />
        {paint && <path d="M-7 44 V40 H-2 V43 H2 V40 H7 V44" stroke={colors.brass} fill="none" strokeWidth={1.4} />}
        <g transform={`translate(0 ${foreLength}) rotate(${wrist})`}>
          {handProp === 'fan' && (
            <g data-prop="feather-fan">
              <path d="M2 4 L4 22" fill="none" stroke={paint ? colors.wood : colors.ink} strokeWidth={3.4} strokeLinecap="round" />
              <path
                d={`${FAN_BLADE_OUTLINE} ${FAN_BLADE_CUTS}`}
                fillRule="evenodd"
                fill={paint ? colors.paper : colors.ink}
                fillOpacity={paint ? 0.92 : 1}
                stroke={colors.ink}
                strokeWidth={1.8}
              />
              {paint && <path d="M4 18 L3 58" fill="none" stroke={colors.brass} strokeWidth={1.6} />}
            </g>
          )}
          {handProp === 'drumstick' && (
            <g data-prop="drumstick">
              <path d="M2 4 L5 46" fill="none" stroke={paint ? colors.wood : colors.ink} strokeWidth={3.8} strokeLinecap="round" />
              <circle cx={5} cy={50} r={7.2} fill={paint ? colors.crimson : colors.ink} stroke={colors.ink} strokeWidth={1.8} />
            </g>
          )}
          <Hide paint={paint} tone="gold" opacity={hide.faceOpacity}
            outline="M-5-14 L-6-4 L-9 2 L-4 9 L1 12 L7 8 L13 -1 L11 -6 L6 -2 L5 -14 Z" />
          {paint && <path d="M-4 9 L-1 6 M0 11 L3 8 M6-2 L5 2" fill="none" strokeWidth={1} />}
        </g>
        <BrassRivet paint={paint} />
        <BrassRivet paint={paint} at={[0, foreLength]} r={hardware.wristRivetRadius} />
      </g>
      <BrassRivet paint={paint} />
    </g>
  );
}
