import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useFilm} from '../../../core';
import {actionAt, type ChainSpec, evalSeverableChain} from '../../../core/narrative';
import {edgeColorFor, POPUP_PALETTE, type PopUpLightPreset} from '../palette';
import {createPaperMaterial, createSharedPaperTextures} from '../paperMaterial';
import {TUNABLES} from '../tunables';

export interface PopUpSealChainProps {
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly z?: number;
  readonly links?: number;
  readonly sag?: number;
  readonly cutIndex?: number;
  readonly cutFrame: number;
  readonly lightPreset?: PopUpLightPreset;
}

export const PopUpSealChain: React.FC<PopUpSealChainProps> = ({
  ax,
  ay,
  bx,
  by,
  z = 0.26,
  links = 14,
  sag = 0.22,
  cutIndex,
  cutFrame,
  lightPreset = 'golden-hour',
}) => {
  const {frame} = useFilm();
  const pxScale = 200;
  const spec: ChainSpec = useMemo(
    () => ({
      ax: ax * pxScale,
      ay: -ay * pxScale,
      bx: bx * pxScale,
      by: -by * pxScale,
      links,
      sag: sag * pxScale,
      ...(cutIndex !== undefined ? {cutIndex} : {}),
      cutFrame,
      gravity: 1120,
    }),
    [ax, ay, bx, by, links, sag, cutIndex, cutFrame]
  );
  const chain = evalSeverableChain(frame, spec);
  const paperContact = actionAt(frame, cutFrame, 'elastic', {
    drive: 4,
    prep: 4,
    settle: 16,
    lag: 2,
    anticipation: 0.04,
  });
  const paperRecoil = paperContact.dt >= 0 ? paperContact.recoil : 0;
  const {linkGeo, shackleGeo, linkMat, shardMat, edgeMat} = useMemo(() => {
    const outer = new THREE.Shape();
    const rx = 0.165;
    const ry = 0.088;
    const cr = 0.068;
    outer.moveTo(-rx + cr, -ry);
    outer.lineTo(rx - cr, -ry);
    outer.absarc(rx - cr, 0, ry, -Math.PI / 2, Math.PI / 2, false);
    outer.lineTo(-rx + cr, ry);
    outer.absarc(-rx + cr, 0, ry, Math.PI / 2, Math.PI * 1.5, false);

    const hole = new THREE.Path();
    const irx = 0.11;
    const iry = 0.04;
    const icr = 0.036;
    hole.moveTo(-irx + icr, -iry);
    hole.absarc(-irx + icr, 0, iry, Math.PI * 1.5, Math.PI / 2, true);
    hole.lineTo(irx - icr, iry);
    hole.absarc(irx - icr, 0, iry, Math.PI / 2, -Math.PI / 2, true);
    outer.holes.push(hole);

    const paper = createSharedPaperTextures({seed: 'chain-paper', color: '#f3ead9'});
    return {
      linkGeo: new THREE.ExtrudeGeometry(outer, {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.01,
        bevelSegments: 2,
      }),
      shackleGeo: new THREE.CylinderGeometry(0.115, 0.115, 0.09, 16),
      linkMat: createPaperMaterial({
        color: '#34445a',
        map: paper.map,
        normalMap: paper.normalMap,
        normalScale: TUNABLES.paper.normalScale.thin,
        lightPreset,
      }),
      shardMat: createPaperMaterial({
        color: POPUP_PALETTE.antiqueGold,
        map: paper.map,
        normalMap: paper.normalMap,
        normalScale: TUNABLES.paper.normalScale.card,
        lightPreset,
      }),
      edgeMat: createPaperMaterial({
        color: edgeColorFor('#2e3a4d'),
        map: paper.map,
        normalMap: paper.normalMap,
        normalScale: TUNABLES.paper.normalScale.edge,
        lightPreset,
      }),
    };
  }, [lightPreset]);

  return (
    <group
      position={[paperRecoil * 0.035, -paperRecoil * 0.052, 0]}
      rotation={[0, 0, paperRecoil * 0.16]}
    >
      {([
        [ax, ay],
        [bx, by],
      ] as const).map(([px, py], i) => (
        <mesh
          key={`anchor-${i}`}
          geometry={shackleGeo}
          position={[px, py, z + 0.025]}
          rotation={[Math.PI / 2, 0, 0]}
          material={shardMat}
          castShadow
          receiveShadow
        />
      ))}
      {chain.links.map((lk, idx) => (
        <mesh
          key={idx}
          geometry={linkGeo}
          position={[lk.x / pxScale, -lk.y / pxScale, z + (lk.side === 'shard' ? 0.14 : (idx % 2) * 0.025)]}
          rotation={[idx % 2 === 0 ? 0.18 : -0.18, 0, -(lk.angleDeg * Math.PI) / 180]}
          scale={lk.side === 'shard' ? [0.46, 0.46, 0.65] : [1, 1, 1]}
          material={lk.side === 'shard' ? shardMat : [linkMat, edgeMat]}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
};
