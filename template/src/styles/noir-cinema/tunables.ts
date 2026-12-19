export const TUNABLES = {
  gate: {weave: 1.1, verticalRatio: 0.58, jitter: 0.10, quantization: 16, tint: 0.09, edge: 0.10},
  shutter: {slant: 14, margin: 2},
  stock: {seed: 350239, exposure: 1.12, toe: 0.075, shoulder: 0.82, halation: 0.095, vignette: 0.32},
  blinds: {
    angleDeg: -22, pitch: 63, opening: 0.38, perspective: 0.18,
    nearSoftness: 1.5, farSoftness: 12, depthSamples: 8, shaftStrength: 0.61, surfaceStrength: 0.65,
  },
  atmosphere: {smokeDensity: 0.32, drift: 0.024, dustDensity: 0.12, rainStrength: 0.13, searchlight: 0.16},
  grain: {
    strength: 0.24,
    fine: {step: 2, size: 256, phases: 8, scale: 1, weight: 0.74},
    cluster: {step: 3, size: 193, phases: 5, scale: 2, weight: 0.26},
  },
  defects: {scratchPeriod: 330, longPeriod: 1200, dustPeriod: 150, scratchOpacity: 0.16},
  corridor: {
    distance: 10, travel: 6.2, subjectScale: 64, vanishingX: 500, vanishingY: 184, farDepth: 36,
    reflectionOpacity: 0.44, rimIntensity: 0.85, wallOpacity: 0.38, ceilingOpacity: 0.64,
  },
  intertitle: {frameOpacity: 0.62, ornamentOpacity: 0.48, printGlow: 0.09},
} as const;
