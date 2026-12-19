import {type Point2D} from '../paperPrint';

export function makeRectPoints(w: number, h: number): Point2D[] {
  return [
    [-w / 2, 0],
    [w / 2, 0],
    [w / 2, h],
    [-w / 2, h],
  ];
}

export function makeRoundedRectPoints(w: number, h: number, r = 0.16, segs = 5): Point2D[] {
  const rad = Math.max(0, Math.min(r, w * 0.48, h * 0.48));
  if (rad < 1e-4) return makeRectPoints(w, h);
  const hw = w / 2;
  const pts: Point2D[] = [];
  const arc = (cx: number, cy: number, a0: number, a1: number) => {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + ((a1 - a0) * i) / segs;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
  };
  arc(hw - rad, rad, -Math.PI / 2, 0);
  arc(hw - rad, h - rad, 0, Math.PI / 2);
  arc(-hw + rad, h - rad, Math.PI / 2, Math.PI);
  arc(-hw + rad, rad, Math.PI, Math.PI * 1.5);
  return pts;
}

export function makeHillStripPoints(w: number, h: number, seedOffset = 0, bumps = 3): Point2D[] {
  const n = 96;
  const top: Point2D[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = -w / 2 + u * w;
    const ridge =
      0.58 +
      0.26 * Math.sin(u * Math.PI * bumps + seedOffset) +
      0.11 * Math.cos(u * Math.PI * (bumps * 2.1) + seedOffset * 1.7) +
      0.04 * Math.sin(u * Math.PI * 7.3 + seedOffset * 0.5);
    const shoulder = Math.pow(Math.sin((Math.PI / 2) * Math.min(1, Math.min(u, 1 - u) * 5.2)), 0.55);
    top.push([x, Math.max(h * 0.14, h * ridge * (0.55 + 0.45 * shoulder))]);
  }
  return [[-w / 2, 0], ...top, [w / 2, 0]];
}

export function makeScallopedWavePoints(w: number, h: number, crests = 6, phase = 0): Point2D[] {
  const n = 96;
  const top: Point2D[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const ph = ((u * crests + phase / (Math.PI * 2)) % 1 + 1) % 1;
    const crest = 0.45 + 0.55 * Math.pow(Math.sin(ph * Math.PI), 0.72);
    const swell = 0.92 + 0.08 * Math.sin(u * 8.4 + phase);
    top.push([-w / 2 + u * w, h * crest * swell]);
  }
  return [[-w / 2, 0], ...top, [w / 2, 0]];
}

export function makePinePoints(w: number, h: number, tiers = 3): Point2D[] {
  const pts: Point2D[] = [
    [-w * 0.09, 0],
    [w * 0.09, 0],
    [w * 0.08, h * 0.2],
  ];
  for (let t = 0; t < tiers; t++) {
    const frac = t / tiers;
    const yBase = h * (0.2 + frac * 0.56);
    const yPeak = h * (0.2 + ((t + 1) / tiers) * 0.78);
    const halfSpan = (w * 0.5) * (1 - frac * 0.34);
    pts.push([halfSpan, yBase]);
    pts.push([halfSpan * 0.28, yPeak - h * 0.02]);
  }
  pts.push([0, h]);
  for (let t = tiers - 1; t >= 0; t--) {
    const frac = t / tiers;
    const yBase = h * (0.2 + frac * 0.56);
    const yPeak = h * (0.2 + ((t + 1) / tiers) * 0.78);
    const halfSpan = (w * 0.5) * (1 - frac * 0.34);
    pts.push([-halfSpan * 0.28, yPeak - h * 0.02]);
    pts.push([-halfSpan, yBase]);
  }
  pts.push([-w * 0.08, h * 0.2]);
  return pts;
}

export function makeArchGatePoints(w: number, h: number): Point2D[] {
  return [
    [-w / 2, 0],
    [w / 2, 0],
    [w * 0.46, h * 0.72],
    [w * 0.54, h * 0.8],
    [w * 0.22, h * 0.92],
    [0, h],
    [-w * 0.22, h * 0.92],
    [-w * 0.54, h * 0.8],
    [-w * 0.46, h * 0.72],
  ];
}
