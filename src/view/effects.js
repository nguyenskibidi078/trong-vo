import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, OPT, U, shared } from './glsl.js';
import { holeMesh, mat } from './figures.js';
import { ARC, CUT_GEO, GASH, RIFT, STREAK, STYLE, blade, surge } from './slash.js';
import { beast } from './beasts.js';
import { celestial } from './cosmos.js';
import { coil, inked } from './ink.js';
import { KITS, RULES, TICK } from '../sim/data.js';
import { leap } from '../sim/skills.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const FOE = 'vec3(1.75,.30,.78)'; // hồng cánh sen: chỉ dùng cho đòn của địch

// ---------- Hình phẳng nằm trên mặt đất ----------
// Mặt ấn khắc theo mặt trống: sao tám cánh giữa các vành, góc chèn hồi văn. g chạy từ -1 tới 1, trả về 1 ở nét khoét
const CARVE = /* glsl */`float carve(vec2 g){ float b=max(abs(g.x),abs(g.y)),l=length(g),a=atan(g.y,g.x); vec2 q=g*9.,i=floor(q),f=abs(fract(q)-.5);
  return max(max(max(step(l,.16+.36*pow(abs(cos(a*4.)),5.)),step(abs(l-.64),.030)),max(step(abs(l-.77),.014),step(abs(b-.93),.020))),(mod(i.x+i.y,2.)<.5?step(.30,f.x):step(.30,f.y))*step(.84,l)*step(b,.86)); }
`;
const DECAL = NOISE + CARVE + /* glsl */`
float ease(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
uniform float uTime,uT,uQ,uR,uFoe,uFade,uSeed; uniform int uK; varying vec2 vP;
const vec3 GOLD=vec3(1.35,.80,.26);
void main(){
  float r=length(vP),a=atan(vP.y,vP.x),R=uR; vec3 c=vec3(0.); float al=0.; float in1=smoothstep(R,R-.12,r);
  if(uK==0){ // xoáy nước, thành phễu khắc hoa văn
    float s=a*6.+log(r+.25)*7.+uTime*11.; float ln=smoothstep(.72,.95,sin(s)); float f=fbm3(vec2(a*3.+uTime*2.,r*2.));
    c=mix(vec3(.002,.030,.034),vec3(.03,.42,.40),f*smoothstep(0.,R,r)); c+=GOLD*ln*(.35+.5*f)*smoothstep(.3,1.2,r); c+=vec3(1.1,.95,.7)*smoothstep(.35,.0,abs(r-R*.93)-.1*f)*step(.45,vn(vec2(a*14.,uTime*6.))); al=.92*in1*smoothstep(0.,.25,uT);
  } else if(uK==1){ // cá voi sắp trồi: bóng cá lớn dần dưới nước, vòng bong bóng khép lại như cá voi thật lùa mồi
    float q=clamp(uQ,0.,1.); vec2 w=vP/(R*(.30+.62*q)); float hw=.34*smoothstep(-1.05,.15,w.y)*sqrt(max(1.-w.y*w.y,0.))+.035*step(abs(w.y+.4),.6),ax=abs(w.x); float d=max(ax-hw,abs(w.y)-1.); d=min(d,max(abs(w.y-.22+(ax-.25)*.75)-.085*(1.1-ax),ax-.92)); d=min(d,max(abs(w.y+1.0+ax*.30)-.13*(1.-ax*1.7),ax-.55)); float sil=smoothstep(.05,-.04,d);
    c=mix(vec3(.002,.040,.046),vec3(.02,.34,.33),fbm3(vP*.9+vec2(0.,uTime*.8))*smoothstep(0.,R,r)); c=mix(c,vec3(.0,.006,.009),sil*(.35+.65*q)); c+=vec3(.10,1.1,1.)*smoothstep(.07,.0,abs(d))*q*q*.8;
    for(int k=0;k<2;k++){ float n=k==0?24.:17.,rr=R*(1.02-.40*q-.13*float(k)),g=a*n/6.2832+uTime*(k==0?3.:-2.4),id=floor(g),sz=(.11+.11*h21(vec2(mod(id,n),float(k))))*(.7+.6*q); vec2 b=vec2((fract(g)-.5)*6.2832/n*rr,r-rr-.12*sin(id*2.3+uTime*9.)); float l=length(b); c+=vec3(.9,1.15,.95)*(smoothstep(.045,.0,abs(l-sz))+.6*smoothstep(.05,.0,length(b-sz*vec2(-.35,.35)))); }
    al=in1*(.62+.3*q);
  } else if(uK==2){ // dấu ấn son: đậm dần khi báo trước, giáng xuống rồi thì nét khoét nóng đỏ và nguội dần
    vec2 g=vP/(R*.80); float b=max(abs(g.x),abs(g.y)),k=carve(g)*step(b,1.),worn=smoothstep(.10,.36,fbm3(vP*1.7+uSeed)+.12),ink=step(b,1.)*(1.-k)*worn; vec3 son=vec3(.66,.036,.018)*(.8+.5*fbm3(vP*3.));
    if(uQ<1.){ float rim=smoothstep(.20,.08,abs(r-R+.20)); al=max(ink*(.16+.55*uQ),rim); c=son*(1.+rim); } else { float heat=exp(-uT*2.4); al=max(ink*.95,k*heat); c=mix(son*(1.+1.6*heat),vec3(3.2,.62,.14),k*heat); }
  } else if(uK==3){ // vũng mực
    float e=R*(.80+.24*fbm3(vec2(cos(a),sin(a))*2.2+uSeed)+.05*vn(vec2(a*9.,uSeed)))*ease(uT*3.2); float d=e-r; vec2 g=vP*1.6+uSeed; float dots=smoothstep(.34,.2,length(fract(g)-.5-.2*(h22(floor(g))-.5)))*step(.72,h21(floor(g)+uSeed))*step(r,R*1.05)*step(.12,uT);
    al=max(smoothstep(-.03,.10,d)*.95,dots*.85); c=vec3(.010,.012,.018)+vec3(.10,.11,.13)*pow(vn(vP*1.2+uTime*.15),4.)*smoothstep(0.,.8,d)+vec3(.80,.75,.66)*smoothstep(.08,.0,abs(d-.06))+vec3(1.5,.12,.05)*smoothstep(.16,.0,abs(d-.30))*smoothstep(.30,.55,vn(vec2(a*7.,uSeed+3.)));
  } else if(uK==4){ // trường hấp dẫn: ánh sáng xoắn vào tâm
    float s=a*3.-log(r+.2)*5.-uTime*4.; float ln=pow(.5+.5*sin(s),10.)*(.3+.9*vn(vec2(s*.8,r*1.5+uTime*3.))); float ring=smoothstep(.42,.5,abs(fract(r*.42+uTime*.55)-.5));
    c=vec3(.006,.003,.016)+vec3(1.5,.62,.18)*ln*smoothstep(R,R*.25,r)+vec3(.20,.06,.36)*(.35*ring+exp(-r*.5)*.6); al=in1*(.62+.25*exp(-r*.4))*smoothstep(0.,.3,uT);
  } else if(uK==5){ // vòng nổ kèm vết nứt cháy
    float w=R*ease(uQ); float k=exp(-abs(r-w)*(r<w?1.4:9.)); vec3 v=voro(vP*.55+uSeed); float ck=smoothstep(.055,.0,v.y)*step(r,w); c=vec3(2.6,1.15,.36)*(k*1.4+ck*1.5*(1.-uQ*.6)); al=(ck*.6+step(r,w)*.25)*(1.-uQ*.7);
  } else if(uK==6){ // tia nước hoặc mực văng quanh
    float w=R*(.35+.65*ease(uQ)); float sp=vn(vec2(a*7.,uSeed)); float d=w*(.55+.6*sp)-r; al=smoothstep(0.,.15,d)*smoothstep(w*.15,w*.5,r); c=mix(vec3(.010,.012,.018),vec3(.5,.95,.85),step(.5,uSeed));
  } else if(uK==7){ // báo Sập Lõi: các vòng rút về tâm
    float ring=smoothstep(.36,.5,abs(fract(r/R*3.+uQ*3.)-.5)); c=vec3(1.1,.40,.10)*ring*(.3+.7*uQ)*in1; al=in1*(.22+.22*uQ);
  } else if(uK==9){ // nền nứt toác quanh điểm va. uSeed: phần nguyên là phong cách, phần lẻ là hình nứt
    float st=floor(uSeed),sd=fract(uSeed)*9.,n=11.+floor(sd); float ja=a+.55*(vn(vec2(r*1.3,sd))-.5)+.16*(vn(vec2(r*6.,sd+4.))-.5); float g=ja*n/6.2832,id=mod(floor(g),n),len=R*(.40+.60*h21(vec2(id,sd)))*smoothstep(0.,.06,uQ); float d=abs(fract(g)-.5)*6.2832/n*r;
    float w=.16*(1.-r/len)*(.6+.8*vn(vec2(r*5.,id))); float ck=smoothstep(w,w*.35,d)*step(r,len); vec3 vo=voro(vP*1.5+sd); ck=max(ck,smoothstep(.075,.02,vo.y)*smoothstep(R*.42,R*.18,r)*smoothstep(0.,.05,uQ)); float dust=smoothstep(R*.55,0.,r)*.30;
    vec3 h=st<.5?vec3(1.9,1.0,.26):st<1.5?vec3(.95,.10,.06):vec3(2.0,.55,.10); c=h*ck*exp(-uQ*7.)+h*.12*exp(-max(d-w,0.)*9.)*step(r,len)*exp(-uQ*12.); al=max(ck*.94,dust*(1.-uQ)); c+=vec3(.006)*al; c/=max(al,.35);
  } else { // vòng ngắm của chính mình
    float da=step(.35,fract(a*6.366+uTime*.6)); c=GOLD*1.2*smoothstep(.09,.03,abs(r-R+.08))*da; al=c.r*.4; }
  float pre=uK==8||uK==7?0.:1.; c*=mix(1.,al,pre);
  if(uFoe>.5){ float rim=smoothstep(.13,.05,abs(r-R+.1)); float beat=.75+.25*sin(uTime*14.); c=mix(c,${FOE}*beat,rim*.95); al=max(al,rim); c+=${FOE}*in1*.10; }
  gl_FragColor=vec4(c,al)*uFade; }`;
const DECAL_V = `uniform float uR; varying vec2 vP; void main(){ vP=position.xz*uR*1.12; gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*uR*1.12,position.y,position.z*uR*1.12,1.); }`;
const QUAD = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const PRE = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const values = (o) => ({ uT: { value: 0 }, uQ: { value: 0 }, uFoe: { value: 0 }, uFade: { value: 1 }, uSeed: { value: Math.random() * 9 }, ...o });

export function decal(k, R, foe = false) {
  const m = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ ...PRE, uniforms: shared(values({ uK: { value: k }, uR: { value: R } })), vertexShader: DECAL_V, fragmentShader: DECAL }));
  m.material.uniforms.uFoe.value = foe ? 1 : 0; m.renderOrder = 2; return m;
}

// ---------- Khối phát sáng ----------
const GLOW_V = NOISE + /* glsl */`
uniform float uTime,uT,uQ; uniform int uK; varying vec3 vW,vN,vO; varying vec2 vT;
void main(){ vec3 p=position,n=normal; vT=uv; vO=position;
  if(uK==4){ float w=.80+.30*vn(vec2(position.x*1.1,uTime*2.5)); p.y*=w; p.z+=(vn(vec2(position.x*.9,uTime*1.8+4.))-.5)*.35*uv.y; }
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*n);
  if(uK==14||uK==15){ float sc=length(modelMatrix[0].xyz); gl_Position=projectionMatrix*(viewMatrix*modelMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy*sc,0.,0.)); return; }
  gl_Position=projectionMatrix*viewMatrix*w; }`;
