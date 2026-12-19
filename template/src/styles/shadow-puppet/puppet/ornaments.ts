export function diamond(x: number, y: number, w: number, h: number) {
  return `M${x} ${y - h} l${w} ${h} l${-w} ${h} l${-w} ${-h} Z`;
}

export function blossom(x: number, y: number) {
  return `M${x - 3} ${y - 3} c-4 -8 10 -8 6 0 c8 -4 8 10 0 6 c4 8 -10 8 -6 0 c-8 4 -8 -10 0 -6 Z`;
}

export const breastCuts = [
  blossom(0, 30),
  ...[-1, 1].flatMap(s => [
    `M${s * 14} 24 q${s * 3} -12 ${s * 12} -7 q${s * 7} 8 ${-s * 2} 13 q${s * 2} -10 ${-s * 10} -6 Z`,
    diamond(s * 18, 41, 6, 8),
    diamond(s * 9, 55, 6, 7),
  ]),
].join(' ');

export const skirtCuts = [
  blossom(0, 95), diamond(0, 119, 10, 12),
  ...[-1, 1].flatMap(s => [
    diamond(s * 20, 95, 8, 10),
    blossom(s * 27, 118),
    diamond(s * 16, 134, 5, 6),
    diamond(s * 40, 134, 5, 6),
  ]),
].join(' ');

export const helmetCuts = `M-46-99 Q-36-97 -29-87 Q-41-89 -46-99 Z
  M-34-78 Q-30-88 -23-77 L-30-69 Z M-18-83 Q-13-98 -5-87 Q-13-89 -10-80 Z
  M-6-99 Q-3-111 6-118 L2-100 Z M7-84 Q8-96 20-91 Q28-83 15-80 Q21-89 7-84 Z
  M20-98 Q29-106 40-105 L31-97 Z`;
