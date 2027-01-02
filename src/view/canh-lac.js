// Lạc Long Quân ngoài trận. Ra sân: một con rồng sắt nung cuộn từ trời đêm xuống, chạm sân thì tan vào da thịt, người quỳ đó với thanh kiếm cắm trước mặt, hình xăm còn đỏ rực.
// Ăn mừng: cắm kiếm xuống sân, vết nứt chạy tới chân kẻ thua, rồng từ lòng đất ngoạm lấy hắn bay vút lên rồi nổ tung giữa trời; ông đứng dưới mưa tàn lửa, vác kiếm lên vai
import { PI, S, K, V, bump, clamp, lin, mix, out, reel, set, ss } from './phim.js';
import { FIRE, SMOKE } from './chung.js';
import { U } from './glsl.js';

const NONG = [3.0, 0.95, 0.16], KHUYU = { hy: -0.48, hz: 0.02, tp: 22, np: 30, tw: 0, hw: 0, gx: 0.02, gy: 0.12, gz: 0.46, az: 0, el: -88, ro: 0, ok: 1, os: 0.11, lx: 0.20, lz: 0.34, rx: -0.20, rz: -0.34, rp: 46 }, DAY = { hy: -0.03, hw: -12, tp: -2, tw: 8, np: -4, nw: 10, gx: -0.40, gy: -0.02, gz: 0.20, az: -36, el: -30, ro: 40, ok: 0, ox: 0.28, oy: 0.02, oz: 0.06, lx: 0.22, lz: 0.14, rx: -0.24, rz: -0.14 };
const VAC = { hy: -0.02, hw: -16, tp: -4, tw: 6, np: 0, nw: 14, gx: -0.30, gy: 0.34, gz: 0.20, az: -160, el: 28, ro: 30, ok: 0, ox: 0.30, oy: -0.02, oz: 0.02, lx: 0.24, lz: 0.10, rx: -0.24, rz: -0.14 };
const DAP = 1.34, DUNGLEN = 1.95, VAO = 3.2;
const tia = (fx, n, at, v, o = {}) => { fx.emit(n, fx.KIND.EMBER, { at, box: 0.3, v, speed: [1, 7], life: [0.5, 1.3], size: [0.05, 0.16], g: 2.4, ...o }); };
// Nổ lúc rồng chạm sân hay trồi lên
const no = (C, p, k) => { const { art, fx } = C, at = [p.x, 0.5, p.z]; art.blast(p, 2.2 * k, FIRE, { ringN: 12 }); art.scar('lac', p, 2.4 * k, 4, { hot: [2.6, 0.46, 0.05] }); art.slabs(p, 2.3 * k, { n: 9, life: 2.6, glow: 0.8 }); art.rubble(18, p, 1.3 * k, { glow: 0.9 }); art.loe(p.x, 1.1, p.z, 3 * k, NONG, 0.22); tia(fx, 60, at, [0, 6, 0], { up: true }); art.puff(5, SMOKE, { at: [p.x, 1, p.z], box: 1.1, v: [0, 1.4, 0], speed: [0.5, 2], life: [0.9, 1.7], size: [0.8, 1.6], grow: 1.3, hot: 1 }); };

