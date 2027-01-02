import * as THREE from 'three';
import { LITE } from './prefs.js';

export const SKY_HOLE = [0.508, 0.305, -0.805, 25];
// Uniform dùng chung cho mọi vật thể trong cảnh.
export const U = {
  uTime: { value: 0 },
  uBias: { value: new THREE.Vector3() },          // độ lấn sân của sơn mài / thủy mặc / thiên thể
  uDark: { value: 0 },
  uInk: { value: 0 },                              // 1 thì nhân vật chỉ còn là bóng mực
  uHole: { value: new THREE.Vector4(...SKY_HOLE) }, // hố đen trên trời: hướng, khoảng cách (càng gần càng to)
  uHoleR: { value: 8.6 },                          // mép ngoài đĩa sáng
  uRing: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) }, // x, z, bán kính, độ sáng
  uPat: { value: null }, // hoa văn mặt trống, xem drum.js
  uVan: { value: [0, 1].map(() => new THREE.Vector4()) }, uVanC: { value: [0, 1].map(() => new THREE.Vector3()) }, // sóng đánh thức hoa văn trên sân: tâm x z, bán kính, độ sáng; màu
  uFeet: { value: [new THREE.Vector3(), new THREE.Vector3()] },
  uLit: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uLitC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, // đèn chớp của chiêu: chỗ đứng và tầm chiếu, màu. Xem luc.js
  uMoon: { value: new THREE.Vector3(-0.2, 0.3, 0.93).normalize() },
  uL: { value: new THREE.Vector3(-0.45, 0.62, 0.42).normalize() },
  uNz: { value: null }, uVz: { value: null }, uSky0: { value: null }, uSky1: { value: null }, uSky2: { value: null }, // ảnh tính sẵn, xem bake.js. Cảnh đầy đủ chỉ dùng uNz
};

const HASH = /* glsl */`
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
`;
export const NZ = 256, VZ = 16; // số ô trước khi lặp lại
// Bốn góc của mỗi ô nhiễu nằm sẵn trong một điểm ảnh (bake.js), nên mỗi lần gọi chỉ tra một lần. Tính ngay tại chỗ thì hình y hệt, nhưng hàm này bị chép lại hàng trăm lần và trình duyệt phải dịch lâu gấp ba: lần mở game đầu tiên chờ hơn mười giây
const VN = /* glsl */`uniform sampler2D uNz;
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 c=texelFetch(uNz,ivec2(i)&${NZ - 1},0); c.xy=mix(c.xz,c.yw,f.x); return mix(c.x,c.y,f.y); }
`;
const FBM = /* glsl */`const mat2 M2=mat2(1.6,1.2,-1.2,1.6);
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=M2*p; a*=.5; } return s; }
float fbm3(vec2 p){ float a=.5,s=0.; for(int i=0;i<3;i++){ s+=a*vn(p); p=M2*p; a*=.5; } return s; }
`;
// x: khoảng cách tới tâm ô, y: tới cạnh ô, z: mã ô. CELL để bản tính sẵn lặp lại được khít mép
const VORO = /* glsl */`
#ifndef CELL
#define CELL(v) (v)
#endif
vec3 voro(vec2 p){ vec2 n=floor(p),f=fract(p),mg=vec2(0),mr=vec2(0); float md=8.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),r=g+h22(CELL(n+g))-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;} }
  float me=8.;
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(i,j),r=g+h22(CELL(n+g))-f; if(dot(mr-r,mr-r)>1e-4) me=min(me,dot(.5*(mr+r),normalize(r-mr))); }
  return vec3(sqrt(md),me,h21(CELL(n+mg))); }
`;
export const CELLS = HASH + VORO, FULL = HASH + VN + FBM + VORO;
// Cảnh nhẹ (mặc định của điện thoại) tra ảnh thay vì tính: một ô vỡ mất 34 vòng lặp, tra ảnh chỉ một lần. Hình ra gần như nhau vì ảnh sinh từ chính các hàm trên
export const NOISE = !LITE ? FULL : HASH + /* glsl */`uniform sampler2D uNz,uVz;
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(uNz,(mod(i,${NZ}.)+f+.5)/${NZ}.,0.).r; }
` + FBM + `vec3 voro(vec2 p){ return textureLod(uVz,p/${VZ}.,0.).rgb*vec3(1.5,1.,1.); }
`;

