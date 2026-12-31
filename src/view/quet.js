// Vệt quét của vũ khí: dải sáng dựng từ đúng đường mà lưỡi vừa đi qua, nên dáng vung thế nào thì vệt cong thế ấy
import * as THREE from 'three';
import { NOISE, OPT, shared } from './glsl.js';

const N = 40, SUB = 6, LAST = 0.15; // số lát, số lát chen giữa hai khung hình, vệt sống mấy giây
// in, out: đầu trong và đầu ngoài của lưỡi tính dọc cán; upto: nét nào sau phần này của đòn thì thôi vẽ. Tướng nào chưa khai thì chưa có vệt
const STYLE = { loi: { in: -0.55, out: -1.56, upto: 0.42, k: 0, hot: [0.42, 1.0, 2.9], body: [0.05, 0.11, 0.34] } };
const VERT = `attribute vec2 aT; varying vec2 vT; varying float vF; void main(){ vT=aT; vec4 w=modelMatrix*vec4(position,1.); vF=smoothstep(.9,3.4,distance(w.xyz,cameraPosition)); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = NOISE + /* glsl */`uniform float uTime,uFoe,uFade; uniform int uK; uniform vec3 uHot,uBody; varying vec2 vT; varying float vF;
void main(){ float a=vT.x,v=vT.y; if(a>=1.) discard; vec3 hot=uFoe>.5?vec3(2.2,.55,1.35):uHot; float left=1.-a,n=fbm3(vec2(v*6.,a*3.5-uTime*3.)),body=smoothstep(a*1.05,a*1.05+.35,n*.6+v*.62)*smoothstep(0.,.45,v); vec3 c=mix(uBody,hot*.34,v*v)*body*left; float al=body*left*.62;
  if(uK==0){ float tk=floor(uTime*24.); for(int i=0;i<3;i++){ float fi=float(i),y=.95-.27*fi+(vn(vec2(a*(9.+5.*fi)+tk*3.7,fi*9.+tk))-.5)*(.16+.10*fi),d=abs(v-y),k=(smoothstep(.040,.008,d)+.28*exp(-d*16.))*left*left; c+=mix(hot,vec3(2.4,2.9,3.4),smoothstep(.03,.0,d))*k*(1.-.25*fi); al=max(al,k*.8); } }
  float ed=smoothstep(.86,1.,v)*pow(left,1.6); c+=mix(hot,vec3(3.),.35)*ed*.9; al=max(al,ed); float w=vF*uFade; gl_FragColor=vec4(c*w,min(al,1.)*w); }`;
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
  const st = STYLE[id], hold = M.fig.hold; if (!st || !hold) { T?.drop(); return null; } if (T && T.st !== st) { T.drop(); T = null; } T ??= make(scene, st); const L = T.list;
  for (const e of L) e.t += dt; while (L.length && L.at(-1).t > LAST) L.pop();
  const G = M.g, on = M.fig.root.visible && G, sw = on && G.go; hold.updateWorldMatrix(true, false); hold.matrixWorld.decompose(p, q, s);
  if (sw && dt > 0 && G.t < st.upto && T.was) { // quay nhanh thì một khung hình đi cả thước, phải chen lát ở giữa cho cong
    for (let i = 1; i <= SUB; i++) { const k = i / SUB; pp.lerpVectors(T.was.p, p, k); qq.slerpQuaternions(T.was.q, q, k); a.set(0, st.in, 0).applyQuaternion(qq).add(pp); b.set(0, st.out, 0).applyQuaternion(qq).add(pp); L.unshift({ a: a.toArray(), b: b.toArray(), t: dt * (1 - k) }); } if (L.length > N) L.length = N; }
  if (on) { T.was ??= { p: new THREE.Vector3(), q: new THREE.Quaternion() }; if (dt > 0) { T.was.p.copy(p); T.was.q.copy(q); } } else T.was = null;
  T.m.visible = L.length > 2; if (!T.m.visible) return T;
  for (let i = 0; i < N; i++) { const e = L[Math.min(i, L.length - 1)], u = i < L.length ? Math.min(1, e.t / LAST) : 1; T.pos.array.set(e.a, i * 6); T.pos.array.set(e.b, i * 6 + 3); T.at.array.set([u, 0, u, 1], i * 4); }
  T.pos.needsUpdate = T.at.needsUpdate = true; T.m.material.uniforms.uFoe.value = foe ? 1 : 0; T.m.material.uniforms.uFade.value = OPT.calm ? 0.6 : 1; return T;
}
