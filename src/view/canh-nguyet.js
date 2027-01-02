// Trăng Máu ngoài trận. Ra sân: trong bóng tối tám tuần trăng sáng dần quanh Hố Đen, chập lại thành một vầng trăng sau lưng gã, trăng đỏ rồi vỡ tung ra cả sân.
// Kết liễu: hai nửa mặt trăng rỗng ruột ập vào nhau, nhốt kẻ thua ở giữa; vầng trăng ấy teo lại bằng quả cam rồi bay về quanh người gã, thành thêm một tuần trăng
import { PI, S, K, V, backdrop, bump, lin, mix, out, reel, set, ss } from './phim.js';
import { NEBULA } from './chung.js';
import { U } from './glsl.js';
import { TROI, TROI_F } from './phim-nguyet.js';

const MOC = (i) => 0.14 + 0.11 * i, CHAP = 1.16, VO = 1.72, VAO = 3.1; // tám lần trăng sáng, chập lại, vỡ. VAO phải bằng màn ra sân của Hố Đen thường
const DUNG = { hy: -0.02, tp: 2, np: 2, lx: 0.24, rx: -0.24, lz: 0.05, rz: -0.06, ox: 0.44, oy: 0.02, oz: 0.14, gx: -0.44, gy: 0.02, gz: 0.06, az: -150, el: -38, ok: 0 };
const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('ho-nguyet'), T0 = TROI(), sky = backdrop(TROI_F, T0), L = Array.from({ length: 8 }, (_, i) => k.trang(false, { mau: 0, pha: 0.5, quang: false })), to = k.trang(false, { to: true, mau: 0 }), vong = k.quang(), a = V(), b = V(), c = V(); for (const m of [...L, to]) set(m, 'uGan', 9);
  C.cue(VO, () => { const p = C.xyz(0); k.an(false, p, 5, 2.4); k.nua(false, [p.x - C.f.x * 1.6, 1.9, p.z - C.f.z * 1.6], 1.5, { life: 1.2, yaw: Math.atan2(-C.r.z, C.r.x), ra: 3.4, roi: 1.6 }); k.liem(false, k.vong(p, 14, 2.4, 1.15, { nga: 0.9, t: 0.03 }).filter((q) => (q.x - p.x) * C.f.x + (q.z - p.z) * C.f.z < 0.9), { life: 1.7 }); k.sao(90, [p.x, 1.6, p.z], { speed: [3, 11], life: [0.6, 1.5] }); art.rubble(22, p, 1.2); art.slabs(p, 2.2, { n: 10 }); art.loe(p.x, 1.6, p.z, 2.6, [1.7, 0.45, 0.34], 0.18); });
  return {
    props: [sky, ...L, to, vong], tune: 'ho-nguyet:vao', bo: 'ho-nguyet', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero; C.foe.root.visible = false; C.land(2, 1, 0.01); F.cloakU.uSpeed.value = 1.3; F.cloakU.uLift.value = 0.25 + 1.2 * bump(VO, VO + 0.9, t);
      const toi = t < VO; C.bare(toi); C.up = toi ? 500 : 0; sky.visible = toi; T0.uDo.value = ss(CHAP + 0.1, VO - 0.1, t) * 0.9; T0.uTr.value.w = 0; C.dark(toi ? 0 : 0.35 * (1 - ss(2.3, VAO, t)));
      C.put(F, C.A, 0); C.at(a, 0); F.root.position.copy(a); C.play(F, {}, [[0, { ...DUNG, np: 30, tp: 10, hy: -0.10 }], [CHAP, { ...DUNG, np: 22, tp: 8, hy: -0.08 }], [VO - 0.06, { ...DUNG, np: -18, tp: -10, ox: 0.66, oy: 0.56, oz: 0.12 }], [VO + 0.10, { ...DUNG, np: 6, tp: 18, tw: -30, hy: -0.20, lx: 0.32, rx: -0.32, gx: 0.30, gy: 0.30, gz: 0.52, az: 70, el: 6, ox: 0.60, oy: 0.3, oz: -0.2 }], [2.20, { ...DUNG, np: 2, tp: 10, tw: -24, hy: -0.16, lx: 0.30, rx: -0.30, gx: 0.26, gy: 0.10, gz: 0.44, az: 84, el: -14, ox: 0.5, oy: 0.1, oz: 0.0 }], [2.72, { ...DUNG, hy: -0.03, np: 0 }]], t);
      const ch = ss(CHAP, CHAP + 0.28, t); U.uInk.value = toi ? 1 - ss(CHAP + 0.15, VO - 0.1, t) : 0;
      L.forEach((m, i) => { const on = out(lin(MOC(i), MOC(i) + 0.16, t), 3), w = mix(-1.18, 1.18, i / 7); m.visible = toi && on > 0 && ch < 1; C.at(m.position, -2.6, mix(3.1 * S(w), 0, ch), mix(1.2 + 2.0 * K(w) * 0.95, 1.95, ch)); m.scale.setScalar(mix(0.34, 0.9, ch) * (0.6 + 0.4 * on)); m.rotation.y = i; set(m, 'uPha', mix(0.02, 0.06 + 0.44 * (i / 7), on)); });
      to.visible = toi && t > CHAP + 0.12; if (to.visible) { const q = lin(CHAP + 0.12, VO, t); C.at(to.position, -2.6, 0, 1.95); to.scale.setScalar(mix(0.8, 1.95, out(q, 2)) * (1 + 0.02 * S(t * 90) * ss(0.6, 1, q))); to.rotation.y = C.face + 0.6 + 0.5 * q; set(to, 'uMau', ss(0.05, 0.55, q)); set(to, 'uQ', ss(0.45, 1, q)); to.material.uniforms.uSang.value.set(C.f.x, 0.3, C.f.z).normalize(); }
      const hq = ss(VO + 0.1, VO + 0.5, t) * (1 - ss(2.45, 2.95, t)); vong.visible = hq > 0.01; if (vong.visible) { C.at(vong.position, -1.2, 0, 1.6); vong.lookAt(cam.position); vong.rotateZ(t * 0.7); vong.scale.setScalar(2.3 * (0.7 + 0.3 * hq)); set(vong, 'uFade', 0.8 * hq); }
      if (toi) { const q = lin(0, VO, t); C.lens(cam, C.at(b, mix(5.6, 4.7, q), mix(-0.5, 0, q), mix(0.75, 0.55, q)), C.at(c, 0, 0, mix(1.55, 1.50, q)), mix(54, 50, q), 0, 0.02 + 0.22 * ss(CHAP + 0.2, VO, t)); T0.uTr.value.set(0, -1, 0, 0); C.flash(post, 0.7 * ss(VO - 0.06, VO, t)); }
      else { const q = out(lin(VO, 2.9, t), 2); C.lens(cam, C.at(b, mix(3.6, 4.5, q), mix(-0.4, 0.7, q), mix(0.45, 0.62, q)), C.at(c, 0, 0, mix(1.45, 1.30, q)), mix(60, 44, q), 0, 0.5 * Math.exp(-(t - VO) * 6)); C.flash(post, 0.6 * Math.exp(-(t - VO) * 10)); C.ring(C.A.x, C.A.z, t - VO, 26); }
    },
  };
});

