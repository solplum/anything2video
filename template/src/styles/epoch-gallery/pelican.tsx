import React from 'react';
import {TUNABLES} from './tunables';
import {GALLERY_PALETTE} from './palette';

export type GalleryEraId =
  | 'prologue'
  | 'ochre-petroglyph'
  | 'song-bridge'
  | 'shadow-stage'
  | 'ukiyo-rain'
  | 'noir-stairs'
  | 'pixel-quest'
  | 'vector-code'
  | 'press-podium';

export interface PelicanRiderProps {
  readonly era: GalleryEraId;
  readonly x: number;
  readonly y: number;
  readonly crankAngle: number;
  readonly scale?: number;
  readonly bobY?: number;
  readonly tiltDeg?: number;
  readonly wingFlap?: number;
}

interface EraStyle {
  frameColor: string;
  wheelColor: string;
  bodyFill: string;
  bodyStroke: string;
  beakFill: string;
  pouchFill: string;
  strokeWidth: number;
  dashed?: boolean;
  pixelMode?: boolean;
  puppetRods?: boolean;
  shadowBacklit?: boolean;
}

function getEraStyle(era: GalleryEraId): EraStyle {
  switch (era) {
    case 'ochre-petroglyph':
      return {
        frameColor: '#F7EFE2',
        wheelColor: '#EBD9C1',
        bodyFill: '#FAF3E7',
        bodyStroke: '#5E3219',
        beakFill: '#D47B34',
        pouchFill: '#B65222',
        strokeWidth: 4.2,
      };
    case 'song-bridge':
      return {
        frameColor: '#24201B',
        wheelColor: '#3A342C',
        bodyFill: '#F7F3EA',
        bodyStroke: '#1D1915',
        beakFill: '#9B7A54',
        pouchFill: '#C2A37B',
        strokeWidth: 3.4,
      };
    case 'shadow-stage':
      return {
        frameColor: '#2B1005',
        wheelColor: '#411806',
        bodyFill: '#9E3814',
        bodyStroke: '#2B1005',
        beakFill: '#D87D20',
        pouchFill: '#B94718',
        strokeWidth: 3.5,
        puppetRods: true,
        shadowBacklit: true,
      };
    case 'ukiyo-rain':
      return {
        frameColor: '#1E252B',
        wheelColor: '#2F3B44',
        bodyFill: '#FAF5EA',
        bodyStroke: '#1B2228',
        beakFill: '#D68938',
        pouchFill: '#C4682E',
        strokeWidth: 3.6,
      };
    case 'noir-stairs':
      return {
        frameColor: '#0D0B09',
        wheelColor: '#14110E',
        bodyFill: '#110F0D',
        bodyStroke: '#E3D7B9',
        beakFill: '#1B1814',
        pouchFill: '#24201B',
        strokeWidth: 3.2,
      };
    case 'pixel-quest':
      return {
        frameColor: '#C42B2B',
        wheelColor: '#1E1E1E',
        bodyFill: '#FFFFFF',
        bodyStroke: '#141414',
        beakFill: '#F69A28',
        pouchFill: '#E07A1C',
        strokeWidth: 4,
        pixelMode: true,
      };
    case 'vector-code':
      return {
        frameColor: '#4AD8FF',
        wheelColor: '#4AD8FF',
        bodyFill: 'rgba(74, 216, 255, 0.16)',
        bodyStroke: '#FFFFFF',
        beakFill: '#FFBE4F',
        pouchFill: '#E58A28',
        strokeWidth: 3.2,
        dashed: true,
      };
    case 'press-podium':
    case 'prologue':
    default:
      return {
        frameColor: '#3A3229',
        wheelColor: '#2C261F',
        bodyFill: '#F7F1E4',
        bodyStroke: '#2C261F',
        beakFill: '#D98E38',
        pouchFill: '#C46E2E',
        strokeWidth: 3.2,
      };
  }
}

