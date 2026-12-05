import React from 'react';
import {
  FONT_SANS,
  FONT_SERIF,
  SPRING,
  springTo,
  useFilm,
  type ManifestBuilder,
} from '../../core';
import {STORYBOOK_COLORS} from './palette';

export type StorybookSound = 'lamp_click' | 'page_flip' | 'phone_chime';

export function emitStorybookEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: StorybookSound; frame: number; gain?: number; pan?: number; duration?: number}>
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.58,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}

export interface WarmLampConeProps {
  readonly x?: number;
  readonly y?: number;
  readonly flicker?: boolean;
}

export const WarmLampCone: React.FC<WarmLampConeProps> = ({x = 215, y = 768, flicker = true}) => {
  const {frame} = useFilm();
  const pulse = flicker ? 0.94 + 0.06 * Math.sin(frame * 0.21) : 1;
  return (
    <g transform={`translate(${x - 215}, ${y - 768})`}>
      <defs>
        <linearGradient id="sb-cone-grad" x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={STORYBOOK_COLORS.bulbCore} stopOpacity={0.74 * pulse} />
          <stop offset="48%" stopColor={STORYBOOK_COLORS.lampGold} stopOpacity={0.34 * pulse} />
          <stop offset="100%" stopColor={STORYBOOK_COLORS.lampGold} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points="325,455 780,865 110,865" fill="url(#sb-cone-grad)" />
      <rect x={170} y={765} width={100} height={22} rx={10} fill="#252E3D" />
      <line x1={215} y1={768} x2={175} y2={605} stroke="#2C3748" strokeWidth={14} strokeLinecap="round" />
      <line x1={175} y1={605} x2={290} y2={445} stroke="#364357" strokeWidth={12} strokeLinecap="round" />
      <circle cx={175} cy={605} r={10} fill="#46556B" />
      <path d="M265 420 L355 415 L385 470 L255 475 Z" fill="#2A3445" />
      <ellipse cx={322} cy={472} rx={48} ry={12} fill={STORYBOOK_COLORS.bulbCore} opacity={0.92 * pulse} />
    </g>
  );
};

export interface StorybookFigureProps {
  readonly x?: number;
  readonly y?: number;
  readonly pose?: 'study' | 'walk' | 'resolve';
  readonly hoodieColor?: string;
}

