// Chiêu của bộ Long Vương: cùng chỗ đứng, cùng đường bay, cùng nhịp với Thủy Tinh thường (nuoc.js vẫn lo phần ấy), chỉ thay cá, vòi, cá voi bằng rồng nước phát sáng và thêm ngọc, vàng.
// Con rồng nặn thẳng đuột (art/rong.py), mõm ở gốc toạ độ, đuôi ở -z; shader đỉnh uốn nó theo 12 điểm của đường bay
import * as THREE from 'three';
import { NOISE, OPT, U } from './glsl.js';
import { LIT, lit } from './light.js';
import { unpack } from './flesh.js';
import { createNuoc } from './nuoc.js';
import { den, song, toi, van } from './luc.js';
import { KITS, TICK } from '../sim/data.js';
import { leap } from '../sim/skills.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const unpackRong = (raw) => unpack(raw);

const DAU = 0.95, THAN = 3.05, N = 12; // trùng với art/rong.py
const VERT = /* glsl */`uniform vec3 uP[${N + 2}],uUp; uniform float uW,uLen,uPl; varying vec3 vW,vN; varying vec2 vT; varying float vS;
void main(){ vT=uv; float d=-position.z,h=min(${DAU}*uW,uLen*.45),arc=d<${DAU}?d*h/${DAU}:h+(d-${DAU})/${THAN.toFixed(2)}*(uLen-h); vS=clamp(arc/uLen,0.,1.);
  float s=clamp(arc/uLen,0.,1.)*${N - 1}.; int i=int(min(floor(s),${N - 2}.)); float f=s-float(i); vec3 a=uP[i],b=uP[i+1],c=uP[i+2],e=uP[i+3];
  vec3 p=b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-e+f*(3.*(b-c)+e-a))),t=normalize(-(.5*(c-a)+f*(2.*a-5.*b+4.*c-e)+1.5*f*f*(3.*(b-c)+e-a))+vec3(0.,0.,1e-5)); if(arc<0.) p-=t*arc;
  vec3 R,Up; if(uPl>.5){ R=normalize(uUp-t*dot(uUp,t)); Up=cross(t,R); } else { Up=normalize(uUp-t*dot(uUp,t)); R=cross(Up,t); } // uPl: uUp là hướng ngang của đường bay nằm gọn trong một mặt phẳng, không thì là hướng lưng
  p+=(R*position.x+Up*position.y)*uW; vec3 n=R*normal.x+Up*normal.y+t*normal.z; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = `uniform float uTime,uFade,uFoe,uSeed,uLow,uHot,uGan,uMu; uniform vec3 uMuC; uniform sampler2D tC,tN,tM,tB; varying vec3 vW,vN; varying vec2 vT; varying float vS;\n${NOISE}${LIT}` + /* glsl */`
