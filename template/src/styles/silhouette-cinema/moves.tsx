import React from 'react';
import {
  fbm1,
  hashSeed,
  mulberry32,
  SPRING,
  springTo,
  useFilm,
  type ClashReactionPose,
  type DramaPose,
  type ManifestBuilder,
  type StrikePose,
  type WalkPose,
} from '../../core';
import {SILHOUETTE_COLORS} from './palette';

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}

export type SilhouetteSound =
  | 'ember_whoosh'
  | 'blade_unsheathe'
  | 'heartbeat_pulse'
  | 'footstep_gravel'
  | 'chain_snap'
  | 'blade_clash'
  | 'blade_ink_slash'
  | 'thud';

export function emitSilhouetteEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: SilhouetteSound; frame: number; gain?: number; pan?: number; duration?: number}>,
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.65,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}

export interface SilhouetteActorProps {
  readonly idPrefix?: string;
  readonly x?: number;
  readonly y?: number;
  readonly scale?: number;
  readonly facing?: 1 | -1;
  readonly pose?: 'watcher' | 'stride' | 'salute';
  readonly weapon?: 'halberd' | 'blade' | 'none';
  readonly accentColor?: string;
  readonly rimColor?: string;
  readonly enterFrame?: number;
  readonly walkPose?: WalkPose;
  readonly strikePose?: StrikePose;
  readonly dramaPose?: DramaPose;
  readonly clashPose?: ClashReactionPose;
}

function limbEnd(sx: number, sy: number, len: number, degFromDown: number): [number, number] {
  const rad = (degFromDown * Math.PI) / 180;
  return [sx + Math.sin(rad) * len, sy + Math.cos(rad) * len];
}

function taperedLimb(x1: number, y1: number, x2: number, y2: number, w1: number, w2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  return `M ${(x1 + nx * w1).toFixed(1)} ${(y1 + ny * w1).toFixed(1)} L ${(x2 + nx * w2).toFixed(1)} ${(y2 + ny * w2).toFixed(1)} L ${(x2 - nx * w2).toFixed(1)} ${(y2 - ny * w2).toFixed(1)} L ${(x1 - nx * w1).toFixed(1)} ${(y1 - ny * w1).toFixed(1)} Z`;
}

