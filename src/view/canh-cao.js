// Cao Lỗ ngoài trận. Ra sân: ngửa nỏ bắn đúng một phát lên trời, một mũi tách thành muôn mũi, rơi xuống cắm quanh chân thành hình ốc của thành Cổ Loa; mũi cuối cùng ông khỏi nhìn, chỉ né vai nửa bước.
// Ăn mừng: cũng một phát lên trời, tên rơi xuống vẽ lại nguyên hình kẻ thua trên mặt sân mà không trúng mũi nào, rồi Rùa Vàng thủng thỉnh bò tới bên chân
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, S, K, V, bump, clamp, close, lin, mix, out, reel, set, ss } from './phim.js';
import { DUST } from './chung.js';
import { NOISE, U } from './glsl.js';
import { LIT, lit } from './light.js';

// ---------- Mưa tên ----------
// Mũi tên chĩa xuống, đầu nhọn ở gốc toạ độ, đuôi ở trên. uv.x: 0 thân tre, 1 mũi đồng, 2 cánh
const TEN = (() => { const mk = (g, k) => { const n = g.attributes.position.count, u = new Float32Array(n * 2); for (let i = 0; i < n; i++) u[i * 2] = k; g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; }, canh = (w) => new THREE.PlaneGeometry(0.055, 0.17).translate(0.0275, 0.92, 0).rotateY(w); return mergeGeometries([mk(new THREE.CylinderGeometry(0.011, 0.011, 0.94, 7).translate(0, 0.55, 0), 0), mk(new THREE.ConeGeometry(0.030, 0.17, 4).rotateX(PI).translate(0, 0.085, 0), 1), ...[0, 2.094, 4.189].map((w) => mk(canh(w), 2))]); })();
const TEN_V = 'varying vec3 vN,vP,vW; varying float vK; void main(){ vP=position; vK=uv.x; vec4 p=instanceMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vec4 w=modelMatrix*p; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const TEN_F = `precision highp float; varying vec3 vN,vP,vW; varying float vK; uniform float uTime; ${NOISE}${LIT} void main(){ if(vW.y<.004) discard; vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec3 b; float r=.6,m=0.; if(vK<.5){ b=mix(vec3(.42,.27,.11),vec3(.20,.03,.02),step(.80,vP.y)); b*=.8+.3*vn(vP.xz*300.+vP.y*9.); b=mix(b,vec3(.75,.50,.18),smoothstep(.012,.004,abs(vP.y-.79))); } else if(vK<1.5){ b=vec3(.62,.42,.16); r=.3; m=.85; } else { b=mix(vec3(.26,.020,.014),vec3(.62,.50,.34),smoothstep(.93,.95,vP.y)*smoothstep(.985,.965,vP.y))*(.7+.5*vn(vec2(vP.y*160.,length(vP.xz)*60.))); float e=(vP.y-.835)/.17; if(length(vP.xz)>.055*smoothstep(-.05,.45,e)+.008*vn(vec2(vP.y*120.,1.))-.004) discard; }
  vec3 c=shine(b,r,m,1.,N,V,1.,.3); gl_FragColor=vec4(c*(1.-.35*uDark),1.); }`;
// list: [x, z, giây chạm đất]; at(t): đặt mọi mũi tên theo thời gian. Rơi thẳng, cắm phập rồi rung
function muaTen(n) {
  const m = new THREE.InstancedMesh(TEN, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: lit({}), vertexShader: TEN_V, fragmentShader: TEN_F }), n), q = new THREE.Quaternion(), e = new THREE.Euler(), M = new THREE.Matrix4(), p = V(), s = V(); m.frustumCulled = false;
  return { m, dat(C, list, t) { m.visible = true; list.forEach(([x, z, h, ng = 0.10, hw = 0], i) => { const u = t - h, w = i * 2.4, run = u > 0 ? 0.10 * S(u * 62) * Math.exp(-u * 9) : 0; C.at(p, x, z, u < 0 ? -u * 34 - 0.10 : -0.10); e.set(ng * K(w) + run, i, ng * S(w) + run * 0.6); M.compose(p, q.setFromEuler(e), s.setScalar(u < -0.45 ? 0 : 0.74)); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; } };
}
const bui = (C, x, z, k = 1) => { const p = C.xyz(x, z); C.art.puff(0.7 * k, DUST, { at: [p.x, 0.1, p.z], box: 0.06, speed: [0.4, 1.4], up: true, life: [0.3, 0.6], size: [0.18, 0.4] }); if (Math.random() < 0.6 * k) C.fx.emit(2, C.fx.KIND.GOLD, { at: [p.x, 0.08, p.z], speed: [0.6, 2.4], up: true, life: [0.2, 0.5], size: [0.02, 0.06], g: 8 }); };
const NGAM = { hw: -10, tw: -6, tp: -16, np: -34, hy: -0.10, gx: -0.12, gy: 0.52, gz: 0.30, az: 4, el: 72, ro: 90, os: -0.44, ok: 1, lx: 0.22, lz: 0.22, rx: -0.24, rz: -0.24 };

// ---------- Ra sân ----------
const BAN = 0.62, TACH = 1.02, MUA = 1.30, HET = 2.22, CUOI = 2.52, VAO = 3.2, N = 92;
export const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('cao'), mua = muaTen(N + 1), ten = close(k.models.ten({ foe: false })), a = V(), b = V(), c = V(), P = V(); ten.rotation.order = 'YXZ';
  // Ba vòng thành xoáy vào trong, ngoài rơi trước
  const list = Array.from({ length: N }, (_, i) => { const u = i / N, w = u * 3 * 2 * PI + 0.6, r = mix(4.3, 1.15, u); return [K(w) * r, S(w) * r, MUA + 0.10 + (HET - MUA - 0.10) * u ** 0.85, 0.07]; }); list.push([-0.02, -0.30, CUOI, 0.05]);
  C.cue(BAN, () => { C.hero.root.updateWorldMatrix(true, true); C.hero.hold.getWorldPosition(P); const at = [P.x, P.y + 0.7, P.z]; k.seal(at, [0, 1, 0], 1.5, false); art.loe(...at, 1.8, [2.4, 1.5, 0.5], 0.14); fx.emit(26, fx.KIND.SPARK, { at, box: 0.08, v: [0, 14, 0], speed: [1, 5], life: [0.1, 0.3], size: [0.3, 0.9], g: 3 }); });
  C.cue(TACH, () => { const at = C.arr(0.1, 0, 12.5); k.seal(at, [0, 1, 0], 4.2, false, { life: 0.36 }); art.loe(...at, 3, [2.4, 1.5, 0.5], 0.16); }); list.forEach(([x, z, h], i) => C.cue(h, () => bui(C, x, z, i === N ? 2 : 1)));
  return {
    props: [mua.m, ten], tune: 'cao:vao', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero; C.foe.root.visible = false; C.land(0, 1, 0.01); const ne = bump(CUOI - 0.16, CUOI + 0.5, t); C.put(F, C.at(a, 0, 0.16 * ss(CUOI - 0.14, CUOI - 0.02, t)), 0);
      C.play(F, {}, [[0, { ...NGAM, np: -10, el: 30, tp: -4, gy: 0.44 }], [0.40, NGAM], [BAN, NGAM], [BAN + 0.05, { ...NGAM, gy: 0.40, tp: -10, hy: -0.18 }], [BAN + 0.3, NGAM], [1.5, { rest: 1, np: 4, hw: 0, gx: -0.36, gy: 0.16, gz: 0.2, az: -14, el: 80, ro: 60, ok: 0, ox: 0.10, oy: 0.36, oz: 0.34, tp: 0 }], [2.3, { rest: 1, np: 10, hw: 0, gx: -0.36, gy: 0.16, gz: 0.2, az: -14, el: 80, ro: 60, ok: 0, ox: 0.10, oy: 0.36, oz: 0.34, tp: 0 }], [CUOI - 0.02, { rest: 1, np: 8, hw: 14, tr: -10, gx: -0.36, gy: 0.16, gz: 0.2, az: -14, el: 80, ro: 60, ok: 0, ox: 0.10, oy: 0.36, oz: 0.34, tp: 0 }], [2.95, { rest: 1, np: 0, ox: 0.3, oy: 0.06, oz: -0.06, tp: -2 }]], t);
      const y = 2.1 + (t - BAN) * 26; ten.visible = t > BAN && t < TACH; C.at(ten.position, 0.12, -0.08, y); ten.rotation.set(-PI / 2, C.face, 6 * t); ten.scale.setScalar(0.62); mua.dat(C, list, t); mua.m.visible = t > MUA - 0.02;
      if (t < 0.52) { const q = t / 0.52; C.lens(cam, C.at(b, mix(1.7, 1.5, q), mix(1.35, 1.15, q), mix(1.25, 0.95, q)), C.at(c, 0.05, -0.08, mix(1.40, 1.62, q)), mix(40, 48, q), 0.05); }
      else if (t < MUA) { const q = lin(0.52, TACH, t), e = ss(TACH, MUA, t); C.lens(cam, C.at(b, 1.15, 0.2, 14.4), C.at(c, 0.05, -0.05, 0), mix(30, 44, ss(0, 1, q)), 0.5 - 0.35 * q, 0.10 * e); if (t > BAN) C.smear(cam, post, C.at(b, 0, 0, 2), 0.05 * bump(BAN, BAN + 0.3, t)); } // nhìn từ trên trời xuống, tên bay thẳng vào ống kính
      else { const q = ss(0, 1, lin(MUA, HET + 0.1, t)), g = out(lin(HET, VAO, t), 2); C.lens(cam, C.at(b, mix(mix(5.2, 4.4, q), 3.5, g), mix(mix(3.4, 1.9, q), 0.75, g), mix(mix(5.6, 3.6, q), 1.0, g)), C.at(c, 0, 0, mix(mix(0.2, 0.55, q), 1.14, g)), mix(54, 42, g), 0, 0.03 + 0.10 * Math.exp(-Math.max(0, t - CUOI) * 12) * (t > CUOI)); }
    },
  };
});

// ---------- Ăn mừng ----------
const BAN2 = 0.42, DAU = 1.10, XONG = 2.45, SOT = 3.15, LEN = 5.2, GOT = 1.55;
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('cao'), rua = close(k.models.quy({ foe: false })), a = V(), b = V(), c = V(), P = V(); rua.rotation.order = 'YXZ';
  // Viền quanh thân đang nằm: từ gót trái vòng qua đầu về gót phải. Mũi sót lại cắm giữa hai chân
  const VIEN = [[0.05, 0.42], [0.35, 0.40], [0.62, 0.38], [0.84, 0.44], [0.98, 0.62], [1.16, 0.80], [1.36, 0.74], [1.52, 0.50], [1.62, 0.34], [1.80, 0.30], [1.98, 0.20], [2.06, 0]], list = [...VIEN, ...VIEN.slice(0, -1).reverse().map(([x, z]) => [x, -z])].map(([x, z], i, L) => [GOT + x, z, mix(DAU, XONG, i / (L.length - 1)), 0.06]); list.push([GOT + 0.50, 0.0, SOT, 0.03]); const mua = muaTen(list.length);
  C.cue(BAN2, () => { C.hero.root.updateWorldMatrix(true, true); C.hero.hold.getWorldPosition(P); const at = [P.x, P.y + 0.7, P.z]; k.seal(at, [0, 1, 0], 1.2, false); art.loe(...at, 1.4, [2.4, 1.5, 0.5], 0.12); }); list.forEach(([x, z, h], i) => C.cue(h, () => bui(C, x, z, i === list.length - 1 ? 2.5 : 1)));
  return {
    props: [mua.m, rua], tune: 'cao:mung', start() { C.E.copy(C.A); const l = Math.hypot(C.A.x, C.A.z); if (l > 23) { C.A.multiplyScalar(23 / l); C.E.copy(C.A); } },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value; C.land(0, t, 0.6); C.dark(0.10); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t)); mua.dat(C, list, t);
      const NHAN = { rest: 1, gx: -0.52, gy: 0.16, gz: 0.12, az: -60, el: 80, ro: 60, ok: 0, hw: 0 }; C.put(F, C.A, 0); C.play(F, {}, [[0, { rest: 1, np: 10, gx: -0.30, gy: 0.3, gz: 0.26, az: 0, el: 60, ro: 90, ok: 0 }], [BAN2 - 0.06, { np: 10, gx: -0.42, gy: 0.84, gz: 0.14, az: -20, el: 84, ro: 90, ok: 0, ox: 0.3, oy: 0.04, oz: 0.04 }], [BAN2 + 0.04, { np: 10, gx: -0.42, gy: 0.70, gz: 0.14, az: -20, el: 84, ro: 90, ok: 0, ox: 0.3, oy: 0.04, oz: 0.04 }], [1.0, { ...NHAN, np: 16, ox: 0.08, oy: 0.36, oz: 0.34 }], [XONG + 0.1, { ...NHAN, np: 24, tp: 6, ox: 0.08, oy: 0.36, oz: 0.34 }], [SOT, { ...NHAN, np: 24, tp: 6, ox: 0.08, oy: 0.36, oz: 0.34 }], [SOT + 0.5, { ...NHAN, np: 2, tp: -4, ox: 0.3, oy: 0.06, oz: -0.02 }], [4.4, { ...NHAN, np: 6, tp: -2, nw: 24, ox: 0.3, oy: 0.06, oz: -0.02 }]], t); // bắn mà không thèm ngước lên
      const giat = Math.exp(-Math.max(0, t - SOT) * 7) * (t > SOT); C.put(L, C.at(a, GOT, 0, 0.18 + 0.06 * giat), PI, -1.52); C.play(L, { limp: 0.7 }, [[0, { ox: 0.52, oy: 0.36, oz: 0.02, gx: -0.52, gy: 0.36, gz: 0.02, lx: 0.24, rx: -0.24, fly: 1 }], [XONG, { ox: 0.52, oy: 0.36, oz: 0.02, gx: -0.52, gy: 0.36, gz: 0.02, lx: 0.24, rx: -0.24, fly: 1 }], [SOT - 0.1, { np: 24, ox: 0.52, oy: 0.36, oz: 0.02, gx: -0.52, gy: 0.36, gz: 0.02, lx: 0.24, rx: -0.24, fly: 1 }], [SOT + 0.06, { np: -10, ox: 0.6, oy: 0.5, oz: 0.02, gx: -0.6, gy: 0.5, gz: 0.02, lx: 0.36, rx: -0.36, fly: 1 }], [SOT + 0.6, { np: -20, ox: 0.52, oy: 0.36, oz: 0.02, gx: -0.52, gy: 0.36, gz: 0.02, lx: 0.24, rx: -0.24, fly: 1 }]], t);
      const bo = ss(3.0, 4.7, t); rua.visible = t > 2.9; C.at(rua.position, mix(-1.9, 0.62, bo), mix(2.6, 0.98, bo), 0.07 + 0.02 * Math.abs(S(t * 7)) * (bo < 1)); rua.rotation.set(0, C.face + mix(-0.9, 0.5, bo), 0.04 * S(t * 7) * (bo < 1)); rua.scale.setScalar(0.17); set(rua, 'uHot', 0);
      if (t < DAU) { const q = lin(0, DAU, t); C.lens(cam, C.at(b, mix(2.9, 2.6, q), mix(-1.6, -1.3, q), mix(1.1, 0.95, q)), C.at(c, 0.1, 0, mix(1.25, 1.35, q)), 46, -0.03); }
      else if (t < SOT + 0.25) { const q = ss(0, 1, lin(DAU, XONG, t)); C.lens(cam, C.at(b, mix(2.1, 1.5, q), mix(-0.7, -0.15, q), mix(3.0, 3.7, q)), C.at(c, mix(2.55, 2.62, q), 0, 0), mix(48, 46, q), mix(-0.3, 0, q), 0.03 + 0.10 * giat); }
      else { const q = out(lin(SOT + 0.25, 4.9, t), 2.2), g = 0.02 * Math.max(0, t - LEN); C.lens(cam, C.at(b, mix(3.0, 2.7, q), mix(2.9, 3.0, q) + g, mix(0.75, 0.70, q)), C.at(c, 0.55, 0.05, mix(0.78, 0.86, q)), mix(46, 43, q)); }
    },
  };
});

export const SCORE = {
  'cao:vao': [[[0.1, 'ready_cao', 0.8], [BAN, 'volley', 0.9], [BAN + 0.02, 'swing_cao', 0.8, 0, 0.8], [TACH, 'caov', 0.7, 0, 1.2], [MUA, 'rain', 0.9], [MUA + 0.4, 'rain', 0.7, 0.3, 1.1], [CUOI, 'nick_cao', 1], [CUOI + 0.02, 'trong', 0.8]], [CUOI - 0.2, CUOI - 0.02], VAO],
  'cao:mung': [[[BAN2, 'swing_cao', 0.9, 0, 0.9], ...list6(), [SOT, 'nick_cao', 1, 0, 0.8], [SOT + 0.02, 'trong', 0.8], [4.4, 'trong', 0.5, 0, 0.8]], [XONG + 0.25, SOT - 0.02], LEN],
};
function list6() { return Array.from({ length: 12 }, (_, i) => [mix(DAU, XONG, i / 11), 'nick_cao', 0.5, i < 6 ? 0.3 : -0.3, 1 + 0.03 * i]); }
export default { vao: VAO, mung: LEN, cau: 'Không trật mũi nào', phim: { 'cao:vao': buildVao, 'cao:mung': buildMung }, ha(fx, v, d) {
  const k = fx.kit('cao'), A = fx.art(); if (!k) return; const h = [v.x, v.y + 1.1, v.z], u = [d.x, 0.06, d.z]; k.seal(h, u, 2.2, false, { life: 0.9 }); k.seal([h[0] + d.x, h[1], h[2] + d.z], u, 1.5, false, { life: 0.7, delay: 0.1 }); A.loe(...h, 1.2, [2.4, 1.5, 0.5], 0.18); fx.emit(60, fx.KIND.SPARK, { at: h, box: 0.2, v: [d.x * 12, 1.5, d.z * 12], speed: [1, 6], life: [0.4, 1], size: [0.3, 0.9], g: 4 }); A.rubble(12, { x: v.x, y: v.y, z: v.z }, 0.8, { v: [d.x * 4, 1, d.z * 4], size: [0.04, 0.14] });
} };