const GLOW = NOISE + CARVE + /* glsl */`
uniform float uTime,uT,uQ,uFoe,uFade,uSeed; uniform vec3 uL; uniform int uK; varying vec3 vW,vN,vO; varying vec2 vT;
const vec3 GOLD=vec3(1.45,.86,.28);
void main(){
  vec3 Vv=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,Vv)<0.) N=-N; float nv=clamp(dot(N,Vv),0.,1.),fr=pow(1.-nv,2.5),sp=pow(max(dot(reflect(-Vv,N),uL),0.),30.); vec3 c=vec3(0.); float a=1.;
  if(uK==1){ // đá nứt cháy
    vec3 v=voro(vO.xy*2.4+vO.z*1.7); float ck=smoothstep(.10,.0,v.y); c=mix(vec3(.030,.018,.020),vec3(.09,.05,.05),v.z)*(.5+max(dot(N,uL),0.))+vec3(2.3,.62,.10)*ck*(.7+.5*sin(uTime*9.+v.z*20.))+vec3(.75,.20,.05)*fr;
  } else if(uK==4){ // sóng khắc vàng
    float s=vO.x*1.3+fbm(vec2(vO.x*.5,vT.y*5.))*3.; float ln=abs(fract(s)-.5)*2.,aw=fwidth(s)*2.2; float g=smoothstep(.20+aw,.20,1.-ln)*smoothstep(.05,.3,vT.y)*smoothstep(1.,.75,vT.y);
    c=mix(vec3(.002,.030,.036),vec3(.020,.34,.32),vT.y)+vec3(.1,.7,.6)*fr*.5+GOLD*g*.8+vec3(1.4,1.2,.8)*sp; float fo=smoothstep(.16,.0,abs(vT.y-.62)-.10*vn(vec2(vO.x*2.6,uTime*4.)))*step(.34,vn(vec2(vO.x*9.,vT.y*16.-uTime*5.))); c=mix(c,vec3(1.1,1.,.8),fo*.9); a=.96; c*=a;
  } else if(uK==7){ // khối ấn son vuông: thân khắc mặt trống dát vàng, đáy là mặt chữ nung đỏ
    float n=fbm(vO.xz*1.7+vO.y*1.2+uSeed); if(n<uQ*.85) discard; float s=abs(vO.x)>abs(vO.z)?vO.z:vO.x,lit=max(dot(N,uL),0.);
    c=mix(vec3(.26,.014,.010),vec3(.62,.046,.022),n)*(.42+.95*lit)+vec3(1.2,.55,.3)*sp*.8+vec3(.7,.10,.05)*fr; vec2 g=vec2(s,vO.y-.95)/.80; float m=vO.y<1.9&&vO.y>.03?carve(g*vec2(1.,.92)):0.;
    c=mix(c,GOLD*(.40+.75*lit+sp),m*.9); if(vO.y<.03) c=mix(vec3(.55,.03,.015),vec3(3.4,.80,.18),carve(vO.xz/.80)); c=mix(c,vec3(.012,.012,.018),smoothstep(uQ*.85+.10,uQ*.85,n)*step(.01,uQ));
  } else if(uK==8){ // vỏ cầu ánh sáng
    float n=fbm3(vec2(atan(vO.z,vO.x)*3.,vO.y*3.)-uTime*1.4); c=(vec3(2.4,1.0,.30)*pow(1.-nv,3.)*(.6+n)+vec3(.22,.06,.42)*pow(1.-nv,1.2)*.7); a=0.;
  } else if(uK==9){ // thành phễu nước
    float s=vT.x*6.2832*4.+vT.y*7.-uTime*13.; float ln=smoothstep(.62,.95,sin(s)); float f=fbm3(vec2(vT.x*14.-uTime*3.,vT.y*4.-uTime*2.)); a=(.18+.45*ln+.4*fr)*smoothstep(1.,.55,vT.y+.35*f)*smoothstep(0.,.08,vT.y); c=(mix(vec3(.01,.16,.16),vec3(.12,.9,.8),f)+GOLD*ln*.9)*a;
  } else if(uK==12){ // tia thẳng
    float d=abs(vT.y-.5)*2.; a=smoothstep(1.,.0,d)*uQ; c=(uFoe>.5?${FOE}:uSeed<.5?vec3(.05,.05,.06):GOLD)*a*(.6+.4*smoothstep(.4,.0,d)); a*=uFoe>.5?.2:.8; gl_FragColor=vec4(c,a)*uFade; return;
  } else if(uK==14){ // tia chớp va chạm
    vec2 p=vT*2.-1.; float r=length(p),an=atan(p.y,p.x); float ray=pow(abs(sin(an*5.+uSeed*7.)),18.)*.9+pow(abs(sin(an*3.+uSeed*3.)),30.); float k=1.-uQ; a=(exp(-r*r*30.)+ray*exp(-r*4.)*.8)*k*smoothstep(1.,.6,r); c=vec3(2.0,1.7,1.3)*a; a=min(1.,a);
  } else { // quầng hồng quanh đạn của địch
    vec2 p=vT*2.-1.; float r=length(p); c=${FOE}*(smoothstep(.10,.02,abs(r-.80))*.9+exp(-abs(r-.80)*9.)*.30)*step(r,1.); a=0.; }
  gl_FragColor=vec4(c,a)*uFade; }`;
export function glow(geo, k, { solid = false, foe = false, seed } = {}) {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...(solid ? { side: THREE.DoubleSide } : PRE), uniforms: shared(values({ uK: { value: k } })), vertexShader: GLOW_V, fragmentShader: GLOW }));
  m.material.uniforms.uFoe.value = foe ? 1 : 0; if (seed !== undefined) m.material.uniforms.uSeed.value = seed;
  m.renderOrder = solid ? 0 : 4; m.frustumCulled = false; return m;
}

function ridge(width, nx) {
  const c = new THREE.CatmullRomCurve3([[-2.0, -0.05], [-1.1, 0.32], [-0.35, 0.85], [0.25, 1.12], [0.72, 1.0], [0.66, 0.74], [0.36, 0.62], [0.22, 0.3], [0.3, -0.05]].map(([z, y]) => V(0, y, z)));
  const g = new THREE.PlaneGeometry(width, 1, nx, 22), p = g.attributes.position, t = g.attributes.uv, q = V();
  for (let i = 0; i < p.count; i++) { c.getPoint(t.getY(i), q); const e = Math.pow(Math.abs(p.getX(i)) / (width / 2), 6); p.setXYZ(i, p.getX(i), q.y * (1 - 0.75 * e), q.z - e * 0.9); }
  g.computeVertexNormals(); return g;
}
const S = Math.sin, PI = Math.PI;
const F = KITS.thuy.f;
export const GEO = {
  wave: ridge(F.half * 2, 120),
  ball: new THREE.SphereGeometry(1, 40, 28), quad: new THREE.PlaneGeometry(2, 2), funnel: new THREE.CylinderGeometry(1, 0.28, 1, 48, 10, true).translate(0, 0.5, 0),
  chip: new THREE.DodecahedronGeometry(0.2), beam: new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).rotateY(-PI / 2).translate(0, 0, 0.5),
  seal: mergeGeometries([...[[1.6, 1.9, 0.95], [1.34, 0.24, 2.0], [1.5, 0.3, 2.25]].map(([w, h, y]) => new RoundedBoxGeometry(w, h, w, 3, 0.07).translate(0, y, 0)), new THREE.TorusGeometry(0.4, 0.17, 14, 28, PI).toNonIndexed().translate(0, 2.36, 0), new THREE.SphereGeometry(0.21, 16, 12).toNonIndexed().translate(0, 2.98, 0)]),
};

// Dựng một lần rồi nhân bản: clone dùng chung hình khối và vật liệu, nên mỗi lần ra chiêu không tốn thêm bộ nhớ
const once = (make) => { let o; return () => (o ??= make()).clone(); };
const aHole = once(holeMesh);

