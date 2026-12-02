// Hanzi Writer stores absolute Move, Line, Quadratic and Cubic segments in y-up coordinates.
export type Bounds = [number, number, number, number];

export function emptyBounds(): Bounds {
  return [Infinity, Infinity, -Infinity, -Infinity];
}

export function include(bounds: Bounds, x: number, y: number) {
  bounds[0] = Math.min(bounds[0], x);
  bounds[1] = Math.min(bounds[1], y);
  bounds[2] = Math.max(bounds[2], x);
  bounds[3] = Math.max(bounds[3], y);
}

function extrema(p0: number, p1: number, p2: number, p3: number): number[] {
  const a = -p0 + 3 * p1 - 3 * p2 + p3;
  const b = 2 * (p0 - 2 * p1 + p2);
  const c = p1 - p0;
  if (Math.abs(a) < 1e-12) return b ? [-c / b] : [];
  const disc = b * b - 4 * a * c;
  if (disc < 0) return [];
  return [(-b + Math.sqrt(disc)) / (2 * a), (-b - Math.sqrt(disc)) / (2 * a)];
}

function cubic(t: number, a: number, b: number, c: number, d: number) {
  const u = 1 - t;
  return u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
}

// Convert SVG endpoint arcs to center form. Only extrema on the swept portion contribute ink.
function includeArc(bounds: Bounds, x: number, y: number, endX: number, endY: number, params: number[]) {
  let [rx, ry] = params.map(Math.abs);
  if (!rx || !ry || (x === endX && y === endY)) return;
  const angle = (params[2] * Math.PI) / 180;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const dx = (x - endX) / 2,
    dy = (y - endY) / 2;
  const u = cos * dx + sin * dy,
    v = -sin * dx + cos * dy;
  const scale = Math.max(1, Math.hypot(u / rx, v / ry));
  rx *= scale;
  ry *= scale;
  const distance = (u / rx) ** 2 + (v / ry) ** 2;
  const sign = params[3] === params[4] ? -1 : 1;
  const k = sign * Math.sqrt(Math.max(0, (1 - distance) / distance));
  const cu = (k * rx * v) / ry,
    cv = (-k * ry * u) / rx;
  const cx = (x + endX) / 2 + cos * cu - sin * cv;
  const cy = (y + endY) / 2 + sin * cu + cos * cv;
  const start = Math.atan2((v - cv) / ry, (u - cu) / rx);
  const end = Math.atan2((-v - cv) / ry, (-u - cu) / rx);
  const tau = Math.PI * 2;
  const sweep = (a: number) => (((params[4] ? a - start : start - a) % tau) + tau) % tau;
  const xExtreme = Math.atan2(-ry * sin, rx * cos);
  const yExtreme = Math.atan2(ry * cos, rx * sin);
  for (const a of [xExtreme, xExtreme + Math.PI, yExtreme, yExtreme + Math.PI]) {
    if (sweep(a) <= sweep(end)) {
      const px = rx * Math.cos(a),
        py = ry * Math.sin(a);
      include(bounds, cx + px * cos - py * sin, 900 - (cy + px * sin + py * cos));
    }
  }
}

export function hanziInkBounds(paths: string[]): Bounds {
  const bounds = emptyBounds();
  for (const path of paths) {
    const tokens = path.match(/[a-z]|[+-]?(?:\d*\.\d+|\d+\.?\d*)(?:e[+-]?\d+)?/gi) ?? [];
    let x = 0,
      y = 0,
      startX = 0,
      startY = 0,
      command = '';
    let controlX = 0,
      controlY = 0,
      previous = '';
    for (let i = 0; i < tokens.length; ) {
      if (/^[a-z]$/i.test(tokens[i])) command = tokens[i++];
      const op = command.toUpperCase();
      const relative = op !== command;
      if (op === 'Z') {
        x = startX;
        y = startY;
        command = '';
        previous = op;
        continue;
      }
      const count = {M: 2, L: 2, H: 1, V: 1, Q: 4, T: 2, C: 6, S: 4, A: 7}[op];
      if (!count || i + count > tokens.length) throw new Error(`Invalid Hanzi outline segment "${command}"`);
      const pts = tokens.slice(i, i + count).map(Number);
      i += count;
      if (!pts.every(Number.isFinite)) throw new Error('Invalid Hanzi outline coordinates');
      const endX = op === 'V' ? x : (relative ? x : 0) + pts[op === 'H' ? 0 : count - 2];
      const endY = op === 'H' ? y : (relative ? y : 0) + pts[count - 1];
      if (op === 'M') {
        startX = endX;
        startY = endY;
        command = relative ? 'l' : 'L';
      } else {
        include(bounds, x, 900 - y);
        include(bounds, endX, 900 - endY);
      }
      if (op === 'A') includeArc(bounds, x, y, endX, endY, pts);
      if (op === 'C' || op === 'Q' || op === 'S' || op === 'T') {
        let x1 = pts[0] + (relative ? x : 0),
          y1 = pts[1] + (relative ? y : 0);
        let x2 = pts[2] + (relative ? x : 0),
          y2 = pts[3] + (relative ? y : 0);
        if (op === 'S' || op === 'T') {
          const reflected = op === 'S' ? previous === 'S' || previous === 'C' : previous === 'T' || previous === 'Q';
          x2 = x1;
          y2 = y1;
          x1 = reflected ? 2 * x - controlX : x;
          y1 = reflected ? 2 * y - controlY : y;
        }
        const quadratic = op === 'Q' || op === 'T';
        controlX = quadratic ? x1 : x2;
        controlY = quadratic ? y1 : y2;
        if (quadratic) {
          x2 = (endX + 2 * x1) / 3;
          y2 = (endY + 2 * y1) / 3;
          x1 = (x + 2 * x1) / 3;
          y1 = (y + 2 * y1) / 3;
        }
        for (const t of [...extrema(x, x1, x2, endX), ...extrema(y, y1, y2, endY)]) {
          if (t > 0 && t < 1) include(bounds, cubic(t, x, x1, x2, endX), 900 - cubic(t, y, y1, y2, endY));
        }
      }
      previous = op;
      x = endX;
      y = endY;
    }
  }
  return bounds;
}
