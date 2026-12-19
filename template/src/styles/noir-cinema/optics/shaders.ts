import {TUNABLES as T} from '../tunables';

const {stock, blinds, atmosphere} = T;
export const vertex = `#version 300 es
void main() {
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}`;

export const fragment = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 resolution;
uniform vec4 aperture;
uniform vec2 weave;
uniform vec3 blind;
uniform vec4 wipe;
uniform float frame;
out vec4 color;

float hash(ivec2 cell) {
  uvec2 v = uvec2(cell);
  uint h = (v.x * 0x9e3779b9u) ^ (v.y * 0x85ebca6bu) ^ ${stock.seed}u;
  h = (h ^ (h >> 16)) * 0x7feb352du;
  h = (h ^ (h >> 15)) * 0x846ca68bu;
  return float((h ^ (h >> 16)) >> 8) / 16777216.0;
}

float field(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 w = fract(p);
  w = w*w*(3.0 - 2.0*w);
  return mix(mix(hash(i), hash(i+ivec2(1,0)), w.x),
             mix(hash(i+ivec2(0,1)), hash(i+ivec2(1,1)), w.x), w.y);
}

float smoke(vec2 p) {
  float t = frame * ${atmosphere.drift};
  vec2 q = p + vec2(-t*3.0,t*1.8);
  float veil = field(q / vec2(189.0,143.0));
  q += 51.0 * vec2(veil, field(q/113.0 + t*0.09));
  float folds = field((q + vec2(-t, t*2.0)) / vec2(79.0,43.0));
  float wisps = field((q + 24.0 * folds) / vec2(29.0,17.0));
  return 0.40*veil + 0.39*folds + 0.21*wisps;
}

float particles(vec2 p, float drift) {
  vec2 grid = (p + vec2(frame*0.10,frame*0.17)*drift) / 33.0;
  ivec2 cell = ivec2(floor(grid));
  float seed = hash(cell);
  vec2 center = 0.19 + 0.62*vec2(hash(cell+31),hash(cell-19));
  center.x += 0.10*sin(seed*58.0+frame*0.024);
  float radius = length(fract(grid)-center)*33.0;
  return step(1.0-${atmosphere.dustDensity}, seed) * (1.0-smoothstep(0.15,0.88,radius));
}

float rain(vec2 p) {
  vec2 grid = vec2(p.x+p.y*0.16, p.y-frame*6.4) / vec2(7.0,34.0);
  ivec2 cell = ivec2(floor(grid));
  vec2 d = fract(grid) - (0.3 + 0.4*vec2(hash(cell),hash(cell+7)));
  return step(0.72, hash(cell-17)) * (1.0-smoothstep(0.0,1.0,length(d*vec2(14.0,4.8))));
}

float ellipse(vec2 d) { return exp(-dot(d,d)); }

float shafts(vec2 p, vec3 beam, float haze, float distanceToWindow) {
  float pitch = float(${blinds.pitch});
  float phase = (dot(p,beam.xy) - beam.z) / pitch;
  float sum = 0.0;
  float transmission = 1.0;
  const int count = ${blinds.depthSamples};
  for (int i = 0; i < count; ++i) {
    float z = (float(i)+0.5)/float(count);
    float spread = 1.0 + ${blinds.perspective}*distanceToWindow*z;
    float edge = abs(fract(phase/spread + 0.5 + z*0.055) - 0.5);
    float penumbra = mix(float(${blinds.nearSoftness}), float(${blinds.farSoftness}), z*distanceToWindow) / pitch;
    float opening = ${blinds.opening}*0.5;
    float visible = 1.0 - smoothstep(opening-penumbra, opening+penumbra, edge);
    float density = 0.32 + 0.95*haze + 0.29*field(p/71.0 + vec2(z*2.1, frame*0.001));
    sum += transmission * density * visible;
    transmission *= 1.0 - density * 0.065;
  }
  return sum / float(count);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y) - aperture.xy;
  if (any(lessThan(pixel,vec2(0.0))) || any(greaterThanEqual(pixel,aperture.zw))) {
    color = vec4(vec3(3.0/255.0),1.0);
    return;
  }
  vec2 uv = (pixel-weave)/aperture.zw;
  vec2 p = (uv-0.5)*aperture.zw/max(aperture.z/1000.0, aperture.w/420.0);
  float haze = smoke(p);
  float depth = clamp(1.0-uv.x,0.0,1.0);
  vec3 beam = uv.x*100.0 < wipe.w + float(${T.shutter.slant})*uv.y ? wipe.xyz : blind;
  float shaft = shafts(p,beam,haze,depth);
  vec2 source = uv-vec2(0.82,0.20);
  float cone = ellipse(vec2(source.x*1.92, (dot(p,beam.xy)+21.0*sin(frame/94.0))/(100.0+depth*174.0)));
  float pool = ellipse((uv-vec2(0.50,0.44))*vec2(4.3,2.9));
  float light = cone * (${blinds.shaftStrength}*shaft + ${atmosphere.searchlight}*haze);
  float windowLight = ellipse(source*vec2(5.8,3.3));
  float air = ${atmosphere.smokeDensity}*haze*(pool + cone*0.42);
  float halo = ${stock.halation}*(windowLight + ellipse(source*vec2(13.0,9.0))*2.5);
  float specks = particles(p,1.0) + 0.55*particles(p*1.26+23.0,0.61);
  float exposure = 0.006 + air + light + halo + windowLight*rain(p)*${atmosphere.rainStrength};
  exposure += specks*light*1.8 + pool*0.16;
  vec2 corner = pixel/aperture.zw-0.5;
  exposure *= ${stock.exposure}*(1.0-${stock.vignette}*dot(corner,corner)*2.0);
  float printLight = exposure*exposure / (exposure + ${stock.toe});
  float silver = 1.0 - exp(-printLight / ${stock.shoulder});
  color = vec4(vec3(0.033) + vec3(0.958,0.955,0.944)*pow(silver,0.64),1.0);
}`;
