const TUNABLES = {scale: 5.7, auroraLatitude: 0.79, curtainSpeed: 0.065};

export const ice = `
vec3 surface(vec3 n,vec3 p){
  float ridge=fbm(p*23.);
  float fault=fractures(p*${TUNABLES.scale}+.17*volume(p*13.)+ridge*.26);
  float valley=exp(-fault*24.);
  vec3 normal=relief(n,ridge-.42*valley,.009);
  vec3 ice=mix(vec3(.042,.21,.32),vec3(.87,.97,1.),smoothstep(.27,.67,fbm(4.6*p)+.19*(ridge-.5)));
  vec3 color=ice*(1.-.93*valley)*(.04+max(0.,dot(normal,sun))*smoothstep(-.07,.17,dot(n,sun)));
  color+=vec3(.005,.21,.38)*exp(-fault*110.);
  vec3 belt=vec3(p.xz*8.,time*${TUNABLES.curtainSpeed});
  float latitude=abs(p.y)+.14*(noise3(belt)-.5)-${TUNABLES.auroraLatitude};
  float curtain=exp(-abs(latitude)*30.)*(.25+noise3(belt*5.));
  return color+curtain*mix(vec3(.04,.95,.64),vec3(.39,.1,.94),smoothstep(0.,.06,latitude));
}
`;
