// Đồ vẽ không cần tệp của Hồ Ly Tinh: đốm lửa hồ có mặt cáo, đuôi cáo quất, vòng trên sân, ba vết vuốt. Dùng được cả lúc kho hiệu ứng chưa về
import * as THREE from 'three';
import { make } from './ten.js';
import { NOISE } from './glsl.js';

const PI = Math.PI, HON = /* glsl */`uniform float uTime,uQ,uFade,uFoe,uSeed; ${NOISE}
vec3 hon(float h){ vec3 a=uFoe>.5?vec3(.42,.02,.24):vec3(.20,.06,.55),b=uFoe>.5?vec3(1.75,.30,.78):vec3(.09,.92,.90),d=uFoe>.5?vec3(2.4,1.5,2.1):vec3(1.05,1.85,1.80); return h<.5?mix(a,b,h*2.):mix(b,d,h*2.-1.); } // tím, xanh hồ, trắng
`;
const FACE = new THREE.PlaneGeometry(2, 2), SAN = FACE.clone().rotateX(-PI / 2);

// ---------- Đốm lửa hồ ----------
// Luôn quay mặt về máy quay. Hai ngọn vểnh lên như tai, giữa có hai mắt xếch
const LUA_V = `varying vec2 vP; void main(){ vec3 c=modelMatrix[3].xyz; float s=length(modelMatrix[0].xyz); vP=position.xy; vec4 p=viewMatrix*vec4(c,1.); p.xy+=position.xy*s; p.z+=s*.25; gl_Position=projectionMatrix*p; }`;
const LUA_F = `${HON} varying vec2 vP; void main(){ vec2 p=vP; float y=p.y+.24,ax=abs(p.x),n=fbm3(vec2(p.x*2.6+uSeed,p.y*2.1-uTime*2.4)),m=vn(vec2(p.x*7.+uSeed*3.,p.y*5.-uTime*5.)); float w=y<0.?.50*sqrt(max(1.-y*y*4.2,0.)):.50*pow(max(1.-y*.95,0.),1.15); w+=(n-.45)*.50*smoothstep(-.35,.8,y)+(m-.5)*.10;
  float tai=smoothstep(.05,-.04,max(abs(ax-.30-(y-.3)*.20)-(.92-y)*.26,.12-y)); float f=max(smoothstep(.09,-.15,ax-w),tai*.75),h=f*(1.12-.62*max(y,0.)-ax*.7)+.12*(n-.5); float g=exp(-dot(p,p)*3.6)*smoothstep(1.,.6,length(p)); float ey=smoothstep(.115,.065,length(vec2(ax-.18,(y-.20-(ax-.18)*.55)*3.0)));
  vec3 c=hon(clamp(h*1.02,0.,1.))*f*(.75+.5*n)+hon(.38)*g*.30; c=mix(c,uFoe>.5?vec3(.16,.0,.08):vec3(.02,.03,.16),ey*f*.92); float al=max(f*.90,g*.30); gl_FragColor=vec4(c,al)*uFade*(1.-uQ); }`;
export const lua = (r, foe) => { const m = make(FACE, LUA_V, LUA_F, {}, 7); m.scale.setScalar(r); m.set('uFoe', foe ? 1 : 0); return m; };

