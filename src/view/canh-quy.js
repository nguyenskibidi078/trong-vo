// Rùa Vàng ngoài trận. Ra sân: một chiếc mai rùa vàng khổng lồ úp giữa sân, khe ngọc thở ba nhịp rồi bung ra từng phiến; ông quỳ bên trong đứng dậy, các phiến bay về khép lại sau lưng.
// Kết liễu: bắn một phát lên trời, phiến mai rơi xuống úp dần lên lưng kẻ thua đang nằm sấp, thành một con rùa chỉ còn thò đầu và tay chân; ông gõ nỏ vào mai, kẻ thua rụt đầu lại
import { K, PI, S, V, bump, clamp, lin, mix, out, reel, set, ss } from './phim.js';
import { DUST } from './chung.js';
import { U } from './glsl.js';
import { cauMai } from './mai-rua.js';

const THO = [0.10, 0.48, 0.80], BUNG = 1.06, VE = 2.02, VAO = 3.2, BUI = V(0.45, 0.42, 0.30); // VAO phải bằng màn ra sân của Cao Lỗ thường
const QUY = { hy: -0.52, tp: 30, np: 24, hw: 0, tw: 0, gx: -0.06, gy: -0.02, gz: 0.44, az: 86, el: 0, ro: 0, ok: 0, lx: 0.16, lz: 0.34, rx: -0.18, rz: -0.28, rp: 30, ox: 0.20, oy: 0.06, oz: 0.34 }, NGANG = { hy: 0.02, tp: -12, np: -12, gx: -0.24, gy: 0.92, gz: 0.14, az: 86, el: 6, ro: 0, ok: 0, ox: 0.52, oy: 0.72, oz: 0.10, lx: 0.26, lz: 0.10, rx: -0.26, rz: -0.12 }, DUNG = { rest: 1, np: 0, ox: 0.3, oy: 0.06, oz: -0.06, tp: -2 };
const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('cao-quy'), cau = cauMai(3, true), dia = k.quang(), a = V(), b = V(), c = V(), RX = 2.1, RY = 1.9;
  THO.forEach((t0, i) => C.cue(t0, () => { const p = C.xyz(0); k.lan(false, p, 3.4 + i, { life: 0.7 }); k.sao(14 + 8 * i, [p.x, 1.4, p.z], { v: [0, 3, 0], speed: [1, 4] }); }));
  C.cue(BUNG, () => { const p = C.xyz(0); k.an(false, p, 4.4, 1.8); k.lan(false, p, 9, { life: 1.8, nhanh: 0.45 }); art.loe(p.x, 1.4, p.z, 2.6, [1.6, 2.4, 1.3], 0.16); art.slabs(p, 2.0, { n: 8 }); art.rubble(16, p, 1); art.blast(p, 1.8, DUST, { tint: BUI, ringN: 10 }); k.sao(70, [p.x, 1.2, p.z], { v: [0, 6, 0], speed: [3, 12] }); });
  C.cue(VE + 0.42, () => { const p = C.arr(-0.3, 0, 1.4); art.loe(...p, 2, [1.6, 2.4, 1.3], 0.16); k.sao(60, p, { speed: [2, 9] }); k.lan(false, C.xyz(0), 4.5, { life: 1 }); });
  return {
    props: [cau, dia], tune: 'cao-quy:vao', bo: 'cao-quy', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, x = t - BUNG, bay = lin(VE, VE + 0.45, t); C.foe.root.visible = false; C.land(0, 1, 0.01); C.dark(0.6 * (1 - ss(BUNG, BUNG + 0.7, t))); C.put(F, C.A, 0); F.root.visible = x > -0.02;
      C.play(F, {}, [[0, QUY], [BUNG + 0.28, QUY], [BUNG + 0.72, NGANG], [VE + 0.30, NGANG], [VE + 0.42, { ...NGANG, hy: -0.10, tp: 8, np: 4 }], [2.95, DUNG]], t);
      // Mai: thở, bung ra rồi lơ lửng quanh người, sau cùng dồn về lưng
      const tho = THO.reduce((s, q) => s + (t > q ? Math.exp(-(t - q) * 6) : 0), 0), mo = x > 0 ? 1.15 * out(lin(0, 0.5, x), 3) : 0, co = ss(0, 1, bay), q = 1 - 0.86 * co; cau.visible = bay < 0.99; C.at(cau.position, -0.32 * co, 0, x > 0 ? mix(0.25 * out(lin(0, 0.6, x)), 1.15, co) : 0.02 * tho); cau.scale.set(RX * q, RY * q, RX * q); cau.rotation.y = C.face + (x > 0 ? 0.9 * out(x * 0.7, 2) + 4 * co * co : 0); set(cau, 'uVo', mo * (1 - co)); set(cau, 'uPhong', 0.05 * tho * (x < 0)); set(cau, 'uQ', x < 0 ? 0.25 + 1.2 * tho + 0.9 * ss(-0.18, 0, x) : 0.5 + 1.3 * Math.exp(-x * 5)); set(cau, 'uFade', 1);
      const hq = ss(VE + 0.35, VE + 0.6, t) * (1 - ss(2.75, 3.1, t)); dia.visible = hq > 0.01; if (dia.visible) { C.at(dia.position, -1.3, 0, 1.5); dia.lookAt(cam.position); dia.rotateZ(t * 0.6); const z = 2.5 * (0.6 + 0.4 * hq); dia.scale.set(z, -z, z); set(dia, 'uFade', 0.8 * hq); }
      if (x < 0) { const e = ss(0, 1, lin(0, BUNG, t)); C.lens(cam, C.at(b, mix(6.4, 5.0, e), mix(2.6, 1.0, e), mix(1.5, 0.7, e)), C.at(c, 0, 0, mix(0.7, 0.95, e)), mix(50, 56, e), mix(0.06, 0, e), 0.06 * tho + 0.25 * ss(-0.2, 0, x)); C.flash(post, 0.10 * tho + 0.5 * ss(-0.05, 0, x)); }
      else { const e = out(lin(BUNG, 3.0, t), 2); C.lens(cam, C.at(b, mix(5.3, 3.6, e), mix(0.9, -0.85, e), mix(0.6, 0.95, e)), C.at(c, 0, 0, mix(1.05, 1.30, e)), mix(60, 46, e), 0, 0.45 * Math.exp(-x * 7) + 0.18 * Math.exp(-Math.max(0, t - VE - 0.42) * 9) * (t > VE + 0.42)); C.flash(post, 0.5 * Math.exp(-x * 14)); C.ring(C.A.x, C.A.z, x, 28); }
    },
  };
});

