// Thiên Lôi ngoài trận. Ra sân: trời tối mịt, mỗi lần chớp loé thì thấy ông gần thêm một quãng, tiếng sấm tới sau và mỗi lần một sát hơn, đúng cách người ta đếm giông; chớp thứ tư ông đã đứng ngay trước mặt.
// Ăn mừng: tung búa lên trời rồi đứng chờ. Kẻ thua vừa ngóc đầu dậy thì lưỡi tầm sét rơi xuống cắm ngay bên tai, như người xưa vẫn nhặt được dưới ruộng sau cơn giông
import { PI, S, K, V, bump, clamp, close, lin, mix, out, reel, set, ss } from './phim.js';
import { DUST } from './chung.js';
import { U } from './glsl.js';

const LOE = [0.22, 0.86, 1.32, 1.64], XA = [-15, -8, -3.6, -0.15], BO = 2.0, VAO = 3.1, DIEN = [0.7, 1.9, 1.8], GIONG = V(0.30, 0.33, 0.42);
// Độ sáng của một tia chớp: loé, tắt, loé lại lần nữa rồi lịm
const chop = (u) => (u < 0 ? 0 : Math.max(Math.exp(-u * 13), u > 0.10 ? 0.85 * Math.exp(-(u - 0.10) * 10) : 0));

