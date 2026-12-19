import {particleCloud, type ParticleLayer} from '../../../styles/particle-echo';

/** The cornea glides over the moving iris. Highlights and the tear film follow the lids. */
const reflection = `
void main(){
  uint i=uint(gl_VertexID), id=i/573u, seed=hash(id);
  float k=(float(i%573u)+.59*rand(i))/573.;
  float phi=(id<84u?-2.15:.92)+(k-.5)*(.303+.091*rand(seed))+.512*(rand(seed+1u)-rand(seed+2u));
  float r=(id<84u?284.:337.)+21.*(rand(seed+3u)-rand(seed+4u));
  r+=6.*noise1(phi*23.+rand(seed)+1.1*clock)+2.81*(rand(i+6u)-rand(i+7u))+6.*sin(phi*11.+1.65*clock);
  vec2 p=focus*vec2(.787,.66)+r*vec2(cos(phi),.827*sin(phi));
  float f=ease(0.,.34,k)*ease(1.,.58,k)*shadow(p);
  float q=(.028+1.36*quart(rand(seed+5u)))*(.02+quart(rand(i+8u)))*(.045+quart(.43+.63*sin(phi*8.34+rand(seed+6u)+2.64*clock)));
  q*=.563+2.41*bell((phi+2.144-.021*sin(3.71*clock))*18.1)+.35*noise1(29.*phi+rand(seed)+2.*clock);
  emitGrain(toScreen(vec3(p,0.)),1.71,mix(silver,ivory,rand(seed))*(f*q));
}
`;

const veins = `
void main(){
  uint i=uint(gl_VertexID), seed=hash(i/485u);
  float k=(float(i%485u)+.41*rand(i))/485.;
  float th=TAU*rand(seed);
  float r=370.+143.*sq(rand(seed+1u))+(97.+368.*rand(seed+2u))*k;
  float a=th+.18*k*(rand(seed+3u)-rand(seed+4u))+.045*noise1(3.*k+th*6.);
  a+=.019*noise1(7.46*k+33.5*th)+.009*noise1(19.*k+63.*th)+.001*(rand(i+8u)-.5);
  vec2 p=(eyeBasis()*vec3(r*vec2(cos(a),sin(a)),sqrt(max(1.,R*R-r*r)))).xy;
  float q=(.066+.717*quart(rand(seed+5u)))*shadow(p)*ease(0.,.15,k)*ease(1.,.417,k)*ease(896.,560.,r)*(sq(rand(i+2u))+.021);
  q*=.064+.76*sq(.44+.52*noise1(6.*k+th*42.+1.129*clock));
  emitGrain(toScreen(vec3(p,0.)),.57+.78*rand(seed+6u),mix(frost,gold,quart(rand(seed+7u)))*q);
}
`;

const rings = `
void main(){
  uint i=uint(gl_VertexID), id=i/2432u, seed=hash(id);
  float k=(float(i%2432u)+.41*rand(i))/2432.;
  float phase=rand(seed+1u), str=rand(seed);
  float q=id<27u?float(id)*.00144:id<85u?.14+.24*str:.46+.531*str;
  float arc=id<27u?TAU:1.5*rand(seed+2u)+.04;
  float a=phase*TAU+k*arc;
  q+=(.004+.054*ease(.03,.143,q))*(noise1(22.*a+str*2.1)+.57*sin(29.*a)+.42*noise1(72.*a));
  if(id>=27u && id<68u)q+=crown(a)-.251;
  float r=mix(boundary(a),outerRadius,q)+.69*(rand(i+3u)-rand(i+4u));
  vec2 p=(eyeBasis()*vec3(r*vec2(cos(a),sin(a)),sqrt(max(1.,R*R-r*r)))).xy;
  float f=shadow(p)*ease(0.,.123,k)*ease(1.,.9,k);
  float e=f*(.03+sq(rand(i+7u)))*(.06+sq(sin(7.*a+4.*str+1.11*clock)));
  vec3 c=id<85u?mix(gold,ivory,.55*str):mix(frost,gold,phase);
  emitGrain(toScreen(vec3(p,0.)),.74+.52*rand(i+5u),c*e*(id<27u?.416:id<68u?.224:.106)*min(1.,arc));
}
`;

const threads = `
uniform float tear;
void main(){
  uint i=uint(gl_VertexID), id=i/700u, seed=hash(id/2u);
  float x=(2.*(float(id/2u)+.08+.86*rand(seed))/24.-1.)*842.+5.*float(id%2u)*rand(id);
  float flank=abs(x/extent);
  float age=tear-.321*sq(flank)-.114*(rand(seed+1u)-rand(seed+2u))-.071*(rand(id)-.5);
  float tension=1.-ease(-.26,.012,age);
  float snap=ease(0.,.253+.213*flank,age);
  float elastic=1.19*bell(12.1*age);
  float alive=ease(-.576,-.206,tear)*ease(.68,.128,age);
  float strength=(.043+.47*sq(rand(id+53u)))*(.13+.71*sq(flank))*alive;
  float cut=.51+.34*(rand(id+331u)-.5);
  float q=(float(i%700u)+.377*rand(i))/700.;
  float u=mix(q,q<cut?0.:1.,snap);
  float pull=ease(.04,.31,opening)*4.*u*(1.-u);
  float tick=54.*rand(seed+7u);
  float fray=sin(TAU*u+tick-1.61*clock);
  float dx=(u-.5)*opening*42.*(rand(seed+4u)-.5);
  dx+=pull*(13.+54.*(rand(seed+8u)-.5)+3.8*fray+3.78*noise1(q*3.8+tick));
  float hi=lid(x,-1.),lo=lid(x,1.);
  float y=mix(hi,lo,u)+.374*(rand(i+11u)-.5);
  float crest=bell(47.*(q-cut));
  float gloss=(.062+.791*quart(rand(i+3u)))*(.36+.64*sq(sin(q*23.1+tick+.9*clock)));
  float light=strength*gloss*(.54+.82*tension+.53*elastic+crest*elastic*3.);
  light*=ease(.04,.387,1.-snap)*clamp((lo-hi)/169.,.04,1.);
  emitGrain(toScreen(vec3(x+dx,y,1.76+4.23*pull)),1.1+.48*crest,mix(silver,gold,sq(rand(id+11u))*.55)*light);
}
`;

export function cornea(sphere: string, uniforms: ParticleLayer['uniforms'], tear: number) {
  const layers = [
    particleCloud(591 * 485, sphere + veins, uniforms),
    particleCloud(181 * 2432, sphere + rings, uniforms),
    particleCloud(109 * 573, sphere + reflection, uniforms),
  ];
  if (tear > -0.58 && tear < 1.26) layers.push(particleCloud(48 * 700, sphere + threads, {...uniforms, tear}));
  return layers;
}
