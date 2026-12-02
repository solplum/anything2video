import {hanziInkBounds} from '../core/strokeBounds';

export function pathMaskBounds(d: string, padding: number) {
  // Undo the font-space y conversion performed by the shared outline parser.
  const [left, reflectedTop, right, reflectedBottom] = hanziInkBounds([d]);
  if (left > right) return {x: 0, y: 0, width: 0, height: 0};
  return {
    x: left - padding,
    y: 900 - reflectedBottom - padding,
    width: right - left + 2 * padding,
    height: reflectedBottom - reflectedTop + 2 * padding,
  };
}

// A filament translates as a whole, in the normal direction at the start of the stroke.
export function brushNormal(d: string): [number, number] {
  const tokens = d.match(/[a-z]|[+-]?(?:\d*\.\d+|\d+\.?\d*)(?:e[+-]?\d+)?/gi) ?? [];
  const x = Number(tokens[1]),
    y = Number(tokens[2]);
  const explicit = /^[a-z]$/i.test(tokens[3]);
  const command = explicit ? tokens[3] : tokens[0] === 'm' ? 'l' : 'L';
  const op = command.toUpperCase();
  const relative = command !== op;
  const i = (explicit ? 4 : 3) + (op === 'A' ? 5 : 0);
  const dx = op === 'V' ? 0 : Number(tokens[i]) - (relative ? 0 : x);
  const dy = op === 'H' ? 0 : Number(tokens[op === 'V' ? i : i + 1]) - (relative ? 0 : y);
  const length = Math.hypot(dx, dy);
  return length ? [-dy / length, dx / length] : [0, 1];
}

export function revealDash(d: string, length: number, progress: number) {
  if (progress >= 0.999) return {};
  // SVG restarts the dash pattern at every moveto. Keep compound paths on their authored scale.
  const single = (d.match(/m/gi) ?? []).length === 1;
  const dash = single ? 1 : length + 20;
  return {pathLength: single ? 1 : undefined, strokeDasharray: dash, strokeDashoffset: dash * (1 - progress)};
}
