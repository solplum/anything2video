import {POPUP_PALETTE, type PopUpLightPreset, shadePaper} from '../palette';
import {type Point2D} from '../paperPrint';
import {makeRectPoints} from '../structures/geometry';
import {buildCardMeshBundle} from '../structures/cardMesh';

function makeCapsulePoints(w: number, lenDown: number): Point2D[] {
  return [
    [-w * 0.5, 0.04],
    [w * 0.5, 0.04],
    [w * 0.42, -lenDown],
    [-w * 0.42, -lenDown],
  ];
}

function makeRingPoints(r: number, segs = 32, centerY = 1.65): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const scallop = i % 2 === 0 ? 1.04 : 0.96;
    pts.push([Math.cos(a) * r * scallop, centerY + Math.sin(a) * r * scallop]);
  }
  return pts;
}

function makeCircleHolePoints(r: number, segs = 28, centerY = 1.65): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = segs - 1; i >= 0; i--) {
    const a = (i / segs) * Math.PI * 2;
    pts.push([Math.cos(a) * r, centerY + Math.sin(a) * r]);
  }
  return pts;
}

export function makeSwordPoints(): Point2D[] {
  return [
    [0, 0.75],
    [0.11, 0.25],
    [0.08, -0.35],
    [0.24, -0.4],
    [0.24, -0.48],
    [0.06, -0.48],
    [0.06, -0.75],
    [-0.06, -0.75],
    [-0.06, -0.48],
    [-0.24, -0.48],
    [-0.24, -0.4],
    [-0.08, -0.35],
    [-0.11, 0.25],
  ];
}

export function makeFigureParts(bodyHex: string, accentHex: string, lightPreset: PopUpLightPreset) {
  const torsoPts: Point2D[] = [
    [-0.34, 0],
    [0.34, 0],
    [0.42, 0.78],
    [0, 0.88],
    [-0.42, 0.78],
  ];
  const headPts: Point2D[] = [
    [-0.18, 0],
    [0.18, 0],
    [0.21, 0.32],
    [0.04, 0.5],
    [-0.22, 0.34],
  ];
  const sashPts = makeRectPoints(0.18, 0.72);
  const swordPts = makeSwordPoints();
  const haloOuter = makeRingPoints(1.42, 36, 1.65);
  const haloInner = makeCircleHolePoints(1.22, 32, 1.65);

  return {
    torso: buildCardMeshBundle({
      pts: torsoPts,
      thickness: 0.085,
      baseColor: bodyHex,
      seed: `fig-torso-${bodyHex}`,
      folds: [],
      edgeWidth: 0.05,
      lightPreset,
      pxPerUnit: 88,
      paint: (P) => {
        P.fill(bodyHex, 0.05);
        P.layer((g) => {
          // Layered paper lapel & waist belt
          g.fillStyle = shadePaper(bodyHex, 0.18);
          g.beginPath();
          g.moveTo(-0.22, 0.8);
          g.lineTo(0, 0.42);
          g.lineTo(0.22, 0.8);
          g.closePath();
          g.fill();
          g.fillStyle = accentHex;
          g.fillRect(-0.36, 0.1, 0.72, 0.12);
        });
      },
    }),
    head: buildCardMeshBundle({
      pts: headPts,
      thickness: 0.08,
      baseColor: POPUP_PALETTE.parchment,
      seed: `fig-head-${bodyHex}`,
      folds: [],
      edgeWidth: 0.045,
      lightPreset,
      pxPerUnit: 92,
      paint: (P) => {
        P.fill(POPUP_PALETTE.parchment, 0.04);
        P.layer((g) => {
          // Hair crown + ribbon headband
          g.fillStyle = shadePaper(bodyHex, -0.2);
          g.fillRect(-0.22, 0.25, 0.44, 0.26);
          g.fillStyle = accentHex;
          g.fillRect(-0.21, 0.23, 0.42, 0.06);
        });
      },
    }),
    thigh: buildCardMeshBundle({
      pts: makeCapsulePoints(0.24, 0.54),
      thickness: 0.072,
      baseColor: shadePaper(bodyHex, -0.06),
      seed: `fig-thigh-${bodyHex}`,
      folds: [],
      edgeWidth: 0.04,
      lightPreset,
      pxPerUnit: 80,
    }),
    shin: buildCardMeshBundle({
      pts: makeCapsulePoints(0.2, 0.52),
      thickness: 0.072,
      baseColor: POPUP_PALETTE.warmUmber,
      seed: `fig-shin-${bodyHex}`,
      folds: [],
      edgeWidth: 0.04,
      lightPreset,
      pxPerUnit: 80,
    }),
    arm: buildCardMeshBundle({
      pts: makeCapsulePoints(0.18, 0.37),
      thickness: 0.065,
      baseColor: shadePaper(bodyHex, 0.06),
      seed: `fig-arm-${bodyHex}`,
      folds: [],
      edgeWidth: 0.038,
      lightPreset,
      pxPerUnit: 80,
    }),
    sash: buildCardMeshBundle({
      pts: sashPts,
      thickness: 0.045,
      baseColor: accentHex,
      seed: `fig-sash-${accentHex}`,
      folds: ['top'],
      edgeWidth: 0.036,
      lightPreset,
      pxPerUnit: 76,
    }),
    sword: buildCardMeshBundle({
      pts: swordPts,
      thickness: 0.052,
      baseColor: accentHex,
      seed: `fig-sword-${accentHex}`,
      folds: [],
      edgeWidth: 0.042,
      lightPreset,
      pxPerUnit: 96,
      paint: (P) => {
        P.fill(accentHex, 0.06);
        P.layer((g) => {
          g.fillStyle = POPUP_PALETTE.cream;
          g.fillRect(-0.03, -0.3, 0.06, 0.92);
          g.fillStyle = POPUP_PALETTE.warmUmber;
          g.fillRect(-0.22, -0.48, 0.44, 0.08);
        });
      },
    }),
    haloCard: buildCardMeshBundle({
      pts: haloOuter,
      holes: [haloInner],
      thickness: 0.055,
      baseColor: accentHex,
      seed: `fig-halo-${accentHex}`,
      folds: [],
      edgeWidth: 0.045,
      lightPreset,
      pxPerUnit: 84,
    }),
  };
}
