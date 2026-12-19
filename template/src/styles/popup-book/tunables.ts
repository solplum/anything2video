import {POPUP_LIGHT_PRESETS} from './palette';

export const TUNABLES = {
  studio: {
    presets: POPUP_LIGHT_PRESETS,
    key: [-8.5, 10.5, 6.5],
    fill: [7, 5.5, 9],
    rim: [3.5, 7, -9],
    rimLight: {
      day: {color: '#deedff', intensity: 0.48},
      'golden-hour': {color: '#ffdfb0', intensity: 0.62},
      dusk: {color: '#efabc3', intensity: 0.56},
      night: {color: '#ffbc84', intensity: 0.4},
    },
    bounce: {ceiling: 0.23, reflector: 0.18, floor: 0.26},
  },
  shadow: {
    size: 2048,
    halfWidth: 13,
    halfHeight: 11,
    near: 1,
    far: 36,
    bias: -0.00022,
    normalBias: 0.011,
    radius: 4.3,
  },
  lens: {
    camera: {fov: 26, near: 0.5, far: 120},
    distance: 22.5,
    center: 0.48,
    halfWidth: 0.29,
    blurPx: 3.1,
    vignetteStrength: 0.28,
    depthRange: 0.23,
    feather: 0.21,
  },
  paper: {
    unitsPerTile: 4.5,
    pageUnitsPerTile: 3.8,
    anisotropy: 8,
    normalStrength: 2.4,
    fibres: 1.55,
    direction: 0.48,
    normalScale: {page: 0.31, card: 0.48, back: 0.38, edge: 0.22, thin: 0.54, board: 0.32},
    edge: {contrast: 0.28, lip: 0.16},
    sheen: 0.065,
    gutterWidth: 0.48,
  },
} as const;
