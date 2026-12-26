export const vertex = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

export const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D terrain;
uniform vec2 resolution;
uniform vec4 camera; // focus, inverse zoom, inverse rotation in radians
uniform vec3 mask;   // origin in texels, texels per world unit
uniform vec3 landColor, seaColor, highland;
uniform uint seed;
uniform vec4 paper;  // cloud scale, amplitude, fibre scale, amplitude
uniform vec3 patina; // oxidation, grain, dither
uniform vec4 relief; // normal strength, valley depth, contour count, ink density
uniform vec4 lamp;   // center, intensity, falloff at edges
uniform vec2 smoke;  // phase, density
out vec4 pixel;

float hash(vec2 p) {
  uvec2 v = uvec2(ivec2(p));
  uint n = (v.x * 1597334677u + v.y * 3812015801u) ^ seed;
  n = (n ^ (n >> 16u)) * 2246822519u;
  n = (n ^ (n >> 13u)) * 3266489917u;
  return float(n ^ (n >> 16u)) / 4294967296.0;
}

float noiseAt(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
             mix(hash(i+vec2(0,1)), hash(i+vec2(1)), f.x), f.y) - 0.5;
}

float fine(vec2 p) {
  vec2 footprint = fwidth(p);
  float fw = max(footprint.x,footprint.y);
  if (fw >= 1.65) return 0.0;
  return noiseAt(p) * (1.0-smoothstep(0.65, 1.65, fw));
}

float etch(float phase) {
  float w = max(fwidth(phase), 0.0001);
  float d = abs(fract(phase+0.5)-0.5);
  return (1.0-smoothstep(0.16*w, 1.05*w, d)) * (1.0-smoothstep(0.26,0.6,w));
}

void main() {
  vec2 screen = vec2(gl_FragCoord.x, resolution.y-gl_FragCoord.y);
  vec2 uv = screen / resolution;
  float c = cos(camera.w), s = sin(camera.w);
  vec2 world = camera.xy + mat2(c,s,-s,c) * ((screen-resolution*0.5)*camera.z);
  vec2 tex = (world*mask.z-mask.xy) / vec2(textureSize(terrain,0));
  float land = texture(terrain,tex).r;
  // Use two world-scale footprints to round terraces without softening coastlines.
  float lod = max(0.0, log2(mask.z * max(camera.z, 1.6)));
  vec2 bands = mix(textureLod(terrain,tex,lod).gb, textureLod(terrain,tex,lod+1.65).gb, 0.62);
  float pulp = noiseAt(world/paper.x) + 0.54*noiseAt(world/49.0);
  float grain = noiseAt(world/12.0);
  float toothFade = 1.0-smoothstep(1.9,4.8,camera.z);
  float tooth = toothFade > 0.0 ? noiseAt(world/2.9) * toothFade : 0.0;
  float h = bands.x * (1.0+0.34*grain+0.16*tooth) - relief.y*bands.y;
  vec2 slope = vec2(dFdx(h),-dFdy(h)) / camera.z;
  vec3 normal = normalize(vec3(-slope*relief.x,1.0));
  const vec3 light = vec3(-0.5335058,-0.5812824,0.6051708);
  float shade = dot(normal,light)-light.z;
  float level = h*relief.z;
  float contours = etch(level) * smoothstep(0.014,0.07,h) *
                   (0.62+0.38*cos(level*1.570796));
  vec3 earth = mix(landColor,highland,clamp(0.87*h,0.0,1.0));
  earth += 0.34*shade - contours*relief.w + 0.042*bands.y;
  float wave = etch(world.y/4.6 + 0.28*grain);
  vec3 sea = seaColor + 0.09*textureLod(terrain,tex,lod+2.0).r - wave*0.048;
  vec3 color = mix(sea,earth,land);

  vec2 fibres = world/paper.z + 0.25*vec2(grain,pulp);
  float flax = fine(vec2(fibres.x, 6.0*fibres.y+fibres.x)) +
               0.68*fine(vec2(8.0*fibres.x-3.0*fibres.y, fibres.y));
  float dust = smoothstep(0.15,0.62, -pulp+0.5*grain+tooth*0.3);
  color += pulp*paper.y + (grain+tooth)*0.047 + paper.w*flax;
  color += patina.y * (fine(world*1.35)+fine(world*4.6));
  color -= dust*patina.x*vec3(0.63,0.92,1.26);

  vec2 delta = (uv-lamp.xy)*vec2(1.13,1.0);
  float glow = exp(-3.4*dot(delta,delta));
  vec2 edge = abs(2.0*uv-1.0);
  float rim = smoothstep(0.39,1.91,dot(edge,edge)+0.12*dust);
  color *= vec3(0.91,0.91,0.94) + lamp.z*glow*vec3(1.0,0.87,0.54);
  color = mix(color,vec3(0.14,0.083,0.043),rim*lamp.w);
  float haze = noiseAt(world/vec2(94,31)+vec2(smoke.x,pulp));
  color = mix(color,vec3(0.62,0.59,0.53),smoke.y*smoothstep(-0.07,0.46,haze));
  color += patina.z*(hash(floor(screen))-0.5);
  pixel = vec4(color,1.0);
}`;
