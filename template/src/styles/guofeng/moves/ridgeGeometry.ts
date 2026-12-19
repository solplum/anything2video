import {mulberry32} from '../../../core';
import {TUNABLES} from '../tunables';

const {minSpan, maxSpan} = TUNABLES.landscape;
const xy = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;

export function ridgeGeometry(width: number, foot: number, height: number, seed: number) {
  const rng = mulberry32(seed);
  const peaks: {x: number; h: number; left: number; right: number}[] = [];
  for (let start = -200; start < width;) {
    const span = minSpan + rng() * (maxSpan - minSpan);
    const apex = start + span * (0.35 + rng() * 0.29);
    const rise = height * (0.52 + 0.48 * rng());
    const count = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < count; i++) {
      const x = i === 0 ? apex : apex + span * (i % 2 ? -1 : 1) * (0.05 * i + rng() * 0.14);
      const h = i === 0 ? rise : rise * (0.4 + 0.44 * rng());
      const slope = span * (0.1 + 0.15 * rng()) * (i === 0 ? 1.18 : 0.74);
      peaks.push({x, h, left: slope * (0.65 + rng()), right: slope * (0.58 + rng())});
    }
    start += span * (rng() < 0.42 ? 1.24 : 0.83);
  }
  // Each summit controls both the skyline and the direction of the downhill brushwork.
  const skyline = (x: number) => {
    let elevation = 0;
    for (const peak of peaks) {
      const slope = x < peak.x ? peak.left : peak.right;
      const q = Math.abs(x - peak.x) / slope;
      if (q < 2.8) elevation = Math.max(elevation, peak.h * Math.exp(-1.23 * q ** 1.46));
    }
    return elevation;
  };
  let ridge = '';
  let prev = 0;
  let rough = 0;
  for (let x = 0; ; x = Math.min(width, x + 3 + rng() * 9)) {
    const h = skyline(x);
    rough = rough * 0.64 + (rng() - 0.5) * Math.min(h * 0.28, 12);
    const y = foot - 3 - Math.max(0, h + rough);
    if (x === 0) ridge = 'M' + xy(0, y);
    else if (rng() < 0.3) ridge += 'L' + xy(x, y);
    else ridge += 'Q' + xy(x - 2, prev) + ' ' + xy(x, y);
    prev = y;
    if (x === width) break;
  }

  let planes = '', fibers = '', moss = '';
  for (const {x, h, left, right} of peaks) {
    if (skyline(x) > h * 1.06) continue;
    const y = foot - h;
    const side = left > right ? -1 : 1;
    const run = side * Math.min(h * 1.32, side < 0 ? left : right);
    planes += `M${xy(x,y)} l${xy(run*0.16,h*0.34)} l${xy(-run*0.05,h*0.1)} L${xy(x+run*0.6,foot)} H${x.toFixed(1)}Z`;
    for (let j = 0; j < 23; j++) {
      const t = rng() ** 1.6;
      const sx = x + run * t * 0.59;
      const sy = y + h * (0.62 * t + rng() * 0.14);
      const length = (foot - sy) * (0.24 + rng() * 0.76);
      const drift = side * length * (0.16 + rng() * 0.68);
      fibers += `M${xy(sx,sy)} c${xy(drift*0.15,length*0.34)} ${xy(drift*0.62,length*0.29)} ${xy(drift*0.42,length*0.53)} q${xy(0,length*0.14)} ${xy(drift*0.65,length*0.44)}`;
    }
    for (let j = 0; j < 13; j++) {
      const sx = x + (rng() - 0.5) * 49;
      moss += `M${xy(sx,foot-skyline(sx)+rng()*11-3)}l${xy(1+rng()*4,-rng()*1.8)}`;
    }
  }
  return {body: ridge + `V${foot}H0Z`, ridge, planes, fibers, moss};
}
