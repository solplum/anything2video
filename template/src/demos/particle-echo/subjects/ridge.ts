import {
  mineral,
  particleCloud,
  project,
  surface,
  surfaceData,
  type ParticleLayer,
  type ReliefPose,
} from '../../../styles/particle-echo';

export interface RidgeMotion {
  time: number;
  /** Seconds from the first impact of light on the ridge. */
  echoAge: number;
  bend: number;
  lift: number;
  kick: number;
  charge: number;
  returnWave: number;
  moonlight: number;
  ember: number;
  spill: number;
}

const shaftsPerLid = 129 + 211 + 93 + 113;
const micaSamples = 159;

const shaftLutFragment =
  surface +
  `
uniform float clock, bend, lift, kick, charge, returnWave, moonlight, ember, spill;
const int shaftsPerLid=${shaftsPerLid};
out vec4 outVal;
void main(){
  int col=int(gl_FragCoord.x);
  int rowOut=int(gl_FragCoord.y);
  float side=col<shaftsPerLid?-1.:1.;
  int index=col<shaftsPerLid?col:col-shaftsPerLid;
  int row=index<129?0:index<340?1:index<433?2:3;
  int i=index-(row==0?0:row==1?129:row==2?340:433);
  float count=row==0?129.:row==1?211.:row==2?93.:113.;
  float layer=float(row);
  uint id=hash(uint(index)+(side<0.?47u:4673u));
  float u=2.*(float(i)+.09+.82*rand(id))/count-1.;
  float x=extent*u;
  float height=rand(id+1u), sh=2.*rand(id+2u)-1.,skew=2.*rand(id+3u)-1.;
  if(rowOut==0){ outVal=vec4(x,u,height,sh); return; }
  float life=(.43+.51*(1.-u*u))*(side<0.?1.:.8);
  float delay=(x+165.)*.00086+.14*(rand(id+4u)-rand(id+5u));
  float b=ease(0.,1.,bend-.5*delay), h=ease(0.,1.,lift-.35*delay);
  float breath=sin(1.84*clock+x*.024+layer*.874);
  if(rowOut==1){ outVal=vec4(skew,b,h,breath); return; }
  float reach=life*(75.+160.*height+12.*breath)*(row==0?1.:row==1?.93:row==2?.68:.51);
  float root=145.+layer*41.+51.*sh;
  float z0=-47.+layer*39.+26.*rand(id+6u)-13.;
  float foot=3.+4.7*layer+5.*sh;
  float rise=mix(root,foot,h);
  if(rowOut==2){ outVal=vec4(reach,root,z0,rise); return; }
  float ridge=93.+layer*23.+46.*noise1(x*.014+58.*side+2.*layer)+24.*sh-34.*height;
  ridge+=side<0.?58.+43.*noise1(x*.008+51.)+34.*noise1(x*.023+114.):-17.+37.*noise1(x*.012+92.);
  ridge+=12.*noise1(x*.22+12.+side*8.);
  float initial=mix(ridge,ridge*.61+5.,b)-37.*b;
  float head=rise+mix(initial-root,reach-foot,.5-.5*cos(PI*h));
  float sweep=sin(PI*h)*mix(root-initial,reach,h);
  float impulse=bell((kick-1.1-.14*sh)*4.);
  float hook=.21+.28*ease(0.,1.,kick-delay*.17)+.117*skew+.202*impulse;
  if(rowOut==3){ outVal=vec4(head,sweep,impulse,hook); return; }
  float grit=108.*rand(id+7u);
  float shear=9.*skew+6.*noise1(x*.022+7.)+.07*u*reach;
  float curl=(35.+47.*height)*b*(1.-h);
  float spread=reach*(1.065*u+.085*sh+.125*skew+.187*noise1(x*.016+23.)-.062);
  if(rowOut==4){ outVal=vec4(grit,shear,curl,spread); return; }
  float worn=.021+.259*rand(id+8u);
  float r0=(.22+1.13*rand(id+9u))*extent*1.78/count;
  float radiance=(.23+1.33*sq(rand(id+10u)))*(1.-.095*layer);
  outVal=vec4(lid(x,side),r0,radiance,worn);
}
`;

