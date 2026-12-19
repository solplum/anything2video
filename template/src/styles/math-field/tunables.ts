export const TUNABLES = {
  handheld: {amp: 0.8, rotDeg: 0.025, freq: 0.34},
  sky: {
    seed: 817, drift: 0.024, warp: 0.12, curvature: 0.14,
    fineGrid: 0.043, majorGrid: 0.085, fieldSpeed: 0.22, radiance: 0.18,
    vignette: 0.32, dither: 0.65 / 255, exposure: 1.04,
  },
  curve: {halo: 12, shoulder: 7, width: 3.6, core: 1},
  focus: {halo: 14, ring: 9, radius: 4.5},
  grid: {divisions: 24, delay: 0.23, axis: 2.2, major: 1.45, minor: 0.85},
  vectors: {count: 11, seeds: 5, steps: 24, dt: 0.067, phaseSpeed: 0.48},
  wave: {samples: 321, trailFrames: 3.5, trailSteps: 18, energy: 0.32},
  contour: {points: 84, lag: 2.1, trailGain: 0.55},
  formula: {
    enterScale: 0.96, enterOffset: 0.1, exitOffset: 0.08, pop: 0.018,
    maxStretch: 1.045, arc: 0.22, stagger: 0.16, glow: 0.12,
  },
} as const;
