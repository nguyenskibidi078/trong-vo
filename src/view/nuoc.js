// Hiệu ứng nước của Thủy Tinh. Hình khối và tờ khung hình dựng sẵn trong Blender (art/fx), ở đây chỉ nạp, tô sáng theo miền và cho chuyển động.
// Tệp nước tải sau khi vào game; chưa tải xong thì effects.js vẫn vẽ bằng hiệu ứng cũ
import * as THREE from 'three';
import { NOISE, OPT, U } from './glsl.js';
import { LIT, lit } from './light.js';
import { CUT_GEO } from './slash.js';
import { den, im, song, toi, van } from './luc.js';
import { KITS, RULES, TICK } from '../sim/data.js';
import { leap } from '../sim/skills.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const PRE = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

// ---------- Mở gói ----------
export const FILES = ['khoi', 'huong', 'tung', 'vai', 'voi', 'bot'];
export function unpackWater(raw) {
  const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))), geo = {};
  for (const [k, { v, t, lo, hi, at: from }] of Object.entries(H.khoi)) {
    let at = 4 + n + from; const plane = (count, bytes) => { const out = new Int32Array(count); for (let b = 0; b < bytes; b++) for (let i = 0; i < count; i++) out[i] |= raw[at++] << (8 * b); const m = (1 << (8 * bytes)) - 1; let s = 0; for (let i = 0; i < count; i++) out[i] = s = (s + out[i]) & m; return out; };
    const P = [0, 1, 2].map(() => plane(v, 2)), T = [0, 1].map(() => plane(v, 2)), I = plane(t * 3, 2), pos = new Float32Array(v * 3), uv = new Uint16Array(v * 2), g = new THREE.BufferGeometry();
    for (let i = 0; i < v; i++) { for (let c = 0; c < 3; c++) pos[i * 3 + c] = lo[c] + (P[c][i] / 4095) * (hi[c] - lo[c]); uv[i * 2] = Math.round(T[0][i] * 65535 / 4095); uv[i * 2 + 1] = Math.round(T[1][i] * 65535 / 4095); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setIndex(new THREE.BufferAttribute(Uint16Array.from(I), 1)); geo[k] = g;
  }
  return { geo, tung: H.tung };
}

// ---------- Tô nước ----------
const WATER = /* glsl */`
uniform float uFoe; float vien=1.;
vec3 foamOf(vec3 N){ float w=smoothstep(-.7,.95,dot(N,uL)); vec3 c=uFoe>.5?mix(vec3(.17,.10,.36),vec3(1.06,.66,.84),w):mix(vec3(.05,.27,.38),vec3(.78,1.0,1.04),w); return c*(.72+.30*dome(N,.9)); }
// thin: chỗ nước mỏng thì sáng và trong, foam: bọt trắng
vec3 water(vec3 N,vec3 V,float thin,float foam){
  float nl=dot(N,uL),nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,4.),w=nl*.5+.5; vec3 deep,mid,lite;
  if(uFoe>.5){ deep=vec3(.006,.012,.066); mid=vec3(.035,.085,.30); lite=vec3(.46,.30,.86); } else { deep=vec3(.001,.022,.062); mid=vec3(.004,.165,.29); lite=vec3(.05,.64,.76); }
  vec3 b=mix(deep,mid,smoothstep(.12,.80,w+.35*thin)); b=mix(b,lite,smoothstep(.35,1.25,thin*.9+w*.45));
  vec3 c=b*(uKeyC*.30*(.30+.95*max(nl,0.))+dome(N,.6)*.75+.18); c+=lite*thin*thin*.16;
  c+=lite*pow(max(dot(-V,normalize(vec3(uL.x,.2,uL.z))),0.),3.)*thin*.5;
  c+=soi(reflect(-V,N),.12)*(.03+.55*fr); c+=uKeyC*pow(max(dot(N,normalize(uL+V)),0.),70.)*.95;
  #ifdef LONG
  c+=lite*thin*(.10+.30*fr); c=mix(c,uFoe>.5?vec3(1.5,.75,.85):vec3(1.9,1.12,.34),smoothstep(.10,.34,foam)*smoothstep(.74,.42,foam)*.62*vien); // viền vàng chạy giữa nước và bọt
  #endif
  return mix(c,foamOf(N),foam)*(1.-.35*uDark); }
const vec3 PINK=vec3(1.75,.30,.78);
`;
const HEAD = `precision highp float; uniform float uTime,uT,uQ,uFade,uSeed; uniform sampler2D tB; ${NOISE}${LIT}${WATER}`;
const uni = (A, o) => lit({ uT: { value: 0 }, uQ: { value: 0 }, uFade: { value: 1 }, uFoe: { value: 0 }, uSeed: { value: Math.random() * 9 }, tB: { value: A.tex.bot }, ...o });

