import React from 'react';
import type {ActMoodSpec} from '../../../core';

export function Foreground({mood, portrait}: {mood: ActMoodSpec; portrait: boolean}) {
  return (
    <g>
      <path
        d="M-280 828 L45 832 L165 824 L310 838 L465 836 L555 852 L595 1180 L-280 1180 Z"
        fill={mood.inkShadow}
      />
      <path
        d="M936 854 L1035 842 L1135 844 L1235 834 L1235 802 L1295 802 L1295 826 L1365 826 L1365 796 L1435 796 L1435 818 L1535 814 L1675 798 L1890 784 L2240 772 L2240 1240 L860 1240 Z"
        fill={mood.inkShadow}
      />
      <path
        d="M510 840 L655 846 L765 845 L868 850 L975 843 L975 1240 L510 1240 Z"
        fill={mood.inkShadow}
      />
      <path d="M510 840L656 846L764 845L868 850L963 843L863 853L794 851L659 849Z"
        fill={mood.rimLight} opacity={0.43} />
      {portrait && <rect x={-280} y={1070} width={2560} height={1500} fill={mood.inkShadow} />}
      <path
        d="M-280 828 L45 832 L165 824 L310 838 L465 836 L555 852"
        fill="none"
        stroke={mood.accent}
        strokeWidth={2.4}
        opacity={0.62}
      />
      <path
        d="M936 854 L1035 842 L1135 844 L1235 834 L1235 802 L1295 802 L1295 826 L1365 826 L1365 796 L1435 796 L1435 818 L1535 814 L1675 798"
        fill="none"
        stroke={mood.rimLight}
        strokeWidth={2.8}
        opacity={0.78}
      />
      {[985, 1002, 1020, 1142, 1158].map((rx, idx) => (
        <path
          key={idx}
          d={`M${rx} 846 Q${rx - 14 - (idx % 2) * 8} ${804 - idx * 3} ${rx - 28} ${776 - (idx % 3) * 10}`}
          fill="none"
          stroke={mood.inkShadow}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      ))}
      <path d="M952 858L1230 840L1194 846L1196 888L1188 850Z M1240 807H1291L1254 812L1242 838Z
        M1370 801H1429L1411 805L1407 819L1403 805Z M1442 822L1750 795L1575 817L1559 848L1561 817Z"
        fill={mood.rimLight} opacity={0.15} />
      <path d="M65 842L161 833L133 838L121 849L120 840Z M172 832L310 844L276 849L268 876L271 846Z
        M307 845L468 843L430 850L419 865L410 851Z M995 890L1110 881L1078 887L1068 915L1071 888Z"
        fill={mood.accent} opacity={0.12} />
      {[120, 398, 1092, 1520, 1770].map((x, i) => (
        <g key={x} transform={`translate(${x} ${[830, 838, 845, 816, 792][i]}) scale(${0.6 + i % 3 * 0.22})`}>
          <path d="M0 6Q-6 -38 -44 -52Q-16 -38 -9 -3L-36 -23L-14 6ZM5 5Q8 -46 -16 -71Q2 -43 0 5ZM9 5L28 -38L4 4Z"
            fill={mood.inkShadow} />
        </g>
      ))}
    </g>
  );
}
