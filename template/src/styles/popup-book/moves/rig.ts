import {type ClashReactionPose, type DramaPose, type StrikePose, type WalkPose} from '../../../core/narrative';
import {type PopUpLightPreset} from '../palette';

export interface PopUpFigureProps {
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly scale?: number;
  readonly facing?: 1 | -1;
  readonly enterFrame?: number;
  readonly weapon?: 'sword' | 'halberd' | 'none';
  readonly bodyHex?: string;
  readonly accentHex?: string;
  readonly showHalo?: boolean;
  readonly walkPose?: WalkPose;
  readonly strikePose?: StrikePose;
  readonly dramaPose?: DramaPose;
  readonly clashPose?: ClashReactionPose;
  readonly lightPreset?: PopUpLightPreset;
}

interface ResolvedPopUpRig {
  readonly posX: number;
  readonly posY: number;
  readonly posZ: number;
  readonly scale: number;
  readonly facing: 1 | -1;
  readonly weapon: 'sword' | 'halberd' | 'none';
  readonly hipY: number;
  readonly torsoLeanRad: number;
  readonly shoulderX: number;
  readonly shoulderY: number;
  readonly headPitchRad: number;
  readonly fThighRad: number;
  readonly fKneeRad: number;
  readonly bThighRad: number;
  readonly bKneeRad: number;
  readonly fShoulderRad: number;
  readonly fElbowRad: number;
  readonly bShoulderRad: number;
  readonly bElbowRad: number;
  readonly fHandX: number;
  readonly fHandY: number;
  readonly weaponRad: number;
}

const RIG_SCALE = 0.0046;

function limbEnd(sx: number, sy: number, len: number, degFromDown: number): [number, number] {
  const rad = (degFromDown * Math.PI) / 180;
  return [sx + Math.sin(rad) * len, sy - Math.cos(rad) * len];
}

