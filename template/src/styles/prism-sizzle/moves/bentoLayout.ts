import type {LayoutRect} from '../../../core';

export interface BentoLayoutFrames {
  pillStart: LayoutRect[];
  gridRects: LayoutRect[];
  focusRects: LayoutRect[];
}

export function buildBentoLayouts(width: number, safeBottom: number, isPortrait: boolean): BentoLayoutFrames {
  const padX = isPortrait ? 44 : 84;
  const topY = isPortrait ? 86 : 78;
  const botY = safeBottom - (isPortrait ? 44 : 52);
  const w = width - padX * 2;
  const h = botY - topY;
  const gap = isPortrait ? 16 : 20;

  const pillStart: LayoutRect[] = [
    {x: width * 0.5 - 240, y: topY + h * 0.5 - 70, w: 480, h: 140, r: 70},
    {x: width * 0.5, y: topY + h * 0.5, w: 0, h: 0, r: 24},
    {x: width * 0.5, y: topY + h * 0.5, w: 0, h: 0, r: 24},
    {x: width * 0.5, y: topY + h * 0.5, w: 0, h: 0, r: 24},
  ];

  const gridRects: LayoutRect[] = isPortrait
    ? [
        {x: padX, y: topY, w, h: Math.round(h * 0.44), r: 26},
        {x: padX, y: topY + Math.round(h * 0.44) + gap, w: Math.round((w - gap) * 0.5), h: Math.round(h * 0.25), r: 24},
        {
          x: padX + Math.round((w - gap) * 0.5) + gap,
          y: topY + Math.round(h * 0.44) + gap,
          w: Math.round((w - gap) * 0.5),
          h: Math.round(h * 0.25),
          r: 24,
        },
        {x: padX, y: topY + Math.round(h * 0.69) + gap * 2, w, h: h - Math.round(h * 0.69) - gap * 2, r: 24},
      ]
    : [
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

  const focusRects: LayoutRect[] = isPortrait
    ? [
        {x: padX, y: topY, w, h: Math.round(h * 0.51), r: 26},
        {x: padX, y: topY + Math.round(h * 0.51) + gap, w: Math.round((w - gap) * 0.5), h: Math.round(h * 0.22), r: 24},
        {
          x: padX + Math.round((w - gap) * 0.5) + gap,
          y: topY + Math.round(h * 0.51) + gap,
          w: Math.round((w - gap) * 0.5),
          h: Math.round(h * 0.22),
          r: 24,
        },
        {x: padX, y: topY + Math.round(h * 0.73) + gap * 2, w, h: h - Math.round(h * 0.73) - gap * 2, r: 24},
      ]
    : [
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
