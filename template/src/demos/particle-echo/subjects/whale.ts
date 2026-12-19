import {mineral, particleCloud, type Emitter, type ParticleLayer} from '../../../styles/particle-echo';
import {bones, body, geometry, type WhalePose} from './whaleGeometry';

export type {WhalePose};

const vertex =
  geometry +
  `
uniform ivec2 grid;
out vec2 tex;
out vec3 position;
void main(){
  tex=gridUV(grid);
  position=bodyPoint(tex,gl_InstanceID==0?1.:-1.);
  // Clip in homogeneous coordinates. During close passes the tail crosses the lens.
  gl_Position=clipAt(vec3(origin.xy,0.))*position.z;
  vec2 p=position.xy*vec2(1620.,-1620.)+(vec2(960.,540.)-origin.xy)*position.z;
  gl_Position.xy+=mat2(lens.z,lens.w,-lens.w,lens.z)*p*vec2(2.,-2.)/size;
  gl_Position.z=(1.-200./(100.+position.z))*position.z;
}
`;

const fragment =
  mineral +
  body +
  `
in vec2 tex;
in vec3 position;
out vec4 color;
void main(){
  vec3 n=normalize(cross(dFdx(position),dFdy(position)));
  vec3 eye=-normalize(position);
  if(dot(eye,n)<0.)n=-n;
  float u=tex.x*(part==0.?.895:1.), a=tex.y*TAU,arc=asin(sin(a));
  float rim=sat(dot(n,normalize(vec3(.4,.73,.52))));
  float diff=sat(dot(n,normalize(vec3(-.32,.82,-.15))));
  float edge=1.-sat(dot(n,eye)), fres=quart(edge);
  float b=fb(vec2(u*41.,13.*cos(a)+17.*sin(a)));
  float shine=.5+.5*sin(u*18.4-3.28*clock+.8*arc+.86*b);
  float ink=.34+.62*diff+.67*shine+.32*rim;
  float line=0.,mark=1.,sky=sat(.27+.90*n.y-.178*n.x);
  float proto=.0006+.007*diff+.002*sq(rim)+.287*fres+.092*quart(rim);
  float caustic=bell((u-.613+.162*clock-.072*arc+.030*b)*11.55);
  if(part==0.){
    float m=arc-lips(u);
    line=ease(.52,.315,u)*ease(-.05,-.31,m)*(.117+.306*song)*quart(.5+.5*cos(pleats(u,arc)));
    line+=.25*ease(.26,.22,u)*bell((m-.124)*23.)+.072*bell((arc-1.45)*16.);
    mark*=1.-.978*bell(m*16.)*ease(.263,.22,u);
    float orbit=length(vec2((u-.244)*10.,(arc+.079)*.85));
    mark*=1.-.94*bell(orbit*8.);
    if(arc>1.019&&u>.141&&u<.306){
      float d=vents(u,cos(a)); mark*=1.-.986*bell(d*1.13);
      line+=.073*bell((d-1.19)*3.29);
    }
    line+=.084*quart(.5+.5*sin(orbit*145.))*bell((orbit-.119)*9.);
    float cheek=arc+.062+.31*sin(21.6*(u-.254))-.73*ease(.272,.422,u);
    line+=.19*ease(.13,.238,u)*ease(.48,.306,u)*ease(.16,-.11,cheek)*quart(.5+.5*cos(85.*cheek+1.24*b))*bell((cheek+.276)*3.46);
    line+=.049*quart(.5+.5*cos(83.*(arc+.017+.55*ease(.222,.365,u)-.211*ease(.343,.468,u))))*
          ease(.205,.288,u)*ease(.54,.29,u)*bell((arc+.27)*3.4);
    line+=(.031*caustic+.016*bell((arc-1.232-.12*b)*9.))*sky;
    float gliss=bell((u-.804+.224*clock-.011*b-.037*sin(arc*2.32+3.2*u))*31.);
    line+=.069*gliss*sky*ease(.47,1.67,clock)*ease(5.7,3.05,clock);
    line+=.036*ease(.168,.251,u)*ease(.44,.315,u)*quart(.5+.5*cos(arc*56.2+u*83.6+.59*b))*bell((arc-.267)*1.9);
    mark*=.571+.397*sky+.26*ease(.72,.225,u);
  }
  if(part==1.||part==2.)line+=.107*bell(sin(a)*9.);
  if(part==4.){
    float speck=pow(sat(dot(n,normalize(vec3(.3,.62,-.766)))),36.);
    color=vec4(ivory*(.001+.027*fres)+mix(ivory,gold,.33*song)*speck*6.,1.);
    return;
  }
  vec3 tone=mix(silver,ivory,.44+.28*b);
  tone=mix(tone,gold,reflection*(.35+.47*ease(.46,0.,u))*sat(dot(n,vec3(.88,.2,.34))));
  float contrast=max(.067,1.+b*1.08);
  float distant=ease(48.,9.,origin.z);
  float tiny=(.046+.338*diff+1.584*fres+.198*shine+.256*quart(rim))*distant*(.82+.34*sky+.14*b);
  float key=(proto*ink*(.365+1.83*fres)+line)*mark*contrast;
  // Surface coordinates, not window coordinates. Each dot travels with the muscles.
  vec2 st=vec2(u,a)*(part==0.?vec2(1400.,130.):vec2(485.,47.));
  float rimDust=grains(st,.235)+.7*grains(st*1.61+53.,.192);
  float seams=thread(st.y*.242+.3*sin(9.*u+a),.044)*(.43+.57*cos(st.x*1.51));
  float filaments=thread(st.x*.16+.15*sin(3.*a+17.*u),.037);
  float scratches=bell(noise2(vec2(st.x*.047,st.y*1.04)+b)*28.)*quart(sat(.43+b));
  float energy=mark*contrast*(ink+.185+fres*5.15+5.*line)*(1.+.234*shine+.31*sky+.31*caustic);
  float glints=(.21*rimDust+.036*seams+.014*filaments+.112*scratches)*(1.-distant);
  vec3 c=tone*(key+.00028+tiny+energy*glints);
  float flank=ease(180.,75.,origin.z)*ease(22.,52.,origin.z);
  c+=silver*((.0024+.019*diff+.21*fres+.011*sq(shine))*flippers.y);
  c+=ivory*flank*(.0013+.011*diff+.51*quart(edge)+.006*sq(shine))*(.81+.4*b);
  float meridian=thread(arc*9.3+u*6.4+b*.44,.024)*(.34+.46*noise1(u*104.));
  float bands=thread(53.*u+.56*sin(arc+u*8.)+.17*b,.032);
  c+=ivory*max(0.,meridian+.51*bands)*flank*.045*mark;
  if(part==0.){
    float groove=ease(.403,.237,u)*ease(.047,.138,u)*ease(-.094,-.32,arc-lips(u));
    float jaw=groove*(.071+.91*sq(edge))*quart(.5+.5*cos(pleats(u,arc)))*ease(22.,84.,origin.z);
    float curl=ease(.258,.193,u)*bell((arc-lips(u)-.051)*45.);
    float dew=.38+.64*sq(.63+.57*noise1(189.*u));
    c+=mix(ivory,gold,.19*song)*(jaw*3.19+.51*dew*curl);
    float shineAt=bell((arc-1.11+.081*sin(u*31.)+.073*b)*19.);
    c+=ivory*shineAt*ease(.548,.16,u)*(.047+.083*song)*contrast;
  }
  c+=ivory*((.121+.65*tiny)*flippers.z);
  c+=gold*(song*.066*bell(5.*u-.616)*ease(.131,-.75,arc));
  color=vec4(max(c,vec3(0.)),1.);
}
`;