export function resolvePopUpRig(props: PopUpFigureProps): ResolvedPopUpRig {
  const x = props.x ?? 0;
  const y = props.y ?? -1.32;
  const z = props.z ?? 0.25;
  const scale = props.scale ?? 1;
  const facing: 1 | -1 = props.facing ?? props.walkPose?.facing ?? 1;
  const weapon = props.weapon ?? 'sword';

  const hipBobY = -(props.walkPose?.hipBobY ?? 0) * RIG_SCALE;
  const crouchY = -((props.strikePose?.crouchY ?? 0) + (props.clashPose?.crouchY ?? 0)) * RIG_SCALE;
  const breathY = -(props.dramaPose?.breathY ?? 0) * RIG_SCALE * 0.8;
  const posX = x + (props.clashPose?.offsetX ?? 0) * RIG_SCALE;

  let torsoLeanDeg = 0;
  if (props.strikePose) torsoLeanDeg = props.strikePose.torsoLeanDeg * facing;
  else if (props.walkPose) torsoLeanDeg = props.walkPose.torsoLeanDeg * facing;
  else if (props.clashPose?.active) torsoLeanDeg = props.clashPose.staggerLeanDeg * facing;

  const fThighDeg = props.strikePose?.frontThighDeg ?? props.walkPose?.frontThighDeg ?? 10;
  const fKneeDeg = props.strikePose?.frontKneeDeg ?? props.walkPose?.frontKneeDeg ?? 8;
  const bThighDeg = props.strikePose?.backThighDeg ?? props.walkPose?.backThighDeg ?? -12;
  const bKneeDeg = props.strikePose?.backKneeDeg ?? props.walkPose?.backKneeDeg ?? 8;

  const hasClashGuard = Boolean(props.clashPose);
  const fShoulderDeg =
    props.strikePose?.weaponArmDeg ??
    (hasClashGuard ? props.clashPose!.guardArmDeg : undefined) ??
    props.walkPose?.frontShoulderDeg ??
    16;
  const fElbowDeg =
    props.strikePose?.weaponElbowDeg ??
    (hasClashGuard ? -36 : undefined) ??
    props.walkPose?.frontElbowDeg ??
    -24;
  const bShoulderDeg = props.strikePose?.offArmDeg ?? props.walkPose?.backShoulderDeg ?? -18;
  const bElbowDeg = props.walkPose?.backElbowDeg ?? -20;

  const weaponAngleDeg = props.strikePose
    ? 180 - props.strikePose.weaponAngleDeg + 10
    : props.clashPose?.active
      ? -18 + Math.max(0, props.clashPose.staggerLeanDeg * facing) * 0.55
      : hasClashGuard
        ? -18
        : 14;

  const torsoLeanRad = (torsoLeanDeg * Math.PI) / 180;
  const fThighRad = (fThighDeg * Math.PI) / 180;
  const fKneeRad = (-fKneeDeg * Math.PI) / 180;
  const bThighRad = (bThighDeg * Math.PI) / 180;
  const bKneeRad = (-bKneeDeg * Math.PI) / 180;
  const plantedDrop = Math.max(
    0.5 * Math.cos(fThighRad) + 0.52 * Math.cos(fThighRad + fKneeRad),
    0.5 * Math.cos(bThighRad) + 0.52 * Math.cos(bThighRad + bKneeRad)
  );
  const hipY = Math.max(0.75, plantedDrop - 0.03 / Math.max(0.25, scale) + hipBobY + crouchY + breathY);
  const torsoLen = 0.78;
  const shoulderX = Math.sin(torsoLeanRad) * torsoLen;
  const shoulderY = hipY + Math.cos(torsoLeanRad) * torsoLen;

  const [fElbowX, fElbowY] = limbEnd(shoulderX + 0.05, shoulderY - 0.04, 0.36, fShoulderDeg + torsoLeanDeg * 0.4);
  const [fHandX, fHandY] = limbEnd(fElbowX, fElbowY, 0.34, fShoulderDeg + fElbowDeg);

  return {
    posX,
    posY: y,
    posZ: z,
    scale,
    facing,
    weapon,
    hipY,
    torsoLeanRad,
    shoulderX,
    shoulderY,
    headPitchRad: -((props.dramaPose?.headPitchDeg ?? 0) * Math.PI) / 180,
    fThighRad,
    fKneeRad,
    bThighRad,
    bKneeRad,
    fShoulderRad: (fShoulderDeg * Math.PI) / 180,
    fElbowRad: (fElbowDeg * Math.PI) / 180,
    bShoulderRad: (bShoulderDeg * Math.PI) / 180,
    bElbowRad: (bElbowDeg * Math.PI) / 180,
    fHandX,
    fHandY,
    weaponRad: (weaponAngleDeg * Math.PI) / 180,
  };
}

export const SWORD_MESH_OFFSET_Y = 0.48;
export const SWORD_MESH_SCALE = 1.15;
const SWORD_TIP_SHAPE_Y = 0.75;
export const WEAPON_LOCAL_Z = 0.21;

export function evalPopUpWeaponWorld(props: PopUpFigureProps): {
  readonly handPos: [number, number, number];
  readonly bladeMidPos: [number, number, number];
  readonly tipPos: [number, number, number];
} {
  const rig = resolvePopUpRig(props);
  const toWorld = (localY: number): [number, number, number] => {
    const lx = rig.fHandX - localY * Math.sin(rig.weaponRad);
    const ly = rig.fHandY + localY * Math.cos(rig.weaponRad);
    return [rig.posX + rig.facing * rig.scale * lx, rig.posY + rig.scale * ly, rig.posZ + rig.scale * WEAPON_LOCAL_Z];
  };
  const midLocal = rig.weapon === 'halberd' ? 0.84 : SWORD_MESH_OFFSET_Y + 0.14;
  const tipLocal = rig.weapon === 'halberd' ? 1.15 : SWORD_MESH_OFFSET_Y + SWORD_MESH_SCALE * SWORD_TIP_SHAPE_Y;
  return {
    handPos: toWorld(0),
    bladeMidPos: toWorld(midLocal),
    tipPos: toWorld(tipLocal),
  };
}
