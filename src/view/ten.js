// Đồ vẽ không cần tệp của Cao Lỗ: vệt tên kẻ thẳng quấn xoáy, vòng ốc Cổ Loa, đàn tên. Dùng được cả lúc kho hiệu ứng chưa về
import * as THREE from 'three';
import { NOISE, U, shared } from './glsl.js';
import { LITE } from './prefs.js';

const PRE = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, PI = Math.PI;
export const SON = /* glsl */`uniform float uTime,uQ,uFade,uFoe,uSeed; ${NOISE}
vec3 son(float h){ vec3 a=uFoe>.5?vec3(.42,.02,.24):vec3(.52,.045,.012),b=uFoe>.5?vec3(1.75,.30,.78):vec3(2.2,.66,.10),d=uFoe>.5?vec3(2.7,1.9,2.4):vec3(3.2,2.4,1.25); return h<.5?mix(a,b,h*2.):mix(b,d,h*2.-1.); } // son, vàng thếp, ngà
float oc(float r,float a,float w,float s){ float t=r/w-a/6.28318*s; return abs(fract(t)-.5)*w; } // đường xoáy ốc cách nhau w mét
`;
export const make = (geo, vert, frag, u, order) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...PRE, vertexShader: vert, fragmentShader: frag, uniforms: shared({ uQ: { value: 0 }, uFade: { value: 1 }, uFoe: { value: 0 }, uSeed: { value: Math.random() * 90 }, ...u }) })); m.frustumCulled = false; m.renderOrder = order; m.set = (k, v) => { m.material.uniforms[k].value = v; return m; }; return m; };

// ---------- Vệt tên ----------
// Dải thẳng từ đuôi (uB) tới mũi (uA), luôn quay mặt về máy quay. uX: hai sợi vàng quấn quanh nhiều hay ít
const DAI = new THREE.PlaneGeometry(1, 2, 24, 1).translate(0.5, 0, 0);
const VET_V = `uniform vec3 uA,uB; uniform float uW; varying vec2 vT; varying float vL,vN; void main(){ vec3 d=uA-uB,p=mix(uB,uA,position.x),w=p-cameraPosition,s=normalize(cross(d+1e-5,w)); vT=position.xy; vL=length(d); vN=smoothstep(.8,3.,length(w)); gl_Position=projectionMatrix*viewMatrix*vec4(p+s*position.y*uW,1.); }`;
const VET_F = `${SON} uniform float uX; varying vec2 vT; varying float vL,vN; void main(){ float u=clamp(vT.x,0.,1.),s=abs(vT.y),k=u*u,L=u*vL; float core=smoothstep(.16,.02,s)*pow(u,1.6),glow=exp(-s*s*9.)*smoothstep(1.,.7,s)*k*.42; vec3 c=son(.92)*core+son(.42)*glow; float al=max(core,glow*.7);
  for(int i=0;i<2;i++){ float ph=L*3.4-uTime*26.+float(i)*3.14159,y=sin(ph)*(.30+.55*(1.-u)),q=smoothstep(.13,.03,abs(vT.y-y))*uX*smoothstep(0.,.25,u)*(.55+.45*cos(ph)); c+=son(.66)*q*1.1; al=max(al,q*.8); } float n=vn(vec2(L*5.-uTime*30.,vT.y*3.+uSeed)); c*=.75+.5*n; float eat=smoothstep(uQ-.05,uQ+.3,u+.25*(n-.5)+step(uQ,.001)); gl_FragColor=vec4(c,min(al,1.))*uFade*vN*eat; }`;
export function vet(foe, w = 0.16, x = 0) { const m = make(DAI, VET_V, VET_F, { uA: { value: new THREE.Vector3(0, 0, 1) }, uB: { value: new THREE.Vector3() }, uW: { value: w }, uX: { value: x } }, 7); m.set('uFoe', foe ? 1 : 0); m.span = (a, b) => { m.material.uniforms.uA.value.set(...a); m.material.uniforms.uB.value.set(...b); return m; }; return m; }

