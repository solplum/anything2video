import React from 'react';
import {SHADOW_COLORS as colors} from '../palette';
import {TUNABLES} from '../tunables';
import {BrassRivet} from './Hardware';
import {Hide, type Paint} from './materials';
import {breastCuts, skirtCuts} from './ornaments';
import {torsoPin, type ResolvedPose} from './pose';

const {armorOpacity} = TUNABLES.hide;

export function WarFlags({paint, flags}: {paint: Paint; flags: ResolvedPose['flags']}) {
  return (
    <>
      {flags.map(({side, wave}) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M12 36 L78-74" fill="none" strokeWidth={3} />
          <Hide paint={paint} tone="crimson" opacity={armorOpacity}
            outline={`M76-71 L108 ${-40 + wave} L91 ${-32 + wave} Q104 ${-26 + wave} 102 ${-12 + wave} L56-38 Z`}
            cuts={`M74-55 L88 ${-40 + wave * 0.4} L66-40 Z M76-35 L85-33 L87-30 Z`} />
          {paint && (
            <>
              <path d={`M74-63 L96 ${-40 + wave} L89 ${-36 + wave}`} fill="none" stroke={colors.brassHighlight} strokeWidth={1.5} />
              <circle cx={79} cy={-76} r={3.4} fill={paint.brass} />
            </>
          )}
        </g>
      ))}
    </>
  );
}

export function Armor({paint}: {paint: Paint}) {
  return (
    <>
      <Hide paint={paint} tone="main" opacity={armorOpacity}
        outline="M-39 2 L-13-12 Q0 2 13-12 L41 4 L27 66 L57 139 Q34 157 18 148 Q0 162 -18 148 Q-36 158 -58 141 L-26 65 Z"
        cuts={breastCuts + skirtCuts} />
      <Hide paint={paint} tone="gold" opacity={armorOpacity}
        outline="M-36 4 Q-27 15 -21 9 Q-13 17 0 11 Q13 17 21 9 Q27 15 37 4 L26-4 Q0 6 -26-4 Z" />
      <Hide paint={paint} tone="gold" opacity={armorOpacity} outline="M-28 64 Q0 74 29 64 L32 76 Q0 86 -31 75 Z" />
      {paint && (
        <>
          <g fill="none" stroke={paint.trim} strokeWidth={1.55}>
            <circle cy={30} r={12} />
            <path d="M-50 137 Q-27 151 0 143 Q27 151 50 137 M-30 27 L-23 53 L0 65 L23 53 L30 27" />
            <path d="M-29 80 L-49 134 M-10 85 L-16 121 M29 80 L49 134 M10 85 L16 121"
              strokeDasharray="1 4" strokeWidth={2} strokeLinecap="round" />
          </g>
          {[-1, 1].map(side => (
            <g key={side} transform={`scale(${side} 1)`} fill="none" strokeWidth={1.3}>
              <path d="M7 71 H13 V76 H18 V70 H24 V74 H27 M8 5 Q15 11 21 4 Q29-1 29 5 Q27 8 25 5" />
              <path d="M32 110 Q22 104 18 112 M19 124 Q27 132 35 124" stroke={colors.brassHighlight} />
            </g>
          ))}
          <path d="M-11 73 L0 65 L11 73 L0 81 Z" fill={paint.accent} />
          <circle cy={73} r={2.6} fill={paint.brass} strokeWidth={0.8} />
          <BrassRivet paint={paint} at={torsoPin} />
        </>
      )}
    </>
  );
}