const LAND = /* glsl */`
uniform float uTime,uDark; uniform vec3 uBias,uL; uniform vec4 uRing[3]; uniform vec3 uFeet[2];

// Ai giữ điểm p trên mặt sân: x = thế giới (0 sơn mài, 1 thủy mặc, 2 thiên thể), y = mét tới ranh giới
vec2 terr(vec2 p){
  vec2 w=p+(vec2(fbm3(p*.1+uTime*.012),fbm3(p*.1+7.3))-.45)*11.+(vec2(vn(p*.9),vn(p*.9+3.1))-.5)*1.5;
  vec3 s=vec3(w.y, dot(w,vec2(-.866,-.5)), dot(w,vec2(.866,-.5)))+uBias;
  if(s.x>=s.y&&s.x>=s.z) return vec2(0.,(s.x-max(s.y,s.z))*.577);
  if(s.y>=s.z) return vec2(1.,(s.y-max(s.x,s.z))*.577);
  return vec2(2.,(s.z-max(s.x,s.y))*.577);
}

vec3 goldLeaf(vec2 p,vec3 N,vec3 V){ // lá vàng dán tay: nhăn, chỗ mòn lộ son bên dưới, bóng vỡ chứ không loáng đều như nhựa
  vec3 c=voro(p); vec2 q=p*5.+c.z*9.; float wr=fbm3(q),wear=smoothstep(.36,.66,fbm3(p*.8+3.)+.30*(wr-.5)); vec3 n=normalize(N+(h33(vec3(c.z*91.,c.z*17.,3.))-.5)*.26+vec3(wr-.45,0.,vn(q*1.7+5.)-.5)*.42);
  float s=pow(max(dot(n,normalize(uL+V)),0.),18.);
  vec3 g=mix(vec3(.46,.22,.055),vec3(.72,.43,.13),.35+.45*h21(vec2(c.z,1.7))+.35*(wr-.5)); g=mix(vec3(.20,.040,.016),g,wear);
  return g*(.16+.62*max(dot(n,uL),0.))*mix(.62,1.,smoothstep(.0,.05,c.y))+vec3(1.25,.85,.38)*s*wear*(.25+.75*wr);
}

vec3 stLacquer(vec2 p,vec3 N,vec3 V,float h,float band,float crack,vec3 refl,float sh){
  float fr=pow(clamp(1.-dot(N,V),0.,1.),5.),worn=fbm3(p*.55+11.),scuff=smoothstep(.40,.72,fbm3(p*vec2(2.3,2.9))); // mặt trống nhiều người giẫm: chỗ còn bóng, chỗ xước mờ
  vec3 base=mix(vec3(.013,.008,.009),vec3(.060,.010,.007),smoothstep(.35,.75,fbm3(p*.3)));
  vec3 son=vec3(.27,.020,.013)*(.45+.75*fbm3(p*1.4));
  base=mix(base,son,band); base=mix(base,base*1.5+vec3(.020,.013,.010),scuff*.7);
  // Khảm vỏ trứng trong dải đỏ
  float egg=0.; if(band>.003){ vec3 e=voro(p*5.); egg=band*step(.62,fbm3(p*.8+9.))*smoothstep(.02,.07,e.y); base=mix(base,vec3(.44,.38,.29)*(.65+.35*e.z),egg); } // chỗ không có hoa văn thì khỏi tính: máy yếu nặng nhất ở mặt sân
  vec3 col=base*(.55+.75*max(dot(N,uL),0.)); if(h>.003) col=mix(col,goldLeaf(p*2.6,N,V),h*mix(.30,.92,smoothstep(.24,.44,fbm(p*1.1+4.))));
  col*=mix(vec3(.30,.27,.36),vec3(1.),sh);
  col+=refl*(.04+.46*fr)*mix(1.,.30,scuff)*mix(.6,1.1,worn)*(1.-.75*h)*(1.-egg*.8);
  if(crack>.003) col+=goldLeaf(p*6.,N,V)*crack;
  return col;
}

const vec3 PAPER=vec3(.86,.815,.725);
vec3 inkOn(float d){ return mix(PAPER,vec3(.030,.034,.045),clamp(d,0.,1.)); }
vec3 stInk(vec2 p,vec3 N,vec3 V,float h,float band,float crack,vec3 refl,float sh){
  float f=fbm(p*.16+vec2(fbm3(p*.3),2.)), wash=smoothstep(.42,.60,f);
  float edge=smoothstep(.05,.0,abs(f-.47))*.16;                    // mép loang đọng mực
  float dry=smoothstep(.22,.62,fbm3(p*vec2(5.,2.2))+h*.32);
  float d=wash*.17+edge+h*.74*dry+band*.16+crack*.85+(1.-sh)*.55;
  d+=(vn(p*42.)-.5)*.045+(vn(p*vec2(3.,70.))-.5)*.035;              // thớ giấy
  d+=smoothstep(.55,.15,max(dot(N,uL),0.))*.42;
  return mix(inkOn(d),inkOn(d)*(.7+refl*.5),.12);
}

float stars(vec2 p,float dens){ vec2 i=floor(p); vec2 r=h22(i); vec2 c=fract(p)-.2-.6*r;
  float b=step(1.-dens,h21(i+5.)); return b*smoothstep(.09,.0,length(c))*(.35+h21(i+9.)*1.6)*(.7+.3*sin(uTime*2.+r.x*40.)); }
vec3 stCosmos(vec2 p,vec3 N,vec3 V,float h,float band,float crack,vec3 refl,float sh){
  vec2 par=V.xz/max(abs(V.y),.18);
  vec3 col=vec3(.003,.003,.009); float neb=fbm((p-par*7.)*.07+3.);
  col+=vec3(.07,.018,.13)*smoothstep(.40,.8,neb)+vec3(.010,.03,.09)*smoothstep(.45,.85,fbm3((p-par*11.)*.09));
  col+=vec3(.9,.92,1.)*(stars((p-par*3.)*1.4,.30)+stars((p-par*8.)*.8,.35)*1.2+stars((p-par*16.)*.45,.4)*1.5);
  float r=length(p), pw=(fract(r/17.-uTime*.11)-.5)*9., pulse=exp(-pw*pw)*smoothstep(1.5,8.,r); // giữa sân hoa văn dày, sóng sáng qua đó sẽ cháy trắng
  float lines=h*(.45+.55*vn(p*1.7+uTime*.2));
  col+=lines*mix(vec3(.62,.20,.05),vec3(1.9,1.05,.52),pulse)*(.35+1.5*pulse);
  col+=vec3(.05,.015,.09)*band;
  float fr=pow(clamp(1.-dot(N,V),0.,1.),4.);
  return col*mix(.55,1.,sh)+refl*(.03+.22*fr)+crack*vec3(3.2,1.55,.55);
}

// Ghép ba phong cách tại một điểm trên sân
vec3 surface(vec2 t,vec2 xz,vec2 p,vec3 N,vec3 V,vec3 pat,vec3 refl,float sh){
  vec3 col;
  if(t.x<.5) col=stLacquer(p,N,V,pat.r,pat.g,pat.b,refl,sh);
  else if(t.x<1.5) col=stInk(p,N,V,pat.r,pat.g,pat.b,refl,sh);
  else col=stCosmos(p,N,V,pat.r,pat.g,pat.b,refl,sh);
  // mép ranh giới: vàng lá bong, mực đọng, ánh sáng bị hút
  float e=t.y;
  if(t.x<.5){ if(e<.9) col=mix(col,goldLeaf(xz*4.,N,V)*1.6,smoothstep(.55,.0,e-.35*vn(xz*6.))); }
  else if(t.x<1.5) col*=mix(vec3(.06),vec3(1.),smoothstep(.0,1.1,e+.5*(fbm3(xz*3.)-.5)));
  else col+=vec3(2.2,.85,.25)*exp(-e*5.5)+vec3(.09,.025,.15)*exp(-e*1.1);
  for(int i=0;i<3;i++) if(uRing[i].w>0.){ float d=length(xz-uRing[i].xy)-uRing[i].z;
    col+=vec3(2.4,1.35,.45)*uRing[i].w*exp(-d*d*(d<0.?1.2:14.))*(.35+pat.r); }
  return col*(1.-.62*uDark);
}
// Bụi sáng trong không khí: càng xa càng ngả về màu trời, nên người đứng gần tách khỏi nền
vec3 airOf(vec3 c,float w,float d){ vec3 a=w<.5?vec3(.150,.050,.030):w<1.5?vec3(.70,.66,.58):vec3(.030,.018,.055); return mix(c,a,(1.-exp(-max(d-6.,0.)*.030))*.80); }
float feetShadow(vec2 xz){ float s=1.; for(int i=0;i<2;i++){ float d=length((xz-uFeet[i].xz)-vec2(.25,-.2)*uFeet[i].y); s*=1.-.72*smoothstep(.95+uFeet[i].y*.3,.1,d)/(1.+uFeet[i].y*.8); } return s; }
`;
export const WORLD = NOISE + LAND, WORLD_FULL = FULL + LAND;
// Trăng đứng riêng vì cutscene Dâng Nước dời nó đi. a: góc tới tâm trăng
export const MOON = /* glsl */`uniform vec3 uMoon;
vec3 moonOf(vec3 d,vec3 col,out float a){ a=acos(clamp(dot(d,uMoon),-1.,1.)); vec3 leaf=voro(d.xy*70.); float tone=.62+.6*leaf.z, ringy=.72+.28*smoothstep(.0,.35,abs(fract(a*42.)-.5));
  col+=vec3(.55,.16,.03)*exp(-a*5.)*.8; return mix(col,vec3(1.25,.72,.22)*tone*ringy*smoothstep(.0,.06,leaf.y+.02),smoothstep(.172,.168,a)); }
`;
// Trời đã tính sẵn. Lưu căn bậc hai để vùng tối đủ mịn trong 8 bit
export const SKY = MOON + /* glsl */`uniform samplerCube uSky0,uSky1,uSky2;
vec3 skyOf(float w,vec3 d){ vec3 c; if(w<.5) c=textureLod(uSky0,d+vec3(0.,.004*sin(d.x*24.+d.z*17.+uTime*.9)*smoothstep(.14,.02,abs(d.y)),0.),0.).rgb; else if(w<1.5) c=textureLod(uSky1,d,0.).rgb; else c=textureLod(uSky2,d,0.).rgb; c*=c*4.; float a; return w<.5?moonOf(d,c,a):c; }
`;

