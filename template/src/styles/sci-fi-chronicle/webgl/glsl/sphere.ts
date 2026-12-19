export const TUNABLES = {noiseSize: 64, octaves: 6, lacunarity: 2.07};

export const common = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;

uniform sampler3D field;
uniform vec2 resolution;
uniform float time;
out vec4 pixel;

float sat(float x) { return clamp(x,0.,1.); }
float sq(float x) { return x*x; }
mat2 turn(float a) {
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
vec3 volume(vec3 p) {
  return textureLod(field,(p+.5)/${TUNABLES.noiseSize}.,0.).rgb;
}
float noise3(vec3 p) {
  vec3 f=fract(p);
  return volume(floor(p)+f*f*(3.-2.*f)).r;
}
float fbm(vec3 p) {
  float sum=0., w=.5;
  for(int i=0;i<${TUNABLES.octaves};i++){
    sum+=w*noise3(p);
    p=mat3(.8,.6,0.,-.36,.48,.8,.48,-.64,.6)*p*${TUNABLES.lacunarity}+7.2;
    w*=.51;
  }
  return sum;
}
vec3 encode(vec3 x) {
  x=max(x,vec3(0.));
  vec3 c=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);
  return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
}
`;

export const sphere = `
uniform float extent, spin;
const vec3 sun=vec3(-.813,.532,.236);
const vec3 eye=vec3(0.,0.,1.);
vec3 globe(vec3 n,float angle) {
  n.xy=turn(-.31)*n.xy;
  n.xz=turn(angle)*n.xz;
  return n;
}
vec3 relief(vec3 n, float h, float scale) {
  vec3 a=dFdx(n), b=dFdy(n);
  vec3 u=cross(b,n), v=cross(n,a);
  float det=dot(a,u);
  return normalize(n-scale*(u*dFdx(h)+v*dFdy(h))/max(det,1e-7));
}
`;
