export type Point = readonly [x: number, y: number];

/** The tangent plane is shared by the ridge, the eyelids and the eye's line of sight. */
export interface ReliefPose {
  center: Point;
  distance: number;
  roll: number;
  yaw: number;
  tilt: number;
  opening: number;
  squint: number;
}

export function onSurface({center, distance, roll, yaw, tilt}: ReliefPose, [x, y]: Point): Point {
  const dx = x - 960,
    dy = y - 540;
  const u = dx * Math.cos(roll) + dy * Math.sin(roll);
  const v = dy * Math.cos(roll) - dx * Math.sin(roll);
  const k = distance / (1550 + u * yaw * 0.49 - v * tilt * 0.46);
  return [center[0] + k * u, center[1] + k * v];
}

export const surfaceData = (p: ReliefPose) => ({
  relief: [...p.center, p.distance, p.roll],
  angle: [p.yaw, p.tilt],
  opening: p.opening,
  squint: p.squint,
});

export const surface = `
uniform vec4 relief;
uniform vec2 angle;
uniform float opening,squint;
const float focal=1550., extent=878.;
vec3 toScreen(vec3 p){
  vec2 q=p.xy-relief.xy;
  float z=relief.z-p.z-dot(q,angle*vec2(.49,-.46));
  vec2 xy=turn(relief.w)*(q-p.z*angle*vec2(1.,-1.));
  return vec3(vec2(960.,540.)+xy*focal/z,z);
}
vec2 ground(vec2 uv){
  vec2 p=turn(-relief.w)*(uv-vec2(960.,540.));
  return relief.xy+p*(relief.z/(focal+dot(p,angle*vec2(.49,-.46))));
}
float lid(float x,float side){
  float u=clamp(x/extent,-1.,1.),p=max(0.,1.-u*u);
  float center=-41.+108.*p+13.*u+6.1*noise1(x*.0048+2.);
  float arc=14.*noise1(.0041*x+side*16.71)+3.*noise1(.0157*x-9.*side);
  float reach=side<0.?-375.*pow(p,.93)*(1.+u*.145):312.*pow(p,.827)*(1.-u*.081);
  float lift=reach-8.+19.*u+p*(arc+u*u*26.);
  float lead=opening*(1.-opening)*p*(side<0.?.198:-.166)*(.75+u);
  return mix(center,lift,opening+lead)+p*squint*(side<0.?11.:-5.)*(1.-u);
}
`;
