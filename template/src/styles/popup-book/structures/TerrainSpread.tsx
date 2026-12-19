import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mixHex, POPUP_PALETTE, type PopUpLightPreset, shadePaper} from '../palette';
import {createPaperMaterial, createSharedPaperTextures} from '../paperMaterial';
import {printCardTexture} from '../paperPrint';
import {makeRectPoints, makeRoundedRectPoints} from './geometry';
import {buildCardMeshBundle} from './cardMesh';
import {TUNABLES} from '../tunables';

const {paper: stock} = TUNABLES;
const pageWidth = 64;
const pageDepth = 48;

export interface PopUpTerrainSpreadProps {
  readonly baseY?: number;
  readonly lightPreset?: PopUpLightPreset;
  readonly groundColor?: string;
  readonly accentColor?: string;
  readonly stoneColor?: string;
  readonly showBookSpine?: boolean;
}

export const PopUpTerrainSpread: React.FC<PopUpTerrainSpreadProps> = ({
  baseY = -1.35,
  lightPreset = 'golden-hour',
  groundColor = '#dfd1b6',
  accentColor = '#c2ab86',
  stoneColor = '#cabca4',
  showBookSpine = true,
}) => {
  const {groundMat, leftPageMat, rightPageMat, spineMat, pathBundle, terraceBundle} = useMemo(() => {
    const paper = createSharedPaperTextures({seed: 'spread-ground', color: '#f3ead9', unitsPerTile: stock.pageUnitsPerTile});

    // Build an illustrated printed page floor canvas extending well past camera edges.
    const floorPts = makeRectPoints(pageWidth, pageDepth);
    const floorPrint = printCardTexture(floorPts, {
      baseColor: groundColor,
      pxPerUnit: 20,
      seed: 'pop-ground-spread',
      sheet: paper.sheet,
      folds: ['bottom', 'top', 'left', 'right'],
      edgeWidth: 0,
      contactAmount: 0,
      paint: (P) => {
        P.fill(groundColor, 0.03);
        P.layer((g) => {
          // Layered sage moss patches on left and right margins
          g.fillStyle = mixHex(groundColor, '#748464', 0.42);
          g.beginPath();
          g.ellipse(-10.5, 22.0, 9.2, 7.2, 0.18, 0, Math.PI * 2);
          g.fill();
          g.beginPath();
          g.ellipse(11.0, 25.0, 8.8, 6.4, -0.22, 0, Math.PI * 2);
          g.fill();
        });
        P.layer((g) => {
          // Winding courtyard stone runner leading across the stage
          g.fillStyle = stoneColor;
          g.beginPath();
          g.moveTo(-26, 22.2);
          g.bezierCurveTo(-8, 24.4, 7, 21.0, 26, 23.2);
          g.lineTo(26, 26.2);
          g.bezierCurveTo(7, 24.0, -8, 27.2, -26, 25.0);
          g.closePath();
          g.fill();
        });
        if (showBookSpine) {
          P.draw((g) => {
            const w = stock.gutterWidth;
            const crease = g.createLinearGradient(-w, 0, w, 0);
            crease.addColorStop(0, 'rgba(71,49,35,0)');
            crease.addColorStop(0.39, 'rgba(71,49,35,0.12)');
            crease.addColorStop(0.5, 'rgba(61,36,24,0.46)');
            crease.addColorStop(0.62, 'rgba(255,239,195,0.24)');
            crease.addColorStop(1, 'rgba(255,239,195,0)');
            g.fillStyle = crease;
            g.fillRect(-w, 0, w * 2, pageDepth);
          });
        }
      },
    });

    let floorTex: THREE.Texture = paper.map;
    if (floorPrint?.canvas) {
      const t = new THREE.CanvasTexture(floorPrint.canvas);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = stock.anisotropy;
      t.needsUpdate = true;
      floorTex = t;
    }

    // PlaneGeometry's UV spans [0,1], unlike the world-space lids of the extrusions.
    const pageNormal = paper.normalMap?.clone();
    pageNormal?.repeat.set(pageWidth / stock.pageUnitsPerTile, pageDepth / stock.pageUnitsPerTile);
    const gMat = createPaperMaterial({
      color: '#ffffff',
      map: floorTex,
      normalMap: pageNormal,
      normalScale: stock.normalScale.page,
      lightPreset,
    });
    const lMat = createPaperMaterial({
      color: shadePaper(groundColor, -0.05),
      map: paper.map,
      normalMap: paper.normalMap,
      normalScale: stock.normalScale.board,
      lightPreset,
    });
    const rMat = createPaperMaterial({
      color: shadePaper(groundColor, -0.02),
      map: paper.map,
      normalMap: paper.normalMap,
      normalScale: stock.normalScale.board,
      lightPreset,
    });
    const sMat = createPaperMaterial({
      color: POPUP_PALETTE.warmUmber,
      map: paper.map,
      normalMap: paper.normalMap,
      normalScale: stock.normalScale.edge,
      lightPreset,
    });

    const stageDaisPts = makeRoundedRectPoints(11.4, 3.6, 0.32);
    const tBundle = buildCardMeshBundle({
      pts: stageDaisPts,
      thickness: 0.14,
      baseColor: accentColor,
      seed: 'dais-terrace',
      folds: ['bottom', 'top', 'left', 'right'],
      edgeWidth: 0.045,
      contactAmount: 0,
      pxPerUnit: 48,
      lightPreset,
      paint: (P) => {
        P.fill(accentColor, 0.04);
        P.layer((g) => {
          g.fillStyle = shadePaper(accentColor, 0.12);
          g.fillRect(-5.1, 0.35, 10.2, 2.9);
        });
      },
    });

    const innerDaisPts = makeRoundedRectPoints(7.8, 2.2, 0.24);
    const pBundle = buildCardMeshBundle({
      pts: innerDaisPts,
      thickness: 0.11,
      baseColor: stoneColor,
      seed: 'inner-dais',
      folds: ['bottom', 'top', 'left', 'right'],
      edgeWidth: 0.04,
      contactAmount: 0,
      pxPerUnit: 52,
      lightPreset,
      paint: (P) => {
        P.fill(stoneColor, 0.03);
        P.layer((g) => {
          g.fillStyle = mixHex(stoneColor, POPUP_PALETTE.parchment, 0.45);
          for (let sx = -3.2; sx <= 3.2; sx += 0.92) {
            g.fillRect(sx - 0.36, 0.35, 0.72, 1.5);
          }
        });
      },
    });

    return {
      groundMat: gMat,
      leftPageMat: lMat,
      rightPageMat: rMat,
      spineMat: sMat,
      terraceBundle: tBundle,
      pathBundle: pBundle,
    };
  }, [groundColor, accentColor, stoneColor, lightPreset, showBookSpine]);

  return (
    <group position={[0, baseY, 0]}>
      {/* Main printed storybook spread extending past camera edges */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[pageWidth, pageDepth]} />
        <primitive object={groundMat} attach="material" />
      </mesh>

      {/* Book cover boards & stacked page edges framing the diorama spread */}
      {showBookSpine && (
        <>
          <mesh position={[-16.2, -0.09, 0]} receiveShadow>
            <boxGeometry args={[31.8, 0.16, 36.0]} />
            <primitive object={leftPageMat} attach="material" />
          </mesh>
          <mesh position={[16.2, -0.09, 0]} receiveShadow>
            <boxGeometry args={[31.8, 0.16, 36.0]} />
            <primitive object={rightPageMat} attach="material" />
          </mesh>
          <mesh position={[0, -0.19, 0]} receiveShadow>
            <boxGeometry args={[66.0, 0.14, 38.0]} />
            <primitive object={spineMat} attach="material" />
          </mesh>
        </>
      )}

      {/* Stepped cardstock courtyard dais */}
      <mesh
        position={[0, 0.07, -1.75]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={terraceBundle.geometry}
        material={terraceBundle.materials}
        castShadow
        receiveShadow
      />
      <mesh
        position={[0, 0.17, -0.78]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={pathBundle.geometry}
        material={pathBundle.materials}
        castShadow
        receiveShadow
      />
    </group>
  );
};
