import React, {useMemo} from 'react';
import {useFilm} from '../../../core';
import {type PopUpLightPreset} from '../palette';
import {type PaintCardContext, type Point2D} from '../paperPrint';
import {buildCardMeshBundle} from './cardMesh';
import {evalPopUpHingeAngle} from './Cards';

export interface ReliefLayerSpec {
  readonly pts: ReadonlyArray<Point2D>;
  readonly color: string;
  readonly z: number;
  readonly thickness?: number;
  readonly paint?: (p: PaintCardContext) => void;
}

export interface PopUpReliefStackProps {
  readonly layers: ReadonlyArray<ReliefLayerSpec>;
  readonly position?: readonly [number, number, number];
  readonly yaw?: number;
  readonly enterFrame?: number;
  readonly seed?: string | number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpReliefStack: React.FC<PopUpReliefStackProps> = ({
  layers,
  position = [0, 0, 0],
  yaw = 0,
  enterFrame = 1,
  seed = 'relief',
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const {angle, p} = evalPopUpHingeAngle(frame, enterFrame, 0);
  const k = Math.min(1, Math.max(0, p));

  // In the flat pose +Z points up. Pack the layers from the page outward in relief order.
  const folded = useMemo(() => {
    const offsets: number[] = [];
    let top = 0;
    const ordered = layers.map((layer, index) => ({...layer, index})).sort((a, b) => a.z - b.z);
    for (const {index, thickness = 0.072} of ordered) {
      offsets[index] = top + thickness / 2;
      top += thickness + 0.002;
    }
    return offsets;
  }, [layers]);

  const bundles = useMemo(
    () =>
      layers.map((layer, idx) =>
        buildCardMeshBundle({
          pts: layer.pts,
          thickness: layer.thickness ?? 0.072,
          baseColor: layer.color,
          paint: layer.paint,
          seed: `${seed}-${idx}`,
          lightPreset,
          pxPerUnit: 76,
          edgeWidth: 0.052,
        })
      ),
    [layers, seed, lightPreset]
  );

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, yaw, 0]}>
      <group rotation={[angle, 0, 0]}>
        {bundles.map((b, idx) => (
          <mesh
            key={idx}
            position={[0, 0, folded[idx] * (1 - k) + layers[idx].z * k]}
            geometry={b.geometry}
            material={b.materials}
            castShadow
            receiveShadow
          />
        ))}
      </group>
    </group>
  );
};