void main(){ float xa=distance(vW,cameraPosition); if(vW.y<uLow||h21(floor(gl_FragCoord.xy))>smoothstep(.9,3.2,xa)*uGan+1.-uGan) discard; // sát ống kính thì tan ra
  vec3 w1=texture2D(tB,vec2(vS*3.-uTime*.55,vT.y*2.+uSeed)).rgb; float left=uFade*1.15-w1.b*.62-w1.r*.40; if(left<0.) discard;
  vec3 V=normalize(cameraPosition-vW),n=normalize(vN); if(!gl_FrontFacing) n=-n;
  vec3 n3=texture2D(tN,vT).xyz,m=texture2D(tM,vT).xyz,base=texture2D(tC,vT).rgb; vec2 b=n3.xy*2.-1.;
  vec3 px=dFdx(vW),py=dFdy(vW); vec2 tx=dFdx(vT),ty=dFdy(vT); vec3 a=cross(n,px),e=cross(py,n),T=e*tx.x+a*ty.x,B=e*tx.y+a*ty.y; float d=max(dot(T,T),dot(B,B)); vec3 N=normalize(n+(T*b.x+B*b.y)*(d>0.?inversesqrt(d):0.)/max(sqrt(1.-min(dot(b,b),.9)),.3));
  bool foe=uFoe>.5; if(foe) base=mix(base,base.bgr*vec3(1.25,.62,.95),.55); vec3 sang=foe?vec3(2.3,.50,1.15):vec3(.12,1.35,1.75),vang=foe?vec3(2.0,.85,.9):vec3(1.9,1.15,.34);
  vec3 c=shine(base*1.25,m.y,m.z*.8,mix(.6,1.,m.x),N,V,1.,.45); float nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,2.4);
  float song=pow(.5+.5*sin(vS*17.-uTime*11.+uSeed),6.); // luồng sáng chạy từ mõm xuống đuôi
  c+=base*n3.z*(3.4+2.*uHot+3.*song)+sang*fr*(.34+.55*w1.r+.5*song)*(1.+.5*uHot); c+=vang*song*m.z*.22*(.4+base.r); c+=hat(vW,base,m.y,m.z*.6,N,V,.3);
  c=mix(c,sang*1.5+vec3(.3),smoothstep(.70,.95,w1.r+.15*song)*.38); // bọt nước bám trên vảy
  c=mix(sang*2.2,c,smoothstep(0.,.14,left+step(1.,uFade))); c=mix(uMuC,c*(1.-.3*uDark),exp(-xa*uMu)); gl_FragColor=vec4(c,1.); }`;

export function createRong(A, R, T) {
  const { temp, set, emit, flash, ring, shards, KIND } = T, { GOLD, STAR } = KIND;
  const mat = (foe) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: lit({ uP: { value: Array.from({ length: N + 2 }, () => V()) }, uUp: { value: V(0, 1, 0) }, uPl: { value: 0 }, uW: { value: 1 }, uLen: { value: 3 }, uFade: { value: 1 }, uFoe: { value: foe ? 1 : 0 }, uSeed: { value: Math.random() * 9 }, uLow: { value: -0.6 }, uHot: { value: 0 }, uGan: { value: 1 }, uMu: { value: 0 }, uMuC: { value: V(0.02, 0.045, 0.062) }, uQ: { value: 0 }, uT: { value: 0 }, tC: { value: R.mau }, tN: { value: R.huong }, tM: { value: R.chat }, tB: { value: A.tex.bot } }) });
  // Một con rồng. way(s, t, p): điểm p ở phần s của thân (0 mõm, 1 chót đuôi) lúc t; w: độ to, len: dài mấy mét
  function rong(foe, { w = 1, len = 3, up = [0, 1, 0], plane = false, low = -0.6, phim = false, way }) { // phim: máy quay sát mặt nên không tan dần khi lại gần
    const m = new THREE.Mesh(R.geo, mat(foe)), u = m.material.uniforms, P = u.uP.value; m.frustumCulled = false; u.uW.value = w; u.uLen.value = len; u.uUp.value.set(...up); u.uPl.value = plane ? 1 : 0; u.uLow.value = phim ? -1e4 : low; u.uGan.value = phim ? 0 : 1; m.userData.way = way;
    m.uon = (t) => { for (let i = 0; i < N; i++) m.userData.way(i / (N - 1), t, P[i + 1]); P[0].copy(P[1]).multiplyScalar(2).sub(P[2]); P[N + 1].copy(P[N]).multiplyScalar(2).sub(P[N - 1]); }; m.onBeforeRender = () => m.uon(U.uTime.value); return m;
  }
  const boi = (len, sway, rise, rate, seed) => (s, t, p) => { const k = s ** 0.8; return p.set(S(s * 7.5 - t * rate + seed) * sway * k, C(s * 6 - t * rate * 0.8 + seed) * rise * k, 0.35 - s * len); };
  // Thay cho từng con thú của bản thường, cùng cỡ và cùng hướng đầu
  const thu = { sword: (foe, o) => rong(foe, { w: 0.62, len: 2.35, way: boi(2.35, 0.20, 0.13, 17, Math.random() * 9), ...o }), shark: (foe, o) => rong(foe, { w: 1.75, len: 6.2, way: (s, t, p) => p.set(S(s * 7 - t * 9) * 0.55 * s, 0.22 + 0.30 * S(s * 8.5 - t * 8) * s + 0.30 * (1 - s) ** 6, 2.75 - s * 6.2), ...o }), whale: (foe, o) => rong(foe, { w: 2.3, len: 9, way: boi(9, 0.9, 0.6, 5, 1), ...o }) };
  const giu = (q, foe) => { // rồng cuộn quanh xoáy nước: lúc quấy thì bơi sát mép vòng, lúc siết thì quấn thắt vào người
    const r = q.r, m = rong(foe, { w: foe ? 1.45 : 2.7, len: r * 4.9, way: (s, _, p) => { const t = m.material.uniforms.uT.value, k = m.material.uniforms.uQ.value, up = ease(k), g = ease(k - 1), a = t * 3.1 - s * PI * 2 * (0.84 + 0.75 * g), R1 = r * (0.90 + (0.34 - 0.90) * g) * (1 - 0.06 * S(s * 9 - t * 7) * (1 - g)); return p.set(C(a) * R1, (0.30 + (foe ? 1.0 : 1.7) * (1 - s) ** 3 * (1 + 0.2 * S(t * 5))) * (1 - g) + (0.25 + 2.7 * (1 - s)) * g - 2.2 * (1 - up), S(a) * R1); } }); m.material.uniforms.uSeed.value = (Math.abs(q.x * 7.3 + q.z * 3.1)) % 9; return m; };
  const X = {
    LAM: [0.75, 1.75, 2.1], HONG: [2.5, 0.8, 1.4], defs: { LONG: 1 }, grip: giu,
    khoi: (k, foe, o = {}) => o.pod !== undefined ? rong(foe, { w: 0.80, len: 3.6, low: o.low, way: (s, t, p) => { const h = t * 6.5 + o.pod * 2.1; return p.set(0.18 * S(h * 0.5 - s * 5), 0.45 + 0.95 * S(h - s * 4.6) * (1 - 0.3 * s), 1.1 - s * 3.5); } }) : thu[k]?.(foe, { low: o.low ?? -0.6 }),
  };
  const K = createNuoc(A, T, X), { mesh, tung, san, wet, giot, mist, do_, mua, sang } = K.nghe;

  // Rồng cuộn chầu ngọc in trên mặt sân: hiện dần theo vòng từ mõm tới đuôi, sáng vàng rồi tan
  const MAM = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), PRE = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const tron = (foe, r) => { const m = mesh(MAM, 'varying vec2 vT; varying vec3 vW; void main(){ vT=vec2(uv.x,1.-uv.y); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', /* glsl */`uniform sampler2D tD; uniform float uQ,uFade,uFoe,uHot,uTime; varying vec2 vT; varying vec3 vW;
    void main(){ if(length(vW.xz)>30.2) discard; vec4 d=texture2D(tD,vT); vec2 q=vT*2.-1.; float a=atan(q.x,q.y)/6.2832+.5,on=smoothstep(a-.08,a,uQ*1.15),r=length(q); vec3 c=uFoe>.5?mix(d.rgb,d.rrr*vec3(1.6,.42,.85),.7):d.rgb; float l=pow(.5+.5*sin(a*31.-uTime*9.),4.);
      c*=.75+uHot*.9+l*.8; float al=d.a*on*uFade,hao=exp(-abs(r-.72)*9.)*on*uFade*uHot*.5; c=c*al+(uFoe>.5?vec3(1.3,.25,.6):vec3(.8,.42,.10))*hao*.7; gl_FragColor=vec4(c,min(1.,al*.92+hao*.3)); }`, PRE, { tD: { value: R.tron }, uHot: { value: 1 } }, 3); set(m, 'uFoe', foe ? 1 : 0); m.scale.setScalar(r); return m; };
  const an = (foe, p, r, life, { turn = 1, hot = 1, delay = 0 } = {}) => { if ((p.y ?? 0) > 0.6) return; const m = tron(foe, r), y0 = Math.random() * 6.3; m.position.set(p.x, 0.075, p.z); temp(m, life, (_, k) => { set(m, 'uQ', ease(k / 0.28)); set(m, 'uHot', hot * (1 - 0.75 * ease(k / 0.7))); set(m, 'uFade', 1 - ease((k - 0.55) / 0.45)); m.rotation.y = y0 + turn * 0.9 * (1 - (1 - k) ** 2); m.scale.setScalar(r * (0.82 + 0.18 * ease(k / 0.35))); }, { delay }); };
  const ngoc = (n, at, r, o = {}) => emit(n, STAR, { at, speed: [1, r], up: true, life: [0.5, 1.2], size: [0.07, 0.24], g: 1.5, ...o }), vang = (n, at, v, o = {}) => emit(Math.round(n * (OPT.calm ? 0.5 : 1)), GOLD, { at, box: 0.4, v, speed: [1, 6], up: true, life: [0.5, 1.2], size: [0.05, 0.17], g: 9, ...o });
  // Rồng vọt từ dưới sân lên theo đường xoắn rồi tan thành nước
  const vot = (foe, p, { h = 7, r = 1.6, w = 1.5, len = 6, life = 1.0, a0 = 0, out = 0, delay = 0 }) => { let k1 = 0; const m = rong(foe, { w, len, low: -0.2, way: (s, _, q) => { const e = k1 * 1.5 - s * 0.62, a = a0 + e * 4.2, y = e * h, R1 = r * (0.35 + 0.65 * clamp(e)) + out * Math.max(0, e); return q.set(C(a) * R1, y, S(a) * R1); } }); m.position.set(p.x, p.y ?? 0, p.z); temp(m, life, (_, k) => { k1 = 1 - (1 - k) ** 1.7; set(m, 'uFade', 1 - ease((k - 0.62) / 0.38)); set(m, 'uHot', 1 - k); }, { delay }); return m; };
  // Rồng lướt sát sân theo một hướng rồi tan, chỉ để kết nhát bổ
  const phong = (foe, p, dx, dz, { d = 3, w = 1, len = 3.4, life = 0.5, y = 0.7 }) => { let k1 = 0; const m = rong(foe, { w, len, low: 0, way: (s, _, q) => { const x = k1 * (d + len) - s * len; return q.set(0.22 * S(s * 7 - k1 * 9) * s, y + 0.9 * S(clamp(x / (d + 0.6)) * PI) - (x < 0 ? -x * 0.9 : 0), x); } }); m.position.set(p.x, p.y ?? 0, p.z); m.rotation.y = Math.atan2(dx, dz); temp(m, life, (_, k) => { k1 = ease(k * 0.9 + 0.05); set(m, 'uFade', 1 - ease((k - 0.5) / 0.5)); set(m, 'uHot', 1 - k); }); };

  // Rồng lớn xuyên qua người bị hạ rồi vút lên trời, trôi chậm theo cú quay chậm
  const xuyen = (p, d) => { let k1 = 0; const m = rong(false, { w: 2.4, len: 9, low: 0, phim: true, way: (s, _, q) => { const e = k1 * 1.55 - s * 0.62; return q.set(d.x * (e * 13 - 6), 1.1 + 0.5 * S(e * 5) + 7 * Math.max(0, e - 0.55) ** 2, d.z * (e * 13 - 6)); } }); m.position.set(p.x, 0, p.z); temp(m, 0.62, (_, k) => { k1 = k; set(m, 'uHot', 0.8); set(m, 'uFade', 1 - ease((k - 0.72) / 0.28)); }); };

  const zone = { ...K.zone,
    // Rồng trồi lên từ dưới mặt trống, đội người trúng đòn bay vòng qua đỉnh rồi lao đầu xuống. Mõm rồng đi đúng đường leap() của phần luật, thân nối theo sau
    whale: (q, foe) => {
      const g = new THREE.Group(), d = san(1, foe, q.r * 1.12), e = tron(foe, q.r * 0.96), wait = q.delay / TICK, air = KITS.thuy.v.air / TICK, side = V(q.sx, 0, q.sz), Z = V(), was = V(); let u = -9; d.position.y = 0.05; e.position.y = 0.07; g.add(d, e);
      const w = rong(foe, { w: foe ? 2.2 : 2.9, len: 9.5, up: [-q.sz, 0, q.sx], plane: true, low: -0.4, way: (s, _, p) => { const k = u / air - s * 0.62, c = clamp(k), [x, h] = leap(c); p.copy(side).multiplyScalar(x + 0.35 * S(s * 8 - u * 9) * s); p.y = h + 0.45 + (k < 0 ? k * air * 17 : k > 1 ? -(k - 1) * air * 24 : 0); return p.addScaledVector(Z.set(-q.sz, 0, q.sx), 0.55 * S(s * 7 - u * 7) * s); } }); w.visible = false; g.add(w);
      return { g, up: (t) => {
        u = t - wait; const k = clamp(t / wait); set(d, 'uQ', k); set(d, 'uT', t); set(d, 'uFade', ease(t / 0.12) * (1 - ease((u - 0.1) / 0.5))); set(e, 'uQ', 0.15 + 0.85 * k); set(e, 'uHot', 0.15 + 0.9 * k * k); set(e, 'uFade', ease(t / 0.15) * (1 - ease((u - 0.05) / 0.4))); e.rotation.y = -t * (0.7 + 1.6 * k * k); w.visible = u > -0.07; set(w, 'uHot', 0.5); if (w.visible) { const [x, h] = leap(clamp(u / air)); was.copy(side).multiplyScalar(x).setY(h + 0.6); }
      }, trail: () => { if (!w.visible) { const a = Math.random() * 6.3, r = q.r * 0.8; giot(2, [q.x + S(a) * r, q.y + 0.1, q.z + C(a) * r], [0, 4, 0], 0.4, { life: [0.25, 0.5] }); vang(1, [q.x + S(a) * r, 0.15, q.z + C(a) * r], [0, 3, 0]); return; }
        const P = w.material.uniforms.uP.value; for (let i = 0; i < 4; i++) { const p = P[1 + Math.floor(Math.random() * N)]; if (p.y > 0.2) { giot(3, [q.x + p.x, q.y + p.y, q.z + p.z], [0, 1, 0], 0.9, { box: 0.9, life: [0.4, 0.95], size: [0.09, 0.30] }); vang(1, [q.x + p.x, q.y + p.y, q.z + p.z], [0, 1, 0], { box: 0.8 }); } } ngoc(2, [q.x + was.x, was.y, q.z + was.z], 3); den(q.x + was.x, was.y + 0.6, q.z + was.z, 8, sang(foe, 0.5), 0.12); } };
    },
  };

  return { ...K, zone, rong, tron, an, vot, xuyen, ngoc, vang, warm: () => [...K.warm(), rong(false, { way: boi(3, 0.2, 0.2, 9, 0) }), tron(false, 1)],
    on(e, m, foe, now, lean, id) {
      const f = m.f[e.by], V_ = e.t === 'land' && e.kind === 'whale', F_ = e.t === 'land' && e.kind === 'slam'; if (!V_ && !F_ && !K.on(e, m, foe, now, lean, id)) return false; const yaw = f.yaw + PI, dx = S(yaw), dz = C(yaw), at = [e.x, (e.y ?? 0) + 0.5, e.z]; // phần chung đã vẽ xong, dưới đây là lớp rồng, vàng và ngọc
      if (V_) { lean[e.by] = 1.3; do_(e, 1.6, foe); mua(e, e.r * 1.2, 7, 1.4, foe); tung('vanh', foe, e, 1.25 * (e.r / 3.7)); tung('vanh', foe, e, 0.7 * (e.r / 3.7), { delay: 0.1, rate: 1.2 }); wet(foe, e, e.r * 1.35, 3); giot(50, [e.x, e.y + 0.4, e.z], [0, 11, 0], 1.5, { box: 1.3, up: true, life: [0.6, 1.25], size: [0.08, 0.30] }); mist(10, at, { box: 1.5, v: [0, 3, 0], size: [0.9, 2] }); ring(e.x, e.z, 1.1); } // cột nước của bản thường che mất con rồng nên chỉ giữ vành
      if (F_) { const s = e.r / 3.7; lean[e.by] = 1.5; do_(e, 2.4, foe); mua(e, e.r * 1.6, 8, 1.8, foe); tung('vanh', foe, e, 1.9 * s); tung('vanh', foe, e, 1.1 * s, { delay: 0.14, rate: 1.1 }); wet(foe, e, e.r * 1.9, 3.6); shards(30, e, 1.6); giot(90, [e.x, e.y + 0.4, e.z], [0, 8, 0], 2.2, { box: 1.6, up: true, life: [0.5, 1.2], size: [0.08, 0.34] }); for (let i = 0; i < 9; i++) { const a = i * 0.698; mist(3, [e.x + S(a) * 2, 0.4, e.z + C(a) * 2], { v: [S(a) * 7, 1.4, C(a) * 7], size: [1, 2.6], life: [0.5, 1.1] }); } ring(e.x, e.z, 2); }
      if (e.t === 'slash') { vang(e.n === 3 ? 20 : 8, [e.x + dx * 2, e.y + 1.2, e.z + dz * 2], [dx * 6, 2, dz * 6]); if (e.n === 3) { const q = { x: e.x + dx * 0.4, y: e.y, z: e.z + dz * 0.4 }; phong(foe, q, dx, dz, { d: 2.6, w: 1.0, len: 3.2, life: 0.55 }); an(foe, { x: e.x + dx * 2.6, y: e.y, z: e.z + dz * 2.6 }, 1.9, 0.9); } }
      else if (e.t === 'fire' && e.key === 'z') { vang(10, [e.x + dx * 1.6, e.y + 1.2, e.z + dz * 1.6], [dx * 9, 1.5, dz * 9]); ngoc(5, [e.x + dx * 1.6, e.y + 1.2, e.z + dz * 1.6], 4); if (e.n === 2) an(foe, e, 1.7, 0.8); }
      else if (e.t === 'fire' && e.key === 'c') { an(foe, e, 2.4, 0.9); vang(16, at, [0, 5, 0]); ngoc(10, at, 5); }
      else if (e.t === 'land' && e.kind === 'whirl') { an(foe, e, e.r * 1.05, 1.5); van(e.x, e.z, e.r * 2.4, foe ? [1.6, 0.5, 0.8] : [1.7, 1.0, 0.3], 1.1); vang(40, at, [0, 8, 0], { box: 1.2 }); ngoc(24, at, 9); }
      else if (e.t === 'land' && e.kind === 'whale') { an(foe, e, e.r * 1.35, 1.8, { turn: -1 }); van(e.x, e.z, e.r * 3, foe ? [1.6, 0.5, 0.8] : [1.8, 1.05, 0.3], 1.2); vang(50, at, [0, 9, 0], { box: 1.4 }); ngoc(30, at, 11); den(e.x, 1.6, e.z, 11, foe ? [2, 0.8, 1] : [2.0, 1.25, 0.45], 0.6); }
      else if (e.t === 'land' && e.kind === 'slam') { const s = e.r / 3.7; an(foe, e, e.r * 1.9, 2.6, { hot: 1.3 }); for (let i = 0; i < 3; i++) vot(foe, e, { h: 8.5, r: 1.5 * s, w: foe ? 1.4 : 1.9, len: 7, life: 1.25, a0: i * 2.094, out: 1.5, delay: 0.04 + 0.05 * i }); van(e.x, e.z, e.r * 4, foe ? [1.8, 0.5, 0.9] : [2.1, 1.25, 0.36], 1.4); vang(90, at, [0, 11, 0], { box: 1.6, speed: [2, 9] }); ngoc(60, at, 14); den(e.x, 2, e.z, 14, foe ? [2.4, 0.9, 1.2] : [2.4, 1.5, 0.5], 0.8, 0.1); song(e.x, 1, e.z, 7, 1, 0.5); toi(0.3, 0.8); }
      else if (e.t === 'dash') vang(8, at, [0, 2, 0]);
      else if (e.t === 'hit' && e.dmg > 0) { const big = e.dmg >= 90, mid = e.dmg >= 28; vang(big ? 44 : mid ? 18 : 6, [e.x, e.y, e.z], [0, 3, 0], { speed: [2, big ? 11 : 7] }); if (mid) { ngoc(big ? 22 : 8, [e.x, e.y, e.z], big ? 9 : 5); flash(e.x, e.y, e.z, big ? 1.3 : 0.6); } }
      return true;
    },
  };
}