const columns =
  surface +
  `
uniform sampler2D shaftLut;
uniform float clock, echoAge, bend, lift, kick, charge, returnWave, moonlight, ember, spill;
const int shaftsPerLid=${shaftsPerLid}, keeper=129+109;
struct Shaft {
  vec3 point;
  float width;
  float axis;
  float rolled;
  float seed;
  float light;
  float remnant;
};
// Read v-invariant shaft terms from the per-shot RGBA32F GPU LUT and evaluate only the v-dependent curve.
Shaft shaft(int index,float side,float v){
  int col=index+(side<0.?0:shaftsPerLid);
  vec4 d0=texelFetch(shaftLut,ivec2(col,0),0);
  vec4 d1=texelFetch(shaftLut,ivec2(col,1),0);
  vec4 d2=texelFetch(shaftLut,ivec2(col,2),0);
  vec4 d3=texelFetch(shaftLut,ivec2(col,3),0);
  vec4 d4=texelFetch(shaftLut,ivec2(col,4),0);
  vec4 d5=texelFetch(shaftLut,ivec2(col,5),0);
  float x=d0.x, u=d0.y, height=d0.z, sh=d0.w;
  float skew=d1.x, b=d1.y, h=d1.z, breath=d1.w;
  float reach=d2.x, z0=d2.z, rise=d2.w;
  float head=d3.x, sweep=d3.y, impulse=d3.z, hook=d3.w;
  float grit=d4.x, shear=d4.y, curl=d4.z, spread=d4.w;
  float lidY=d5.x, r0=d5.y, radiance=d5.z, worn=d5.w;
  float drift=1.9*noise1(3.*v+grit)+1.77*noise1(9.*v+grit)+.86*noise1(19.*v+grit)+.52*noise1(43.*v+grit);
  float arc=sin(PI*v);
  float xs=x+.147*sweep*v+mix(shear*v+curl*v*v+drift+.64*breath*v,
    spread*v*(1.063*v-.063)+v*v*(12.*breath+29.*impulse)+.079*reach*arc*(.57+sh)+.16*drift,h);
  float ys=lidY+side*(mix(rise,head,v)+(1.-h)*17.*b*arc-reach*hook*v*(1.-v)*1.74*h+.249*sweep*arc);
  float zs=mix(z0,9.+.58*z0,h)+sweep*v*.82+
    mix((19.+21.*height)*v+16.*b*arc,reach*(.51+.13*sh)*v*(1.-.56*v)+.156*drift,h);
  float residue=0.;
  if(index==keeper && side<0.){
    zs+=(64.+35.*h)*charge*ease(.28,.96,b)*v*(1.-.261*h);
    float passing=bell((v-.934+.9*returnWave+.014*drift)*9.4);
    residue=charge*(.159+.49*bell((v-.893)*4.76)+.973*passing);
  }
  float taper=(1.-.19*v-.12*ease(0.,.2,v))*(.62+.38*ease(1.,1.-worn,v))*ease(1.,.952+.036*height,v);
  taper*=1.+.23*bell((v-.72+.283*skew)*24.);
  taper=mix(taper,.142*(1.-v*v)+.076*sq(1.-v),h);
  float width=r0*(taper*(1.+.113*noise1(9.*v+grit)+.065*noise1(29.*v-grit))+.0017);
  return Shaft(vec3(xs,ys,zs),width,u*.21+.14*sh,h,grit,radiance,residue);
}
`;

