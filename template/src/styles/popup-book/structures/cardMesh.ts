import * as THREE from 'three';
import {edgeColorFor, mixHex, POPUP_PALETTE, type PopUpLightPreset, shadePaper} from '../palette';
import {createPaperMaterial, createSharedPaperTextures} from '../paperMaterial';
import {type CardBox, computePointsBox, type PaintCardContext, type Point2D, printCardTexture} from '../paperPrint';
import {TUNABLES} from '../tunables';

const {paper: stock} = TUNABLES;
export const CARD_THICKNESS_DEFAULT = 0.078;

// The paper core stays darker than the print even at the peaks of the compressed layers.
function laminatedEdge() {
  const size = 64;
  const rgba = new Uint8Array(4 * size);
  for (let i = 0; i < size; i++) {
    const z = (i + 0.5) / size;
    const layer = 0.5 + 0.5 * Math.cos(6 * Math.PI * z);
    const skin = Math.min(z, 1 - z) < 0.08 ? 1 : 0;
    const value = Math.round(255 * (1 - stock.edge.contrast * (layer + skin)));
    rgba.set([value, value, value, 255], i * 4);
  }
  const map = new THREE.DataTexture(rgba, 1, size);
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const coreMap = laminatedEdge();

function splitExtrudeLids(geo: THREE.ExtrudeGeometry, thickness: number): void {
  const lids = geo.groups.find((g) => g.materialIndex === 0);
  const sides = geo.groups.find((g) => g.materialIndex === 1);
  if (!lids || !sides) return;
  // Only side vertices use thickness UVs. Lid UVs remain in illustration space.
  const {position, uv} = geo.attributes;
  if (thickness > 0) {
    for (let i = sides.start; i < sides.start + sides.count; i++) {
      uv.setY(i, position.getZ(i) / thickness + 0.5);
    }
  }
  geo.clearGroups();
  geo.addGroup(lids.start, lids.count / 2, 2); // back lid (-z)
  geo.addGroup(lids.start + lids.count / 2, lids.count / 2, 0); // front lid (+z)
  geo.addGroup(sides.start, sides.count, 1); // extruded paper stock thickness edge
}

export interface CardMeshSpec {
  readonly pts: ReadonlyArray<Point2D>;
  readonly geomPts?: ReadonlyArray<Point2D>;
  readonly holes?: ReadonlyArray<ReadonlyArray<Point2D>>;
  readonly thickness?: number;
  readonly baseColor?: string;
  readonly paint?: (p: PaintCardContext) => void;
  readonly seed?: string | number;
  readonly pxPerUnit?: number;
  readonly edgeWidth?: number;
  readonly folds?: ReadonlyArray<'bottom' | 'top' | 'left' | 'right'>;
  readonly backMode?: 'kraft' | 'mirror';
  readonly lightPreset?: PopUpLightPreset;
  readonly contactAmount?: number;
  readonly contactHeight?: number;
  readonly toneMultiplier?: number;
  readonly emissive?: string;
  readonly emissiveIntensity?: number;
}

export function buildCardMeshBundle(spec: CardMeshSpec): {
  readonly geometry: THREE.ExtrudeGeometry;
  readonly materials: THREE.MeshLambertMaterial[];
  readonly box: CardBox;
} {
  const {
    pts,
    geomPts,
    holes,
    thickness = CARD_THICKNESS_DEFAULT,
    baseColor = POPUP_PALETTE.parchment,
    paint,
    seed = 1,
    pxPerUnit = 72,
    edgeWidth = 0.055,
    folds = ['bottom'],
    backMode = 'kraft',
    lightPreset = 'golden-hour',
    contactAmount = 0.13,
    contactHeight = 0.36,
    toneMultiplier = 1,
    emissive,
    emissiveIntensity = 0,
  } = spec;

  const shape = new THREE.Shape((geomPts ?? pts).map(([x, y]) => new THREE.Vector2(x, y)));
  if (holes?.length) {
    shape.holes = holes.map((h) => new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {depth: thickness, bevelEnabled: false, curveSegments: 2});
  geometry.translate(0, 0, -thickness / 2);
  splitExtrudeLids(geometry, thickness);

  const paper = createSharedPaperTextures({seed: 'popup-base', color: '#f3ead9'});
  const frontPrint = printCardTexture(pts, {
    paint,
    baseColor,
    pxPerUnit,
    seed,
    sheet: paper.sheet,
    folds,
    edgeWidth,
    edgeColor: shadePaper(baseColor, stock.edge.lip),
    contactAmount,
    contactHeight,
    holes,
  });

  const box = frontPrint?.box ?? computePointsBox(pts);
  const meanColor = frontPrint?.meanColor ?? baseColor;

  const texture = (canvas: HTMLCanvasElement, mirror: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = stock.anisotropy;
    tex.repeat.set((mirror ? -1 : 1) / box.w, 1 / box.h);
    tex.offset.set((mirror ? box.x1 : -box.x0) / box.w, -box.y0 / box.h);
    return tex;
  };
  const frontTex = frontPrint ? texture(frontPrint.canvas, false) : paper.map;
  const backColor = mixHex(meanColor, POPUP_PALETTE.kraft, 0.55);
  const backPrint = backMode === 'mirror' ? frontPrint : printCardTexture(pts, {
    baseColor: backColor,
    pxPerUnit: Math.max(28, Math.round(pxPerUnit * 0.45)),
    seed: `${seed}-back`,
    sheet: paper.sheet,
    folds,
    edgeWidth: edgeWidth * 0.7,
    edgeColor: shadePaper(backColor, stock.edge.lip),
    contactAmount: contactAmount * 0.9,
    contactHeight,
  });
  const backTex = backPrint ? texture(backPrint.canvas, true) : paper.map;

  const toneColor =
    toneMultiplier === 1
      ? '#ffffff'
      : shadePaper('#ffffff', toneMultiplier - 1);
  const frontMat = createPaperMaterial({
    color: toneColor,
    map: frontTex,
    normalMap: paper.normalMap,
    normalScale: thickness >= 0.1 ? stock.normalScale.board : stock.normalScale.card,
    lightPreset,
    emissive,
    emissiveIntensity,
  });
  const sideMat = createPaperMaterial({
    color: edgeColorFor(meanColor),
    map: coreMap,
    normalMap: paper.normalMap,
    normalScale: stock.normalScale.edge,
    lightPreset,
  });
  const backMat = createPaperMaterial({
    color: toneColor,
    map: backTex,
    normalMap: paper.normalMap,
    normalScale: stock.normalScale.back,
    lightPreset,
  });

  return {geometry, materials: [frontMat, sideMat, backMat], box};
}
