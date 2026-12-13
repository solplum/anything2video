import {particleCloud, type ParticleLayer} from './stage';
import type {Point} from './surface';

export interface MedusaPose {
  /** Center of the bell cavity and resting radius in stage units. */
  center: Point;
  radius: number;
  tilt: number;
  lean: number;
  spin: number;
  /** Continuous propulsion phase in radians. The fringe responds after the muscle. */
  beat: number;
  time: number;
  current: number;
  glow: number;
  brightness: number;
  seed: number;
}

const anatomy = `
uniform vec3 bellPose, pose;
uniform float flow, beat, clock, glow, exposure, salt;
float pulse(float phase){
  return pow(.5+.5*cos(phase+.46*sin(phase)),2.33);
}
vec3 hood(float u,float phi){
  float angle=phi+pose.z;
  float pressure=pulse(beat-.78*u);
  float arc=u*(1.732+.37*pressure);
  float lobes=sin(16.*phi+.23*sin(phi*5.)+.08*clock);
  float edge=ease(.45,1.,u);
  float ribs=cos(8.*phi+.45*sin(4.*u-1.7)+.29*sin(3.*phi))*ease(0.,.48,u);
  float radius=sin(arc)*(1.-pressure*.236)*(1.+.034*ribs+.021*lobes*edge);
  radius+=.02*sin(32.*phi+u*5.7+.12*clock)*edge*edge;
  float y=.19-cos(arc)*(.79+.061*pressure)-pressure*.198;
  y+=.056*sin(phi*3.+beat*.45)*edge+.058*lobes*pow(u,8.)+.016*ribs;
  y+=.016*sin(u*35.+phi*5.-clock*1.8)*edge;
  return vec3(radius*cos(angle),y,radius*sin(angle));
}
vec3 projectBell(vec3 p){
  p.yz=turn(pose.x)*p.yz;
  p.xy=turn(pose.y)*p.xy;
  float z=1.+.103*p.z;
  return vec3(bellPose.xy+p.xy*bellPose.z/z,24.*z);
}
vec3 cold(vec3 p,float u){
  float heat=sat(glow*(.02+1.3*bell(1.92*length(p))+.43*quart(u)));
  return mix(mix(frost,ivory,sat(.59-.28*p.z)),gold,heat);
}
void stain(vec3 p, float width, vec3 energy){
  float k=bellPose.z/280.;
  float diameter=width*pow(k,.45);
  emitGrain(projectBell(p),diameter,energy*exposure*pow(k,1.1));
}
`;

const membrane =
  anatomy +
  `
void main(){
  uint i=hash(uint(gl_VertexID)+uint(salt)*193u);
  float a=TAU*rand(i);
  float u=pow(rand(i+1u),.69);
  vec3 p=hood(u,a);
  vec3 tangent=hood(u+.001,a)-p;
  vec3 n=normalize(cross(tangent,hood(u,a+.001)-p));
  n.yz=turn(pose.x)*n.yz;
  float edge=1.-abs(n.z);
  float band=quart(.5+.5*cos(a*56.+1.81*sin(3.*u-a*7.)+.45*cos(2.01*clock+7.*u)));
  float saltLight=quart(.51+.49*cos(14.6*u-2.*beat+1.33*sin(a*8.+u*4.)+.23*sin(a*23.)));
  float sheen=.013+.092*edge*edge+.78*quart(edge)+.26*pow(u,11.)+.037*saltLight;
  float grain=.036+1.83*quart(rand(i+2u))+.22*band;
  float motes=.88+.36*sin(rand(i+4u)*TAU+1.3*clock);
  p+=n*(rand(i+9u)-.5)*.008;
  stain(p,.52+rand(i+3u)*.91,cold(p,u)*sheen*grain*motes);
}
`;

const nerves =
  anatomy +
  `
void main(){
  uint i=uint(gl_VertexID);
  uint id=i/510u;
  uint seed=hash(id+uint(salt)*2137u);
  float u=(float(i%510u)+.44*rand(i))/510.;
  float stage=rand(seed+1u);
  float power=rand(seed+2u),phase=rand(seed+3u)*TAU;
  float a=TAU*float(id%16u)/16.;
  float trunk=.055*sin(4.23*u+.5)+.027*sin(7.*a+u*7.2);
  a+=trunk+.026*noise1(u*4.22+1.9*a)+.015*(stage-.5);
  float f=.35+.46*power;
  if(id>=64u){
    float start=.19+.49*stage;
    a+=(rand(seed+7u)-.5)*.52*ease(start,start+.35,u);
    a+=.013*noise1(17.*u+213.*power);
    f*=.41*ease(start-.08,start+.04,u);
  }
  vec3 p=hood(u,a);
  float breathing=bell((u-fract(beat/TAU))*7.);
  f*=ease(.048,.217,u)*(.17+.76*sq(.55+.45*cos(11.*u+phase+clock)))*
     (.062+1.13*quart(rand(i+2u)))*(.46+breathing*1.65+glow*.3);
  stain(p,.89+.69*rand(i+7u),mix(cold(p,u),gold,.67*breathing)*f);
}
`;