const vertex =
  project +
  columns +
  `
uniform ivec2 grid;
out vec2 tex;
out vec3 place;
out vec4 facets;
out vec4 vein;
void main(){
  float side=gl_InstanceID<shaftsPerLid?-1.:1.;
  int index=gl_InstanceID%shaftsPerLid;
  tex=gridUV(grid);
  float v=tex.y;
  Shaft s=shaft(index,side,v);
  float a=TAU*tex.x+s.axis*1.8*v+.14*sin(PI*v)+s.seed;
  vec2 cs=vec2(cos(a),sin(a));
  float j=mod(floor(tex.x*float(grid.x)+.5),float(grid.x));
  float chip=rand(uint(j)+uint(s.seed*43879.));
  float rock=1.-s.rolled;
  float fault=1.+(.277+.57*rock)*(chip-.5)+.24*noise1(s.seed+v*11.4+j*2.73)+.14*noise1(v*38.+j*5.76-s.seed);
  float split=rock*ease(.75,.99,v)*ease(1.,.974,v)*8.72*(.36*cs.y+.64*(1.-chip));
  float weather=fb(vec2(dot(cs,vec2(3.75,5.6)),v*17.15)+s.seed);
  float w=max(s.width,.68*s.rolled*relief.z/focal);
  vec2 delta=w*cs*fault*(1.+.183*weather*rock);
  place=s.point+vec3(delta.x,side*(split+w*(cs.x*s.axis*.61+cs.y*.066+.16*weather*rock)),delta.y);
  facets=vec4(cs,chip,s.seed);
  vein=vec4(s.rolled,s.light,s.remnant,sat(s.width/(w+.001)));
  gl_Position=clipAt(toScreen(place));
}
`;

const fragment =
  mineral +
  `
uniform vec4 relief;
uniform float opening, echoAge, moonlight, ember;
in vec2 tex;
in vec3 place;
in vec4 facets;
in vec4 vein;
out vec4 color;
void main(){
  float d=echoAge-length((place-vec3(-87.,14.,149.))*vec3(.00556,.00463,.00483))-.029*noise1(place.x*.029);
  float strike=bell(d*14.2)+.39*bell((d-.52)*19.1)+.25*bell((d-1.18)*15.);
  float after=ease(-.31,.085,d)*ease(2.95,.318,d);
  float wave=ease(-.02,.29,echoAge)*ease(3.52,2.82,echoAge);
  float rolled=vein.x, residue=vein.z, rock=1.-rolled;
  float v=tex.y, ca=facets.x;
  float crown=ease(.823,.98,v)*(.48+.57*ease(1.,.95,v));
  float ridge=quart(ca)*(.18+.41*quart(ca));
  float seed=facets.w;
  vec2 st=vec2(tex.x*18.,v*15.)+seed;
  float schist=fb(st);
  float fade=ease(-.076,.246,v)*(.41+.77*sq(facets.z)+1.8*ridge+crown);
  fade*=vein.y*(.61+.46*noise1(16.*v+seed))*(.79+.55*schist);
  vec3 white=mix(frost,ivory,.57);
  float solar=wave*(after+4.4*strike);
  vec3 base=white*(moonlight+.27*opening)+amber*solar;
  vec3 seam=white*(moonlight*2.44+.94*opening)+gold*(2.18*solar+.1*ember);
  vec3 normal=normalize(cross(dFdx(place),dFdy(place)));
  float edge=quart(1.-abs(dot(normal,normalize(vec3(relief.xy,relief.z)-place))));
  float rockFace=.00021+.009*ridge+.00053*quart(facets.z)+.0017*crown+.014*edge;
  float phase=18.*tex.x+.14*schist;
  float ribs=thread(phase,.043)*(.23+.51*noise2(vec2(st.x*4.,v*254.))+.36*facets.z);
  float glints=grains(st*vec2(4.3,21.),.27)+.91*grains(st*vec2(7.12,39.),.197);
  float ore=thread(v*12.6+.26*schist+.38*st.x,.032);
  float crystal=.024*max(0.,ribs)+.142*glints+.018*thread(v*82.+.42*schist,.024)*crown;
  float cut=thread(v*32.-2.13*tex.x+.061*schist,.046);
  crystal+=edge*(.008+1.18*glints+.086*ore)+.013*ore*quart(facets.z);
  crystal+=cut*(.004+.031*ridge+.052*edge)*ease(1.,.71,v);
  float hair=rolled*(.021+.156*sq(ca)+.024*sq(facets.z))*(.71+.53*schist)*ease(1.,.36,v);
  vec3 c=base*rockFace*rock+seam*(crystal*(.36+1.56*ridge+.86*crown)*rock+hair);
  c*=fade*(1.+1.12*moonlight*rock)*vein.w;
  float split=bell((ca-.441+.22*sin(v*18.14))*3.7)*ease(-.2,.413,facets.y);
  c+=gold*residue*(.00048+.049*split+max(0.,ribs)*.061+.77*glints+.007*crown+.16*edge)*vein.w;
  color=vec4(max(c,vec3(0.)),1.);
}
`;

