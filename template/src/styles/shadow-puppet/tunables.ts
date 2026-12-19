export const TUNABLES = {
  stage: {sideRatio: 0.045, topRatio: 0.8, lampDepthRatio: 0.76},
  // Drift is relative to stage dimensions. Periods and lag are in frames.
  flame: {
    driftX: 0.0045,
    driftY: 0.0065,
    slowAmplitude: 0.028,
    fastAmplitude: 0.009,
    radiusBreath: 0.012,
    horizontalPeriod: 26,
    verticalPeriod: 22,
    flickerPeriod: 9,
  },
  // Radii are fractions of the shorter dimension of the illuminated stage.
  light: {
    coreRadius: 0.16,
    haloRadius: 0.48,
    spillRadius: 1.1,
    coreGain: 0.28,
    haloGain: 0.57,
    spillGain: 0.35,
    ambientGain: 0.12,
  },
  // Paper frequencies and frame shadows use composition pixels.
  paper: {
    pulpScale: 185,
    pulpStrength: 0.088,
    fiberLength: 38,
    fiberWidth: 1.2,
    fiberStrength: 0.064,
    warpPitch: 3.7,
    weftPitch: 4.3,
    weaveStrength: 0.024,
    grainStrength: 0.021,
    ditherStrength: 1 / 255,
  },
  edge: {
    sootStrength: 0.32,
    sootWidth: 0.18, // fraction of short side
    contactWidth: 9,
    castWidth: 56,
    upperSootBias: 1.22,
  },
  // All puppet dimensions are in local SVG units before projection.
  hide: {
    armorOpacity: 0.76,
    limbOpacity: 0.74,
    faceOpacity: 0.79,
    sleeveOpacity: 0.51,
    bootOpacity: 0.94,
    veinOpacity: 0.065,
    outlineWidth: 2.15,
    cutEdgeWidth: 0.85,
  },
  hardware: {
    rivetRadius: 4.2,
    wristRivetRadius: 3.6,
    rodWidth: 2.5,
    rodCoreWidth: 1.15,
    rodNodeSpacing: 72,
    rodEndY: 440,
  },
  projection: {
    softnessStart: 0.025,
    softnessEnd: 0.32,
    parallax: 0.28,
    maxSpread: 10, // local stroke expansion
    shellWeights: [0.14, 0.105, 0.074, 0.045, 0.023],
  },
  motion: {
    swayPeriod: 18,
    sleeveLag: 4,
    sleeveAmplitude: 7,
    plumeAmplitude: 8,
    flagAmplitude: 4,
  },
} as const;
