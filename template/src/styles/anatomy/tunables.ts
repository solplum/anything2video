export const TUNABLES = {
  camera: {fov: 36, near: 0.1, far: 80, portraitScale: 1.42},
  studio: {
    exposure: 1.04, pmremSigma: 0.018, panelSize: 256,
    key: {position: [-5.2, 8.6, 4.8], color: '#fff0da', intensity: 2.35},
    rim: {position: [4.8, 3.4, -5.8], color: '#bcdfff', intensity: 1.55},
    fill: {position: [1.4, 2.6, 6.8], color: '#dce8f6', intensity: 0.48},
    hemisphere: 0.42,
    // Position, width, height, tint and linear radiance.
    panels: [
      [[-7, 9, 6], 11, 7, '#fff4e0', 3.2],
      [[0, 11, -1], 12, 10, '#ffffff', 1.35],
      [[8, 5.5, 4], 2.8, 11, '#e6f2ff', 3.8],
      [[4, 4, -8], 12, 2.8, '#cfe6ff', 2.6],
      [[-6, 5, -6], 7, 4, '#ffe3ba', 1.6],
      [[0, -8, 0], 16, 16, '#627185', 0.22],
      [[-5, 2, 2], 1.4, 7, '#405060', 0.025],
      [[5, 2, 1], 1.2, 6, '#405060', 0.025],
    ],
  },
  shadow: {
    resolution: 2048, extent: 5.8, near: 0.5, far: 26,
    bias: -0.00012, normalBias: 0.009, radius: 2.6, intensity: 0.78,
  },
  bench: {
    y: -0.63, size: 28, thickness: 0.22,
    // The demo's plinth tops out at -0.49, the movement starts at -0.46.
    dialY: -0.48, radius: 4.55, dialRadius: 3.52, ticksRadius: 3.85, outerRadius: 4.35,
    roughness: 0.54, textureSize: 2048, color: '#18242e',
  },
  textures: {seed: 137, metalSize: 512, ornamentSize: 1024, aoSize: 256},
  perlage: {radius: 0.145, overlap: 0.42, grooves: 14, bumpScale: 0.0035},
  geneva: {stripeWidth: 0.24, microGrooves: 22, bumpScale: 0.0028},
  gear: {rootRatio: 0.88, bevelRatio: 0.016, bevelSegments: 3},
  hairspring: {stepsPerTurn: 80, crossSectionRatio: 2.6, overcoilStart: 0.88, terminalLift: 0.035},
  blue: {color: '#173c70', metalness: 0.88, roughness: 0.21},
  gold: {color: '#d6ae70', metalness: 0.96, roughness: 0.19},
  ruby: {
    color: '#a50d32', metalness: 0, roughness: 0.065, ior: 1.76,
    transmission: 0.48, thickness: 0.055, attenuationColor: '#a20c30',
    attenuationDistance: 0.085, clearcoat: 0.28, clearcoatRoughness: 0.035,
  },
  ao: {coreOpacity: 0.38, outerOpacity: 0.1},
  optics: {start: 0.48, end: 0.92, strength: 0.19},
  hud: {
    lineWidth: 1.8, outlineWidth: 4, elbow: 28, anchorRadius: 4, focusRadius: 10,
    paddingX: 14, paddingY: 10, caliperHeight: 68, cyan: '#79cddf', amber: '#e6b66d',
  },
} as const;
