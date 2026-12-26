import type {LayoutRect} from '../../../core';

export interface BentoLayoutFrames {
  pillStart: LayoutRect[];
  gridRects: LayoutRect[];
  focusRects: LayoutRect[];
}

export function buildBentoLayouts(width: number, safeBottom: number): BentoLayoutFrames {
  const padX = 84;
  const topY = 78;
  const botY = safeBottom - 52;
  const w = width - padX * 2;
  const h = botY - topY;
  const gap = 20;

  const pillStart: LayoutRect[] = [
    {x: width * 0.5 - 240, y: topY + h * 0.5 - 70, w: 480, h: 140, r: 70},
    {x: width * 0.5, y: topY + h * 0.5, w: 0, h: 0, r: 24},
    {x: width * 0.5, y: topY + h * 0.5, w: 0, h: 0, r: 24},
    {x: width * 0.5, y: topY + h * 0.5, w: 0, h: 0, r: 24},
  ];

  const gridRects: LayoutRect[] = [
    {x: padX, y: topY, w: Math.round(w * 0.6), h: Math.round(h * 0.74), r: 28},
    {x: padX + Math.round(w * 0.6) + gap, y: topY, w: w - Math.round(w * 0.6) - gap, h: Math.round(h * 0.355), r: 26},
    {
      x: padX + Math.round(w * 0.6) + gap,
      y: topY + Math.round(h * 0.355) + gap,
      w: w - Math.round(w * 0.6) - gap,
      h: Math.round(h * 0.74) - Math.round(h * 0.355) - gap,
      r: 26,
    },
    {x: padX, y: topY + Math.round(h * 0.74) + gap, w, h: h - Math.round(h * 0.74) - gap, r: 22},
  ];

  const focusRects: LayoutRect[] = [
    {x: padX, y: topY, w: Math.round(w * 0.7), h: Math.round(h * 0.78), r: 28},
    {x: padX + Math.round(w * 0.7) + gap, y: topY, w: w - Math.round(w * 0.7) - gap, h: Math.round(h * 0.28), r: 24},
    {
      x: padX + Math.round(w * 0.7) + gap,
      y: topY + Math.round(h * 0.28) + gap,
      w: w - Math.round(w * 0.7) - gap,
      h: Math.round(h * 0.78) - Math.round(h * 0.28) - gap,
      r: 24,
    },
    {x: padX, y: topY + Math.round(h * 0.78) + gap, w, h: h - Math.round(h * 0.78) - gap, r: 20},
  ];

  return {pillStart, gridRects, focusRects};
}
