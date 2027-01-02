import {particleCloud, type ParticleLayer} from './stage';
import {surface, surfaceData, type ReliefPose} from './surface';
import {actionAt} from '../../../core/narrative/action';

/** Breath, downstroke and suspended silt have distinct local response times. */
export function callResponse(frame:number, call:number) {
  const fin=actionAt(frame,call,'inertia',{drive:13,prep:13,lag:5,settle:22});
  const wave=actionAt(frame,call+6,'wave',{drive:6,settle:26});
  const relax=actionAt(frame,call+36,'gesture',{drive:28,prep:0,lag:5});
  return {
    stroke:fin.pose-relax.progress, pressure:wave.dt < 0 ? wave.progress : wave.impulse,
    thrust:fin.progress-fin.follow, breath:fin.windup,
    wake:fin.follow-relax.follow,
  };
}

export interface Pulse {
  age: number;
  speed: number;
  gain: number;
  angle: number;
  seed: number;
  /** A pressure front can sweep suspended grains behind it. */
  wake?: number;
}

export interface Emitter {
  shader: string;
  data: ParticleLayer['uniforms'];
}

export const pointSource = (x: number, y: number, z: number): Emitter => ({
  shader: 'uniform vec3 source; vec3 emitter(){return source;}',
  data: {source: [x, y, z]},
});

const front = `
uniform float age,speed,gain,direction,salt,wake;
void main(){
  uint n=uint(gl_VertexID), id=hash(n+uint(salt)*294378u);
  vec3 originPoint=emitter();
  float r=19.+speed*age;
  vec3 local,energy;
  float rad;
  if(n<53032u){
    float w=(rand(id)-.5)*3.16;
    float z=.447*(rand(id+1u)-rand(id+2u));
    float radius=r*(1.-.031*(rand(id+3u)-rand(id+4u))-.088*sq(z));
    float rip=.008*noise1(26.*w+2.*age)+.009*sin(8.*w-.24*age);
    float eddy=wake*sq(rand(id+17u))*(.5+.5*sin(17.*w+age*6.));
    radius*=1.-.22*eddy;
    local=vec3(radius*(cos(w)+rip),radius*.886*sin(w),z*r+eddy*47.);
    float strength=quart(rand(id+7u))*ease(1.58,.426,abs(w))*ease(12.,528.,r)*(.063+.59*sq(.59+.38*sin(16.*w+age*4.)));
    rad=.43+rand(id+8u)*1.19;
    energy=mix(amber,gold,.461+.539*rand(id+5u))*(strength*(.21+1.16*ease(.16,0.,abs(z))));
  }else if(n<90062u){
    uint j=(n-53032u)/2645u;
    uint line=j%13u;
    float k=(float((n-53032u)%2645u)+.44*rand(id+1u))/2645.;
    float w=(k-.5)*3.41;
    float phase=rand(line+63u)*TAU;
    float ripple=fb(vec2(4.*w+age*1.17,age+.04*float(line)));
    float off=.012*ripple+.006*sin(13.*w+.7*age)+.001*noise1(w*69.+1.75*age);
    float amplitude=1.-float(line)*(.0044+.0016*phase)+off+.0022*cos(26.*w+phase-6.*age);
    amplitude+=.004*(rand(id+3u)-rand(id+4u));
    local=vec3(amplitude*r*vec2(cos(w),.886*sin(w)),0.);
    float q=ease(1.675,.73,abs(w))*ease(10.,350.,r)*(.16+1.84*sq(.63+ripple))*(.11+quart(rand(id)));
    q*=.167+1.036*bell(float(line)*.673);
    rad=j==13u?8.1:1.1+.83*rand(id+7u);
    energy=mix(gold,ivory,.14*rand(id+6u))*q*(j==13u?.021:.856);
  }else{
    float x=rand(id),theta=TAU*rand(id+1u);
    float s=sqrt(1.-x*x);
    local=vec3(x,s*cos(theta),s*sin(theta))*r*(.99-.171*sq(rand(id+6u)));
    rad=.37+1.08*rand(id+2u);
    energy=gold*(.197*quart(rand(id+3u))*ease(25.,451.,r)*x);
  }
  float z=1.+local.z/(1874.+274.*age);
  vec2 p=originPoint.xy+age*vec2(-33.,17.)+turn(direction)*local.xy/z;
  emitGrain(vec3(p,originPoint.z*z),rad,energy*gain);
}
`;

