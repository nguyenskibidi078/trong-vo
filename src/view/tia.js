// Tia sét: một dải mảnh đi theo các điểm cho trước, đường đi gãy khúc và rẽ nhánh ngay trong shader, cứ vài phần trăm giây lại đổi đường một lần. Không cần tệp nào nên dùng được cả lúc kho hiệu ứng chưa về
import * as THREE from 'three';
import { NOISE, OPT, U, shared } from './glsl.js';

export const MAXP = 14, NHANH = 6;
const GEO = (() => { const p = [], idx = []; let at = 0; for (let b = 0; b <= NHANH; b++) { const n = b ? 9 : 44; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) p.push(b, i / n, s); for (let i = 0; i < n; i++) { const o = at + i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } at += (n + 1) * 2; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g; })();
const VERT = NOISE + /* glsl */`uniform vec3 uP[${MAXP}]; uniform int uN; uniform float uTime,uAmp,uWid,uHz,uFork,uSeed,uQ,uTear; varying vec3 vK; varying float vNear;
vec3 h3(float i,float s){ return vec3(h21(vec2(i,s)),h21(vec2(i+31.7,s*1.3+4.)),h21(vec2(i*1.7+7.,s+19.)))-.5; }
vec3 jag(float x,float s){ float i=floor(x),f=x-i; return mix(h3(i,s),h3(i+1.,s),f); }
vec3 path(float u){ float x=clamp(u,0.,1.)*float(uN-1); int i=min(int(x),uN-2); return mix(uP[i],uP[i+1],x-float(i)); }
float sd,LEN; vec3 main1(float u){ vec3 d=jag(u*(3.+LEN*.55),sd)*1.7+jag(u*(8.+LEN*1.3),sd+3.)*.8+jag(u*(20.+LEN*3.),sd+8.)*.34; return path(u)+d*uAmp*min(1.,6.*min(u,1.-u)+.10); }
vec3 at(float b,float u){ if(b<.5) return main1(u); float r=h21(vec2(b,sd+2.)),u0=.10+.80*fract(b*.381+r*.3); vec3 o=main1(u0),t=normalize(path(min(u0+.05,1.))-path(max(u0-.05,0.))+1e-4),k=normalize(h3(b*3.1,sd)+1e-3); k=normalize(k-t*dot(k,t)*.7+t*.55); float l=(.6+LEN*.20)*(.35+.8*r)*uFork; vec3 q=o+k*l*u+jag(u*5.,sd+b*5.)*(.22*l+.04)*min(1.,u*5.); q.y=max(q.y,.05); return q; }
void main(){ float b=position.x,u=position.y; sd=uSeed+floor(uTime*uHz)*1.37; LEN=0.; for(int i=0;i<${MAXP - 1};i++) if(i<uN-1) LEN+=distance(uP[i],uP[i+1]); vec3 p=at(b,u),q=at(b,min(u+.012,1.)),o=at(b,max(u-.012,0.)); vec3 w=p-cameraPosition,s=normalize(cross(q-o+1e-5,w)); float wd=uWid*(b<.5?.75+.5*h21(vec2(floor(u*9.),sd)):.42*(1.-u*.8))*(1.+.012*length(w)); if(b>.5&&(uFork<.01||h21(vec2(b,sd+5.))>.72)) wd=0.;
  vNear=smoothstep(.7,2.6,length(w)); vK=vec3(position.z,u,b); gl_Position=projectionMatrix*viewMatrix*vec4(p+s*position.z*wd*2.2,1.); }`;
const FRAG = NOISE + /* glsl */`uniform float uTime,uQ,uFade,uFoe,uHz,uSeed,uTear; uniform float uWid; varying vec3 vK; varying float vNear;
void main(){ float s=abs(vK.x),u=vK.y; if(vK.z<.5&&u>uQ) discard; float fl=.72+.28*h21(vec2(floor(uTime*uHz*1.7),uSeed)),lo=min(1.,.045/uWid),core=smoothstep(.24*lo,.09*lo,s),mid=smoothstep(.55*lo+.06,.16*lo,s),halo=exp(-s*s*5.)*smoothstep(1.,.75,s),br=vK.z>.5?(1.-u)*.8:1.; br*=vNear*uFade; float eat=uTear>.0?step(uTear*1.05,h21(vec2(floor(u*(vK.z>.5?7.:26.)),vK.z+uSeed))):1.; br*=eat;
  vec3 H=uFoe>.5?mix(vec3(2.1,.34,1.05),vec3(.85,.05,.95),smoothstep(.2,.8,s)):mix(vec3(.12,.46,2.2),vec3(.34,.07,1.35),smoothstep(.2,.8,s)),K=uFoe>.5?vec3(3.,1.9,2.5):vec3(2.3,2.9,3.5); vec3 c=(H*halo*.62+mix(H,K,.5)*mid*.55+K*core)*br*fl; float a=max(core,halo*.72)*br; gl_FragColor=vec4(c,min(a,1.)); }`;
// pts: từ 2 tới 14 điểm. amp: lệch mấy mét, wid: nửa bề dày lõi, hz: mỗi giây đổi đường mấy lần, fork: nhánh dài ngắn
export function tia(pts, { foe = false, amp = 0.45, wid = 0.05, hz = 17, fork = 1 } = {}) {
  const P = Array.from({ length: MAXP }, () => new THREE.Vector3()), m = new THREE.Mesh(GEO, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VERT, fragmentShader: FRAG,
    uniforms: shared({ uP: { value: P }, uN: { value: 2 }, uAmp: { value: amp }, uWid: { value: wid }, uHz: { value: OPT.calm ? 6 : hz }, uFork: { value: fork }, uSeed: { value: Math.random() * 90 }, uQ: { value: 1 }, uTear: { value: 0 }, uFade: { value: 1 }, uFoe: { value: foe ? 1 : 0 } }) }));
  m.frustumCulled = false; m.renderOrder = 7; m.path = (q) => { const n = Math.min(MAXP, q.length); for (let i = 0; i < n; i++) P[i].set(q[i][0], q[i][1], q[i][2]); m.material.uniforms.uN.value = n; return m; }; m.set = (k, v) => { m.material.uniforms[k].value = v; return m; }; return m.path(pts);
}
export const tick = () => U.uTime.value;