// ---------- Hạt: vị trí tính trên card đồ hoạ, chỉ gửi dữ liệu lúc sinh ra ----------
const GOLD = 0, WATER = 1, INK = 2, EMBER = 3, STAR = 4, SMOKE = 5, FOAM = 6, SHARD = 7, SPARK = 8, FLICK = 9, SPRAY = 10;
function buildParticles(N = 7000) {
  const g = new THREE.BufferGeometry(), at = (n) => { const a = new THREE.BufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const P = at('aP'), W = at('aV'), K = at('aK'); for (let i = 0; i < N; i++) P.array[i * 4 + 3] = -99;
  const uniforms = shared({ uPx: { value: 1000 }, uBorn: { value: -9 } }); // hạt sinh từ uBorn trở về trước coi như đã dọn
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...PRE, uniforms,
    vertexShader: NOISE + /* glsl */`
      uniform float uTime,uPx,uBorn; attribute vec4 aP,aV,aK; varying vec4 vR; varying float vL,vK,vA;
      void main(){ float t=uTime-aP.w,l=t/aV.w; vA=0.; if(t<0.||l>=1.||aP.w<=uBorn){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
        vec3 p=aP.xyz+aV.xyz*(1.-exp(-1.7*t))/1.7; p.y-=.5*aK.z*t*t; if(aP.y>=0.) p.y=max(p.y,.03); float s=aK.w; if(aK.x<.5||(aK.x>4.5&&aK.x<6.5)) p.xz+=vec2(sin(t*3.+s*40.),cos(t*2.6+s*70.))*.18*t;
        vR=vec4(s,fract(s*7.13),fract(s*23.7),fract(s*51.3)); vL=l; vK=aK.x; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float gs=aK.x>4.5&&aK.x<6.5?1.+2.2*l:aK.x>7.5?1.-.55*l:1.; if(aK.x>7.5){ vec3 v=aV.xyz*exp(-1.7*t); v.y-=aK.z*t; vec4 e=projectionMatrix*viewMatrix*vec4(p+v*.02,1.); vec2 q=e.xy/e.w-gl_Position.xy/gl_Position.w; q.x*=projectionMatrix[1][1]/projectionMatrix[0][0]; vA=atan(q.y,q.x); } gl_PointSize=min(aK.y*gs*uPx/-mv.z,aK.x>7.5?260.:140.); if(aK.x>6.5&&aK.x<7.5&&mv.z>-3.) gl_PointSize=0.; }`,
    fragmentShader: NOISE + /* glsl */`
      uniform float uTime; varying vec4 vR; varying float vL,vK,vA;
      void main(){ vec2 p=gl_PointCoord-.5; float r=length(p)*2.; vec3 c; float a; float out1=smoothstep(1.,.6,vL);
        if(vK<.5){ float an=vR.x*6.28+uTime*(vR.y-.5)*9.; p=mat2(cos(an),-sin(an),sin(an),cos(an))*p; p.y/=.25+.75*abs(cos(uTime*(3.+vR.z*7.)+vR.w*20.)); float d=max(max(abs(p.x),abs(p.y)),dot(abs(p),vec2(.62+.3*vR.z,.8)))*2.; if(d>.85) discard; float fl=pow(abs(sin(uTime*(3.+vR.z*7.)+vR.w*20.)),8.); c=mix(vec3(.75,.36,.07),vec3(1.25,.85,.38),vR.w)+vec3(3.,2.,.9)*fl*step(.35,vR.y); a=out1; c*=a; }
        else if(vK<1.5){ if(r>1.) discard; a=smoothstep(1.,.7,r)*.85*out1; c=mix(vec3(.02,.34,.32),vec3(.5,1.4,1.2),smoothstep(.5,.0,length(p-vec2(-.12,-.14))))*a+vec3(.9,.8,.5)*smoothstep(.14,.0,length(p-vec2(-.14,-.16)))*out1; }
        else if(vK<2.5){ r+= (vn(p*7.+vR.x*30.)-.5)*.7; a=smoothstep(.9,.72,r)*smoothstep(1.,.8,vL); c=vec3(.010,.012,.018)*a; }
        else if(vK<3.5){ a=smoothstep(1.,.0,r); c=mix(vec3(.9,.16,.03),vec3(3.0,1.7,.7),a*(1.-vL))*a*a*(1.-vL); a=0.; }
        else if(vK<4.5){ float s=exp(-r*7.)*1.4+exp(-abs(p.x)*38.)*exp(-abs(p.y)*7.)+exp(-abs(p.y)*38.)*exp(-abs(p.x)*7.); c=mix(vec3(1.7,1.0,.6),vec3(.8,1.0,1.7),vR.y)*s*out1*smoothstep(1.,.8,r)*smoothstep(0.,.1,vL); a=0.; }
        else if(vK<5.5){ float n=vn(p*5.+vR.x*20.+vL*2.); a=smoothstep(1.,.2,r+n*.5)*.55*(1.-vL)*smoothstep(0.,.08,vL); c=vec3(.016,.018,.025)*a; }
        else if(vK>7.5){ float cs=cos(vA),sn=sin(vA); p.y=-p.y; p=mat2(cs,-sn,sn,cs)*p; float w=.030*smoothstep(-.5,.32,p.x)*smoothstep(.5,.40,p.x),d=abs(p.y)/max(w,.0005); // tia dài nằm dọc hướng bay
          if(vK>8.5&&vK<9.5){ a=smoothstep(1.,.6,d)*out1; c=vec3(.010,.011,.017)*a; } else { vec3 h=vK<8.5?mix(vec3(1.7,.48,.08),vec3(2.0,1.15,.42),vR.y):mix(vec3(.08,1.05,.95),vec3(.9,1.7,1.5),vR.y); a=smoothstep(1.2,.3,d)*out1; c=h*a*(1.-.5*vL); a*=.8; } }
        else if(vK>6.5){ float an=vR.x*6.28+uTime*(vR.y-.5)*24.; p=mat2(cos(an),-sin(an),sin(an),cos(an))*p; float d=0.,lit=0.; for(int i=0;i<5;i++){ float h=h21(vec2(float(i)+.5,vR.z*97.)),q=float(i)*1.2566+h*.8,k=dot(p,vec2(cos(q),sin(q)))/(.20+.22*h); if(k>d){ d=k; lit=h; } } if(d>1.) discard; lit=.25+.9*lit; // đa giác lồi năm cạnh, mỗi mặt một độ sáng
          c=mix(vec3(.010,.008,.010),mix(vec3(.10,.045,.035),vec3(.075,.07,.08),step(.5,vR.w)),lit)+vec3(1.5,.52,.10)*smoothstep(.78,1.,d)*(1.-vL)*step(.55,vR.z); a=1.; }
        else { float n=vn(p*6.+vR.x*20.); a=smoothstep(1.,.2,r+n*.5)*.40*(1.-vL); c=vec3(.72,.86,.80)*a; }
        gl_FragColor=vec4(c,a); }` }));
  m.frustumCulled = false; m.renderOrder = 5; let head = 0;
  const R = (a) => a[0] + (a[1] - a[0]) * Math.random();
  // at: tâm, box: độ rải, v: vận tốc chung, speed: toả đều, up: chỉ toả nửa trên
  function emit(n, kind, { at: c, box = 0.1, v = [0, 0, 0], speed = [1, 4], up = false, life = [0.4, 0.9], size = [0.05, 0.14], g: grav = 9, inward = 0 }) {
    n = Math.round(n * (OPT.calm ? 0.6 : 1) * OPT.sparks); const from = head;
    for (let k = 0; k < n; k++) {
      const i = head * 4, th = Math.random() * 2 * PI, y = up ? Math.random() : Math.random() * 2 - 1, q = Math.sqrt(1 - y * y), d = [Math.cos(th) * q, y, S(th) * q], sp = R(speed), L = R(life);
      const o = inward ? d.map((e) => e * inward * (0.55 + 0.45 * Math.random())) : [0, 1, 2].map(() => (Math.random() - 0.5) * 2 * box), w = inward ? o.map((e) => (-e * 1.7) / (1 - Math.exp(-1.7 * L))) : d.map((e, j) => e * sp + v[j]);
      P.array.set([c[0] + o[0], Math.max(c[1] + o[1], 0.02), c[2] + o[2], U.uTime.value], i); W.array.set([...w, L], i); K.array.set([kind, R(size), inward ? 0 : grav, Math.random()], i);
      head = (head + 1) % N;
    }
    for (const a of [P, W, K]) { if (head > from) a.addUpdateRange(from * 4, (head - from) * 4); else if (n) { a.addUpdateRange(from * 4, (N - from) * 4); a.addUpdateRange(0, head * 4); } a.needsUpdate = true; }
  }
  return { m, emit, uniforms };
}

