const TUNABLES = {
  steps: 12, warp: 0.38, dust: 4.2, grain: 0.004,
  farCell: 15, midCell: 38, parallax: 0.045,
};

export const space = `
uniform vec2 screen;
uniform float pan, drift;
uniform vec3 fog, horizon, rim;

vec3 hashCell(ivec2 cell) {
  uvec3 h=uvec3(cell.x,cell.y,cell.x+cell.y)*uvec3(1597334677u,3812015801u,2798796415u);
  h^=h.yzx>>13u;
  h=(h^h.zxy)*2246822519u;
  return vec3(h^(h>>16u))/4294967296.;
}
vec3 stars(vec2 p,float cell,float sigma) {
  vec2 tile=p/cell;
  vec3 h=hashCell(ivec2(floor(tile)));
  vec2 d=(fract(tile)-mix(vec2(.19),vec2(.81),h.xy))*cell;
  // Convolve the Gaussian PSF with the pixel footprint, conserving flux.
  float variance=sq(sigma)+1./12.;
  float k=exp(-.5*dot(d,d)/variance)*sq(sigma)/variance;
  vec3 tint=mix(vec3(.45,.71,1.),vec3(1.,.72,.47),h.x*h.x);
  return tint*k*(.026+pow(h.z,12.)*1.8);
}
vec3 sky(vec2 frag) {
  vec2 uv=frag/screen-.5;
  vec2 p=uv*screen/min(screen.x,screen.y);
  float offset=pan*${TUNABLES.parallax}-drift;
  vec2 plane=p+vec2(offset/1080.,0.);
  bool tall=screen.y>screen.x;
  vec2 band=turn(tall ? -1.94 : -.49)*plane;
  band.y+=tall ? .06 : -.025;
  vec3 base=vec3(band*vec2(3.8,3.9),3.6+drift*.00009);
  vec3 bend=volume(base*1.38+8.4)-.5;
  base+=${TUNABLES.warp}*bend+.12*(volume(base*4.2)-.5);
  vec3 blue=vec3(.012,.060,.18)+fog*.26;
  vec3 amber=vec3(.34,.085,.035)+rim*.17;
  vec3 color=vec3(0.);
  vec3 filament=volume(base*27.+3.*bend);
  vec3 wisp=volume(base*77.+2.1*filament);
  float lace=.35+.91*filament.r+.52*wisp.z;
  base+=.038*(filament-.5)+.015*(wisp-.5);
  float trans=1.;
  for (int i=0;i<${TUNABLES.steps};++i) {
    float z=(float(i)+.5)/float(${TUNABLES.steps})-.5;
    vec3 q=base+vec3(z*plane*.31,z*1.15);
    vec3 cloud=volume(q);
    vec3 eddy=volume(q*3.8+cloud*1.5);
    vec3 thread=volume(q*14.+eddy*2.3);
    float gas=cloud.x*.47+eddy.y*.31+thread.z*.22;
    float profile=exp(-sq(q.y*1.14+z*.65)-sq(z*2.6));
    float density=profile*smoothstep(.33,.78,gas);
    float dust=profile*smoothstep(.47,.76,cloud.z*.49+eddy.x*.32+thread.y*.19);
    float tau=(density*1.3+${TUNABLES.dust}*dust)*4./float(${TUNABLES.steps});
    float light=density*sq(gas)*(.16+thread.r*.52)*lace;
    vec3 emission=mix(blue,amber,smoothstep(.49,.81,cloud.y+.25*eddy.z-.14));
    color+=trans*emission*light*18./float(${TUNABLES.steps});
    trans*=exp(-tau);
  }
  vec3 distant=stars(frag+vec2(pan*.016-drift*.46,0.),${TUNABLES.farCell}.,.43);
  vec3 nearStars=stars(frag+vec2(pan*.062-drift*1.6,71.),${TUNABLES.midCell}.,.68);
  color+=distant*(.12+.88*trans)+nearStars*(.5+.5*trans);
  color+=vec3(.003,.006,.013)+horizon*.014;
  float exposure=.78+dot(horizon,vec3(.52,.35,.19));
  return color*exposure*(1.-.67*smoothstep(.18,.7,length(uv)));
}
vec3 skyPixel(vec2 frag){
  float grain=(hashCell(ivec2(frag)).r-.5)*${TUNABLES.grain};
  return encode(sky(frag))+grain;
}
`;