/** A curved luminous pressure front. Rotate its local +x to direct the pulse. */
export function echoPulse(source: Emitter, pulse: Pulse): ParticleLayer {
  const {angle, seed, ...values} = pulse;
  return particleCloud(115000, source.shader + front, {...source.data, ...values, wake:pulse.wake??0, direction: angle, salt: seed});
}

const snow = `
uniform float clock, surge, lightUp, disturbance, foreground;
void main(){
  uint i=hash(uint(gl_VertexID)+uint(foreground)*91828u);
  vec2 uv=vec2(rand(i),rand(i+1u))-.5;
  float z=rand(i+2u),seed=rand(i+3u),hue=rand(i+4u),b=rand(i+5u);
  float d=mix(1.63,.23,z);
  vec2 p=uv*mix(vec2(6154.,3398.),vec2(8527.,5101.),foreground);
  float speed=mix(30.,101.,foreground);
  p.x+=speed*(-clock+3.6*sin(seed*15.))*d+15.*sin(clock*1.4+seed*28.);
  p.y+=-clock*36.*d+43.*noise1(b*415.+clock*.145);
  float rotation=.23*sin(clock*.51+1.6)*d-.43*surge;
  p=vec2(960.,553.)+turn(rotation)*p*exp(-.721*surge);
  float alive=.174+.72*sq(.51+.49*cos(clock*(.74+2.*d)+seed*35.));
  float lum=alive*ease(.5,.32,max(abs(uv.x),abs(uv.y)))*(.06+sq(quart(b))*1.83)*(.26+.74*sq(z))*(1.-.922*surge);
  float radius=.74+1.54*hue;
  float val=.39+.91*lightUp+.361*disturbance;
  if(foreground>0.){
    radius=(.74+5.24*hue)*2.68;
    val=.0091+.067*lightUp+.068*disturbance;
  }
  vec3 tint=mix(mix(frost,ivory,.3+.69*seed),gold,sq(hue)*lightUp);
  emitGrain(vec3(p,foreground>0.?d:100.+d),radius,tint*lum*val);
}
`;

export function marineSnow(time: number, surge: number, lightUp: number, disturbance: number, foreground = false) {
  return particleCloud(foreground ? 306 : 20323, snow, {
    clock: time,
    surge,
    lightUp,
    disturbance,
    foreground: Number(foreground),
  });
}

const silt =
  surface +
  `
uniform float clock,echoAge,chill;
void main(){
  uint i=hash(uint(gl_VertexID)+9261u);
  float side=gl_VertexID%2==0?1.:-1.;
  float x=(rand(i)-.5)*1832.;
  float base=rand(i+1u),speed=rand(i+2u);
  float off=fract(base+clock*(.067+.193*speed));
  float y=lid(x,side)+side*(8.+154.*rand(i+3u)-off*127.);
  vec3 p=vec3(x+16.7*off*speed+sin(clock+base*9.)*11.*off,y,16.+117.*rand(i+4u));
  float d=echoAge-length((p-vec3(-87.,14.,149.))*vec3(.00556,.00463,.00483))-.029*noise1(p.x*.029);
  float warm=ease(-.26,.26,d)*ease(3.2,0.,d)*ease(3.84,2.52,echoAge);
  float val=ease(0.,.171,off)*ease(1.,.713,off)*(.016+quart(rand(i+5u))*2.26);
  float power=(warm+chill)*val*(.03+.45*quart(rand(i+6u)));
  emitGrain(toScreen(p),.61+1.52*rand(i+7u),mix(silver,gold,ease(4.12,2.92,echoAge))*power);
}
`;

export const risingSilt = (p: ReliefPose, time: number, echoAge: number, chill: number) =>
  particleCloud(96330, silt, {...surfaceData(p), clock: time, echoAge, chill});