export const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('loi'), a = V(), b = V(), c = V();
  LOE.forEach((t, i) => C.cue(t, () => { const x = XA[i], z = [2.4, -2.0, 1.2, -1.6][i], p = C.xyz(x - 5, z * 1.9); k.snap([p.x + 0.8, 9, p.z], [p.x, 0.05, p.z], false, { wid: 0.10 + 0.02 * i, amp: 0.9, fork: 1.2, life: 0.24 }); if (i < 3) k.snap(C.arr(x - 6, -z * 2.4, 9), C.arr(x - 5, -z * 2, 0.1), false, { wid: 0.06, amp: 0.8, life: 0.2, delay: 0.09 }); }));
  C.cue(BO, () => { const p = C.xyz(1.0, -0.1); k.strike(p.x, p.z, 9, false, 0.45); k.burst([p.x, 0.3, p.z], 2.4, 7, false); art.loe(p.x, 0.5, p.z, 1.5, DIEN, 0.18); art.blast(p, 1.9, DUST, { tint: GIONG, ringN: 12 }); art.slabs(p, 1.9, { n: 10, life: 2.4 }); art.rubble(24, p, 1.2); art.scar('loi', p, 3, 3); });
  C.every(BO, 2.8, (dt, t) => { if (Math.random() < 0.30 * (1 - lin(BO, 2.8, t))) { const w = Math.random() * 6.3; k.snap(C.arr(K(w) * 0.5, S(w) * 0.5, 0.1), C.arr(0.1, 0, 1 + Math.random()), false, { wid: 0.022, amp: 0.2, fork: 0.4, life: 0.12 }); } });
  const DANG = [{ hw: 0, tp: 0, gx: -0.46, gy: 0.06, gz: 0.14, az: -38, el: -34, ro: 180, ok: 0, ox: 0.34, oy: 0.06, oz: 0.02, np: 8, lx: 0.24, rx: -0.24 }, { hy: -0.08, tp: 10, tw: -14, hw: -10, gx: -0.5, gy: 0.3, gz: -0.2, az: 160, el: 10, ro: 90, ok: 0, ox: 0.4, oy: 0.2, oz: 0.3, np: 10, lx: 0.14, lz: 0.5, rx: -0.16, rz: -0.44, rp: 30 }, { hy: -0.12, tp: 12, tw: -24, hw: -20, gx: -0.54, gy: 0.86, gz: -0.14, az: 176, el: 40, ro: 90, ok: 0, ox: 0.2, oy: 0.44, oz: 0.5, np: 8, lx: 0.22, lz: 0.5, rx: -0.24, rz: -0.4 }, { hy: 0.02, tp: -16, tw: -6, hw: -6, gx: -0.16, gy: 1.16, gz: -0.06, az: 180, el: 30, ro: 90, ok: 1, os: 0.3, np: 14, lx: 0.28, lz: 0.2, rx: -0.28, rz: -0.24, rp: 20 }];
  return {
    tune: 'loi:vao', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero; C.foe.root.visible = false; C.land(2, 1, 0.01); F.cloakU.uSpeed.value = 2.6; F.cloakU.uLift.value = 0.35; let i = 0; while (i < 3 && t >= LOE[i + 1] - 0.02) i++;
      const sang = t < BO ? (i === 3 ? Math.max(chop(t - LOE[3]), 0.42 + 0.2 * S(t * 60)) : chop(t - LOE[i])) : 1; C.dark(t < BO ? 0.85 : mix(0.75, 0.18, ss(BO + 0.1, 2.7, t))); post.uBlack.value = t < BO ? 0.985 * (1 - clamp(sang * 1.5)) : 0; C.flash(post, t < BO ? 0.16 * sang * (i < 3) + 0.22 * chop(t - LOE[3]) : 0.55 * Math.exp(-(t - BO) * 9)); if (F.jade?.uniforms?.uGlow) F.jade.uniforms.uGlow.value = t > LOE[3] ? 1.2 * (1 - ss(2.3, 2.9, t)) : 0.4;
      F.root.visible = true; C.put(F, C.at(a, XA[i], i === 3 ? 0 : [0.5, -0.45, 0.15][i], 0), 0);
      if (i < 3) C.play(F, {}, [[0, DANG[i]]], 0); else C.play(F, {}, [[LOE[3], DANG[3]], [BO - 0.10, { ...DANG[3], tp: -20, gy: 1.2, el: 10, az: 180 }], [BO, { hy: -0.36, tp: 40, tw: 0, hw: 0, np: -10, gx: -0.06, gy: 0.0, gz: 0.62, az: 0, el: -24, ro: 90, ok: 1, os: 0.3, lx: 0.32, lz: 0.4, rx: -0.32, rz: -0.36, rp: 34 }], [BO + 0.34, { hy: -0.34, tp: 36, np: -14, gx: -0.06, gy: 0.0, gz: 0.62, az: 0, el: -24, ro: 90, ok: 1, os: 0.3, lx: 0.32, lz: 0.4, rx: -0.32, rz: -0.36, rp: 34 }], [2.8, { rest: 1, gx: -0.46, gy: 0.06, gz: 0.14, az: -38, el: -34, ro: 180, ok: 0, ox: 0.34, oy: 0.1, oz: 0.02, np: 2, lx: 0.26, lz: 0.08, rx: -0.26, rz: -0.08, rp: 0 }]], t);
      if (t < LOE[3] - 0.02) C.lens(cam, C.at(b, 1.9, -0.2, 0.95), C.at(c, -4, 0, 1.25), 40, 0, 0.10 * sang);
      else if (t < BO) { const q = lin(LOE[3], BO, t); C.lens(cam, C.at(b, 1.75 - 0.15 * q, 0.42, 0.62), C.at(c, 0, -0.05, 1.62), 62, 0.06, 0.06 + 0.10 * sang); }
      else { const q = out(lin(BO, 2.8, t), 2.4); C.lens(cam, C.at(b, mix(2.6, 3.4, q), mix(1.3, 0.85, q), mix(0.5, 0.8, q)), C.at(c, 0, 0, mix(0.95, 1.18, q)), mix(56, 43, q), 0.05 * (1 - q), 0.55 * Math.exp(-(t - BO) * 7)); C.ring(C.A.x, C.A.z, t - BO, 30); }
    },
  };
});