export const PelicanRider: React.FC<PelicanRiderProps> = ({
  era,
  x,
  y,
  crankAngle,
  scale = 1,
  bobY = 0,
  tiltDeg = 0,
  wingFlap = 0,
}) => {
  const s = getEraStyle(era);
  const wheelR = TUNABLES.rider.wheel;
  const rearX = -38;
  const frontX = 40;
  const wheelY = 0;

  // Deterministic pedal kinematics (2-link leg following crank)
  const crankX = 0 + Math.cos(crankAngle) * 11;
  const crankY = -4 + Math.sin(crankAngle) * 11;
  const hipX = -16;
  const hipY = -46 + bobY * 0.5;
  const kneeX = (hipX + crankX) * 0.5 + 10;
  const kneeY = (hipY + crankY) * 0.5 - 6;

  const spokeAngles = [0, 1, 2, 3].map((i) => crankAngle + (i * Math.PI) / 4);

  if (s.pixelMode) {
    // Crisp block-grid pixel bicycle & pelican for 8-bit NES era
    const px = Math.round(x);
    const py = Math.round(y + bobY);
    return (
      <g transform={`translate(${px} ${py}) scale(${scale})`}>
        {/* Pixel wheels */}
        {[rearX, frontX].map((wx, idx) => (
          <g key={idx} transform={`translate(${wx} ${wheelY})`}>
            <rect x={-24} y={-24} width={48} height={48} rx={10} fill="none" stroke={s.wheelColor} strokeWidth={8} />
            <rect x={-6} y={-6} width={12} height={12} fill="#F7C93E" />
            <g transform={`rotate(${(crankAngle * 180) / Math.PI})`}>
              <rect x={-20} y={-3} width={40} height={6} fill="#7B8BA3" />
              <rect x={-3} y={-20} width={6} height={40} fill="#7B8BA3" />
            </g>
          </g>
        ))}
        {/* Pixel frame */}
        <path
          d={`M ${rearX} ${wheelY} L -6 ${wheelY} L 22 -34 L -18 -34 Z M 22 -34 L ${frontX} ${wheelY}`}
          fill="none"
          stroke={s.frameColor}
          strokeWidth={7}
          strokeLinejoin="miter"
        />
        {/* Pixel leg */}
        <polyline
          points={`${hipX},${hipY} ${Math.round(kneeX)},${Math.round(kneeY)} ${Math.round(crankX)},${Math.round(crankY)}`}
          fill="none"
          stroke="#F69A28"
          strokeWidth={6}
        />
        {/* Pixel pelican torso */}
        <rect x={-32} y={-76} width={38} height={34} fill="#FFFFFF" stroke="#141414" strokeWidth={4} />
        <rect x={-24} y={-68} width={22} height={16} fill="#DCE6F5" />
        {/* Neck & head */}
        <rect x={-4} y={-106} width={20} height={36} fill="#FFFFFF" stroke="#141414" strokeWidth={4} />
        {/* Beak */}
        <rect x={16} y={-98} width={44} height={12} fill={s.beakFill} stroke="#141414" strokeWidth={3} />
        <rect x={16} y={-86} width={36} height={12} fill={s.pouchFill} stroke="#141414" strokeWidth={3} />
        <rect x={4} y={-99} width={6} height={6} fill="#141414" />
      </g>
    );
  }

  return (
    <g transform={`translate(${x.toFixed(2)} ${(y + bobY).toFixed(2)}) rotate(${tiltDeg.toFixed(2)}) scale(${scale})`}>
      {s.puppetRods && (
        <g stroke="#291206" strokeWidth={2.5} opacity={0.78}>
          <line x1={rearX} y1={wheelY} x2={rearX - 18} y2={160} />
          <line x1={12} y1={-96} x2={12} y2={160} />
          <line x1={frontX} y1={wheelY} x2={frontX + 16} y2={160} />
        </g>
      )}

      {era === 'noir-stairs' && <g transform="translate(0 27) skewX(48) scale(1 -0.7) translate(0 -27)" opacity=".53">
        <path d="M-46 7L-26 -38L-40 -68L-6 -71L-5 -108L58 -96L10 -88L6 -41L41 6L23 8L-10 -24Z"/>
        {[-38,40].map(cx => <circle key={cx} cx={cx} r="26" fill="none" stroke="black" strokeWidth="6"/>)}
      </g>}
      {era === 'vector-code' && [-38,40].map(cx => <circle key={cx} cx={cx} r="26"
        stroke={s.wheelColor} fill="none" strokeWidth="10" opacity=".12"/>)}
      {/* Rear and front wheels */}
      {[rearX, frontX].map((wx, idx) => (
        <g key={idx} transform={`translate(${wx} ${wheelY})`}>
          <circle
            r={wheelR}
            fill="none"
            stroke={s.wheelColor}
            strokeWidth={s.strokeWidth}
            strokeDasharray={s.dashed ? '8 4' : undefined}
          />
          {spokeAngles.map((a, si) => (
            <line
              key={si}
              x1={Math.cos(a) * -wheelR}
              y1={Math.sin(a) * -wheelR}
              x2={Math.cos(a) * wheelR}
              y2={Math.sin(a) * wheelR}
              stroke={s.wheelColor}
              strokeWidth={1.6}
              opacity={0.75}
            />
          ))}
          <circle r={4} fill={s.frameColor} />
        </g>
      ))}

      {/* Bicycle diamond frame & handlebars */}
      <path
        d={`M ${rearX} ${wheelY} L -2 -2 L 22 -36 L -18 -36 Z M 22 -36 L ${frontX} ${wheelY} M 16 -46 L 28 -46 L 22 -36`}
        fill="none"
        stroke={s.frameColor}
        strokeWidth={s.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Saddle */}
      <path d="M -26 -42 L -10 -42" stroke={s.bodyStroke} strokeWidth={5} strokeLinecap="round" />

      {/* Pedaling leg */}
      <polyline
        points={`${hipX},${hipY} ${kneeX.toFixed(1)},${kneeY.toFixed(1)} ${crankX.toFixed(1)},${crankY.toFixed(1)}`}
        fill="none"
        stroke={s.beakFill}
        strokeWidth={4.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={crankX} cy={crankY} r={3.5} fill={s.frameColor} />

      {/* Pelican torso */}
      <ellipse
        cx={-14}
        cy={-56}
        rx={22}
        ry={15}
        fill={s.bodyFill}
        stroke={s.bodyStroke}
        strokeWidth={s.strokeWidth * 0.85}
      />

      {s.puppetRods && <g stroke="#331705" fill="#ffd87d">
        <circle cx="-14" cy="-56" r="4"/>
        {[-28,-21,-14,-7,0].map(cx => <circle key={cx} cx={cx} cy="-49" r="2"/>)}
        <path d="M-29 -58L-23 -65L-18 -58Z"/>
      </g>}
      {!s.puppetRods && <path d="M-11 -59 Q-25 -71 -45 -55 L-36 -55 L-41 -51 Q-22 -44 -11 -56"
        fill={s.bodyFill} stroke={s.bodyStroke} strokeWidth="2.3" strokeLinejoin="round"/>}
      {/* Wing reaching toward handlebars */}
      <path
        d={`M -16 -62 Q 4 ${(-56 + wingFlap * 6).toFixed(1)} 22 -46`}
        fill="none"
        stroke={s.bodyStroke}
        strokeWidth={s.strokeWidth * 0.9}
        strokeLinecap="round"
      />

      {/* S-curved neck and head */}
      <path
        d="M -21 -69 C -7 -79, -12 -97, 2 -101 L 9 -93 C 0 -87, 9 -70, 1 -61"
        fill={s.bodyFill}
        stroke={s.bodyStroke}
        strokeWidth={s.strokeWidth * 0.85}
        strokeLinecap="round"
      />
      <circle
        cx={4}
        cy={-99}
        r={9.5}
        fill={s.bodyFill}
        stroke={s.bodyStroke}
        strokeWidth={s.strokeWidth * 0.85}
      />

      {/* Signature long pelican beak + gular pouch */}
      <path
        d="M 11 -103 Q 36 -104 58 -96 L 56 -92 L 52 -95 L 11 -94 Z"
        fill={s.beakFill}
        stroke={s.bodyStroke}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <path
        d="M 11 -94 Q 21 -72 53 -94 Z"
        fill={s.pouchFill}
        stroke={s.bodyStroke}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />

      {/* Eye */}
      <circle
        cx={5}
        cy={-100}
        r={2.5}
        fill={era === 'noir-stairs' ? '#EDE2C4' : GALLERY_PALETTE.wallDark}
      />

      {era === 'vector-code' && (
        <g stroke="#4AD8FF" strokeWidth={1.2} opacity={0.75}>
          <rect x={-64} y={-114} width={132} height={142} fill="none" strokeDasharray="4 4" />
          <circle cx={58} cy={-96} r={3} fill="#FFBE4F" />
        </g>
      )}
    </g>
  );
};