// ----- Khối đặc: cá mập, cá voi, cá kiếm, sóng lớn, nước rẽ -----
const K = { sword: 0, shark: 1, whale: 2, song: 3, re: 4 };
const KHOI_V = NOISE + /* glsl */`uniform float uTime,uT,uQ,uSeed; uniform int uK; varying vec3 vW,vP; varying vec2 vT; varying vec4 vA; varying mat3 vM;
void main(){ vec3 p=position; vM=mat3(modelMatrix); vP=p; vT=uv; vA=vec4(1.,0.,1.,0.); // vA: cos sin của phần uốn quanh trục y rồi trục x, để xoay hướng mặt theo
  if(uK==0){ float k=smoothstep(.6,-1.4,p.z),f=p.z*2.2+uTime*24.+uSeed; p.x+=sin(f)*.20*k*k; float a=atan(cos(f)*2.2*.20*k*k); vA.xy=vec2(cos(a),sin(a)); }
  else if(uK==1){ float k=smoothstep(1.4,-2.8,p.z),f=p.z*1.1+uTime*13.+uSeed; p.x+=sin(f)*.42*k*k; float a=atan(cos(f)*1.1*.42*k*k); vA.xy=vec2(cos(a),sin(a)); }
  else if(uK==2){ float c=.045*uQ; p.y-=c*p.z*p.z; float a=atan(-2.*c*p.z); vA.zw=vec2(cos(a),sin(a)); float w=max(abs(p.x)-1.3,0.)*smoothstep(-1.6,-.7,p.z); p.y+=w*.42*sin(uT*7.); }
  else if(uK==3){ float up=clamp(uQ,0.,1.),h=clamp(p.y/1.15,0.,1.); p.z-=(1.-up)*1.3*h; p.y*=up*(1.+.10*sin(p.x*1.7+uTime*7.)*h); p.z+=.13*h*sin(p.x*2.3-uTime*9.+p.y*3.)+.05*h*sin(p.x*7.+uTime*17.); p.y+=.035*h*sin(p.x*5.-uTime*15.); }
  else { float up=clamp(uQ,0.,1.),h=clamp(p.y/.8,0.,1.); p.y*=up; p.x=mix(.42,p.x,.35+.65*up); p.xy+=vec2(.09,.08)*h*vec2(sin(p.z*5.+uTime*23.),sin(p.z*3.7+uTime*19.+1.)); }
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const KHOI_F = HEAD + /* glsl */`uniform sampler2D tC,tN; uniform int uK; uniform float uLow; varying vec3 vW,vP; varying vec2 vT; varying vec4 vA; varying mat3 vM;
void main(){ float far=distance(vW,cameraPosition); if(vW.y<uLow||h21(floor(gl_FragCoord.xy))>smoothstep(uK>2?1.6:1.,uK>2?4.6:3.4,far)) discard; // sát ống kính thì tan ra
  vec3 q=vec3(vP.z,vP.y,vP.x),b1=texture2D(tB,q.xy*(uK==2?.16:.34)+uSeed).rgb; float left=uFade*1.12-b1.b*.62-b1.r*.42; if(left<0.) discard;
  vec3 base=texture2D(tC,vT).rgb,n=texture2D(tN,vT).xyz*2.-1.; n=vec3(vA.x*n.x+vA.y*n.z,n.y,-vA.y*n.x+vA.x*n.z); n=vec3(n.x,vA.z*n.y-vA.w*n.z,vA.w*n.y+vA.z*n.z);
  vec3 V=normalize(cameraPosition-vW),N=normalize(vM*n),c; float nv=clamp(dot(N,V),0.,1.); vec3 jade=uFoe>.5?PINK*.55:vec3(.05,.95,1.);
  if(uK<3){ // thú nước: da thật bên trong, một lớp nước chảy bọc ngoài
    float g=clamp((base.g-base.r*1.5-.20)*3.4,0.,1.),au=smoothstep(.10,.30,base.r-base.b)*step(base.g*.4,base.r); if(uFoe>.5) base=mix(base,base.brg*vec3(.9,.55,1.),.55);
    c=shine(base,mix(.30,.26,au),au*.85,1.,N,V,1.,.40)*1.12; float fr=pow(1.-nv,2.6); vec2 fl=vec2(q.x*(uK==2?.20:.42)+uTime*(uK==2?.35:.9),atan(vP.x,vP.y)*.32+uSeed); vec3 b2=texture2D(tB,fl).rgb; float lace=smoothstep(.45,.95,b2.r)*smoothstep(-.35,.6,N.y);
    c=mix(c,foamOf(N)*1.1,lace*.40); c+=jade*fr*(.16+.75*b2.r+.25*b2.g); c+=(uFoe>.5?PINK:vec3(.10,1.3,1.35))*g*(.75+.35*sin(uTime*7.+vP.z*2.2));
  } else if(uK==3){ float h=clamp(vP.y/1.15,0.,1.),f0=smoothstep(.16,.42,base.r),rib=smoothstep(.16,.30,base.g-base.r)*(1.-f0); vec2 fl=vec2(vP.x*.23+.02*sin(uTime*3.),(vP.y*.75-vP.z*.35)-uTime*1.35); vec3 b2=texture2D(tB,fl).rgb,b3=texture2D(tB,vP.xz*.21+vec2(0.,uTime*.5)).rgb;
    float foam=clamp(f0*(.55+.7*b2.r+.3*b2.g)+smoothstep(.46,.74,b2.r)*.65*smoothstep(.15,.7,h)+smoothstep(.45,.8,b3.r)*.7*smoothstep(.1,-.4,n.z)+smoothstep(.10,.0,h)*b2.r*1.4,0.,1.); vec3 N2=normalize(N+vM*vec3(b2.b-.5,b3.b-.5,b2.g-.5)*.5);
    c=water(N2,V,smoothstep(.15,1.,h)*.85+rib*.25,foam); c*=mix(.62,1.,smoothstep(.03,.20,dot(base,vec3(.33)))); if(uFoe>.5) c+=PINK*(smoothstep(.10,.0,abs(h-.93))*.6+smoothstep(.14,.0,h)*.8); }
  else { float f0=smoothstep(.16,.42,base.r); vec3 b2=texture2D(tB,vec2(vP.z*.34+uTime*1.5,vP.y*.45+vP.x*.22)).rgb; float foam=clamp(f0*(.5+.8*b2.r)+smoothstep(.45,.75,b2.r)*.7,0.,1.); if(b2.b+.25*b2.r<.30+.42*smoothstep(.35,.95,vP.y)) discard; c=water(normalize(N+(b2.bgr-.5)*.5),V,.45+.5*smoothstep(.1,.7,vP.y),foam); }
  c=mix(uFoe>.5?vec3(1.8,.6,1.1):vec3(.55,1.5,1.45),c,smoothstep(0.,.10,left+step(1.,uFade)));
  gl_FragColor=vec4(c,1.); }`;

// ----- Tờ khung hình nước tung -----
const CARD = new THREE.PlaneGeometry(1, 1, 1, 4).translate(0, 0.5, 0);
const TUNG_V = /* glsl */`uniform vec2 uSize; uniform float uFlip,uPull,uSpin; varying vec2 vT; varying float vF; varying vec3 vX,vY,vZ;
void main(){ vT=uv; vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; float s=length(modelMatrix[0].xyz); vec4 m=viewMatrix*vec4(o,1.); vec2 p=vec2(position.x*uFlip*uSize.x,position.y*uSize.y-.35)*s; float cs=cos(uSpin),sn=sin(uSpin); p=vec2(cs*p.x-sn*p.y,sn*p.x+cs*p.y); m.xy+=p;
  vX=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vY=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vZ=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); { vec3 a=vX; vX=(a*cs+vY*sn)*uFlip; vY=vY*cs-a*sn; }
  vF=smoothstep(1.2,3.6,-m.z); gl_Position=projectionMatrix*m; float z=min(m.z+uPull*s*mix(1.35,.55,smoothstep(0.,.45,position.y)),-.2); vec4 q=projectionMatrix*vec4(m.xy,z,1.); gl_Position.z=q.z/q.w*gl_Position.w; }`; // kéo độ sâu về phía máy quay để phần trước của vành nước không chìm dưới sân
const TUNG_F = HEAD + /* glsl */`uniform sampler2D tT; uniform vec4 uCell; uniform float uN; varying vec2 vT; varying float vF; varying vec3 vX,vY,vZ;
vec4 at(float i){ vec2 g=vec2(mod(i,8.),floor(i/8.)); vec2 p=vec2(vT.x,1.-vT.y); return texture2D(tT,vec2((g.x+p.x)*uCell.x,uCell.z+(g.y+p.y)*uCell.y)); }
void main(){ float f=clamp(uQ,0.,.9999)*(uN-1.),i=floor(f),k=f-i; vec4 A=at(i),B=at(i+1.); float a=mix(A.a,B.a,k); a=smoothstep(.22,.60,a)*vF*smoothstep(0.,.07,min(vT.x,1.-vT.x))*smoothstep(0.,.05,1.-vT.y); if(a<.01) discard; vec3 d=(A.rgb*A.a*(1.-k)+B.rgb*B.a*k)/max(A.a*(1.-k)+B.a*k,.001);
  vec2 n=(d.xy*2.-1.)*1.08; vec3 N=normalize(vX*n.x+vY*n.y+vZ*sqrt(max(1.-dot(n,n),.05))),V=vZ; float b=d.z,foam=smoothstep(.58,1.02,b+.16*(texture2D(tB,vT*1.7+uSeed).r-.3))*.92; vien=.18; vec3 c=water(N,V,smoothstep(.05,.70,b)*.85+.15,foam);
  a*=uFade; gl_FragColor=vec4(c*a,a); }`;

// ----- Dải nước: nhát chém, đai nước -----
const DAI_V = /* glsl */`varying vec2 vT; varying vec3 vW; varying float vF; void main(){ vT=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vF=smoothstep(1.6,4.8,distance(w.xyz,cameraPosition)); gl_Position=projectionMatrix*viewMatrix*w; }`;
const DAI_F = HEAD + /* glsl */`uniform sampler2D tV; uniform float uFly,uRep,uWall; varying vec2 vT; varying vec3 vW; varying float vF;
void main(){ float u=vT.x,v=vT.y,head=mix(uQ*1.15,2.,uFly),age=head-u; if(age<0.) discard; float flow=mix(uQ*.35,uTime*1.1,uFly),w=1.; // w: bề rộng dải, thon về hai đầu
  if(uWall<.5) w=mix(pow(smoothstep(0.,.40,age),.75),1.,uFly)*pow(smoothstep(0.,.30,u),.8)*pow(smoothstep(1.,.70,u),.8); v=.90+(v-.90)/max(w,.02); if(v<.01||v>.995) discard;
  vec2 q=vec2(u*uRep-flow+uSeed,1.-v),dx=dFdx(q),dy=dFdy(q); vec4 A=textureGrad(tV,q,dx,dy); vec3 m=texture2D(tB,vec2(u*uRep*1.7-flow*1.6,v*.55)+uSeed).rgb;
  float eat=(1.-uFade)*1.2,a=A.a*smoothstep(eat-.20,eat+.12,.28+.62*v+.45*(m.g-.45))*smoothstep(1.2,.75,eat); if(a<.02) discard;
  vec3 V=normalize(cameraPosition-vW),n=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(n,V)<0.) n=-n; vec2 b=A.xy*2.-1.; b.x=-b.x; vec3 px=dFdx(vW),py=dFdy(vW),a1=cross(n,px),e1=cross(py,n),T=e1*dFdx(vT.x)+a1*dFdy(vT.x),Bn=e1*dFdx(vT.y)+a1*dFdy(vT.y); vec3 N=normalize(n*.9+(T*b.x/max(length(T),1e-5)+Bn*b.y/max(length(Bn),1e-5))*.95);
  float foam=smoothstep(.55,1.,A.b+.25*(m.r-.35)*(1.-v))*.92; vec3 c=water(N,V,.18+.70*v*v,foam)*1.05+(uFoe>.5?vec3(.03,.03,.10):vec3(.0,.05,.075))*(1.-foam); vec3 hot=uFoe>.5?vec3(2.2,.42,1.05):vec3(.10,1.25,1.45); float rim=exp(-abs(v-.90)*16.)*(1.-uWall*.7); float top=max(max(c.r,c.g),c.b); c*=(1.-exp(-top*1.5))*.86/max(top,.01); c=mix(c,c*c*1.15,.55*(1.-foam)); c+=hot*rim*.22; a*=vF; gl_FragColor=vec4(c*a,a); }`;

// ----- Nước trên mặt sân -----
const QUAD = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), LANE = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5);
const SAN_V = `uniform vec2 uR; varying vec2 vP; varying vec3 vW; void main(){ vP=position.xz*uR; vec4 w=modelMatrix*vec4(vP.x,position.y,vP.y,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const SAN_F = HEAD + /* glsl */`uniform vec2 uR; uniform int uK; varying vec2 vP; varying vec3 vW;
void main(){ float r=length(vP),a=atan(vP.y,vP.x),R=uR.x*.90,al=0.; vec3 V=normalize(cameraPosition-vW),N=vec3(0.,1.,0.),c=vec3(0.);
  if(uK==0){ // xoáy nước: sóng xoắn vào tâm, giữa sâu hoắm
    float p=r/R,l=log(p+.16),s=a*5.+l*8.-uTime*9.; vec2 q=vec2(a/6.2832*3.+l*1.25-uTime*.85,l*.9+uTime*.35); vec3 b=texture2D(tB,q).rgb,b2=texture2D(tB,q*1.9+.4).rgb; float arm=.5+.5*sin(s+1.6*(b.b-.5)),dh=cos(s); vec2 rd=vP/max(r,.01),ta=vec2(-rd.y,rd.x);
    N=normalize(vec3(0.,1.,0.)+vec3(ta.x,0.,ta.y)*dh*-.55+vec3(rd.x,0.,rd.y)*(-.35-.5*dh*.6)+(b.bgr-.5)*.7); float foam=clamp(smoothstep(.62,1.,arm)*(.35+1.1*b.r)+smoothstep(.48,.8,b2.r)*.5*smoothstep(.2,.7,p)+smoothstep(.80,.97,p+.10*(b.b-.5))*(.5+.8*b.r),0.,1.)*smoothstep(.10,.42,p);
    c=water(N,V,smoothstep(.15,1.,p)*.5+.25*arm,foam); c*=smoothstep(-.05,.55,p)*.85+.15; al=smoothstep(R,R*.93,r+.35*(b.b-.5))*smoothstep(0.,.22,uT); }
  else if(uK==1){ // cá voi sắp trồi: vũng nước sẫm dần, bóng cá lớn lên, lưới bong bóng khép lại
    float k=clamp(uQ,0.,1.); vec2 w=vP/(R*(.30+.62*k)); float hw=.34*smoothstep(-1.05,.15,w.y)*sqrt(max(1.-w.y*w.y,0.))+.035*step(abs(w.y+.4),.6),ax=abs(w.x); float d=max(ax-hw,abs(w.y)-1.); d=min(d,max(abs(w.y-.22+(ax-.25)*.75)-.085*(1.1-ax),ax-.92)); d=min(d,max(abs(w.y+1.0+ax*.30)-.13*(1.-ax*1.7),ax-.55)); 
    #ifdef LONG
    d=9.; // Long Vương: bóng rồng cuộn do rong.js vẽ
    #endif
    float sil=smoothstep(.07,-.05,d);
    vec3 b=texture2D(tB,vP*.16+vec2(uTime*.10,uTime*.07)).rgb,b2=texture2D(tB,vP*.27-vec2(uTime*.13,0.)).rgb; float wob=sin(r*4.-uTime*13.)*k; N=normalize(vec3((b.b-.5)*1.2+(b2.g-.5)*.4+vP.x/max(r,.1)*wob*.35,1.,(b2.b-.5)*1.2+vP.y/max(r,.1)*wob*.35)); c=water(N,V,.25+.35*b.b,smoothstep(.55,.85,b.r)*.30); c*=mix(1.,.12+.25*(1.-k),sil); c+=(uFoe>.5?PINK*.5:vec3(.05,.75,.75))*smoothstep(.09,.0,abs(d))*k*k*.55;
    float net=0.; for(int j=0;j<2;j++){ float n=j==0?26.:19.,rr=R*(1.0-.40*k-.13*float(j)),g=a*n/6.2832+uTime*(j==0?3.:-2.4),id=floor(g),sz=(.10+.13*h21(vec2(mod(id,n),float(j))))*(.7+.6*k); vec2 o=vec2((fract(g)-.5)*6.2832/n*rr,r-rr-.12*sin(id*2.3+uTime*9.)); float l=length(o)/sz; net=max(net,smoothstep(1.,.86,l)*(.22+.78*smoothstep(.55,.95,l))+smoothstep(.30,.10,length(o/sz-vec2(-.35,.35)))); } net=clamp(net,0.,1.); c=mix(c,foamOf(vec3(0.,1.,0.))*1.25,net*.9);
    al=max(smoothstep(R,R*.86,r+.5*(b.b-.5))*(.70+.25*k),net); }
  else if(uK==2){ // nước còn đọng sau cú đập: vành bọt chạy ra, ren bọt rút dần, mặt sân ướt
    vec3 b=texture2D(tB,vP*.19+uSeed).rgb,b2=texture2D(tB,vP*.41+uSeed*1.7).rgb; float g=1.-pow(1.-uQ,2.6),e=R*(.42+.58*g),p=r+.75*(b.b-.5); float wet=smoothstep(e,e-.5,p),edge=smoothstep(.55,.0,abs(p-e+.28))*(1.-uQ),cut_=.10+.95*uQ; float foam=clamp(smoothstep(cut_,cut_+.22,b.r+.45*b2.r*(1.-uQ)+.25*edge)*wet+edge*(.35+b2.r),0.,1.);
    N=normalize(vec3((b.b-.5)*1.1,1.,(b2.b-.5)*1.1)); c=water(N,V,.30,foam); al=max(foam,wet*.58*(1.-uQ*uQ)); }
  else { // vệt nước dài sau lưng cá mập và con sóng. vP.x ngang, vP.y dọc theo đường chạy
    float x=vP.x/uR.x*2.,y=vP.y; vec3 b=texture2D(tB,vP*.22+uSeed).rgb,b2=texture2D(tB,vP*vec2(.5,.33)+uSeed).rgb; float end=smoothstep(0.,1.2,y)*smoothstep(uT,uT-1.4,y+.8*(b.b-.5)),w=smoothstep(1.,.72,abs(x)+.35*(b.b-.5))*end,cut_=.12+.9*uQ,edge=smoothstep(.55,.85,abs(x))*w*(1.-uQ); float foam=clamp(smoothstep(cut_,cut_+.24,b.r+.4*b2.r+.35*edge)*w,0.,1.); N=normalize(vec3((b.b-.5)*1.1,1.,(b2.b-.5)*1.1)); c=water(N,V,.30,foam); al=max(foam,w*.55*(1.-uQ*uQ)); }
  if(uFoe>.5&&uK<2){ float rim=smoothstep(.13,.05,abs(r-R+.1)),beat=.75+.25*sin(uTime*14.); c=mix(c,PINK*beat,rim*.95); al=max(al,rim); }
  if(length(vW.xz)>30.2) discard; al*=uFade; gl_FragColor=vec4(c*al,al); }`;

// ----- Vòi bạch tuộc: đường cong giống hệt bản cũ trong beasts.js nên vùng quấn không đổi, da và giác hút là ảnh nướng -----
const ARMS = (() => { const nu = 12, nv = 40, p = [], t = [], idx = []; for (let i = 0; i < 8; i++) { const o = p.length / 3; for (let j = 0; j <= nv; j++) for (let k = 0; k <= nu; k++) { p.push(k / nu, j / nv, i); t.push(k / nu, j / nv); } for (let j = 0; j < nv; j++) for (let k = 0; k < nu; k++) { const q = o + j * (nu + 1) + k; idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(idx); return g; })();
const VOI_V = NOISE + /* glsl */`uniform float uTime,uT,uQ,uR,uSeed,uFoe; varying vec3 vW,vN,vU,vS,vP; varying vec2 vT;
float lean(float s,float i){ float g=clamp(uQ-1.,0.,1.); return mix(-.55+1.35*s+2.3*s*s*s*s+.55*sin(s*4.6-uT*9.+i*2.4)*s,-.15+2.05*smoothstep(.0,.42,s)+.9*s*s*s*s,g); }
void main(){ vT=uv; float s=position.y,i=position.z,sd=h21(vec2(i+.5,floor(uSeed*50.))),up=clamp(uQ,0.,1.),L=uR*(1.42+.34*sd)*up,a=i*.7854+.35*sd+uT*2.6,ds=s/12.; vec2 q=vec2(0.);
  for(int k=0;k<12;k++){ float th=lean((float(k)+.5)*ds,i); q+=vec2(sin(th),cos(th))*L*ds; }
  float th=lean(s,i),r=uR*(uFoe>.5?.140:.235)*(1.-.90*s)*(.75+.25*up),b=(position.x-.25)*6.2832; vec3 in3=vec3(-cos(a),0.,-sin(a)),si=vec3(-sin(a),0.,cos(a)),nm=in3*cos(th)-vec3(0.,sin(th),0.),al=in3*sin(th)+vec3(0.,cos(th),0.);
  vec3 n=nm*sin(b)+si*cos(b)*1.; vec3 p=-in3*uR*.84+in3*q.x+vec3(0.,q.y-.25,0.)+si*s*s*L*.30+(nm*sin(b)*.86+si*cos(b)*1.12)*r; vP=vec3(s*L,i,r); mat3 M=mat3(modelMatrix); vN=M*n; vU=M*(nm*cos(b)-si*sin(b)); vS=M*al;
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const VOI_F = HEAD + /* glsl */`uniform sampler2D tO; varying vec3 vW,vN,vU,vS,vP; varying vec2 vT;
void main(){ if(vW.y<-.6||h21(floor(gl_FragCoord.xy))>smoothstep(2.6,4.8,distance(vW,cameraPosition))) discard; vec2 q=vec2(vT.x,vT.y*11.),k=vec2(vP.x*.42+vP.y*.31,vT.x*.9); vec3 o=texture2D(tO,q).rgb,m=texture2D(tB,k).rgb,m2=texture2D(tB,k*2.7).rgb; float left=uFade*1.1-m.b*.8; if(left<0.) discard;
  vec2 b=o.xy*2.-1.; vec3 V=normalize(cameraPosition-vW),N=normalize(normalize(vN)*sqrt(max(1.-dot(b,b),.08))+normalize(vU)*b.x+normalize(vS)*b.y); float in1=smoothstep(.255,.215,abs(vT.x-.5)),tip=vT.y;
  vec3 back=mix(vec3(.030,.018,.085),vec3(.10,.05,.24),smoothstep(.35,.7,m.b)); back=mix(back,vec3(.02,.30,.40),smoothstep(.45,.80,m2.r)*.8); back=mix(back,vec3(.42,.12,.22),smoothstep(.5,1.,tip)*.45); vec3 belly=mix(vec3(.10,.045,.12),vec3(.86,.62,.50),smoothstep(.15,.62,o.z)); vec3 base=mix(back,belly,in1); if(uFoe>.5) base=mix(base,base*vec3(1.5,.6,1.1),.5);
  vec3 c=shine(base,.30,0.,mix(.55,1.,o.z*.6+.4),N,V,1.,.40)*1.15; float fr=pow(1.-clamp(dot(N,V),0.,1.),2.8),drip=texture2D(tB,vec2(vT.x*1.5,vP.x*.30+uTime*.55)).r; vec3 jade=uFoe>.5?PINK*.55:vec3(.05,.85,.95); c+=jade*fr*(.10+.45*drip); c=mix(c,foamOf(N),smoothstep(.55,.95,drip)*.30+smoothstep(.8,.1,vW.y)*.5*smoothstep(.3,.7,m.r));
  c=mix(jade*1.5,c,smoothstep(0.,.10,left+step(1.,uFade))); gl_FragColor=vec4(c,1.); }`;

// ---------- Bộ hiệu ứng ----------
// A: { geo, tung, tex }, T: đồ nghề của effects.js
// Bức tường sóng trong đoạn phim: nước thật, gân bọt kéo dọc thân sóng, ánh trăng lọt qua chỗ mỏng ở ngọn
const SONG_F = HEAD + /* glsl */`varying vec2 vT; varying vec3 vW,vN; varying float vZ;
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; float v=vT.y,tip=5./9.,up=v*1.0-uTime*.16,d=distance(vW,cameraPosition),near=smoothstep(60.,10.,d); vec2 w=vec2(.03*sin(v*14.+vZ*.2+uTime),0.);
  vec3 a=texture2D(tB,vec2(vZ*.030,up*1.3)+w).rgb,b=texture2D(tB,vec2(vZ*.085,up*2.1)+w*2.+.37).rgb,e=texture2D(tB,vec2(vZ*.26,up*9.)).rgb; N=normalize(N+vec3(b.b-.5,(a.b-.5)*.8,b.g-.5)*.85+vec3(e.b-.5,e.g-.5,e.r-.5)*.45*near);
  float hi=smoothstep(.10,tip,v)*smoothstep(1.02,tip,v),thin=pow(hi,1.6)*(.55+.5*a.r),web=smoothstep(.50,.86,b.r*.75+e.r*.35*near+.18*hi),str=smoothstep(.50,.80,a.r)*(.35+.65*hi);
  float edge=abs(v-tip+.012)-.050*a.g-.030*b.r,foam=max(smoothstep(.045,.0,edge)*(.55+.6*e.r),max(web*.62*(.25+.75*hi),str*.42)); float foot=smoothstep(.0,1.6,2.6*texture2D(tB,vec2(vZ*.055,uTime*.16)).r+.7-vW.y); foam=max(foam,foot*(.45+.7*texture2D(tB,vec2(vZ*.16,vW.y*.22-uTime*.5)).r)); foam=clamp(foam,0.,1.);
  vec3 c=water(N,V,clamp(thin+.18*e.g*near,0.,1.),foam); c+=vec3(.02,.36,.40)*thin*thin*.9; float fr=pow(1.-clamp(dot(N,V),0.,1.),3.); c+=vec3(.95,.55,.20)*fr*.05*(1.-foam)*smoothstep(8.,18.,vW.y); c*=mix(.55,1.,smoothstep(-1.,11.,vW.y))*1.5; c*=mix(vec3(.62,1.02,1.10),vec3(.95,1.,1.),foam*.8); gl_FragColor=vec4(c,1.); }`;

// X: trang phục thay thú (khoi), vòi (grip), màu đèn (LAM, HONG) và thêm defs cho shader; không có thì là Thủy Tinh thường
export function createNuoc(A, T, X = {}) {
  const { temp, set, emit, ring, flash, lay, shards, streak, KIND } = T, { GOLD, MIST, DROP } = KIND;
  const mesh = (geo, vert, frag, o, u, order) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...o, defines: { ...X.defs }, uniforms: uni(A, u), vertexShader: vert, fragmentShader: frag })); m.frustumCulled = false; m.renderOrder = order; return m; };
  const khoi = (k, foe, o = {}) => { const r = X.khoi?.(k, foe, o); if (r) return r; const m = mesh(A.geo[k], KHOI_V, KHOI_F, { side: k === 're' ? THREE.DoubleSide : THREE.FrontSide }, { tC: { value: A.tex.khoi }, tN: { value: A.tex.huong }, uK: { value: K[k] }, uLow: { value: o.low ?? -0.6 } }, 0); set(m, 'uFoe', foe ? 1 : 0); return m; };
  // Nước tung: tên tờ, chỗ, cỡ (1 là cỡ dựng), tốc độ
  const tung = (k, foe, p, s, { rate = 1, delay = 0, flip = Math.random() < 0.5 ? -1 : 1, spin = 0, fade = 1, y = 0 } = {}) => { const c = A.tung[k], m = mesh(CARD, TUNG_V, TUNG_F, PRE, { tT: { value: A.tex.tung }, uCell: { value: new THREE.Vector4(c.u, c.v, c.y, 0) }, uN: { value: c.n }, uSize: { value: new THREE.Vector2(c.wide, c.tall) }, uFlip: { value: flip }, uPull: { value: c.wide * 0.42 }, uSpin: { value: spin } }, 5); set(m, 'uFoe', foe ? 1 : 0); m.position.set(p.x, (p.y ?? 0) + y, p.z); m.scale.setScalar(s); return temp(m, c.T / rate, (_, q) => { set(m, 'uQ', q); set(m, 'uFade', fade * (1 - ease((q - 0.8) / 0.2))); }, { delay }); };
  const san = (k, foe, w, h = w) => { const m = mesh(k === 3 ? LANE : QUAD, SAN_V, SAN_F, PRE, { uK: { value: k }, uR: { value: new THREE.Vector2(w, h) } }, 2); set(m, 'uFoe', foe ? 1 : 0); return m; };
  const wet = (foe, p, r, life = 2.4) => { if ((p.y ?? 0) > 0.6) return; const m = san(2, foe, r * 1.12); m.position.set(p.x, 0.055, p.z); m.rotation.y = Math.random() * 6; temp(m, life, (_, q) => { set(m, 'uQ', q); set(m, 'uFade', 1 - ease((q - 0.7) / 0.3)); }); };
  const lane = (foe, p, dx, dz, len, w, life, run) => { const m = san(3, foe, w, len); m.position.set(p.x, 0.05, p.z); m.rotation.y = Math.atan2(dx, dz); temp(m, life, (_, q) => { const k = clamp((q * life) / run); set(m, 'uT', k * len); set(m, 'uQ', q); set(m, 'uFade', 1 - ease((q - 0.65) / 0.35)); }); };
  const dai = (geo, foe, { fly = false, rep = 1, wall = 0 } = {}) => { const m = mesh(geo, DAI_V, DAI_F, PRE, { tV: { value: A.tex.vai }, uFly: { value: fly ? 1 : 0 }, uRep: { value: rep }, uWall: { value: wall } }, 6); set(m, 'uFoe', foe ? 1 : 0); return m; };
  const REP = { arc: 0.55, wide: 0.65, ring: 1 };
  // Một nhát chém nước: một lưỡi chính, một lớp mỏng chạy sau
  function chem(foe, p, yaw, { r = 3, tilt = 0, flip = 1, geo = 'arc', life = 0.46, sweep = 0.30, pitch = 0, y = 1.35, follow, delay = 0, grow = 0.14, echo = true } = {}) {
    const g = new THREE.Group(), L = []; for (let i = 0; i < (echo ? 2 : 1); i++) { const o = dai(CUT_GEO[geo], foe, { rep: REP[geo] * (i ? 1.4 : 1) }), q = r * (1 - i * 0.20); lay(o, yaw, tilt + i * 0.16 * flip, q, pitch); o.scale.set(flip * q, q, q); g.add(o); L.push(o); }
    temp(g, life, (_, k) => { const f = follow?.() ?? p; g.position.set(f.x, (f.y ?? 0) + y, f.z); g.rotation.y = yaw; g.scale.setScalar(1 + grow * k); L.forEach((o, i) => { set(o, 'uQ', 1 - (1 - clamp((k - i * 0.06) / sweep)) ** 2.2); set(o, 'uFade', (1 - ease((k - sweep - 0.04) / (0.96 - sweep))) * (i ? 0.7 : 1)); }); }, { delay }); return g;
  }
  const giot = (n, at, v, pow = 1, o = {}) => emit(n, DROP, { at, box: 0.25 * pow, v, speed: [1, 6 * pow], life: [0.3, 0.75], size: [0.07, 0.20 + 0.06 * pow], g: 15, ...o }), mist = (n, at, o = {}) => emit(n, MIST, { at, box: 0.5, v: [0, 1.4, 0], speed: [0.5, 2.5], up: true, life: [0.4, 0.95], size: [0.5, 1.3], g: 0.5, ...o });
  const F = KITS.thuy.f, seeded = (o, q) => { set(o, 'uSeed', Math.abs(q.x * 7.3 + q.z * 3.1) % 9); return o; }; // cùng chỗ thì cùng hình, nên vòi lúc quấy và lúc siết là một
  const grip = (q, foe) => { const m = mesh(ARMS, VOI_V, VOI_F, { side: THREE.FrontSide }, { tO: { value: A.tex.voi }, uR: { value: q.r * 1.02 } }, 0); set(m, 'uFoe', foe ? 1 : 0); return seeded(m, q); };
  const WALL = new THREE.CylinderGeometry(1, 0.86, 1, 56, 5, true).translate(0, 0.5, 0);

  const { LAM = [0.55, 1.5, 1.75], HONG = [2.3, 0.75, 1.3] } = X, sang = (foe, k) => (foe ? HONG : LAM).map((c) => c * k);
  // Nước đổ ầm xuống: hắt sáng, dội không khí, sóng chạy trên hoa văn sân
  const do_ = (p, k, foe) => { den(p.x, (p.y ?? 0) + 1.4, p.z, 7 + 4 * k, sang(foe, 0.6 * k), 0.45); song(p.x, (p.y ?? 0) + 0.8, p.z, 2.4 + 2.4 * k, 0.5 + 0.4 * k, 0.45); toi(0.14 + 0.13 * k, 0.6); if ((p.y ?? 0) < 0.4) van(p.x, p.z, 6 + 5 * k, sang(foe, 0.7), 1); };
  // Mưa rơi lại sau cột nước, lác đác mấy giây
  const mua = (p, r, h, L, foe) => { let no = 0, t0 = 0; temp(new THREE.Group(), L, (_, k) => { const t = k * L; no += (t - t0) * 46 * (1 - k) * (OPT.calm ? 0.4 : 1); t0 = t; while (no > 1) { no--; const a = Math.random() * 6.3, q = r * Math.sqrt(Math.random()); emit(1, DROP, { at: [p.x + S(a) * q, h * (0.6 + 0.4 * Math.random()), p.z + C(a) * q], box: 0.1, v: [0, -7, 0], speed: [0, 0.6], life: [0.4, 0.7], size: [0.07, 0.17], g: 16 }); } }); };

  // Cá mập đội Thủy Tinh lao đi, hai tấm nước rẽ hai bên mũi; hết đà thì chúi xuống
  const ride = (now, foe, [dx, dz]) => {
    const f0 = now(), g = new THREE.Group(), sh = khoi('shark', foe), W = [1, -1].map((s) => { const w = khoi('re', foe); w.scale.set(s * 1.12, 1.15, 1.12); w.position.set(0, -0.06, -0.95); g.add(w); return w; }), at = V(f0.x, f0.y, f0.z), v = KITS.thuy.c.dist / (KITS.thuy.c.time / TICK), life = 0.95; let was = 0, off = -1, dive = false; sh.scale.setScalar(1.15); sh.position.z = -1.05; g.add(sh); g.rotation.y = Math.atan2(dx, dz);
    temp(g, life, (_, k) => { const f = now(), t = k * life, d = t - was; was = t; if (off < 0 && t > 0.05 && f.act?.key !== 'c') off = t; const u = off < 0 ? 0 : t - off, lag = T.lag();
      if (off < 0) at.set(f.x - dx * v * lag, f.y, f.z - dz * v * lag); else { at.x += dx * v * Math.exp(-u * 5.5) * d; at.z += dz * v * Math.exp(-u * 5.5) * d; }
      const up = ease(t / 0.1); g.position.set(at.x, at.y + 0.06, at.z); sh.position.y = -1.5 * (1 - up) - 5.5 * u * u; sh.rotation.x = -0.5 * (1 - up) + Math.min(0.75, u * 2.4); W.forEach((w) => { set(w, 'uQ', ease(t / 0.12) * (1 - ease(u / 0.34))); set(w, 'uFade', 1 - ease((u - 0.12) / 0.26)); });
      if (u > 0.10 && !dive) { dive = true; const q = { x: at.x + dx * 1.6, y: at.y, z: at.z + dz * 1.6 }; do_(q, 1.1, foe); mua(q, 2.4, 4, 0.9, foe); tung('vanh', foe, q, 0.95, { rate: 1.2 }); tung('cot', foe, q, foe ? 0.6 : 0.95, { delay: 0.04, rate: 1.2 }); wet(foe, at, 2.6, 2); }
      if (d > 0 && u < 0.3) { den(at.x, at.y + 1, at.z, 7, sang(foe, 0.45), 0.1); giot(4, [at.x + dx * 0.8, at.y + 0.5, at.z + dz * 0.8], [dx * 6, 3, dz * 6], 1.1, { box: 0.9 }); if (Math.random() < 0.7) mist(2, [at.x - dx, at.y + 0.2, at.z - dz], { box: 0.8, v: [-dx * 2, 1.5, -dz * 2] }); } });
  };

  const shot = {
    // Cá kiếm xé nước lao đi, sau đuôi kéo một dải nước; trúng hay hết tầm thì vỡ thành nước
    blade: (s, foe) => { const g = new THREE.Group(), TT = [-0.6, 0.55, 1.2][s.n ?? 0], big = s.n === 2 ? 1.3 : 1, fish = khoi('sword', foe), b = dai(CUT_GEO.fly, foe, { fly: true, rep: 0.5 }), q = 1.55 * big, born = U.uTime.value, v = V(s.vx, s.vy, s.vz); b.scale.setScalar(q); lay(b, Math.atan2(s.vx, s.vz), TT, q); b.position.z = -0.9 * big; set(b, 'uFade', 0.9); g.add(b, fish);
      const side = [-1, 1, 0][s.n ?? 0]; fish.rotation.order = 'YXZ';
      const spin = () => { const t = U.uTime.value - born, k = ease(t / 0.09), w = Math.exp(-t * 4.5); fish.scale.setScalar(1.5 * big * (0.25 + 0.75 * k)); fish.position.set((side || 0.9) * 1.9 * w * C(t * 6), (side ? 0.5 : 2.4) * w, 0.4 - 1.6 * (1 - k)); fish.rotation.set((side ? 0.1 : 0.55) * w, -(side || 0.6) * 0.95 * w, side * -0.5); };
      const bye = () => { const p = g.position.clone(), a = V().copy(v).normalize(); temp(g, 0.24, (o, k) => { o.position.copy(p).addScaledVector(v, 0.13 * (1 - (1 - k) ** 2)); set(fish, 'uFade', 1 - k); set(b, 'uFade', 0.9 * (1 - k)); }); const h = { x: p.x + a.x * 0.6, y: Math.max(0, p.y - 0.9), z: p.z + a.z * 0.6 }; tung('vanh', foe, h, 0.34 * big, { rate: 1.9 }); if (h.y < 0.4) wet(foe, h, 1.5 * big, 1.6); giot(14, [p.x, Math.max(p.y, 0.1), p.z], [s.vx * 0.25, 2, s.vz * 0.25], 0.9); };
      return { g, spin, bye, trail: () => { const p = [g.position.x, g.position.y, g.position.z]; giot(2, p, [s.vx * 0.4, 0.5, s.vz * 0.4], 0.7, { box: 0.5, life: [0.2, 0.45], g: 8 }); if (Math.random() < 0.5) mist(1, p, { box: 0.3, v: [s.vx * 0.15, 0.3, s.vz * 0.15], size: [0.3, 0.8] }); } }; },
    // Dâng Nước: con sóng nặn sẵn, ngọn cuộn về trước, ba cá kiếm vọt qua ngọn
    wave: (s, foe) => { const g = new THREE.Group(), w = khoi('song', foe, { low: -0.05 }), born = U.uTime.value, dx = s.vx / F.speed, dz = s.vz / F.speed, pod = [-3.7, 0.7, 4.3].map((x, i) => { const o = khoi('sword', foe, { low: 0.02, pod: i }); o.position.x = x; o.scale.setScalar(1.25); o.rotation.order = 'YXZ'; g.add(o); return o; }); w.position.z = -0.35; g.add(w); lane(foe, { x: s.x, z: s.z }, dx, dz, F.range + 1, F.half * 2.1, 2.7, F.range / F.speed);
      let next = 0; const spin = () => { const t = U.uTime.value - born; if (t > next) { next = t + 0.11; const a = g.rotation.y, u = (Math.random() - 0.5) * F.half * 1.7; tung('vanh', foe, { x: g.position.x + C(a) * u - S(a) * 1.4, z: g.position.z - S(a) * u - C(a) * 1.4 }, foe ? 0.5 : 0.85, { rate: 1.5 }); den(g.position.x, 1.2, g.position.z, 9, sang(foe, 0.6), 0.2); } set(w, 'uQ', ease(t / 0.16)); pod.forEach((o, i) => { if (o.userData.way) return; const h = U.uTime.value * 6.5 + i * 2.1; o.position.y = 0.35 + 0.95 * S(h); o.position.z = -0.7 + 0.4 * S(h * 0.7); o.rotation.set(-0.75 * C(h), 0.3 * S(h * 0.5 + i), 0); }); };
      const bye = () => { const p = g.position.clone(); temp(g, 0.34, (_, k) => { g.position.set(p.x + dx * 1.6 * k, 0, p.z + dz * 1.6 * k); set(w, 'uQ', 1 - 0.75 * k * k); [w, ...pod].forEach((o) => set(o, 'uFade', 1 - ease(k))); }); for (let i = -1; i <= 1; i++) tung('vanh', foe, { x: p.x + dz * i * 3.7, z: p.z - dx * i * 3.7 }, 0.62, { rate: 1.3, delay: 0.03 * (i + 1) }); };
      return { g, spin, bye, trail: () => { const a = g.rotation.y, at = (u, y) => [g.position.x + C(a) * u + S(a) * 0.7, y, g.position.z - S(a) * u + C(a) * 0.7]; for (let i = 0; i < 3; i++) { const u = (Math.random() - 0.5) * F.half * 2; giot(3, at(u, 1.05), [S(a) * 13, 3.2, C(a) * 13], 0.8, { box: 0.4, life: [0.25, 0.6] }); } mist(1, at((Math.random() - 0.5) * F.half * 2, 0.8), { box: 0.5, v: [S(a) * 14, 1.8, C(a) * 14] }); if (Math.random() < 0.3) emit(1, GOLD, { at: at((Math.random() - 0.5) * F.half * 2, 1), box: 0.4, v: [S(a) * 9, 2.5, C(a) * 9], speed: [0, 2], life: [0.4, 0.9], size: [0.06, 0.15], g: 9 }); } }; },
  };

  const zone = {
    // Vòi Bạch Tuộc: xoáy nước trên sân, đai nước cuộn quanh, tám vòi
    whirl: (q, foe) => { const g = new THREE.Group(), d = san(0, foe, q.r * 1.12), arms = X.grip?.(q, foe) ?? grip(q, foe), B = [[1.0, 0.62, 1], [0.70, 0.46, 1.25]].map(([r, h, w]) => { const b = dai(WALL, foe, { fly: true, rep: 1, wall: 1 }); b.userData = { r, h, w }; g.add(b); return b; }), end = q.life / TICK; d.position.y = 0.05; g.add(d, arms); const cao = foe ? 1.25 : 2.6; do_(q, 0.7, foe);
      return { g, up: (t) => { const k = ease(t / 0.3), out = 1 - ease((t - end + 0.12) / 0.12); set(d, 'uFade', out); set(d, 'uT', t); set(arms, 'uT', t); set(arms, 'uQ', ease(t / 0.3) + ease((t - end + 0.13) / 0.13)); if (!X.grip) arms.scale.y = cao * (0.25 + 0.75 * ease(t / 0.4)); if (t > end - 0.14 && t < end) im(0.75); for (const b of B) { const { r, h, w } = b.userData; b.scale.set(q.r * r * (1.08 - 0.08 * k), q.r * 0.33 * h * k * (1 + 0.12 * S(t * 9 * w)) + 0.01, q.r * r * (1.08 - 0.08 * k)); b.rotation.y = -t * 5.5 * w; b.position.y = 0.02; set(b, 'uFade', out * 0.95); } },
        trail: () => { const a = Math.random() * 6.3, r = q.r * (0.7 + 0.3 * Math.random()); giot(3, [q.x + C(a) * r, q.y + 0.5, q.z + S(a) * r], [-S(a) * 8, 3.4, C(a) * 8], 0.7, { life: [0.3, 0.6] }); if (Math.random() < 0.4) mist(1, [q.x + C(a) * r, q.y + 0.3, q.z + S(a) * r], { v: [-S(a) * 4, 1.2, C(a) * 4] }); } }; },
    // Cá voi húc từ dưới mặt trống lên, cõng người trúng đòn bay vòng qua đỉnh rồi đâm đầu xuống. Đường bay theo leap() của phần luật, y như bản cũ
    whale: (q, foe) => {
      const view = T.view(), g = new THREE.Group(), d = san(1, foe, q.r * 1.12), w = khoi('whale', foe), side = V(q.sx, 0, q.sz), Fw = V(-q.sz, 0, q.sx), Z = V(), Y = V(), X = V(), M = new THREE.Matrix4(), air = KITS.thuy.v.air / TICK, to = foe ? 1.25 : 1.6; w.scale.setScalar(to); if (Fw.x * S(view) + Fw.z * C(view) > 0) Fw.negate(); d.position.y = 0.05; d.rotation.y = view + 0.5; w.visible = false; g.add(d, w);
      return { g, up: (t) => {
        const u = t - q.delay / TICK; set(d, 'uQ', t / (q.delay / TICK)); set(d, 'uT', t); set(d, 'uFade', ease(t / 0.12) * (1 - ease((u - 0.1) / 0.5))); if (u > -0.14 && u < 0) im(0.8); if (u < -0.07) return;
        const k = clamp(u / air), [s, h] = leap(k), th = 0.06 + 2.7 * ease((k - 0.16) / 0.84), roll = -0.7 + 1.3 * ease(k), bend = -0.8 + 2 * ease(k / 0.75);
        Z.set(0, C(th), 0).addScaledVector(side, S(th)); Y.set(0, S(th), 0).addScaledVector(side, -C(th)).multiplyScalar(C(roll)).addScaledVector(Fw, S(roll)); X.crossVectors(Y, Z); w.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
        w.position.copy(side).multiplyScalar(s).setY(h + 0.75 + Math.min(0, u) * 90).addScaledVector(Z, -5.5 + Math.max(0, u - air) * 17).addScaledVector(Y, 1.17 * bend - 0.9 * (to - 1)).addScaledVector(Fw, -0.35); w.visible = true; set(w, 'uT', u); set(w, 'uQ', bend);
      }, trail: () => { if (!w.visible) { const a = Math.random() * 6.3, r = q.r * 0.8; giot(2, [q.x + S(a) * r, q.y + 0.1, q.z + C(a) * r], [0, 4, 0], 0.4, { life: [0.25, 0.5] }); return; } for (let i = 0; i < 4; i++) { X.copy(Z).multiplyScalar((Math.random() - 0.62) * 9).add(w.position); if (X.y > 0.2) giot(3, [q.x + X.x, X.y, q.z + X.z], [Z.x * 5, Z.y * 5, Z.z * 5], 0.9, { box: 1.3, life: [0.4, 0.95], size: [0.09, 0.30] }); } X.copy(Z).multiplyScalar(-4.4).add(w.position); if (X.y > 0.4 && Math.random() < 0.5) mist(1, [q.x + X.x, X.y, q.z + X.z], { box: 0.9, v: [0, -1.5, 0], size: [0.4, 0.9], life: [0.25, 0.5] }); } };
    },
  };

  return {
    shot, zone, nghe: { mesh, khoi, tung, san, wet, lane, chem, giot, mist, do_, mua, sang },
    // Cho đoạn phim: thú và chất nước của tường sóng (giữ nguyên phần dựng hình của lưới sóng)
    beast: (k, low = -99) => khoi(k, false, { low }), tung: (k, p, s, o) => tung(k, false, p, s, o), wet: (p, r, life) => wet(false, p, r, life), giot, mist, surf: (m) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: m.vertexShader, fragmentShader: SONG_F, uniforms: { ...uni(A, {}), uCurl: m.uniforms.uCurl, uRise: m.uniforms.uRise } }),
    warm: () => [khoi('shark'), khoi('re'), grip({ x: 0, z: 0, r: 1 }), san(0, false, 1), dai(CUT_GEO.arc, false), mesh(CARD, TUNG_V, TUNG_F, PRE, { tT: { value: A.tex.tung }, uCell: { value: new THREE.Vector4(0.1, 0.1, 0, 0) }, uN: { value: 24 }, uSize: { value: new THREE.Vector2(1, 1) }, uFlip: { value: 1 }, uPull: { value: 0 }, uSpin: { value: 0 } }, 5)],
    // Trả về true nếu đã vẽ xong sự kiện này, false thì effects.js vẽ như cũ
    on(e, m, foe, now, lean) {
      const f = m.f[e.by], yaw = f.yaw + PI, dx = S(yaw), dz = C(yaw), few = OPT.calm ? 0.5 : 1;
      if (e.t === 'slash') { const R = RULES.atk.range + 0.25, k = [{ tilt: -0.4, flip: -1 }, { tilt: -0.34, flip: 1 }, { tilt: 0.16, flip: -1, geo: 'ring', sweep: 0.5, life: 0.44 }, { tilt: PI / 2, flip: 1, geo: 'wide', r: R * 1.12, life: 0.5 }][e.n], fl = e.n === 3 ? 0 : k.flip; lean[e.by] = k.tilt; chem(foe, e, yaw, { r: R, follow: now, ...k });
        giot(12, [e.x + dx * 2, e.y + 1.2, e.z + dz * 2], [dx * 5 - dz * 7 * fl, e.n === 3 ? -2 : 1.6, dz * 5 + dx * 7 * fl], 1); if (e.n === 3) { const q = { x: e.x + dx * 2.6, y: e.y, z: e.z + dz * 2.6 }; tung('vanh', foe, q, 0.72, { rate: 1.4 }); tung('cot', foe, q, foe ? 0.45 : 0.62, { rate: 1.5 }); do_(q, 0.8, foe); wet(foe, q, 2.3, 1.9); if (e.y < 0.4) ring(q.x, q.z, 0.6); } return true; }
      if (e.t === 'slice' && e.kind === 'whirl') { lean[e.by] = (Math.random() - 0.5) * 2; chem(foe, e, Math.random() * 6.3, { r: e.r * 0.92, tilt: (Math.random() - 0.5) * 0.7, flip: 1, geo: 'wide', y: 0.7 + Math.random() * 0.7, life: 0.38, echo: false }); giot(8, [e.x, e.y + 1.2, e.z], [0, 4, 0], 1.2); return true; }
      if (e.t === 'fire' && e.key === 'z') { const k = [{ tilt: -0.42, flip: -1 }, { tilt: -0.36, flip: 1 }, { tilt: PI / 2, flip: 1, geo: 'wide' }][e.n]; lean[e.by] = k.tilt; chem(foe, e, yaw, { r: 2.6, follow: now, life: 0.34, echo: false, ...k }); giot(12, [e.x + dx * 1.8, e.y + 1.2, e.z + dz * 1.8], [dx * 11, 1.5, dz * 11], 1); den(e.x + dx * 2, e.y + 1.2, e.z + dz * 2, 6, sang(foe, 0.55), 0.22); if (e.y < 0.4) { const s = [-0.5, 0.5, 0][e.n]; lane(foe, { x: e.x + dz * s, z: e.z - dx * s }, dx, dz, 11, e.n === 2 ? 1.9 : 1.2, 1.2, 11 / KITS.thuy.z.speed); } return true; }
      if (e.t === 'fire' && e.key === 'c') { const a = f.act?.flat ?? [dx, dz]; lean[e.by] = 0.2; lane(foe, e, a[0], a[1], KITS.thuy.c.dist + 1.5, 3.4, 2.3, KITS.thuy.c.time / TICK); tung('vanh', foe, e, 0.8, { rate: 1.4 }); do_(e, 0.8, foe); ride(now, foe, a); return true; }
      if (e.t === 'fire' && e.key === 'v') { const q = { x: e.x + dx * 0.9, y: e.y, z: e.z + dz * 0.9 }; tung('vanh', foe, q, 0.26, { rate: 1.7 }); wet(foe, q, 1.5, 1.6); ring(e.x, e.z, 0.6); return true; }
      if (e.t === 'land' && e.kind === 'whale') { lean[e.by] = 1.3; do_(e, 1.6, foe); mua(e, e.r * 1.2, 7, 1.4, foe); tung('cot', foe, e, (foe ? 1 : 1.45) * (e.r / 3.7)); tung('vanh', foe, e, 1.25 * (e.r / 3.7), { delay: 0.05 }); wet(foe, e, e.r * 1.35, 3); giot(Math.round(60 * few), [e.x, e.y + 0.4, e.z], [0, 11, 0], 1.5, { box: 1.3, up: true, life: [0.6, 1.25], size: [0.08, 0.30] }); mist(16, [e.x, e.y + 0.4, e.z], { box: 1.5, v: [0, 3, 0], size: [0.9, 2.2] }); emit(24, GOLD, { at: [e.x, e.y + 0.3, e.z], box: 1.4, v: [0, 8, 0], speed: [1, 7], up: true, life: [0.8, 1.6], size: [0.05, 0.15], g: 8 }); ring(e.x, e.z, 0.9); return true; }
      if (e.t === 'land' && e.kind === 'slam') { lean[e.by] = 1.5; const s = e.r / 3.7; do_(e, 2.4, foe); mua(e, e.r * 1.6, 8, 1.8, foe); tung('vanh', foe, e, 1.9 * s); tung('cot', foe, e, (foe ? 1 : 1.7) * s, { delay: 0.05 }); tung('vanh', foe, e, 1.02 * s, { delay: 0.16, rate: 1.1 }); wet(foe, e, e.r * 1.9, 3.6); shards(30, e, 1.6); giot(Math.round(110 * few), [e.x, e.y + 0.4, e.z], [0, 8, 0], 2.2, { box: 1.6, up: true, life: [0.5, 1.2], size: [0.08, 0.34] }); for (let i = 0; i < 9; i++) { const a = i * 0.698; mist(4, [e.x + S(a) * 2, 0.4, e.z + C(a) * 2], { v: [S(a) * 7, 1.4, C(a) * 7], size: [1, 2.6], life: [0.5, 1.1] }); } emit(36, GOLD, { at: [e.x, e.y + 0.3, e.z], box: 1.4, v: [0, 9, 0], speed: [2, 8], up: true, life: [0.8, 1.7], size: [0.05, 0.16], g: 8 }); ring(e.x, e.z, 1.8); return true; }
      if (e.t === 'land' && e.kind === 'whirl') { lean[e.by] = -0.9; const a = X.grip?.(e, foe) ?? grip(e, foe), t0 = KITS.thuy.x.life / TICK, s = e.r / 3.7; a.position.set(e.x, e.y, e.z); const cao = foe ? 1.25 : 2.6; do_(e, 1.5, foe); mua(e, e.r, 5, 1.2, foe); temp(a, 0.62, (_, k) => { if (!X.grip) a.scale.y = cao * (1 - 0.55 * ease(k / 0.16));  set(a, 'uT', t0 + k * 0.2); set(a, 'uQ', 2); a.position.y = e.y - e.r * 1.1 * ease((k - 0.42) / 0.58); }); tung('vanh', foe, e, (foe ? 1.05 : 1.4) * s, { rate: 1.1 }); tung('cot', foe, e, (foe ? 0.8 : 1.25) * s, { delay: 0.04, rate: 1.05 }); wet(foe, e, e.r * 1.4, 2.8); giot(Math.round(60 * few), [e.x, e.y + 0.4, e.z], [0, 7, 0], 1.6, { box: 1, up: true }); mist(12, [e.x, e.y + 0.4, e.z], { box: 1.2, size: [0.8, 2] }); ring(e.x, e.z, 1); return true; }
      if (e.t === 'gone' && e.kind === 'blade') return true; // cá kiếm tự vỡ trong bye()
      if (e.t === 'dash') { const p = { x: e.x, y: e.y, z: e.z }; tung('vanh', foe, p, 0.28, { rate: 2 }); mist(8, [e.x, e.y + 0.4, e.z], { box: 0.4, size: [0.3, 0.8] }); return true; }
      if (e.t === 'hit' && e.dmg > 0) { const big = e.dmg >= 90, mid = e.dmg >= 28, k = foe ? -1 : 1, an = -lean[e.by] * k + (Math.random() - 0.5) * 0.25, l = Math.hypot(e.x - f.x, e.z - f.z) || 1, ux = (e.x - f.x) / l, uz = (e.z - f.z) / l;
        streak('thuy', foe, e.x, e.y, e.z, an, big ? 3.6 : mid ? 2.3 : 1.4, big ? 0.22 : mid ? 0.13 : 0.08, big ? 0.26 : 0.17); flash(e.x, e.y, e.z, big ? 1.7 : mid ? 0.9 : 0.5); if (mid) tung('toe', foe, { x: e.x, y: e.y - 0.5, z: e.z }, big ? 0.95 : 0.52, { rate: 1.35, flip: ux * C(yaw) - uz * S(yaw) >= 0 ? 1 : -1 }); giot(big ? 40 : mid ? 18 : 7, [e.x, e.y, e.z], [ux * 9, 2.6, uz * 9], big ? 1.6 : 1); return true; }
      return false;
    },
  };
}