const skirt =
  anatomy +
  `
void main(){
  uint i=uint(gl_VertexID), id=i/3740u;
  uint seed=hash(id+1097u*uint(salt));
  float k=(float(i%3740u)+rand(i))/3740.;
  float a=k*TAU;
  float u=1.-.193*sq(rand(seed))+.012*noise1(k*65.+.53*float(id));
  vec3 p=hood(u,a);
  float depth=rand(seed+3u);
  p.xz*=.93+.07*depth;
  p.y+=.023*sin(a*48.+clock+depth*4.)+.063*(depth-.5);
  float f=(.031+.56*quart(rand(seed+1u)))*(.14+.81*quart(rand(i+3u)));
  f*=.08+.72*sq(.69+.56*cos(27.*a+depth*8.+.76*clock));
  f*=.8-.53*sin(a+pose.z);
  stain(p,.86+.62*rand(i+4u),cold(p,u)*f);
}
`;

// The longer the filament, the later it follows the bell's stroke. Its root is
// evaluated on the same scalloped rim so no thread detaches in a hard turn.
const tendrils =
  anatomy +
  `
void main(){
  uint i=uint(gl_VertexID), id=i/1216u;
  uint seed=hash(id+uint(salt)*17u);
  float u=(float(i%1216u)+rand(i))/1216.;
  float a=TAU*(float(id)+.27*rand(seed))/184.;
  float length0=.49+2.75*sq(rand(seed+1u));
  float phase=TAU*rand(seed+2u);
  vec3 p=hood(.999,a);
  float lag=beat-2.56*u*length0;
  float press=pulse(lag);
  float y=length0*u;
  float sway=.087*sin(a*4.+2.*y+clock*.9);
  p.xz*=1.-.46*ease(0.,1.43,y)+.19*press*ease(0.,1.,y);
  p.y+=y*(.76+.36*(1.-press))+.21*u*sin(phase+2.*clock);
  p.x+=y*(flow+.106*sin(y*2.-.81*clock+3.*a)+sway)+.12*sin(y*9.1+phase+clock*1.2)*u;
  p.x+=.037*noise1(u*16.+phase*22.+clock*.36)*ease(0.,.21,u);
  p.z+=y*.21*cos(y*3.3-.84*clock+2.76*phase);
  float b=.25+.64*sq(.51+.44*cos(phase+12.*y-1.82*clock));
  float f=(.026+.61*quart(rand(seed+6u)))*(.12+.89*sq(rand(i+4u)))*b;
  f*=ease(1.,.41,u)*(.41+.4*length0)*(.71+.39*sat(-p.z));
  float pearl=bell((u-.92)*179.)*ease(1.,.22,length0);
  stain(p,.62+.87*rand(i+1u)+pearl*.55,mix(silver,gold,glow*press)*f+gold*.025*pearl);
}
`;

const frills =
  anatomy +
  `
void main(){
  uint i=uint(gl_VertexID), id=i/1072u;
  uint group=id%8u;
  uint seed=hash(id+uint(salt)*821u);
  float u=(float(i%1072u)+rand(i))/1072.;
  float z=rand(seed+3u);
  float phi=TAU*float(group)/8.;
  float a=phi+pose.z;
  float length0=1.32+.93*rand(group+742u);
  float y=length0*u;
  float spiral=a+.78*sin(y*2.2-.55*clock+phi)+.21*cos(phi+.8*clock+4.88*y);
  float r=.133+.148*u+.127*sin(a+u*4.2+clock*.7)+.06*cos(a+7.*u-.5*beat);
  float roll=16.4*y+2.*phi+sin(6.*y-clock)-1.62*clock;
  float width=(.024+.16*sin(u*PI))*(.64+.36*sin(roll));
  float fray=.018*sin(134.*u+4.5*z+2.01*clock+7.*u)+.042*noise1(y*21.7+z+phi);
  float ribbon=(z-.49)*width+.67*fray;
  vec3 p=vec3(r*cos(spiral),.09+y*(.893+.135*sin(u*4.-beat)),r*sin(spiral));
  p.xz+=ribbon*vec2(cos(roll),sin(roll));
  p.x+=flow*y+.106*y*cos(1.36*clock-y*2.);
  p.y+=.17*sin(phi+6.*u-beat)*u-.19*pulse(beat)*ease(.57,0.,u);
  float seam=quart(abs(2.*z-1.));
  float power=(.021+.24*seam)*(.09+quart(rand(i+1u)))*ease(1.,.47,u)*(.3+.56*sq(.65+.55*sin(roll+.24)));
  vec3 c=mix(mix(frost,ivory,rand(seed)),gold,glow*ease(1.,.083,u));
  stain(p,.81+.61*rand(i+5u),c*power);
}
`;

export function medusa(p: MedusaPose): ParticleLayer[] {
  const data = {
    bellPose: [...p.center, p.radius],
    pose: [p.tilt, p.lean, p.spin],
    flow: p.current,
    beat: p.beat,
    clock: p.time,
    glow: p.glow,
    exposure: p.brightness,
    salt: p.seed,
  };
  return [
    particleCloud(387000, membrane, data),
    particleCloud(16 * 24 * 510, nerves, data),
    particleCloud(49 * 3740, skirt, data),
    particleCloud(184 * 1216, tendrils, data),
    particleCloud(8 * 43 * 1072, frills, data),
  ];
}
