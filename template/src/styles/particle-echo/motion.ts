// Cubic interpolation without overshoot at a hold or a change of direction.
export type Key = readonly [time: number, value: number];

export const ease = (a: number, b: number, time: number) => {
  const t = Math.max(0, Math.min(1, (time - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function tangent(keys: readonly Key[], i: number) {
  const slope = (k: number) => (keys[k + 1][1] - keys[k][1]) / (keys[k + 1][0] - keys[k][0]);
  if (i === 0) return slope(i);
  if (i === keys.length - 1) return slope(i - 1);
  const left = slope(i - 1),
    right = slope(i);
  return left * right <= 0 ? 0 : (2 * left * right) / (left + right);
}

export function curve(t: number, keys: readonly Key[]): number {
  if (t <= keys[0][0]) return keys[0][1];
  const i = keys.findIndex(([time]) => t < time) - 1;
  if (i < 0) return keys[keys.length - 1][1];
  const [start, a] = keys[i],
    [end, b] = keys[i + 1];
  const u = (t - start) / (end - start);
  return (
    a + (b - a) * ease(0, 1, u) + (end - start) * u * (1 - u) * ((1 - u) * tangent(keys, i) - u * tangent(keys, i + 1))
  );
}

// The same interpolation runs along a body section on the GPU. Bake coefficients once.
export function profile(name: string, keys: readonly Key[]): string {
  const num = (x: number) => x.toFixed(8);
  const pieces = keys.slice(1).map(([x, y], i) => {
    const [a, b] = keys[i];
    const m = (x - a) * tangent(keys, i),
      n = (x - a) * tangent(keys, i + 1);
    return `if (s <= ${num(x)}) {
      float u=(s-${num(a)})*${num(1 / (x - a))};
      return ${num(b)} + u*(${num(m)} + u*(${num(3 * (y - b) - 2 * m - n)} + u*${num(2 * (b - y) + m + n)}));
    }`;
  });
  return `float ${name}(float s){${pieces.join('\n')} return ${num(keys[keys.length - 1][1])};}\n`;
}

export const project = `
vec3 project(vec3 p,float focal){
  return vec3(vec2(960.,540.)+vec2(p.x,-p.y)*(focal/p.z),p.z);
}
vec2 gridUV(ivec2 cells){
  return vec2(gl_VertexID%(cells.x+1), gl_VertexID/(cells.x+1))/vec2(cells);
}
`;