function resolveActorKinematics(
  props: Pick<
    SilhouetteActorProps,
    'x' | 'y' | 'scale' | 'facing' | 'pose' | 'weapon' | 'walkPose' | 'strikePose' | 'dramaPose' | 'clashPose'
  >,
) {
  const x = props.x ?? 1442;
  const y = props.y ?? 848;
  const scale = props.scale ?? 1;
  const pose = props.pose ?? 'watcher';
  const weapon = props.weapon ?? 'halberd';
  const {walkPose, strikePose, dramaPose, clashPose} = props;
  const resolvedFacing: 1 | -1 = props.facing ?? walkPose?.facing ?? -1;

  const hipBobY = walkPose?.hipBobY ?? 0;
  const crouchY = (strikePose?.crouchY ?? 0) + (clashPose?.crouchY ?? 0);
  const breathY = dramaPose?.breathY ?? 0;
  const posX = x + (clashPose?.offsetX ?? 0);

  let torsoLean = 0;
  if (strikePose) torsoLean = strikePose.torsoLeanDeg * resolvedFacing;
  else if (walkPose) torsoLean = walkPose.torsoLeanDeg * resolvedFacing;
  else if (clashPose) torsoLean = clashPose.staggerLeanDeg * resolvedFacing;
  else if (pose === 'stride') torsoLean = 9;
  else if (pose === 'salute') torsoLean = -3;

  const frontThighDeg = strikePose?.frontThighDeg ?? walkPose?.frontThighDeg ?? (pose === 'stride' ? 18 : 11);
  const frontKneeDeg = strikePose?.frontKneeDeg ?? walkPose?.frontKneeDeg ?? (pose === 'stride' ? 20 : 8);
  const backThighDeg = strikePose?.backThighDeg ?? walkPose?.backThighDeg ?? (pose === 'stride' ? -20 : -12);
  const backKneeDeg = strikePose?.backKneeDeg ?? walkPose?.backKneeDeg ?? (pose === 'stride' ? 14 : 6);

  const frontShoulderDeg =
    strikePose?.weaponArmDeg ??
    (clashPose?.active ? clashPose.guardArmDeg : undefined) ??
    walkPose?.frontShoulderDeg ??
    (pose === 'salute' ? -46 : -14);
  const frontElbowDeg =
    strikePose?.weaponElbowDeg ??
    (clashPose?.active ? -34 : undefined) ??
    walkPose?.frontElbowDeg ??
    (pose === 'salute' ? -68 : -26);
  const backShoulderDeg = strikePose?.offArmDeg ?? walkPose?.backShoulderDeg ?? 18;
  const backElbowDeg = walkPose?.backElbowDeg ?? -22;
  const weaponAngleDeg =
    strikePose
      ? 180 - strikePose.weaponAngleDeg + 10
      : clashPose?.active
        ? 18 + Math.max(0, clashPose.staggerLeanDeg * resolvedFacing) * 0.65
        : pose === 'salute'
          ? -6
          : -14;

  const hipX = 0;
  const hipY = -286 + hipBobY + crouchY + breathY;
  const leanRad = (torsoLean * Math.PI) / 180;
  const torsoLen = 224;
  const shoulderX = hipX + Math.sin(leanRad) * torsoLen;
  const shoulderY = hipY - Math.cos(leanRad) * torsoLen;
  const neckX = shoulderX + Math.sin(leanRad) * 32;
  const neckY = shoulderY - Math.cos(leanRad) * 32;
  const headPitch = dramaPose?.headPitchDeg ?? (pose === 'salute' ? -5 : 0);

  const [bKneeX, bKneeY] = limbEnd(hipX - 10, hipY + 8, 142, backThighDeg);
  const [bFootX, bFootY] = limbEnd(bKneeX, bKneeY, 138, backThighDeg - backKneeDeg);
  const [fKneeX, fKneeY] = limbEnd(hipX + 10, hipY + 8, 142, frontThighDeg);
  const [fFootX, fFootY] = limbEnd(fKneeX, fKneeY, 138, frontThighDeg - frontKneeDeg);

  const [bElbowX, bElbowY] = limbEnd(shoulderX - 14, shoulderY + 12, 110, backShoulderDeg + torsoLean * 0.4);
  const [bHandX, bHandY] = limbEnd(bElbowX, bElbowY, 102, backShoulderDeg + backElbowDeg);
  const [fElbowX, fElbowY] = limbEnd(shoulderX + 12, shoulderY + 12, 112, frontShoulderDeg + torsoLean * 0.4);
  const [fHandX, fHandY] = limbEnd(fElbowX, fElbowY, 104, frontShoulderDeg + frontElbowDeg);

  return {
    posX,
    y,
    scale,
    weapon,
    resolvedFacing,
    hipX,
    hipY,
    torsoLean,
    shoulderX,
    shoulderY,
    neckX,
    neckY,
    headPitch,
    bKneeX,
    bKneeY,
    bFootX,
    bFootY,
    fKneeX,
    fKneeY,
    fFootX,
    fFootY,
    bElbowX,
    bElbowY,
    bHandX,
    bHandY,
    fElbowX,
    fElbowY,
    fHandX,
    fHandY,
    weaponAngleDeg,
  };
}

