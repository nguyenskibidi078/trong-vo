// Sơn Tinh ngoài trận. Ra sân: ngọn núi trong mây, con gà to bằng đỉnh núi đậu lên gáy một tiếng; núi rùng mình nứt vỏ, hoá ra là vai người đang ngồi. Núi có bằng người thôi, tại máy quay nằm sát đất.
// Ăn mừng: ngửa tay nhấc cả trái núi dưới chân mình lên, voi, ngựa và gà của sính lễ trồi lên hai bên, kẻ thua nằm lại dưới chân núi
import * as THREE from 'three';
import { PI, S, K, V, bump, clamp, close, lin, mix, out, reel, set, ss } from './phim.js';
import { DUST } from './chung.js';
import { U } from './glsl.js';

const GAY = 0.42, NUT = 1.0, VO = 1.52, DAU = 2.12, VAO = 3.1, MAY = V(0.86, 0.86, 0.84);
// Kéo đỉnh núi về giữa, cao đúng 1; slim: vuốt thon phần trên
const thon = (geo, slim = 0.4) => { const o = geo.clone(), p = o.attributes.position; let t = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > p.getY(t)) t = i; const x = p.getX(t), y = p.getY(t), z = p.getZ(t); for (let i = 0; i < p.count; i++) { const h = Math.max(-0.02, p.getY(i) / y), g = Math.max(0, h) ** 1.6, w = 1 - slim * Math.max(0, h) ** 2.2; p.setXYZ(i, (p.getX(i) - x * g) * w, h, (p.getZ(i) - z * g) * w); } return o; };
const may = (art, n, at, box, size) => art.puff(n, DUST, { at, box, v: [0, 0.05, 0], speed: [0.02, 0.18], life: [1.6, 2.6], size, grow: 0.5, drag: 1, tint: MAY, raw: true });

