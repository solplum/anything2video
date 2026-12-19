const TUNABLES = {plates: 3.4, fissure: 0.034, pulse: 1.7, marsScale: 3.85};

export const plates = `
// F2-F1 in 3D follows the sphere without UV seams.
float fractures(vec3 p){
  vec3 cell=floor(p);
  vec3 f=fract(p);
  vec2 best=vec2(8.);
  for(int z=-1;z<=1;z++)
  for(int y=-1;y<=1;y++)
  for(int x=-1;x<=1;x++){
    vec3 offset=vec3(x,y,z);
    vec3 d=offset+(.08+.84*volume(cell+offset))-f;
    float s=dot(d,d);
    best=vec2(min(best.x,s),min(best.y,max(best.x,s)));
  }
  return sqrt(best.y)-sqrt(best.x);
}
`;

export const lava = `
vec3 surface(vec3 n,vec3 p) {
  float grit=fbm(p*26.);
  vec3 warp=.32*(volume(6.*p)-.5)+.087*(volume(25.*p)-.5)+.023*(volume(82.*p)-.5);
  float d=fractures(p*${TUNABLES.plates}+warp);
  float mantle=fbm(p*4.7);
  float pulse=.77+.23*sin(time*${TUNABLES.pulse}+mantle*14.+5.*p.y);
  float temp=pulse*smoothstep(.22,.71,mantle+grit*.13);
  float width=${TUNABLES.fissure}*(.38+temp);
  float aa=clamp(fwidth(d)*.58,.003,.08);
  float seam=1.-smoothstep(width-aa,width+aa,d);
  float heat=temp*(seam+.63*exp(-d*10.)+.48*smoothstep(.61,.8,mantle+.1*grit));
  vec3 rockN=relief(n,.48*grit+.52*smoothstep(0.,.14,d),.031);
  float day=max(0.,dot(rockN,sun));
  float spec=pow(sat(dot(rockN,normalize(sun+eye))),22.);
  vec3 crust=vec3(.026,.028,.038)*(.13+day*(.46+grit))+vec3(.074,.071,.068)*spec;
  vec3 glow=vec3(1.,.018,.001)*heat*1.26
           +vec3(1.,.24,.013)*smoothstep(.25,1.,heat)*2.
           +vec3(1.,.78,.26)*smoothstep(.87,1.55,heat)*1.65;
  return crust+glow*(.52+grit)*(.52+.48*n.z);
}
`;

export const mars = `
vec3 surface(vec3 n,vec3 p){
  float elevation=fbm(p*${TUNABLES.marsScale});
  float crust=fbm(p*22.+elevation*2.);
  float canyon=exp(-abs(.52-elevation)*86.)*smoothstep(.35,.65,crust);
  vec3 normal=relief(n,crust-.45*canyon,.011);
  vec3 soil=mix(vec3(.105,.032,.018),vec3(.59,.195,.069),
                smoothstep(.29,.68,elevation+.21*(crust-.5)));
  soil=mix(soil,vec3(.78,.64,.53),smoothstep(.88,.98,abs(p.y)+.13*(crust-.5)));
  return soil*(1.-.72*canyon)*(.036+1.38*max(0.,dot(normal,sun))*smoothstep(-.06,.13,dot(n,sun)));
}
`;
