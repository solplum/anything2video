import React from 'react';
import {SHADOW_COLORS as colors} from '../palette';
import {TUNABLES} from '../tunables';
import {Hide, type Paint} from './materials';
import {helmetCuts} from './ornaments';

const {hide} = TUNABLES;

export type PuppetHeadwear = 'general' | 'scholar';

export const SCHOLAR_RIBBON_OUTLINE = 'M-24-56 Q-48-48 -60-24 Q-50-20 -39-29 Q-30-38 -22-48 Z';
export const SCHOLAR_CROWN_OUTLINE = 'M-28-52 Q-34-76 -22-96 Q-4-114 14-106 Q29-98 29-70 L27-58 Q8-75 -18-62 Z';
export const SCHOLAR_CROWN_CUTS = 'M-10-86 L0-96 L10-86 L0-76 Z M-18-74 L-12-80 L-6-74 L-12-68 Z';

export function Head({
  paint,
  angle,
  plume,
  headwear = 'general',
}: {
  paint: Paint;
  angle: number;
  plume: number;
  headwear?: PuppetHeadwear;
}) {
  return (
    <g transform={`translate(0 -10) rotate(${angle})`}>
      <Hide paint={paint} tone="gold" opacity={hide.faceOpacity} outline="M-10 10 L-8-22 H11 L13 9 Z" />
      <Hide paint={paint} tone="gold" opacity={hide.faceOpacity}
        outline="M-25-58 Q-3-82 26-63 L28-50 L39-40 L33-34 L34-27 L27-24 L29-18 L18-13 L6-19 L-16-18 L-24-34 Z"
        cuts="M9-54 Q18-59 26-52 Q20-46 9-54 Z M24-31 L32-31 L27-28 Z" />
      {paint && (
        <g fill={colors.ink} stroke="none">
          <path d="M-22-52 Q-26-26 -19-10 L-9-15 L-18-50 Z M1-64 Q12-54 26-58 Q20-64 10-62 Z" />
          <circle cx="20.5" cy="-52" r="2.2" />
          <path d="M30-36 C19-40 17-25 5-31 Q14-21 22-30 Z M12-23 Q25-13 29-20 Q18 2 5-12 Z" />
          <path d="M-11-48 Q-1-58 2-45 Q0-38 -7-39 L-4-45" fill="none" stroke={colors.ink} strokeWidth={1.6} />
          <circle cx="-6" cy="-35" r={3} fill={paint.accent} stroke={colors.ink} strokeWidth={1.3} />
        </g>
      )}
      {headwear === 'scholar' ? (
        <>
          <Hide paint={paint} tone="accent" opacity={hide.sleeveOpacity} outline={SCHOLAR_RIBBON_OUTLINE} />
          <Hide paint={paint} tone="main" opacity={hide.armorOpacity} outline={SCHOLAR_CROWN_OUTLINE} cuts={SCHOLAR_CROWN_CUTS} />
          {paint && (
            <>
              <path d="M-27-61 Q3-78 28-65" fill="none" stroke={colors.brassHighlight} strokeWidth={2.2} />
              <circle cx="8" cy="-73" r={4.2} fill={paint.accent} stroke={colors.brass} strokeWidth={1.4} />
            </>
          )}
        </>
      ) : (
        <>
          {[0, 1].map(i => {
            const bend = i ? plume * 1.35 + 12 : plume;
            const d = `M-26-96 Q${-66 - bend * 0.45} ${-140 + bend * 0.3} ${-116 - bend} ${-128 + i * 20 + bend * 0.45}`;
            return (
              <g key={i} fill="none" strokeLinecap="round">
                <path d={d} strokeWidth={4.2} />
                {paint && <path d={d} stroke={colors.brassHighlight} strokeWidth={1.8} strokeDasharray="9 7" />}
              </g>
            );
          })}
          <Hide paint={paint} tone="crimson" opacity={hide.armorOpacity}
            outline="M-32-46 Q-43-64 -35-80 Q-56-88 -62-112 L-36-96 Q-49-114 -37-130 Q-29-102 -15-96
                     Q-6-122 12-129 L8-100 Q37-118 48-106 L31-85 L34-65 Q10-80 -16-64 L-21-44 Z"
            cuts={helmetCuts} />
          {paint && (
            <>
              <path d="M-31-66 Q-6-84 31-71 M-38-117 Q-35-98 -24-94 M-27-61 L-27-50"
                fill="none" stroke={colors.brassHighlight} strokeWidth={1.8} />
              <path d="M-22-84 Q-14-103 -1-91 T28-91" fill="none" stroke={colors.brass} strokeDasharray="1 4" strokeLinecap="round" />
              <circle cx="7" cy="-124" r={5.1} fill={paint.brass} strokeWidth={1.4} />
              <path d="M-5-76 Q-7-86 0-86 Q9-84 5-76 L0-71 Z" fill={paint.accent} stroke={colors.brass} strokeWidth={1.5} />
            </>
          )}
        </>
      )}
    </g>
  );
}