export const buildVao = (o) => reel({ ...o, len: VAO }, (C) => {
  const { fx, art } = C, k = fx.kit('lac'), a = V(), b = V(), c = V(), p = V(); let D = 0;
  // u = 1 là lúc chạm sân: càng gần càng sà thấp và khép vòng
  const xoay = (u, q) => { const e = Math.max(0, 1 - u), R = 0.35 + 3.4 * Math.min(1, e * 1.25), w = C.face + 0.9 + u * 6.4; return q.set(S(w) * R, 0.55 + 10.5 * e ** 1.35, K(w) * R); };
  const rong = k.rongLac(k.geo, false, { w: 2.7, len: 13, phim: true, way: (s, _, q) => xoay(D - s * 0.78, q) });
  C.every(0.1, DAP, () => { xoay(D, p).add(C.A); tia(fx, 3, p.toArray(), [0, -1, 0], { speed: [0.5, 3] }); if (Math.random() < 0.5) art.puff(1, FIRE, { at: p.toArray(), box: 0.4, speed: [0.3, 1.4], life: [0.3, 0.6], size: [0.5, 1.1], grow: 1 }); });
  C.cue(DAP, () => { no(C, C.xyz(0), 1.15); k.vong(C.A.x, C.A.z, 7, false, 0.7); k.ep(C.A.x, 1, C.A.z, 6, false, 0.4); });
  C.every(DAP, 2.9, () => { if (Math.random() < 0.7) tia(fx, 1, C.arr((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 0.1), [0, 1.6, 0], { speed: [0, 0.8], g: -0.5, life: [0.8, 1.6] }); });
  return {
    props: [rong], tune: 'lac:vao', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, dap = Math.max(0, t - DAP), hien = t >= DAP - 0.02; C.foe.root.visible = false; C.land(0, 1, 0.01); C.dark(0.62 * (1 - 0.55 * ss(DAP, DAP + 0.4, t))); D = mix(0.10, 1, lin(0, DAP, t) ** 1.25) + dap * 1.5;
      rong.visible = t < DAP + 0.45; rong.position.copy(C.A); rong.set('uHot', 0.12 + 0.5 * ss(DAP - 0.3, DAP, t)); rong.set('uFade', 1 - ss(DAP + 0.02, DAP + 0.42, t));
      C.put(F, C.at(a, 0), 0); F.root.visible = hien; F.nhiet?.(1.15 - 0.55 * ss(DAP + 0.1, 2.9, t)); F.xam?.(1.3 - 0.75 * ss(DUNGLEN, 3, t)); C.play(F, {}, [[0, KHUYU], [DUNGLEN - 0.1, KHUYU], [DUNGLEN + 0.16, { ...KHUYU, np: -4, tp: 10 }], [2.55, DAY], [3, { ...DAY, np: 4 }]], t);
      const no1 = 0.42 * Math.exp(-dap * 7) * (dap > 0);
      if (t < DAP + 0.06) { const q = lin(0, DAP, t); xoay(D - 0.10, p); C.at(b, 5.0 - 0.7 * q, 2.1 - 0.9 * q, 0.55); c.copy(C.A).addScaledVector(p, 0.75).setY(Math.max(1.0, p.y * 0.86)); C.lens(cam, b, c, mix(60, 54, q), 0.06 * (1 - q), 0.05 + no1); }
      else { const q = out(lin(DAP + 0.06, 3.1, t), 2.2); C.lens(cam, C.at(b, mix(3.3, 2.55, q), mix(-1.5, -0.95, q), mix(0.5, 1.15, q)), C.at(c, 0, mix(0, 0.05, q), mix(0.85, 1.28, q)), mix(46, 38, q), -0.03 * (1 - q), no1); }
      post.uDrain.value = 0;
    },
    end() { C.hero.nhiet?.(0.35); C.hero.xam?.(0); },
  };
});

