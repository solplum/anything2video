export const TUNABLES = {
  paper: {
    pulpScale: 265, pulpContrast: 0.024,
    fiberLength: 32, fiberWidth: 1.08, fiberContrast: 0.036,
    fiberAngle: 8, crossAngle: 71, crossStrength: 0.44,
    toothScale: 1.65, toothContrast: 0.009, edgeAging: 0.58,
  },
  light: {x: 0.43, y: 0.38, lift: 0.023, shade: 0.038},
  atmosphere: {
    farInk: 0.055, mistInk: 0.035, readingInk: 0.035,
    speed: 0.32, parallax: 0.009, maxShift: 18, spreadFrames: 96,
  },
  wetInk: {
    edgeWidth: 2.8, backrunWidth: 5.5, edgeStrength: 0.026,
    backrunStrength: 0.018, granulation: 0.22, capillaryWarp: 3.8,
  },
  mounting: {outerStroke: 2.2, innerStroke: 1.05, weaveOpacity: 0.14},
  columns: {mainWidth: 1.35, secondaryWidth: 0.75, capWidth: 1.9},
  landscape: {
    minSpan: 420, maxSpan: 980, farOpacity: 0.14, midOpacity: 0.19,
    nearOpacity: 0.27, textureOpacity: 0.26,
  },
  wash: {samples: 128, grains: 75, edgeOpacity: 0.27, poolOpacity: 0.36},
  seal: {chips: 9, patches: 36, grains: 94, pressFrames: 4, settleFrames: 16},
  astronomy: {majorWidth: 3.2, minorWidth: 1.7, orbitOpacity: 0.8, constructionOpacity: 0.32},
} as const;