const plankton =
  geometry +
  `
void main(){
  uint seed=uint(gl_VertexID)*13u+21423u;
  vec2 tex=vec2(rand(seed),rand(seed+1u));
  float dir=gl_VertexID%2==0?1.:-1.;
  vec3 p=bodyPoint(tex,dir);
  float u=tex.x, a=tex.y*TAU;
  float sparkle=.87+.36*sin(clock*1.83+u*64.+sin(a*3.21));
  float value=quart(rand(seed+2u))*sparkle;
  float band=sin(82.*a+u*161.+.61*sin(3.*a+45.*u));
  float striation=quart(.5+.5*band);
  float glow=.49+.49*striation+.23*noise1(157.*u+a*2.3);
  float radius=(.36+1.09*rand(seed+4u))*clamp(7.1/p.z,.57,1.18);
  vec3 spot=project(p,1620.);
  spot.z-=.009;
  float visible=ease(.3,1.2,p.z)*ease(55.,79.,origin.z)*(.025+.11*ease(16.,7.,p.z)+.463*ease(9.,4.,p.z));
  float hue=rand(seed+3u);
  float glint=quart(.5+.5*cos(15.*hue+7.25*u+2.48*clock));
  float lane=bell((u-.804+.224*clock+.13*noise2(vec2(u*12.,cos(a)*8.))-.028*cos(a*4.87))*23.);
  float fleck=ease(.95,1.,rand(seed+2u))*glint*(.092+1.06*lane)*ease(55.,166.,origin.z);
  emitGrain(spot,radius*(1.+.78*fleck),mix(silver,ivory,hue)*value*glow*visible+ivory*fleck);
}
`;

