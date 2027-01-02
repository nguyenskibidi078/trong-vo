// Tranh Đông Hồ ngoài trận. Ra sân: một tờ tranh gà trống dựng giữa sân, in đủ ba màu rồi nét than, và người vẽ xé toạc chính bức tranh ấy bước ra.
// Kết liễu: dập một bản in xuống đất, con gà đứng dậy khỏi bản in, mổ kẻ thua ba cái; cái thứ ba hất bay đi, gà vươn cổ gáy
import { PI, S, V, bump, clamp, lin, mix, out, reel, set, ss } from './phim.js';
import { INK } from './chung.js';
import { U } from './glsl.js';
import { toTranh } from './phim-diep.js';

const IN = [0.22, 0.46, 0.70, 1.02], XE = 1.46, VAO = 3.0; // bốn lần in, xé tranh. VAO phải bằng màn ra sân của Họa Sư thường
const but = { ok: 0 }, DUNG = { gx: -0.36, gy: 0.0, gz: -0.18, az: 172, el: 72, ...but, ox: 0.26, oy: 0.1, oz: 0.2 };
const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('hoa-diep'), to = toTranh(k), vong = k.quang(), a = V(), b = V(), c = V(), R = 2.5, X = 1.15, GOLD = fx.KIND.GOLD, MUC = fx.KIND.INK;
  IN.forEach((t0, i) => C.cue(t0, () => { for (const [s, y] of [[-R, R], [R, R], [0, 2 * R], [-R, 0.4], [R, 0.4]]) art.puff(i === 3 ? 2 : 1, INK, { at: C.arr(X, s, y), box: 0.4, v: [C.r.x * s * 0.8, (y - R) * 0.5, C.r.z * s * 0.8], speed: [0.5, 2], life: [0.35, 0.7], size: [0.5, 1.1], hot: 0 }); if (i === 3) art.loe(...C.arr(X + 0.3, 0, R), 2, [2, 1.6, 0.9], 0.14); }));
  C.cue(XE, () => { const p = C.xyz(0); fx.emit(90, MUC, { at: C.arr(X, 0, 1.5), box: 0.9, v: C.dir(7, 0, 2), speed: [2, 8], life: [0.4, 1], size: [0.07, 0.3], g: 10 }); fx.emit(60, GOLD, { at: C.arr(X, 0, 1.5), box: 1, v: C.dir(4, 0, 2), speed: [1, 6], life: [0.8, 1.8], size: [0.04, 0.12], g: 3 }); k.in(false, p, 3.4, 2.6, { nghieng: 0, delay: 0.1 }); k.long(false, k.vong(p, 15, 2.5, 1.25, { nga: 1, t: 0.1 }).filter((q) => (q.x - p.x) * C.f.x + (q.z - p.z) * C.f.z < 0.9), { life: 1.7 }); art.slabs(p, 1.8, { n: 8 }); });
  return {
    props: [to, vong], tune: 'hoa-diep:vao', bo: 'hoa-diep', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, x = t - XE; C.foe.root.visible = false; C.land(1, 1, 0.01); C.dark(0.5 * (1 - ss(XE, XE + 0.7, t)));
      C.put(F, C.at(a, mix(-0.5, 0, out(lin(XE - 0.1, XE + 0.16, t), 2)), 0, 0.5 * S(PI * lin(XE - 0.1, XE + 0.3, t))), 0); F.root.visible = t > XE - 0.12;
      C.play(F, {}, [[0, { ...DUNG }], [XE - 0.1, { gx: -0.1, gy: 0.9, gz: -0.1, az: 0, el: 110, ...but, hy: -0.1, tp: -14, tw: -20, lx: 0.24, rx: -0.24, lz: 0.2, rz: -0.24, ox: 0.5, oy: 0.3, oz: 0.3 }], [XE + 0.10, { gx: -0.06, gy: 0.30, gz: 0.62, az: 20, el: -2, ...but, hy: -0.24, tp: 24, tw: 18, np: -14, lx: 0.3, rx: -0.3, lz: 0.42, rz: -0.34, ox: 0.66, oy: 0.3, oz: -0.2 }], [XE + 0.42, { gx: -0.16, gy: 0.36, gz: 0.56, az: 70, el: 6, ...but, hy: -0.20, tp: 16, tw: 10, np: -8, lx: 0.3, rx: -0.3, lz: 0.34, rz: -0.28, ox: 0.66, oy: 0.34, oz: -0.1 }], [2.34, { ...DUNG, hy: -0.03, np: 2, ox: 0.5, oy: 0.34, oz: 0.24 }], [2.7, { ...DUNG, rest: 1, np: 4 }]], t);
      const e = out(lin(XE, XE + 0.5, t), 2); to.visible = t < XE + 0.62; if (to.visible) { C.at(to.position, X, 0, R); to.rotation.order = 'YXZ'; to.rotation.set(PI / 2, C.face, 0); to.scale.setScalar(R); const P = to.material.uniforms.uP.value; P[0] = 1; IN.forEach((q, i) => { P[i + 1] = lin(q, q + 0.08, t); }); let ru = 0; for (const q of IN) if (t >= q) ru = Math.exp(-(t - q) * 12); set(to, 'uRung', ru); set(to, 'uXe', 1.75 * e); to.material.uniforms.uTam.value.set(0, -0.36); set(to, 'uCong', 2.4 * e); }
      const hq = ss(XE + 0.35, XE + 0.8, t) * (1 - ss(2.5, 2.95, t)); vong.visible = hq > 0.01; if (vong.visible) { C.at(vong.position, -1.1, 0, 1.5); vong.lookAt(cam.position); vong.rotateZ(0.05 * S(t)); { const z = 2.2 * (0.7 + 0.3 * hq); vong.scale.set(z, -z, z); } set(vong, 'uFade', 0.7 * hq); }
      let ru = 0; for (const q of IN) if (t >= q) ru = Math.exp(-(t - q) * 12);
      if (t < XE) { const q = lin(0, XE, t); C.lens(cam, C.at(b, mix(7.4, 6.5, q), mix(-1.0, -0.2, q), mix(1.5, 1.7, q)), C.at(c, X, 0, mix(2.5, 2.35, q)), mix(52, 50, q), 0, 0.22 * ru); C.flash(post, 0.10 * ru + 0.4 * (1 - lin(0, 0.12, t))); }
      else { const q = out(lin(XE, 2.9, t), 2); C.lens(cam, C.at(b, mix(5.6, 4.3, q), mix(-0.3, 0.7, q), mix(0.9, 0.7, q)), C.at(c, 0, 0, mix(1.7, 1.25, q)), mix(54, 46, q), 0, 0.4 * Math.exp(-x * 7)); C.flash(post, 0.45 * Math.exp(-x * 12)); C.ring(C.A.x, C.A.z, x, 26); }
    },
  };
});

