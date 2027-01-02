import React from 'react';
import {useFilm} from '../../core';
import {fullScreen, ParticleStage, type ParticleShot} from '../particle-echo';
import type {ObservationPlan, ObservationState} from './observation';

// Reuse the linear-light lens, bloom and subframe integration. All distances are measured
// on the sensor. The foreground mask stays on the instrument when the Moon passes behind.
const optics = `
in vec2 uv;
out vec4 color;
uniform vec4 disc; // radius, offset, exposure, aperture
uniform vec3 moon;
uniform vec3 motion; // time, barrel rotation, shutter travel

vec3 corona(vec2 z) {
  float h=max(0.,length(z)-1.);
  vec2 n=z/max(length(z),.00001);
  float a=atan(n.y,n.x), t=motion.x*.25;
  float sheet=.32+.7*pow(abs(cos(a+.27+.19*sin(a*3.)+.2*sin(a*5.))),5.)
                   +.31*sq(sin(a*3.-.34));
  float density=0.;
  for(int j=0;j<4;j++){
    float k=float(j);
    float arc=.105*sin(a*3.+k)*(1.-exp(-h*2.))+.012*sin(a*12.+.43*k+h*1.6+t);
    vec2 ray=turn(arc)*n;
    float roll=.5+.48*fb(ray*10.+k*21.+vec2(.51,-.67)*h-t*.11);
    ray=turn((roll-.5)*.032)*ray;
    float striae=.7+.31*noise2(ray*175.+h*.83+k*42.)+.14*noise2(ray*371.+k*21.-h*.55);
    float braid=(.1+2.4*roll*roll)*striae*(.64+.36*noise2(ray*41.+k*32.+h*.45));
    density+=braid*(.21+sheet)*exp(-h*max(.75,3.2-sheet-1.9*(roll-.5)));
  }
  float tuft=.5+.5*fb(n*32.+vec2(h*3.,h*6.)+t*.23);
  float promin=sq(ease(.55,.88,tuft));
  vec3 c=silver*.195*density+frost*(.078*exp(-h*1.45)+.32*exp(-h*4.)+1.44*exp(-h*42.));
  c+=ivory*(.1+1.8*tuft*tuft)*exp(-h*13.);
  c+=vec3(3.8,.055,.013)*promin*ease(.013+.076*promin,.003,h)*(.79+.52*fb(z*135.+t));
  return c;
}

vec3 instrument(vec2 p,float q) {
  float x=q-disc.w, a=atan(p.y,p.x), t=motion.y;
  float grain=noise2(p*1.43), light=.18+pow(abs(sin(a*1.5-.32)),5.);
  float blade=fract((a+t+.0023*x+atan(x/260.))*12./TAU);
  float seam=ease(.01,.04,blade)*ease(1.,.985,blade);
  vec3 steel=vec3(.082,.088,.105)*(.37+blade*.75+.045*grain)*seam*(.29+light);
  steel+=gold*(.08+.45*light)*exp(-.041*x)*(.2+blade);
  steel+=ivory*.42*exp(-abs(x-2.)*.63);
  if(x<99.) return steel;
  float tick=abs(fract((a-t)*160./TAU+.5)-.5);
  float longTick=abs(fract((a-t)*32./TAU+.5)-.5);
  float engrave=ease(.081,.024,tick)*step(118.,x)*step(x,mix(133.,150.,step(longTick,.025)));
  float ring=abs(fract((x-106.)/39.+.5)-.5);
  float spec=pow(abs(cos(2.*a-.38)),10.);
  float edge=.75*exp(-ring*17.)+.11*exp(-abs(x-104.)*.38);
  float finish=(.18+.55*spec+.13*light)*(.71+.105*sin(q*2.41)+.093*grain);
  vec3 material=mix(vec3(.032,.045,.077),vec3(.55,.255,.09),step(x,166.));
  vec3 c=material*finish+gold*(edge*(.075+spec)+engrave*(.4+.5*light));
  if(x>168.) c+=silver*.033*pow(abs(cos(160.*(a+t))),6.)*light;
  return c*exp(-.0037*max(0.,x-161.));
}

void main(){
  vec2 p=(uv-.5)*size*vec2(1.,-1.);
  float q=length(p), t=motion.x;
  if(q>disc.w){
    color=vec4(instrument(p,q),1.);
    return;
  }
  vec2 z=p/disc.x;
  float r=length(z), mask=length(p-vec2(disc.y,0.))-disc.x;
  float lunar=length(p-moon.xy)-moon.z;
  vec3 sky=vec3(.00065,.00135,.0035)*(1.1+.45*fb(p*.002));
  float seed=noise2(floor(p/3.));
  sky+=silver*step(.994,seed)*.077*bell(length(mod(p,3.)-1.5)*1.3);
  vec3 c=sky+corona(z)*(.14+.86*motion.z);
  vec3 sun=vec3(11.,6.3,2.4)*(1.+.08*fb(p*.12+t*.72));
  c=mix(c,sun,ease(.962,.949,r));
  c=mix(vec3(.000055,.00011,.00032),c,ease(-.8,.8,lunar));
  c=mix(vec3(.00021,.00043,.00097),c,ease(-.85,.85,mask));
  c+=vec3(.1,.072,.044)*exp(-abs(mask)*.97);
  vec2 v=z+vec2(.934,.054);
  float glint=.012/(.0016+dot(v,v))+.73*exp(-abs(v.y)*114.-abs(v.x)*.82);
  c+=vec3(1.,.78,.46)*disc.z*(glint+.19*exp(-r*.85));
  color=vec4(c,1.);
}
`;

function exposure(s: ObservationState): ParticleShot {
  return {
    camera: [s.cx, s.cy, 1, 0],
    layers: [{
      vertex: fullScreen, fragment: optics,
      uniforms: {
        disc: [s.r, s.discX - s.cx, s.glare, s.aperture],
        moon: s.moon ? [s.moon.x - s.cx, s.moon.y - s.cy, s.moon.r] : [0, 0, -1],
        motion: [s.time, s.roll, s.release],
      },
    }],
  };
}

export const SolarObservation: React.FC<{plan: ObservationPlan}> = ({plan}) => {
  const {frame, width, safeBottom} = useFilm();
  const state = plan.at(frame, width, safeBottom);
  if (!state) return null;
  const moving = (state.release > 0 && state.travel < 1) || state.moon !== null;
  return <ParticleStage samples={moving ? 3 : 1} shutter={.42}
    shot={(f) => exposure(plan.at(f, width, safeBottom) ?? state)} />;
};