// Loose points on the lips of faults stay perceptible when a face is edge-on.
const mica =
  columns +
  `
void main(){
  const uint samples=${micaSamples}u;
  uint i=uint(gl_VertexID);
  int strand=int(i/samples), index=strand/6;
  float v=(float(i%samples)+rand(i))/float(samples);
  float side=index<shaftsPerLid?-1.:1.;
  uint id=hash(uint(strand));
  Shaft s=shaft(index%shaftsPerLid,side,v);
  float a=float(strand%6)*PI/3.+s.axis*1.8*v+.14*sin(PI*v)+s.seed;
  bool lip=strand%3==0;
  if(lip)a=(strand%6==0?0.:PI)+.13*noise1(14.*v+s.seed)+.18*rand(i);
  float r=s.width*(1.04+.37*rand(id)+.116*noise1(27.*v+s.seed));
  vec3 p=s.point+vec3(r*cos(a),side*r*(cos(a)*s.axis*.61+sin(a)*.066),r*sin(a));
  p+=vec3(rand(i+8u)-.5,rand(i+9u)-.5,.62)*mix(1.83,.6,s.rolled);
  float d=echoAge-length((p-vec3(-87.,14.,149.))*vec3(.00556,.00463,.00483));
  float after=ease(-.21,.085,d)*ease(2.82,.318,d)*ease(3.41,2.61,echoAge);
  float strike=bell(d*14.2)+.39*bell((d-.52)*19.1)+.25*bell((d-1.18)*15.);
  float edge=quart(cos(a));
  float f=(.27+1.66*quart(rand(id+87u)))*(.068+2.59*quart(rand(i+96u)))*(.084+edge+.53*quart(v));
  f*=ease(0.,.26,v)*(.63+.52*noise1(v*18.+s.seed))*s.light;
  vec3 c=mix(frost,ivory,.58)*(moonlight+.28*opening);
  c+=gold*(after+3.31*strike+s.remnant*3.25);
  emitGrain(toScreen(p),.48+.716*rand(i+112u),c*f*mix(lip?3.16:1.44,.135,s.rolled));
}
`;

const sparks =
  columns +
  `
void main(){
  uint i=uint(gl_VertexID)*12u;
  float age=spill-.343*sq(rand(i))-.086*(rand(i+1u)-.5);
  float life=.43+.34*rand(i+2u);
  vec3 dir=2.*vec3(rand(i+3u),rand(i+4u),rand(i+5u))-1.;
  float drift=(17.+74.*sq(rand(i+6u)))*(1.-exp(-3.7*max(0.,age)))*.27;
  vec3 velocity=dir+vec3(-.648+.31*sin(3.9*age+4.81*dir.y),-.383-.41*age,.92);
  vec3 p=shaft(keeper,-1.,.966).point+dir*vec3(2.29,2.04,3.74)+vec3(0.,0.,7.72)+velocity*drift;
  float power=ease(0.,.062,age)*ease(life,.059,age)*(.036+1.33*quart(rand(i+7u)));
  emitGrain(toScreen(p),.62+1.17*rand(i+8u),gold*power);
}
`;

export function mineralRidge(relief: ReliefPose, motion: RidgeMotion): ParticleLayer[] {
  const {time, ...values} = motion;
  const uniforms = {...surfaceData(relief), clock: time, ...values};
  const instances = 2 * shaftsPerLid;
  const lut = {width: instances, height: 6, fragment: shaftLutFragment, uniforms};
  const stone: ParticleLayer = {vertex, fragment, uniforms, grid: [18, 36], instances, lut, lutSampler: 'shaftLut'};
  const micaLayer: ParticleLayer = {...particleCloud(instances * 6 * micaSamples, mica, uniforms), lut, lutSampler: 'shaftLut'};
  const layers = [stone, micaLayer];
  if (motion.spill > 0 && motion.spill < 1.2) {
    layers.push({...particleCloud(685, sparks, uniforms), lut, lutSampler: 'shaftLut'});
  }
  return layers;
}