// ---------- Kết liễu ----------
const PHAT = 0.46, UP = 1.10, KIN = 2.30, GO = 3.10, LEN = 5.2, GX = 1.75; // UP phiến đầu chạm lưng, KIN úp kín, GO gõ vào mai
const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('cao-quy'), M = cauMai(3, true), a = V(), b = V(), c = V(), P = V();
  C.cue(PHAT, () => { C.hero.root.updateWorldMatrix(true, true); C.hero.hold.getWorldPosition(P); const at = [P.x, P.y + 0.7, P.z]; k.seal(at, [0, 1, 0], 1.3, false); art.loe(...at, 1.5, [1.6, 2.4, 1.3], 0.12); });
  for (let i = 0; i < 9; i++) C.cue(UP + (KIN - UP) * (i / 9) ** 0.85, () => { const w = i * 2.4, p = C.xyz(GX + 0.1 + K(w) * 0.5, S(w) * 0.5); art.puff(1, DUST, { at: [p.x, 0.25, p.z], box: 0.2, tint: BUI, speed: [0.6, 2], up: true, life: [0.3, 0.6], size: [0.3, 0.6] }); k.sao(5, [p.x, 0.7, p.z], { v: [0, 2, 0], speed: [1, 3] }); });
  C.cue(KIN, () => { const p = C.xyz(GX); k.an(false, p, 2.6, 1.4); k.lan(false, p, 4.6, { life: 1.3 }); art.rubble(10, p, 0.8, { size: [0.05, 0.14] }); art.blast(p, 1.2, DUST, { tint: BUI, ringN: 8 }); k.sao(40, [p.x, 0.9, p.z], { v: [0, 5, 0] }); });
  C.cue(GO, () => { const p = C.arr(GX - 0.35, 0.1, 0.95); art.loe(...p, 0.9, [1.6, 2.4, 1.3], 0.12); k.sao(16, p, { v: [0, 3, 0], speed: [1, 4] }); k.lan(false, C.xyz(GX), 2.6, { life: 0.8 }); });
  return {
    props: [M], tune: 'cao-quy:mung', bo: 'cao-quy', start() { C.E.copy(C.A); const l = Math.hypot(C.A.x, C.A.z); if (l > 23) { C.A.multiplyScalar(23 / l); C.E.copy(C.A); } },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value, kin = t - KIN, go = t - GO, j = (x, d) => (x > 0 ? Math.exp(-x * d) : 0); C.land(0, t, 0.6); C.dark(0.12); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      const RE = { rest: 1, gx: -0.50, gy: 0.14, gz: 0.14, az: -60, el: 80, ro: 60, ok: 0, hw: 0 }, GOO = { rest: 0.4, tp: 26, np: 18, gx: -0.02, gy: 0.02, gz: 0.50, az: 4, el: -32, ro: 90, ok: 0, hw: 0, ox: 0.26, oy: 0.10, oz: 0.10 };
      C.put(F, C.at(a, mix(0, 0.28, ss(KIN + 0.15, GO - 0.25, t))), 0); C.play(F, {}, [[0, { ...RE, np: 12 }], [PHAT - 0.06, { np: 6, gx: -0.42, gy: 0.84, gz: 0.14, az: -20, el: 84, ro: 90, ok: 0, ox: 0.3, oy: 0.04, oz: 0.04 }], [PHAT + 0.04, { np: 6, gx: -0.42, gy: 0.70, gz: 0.14, az: -20, el: 84, ro: 90, ok: 0, ox: 0.3, oy: 0.04, oz: 0.04 }], [UP, { ...RE, np: 16, ox: 0.08, oy: 0.36, oz: 0.34 }], [KIN + 0.15, { ...RE, np: 20, ox: 0.08, oy: 0.36, oz: 0.34 }], [GO - 0.16, { ...GOO, gy: 0.44, el: 14 }], [GO, GOO], [GO + 0.14, { ...GOO, gy: 0.24, el: -6 }], [3.9, { ...RE, np: 14, tp: 4 }], [4.6, { ...RE, np: 2, nw: 26, tp: -4, ox: 0.3, oy: 0.06, oz: -0.02 }]], t);
      // Kẻ thua nằm sấp, ngóc đầu; bị úp thì bẹp xuống, sau tiếng gõ thì rụt đầu
      const rut = ss(0, 0.10, go), bep = 0.05 * ss(0, 0.05, kin), run = 0.02 * S(T * 34) * ss(UP, UP + 0.1, t) * (kin < 0); C.put(L, C.at(a, GX + 0.92 - 0.10 * rut, 0, 0.20 - bep + run), PI, 1.50); C.play(L, { limp: 0.3 }, [[0, { np: -30, ox: 0.5, oy: 0.55, oz: 0.05, gx: -0.5, gy: 0.5, gz: 0.05, lx: 0.24, rx: -0.24, fly: 1 }], [UP, { np: -52, ox: 0.55, oy: 0.5, oz: 0.02, gx: -0.55, gy: 0.44, gz: 0.02, lx: 0.24, rx: -0.24, fly: 1 }], [KIN - 0.05, { np: -52, nw: 20, ox: 0.58, oy: 0.44, oz: 0.0, gx: -0.56, gy: 0.5, gz: 0.0, lx: 0.3, rx: -0.3, fly: 1 }], [KIN + 0.06, { np: -14, ox: 0.66, oy: 0.3, oz: 0, gx: -0.66, gy: 0.3, gz: 0, lx: 0.36, rx: -0.36, fly: 1 }], [GO - 0.3, { np: -58, nw: 34, ox: 0.6, oy: 0.44, oz: 0.0, gx: -0.6, gy: 0.44, gz: 0.0, lx: 0.32, rx: -0.32, fly: 1 }], [GO, { np: -58, nw: 34, ox: 0.6, oy: 0.44, oz: 0.0, gx: -0.6, gy: 0.44, gz: 0.0, lx: 0.32, rx: -0.32, fly: 1 }], [GO + 0.10, { np: 4, nw: 0, ox: 0.44, oy: 0.2, oz: 0.0, gx: -0.44, gy: 0.2, gz: 0.0, lx: 0.24, rx: -0.24, fly: 1 }], [4.3, { np: 4, nw: 0, ox: 0.44, oy: 0.2, oz: 0.0, gx: -0.44, gy: 0.2, gz: 0.0, lx: 0.24, rx: -0.24, fly: 1 }], [4.8, { np: -24, nw: -14, ox: 0.5, oy: 0.3, oz: 0.0, gx: -0.5, gy: 0.3, gz: 0.0, lx: 0.26, rx: -0.26, fly: 1 }]], t);
      M.visible = t > UP - 0.3; C.at(M.position, GX - 0.10, 0, 0.24 - bep + run + 0.03 * j(go, 7) * S(go * 40)); M.rotation.set(0, C.face, 0.05 * j(go, 5) * S(go * 30)); M.scale.set(0.47, 0.50 * (1 - 0.14 * j(kin, 8) - 0.05 * j(go, 8)), 0.56); set(M, 'uXa', 7); set(M, 'uKin', clamp((t - UP + 0.25) / (KIN - UP + 0.25)) * 1.02); set(M, 'uQ', 0.28 + 1.5 * j(kin, 5) + 1.1 * j(go, 5)); set(M, 'uFade', 1);
      if (t < UP - 0.15) { const q = lin(0, UP, t); C.lens(cam, C.at(b, mix(3.0, 2.7, q), mix(-1.8, -1.4, q), mix(0.95, 0.8, q)), C.at(c, 0.2, 0, mix(1.25, 1.4, q)), 48, -0.03, 0.12 * j(t - PHAT, 9)); }
      else if (t < KIN + 0.35) { const q = ss(0, 1, lin(UP - 0.15, KIN, t)); C.lens(cam, C.at(b, GX + mix(0.4, -0.9, q), mix(3.5, 3.3, q), mix(1.9, 1.15, q)), C.at(c, GX - 0.45, 0, mix(0.85, 0.78, q)), mix(56, 52, q), 0.04, 0.03 + 0.4 * j(kin, 8)); C.flash(post, 0.16 * j(kin, 14)); if (kin > 0) C.ring(C.xyz(GX).x, C.xyz(GX).z, kin, 24); }
      else { const q = out(lin(KIN + 0.35, 4.7, t), 2); C.lens(cam, C.at(b, mix(1.0, 1.25, q), mix(4.0, 3.7, q), mix(0.62, 0.72, q)), C.at(c, mix(1.0, 1.08, q), 0, mix(0.80, 0.90, q)), mix(46, 43, q), 0, 0.12 * j(go, 9)); }
    },
  };
});