// Giảm chớp: bớt rung và bớt loé cho người nhạy với ánh sáng nhấp nháy
export const OPT = { calm: false, sparks: 1 }; // sparks: phần số hạt được sinh ra
export const shared = (extra = {}) => ({ ...U, ...extra });

// Sắc riêng của trang phục cho những thứ gộp chung một bể (hạt, cụm khói lửa, đá văng): số sắc đi kèm từng hạt, 0 là màu gốc. 1 ngọc vàng, 2 máu, 3 băng, 4 vàng kim, 5 sét tím, 6 son điều
// 7: ba màu in của Tranh Đông Hồ, mỗi hạt một màu; chỗ nào dùng thì tự chọn bằng inMau. 8: ngọc bích
export const INMAU = 'vec3 inMau(float q){ return q<.40?vec3(.80,.045,.020):q<.72?vec3(1.05,.50,.050):vec3(.030,.27,.125); }';
export const SAC = `vec3 sac(vec3 c,float h){ if(h<.5||abs(h-7.)<.5) return c; vec3 a=h<1.5?vec3(.16,1.0,.14):h<2.5?vec3(1.45,.035,.07):h<3.5?vec3(.13,.72,1.35):h<4.5?vec3(1.35,.66,.07):h<5.5?vec3(.62,.26,1.7):h<6.5?vec3(1.5,.13,.06):vec3(.05,1.05,.70),b=h<1.5?vec3(2.9,2.6,.75):h<2.5?vec3(3.1,1.0,.72):h<3.5?vec3(2.1,2.8,3.1):h<4.5?vec3(3.2,2.5,1.1):h<5.5?vec3(2.5,2.1,3.4):h<6.5?vec3(3.0,1.9,.7):vec3(2.5,3.0,2.0); float L=max(c.r,max(c.g,c.b)); return mix(a*min(L,1.6),b*min(L/3.,1.1),smoothstep(.5,2.3,L)); }
`;
