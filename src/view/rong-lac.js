// Rồng sắt nung thời Lý của Lạc Long Quân: chiêu Hóa Rồng, con rồng ghép bằng trăm vết chém, rồng cuộn quanh ông lúc ra sân và lúc mừng.
// Nặn thẳng đuột (art/fx/ronglac.py), mõm ở gốc toạ độ, đuôi ở -z; shader đỉnh uốn nó theo 12 điểm của đường bay. Màu do shader tính: vảy sắt đen, khe vảy đỏ rực, bờm và vây là lửa
import * as THREE from 'three';
import { NOISE, U, shared } from './glsl.js';
import { LUA } from './yeu.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), DAU = 1.0, THAN = 3.0, N = 12; // trùng với art/fx/ronglac.py
// Đường bay: điểm, hướng (về phía mõm), bên phải, lưng ở phần s của thân
const CONG = /* glsl */`uniform vec3 uP[${N + 2}],uUp; uniform float uW,uLen;
void cong(float s,out vec3 p,out vec3 t,out vec3 R,out vec3 L){ float q=clamp(s,0.,1.)*${N - 1}.; int i=int(min(floor(q),${N - 2}.)); float f=q-float(i); vec3 a=uP[i],b=uP[i+1],c=uP[i+2],e=uP[i+3];
  p=b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-e+f*(3.*(b-c)+e-a))); t=normalize(-(.5*(c-a)+f*(2.*a-5.*b+4.*c-e)+1.5*f*f*(3.*(b-c)+e-a))+vec3(0.,0.,1e-5)); L=normalize(uUp-t*dot(uUp,t)+vec3(1e-5,0.,0.)); R=cross(L,t); }`;
const VERT = /* glsl */`${CONG} uniform float uTime; attribute vec3 aD; attribute vec4 aE; varying vec3 vW,vN,vD; varying float vS,vL,vAo;
void main(){ float d=-position.z,h=min(${DAU.toFixed(1)}*uW,uLen*.45),arc=d<${DAU.toFixed(1)}?d*h/${DAU.toFixed(1)}:h+(d-${DAU.toFixed(1)})/${THAN.toFixed(1)}*(uLen-h); vS=clamp(arc/uLen,0.,1.); vL=aE.x; vD=aD; vAo=aE.y; vec3 p,t,R,L; cong(vS,p,t,R,L); if(arc<0.) p-=t*arc; else if(arc>uLen) p-=t*(arc-uLen);
  vec2 o=position.xy; if(vL>1.5&&vL<2.5) o+=vec2(sin(aD.x*6.-uTime*13.+d*5.),cos(aD.x*5.-uTime*11.+d*4.))*.045*aD.x; // bờm phần phật
  p+=(R*o.x+L*o.y)*uW; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*(R*normal.x+L*normal.y+t*normal.z); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = /* glsl */`precision highp float; ${NOISE}${LUA} uniform float uTime,uFade,uFoe,uSeed,uHot,uLow,uGan; uniform vec3 uL; varying vec3 vW,vN,vD; varying float vS,vL,vAo;