export const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('son'), vo = close(art.nui(thon(k.geo.nui1, 0.1), false, { near: 0.1 })), xa = [0, 1, 2].map((i) => close(art.nui(thon(i % 2 ? k.geo.nui0 : k.geo.nui1, 0.2), false, { near: 0.1 }))), ga = close(k.models.cock({ foe: false })), a = V(), b = V(), c = V(), P = V(); ga.rotation.order = 'YXZ';
  C.cue(0.001, () => { for (let i = 0; i < 16; i++) { const w = i * 0.393; may(art, 1, C.arr(K(w) * (1.2 + 0.5 * (i % 3)), S(w) * (1.3 + 0.6 * (i % 2)), 0.16), 0.2, [0.5, 1.0]); } for (let i = 0; i < 8; i++) may(art, 1, C.arr(1.7 + 0.2 * (i % 2), -1.8 + i * 0.5, 0.05), 0.12, [0.35, 0.6]); });
  C.every(NUT, VO, (dt, t) => { const w = Math.random() * 6.3; art.rubble(1, C.xyz(K(w) * 0.6, S(w) * 0.6, 0.5 + Math.random()), 0.3, { size: [0.03, 0.10], up: [0, 1.5], out: [0.3, 1.4], box: 0.15 }); });
  C.cue(VO, () => { const p = C.xyz(0); art.rubble(46, { x: p.x, y: 0.7, z: p.z }, 1, { size: [0.08, 0.34], up: [2, 6], out: [2, 7], box: 0.5 }); art.blast({ x: p.x, y: 0, z: p.z }, 1.8, DUST, { ringN: 13 }); art.slabs(p, 1.6, { n: 8, life: 2.4 }); fx.emit(26, fx.KIND.GOLD, { at: [p.x, 1.1, p.z], box: 0.6, v: [0, 2, 0], speed: [1, 5], life: [0.5, 1.1], size: [0.04, 0.12], g: 5 }); });
  C.cue(DAU, () => { const p = C.xyz(0.1, 0.35); art.puff(5, DUST, { at: [p.x, 0.15, p.z], box: 0.2, speed: [1, 3], up: true, life: [0.4, 0.8], size: [0.4, 0.8] }); art.slabs(p, 0.9, { n: 5, life: 1.6 }); art.rubble(6, p, 0.7, { size: [0.04, 0.14] }); });
  return {
    props: [vo, ga, ...xa], tune: 'son:vao', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, T = U.uTime.value, rung = t > NUT && t < VO ? 0.018 * (1 + 2 * lin(NUT, VO, t)) : 0; C.foe.root.visible = false; C.land(1, 1, 0.01); F.cloakU.uSpeed.value = 1; F.cloakU.uLift.value = 0.6 * Math.exp(-Math.max(0, t - VO) * 3) * (t > VO); C.dark(0.10);
      vo.visible = t < VO + 0.06; C.at(vo.position, rung * S(t * 97), rung * S(t * 83 + 1), -0.04); vo.rotation.set(0, C.face + 0.7, 0); vo.scale.set(0.95, 1.62, 0.92); set(vo, 'uGrain', 2.2); set(vo, 'uCool', 0.35); set(vo, 'uCrack', ss(NUT, NUT + 0.3, t)); set(vo, 'uHot', 1.6 * ss(NUT + 0.1, VO, t)); set(vo, 'uFade', 1); vo.scale.multiplyScalar(1 + 0.12 * ss(VO - 0.05, VO + 0.06, t));
      xa.forEach((m, i) => { m.visible = t < VO + 0.5; C.at(m.position, [-1.9, -2.6, -1.5][i], [-1.7, 0.7, 1.9][i], -0.05 - 1.6 * ss(VO, VO + 0.45, t)); m.rotation.set(0, i * 2.3 + 1, 0); m.scale.set([0.8, 1.2, 0.7][i], [0.85, 1.15, 0.65][i], [0.8, 1.1, 0.75][i]); set(m, 'uGrain', 2.2); set(m, 'uCool', 0.75); }); // vài ngọn thấp phía sau cho giống dãy núi
      const NGOI = { hy: -0.46, tp: 40, np: 24, lx: 0.24, lz: 0.26, rx: -0.24, rz: 0.1, ox: 0.2, oy: 0.1, oz: 0.42 }; C.put(F, C.A, 0); F.root.visible = t > VO - 0.02; C.play(F, {}, [[0, NGOI], [VO, NGOI], [VO + 0.28, { hy: -0.05, tp: -10, np: -12, tw: 10, lx: 0.3, rx: -0.3, lz: 0.1, rz: -0.12, ox: 0.5, oy: 0.4, oz: 0.12 }], [DAU, { hy: -0.10, tp: 6, np: 6, lx: 0.3, rx: -0.3, lz: 0.18, rz: -0.16, ox: 0.44, oy: 0.36, oz: 0.34 }], [2.6, { rest: 1, tp: -5, np: 2, ox: 0.40, oy: 0.44, oz: 0.34 }]], t); C.palm(F, P, 0.06, 0.05, 80);
      // gà: đậu trên đỉnh, vỡ núi thì vỗ cánh lên, lượn một vòng rồi đậu xuống tay chủ
      const g = lin(VO - 0.05, 2.55, t), rg = ss(0.02, 0.2, lin(GAY - 0.1, GAY + 0.6, t)) * (1 - ss(GAY + 0.35, GAY + 0.6, t)); ga.visible = true; C.at(a, 0, 0, 1.60); if (g <= 0) ga.position.copy(a).addScaledVector(C.f, 0.02 + rung * S(t * 97)); else { C.at(b, 0.9 * S(g * PI), 0.9 * S(g * PI * 1.1), mix(1.6, 2.5, bump(0, 1, g)) + 0.2); ga.position.copy(a.lerp(b, ss(0, 0.3, g))).lerp(P, ss(0.55, 1, g)); } const co = mix(0.26, 0.20, g); ga.position.y += 0.46 * co; ga.scale.setScalar(co); ga.rotation.set(-0.15 - 0.5 * rg, C.face + 0.9 + 0.6 * S(PI * g) - 0.4 * g, 0.06 * S(t * 30) * rg); set(ga, 'uT', g > 0 && g < 1 ? t * 26 : 0); set(ga, 'uQ', 0); set(ga, 'uFade', 1);
      if (t < VO) { const q = lin(0, VO, t); C.lens(cam, C.at(b, mix(3.5, 2.9, q), mix(-0.75, -0.35, q), mix(0.30, 0.24, q)), C.at(c, 0, 0, mix(1.04, 1.06, q)), mix(42, 45, q), 0, 0.10 * ss(NUT, VO, t)); }
      else { const q = out(lin(VO, 2.7, t), 2.2); C.lens(cam, C.at(b, mix(2.9, 3.3, q), mix(-0.35, 0.75, q), mix(0.24, 0.85, q)), C.at(c, 0, mix(0, 0.1, q), mix(0.95, 1.26, q)), mix(46, 42, q), 0, 0.35 * Math.exp(-(t - VO) * 8) + 0.12 * Math.exp(-Math.max(0, t - DAU) * 12) * (t > DAU)); }
    },
  };
});

