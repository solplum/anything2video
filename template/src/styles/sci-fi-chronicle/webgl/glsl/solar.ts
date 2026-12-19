const TUNABLES = {granules: 87, convection: 0.062, coronaDecay: 7.8, flareWidth: 0.009};

export const solar = `
vec3 surface(vec3 n,vec3 p){
  float cells=noise3(p*${TUNABLES.granules}.+time*${TUNABLES.convection});
  float swirls=fbm(p*18.+volume(p*5.)+time*.035);
  float large=fbm(p*4.+swirls*.4);
  float spots=smoothstep(.647,.748,large+.09*(swirls-.5));
  float convect=.28+.49*cells+.68*swirls+.55*(large-.5);
  float t=convect*(1.-.92*spots);
  vec3 c=vec3(2.3*t,.67*t*t,.16*t*t*t);
  return c*(.25+.75*pow(n.z,.62));
}
float loopArc(vec2 p,float angle,float radius){
  vec2 q=turn(angle)*p-vec2(.98,0.);
  float d=abs(length(q*vec2(1.,1.36))-radius);
  float w=${TUNABLES.flareWidth}*(.47+noise3(vec3(p*24.,time*.18)));
  return (exp(-d/w)+.24*exp(-d*28.))*smoothstep(-.02,.04,q.x);
}
vec4 halo(vec2 p,float d) {
  vec2 axis=p/length(p);
  vec3 flow=vec3(axis*14.,d*4.-time*.14);
  float strands=fbm(flow+volume(flow*.4));
  float rays=pow(strands*1.85,3.)*(.35+noise3(flow*5.));
  float plume=exp(-d*${TUNABLES.coronaDecay})*(.16+.6*rays)+exp(-d*58.);
  float flare=loopArc(p,-.65,.21+.034*sin(time))+loopArc(p,2.71,.15)+loopArc(p,-2.27,.092);
  float a=sat(plume*1.3+flare)*(1.-smoothstep(.4,.56,d));
  return vec4(vec3(1.6,.38,.047)*(.24+plume)+vec3(1.,.57,.1)*flare,a);
}
`;