// ---------- Ăn mừng ----------
const NEM = 0.72, CHO = 1.15, ROI = 3.0, LEN = 5.3, GOT = 1.75, CO = 0.30;
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('loi'), bua = close(k.models.riu({ foe: false })), may = [0, 1].map(() => close(k.cloud(false))), a = V(), b = V(), c = V(), P = V(); bua.rotation.order = 'YXZ';
  const TAI = [GOT + 1.75, 0.46]; // cắm cạnh tai kẻ thua
  C.cue(1.35, () => { const p = C.arr(0.3, 0.2, 8.5); art.loe(...p, 7, [0.6, 0.9, 1.5], 0.3); k.snap(C.arr(-2, 1.5, 8.6), C.arr(2.4, -1, 8.2), false, { wid: 0.07, amp: 0.7, life: 0.3 }); }); C.cue(2.2, () => k.snap(C.arr(3, 2.5, 8.4), C.arr(-1.5, 1, 8.7), false, { wid: 0.05, amp: 0.7, life: 0.26 }));
  C.cue(ROI, () => { const p = C.xyz(...TAI); k.strike(p.x, p.z, 9, false, 0.4); k.burst([p.x, 0.4, p.z], 1.8, 6, false); art.loe(p.x, 0.5, p.z, 1.3, DIEN, 0.18); art.blast(p, 1.3, DUST, { tint: GIONG, ringN: 9 }); art.slabs(p, 1.2, { n: 7, life: 4 }); art.rubble(16, p, 0.9); art.scar('loi', p, 2.2, 9); });
  C.every(1.5, 99, () => { const n = Math.random(); fx.emit(2.2, fx.KIND.DROP ?? fx.KIND.FOAM, { at: C.arr(1.5 + (n - 0.5) * 9, (Math.random() - 0.5) * 7, 4.5), box: 0.4, v: [0.4, -13, 0.2], speed: 0, life: [0.25, 0.36], size: [0.02, 0.045], g: 0 }); }); // mưa lất phất
  C.every(ROI, 99, (dt, t) => { if (Math.random() < 0.10 * Math.exp(-(t - ROI) * 0.5) + 0.02) { const w = Math.random() * 6.3; k.snap(C.arr(TAI[0], TAI[1], 0.7), C.arr(TAI[0] + 0.5 * K(w), TAI[1] + 0.5 * S(w), 0.05), false, { wid: 0.018, amp: 0.15, fork: 0.4, life: 0.12 }); } });
  return {
    props: [bua, ...may], tune: 'loi:mung', start() { C.E.copy(C.A); const l = Math.hypot(C.A.x, C.A.z); if (l > 21) { C.A.multiplyScalar(21 / l); C.E.copy(C.A); } },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value, giong = ss(0.9, 1.7, t); C.land(2, t, 0.6); C.dark(0.15 + 0.30 * giong - 0.25 * ss(ROI, ROI + 1.2, t)); F.cloakU.uSpeed.value = 1.5; F.cloakU.uLift.value = 0.15; post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      F.rig.hide.hold = t >= NEM; C.put(F, C.A, 0);
      C.play(F, {}, [[0, { rest: 1, np: 10 }], [0.42, { hy: -0.26, tp: 24, np: 4, gx: -0.34, gy: 0.0, gz: 0.30, az: 0, el: -50, ro: 90, ok: 0, ox: 0.36, oy: 0.1, oz: 0.2, lx: 0.28, rx: -0.28 }], [NEM, { hy: 0.02, tp: -14, np: -30, gx: -0.30, gy: 1.14, gz: 0.16, az: 0, el: 80, ro: 90, ok: 0, ox: 0.44, oy: 0.2, oz: 0, lx: 0.26, rx: -0.26 }], [CHO, { tp: -8, np: -34, gx: -0.40, gy: 0.02, gz: 0.04, ok: 0, ox: 0.36, oy: 0.04, oz: 0.06, lx: 0.26, rx: -0.26 }], [1.95, { tp: -8, np: -36, gx: -0.40, gy: 0.02, gz: 0.04, ok: 0, ox: 0.36, oy: 0.04, oz: 0.06, lx: 0.26, rx: -0.26 }], [2.3, { tp: 2, np: 14, nw: -6, gx: -0.40, gy: 0.02, gz: 0.04, ox: 0.10, oy: 0.44, oz: 0.34 }], [ROI - 0.1, { tp: 2, np: 14, nw: -6, gx: -0.40, gy: 0.02, gz: 0.04, ox: 0.10, oy: 0.44, oz: 0.34 }], [ROI + 0.14, { tp: 0, np: 18, gx: -0.42, gy: 0.02, gz: 0.04, ox: 0.10, oy: 0.44, oz: 0.34 }], [3.9, { tp: -6, np: 10, gx: -0.10, gy: 0.34, gz: 0.34, ox: 0.14, oy: 0.30, oz: 0.32 }]], t); // ngửa mặt chờ, rồi khoanh tay
      // búa: bay thẳng lên mất hút, lát sau cắm phập xuống
      const len = t - NEM, x = t - ROI; bua.visible = (len > 0 && len < 0.75) || x > -0.16; set(bua, 'uHot', 0); if (len > 0 && len < 0.75) { C.at(bua.position, 0.25, -0.3, 2.2 + 17 * len); bua.rotation.set(-14 * len, C.face, 0.3); bua.scale.setScalar(0.34); } else if (x <= 0) { C.at(bua.position, ...TAI, 0.46 - 42 * x); bua.rotation.set(-10 * x, C.face + 0.5, 0.12); bua.scale.setScalar(CO); } else { C.at(bua.position, ...TAI, 0.46); bua.rotation.set(0.02 * S(x * 70) * Math.exp(-x * 9), C.face + 0.5, 0.12 + 0.10 * S(x * 56) * Math.exp(-x * 8)); bua.scale.setScalar(CO); }
      may.forEach((m, i) => { m.visible = giong > 0; C.at(m.position, [1.5, -4][i], [1, -3][i], [9.2, 10][i]); m.scale.setScalar(5 * giong + 0.01); m.rotation.set(0, i * 2 + t * 0.05, 0); set(m, 'uFade', 1); });
      const ngoc = ss(1.9, 2.5, t) * (1 - ss(ROI + 0.02, ROI + 0.16, t)); C.put(L, C.at(a, GOT, 0, 0.18), PI, -1.52 + 0.20 * ngoc); C.play(L, { limp: 1 - 0.55 * ngoc }, [[1.9, { np: 0 }], [2.5, { np: 38, tp: 26, oy: 0.1 }], [ROI, { np: 38, tp: 26, oy: 0.1 }], [ROI + 0.12, { np: -20 }]], t);
      if (t < CHO) { const q = lin(0, CHO, t); C.lens(cam, C.at(b, mix(3.6, 3.2, q), -1.5, mix(0.9, 0.55, q)), C.at(c, 0.3, 0, mix(1.0, 1.9, ss(0.4, 1, q))), mix(48, 60, q), 0.04, 0.04); }
      else if (t < 2.05) { const q = lin(CHO, 2.05, t); C.lens(cam, C.at(b, 2.3, 1.2, 0.95 - 0.1 * q), C.at(c, 0, 0, 1.5), mix(38, 35, q), -0.02); } // đứng chờ, mặt ngửa lên trời
      else { const q = out(lin(2.05, 4.6, t), 2), j = x > 0 ? Math.exp(-x * 8) : 0; C.lens(cam, C.at(b, mix(5.9, 5.6, q), mix(-1.7, -2.2, q), mix(0.95, 1.15, q)), C.at(c, mix(1.5, 1.35, q), mix(0.1, 0.0, q), mix(0.72, 0.80, q)), mix(42, 39, q), 0.02, 0.5 * j); C.flash(post, 0.4 * j * j); if (x > 0) C.ring(C.xyz(...TAI).x, C.xyz(...TAI).z, x, 26); }
    },
    end() { C.hero.rig.hide.hold = false; },
  };
});