// ---------- Ăn mừng ----------
const NHAC = 0.62, TOI = 2.7, LEN = 5.2, CAO = 7.2;
const BAN = [['tusker', -1.6, -4.6, 0.46, 0.84, 0.5], ['steed', -1.2, 3.7, 0.78, 0.80, -0.45]]; // [ai, trước, ngang, cỡ, cao so với đỉnh giữa, quay]
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('son'), M = k.models, G0 = thon(k.geo.nui0, -0.35), G1 = thon(k.geo.nui1, -0.35), nui = (g) => { const m = close(art.nui(g, false, { near: 0.2 })); set(m, 'uGrain', 0.9); set(m, 'uCool', 0.3); return m; }, giua = nui(G1), ben = BAN.map((_, i) => nui(i ? G1 : G0)), xa = Array.from({ length: 5 }, (_, i) => nui(i % 2 ? G0 : G1)), thu = BAN.map(([n]) => close(M[n]({ foe: false }))), ga = close(M.cock({ foe: false })), a = V(), b = V(), c = V(), P = V(); for (const m of [...thu, ga]) m.rotation.order = 'YXZ';
  const len = (t, tre = 0) => CAO * out(lin(NHAC + tre, TOI + tre, t), 2.1);
  C.cue(NHAC, () => { const p = C.xyz(0); art.blast(p, 2.6, DUST, { ringN: 15 }); art.slabs(p, 2.8, { n: 13, life: 2.6 }); art.rubble(36, p, 1.3); art.scar('son', p, 4, 5); });
  C.every(NHAC, TOI, () => { const w = Math.random() * 6.3; art.rubble(1.2, C.xyz(K(w) * 1.6, S(w) * 1.6, 0.4), 0.8, { size: [0.08, 0.26], up: [1, 4], out: [0.5, 3] }); art.puff(0.8, DUST, { at: C.arr(K(w) * 2.2, S(w) * 2.2, 0.3), box: 0.4, v: [0, 0.6, 0], speed: [0.4, 1.6], life: [0.7, 1.3], size: [0.8, 1.6] }); });
  C.every(1.6, 99, () => { if (Math.random() < 0.22) { const w = Math.random() * 6.3, r = 3.5 + 8 * Math.random(); may(art, 1, C.arr(K(w) * r - 2, S(w) * r, 3.4 + 1.3 * Math.random()), 0.5, [2.2, 4.2]); } }); // mây quấn ngang sườn núi
  return {
    props: [giua, ...ben, ...xa, ...thu, ga], tune: 'son:mung', start() { const l = Math.hypot(C.A.x, C.A.z); if (l > 18) C.A.multiplyScalar(18 / l); C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, T = U.uTime.value, h = len(t), y0 = Math.max(0, h - 0.22); C.land(1, t, 0.6); C.dark(0.08); F.cloakU.uSpeed.value = 1.2 + 1.5 * bump(NHAC, TOI, t); F.cloakU.uLift.value = 0.12 + 0.08 * S(T * 0.9); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      const cot = (m, x, z, hh, w, i) => { m.visible = hh > 0.05; C.at(m.position, x, z, -0.05); m.scale.set(w, Math.max(0.05, hh), w); m.rotation.set(0, i * 1.9, 0); set(m, 'uFade', 1); }; cot(giua, 0, 0, h, 1.35, 0.6);
      BAN.forEach(([n, x, z, s, cao, q], i) => { const hh = len(t, 0.30 + 0.14 * i) * cao; cot(ben[i], x, z, hh, 1.9 - 0.3 * i, i + 2); const m = thu[i]; m.visible = hh > 0.4; m.scale.setScalar(s); C.at(m.position, x, z, hh - 0.30); m.rotation.set(0, C.face + q, 0); set(m, 'uT', 0); set(m, 'uQ', n === 'tusker' ? 0.75 * bump(3.1, 4.3, t) : 0.5 * bump(2.9, 3.7, t)); set(m, 'uFade', 1); });
      xa.forEach((m, i) => { const w = 1.2 + i * 0.95, r = 10 + 2.5 * (i % 3); cot(m, -K(w - 3.1) * r - 1, S(w - 3.1) * r, len(t, 0.1 * i) * (0.55 + 0.12 * (i % 3)), 3 + 0.6 * (i % 2), i); set(m, 'uCool', 0.7); set(m, 'uMist', 1); });
      const bay = ss(2.4, 3.2, t); C.put(F, C.at(a, 0, 0, y0), 0); C.play(F, {}, [[0, { rest: 1, np: 12 }], [0.35, { rest: 1, ox: 0.24, oy: 0.06, oz: 0.46, np: 14, tp: 4 }], [NHAC, { rest: 1, ox: 0.24, oy: 0.10, oz: 0.48, np: 10, tp: 2 }], [2.2, { rest: 1, ox: 0.28, oy: 0.74, oz: 0.46, np: -6, tp: -6 }], [3.3, { rest: 1, ox: 0.38, oy: 0.44, oz: 0.36, np: 4, tp: -4 }]], t); C.palm(F, P, 0.06, 0.05, 86);
      ga.visible = t > 2.3; C.at(b, 1.2, 3.2, y0 + 3.2); ga.position.copy(b.lerp(P, bay)); ga.position.y += 0.10; ga.scale.setScalar(0.2); ga.rotation.set(-0.15 - 0.5 * bump(3.4, 4.3, t), C.face + mix(-1.2, 0.6, bay), 0); set(ga, 'uT', bay < 1 ? t * 26 : 0); set(ga, 'uQ', 0); set(ga, 'uFade', 1);
      C.put(L, C.at(a, 3.4, 0.9, 0.18), PI + 0.5, -1.52); C.act(L, { limp: 0.9 });
      if (t < 1.0) { const q = t; C.lens(cam, C.at(b, 4.9, 2.2, 0.5), C.at(c, 0.4, 0.2, mix(0.85, 1.2, q) + 0.5 * h), 50, 0.03, 0.25 * Math.exp(-Math.max(0, t - NHAC) * 5) * (t > NHAC)); }
      else { const q = ss(0, 1, lin(1.0, 3.3, t)), w = mix(0.42, -0.22, q) + 0.03 * S(T * 0.35), r = mix(5.3, 5.2, q) + 0.9 * bump(1, 3.3, t) + 0.10 * Math.max(0, t - LEN) ** 0.7; C.lens(cam, C.at(b, K(w) * r, S(w) * r, mix(0.5, y0 + 1.75, q)), C.at(c, 0, mix(0.2, -0.35, q), y0 + mix(0.9, 0.85, q)), mix(50, 52, q), 0.03 * (1 - q), 0.05 * bump(1, TOI, t)); }
    },
  };
});

