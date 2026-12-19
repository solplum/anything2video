import {profile, project} from '../../../styles/particle-echo';

export interface WhalePose {
  center: readonly [number, number];
  /** Scale of a world unit at the shoulder. The body measures ten units. */
  scale: number;
  pitch: number;
  yaw: number;
  roll: number;
  turn: number;
  stroke: number;
  thrust: number;
  spread: number;
  brake: number;
  flare: number;
  song: number;
  reflected: number;
  time: number;
}

const trunk =
  profile('girth', [
    [0, 0.02],
    [0.006, 0.14],
    [0.023, 0.29],
    [0.065, 0.455],
    [0.115, 0.607],
    [0.2, 0.753],
    [0.255, 0.821],
    [0.321, 0.887],
    [0.4, 0.875],
    [0.507, 0.73],
    [0.59, 0.54],
    [0.69, 0.332],
    [0.763, 0.235],
    [0.8, 0.201],
    [0.818, 0.239],
    [0.829, 0.308],
    [0.854, 0.55],
    [0.875, 0.61],
    [0.895, 0.001],
  ]) +
  profile('heightAt', [
    [0, 0.025],
    [0.008, 0.094],
    [0.04, 0.219],
    [0.128, 0.393],
    [0.198, 0.586],
    [0.275, 0.789],
    [0.372, 0.897],
    [0.45, 0.866],
    [0.527, 0.746],
    [0.64, 0.521],
    [0.723, 0.36],
    [0.763, 0.314],
    [0.827, 0.176],
    [0.846, 0.14],
    [0.867, 0.076],
    [0.895, 0.001],
  ]) +
  profile('midLine', [
    [0, 0.021],
    [0.106, -0.058],
    [0.186, -0.089],
    [0.274, -0.1],
    [0.351, -0.1],
    [0.408, -0.102],
    [0.581, -0.053],
    [0.801, 0.014],
    [0.95, 0.033],
    [1, 0],
  ]);

const flukes =
  profile('front', [
    [0, 0.825],
    [0.22, 0.829],
    [0.43, 0.851],
    [0.7, 0.891],
    [0.89, 0.927],
    [0.972, 0.962],
    [1, 0.994],
  ]) +
  profile('rear', [
    [0, 0.911],
    [0.085, 0.969],
    [0.172, 0.973],
    [0.38, 0.958],
    [0.574, 0.942],
    [0.716, 0.96],
    [0.865, 0.975],
    [0.972, 0.988],
    [1, 0.994],
  ]);

const wings =
  profile('leading', [
    [0, -0.26],
    [0.128, -0.273],
    [0.33, -0.336],
    [0.66, -0.963],
    [0.839, -1.54],
    [0.95, -2.048],
    [0.987, -2.246],
    [1, -2.34],
  ]) +
  profile('trailing', [
    [0, 0.641],
    [0.141, 0.846],
    [0.353, 0.983],
    [0.587, 1.246],
    [0.785, 1.786],
    [0.89, 2.064],
    [0.952, 2.237],
    [0.989, 2.329],
    [1, 2.34],
  ]);

export const body = `
uniform vec3 origin, attitude, tail, flippers;
uniform float clock, song, part, reflection;
float lips(float u){return .12+.135*sin(16.3*u+.18)+.28*ease(.131,.215,u)-.72*ease(.195,.26,u);}
float pleats(float u,float a){return 76.*(a+.058+.02*sin(u*16.))*(1.+.12*ease(.23,.464,u))+.55*sin(23.*u+a*3.);}
float vents(float u,float c){
  float x=(u-.222)/.022;
  return length(vec2(x,(abs(c)-(.119+.039*x-.014*x*x))/.061));
}
`;

export const bones =
  body +
  project +
  `
float bend(float u){
  float a=sat((u-.36)/.65);
  return .109*sin(3.54*u-.30)-.048+tail.y*((.051+1.24*a*a)*sin(tail.x-5.29*(u-.74))-.049*sin(tail.x+1.6));
}
// Bend the ribcage on an arc and extend its tangents at the skull and tailstock.
vec3 spine(float u,float up,float side,float offset){
  float a=-atan(50.*(bend(u+.001)-bend(u-.001)));
  float roll=.097*sin(clock*1.45-u*2.56)-.165*flippers.y;
  vec2 crossSection=turn(roll)*vec2(up,side);
  float x=10.*(.392-u),s=clamp(x,-.876,1.94),theta=s*tail.z;
  vec3 p=vec3(turn(a)*vec2(0.,crossSection.x), crossSection.y);
  p.yz+=vec2(bend(u)+tail.z*1.19*ease(.33,.053,u),(.041+.224*u*u*u)*sin(.928*clock-3.81*u));
  p.x+=x-s+offset;
  p.yz=turn(-attitude.z)*p.yz;
  vec2 arc=vec2(s*(1.-sq(theta)/6.+quart(theta)/120.),-s*theta*(.5-sq(theta)/24.+quart(theta)/720.));
  p.xz=turn(attitude.y)*arc+turn(attitude.y-theta)*p.xz;
  p.xy=turn(attitude.x)*p.xy;
  return p+vec3((origin.xy-vec2(960.,540.))*vec2(1.,-1.)/origin.z,1620./origin.z);
}
`;

