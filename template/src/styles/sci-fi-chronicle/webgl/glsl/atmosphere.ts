const TUNABLES = {
  shell: 1.065, rayHeight: 0.014, mieHeight: 0.005,
  viewSteps: 7, lightSteps: 4, anisotropy: 0.72,
};

export const atmosphere = `
const float top=${TUNABLES.shell};
vec2 densityAt(vec3 x) {
  return exp(-max(0.,length(x)-1.)/vec2(${TUNABLES.rayHeight},${TUNABLES.mieHeight}));
}
// Orthographic sightline, truncated by the first solid surface.
vec3 scatter(vec2 p,float z0,vec3 betaR,out vec3 transmission) {
  float edge=sqrt(max(0.,top*top-dot(p,p)));
  float ds=(edge-z0)/float(${TUNABLES.viewSteps});
  const float g=${TUNABLES.anisotropy};
  const float mu=-sun.z;
  float rayleigh=.75*(1.+sq(mu));
  float mie=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
  vec3 sum=vec3(0.);
  transmission=vec3(1.);
  for(int i=0;i<${TUNABLES.viewSteps};i++){
    vec3 x=vec3(p,edge-(float(i)+.5)*ds);
    vec2 local=densityAt(x)*ds;
    vec3 depth=betaR*local.x+2.7*local.y;
    float b=dot(x,sun), h2=dot(x,x)-b*b;
    // A finite solar disc softens the planet's shadow between quadrature samples.
    float visibility=smoothstep(.989,1.012,dot(x,x)-sq(min(0.,b)));
    if(visibility>0.){
      float stepL=(sqrt(max(0.,top*top-h2))-b)/float(${TUNABLES.lightSteps});
      vec2 path=vec2(0.);
      for(int j=0;j<${TUNABLES.lightSteps};j++)
        path+=densityAt(x+sun*((float(j)+.5)*stepL))*stepL;
      vec3 direct=exp(-betaR*path.x-2.7*path.y-.5*depth);
      sum+=visibility*transmission*direct*(rayleigh*betaR*local.x+mie*2.7*local.y);
    }
    transmission*=exp(-depth);
  }
  return sum*1.32;
}
`;
