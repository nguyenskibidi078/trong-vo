// Hỏa Diệm Sơn ngoài trận. Ra sân: mặt trống nung chảy thành hồ dung nham, người từ dưới hồ trồi lên, đá núi lửa đâm dựng sau lưng.
// Kết liễu: cắm rìu, dung nham tràn qua kẻ thua rồi se thành tượng đá đen, ngai đá núi lửa nâng chủ lên
import { PI, S, K, V, close, lin, mix, out, reel, set, ss } from './phim.js';
import { FIRE } from './chung.js';
import { U } from './glsl.js';

const VO = 1.0, NEN = 1.95, VAO = 3.1; // VAO phải bằng màn ra sân của Sơn Tinh thường
const gai = (C, k, n) => Array.from({ length: n }, (_, i) => { const m = close(k.nui(i % 2 ? k.geo.nui0 : k.geo.nui1, false, { near: 0.2 })); set(m, 'uGrain', 1.5); return m; });
const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('son-lua'), ho = k.matHo(), da = gai(C, k, 7), a = V(), b = V(), c = V();
  C.every(0.1, VO, (dt, t) => { const w = Math.random() * 6.3, r = Math.random() * 3.4 * lin(0, 0.5, t); k.tan(2, C.arr(K(w) * r, S(w) * r, 0.1), [0, 4, 0], { size: [0.03, 0.10] }); if (Math.random() < 0.35) art.puff(1, FIRE, { at: C.arr(K(w) * r, S(w) * r, 0.15), box: 0.2, v: [0, 2, 0], life: [0.35, 0.6], size: [0.6, 1.1], raw: true }); });
  C.cue(VO, () => { const p = C.xyz(0); k.cot(false, p, { h: 5, r: 0.8, life: 0.5 }); for (let i = 0; i < 5; i++) { const w = 0.9 + i * 1.1; k.cot(false, C.xyz(K(w) * 2.2, S(w) * 2.2), { h: 2.4 + (i % 2), r: 0.45, life: 0.6, delay: 0.04 * i }); } k.bom(26, { x: p.x, y: 0.3, z: p.z }, 1.1, { size: [0.08, 0.3] }); k.tan(70, [p.x, 0.6, p.z], [0, 8, 0], { speed: [2, 8] }); art.loe(p.x, 1, p.z, 2.6, [2.8, 1.0, 0.2], 0.2); });
  C.cue(NEN, () => { const p = C.xyz(1.0, 0.2); k.bom(14, p, 0.9, { size: [0.06, 0.22] }); k.tan(40, [p.x, 0.2, p.z], [0, 6, 0], { speed: [2, 8] }); art.slabs(p, 1.5, { n: 7, life: 1.8, glow: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.cot(false, C.xyz(1.0 - i * 1.2, s * (1.7 + 0.5 * i)), { h: 2.2 + 0.9 * i, r: 0.42, life: 0.7, delay: 0.07 * i }); });
  return {
    props: [ho, ...da], tune: 'son-lua:vao', bo: 'son-lua', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, x = t - VO; C.foe.root.visible = false; C.land(0, 1, 0.01); C.dark(0.5 * (1 - 0.7 * ss(2.4, VAO, t)));
      ho.visible = true; ho.position.set(C.A.x, 0.065, C.A.z); ho.scale.setScalar(5.2); const R = 0.95 * out(t / 0.8, 2); set(ho, 'uQ', R); set(ho, 'uT', 0.7 + 0.9 * ss(0.6, VAO, t)); set(ho, 'uFade', 1 - ss(VAO - 0.3, VAO, t));
      da.forEach((m, i) => { const w = PI + (i - 3) * 0.42, r = 1.75 + 0.25 * (i % 2), h = [0.55, 0.8, 1.05, 1.3, 1.1, 0.78, 0.5][i], u = out(lin(VO + 0.10 + 0.03 * Math.abs(i - 3), VO + 0.42 + 0.03 * Math.abs(i - 3), t), 3) * (1 - ss(VAO - 0.45, VAO - 0.05, t)); m.visible = u > 0.01; C.at(m.position, K(w) * r, S(w) * r, -0.1 - 0.6 * (1 - u)); m.scale.set(0.42, h * u, 0.42); m.rotation.set(-0.34, C.face + PI + Math.atan2(S(w), K(w)) * 0.9 + PI, 0); set(m, 'uHot', 0.3 + 1.1 * Math.exp(-Math.max(0, x) * 2)); });
      const len = mix(-2.35, 0, t < VO ? 0.30 * ss(0.25, VO, t) : 0.30 + 0.70 * out(lin(VO, VO + 0.34, t), 2.6)); C.put(F, C.at(a, 0, 0, len)); F.root.visible = t > 0.25; F.cloakU.uSpeed.value = mix(6, 1.4, ss(VO, 2.4, t)); F.cloakU.uLift.value = 1.4 * Math.exp(-Math.max(0, x) * 2.4) * (x > 0) + 0.15; if (F.jade) F.jade.uniforms.uGlow.value = Math.exp(-Math.max(0, x) * 2);
      C.play(F, {}, [[0, { np: 26, tp: 10 }], [VO, { np: 20, tp: 8 }], [VO + 0.34, { hy: -0.04, tp: -12, np: -16, gx: -0.5, gy: 0.5, gz: 0.1, az: -60, el: 40, ro: 0, ok: 0, ox: 0.56, oy: 0.44, oz: 0.14, lz: 0.16, rz: -0.18 }], [1.72, { hy: 0.02, tp: -16, np: -6, gx: -0.1, gy: 1.0, gz: -0.05, az: 0, el: 118, ro: 0, os: -0.4, ok: 1, lz: 0.24, rz: -0.26 }], [NEN, { hy: -0.22, tp: 26, np: -14, gx: 0.02, gy: 0.16, gz: 0.5, az: 0, el: -62, ro: 0, os: 0.1, ok: 1, lz: 0.36, rz: -0.34 }], [2.5, { hy: -0.16, tp: 14, np: -12, gx: 0.02, gy: 0.2, gz: 0.46, az: 0, el: -66, ro: 0, os: 0.1, ok: 1, lz: 0.34, rz: -0.32 }], [2.95, {}]], t);
      if (t < VO) { const q = lin(0, VO, t); C.lens(cam, C.at(b, mix(4.4, 3.5, q), mix(-1.5, -0.9, q), mix(1.35, 0.8, q)), C.at(c, 0, 0, mix(0.1, 0.9, ss(0.4, 1, q))), mix(50, 48, q), 0.06 * (1 - q), 0.06 + 0.2 * ss(0.6, 1, q)); C.flash(post, 0.35 * ss(VO - 0.05, VO, t)); }
      else { const q = out(lin(VO, 2.8, t), 2); C.lens(cam, C.at(b, mix(3.7, 4.7, q), mix(-0.8, 0.85, q), mix(0.30, 0.55, q)), C.at(c, 0, 0, mix(1.05, 1.34, q)), mix(54, 46, q), mix(-0.05, 0, q), 0.45 * Math.exp(-x * 6) + 0.35 * Math.exp(-Math.max(0, t - NEN) * 9) * (t > NEN)); C.flash(post, 0.35 * (1 - lin(0, 0.10, x))); if (t > NEN) C.ring(C.xyz(1).x, C.xyz(1).z, t - NEN, 30); }
    },
  };
});

