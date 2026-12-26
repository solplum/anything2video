import {TUNABLES} from '../tunables';

const {sky, volume, embers} = TUNABLES;

export const vertex = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const fragment = `#version 300 es
precision highp float;
precision highp int;
out vec4 outColor;

uniform vec4 uView;   // horizon anchor (pixels), focal length, roll
uniform vec3 uClock;  // seconds, ember travel, cloud parallax
uniform vec4 uLight;  // sun slope, anisotropy, shafts, exposure
uniform vec2 uAir;    // extinction, ember activity
uniform vec3 bgTop, bgMid, bgHorizon, fog, rimLight, accentSoft;

float hash(uvec3 p) {
  uint h = p.x * 1597334677u ^ p.y * 3812015801u ^ p.z * 2798796415u;
  h = (h ^ (h >> 16u)) * 2246822519u;
  h = (h ^ (h >> 13u)) * 3266489917u;
  return float(h ^ (h >> 16u)) / 4294967296.0;
}

float noise3(vec3 p) {
  uvec3 i = uvec3(ivec3(floor(p)));
  vec3 f = fract(p);
  f = f*f*(3.0-2.0*f);
  const uvec3 x = uvec3(1,0,0), y = uvec3(0,1,0), z = uvec3(0,0,1);
  vec4 a = vec4(hash(i), hash(i+y), hash(i+z), hash(i+y+z));
  vec4 b = vec4(hash(i+x), hash(i+x+y), hash(i+x+z), hash(i+x+y+z));
  vec4 c = mix(a,b,f.x);
  vec2 d = mix(c.xy,c.zw,f.z);
  return mix(d.x,d.y,f.y);
}

float cloud(vec3 p) {
  return 0.57*noise3(p) + 0.29*noise3(p*2.13+8.3) + 0.14*noise3(p*4.47+15.7);
}

vec3 atmosphere(vec2 q, vec3 rd, float mu, float mie, float direct) {
  float rayleigh = 0.05968*(1.0+mu*mu);
  float h = max(0.0, rd.y);
  vec3 trans = exp(-vec3(0.044,0.087,0.16)/(h+0.047));
  vec3 base = mix(bgMid*2.4, bgTop, smoothstep(0.07,0.64,h));
  vec3 scatter = mix(bgMid, fog, 0.10)*rayleigh*float(${sky.rayleighStrength})*3.8;
  vec3 color = base*trans + scatter*(1.0-trans);
  float band = exp(-abs(q.y)/${sky.horizonWidth});
  color += mix(accentSoft, bgHorizon, band)*band*(0.36+0.68*mu);
  color += mix(bgHorizon,rimLight,direct)*mie*${sky.mieStrength}*(0.058+0.31*band);
  float d = length(q-vec2(0.0,uLight.x));
  float disc = 1.0-smoothstep(${sky.sunRadius}-0.001,${sky.sunRadius}+0.001,d);
  color += mix(rimLight,vec3(1.0),0.45)*disc*smoothstep(-0.01,0.018,uLight.x)*${sky.sunIntensity};
  return color;
}

vec3 integrate(vec3 color, vec2 q, vec3 rd, float mie, float direct, float jitter) {
  const int steps = ${volume.steps};
  const float ds = 2.4 / float(steps);
  float wind = uClock.x*${volume.windSpeed};
  float T = 1.0;
  vec3 light = vec3(0.0);
  vec2 delta = q-vec2(0.0,uLight.x);
  float sheet = 0.31 / max(0.12, delta.y + 0.15);
  float shaftBase = direct*uLight.z*${volume.rayStrength}*smoothstep(-0.04,0.13,delta.y);
  float skyFade = (0.29+mie)*(1.0-smoothstep(0.2,0.69,q.y));
  bool traceShaft = shaftBase * skyFade > 0.0;
  float shadowX = delta.x*sheet*4.8 + wind;
  float shadowZ = 1.8+sheet*0.3;
  float windZ = wind*0.23;
  float windZ2 = wind*0.24;
  float invDs = ds*uAir.x*${volume.density};
  for (int i=0; i<steps; ++i) {
    vec3 p = rd*(0.55+(float(i)+0.5+0.27*jitter)*ds);
    p.x += uClock.z;
    vec3 field = p*vec3(2.2,11.5,1.8) + vec3(wind,0.0,windZ2);
    float body = cloud(field);
    float bank = exp(-abs(p.y-0.055)*${volume.heightFalloff});
    float smoke = exp(-abs(p.x+0.62)*7.0)*exp(-abs(p.y-0.24)*4.0);
    float rho = smoothstep(0.27,0.79,body)*(bank*1.35+0.19+smoke*uAir.x);
    float pass = exp(-rho*invDs);

    // Project through breaks in a drifting cloud bank between the sun and the valley.
    float shaft = 0.0;
    if (traceShaft) {
      vec3 shadow = vec3(shadowX, 0.42*p.z + windZ, shadowZ);
      float mask = mix(noise3(shadow),noise3(shadow*3.1),0.24);
      float opening = 1.0-smoothstep(${volume.cloudThreshold},${volume.cloudThreshold}+${volume.cloudSoftness},mask);
      shaft = opening*shaftBase;
    }
    float edge = 1.0-smoothstep(0.47,0.76,body);
    vec3 lit = mix(bgMid, fog*0.19, edge*bank);
    lit += mix(bgHorizon,rimLight,edge)*(0.21*bank+shaft*0.58)*skyFade;
    light += T*(1.0-pass)*lit;
    T *= pass;
  }
  return color*T + light;
}

float bokeh(vec2 uv, float density, float size, uint seed) {
  vec2 cell = uv*density + vec2(0.23,-0.38)*uClock.y;
  uvec3 id = uvec3(ivec2(floor(cell)),seed);
  float pick = hash(id);
  if (pick > ${embers.distantDensity}) return 0.0;
  vec2 offset = vec2(hash(id+13u),hash(id+7u));
  float life = fract(uClock.y*0.32+offset.x);
  float burn = smoothstep(0.0,0.2,life)*(1.0-smoothstep(0.52,1.0,life));
  vec2 center = 0.21+0.57*offset + vec2(0.08,-0.12)*(life-0.5);
  float r = length(fract(cell)-center)/(size*(0.5+offset.y));
  float edge = (r-0.82)*6.0;
  return burn*(0.74*(1.0-smoothstep(0.1,1.0,r))+0.1*exp(-edge*edge));
}

vec3 filmic(vec3 x) {
  vec3 v = clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);
  return mix(12.92*v,1.055*pow(v,vec3(1.0/2.4))-0.055,greaterThan(v,vec3(0.0031308)));
}

void main() {
  float c = cos(uView.w), s = sin(uView.w);
  vec2 q = mat2(c,s,-s,c)*(gl_FragCoord.xy-uView.xy)/uView.z;
  vec3 rd = normalize(vec3(q,1.0));
  vec3 sun = normalize(vec3(0.0,uLight.x,1.0));
  float mu = clamp(dot(rd,sun),-1.0,1.0);
  float g = uLight.y;
  float mie = (1.0-g*g)/(12.56637*pow(1.0+g*g-2.0*g*mu,1.5));
  float direct = smoothstep(-0.035,0.02,uLight.x);
  float jitter = hash(uvec3(uvec2(gl_FragCoord.xy),83u))-0.5;
  vec3 color = atmosphere(q,rd,mu,mie,direct);
  color = integrate(color,q,rd,mie,direct,jitter);
  float sparks = bokeh(q,10.0,0.027,41u)*0.72 + bokeh(q,5.5,0.075,62u)*0.17;
  color += rimLight*sparks*uAir.y*(1.0-smoothstep(0.02,0.51,q.y));
  outColor = vec4(filmic(color*uLight.w)+jitter*(${sky.ditherLSB}/255.0),1.0);
}
`;
