import {
  fullScreen,
  mineral,
  particleCloud,
  surface,
  surfaceData,
  type ParticleLayer,
  type Point,
  type ReliefPose,
} from '../../../styles/particle-echo';
import {cornea} from './cornea';

export interface Gaze {
  time: number;
  /** Point in relief coordinates. Use onSurface() to look directly at a projected subject. */
  focus: Point;
  pupil: number;
  twist: number;
  contraction: number;
  skin: number;
  glint: number;
  advance: number;
  flash: number;
  tear: number;
}

const sphere =
  surface +
  `
const float R=884., outerRadius=397.;
uniform vec2 focus;
uniform vec3 basis0, basis1, basis2;
uniform float clock, pupil, twist, contraction, skin, glint, advance, flash;
mat3 eyeBasis(){
  return mat3(basis0, basis1, basis2);
}
float shadow(vec2 p){
  float d=min(p.y-lid(p.x,-1.),lid(p.x,1.)-p.y);
  return ease(-.51,1.15,d)*(.198+.802*ease(0.,68.,d))*ease(.003,.16,opening)*flash;
}
float boundary(float a){
  float oval=1.+.025*cos(2.*a+.72)+.017*sin(5.*a+.54*twist);
  return pupil*(oval+.015*noise1(21.*cos(a)+10.*sin(a))+.011*sin(13.*a+1.)+.004*sin(61.*a));
}
float crown(float a){
  return .264+.057*sin(8.*a+.9)+.029*cos(17.*a)+.034*noise1(22.*cos(a)-19.*sin(a))+.013*sin(53.*a+.8);
}
float sector(float a){
  float strand=.51+.21*sin(9.*a-1.578)+.165*cos(19.*a)+.142*sin(39.*a+.657);
  return .168+1.291*ease(.113,.82,strand);
}
`;

function basisUniforms(focus: Point, twist: number) {
  const fx = focus[0] / 884;
  const fy = focus[1] / 884;
  const fz = Math.sqrt(1 - (fx * fx + fy * fy));
  // cross([0, 1, 0], front) = [fz, 0, -fx]
  const rLen = Math.hypot(fz, fx) || 1;
  const rx = fz / rLen;
  const ry = 0;
  const rz = -fx / rLen;
  // down = cross(front, right)
  const dx = fy * rz - fz * ry;
  const dy = fz * rx - fx * rz;
  const dz = fx * ry - fy * rx;
  const c = Math.cos(twist);
  const s = Math.sin(twist);
  return {
    basis0: [rx * c + dx * s, ry * c + dy * s, rz * c + dz * s] as const,
    basis1: [dx * c - rx * s, dy * c - ry * s, dz * c - rz * s] as const,
    basis2: [fx, fy, fz] as const,
  };
}

