import {TUNABLES} from '../tunables';
import {glsl, paperNoise} from './paperNoise';

const {light, edge, paper} = TUNABLES;

export const vertexSource = `#version 300 es
void main() {
  vec2 pos = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

export const fragmentSource = glsl`#version 300 es
precision highp float;
precision highp int;
uniform vec2 resolution;
uniform vec2 border;
uniform vec4 lamp; // x, y, intensity, radius scale
out vec4 fragColor;

${paperNoise}

float extinction(vec2 p, float side, float pulpNoise) {
  vec2 fromStart = p - border;
  vec2 fromEnd = resolution - border - p;
  vec2 nearEdge = min(fromStart, fromEnd);
  float d = max(0.0, min(nearEdge.x, nearEdge.y));
  float soot = (1.0 - smoothstep(0.0, ${edge.sootWidth} * side, d))
             * mix(${edge.upperSootBias}, 0.9, p.y / resolution.y)
             * (1.0 + 0.48 * pulpNoise + 0.16 * noise2d(p / 24.0));
  vec2 shift = (lamp.xy / resolution - 0.5) * 0.8;
  vec2 reach = min(fromStart / (1.0 + shift), fromEnd / (1.0 - shift));
  float shadowDistance = max(0.0, min(reach.x, reach.y));
  return ${edge.sootStrength} * soot + 0.95 * exp(-d / ${edge.contactWidth})
       + 0.48 * exp(-shadowDistance / ${edge.castWidth});
}

vec3 encode(vec3 c) {
  // Compress only the shoulder to preserve the fibers in the flame.
  c = min(c, 0.78) + 0.22 * (1.0 - exp(-max(c - 0.78, 0.0) / 0.22));
  return mix(12.92*c, 1.055*pow(c, vec3(1.0/2.4))-0.055, step(vec3(0.0031308), c));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y);
  float side = min(resolution.x, resolution.y);
  float thickness = pulp(p);
  float density = paperDensity(p, thickness);
  vec2 delta = (p - lamp.xy) / (side * lamp.w);
  float r2 = dot(delta, delta);
  float core = exp(-r2 / ${2 * light.coreRadius ** 2});
  float halo = exp(-r2 / ${2 * light.haloRadius ** 2});
  float spill = 1.0 / (1.0 + r2 / ${light.spillRadius ** 2});
  vec3 glow = vec3(1.0, 0.99, 0.95) * core * ${light.coreGain}
            + vec3(1.0, 0.82, 0.46) * halo * ${light.haloGain}
            + vec3(1.0, 0.32, 0.06) * spill * ${light.spillGain};
  vec3 energy = vec3(1.0, 0.28, 0.05) * ${light.ambientGain}
              + max(lamp.z, 0.0) * glow * exp(-density);
  vec3 color = encode(energy * exp(-vec3(0.9, 1.45, 1.8) * extinction(p, side, thickness)));
  color += (hashPixel(ivec2(gl_FragCoord.xy)) - 0.5) * ${paper.ditherStrength};
  fragColor = vec4(color, 1.0);
}`;
