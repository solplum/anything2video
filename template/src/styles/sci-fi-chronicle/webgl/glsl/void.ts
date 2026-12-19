const TUNABLES = {bend: 0.77, tilt: 0.32, width: 0.165};

export const blackHole = `
uniform vec2 center;
uniform vec2 axisX;
uniform vec2 axisY;
void main(){
  vec2 p=(2.*gl_FragCoord.xy/resolution-1.)*extent;
  float r=length(p);
  if(r<=1.) { pixel=vec4(0.,0.,0.,1.); return; }
  if(r>=extent) { pixel=vec4(0.); return; }
  float d=r-1.;
  float fade=1.-smoothstep(.06,extent-1.,d);
  vec2 bent=p*(1.-${TUNABLES.bend}*fade/(r*r));
  vec3 bg=sky(center+bent.x*axisX+bent.y*axisY);
  vec2 q=turn(-${TUNABLES.tilt})*p;
  q.y*=1.86;
  float orbit=length(q);
  vec2 flow=turn(-spin*2.-time*.23)*q/orbit;
  float dust=fbm(vec3(flow*3.,orbit*21.-time*.31));
  float belt=exp(-sq((orbit-1.94)/${TUNABLES.width}))*(.26+2.*dust);
  float boost=.78-.47*q.x/orbit;
  float rimLight=1.32*exp(-d*71.)+.18*exp(-d*6.);
  vec3 glow=vec3(.24,.084,.85)*(belt*boost+rimLight)+vec3(.32,.49,.91)*sq(belt*boost);
  float a=max(fade,smoothstep(.008,.25,belt))*(1.-smoothstep(extent-.14,extent,r));
  pixel=vec4(encode(bg+glow)*a,a);
}
`;