const globe =
  mineral +
  sphere +
  `
in vec2 uv;
out vec4 color;
vec3 pupilLight(vec2 p){
  vec3 d=vec3(p,sqrt(max(1.,R*R-dot(p,p))));
  vec2 local=(transpose(eyeBasis())*d).xy;
  float a=atan(local.y,local.x),r=length(local);
  float hole=boundary(a), q=(r-hole)/(outerRadius-hole);
  vec3 c=vec3(0.);
  if(q>-.04&&q<1.09){
    vec2 unit=vec2(cos(a),sin(a));
    float phi=a+.036*sin(8.*a+6.*q+2.)+.013*noise2(24.*unit+q*7.);
    float cloud=fb(vec2(9.3*cos(phi)+q*4.,10.7*sin(phi)+2.*q));
    float channel=q-crown(a)-.045*cloud;
    float key=bell(channel*15.);
    float warm=bell(q*2.81);
    float slope=phi*84.+1.37*noise2(vec2(a*35.,4.33*q+.04*clock));
    float bands=.47+.34*noise2(vec2(slope,q*5.6))+.25*noise2(vec2(2.04*slope,q*13.21))+.15*noise2(vec2(4.57*slope,26.1*q));
    float crypts=1.-.987*ease(.11,.56,noise2(vec2(38.*a,8.1*q+1.64*cloud)))*ease(.018,.255,q);
    float fiber=.42+.71*noise2(vec2(409.*phi,q*9.))+.22*noise2(vec2(891.*a,31.*q));
    float stria=.091*quart(.5+.5*cos(141.*q+2.19*cloud+3.86*sin(a*9.1)));
    float strength=(.93+.42*sin(5.*a)+.18*cos(13.*a+q*1.5))*mix(1.,sector(a),ease(.02,.31,q));
    float veil=ease(-.006,.026,q)*ease(1.024,.668,q);
    float base=(.009+.172*sq(bands)+stria*.55)*(.28+sq(fiber)*1.94)*(.27+1.43*warm+.42*key)*crypts*strength*veil;
    c+=mix(vec3(.211,.393,.671),amber,sat(warm+.371*cloud+.397*key+.101))*base;
    float breakage=.38+1.13*sat(.53+.67*sin(9.*a)+.63*cloud);
    c+=gold*((bell((q-.047)*17.)*(.173+.46*sq(bands))+.127*key*crypts)*breakage);
    c+=amber*(.143*bell(channel*61.)*crypts*strength*breakage);
    c+=frost*((.006+.035*sq(fiber))*bell((q-.71+cloud*.113)*21.4));
    c+=gold*(bell((r-hole-1.5)*.445)*(.42+1.29*sq(fiber))*breakage);
    c+=silver*((.017+.069*sq(bands))*bell((q-.856-.018*cloud)*11.));
    c+=frost*(.019*bell((r-outerRadius-4.+cloud*7.)*.235));
  }
  if(r>outerRadius*.84){
    float f=noise2(d.xy*vec2(.009,.008));
    float clouds=fb(d.xy*vec2(.014,.025)+vec2(f,1.26*f));
    float stri=fb(vec2(18.*a+clouds,r*.008));
    float veins=quart(.5+.5*sin(143.*a+12.*f+4.61*clouds));
    c+=silver*ease(354.,468.,r)*(.00023+.00317*sq(1.+f)*(.48+stri)+.0079*sq(veins)*sat(stri+.52))*ease(867.,413.,r);
  }
  vec2 h=p-vec2(.78,.6)*focus+vec2(173.,164.);
  if(abs(h.y)<156. && abs(h.x)<265.){
    float n=fb(h*vec2(.04,.051)+vec2(0.,.31*clock));
    c+=silver*bell(.0083*h.x)*bell(.0141*h.y)*(.002+.008*sq(.92+n));
    c+=ivory*bell((h.x+.047*sq(h.y))/20.)*bell(h.y/5.)*(.058+.73*sq(n+.32));
  }
  return max(c,vec3(0.))*shadow(p);
}
vec3 folds(vec2 p,float y,float side){
  float x=p.x, a=abs(x/extent);
  float border=ease(1.,.84,a);
  float width=.68+.47*noise1(x*.01);
  float n=fb(vec2(x*.007,y*.017+side*8.));
  float reliefNoise=y+ease(1.,66.,y)*(43.*n+4.*noise2(p*.075));
  float sheen=.01+.41*sq(.56+.51*sin(x*.012+3.7*n+reliefNoise*.046));
  float ripple=thread(.083*reliefNoise+.34*noise1(.011*x),.022);
  float grain=grains(vec2(x*.36+.88*n,reliefNoise*.34),.212);
  float web=sq(.62+fb(vec2(x*.0065,y*.025)))*(.0033+.0067*ripple+.046*grain);
  vec3 white=mix(frost,ivory,.59);
  vec3 c=white*web*ease(530.,35.,y)*(.69+.52*width);
  if(y<47.){
    float m=bell((x-mix(31.,171.,advance))/(17.+86.*advance))*glint;
    float edge=bell((y-2.1-.97*noise1(.024*x))/1.6);
    float cap=bell((y-9.+1.36*noise1(.037*x))/3.1);
    float fire=m*bell(y/18.)*(.16+grain);
    c+=mix(white,gold,.25+.75*m)*border*((edge+.31*cap)*(.08+.58*grain)*(.4+width)+fire);
    c+=gold*(.019*bell(y/21.)+1.3*edge)*border*m;
  }
  return c*skin*ease(1.22,.91,a)*sheen;
}
void main(){
  vec2 p=ground(toWorld(uv));
  float upper=lid(p.x,-1.), lower=lid(p.x,1.);
  float y=max(upper-p.y,p.y-lower);
  vec3 c=vec3(0.);
  if(skin>0. && y>-2. && y<530. && abs(p.x)<1.22*extent){
    c=folds(p,max(0.,y),p.y>lower?1.:-1.)*ease(-2.,.8,y);
  }
  if(y<1. && opening>.002 && abs(p.x)<extent) c+=pupilLight(p);
  color=vec4(c,1.);
}
`;