export function evalSilhouetteWeaponWorld(
  props: Pick<
    SilhouetteActorProps,
    'x' | 'y' | 'scale' | 'facing' | 'pose' | 'weapon' | 'walkPose' | 'strikePose' | 'dramaPose' | 'clashPose'
  >,
): {
  readonly handX: number;
  readonly handY: number;
  readonly bladeMidX: number;
  readonly bladeMidY: number;
  readonly tipX: number;
  readonly tipY: number;
} {
  const k = resolveActorKinematics(props);
  const rad = (k.weaponAngleDeg * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  const toWorld = (localY: number): [number, number] => {
    const lx = k.fHandX - localY * sin;
    const ly = k.fHandY + localY * cos;
    return [k.posX + k.resolvedFacing * k.scale * lx, k.y + k.scale * ly];
  };
  const [handX, handY] = [k.posX + k.resolvedFacing * k.scale * k.fHandX, k.y + k.scale * k.fHandY];
  const [bladeMidX, bladeMidY] = toWorld(k.weapon === 'halberd' ? -185 : -135);
  const [tipX, tipY] = toWorld(k.weapon === 'halberd' ? -245 : -224);
  return {handX, handY, bladeMidX, bladeMidY, tipX, tipY};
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
  rimColor = SILHOUETTE_COLORS.rimGold,
  enterFrame = 1,
  walkPose,
  strikePose,
  dramaPose,
  clashPose,
}) => {
  const {frame} = useFilm();
  const settle = enterFrame <= 1 ? 1 : springTo(frame, enterFrame, 0, 1, SPRING.gentle);
  const gust = fbm1(`${idPrefix}:wind`, frame / 18, 2);
  const gust2 = fbm1(`${idPrefix}:wind2`, frame / 14 + 7.4, 2);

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
    gust * 24;

  const cloakD = `
    M ${(k.shoulderX - 28).toFixed(1)} ${(k.shoulderY - 8).toFixed(1)}
    C ${(k.shoulderX - 84 + dragX * 0.4).toFixed(1)} ${(k.shoulderY + 56).toFixed(1)}
      ${(k.hipX - 146 + dragX * 0.9).toFixed(1)} ${(k.hipY + 42).toFixed(1)}
      ${(k.hipX - 164 + dragX * 1.15).toFixed(1)} ${(k.hipY + 128 + gust2 * 14).toFixed(1)}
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

  const bodyFill = '#080C14';

  const renderSkeleton = (fill: string, drawDetail: boolean) => (
    <g>
      <path d={cloakD} fill={fill} />

      <path d={taperedLimb(k.hipX - 10, k.hipY + 8, k.bKneeX, k.bKneeY, 24, 17)} fill={fill} />
      <circle cx={k.bKneeX} cy={k.bKneeY} r={17} fill={fill} />
      <path d={taperedLimb(k.bKneeX, k.bKneeY, k.bFootX, k.bFootY, 17, 12)} fill={fill} />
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
      <path
        d={`M ${(k.shoulderX - 48).toFixed(1)} ${(k.shoulderY - 2).toFixed(1)} Q ${(k.shoulderX - 24).toFixed(1)} ${(k.shoulderY - 28).toFixed(1)} ${(k.shoulderX + 6).toFixed(1)} ${(k.shoulderY - 12).toFixed(1)} L ${(k.shoulderX - 16).toFixed(1)} ${(k.shoulderY + 22).toFixed(1)} Z`}
        fill={fill}
      />
      <path
        d={`M ${(k.shoulderX - 4).toFixed(1)} ${(k.shoulderY - 12).toFixed(1)} Q ${(k.shoulderX + 28).toFixed(1)} ${(k.shoulderY - 26).toFixed(1)} ${(k.shoulderX + 54).toFixed(1)} ${(k.shoulderY + 4).toFixed(1)} L ${(k.shoulderX + 22).toFixed(1)} ${(k.shoulderY + 22).toFixed(1)} Z`}
        fill={fill}
      />

      <path d={taperedLimb(k.hipX + 10, k.hipY + 8, k.fKneeX, k.fKneeY, 25, 18)} fill={fill} />
      <circle cx={k.fKneeX} cy={k.fKneeY} r={18} fill={fill} />
      <path d={taperedLimb(k.fKneeX, k.fKneeY, k.fFootX, k.fFootY, 18, 12)} fill={fill} />
      <path
        d={`M ${(k.fFootX - 12).toFixed(1)} ${(k.fFootY - 12).toFixed(1)} L ${(k.fFootX + 26).toFixed(1)} ${(k.fFootY - 2).toFixed(1)} L ${(k.fFootX + 30).toFixed(1)} ${(k.fFootY + 8).toFixed(1)} L ${(k.fFootX - 14).toFixed(1)} ${(k.fFootY + 8).toFixed(1)} Z`}
        fill={fill}
      />

      <g transform={`translate(${k.neckX.toFixed(1)}, ${k.neckY.toFixed(1)}) rotate(${k.headPitch.toFixed(2)})`}>
        <path d="M -28 36 L -15 -22 L 15 -22 L 28 36 Z" fill={fill} />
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
      </g>

      <path d={taperedLimb(k.shoulderX + 12, k.shoulderY + 12, k.fElbowX, k.fElbowY, 19, 13)} fill={fill} />
      <circle cx={k.fElbowX} cy={k.fElbowY} r={13} fill={fill} />
      <path d={taperedLimb(k.fElbowX, k.fElbowY, k.fHandX, k.fHandY, 13, 9)} fill={fill} />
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
              {drawDetail && (
                <>
                  <path d={tasselD} fill={accentColor} opacity={0.92} />
                  <path
                    d="M 1 -252 L 12 -194 Q 56 -178 52 -118"
                    fill="none"
                    stroke={SILHOUETTE_COLORS.steelGlint}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    opacity={0.9}
                  />
                  <path
                    d="M 4 -198 Q 62 -186 54 -116"
                    fill="none"
                    stroke={rimColor}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />
                </>
              )}
            </>
          ) : (
            <>
              <line x1={0} y1={-28} x2={0} y2={40} stroke={fill} strokeWidth={10} strokeLinecap="round" />
              <rect x={-14} y={-32} width={28} height={8} rx={3} fill={fill} />
              <path d="M -5 -30 Q 22 -134 10 -228 Q -5 -172 -11 -30 Z" fill={fill} />
              {drawDetail && (
                <path
                  d="M 10 -228 Q 21 -132 -4 -30"
                  fill="none"
                  stroke={rimColor}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                />
              )}
            </>
          )}
        </g>
      )}
    </g>
  );

  return (
    <g
      transform={`translate(${k.posX.toFixed(1)}, ${(k.y + (1 - settle) * 28).toFixed(1)}) scale(${(k.resolvedFacing * k.scale).toFixed(4)}, ${k.scale.toFixed(4)})`}
      opacity={settle}
    >
      <g transform="translate(3.5, -2)" opacity={0.9}>
        {renderSkeleton(rimColor, false)}
      </g>
      {renderSkeleton(bodyFill, true)}
      <path d={cloakFoldD} fill="none" stroke={accentColor} strokeWidth={2.8} opacity={0.78} strokeLinecap="round" />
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

export interface TatteredWarBannerProps {
  readonly x?: number;
  readonly y?: number;
  readonly height?: number;
  readonly tiltDeg?: number;
  readonly bannerColor?: string;
  readonly rimColor?: string;
}

export const TatteredWarBanner: React.FC<TatteredWarBannerProps> = ({
  x = 1248,
  y = 824,
  height = 370,
  tiltDeg = 6,
  bannerColor = '#121822',
  rimColor = SILHOUETTE_COLORS.rimGold,
}) => {
  const {frame} = useFilm();
  const w1 = fbm1('sc-banner-1', frame / 10, 2) * 32;
  const w2 = fbm1('sc-banner-2', frame / 8 + 3.1, 2) * 24;
  const w3 = fbm1('sc-banner-3', frame / 11 + 8.7, 2) * 28;
  const topY = -height;

  const flagD = `
    M -8 ${topY + 34}
    Q ${-92 + w1 * 0.45} ${topY + 46 + w2 * 0.2} ${-198 + w1} ${topY + 26 + w3 * 0.35}
    L ${-154 + w2 * 0.7} ${topY + 86 + w1 * 0.25}
    L ${-226 + w3} ${topY + 124 + w2 * 0.4}
    L ${-148 + w1 * 0.6} ${topY + 158}
    L ${-196 + w2} ${topY + 212 + w3 * 0.3}
    Q ${-88 + w3 * 0.4} ${topY + 188} -8 ${topY + 178}
    Z
  `;

  return (
    <g transform={`translate(${x}, ${y}) rotate(${tiltDeg})`}>
      <line x1={0} y1={0} x2={0} y2={topY} stroke="#0B1018" strokeWidth={8} strokeLinecap="round" />
      <line x1={-2.5} y1={0} x2={-2.5} y2={topY + 8} stroke={rimColor} strokeWidth={1.8} opacity={0.72} />
      <polygon points={`0,${topY - 34} 10,${topY + 2} -10,${topY + 2}`} fill="#0B1018" />
      <polyline points={`-9,${topY} 0,${topY - 34} 9,${topY}`} fill="none" stroke={rimColor} strokeWidth={1.6} />
      <line x1={-46} y1={topY + 28} x2={24} y2={topY + 28} stroke="#0B1018" strokeWidth={7} strokeLinecap="round" />
      <path d={flagD} fill={bannerColor} />
      <path
        d={`M -8 ${topY + 34} Q ${-92 + w1 * 0.45} ${topY + 46 + w2 * 0.2} ${-198 + w1} ${topY + 26 + w3 * 0.35}`}
        fill="none"
        stroke={rimColor}
        strokeWidth={2.5}
        opacity={0.82}
        strokeLinecap="round"
      />
      <path
        d={`M ${-196 + w2} ${topY + 212 + w3 * 0.3} Q ${-88 + w3 * 0.4} ${topY + 188} -8 ${topY + 178}`}
        fill="none"
        stroke={rimColor}
        strokeWidth={1.8}
        opacity={0.55}
        strokeLinecap="round"
      />
    </g>
  );
};

export interface EmberFieldProps {
  readonly count?: number;
  readonly seed?: string;
  readonly color?: string;
}

export const EmberField: React.FC<EmberFieldProps> = ({
  count = 36,
  seed = 'silhouette-embers',
  color = '#FFD27A',
}) => {
  const {frame} = useFilm();
  const particles = React.useMemo(() => {
    const rng = mulberry32(hashSeed('ember-field', seed, count));
    return Array.from({length: count}, (_, i) => ({
      x: rng() * 1920,
      y: 90 + rng() * 760,
      r: i < Math.floor(count * 0.22) ? 10 + rng() * 18 : 1.8 + rng() * 3.4,
      bokeh: i < Math.floor(count * 0.22),
      streak: i >= Math.floor(count * 0.22) && i < Math.floor(count * 0.65),
      vx: 1.1 + rng() * 2.2,
      vy: -0.9 - rng() * 1.9,
      phase: rng() * Math.PI * 2,
      alpha: i < Math.floor(count * 0.22) ? 0.1 + rng() * 0.12 : 0.55 + rng() * 0.4,
    }));
  }, [count, seed]);

  return (
    <g>
      {particles.map((e, i) => {
        const ex = (((e.x + frame * e.vx) % 1980) + 1980) % 1980 - 30;
        const ey = (((e.y + frame * e.vy + Math.sin(frame * 0.08 + e.phase) * 10) % 880) + 880) % 880;
        const pulse = 0.72 + 0.28 * Math.sin(frame * 0.1 + e.phase);
        if (e.streak) {
          const tailX = ex - e.vx * 8.5;
          const tailY = ey - e.vy * 8.5;
          return (
            <line
              key={i}
              x1={tailX.toFixed(1)}
              y1={tailY.toFixed(1)}
              x2={ex.toFixed(1)}
              y2={ey.toFixed(1)}
              stroke={color}
              strokeWidth={e.r}
              strokeLinecap="round"
              opacity={e.alpha * pulse}
            />
          );
        }
        return (
          <circle
            key={i}
            cx={ex}
            cy={ey}
            r={e.r}
            fill={e.bokeh ? '#F5B256' : color}
            opacity={e.alpha * pulse}
          />
        );
      })}
    </g>
  );
};

export interface MemoryGlowFigureProps {
  readonly x: number;
  readonly y: number;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly glowColor?: string;
}

export const MemoryGlowFigure: React.FC<MemoryGlowFigureProps> = ({
  x,
  y,
  startFrame,
  endFrame,
  glowColor = '#FFCA6B',
}) => {
  const {frame} = useFilm();
  const uid = safeId(React.useId());
  const auraId = `sc-mem-aura-${uid}`;
  const figId = `sc-mem-fig-${uid}`;
  if (frame < startFrame || frame > endFrame) return null;
  const fadeIn = springTo(frame, startFrame, 0, 1, SPRING.gentle);
  const shimmer = 0.8 + 0.2 * fbm1('sc-mem-shimmer', frame / 20, 2);
  const strideOffset = (1 - fadeIn) * -110;
  return (
    <g transform={`translate(${x + strideOffset}, ${y})`} opacity={fadeIn * shimmer}>
      <defs>
        <radialGradient id={auraId} cx="0.5" cy="0.45" r="0.55">
          <stop offset="0%" stopColor={glowColor} stopOpacity="0.88" />
          <stop offset="55%" stopColor="#E88628" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#E88628" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={figId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF7DF" stopOpacity="0.95" />
          <stop offset="68%" stopColor="#FFE19C" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#E88628" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx={0} cy={-180} rx={170} ry={230} fill={`url(#${auraId})`} />
      <path
        d="M0 -322 C-20 -322 -30 -300 -22 -276 L-12 -262 L-56 -242 Q-74 -180 -82 -74 L-50 -86 L-44 0 L44 0 L50 -86 L82 -74 Q74 -180 56 -242 L12 -262 L22 -276 C30 -300 20 -322 0 -322 Z"
        fill={`url(#${figId})`}
      />
      <path d="M-14 -308 Q-44 -322 -72 -306 Q-46 -298 -16 -296 Z" fill="#FFF7DF" opacity={0.75} />
    </g>
  );
};