// ---------- Đuôi cáo quất ----------
// Ống lông mọc từ gốc, quét trong mặt phẳng uX uY từ góc uA.x tới uA.y; ngọn luôn trễ hơn gốc nên cong như roi
const N = 22, K = 10, ONG = (() => { const g = new THREE.PlaneGeometry(1, 1, K, N); return g; })();
const DUOI_V = `${NOISE} uniform float uQ,uL,uW,uSeed; uniform vec2 uA; uniform vec3 uX,uY; varying vec2 vT; varying vec3 vN2,vW;
vec3 tam(float u){ float q=clamp(uQ*1.35-u*.35,0.,1.),a=mix(uA.x,uA.y,q*q*(3.-2.*q)); a-=(uA.y-uA.x)*.30*u*u*sin(3.14159*min(uQ*1.1,1.)); vec3 z=cross(uX,uY); return (cos(a)*uX+sin(a)*uY)*uL*u*(.55+.45*smoothstep(0.,.25,uQ))+z*(.35*sin(u*5.+uSeed)*u*.5); }
void main(){ float u=1.-uv.y,b=uv.x*6.28318; vT=vec2(uv.x,u); vec3 c=tam(u),t=normalize(tam(min(u+.02,1.02))-tam(u-.02)),s=normalize(cross(t,abs(t.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),r=cross(s,t); float w=uW*(.22+.78*pow(sin(3.14159*pow(u,.72)*.5+.0),1.6))*pow(max(1.-pow(u,5.),0.),.6)*(1.-.45*smoothstep(.62,1.,u)); w*=1.+.16*sin(b*4.+u*26.); vN2=cos(b)*s+sin(b)*r; vec4 p=modelMatrix*vec4(c+vN2*w,1.); vW=p.xyz; vN2=mat3(modelMatrix)*vN2; gl_Position=projectionMatrix*viewMatrix*p; }`;
const DUOI_F = `${HON} varying vec2 vT; varying vec3 vN2,vW; void main(){ vec3 N=normalize(vN2),V=normalize(cameraPosition-vW); float nv=abs(dot(N,V)),u=vT.y,to=vn(vec2(vT.x*46.,u*9.+uSeed)),t2=vn(vec2(vT.x*17.,u*5.)); float g=.55*to+.45*t2; float eat=(1.-uFade)*1.2; if(eat>.0&&g*.7+u*.3<eat-.15) discard; if(distance(vW,cameraPosition)<1.6) discard;
  vec3 c=mix(vec3(.10,.10,.17),vec3(.60,.59,.62),(.35+.65*g)*(.45+.55*clamp(N.y*.5+.6,0.,1.))); float k=smoothstep(.66,.80,u+.16*(g-.5)); c=mix(c,vec3(.018,.016,.032),k); c+=hon(.45)*smoothstep(.07,.0,abs(u+.16*(g-.5)-.72))*.55; c+=hon(.52)*pow(1.-nv,2.4)*(.55+.5*uFoe); gl_FragColor=vec4(c,1.); }`;
export const duoi = (len, w, foe, a0, a1, X = [1, 0, 0], Y = [0, 0, 1]) => { const m = make(ONG, DUOI_V, DUOI_F, { uL: { value: len }, uW: { value: w }, uA: { value: new THREE.Vector2(a0, a1) }, uX: { value: new THREE.Vector3(...X) }, uY: { value: new THREE.Vector3(...Y) } }, 1); m.material.transparent = false; m.material.depthWrite = true; m.material.blending = THREE.NoBlending; m.set('uFoe', foe ? 1 : 0); return m; };