// ---------- Ăn mừng ----------
// CAM: kiếm cắm xuống. TROI: rồng trồi lên. NO: nổ giữa trời. LEN: hết
const CAM = 0.72, TROI = 1.10, NO = 2.78, LEN = 5.4, XA = 3.5;
export const buildMung = (o) => reel({ ...o, len: 99 }, (C) => {
  const { fx, art } = C, k = fx.kit('lac'), a = V(), b = V(), c = V(), p = V(), h = V(); let D = 0;
  // Đường bay: từ dưới sân vọt thẳng lên, rồi uốn ngược về phía sau lưng ông
  const bay = (u, q) => { const e = clamp(u, -0.6, 2); const lat = 0.95 * S(e * 7.5) * clamp(e * 2), x = XA - 1.0 * Math.max(0, e - 0.45) ** 2 * 11, y = -1.2 + 14.5 * e - 3.6 * Math.max(0, e - 0.45) ** 2; return C.at(q, x, lat, y); };
  const rong = k.rongLac(k.geo, false, { w: 3.6, len: 12, phim: true, way: (s, _, q) => bay(D - s * 0.80, q) }), nut = k.san(2, 0.8, false, XA / 2), soi = k.soi(false, 0.10);
  C.cue(CAM, () => { const g = C.xyz(0.72); art.loe(g.x, 0.25, g.z, 1.3, NONG, 0.16); tia(fx, 30, [g.x, 0.2, g.z], [0, 3, 0]); art.slabs(g, 1, { n: 5, life: 2.4, glow: 0.8 }); });
  C.every(CAM, TROI, () => { const q = C.arr(mix(0.8, XA, lin(CAM, TROI - 0.06, C.now)), 0, 0.1); tia(fx, 4, q, [0, 4, 0], { speed: [0.5, 3] }); });
  C.cue(TROI, () => { no(C, C.xyz(XA), 1.25); k.ep(...C.arr(XA, 0, 0.8), 5, false, 0.4); k.vong(C.xyz(XA).x, C.xyz(XA).z, 6, false, 0.6); for (let i = 0; i < 5; i++) { const w = i * 1.257; k.phut(false, C.xyz(XA).x + S(w), C.xyz(XA).z + K(w), S(w), K(w), 3, 2.2, 0.7); } });
  C.every(TROI, NO, () => { tia(fx, 4, p.toArray(), [0, 2, 0], { speed: [0.5, 4] }); if (Math.random() < 0.6) art.puff(1, FIRE, { at: p.toArray(), box: 0.5, speed: [0.3, 1.6], life: [0.3, 0.7], size: [0.6, 1.4], grow: 1 }); });
  C.cue(NO, () => { const q = p.toArray(); art.loe(...q, 7, NONG, 0.34); k.tia(110, q, [0, 0, 0], 4.2); for (let i = 0; i < 9; i++) k.chem(false, p, i * 0.698 + 0.3, { r: 4.6 + (i % 3) * 1.3, tilt: S(i * 2.4) * 1.5, flip: i % 2 ? 1 : -1, life: 0.75, sweep: 0.22, delay: 0.015 * i, echo: false, y: 0, grow: 0.7, rong: 1 }); for (let i = 0; i < 16; i++) { const w = i * 0.3927; art.puff(1, FIRE, { at: q, box: 0.6, v: C.dir(K(w) * 11, S(w) * 11, S(i * 2.4) * 8), speed: [0.5, 5], life: [0.6, 1.4], size: [2.2, 4.2], grow: 1.4, drag: 2 }); } tia(fx, 120, q, [0, 1, 0], { box: 1, speed: [3, 13], life: [1.4, 2.8], size: [0.06, 0.20], g: 3.4 }); });
  C.every(NO + 0.3, LEN, () => { tia(fx, 2, C.arr((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, 5 + Math.random() * 2), [0, -1.6, 0], { speed: [0, 0.8], life: [1.6, 2.6], size: [0.04, 0.12], g: 0.6 }); });
  return {
    props: [rong, nut, soi], tune: 'lac:mung', start() { C.E.copy(C.A); },
    update(t, cam, post) {
      const F = C.hero, L = C.foe, e = Math.max(0, t - NO); C.land(0, t, 0.5); C.dark(0.55 * ss(0.1, 0.7, t) - 0.22 * bump(NO, NO + 0.5, t)); post.uBars.value = ss(0, 0.2, t) * (1 - ss(LEN - 0.4, LEN, t));
      const GIO = { ...KHUYU, hy: -0.02, hz: 0, tp: -10, np: 6, gy: 0.74, gz: 0.34, el: -76, lz: 0.24, rz: -0.30, rp: 20 }, GHIM = { ...KHUYU, hy: -0.34, tp: 26, np: 14, gy: 0.04, gz: 0.52 }, NHIN = { ...KHUYU, hy: -0.10, tp: 2, np: -30, gy: 0.16, gz: 0.44, lz: 0.22, rz: -0.28, rp: 20 };
      C.put(F, C.at(a, 0), 0); F.nhiet?.(0.6 + 0.6 * ss(0.2, CAM, t) - 0.7 * ss(NO + 0.4, 4.6, t)); F.xam?.(1.25 * ss(0.15, CAM, t) * (1 - 0.85 * ss(CAM, TROI + 0.3, t)) + 0.3 * ss(4, 5, t)); // rồng rời khỏi da thịt thì hình xăm tắt
      C.play(F, {}, [[0, DAY], [0.40, GIO], [CAM - 0.10, { ...GIO, gy: 0.80, tp: -14 }], [CAM, GHIM], [TROI + 0.2, GHIM], [TROI + 0.7, NHIN], [NO + 0.15, { ...NHIN, np: -36 }], [NO + 0.55, { ...DAY, np: 2, tp: 2 }], [3.75, DAY], [4.3, VAC], [5, { ...VAC, nw: -8, np: 2 }]], t);
      nut.visible = t > CAM && t < 4.4; C.at(nut.position, 0.72 + XA / 2 - 0.36, 0, 0.065); nut.rotation.y = C.face; set(nut, 'uQ', lin(CAM, TROI - 0.04, t) * 1.05); set(nut, 'uFade', 1 - ss(2.6, 4.2, t)); soi.visible = false;
      // Rồng ngoạm ngang người, kéo thẳng lên trời
      D = t < TROI ? 0 : 0.02 + 0.98 * (0.55 * lin(TROI, NO, t) + 0.45 * out(lin(TROI, NO, t), 2.2)) + e * 0.25; rong.visible = t >= TROI && t < NO + 0.16; rong.set('uHot', 0.18 + 0.8 * ss(NO - 0.35, NO, t)); rong.set('uFade', 1 - ss(NO, NO + 0.15, t)); bay(D, p); bay(D + 0.03, h).sub(p).normalize();
      const ngoam = t >= TROI + 0.03; if (t < NO + 0.02) { if (!ngoam) { C.put(L, C.at(a, XA, 0.03 * S(t * 40) * ss(CAM, TROI, t), 0), PI, 0.03 * S(t * 3)); C.play(L, { limp: 0 }, [[0, { bare: 1, hy: -0.16, tp: 24, np: 20, ox: 0.24, oy: -0.18, oz: 0.16, gx: -0.26, gy: -0.16, gz: 0.16, az: 0, el: -70, ok: 0, lx: 0.20, lz: 0.16, rx: -0.20, rz: -0.20 }], [CAM, { bare: 1, hy: -0.12, tp: 10, np: 6, ox: 0.30, oy: 0.0, oz: 0.24, gx: -0.30, gy: -0.02, gz: 0.24, el: -40, lx: 0.22, lz: 0.10, rx: -0.22, rz: -0.26 }], [TROI - 0.1, { bare: 1, hy: -0.18, tp: 20, np: 40, ox: 0.44, oy: 0.06, oz: 0.10, gx: -0.44, gy: 0.06, gz: 0.10, el: -30, lx: 0.26, lz: 0.06, rx: -0.26, rz: -0.06 }]], t); } else { const v = S(t * 19); a.copy(p).addScaledVector(h, 0.20); a.addScaledVector(C.r, 0.98); C.put(L, a, PI / 2, PI / 2, 0); L.root.position.copy(a); C.play(L, { limp: 0 }, [[0, { bare: 1, fly: 1, hy: 0, tp: -24, np: -30, ok: 0, ox: 0.44, oy: 0.34 + 0.2 * v, oz: 0.24, gx: -0.42, gy: 0.34 - 0.2 * v, gz: 0.22, el: 10, lx: 0.16, lz: 0.20 * v, rx: -0.16, rz: -0.20 * v, lp: 40, rp: 40 }]], t); } } else L.root.visible = false;
      post.uFlash.value = 0; if (e > 0 && e < 0.1) C.flash(post, 0.35 * (1 - e / 0.1)); C.ring(C.xyz(XA).x, C.xyz(XA).z, t - TROI, 26, 3);
      const giat = (m, s, w = 8) => (t > m ? s * Math.exp(-(t - m) * w) : 0);
      if (t < CAM + 0.10) { const q = lin(0, CAM, t); C.lens(cam, C.at(b, mix(1.7, 1.45, q), mix(-2.9, -2.5, q), mix(1.0, 0.62, q)), C.at(c, mix(0.5, 0.45, q), 0, mix(1.2, 0.85, q)), mix(46, 44, q), 0.03, giat(CAM, 0.25)); }
      else if (t < TROI + 0.02) { const q = lin(CAM + 0.10, TROI, t); C.lens(cam, C.at(b, mix(-1.3, -0.7, q), mix(1.25, 1.15, q), 0.9), C.at(c, XA, 0, 0.75), 46, -0.04, 0.12); }
      else if (t < NO + 0.42) { const q = lin(TROI, NO, t); C.at(b, -1.7, 3.0, 0.55); c.copy(p).lerp(C.at(a, XA * 0.6, 0, 1.2), 0.22 + 0.3 * (1 - ss(0, 0.3, q))); C.lens(cam, b, c, mix(58, 62, q), 0.05 * q, 0.06 + giat(TROI, 0.4) + giat(NO, 0.5)); }
      else { const q = out(lin(NO + 0.42, 5, t), 2), g = 0.03 * Math.max(0, t - LEN) ** 0.8; C.lens(cam, C.at(b, mix(3.2, 2.5, q) + g, mix(1.3, 0.75, q), mix(0.55, 0.95, q)), C.at(c, 0, mix(0, -0.10, q), mix(1.15, 1.30, q)), mix(44, 40, q), 0.02, giat(NO, 0.2, 5)); }
    },
    end() { C.hero.nhiet?.(0.35); C.hero.xam?.(0); C.foe.root.rotation.set(0, 0, 0); },
  };
});

export const SCORE = {
  'lac:vao': [[[0, 'lac_gam', 0.5, 0.3], [0.1, 'lac_hut', 0.6], [DAP, 'lac_no', 0.55], [DAP + 0.02, 'trong', 1, 0, 0.7], [DUNGLEN, 'lac_nung', 0.7], [2.5, 'swing_lac', 0.8]], null, VAO],
  'lac:mung': [[[0, 'muffle', 0.4], [0.2, 'lac_nung', 0.6], [CAM, 'chop', 0.9], [CAM + 0.01, 'trong', 0.9, 0, 0.8], [TROI - 0.02, 'lac_gam', 0.9], [TROI, 'lac_no', 0.5], [NO - 0.3, 'lac_hut', 0.7], [NO, 'lac_no', 0.9], [4.2, 'swing_lac', 0.5], [4.45, 'trong', 0.8, 0, 0.7]], [NO, NO + 0.3], LEN],
};
export default { vao: VAO, mung: LEN, cau: 'Con Rồng cháu Tiên, nhớ lấy', phim: { 'lac:vao': buildVao, 'lac:mung': buildMung }, ha(fx, v, d) {
  const k = fx.kit('lac'), A = fx.art(); if (!k) return; const h = [v.x, v.y + 1.1, v.z]; k.cuon(false, () => v, { h: 3.2, r: 1.0, w: 1.1, len: 5, life: 1.0 }); A.loe(...h, 1.8, NONG, 0.2); tia(fx, 40, h, [d.x * 5, 3, d.z * 5]); k.tia(20, h, [d.x * 8, 2, d.z * 8], 1.2);
} };
