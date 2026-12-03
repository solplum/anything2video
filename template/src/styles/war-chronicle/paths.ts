import type {ChroniclePoint} from './geo';

export function pointBetween(a: ChroniclePoint, b: ChroniclePoint, t: number): ChroniclePoint {
  return {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t};
}

export function pathData(points: readonly ChroniclePoint[], close = false): string {
  if (!points.length) return '';
  return 'M' + points.map(({x, y}) => `${x},${y}`).join('L') + (close ? 'Z' : '');
}

export function measureRoute(points: readonly ChroniclePoint[]) {
  if (!points.length || points.some(({x, y}) => !Number.isFinite(x) || !Number.isFinite(y))) {
    throw new Error('Chronicle routes require at least one finite map point');
  }
  const vertices = [{point: points[0], distance: 0}];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const step = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    if (!step) continue;
    length += step;
    vertices.push({point: points[i], distance: length});
  }
  return {vertices, length};
}

export type MeasuredRoute = ReturnType<typeof measureRoute>;

export function routeAt({vertices, length}: MeasuredRoute, distance: number) {
  if (!length) return {point: vertices[0].point, angle: 0, dx: 1, dy: 0};
  const at = Math.min(length, Math.max(0, distance));
  let low = 1;
  let high = vertices.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (vertices[middle].distance < at) low = middle + 1;
    else high = middle;
  }
  const a = vertices[low - 1];
  const b = vertices[low];
  const span = b.distance - a.distance;
  const dx = (b.point.x - a.point.x) / span;
  const dy = (b.point.y - a.point.y) / span;
  return {point: pointBetween(a.point, b.point, (at - a.distance) / span), dx, dy, angle: Math.atan2(dy, dx) * 180 / Math.PI};
}

export function routePrefix(route: MeasuredRoute, distance: number) {
  return [
    ...route.vertices.filter((v) => v.distance < distance),
    {point: routeAt(route, distance).point, distance},
  ];
}
