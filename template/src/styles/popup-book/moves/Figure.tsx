import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useFilm} from '../../../core';
import {POPUP_PALETTE} from '../palette';
import {evalPopUpHingeAngle} from '../structures/Cards';
import {type PopUpFigureProps, resolvePopUpRig, SWORD_MESH_OFFSET_Y, SWORD_MESH_SCALE, WEAPON_LOCAL_Z} from './rig';
import {makeFigureParts} from './figureParts';

export const PopUpFigure: React.FC<PopUpFigureProps> = (props) => {
  const {
    enterFrame = 1,
    bodyHex = POPUP_PALETTE.slateIndigo,
    accentHex = POPUP_PALETTE.antiqueGold,
    showHalo = true,
    strikePose,
    clashPose,
    lightPreset = 'golden-hour',
  } = props;
  const {frame} = useFilm();
  const rig = resolvePopUpRig(props);
  const {angle: hinge} = evalPopUpHingeAngle(frame, enterFrame, 0, -Math.PI * 0.44);
  const cloakWave = Math.sin(frame * 0.14 + rig.posX * 0.5) * 0.08;
  const {torso, head, thigh, shin, arm, sash, sword, haloCard} = useMemo(
    () => makeFigureParts(bodyHex, accentHex, lightPreset),
    [bodyHex, accentHex, lightPreset]
  );

  return (
    <group
      position={[rig.posX, rig.posY, rig.posZ]}
      scale={[rig.facing * rig.scale, rig.scale, rig.scale]}
      rotation={[hinge * 0.35, 0, 0]}
    >
      {/* Die-cut scalloped cardstock ring halo behind figure */}
      {showHalo && (
        <mesh position={[0, 0, -0.36]} geometry={haloCard.geometry} material={haloCard.materials} castShadow receiveShadow />
      )}

      {/* Back leg */}
      <group position={[-0.1, rig.hipY, -0.095]} rotation={[0, 0, rig.bThighRad]}>
        <mesh geometry={thigh.geometry} material={thigh.materials} castShadow receiveShadow />
        <group position={[0, -0.5, 0.01]} rotation={[0, 0, rig.bKneeRad]}>
          <mesh geometry={shin.geometry} material={shin.materials} castShadow receiveShadow />
        </group>
      </group>

      {/* Back arm */}
      <group
        position={[rig.shoulderX - 0.1, rig.shoulderY, -0.115]}
        rotation={[0, 0, rig.bShoulderRad + rig.torsoLeanRad * 0.4]}
      >
        <mesh geometry={arm.geometry} material={arm.materials} castShadow receiveShadow />
        <group position={[0, -0.35, 0]} rotation={[0, 0, rig.bElbowRad]}>
          <mesh geometry={arm.geometry} material={arm.materials} castShadow receiveShadow />
        </group>
      </group>

      {/* Torso + folded sash */}
      <group position={[0, rig.hipY, 0]} rotation={[0, 0, -rig.torsoLeanRad]}>
        <mesh geometry={torso.geometry} material={torso.materials} castShadow receiveShadow />
        <mesh
          position={[-0.18, 0.12, -0.065]}
          rotation={[0, 0, 0.28 + cloakWave]}
          geometry={sash.geometry}
          material={sash.materials}
          castShadow
          receiveShadow
        />
      </group>

      {/* Head */}
      <group position={[rig.shoulderX, rig.shoulderY + 0.08, 0.025]} rotation={[0, 0, rig.headPitchRad]}>
        <mesh geometry={head.geometry} material={head.materials} castShadow receiveShadow />
      </group>

      {/* Front leg */}
      <group position={[0.1, rig.hipY, 0.095]} rotation={[0, 0, rig.fThighRad]}>
        <mesh geometry={thigh.geometry} material={thigh.materials} castShadow receiveShadow />
        <group position={[0, -0.5, 0.01]} rotation={[0, 0, rig.fKneeRad]}>
          <mesh geometry={shin.geometry} material={shin.materials} castShadow receiveShadow />
        </group>
      </group>

      {/* Front arm */}
      <group
        position={[rig.shoulderX + 0.05, rig.shoulderY - 0.04, 0.135]}
        rotation={[0, 0, rig.fShoulderRad + rig.torsoLeanRad * 0.4]}
      >
        <mesh geometry={arm.geometry} material={arm.materials} castShadow receiveShadow />
        <group position={[0, -0.35, 0.02]} rotation={[0, 0, rig.fElbowRad]}>
          <mesh geometry={arm.geometry} material={arm.materials} castShadow receiveShadow />
        </group>
      </group>

      {rig.weapon !== 'none' && (
        <group position={[rig.fHandX, rig.fHandY, WEAPON_LOCAL_Z]} rotation={[0, 0, rig.weaponRad]}>
          <mesh
            position={[0, SWORD_MESH_OFFSET_Y, 0]}
            scale={[SWORD_MESH_SCALE, SWORD_MESH_SCALE, SWORD_MESH_SCALE]}
            geometry={sword.geometry}
            material={sword.materials}
            castShadow
            receiveShadow
          />
        </group>
      )}

      {/* Paper-cut slash ribbon & confetti sparks */}
      {strikePose?.slashTrail.visible && (
        <mesh
          position={[rig.fHandX, rig.fHandY, 0.24]}
          rotation={[0, 0, ((strikePose.slashTrail.startDeg + strikePose.slashTrail.endDeg) * Math.PI) / 360]}
        >
          <ringGeometry args={[0.72, 1.06, 24, 1, 0, Math.PI * 0.95]} />
          <meshBasicMaterial
            color="#fff3d4"
            transparent
            opacity={strikePose.slashTrail.opacity * 0.72}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {strikePose && strikePose.impactIntensity > 0.02 && (
        <group
          position={[
            rig.fHandX - Math.sin(rig.weaponRad) * 0.62,
            rig.fHandY + Math.cos(rig.weaponRad) * 0.62,
            0.27,
          ]}
        >
          {strikePose.sparks.slice(0, 10).map((sp, i) => {
            const rad = (sp.angleDeg * Math.PI) / 180;
            const rDist = sp.len * 0.014 * (1.2 - strikePose.impactIntensity * 0.4);
            return (
              <mesh
                key={i}
                position={[Math.cos(rad) * rDist, -Math.sin(rad) * rDist, 0]}
                rotation={[0, 0, -rad]}
              >
                <boxGeometry args={[0.24, 0.04, 0.035]} />
                <meshBasicMaterial color={sp.hot ? '#fff8e8' : '#f0b84b'} transparent opacity={sp.opacity} />
              </mesh>
            );
          })}
        </group>
      )}

      {clashPose?.active && clashPose.flash > 0.05 && (
        <mesh position={[0, 1.3, 0.24]}>
          <sphereGeometry args={[0.34 * clashPose.flash, 12, 12]} />
          <meshBasicMaterial color="#fff3d6" transparent opacity={clashPose.flash * 0.62} />
        </mesh>
      )}
    </group>
  );
};