// ---------- Vòng ốc ----------
// uK 0: con dấu xoáy ốc loé ở đầu nỏ và chỗ trúng; 1: vùng sắp có mưa tên; 2: vòng máu dưới chân tháp nỏ, uQ là phần máu còn lại; 3: sóng nổ; 4: hình quạt sắp bắn
const VUONG = new THREE.PlaneGeometry(2, 2), SAN = VUONG.clone().rotateX(-PI / 2);
const OC_V = `varying vec2 vP; varying vec3 vW; void main(){ vP=uv*2.-1.; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const OC_F = `${SON} uniform int uK; uniform float uR,uC; varying vec2 vP; varying vec3 vW; void main(){ vec2 p=vec2(vP.x,-vP.y)*uR*1.06; if(uK>0&&length(vW.xz)>30.2) discard; float r=length(p),a=atan(p.x,p.y),k=r/uR,e=.012+.006*uR,in1=smoothstep(uR+e,uR-e,r); vec3 c=vec3(0.); float al=0.;
  if(uK==0){ float w=uR*.24,d=oc(r,a+uTime*7.,w,1.),l=smoothstep(w*.15,w*.03,d),g=exp(-d/w*7.)*.30,m=smoothstep(uQ*1.15,uQ*1.15-.25,k)*smoothstep((uQ-.45)*1.6-.2,(uQ-.45)*1.6+.15,k)*smoothstep(1.,.86,k)*smoothstep(.02,.14,k); float tk=smoothstep(.10,.04,abs(k-.90))*step(.45,fract(a*3.8197-uTime*2.))*m; c=son(.72)*l*m+son(.45)*g*m+son(.55)*tk; al=max(l,g)*m; }
  else if(uK==1){ float w=.62,d=oc(r,a-uTime*1.4,w,1.),l=smoothstep(.055,.02,d)*(.35+.65*smoothstep(.0,.2,uQ-k+.2)),rim=smoothstep(.10,.03,abs(r-uR+.08)),saw=smoothstep(.02,-.02,abs(fract(a*5.0930)-.5)*2.-smoothstep(uR-.75,uR-.16,r))*step(r,uR-.16)*step(uR-.75,r); c=son(.55)*l*.55*smoothstep(uR,uR-1.,r)+son(.72)*rim+son(.40)*saw*.45; al=max(max(l*.5,rim*.9),saw*.4)*in1; c+=son(.2)*in1*.16*(.6+.4*uQ); al=max(al,in1*.12); c*=in1; }
  else if(uK==2){ float u=a/6.28318+.5,on=smoothstep(uQ+.004,uQ-.004,u),l=smoothstep(.055,.02,abs(r-uR*.90)),n=smoothstep(.02,.006,abs(r-uR*.78)),d=smoothstep(.05,.015,oc(r,a-uTime*.8,uR*.2,1.))*step(r,uR*.74); c=son(.62)*l*(.16+.84*on)+son(.4)*n*.5+son(.45)*d*.14; al=max(l*(.62+.38*on),max(n*.5,d*.1)); }
  else if(uK==3){ float w=uR*uQ,f=1.-smoothstep(.3,1.,uQ),l=exp(-abs(r-w)*(r<w?4.5:26.)),d=oc(r,a,uR*.17,1.); c=son(.78)*l+son(.45)*smoothstep(uR*.03,uR*.008,d)*step(r,w)*smoothstep(w-uR*.5,w,r)*.8; c*=f; al=max(l,.3*step(r,w)*l)*f; }
  else { float cs=p.y/max(r,.01),on=smoothstep(uC-.004,uC+.004,cs),ed=smoothstep(.10,.02,abs(acos(clamp(cs,-1.,1.))-acos(uC))*r),run=fract(r*.16-uTime*1.5),ar=smoothstep(.10,.0,abs(run-.5-abs(sin(a*14.))*.16))*on; c=son(.30)*on*.18*(.4+uQ)+son(.65)*ed*step(r,uR)*(.4+.6*uQ)+son(.55)*ar*.35*uQ; al=max(on*.14,max(ed*.8,ar*.4))*in1; c+=son(.7)*smoothstep(.14,.03,abs(r-uR+.1))*on*.8; c*=in1*smoothstep(.6,2.2,r); al*=smoothstep(.6,2.2,r); }
  if(uFoe>.5&&uK==1) c+=vec3(1.75,.30,.78)*smoothstep(.14,.05,abs(r-uR+.1))*.6; if(al<.004&&dot(c,c)<1e-5) discard; gl_FragColor=vec4(c,min(al,1.))*uFade; }`;
export function oc(k, r, foe, cos = 0.9) { const m = make(k ? SAN : VUONG, OC_V, OC_F, { uK: { value: k }, uR: { value: r }, uC: { value: cos } }, k ? 2 : 7); m.scale.set(r * 1.06, k ? 1 : r * 1.06, k ? r * 1.06 : 1); m.set('uFoe', foe ? 1 : 0); return m; }

// ---------- Mũi tên giản lược và đàn tên ----------
// Một mũi tên nằm dọc +z, dài 1,5: mũi ba cạnh, cán, bốn lá đuôi. uv.x: 0 mũi, 1 cán, 2 lông, 3 vệt gió kéo dài sau đuôi
const TEN = (() => {
  const P = [], T = [], I = [], tri = (a, b, c, t) => { for (const q of [a, b, c]) { I.push(P.length / 3); P.push(...q); T.push(t, 0); } }, R = (n, r, z) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * 2 * PI) * r, Math.cos(i / n * 2 * PI) * r, z]);
  const h = R(3, 0.075, 0.42), t = R(3, 0.016, -0.7), s = R(3, 0.016, 0.44); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; tri(h[i], h[j], [0, 0, 0.86], 0); tri(h[j], h[i], [0, 0, 0.5], 0); tri(t[i], t[j], s[j], 1); tri(t[i], s[j], s[i], 1); }
  for (const [x, y] of [[1, 0], [0, 1]]) for (const k of [1, -1]) { const a = [0, 0, -0.36], b = [x * 0.1 * k, y * 0.1 * k, -0.52], c = [x * 0.1 * k, y * 0.1 * k, -0.76], d = [0, 0, -0.66]; tri(a, b, c, 2); tri(a, c, d, 2); }
  for (const [x, y] of [[1, 0], [0, 1]]) { const w = 0.06, a = [-x * w, -y * w, -0.5], b = [x * w, y * w, -0.5], c = [0, 0, -1.5]; tri(a, b, c, 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
})();
export const ARROW = TEN;
export const dan = (n) => { const g = new THREE.InstancedBufferGeometry(); g.index = TEN.index; for (const k in TEN.attributes) g.setAttribute(k, TEN.attributes[k]); const a = new Float32Array(n * 4); let s = 7; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; return g; };
const DAN = dan(LITE ? 110 : 250);
// uK 0: mưa tên trút xuống một vùng tròn rồi cắm lại; 1: vạn mũi tên phóng ra theo hình quạt; 2: chùm tên vút lên trời. uT: giây kể từ mũi đầu tiên, uL: rơi rải trong mấy giây. Phía bị đánh thì tên nhỏ lại cho còn thấy đường né; tên của mình rơi thì to, cắm rồi thì co lại cho khỏi che địch
const DAN_V = `${NOISE} uniform float uT,uR,uL,uC,uTime,uFoe; uniform int uK; attribute vec4 aI; varying vec3 vN2; varying float vK2,vZ,vGo;
mat3 huong(vec3 d){ vec3 z=normalize(d),x=normalize(cross(abs(z.y)>.98?vec3(1.,0.,0.):vec3(0.,1.,0.),z)); return mat3(x,cross(z,x),z); }
void main(){ vec3 q=position,o,d; float go=0.,sc=.85+.4*aI.z,st; if(uK==0){ sc*=mix(3.1,.95,uFoe); st=aI.y*uL; float t=uT-st,T=.24; if(t<0.){ gl_Position=vec4(2.,2.,2.,1.); return; } float a=aI.x*6.28318,r=uR*sqrt(aI.w)*.98; d=normalize(vec3(.22+.10*(aI.z-.5),-1.,.10*(aI.w-.5))); vec3 e=vec3(sin(a)*r,.40*sc,cos(a)*r); float k=min(t/T,1.); o=e-d*(1.-k)*15.; go=1.-step(1.,k); sc*=mix(1.,mix(.52,1.,uFoe),smoothstep(T,T+.16,t)); float wob=exp(-max(t-T,0.)*11.)*sin((t-T)*75.)*.10*step(T,t); d.x+=wob; }
  else if(uK==1){ st=aI.y*uL; float t=uT-st; if(t<0.){ gl_Position=vec4(2.,2.,2.,1.); return; } float a=(aI.x*2.-1.)*acos(uC)*.98,far=uR*(.30+.70*sqrt(aI.w)),T=far/78.,k=min(t/T,1.),hi=(.4+2.2*aI.z)*far/uR; vec3 e=vec3(sin(a)*far,.36*sc,cos(a)*far),s=vec3(sin(a)*.9,1.35,cos(a)*.9); o=mix(s,e,k); o.y+=hi*4.*k*(1.-k); d=normalize(e-s+vec3(0.,hi*4.*(1.-2.*k),0.)); go=1.-step(1.,k); d.x+=exp(-max(t-T,0.)*11.)*sin((t-T)*75.)*.10*step(T,t); }
  else { sc*=mix(1.9,1.,uFoe); st=aI.y*uL; float t=uT-st; if(t<0.||t>.42){ gl_Position=vec4(2.,2.,2.,1.); return; } float a=aI.x*6.28318; d=normalize(vec3(sin(a)*.16*aI.w,1.,cos(a)*.16*aI.w)); o=d*t*52.+vec3(0.,1.6,0.); go=1.; }
  if(uv.x>2.5) q.z=mix(-.5,-.5-(position.z<-1.?1.:0.)*(uK==0?4.6:3.2)*go,1.); vK2=uv.x; vZ=position.z; vGo=go; mat3 M=huong(d); vec3 p=o+M*(q*sc); vN2=M*normalize(vec3(position.xy*8.,.4)); vec4 w=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const DAN_F = `${SON} varying vec3 vN2; varying float vK2,vZ,vGo; void main(){ vec3 N=normalize(vN2); float li=.45+.55*abs(N.y)+.25*N.x; vec3 c; float al=1.; if(vK2>2.5){ if(vGo<.5) discard; al=smoothstep(-1.5,-.5,vZ); c=son(.66)*al*.55; al*=.45; } else if(vK2>1.5) c=mix(vec3(.80,.72,.58),vec3(.62,.05,.02),step(-.62,vZ)*step(vZ,-.52))*li*.8; else if(vK2>.5) c=vec3(.30,.03,.015)*li; else c=vec3(.95,.58,.20)*li+son(.6)*(.25+.9*vGo); if(uFoe>.5&&vK2<2.5) c=mix(c,vec3(1.75,.30,.78),.45); gl_FragColor=vec4(c,al)*uFade; }`;
export function dan_ten(k, r, foe, { cos = 0.9, spread = 0.3 } = {}) { const m = make(DAN, DAN_V, DAN_F, { uK: { value: k }, uR: { value: r }, uC: { value: cos }, uL: { value: spread }, uT: { value: -1 } }, 5); m.set('uFoe', foe ? 1 : 0); return m; }