void main(){ float xa=distance(vW,cameraPosition); if(vW.y<uLow||h21(floor(gl_FragCoord.xy))>smoothstep(.9,3.4,xa)*uGan+1.-uGan) discard; // sát ống kính thì tan ra
  float n=vn(vec2(vS*26.+uSeed,vD.y*5.)),left=uFade*1.2-.85*vn(vW.xz*1.6+vW.y*1.3+uSeed)-.2; if(left<0.) discard; vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(!gl_FrontFacing) N=-N; float nv=max(dot(N,V),0.),fr=pow(1.-nv,3.),li=.45+.55*max(dot(N,uL),0.),sp=pow(max(dot(reflect(-V,N),uL),0.),34.),chay=pow(.5+.5*sin(vS*15.-uTime*13.+uSeed),5.); vec3 c; // chay: nhịp nung chạy từ mõm xuống đuôi
  if(vL<.5){ vec2 q=vec2(vD.y*12.,vD.x*17.); float h=floor(q.y); q.x+=.5*mod(h,2.); vec2 f=vec2(fract(q.x)-.5,fract(q.y)); float d=length(f*vec2(1.,.86)-vec2(0.,.06)),khe=smoothstep(.40,.62,d); float nung=.04+.40*khe+.20*n+.22*chay+.26*uHot;
    c=mix(vec3(.030,.016,.012),vec3(.115,.060,.032),(1.-khe)*(.35+.65*n))*li*(.5+.7*vAo)+vec3(1.25,.80,.40)*sp*(1.-khe)*.9+nong(nung)*(.05+.55*khe)+nong(.36+.25*uHot)*fr*.50; }
  else if(vL<1.5){ float v=abs(fract(vD.x*15.)-.5)*2.,k=smoothstep(.70,.95,v); c=nong(.36+.20*n+.20*chay+.25*uHot-.30*k)*(.42+.25*n)*li; }
  else if(vL<2.5){ float x=vD.x,y=abs(vD.y-.5)*2.,a=vn(vec2(vD.y*7.+vS*60.,x*4.-uTime*5.+uSeed)),q=.98-x*.80+.8*(a-.5); if(q<.12) discard; c=nong(q*(.66+.25*uHot))*(.26+.42*q); }
  else if(vL<3.5) c=vec3(3.4,2.5,1.2);
  else if(vL<4.5) c=mix(vec3(.55,.36,.20),vec3(1.0,.74,.44),li)*.7+nong(.35)*fr*.6+vec3(1.)*sp;
  else c=vec3(.80,.40,.09)*li*(.35+.4*n)+nong(.40+.25*vD.x+.3*uHot)*(.15+.25*vD.x)+vec3(1.6,1.1,.5)*sp;
  if(uFoe>.5) c=c*vec3(.95,.52,.92)+vec3(1.9,.45,1.0)*fr*.55; c=mix(nong(1.15)*1.1,c,smoothstep(0.,.10,left+step(1.,uFade))); gl_FragColor=vec4(c,1.); }`;
// Vết chém kết quanh thân: mỗi vết một lưỡi liềm mỏng ôm lấy rồng
const VET = (() => { const P = [], A = [], I = [], M = 34; for (let i = 0; i < M; i++) { const s = 0.03 + 0.95 * (i / M), r = [s, i * 2.399, 0.75 + 0.6 * ((i * 0.618) % 1), (i * 0.377) % 1]; for (let a = 0; a <= 8; a++) for (let b = 0; b < 2; b++) { P.push(a / 8, b, 0); A.push(...r); } for (let a = 0; a < 8; a++) { const k = i * 18 + a * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); return g; })();
const VET_V = /* glsl */`${CONG} uniform float uTime,uNo; attribute vec4 aR; varying vec2 vT; varying float vK; void main(){ vec3 p,t,R,L; cong(aR.x,p,t,R,L); float x=position.x-.5,a=aR.y+uTime*(5.+4.*aR.w)+x*(1.5+.8*aR.w),mong=sin(3.1416*position.x),r=uW*(.36+.14*aR.z*(1.-.7*aR.x))*(1.+2.6*uNo),day=uW*(.10+.07*aR.w)*aR.z*mong; vec3 o=R*cos(a)+L*sin(a); p+=o*(r+day*position.y*.5)+t*(uW*1.5*x*(aR.w>.5?1.:-1.)-day*position.y); vT=position.xy; vK=aR.w; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`;
const VET_F = /* glsl */`precision highp float; ${NOISE}${LUA} uniform float uTime,uFade,uFoe; varying vec2 vT; varying float vK; void main(){ float y=vT.y,m=sin(3.1416*vT.x),h=.18+.85*y*y*y; float a=m*smoothstep(0.,.25,y)*smoothstep(1.,.86,y)*(.10+.9*y*y)*uFade*(.55+.45*sin(uTime*17.+vK*40.)); vec3 c=nong(h+.12*vn(vec2(vT.x*9.+vK*30.,y*4.)))*a*.60; if(uFoe>.5) c*=vec3(.95,.55,1.); gl_FragColor=vec4(c,a*.35); }`;
const PRE = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

// geo: lưới mở bằng moYeu. way(s, t, p): điểm p ở phần s của thân (0 mõm, 1 chót đuôi) lúc t; w: độ to, len: dài mấy mét. vet: có trăm vết chém quấn quanh. phim: máy quay sát mặt nên không tan dần
export function rongLac(geo, foe, { w = 1, len = 4, up = [0, 1, 0], low = -0.05, phim = false, vet = false, way }) {
  const u = shared({ uP: { value: Array.from({ length: N + 2 }, () => V()) }, uUp: { value: V(...up) }, uW: { value: w }, uLen: { value: len }, uFade: { value: 1 }, uFoe: { value: foe ? 1 : 0 }, uSeed: { value: Math.random() * 9 }, uHot: { value: 0 }, uLow: { value: phim ? -1e4 : low }, uGan: { value: phim ? 0 : 1 }, uNo: { value: 0 } }), P = u.uP.value;
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: VERT, fragmentShader: FRAG })); m.frustumCulled = false;
  m.uon = (t) => { for (let i = 0; i < N; i++) way(i / (N - 1), t, P[i + 1]); P[0].copy(P[1]).multiplyScalar(2).sub(P[2]); P[N + 1].copy(P[N]).multiplyScalar(2).sub(P[N - 1]); }; m.onBeforeRender = () => m.uon(U.uTime.value); m.set = (k, v) => { u[k].value = v; return m; };
  if (vet) { const q = new THREE.Mesh(VET, new THREE.ShaderMaterial({ ...PRE, uniforms: u, vertexShader: VET_V, fragmentShader: VET_F })); q.frustumCulled = false; q.renderOrder = 6; m.add(q); }
  return m;
}