// ---------- Kết liễu ----------
const DAP = 0.46, LEN2 = 0.62, MO = [1.42, 1.80, 2.26], GAY = 2.9, LEN = 5.2, R = 1.5, GX = 1.5; // dập ấn, gà đứng dậy, ba cái mổ, gáy. GX: gà đứng cách người bao xa
const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('hoa-diep'), ga = k.ga(), a = V(), b = V(), c = V(), GOLD = fx.KIND.GOLD, MUC = fx.KIND.INK; set(ga, 'uDay', 0.06);
  C.cue(DAP, () => { const p = C.xyz(GX); k.in(false, p, 1.9, 4.6, { nghieng: 0 }); art.puff(6, INK, { at: [p.x, 0.3, p.z], box: 1, speed: [1, 3.5], life: [0.4, 0.8], size: [0.6, 1.3], hot: 0 }); fx.emit(40, GOLD, { at: [p.x, 0.3, p.z], box: 1, v: [0, 4, 0], speed: [1, 4], life: [0.7, 1.4], size: [0.04, 0.1], g: 4 }); });
  MO.forEach((t0, i) => C.cue(t0, () => { const h = C.arr(GX + 1.45, 0, 1.15); art.loe(...h, i === 2 ? 2 : 1.1, [2.6, 1.3, 0.4], 0.12); fx.emit(i === 2 ? 60 : 22, MUC, { at: h, box: 0.2, v: C.dir(3, 0, 3), speed: [1, 6], life: [0.3, 0.8], size: [0.05, 0.2], g: 11 }); if (i === 2) { k.long(false, k.vong(C.xyz(GX + 1.5), 9, 0.9, 1.0, { nga: 1 }), { life: 1.3 }); art.slabs(C.xyz(GX + 1.5), 1.2, { n: 7 }); } }));
  C.cue(GAY + 0.2, () => { fx.emit(50, GOLD, { at: C.arr(GX + 0.4, 0, 2.6), box: 0.5, v: [0, 2, 0], speed: [1, 5], life: [0.9, 2], size: [0.04, 0.12], g: 2 }); });
  return {
    props: [ga], tune: 'hoa-diep:mung', bo: 'hoa-diep', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value; C.land(1, t, 0.5); C.dark(0.25); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t)); let mo = -1; MO.forEach((q, i) => { if (t >= q) mo = i; }); const dx = mo >= 0 ? t - MO[mo] : 9;
      // Kẻ thua quỳ, mỗi cái mổ gục thêm một nấc, cái thứ ba văng đi
      const bay = lin(MO[2], MO[2] + 1.0, t); C.put(L, C.at(a, GX + 1.55 + 10 * bay + (mo >= 0 && mo < 2 ? 0.14 * (mo + 1) : 0), 0, 0.18 * bay + 4.2 * S(PI * bay * 0.62)), PI, mo === 2 ? -9 * bay : 0); L.root.visible = bay < 1; C.play(L, { hurt: 0.5 }, [[0, { hy: -0.44, tp: 26, np: 14, lz: 0.3, rz: 0.16, lx: 0.16, rx: -0.16 }], [MO[0] - 0.02, { hy: -0.44, tp: 6, np: -20, lz: 0.3, rz: 0.16, lx: 0.16, rx: -0.16, ox: 0.4, oy: 0.3, oz: 0.3 }], [MO[0] + 0.05, { hy: -0.56, tp: 44, np: 36, lz: 0.3, rz: 0.16, lx: 0.16, rx: -0.16, ox: 0.3, oy: 0.5, oz: 0.3 }], [MO[1] - 0.04, { hy: -0.48, tp: 16, np: 0, lz: 0.3, rz: 0.16, lx: 0.16, rx: -0.16 }], [MO[1] + 0.05, { hy: -0.6, tp: 52, np: 40, lz: 0.3, rz: 0.16, lx: 0.16, rx: -0.16, ox: 0.3, oy: 0.5, oz: 0.3 }], [MO[2] - 0.04, { hy: -0.5, tp: 24, np: 0, lz: 0.3, rz: 0.16, lx: 0.16, rx: -0.16 }], [MO[2] + 0.08, { fly: 1, hy: 0, tp: -20, np: -20, lx: 0.3, rx: -0.3, ly: 0.2, ry: 0.3, ox: 0.66, oy: 0.4, oz: 0.1 }]], t);
      // Gà: nằm bẹp dưới bản in rồi bật dậy, nhún, mổ
      const len = out(lin(LEN2, LEN2 + 0.22, t), 2), nay = 0.12 * Math.exp(-(t - LEN2 - 0.2) * 7) * S(Math.max(0, t - LEN2 - 0.2) * 26) * (t > LEN2 + 0.2), nh = (x, d) => S(PI * clamp(x / d)); let co = 0.10 + 0.04 * S(T * 5), buoc = 0.05 * S(T * 5), hop = 0;
      for (const [i, q] of MO.entries()) { const u = t - q; if (u > -0.26 && u < 0.24) { const g = u < -0.05 ? mix(0.10, 0.42, ss(-0.26, -0.06, u)) : u < 0.03 ? mix(0.42, i === 2 ? -1.2 : -1.02, lin(-0.05, 0.01, u)) : mix(i === 2 ? -1.2 : -1.02, 0.10, ss(0.05, 0.24, u)); co = g; hop = 0.22 * nh(u + 0.24, 0.22); buoc = 0.3 * nh(u + 0.24, 0.22); } }
      const gy = ss(GAY, GAY + 0.25, t) * (1 - ss(GAY + 1.45, GAY + 1.8, t)); co = mix(co, 0.40 + 0.025 * S(t * 60), gy);
      ga.visible = t > LEN2; C.at(ga.position, GX, 0, (0.778 * R) * S(PI / 2 * len) * (1 + nay) + hop + 0.05); ga.rotation.order = 'YXZ'; ga.rotation.set(-(1 - len) * PI / 2, Math.atan2(-C.f.z, C.f.x) - 0.35 * ss(GAY, GAY + 0.5, t), 0.10 * gy - 0.10 * (co < -0.3 ? 1 : 0)); ga.scale.set(R, R * (1 + nay), R); set(ga, 'uCo', co); set(ga, 'uDuoi', -0.12 * gy + 0.05 * S(T * 4) + 0.18 * (co < -0.3 ? 1 : 0)); set(ga, 'uBuoc', buoc); set(ga, 'uMat', 0.5 + 0.5 * gy); set(ga, 'uFade', 1);
      C.put(F, C.A, -1.1 * ss(GAY, GAY + 0.7, t)); C.play(F, {}, [[0, { ...DUNG }], [0.26, { gx: -0.1, gy: 0.95, gz: 0.1, az: 0, el: 100, ...but, hy: 0, tp: -12, np: -10, lx: 0.2, rx: -0.2, ox: 0.4, oy: 0.3, oz: 0.3 }], [DAP, { gx: -0.04, gy: 0.06, gz: 0.64, az: 0, el: -34, ...but, hy: -0.26, tp: 38, np: -12, lx: 0.26, rx: -0.26, lz: 0.36, rz: -0.3, ox: 0.3, oy: 0.1, oz: 0.3 }], [0.95, { gx: -0.10, gy: 0.06, gz: 0.50, az: 0, el: -28, ...but, hy: -0.18, tp: 24, np: -8, lx: 0.26, rx: -0.26, lz: 0.3, rz: -0.24 }], [1.35, { ...DUNG, np: 0, tp: -2, ox: 0.2, oy: 0.16, oz: 0.3 }], [GAY, { ...DUNG, np: 4 }], [GAY + 0.5, { ...DUNG, np: -8, tp: -4, ox: 0.5, oy: 0.34, oz: 0.24 }], [4.6, { ...DUNG, rest: 1, np: 4 }]], t);
      const J = (i) => (mo === i ? (i === 2 ? 0.4 : 0.16) * Math.exp(-dx * 9) : 0);
      if (t < GAY - 0.25) { const q = ss(0, 1, lin(0, GAY - 0.25, t)), g = ss(0.3, 1.2, t); C.lens(cam, C.at(b, mix(0.9, 2.0, g), mix(5.0, 4.5, q), mix(1.5, 1.0, g)), C.at(c, mix(0.9, 1.75, g), 0, mix(0.95, 1.2, g)), mix(50, 52, q), 0.02, 0.18 * Math.exp(-Math.max(0, t - DAP) * 10) * (t > DAP) + J(0) + J(1) + J(2)); if (mo >= 0) C.flash(post, (mo === 2 ? 0.4 : 0.14) * Math.exp(-dx * 16)); if (mo === 2) C.ring(C.xyz(GX + 1.5).x, C.xyz(GX + 1.5).z, dx, 22); }
      else { const q = ss(0, 1, lin(GAY - 0.25, 4.4, t)); C.lens(cam, C.at(b, mix(2.2, 1.7, q), mix(4.5, 5.1, q), mix(1.0, 0.7, q)), C.at(c, mix(1.5, 0.95, q), 0, mix(1.55, 1.42, q)), mix(50, 48, q)); }
    },
  };
});

