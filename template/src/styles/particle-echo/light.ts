// All passes write linear light, in a shared world with +y down and +z away from the lens.
export const light = `
precision highp float;
precision highp int;
const float PI=3.14159265, TAU=6.28318531;
const vec3 silver=vec3(.815,.902,1.), ivory=vec3(1.,.989,.944), frost=vec3(.46,.655,.95);
const vec3 gold=vec3(1.,.62,.237), amber=vec3(1.,.335,.048);
uniform vec2 size;
uniform vec4 lens; // focus x,y and the real and imaginary parts of the view rotation * scale
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float quart(float x){return sq(x*x);}
float bell(float a){return quart(max(0.,1.-.208*a*a));}
float ease(float a,float b,float t){
  float x=sat((t-a)/(b-a)); return x*x*(3.-2.*x);
}
mat2 turn(float a){float s=sin(a),c=cos(a); return mat2(c,s,-s,c);}
uint hash(uint x){
  x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu;
  return x^(x>>16);
}
float rand(uint x){return float(hash(x)>>8)*(1./16777216.);}
float noise1(float a){
  uint i=uint(int(floor(a)));
  return mix(rand(i),rand(i+1u),smoothstep(0.,1.,fract(a)))*2.-1.;
}
float noise2(vec2 p){
  uvec2 i=uvec2(ivec2(floor(p)));
  uint h=i.x+i.y*0x746e58e5u;
  vec2 f=smoothstep(vec2(0.),vec2(1.),fract(p));
  return mix(mix(rand(h),rand(h+1u),f.x),mix(rand(h+0x746e58e5u),rand(h+0x746e58e6u),f.x),f.y)*2.-1.;
}
float fb(vec2 p){
  return .59*noise2(p)+.27*noise2(p.yx*vec2(2.11,2.27)+vec2(1.,0.))+.14*noise2(p*vec2(4.5,4.6));
}
vec4 clipAt(vec3 p){
  vec2 u=mat2(lens.z,lens.w,-lens.w,lens.z)*(p.xy-lens.xy);
  return vec4(u*vec2(2.,-2.)/size,1.-200./(100.+p.z),1.);
}
vec2 toWorld(vec2 uv){
  return lens.xy+mat2(lens.z,-lens.w,lens.w,lens.z)*((uv-.5)*vec2(size.x,-size.y))/dot(lens.zw,lens.zw);
}
`;

// Sub-pixel filaments and grains integrate to their footprint as the camera pulls back.
export const mineral = `
float thread(float phase,float thickness){
  float span=max(.0001,fwidth(phase));
  float d=abs(fract(phase+.5)-.5);
  return (1.-smoothstep(thickness*.3,thickness+span*.62,d))*thickness/(thickness+span*.42);
}
float grains(vec2 uv,float radius){
  ivec2 cell=ivec2(floor(uv));
  uint i=uint(cell.x)+uint(cell.y)*0x746e58e5u;
  vec2 offset=vec2(rand(i+454395u),rand(i+51237u))-.5;
  vec2 d=fract(uv)-.5-offset*.43;
  float scale=max(length(dFdx(uv)), length(dFdy(uv)));
  float a=sq(radius), footprint=a+min(.13,sq(scale)*.145);
  float dotLight=sq(max(0.,1.-dot(d,d)/footprint))*a/footprint;
  return mix(dotLight*quart(rand(i)),.21*a,smoothstep(.4,1.32,scale));
}
`;

export const fullScreen = `
out vec2 uv;
void main(){
  uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(uv*2.-1.,.99999,1.);
}
`;

export const seeds = `
out vec3 radiance;
void emitGrain(vec3 point,float radius,vec3 energy){
  gl_Position=clipAt(point);
  float area=sq(radius)*dot(lens.zw,lens.zw);
  float footprint=area+.84;
  gl_PointSize=2.*sqrt(footprint);
  radiance=energy*(area/footprint);
}
`;

export const grainFragment = `
in vec3 radiance;
out vec4 color;
void main(){
  vec2 p=2.*gl_PointCoord-1.;
  color=vec4(radiance*sq(max(0.,1.-dot(p,p))),1.);
}
`;