export const SCORE = {
  'son:vao': [[[GAY, 'cock', 0.9, 0.1], [NUT, 'rise', 0.5, 0, 1.3], [VO, 'shatter', 0.7], [VO, 'trong', 0.8], [DAU, 'chop', 0.6], [DAU + 0.02, 'trong', 0.6, 0, 0.8], [2.5, 'ready_son', 0.8]], null, VAO],
  'son:mung': [[[NHAC, 'trong', 0.8], [NHAC, 'cage', 0.6], [NHAC + 0.05, 'rise', 0.9, 0, 0.9], [2.3, 'loom', 0.5], [TOI + 0.1, 'trong', 0.7, 0, 0.8], [3.3, 'cock', 0.8, 0.1], [3.5, 'neigh', 0.35, 0.4]], null, LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Nước dâng tới đâu, núi cao tới đó', phim: { 'son:vao': buildVao, 'son:mung': buildMung }, ha(fx, v, d) {
  const A = fx.art(), k = fx.kit('son'), p = { x: v.x, y: 0, z: v.z }; A.blast(p, 2, DUST, { ringN: 9, life: 1.5 }); A.slabs(p, 2.4, { n: 11, life: 3, high: 1.4 }); A.rubble(34, p, 1.3, { v: [d.x * 3, 1, d.z * 3], size: [0.08, 0.3] }); if (k) for (let i = 0; i < 4; i++) k.models.sprout(v.x + d.x * (1.4 + i * 1.0), v.z + d.z * (1.4 + i * 1.0), 0.5 + 0.12 * i, 0.9 + 0.5 * i, false, 2.4, { delay: 0.05 * i, tilt: 0.5 }); fx.emit(40, fx.KIND.GOLD, { at: [v.x, v.y + 1, v.z], box: 0.4, v: [d.x * 4, 3, d.z * 4], speed: [1, 5], life: [0.8, 1.5], size: [0.04, 0.13], g: 4 });
} };
