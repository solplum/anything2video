import {TUNABLES} from '../tunables';

const sky = TUNABLES.sky;

export const vertexShader = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

export const fragmentShader = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 resolution;
uniform vec4 camera;
uniform float seconds;
uniform float safe;
out vec4 frag;

float hash(uvec3 p) {
  uint h = p.x * 1597334677u ^ p.y * 3812015801u ^ p.z * 2798796415u ^ ${sky.seed}u;
  h = (h ^ (h >> 16)) * 2246822519u;
  h = (h ^ (h >> 13)) * 3266489917u;
  return float(h ^ (h >> 16)) / 4294967296.0;
}

float noise3(vec3 p) {
  uvec3 i = uvec3(ivec3(floor(p)));
  vec3 f = fract(p);
  f = f*f*(3.0-2.0*f);
  vec4 a = vec4(hash(i), hash(i+uvec3(0,1,0)), hash(i+uvec3(0,0,1)), hash(i+uvec3(0,1,1)));
  vec4 b = vec4(hash(i+uvec3(1,0,0)), hash(i+uvec3(1,1,0)), hash(i+uvec3(1,0,1)), hash(i+uvec3(1)));
  vec4 x = mix(a,b,f.x);
  vec2 y = mix(x.xz,x.yw,f.y);
  return mix(y.x,y.y,f.z);
}

vec2 plane(vec2 p, float pan, float zoom) {
  float a = camera.w * pan;
  mat2 rot = mat2(cos(a), sin(a), -sin(a), cos(a));
  return rot * p / mix(1.0,camera.z,zoom) + camera.xy * pan;
}

float sq(vec2 p) { return dot(p,p); }

vec3 nebula(vec2 p) {
  float t = seconds * ${sky.drift};
  vec2 q = vec2(p.x, p.y - 0.29*p.x);
  q += ${sky.warp} * sin(q.yx*3.0 + vec2(t,-t));
  float gas = 0.58 * noise3(vec3(q*vec2(1.35,2.4),t))
            + 0.28 * noise3(vec3(q*vec2(2.85,6.5),9.0-t*0.75))
            + 0.14 * noise3(vec3(q*vec2(5.6,12.0),16.0+t*0.5));
  float blue = exp(-sq((q-vec2(-0.95,-0.08))*vec2(0.8,2.25)));
  float violet = exp(-sq((q-vec2(0.9,-0.33))*vec2(0.85,1.5)));
  return vec3(0.0014,0.003,0.009) + (0.35+2.6*gas*gas) *
    (vec3(0.004,0.021,0.043)*blue + vec3(0.012,0.009,0.038)*violet);
}

vec2 well(vec2 d) {
  float r = inversesqrt(0.32 + sq(d));
  return d * r*r*r;
}

float lines(vec2 uv, float width) {
  vec2 px = max(fwidth(uv),vec2(0.00001));
  vec2 dist = abs(fract(uv+0.5)-0.5)/px;
  vec2 ink = (1.0-smoothstep(vec2(0.0),vec2(width+0.5),dist)) *
             (1.0-smoothstep(vec2(0.045),vec2(0.18),px));
  return max(ink.x,ink.y);
}

float metric(vec2 p, vec2 a, vec2 b, float light) {
  vec2 q = p + ${sky.curvature} * (well(a-p) + 0.8 * well(b-p));
  float horizon = 0.66 - q.y + 0.16*q.x;
  float depth = 1.0/max(horizon,0.12);
  vec2 uv = vec2((q.x+0.22)*depth - 0.34*depth, depth) * vec2(9.0,5.5);
  float grid = ${sky.fineGrid}*lines(uv,0.65) + ${sky.majorGrid}*lines(uv/5.0,1.05)
             + 0.15*light*lines(uv/5.0,1.35);
  return grid * smoothstep(0.12,0.65,horizon);
}

float interference(vec2 p, vec2 a, vec2 b) {
  float t = seconds * ${sky.fieldSpeed};
  float wave = 0.55*sin(4.7*length(p-a)-t)
             + 0.27*sin(dot(p,vec2(2.8,-5.2))+t*0.7)
             + 0.18*sin(7.0*length((p-b)*vec2(0.65,1.2))-1.3*t);
  float field = p.y - 0.26*p.x + 0.37 + 0.24*wave;
  float px = max(fwidth(field),0.00015);
  float d = abs(field)/px;
  float side = min(abs(field+0.095),abs(field-0.16))/px;
  float core = 0.28*exp(-0.85*d*d) + 0.07*exp(-0.32*d);
  float halo = 0.045*exp(-0.055*d) + 0.025*exp(-4.0*abs(field));
  return (core + halo + 0.08*exp(-0.65*side)) * (0.72+0.28*wave);
}

float dust(vec2 p, float density, uint layer, float radius) {
  vec2 uv = p*density;
  uvec3 cell = uvec3(ivec2(floor(uv)),layer);
  float seed = hash(cell);
  vec2 offset = vec2(seed,hash(cell+uvec3(0,0,1)))-0.5;
  float phase = 6.283185*hash(cell+uvec3(0,0,2));
  offset = 0.68*offset + 0.045*sin(vec2(phase,-phase)+seconds*vec2(0.18,0.29));
  vec2 d = (fract(uv)-0.5-offset)*resolution.y/(2.0*density);
  float r = radius*(0.68+0.55*seed);
  float glow = exp(-sq(d)/(r*r)) + 0.035*exp(-sq(d)/(9.0*r*r));
  if (layer == 30u && seed > 0.65) {
    glow += 0.19*exp(-min(abs(d.x),abs(d.y))*2.8-length(d)*0.32);
  }
  return glow*(0.74+0.26*sin(phase+seconds*0.52));
}

void main() {
  vec2 screen = gl_FragCoord.xy/resolution;
  vec2 p = (2.0*gl_FragCoord.xy-resolution)/resolution.y;
  vec2 a = vec2(-0.88,-0.31)+0.14*sin(seconds*vec2(0.16,0.21));
  vec2 b = vec2(0.97,0.06)+0.17*cos(seconds*vec2(0.22,0.14));
  float y = (1.0-screen.y)/safe;
  float edge = smoothstep(0.38,1.0,length(vec2(screen.x*2.0-1.0, (y-0.45)*1.9)));
  float mask = (0.19+0.81*edge)*smoothstep(0.035,0.33,y);
  vec3 color = nebula(plane(p,0.035,0.02));
  float light = interference(plane(p,0.24,0.16),a,b);
  float grid = metric(plane(p,0.18,0.12),a,b,light*3.0);
  color += mask*vec3(0.022,0.09,0.17)*grid;
  color += mask*vec3(0.16,0.78,1.0)*light*${sky.radiance};
  float count = inversesqrt(resolution.x/resolution.y);
  vec3 stars = vec3(0.035,0.061,0.095)*dust(plane(p,0.08,0.05),11.0*count,10u,0.76)
             + vec3(0.075,0.23,0.32)*dust(plane(p,0.15,0.1),5.7*count,20u,1.02)
             + vec3(0.7,0.47,0.21)*dust(plane(p,0.28,0.2),2.25*count,30u,1.55);
  color += stars*(0.42+mask+light);
  color *= ${sky.exposure}*(1.0-${sky.vignette}*smoothstep(0.25,1.65,sq(2.0*screen-1.0)));
  color = color/(1.0+color);
  color = mix(12.92*color,1.055*pow(color,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),color));
  float grain = hash(uvec3(gl_FragCoord.xy,0.0))-0.5;
  frag = vec4(color+grain*${sky.dither},1.0);
}`;