export const geometry =
  bones +
  trunk +
  flukes +
  wings +
  `
float saddle(float u,float v){
  v=sqrt(v*v+.0016)-.04;
  float flex=-.337*cos(tail.x-1.364-.61*v)+.08;
  return .056*v*v+flex*(v*v-.03)-.097*sin(3.13*v)-(u-.87)*2.063*cos(tail.x-1.334)*tail.y;
}
float wart(float u,float a,float seed){
  float i=floor((u-.01)/.0148+.5);
  float d=(u-.01-.0148*i-.003*noise1(i*19.+seed))/.006;
  float r=length(vec2(d,(a-.077*noise1(i+seed))/.14));
  return (.038+.012*noise1(i*5.+seed))*bell(r*1.32)*(1.-.49*bell(6.*r));
}
vec3 shell(float u,float a){
  float s=sin(a),c=cos(a),arc=asin(s),m=arc-lips(u);
  float jaw=ease(.275,.219,u);
  float pleat=ease(-.02,-.38,m)*ease(.523,.363,u)*ease(0.,.058,u);
  float detail=1.-.061*bell(m*18.)*jaw+.02*bell((m+.075)*14.)*jaw;
  detail+=.006*sin(pleats(u,arc))*pleat+.006*fb(vec2(u*30.,s*8.))+.002*noise2(vec2(u*101.,c*21.));
  float dist=ease(.33,.09,u)*.23;
  float side=girth(u)*c*(1.+dist*sq(s));
  float up=heightAt(u)*s*(1.+dist*sq(c));
  float v=abs(side)/1.837;
  float y0=mix(midLine(u),saddle(u,v),ease(.786,.844,u));
  if(u>.825){
    float chord=rear(v)-front(v);
    float halfHeight=.103*sqrt(sat(8.84*chord)*sat(1.-sq(2.*(u-front(v))/chord-1.)));
    up=sign(s)*mix(abs(up),halfHeight,ease(.821,.869,u)*ease(.004,.27,abs(s)));
  }
  float ridge=.036*bell(c*12.)*ease(.70,.3,u)*ease(.008,.12,u)*ease(0.,.62,s);
  if(s>.853 && u>.141 && u<.306){
    float d=vents(u,c);
    ridge+=.046*bell((d-1.32)*1.19)-.061*bell(1.26*d)+.031*bell((u-.262)*31.)*bell(c*3.25);
  }
  if(u<.188){
    float nodules=wart(u,m-.124,7.)+wart(u,arc-.79,37.)+wart(u,arc-1.52,61.);
    side+=c*nodules;up+=s*nodules;
  }
  side*=1.-.048*bell((u-.244)*55.)*bell((arc+.079)*7.);
  float throat=ease(0.,-.4,arc)*ease(.55,.286,u)*ease(.01,.225,u);
  float tendon=ease(.106,.26,u)*ease(.82,.56,u);
  float groove=1.+.022*tendon*sin(7.016*u-tail.x)+.027*tendon*bell((arc-1.201)*7.44);
  return spine(u,y0+up*(detail+.076*song*throat)*groove+ridge,-side*detail*groove,0.);
}
vec3 wing(float v,float a,float dir){
  float flap=.551*sin(clock*1.234+1.093-1.52*v)+.061;
  float spread=flippers.x,brake=flippers.y,flare=flippers.z;
  float lead=leading(v),trail=trailing(v);
  float chord=(trail+lead)*.5*(1.+.325*ease(.095,.31,v)+.183*v);
  chord=mix(chord,.439*sqrt(max(0.,1.-v)),ease(.941,.997,v));
  float s=sin(a),c=cos(a);
  float flutes=(.092*quart(.5+.5*cos(v*TAU*10.+.4*sin(30.*v)))+.014*sin(111.*v))*ease(0.,.3,v)*ease(1.,.87,v);
  float x=(lead-trail)*.5+c*chord+flutes*sq(max(c,0.))+.033*noise1(38.*v)*max(0.,-c)*ease(1.,.86,v);
  float y=-.158-.247*v-.752*v*flap-.163*v*v+.21*sin(PI*v)+.054*sin(7.5*v-.373*clock);
  y+=v*(dir>0.?1.328*spread-.14+.792*brake-.14*flare:-.17*spread-.12-.26*brake-.38*flare);
  if(dir>0.)y+=.21*sin(PI*v)*spread;
  x+=v*((dir>0.?.397:1.48)*spread+.405*brake+.506*flare)+.183*v*flap;
  y+=chord*(.072+.28*flap+.123*v*v+(dir>0.?.298*spread:.012))*c+(.159-.107*v)*s*sqrt(max(0.,chord*1.92));
  float side=dir*(.595+2.26*v+.167*sin(v*PI)-.35*sq(flap)*v+.24*v*spread+.042*c*v*ease(1.,.87,v));
  return spine(.318,y,side,x);
}
vec3 bodyPoint(vec2 uv,float dir){
  float v=uv.x,a=uv.y*TAU,c=cos(a),s=sin(a);
  if(part==0.)return shell(.895*v,a);
  if(part==1.)return wing(v,a,dir);
  if(part==2.){
    float u=mix(front(v),rear(v),.5-.5*c)+.00236*sin(v*75.+noise1(v*17.))*sq(max(0.,-c))*ease(1.,.8,v);
    return spine(u,saddle(u,v)+s*.103*sqrt(sat(8.84*(rear(v)-front(v)))),v*1.837*dir,0.);
  }
  if(part==3.){
    float u=mix(.54+.1*v-.008*sin(PI*v),.699-.059*v-.022*sin(PI*v),.5-.5*c);
    return spine(u,.361-.29*(u-.568)+.46*(1.-sq(1.-v)),.115*s*sqrt(1.-v),0.);
  }
  return shell(.244,dir<0.?-.079:PI+.079)+vec3(sin(v*PI)*c,cos(v*PI),sin(v*PI)*s)*.055;
}
`;