// ---------- Kết liễu ----------
const HIEN = 0.34, AP = 1.34, TEO = 2.0, BAT = 2.95, QUAY = 3.5, LEN = 5.2; // hai nửa trăng hiện ra, ập lại, teo nhỏ, về tới lòng tay, thả cho bay vòng
const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('ho-nguyet'), A = k.trang(false, { nua: true, quang: false }), B = k.trang(false, { nua: true, quang: false }), tr = k.trang(false), a = V(), b = V(), c = V(), P = V(), tam = V(); for (const m of [A, B, tr]) set(m, 'uGan', 9);
  C.cue(HIEN, () => { const p = C.xyz(1.6); k.an(false, p, 3.4, 2.2); k.sao(24, [p.x, 1.2, p.z], { inward: 2.4, life: [0.3, 0.6] }); });
  C.cue(AP, () => { const p = C.xyz(1.6), h = [p.x, 1.35, p.z]; art.loe(...h, 2.2, [2.0, 0.6, 0.44], 0.18); k.sao(60, h, { speed: [3, 12] }); art.rubble(26, { x: p.x, y: 1.1, z: p.z }, 1.2, { size: [0.06, 0.24] }); k.liem(false, k.vong(p, 12, 1.9, 1.1, { nga: 1 }), { life: 1.6 }); art.puff(8, NEBULA, { at: h, box: 1, speed: [1, 4], life: [0.5, 1], size: [0.7, 1.5], hot: 0.8 }); });
  C.cue(BAT, () => { art.loe(P.x, P.y, P.z, 0.8, [2.0, 0.6, 0.44], 0.14); k.sao(16, P.toArray(), { speed: [1, 4], size: [0.04, 0.12] }); });
  return {
    props: [A, B, tr], tune: 'ho-nguyet:mung', bo: 'ho-nguyet', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value, kep = ss(HIEN, HIEN + 0.3, t), va = lin(0.80, AP, t) ** 3; C.land(2, t, 0.5); C.dark(0.35); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t)); F.cloakU.uSpeed.value = 1; F.cloakU.uLift.value = 0.2 + 0.5 * bump(AP, AP + 0.8, t);
      // Người thua bị nhấc lơ lửng giữa hai nửa trăng
      const nh = ss(HIEN, 0.95, t); C.at(tam, 1.6, 0, 1.35); C.put(L, C.at(a, 1.6, 0, 0.36 * nh + 0.03 * S(T * 30) * va), PI + 0.5, 0.12 * nh); C.play(L, { hurt: 0.5 }, [[0, { hy: -0.5, tp: 36, np: 20, lz: 0.3, rz: 0.2, lx: 0.16, rx: -0.16 }], [0.95, { bare: 1, fly: 1, hy: 0, tp: -14, np: -26, lx: 0.20, rx: -0.20, ly: 0.06, ry: 0.10, ox: 0.66, oy: 0.34, oz: 0.1, gx: -0.66, gy: 0.34, gz: 0.1, ok: 0, az: 0, el: 30 }]], t);
      L.root.visible = t < AP; const d = mix(2.6, 0.0, va) + 0.35 * (1 - kep), R = 1.28 * (0.4 + 0.6 * kep), con = t < AP + 0.02; for (const [m, s] of [[A, 1], [B, -1]]) { m.visible = con && kep > 0; m.position.copy(tam).addScaledVector(C.r, d * s); m.scale.setScalar(R); m.rotation.set(0, Math.atan2(-C.r.z, C.r.x) + (s < 0 ? PI : 0), 0); set(m, 'uFade', kep); set(m, 'uRuot', 0.8); set(m, 'uQ', 0.35 + 0.5 * va); set(m, 'uMau', 1); m.material.uniforms.uSang.value.set(-C.f.x, 0.6, -C.f.z).normalize(); }
      // Trăng khép: vết nứt nguội dần, teo lại, bay về lòng tay rồi vào quỹ đạo quanh người
      const te = ss(TEO, TEO + 0.55, t), ve = ss(TEO + 0.2, BAT, t), qu = ss(QUAY, QUAY + 0.7, t);
      C.put(F, C.A, 0); C.play(F, {}, [[0, { ...DUNG }], [HIEN, { ...DUNG, ox: 0.44, oy: 0.52, oz: 0.50, tp: -4 }], [0.95, { ...DUNG, ox: 0.50, oy: 0.66, oz: 0.46, tp: -8, np: -6 }], [AP, { ...DUNG, ox: 0.10, oy: 0.40, oz: 0.62, tp: 12, np: 10, hy: -0.08 }], [TEO, { ...DUNG, ox: 0.16, oy: 0.40, oz: 0.60, tp: 8, np: 8, hy: -0.06 }], [BAT, { ...DUNG, ox: 0.20, oy: 0.34, oz: 0.50, tp: 4, np: 14 }], [QUAY, { ...DUNG, ox: 0.22, oy: 0.40, oz: 0.48, tp: 2, np: 14 }], [QUAY + 0.35, { ...DUNG, ox: 0.44, oy: 0.60, oz: 0.30, tp: -4, np: -8 }], [QUAY + 1.0, { ...DUNG, np: -2, tp: -2 }]], t); C.palm(F, P, 0.13, 0.19, 70);
      tr.visible = t >= AP; if (tr.visible) { const w = T * 1.3, r = 0.95, rung = 1 + 0.03 * S(T * 70) * Math.exp(-(t - AP) * 4); C.at(a, K(w) * r, S(w) * r, 1.45 + 0.16 * S(w * 0.9)); b.copy(tam).lerp(P, ve); b.y += 0.5 * S(PI * ve); tr.position.copy(b).lerp(a, qu); tr.scale.setScalar(mix(mix(1.28, 0.36, te), 0.145, ve) * rung); tr.rotation.set(0.2, t * (1 + 2 * ve), 0); set(tr, 'uMau', 1); set(tr, 'uQ', mix(0.95, 0.25, ss(AP, TEO + 0.4, t))); set(tr, 'uFade', 1); }
      if (t < AP + 0.02) { const q = lin(0, AP, t); C.lens(cam, C.at(b, mix(5.9, 5.2, q), mix(-1.9, -1.5, q), mix(0.7, 0.85, q)), C.at(c, mix(0.9, 1.1, q), 0, mix(1.15, 1.25, q)), mix(54, 50, q), 0.03, 0.03 + 0.16 * va); }
      else if (t < BAT) { const q = ss(0, 1, lin(AP, BAT, t)); C.lens(cam, C.at(b, mix(5.2, 2.5, q), mix(-1.5, -1.1, q), mix(0.85, 1.35, q)), C.at(c, mix(1.1, 0.15, q), mix(0, -0.05, q), mix(1.28, 1.48, q)), mix(50, 42, q), 0.03 * (1 - q), 0.5 * Math.exp(-(t - AP) * 6)); C.flash(post, 0.5 * Math.exp(-(t - AP) * 12)); C.ring(C.xyz(1.6).x, C.xyz(1.6).z, t - AP, 24); }
      else { const q = ss(0, 1, lin(BAT, 4.5, t)), w = 0.05 * S(T * 0.35) * q; C.lens(cam, C.at(b, mix(2.5, 4.3, q), mix(-1.1, 0.5, q) + w * 5, mix(1.35, 0.95, q)), C.at(c, mix(0.15, 0, q), mix(-0.05, 0, q), mix(1.48, 1.36, q)), mix(42, 44, q)); }
    },
  };
});