// ---------- Kết liễu ----------
const LEN = 5.2, CAM = 0.55, TRAN = 0.95, NGAI = 1.9;
const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('son-lua'), ho = k.matHo(), lan = k.matHo(), ngai = gai(C, k, 9), a = V(), b = V(), c = V();
  C.cue(CAM, () => { const p = C.xyz(0.9); k.bom(20, p, 1); k.tan(50, [p.x, 0.3, p.z], [0, 7, 0], { speed: [2, 8] }); for (let i = 0; i < 4; i++) k.cot(false, C.xyz(1.5 + i * 0.7, 0.2 * i), { h: 1.6 + 0.3 * i, r: 0.35, life: 0.5, delay: 0.05 * i }); art.slabs(p, 1.6, { n: 7, glow: 1 }); });
  C.cue(NGAI, () => { const p = C.xyz(-0.4); k.bom(26, p, 1.1); art.slabs(p, 2.2, { n: 10, glow: 1, life: 2 }); k.tan(60, [p.x, 0.5, p.z], [0, 7, 0], { speed: [2, 8] }); for (const s of [-1, 1]) k.cot(false, C.xyz(-0.8, s * 2.6), { h: 5, r: 0.7, life: 1 }); });
  C.every(0.9, 99, (dt) => { if (Math.random() < dt * 26) k.tan(1, C.arr(-1 + 5 * (Math.random() - 0.5), 7 * (Math.random() - 0.5), 0.2), [0, 2.4, 0], { speed: [0.2, 1], life: [1, 2.2], g: -0.4, size: [0.03, 0.09] }); if (Math.random() < dt * 5) art.puff(1, FIRE, { at: C.arr(-0.6, (Math.random() < 0.5 ? -1 : 1) * (2.2 + Math.random()), 0.1), v: [0, 2, 0], box: 0.3, life: [0.4, 0.8], size: [0.6, 1.1], raw: true }); });
  return {
    props: [ho, lan, ...ngai], tune: 'son-lua:mung', bo: 'son-lua', start() { const l = Math.hypot(C.A.x, C.A.z); if (l > 19) C.A.multiplyScalar(19 / l); C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value; C.land(0, t, 0.6); C.dark(0.42); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t)); F.cloakU.uSpeed.value = 1.6; F.cloakU.uLift.value = 0.15 + 0.1 * S(T * 0.9);
      ho.visible = true; ho.position.set(C.A.x, 0.062, C.A.z); ho.scale.setScalar(13); set(ho, 'uQ', 0.9 * out(lin(CAM, 3.2, t), 2)); set(ho, 'uT', 1.1 + 0.5 * ss(2, 4, t)); // hồ nguội một phần quanh ngai
      const X = 2.7, Z = 1.25, dong = ss(TRAN, 2.2, t); lan.visible = false; C.put(L, C.at(a, X, Z, 0.16), PI + 0.6, -1.52); C.act(L, { limp: 0.9 }); k.hoaDa?.(L, dong); // kẻ thua hoá tượng đá
      const u = out(lin(NGAI, NGAI + 0.5, t), 2.6), y = 0.95 * u; ngai.forEach((m, i) => { m.visible = u > 0.01; if (i < 7) { const w = PI + (i - 3) * 0.36, r = 1.05 + 0.12 * (i % 2), h = [0.5, 0.72, 0.95, 1.18, 0.98, 0.7, 0.48][i]; C.at(m.position, K(w) * r, S(w) * r, -0.3 - 0.8 * (1 - u)); m.scale.set(0.36, h * u, 0.36); m.rotation.set(-0.26, C.face + PI + (i - 3) * 0.36 + PI, 0); } else { const s = i === 7 ? 1 : -1; C.at(m.position, -0.05, 0.62 * s, -0.9 * (1 - u) - 0.1); m.scale.set(0.24, 0.47 * u, 0.3); m.rotation.set(0, C.face + s, 0); } set(m, 'uHot', 0.3 + 1.2 * Math.exp(-Math.max(0, t - NGAI) * 2)); });
      const NGOI = { hy: -0.48, hz: -0.1, tp: 4, np: 2, lx: 0.26, lz: 0.42, rx: -0.26, rz: 0.34, gx: -0.52, gy: 0.14, gz: 0.34, az: -6, el: 78, ro: 0, os: 0, ok: 0, ox: 0.5, oy: 0.10, oz: 0.34 }; C.put(F, C.at(a, 0, 0, y * 0.62)); C.play(F, {}, [[0, { rest: 1 }], [0.3, { hy: 0, tp: -12, np: -6, gx: -0.1, gy: 0.95, gz: 0.0, az: 0, el: 110, os: -0.4, ok: 1, lz: 0.2, rz: -0.2 }], [CAM, { hy: -0.2, tp: 24, np: -6, gx: 0.02, gy: 0.16, gz: 0.5, az: 0, el: -62, os: 0.1, ok: 1, lz: 0.34, rz: -0.32 }], [1.6, { hy: -0.14, tp: 14, np: -4, gx: 0.02, gy: 0.2, gz: 0.46, az: 0, el: -66, os: 0.1, ok: 1, lz: 0.32, rz: -0.3 }], [NGAI + 0.1, { hy: -0.1, tp: 0, np: 4, gx: -0.4, gy: 0.3, gz: 0.3, az: -6, el: 60, ok: 0, ox: 0.4, oy: 0.1, oz: 0.2 }], [NGAI + 0.6, NGOI], [3.4, { ...NGOI, np: -6, nw: -10 }]], t);
      if (t < NGAI) { const q = lin(0, NGAI, t); C.lens(cam, C.at(b, mix(4.6, 5.0, q), mix(2.5, 3.0, q), mix(0.42, 0.6, q)), C.at(c, mix(0.4, 1.5, q), mix(0.1, 0.6, q), mix(1.1, 0.6, q)), 50, 0.03, 0.35 * Math.exp(-Math.max(0, t - CAM) * 7) * (t > CAM)); }
      else { const q = ss(0, 1, lin(NGAI, 3.5, t)), w = mix(0.62, 0.10, q) + 0.05 * S(T * 0.3), r = mix(4.4, 5.5, q); C.lens(cam, C.at(b, K(w) * r, S(w) * r, mix(0.5, 0.95, q)), C.at(c, 0, 0.35 * q, mix(1.0, 1.55, q)), mix(54, 48, q), 0, 0.4 * Math.exp(-(t - NGAI) * 6)); }
    },
    end() { k.hoaDa?.(C.foe, 0); },
  };
});

