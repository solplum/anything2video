import {TUNABLES} from '../tunables';

const {studio, caustics, subtitles} = TUNABLES;

export const vertexShader = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

export const fragmentShader = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uResolution;
uniform vec2 uLightOffset;
uniform vec2 uGridOffset;
uniform float uGridZoom;
uniform float uSeconds;
uniform float uSafeBottom;
out vec4 fragColor;

float pixelNoise(uvec2 p) {
  uint h = p.x * 1597334677u ^ p.y * 3812015801u ^ 2246822519u;
  h = (h ^ (h >> 16)) * 0x7feb352du;
  h = (h ^ (h >> 15)) * 0x846ca68bu;
  return float(h ^ (h >> 16)) / 4294967296.0 - 0.5;
}

float light(vec2 p, vec2 center, vec2 extent) {
  vec2 q = (p - center) / extent;
  return exp(-dot(q, q));
}

// Distance along the normal keeps the focus narrow even on the steep parts.
float ribbon(vec2 p, float phase, float slope) {
  float a = p.x * 3.4 + 0.35 * sin(phase);
  float b = p.x * 6.2 + 0.48 * cos(phase);
  float center = slope * p.x + 0.094 * sin(a) + 0.036 * sin(b);
  float dy = slope + 0.3196 * cos(a) + 0.2232 * cos(b);
  float focus = 0.5 + 0.5 * cos(b + 0.7);
  float d = (p.y - center) * inversesqrt(1.0 + dy * dy) * 1080.0;
  vec3 widths = vec3(${caustics.coreWidth}, ${caustics.shoulderWidth}, ${caustics.envelopeWidth});
  vec3 q = (vec3(d) + vec3(0.0, 9.0, 38.0)) / (widths * (1.6 - focus));
  vec3 bands = exp(-q * q);
  return dot(bands, vec3(0.38 * focus, 0.34, 0.28)) * (0.14 + 0.86 * focus);
}

float grid(vec2 pixel, vec2 uv, float lit) {
  vec2 p = (pixel - uGridOffset - 0.5 * uResolution) / uGridZoom;
  float depth = max(0.22, 1.0 + p.y / uResolution.y * 1.28);
  vec2 cell = p / (depth * ${studio.gridScale.toFixed(1)});
  vec2 footprint = fwidth(cell);
  vec2 edge = abs(fract(cell + 0.5) - 0.5) / max(footprint, vec2(0.0001));
  vec2 lines = (1.0 - smoothstep(vec2(0.0), vec2(1.1), edge))
             * (1.0 - smoothstep(vec2(0.08), vec2(0.22), footprint));
  float fade = smoothstep(0.32, 1.18, depth) * light(uv, vec2(0.5, 0.62), vec2(0.47, 0.43));
  return max(lines.x, lines.y * 0.76) * fade * (0.35 + 0.65 * lit);
}

vec3 encodeSRGB(vec3 linearColor) {
  return mix(linearColor * 12.92, 1.055 * pow(linearColor, vec3(1.0 / 2.4)) - 0.055,
             step(vec3(0.0031308), linearColor));
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  vec2 uv = pixel / uResolution;
  vec2 scene = (pixel - uLightOffset) / uResolution;
  vec2 p = (scene - 0.5) * uResolution / min(uResolution.x, uResolution.y);
  float key = light(scene, vec2(${studio.keyPosition}), vec2(0.32, 0.36));
  float fill = light(scene, vec2(${studio.fillPosition}), vec2(0.30, 0.38));
  float rim = light(scene, vec2(${studio.rimPosition}), vec2(0.34, 0.24));
  float shaft = light(vec2(p.x - p.y * 0.62, p.y), vec2(-0.31, -0.44), vec2(0.21, 0.62));
  vec3 field = vec3(0.020, 0.042, 0.089) * key
             + vec3(0.003, 0.036, 0.056) * fill
             + vec3(0.016, 0.014, 0.058) * rim
             + vec3(0.54, 0.78, 1.0) * shaft * ${studio.volumeStrength};

  vec2 phase = 6.2831853 * uSeconds / vec2(${caustics.primaryPeriodSec}, ${caustics.secondaryPeriodSec});
  float primary = ribbon(p + vec2(0.23, 0.13), phase.x, 0.54);
  float secondary = ribbon(vec2(-p.x + 0.41, p.y - 0.21), phase.y, 0.64);
  field += vec3(0.36, 0.84, 1.0) * primary * ${caustics.primaryStrength};
  field += vec3(0.42, 0.46, 1.0) * secondary * ${caustics.secondaryStrength};

  float floorLight = grid(pixel, uv, min(1.0, key + fill + rim));
  field += vec3(0.09, 0.22, 0.36) * floorLight * ${studio.gridOpacity};
  float falloff = 1.0 - ${studio.vignetteStrength} * dot(uv - 0.5, uv - 0.5) * 2.0;
  float fade = uSafeBottom < uResolution.y
    ? 1.0 - smoothstep(uSafeBottom - ${subtitles.fadeHeight.toFixed(1)}, uSafeBottom, pixel.y) : 1.0;
  vec3 hdr = vec3(0.0024, 0.0044, 0.0103) + field * falloff * fade;
  vec3 color = encodeSRGB(hdr / (1.0 + hdr));
  color += pixelNoise(uvec2(gl_FragCoord.xy)) * (${studio.ditherStrength} / 255.0);
  fragColor = vec4(color, 1.0);
}`;
