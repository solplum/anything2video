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
  events: ReadonlyArray<{type: SilhouetteSound; frame: number; gain?: number; pan?: number; duration?: number}>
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

function taperedLimb(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w1: number,
  w2: number
): string {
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
  >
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

  const frontThighDeg = strikePose?.frontThighDeg ?? walkPose?.frontThighDeg ?? (pose === 'stride' ? 18 : 10);
  const frontKneeDeg = strikePose?.frontKneeDeg ?? walkPose?.frontKneeDeg ?? (pose === 'stride' ? 20 : 6);
  const backThighDeg = strikePose?.backThighDeg ?? walkPose?.backThighDeg ?? (pose === 'stride' ? -20 : -11);
  const backKneeDeg = strikePose?.backKneeDeg ?? walkPose?.backKneeDeg ?? (pose === 'stride' ? 14 : 6);

  // When parrying in clashPose, guardArmDeg > 0 points forward (+x) toward the incoming strike.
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
  >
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
    M ${(k.shoulderX - 24).toFixed(1)} ${(k.shoulderY - 10).toFixed(1)}
    Q ${(k.shoulderX - 72 + dragX * 0.4).toFixed(1)} ${(k.shoulderY + 95).toFixed(1)} ${(k.hipX - 128 + dragX).toFixed(1)} ${(k.hipY + 112 + gust2 * 14).toFixed(1)}
    Q ${(k.hipX - 42 + dragX * 0.45).toFixed(1)} ${(k.hipY + 132 + gust * 10).toFixed(1)} ${(k.hipX + 26).toFixed(1)} ${(k.hipY + 62).toFixed(1)}
    L ${(k.shoulderX + 30).toFixed(1)} ${(k.shoulderY + 8).toFixed(1)}
    Z
  `;
  const innerLiningD = `
    M ${(k.shoulderX - 18).toFixed(1)} ${(k.shoulderY + 2).toFixed(1)}
    Q ${(k.shoulderX - 58 + dragX * 0.35).toFixed(1)} ${(k.shoulderY + 98).toFixed(1)} ${(k.hipX - 108 + dragX * 0.85).toFixed(1)} ${(k.hipY + 104 + gust2 * 10).toFixed(1)}
    Q ${(k.hipX - 46 + dragX * 0.4).toFixed(1)} ${(k.hipY + 114).toFixed(1)} ${(k.hipX - 4).toFixed(1)} ${(k.hipY + 46).toFixed(1)}
    Z
  `;

  const haloId = `${idPrefix}-halo`;

  const renderSkeleton = (fill: string, strokeCol: string | null) => (
    <g>
      <path d={cloakD} fill={fill} />
      <path d={taperedLimb(k.hipX - 10, k.hipY + 8, k.bKneeX, k.bKneeY, 22, 15)} fill={fill} />
      <circle cx={k.bKneeX} cy={k.bKneeY} r={15} fill={fill} />
      <path d={taperedLimb(k.bKneeX, k.bKneeY, k.bFootX, k.bFootY, 15, 10)} fill={fill} />
      <ellipse cx={k.bFootX + 8} cy={k.bFootY + 2} rx={16} ry={7} fill={fill} />
      <path d={taperedLimb(k.shoulderX - 14, k.shoulderY + 12, k.bElbowX, k.bElbowY, 16, 12)} fill={fill} />
      <circle cx={k.bElbowX} cy={k.bElbowY} r={12} fill={fill} />
      <path d={taperedLimb(k.bElbowX, k.bElbowY, k.bHandX, k.bHandY, 12, 8)} fill={fill} />

      <path
        d={`M ${(k.shoulderX - 36).toFixed(1)} ${(k.shoulderY - 12).toFixed(1)} L ${(k.shoulderX + 38).toFixed(1)} ${(k.shoulderY - 8).toFixed(1)} L ${(k.hipX + 28).toFixed(1)} ${(k.hipY + 16).toFixed(1)} L ${(k.hipX - 30).toFixed(1)} ${(k.hipY + 16).toFixed(1)} Z`}
        fill={fill}
      />
      <circle cx={k.hipX} cy={k.hipY + 8} r={24} fill={fill} />
      <circle cx={k.shoulderX} cy={k.shoulderY + 8} r={22} fill={fill} />

      <path d={taperedLimb(k.hipX + 10, k.hipY + 8, k.fKneeX, k.fKneeY, 23, 16)} fill={fill} />
      <circle cx={k.fKneeX} cy={k.fKneeY} r={16} fill={fill} />
      <path d={taperedLimb(k.fKneeX, k.fKneeY, k.fFootX, k.fFootY, 16, 10)} fill={fill} />
      <ellipse cx={k.fFootX + 8} cy={k.fFootY + 2} rx={17} ry={7} fill={fill} />

      <g transform={`translate(${k.neckX.toFixed(1)}, ${k.neckY.toFixed(1)}) rotate(${k.headPitch.toFixed(2)})`}>
        <rect x={-11} y={-20} width={22} height={28} rx={8} fill={fill} />
        <ellipse cx={4} cy={-44} rx={27} ry={31} fill={fill} />
        <path d="M -8 -72 L 6 -92 L 16 -70 Z" fill={fill} />
        <path
          d={`M -20 -52 Q ${(-78 + gust * 18).toFixed(1)} ${(-68 + gust2 * 10).toFixed(1)} ${(-148 + dragX * 0.7 + gust * 24).toFixed(1)} ${(-38 + gust2 * 14).toFixed(1)} Q ${(-84 + gust * 10).toFixed(1)} ${(-44 + gust2 * 6).toFixed(1)} -18 -36 Z`}
          fill={fill}
        />
      </g>

      <path d={taperedLimb(k.shoulderX + 12, k.shoulderY + 12, k.fElbowX, k.fElbowY, 17, 12)} fill={fill} />
      <circle cx={k.fElbowX} cy={k.fElbowY} r={12} fill={fill} />
      <path d={taperedLimb(k.fElbowX, k.fElbowY, k.fHandX, k.fHandY, 12, 9)} fill={fill} />
      <circle cx={k.fHandX} cy={k.fHandY} r={10} fill={fill} />

      {weapon !== 'none' && (
        <g transform={`translate(${k.fHandX.toFixed(1)}, ${k.fHandY.toFixed(1)}) rotate(${k.weaponAngleDeg.toFixed(2)})`}>
          {weapon === 'halberd' ? (
            <>
              <line x1={0} y1={-155} x2={0} y2={225} stroke={fill} strokeWidth={11} strokeLinecap="round" />
              <path d="M 0 -248 L 16 -170 L 0 -150 L -14 -172 Z" fill={fill} />
              <path d="M 3 -202 Q 48 -174 28 -118 Q 14 -146 2 -156 Z" fill={fill} />
              {strokeCol && (
                <path d="M 3 -242 L 15 -170 Q 44 -156 28 -118" fill="none" stroke={strokeCol} strokeWidth={2.6} strokeLinecap="round" />
              )}
            </>
          ) : (
            <>
              <line x1={0} y1={-28} x2={0} y2={38} stroke={fill} strokeWidth={10} strokeLinecap="round" />
              <path d="M -5 -28 Q 20 -132 10 -226 Q -4 -170 -10 -28 Z" fill={fill} />
              {strokeCol && (
                <path d="M 10 -226 Q 19 -130 -4 -28" fill="none" stroke={strokeCol} strokeWidth={2.6} strokeLinecap="round" />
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
      <defs>
        <radialGradient id={haloId} cx="0.5" cy="0.45" r="0.5">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.34" />
          <stop offset="55%" stopColor="#E86B1A" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#E86B1A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={-6} cy={-340} rx={240} ry={285} fill={`url(#${haloId})`} />
      <g transform="translate(-4, -3)" opacity={0.94}>
        {renderSkeleton(rimColor, null)}
      </g>
      {renderSkeleton('#0B121B', rimColor)}
      <path d={innerLiningD} fill={accentColor} opacity={0.9} />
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
      r: i < Math.floor(count * 0.28) ? 14 + rng() * 28 : 2.2 + rng() * 4.2,
      bokeh: i < Math.floor(count * 0.28),
      vx: 0.7 + rng() * 1.5,
      vy: -0.6 - rng() * 1.5,
      phase: rng() * Math.PI * 2,
      alpha: i < Math.floor(count * 0.28) ? 0.12 + rng() * 0.16 : 0.45 + rng() * 0.45,
    }));
  }, [count, seed]);

  return (
    <g>
      {particles.map((e, i) => {
        const ex = (((e.x + frame * e.vx) % 1980) + 1980) % 1980 - 30;
        const ey = (((e.y + frame * e.vy) % 880) + 880) % 880;
        const pulse = 0.72 + 0.28 * Math.sin(frame * 0.1 + e.phase);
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
  if (frame < startFrame || frame > endFrame) return null;
  const fadeIn = springTo(frame, startFrame, 0, 1, SPRING.gentle);
  const shimmer = 0.8 + 0.2 * fbm1('sc-mem-shimmer', frame / 20, 2);
  const strideOffset = (1 - fadeIn) * -110;
  return (
    <g transform={`translate(${x + strideOffset}, ${y})`} opacity={fadeIn * shimmer}>
      <defs>
        <radialGradient id="sc-mem-aura" cx="0.5" cy="0.45" r="0.55">
          <stop offset="0%" stopColor={glowColor} stopOpacity="0.88" />
          <stop offset="55%" stopColor="#E88628" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#E88628" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={-180} rx={170} ry={230} fill="url(#sc-mem-aura)" />
      <path
        d="M0 -318 C-24 -318 -34 -296 -26 -270 L-56 -225 L-76 -110 L-44 -110 L-36 -10 L36 -10 L44 -110 L76 -110 L56 -225 L26 -270 C34 -296 24 -318 0 -318 Z"
        fill="#FFF3D2"
        opacity={0.82}
      />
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
  const breath = 1 + 0.03 * fbm1('sc-win-breath', frame / 28, 2);
  return (
    <g transform={`rotate(${beamAngle}, ${cx}, ${cy})`}>
      <defs>
        <linearGradient id="sc-win-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DCE8F8" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#1B2A42" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cy} r={radius * breath} fill="#C6DCF4" opacity={0.22} />
      <polygon
        points={`${cx - radius * 0.72},${cy} ${cx + radius * 0.72},${cy} ${cx + radius * 1.9},${cy + 580} ${cx - radius * 1.9},${cy + 580}`}
        fill="url(#sc-win-beam)"
      />
      <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke="#0B1320" strokeWidth={8} />
      <line x1={cx} y1={cy - radius} x2={cx} y2={cy + radius} stroke="#0B1320" strokeWidth={8} />
    </g>
  );
};