export const SCORE = {
  'ho-nguyet:vao': [[...Array.from({ length: 8 }, (_, i) => [MOC(i), 'tuan@ho-nguyet', 0.45 + 0.05 * i, -0.5 + i / 7, 0.8 + 0.07 * i]), [CHAP, 'rise', 0.5, 0, 1.3], [VO, 'nut@ho-nguyet', 0.9], [VO + 0.02, 'trong', 0.9], [VO + 0.05, 'big_ho@ho-nguyet', 0.7]], null, VAO],
  'ho-nguyet:mung': [[[HIEN, 'sa@ho-nguyet', 0.6, 0, 1.3], [AP, 'nut@ho-nguyet', 1], [AP, 'slam', 0.7], [AP + 0.02, 'trong', 0.9], [TEO, 'gulp', 0.6], [BAT, 'tuan@ho-nguyet', 0.8], [QUAY + 0.3, 'tuan@ho-nguyet', 0.6, 0.3, 1.3], [3.9, 'trong', 0.6]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Trăng đã đỏ, đêm nay không ai về', phim: { 'ho-nguyet:vao': buildVao, 'ho-nguyet:mung': buildMung }, ha(fx, v, d) { // cú hạ gục: liềm trăng dựng dọc hướng đòn
  const k = fx.kit('ho-nguyet'); if (!k) return; const p = { x: v.x, y: 0, z: v.z }; k.an(false, p, 4.6, 2.2); k.liem(false, [...k.hang({ x: v.x + d.x * 0.6, z: v.z + d.z * 0.6 }, d.x, d.z, 9, { step: 0.55, side: 1, h: 1.9, wob: 0.8 }), ...k.vong(p, 9, 1.7, 1.7, { nga: 0.9 })], { life: 2 }); k.sao(90, [v.x, v.y + 1, v.z], { v: [d.x * 6, 3, d.z * 6], speed: [2, 9], life: [1, 2] });
} };
