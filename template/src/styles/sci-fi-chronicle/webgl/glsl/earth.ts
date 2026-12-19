const TUNABLES = {
  seaLevel: 0.53, cloudRadius: 1.008, cloudSpin: 1.13, roughness: 0.23,
  continents: 2.64, cities: 165,
};

export const earth = `
float weather(vec3 p){
  p=globe(p,spin*${TUNABLES.cloudSpin}+time*.006);
  p.xz=turn(.145*sin(p.y*10.)+.15*noise3(p*5.))*p.xz;
  vec3 flow=volume(p*9.+time*.014)-.5;
  float mass=fbm(p*7.5+flow*.89);
  float wisps=fbm(p*32.+flow*2.2);
  return smoothstep(.45,.66,mass*.67+wisps*.33)*(.27+.73*wisps);
}
float oceanGlint(vec3 n,float nl) {
  vec3 h=normalize(sun+eye);
  float nh=sat(dot(n,h)), nv=max(.001,n.z);
  float a2=sq(sq(${TUNABLES.roughness}));
  float D=a2/(3.14159*sq(1.+(a2-1.)*nh*nh));
  float F=.02+.98*pow(1.-dot(h,eye),5.);
  float k=sqrt(a2)*.5;
  float G=nl*nv/(mix(nl,1.,k)*mix(nv,1.,k));
  return F*D*G/(4.*nv);
}
vec3 surface(vec3 n,vec3 p) {
  const float sea=${TUNABLES.seaLevel};
  vec3 terrain=p*${TUNABLES.continents}+(volume(p*4.)-.5)*.55;
  float grains=fbm(p*49.);
  float height=fbm(terrain)+.095*(grains-.5);
  float land=smoothstep(sea-.008,sea+.008,height);
  float lat=abs(p.y);
  float ridge=1.-abs(2.*fbm(p*21.+height*3.)-1.);
  float mountain=smoothstep(.57,.76,height)*ridge;
  float snow=smoothstep(.81,.93,lat+.25*(grains-.5)+mountain*.37);
  float dry=smoothstep(.32,.66,noise3(p*5.)+.2*cos(16.*lat));
  vec3 soil=mix(vec3(.035,.136,.057),vec3(.34,.21,.092),dry);
  soil=mix(soil,vec3(.35,.33,.29),mountain)*(.52+grains);
  vec3 ocean=mix(vec3(.004,.038,.147),vec3(.018,.29,.37),exp(-abs(height-sea)*54.));
  vec3 albedo=mix(mix(ocean,soil,land),vec3(.8,.91,1.),snow);
  vec3 normal=relief(n,land*(mountain+.21*grains),.008);
  float nl=dot(n,sun), day=smoothstep(-.12,.1,nl);
  vec3 light=mix(vec3(1.,.34,.09),vec3(1.,.97,.89),smoothstep(.02,.29,nl));
  const float rc=${TUNABLES.cloudRadius};
  vec3 shell=vec3(n.xy,sqrt(max(0.,rc*rc-dot(n.xy,n.xy))));
  float clouds=weather(shell/rc);
  float distanceToCloud=sqrt(max(0.,nl*nl+rc*rc-1.))-nl;
  float shadow=weather((n+sun*distanceToCloud)/rc);
  vec3 diffuse=albedo*(vec3(.026,.042,.084)+light*day*max(.025,dot(normal,sun))*1.54);
  vec3 surf=diffuse+light*oceanGlint(n,max(0.,nl))*(1.-land)*(1.-snow)*3.8;
  surf*=1.-.63*shadow*day;
  float coast=land*exp(-42.*abs(height-sea))*(1.-snow);
  float clusters=smoothstep(.36,.68,noise3(p*24.));
  float lights=pow(volume(p*${TUNABLES.cities}.).y,6.)*clusters;
  surf+=vec3(1.,.42,.095)*coast*(.025+lights*16.)*(1.-day);
  vec3 cloudColor=vec3(.013,.02,.036)+light*smoothstep(-.13,.19,dot(shell,sun))*(.18+max(0.,nl));
  return mix(surf,cloudColor,clouds);
}
`;