const filaments =
  sphere +
  `
void main(){
  uint i=uint(gl_VertexID), id=hash(i/276u);
  float a=TAU*rand(id),spark=rand(id+1u),phase=rand(id+2u);
  float k=(float(i%276u)+.5*rand(i))/276.;
  float q=.42*sq(rand(id+3u))+k*(.27+.73*rand(id+4u));
  float r=mix(boundary(a),outerRadius,q);
  float drag=(.038+.033*contraction)*sq(sin(PI*q))*(.64+.56*sin(11.*a));
  float b=a+.009*sin(11.*q+23.*a+1.55*phase)+.0046*noise1(7.8*q+a*52.7);
  b+=q*.087*(rand(id+5u)*2.-1.)+.012*(cos(a*27.)+sin(13.*a+1.))*sin(PI*q);
  b+=.0067*noise2(vec2(173.*a,17.8*q))+.002*(rand(i+8u)-.5)-drag;
  vec3 v=eyeBasis()*vec3(r*vec2(cos(b),sin(b)),sqrt(max(1.,R*R-r*r)));
  float end=ease(1.03,.73+.21*rand(id+6u),q)*ease(.001,.062,k)*ease(1.,.811,k);
  float power=(.19+2.88*quart(spark))*(.61+.28*sin(6.*a)+.17*sin(31.*a));
  float hue=rand(id+7u),shimmer=rand(id+8u);
  float bright=(.22+.784*sq(sin(14.*q+shimmer*6.2+9.*a+1.82*clock)))*power*(.063+.91*sq(rand(i+18u)));
  bright*=mix(.92,sector(a),ease(.029,.28,q))*(1.-.893*bell((q-crown(a)-.044)*11.6)*ease(.31,.84,phase));
  float f=ease(.764,.206,q+.37*hue-.153+.142*sin(12.*a));
  vec3 c=mix(mix(frost,ivory,hue),mix(amber,gold,.19+.512*shimmer),f);
  emitGrain(toScreen(vec3(v.xy,0.)),.65+.86*sq(rand(i+2u)),c*bright*end*shadow(v.xy)*(.266+.711*f));
}
`;