export const SCORE = {
  'cao-quy:vao': [[...THO.map((t, i) => [t, 'ngoc@cao-quy', 0.5 + 0.16 * i, 0, 0.72 + 0.12 * i]), [BUNG, 'khep@cao-quy', 1], [BUNG, 'burst', 0.6], [BUNG + 0.05, 'bayve@cao-quy', 0.7, 0, 1.2], ...[0, 1, 2, 3, 4, 5].map((i) => [VE + 0.06 + i * 0.06, 'mai@cao-quy', 0.5 + 0.06 * i, (i % 2 ? 0.3 : -0.3), 1 + 0.05 * i]), [VE + 0.42, 'khep@cao-quy', 0.7, 0, 1.3], [VE + 0.5, 'ngoc@cao-quy', 0.7, 0, 1.1]], [BUNG - 0.10, BUNG - 0.01], VAO],
  'cao-quy:mung': [[[PHAT, 'swing_cao', 0.9, 0, 0.9], ...Array.from({ length: 9 }, (_, i) => [UP + (KIN - UP) * (i / 9) ** 0.85, 'mai@cao-quy', 0.55 + 0.03 * i, (i % 3 - 1) * 0.3, 0.9 + 0.04 * i]), [KIN, 'khep@cao-quy', 0.9, 0, 1.1], [GO, 'mai@cao-quy', 1, 0, 0.7], [GO + 0.01, 'ngoc@cao-quy', 0.8, 0, 1.2]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Đội mai cho nhớ', phim: { 'cao-quy:vao': buildVao, 'cao-quy:mung': buildMung }, ha(fx, v, d) { // cú hạ gục: sân hóa mai rùa dưới chân, phiến mai bung theo hướng đòn
  const k = fx.kit('cao-quy'); if (!k) return; const p = { x: v.x, y: 0, z: v.z }, h = [v.x, v.y + 1.1, v.z]; k.an(false, p, 4.2, 2.6); k.lan(false, p, 7, { life: 2.2 }); k.seal(h, [d.x, 0.06, d.z], 2.3, false, { life: 0.9 }); k.mai(false, [...k.hang({ x: v.x + d.x * 0.7, z: v.z + d.z * 0.7 }, d.x, d.z, 8, { step: 0.55, side: 0.9, h: 1.5, wob: 0.8 }), ...k.vong(p, 7, 1.7, 1.3, { nga: 0.9 })], { life: 1.8 }); k.vang(false, h, 18, { v: [d.x * 7, 3, d.z * 7], life: 1.6, r: [0.12, 0.3] }); k.sao(60, h, { v: [d.x * 6, 5, d.z * 6], speed: [2, 9], life: [0.8, 1.6] });
} };
