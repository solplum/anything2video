import type {ActMoodId} from '../../core';

export interface Optics {
  elevation: number;
  mieG: number;
  fog: number;
  beams: number;
  activity: number;
  exposure: number;
}

export const TUNABLES = {
  moods: {
    'dusk-amber': {elevation: 2, mieG: 0.78, fog: 1, beams: 0.85, activity: 0.75, exposure: 1},
    'midnight-slate': {elevation: -4, mieG: 0.72, fog: 1.2, beams: 0.25, activity: 0.22, exposure: 0.68},
    'crisis-crimson': {elevation: -1.2, mieG: 0.84, fog: 1.42, beams: 1.1, activity: 1.65, exposure: 0.82},
    'memory-warm': {elevation: 3.2, mieG: 0.7, fog: 0.82, beams: 0.52, activity: 0.32, exposure: 1.12},
    'dawn-gold': {elevation: 5.5, mieG: 0.76, fog: 0.72, beams: 1, activity: 0.48, exposure: 1.18},
    'deep-space': {elevation: -6, mieG: 0.7, fog: 0.55, beams: 0.3, activity: 0.25, exposure: 0.75},
    'blueprint-navy': {elevation: 1, mieG: 0.75, fog: 0.85, beams: 0.6, activity: 0.3, exposure: 0.9},
    'underworld-jade': {elevation: -2, mieG: 0.8, fog: 1.35, beams: 0.65, activity: 0.4, exposure: 0.88},
  } satisfies Record<ActMoodId, Optics>,
  sky: {
    sunX: 0.46, sunRadius: 0.029, sunIntensity: 5.6, horizonWidth: 0.094,
    rayleighStrength: 1.0, mieStrength: 0.72, skyParallax: 0.08, cloudParallax: 0.16,
    ditherLSB: 0.9,
  },
  volume: {
    steps: 16, density: 0.86, heightFalloff: 3.8, windSpeed: 0.038,
    cloudThreshold: 0.48, cloudSoftness: 0.14, rayStrength: 0.85,
  },
  landscape: {
    depths: [0.1, 0.22, 0.34, 0.42, 0.65], ridgeDetail: 0.8,
    aerialPerspective: 0.86, mistOpacity: 0.28, smokeDrift: 0.32,
  },
  actor: {
    hatRimWidth: 2.8, shoulderRimWidth: 2.1, cloakRimWidth: 1.5,
    bladeRimWidth: 1.9, liningOpacity: 0.32,
  },
  banner: {sections: 18, mainWave: 22, secondaryWave: 8, fringeWave: 4, tearCount: 7, foldOpacity: 0.28},
  embers: {distantDensity: 0.42, nearBokehRatio: 0.12, trailFrames: 5, nearMaxOpacity: 0.16},
  memory: {auraOpacity: 0.46, shimmerAmount: 0.08, fadeOutFrames: 15},
  window: {beamOpacity: 0.32, beamSpread: 1.55, mullionWidth: 6, dustCount: 14},
} as const;