export const SCORE = {
  'son-lua:vao': [[[0.02, 'soi@son-lua', 0.8], [VO - 0.02, 'nham@son-lua', 0.9, 0, 1.2], [VO, 'trong', 0.8], [NEN, 'big_son@son-lua', 0.9], [NEN, 'trong', 0.9], [2.45, 'than@son-lua', 0.7]], null, VAO],
  'son-lua:mung': [[[CAM, 'big_son@son-lua', 0.9], [CAM, 'trong', 0.8], [TRAN, 'soi@son-lua', 0.8], [NGAI, 'nham@son-lua', 0.8], [NGAI + 0.05, 'trong', 0.9, 0, 0.8], [2.9, 'than@son-lua', 0.7], [3.3, 'trong', 0.7], [3.8, 'trong', 0.8]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Núi đã thức giấc', phim: { 'son-lua:vao': buildVao, 'son-lua:mung': buildMung }, ha(fx, v, d) { // cú hạ gục: dung nham phụt qua người
  const k = fx.kit('son-lua'); if (!k) return; const p = { x: v.x, y: 0, z: v.z }; k.ho(false, p, 3.4, 3); k.cot(false, p, { h: 6, r: 0.9, life: 0.5 }); for (let i = 0; i < 4; i++) k.cot(false, { x: v.x + d.x * (1.4 + i), z: v.z + d.z * (1.4 + i) }, { h: 2 + 0.7 * i, r: 0.45, life: 0.45, delay: 0.03 * i }); k.bom(36, { x: v.x, y: v.y + 0.5, z: v.z }, 1.3, { v: [d.x * 4, 1, d.z * 4], size: [0.08, 0.32] }); k.tan(110, [v.x, v.y + 1, v.z], [d.x * 5, 5, d.z * 5], { speed: [2, 9], life: [0.8, 1.8] });
} };
