import type {LayoutGlyphItem} from '../core/strokes';

export function handwritingSchedule(items: LayoutGlyphItem[], startFrame: number, endFrame: number) {
  const weights = items.map(({hanzi, hershey}) =>
    hanzi ? hanzi.strokes.length : hershey?.paths.length ? Math.max(0.8, hershey.paths.length * 0.7) : 0.25
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let used = 0;
  const boundary = () => startFrame + (used / total) * (endFrame - startFrame);
  return items.map((item, index) => {
    const start = boundary();
    used += weights[index];
    const end = boundary();
    // At exactly the start boundary seg() is still zero, except for an instantaneous reveal.
    const onset = end === start ? Math.ceil(start) : Math.floor(start) + 1;
    return {item, start, end, onset};
  });
}