// ---------- Vòng trên sân ----------
// uK 0: sóng sương toả; 1: vùng sắp bị vồ, chín đuôi cuộn quanh vầng trăng; 2: dấu chân cáo; 3: ba rãnh vuốt cày qua sân
const SAN_V = `varying vec2 vP; varying vec3 vW; void main(){ vP=uv*2.-1.; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const SAN_F = `${HON} uniform int uK; uniform float uR; varying vec2 vP; varying vec3 vW; void main(){ if(length(vW.xz)>30.2) discard; vec2 p=vec2(vP.x,-vP.y)*uR*1.08; float r=length(p),a=atan(p.x,p.y),k=r/uR; vec3 c=vec3(0.); float al=0.;
  if(uK==0){ float n=fbm3(vec2(a*2.6+uSeed,r*1.3-uTime*1.5)),w=uR*uQ,f=1.-smoothstep(.25,1.,uQ),l=exp(-abs(r-w+(n-.5)*.7)*(r<w?2.6:9.)); c=(hon(.55)*.75+vec3(.55,.62,.66)*n*.6)*l*f; al=l*f*(.35+.6*n); }
  else if(uK==1){ float in1=smoothstep(1.02,.97,k),mo=smoothstep(.20,.18,k)*(1.-smoothstep(.17,.155,length(p/uR-vec2(.055,.03)))),h=6.28318/9.,sw=a+3.4*pow(k,.8)-uTime*.7,b=mod(sw,h)/h-.5,wd=.40*sin(3.14159*clamp((k-.20)/.72,0.,1.))*.95,t=smoothstep(wd,wd-.10,abs(b))*step(.2,k)*step(k,.92),tip=smoothstep(.68,.80,k),on=smoothstep(k-.10,k+.05,uQ*1.1); float rim=smoothstep(.035,.012,abs(k-.965)); c=mix(vec3(.50,.55,.60)*.55,hon(.52),on*.7)*t*(1.-.85*tip)*(.45+.55*uQ)+hon(.75)*mo*(.4+.8*uQ)+hon(.62)*rim*(.7+.3*sin(uTime*9.)*uQ); al=max(max(t*(.25+.5*tip),mo*.6),rim*.8)*in1; c*=in1; al=max(al,in1*.16); }
  else if(uK==2){ vec2 q=p/uR; float d=smoothstep(1.,.75,length((q-vec2(0.,-.25))/vec2(.36,.30))); for(int i=0;i<4;i++){ float x=(float(i)-1.5)*.34; d=max(d,smoothstep(1.,.7,length((q-vec2(x,.40-.42*x*x+.10*(1.-abs(x)*2.)))/vec2(.13,.22)))); } c=hon(.55)*d*.9; al=d*.35; }
  else { vec2 q=p/uR; for(int i=0;i<3;i++){ float x=q.x-(float(i)-1.)*.30-.16*q.y*q.y,w=.10*pow(max(1.-q.y*q.y,0.),.7)*(1.-.25*abs(float(i)-1.)),d=abs(x+(vn(vec2(q.y*7.+uSeed,float(i)))-.5)*.05); float in1=smoothstep(w,w-.05,d)*step(q.y,uQ*8.-1.); c+=hon(.5)*exp(-abs(d-w)*28.)*step(.01,w)*exp(-uQ*3.)*in1*.0+hon(.55)*in1*exp(-uQ*5.)*.9; al=max(al,in1*.85); } }
  if(uFoe>.5&&uK==1) c+=vec3(1.75,.30,.78)*smoothstep(.05,.015,abs(k-.965))*.6; if(al<.004&&dot(c,c)<1e-5) discard; gl_FragColor=vec4(c,min(al,1.))*uFade; }`;
export const san = (k, r, foe) => { const m = make(SAN, SAN_V, SAN_F, { uK: { value: k }, uR: { value: r } }, 2); m.scale.set(r * 1.08, 1, r * 1.08); m.set('uFoe', foe ? 1 : 0); return m; };

// ---------- Ba vết vuốt ----------
// Quay mặt về máy quay, nghiêng góc uA; ba đường cong rạch nối nhau rồi khép lại
const VUOT_V = `uniform float uA; varying vec2 vP; varying float vF; void main(){ vP=position.xy; vec3 c=modelMatrix[3].xyz; float s=length(modelMatrix[0].xyz),n=sin(uA),k=cos(uA); vec4 p=viewMatrix*vec4(c,1.); p.xy+=vec2(k*vP.x-n*vP.y,n*vP.x+k*vP.y)*s; p.z+=.7; vF=smoothstep(.8,2.6,-p.z); gl_Position=projectionMatrix*p; }`;
const VUOT_F = `${HON} varying vec2 vP; varying float vF; void main(){ vec3 c=vec3(0.); float al=0.; for(int i=0;i<3;i++){ float f=float(i)-1.,y=vP.y*(1.06+.10*abs(f)),x=vP.x-f*.30+.30*y*y-.12,q=clamp(uQ*3.4-.22*float(i),0.,1.),head=1.-2.*q,out1=smoothstep(.30,1.,uQ); float w=.085*pow(max(1.-y*y,0.),.8)*(1.-out1)*smoothstep(head-.02,head+.35,y); float d=abs(x+(vn(vec2(y*9.+uSeed,f))-.5)*.02); float core=smoothstep(w,w*.35,d)*step(.002,w),gl=exp(-d*15.)*smoothstep(head,head+.2,y)*(1.-out1)*smoothstep(1.,.7,abs(y)); float vien=smoothstep(w*2.1+.01,w,d)*step(.002,w); c+=hon(.86)*core+hon(.46)*gl*.45*(1.-core)+(uFoe>.5?vec3(.10,.0,.05):vec3(.03,.02,.12))*vien*(1.-core); al=max(al,max(vien*.9,gl*.4)); } gl_FragColor=vec4(c,min(al,1.))*uFade*vF; }`;
export const vuot = (r, foe, a = 0) => { const m = make(FACE, VUOT_V, VUOT_F, { uA: { value: a } }, 8); m.scale.setScalar(r); m.set('uFoe', foe ? 1 : 0); return m; };
