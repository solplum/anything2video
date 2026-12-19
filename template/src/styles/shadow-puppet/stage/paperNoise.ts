import {TUNABLES} from '../tunables';

const paper = TUNABLES.paper;

// GLSL ES does not implicitly convert integer literals to floats in arithmetic.
export function glsl(parts: TemplateStringsArray, ...values: (number | string)[]) {
  return parts.reduce((source, part, i) => {
    const value = values[i - 1];
    const literal = typeof value === 'number' && Number.isInteger(value) ? value.toFixed(1) : value;
    return source + literal + part;
  });
}

export const paperNoise = glsl`
float hashPixel(ivec2 pixel) {
  uvec2 p = uvec2(pixel);
  uint n = p.x * 0x9e3779b9u + p.y * 0x85ebca6bu;
  n = (n ^ (n >> 16u)) * 0x7feb352du;
  n = (n ^ (n >> 15u)) * 0x846ca68bu;
  return float((n ^ (n >> 16u)) >> 8u) / 16777216.0;
}

float noise2d(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hashPixel(i), hashPixel(i+ivec2(1,0)), f.x),
             mix(hashPixel(i+ivec2(0,1)), hashPixel(i+ivec2(1,1)), f.x), f.y) - 0.5;
}

float pulp(vec2 p) {
  vec2 q = p / ${paper.pulpScale};
  mat2 turn = mat2(1.6, 1.2, -1.2, 1.6);
  return noise2d(q) + 0.55 * noise2d(turn*q) + 0.3 * noise2d(turn*turn*q);
}

float fibers(vec2 p) {
  p.y += 2.4 * noise2d(p / 42.0);
  vec2 strand = p / vec2(${paper.fiberLength}, ${paper.fiberWidth});
  return noise2d(strand) * (0.8 + noise2d(p / 17.0));
}

float cloth(vec2 p, float thickness) {
  vec2 phase = (p + vec2(thickness, noise2d(p / 65.0)) * 3.0)
             * 6.2831853 / vec2(${paper.warpPitch}, ${paper.weftPitch});
  vec2 halfWidth = max(0.5 * fwidth(phase), vec2(0.001));
  vec2 thread = cos(phase) * sin(halfWidth) / halfWidth;
  float overUnder = cos(phase.x * 0.5) * cos(phase.y * 0.5);
  return (thread.x + thread.y) * 0.55 + overUnder * thread.x * thread.y * 0.45;
}

float paperDensity(vec2 p, float thickness) {
  float fiber = fibers(mat2(0.96,0.28,-0.28,0.96)*p)
              + fibers(mat2(0.6,-0.8,0.8,0.6)*p);
  return ${paper.pulpStrength} * thickness + ${paper.fiberStrength} * fiber
       + ${paper.weaveStrength} * cloth(p, thickness)
       + ${paper.grainStrength} * (hashPixel(ivec2(p)) - 0.5);
}
`;
