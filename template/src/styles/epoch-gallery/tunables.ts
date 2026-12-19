export const TUNABLES = {
  FRAME_W: 1040,
  FRAME_H: 740,
  FRAME_STEP: 1080,
  FRAME_TOP_Y: 100,
  PROLOGUE_X: -1140,
  railY: 56,
  floorY: 920,
  plaque: {gap: 16, height: 42, width: 406},
  grid: {x: 141, y: 128, w: 396, h: 290, gapX: 18, gapY: 46},
  lighting: {
    wash: 0.34, air: 0.11, bounce: 0.16, vignette: 0.17, dust: 0.38, dither: 0.8,
    lampOffset: 32, lampDrop: 27,
  },
  camera: {songZoom: 1.92, podiumZoom: 2.48, podiumLift: 49},
  rider: {scale: 1.1, songScale: 0.84, wheel: 26, bridgeRise: 52, jump: 145, incline: 265},
  media: {silk: 0.22, sandstone: 0.42, oilPaper: 0.26, washi: 0.32, silver: 0.24, scan: 0.12},
  finaleRatio: 0.48,
  shutterFrames: [12, 46],
  reactionFrames: 65,
} as const;

export const bridgeAxle = (x: number) =>
  472 - Math.sin(Math.PI * x / TUNABLES.FRAME_W) * TUNABLES.rider.bridgeRise;

export const stairAxle = (x: number) => 628 - x / TUNABLES.FRAME_W * TUNABLES.rider.incline;