const meridians = 96;
const scarSamples = 144;

// Rings, lengthwise filaments and mineral scars have persistent coordinates on each
// piece of skin. Only light travels along them. Defocus conserves each grain's flux.
const silverwork =
  geometry +
  `
uniform vec3 weave;
void main(){
  int i=gl_VertexID;
  bool trunk=part==0.;
  float dir=(i&1)==0?1.:-1.;
  if(!trunk)i/=2;
  uint seed=uint(gl_VertexID)*19u+uint(part)*435691u;
  int ns=int(weave.x);
  int rings=int(weave.y)*ns, lines=int(weave.z);
  int scarStart=rings+lines*${meridians};
  const int steps=${scarSamples};
  float u,v,sizeAt=1.,flux,temp=.04;
  if(i<rings){
    float salt=rand(uint(i/ns)+(dir<0.&&!trunk?139u:907u));
    float s=(float(i/ns)+.74*(salt-.5))/weave.y;
    v=(float(i%ns)+.22*(rand(seed)-.5))/weave.x;
    u=s+.019*sin(TAU*v+4.5*s)+.01*sin(12.*v+11.*s)+.0011*sin(54.*v+84.*s);
    flux=(.023+.82*quart(salt))*(.53+.47*sin(31.*v+salt*9.+1.2*clock))*(.08+2.89*sq(rand(seed+1u)));
    if(trunk)flux*=ease(.864,.792,s);
  }else if(i<scarStart){
    int j=i-rings;
    uint path=uint(j/lines)+421751u;
    float phase=rand(path);
    u=float(j%lines)/weave.z;
    v=phase+.013*sin(13.*u+phase*14.)+.011*noise1(19.*u+phase*40.)+.0017*noise1(120.*u+phase*772.);
    flux=.24*sq(rand(path+374u))*(.11+1.86*sq(rand(seed)))*sq(.32+.68*sin(u*25.+phase*8.+clock));
    temp=.16;
  }else{
    int j=i-scarStart;
    uint path=uint(j/steps)*11u+83217u;
    float a=float(j%steps)/float(steps);
    float len=.013+.065*rand(path+1u),angle=1.92*(rand(path+2u)-.5);
    u=rand(path)+len*a+.0031*(rand(seed)-.5);
    v=rand(path+3u)+len*(a*angle+.1*noise1(float(j/steps)*11.+3.*a)+.04*noise1(9.*a-float(j/steps)*7.))+.0041*(rand(seed+3u)-.5);
    sizeAt=.65+1.07*rand(seed+2u);
    flux=(.21+1.44*rand(path+4u))*quart(rand(seed+1u))*ease(0.,.28,a)*ease(1.,.59,a);
    temp=.16;
  }
  if(u<0.||u>(trunk?.895:1.)){
    gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;radiance=vec3(0.);return;
  }
  vec3 p=bodyPoint(vec2(trunk?u/.895:u,fract(v)),dir);
  float co=clamp(1620./(max(.03,p.z)*origin.z),.28,2.1);
  float r=sizeAt*(.59+.34*sqrt(clamp(origin.z/226.,.04,2.5)))*(.71+.32*co);
  float defocus=ease(.164,.604,1.-p.z*origin.z/1620.)*(.96+2.63*ease(2.17,3.05,clock)*ease(4.91,3.79,clock));
  float dia=length(vec2(r,defocus));
  float lightAt=ease(55.,153.,origin.z)*ease(.4,1.3,p.z)*sq(co*r/dia);
  float sky=sat(.63+.59*sin(v*TAU));
  float caustic=bell((u-.804+.224*clock-.033*sin(v*12.+3.2*u))*19.);
  lightAt*=(.117+.28*sky+.29*caustic)*(.78+.57*sq(.7+.56*noise2(vec2(u*41.,sin(v*TAU)*17.))));
  vec3 spot=project(p,1620.);
  spot.z-=.005+.72/origin.z;
  emitGrain(spot,dia,mix(ivory,gold,temp)*flux*lightAt);
}
`;

