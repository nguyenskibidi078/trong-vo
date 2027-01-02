// Trống Sấm ngoài trận. Ra sân: bảy chiếc trống đồng rơi từ trên trời xuống thành hình cung, mỗi chiếc một tiếng, dồn dần; ông giáng xuống giữa vòng, cả bảy chiếc bật dậy bay về treo sau lưng.
// Kết liễu: úp một chiếc trống lên đầu kẻ thua rồi gõ ba hồi, hồi thứ ba sét đánh thốc cả trống lẫn người lên trời; lát sau trống rơi xuống, kẻ thua nằm vắt vẻo trên mặt trống
import { K, PI, S, V, bump, clamp, lin, mix, out, reel, set, ss } from './phim.js';
import { DUST } from './chung.js';
import { U } from './glsl.js';

const ROI = [0.24, 0.50, 0.73, 0.93, 1.10, 1.25, 1.38], GIANG = 1.66, BAY = 2.08, VAO = 3.1, KHOI = V(0.27, 0.20, 0.36); // VAO phải bằng màn ra sân của Thiên Lôi thường
const DUNG = { rest: 1, gx: -0.46, gy: 0.06, gz: 0.14, az: -38, el: -34, ro: 180, ok: 0, ox: 0.34, oy: 0.1, oz: 0.02, np: 2, lx: 0.26, lz: 0.08, rx: -0.26, rz: -0.08, rp: 0 }, NEN = { hy: -0.34, tp: 38, tw: 0, hw: 0, np: -12, gx: -0.06, gy: 0.0, gz: 0.62, az: 0, el: -24, ro: 90, ok: 1, os: 0.3, lx: 0.32, lz: 0.4, rx: -0.32, rz: -0.36, rp: 34 }, GIO = { hy: 0.02, tp: -18, np: -10, gx: -0.10, gy: 1.10, gz: 0.0, az: 0, el: 100, ro: 90, ok: 1, os: 0.3, lx: 0.28, lz: 0.2, rx: -0.28, rz: -0.24 };
const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('loi-trong'), L = ROI.map(() => k.trong('trong')), vong = k.quang(), a = V(), b = V(), c = V(), h = V(), P = V(), CHO = ROI.map((_, i) => { const w = [-3, 3, -2, 2, -1, 1, 0][i] * 0.44, r = 3.1; return [-K(w) * r, S(w) * r, [0.62, 0.62, 0.70, 0.70, 0.80, 0.80, 0.96][i]]; }); // chỗ bảy trống: lệch trước sau, lệch bên, cỡ
  L.forEach((m) => { set(m, 'uGan', 9); });
  ROI.forEach((t0, i) => C.cue(t0, () => { const [x, s, r] = CHO[i], p = C.xyz(x, s); k.nhip(false, p, 1.3 + 0.1 * i, { n: 1, h: 0.45, life: 0.45 }); art.puff(3, DUST, { at: [p.x, 0.2, p.z], box: r, tint: KHOI, speed: [1, 2.5], up: true, life: [0.4, 0.8], size: [0.5, 1] }); art.rubble(5, p, 0.7, { size: [0.05, 0.16] }); k.snap([p.x + 0.6, 9, p.z], [p.x, r * 1.6, p.z], false, { wid: 0.05, amp: 0.5, life: 0.2 }); }));
  C.cue(GIANG, () => { const p = C.xyz(0); k.an(false, p, 4.2, 1.5); k.nhip(false, p, 6.5, { n: 3, h: 1.2, life: 0.8 }); k.strike(p.x, p.z, 11, false, 0.6); k.coc(false, k.vong(p, 12, 2.1, 1.3, { nga: 0.9 }).filter((q) => (q.x - p.x) * C.f.x + (q.z - p.z) * C.f.z < 1.0), { life: 1.3 }); art.slabs(p, 1.7, { n: 6 }); art.rubble(12, p, 0.9, { size: [0.06, 0.2] }); k.sao(60, [p.x, 0.6, p.z], { v: [0, 8, 0], speed: [2, 9] }); });
  C.cue(BAY + 0.30, () => { const p = C.arr(-0.3, 0, 1.7); art.loe(...p, 1.8, [2.2, 1.4, 0.8], 0.16); k.sao(50, p, { speed: [2, 8] }); });
  return {
    props: [...L, vong], tune: 'loi-trong:vao', bo: 'loi-trong', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, x = t - GIANG, glow = F.jade?.uniforms?.uGlow; C.foe.root.visible = false; C.land(2, 1, 0.01); C.dark(0.72 * (1 - ss(GIANG, GIANG + 0.9, t))); if (glow) glow.value = 2.4 * ss(GIANG - 0.1, GIANG, t) * (1 - ss(2.5, 3, t)) + 1.5 * bump(BAY + 0.2, BAY + 0.8, t);
      const y = t < GIANG ? 9 * (1 - lin(GIANG - 0.20, GIANG, t)) ** 1 : 0; C.put(F, C.at(a, 0, 0, y), 0); F.root.visible = t > GIANG - 0.20; C.play(F, {}, [[0, GIO], [GIANG - 0.05, { ...GIO, tp: -24, el: 112 }], [GIANG, NEN], [BAY, { ...NEN, tp: 34 }], [2.72, DUNG]], t);
      let n = -1; ROI.forEach((q, i) => { if (t >= q) n = i; }); const dn = n >= 0 ? t - ROI[n] : 9;
      L.forEach((m, i) => { const [X, s, r] = CHO[i], u = t - ROI[i], bay = ss(BAY + 0.025 * i, BAY + 0.32 + 0.02 * i, t); m.visible = u > -0.20 && bay < 0.995; if (!m.visible) return; const H = r * 1.5, nay = (u > 0 ? 0.10 * Math.exp(-u * 8) * Math.abs(S(u * 24)) : 0) + (x > 0 ? 0.55 * Math.exp(-x * 5) * Math.abs(S(x * 13 + i)) : 0), len = r * (1 - 0.75 * bay); C.at(m.position, X, s, u < 0 ? H + 46 * -u : H + nay); C.at(h, -0.35, s * 0.18, 1.75 + 0.35 * K((i - 3) * 0.6)); m.position.lerp(h, bay); m.position.y += 0.9 * S(PI * bay); m.scale.set(len, len * 0.882, len); m.rotation.set(bay * 1.3, i * 0.9 + bay * 5, 0); const g = x > 0 ? x : u; set(m, 'uHit', Math.max(0, g)); set(m, 'uQ', u > 0 ? Math.max(0.35, Math.exp(-g * 3)) : 0.1); set(m, 'uHot', Math.exp(-Math.max(0, g) * 5)); });
      const hq = ss(BAY + 0.25, BAY + 0.5, t) * (1 - ss(2.62, 3.0, t)); vong.visible = hq > 0.01; if (vong.visible) { C.at(vong.position, -1.2, 0, 1.7); vong.lookAt(cam.position); vong.rotateZ(t * 0.9); const z = 2.5 * (0.6 + 0.4 * hq); vong.scale.set(z, -z, z); set(vong, 'uFade', 0.75 * hq); }
      if (t < GIANG - 0.06) { const q = lin(0, GIANG, t); C.lens(cam, C.at(b, mix(5.4, 4.5, q), mix(1.5, 0.2, q), mix(0.75, 0.55, q)), C.at(c, -2.4, 0, mix(1.0, 1.7, ss(0.5, 1, q))), mix(56, 62, q), 0.03 * (1 - q), 0.20 * Math.exp(-dn * 14)); C.flash(post, 0.14 * Math.exp(-dn * 20)); }
      else { const q = out(lin(GIANG, 2.9, t), 2); C.lens(cam, C.at(b, mix(4.9, 3.9, q), mix(-0.2, 0.8, q), mix(0.5, 0.75, q)), C.at(c, 0, 0, mix(1.0, 1.42, q)), mix(60, 50, q), 0, 0.5 * Math.exp(-Math.max(0, x) * 7)); C.flash(post, 0.5 * Math.exp(-Math.max(0, x) * 12) * (x > 0)); C.ring(C.A.x, C.A.z, x, 28); }
    },
  };
});

