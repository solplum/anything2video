import React, {useMemo} from 'react';
import * as THREE from 'three';
import {hashSeed, mulberry32, useFilm} from '../../../core';
import {type PopUpLightPreset} from '../palette';
import {createPaperMaterial, createSharedPaperTextures} from '../paperMaterial';
import {TUNABLES} from '../tunables';

export interface PopUpAtmosphereProps {
  readonly count?: number;
  readonly seed?: string;
  readonly color?: string;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpAtmosphere: React.FC<PopUpAtmosphereProps> = ({
  count = 14,
  seed = 'petals',
  color = '#f4d99e',
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const particles = useMemo(() => {
    const rng = mulberry32(hashSeed('popup-atmo', seed));
    return Array.from({length: count}, (_, i) => ({
      id: i,
      x0: (rng() - 0.5) * 15,
      y0: -0.6 + rng() * 4.4,
      z0: -3.0 + rng() * 5.4,
      speedX: 0.018 + rng() * 0.016,
      speedY: 0.008 + rng() * 0.01,
      phase: rng() * Math.PI * 2,
      size: 0.075 + rng() * 0.055,
    }));
  }, [count, seed]);

  const {geo, mat} = useMemo(() => {
    const paper = createSharedPaperTextures({seed: 'petal-sheet', color: '#f3ead9'});
    return {
      geo: new THREE.BoxGeometry(1, 0.65, 0.14),
      mat: createPaperMaterial({
        color,
        map: paper.map,
        normalMap: paper.normalMap,
        normalScale: TUNABLES.paper.normalScale.thin,
        lightPreset,
      }),
    };
  }, [color, lightPreset]);

  return (
    <group>
      {particles.map((pt) => {
        const px = ((pt.x0 + frame * pt.speedX + 8.5) % 17) - 8.5;
        const py = pt.y0 + Math.sin(frame * 0.045 + pt.phase) * 0.32;
        const pz = pt.z0 + Math.cos(frame * 0.035 + pt.phase) * 0.25;
        return (
          <mesh
            key={pt.id}
            geometry={geo}
            material={mat}
            position={[px, py, pz]}
            rotation={[frame * 0.03 + pt.phase, frame * 0.04, pt.phase]}
            scale={[pt.size, pt.size, pt.size]}
          />
        );
      })}
    </group>
  );
};
