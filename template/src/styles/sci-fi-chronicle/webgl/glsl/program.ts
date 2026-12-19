import {common, sphere} from './sphere';
import {space} from './space';
import {atmosphere} from './atmosphere';
import {earth} from './earth';
import {lava, mars, plates} from './rock';
import {solar} from './solar';
import {ice} from './ice';
import {blackHole} from './void';

const TUNABLES = {
  air: {earth: '1.45,3.45,8.6', mars: '4.8,2.2,1.1', ice: '1.6,4.8,7.8', lava: '1.5,1.2,1.1'},
  sunset: 0.085,
};

export const vertex = `#version 300 es
void main(){
  vec2 xy=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(2.*xy-1.,0.,1.);
}
`;

const materials = {earth, mars, lava: plates+lava, ice: plates+ice, solar};
export type Material = keyof typeof materials | 'void';

export function fragment(kind: Material | 'space'): string {
  if (kind === 'space') return common + space + 'void main(){ pixel=vec4(skyPixel(gl_FragCoord.xy),1.); }';
  if (kind === 'void') return common + sphere + space + blackHole;
  const lighting = kind === 'solar' ? `
    if (r>1.) {
      vec4 corona=halo(p,r-1.);
      pixel=vec4(encode(corona.rgb)*corona.a,corona.a);
      return;
    }
  ` : `
    float back=-sqrt(max(0.,top*top-r*r));
    vec3 tr;
    vec3 air=scatter(p,r<=1. ? n.z : back,vec3(${TUNABLES.air[kind]}),tr);
    float daylight=dot(n,sun);
    air+=vec3(1.,.31,.05)*${TUNABLES.sunset}*exp(-sq((daylight+.012)*12.)-abs(r-1.)*19.);
    if(r>1.){
      float alpha=sat(max(air.b,max(air.r,air.g))*4.)*exp(-(r-1.)*26.);
      alpha*=1.-smoothstep(top-.016,top,r);
      pixel=vec4(encode(air)*alpha,alpha);
      return;
    }
    color=color*tr+air;
  `;
  return common + sphere + atmosphere + materials[kind] + `
  void main() {
    vec2 p=(2.*gl_FragCoord.xy/resolution-1.)*extent;
    float r=length(p);
    if(r>${kind === 'solar' ? '1.56' : 'top'}) { pixel=vec4(0.); return; }
    vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));
    // Evaluate surface derivatives on both sides of the limb before selecting coverage.
    vec3 color=vec3(0.);
    if(r<=1.+4.*extent/resolution.x) color=surface(n,globe(n,spin));
    ${lighting}
    pixel=vec4(encode(color),1.);
  }
  `;
}