// ---------- Kết liễu ----------
const UP = 0.62, GO = [1.26, 1.66, 2.14], VE = 3.56, LEN = 5.3, GX = 1.55, R = 0.74, CAO = R * 1.7; // úp trống, ba hồi, trống rơi trở lại. GX: trống đứng cách ông bao xa
const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('loi-trong'), D = k.trong('trong'), a = V(), b = V(), c = V(); set(D, 'uGan', 9); D.rotation.order = 'YXZ';
  C.cue(UP, () => { const p = C.xyz(GX); k.nhip(false, p, 2, { n: 1, h: 0.5 }); art.puff(5, DUST, { at: [p.x, 0.2, p.z], box: R, tint: KHOI, speed: [1, 3], up: true, life: [0.4, 0.9], size: [0.5, 1.1] }); art.rubble(8, p, 0.7, { size: [0.05, 0.14] }); });
  GO.forEach((t0, i) => C.cue(t0, () => { const p = C.xyz(GX), h = C.arr(GX, 0, CAO + 0.05); k.nhip(false, p, 2.6 + i, { n: i === 2 ? 3 : 2, h: 0.8 + 0.2 * i, life: 0.7 }); art.loe(...h, i === 2 ? 2 : 0.9, [2.4, 1.5, 0.7], 0.12); k.sao(i === 2 ? 60 : 24, h, { v: [0, 4, 0], speed: [2, 7] }); if (i === 2) { k.strike(p.x, p.z, 10, false, 0.45); k.an(false, p, 3, 1.6); k.coc(false, k.vong(p, 9, 1.3, 1.1, { nga: 1 }), { life: 1.2 }); art.slabs(p, 1.6, { n: 8 }); art.rubble(14, p, 1); } }));
  C.cue(VE, () => { const p = C.xyz(GX); k.nhip(false, p, 3.4, { n: 2, h: 0.7 }); art.slabs(p, 1.3, { n: 7 }); art.rubble(12, p, 0.9); art.blast(p, 1.1, DUST, { tint: KHOI, ringN: 8 }); });
  return {
    props: [D], tune: 'loi-trong:mung', bo: 'loi-trong', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value, glow = F.jade?.uniforms?.uGlow; C.land(2, t, 0.6); C.dark(0.28); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t)); let n = -1; GO.forEach((q, i) => { if (t >= q) n = i; }); const dn = n >= 0 ? t - GO[n] : 9, j = Math.exp(-dn * 8) * (n >= 0), xv = t - VE; if (glow) glow.value = 2 * j;
      // Trống: rơi úp xuống, mỗi hồi gõ thì bẹp rồi nảy; hồi ba bay vút lên, lát sau rơi về chỗ cũ
      const bay = t - GO[2], xa = bay > 0 && xv < 0, bep = n >= 0 && n < 2 ? 0.16 * Math.exp(-dn * 7) * K(dn * 30) : xv > 0 ? 0.14 * Math.exp(-xv * 7) * K(xv * 30) : 0, rung = n < 2 && t > UP + 0.1 ? 0.03 * S(T * 31) * ss(0, 0.2, t - UP - 0.1) * (1 - 2 * j) : 0, y = t < UP ? CAO + 30 * (UP - t) : xa ? CAO + Math.min(30 * bay, 30 * Math.max(0, VE - t) + 0.01) : CAO + (n >= 0 && n < 2 ? 0.10 * Math.abs(S(dn * 17)) * Math.exp(-dn * 6) : 0);
      D.visible = t > UP - 0.3; C.at(D.position, GX, 0, y - CAO * bep); D.scale.set(R * (1 + 0.6 * bep), R * (1 - bep), R * (1 + 0.6 * bep)); D.rotation.set(rung + (xa ? 0.25 * S(bay * 9) : 0), C.face + (xa ? bay * 5 : 0), rung * 0.7); set(D, 'uHit', n >= 0 ? (xv > 0 ? xv : dn) : t > UP ? t - UP : -1); set(D, 'uQ', 0.35 + 0.65 * j); set(D, 'uHot', j);
      // Kẻ thua: quỳ, bị úp kín, rồi rơi xuống nằm vắt trên mặt trống
      if (xv > -0.12) { const ny = xv > 0 ? 0.16 * Math.abs(S(xv * 11)) * Math.exp(-xv * 4) : 0; C.put(L, C.at(a, GX - 0.92, 0, CAO + 0.13 + Math.max(0, -xv) * 30 + ny), PI, -1.52); C.play(L, { limp: 1 }, [[VE, { lx: 0.3, rx: -0.3, lz: 0.5, ox: 0.66, oy: -0.1, oz: 0.0 }]], t); }
      else { C.put(L, C.at(a, GX, 0, 0), PI); C.play(L, { hurt: 0.4 }, [[0, { hy: -0.46, tp: 24, np: 14, lz: 0.26, rz: 0.1, lx: 0.16, rx: -0.16 }], [0.36, { hy: -0.46, tp: 20, np: 10, lz: 0.26, rz: 0.1, lx: 0.16, rx: -0.16 }], [0.54, { hy: -0.5, tp: -4, np: -36, lz: 0.26, rz: 0.1, lx: 0.16, rx: -0.16 }]], t); }
      L.root.visible = t < UP - 0.02 || xv > -0.12;
      const TREN = { hy: -0.10, tp: 34, np: 6, gx: -0.02, gy: 0.42, gz: 0.74, az: 0, el: 4, ro: 90, ok: 1, os: 0.3, lx: 0.28, lz: 0.3, rx: -0.28, rz: -0.3 }, CAOT = { ...GIO, np: 4 };
      C.put(F, C.A, t > GO[2] + 0.5 ? -0.25 * ss(GO[2] + 0.5, GO[2] + 1, t) : 0);
      C.play(F, {}, [[0, { ...DUNG, rest: 1 }], [UP, { ...DUNG, np: 14 }], [0.98, CAOT], [GO[0] - 0.07, CAOT], [GO[0], TREN], [GO[0] + 0.07, TREN], [GO[1] - 0.14, { ...CAOT, el: 84 }], [GO[1], TREN], [GO[1] + 0.07, TREN], [GO[2] - 0.20, { ...CAOT, tp: -26, el: 116, hy: 0.04 }], [GO[2] - 0.06, { ...CAOT, tp: -28, el: 120, hy: 0.04 }], [GO[2], { ...TREN, tp: 44, hy: -0.2, el: -10 }], [GO[2] + 0.16, { ...TREN, tp: 40, hy: -0.18, el: -10 }], [GO[2] + 0.62, { ...DUNG, rest: 0.4, np: -34, tp: -8 }], [VE - 0.10, { ...DUNG, rest: 0.4, np: -30, tp: -8 }], [VE + 0.12, { ...DUNG, np: 16, tp: 4 }], [4.3, { ...DUNG, np: 6 }]], t);
      if (t < GO[2] + 0.12) { const q = ss(0, 1, lin(0, GO[2], t)); C.lens(cam, C.at(b, mix(1.5, 1.0, q), mix(4.3, 3.8, q), mix(1.15, 0.95, q)), C.at(c, mix(0.95, 0.8, q), 0, mix(1.05, 1.18, q)), mix(50, 52, q), 0.02, 0.16 * Math.exp(-Math.max(0, t - UP) * 10) * (t > UP) + (n === 2 ? 0.5 : 0.24) * j); C.flash(post, (n === 2 ? 0.22 : 0.08) * j * (dn < 0.2)); if (n === 2) C.ring(C.xyz(GX).x, C.xyz(GX).z, dn, 24); }
      else if (t < VE - 0.22) { const q = lin(GO[2] + 0.12, VE - 0.22, t); C.lens(cam, C.at(b, mix(3.0, 2.8, q), mix(2.3, 2.0, q), 0.5), C.at(c, 0.5, 0, mix(2.3, 2.5, q)), mix(64, 60, q), 0.06, 0.25 * j); }
      else { const q = out(lin(VE - 0.22, 4.9, t), 2), g = xv > 0 ? Math.exp(-xv * 8) : 0; C.lens(cam, C.at(b, mix(2.4, 2.1, q), mix(4.5, 4.9, q), mix(1.0, 1.1, q)), C.at(c, mix(0.9, 0.8, q), 0, mix(1.1, 1.14, q)), mix(50, 47, q), 0.02, 0.35 * g); if (xv > 0) C.ring(C.xyz(GX).x, C.xyz(GX).z, xv, 24); }
    },
  };
});