export const SCORE = { // sấm đến sau chớp, mỗi lần một sát hơn
  'loi:vao': [[[LOE[0] + 0.46, 'thunder', 0.35, 0.3, 0.8], [LOE[1] + 0.28, 'thunder', 0.55, -0.3, 0.95], [LOE[2] + 0.13, 'thunder', 0.8, 0.1, 1.1], [LOE[3], 'zap', 0.8], [LOE[3] + 0.02, 'thunder', 0.7, 0, 1.4], [BO, 'heaven', 0.8], [BO + 0.02, 'trong', 1, 0, 0.75], [2.7, 'ready_loi', 0.8]], null, VAO],
  'loi:mung': [[[NEM - 0.05, 'swing_loi', 1, 0, 0.8], [1.35, 'thunder', 0.5, -0.2, 0.8], [2.25, 'thunder', 0.35, 0.3, 0.9], [ROI, 'rod', 1], [ROI, 'zap', 0.8], [ROI + 0.02, 'trong', 0.9, 0, 0.8], [3.9, 'trong', 0.5, 0, 0.7]], [ROI - 0.35, ROI - 0.02], LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Búa rơi, trời quang', phim: { 'loi:vao': buildVao, 'loi:mung': buildMung }, ha(fx, v, d) {
  const k = fx.kit('loi'), A = fx.art(); if (!k) return; const h = [v.x, v.y + 1, v.z]; k.strike(v.x, v.z, 9, false, 0.4); k.burst(h, 1.8, 4, false); A.loe(...h, 1.0, DIEN, 0.2); for (let i = 0; i < 4; i++) { const w = i * 1.6; k.snap(h, [v.x + S(w) * 2.6, 0.05, v.z + K(w) * 2.6], false, { wid: 0.026, amp: 0.3, fork: 0.6, life: 0.4, delay: 0.09 * i }); } A.rubble(14, { x: v.x, y: 0, z: v.z }, 1, { v: [d.x * 3, 0, d.z * 3] });
} };