export const StorybookFigure: React.FC<StorybookFigureProps> = ({
  x = 650,
  y = 415,
  pose = 'study',
  hoodieColor = STORYBOOK_COLORS.hoodieLight,
}) => {
  const {frame} = useFilm();
  const penBob = Math.sin(frame * 0.18) * 2.5;
  const breathY = Math.sin(frame * 0.08) * 3;
  const walkShift = pose === 'walk' ? Math.sin(frame * 0.14) * 8 : 0;

  return (
    <g transform={`translate(${x}, ${y + breathY})`}>
      {pose === 'study' && <rect x={152} y={168} width={118} height={195} rx={18} fill="#4D3526" />}
      <path d="M52 215 Q82 162 142 162 Q194 166 210 218 L222 365 L40 365 Z" fill={hoodieColor} />
      <path d="M142 164 Q194 168 210 218 L222 365 L128 365 Z" fill={STORYBOOK_COLORS.hoodieShade} />
      <path d="M74 176 Q116 206 164 178 Q144 152 104 152 Z" fill="#525761" />
      {pose === 'study' ? (
        <>
          <path d={`M66 208 L18 272 L-48 ${312 + penBob} L-36 ${338 + penBob} L42 296 L92 238 Z`} fill={hoodieColor} />
          <circle cx={-50} cy={322 + penBob} r={17} fill={STORYBOOK_COLORS.skinPeach} />
          <line x1={-52} y1={310 + penBob} x2={-82} y2={348 + penBob} stroke="#232A38" strokeWidth={6} strokeLinecap="round" />
        </>
      ) : (
        <path d={`M68 216 L${35 + walkShift} 312 L${60 + walkShift} 324 L94 242 Z`} fill={hoodieColor} />
      )}
      <rect x={92} y={148} width={36} height={32} rx={12} fill="#EAC0A0" />
      <ellipse cx={106} cy={102} rx={64} ry={66} fill={STORYBOOK_COLORS.skinPeach} />
      <path
        d="M40 96 C38 22, 174 20, 174 96 C174 134, 154 154, 140 144 C138 92, 118 66, 62 76 C52 78, 44 86, 40 96 Z"
        fill={STORYBOOK_COLORS.hairBrown}
      />
      <path d="M52 56 Q96 36 142 52 Q112 72 60 76 Z" fill={STORYBOOK_COLORS.hairBrown} />
      <ellipse cx={72} cy={120} rx={12} ry={6} fill={STORYBOOK_COLORS.cheekBlush} opacity={0.65} />
      <circle cx={72} cy={104} r={5.5} fill="#231914" />
      <circle cx={108} cy={104} r={5.5} fill="#231914" />
      <line x1={58} y1={88} x2={82} y2={93} stroke="#231914" strokeWidth={4.5} strokeLinecap="round" />
      <line x1={96} y1={93} x2={120} y2={88} stroke="#231914" strokeWidth={4.5} strokeLinecap="round" />
      <path d="M84 132 Q94 136 104 131" fill="none" stroke="#9E624A" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
};

export interface ArtifactFanStackProps {
  readonly cards: ReadonlyArray<{title: string; subtitle: string; x: number; y: number; angle: number; enterFrame: number}>;
}

export const ArtifactFanStack: React.FC<ArtifactFanStackProps> = ({cards}) => {
  const {frame} = useFilm();
  return (
    <g>
      {cards.map((c, idx) => {
        if (frame < c.enterFrame) return null;
        const pop = springTo(frame, c.enterFrame, 0, 1, SPRING.snappy);
        return (
          <g
            key={idx}
            transform={`translate(${c.x}, ${c.y + (1 - pop) * 42}) rotate(${c.angle}) scale(${0.9 + 0.1 * pop})`}
          >
            <rect x={-190} y={-115} width={380} height={230} rx={10} fill="#08101C" opacity={0.42} transform="translate(12, 18)" />
            <rect x={-190} y={-115} width={380} height={230} rx={10} fill={STORYBOOK_COLORS.paperCream} stroke={STORYBOOK_COLORS.certRed} strokeWidth={5} />
            <rect x={-174} y={-99} width={348} height={198} rx={5} fill="none" stroke="#D9A34E" strokeWidth={2} />
            <text x={0} y={-32} textAnchor="middle" fill={STORYBOOK_COLORS.certRed} fontSize={42} fontWeight={800} fontFamily={FONT_SERIF}>
              {c.title}
            </text>
            <text x={0} y={24} textAnchor="middle" fill="#342820" fontSize={40} fontWeight={600} fontFamily={FONT_SERIF}>
              {c.subtitle}
            </text>
            <circle cx={126} cy={62} r={22} fill="#E3563E" opacity={0.85} />
            <circle cx={126} cy={62} r={14} fill={STORYBOOK_COLORS.medalGold} />
          </g>
        );
      })}
    </g>
  );
};

export interface PhoneChatPropProps {
  readonly x: number;
  readonly y: number;
  readonly angle?: number;
  readonly enterFrame?: number;
  readonly messages: ReadonlyArray<{text: string; outgoing?: boolean; atFrame?: number}>;
}

export const PhoneChatProp: React.FC<PhoneChatPropProps> = ({
  x,
  y,
  angle = 8,
  enterFrame = 1,
  messages,
}) => {
  const {frame} = useFilm();
  if (frame < enterFrame) return null;
  const pop = springTo(frame, enterFrame, 0, 1, SPRING.gentle);
  return (
    <g transform={`translate(${x}, ${y + (1 - pop) * 36}) rotate(${angle})`}>
      <rect x={-145} y={-195} width={290} height={390} rx={28} fill="#080C12" opacity={0.45} transform="translate(14, 18)" />
      <rect x={-145} y={-195} width={290} height={390} rx={28} fill={STORYBOOK_COLORS.phoneBezel} stroke="#454C59" strokeWidth={3} />
      <rect x={-128} y={-170} width={256} height={340} rx={16} fill={STORYBOOK_COLORS.phoneScreen} />
      {messages.slice(0, 3).map((m, idx) => {
        const showAt = m.atFrame ?? enterFrame;
        if (frame < showAt) return null;
        const msgPop = springTo(frame, showAt, 0, 1, SPRING.snappy);
        const by = -142 + idx * 96;
        const bx = m.outgoing ? -102 : -118;
        return (
          <g key={idx} opacity={msgPop} transform={`translate(0, ${(1 - msgPop) * 10})`}>
            <rect
              x={bx}
              y={by}
              width={220}
              height={76}
              rx={14}
              fill={m.outgoing ? STORYBOOK_COLORS.bubbleWarm : '#FFFFFF'}
            />
            <text
              x={bx + 110}
              y={by + 51}
              textAnchor="middle"
              fill={m.outgoing ? '#241910' : '#362C24'}
              fontSize={40}
              fontFamily={FONT_SANS}
              fontWeight={m.outgoing ? 700 : 600}
            >
              {m.text}
            </text>
          </g>
        );
      })}
    </g>
  );
};

export interface SpeechBubbleCrowdProps {
  readonly bubbles: ReadonlyArray<{text: string; x: number; y: number; enterFrame: number}>;
}

export const SpeechBubbleCrowd: React.FC<SpeechBubbleCrowdProps> = ({bubbles}) => {
  const {frame} = useFilm();
  return (
    <g>
      {[280, 520, 1340, 1580].map((cx, idx) => (
        <g key={idx} transform={`translate(${cx}, 690)`} opacity={0.86}>
          <ellipse cx={0} cy={-165} rx={36} ry={40} fill="#0D1420" />
          <path d="M-64 -115 Q0 -132 64 -115 L78 140 L-78 140 Z" fill="#0D1420" />
        </g>
      ))}
      {bubbles.map((b, idx) => {
        if (frame < b.enterFrame) return null;
        const pop = springTo(frame, b.enterFrame, 0, 1, SPRING.snappy);
        return (
          <g key={idx} transform={`translate(${b.x}, ${b.y + (1 - pop) * 16}) scale(${0.88 + 0.12 * pop})`}>
            <rect x={-150} y={-40} width={300} height={80} rx={20} fill="#F9F6EE" />
            <polygon points="-14,40 12,40 -8,58" fill="#F9F6EE" />
            <text x={0} y={14} textAnchor="middle" fill="#1E2430" fontSize={40} fontWeight={700} fontFamily={FONT_SANS}>
              {b.text}
            </text>
          </g>
        );
      })}
    </g>
  );
};

export const FlipCalendarProp: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly tag: string;
  readonly value: string;
}> = ({x, y, tag, value}) => (
  <g transform={`translate(${x}, ${y})`}>
    <polygon points="4,132 184,132 162,10 26,10" fill="#2F3847" />
    <rect x={10} y={4} width={168} height={118} rx={8} fill={STORYBOOK_COLORS.paperCream} />
    <rect x={10} y={4} width={168} height={48} rx={8} fill={STORYBOOK_COLORS.certRed} />
    <text x={94} y={42} textAnchor="middle" fill="#FFF7EE" fontSize={40} fontWeight={700} fontFamily={FONT_SANS}>
      {tag}
    </text>
    <text x={94} y={102} textAnchor="middle" fill="#2A231E" fontSize={44} fontWeight={800} fontFamily={FONT_SANS}>
      {value}
    </text>
  </g>
);