function filaments(part: number, data: ReturnType<typeof anatomy>): ParticleLayer {
  const [size, rings, length, scars] = part === 0 ? [470, 211, 1518, 295] : [273, 105, 514, 45];
  const count = (size * rings + length * meridians + scars * scarSamples) * (part === 0 ? 1 : 2);
  return particleCloud(count, silverwork, {...data, part, weave: [size, rings, length]});
}

const wake =
  geometry +
  `
void main(){
  uint seed=uint(gl_VertexID)*7u;
  float dir=gl_VertexID%2==0?-1.:1.;
  float age=fract(rand(seed)+.926*clock);
  float phase=rand(seed+1u)*TAU+age*14.+clock*2.;
  vec3 p=wing(.989,0.,dir);
  float drift=.023+.316*age;
  vec2 wakeDir=turn(attitude.x-.11*dir)*vec2(-cos(attitude.y),-.31*dir*sin(clock*1.234-.69-age*.84));
  p+=vec3(wakeDir,-sin(attitude.y))*age*2.28+vec3(0.,cos(phase),sin(phase))*drift*(.42+rand(seed+2u));
  float value=quart(rand(seed+3u))*ease(1.,.02,age)*.018;
  emitGrain(project(p,1620.),.44+rand(seed+4u)*.91,silver*value);
}
`;

function anatomy(pose: WhalePose) {
  const {center, scale, pitch, yaw, roll, turn, stroke, thrust, spread, brake, flare, song, reflected, time} = pose;
  return {
    origin: [...center, scale],
    attitude: [pitch, yaw, roll],
    tail: [stroke, thrust, turn],
    flippers: [spread, brake, flare],
    song,
    reflection: reflected,
    clock: time,
  };
}

export const whaleMouth = (pose: WhalePose): Emitter => ({
  data: anatomy(pose),
  shader: bones + 'vec3 emitter(){return project(spine(.025,-.119,0.,0.),1620.);}',
});

export function humpback(pose: WhalePose): ParticleLayer[] {
  const {scale} = pose;
  const data = anatomy(pose);
  const parts: ParticleLayer[] = (
    [
      [480, 240],
      [192, 64],
      [128, 64],
      [80, 36],
      [16, 24],
    ] as const
  ).map((grid, part) => ({
    vertex,
    fragment,
    uniforms: {...data, part},
    grid,
    instances: part === 0 || part === 3 ? 1 : 2,
  }));
  return [
    ...parts,
    ...(scale > 55
      ? [
          particleCloud(308000, plankton, {...data, part: 0}),
          particleCloud(125000, plankton, {...data, part: 1}),
          particleCloud(86000, plankton, {...data, part: 2}),
          particleCloud(15000, plankton, {...data, part: 3}),
          filaments(0, data),
          filaments(1, data),
          filaments(2, data),
        ]
      : []),
    particleCloud(36000, wake, data),
  ];
}