const eyelid =
  sphere +
  `
void main(){
  uint i=uint(gl_VertexID), id=i/2800u;
  float side=id<352u?-1.:1.;
  uint seed=hash(id);
  float v=(float(id%352u)+.26*rand(seed))/352.;
  float k=(float(i%2800u)+rand(i))/2800.;
  float natural=v*v*768.;
  float offset=natural*(1.-opening*ease(10.,278.,natural)*(side<0.?.271:.196));
  float x=(2.*k-1.)*(extent+offset*.53);
  float xx=(2.*k-1.)*extent;
  float g=fb(vec2(xx*.0064+v*.34,22.74*v+side*3.78));
  float rip=noise2(vec2(xx*.047+g,35.68*v));
  float ridge=offset*.046+xx*.0031+g+.35*rip;
  float drift=(45.*g+7.1*rip+7.*sin(ridge)+sin(xx*.01+1.64*clock)*3.4)*ease(0.,55.,offset);
  float z=23.*(g-.3)*ease(0.,51.,offset);
  float y=lid(xx,side)+side*(4.7+offset+drift+(1.27+4.55*v)*(rand(i+1u)-rand(i+7u)));
  float strength=rand(seed+1u);
  float height=(.13+.96*sq(strength))*ease(468.,18.,offset)+.02;
  float band=quart(strength)*ease(661.,31.,offset);
  float h=.52+.38*sin(xx*.015+3.6*g+TAU*rand(seed+2u))+.12*rip;
  float f=ease(.999,.87,abs(2.*k-1.))*(.26+.91*sq(h))*(.1+1.3*sq(rand(i+6u)));
  float e=.193*height*(.073+band)*(.059+sq(.79+g+.38*rip));
  float cond=bell((offset-8.7)/2.6);
  float line=bell((offset-39.-6.5*noise1(x*.014))*.27);
  float opal=bell((offset-102.-19.*noise1(x*.006)+6.*rip)/13.);
  e*=.56+.893*sq(.62+.673*cos(ridge+.92*g));
  e+=height*(.218*line+.087*opal+.16*cond);
  vec3 c=mix(mix(frost,ivory,.55),gold,sat(.064+.33*g+.54*cond));
  emitGrain(toScreen(vec3(x,y,z)),.74+.6*rand(seed+4u),c*e*f*skin*1.26);
}
`;

export function abyssEye(p: ReliefPose, gaze: Gaze): ParticleLayer[] {
  const {time, tear, ...values} = gaze;
  const uniforms = {...surfaceData(p), clock: time, ...values, ...basisUniforms(gaze.focus, gaze.twist)};
  const layers: ParticleLayer[] = [{vertex: fullScreen, fragment: globe, uniforms}];
  if (p.opening > 0.002) layers.push(particleCloud(3520 * 276, filaments, uniforms), ...cornea(sphere, uniforms, tear));
  if (gaze.skin > 0) layers.push(particleCloud(704 * 2800, eyelid, uniforms));
  return layers;
}

const tearLine =
  sphere +
  `
void main(){
  uint i=uint(gl_VertexID);
  uint line=i/3560u;
  float side=line<52u?-1.:1.;
  uint seed=hash(line);
  float v=(float(line%52u)+.34*rand(seed))/52.;
  float offset=v*v*67.;
  float k=(float(i%3560u)+rand(i))/3560.;
  float x=(2.*k-1.)*extent;
  float n=noise1(.018*x+2.45*v)+.41*noise1(.074*x+.008*offset);
  float y=lid(x,side)+side*(offset*(1.+.153*n)+1.+.88*n+.75*(rand(i+1734u)-rand(i+12u)));
  float phase=rand(seed+23u)*TAU;
  float b=sq(.43+.34*sin(.014*x+phase+.29*clock)+.28*n);
  float flicker=.62+.38*noise1(x*.064+phase+2.7*clock);
  float e=skin*(.033+quart(rand(i+4u)))*b*ease(1.,.875,abs(x/extent))*(.026+1.56*sq(rand(seed+37u)))*flicker;
  float hot=advance*glint*bell((x-181.)/239.);
  e*=.057+bell(v*3.7)*(.811+2.56*hot)+.17*bell((v-.46)*15.);
  float glow=glint*bell((x-mix(31.,171.,advance))/(16.+86.*advance))*(side<0.?1.49:.742);
  vec3 c=mix(ivory,gold,sat(.19+.42*hot+glow))*e*(1.+3.58*glow);
  vec3 p=toScreen(vec3(x,y,1.));
  p.z-=78.;
  emitGrain(p,1.12+2.46*glow,c*(.53-.271*glow));
}
`;

export function wetRim(p: ReliefPose, gaze: Gaze) {
  return particleCloud(104 * 3560, tearLine, {
    ...surfaceData(p),
    ...basisUniforms(gaze.focus, gaze.twist),
    clock: gaze.time,
    skin: gaze.skin,
    glint: gaze.glint,
    advance: gaze.advance,
  });
}
