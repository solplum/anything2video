import React from 'react';
import {fbm1, SPRING, springTo, useFilm} from '../../../core';
import {actionAt} from '../../../core/narrative/action';
import {SILHOUETTE_COLORS} from '../palette';
import {Lighting} from '../lighting';
import {TUNABLES} from '../tunables';
import {resolveActorKinematics, type SilhouetteActorProps} from './actorKinematics';

function taperedLimb(x1: number, y1: number, x2: number, y2: number, w1: number, w2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  return `M ${(x1 + nx * w1).toFixed(1)} ${(y1 + ny * w1).toFixed(1)} L ${(x2 + nx * w2).toFixed(1)} ${(y2 + ny * w2).toFixed(1)} L ${(x2 - nx * w2).toFixed(1)} ${(y2 - ny * w2).toFixed(1)} L ${(x1 - nx * w1).toFixed(1)} ${(y1 - ny * w1).toFixed(1)} Z`;
}

export const SilhouetteActor: React.FC<SilhouetteActorProps> = ({
  idPrefix = 'sc-actor',
  x = 1442,
  y = 848,
  scale = 1,
  facing,
  pose = 'watcher',
  weapon = 'halberd',
  accentColor = SILHOUETTE_COLORS.tealLining,
  rimColor: explicitRim,
  enterFrame = 1,
  actionContactFrame,
  walkPose,
  strikePose,
  dramaPose,
  clashPose,
}) => {
  const {frame} = useFilm();
  const settle = enterFrame <= 1 ? 1 : springTo(frame, enterFrame, 0, 1, SPRING.gentle);
  const gust = fbm1(`${idPrefix}:wind`, frame / 18, 2);
  const gust2 = fbm1(`${idPrefix}:wind2`, frame / 14 + 7.4, 2);
  const action = actionContactFrame == null
    ? null
    : actionAt(frame, actionContactFrame, 'strike', {drive: 6, prep: 11, settle: 18, lag: 3, anticipation: .12});

  const k = resolveActorKinematics({
    x,
    y,
    scale,
    facing,
    pose,
    weapon,
    walkPose,
    strikePose,
    dramaPose,
    clashPose,
  });

  const dragX =
    (walkPose?.moving ? -36 : 0) +
    (strikePose?.phase === 'slash' || strikePose?.phase === 'impact' ? -54 : 0) +
    (action ? (action.follow - action.progress) * 92 : 0) +
    gust * 24;
  const actionKickY = action ? action.recoil * 13 : 0;

  const cloakEdge = `
    M ${(k.shoulderX - 28).toFixed(1)} ${(k.shoulderY - 8).toFixed(1)}
    C ${(k.shoulderX - 84 + dragX * 0.4).toFixed(1)} ${(k.shoulderY + 56).toFixed(1)}
      ${(k.hipX - 146 + dragX * 0.9).toFixed(1)} ${(k.hipY + 42).toFixed(1)}
      ${(k.hipX - 164 + dragX * 1.15).toFixed(1)} ${(k.hipY + 128 + gust2 * 14).toFixed(1)}
  `;
  const cloakD = `${cloakEdge}
    L ${(k.hipX - 118 + dragX * 0.85).toFixed(1)} ${(k.hipY + 112 + gust * 10).toFixed(1)}
    L ${(k.hipX - 96 + dragX * 0.7).toFixed(1)} ${(k.hipY + 152 + gust2 * 12).toFixed(1)}
    Q ${(k.hipX - 36 + dragX * 0.4).toFixed(1)} ${(k.hipY + 136 + gust * 8).toFixed(1)}
      ${(k.hipX + 26).toFixed(1)} ${(k.hipY + 72).toFixed(1)}
    L ${(k.shoulderX + 30).toFixed(1)} ${(k.shoulderY + 8).toFixed(1)}
    Z
  `;
  const cloakFoldD = `
    M ${(k.shoulderX - 20).toFixed(1)} ${(k.shoulderY + 8).toFixed(1)}
    Q ${(k.shoulderX - 72 + dragX * 0.4).toFixed(1)} ${(k.shoulderY + 84).toFixed(1)}
      ${(k.hipX - 120 + dragX * 0.88).toFixed(1)} ${(k.hipY + 110 + gust2 * 10).toFixed(1)}
  `;
  const tasselD = `
    M 2 -142
    Q ${(18 + gust * 18).toFixed(1)} -122 ${(10 + gust2 * 26).toFixed(1)} -92
    Q ${(4 + gust * 14).toFixed(1)} -112 -4 -138
    Z
  `;

  const light = React.useContext(Lighting);
  const rimColor = explicitRim ?? light?.rim ?? SILHOUETTE_COLORS.rimGold;
  const {actor} = TUNABLES;
  const side = Math.tanh(((light?.sunX ?? TUNABLES.sky.sunX * 1920) - k.posX) * k.resolvedFacing / 124);
  const front = 0.53 + side * 0.43;
  const back = 0.53 - side * 0.43;
  const fill = '#080C14';

  return (
    <g
      transform={`translate(${k.posX.toFixed(1)}, ${(k.y + (1 - settle) * 28 + actionKickY).toFixed(1)}) scale(${(k.resolvedFacing * k.scale).toFixed(4)}, ${k.scale.toFixed(4)})`}
      opacity={settle}
    >
      <path d={cloakD} fill="#101929" />
      <path d={cloakEdge} fill="none" stroke={rimColor}
        strokeDasharray="92 18 42 75 65 160" strokeWidth={actor.cloakRimWidth} opacity={back} />
      <path d={`${cloakFoldD} L${k.hipX - 76 + dragX * 0.64} ${k.hipY + 86}Z`} fill="#080e19" />
      <path d={cloakFoldD} stroke={accentColor} strokeWidth={4} fill="none" opacity={actor.liningOpacity} />
      <path d={`M${k.shoulderX - 33} ${k.shoulderY + 8} Q${k.hipX - 49} ${k.hipY - 12} ${k.hipX - 96 + dragX * 0.7} ${k.hipY + 152 + gust2 * 12}
        L${k.hipX - 45} ${k.hipY + 107}Z`} fill="#0a101d" />
      <path d={taperedLimb(k.hipX - 10, k.hipY + 8, k.bKneeX, k.bKneeY, 24, 17)} fill={fill} />
      <circle cx={k.bKneeX} cy={k.bKneeY} r={17} fill={fill} />
      <path d={taperedLimb(k.bKneeX, k.bKneeY, k.bFootX, k.bFootY, 17, 12)} fill={fill} />
      <path d={`M ${k.bKneeX + 10} ${k.bKneeY + 4} L ${k.bFootX + 8} ${k.bFootY - 6}`} stroke={rimColor} strokeWidth={1.35} fill="none" opacity={Math.max(0.28, front * 0.55)} strokeLinecap="round" />
      <path
        d={`M ${(k.bFootX - 12).toFixed(1)} ${(k.bFootY - 12).toFixed(1)} L ${(k.bFootX + 24).toFixed(1)} ${(k.bFootY - 2).toFixed(1)} L ${(k.bFootX + 28).toFixed(1)} ${(k.bFootY + 8).toFixed(1)} L ${(k.bFootX - 14).toFixed(1)} ${(k.bFootY + 8).toFixed(1)} Z`}
        fill={fill}
      />

      <path d={taperedLimb(k.shoulderX - 14, k.shoulderY + 12, k.bElbowX, k.bElbowY, 18, 13)} fill={fill} />
      <circle cx={k.bElbowX} cy={k.bElbowY} r={13} fill={fill} />
      <path d={taperedLimb(k.bElbowX, k.bElbowY, k.bHandX, k.bHandY, 13, 9)} fill={fill} />

      <path
        d={`M ${(k.shoulderX - 40).toFixed(1)} ${(k.shoulderY - 14).toFixed(1)}
            L ${(k.shoulderX + 42).toFixed(1)} ${(k.shoulderY - 8).toFixed(1)}
            L ${(k.hipX + 30).toFixed(1)} ${(k.hipY + 12).toFixed(1)}
            L ${(k.hipX + 44).toFixed(1)} ${(k.hipY + 76).toFixed(1)}
            L ${(k.hipX + 8).toFixed(1)} ${(k.hipY + 68).toFixed(1)}
            L ${(k.hipX - 14).toFixed(1)} ${(k.hipY + 82).toFixed(1)}
            L ${(k.hipX - 42).toFixed(1)} ${(k.hipY + 64).toFixed(1)}
            L ${(k.hipX - 32).toFixed(1)} ${(k.hipY + 12).toFixed(1)} Z`}
        fill={fill}
      />
      <g transform={`translate(${k.shoulderX} ${k.shoulderY})`}>
        <path d="M-55 1Q-24 -28 6 -12L-16 22L-50 16Z M-4 -12Q28 -26 58 4L55 18L22 22Z" fill="#162031" />
        <g fill="none" stroke={rimColor} strokeWidth={actor.shoulderRimWidth}>
          <path d="M-55 1Q-24 -28 6 -12" opacity={back} />
          <path d="M-4 -12Q28 -26 58 4L56 12" opacity={front} />
        </g>
        <path d="M-40 8L-17 21L-29 20Z M45 11L21 24L29 24Z" fill={accentColor} opacity=".68" />
      </g>
      <g transform={`translate(${k.shoulderX} ${k.shoulderY}) rotate(${k.torsoLean})`}>
        <path d="M-42 15L-13 53L36 11L40 40L-6 77L-42 37Z M-38 53L-8 85L39 50L36 65L-9 103Z"
          fill="#101827" />
        <path d="M-34 12L4 61L-18 43Z M36 31L14 53L30 40Z" fill={accentColor} opacity=".25" />
      </g>
      <g transform={`translate(${k.hipX} ${k.hipY}) rotate(${k.torsoLean})`}>
        <path d="M-33 -15L34 -22L32 -8L-32 -1Z M-30 5L-18 4L-24 48Z M24 0L32 3L38 55Z" fill="#1a2230" />
        <path d="M-19 -15L30 -20L31 -17Z" fill={rimColor} opacity={front * 0.62} />
      </g>
      <path d={`M${k.hipX - 35} ${k.hipY - 4} l-34 96 25 -13 2 22 29 -18 18 -91Z`} fill="#101825" />
      <path d={`M${k.hipX - 26} ${k.hipY}l-24 76 16 -12Z`} fill={accentColor} opacity=".18" />
      <path d={taperedLimb(k.hipX + 10, k.hipY + 8, k.fKneeX, k.fKneeY, 25, 18)} fill={fill} />
      <circle cx={k.fKneeX} cy={k.fKneeY} r={18} fill={fill} />
      <path d={taperedLimb(k.fKneeX, k.fKneeY, k.fFootX, k.fFootY, 18, 12)} fill={fill} />
      <path d={`M ${k.fKneeX + 11} ${k.fKneeY + 4} L ${k.fFootX + 9} ${k.fFootY - 5}`} stroke={rimColor} strokeWidth={1.5} fill="none" opacity={Math.max(0.32, front * 0.62)} strokeLinecap="round" />
      <path
        d={`M ${(k.fFootX - 12).toFixed(1)} ${(k.fFootY - 12).toFixed(1)} L ${(k.fFootX + 26).toFixed(1)} ${(k.fFootY - 2).toFixed(1)} L ${(k.fFootX + 30).toFixed(1)} ${(k.fFootY + 8).toFixed(1)} L ${(k.fFootX - 14).toFixed(1)} ${(k.fFootY + 8).toFixed(1)} Z`}
        fill={fill}
      />
      <path d={`M ${(k.fFootX - 10).toFixed(1)} ${(k.fFootY + 6).toFixed(1)} L ${(k.fFootX + 27).toFixed(1)} ${(k.fFootY + 6).toFixed(1)}`} stroke={rimColor} strokeWidth={1.15} fill="none" opacity={Math.max(0.24, front * 0.42)} />

      <g transform={`translate(${k.neckX.toFixed(1)}, ${k.neckY.toFixed(1)}) rotate(${k.headPitch.toFixed(2)})`}>
        <path d="M-36 34L-20 -14L17 -21L28 13L36 35Z" fill={fill} />
        <path d="M-24 -44 C-24 -76 28 -78 32 -44 C34 -22 20 -10 2 -10 C-16 -10 -24 -24 -24 -44 Z" fill={fill} />
        <path d="M-10 -72 C-2 -88 10 -86 14 -70 Z" fill={fill} />
        <path d="M18 -56 L36 -48 L22 -40 Z" fill={fill} />
        <path
          d={`M -20 -54 Q ${(-74 + gust * 18).toFixed(1)} ${(-68 + gust2 * 10).toFixed(1)} ${(-136 + dragX * 0.65 + gust * 22).toFixed(1)} ${(-44 + gust2 * 12).toFixed(1)} Q ${(-78 + gust * 10).toFixed(1)} ${(-48 + gust2 * 6).toFixed(1)} -18 -40 Z`}
          fill={fill}
        />
        <path
          d={`M -18 -44 Q ${(-62 + gust2 * 14).toFixed(1)} ${(-42 + gust * 8).toFixed(1)} ${(-108 + dragX * 0.55).toFixed(1)} ${(-20 + gust * 10).toFixed(1)} Q ${(-62 + gust2 * 8).toFixed(1)} ${(-32).toFixed(1)} -16 -34 Z`}
          fill={fill}
        />
        <path d="M-42 -14Q-9 1 28 -20L34 2Q3 21 -30 15Z" fill="#182332" />
        <path d="M-39 -12Q-6 4 28 -17L30 -14Q11 4 -13 1Z" fill={accentColor} opacity=".44" />
        <path d="M-85 -45Q-57 -51 -8 -89L8 -89Q52 -58 85 -46Q6 -34 -85 -45Z" fill="#101722" />
        <path d="M-84 -45Q-51 -50 -8 -89L-23 -57Z M-53 -44Q32 -57 85 -46Q35 -36 -53 -44Z" fill={fill} />
        <g fill="none" stroke={rimColor} strokeWidth={actor.hatRimWidth}>
          <path d="M-85 -45Q-57 -51 -8 -89" opacity={back} />
          <path d="M-8 -89H8Q52 -58 85 -46L66 -44" opacity={front} />
        </g>
        <path d="M32 -39L29 -27L15 -15L25 -27Z" fill={rimColor} opacity={front} />
      </g>

      <path d={taperedLimb(k.shoulderX + 12, k.shoulderY + 12, k.fElbowX, k.fElbowY, 19, 13)} fill={fill} />
      <circle cx={k.fElbowX} cy={k.fElbowY} r={13} fill={fill} />

      <path d={taperedLimb(k.fElbowX, k.fElbowY, k.fHandX, k.fHandY, 13, 9)} fill="#111927" />
      <path d={`M${k.fKneeX + 12} ${k.fKneeY - 13}q9 7 3 23`}
        stroke={rimColor} strokeWidth={1.35} fill="none" opacity={front * 0.68} />
      <path d={`M${k.fElbowX + 8} ${k.fElbowY - 8}q5 5 2 10`}
        stroke={rimColor} strokeWidth={0.95} fill="none" opacity={front * 0.34} />
      <circle cx={k.fHandX} cy={k.fHandY} r={9} fill={fill} />
      {weapon !== 'none' && (
        <g transform={`translate(${k.fHandX.toFixed(1)}, ${k.fHandY.toFixed(1)}) rotate(${k.weaponAngleDeg.toFixed(2)})`}>
          {weapon === 'halberd' ? (
            <>
              <line x1={0} y1={-165} x2={0} y2={192} stroke={fill} strokeWidth={10} strokeLinecap="round" />
              <rect x={-9} y={-152} width={18} height={14} rx={3} fill={fill} />
              <polygon points="-7,188 7,188 0,206" fill={fill} />
              <path d="M 0 -254 L 13 -194 L 8 -150 L -8 -150 L -13 -194 Z" fill={fill} />
              <path
                d="M 4 -198 Q 64 -188 54 -116 Q 38 -142 18 -144 Q 32 -166 4 -172 Z"
                fill={fill}
              />
              <path d="M -4 -178 L -24 -168 L -4 -158 Z" fill={fill} />
              <path d={tasselD} fill={accentColor} opacity={0.92} />
              <path
                d="M 1 -252 L 12 -194 Q 56 -178 52 -118"
                fill="none"
                stroke={SILHOUETTE_COLORS.steelGlint}
                strokeWidth={actor.bladeRimWidth}
                strokeLinecap="round"
                opacity={0.9}
              />
              <path
                d="M 4 -198 Q 62 -186 54 -116"
                fill="none"
                stroke={rimColor}
                strokeWidth={1.2} opacity={front}
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <line x1={0} y1={-28} x2={0} y2={40} stroke={fill} strokeWidth={10} strokeLinecap="round" />
              <rect x={-14} y={-32} width={28} height={8} rx={3} fill={fill} />
              <path d="M -5 -30 Q 22 -134 10 -228 Q -5 -172 -11 -30 Z" fill={fill} />
              <path
                d="M 10 -228 Q 21 -132 -4 -30"
                fill="none"
                stroke={rimColor}
                strokeWidth={actor.bladeRimWidth}
                strokeLinecap="round"
              />
            </>
          )}
        </g>
      )}
      {clashPose?.active &&
        clashPose.heelDust.map((d, idx) => (
          <circle
            key={idx}
            cx={k.bFootX + d.dx * k.resolvedFacing}
            cy={k.bFootY + d.dy}
            r={d.r}
            fill="#E8B986"
            opacity={d.opacity}
          />
        ))}
    </g>
  );
};
