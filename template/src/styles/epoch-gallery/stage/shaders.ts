export const vertex = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(corner, 0., 1.);
}`;

export const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 resolution;
uniform vec3 camera;
uniform vec4 panels[8]; // center and half extents, in wall coordinates
uniform vec3 tint[8];
uniform vec2 lamp;
uniform vec3 light;
uniform vec3 finish;
uniform float seconds, floorY, focus;
uniform bool overview;
out vec4 color;

float hash(vec2 p) {
  uvec2 n = uvec2(ivec2(p));
  uint h = (n.x * 1597334677u) ^ (n.y * 3812015801u);
  h = (h ^ (h >> 16u)) * 2246822519u;
  return float(h ^ (h >> 13u)) / 4294967296.;
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
             mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y) - .5;
}

float dust(vec2 p) {
  // Each mote stays inside its cell even after drift, so no wrapping discontinuity.
  vec2 id = floor(p / 154.);
  float seed = hash(id);
  vec2 center = 77. + 51. * sin(vec2(seed, hash(id+12.)) * 32. + seconds * vec2(.16,.23));
  float d = length(mod(p,154.) - center);
  return seed * (1. - smoothstep(.25, 1.25 + 1.1 * seed, d));
}

vec3 stone(vec2 p, float depth, vec3 reflection) {
  float scale = 1. + depth / 330.;
  vec2 uv = vec2((p.x-camera.x)/scale + camera.x, depth * 3.8 / scale);
  float rough = noise(uv / 83.) + .45 * noise(uv / 13.);
  float grain = noise(uv / 3.);
  vec2 slab = uv / vec2(540.,325.);
  vec2 edge = abs(fract(slab + .5) - .5);
  vec2 seam = smoothstep(vec2(0.), fwidth(slab) * 1.3, edge);
  vec3 c = vec3(.098,.101,.098) + .024 * rough + .041 * grain;
  c += vec3(.022,.032,.037) * smoothstep(12.,210.,depth);
  c += reflection * light.z * (.88 + rough * .28 + grain * .4) * exp(-depth/260.);
  c *= (.73 + .27 * seam.x * seam.y) * (1. - .73 * exp(-depth/13.));
  return c;
}

void main() {
  vec2 screen = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y);
  vec2 p = (screen - resolution * .5) / camera.z + camera.xy;
  float depth = p.y - floorY;
  float wash = 0., beam = 0., shadow = 0.;
  vec3 reflected = vec3(0.);
  for (int i=0; i<8; ++i) {
    vec4 box = panels[i];
    vec2 delta = p - box.xy;
    float power = overview && i != 7 ? 1. - .76 * focus : 1.;
    vec2 size = box.zw;
    float spread = size.x * 1.16;
    float across = delta.x / spread;
    if (abs(across) > 2.6) continue;
    float reach = (delta.y + size.y * .24) / (size.y * 1.65);
    wash += exp(-1.45 * across * across - reach * reach) * power;
    vec2 dist = max(abs(delta - vec2(2., overview ? 6. : 12.)) - size, 0.);
    shadow = max(shadow, exp(-length(dist) / (overview ? 11. : 22.)));
    if (!overview || i >= 4) {
      float u = delta.x / (size.x * .87 + max(0.,depth)*.38);
      reflected += (tint[i] + vec3(.23,.18,.14)) * exp(-u*u*1.2) * power;
    }
    if (!overview || i < 4) {
      float dy = p.y - lamp.y;
      float dx = delta.x + lamp.x * (1. - clamp(dy/370.,0.,1.));
      float width = 16. + max(dy,0.) * (overview ? .55 : 1.52);
      float cone = exp(-2.1 * dx * dx / (width*width));
      float intensity = overview && i != 3 ? 1. - .76 * focus : 1.;
      beam += intensity * (cone * smoothstep(-5.,15.,dy) * exp(-abs(dy)/425.)
              + 1.5 * exp(-abs(dy)/24. - dx*dx/3600.));
    }
  }

  vec3 warm = vec3(1.,.884,.725);
  float plaster = noise(p/255.) + .48*noise(p/35.) + .38*noise(p/3.3);
  float tooth = noise(p/vec2(1.35,4.6)) * (1.-smoothstep(.9,1.7,fwidth(p.x)));
  vec3 wall = vec3(.128,.123,.117) + vec3(.012,.018,.021) * smoothstep(200.,880.,p.y);
  wall += warm * wash * light.x * (.5 + .5 * smoothstep(-95.,165.,p.y));
  wall += (.026 + .034 * wash) * (plaster + .55 * tooth);
  wall *= (1. - .84 * shadow) * (1. - .56 * exp(-abs(depth)/31.));
  wall += warm * (light.y*beam + finish.y*dust(p)*min(1.,beam+wash*.44));
  wall = mix(wall, vec3(.055,.051,.048), smoothstep(-14.,-12.,depth));
  wall += warm * (.12 + .17*wash) * exp(-abs(depth+12.)*1.7);
  vec3 floorColor = stone(p, max(0.,depth), reflected);
  vec3 c = mix(wall, floorColor, smoothstep(-.6,.6,depth));
  vec2 uv = screen / resolution - .5;
  c *= 1. - finish.x * smoothstep(.075,.5,dot(uv,uv));
  c += (hash(floor(screen))-.5) * (2.*finish.z/255.);
  color = vec4(c,1.);
}`;