export const SCORE = {
  'loi-trong:vao': [[...ROI.map((t, i) => [t, 'roi@loi-trong', 0.55 + 0.07 * i, [-0.5, 0.5, -0.35, 0.35, -0.2, 0.2, 0][i], 1.45 - 0.09 * i]), [GIANG, 'heaven', 0.7], [GIANG, 'trong@loi-trong', 1, 0, 0.66], [BAY + 0.02, 'hoi@loi-trong', 0.8], [BAY + 0.36, 'zap@loi-trong', 0.6], [2.6, 'ngan@loi-trong', 0.6]], [ROI[6] + 0.14, GIANG - 0.02], VAO],
  'loi-trong:mung': [[[UP, 'roi@loi-trong', 0.9, 0, 0.9], ...GO.map((t, i) => [t, 'trong@loi-trong', 0.85 + 0.07 * i, 0, 1 - 0.1 * i]), [GO[2], 'zap@loi-trong', 0.9], [GO[2], 'big_loi', 0.7], [VE, 'roi@loi-trong', 1, 0, 0.8], [VE + 0.30, 'ngan@loi-trong', 0.5, 0, 1.3]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Ba hồi trống đã điểm', phim: { 'loi-trong:vao': buildVao, 'loi-trong:mung': buildMung }, ha(fx, v, d) { // cú hạ gục: mặt trống bừng lên dưới chân, vành hoa văn toả ra, cọc sét mọc theo hướng đòn
  const k = fx.kit('loi-trong'); if (!k) return; const p = { x: v.x, y: 0, z: v.z }; k.an(false, p, 4.4, 2.6); k.nhip(false, p, 7, { n: 3, h: 1.4, life: 0.9 }); k.strike(p.x, p.z, 9, false, 0.5); k.coc(false, [...k.hang({ x: v.x + d.x * 0.7, z: v.z + d.z * 0.7 }, d.x, d.z, 8, { step: 0.55, side: 0.9, h: 1.7, wob: 0.8 }), ...k.vong(p, 8, 1.6, 1.5, { nga: 0.9 })], { life: 1.8 }); k.sao(70, [v.x, v.y + 1, v.z], { v: [d.x * 6, 5, d.z * 6], speed: [2, 9], life: [0.8, 1.6] });
} };
