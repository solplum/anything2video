import type {ClashReactionPose, DramaPose, StrikePose, WalkPose} from '../../../core';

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
  /** Optional authored contact for a short body/costume action clock. */
  readonly actionContactFrame?: number;
  readonly walkPose?: WalkPose;
  readonly strikePose?: StrikePose;
  readonly dramaPose?: DramaPose;
  readonly clashPose?: ClashReactionPose;
}

function limbEnd(sx: number, sy: number, len: number, degFromDown: number): [number, number] {
  const rad = (degFromDown * Math.PI) / 180;
  return [sx + Math.sin(rad) * len, sy + Math.cos(rad) * len];
}

export function resolveActorKinematics(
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