// ---------- Nối trạng thái trận đấu với hình ----------
export function buildEffects(scene) {
  const parts = buildParticles(), { emit } = parts; scene.add(parts.m);
  const live = new Map(), temps = [], winds = [null, null]; let ripple = 0, now = null; const rings = U.uRing.value.map(() => ({ t: 9, p: 0 }));
  const free = (o) => { scene.remove(o); o.traverse((c) => { if (c.material?.uniforms?.uSeed) c.material.dispose(); }); };
  const temp = (o, life, fn, { delay = 0, raw = false } = {}) => { scene.add(o); o.visible = !delay; temps.push({ o, t: -delay, life, fn, raw }); fn?.(o, 0); return o; };
  const set = (o, k, v) => { o.material.uniforms[k].value = v; };
  const ring = (x, z, p) => { ripple = (ripple + 1) % 3; rings[ripple] = { t: 0, p: OPT.calm ? p * 0.35 : p }; U.uRing.value[ripple].set(x, z, 0, 0); };
  const flash = (x, y, z, s) => { const f = glow(GEO.quad, 14); f.position.set(x, y, z); f.scale.setScalar(s); temp(f, 0.12, (o, k) => { set(o, 'uQ', k); o.material.uniforms.uFade.value = OPT.calm ? 0.35 : 1; }); };
  const mark = (k, r, p, life, seed) => { const d = decal(k, r); if (seed !== undefined) set(d, 'uSeed', seed); d.position.set(p.x, p.y + 0.05, p.z); return temp(d, life, (o, q) => { set(o, 'uQ', k === 2 ? 2 : q); set(o, 'uT', q * life); set(o, 'uFade', 1 - ease((q - 0.45) / 0.55)); }); };
  const pop = (x, y, z, s) => { const h = aHole(); h.position.set(x, y, z); temp(h, 0.32, (o, k) => o.scale.setScalar((s / 0.155) * Math.max(0.01, S(PI * Math.pow(k, 0.6))))); };
  // ---- Bộ đồ nghề chém ----
  let view = 0, lag = 0; // lag: giây từ lúc này lùi về nhịp vừa tính, để hình bám nhân vật không rung
  // Lưỡi chém ngửa mặt về phía máy quay, nếu không sẽ chỉ thấy cạnh mỏng; hạ xuống một nửa độ nhô để giữa cung nằm trước người mà hai đầu không chìm hết xuống đất
  const lay = (o, yaw, tilt, r, extra = 0) => { const P = 0.72 * Math.cos(yaw - view) - extra, h = r * S(P) * (0.5 + 0.34 * Math.abs(S(tilt))); o.rotation.set(-P, 0, tilt, 'ZXY'); o.position.set(h * S(tilt), -h * Math.cos(tilt), 0); };
  const HOT = { thuy: SPRAY, hoa: FLICK, ho: SPARK }, lean = [0, 0]; // lean: độ nghiêng của nhát gần nhất, để tia chém trên người trúng đòn nằm đúng hướng
  // Một nhát chém: hai lớp lưỡi khuyết lệch nhau. tilt nghiêng quanh hướng nhìn, flip -1 là quét từ phải sang trái
  function cut(id, foe, p, yaw, { r = 3, tilt = 0, flip = 1, geo = 'arc', life = 0.44, sweep = 0.32, pitch = 0, y = 1.35, follow, delay = 0, grow = 0.12, echo = true } = {}) {
    const g = new THREE.Group(), L = [];
    for (let i = 0; i < (echo ? 2 : 1); i++) { const o = blade(CUT_GEO[geo], ARC, STYLE[id], { foe }); const q = r * (1 - i * 0.14); lay(o, yaw, tilt + i * 0.13 * flip, q, pitch); o.scale.set(flip * q, q, q); g.add(o); L.push(o); }
    temp(g, life, (_, k) => { const f = follow?.() ?? p; g.position.set(f.x, (f.y ?? 0) + y, f.z); g.rotation.y = yaw; g.scale.setScalar(1 + grow * k); L.forEach((o, i) => { set(o, 'uQ', 1 - Math.pow(1 - clamp((k - i * 0.05) / sweep), 2.2)); set(o, 'uFade', (1 - ease((k - sweep - 0.08) / (0.92 - sweep))) * (i ? 0.75 : 1)); }); }, { delay });
    return g;
  }
  // Tia chém loé ngang người trúng đòn, vẫn chạy trong lúc hình khựng lại
  const streak = (id, foe, x, y, z, an, len, wid, life = 0.2, delay = 0) => { const o = blade(CUT_GEO.streak, STREAK, STYLE[id], { foe }); o.position.set(x, y, z); set(o, 'uA', an); temp(o, life, (_, k) => { set(o, 'uQ', k); o.material.uniforms.uS.value.set(len * (0.35 + 0.65 * clamp(k * 6)), wid * (OPT.calm ? 0.5 : 1)); }, { raw: true, delay }); };
  // Vết chém hằn dưới đất, chạy theo hướng (dx, dz)
  const gash = (id, p, dx, dz, len, w = 1.1, life = 3.2, delay = 0) => { if (p.y > 0.4) return; const o = blade(CUT_GEO.strip, GASH, STYLE[id]); o.position.set(p.x, (p.y ?? 0) + 0.055, p.z); o.rotation.y = Math.atan2(dx, dz); temp(o, life, (_, k) => { o.scale.set(w, 1, len * clamp(k * life * 14 + 0.1)); set(o, 'uQ', k); set(o, 'uFade', 1 - ease((k - 0.6) / 0.4)); }, { delay }); };
  const crack = (id, p, r, life = 3.6) => { const d = decal(9, r); set(d, 'uSeed', STYLE[id] + Math.random() * 0.99); d.position.set(p.x, (p.y ?? 0) + 0.052, p.z); d.rotation.y = Math.random() * 6; temp(d, life, (_, k) => { set(d, 'uQ', k); set(d, 'uFade', 1 - ease((k - 0.6) / 0.4)); }); };
  const shards = (n, p, pow = 1) => emit(n, SHARD, { at: [p.x, (p.y ?? 0) + 0.2, p.z], box: 0.7 * pow, v: [0, 5 * pow, 0], speed: [2 * pow, 8 * pow], up: true, life: [0.7, 1.5], size: [0.14, 0.5], g: 20 });
  // Tia văng theo hướng nhát chém
  const spray = (id, n, p, v, pow = 1) => emit(n, HOT[id], { at: p, box: 0.25, v: v.map((q) => q * pow), speed: [1, 7 * pow], life: [0.16, 0.42], size: [0.4, 0.9 + 0.35 * pow], g: id === 'ho' ? 3 : 12 });

  // Tường mực: vành toả quanh điểm p, hoặc hai bờ chạy dọc hướng yaw
  // tường mực của địch thấp một nửa để không che mất địch
  const wall = (p, r, h, life, foe, { yaw, delay = 0 } = {}) => { if (p.y > 0.4) return; for (const s of yaw === undefined ? [1] : [1, -1]) { const o = surge(r, foe ? h * 0.5 : h, { line: yaw !== undefined, foe, clear: true }); o.position.set(p.x, p.y ?? 0, p.z); o.rotation.y = yaw ?? 0; o.scale.x = s; temp(o, life, (_, k) => set(o, 'uQ', k), { delay }); } };

  // Cá mập đội Thủy Tinh lao đi; hết đà thì trườn thêm một đoạn rồi chúi xuống
  const ride = (now, foe, [dx, dz]) => {
    const f0 = now(), g = new THREE.Group(), sh = beast('shark', { foe }), at = V(f0.x, f0.y, f0.z), v = KITS.thuy.c.dist / (KITS.thuy.c.time / TICK), life = 0.95; let was = 0, off = -1; sh.scale.setScalar(1.15); sh.position.z = -1.05; g.add(sh); g.rotation.y = Math.atan2(dx, dz);
    for (const s of [-1, 1]) { const b = blade(CUT_GEO.fly, ARC, 0, { foe, fly: true }); b.scale.setScalar(2); lay(b, g.rotation.y, s * 0.55, 2); b.position.set(s * 2.3, 0.1, 0.5); g.add(b); }
    temp(g, life, (_, k) => { const f = now(), t = k * life, d = t - was; was = t; if (off < 0 && t > 0.05 && f.act?.key !== 'c') off = t; const u = off < 0 ? 0 : t - off;
      if (off < 0) at.set(f.x - dx * v * lag, f.y, f.z - dz * v * lag); else { at.x += dx * v * Math.exp(-u * 5.5) * d; at.z += dz * v * Math.exp(-u * 5.5) * d; }
      const up = ease(t / 0.1); g.position.set(at.x, at.y + 0.06 - 1.5 * (1 - up) - 5.5 * u * u, at.z); sh.rotation.x = -0.5 * (1 - up) + Math.min(0.75, u * 2.4); g.children.forEach((b, i) => i && set(b, 'uFade', (1 - ease(u / 0.25)) * 0.5));
      if (d > 0 && u < 0.3) { emit(6, Math.random() < 0.3 ? GOLD : WATER, { at: [at.x - dx, at.y + 0.3, at.z - dz], box: 0.7, speed: [0.5, 4], up: true, life: [0.4, 0.9], size: [0.06, 0.2], g: 9 }); emit(2, FOAM, { at: [at.x + dx * 1.2, at.y + 0.15, at.z + dz * 1.2], box: 0.6, v: [0, 2, 0], speed: [0.5, 2], life: [0.3, 0.6], size: [0.3, 0.7], g: 4 }); } });
  };

  const MATTER = { thuy: WATER, hoa: INK, ho: EMBER };

  // Hổ mực vồ từ bên này sang bên kia theo hướng s, vừa vồ vừa lao tới theo hướng d, chạm đất thì vỡ thành mực
  const pounce = (foe, e, d, s, alt) => { const o = inked('tiger', { foe, alt }), R = KITS.hoa.z.range, at = (k, v) => { const u = 1 - (1 - k) ** 1.8; return v.set(e.x + d[0] * (1 + R * 0.62 * u) + s[0] * (5.6 * u - 2.9), Math.max(0, e.y) + 0.95 + 1.35 * S(PI * Math.min(1, u * 1.05)), e.z + d[1] * (1 + R * 0.62 * u) + s[1] * (5.6 * u - 2.9)); }, q = V();
    o.rotation.order = 'YXZ'; let was = 0; temp(o, 0.66, (_, k) => { at(k, o.position); at(k + 0.02, q).sub(o.position); o.rotation.set(-Math.atan2(q.y, Math.hypot(q.x, q.z)) * 0.8, Math.atan2(q.x, q.z), 0); o.scale.setScalar(1.55 * (0.45 + 0.55 * ease(k / 0.12))); set(o, 'uT', k * 0.66); set(o, 'uQ', 1.4 - 3 * k); set(o, 'uFade', 1 - ease((k - 0.66) / 0.34));
      if (k > was) { was = k; emit(k > 0.66 ? 9 : 4, INK, { at: [o.position.x, o.position.y, o.position.z], box: 0.9, v: [q.x * 40, 1, q.z * 40], speed: [0.5, 4], life: [0.3, 0.8], size: [0.08, 0.36], g: 12 }); } }); };
  // Hạc mực chở Họa Sư đi; tới nơi thì vỗ cánh bay vút lên rồi tan thành lông trắng
  const flight = (now, foe, e, to, T) => { const o = inked('crane', { foe }), life = T + 0.42, p0 = V(e.x, e.y, e.z), was = p0.clone(), h = V(0, 0, 1); let off = -1; o.scale.setScalar(1.65); o.rotation.order = 'YXZ'; if (to) h.set(to.x - e.x, 0, to.z - e.z).normalize();
    temp(o, life, (_, k) => { const f = now(), t = k * life, x = clamp(t / T); if (off < 0 && t > 0.04 && f.act?.key !== 'c') off = t; const u = off < 0 ? 0 : t - off;
      if (!u) { if (to) o.position.set(p0.x + (to.x - p0.x) * ease(x), p0.y + (to.y - p0.y) * x + 1.1 + 1.5 * S(PI * x), p0.z + (to.z - p0.z) * ease(x)); else o.position.set(f.x, f.y + 1.2, f.z); } else o.position.set(was.x + h.x * u * 5, was.y + 7 * u, was.z + h.z * u * 5);
      if (!u) { h.set(o.position.x - was.x, 0, o.position.z - was.z).lengthSq() > 1e-5 ? h.normalize() : h.set(S(o.rotation.y), 0, Math.cos(o.rotation.y)); was.copy(o.position); o.rotation.y = Math.atan2(h.x, h.z); } o.rotation.x = -1.1 * ease(u / 0.2); set(o, 'uT', t); set(o, 'uFade', 1 - ease((u - 0.08) / 0.32));
      emit(2, FOAM, { at: [o.position.x, o.position.y, o.position.z], box: 0.9, speed: [0.2, 1.2], life: [0.4, 0.9], size: [0.1, 0.26], g: 1.5 }); emit(3, INK, { at: [o.position.x, o.position.y - 0.2, o.position.z], box: 0.7, speed: [0.3, 2], life: [0.3, 0.7], size: [0.06, 0.24], g: 7 }); }); };

  // mỗi loại đạn: tạo hình một lần, rồi cập nhật mỗi khung
  const makeShot = {
    // Cá kiếm xé qua một lưỡi sóng. Trúng hay hết tầm thì đâm xuyên thêm một đoạn rồi tan thành nước
    blade: (s, foe) => { const g = new THREE.Group(), T = [-0.6, 0.55, 1.2][s.n ?? 0], big = s.n === 2 ? 1.3 : 1, fish = beast('sword', { foe }), b = blade(CUT_GEO.fly, ARC, 0, { foe, fly: true }), q = 1.75 * big, born = U.uTime.value, v = V(s.vx, s.vy, s.vz); b.scale.setScalar(q); lay(b, Math.atan2(s.vx, s.vz), T, q); b.position.z = -0.9 * big; set(b, 'uFade', 0.85); g.add(b, fish);
      const side = [-1, 1, 0][s.n ?? 0]; fish.rotation.order = 'YXZ'; // lao từ hai bên và từ trên cao rồi mới nhập vào đường bay, nhìn từ sau lưng vẫn thấy cả thân cá chứ không chỉ thấy đuôi
      const spin = () => { const t = U.uTime.value - born, k = ease(t / 0.09), w = Math.exp(-t * 4.5); fish.scale.setScalar(1.5 * big * (0.25 + 0.75 * k)); fish.position.set((side || 0.9) * 1.9 * w * Math.cos(t * 6), (side ? 0.5 : 2.4) * w, 0.4 - 1.6 * (1 - k)); fish.rotation.set((side ? 0.1 : 0.55) * w, -(side || 0.6) * 0.95 * w, side * -0.5); };
      const bye = () => { const p = g.position.clone(); temp(g, 0.26, (o, k) => { o.position.copy(p).addScaledVector(v, 0.13 * (1 - (1 - k) ** 2)); set(fish, 'uFade', 1 - k); set(b, 'uFade', 0.85 * (1 - k)); }); emit(16, WATER, { at: [p.x, Math.max(p.y, 0.1), p.z], box: 0.5, v: [s.vx * 0.25, 2, s.vz * 0.25], speed: [1, 4], life: [0.3, 0.7], size: [0.06, 0.2], g: 11 }); };
      return { g, spin, bye, trail: () => { const p = [g.position.x, g.position.y, g.position.z], w = (Math.random() - 0.5) * 2.6 * big, c = Math.cos(g.rotation.y); p[0] += c * w * Math.cos(T); p[1] += w * S(T); p[2] -= S(g.rotation.y) * w * Math.cos(T); emit(2, SPRAY, { at: p, box: 0.15, v: [s.vx * 0.35, 0.5, s.vz * 0.35], speed: [0, 1.5], life: [0.15, 0.35], size: [0.4, 1], g: 6 }); emit(2, WATER, { at: p, box: 0.2, speed: [0, 1.5], life: [0.3, 0.6], size: [0.05, 0.14], g: 9 }); } }; },
    // Trăng khuyết xoay tít như lưỡi hái ném đi rồi quay về; mặt phẳng xoay ngả về phía người nhìn để luôn thấy trọn vầng trăng
    moon: (s, foe) => { const g = new THREE.Group(), T = new THREE.Group(), o = celestial('moon', { foe }), b = blade(CUT_GEO.ring, ARC, 2, { foe, fly: true }), born = U.uTime.value; let n = 0; T.rotation.x = 0.88; o.scale.setScalar(0.95); b.scale.setScalar(2.25); b.rotation.x = PI / 2; set(b, 'uFade', 0.6); T.add(o, b); g.add(T);
      return { g, lens: 1.7, spin: () => { const t = U.uTime.value - born; o.rotation.z = -t * 21; b.rotation.y = t * 9; T.scale.setScalar(0.35 + 0.65 * ease(t / 0.12)); }, trail: () => { const p = [g.position.x, g.position.y, g.position.z], w = Math.random() * 6.3; emit(3, SPARK, { at: [p[0] + S(w) * 1.7, p[1] + 0.4, p[2] + Math.cos(w) * 1.7], box: 0.25, v: [Math.cos(w) * 9, 0.5, -S(w) * 9], speed: [0.5, 3], life: [0.16, 0.4], size: [0.4, 1.2], g: 2 }); emit(2, STAR, { at: p, box: 1.1, speed: [0, 1], life: [0.4, 0.9], size: [0.08, 0.24], g: 0 }); if (g.position.y < 1.9 && n++ % 6 === 0) { const c = now.shots.find((q) => q.id === s.id) ?? s; gash('ho', { x: p[0], y: 0, z: p[2] }, c.vx, c.vz, 2.6, 0.7, 1.4); emit(4, SHARD, { at: [p[0], 0.1, p[2]], box: 0.4, v: [0, 4, 0], speed: [1, 4], up: true, life: [0.4, 0.8], size: [0.1, 0.3], g: 20 }); } } }; },
    lob: () => { const g = new THREE.Group(), b = new THREE.Mesh(GEO.ball, mat('ink')); b.scale.setScalar(0.62); const c = blade(CUT_GEO.fly, ARC, 1, { fly: true }); c.scale.setScalar(1.5); c.position.z = -0.9; g.add(b, c); return { g, spin: () => { const q = 0.1 * S(U.uTime.value * 31); b.scale.set(0.62 + q, 0.62 - q, 0.62); c.rotation.z = U.uTime.value * 16; }, trail: () => { const at = [g.position.x, g.position.y, g.position.z]; emit(4, INK, { at, box: 0.3, speed: [0, 1.6], life: [0.4, 0.9], size: [0.1, 0.34], g: 9 }); emit(2, FLICK, { at, box: 0.3, speed: [1, 4], life: [0.2, 0.4], size: [0.6, 1.4], g: 6 }); } }; },
    wave: (s, foe) => { const g = new THREE.Group(), pod = [-3.4, 3.1, -5.2, -1.3, 1.2, 5.1].map((x, i) => { const o = beast(i < 2 ? 'shark' : 'sword', { foe }); o.position.x = x; o.scale.setScalar(i < 2 ? 0.95 : 1.2); g.add(o); return o; }); // hai cá mập rẽ sóng, bốn cá kiếm nhảy; giữ thấp để vẫn thấy là nhảy qua được, và mũi cá không chìa quá xa trước chỗ trúng đòn
      const spin = () => pod.forEach((o, i) => { const h = U.uTime.value * (i < 2 ? 5 : 7.5) + i * 2.1; o.position.y = i < 2 ? 0.5 + 0.14 * S(h) : 0.3 + 0.65 * S(h); o.position.z = -0.9 + 0.3 * S(h * 0.7); o.rotation.set(-(i < 2 ? 0.14 : 0.6) * Math.cos(h), i < 2 ? 0 : 0.35 * S(h * 0.5 + i), 0); });
      g.add(glow(GEO.wave, 4, { foe })); if (foe) { const l = glow(GEO.beam, 12, { foe }); l.scale.set(F.half * 2, 1, 0.5); l.position.set(0, 0.06, 0.5); set(l, 'uQ', 1); g.add(l); } return { g, spin, trail: () => { const a = g.rotation.y, u = (Math.random() - 0.5) * F.half * 2; emit(5, Math.random() < 0.4 ? GOLD : FOAM, { at: [g.position.x + Math.cos(a) * u, 0.9, g.position.z - S(a) * u], box: 0.5, v: [S(a) * 9, 2.5, Math.cos(a) * 9], speed: [0, 2], life: [0.4, 0.9], size: [0.08, 0.4], g: 9 }); } }; },
    void: (s) => { const g = new THREE.Group(), h = aHole(); h.scale.setScalar((s.r * 0.72) / 0.155); g.add(h); return { g, lens: s.r * 2.2, trail: () => emit(5, Math.random() < 0.5 ? STAR : EMBER, { at: [g.position.x, g.position.y, g.position.z], inward: s.r * 2.6, life: [0.3, 0.55], size: [0.08, 0.26] }) }; },
  };
  // Mặt trời nhỏ kèm tán lửa. set(cỡ, độ nóng)
  const CORE = 2.8, SUN = KITS.ho.v.high + 0.9, star = (foe) => { const g = new THREE.Group(), o = celestial('sun', { foe }), c = celestial('corona', { foe }); g.add(c, o); return { g, set: (k, hot) => { o.scale.setScalar(Math.max(0.01, k)); c.scale.setScalar(Math.max(0.03, k * 3.3)); o.rotation.y = U.uTime.value * 0.7; set(o, 'uQ', hot); set(c, 'uQ', hot); } }; };
  // Mầm hình lấy theo chỗ đứng, nên vòi lúc quấy và lúc siết là cùng một con
  const grip = (q, foe) => { const o = beast('arms', { foe, r: q.r * 1.02 }); set(o, 'uSeed', Math.abs(q.x * 7.3 + q.z * 3.1) % 9); return o; };
  const makeZone = {
    whirl: (q, foe) => { const g = new THREE.Group(), d = decal(0, q.r, foe), f = glow(GEO.funnel, 9), arms = grip(q, foe), end = q.life / TICK; d.position.y = 0.05; g.add(d, f, arms); return { g, up: (t) => { const k = ease(t / 0.35), out = 1 - ease((t - end + 0.12) / 0.12); f.scale.set(q.r * 0.62, 2.2 * k + 0.01, q.r * 0.62); f.rotation.y = -t * 5; set(f, 'uFade', out * 0.7); set(d, 'uFade', out); set(d, 'uT', t); set(arms, 'uT', t); set(arms, 'uQ', ease(t / 0.3) + ease((t - end + 0.13) / 0.13)); }, trail: () => { const a = Math.random() * 6.3; emit(2, Math.random() < 0.35 ? GOLD : WATER, { at: [q.x + Math.cos(a) * q.r * 0.8, q.y + 0.3, q.z + S(a) * q.r * 0.8], v: [-S(a) * 7, 3, Math.cos(a) * 7], speed: [0, 1], life: [0.4, 0.8], size: [0.06, 0.18], g: 3 }); } }; },
    // Cá voi húc từ dưới mặt trống lên, cõng người trúng đòn trên mõm bay vòng qua đỉnh rồi đâm đầu xuống. Mõm đi theo leap() của phần luật nên luôn khớp chỗ người bị cõng
    whale: (q, foe) => {
      const g = new THREE.Group(), d = decal(1, q.r, foe), w = beast('whale', { foe }), side = V(q.sx, 0, q.sz), F = V(-q.sz, 0, q.sx), Z = V(), Y = V(), X = V(), M = new THREE.Matrix4(), air = KITS.thuy.v.air / TICK; if (F.x * S(view) + F.z * Math.cos(view) > 0) F.negate(); d.position.y = 0.05; d.rotation.y = view + 0.5; w.visible = false; g.add(d, w);
      return { g, up: (t) => {
        const u = t - q.delay / TICK; set(d, 'uQ', t / (q.delay / TICK)); set(d, 'uT', t); set(d, 'uFade', 1 - ease((u - 0.1) / 0.5)); if (u < -0.07) return;
        const k = clamp(u / air), [s, h] = leap(k), th = 0.06 + 2.7 * ease((k - 0.16) / 0.84), roll = -0.7 + 1.3 * ease(k), bend = -0.8 + 2 * ease(k / 0.75);
        Z.set(0, Math.cos(th), 0).addScaledVector(side, S(th)); Y.set(0, S(th), 0).addScaledVector(side, -Math.cos(th)).multiplyScalar(Math.cos(roll)).addScaledVector(F, S(roll)); X.crossVectors(Y, Z); w.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
        w.position.copy(side).multiplyScalar(s).setY(h + 0.75 + Math.min(0, u) * 90).addScaledVector(Z, -5.5 + Math.max(0, u - air) * 17).addScaledVector(Y, 1.17 * bend).addScaledVector(F, -0.35); w.visible = true; set(w, 'uT', u); set(w, 'uQ', bend);
      }, trail: () => { if (w.visible) for (let i = 0; i < 3; i++) { X.copy(Z).multiplyScalar((Math.random() - 0.6) * 9).add(w.position); if (X.y > 0.2) emit(3, Math.random() < 0.6 ? WATER : FOAM, { at: [q.x + X.x, X.y, q.z + X.z], box: 1.5, v: [Z.x * 3, Z.y * 3, Z.z * 3], speed: [0.5, 3], life: [0.4, 0.9], size: [0.08, 0.36], g: 13 }); } else { const a = Math.random() * 6.3, r = q.r * 0.8; emit(2, WATER, { at: [q.x + S(a) * r, q.y + 0.1, q.z + Math.cos(a) * r], box: 0.2, v: [0, 2.6, 0], speed: [0, 0.6], life: [0.3, 0.6], size: [0.1, 0.26], g: 0 }); } } };
    },
    // chỉ vẽ mặt ngoài: máy quay hay lọt vào trong khối, nhìn từ trong phải thấy xuyên ra
    // V của Họa Sư: rồng được vẽ dần thành vòng cuộn trên đất, vẽ xong thì bật dậy quấn lấy địch nhấc lên, điểm mắt, rồi ấn son nện xuống
    dragon: (q, foe) => { const L = {}, g = new THREE.Group(), d = decal(2, q.r, foe), b = glow(GEO.seal, 7, { solid: true, seed: 1.3 }), o = inked('dragon', { foe }), h = inked('head', { foe }), w = q.delay / TICK, end = w + KITS.hoa.v.air / TICK, p = V(), n = V(); d.position.y = 0.05; b.scale.set(q.r, q.r * 0.85, q.r); b.material.side = THREE.FrontSide; g.add(d, b, o, h); let tip = null;
      return { g, up: (t) => { const u = clamp((t - w) / (end - w)), k = clamp((t - end + 0.24) / 0.24), rise = ease(u / 0.42), out = 1 - ease((t - end + 0.04) / 0.4), draw = clamp((t / w) * 1.04); // ấn chỉ vẽ mặt ngoài: máy quay hay lọt vào trong khối
        b.visible = k > 0; b.position.y = 46 * (1 - k * k); set(d, 'uQ', t / end); set(b, 'uQ', ease((t - end - 0.32) / 0.5) * 1.1); if (t > end) set(d, 'uFoe', 0);
        set(o, 'uT', t); set(o, 'uR', q.r * 0.88 + (2.8 - q.r * 0.88) * rise); set(o, 'uH', 4.6 * rise * (1 - 0.85 * ease((t - end + 0.05) / 0.12))); set(o, 'uTurn', -view - 2.4 - 8.5 * u * u - 0.9 * u); set(o, 'uDraw', draw); set(o, 'uFade', out); o.visible = h.visible = out > 0.01;
        coil(o, Math.min(draw, 1), p); coil(o, Math.min(draw, 1) - 0.02, n); h.position.copy(p); tip = V(q.x + p.x, q.y + p.y, q.z + p.z); n.sub(p).negate().normalize(); n.x -= p.x * 0.22 * rise; n.z -= p.z * 0.22 * rise; h.up.set(0, 1, 0); h.lookAt(n.multiplyScalar(4).add(tip)); h.scale.setScalar(1.8 * ease((t - w * 0.8) / (w * 0.2)) + 0.001); set(h, 'uFade', out); const eye = ease((u - 0.5) / 0.08); set(h, 'uEye', eye);
        if (eye > 0 && !L.eye && t < end) { L.eye = true; flash(tip.x, tip.y + 0.4, tip.z, 2.6); emit(26, EMBER, { at: [tip.x, tip.y + 0.4, tip.z], speed: [2, 7], life: [0.25, 0.6], size: [0.08, 0.24], g: 2 }); } },
      trail: () => { if (tip && o.visible) emit(5, INK, { at: [tip.x, tip.y + 0.1, tip.z], box: 0.35, v: [0, 1.5, 0], speed: [0.5, 3], life: [0.3, 0.7], size: [0.08, 0.34], g: 10 }); } }; },
    // Vũng mực và khóm trúc: măng đâm vọt lên cao, một lát sau rút còn ngang bụng để không che tầm nhìn
    pool: (q, foe) => { const g = new THREE.Group(), d = decal(3, q.r, foe), o = inked('bamboo', { foe, r: q.r }), end = q.life / TICK; g.add(d, o); return { g, lift: 0.045, up: (t) => { const out = ease((t - end + 0.8) / 0.8); set(d, 'uT', t); set(d, 'uFade', 1 - out); set(o, 'uQ', t / 0.34); set(o, 'uH', 1.1 - 0.78 * ease((t - 0.8) / 0.5)); set(o, 'uFade', 1 - out); } }; },
    // Hệ hành tinh: lõi treo trên đầu để không che người bị hút vào giữa. Bốn hành tinh quay quanh trên bốn mặt phẳng nghiêng khác nhau, sắp hết thì cùng rơi vào tâm
    field: (q, foe) => { const g = new THREE.Group(), d = decal(4, q.r, foe), h = aHole(), Y = CORE, C = V(q.x, q.y + Y, q.z), end = q.life / TICK; d.position.y = 0.05; h.position.y = Y; g.add(d, h);
      const orbs = [['lava', 0.62, 1.9, 0.5, 0.2, 0], ['shell', 0.4, 2.9, -0.55, 0.35, 2.3], ['jade', 0.98, 4.2, 0.2, -0.3, 4.1], ['gold', 0.66, 5.8, -0.16, 0.22, 1.2]].map(([kind, size, R, tx, tz, a0]) => { const T = new THREE.Group(), W = new THREE.Group(), o = celestial(kind, { foe }), l = celestial('orbit', { foe }); T.rotation.set(tx, 0, tz); T.position.y = Y; o.scale.setScalar(size); o.material.uniforms.uC.value.copy(C); if (kind === 'gold') { const e = celestial('halo'); e.rotation.x = 0.5; o.add(e); } W.add(o, l); T.add(W); g.add(T); return { W, o, l, R, a0, w: 7.5 / R ** 0.75 }; });
      return { g, lens: q.r * 0.45, lensY: Y, up: (t) => { const k = ease(t / 0.3), fall = clamp((t - end + 0.42) / 0.42) ** 2, out = t > end ? 0 : 1; h.scale.setScalar((0.55 / 0.155) * k * (1 + 0.5 * fall) * out + 0.01); set(d, 'uT', t); set(d, 'uFade', k * out); g.visible = !!out; for (const o of orbs) { const R = o.R * (0.3 + 0.7 * k) * (1 - 0.94 * fall) + 0.01; o.W.rotation.y = o.a0 + o.w * (t + 1.2 * fall); o.o.position.x = R; o.o.rotation.y = t * 1.7; o.l.scale.setScalar(R); } }, trail: () => { emit(2, STAR, { at: [q.x, q.y + Y, q.z], inward: q.r * 0.9, life: [0.5, 0.9], size: [0.06, 0.2] }); const o = orbs[(Math.random() * 4) | 0]; o.o.getWorldPosition(dir); emit(2, EMBER, { at: [dir.x, dir.y, dir.z], box: 0.3, speed: [0, 1], life: [0.3, 0.7], size: [0.08, 0.24], g: 0 }); } }; },
    // Ngôi sao trên tay Hố Đen: phình dần trong lúc địch bị cuốn quay quanh, rồi sụp thành một điểm ngay trước khi nổ
    nova: (q, foe) => { const s = star(foe), air = KITS.ho.v.air / TICK, y = SUN - q.y; s.g.position.y = y; const g = new THREE.Group(); g.add(s.g);
      return { g, lens: 2.4, lensY: y, up: (t) => { const u = t / air, end = clamp((u - 0.88) / 0.12); s.set((1 + 0.35 * u + 0.05 * S(t * 40) * u) * (1 - 0.95 * end * end), Math.max(u * 0.7, end)); g.visible = u < 1; }, trail: () => { emit(3, EMBER, { at: [q.x, SUN, q.z], inward: 3.4, life: [0.25, 0.5], size: [0.1, 0.3] }); const d = now.f[1 - q.by]; if (d.force?.ride === q.id) emit(5, Math.random() < 0.5 ? SPARK : EMBER, { at: [d.x, d.y + 0.9, d.z], box: 0.35, v: [(q.x - d.x) * 3, 0, (q.z - d.z) * 3], speed: [0, 2], life: [0.2, 0.5], size: [0.2, 0.6], g: 0 }); }, bye: () => { const p = g.position.clone(); if (g.visible) temp(g, 0.25, (o, k) => { o.position.copy(p); s.set(1 * (1 - k), 0); }); else free(g); } }; },
  };

  const face = (g, v) => { if (v.lengthSq() > 1e-6) { v.add(g.position); g.up.set(0, 1, 0); g.lookAt(v); } };
  const dir = V(), lenses = [];

  function entity(key, make, e, foe, pos) {
    let L = live.get(key); if (!L) { L = make(e, foe); live.set(key, L); scene.add(L.g); }
    L.seen = true; L.g.position.set(pos.x, pos.y + (L.lift ?? 0), pos.z); return L;
  }

  return {
    emit, ring, flash, lenses, setPx: (px) => { parts.uniforms.uPx.value = px; }, look: (yaw) => { view = yaw + PI; },
    // Vị trí giữa hai nhịp suy từ vận tốc, để mượt trên màn hình 144 Hz
    sync(m, me, back, dt, real = dt) {
      now = m; lenses.length = 0; for (const L of live.values()) L.seen = false;
      const busy = m.phase === 'cut', b = busy ? 0 : back; lag = b;
      for (const s of m.shots) { const L = entity('s' + s.id + s.kind + s.by, makeShot[s.kind], s, s.by !== me, { x: s.x - s.vx * b, y: s.y - s.vy * b, z: s.z - s.vz * b }); face(L.g, dir.set(s.vx, s.kind === 'wave' ? 0 : s.vy, s.vz)); L.spin?.(); if (dt > 0) L.trail?.(); if (L.lens) lenses.push([L.g.position.clone(), L.lens]); if (s.by !== me && ['void', 'lob'].includes(s.kind) && !L.halo) { L.halo = glow(GEO.quad, 15); L.halo.scale.setScalar(Math.max(s.r, 0.5) * 2); L.g.add(L.halo); } }
      for (const q of m.zones) { const L = entity('q' + q.id + q.kind + q.by, makeZone[q.kind], q, q.by !== me, q); L.up((q.t - b * TICK) / TICK); if (dt > 0) L.trail?.(); if (L.lens) lenses.push([V(q.x, q.y + L.lensY, q.z), L.lens]); }
      for (const [k, L] of live) if (!L.seen) { live.delete(k); L.bye && !busy ? L.bye() : free(L.g); }
      // chiêu đang gồng
      m.f.forEach((f, i) => {
        const a = f.id === 'ho' && f.act?.key === 'v' && f.act.t >= KITS.ho.v.wind ? null : f.act, foe = i !== me, key = a && f.id + a.key; if (winds[i] && winds[i].key !== key) { free(winds[i].o); winds[i] = null; }
        if (!a || busy) return; const put = (o) => { winds[i] = { key, o }; scene.add(o); return o; }, W = winds[i]?.o, t = a.t / TICK;
        if (key === 'thuyx' && a.spot && !foe) { const o = W ?? put(decal(8, a.r)); set(o, 'uR', a.r); o.position.set(a.spot.x, a.spot.y + 0.06, a.spot.z); }
        else if (key === 'hov') { const o = W ?? put((() => { const g = new THREE.Group(), s = star(foe); g.add(decal(7, KITS.ho.v.r, foe), s.g); g.userData.set = s.set; return g; })()), k = t / (KITS.ho.v.wind / TICK), y = 2.4 + (SUN - f.y - 2.4) * ease(k); o.position.set(f.x, f.y + 0.06, f.z); set(o.children[0], 'uQ', k); o.children[1].position.y = y; o.userData.set(0.12 + 0.88 * k * k, 0); if (dt > 0) { emit(4, k > 0.6 ? STAR : EMBER, { at: [f.x, f.y + y, f.z], inward: 5, life: [0.25, 0.5], size: [0.06, 0.2] }); const w = Math.random() * 6.3, R = KITS.ho.v.r * 0.9; emit(2, SHARD, { at: [f.x + S(w) * R, f.y + 0.2, f.z + Math.cos(w) * R], box: 0.3, v: [-S(w) * 9, 4, -Math.cos(w) * 9], speed: [0, 1], life: [0.4, 0.7], size: [0.1, 0.3], g: 4 }); } }
        else if (a.key === 'f') { // báo hướng của đòn mở F
          const k = clamp(t / (RULES.ult.wind / TICK)), o = W ?? put(glow(GEO.beam, 12, { foe, seed: 1 })), d = f.id === 'thuy' ? [a.flat?.[0] ?? 0, 0, a.flat?.[1] ?? 1] : a.dir ?? [0, 0, 1], K = KITS[f.id].f; o.scale.set(f.id === 'thuy' ? K.half * 2 : f.id === 'hoa' ? K.half * 2.4 : K.r * 1.6, 1, K.range * (0.3 + 0.7 * k)); o.position.set(f.x, f.id === 'thuy' ? 0.08 : f.y + 1.1, f.z); dir.set(...d); face(o, dir); set(o, 'uQ', (foe ? 0.35 : 0.16) * (0.4 + k)); if (dt > 0) emit(3, f.id === 'thuy' ? GOLD : f.id === 'hoa' ? INK : STAR, { at: [f.x, f.y + 1.1, f.z], inward: 2.4, life: [0.2, 0.4], size: [0.05, 0.16] }); }
      });
      for (let i = temps.length - 1; i >= 0; i--) { const T = temps[i]; T.t += T.raw ? real : dt; if (T.t < 0) continue; T.o.visible = true; T.fn?.(T.o, clamp(T.t / T.life)); if (T.t >= T.life) { free(T.o); temps.splice(i, 1); } }
      if (!busy) rings.forEach((r, i) => { r.t += dt; const q = U.uRing.value[i]; q.z = r.t * 26; q.w = r.t < 1.6 ? r.p * Math.exp(-r.t * 2.6) : 0; });
    },
    // Hình bắn ra một lần theo sự kiện của nhịp vừa chạy
    on(e, m, me) {
      const f = e.by != null ? m.f[e.by] : null, now = () => m.f[e.by], // chơi online, mỗi lần tua lại là m.f được thay mới, nên hình bám nhân vật phải hỏi lại chứ không giữ f
        id = f?.id, foe = e.by !== me, matter = MATTER[id], p = [e.x, (e.y ?? 0) + 1, e.z];
      if (e.t === 'slash') { // đánh thường: phải, trái, xoay người, bổ dọc
        const yaw = f.yaw + PI, dx = S(yaw), dz = Math.cos(yaw), R = RULES.atk.range + 0.25;
        const K = [{ tilt: -0.4, flip: -1 }, { tilt: -0.34, flip: 1 }, { tilt: 0.16, flip: -1, geo: 'ring', sweep: 0.55, life: 0.42 }, { tilt: PI / 2, flip: 1, geo: 'wide', r: R * 1.12, life: 0.46 }][e.n]; lean[e.by] = K.tilt; cut(id, foe, e, yaw, { r: R, follow: now, ...K });
        spray(id, 9, [e.x + dx * 1.8, e.y + 1.2, e.z + dz * 1.8], [dx * 5 - dz * 7 * K.flip * (e.n === 3 ? 0 : 1), e.n === 3 ? -3 : 1, dz * 5 + dx * 7 * K.flip * (e.n === 3 ? 0 : 1)]);
        if (e.n === 3) { const q = { x: e.x + dx * 2.4, y: e.y, z: e.z + dz * 2.4 }; gash(id, { x: e.x + dx * 0.9, y: e.y, z: e.z + dz * 0.9 }, dx, dz, 3.8, 1.2); if (e.y < 0.4) { crack(id, q, 2.1, 2.6); shards(14, q, 0.8); ring(q.x, q.z, 0.9); } }
      } else if (e.t === 'arc') { // bạch hổ rồi hắc hổ, mỗi con vồ chéo một bên
        const yaw = e.yaw + PI, dx = S(yaw), dz = Math.cos(yaw), fl = e.n ? 1 : -1, sx = dz * fl, sz = -dx * fl, R = KITS.hoa.z.range; lean[e.by] = e.n ? 0.27 : -0.27;
        cut(id, foe, e, yaw, { r: R, tilt: lean[e.by], flip: fl, geo: 'arc', life: 0.5, sweep: 0.3, echo: false }); pounce(foe, e, [dx, dz], [sx, sz], e.n);
        for (let i = -5; i <= 5; i++) { const a = yaw + i * 0.2, u = S(a), w = Math.cos(a); emit(3, FLICK, { at: [e.x + u * R * 0.8, e.y + 1.1 + i * 0.32 * fl, e.z + w * R * 0.8], box: 0.5, v: [u * 8 - w * 13 * fl, 2, w * 8 + u * 13 * fl], speed: [0, 5], life: [0.25, 0.6], size: [1, 2.8], g: 9 }); emit(5, INK, { at: [e.x + u * R * 0.76, e.y + 1.1, e.z + w * R * 0.76], box: 0.8, v: [u * 8, 2.5, w * 8], speed: [0, 5], life: [0.4, 0.9], size: [0.07, 0.34], g: 12 }); }
        for (const i of [-1, 0, 1]) gash(id, { x: e.x + dx * (R * 0.52 + i * 0.62) - sx * R * 0.4, y: e.y, z: e.z + dz * (R * 0.52 + i * 0.62) - sz * R * 0.4 }, sx + dx * 0.25, sz + dz * 0.25, R * 0.8, 0.62, 2.6, 0.06); // ba vết vuốt cào song song
      } else if (e.t === 'slice') { // nhát cắt trong lòng xoáy nước hoặc trường hấp dẫn
        lean[e.by] = (Math.random() - 0.5) * 2; if (e.kind === 'field') { emit(26, EMBER, { at: [e.x, e.y + CORE, e.z], inward: 3.2, life: [0.2, 0.45], size: [0.08, 0.26] }); return; }
        for (let i = 0; i < 2; i++) cut(id, foe, e, Math.random() * 6.3, { r: e.r * 0.95 * (1 - i * 0.15), tilt: (Math.random() - 0.5) * 0.7, flip: 1, geo: 'wide', y: 0.5 + i * 0.9, life: 0.36, delay: i * 0.05, echo: false }); spray(id, 10, [e.x, e.y + 1.2, e.z], [0, 3, 0], 1.4);
      } else if (e.t === 'line') {
        const yaw = Math.atan2(e.dir[0], e.dir[2]), y0 = e.y - 1.2, P = (d) => ({ x: e.x + e.dir[0] * d, y: Math.max(0, y0 + e.dir[1] * d), z: e.z + e.dir[2] * d }), steps = [2, 7, 12, 17, 22, 27, 32, 37].map(P).filter((q) => Math.hypot(q.x, q.z) < RULES.radius + 1); lean[e.by] = 1.3;
        steps.forEach((q, i) => { cut(id, foe, q, yaw, { r: 4.6 + i * 0.5, tilt: PI / 2 + (i % 2 ? 0.25 : -0.25), flip: 1, geo: 'wide', y: 1.8, life: 0.6, sweep: 0.28, delay: i * 0.028, echo: i < 3 }); emit(16, FLICK, { at: [q.x, q.y + 1.4, q.z], box: 1.6, v: e.dir.map((v) => v * 22), speed: [0, 8], life: [0.25, 0.6], size: [1, 3], g: 4 }); emit(26, INK, { at: [q.x, q.y + 1, q.z], box: 1.8, v: [e.dir[0] * 8, 4, e.dir[2] * 8], speed: [0, 5], life: [0.5, 1.1], size: [0.08, 0.4], g: 11 }); });
        if (Math.abs(e.dir[1]) < 0.35) { const q = { x: e.x, y: y0, z: e.z }; gash(id, q, e.dir[0], e.dir[2], e.len, KITS.hoa.f.half * 2, 3.6); wall(q, e.len, 5.5, 1.1, foe, { yaw }); if (y0 < 0.4) { crack(id, P(4), 4, 3); ring(e.x, e.z, 0.7); } }
      } else if (e.t === 'land') {
        const q = [e.x, e.y + 0.3, e.z];
        if (e.kind === 'whale') { lean[e.by] = 1.3; for (let i = 0; i < 3; i++) cut(id, foe, e, i * 2.1 + 0.5, { r: 3.6 + i * 0.35, tilt: PI / 2 + (i % 2 ? 0.35 : -0.35), flip: -1, geo: 'wide', y: 1.6, life: 0.5, sweep: 0.34, delay: 0.03 + i * 0.045 }); crack(id, e, e.r * 1.1, 3.4); shards(30, e, 1.1); spray(id, 30, q, [0, 11, 0], 1.6);
          emit(120, WATER, { at: q, box: 1.4, v: [0, 9, 0], speed: [1, 6], up: true, life: [0.6, 1.3], size: [0.05, 0.2], g: 16 }); emit(80, GOLD, { at: q, box: 1.4, v: [0, 8, 0], speed: [1, 7], up: true, life: [0.8, 1.7], size: [0.06, 0.18], g: 7 }); emit(36, FOAM, { at: q, box: 1.6, v: [0, 3, 0], speed: [1, 4], up: true, life: [0.5, 1], size: [0.5, 1.1], g: 2 }); ring(e.x, e.z, 1.3); }
        else if (e.kind === 'slam') { lean[e.by] = 1.5; crack(id, e, e.r * 1.8, 4.6); shards(70, e, 1.8); for (let i = 0; i < 3; i++) cut(id, foe, e, i * 2.1, { r: e.r * (1.25 - i * 0.22), tilt: 0.16 * (i - 1), flip: i % 2 ? 1 : -1, geo: 'ring', y: 0.35 + i * 0.7, life: 0.55, sweep: 0.4, delay: i * 0.03 }); spray(id, 46, q, [0, 8, 0], 2);
          for (let i = 0; i < 10; i++) { const a = i * 0.628, c = S(a), z = Math.cos(a); emit(15, WATER, { at: [e.x + c * 1.4, 0.3, e.z + z * 1.4], box: 0.5, v: [c * 8, 7, z * 8], speed: [1, 5], up: true, life: [0.5, 1.2], size: [0.07, 0.3], g: 17 }); emit(5, FOAM, { at: [e.x + c * 1.8, 0.3, e.z + z * 1.8], box: 0.6, v: [c * 6, 2, z * 6], speed: [1, 3], up: true, life: [0.4, 0.9], size: [0.6, 1.4], g: 2 }); }
          emit(60, GOLD, { at: q, box: 1.4, v: [0, 9, 0], speed: [2, 8], up: true, life: [0.8, 1.7], size: [0.06, 0.18], g: 8 }); ring(e.x, e.z, 2.6); }
        else if (e.kind === 'field') { const c = [e.x, e.y + CORE, e.z]; lean[e.by] = 0.6; pop(...c, 1.3); flash(...c, 5); const o = celestial('shock', { foe }); o.position.set(...c); o.rotation.set(0.25, 0, 0.18); o.scale.setScalar(e.r * 1.15); temp(o, 0.45, (_, k) => set(o, 'uQ', 0.05 + 0.95 * (1 - (1 - k) ** 2.5))); // bốn hành tinh đâm sầm vào nhau
          emit(26, SHARD, { at: c, box: 0.5, v: [0, 2, 0], speed: [5, 13], life: [0.5, 1.1], size: [0.16, 0.5], g: 16 }); emit(70, EMBER, { at: c, speed: [4, 15], life: [0.3, 0.9], size: [0.08, 0.3], g: 5 }); emit(24, GOLD, { at: c, speed: [3, 9], life: [0.6, 1.3], size: [0.06, 0.2], g: 9 }); spray(id, 26, c, [0, 3, 0], 1.8); ring(e.x, e.z, 1.5); }
        else if (e.kind === 'nova') { const o = decal(7, e.r, foe); o.position.set(e.x, e.y + 0.06, e.z); temp(o, 0.3, (_, k) => { set(o, 'uQ', 1 + k); set(o, 'uR', e.r * (1 - 0.8 * k)); set(o, 'uFade', 1 - k); }); emit(50, STAR, { at: [e.x, SUN, e.z], inward: e.r, life: [0.25, 0.45], size: [0.1, 0.3] }); ring(e.x, e.z, 0.9); }
        else if (e.kind === 'burst') { // sao nổ trên đầu: vỏ sáng, hai vành va đập chéo nhau, tia toả xuống sân, để lại một đám tinh vân
          const c = [e.x, SUN, e.z]; lean[e.by] = 0.8; flash(...c, 5); const s = glow(GEO.ball, 8); s.position.set(...c); temp(s, 0.45, (_, k) => { s.scale.setScalar(0.4 + e.r * 0.95 * (1 - (1 - k) ** 3)); set(s, 'uFade', 0.4 * (1 - k) ** 2); });
          for (const [i, [rx, rz, R]] of [[0.16, 0.2, 1.7], [1.05, -0.55, 1.15]].entries()) { const o = celestial('shock', { foe }); o.position.set(...c); o.rotation.set(rx, 0, rz); o.scale.setScalar(e.r * R); temp(o, 0.8, (_, k) => set(o, 'uQ', 0.03 + 0.97 * (1 - (1 - k) ** 2.6)), { delay: i * 0.05 }); }
          for (let i = 0; i < 3; i++) { const o = celestial('cloud', { foe }), a = i * 2.1; o.position.set(c[0] + S(a) * 1.7, c[1] + 0.6 * i - 0.3, c[2] + Math.cos(a) * 1.7); temp(o, 1.5, (_, k) => { o.scale.setScalar(2.4 + 4.2 * (1 - (1 - k) ** 2)); set(o, 'uQ', k); }); }
          for (let i = 0; i < 7; i++) { const a = i * 0.898 + 0.3; gash(id, { x: e.x + S(a) * 1.4, y: 0, z: e.z + Math.cos(a) * 1.4 }, S(a), Math.cos(a), e.r * (0.6 + 0.25 * (i % 2)), 1.4, 3.4); }
          emit(110, EMBER, { at: c, speed: [6, 24], life: [0.4, 1], size: [0.06, 0.26], g: 5 }); emit(60, STAR, { at: c, speed: [5, 20], life: [0.5, 1.3], size: [0.1, 0.36], g: 0 }); spray(id, 60, c, [0, 0, 0], 3); crack(id, e, e.r * 0.8, 4.2); shards(40, e, 1.6); ring(e.x, e.z, 2.6); }
        else if (e.kind === 'dragon') { lean[e.by] = 0.9; emit(70, INK, { at: q, box: 2.2, v: [0, 8, 0], speed: [1, 6], up: true, life: [0.5, 1], size: [0.08, 0.36], g: 14 }); spray(id, 26, q, [0, 9, 0], 1.5); wall(e, e.r * 0.7, 2.6, 0.6, foe); ring(e.x, e.z, 1); }
        else if (e.kind === 'seal') { lean[e.by] = 1.5; wall(e, e.r * 1.9, 6.5, 1, foe); crack(id, e, e.r * 1.9, 4.4); shards(70, e, 1.9); for (let i = 0; i < 10; i++) { const a = i * 0.628; emit(5, FLICK, { at: [e.x + S(a) * e.r, 0.35, e.z + Math.cos(a) * e.r], box: 0.3, v: [S(a) * 13, 3, Math.cos(a) * 13], speed: [0, 3], life: [0.25, 0.55], size: [0.9, 2.2], g: 10 }); }
          emit(120, INK, { at: q, box: 1.5, speed: [5, 15], up: true, life: [0.5, 1.2], size: [0.08, 0.4], g: 14 }); emit(34, SMOKE, { at: q, box: 2.4, speed: [2, 6], up: true, life: [0.6, 1.2], size: [0.8, 1.7], g: 0 }); mark(2, e.r, e, 3, 2); ring(e.x, e.z, 2.6); }
        else if (e.kind === 'whirl') { lean[e.by] = -0.9; const a = grip(e, foe), t0 = (KITS.thuy.x.life) / TICK; a.position.set(e.x, e.y, e.z); temp(a, 0.62, (_, k) => { set(a, 'uT', t0 + k * 0.2); set(a, 'uQ', 2); a.position.y = e.y - e.r * 1.1 * ease((k - 0.42) / 0.58); }); for (let i = 0; i < 3; i++) cut(id, foe, e, i * 2.1, { r: e.r * (1.1 - i * 0.18), tilt: 0.25 * (i - 1), flip: 1, geo: 'ring', y: 0.4 + i * 1.0, life: 0.5, sweep: 0.4, delay: i * 0.035 }); spray(id, 36, q, [0, 9, 0], 1.6);
          emit(90, WATER, { at: q, box: 1, v: [0, 6, 0], speed: [2, 8], up: true, life: [0.5, 1.1], size: [0.07, 0.26], g: 14 }); emit(24, GOLD, { at: q, box: 1, v: [0, 6, 0], speed: [2, 6], up: true, life: [0.7, 1.4], size: [0.05, 0.16], g: 7 }); ring(e.x, e.z, 1.4); }
      } else if (e.t === 'blink') { // hai miệng lỗ sâu nối nhau bằng tấm lưới không gian bị kéo dài
        dir.set(e.x - e.from.x, e.y - e.from.y, e.z - e.from.z); const l = Math.max(1, dir.length()), yaw = Math.atan2(dir.x, dir.z); lean[e.by] = -0.35;
        const g = new THREE.Group(), w = celestial('worm', { foe, len: l + 1.2, r: 1.75 }); w.scale.z = l + 1.2; w.position.z = -0.6; g.add(w); g.position.set(e.from.x, e.from.y + 1.15, e.from.z); face(g, dir); temp(g, 0.62, (_, k) => set(w, 'uQ', k));
        for (const q of [e.from, e]) { pop(q.x, q.y + 1.1, q.z, 0.55); emit(30, STAR, { at: [q.x, q.y + 1, q.z], speed: [2, 9], life: [0.25, 0.6], size: [0.08, 0.28], g: 0 }); }
        cut(id, foe, e, yaw, { r: 2.6, tilt: -0.35, flip: -1, geo: 'wide', life: 0.3, echo: false }); gash(id, e.from, e.x - e.from.x, e.z - e.from.z, l, 1.1, 2.4); for (let i = 0; i < 7; i++) emit(5, SPARK, { at: [e.from.x + (e.x - e.from.x) * i / 6, e.from.y + 1.1 + (e.y - e.from.y) * i / 6, e.from.z + (e.z - e.from.z) * i / 6], box: 0.3, v: [(e.x - e.from.x) / l * 9, 0, (e.z - e.from.z) / l * 9], speed: [1, 5], life: [0.2, 0.5], size: [0.5, 1.6], g: 1 });
      } else if (e.t === 'emerge') { lean[e.by] = -0.3; wall(e, KITS.hoa.c.r, 2.4, 0.7, foe); cut(id, foe, e, f.yaw + PI, { r: KITS.hoa.c.r + 0.6, tilt: -0.2, flip: -1, geo: 'ring', y: 0.9, life: 0.5, sweep: 0.4 }); spray(id, 24, [e.x, e.y + 0.6, e.z], [0, 7, 0], 1.6); emit(60, INK, { at: [e.x, e.y + 0.2, e.z], box: 0.8, v: [0, 7, 0], speed: [1, 6], up: true, life: [0.5, 1], size: [0.08, 0.36], g: 15 }); emit(40, FOAM, { at: [e.x, e.y + 1.4, e.z], box: 0.8, v: [0, 3, 0], speed: [1, 5], life: [0.6, 1.3], size: [0.1, 0.28], g: 3 }); mark(6, KITS.hoa.c.r + 0.8, e, 0.8, 0.2); ring(e.x, e.z, 1); }
      else if (e.t === 'fire' && id === 'thuy' && e.key === 'z') { const K = [{ tilt: -0.42, flip: -1 }, { tilt: -0.36, flip: 1 }, { tilt: PI / 2, flip: 1, geo: 'wide' }][e.n], yaw = f.yaw + PI; lean[e.by] = K.tilt; cut(id, foe, e, yaw, { r: 2.8, follow: now, life: 0.3, ...K }); spray(id, 12, [e.x + S(yaw) * 2, e.y + 1.2, e.z + Math.cos(yaw) * 2], [S(yaw) * 12, 1, Math.cos(yaw) * 12], 1.2); }
      else if (e.t === 'fire' && id === 'thuy' && e.key === 'c') { const a = f.act?.flat ?? [S(f.yaw + PI), Math.cos(f.yaw + PI)]; lean[e.by] = 0.2; gash(id, e, a[0], a[1], KITS.thuy.c.dist, 1.7, 2.6); ride(now, foe, a); emit(30, FOAM, { at: p, box: 0.7, v: [-a[0] * 5, 1, -a[1] * 5], speed: [1, 4], life: [0.3, 0.7], size: [0.4, 1], g: 1 }); }
      else if (e.t === 'fire' && id === 'thuy' && e.key === 'v') { const yaw = f.yaw + PI; crack(id, { x: e.x + S(yaw) * 0.9, y: e.y, z: e.z + Math.cos(yaw) * 0.9 }, 1.9, 2.4); spray(id, 18, [e.x + S(yaw) * 0.9, e.y + 0.2, e.z + Math.cos(yaw) * 0.9], [0, 7, 0]); ring(e.x, e.z, 0.8); }
      else if (e.t === 'fire' && id === 'ho' && e.key === 'z') { const yaw = f.yaw + PI; lean[e.by] = -0.2; cut(id, foe, e, yaw, { r: 3.6, tilt: -0.22, flip: -1, geo: 'wide', life: 0.42 }); if (e.y < 0.4) { const q = { x: e.x + S(yaw) * 2.2, y: e.y, z: e.z + Math.cos(yaw) * 2.2 }; crack(id, q, 2.4, 2.8); shards(16, q, 0.9); } }
      else if (e.t === 'fire' && id === 'hoa' && (e.key === 'v' || e.key === 'x')) cut(id, foe, e, f.yaw + PI, { r: 4.4, tilt: e.key === 'v' ? PI / 2 : -0.5, flip: 1, geo: 'wide', life: 0.4, follow: now });
      else if (e.t === 'fire' && id === 'hoa' && e.key === 'c') { wall(e, 2, 2, 0.55, foe); flight(now, foe, { x: e.x, y: e.y, z: e.z }, f.act?.to, KITS.hoa.c.time / TICK); emit(60, INK, { at: p, box: 0.45, speed: [1, 5], life: [0.4, 0.9], size: [0.08, 0.4], g: 9 }); emit(14, SMOKE, { at: p, box: 0.4, speed: [0.5, 2], life: [0.4, 0.8], size: [0.5, 1], g: 0 }); }
      else if (e.t === 'turn') { flash(e.x, e.y, e.z, 2.2); emit(24, STAR, { at: [e.x, e.y, e.z], speed: [2, 8], life: [0.25, 0.55], size: [0.08, 0.26], g: 0 }); }
      else if (e.t === 'dash') emit(26, matter === WATER ? FOAM : matter === INK ? SMOKE : EMBER, { at: p, box: 0.4, speed: [0.5, 2.5], life: [0.25, 0.55], size: matter === EMBER ? [0.1, 0.3] : [0.3, 0.7], g: 0 });
      else if (e.t === 'jump' && e.y > 0.2) emit(12, matter === INK ? SMOKE : FOAM, { at: [e.x, e.y + 0.05, e.z], box: 0.3, speed: [1, 2.5], life: [0.25, 0.45], size: [0.2, 0.45], g: 0 });
      else if (e.t === 'gone' && e.why !== 'end') { if (e.kind === 'lob') { wall({ x: e.x, y: Math.max(e.y, 0), z: e.z }, KITS.hoa.x.r, 2.8, 0.7, foe); crack(id, { x: e.x, y: Math.max(e.y, 0), z: e.z }, KITS.hoa.x.r, 3); shards(24, { x: e.x, y: Math.max(e.y, 0), z: e.z }, 1); spray(id, 30, [e.x, Math.max(e.y, 0.2) + 0.2, e.z], [0, 5, 0], 1.7); emit(60, INK, { at: [e.x, Math.max(e.y, 0.2), e.z], speed: [2, 9], up: true, life: [0.4, 0.9], size: [0.07, 0.32], g: 15 }); ring(e.x, e.z, 0.7); } else if (e.why === 'back') { flash(e.x, e.y, e.z, 1.4); emit(16, SPARK, { at: [e.x, e.y, e.z], speed: [2, 7], life: [0.15, 0.35], size: [0.4, 1], g: 2 }); } else if (e.why === 'wall') emit(14, WATER, { at: [e.x, Math.max(e.y, 0.1), e.z], speed: [2, 8], up: true, life: [0.3, 0.8], size: [0.06, 0.24], g: 8 }); }
      else if (e.t === 'hit' && e.dmg > 0) {
        // tia chém loé theo đúng chiều vung, văng tung toé ra phía sau người trúng đòn
        const big = e.dmg >= 90, mid = e.dmg >= 28, k = foe ? -1 : 1, an = -lean[e.by] * k + (Math.random() - 0.5) * 0.25, a = m.f[e.by], l = Math.hypot(e.x - a.x, e.z - a.z) || 1, ux = (e.x - a.x) / l, uz = (e.z - a.z) / l;
        streak(id, foe, e.x, e.y, e.z, an, big ? 4.6 : mid ? 2.9 : 1.7, big ? 0.32 : mid ? 0.2 : 0.12, big ? 0.34 : 0.22); if (big) streak(id, foe, e.x, e.y, e.z, an + 1.25, 3.3, 0.2, 0.3, 0.05);
        flash(e.x, e.y, e.z, big ? 2.2 : mid ? 1.2 : 0.7); spray(id, big ? 34 : mid ? 14 : 6, [e.x, e.y, e.z], [ux * 11, 2.5, uz * 11], big ? 1.7 : 1.1);
        emit(big ? 50 : mid ? 16 : 5, matter, { at: [e.x, e.y, e.z], v: [ux * 5, 1.5, uz * 5], speed: [2, big ? 12 : 7], life: [0.25, 0.7], size: [0.06, big ? 0.3 : 0.18], g: 9 }); if (id !== 'hoa' && mid) emit(big ? 24 : 7, id === 'ho' ? STAR : GOLD, { at: [e.x, e.y, e.z], speed: [2, 9], life: [0.4, 1], size: [0.05, 0.15], g: 6 });
        if (big && e.y < 1.6) { crack(id, { x: e.x, z: e.z }, 2.2, 2.6); shards(16, { x: e.x, z: e.z }); } if (e.capped) ring(e.x, e.z, 1.8);
      }
      else if (e.t === 'dodge') emit(16, STAR, { at: p, speed: [1, 5], life: [0.2, 0.5], size: [0.08, 0.22], g: 0 });
      else if (e.t === 'clash') { emit(120, GOLD, { at: [e.x, 1.4, e.z], speed: [4, 16], life: [0.6, 1.6], size: [0.06, 0.2], g: 6 }); ring(e.x, e.z, 3); flash(e.x, 1.4, e.z, 9); }
    },
    clear() { parts.uniforms.uBorn.value = U.uTime.value; for (const L of live.values()) free(L.g); live.clear(); winds.forEach((w, i) => { if (w) free(w.o); winds[i] = null; }); temps.splice(0).forEach((T) => free(T.o)); rings.forEach((r) => (r.t = 9)); U.uRing.value.forEach((q) => q.set(0, 0, 0, 0)); },
    // Mỗi loại vật liệu và mỗi con vật một mẫu, để dựng và biên dịch xong trước khi vào trận
    warm() { const g = new THREE.Group(); g.add(decal(0, 1), glow(GEO.quad, 14), glow(GEO.ball, 1, { solid: true }), aHole(), new THREE.Mesh(GEO.chip, mat('ink')), ...['sword', 'shark', 'whale', 'arms'].map((k) => beast(k)), ...['tiger', 'crane', 'bamboo', 'dragon', 'head'].map((k) => inked(k)), ...['sun', 'moon', 'lava', 'worm', 'halo', 'orbit', 'shock', 'corona'].map((k) => celestial(k)), blade(CUT_GEO.arc, ARC, 0), surge(1, 1), glow(GEO.seal, 7, { solid: true })); scene.add(g); return () => { g.visible = false; }; }, // giữ lại một mẫu ẩn, nếu không chương trình shader bị xoá rồi phải biên dịch lại giữa trận
    count: () => live.size + temps.length,
  };
}