export interface ShutterWindowLightProps {
  readonly cx?: number;
  readonly cy?: number;
  readonly radius?: number;
  readonly beamAngle?: number;
}

export const ShutterWindowLight: React.FC<ShutterWindowLightProps> = ({
  cx = 960,
  cy = 340,
  radius = 220,
  beamAngle = 0,
}) => {
  const {frame} = useFilm();
  const uid = safeId(React.useId());
  const beamId = `sc-win-beam-${uid}`;
  const breath = 1 + 0.03 * fbm1('sc-win-breath', frame / 28, 2);
  const r = radius * breath;
  return (
    <g transform={`rotate(${beamAngle}, ${cx}, ${cy})`}>
      <defs>
        <linearGradient id={beamId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DCE8F8" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#1B2A42" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`M${cx - r * 0.55} ${cy + r * 0.65} L${cx - r * 0.55} ${cy - r * 0.25} Q${cx} ${cy - r * 0.95} ${cx + r * 0.55} ${cy - r * 0.25} L${cx + r * 0.55} ${cy + r * 0.65} Z`}
        fill="#C6DCF4"
        opacity={0.18}
      />
      <polygon
        points={`${cx - r * 0.54},${cy + r * 0.65} ${cx + r * 0.54},${cy + r * 0.65} ${cx + r * 1.55},${cy + 560} ${cx - r * 1.55},${cy + 560}`}
        fill={`url(#${beamId})`}
      />
      {[-0.28, 0, 0.28].map((off, idx) => (
        <line
          key={idx}
          x1={cx + r * off}
          y1={cy - r * 0.56}
          x2={cx + r * off}
          y2={cy + r * 0.65}
          stroke="#0B1320"
          strokeWidth={4}
          opacity={0.38}
        />
      ))}
    </g>
  );
};
