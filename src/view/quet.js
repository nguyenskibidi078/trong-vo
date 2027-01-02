// Vệt quét của vũ khí: dải sáng dựng từ đúng đường mà lưỡi vừa đi qua, nên dáng vung thế nào thì vệt cong thế ấy
import * as THREE from 'three';
import { NOISE, OPT, shared } from './glsl.js';
import { BO, goc } from './trangphuc.js';

const N = 40, SUB = 6, LAST = 0.15; // số lát, số lát chen giữa hai khung hình, vệt sống mấy giây
// in, out: đầu trong và đầu ngoài của lưỡi tính dọc cán; upto: nét nào sau phần này của đòn thì thôi vẽ. Tướng nào chưa khai thì chưa có vệt
// k: chất của vệt. 0 sét, 1 bụi đá, 2 nước, 3 lửa, 4 mực khô, 5 khoảng không, 6 vuốt
const STYLE = {
  loi: { in: -0.55, out: -1.56, upto: 0.42, k: 0, hot: [0.42, 1.0, 2.9], body: [0.05, 0.11, 0.34] },
  'cao-quy': { in: -0.55, out: -1.56, upto: 0.42, k: 0, hot: [0.9, 1.9, 1.2], body: [0.04, 0.32, 0.24] },
  'ly-bach': { in: -0.55, out: -1.56, upto: 0.42, k: 0, hot: [1.1, 1.7, 2.2], body: [0.10, 0.28, 0.62] },
  'loi-trong': { in: -0.55, out: -1.56, upto: 0.42, k: 0, hot: [1.9, 0.9, 1.6], body: [0.16, 0.05, 0.36] },
  son: { in: -0.62, out: -1.52, upto: 0.56, k: 1, hot: [1.7, 1.3, 0.42], body: [0.30, 0.25, 0.16] },
  thuy: { in: -0.45, out: -1.66, upto: 0.5, k: 2, hot: [0.55, 1.7, 1.9], body: [0.03, 0.26, 0.34] },
  'thuy-long': { in: -0.45, out: -1.66, upto: 0.5, k: 2, hot: [2.1, 1.35, 0.42], body: [0.03, 0.30, 0.46] },
  'giong-nga': { in: -1.45, out: -2.45, upto: 0.78, k: 3, hot: [1.5, 1.7, 0.4], body: [0.10, 0.34, 0.06] },
  'giong-nga+': { in: -0.7, out: -2.2, upto: 0.5, k: 3, hot: [1.7, 2.0, 0.4], body: [0.10, 0.55, 0.08] },
  'son-lua': { in: -0.62, out: -1.52, upto: 0.56, k: 3, hot: [2.9, 0.95, 0.14], body: [0.55, 0.10, 0.02] },
  giong: { in: -1.45, out: -2.45, upto: 0.78, k: 3, hot: [2.2, 0.95, 0.24], body: [0.34, 0.12, 0.04] },
  'giong+': { in: -0.7, out: -2.2, upto: 0.5, k: 3, hot: [3.0, 1.1, 0.2], body: [0.7, 0.16, 0.03] },
  hoa: { in: -0.95, out: -1.62, upto: 0.56, k: 4, hot: [0.95, 0.88, 0.74], body: [0.012, 0.013, 0.02] },
  'hoa-diep': { in: -0.95, out: -1.62, upto: 0.56, k: 4, hot: [2.0, 0.9, 0.2], body: [0.62, 0.035, 0.016] },
  'ho-nguyet': { in: -0.35, out: -1.86, upto: 0.5, k: 5, hot: [2.3, 0.42, 0.30], body: [0.16, 0.006, 0.014] },
  ho: { in: -0.35, out: -1.86, upto: 0.5, k: 5, hot: [2.4, 0.95, 0.3], body: [0.05, 0.015, 0.13] },
  lac: { in: -0.25, out: -1.30, upto: 0.5, k: 3, hot: [2.9, 0.85, 0.12], body: [0.5, 0.06, 0.012] },
  chan: { in: -1.5, out: -4.3, upto: 0.5, k: 1, hot: [2.3, 0.85, 0.2], body: [0.24, 0.17, 0.08] }, // chùy của trùm, số đo đã nhân cỡ người
  ly: { in: 0.02, out: -0.42, upto: 0.5, k: 6, hot: [0.45, 1.8, 1.7], body: [0.04, 0.2, 0.2] },
};
// Thổ Cẩm và Sơn Son Thếp Vàng: giữ dáng vệt của bản thường, đổi màu theo chỉ dệt hoặc son vàng
for (const [id, B] of Object.entries(BO)) if (B.cap === 2 || B.cap === 3) { const m = B.cap === 2 && [1, 3, 5].map((i) => (parseInt(B.mau[0].slice(i, i + 2), 16) / 255) ** 2.2); for (const d of ['', '+']) if (STYLE[B.cua + d]) STYLE[id + d] = { ...STYLE[B.cua + d], hot: m ? m.map((v) => 0.35 + v * 2.4) : [2.6, 1.5, 0.35], body: m ? m.map((v) => v * 0.45) : [0.5, 0.03, 0.012] }; }
const VERT = `attribute vec2 aT; varying vec2 vT; varying float vF; void main(){ vT=aT; vec4 w=modelMatrix*vec4(position,1.); vF=smoothstep(.9,3.4,distance(w.xyz,cameraPosition)); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = NOISE + /* glsl */`uniform float uTime,uFoe,uFade; uniform int uK; uniform vec3 uHot,uBody; varying vec2 vT; varying float vF;
void main(){ float a=vT.x,v=vT.y; if(a>=1.) discard; vec3 hot=uFoe>.5?vec3(2.2,.55,1.35):uHot; float left=1.-a,n=fbm3(vec2(v*6.,a*3.5-uTime*3.)),body=smoothstep(a*1.05,a*1.05+.35,n*.6+v*.62)*smoothstep(0.,.45,v); vec3 c=mix(uBody,hot*.34,v*v)*body*left; float al=body*left*.62;
  if(uK==0){ float tk=floor(uTime*24.); for(int i=0;i<3;i++){ float fi=float(i),y=.95-.27*fi+(vn(vec2(a*(9.+5.*fi)+tk*3.7,fi*9.+tk))-.5)*(.16+.10*fi),d=abs(v-y),k=(smoothstep(.040,.008,d)+.28*exp(-d*16.))*left*left; c+=mix(hot,vec3(2.4,2.9,3.4),smoothstep(.03,.0,d))*k*(1.-.25*fi); al=max(al,k*.8); } }
  else if(uK==1){ float g=vn(vec2(v*13.,a*9.))*.6+vn(vec2(v*31.,a*22.+5.))*.4,h=smoothstep(a*.95-.12,a*.95+.12,g*.8+v*.4); c=uBody*(.5+1.2*g)*h; al=h*(.5+.5*left)*smoothstep(0.,.2,v)*.95; }
  else if(uK==2){ float f=smoothstep(.52,.78,vn(vec2(v*15.,a*4.-uTime*5.))*.7+vn(vec2(v*34.,a*9.-uTime*7.))*.35+.25*v-.45*a); c+=mix(hot,vec3(1.1,1.35,1.4),.6)*f*left*.75; al=max(al*1.2,f*left*.8); }
  else if(uK==3){ float h=v*.95+(n-.5)*1.1-a*1.15; c=mix(uBody*body*left,hot*(.4+.9*h),smoothstep(.05,.55,h)); al=smoothstep(.0,.35,h)*.8; c*=smoothstep(-.1,.2,h); if(uFoe>.5) c*=vec3(1.,.55,.95)*.7; }
  else if(uK==4){ float h=smoothstep(a*1.15-.04,a*1.15+.07,vn(vec2(v*26.,a*1.6))*.62+vn(vec2(v*61.,a*3.))*.3+.12); c=uBody*h; al=h*smoothstep(.0,.12,v)*.97; c+=(uFoe>.5?vec3(1.3,.25,.6):hot*.22)*h*smoothstep(.8,1.,v)*left; }
  else if(uK==5){ vec2 q=vec2(v*9.,a*16.); c=uBody*(.5+n)*left; al=smoothstep(a*1.05,a*1.05+.25,n*.5+v*.7)*left*.92; c+=vec3(1.4,1.3,1.9)*step(.94,h21(floor(q*2.)))*smoothstep(.4,.1,length(fract(q*2.)-.5))*al; }
  else if(uK==6){ c*=.5; al*=.4; for(int i=0;i<4;i++){ float d=abs(v-(.97-.25*float(i)))+.02*sin(a*9.+float(i)),k=smoothstep(.055*left+.004,.0,d)*left; c+=mix(hot,vec3(2.2,2.8,2.7),smoothstep(.02,.0,d))*k; al=max(al,k); } }
  float ed=smoothstep(uK==1?.95:.86,1.,v)*pow(left,1.6)*(uK==4?0.:uK==1?.7:uK==6?.35:1.); c+=mix(hot,vec3(3.),.35)*ed*.9; al=max(al,ed); float w=vF*uFade; gl_FragColor=vec4(c*w,min(al,1.)*w); }`;
const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), pp = new THREE.Vector3(), qq = new THREE.Quaternion();
function make(scene, st) {
  const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(N * 6), 3), at = new THREE.BufferAttribute(new Float32Array(N * 4), 2), idx = []; for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  pos.setUsage(THREE.DynamicDrawUsage); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('aT', at); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VERT, fragmentShader: FRAG, uniforms: shared({ uFoe: { value: 0 }, uFade: { value: 1 }, uK: { value: st.k }, uHot: { value: new THREE.Vector3(...st.hot) }, uBody: { value: new THREE.Vector3(...st.body) } }) })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m);
  return { m, pos, at, list: [], was: null, st, hide() { m.visible = false; this.list.length = 0; this.was = null; }, drop() { scene.remove(m); g.dispose(); m.material.dispose(); } };
}
export const warmSweep = () => Object.values(STYLE).slice(0, 1).map((st) => { const T = make(new THREE.Group(), st); T.m.visible = true; return T.m; });
// Mỗi khung hình gọi một lần cho mỗi người. T: vệt của lần trước, M: người đang cầm vũ khí
export function sweep(T, M, id, foe, dt, scene) {
  const st = STYLE[id] ?? STYLE[goc(id)], hold = M.fig.hold; if (!st || !hold) { T?.drop(); return null; } if (T && T.st !== st) { T.drop(); T = null; } T ??= make(scene, st); const L = T.list;
  for (const e of L) e.t += dt; while (L.length && L.at(-1).t > LAST) L.pop();
  const G = M.g, on = M.fig.root.visible && G, sw = on && G.go; hold.updateWorldMatrix(true, false); hold.matrixWorld.decompose(p, q, s);
  if (sw && dt > 0 && G.t < st.upto && T.was) { // quay nhanh thì một khung hình đi cả thước, phải chen lát ở giữa cho cong
    for (let i = 1; i <= SUB; i++) { const k = i / SUB; pp.lerpVectors(T.was.p, p, k); qq.slerpQuaternions(T.was.q, q, k); a.set(0, st.in, 0).applyQuaternion(qq).add(pp); b.set(0, st.out, 0).applyQuaternion(qq).add(pp); L.unshift({ a: a.toArray(), b: b.toArray(), t: dt * (1 - k) }); } if (L.length > N) L.length = N; }
  if (on) { T.was ??= { p: new THREE.Vector3(), q: new THREE.Quaternion() }; if (dt > 0) { T.was.p.copy(p); T.was.q.copy(q); } } else T.was = null;
  T.m.visible = L.length > 2; if (!T.m.visible) return T;
  for (let i = 0; i < N; i++) { const e = L[Math.min(i, L.length - 1)], u = i < L.length ? Math.min(1, e.t / LAST) : 1; T.pos.array.set(e.a, i * 6); T.pos.array.set(e.b, i * 6 + 3); T.at.array.set([u, 0, u, 1], i * 4); }
  T.pos.needsUpdate = T.at.needsUpdate = true; T.m.material.uniforms.uFoe.value = foe ? 1 : 0; T.m.material.uniforms.uFade.value = OPT.calm ? 0.6 : 1; return T;
}
