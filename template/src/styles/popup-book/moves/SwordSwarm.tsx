import React, {useMemo} from 'react';
import {SPRING, springTo, useFilm} from '../../../core';
import {type StrikePose} from '../../../core/narrative';
import {POPUP_PALETTE, type PopUpLightPreset} from '../palette';
import {buildCardMeshBundle} from '../structures/cardMesh';
import {makeSwordPoints} from './figureParts';

export interface PopUpSwordSwarmProps {
  readonly count?: number;
  readonly enterFrame?: number;
  readonly strikePose?: StrikePose;
  readonly targetPos?: readonly [number, number, number];
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpSwordSwarm: React.FC<PopUpSwordSwarmProps> = ({
  count = 10,
  enterFrame = 1,
  strikePose,
  targetPos = [1.8, 0.2, 0.25],
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const pop = springTo(frame, enterFrame, 0, 1, SPRING.snappy);
  const bundle = useMemo(
    () =>
      buildCardMeshBundle({
        pts: makeSwordPoints(),
        thickness: 0.05,
        baseColor: POPUP_PALETTE.antiqueGold,
        seed: 'swarm-gold-sword',
        folds: [],
        edgeWidth: 0.04,
        lightPreset,
        pxPerUnit: 88,
        paint: (P) => {
          P.fill(POPUP_PALETTE.antiqueGold, 0.06);
          P.layer((g) => {
            g.fillStyle = POPUP_PALETTE.cream;
            g.fillRect(-0.03, -0.32, 0.06, 0.94);
            g.fillStyle = POPUP_PALETTE.cinnabar;
            g.fillRect(-0.22, -0.48, 0.44, 0.08);
          });
        },
      }),
    [lightPreset]
  );

  const drive =
    strikePose?.phase === 'slash'
      ? 0.55
      : strikePose?.phase === 'impact' || strikePose?.phase === 'followThrough'
        ? 0.88
        : 0;

  return (
    <group scale={[pop, pop, pop]}>
      {Array.from({length: count}, (_, i) => {
        const side = i < Math.ceil(count / 2) ? -1 : 1;
        const k = i % Math.max(1, Math.ceil(count / 2));
        const ampX = strikePose ? 0.16 : 0.2;
        const ampY = strikePose ? 0.14 : 0.18;
        const baseX = side * (1.75 + k * 0.62) + Math.cos(frame * 0.05 + i * 0.75) * ampX;
        const baseY = 0.85 + (k % 3) * 0.75 + Math.sin(frame * 0.08 + i * 0.75) * ampY;
        const baseZ = 0.45 + (k % 2) * 0.7;
        const xOff = baseX + (targetPos[0] - baseX) * drive * 0.65;
        const yOff = baseY + (targetPos[1] - baseY) * drive * 0.5;
        const zOff = baseZ + (targetPos[2] - baseZ) * drive * 0.4;
        const sc = 0.72 + (k % 3) * 0.14;
        const aimAng =
          drive > 0.05
            ? Math.atan2(targetPos[1] - yOff, targetPos[0] - xOff) - Math.PI / 2
            : side > 0
              ? -0.35
              : 0.35;
        return (
          <mesh
            key={i}
            geometry={bundle.geometry}
            material={bundle.materials}
            position={[xOff, yOff, zOff]}
            rotation={[0.2, 0.25, aimAng]}
            scale={[sc, sc, sc]}
            castShadow
            receiveShadow
          />
        );
      })}
    </group>
  );
};
