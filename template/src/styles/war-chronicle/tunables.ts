export const TUNABLES = {
  paper: {
    seed: 1812, cloudScale: 156, cloudAmount: 0.087, fiberScale: 4.6,
    fiberAmount: 0.058, oxidation: 0.074, grain: 0.037, dither: 0.95 / 255,
  },
  lamp: {
    center: [0.29, 0.21], intensity: 0.24, vignette: 0.34,
    flickerAmplitude: 0.008, flickerPeriods: [137, 193], haze: 0.042,
  },
  relief: {
    strength: 4.2, ridgeGain: 0.72, valleyGain: 0.17, contourCount: 15,
    contourOpacity: 0.14, hatchOpacity: 0.19,
  },
  atlas: {
    coastWidth: 1.35, borderWidth: 1.05, borderOpacity: 0.48,
    graticuleWidth: 0.8, graticuleOpacity: 0.12, riverInk: '#536e77',
  },
  ribbon: {
    outlineWidth: 1.1, paperEdgeWidth: 2.8, arrowLength: 28, arrowShoulder: 1.35,
    chevronSpacing: 32, miterLimit: 2.4, inkTextureOpacity: 0.16,
  },
  frontline: {
    strokeWidth: 2.8, paperWidth: 5.8, barbSpacing: 28, barbHeight: 9, hatchSpacing: 7,
  },
  counter: {
    rimWidth: 1.6, bevelDepth: 3.2, shadowOffset: [3, 6], shadowOpacity: 0.28,
    clashFrames: 16, routFrames: 28, recoil: 12,
  },
  furniture: {
    compassRadius: 43, frameOuterInset: 13, frameInnerInset: 19,
    timelineHeight: 62, timelineMarginWide: 52, timelineMarginNarrow: 36,
    timelineNarrowSize: 29, stampFrames: 10, cardPadding: 10,
  },
  typography: {defaultSize: 48, paperHaloWidth: 2.4, labelPadding: 17},
} as const;
