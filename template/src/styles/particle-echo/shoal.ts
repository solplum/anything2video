import {profile, project} from './motion';
import {type ParticleLayer} from './stage';
import {surface, surfaceData, type ReliefPose} from './surface';

const body = profile('fishHeight', [
  [0, 0.009],
  [0.164, 0.075],
  [0.37, 0.089],
  [0.596, 0.061],
  [0.766, 0.023],
  [0.83, 0.021],
  [1, 0.103],
]);
const vertex =
  project +
  surface +
  body +
  `
uniform float clock;
uniform ivec2 grid;
out vec3 radiance;
vec3 path(float t,float lag,vec3 offset,float start,float seed){
  float split=ease(start,start+.927,t-lag);
  float dive=ease(4.68-.27*lag,5.71-.27*lag,t-lag);
  float x=-46.+28.*(t-3.319)+25.*split+offset.x*(1.+.71*split)+78.*dive;
  float y=68.-24.*(t-3.319)+5.7*sin(1.875*t-5.)+offset.y;
  y+=split*(offset.y*.41-8.)+dive*(-43.-1.22*offset.y);
  float z=153.+offset.z+6.7*sin(t*3.+seed*6.)-29.*split-126.*dive;
  return vec3(x,y,z);
}
void main(){
  vec2 uv=gridUV(grid);
  uint i=hash(uint(gl_InstanceID)+41993u);
  float lag=.861*(rand(i)-rand(i+1u));
  float seed=rand(i+2u);
  vec3 offset=vec3(rand(i+3u)-rand(i+4u),rand(i+5u)-rand(i+6u),rand(i+7u)-rand(i+8u))*vec3(22.,16.,21.);
  float start=3.362+.005*offset.y+.104*(rand(i+9u)-rand(i+10u));
  float t=clock+lag;
  vec3 center=path(t,lag,offset,start,seed);
  vec3 forward=normalize(path(t+.0167,lag,offset,start,seed)-path(t-.0167,lag,offset,start,seed));
  vec3 sky=normalize(cross(forward,vec3(0.,0.,1.)));
  float bank=bell((clock-start-.161-.25*seed)*4.);
  float roll=.12+.41*sin(4.1*t+7.81*seed)+.97*bank;
  vec3 up=sky*cos(roll)+cross(forward,sky)*sin(roll);
  vec3 fin=normalize(cross(up,forward));
  float d=clock-2.98-length((center-vec3(-87.,14.,149.))*vec3(.00556,.00463,.00483));
  float pulse=bell(12.*d)+.78*bell(11.*(d-.584));
  float phase=TAU*(t*(2.21+rand(i+11u)*1.07)+.517*ease(start,start+.764,clock));
  float v=uv.x-.085*ease(.82,1.,uv.x)*sin(PI*uv.y);
  float wag=(.008+.115*sq(v))*sin(phase-7.1*v);
  float h=fishHeight(v)*(1.-2.*uv.y)+.055*ease(.295,.399,v)*ease(.561,.401,v)*(1.-uv.y);
  vec3 p=center+(forward*(.5-v)+fin*wag+up*h)*(2.48+1.56*rand(i+12u));
  float strength=ease(2.281,3.153,clock)*ease(6.182,4.967,clock);
  float flash=(.09+.92*ease(3.043,3.34,clock))*(.31+.86*sq(rand(i+13u)));
  float gleam=.27+.53*quart(sin(t*2.71-seed*51.))+.79*bank;
  radiance=(mix(frost,ivory,.45+seed*.51)*flash+gold*(.34*pulse))*strength*gleam;
  radiance*=.84*(.33+.68*bell((v-.27)*4.)+.12*ease(.83,.93,v))*(1.-.77*uv.y);
  gl_Position=clipAt(toScreen(p));
}
`;
const fragment = `
in vec3 radiance;
out vec4 color;
void main(){color=vec4(radiance,1.);}
`;

/** Local clock in seconds. The leader starts its evasive turn at 3.36 s. */
export const shoal = (p: ReliefPose, time: number): ParticleLayer => ({
  grid: [32, 4],
  instances: 37,
  vertex,
  fragment,
  uniforms: {...surfaceData(p), clock: time},
});
