import {GUOFENG_COLORS as colors} from '../palette';
import {TUNABLES} from '../tunables';

const {paper: p, light, atmosphere: air, wetInk: wet} = TUNABLES;
const rgb = (hex: string) => {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  return `vec3(${channels.join(', ')})`;
};

const fib1Rad = (p.fiberAngle * Math.PI) / 180;
const fib2Rad = (p.crossAngle * Math.PI) / 180;
const fib1Dir = `vec2(${Math.cos(fib1Rad).toFixed(7)}, ${Math.sin(fib1Rad).toFixed(7)})`;
const fib2Dir = `vec2(${Math.cos(fib2Rad).toFixed(7)}, ${Math.sin(fib2Rad).toFixed(7)})`;

const fiberFn = `float fiber(vec2 pos, vec2 dir, float lengthScale) {
  vec2 q = vec2(dot(pos,dir), dot(pos,vec2(-dir.y, dir.x)));
  q /= vec2(lengthScale, ${p.fiberWidth});
  float gain = 1.0 - smoothstep(0.7, 2.0, fwidth(q.y));
  if (gain <= 0.0) return 0.0;
  float strand = noise2(q);
  return gain * strand * smoothstep(0.11, 0.4, abs(strand));
}`;

export const vertexSource = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

export const fragmentSource = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 resolution;
uniform vec2 center;
uniform mat2 inverseCamera;
uniform vec3 paperBounds; // width, top, bottom
uniform float frame;
out vec4 color;

float hash(ivec2 cell) {
  uvec2 v = uvec2(cell);
  uint h = v.x * 0x9e3779b9u + v.y * 0x85ebca6bu;
  h = (h ^ (h >> 16)) * 0x7feb352du;
  h = (h ^ (h >> 15)) * 0x846ca68bu;
  return float(h ^ (h >> 16)) * (1.0 / 4294967296.0);
}

float noise2(vec2 pos) {
  ivec2 i = ivec2(floor(pos));
  vec2 u = fract(pos);
  u = u*u*(3.0-2.0*u);
  float a = mix(hash(i), hash(i+ivec2(1,0)), u.x);
  float b = mix(hash(i+ivec2(0,1)), hash(i+ivec2(1,1)), u.x);
  return mix(a,b,u.y) - 0.5;
}

${fiberFn}

float band(float distancePx, float widthPx) {
  float q = distancePx / widthPx;
  return exp(-q*q);
}

float mountains(vec2 pos, float v, float pulp, float tooth, float strands) {
  float seconds = (frame - 1.0) / 30.0;
  float age = clamp((frame - 1.0) / ${air.spreadFrames.toFixed(1)}, 0.0, 1.0);
  float shift = clamp((center.x - resolution.x*0.5) * ${air.parallax},
                      -${air.maxShift.toFixed(1)}, ${air.maxShift.toFixed(1)});
  vec2 wind = vec2(seconds * ${air.speed} + shift, 2.4*sin(seconds*0.31));
  float mist = noise2((pos+wind) / vec2(252.0,39.0));
  float vapor = noise2((pos-wind) / vec2(109.0,14.0));
  float ridge = 0.69 + 0.31*noise2(vec2(pos.x/315.0, 9.0))
                     + 0.095*noise2(vec2(pos.x/78.0, 3.0))
                     + 0.024*noise2(vec2(pos.x/15.0, 8.0));
  float ridgeDistance = (ridge-v)*(paperBounds.z-paperBounds.y);
  float d = ridgeDistance + 23.0*(1.0-sqrt(age))
          + ${wet.capillaryWarp}*(tooth+strands) + 14.0*pulp;
  float widthPx = max(${wet.edgeWidth}, fwidth(ridgeDistance)) * (1.0+0.48*pulp);
  float deposit = band(d, widthPx) * ${wet.edgeStrength};
  float retreat = band(d+7.0, ${wet.backrunWidth}) * ${wet.backrunStrength} * smoothstep(0.45,0.92,age);
  float ink = ${air.farInk} * (1.0-smoothstep(-8.0,8.0,d)) * (1.0-${wet.granulation}*tooth)
            + (deposit-retreat)*smoothstep(-0.35,0.27,pulp+strands);
  float cloud = 0.65*mist + 0.35*vapor;
  ink = max(0.0,ink)*(1.0-smoothstep(0.72,0.94,v))*smoothstep(-0.4,0.23,0.11-cloud)
      + ${air.mistInk}*smoothstep(-0.24,0.4,cloud)*band(v-0.74,0.15);
  return min(ink, mix(${air.readingInk},0.11,smoothstep(0.55,0.76,v)));
}

void main() {
  vec2 screen = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y);
  vec2 pos = center + inverseCamera*(screen-0.5*resolution);
  if (pos.x < -4.0 || pos.x > paperBounds.x + 4.0 || pos.y < paperBounds.y - 4.0 || pos.y > paperBounds.z + 4.0) {
    color = vec4(${rgb(colors.paper)}, 1.0);
    return;
  }
  float v = (pos.y-paperBounds.y)/(paperBounds.z-paperBounds.y);
  vec2 warp = vec2(noise2(pos/71.0),noise2(pos/48.0+19.0));
  float pulp = noise2((pos+warp*27.0)/${p.pulpScale.toFixed(1)}) + 0.46*warp.x;
  vec2 bent = pos + warp*5.2 + pulp*2.7;
  float strands = fiber(bent, ${fib1Dir}, ${p.fiberLength.toFixed(1)})
                + ${p.crossStrength}*fiber(bent, ${fib2Dir}, ${(p.fiberLength*0.65).toFixed(1)});
  float toothFade = 1.0-smoothstep(1.2,2.8,fwidth(pos.x));
  float tooth = toothFade > 0.0 ? noise2(pos/${p.toothScale}) * toothFade : 0.0;
  float edge = min(min(pos.x,paperBounds.x-pos.x), min(pos.y-paperBounds.y,paperBounds.z-pos.y));
  float patina = ${p.edgeAging} * exp(-max(0.0,edge)/38.0) + 0.23*smoothstep(0.15,0.63,pulp);
  vec3 sheet = mix(${rgb(colors.paper)}, ${rgb(colors.paperShadow)}, patina);
  sheet += ${p.pulpContrast}*pulp + ${p.fiberContrast}*strands + ${p.toothContrast}*tooth;
  float fold = pos.x - 537.0 + 7.0*pulp + 1.8*warp.x;
  sheet += (band(fold-3.0,2.7)-band(fold,1.8))*0.009;
  sheet = mix(sheet, ${rgb(colors.mineralBlue)}, mountains(pos,v,pulp,tooth,strands));
  vec2 offset = screen/resolution - vec2(${light.x},${light.y});
  float falloff = smoothstep(0.0,0.63,dot(offset,offset));
  color = vec4(sheet + mix(${light.lift}, -${light.shade}, falloff),1.0);
}`;