export const SCORE = {
  'hoa-diep:vao': [[...IN.map((t, i) => [t, 'van@hoa-diep', 0.5 + 0.12 * i, [-0.3, 0.3, -0.1, 0][i], [1.5, 1.35, 1.6, 1.05][i]]), [XE, 'giay@hoa-diep', 1], [XE, 'slit@hoa-diep', 0.9], [XE + 0.03, 'trong', 0.8], [XE + 0.2, 'big_hoa@hoa-diep', 0.6], [2.2, 'gay@hoa-diep', 0.45, 0, 1.15]], null, VAO],
  'hoa-diep:mung': [[[DAP, 'van@hoa-diep', 0.9], [LEN2, 'giay@hoa-diep', 0.7], [0.95, 'mo1@hoa-diep', 0.4, 0.1, 1.2], ...MO.map((t, i) => [t, 'mo1@hoa-diep', 0.8 + 0.1 * i, 0.3, 1 - 0.06 * i]), [MO[2], 'slam', 0.7], [MO[2] + 0.02, 'trong', 0.8], [GAY + 0.1, 'gay@hoa-diep', 1], [4.5, 'trong', 0.6]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Gà đã gáy, tranh in xong rồi', phim: { 'hoa-diep:vao': buildVao, 'hoa-diep:mung': buildMung }, ha(fx, v, d) { // cú hạ gục: dập một bản in lớn, lông gà dựng dọc hướng đòn
  const k = fx.kit('hoa-diep'); if (!k) return; const p = { x: v.x, y: 0, z: v.z }; k.in(false, p, 4.2, 3, {}); k.long(false, [...k.hang({ x: v.x + d.x * 0.6, z: v.z + d.z * 0.6 }, d.x, d.z, 9, { step: 0.55, side: 1, h: 1.9, wob: 0.8 }), ...k.vong(p, 9, 1.7, 1.8, { nga: 0.9 })], { life: 2 }); k.dat(80, [v.x, v.y + 1, v.z], [d.x * 6, 3, d.z * 6], { speed: [2, 9], life: [1, 2] });
} };
