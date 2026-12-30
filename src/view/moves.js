import * as THREE from 'three';

// Một dáng là một bộ số trong khung thân (+z trước mặt, +x bên trái, góc tính bằng độ). Chỉ đặt hông, vũ khí và bàn chân; vai, khuỷu, gối do solve() tự tính.
// h*: hông (x y z dời chỗ; p w r cúi, xoay, nghiêng) · t*: thân trên · n*: đầu · g*: tay phải so với hông · az el: hướng lưỡi (-90 là bên phải, 180 là sau lưng; el quá 90 là vắt ra sau đầu)
// ro: mép lưỡi quay về đâu (0 trái, 90 xuống, 180 phải) · ok: tay trái nắm cán, cách tay phải os mét về phía chuôi · o*: tay trái khi buông · l* r*: bàn chân (y cách đất, p kiễng gót) · fly: chân rời đất · turn flip: xoay cả người
const ZERO = { hx: 0, hy: 0, hz: 0, hp: 0, hw: 0, hr: 0, tp: 0, tw: 0, tr: 0, np: 0, nw: 0, gx: -0.3, gy: 0.1, gz: 0.1, az: 0, el: 0, ro: 0, os: 0.3, ok: 0, ox: 0.28, oy: 0, oz: 0.12, lx: 0.12, ly: 0, lz: 0, lp: 0, rx: -0.12, ry: 0, rz: 0, rp: 0, fly: 0, turn: 0, flip: 0 };
const KEYS = Object.keys(ZERO), LEGS = new Set(['hx', 'hy', 'hz', 'hr', 'lx', 'ly', 'lz', 'lp', 'rx', 'ry', 'rz', 'rp', 'fly']), WRAP = ['az', 'turn', 'flip'];
const RAD = Math.PI / 180, TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, out = (x, n = 3) => 1 - (1 - clamp(x)) ** n;
const blend = (a, b, k, legs = k) => { const r = {}; for (const q of KEYS) r[q] = lerp(a[q], b[q] ?? a[q], LEGS.has(q) ? legs : k); return r; };

// ---------- Dáng thủ, dáng chống vũ khí ở menu, cách mang vũ khí khi chạy ----------
// Nhìn bóng thôi cũng phải nhận ra ai: Thủy Tinh hạ đao như mũi thuyền rẽ nước, Họa Sư giấu bút dọc sau lưng, Hố Đen kéo lê kiếm và xoè tay không, Thánh Gióng nâng giáo ngang tầm mắt, Sơn Tinh vác rìu trên vai, Thiên Lôi giơ búa quá đầu, tay không chỉ mặt địch, Cao Lỗ tì nỏ vào vai ngắm thẳng
const STAND = {
  thuy: { hy: -0.1, hw: -30, tp: 9, tw: -14, gx: -0.34, gy: 0.62, gz: -0.12, az: 12, el: -27, ro: 90, os: -0.5, ok: 1, lx: 0.18, lz: 0.32, rx: -0.22, rz: -0.32 },
  hoa: { hy: 0, hw: -14, tp: -2, tw: -10, gx: -0.36, gy: 0.0, gz: -0.18, az: 172, el: 72, ro: 0, ok: 0, ox: 0.1, oy: 0.46, oz: 0.46, lx: 0.07, lz: 0.16, rx: -0.1, rz: -0.08 },
  ho: { hy: -0.16, hw: -34, tp: 14, tw: -14, gx: -0.46, gy: 0.06, gz: -0.16, az: -144, el: -21, ro: 0, ok: 0, ox: 0.2, oy: 0.44, oz: 0.52, lx: 0.24, lz: 0.4, rx: -0.28, rz: -0.36 },
  giong: { hy: -0.14, hw: -40, tp: 4, tw: -16, gx: -0.34, gy: 0.74, gz: -0.12, az: 10, el: -5, ro: 90, os: -0.5, ok: 1, lx: 0.2, lz: 0.42, rx: -0.26, rz: -0.36 },
  son: { hy: -0.05, hw: -12, tp: -4, tw: -6, gx: -0.3, gy: 0.34, gz: 0.22, az: -16, el: 142, ro: 90, ok: 0, ox: 0.3, oy: 0.02, oz: 0.06, lx: 0.28, lz: 0.14, rx: -0.28, rz: -0.14 },
  loi: { hy: -0.2, hw: -32, tp: 6, tw: -22, tr: 6, gx: -0.5, gy: 0.86, gz: -0.14, az: 176, el: 34, ro: 90, ok: 0, ox: 0.14, oy: 0.5, oz: 0.56, lx: 0.26, lz: 0.4, rx: -0.3, rz: -0.32 },
  cao: { hy: -0.13, hw: -46, tp: 5, tw: -6, tr: 0, gx: -0.2, gy: 0.4, gz: 0.2, az: 4, el: -3, ro: 90, os: -0.44, ok: 1, lx: 0.16, lz: 0.4, rx: -0.2, rz: -0.34 },
};
const REST = {
  thuy: { gx: -0.3, gy: 0.1, gz: -0.2, az: 70, el: -30, ro: 0, ok: 0, ox: 0.28, oy: 0.02, oz: 0.04, hw: -8, tw: 0, tp: 0, lx: 0.14, lz: 0.1, rx: -0.16, rz: -0.08, hy: -0.01 },
  hoa: { gx: -0.28, gy: 0.2, gz: 0.3, az: 90, el: 6, ro: 0, ok: 1, os: -0.5, hw: 0, tw: 0, lz: 0.06, rz: -0.04 },
  ho: { gx: -0.05, gy: 0.36, gz: 0.4, az: 0, el: -46, ro: 0, ok: 1, os: 0.2, tp: 6, hw: 0, tw: 0, lx: 0.24, lz: 0.02, rx: -0.24, rz: 0, hy: -0.02 },
  giong: { gx: -0.44, gy: 0.2, gz: 0.16, az: 0, el: 87, ro: 90, ok: 0, ox: 0.3, oy: 0.04, oz: 0.12, tp: 2, hw: 8, tw: 0, lx: 0.22, lz: 0.08, rx: -0.22, rz: -0.06, hy: -0.02 },
  son: { tp: -5, hw: -4, tw: 0, lx: 0.24, lz: 0.08, rx: -0.24, rz: -0.06, hy: -0.02 },
  loi: { gx: -0.46, gy: 0.06, gz: 0.14, az: -38, el: -34, ro: 180, ok: 0, ox: 0.34, oy: 0.1, oz: 0.02, tp: -6, tr: 0, hw: 6, tw: -4, np: 4, lx: 0.26, lz: 0.08, rx: -0.26, rz: -0.08, hy: -0.03 },
  cao: { gx: -0.36, gy: 0.16, gz: 0.2, az: -14, el: 80, ro: 60, ok: 0, ox: 0.3, oy: 0.06, oz: -0.06, tp: -2, hw: 10, tw: -4, lx: 0.2, lz: 0.1, rx: -0.2, rz: -0.06, hy: -0.02 },
};
const CARRY = { // chạy: chĩa đao rẽ nước, bút giắt sau lưng, lê kiếm bên hông, giáo trên đầu, rìu trên vai
  thuy: { gx: -0.38, gy: 0.12, gz: 0.02, az: 8, el: -13, ro: 90, ok: 0 },
  hoa: { gx: -0.34, gy: 0.06, gz: -0.2, az: 172, el: 50, ro: 0, ok: 0 },
  ho: { gx: -0.42, gy: 0.02, gz: -0.18, az: -150, el: -15, ro: 0, ok: 0 },
  giong: { gx: -0.38, gy: 0.78, gz: 0, az: 4, el: 3, ro: 90, ok: 0 },
  son: { gx: -0.3, gy: 0.36, gz: 0.24, az: -14, el: 146, ro: 90, ok: 0 },
  loi: { gx: -0.3, gy: 0.2, gz: 0.3, az: 58, el: 30, ro: 0, ok: 1, os: 0.36 }, // hai tay ôm búa chéo trước ngực
  cao: { gx: -0.36, gy: 0.14, gz: 0.1, az: 12, el: 12, ro: 30, ok: 0 }, // xách nỏ bên hông, cánh nỏ dựng đứng cho khỏi vướng chân
};

// ---------- Chạy ----------
// Một chu kỳ là hai bước chân; quãng đường mỗi chu kỳ khớp với đoạn bàn chân bám đất nên không trượt
const planted = (r) => lerp(0.55, 0.26, r), reach = (r) => lerp(0.5, 1, r);
export const stride = (r) => (0.88 * reach(r)) / planted(r);
const curve = (K, x) => { const i = Math.min(K.length - 2, Math.floor(x * (K.length - 1))), t = x * (K.length - 1) - i, b = K[i], c = K[i + 1], a = K[i - 1] ?? b, d = K[i + 2] ?? c; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
function foot(ph, r) {
  ph -= Math.floor(ph); const s = planted(r), A = reach(r), up = lerp(0.35, 1, r);
  if (ph < s) { const u = ph / s, h = ss(0.45, 1, u); return [lerp(0.34, -0.54, u) * A, 0.15 * h * up, 50 * h * up - 14 * (1 - ss(0, 0.3, u))]; }
  const v = (ph - s) / (1 - s); return [curve([-0.54, -0.5, -0.02, 0.46, 0.34], v) * A, Math.max(0, curve([0.15, 0.47, 0.42, 0.2, 0], v)) * up, curve([50, 78, 35, -8, -14], v) * up];
}
function gait(P, id, p) {
  const r = p.run, ph = (p.walk ?? 0) / TAU, [dx, dz] = p.dir ?? [0, 1], c = Math.cos(ph * TAU), beat = Math.cos((ph - planted(r) / 2) * 2 * TAU), k = clamp(r * 2.4), [lz, ly, lp] = foot(ph, r), [rz, ry, rp] = foot(ph + 0.5, r), heavy = { ho: 1.35, giong: 1.25, son: 1.4, loi: 1.5 }[id] ?? 1;
  const R = {
    ...P, ...CARRY[id], hx: 0, hy: -0.07 * r * heavy - 0.042 * r * heavy * beat, hz: 0, hp: 0, hw: -9 * c * r * dz, hr: 2.5 * r * Math.sin(ph * TAU), tp: (dz > 0 ? 17 : 4) * r * dz + 3, tw: 17 * c * r * dz, tr: -9 * dx * r,
    lx: 0.075 + dx * lz, ly, lz: dz * lz, lp: lp * Math.abs(dz), rx: -0.075 + dx * rz, ry, rz: dz * rz, rp: rp * Math.abs(dz), ox: 0.3 - 0.07 * -c * r, oy: 0.17 - 0.11 * c * r, oz: 0.12 - 0.3 * c * r,
  };
  R.gy += 0.018 * beat * r; R.gz += 0.05 * c * r; R.el += 3 * beat * r; return blend(P, R, k);
}

// ---------- Nhảy, lướt, trúng đòn ----------
const RISE = { hy: 0.03, hw: -6, tp: 5, tw: -10, lx: 0.11, ly: 0.44, lz: 0.28, lp: 12, rx: -0.11, ry: 0.06, rz: -0.36, rp: 62, fly: 1, ok: 0, ox: 0.33, oy: 0.72, oz: 0.3 };
const FALL = { hy: 0, hw: 4, tp: 13, tw: 8, lx: 0.2, ly: 0.2, lz: 0.26, lp: 14, rx: -0.2, ry: 0.38, rz: -0.2, rp: 48, fly: 1, ok: 0, ox: 0.6, oy: 0.62, oz: 0.02 };
const AIRED = { thuy: [{ az: 14, el: -20, gx: -0.4, gy: 0.3, gz: 0 }, { az: 6, el: -44, gx: -0.4, gy: 0.66, gz: 0.08 }], hoa: [{ az: 172, el: 36, gx: -0.38, gy: 0.08, gz: -0.16 }, { az: 160, el: 66, gx: -0.46, gy: 0.36, gz: -0.06 }], ho: [{ az: -152, el: -34, gx: -0.42, gy: 0.04, gz: -0.12 }, { az: -112, el: 18, gx: -0.52, gy: 0.44, gz: 0 }], giong: [{ az: 6, el: 6, gx: -0.4, gy: 0.8, gz: 0 }, { az: 0, el: -28, gx: -0.36, gy: 0.84, gz: 0.1 }], son: [{ az: -14, el: 152, gx: -0.3, gy: 0.38, gz: 0.2 }, { az: -20, el: 112, gx: -0.32, gy: 0.6, gz: 0.16 }], loi: [{ az: -150, el: -26, gx: -0.46, gy: 0.16, gz: -0.12 }, { az: 172, el: 46, gx: -0.36, gy: 0.94, gz: 0 }], cao: [{ az: 4, el: -14, gx: -0.24, gy: 0.5, gz: 0.22, ok: 1, os: -0.44 }, { az: 2, el: -30, gx: -0.22, gy: 0.52, gz: 0.24, ok: 1, os: -0.44 }] };
const TUCK = { hy: 0.02, tp: 42, tw: 0, hw: 0, lx: 0.13, ly: 0.62, lz: 0.26, lp: 40, rx: -0.13, ry: 0.58, rz: 0.2, rp: 40, fly: 1, ok: 0, ox: 0.24, oy: 0.12, oz: 0.42 };
const DASH = {
  f: { hy: -0.3, hz: 0.06, hp: 8, hw: -14, tp: 40, tw: -10, lx: 0.1, lz: 0.6, rx: -0.12, ry: 0.24, rz: -0.8, rp: 66, ok: 0, ox: 0.36, oy: 0.3, oz: -0.4, gx: -0.38, gy: 0.16, gz: -0.3 },
  b: { hy: -0.18, hz: -0.06, hp: -8, hw: -22, tp: 20, tw: -10, lx: 0.16, ly: 0.06, lz: 0.62, lp: -24, rx: -0.18, ry: 0.1, rz: 0.06, rp: 30, ok: 0, ox: 0.4, oy: 0.5, oz: 0.3 },
  l: { hy: -0.3, hx: 0.06, hr: -10, hw: -8, tp: 16, tr: -22, lx: 0.6, lz: 0.08, rx: -0.6, ry: 0.06, rz: -0.06, rp: 20, ok: 0, ox: 0.5, oy: 0.2, oz: 0.24, gx: -0.24, gy: 0.06 },
  r: { hy: -0.3, hx: -0.06, hr: 10, hw: 8, tp: 16, tr: 22, lx: 0.6, ly: 0.06, lz: -0.06, lp: 20, rx: -0.6, rz: 0.08, ok: 0, ox: 0.5, oy: 0.62, oz: 0.1 },
};
const LIMP = { hy: 0, hp: -8, hw: 0, tp: -28, tw: 8, tr: 8, np: -22, lx: 0.17, ly: 0.34, lz: 0.44, lp: 25, rx: -0.13, ry: 0.16, rz: 0.24, rp: 40, fly: 1, gx: -0.44, gy: 0.62, gz: 0.3, az: -110, el: -30, ok: 0, ox: 0.48, oy: 0.66, oz: 0.34 };
const HURT = { hz: -0.1, hy: -0.1, hp: -6, tp: -24, tw: 14, np: -14, lx: 0.2, lz: 0.34, rx: -0.24, rz: -0.36, gx: -0.5, gy: 0.2, gz: 0.1, az: -100, el: -18, ok: 0, ox: 0.52, oy: 0.36, oz: 0.24 };
const RAISE = { hw: -4, tp: -10, tw: 0, np: -14, gx: -0.22, gy: 1.08, gz: 0.1, az: -20, el: 84, ok: 0, ox: 0.44, oy: 0.1, oz: 0.12 };

// ---------- Đòn đánh ----------
// w: dáng lấy đà. k: các mốc [phần thời gian vung, dáng]. rec: từ đây thu dần về dáng thủ. live(P, h): chuyển động lúc đang gồng, h là số giây đã gồng
const STEP = { lx: 0.16, lz: 0.5, rx: -0.22, rz: -0.44, rp: 22 }, BACK = { lx: 0.16, lz: 0.26, rx: -0.24, rz: -0.36 }, AIM = { hy: -0.16, hw: -48, tp: 6, tw: -8, gx: -0.18, gy: 0.44, gz: 0.2, az: 0, el: 0, ro: 90, ok: 1, os: -0.44, lx: 0.16, lz: 0.42, rx: -0.2, rz: -0.36 };
const R0 = { ...BACK, hy: -0.12, hz: -0.05, hw: -44, tp: 2, tw: -36, tr: 4, gx: -0.42, gy: 0.52, gz: -0.12, az: -138, el: 40, ro: 20, ok: 1 }, R1 = { hw: 0, tp: 14, tw: 0, gx: -0.14, gy: 0.36, gz: 0.46, az: -12, el: 8, ro: 20 };
const R2 = { ...STEP, hy: -0.2, hz: 0.1, hw: 26, tp: 20, tw: 36, tr: -4, gx: 0.2, gy: 0.08, gz: 0.32, az: 96, el: -18, ro: 20 }, R3 = { ...R2, tw: 42, gx: 0.24, gz: 0.24, az: 116, el: -24 };
const L0 = { ...BACK, lz: 0.42, hy: -0.18, hz: 0.04, hw: 30, tp: 16, tw: 40, gx: 0.24, gy: 0.06, gz: 0.24, az: 122, el: -24, ro: 200, ok: 1 }, L1 = { hw: 0, tw: 0, tp: 6, gx: -0.04, gy: 0.28, gz: 0.5, az: 12, el: 8, ro: 200 };
const L2 = { ...STEP, hy: -0.14, hz: 0.1, hw: -34, tp: -2, tw: -40, gx: -0.46, gy: 0.5, gz: 0.1, az: -104, el: 34, ro: 200 }, L3 = { ...L2, tw: -46, gx: -0.48, gz: 0, az: -126, el: 42 };
const C0 = { ...BACK, hy: 0, hz: -0.06, hp: -6, hw: -10, tp: -16, tw: -8, np: 6, gx: -0.06, gy: 0.9, gz: 0.02, az: 0, el: 142, ro: 90, ok: 1 }, C1 = { hp: 0, tp: 8, tw: 0, gx: -0.05, gy: 0.74, gz: 0.42, el: 58 };
const C2 = { ...STEP, lz: 0.58, hy: -0.27, hz: 0.12, hp: 8, hw: 2, tp: 34, tw: 6, gx: -0.04, gy: 0.12, gz: 0.46, az: 0, el: -24, ro: 90 }, C3 = { ...C2, hy: -0.29, tp: 37, el: -28 };
const ASTRIDE = { hy: 0, hz: 0, hw: 0, tw: 0, lx: 0.4, ly: 0.32, lz: 0.2, lp: -8, rx: -0.4, ry: 0.32, rz: 0.2, rp: -8, fly: 1, ok: 0, ox: 0.1, oy: 0.12, oz: 0.5 }; // ngồi trên lưng ngựa, tay trái giữ cương
const SADDLE = { ...ASTRIDE, tp: 2, gx: -0.5, gy: 0.4, gz: 0.1, az: -96, el: 60, ro: 45 }; // bó tre giương chếch sang phải như cầm cờ
const lone = (a, o) => a.map(([t, p]) => [t, { ...p, ...o }]);

const CLIPS = {
  cutR: { w: R0, k: [[0.1, R1], [0.24, R2], [0.56, R3]], rec: 0.58 },
  cutL: { w: L0, k: [[0.1, L1], [0.24, L2], [0.56, L3]], rec: 0.58 },
  cutV: { w: C0, k: [[0.1, C1], [0.22, C2], [0.6, C3]], rec: 0.62 },
  spin: { w: { ...R0, hy: -0.2, gx: -0.44, gy: 0.24, gz: 0.02, az: -100, el: 2, ro: 0 }, k: [[0.18, { hy: -0.22, hw: 0, tp: 10, tw: 0, turn: 170, gx: -0.4, gy: 0.22, gz: 0.2, az: -70, el: 0, ro: 0, rz: -0.4 }], [0.38, { ...STEP, hy: -0.24, hw: 18, tp: 16, tw: 24, turn: 360, gx: 0.02, gy: 0.2, gz: 0.44, az: 40, el: -4, ro: 0 }], [0.6, { ...STEP, hy: -0.24, hw: 24, tp: 16, tw: 34, turn: 360, gx: 0.14, gy: 0.18, gz: 0.38, az: 74, el: -8, ro: 0 }]], rec: 0.62 },

  // Thủy Tinh: hai tay múa đao, đòn nào cũng cuộn cả người
  stir: { w: { hy: -0.1, hw: 0, tp: -4, tw: 0, np: 8, gx: -0.12, gy: 0.94, gz: 0.14, az: -90, el: 6, ro: 0, ok: 0, ox: 0.3, oy: 0.46, oz: 0.46, lx: 0.24, lz: 0.16, rx: -0.24, rz: -0.18 }, live: (P, h) => { P.az += h * 900; }, // xoay đao trên đầu
    k: [[0.16, { ...STEP, hy: -0.2, hw: -8, tp: 18, tw: -14, gx: -0.2, gy: 0.5, gz: 0.4, az: -10, el: 30, ok: 0, ox: 0.2, oy: 0.3, oz: 0.5 }], [0.28, { ...STEP, hy: -0.26, hz: 0.12, hw: -20, tp: 24, tw: -18, gx: -0.12, gy: 0.4, gz: 0.52, az: 0, el: -14, ok: 0, ox: 0.44, oy: 0.4, oz: -0.2 }], [0.6, { ...STEP, hy: -0.27, hz: 0.12, hw: -20, tp: 25, tw: -20, gx: -0.12, gy: 0.38, gz: 0.52, az: 0, el: -16, ok: 0, ox: 0.46, oy: 0.4, oz: -0.24 }]], rec: 0.6 },
  surf: { w: { hy: -0.16, hw: -30, tw: -20, tp: 14, gx: -0.42, gy: 0.2, gz: -0.16, az: -150, el: -10, ok: 1 }, // đứng ngang trên ngọn sóng, kéo đao rồi hất ngược lên
    k: [[0.1, { hy: -0.3, hp: 6, hw: -52, tp: 22, tw: -26, gx: -0.44, gy: 0.16, gz: -0.18, az: -158, el: -12, ro: 160, ok: 0, ox: 0.42, oy: 0.4, oz: 0.42, lx: 0.12, lz: 0.5, rx: -0.14, rz: -0.44 }], [0.5, { hy: -0.34, hp: 6, hw: -52, tp: 26, tw: -28, gx: -0.44, gy: 0.14, gz: -0.18, az: -162, el: -14, ro: 160, ok: 0, ox: 0.46, oy: 0.44, oz: 0.4, lx: 0.12, lz: 0.52, rx: -0.14, rz: -0.46 }], [0.66, { ...STEP, hy: -0.16, hw: 10, tp: 0, tw: 20, gx: -0.06, gy: 0.56, gz: 0.44, az: 20, el: 40, ro: 160, ok: 1 }], [0.8, { ...STEP, hy: -0.12, hw: 20, tp: -4, tw: 30, gx: 0.06, gy: 0.66, gz: 0.36, az: 44, el: 66, ro: 160, ok: 1 }]], rec: 0.8 },
  plunge: { w: { ...BACK, hy: 0.04, hz: -0.02, tp: -14, tw: 0, hw: 0, np: 10, gx: -0.1, gy: 0.98, gz: 0.2, az: 0, el: -78, ro: 0, os: 0.3, ok: 1, lx: 0.2, rx: -0.2, lp: 25, rp: 25 }, // quay mũi đao xuống, dồn cả người cắm vào mặt trống
    k: [[0.1, { hy: -0.12, tp: 16, gx: -0.08, gy: 0.6, gz: 0.4, az: 0, el: -76 }], [0.18, { hy: -0.42, hz: 0.1, hp: 8, hw: 0, tp: 34, tw: 0, gx: -0.06, gy: 0.36, gz: 0.44, az: 0, el: -72, lx: 0.24, lz: 0.44, rx: -0.2, ry: 0.06, rz: -0.38, rp: 55 }], [0.62, { hy: -0.45, hz: 0.1, hp: 8, hw: 0, tp: 38, tw: 0, gx: -0.06, gy: 0.34, gz: 0.44, az: 0, el: -72, lx: 0.24, lz: 0.44, rx: -0.2, ry: 0.06, rz: -0.38, rp: 55 }]], rec: 0.66 },
  heave: { w: { ...BACK, hy: -0.3, hz: -0.08, hw: -48, tp: 24, tw: -40, gx: -0.4, gy: 0.06, gz: -0.22, az: -160, el: -16, ro: 160, ok: 1, os: 0.3 }, // múc nước từ dưới đất hất thẳng lên trời
    k: [[0.1, { hy: -0.24, hw: -10, tp: 18, tw: -8, gx: -0.2, gy: 0.14, gz: 0.38, az: -36, el: -20, ro: 200 }], [0.22, { ...STEP, hy: -0.04, hz: 0.1, hw: 14, tp: -10, tw: 14, gx: -0.02, gy: 0.82, gz: 0.4, az: 6, el: 62, ro: 260, rp: 40 }], [0.62, { ...STEP, hy: 0, hz: 0.1, hw: 16, tp: -14, tw: 16, gx: 0, gy: 0.92, gz: 0.3, az: 6, el: 82, ro: 260, rp: 40 }]], rec: 0.66 },

  // Họa Sư: một tay phóng bút hết sải, tay kia vung ra sau giữ thăng bằng
  inkR: { w: { ...R0, ok: 0, hy: -0.14, gx: -0.44, gy: 0.5, gz: -0.2, az: -150, el: 26, ro: 0, ox: 0.2, oy: 0.4, oz: 0.42 }, k: lone([[0.12, { ...R1, gx: -0.16, gy: 0.36, gz: 0.5, az: -10, el: 4 }], [0.28, { ...R2, lz: 0.6, rz: -0.5, hy: -0.28, gx: 0.26, gy: 0.2, gz: 0.4, az: 88, el: -10 }], [0.62, { ...R3, lz: 0.6, rz: -0.5, hy: -0.3, gx: 0.3, gy: 0.2, gz: 0.34, az: 104, el: -13 }]], { ok: 0, ox: 0.5, oy: 0.56, oz: -0.24 }), rec: 0.64 },
  inkL: { w: { ...L0, ok: 0, gx: 0.26, gy: 0.2, gz: 0.32, az: 116, el: -14, ox: 0.42, oy: 0.5, oz: -0.2 }, k: lone([[0.12, { ...L1, gy: 0.34, el: 4 }], [0.28, { ...L2, lz: 0.56, hy: -0.22, gx: -0.5, gy: 0.52, gz: 0.16, az: -92, el: 14 }], [0.62, { ...L3, lz: 0.56, hy: -0.23, gx: -0.52, gy: 0.54, gz: 0.08, az: -108, el: 18 }]], { ok: 0, ox: 0.44, oy: 0.4, oz: 0.3 }), rec: 0.64 },
  flick: { w: { ...BACK, hy: -0.2, hz: -0.06, hw: -34, tp: 12, tw: -30, gx: -0.4, gy: -0.02, gz: -0.24, az: -172, el: -14, ro: 180, ok: 0, ox: 0.16, oy: 0.4, oz: 0.44 }, // vẩy mực từ dưới lên
    k: [[0.12, { hw: -8, tp: 6, tw: -6, gx: -0.34, gy: 0.04, gz: 0.34, az: -40, el: -18, ro: 230, ox: 0.4, oy: 0.4, oz: 0.2 }], [0.26, { ...STEP, hy: -0.08, hz: 0.08, hw: 10, tp: -6, tw: 16, gx: -0.2, gy: 0.82, gz: 0.44, az: -6, el: 44, ro: 270, ox: 0.5, oy: 0.3, oz: -0.24 }], [0.6, { ...STEP, hy: -0.06, hz: 0.08, hw: 12, tp: -8, tw: 20, gx: -0.18, gy: 0.88, gz: 0.38, az: -2, el: 58, ro: 270, ox: 0.5, oy: 0.28, oz: -0.28 }]], rec: 0.62 },
  rise: { w: { hy: -0.4, hw: -20, tp: 30, tw: -30, gx: -0.4, gy: 0.1, gz: 0, az: -110, el: -8, ro: 180, ok: 0, lx: 0.24, lz: 0.2, rx: -0.24, rz: -0.2 }, // hạc giấy tan ra thành người, xoáy bút quanh mình
    k: [[0.2, { hy: -0.16, hw: 0, tp: 6, tw: 0, turn: 190, gx: -0.48, gy: 0.36, gz: 0.16, az: -84, el: 2, ox: 0.54, oy: 0.44, oz: 0 }], [0.42, { hy: 0.02, hw: 0, tp: -8, tw: 10, turn: 360, gx: -0.4, gy: 0.74, gz: 0.2, az: -60, el: 26, ox: 0.54, oy: 0.56, oz: -0.06, lp: 25, rp: 25, lx: 0.14, rx: -0.14 }], [0.62, { hy: 0, tp: -6, tw: 10, hw: 0, turn: 360, gx: -0.42, gy: 0.72, gz: 0.16, az: -66, el: 30, ox: 0.54, oy: 0.54, oz: -0.06, lp: 14, rp: 14, lx: 0.14, rx: -0.14 }]], rec: 0.62 },
  paint: { w: { ...BACK, hy: -0.1, hz: 0.02, hw: -34, tp: 6, tw: -22, np: -4, gx: -0.2, gy: 0.62, gz: 0.5, az: -6, el: 14, ro: 0, ok: 0, ox: 0.16, oy: 0.22, oz: -0.3, lz: 0.34, rz: -0.34 }, live: (P, h) => { P.az += 26 * Math.sin(h * 5.2); P.el += 14 * Math.sin(h * 7.1 + 1); P.tw += 8 * Math.sin(h * 5.2 - 0.5); }, // giơ bút ra trước, đưa qua đưa lại dẫn đầu rồng; xong thì chấm một cái là điểm mắt
    k: [[0.12, { hy: -0.06, hz: -0.06, tp: -8, tw: -34, gx: -0.36, gy: 0.74, gz: 0.16, az: -4, el: 26 }], [0.24, { ...STEP, lz: 0.62, hy: -0.22, hz: 0.14, hw: 8, tp: 18, tw: 18, gx: -0.08, gy: 0.52, gz: 0.54, az: 0, el: -2, ox: 0.44, oy: 0.36, oz: -0.36 }], [0.5, { ...STEP, lz: 0.62, hy: -0.23, hz: 0.14, hw: 10, tp: 19, tw: 20, gx: -0.08, gy: 0.52, gz: 0.54, az: 0, el: -4, ox: 0.44, oy: 0.36, oz: -0.38 }]], rec: 0.54 },
  stroke: { w: { ...BACK, lz: 0.4, rz: -0.44, hy: -0.32, hz: -0.1, hw: -56, tp: 14, tw: -40, gx: -0.36, gy: 0.3, gz: -0.26, az: -176, el: 10, ro: 90, ok: 0, ox: 0.02, oy: 0.44, oz: 0.46 }, // nén người, rồi phóng một nét thẳng ra trước
    k: [[0.1, { hw: -10, tp: 14, tw: -4, gx: -0.2, gy: 0.72, gz: 0.2, az: -176, el: 60 }], [0.13, { hw: 0, tw: 4, gx: -0.12, gy: 0.74, gz: 0.4, az: -176, el: 118 }], [0.24, { ...STEP, lz: 0.68, rz: -0.52, hy: -0.36, hz: 0.16, hw: 24, tp: 30, tw: 26, gx: -0.02, gy: 0.34, gz: 0.52, az: -176, el: 184, ox: 0.46, oy: 0.5, oz: -0.36 }], [0.66, { ...STEP, lz: 0.68, rz: -0.52, hy: -0.38, hz: 0.16, hw: 26, tp: 32, tw: 28, gx: -0.02, gy: 0.33, gz: 0.52, az: -176, el: 188, ox: 0.46, oy: 0.48, oz: -0.4 }]], rec: 0.68 },

  // Hố Đen: đại kiếm nặng, lấy đà sâu, chém xong lưỡi còn ghì xuống đất
  cleave: { w: { ...C0, hy: 0.02, hp: -10, tp: -20, gy: 0.94, gz: -0.02, el: 158, lz: 0.34 }, live: (P, h) => { P.el += 6 * Math.min(1, h * 5); }, k: [[0.1, C1], [0.2, { ...C2, lz: 0.66, rz: -0.5, hy: -0.36, tp: 42, gy: 0.04, gz: 0.44, el: -22 }], [0.66, { ...C3, lz: 0.66, rz: -0.5, hy: -0.38, tp: 45, gy: 0.02, gz: 0.44, el: -23 }]], rec: 0.7 },
  grasp: { w: { hy: -0.08, hw: 22, tp: -4, tw: 26, gx: -0.4, gy: 0.02, gz: 0.02, az: -120, el: -22, ok: 0, ox: 0.32, oy: 0.7, oz: 0.1 }, // xoè tay trái ra trước rồi siết lại, giật xuống
    k: [[0.14, { hy: -0.14, hw: -20, tp: 10, tw: -24, gx: -0.44, gy: 0.06, gz: -0.14, az: -140, el: -16, ox: 0.1, oy: 0.56, oz: 0.66, lz: 0.46, rz: -0.38 }], [0.34, { hy: -0.18, hw: -20, tp: 12, tw: -24, gx: -0.44, gy: 0.06, gz: -0.16, az: -142, el: -16, ox: 0.1, oy: 0.54, oz: 0.68, lz: 0.46, rz: -0.38 }], [0.62, { hy: -0.24, hw: -10, tp: 18, tw: -10, gx: -0.44, gy: 0.06, gz: -0.12, az: -140, el: -16, ox: 0.18, oy: 0.2, oz: 0.42, lz: 0.46, rz: -0.38 }]], rec: 0.66 },
  gape: { w: { ...BACK, hy: -0.16, hw: -26, tp: 6, tw: -22, np: -4, gx: -0.46, gy: 0.1, gz: -0.18, az: -146, el: -14, ro: 0, ok: 0, ox: 0.08, oy: 0.56, oz: 0.68, lx: 0.2, lz: 0.44, rx: -0.24, rz: -0.4 }, live: (P, h) => { const q = Math.min(1, h * 2) * 0.014; P.ox += q * Math.sin(h * 71); P.oy += q * Math.sin(h * 83); P.tp += 4 * Math.min(1, h); }, // xoè tay trái ra trước hút hết mọi thứ vào, nuốt được rồi thì thu tay về ghì trước ngực
    k: [[0.14, { hy: -0.1, hw: 6, tp: -8, tw: 14, np: 4, ox: 0.16, oy: 0.36, oz: 0.3 }], [0.86, { hy: -0.16, hw: 12, tp: -4, tw: 20, np: 6, ox: 0.2, oy: 0.3, oz: 0.24 }]], rec: 0.88 },
  slip: { w: { ...BACK, hy: -0.2, hw: -40, tp: 20, tw: -30, gx: -0.4, gy: 0.1, gz: -0.2, az: -160, el: -8, ro: 0, ok: 0, ox: 0.1, oy: 0.5, oz: 0.5 }, // nghiêng vai chui qua khe, chân chưa kịp chạm đất đã xoay người lại
    k: [[0.1, { hy: -0.3, hp: 8, tp: 38, tw: -36, turn: 60, ox: 0.06, oy: 0.2, oz: 0.5 }], [0.36, { hy: -0.24, hw: 0, tp: 16, tw: 0, turn: 360, gx: -0.5, gy: 0.24, gz: 0.02, az: -96, el: -8, ox: 0.5, oy: 0.4, oz: 0.1, lx: 0.24, lz: 0.34, rx: -0.26, rz: -0.34 }], [0.6, { hy: -0.2, hw: -8, tp: 12, tw: -8, turn: 360, gx: -0.48, gy: 0.2, gz: -0.08, az: -120, el: -10, ox: 0.46, oy: 0.4, oz: 0.2, lx: 0.24, lz: 0.34, rx: -0.26, rz: -0.34 }]], rec: 0.62 },
  reap: { w: { ...R0, lz: 0.4, rz: -0.44, hy: -0.22, hw: -56, tp: 8, tw: -44, gx: -0.42, gy: 0.42, gz: -0.18, az: -160, el: 16, ro: 0 }, // quét ngang cả người, vầng trăng văng ra từ lưỡi kiếm; quay về thì đưa tay trái ra đón
    k: [[0.1, { ...R1, el: 2, ro: 0 }], [0.22, { ...R2, lz: 0.64, rz: -0.5, hy: -0.3, el: -6, ro: 0 }], [0.6, { ...R3, lz: 0.64, rz: -0.5, hy: -0.32, el: -10, ro: 0, ok: 0, ox: 0.4, oy: 0.56, oz: 0.4 }]], rec: 0.64 },
  eclipse: { w: { ...BACK, hy: -0.32, hw: -10, tp: 28, tw: -10, np: 6, gx: -0.42, gy: 0.06, gz: -0.1, az: -130, el: -14, ro: 0, ok: 0, ox: 0.2, oy: 0.02, oz: 0.42, lx: 0.26, lz: 0.28, rx: -0.28, rz: -0.26 }, live: (P, h) => { P.oy += 0.5 * Math.min(1, h * 2.4); P.hx += 0.01 * Math.sin(h * 70); }, // bốc mặt trời đen từ dưới đất nâng lên quá đầu, rồi dang cả hai tay che trời
    k: [[0.16, { hy: 0.01, tp: -14, np: -22, hw: 0, tw: 0, ox: 0.22, oy: 1.06, oz: 0.16, gx: -0.5, gy: 0.3, gz: 0, az: -104, el: 8, lp: 12, rp: 12 }], [0.34, { hy: -0.06, tp: -12, np: -20, ox: 0.5, oy: 0.86, oz: 0.02, gx: -0.54, gy: 0.52, gz: 0, az: -94, el: 22, lp: 0, rp: 0 }], [0.62, { hy: -0.07, tp: -13, np: -20, ox: 0.52, oy: 0.86, oz: 0, gx: -0.54, gy: 0.53, gz: 0, az: -94, el: 24, lp: 0, rp: 0 }]], rec: 0.66 },
  push: { w: { hy: -0.12, hw: 40, tp: 4, tw: 34, gx: -0.42, gy: 0.14, gz: 0.08, az: -112, el: -14, ok: 0, ox: 0.36, oy: 0.34, oz: -0.1 }, // gom điểm kỳ dị bên hông rồi đẩy lòng bàn tay ra
    k: [[0.12, { hy: -0.2, hz: 0.08, hw: -22, tp: 12, tw: -26, gx: -0.46, gy: 0.2, gz: -0.16, az: -142, el: -8, ox: 0.08, oy: 0.52, oz: 0.7, lx: 0.18, lz: 0.52, rx: -0.22, rz: -0.46, rp: 24 }], [0.64, { hy: -0.21, hz: 0.08, hw: -24, tp: 13, tw: -28, gx: -0.46, gy: 0.2, gz: -0.18, az: -144, el: -8, ox: 0.08, oy: 0.52, oz: 0.72, lx: 0.18, lz: 0.52, rx: -0.22, rz: -0.46, rp: 24 }]], rec: 0.66 },

  // Thánh Gióng: X C F đều ngồi trên lưng ngựa sắt; V nhổ bụi tre, roi sắt nằm dọc theo bụi tre nên hướng roi chính là hướng tre
  // Thánh Gióng đi bộ: đâm giáo, gọi ngựa, chống giáo vọt, phóng giáo lên trời, gọi lửa
  stabA: { w: { ...BACK, hy: -0.16, hz: -0.1, hw: -50, tp: 8, tw: -24, gx: -0.32, gy: 0.26, gz: -0.34, az: 3, el: 2, ro: 90, ok: 1, os: -0.6 }, k: [[0.1, { ...STEP, lz: 0.62, hy: -0.25, hz: 0.2, hw: 4, tp: 24, tw: 14, gx: -0.12, gy: 0.32, gz: 0.44, az: 0, el: 1, os: -0.3 }], [0.42, { ...STEP, lz: 0.62, hy: -0.26, hz: 0.22, hw: 6, tp: 26, tw: 16, gx: -0.12, gy: 0.31, gz: 0.46, az: 0, el: 0, os: -0.3 }]], rec: 0.46 },
  stabC: { w: { ...BACK, hy: -0.28, hz: -0.16, hw: -62, tp: 14, tw: -34, gx: -0.36, gy: 0.18, gz: -0.42, az: 4, el: 4, ro: 90, ok: 1, os: -0.6 }, k: [[0.08, { ...STEP, lz: 0.72, rz: -0.6, hy: -0.32, hz: 0.3, hw: 10, tp: 28, tw: 20, gx: -0.08, gy: 0.37, gz: 0.43, az: 0, el: 2, os: -0.25 }], [0.4, { ...STEP, lz: 0.72, rz: -0.6, hy: -0.33, hz: 0.33, hw: 12, tp: 30, tw: 22, gx: -0.08, gy: 0.37, gz: 0.44, az: 0, el: 2, os: -0.25 }], [0.56, { ...STEP, hy: -0.18, hz: 0.12, hw: -4, tp: 8, tw: 0, gx: -0.2, gy: 0.5, gz: 0.34, az: 0, el: 34, os: -0.4 }]], rec: 0.58 },
  rally: { w: { ...BACK, hy: 0, hw: -16, tp: -10, tw: -10, np: -8, gx: -0.36, gy: 0.98, gz: 0, az: -10, el: 82, ro: 90, ok: 0, ox: 0.34, oy: 0.5, oz: 0.34 }, k: [[0.12, { ...STEP, hy: -0.16, hz: 0.08, hw: 12, tp: 18, tw: 14, gx: -0.18, gy: 0.5, gz: 0.48, az: 0, el: 6, ox: 0.46, oy: 0.18, oz: -0.24 }], [0.55, { ...STEP, hy: -0.17, hz: 0.09, hw: 14, tp: 20, tw: 16, gx: -0.18, gy: 0.5, gz: 0.5, az: 0, el: 5, ox: 0.46, oy: 0.16, oz: -0.26 }]], rec: 0.58 },
  wheel: { w: { ...BACK, hy: -0.12, hw: -20, tp: 6, tw: -12, gx: -0.14, gy: 0.96, gz: 0.2, az: -90, el: 6, ro: 0, ok: 0, ox: 0.4, oy: 0.3, oz: 0.36 }, k: [[0.64, { ...STEP, hy: -0.16, hw: 6, tp: 14, tw: 10, gx: -0.1, gy: 0.94, gz: 0.24, az: 990, el: 3 }], [0.641, { az: -90 }], [0.76, { ...STEP, lz: 0.66, hy: -0.32, hw: 26, tp: 20, tw: 38, gx: 0.12, gy: 0.3, gz: 0.4, az: 66, el: -3 }], [0.86, { ...STEP, lz: 0.66, hy: -0.33, hw: 30, tp: 20, tw: 42, gx: 0.15, gy: 0.28, gz: 0.38, az: 78, el: -5 }]], rec: 0.86 }, // xoay giáo ba vòng trên đầu rồi quét ngang vòng cuối. az về lại -90 là cùng một hướng, để lúc thu đòn không xoay ngược ba vòng
  hurl: { w: { ...BACK, hy: -0.14, hz: -0.06, hw: -52, tp: -8, tw: -30, np: -6, gx: -0.4, gy: 0.74, gz: -0.12, az: 4, el: 6, ro: 90, ok: 0, ox: 0.26, oy: 0.62, oz: 0.5 }, k: [[0.08, { ...STEP, lz: 0.7, rz: -0.56, hy: -0.26, hz: 0.26, hw: 20, tp: 26, tw: 30, np: 0, gx: -0.14, gy: 0.72, gz: 0.52, az: 0, el: 0, ox: 0.44, oy: 0.08, oz: -0.24 }], [0.4, { ...STEP, lz: 0.7, rz: -0.56, hy: -0.28, hz: 0.28, hw: 22, tp: 32, tw: 32, gx: -0.12, gy: 0.5, gz: 0.5, az: 0, el: 0, ox: 0.44, oy: 0.06, oz: -0.26 }]], rec: 0.5 }, // phóng lao
  ignite: { w: { ...BACK, lx: 0.26, rx: -0.28, hy: -0.22, hw: 0, tp: 26, tw: 0, np: 8, gx: -0.34, gy: 0.34, gz: 0.3, az: 0, el: 88, ro: 90, ok: 0, ox: 0.34, oy: 0.4, oz: 0.3 }, live: (P, h) => { P.hx += 0.012 * Math.sin(h * 73); P.oy += Math.min(0.5, h); P.tp -= 60 * Math.min(0.5, h); }, k: [[0.16, { ...BACK, lx: 0.26, rx: -0.28, hy: 0, hw: 0, tp: -20, tw: 0, np: -20, gx: -0.46, gy: 1.0, gz: 0, az: 0, el: 86, ox: 0.5, oy: 1.0, oz: 0 }], [0.6, { ...BACK, lx: 0.26, rx: -0.28, hy: 0, hw: 0, tp: -20, tw: 0, np: -20, gx: -0.46, gy: 1.0, gz: 0, az: 0, el: 86, ox: 0.5, oy: 1.0, oz: 0 }]], rec: 0.64 },
  // Thánh Gióng trên lưng ngựa cháy, vũ khí là bó tre
  sweepR: { w: { ...ASTRIDE, tp: 4, tw: -56, gx: -0.5, gy: 0.52, gz: -0.18, az: -148, el: 24, ro: 20 }, k: [[0.12, { ...ASTRIDE, tp: 16, tw: 0, gx: -0.26, gy: 0.44, gz: 0.44, az: -20, el: 0, ro: 20 }], [0.28, { ...ASTRIDE, tp: 18, tw: 48, gx: 0.12, gy: 0.36, gz: 0.4, az: 88, el: -6, ro: 20 }], [0.56, { ...ASTRIDE, tp: 16, tw: 54, gx: 0.16, gy: 0.36, gz: 0.34, az: 112, el: -4, ro: 20 }]], rec: 0.58 },
  sweepL: { w: { ...ASTRIDE, tp: 14, tw: 50, gx: 0.16, gy: 0.38, gz: 0.32, az: 122, el: 2, ro: 200 }, k: [[0.12, { ...ASTRIDE, tp: 14, tw: 0, gx: -0.08, gy: 0.44, gz: 0.48, az: 14, el: 2, ro: 200 }], [0.28, { ...ASTRIDE, tp: 6, tw: -50, gx: -0.46, gy: 0.5, gz: 0.14, az: -102, el: 18, ro: 200 }], [0.56, { ...ASTRIDE, tp: 4, tw: -56, gx: -0.5, gy: 0.54, gz: 0, az: -126, el: 26, ro: 200 }]], rec: 0.58 },
  sweepV: { w: { ...ASTRIDE, hp: -6, tp: -18, np: 6, gx: -0.2, gy: 1.0, gz: 0, az: -10, el: 140, ro: 90 }, k: [[0.1, { ...ASTRIDE, hp: 4, tp: 10, gx: -0.22, gy: 0.8, gz: 0.4, az: -4, el: 54, ro: 90 }], [0.22, { ...ASTRIDE, hp: 10, tp: 34, gx: -0.24, gy: 0.3, gz: 0.52, az: -2, el: -16, ro: 90 }], [0.6, { ...ASTRIDE, hp: 10, tp: 36, gx: -0.24, gy: 0.28, gz: 0.52, az: -2, el: -18, ro: 90 }]], rec: 0.62 },
  wrench: { w: { ...ASTRIDE, tp: 34, tw: -20, tr: -16, gx: -0.44, gy: 0.1, gz: 0.42, az: -6, el: 86, ro: 0 }, live: (P, h) => { P.gy += Math.min(0.14, h * 0.7); P.tp += 1.5 * Math.sin(h * 70); }, k: [[0.12, { ...ASTRIDE, hp: -4, tp: -4, tw: -10, gx: -0.4, gy: 0.7, gz: 0.3, az: -4, el: 84, ro: 0 }], [0.29, { ...ASTRIDE, hp: 10, tp: 34, tw: 0, gx: -0.2, gy: 0.34, gz: 0.5, az: 0, el: -14, ro: 0 }], [0.36, { ...ASTRIDE, hp: 6, tp: 26, tw: 0, gx: -0.2, gy: 0.4, gz: 0.48, az: 0, el: 0, ro: 0 }], [0.62, { ...ASTRIDE, hp: -8, tp: -20, tw: 0, np: -10, gx: -0.2, gy: 1.04, gz: 0.04, az: 0, el: 112, ro: 0 }], [0.84, { ...ASTRIDE, hp: 12, tp: 40, tw: 0, gx: -0.18, gy: 0.26, gz: 0.52, az: 0, el: -16, ro: 0 }]], rec: 0.86 },
  release: { w: { ...ASTRIDE, hp: -8, tp: -14, np: -4, gx: -0.4, gy: 1.0, gz: 0, az: -20, el: 78, ro: 45, oy: 0.3, oz: 0.44 }, k: [[0.12, { ...RISE, lx: 0.2, ly: 0.5, lz: 0.5, rx: -0.2, ry: 0.4, rz: 0.1, rp: 20, lp: 10, hp: -10, tp: 10, tw: 0, hw: 0, gx: -0.4, gy: 0.6, gz: 0, az: -140, el: 40, ro: 90, ox: 0.2, oy: 0.5, oz: 0.62 }], [0.55, { ...BACK, ly: 0, ry: 0, fly: 0, hy: -0.18, tp: 16, tw: 0, hw: 0, gx: -0.42, gy: 0.4, gz: -0.06, az: -150, el: 24, ro: 90, ox: 0.2, oy: 0.44, oz: 0.6 }]], rec: 0.66 }, // hất tay thả ngựa, người bật ngược ra sau
  breathe: { w: { ...ASTRIDE, hp: -6, tp: -16, gx: -0.44, gy: 0.74, gz: -0.04, az: -156, el: 52, oy: 0.3, oz: 0.42 }, k: [[0.1, { ...ASTRIDE, hp: 10, tp: 28, gx: -0.46, gy: 0.5, gz: -0.12, az: -150, el: 34, oz: 0.52 }], [0.8, { ...ASTRIDE, hp: 10, tp: 32, gx: -0.46, gy: 0.5, gz: -0.12, az: -152, el: 32, oz: 0.52 }]], rec: 0.82 },
  bound: { w: { ...ASTRIDE, tp: 14, gx: -0.42, gy: 0.5, gz: 0, az: -140, el: 40 }, k: [[0.16, { ...ASTRIDE, hp: -8, tp: 4, gx: -0.42, gy: 0.94, gz: 0, az: -150, el: 60 }], [0.44, { ...ASTRIDE, hp: -4, tp: -8, gx: -0.36, gy: 1.04, gz: 0.08, az: -20, el: 84 }], [0.58, { ...ASTRIDE, hp: 10, tp: 36, gx: -0.36, gy: 0.3, gz: 0.5, az: -10, el: -8 }], [0.7, { ...ASTRIDE, hp: 8, tp: 32, gx: -0.38, gy: 0.28, gz: 0.48, az: -14, el: -10 }]], rec: 0.68 },
  charge: { w: { ...ASTRIDE, hp: -8, tp: -10, np: -6, gx: -0.36, gy: 1.04, gz: 0.04, az: -20, el: 86 }, k: [[0.12, { ...ASTRIDE, hp: 12, tp: 34, gx: -0.32, gy: 0.36, gz: 0.44, az: 0, el: 4 }], [0.7, { ...ASTRIDE, hp: 12, tp: 38, gx: -0.32, gy: 0.34, gz: 0.46, az: 0, el: 2 }]], rec: 0.72 },
  // Sơn Tinh: rìu dựng bên phải, tay trái sai khiến. X mượn thế múc lên của Thủy Tinh, V mượn nhát bổ của Hố Đen
  loose: { w: { ...BACK, hy: -0.12, hw: 34, tp: -4, tw: 30, gx: -0.42, gy: 0.2, gz: 0.12, az: -30, el: 84, ro: 0, ok: 0, ox: 0.5, oy: 0.66, oz: -0.12 }, k: [[0.14, { ...STEP, hy: -0.2, hz: 0.08, hw: -20, tp: 14, tw: -26, gx: -0.46, gy: 0.2, gz: 0, az: -60, el: 78, ox: 0.06, oy: 0.52, oz: 0.7 }], [0.56, { ...STEP, hy: -0.21, hz: 0.08, hw: -22, tp: 15, tw: -28, gx: -0.46, gy: 0.2, gz: -0.02, az: -62, el: 76, ox: 0.06, oy: 0.5, oz: 0.7 }]], rec: 0.6 },
  canter: { w: { ...ASTRIDE, tp: 10, gx: -0.46, gy: 0.3, gz: 0, az: -140, el: 20, ro: 0 }, k: [[0.1, { ...ASTRIDE, hp: 10, tp: 26, gx: -0.5, gy: 0.22, gz: -0.12, az: -150, el: 4, ro: 0 }], [0.5, { ...ASTRIDE, hp: 10, tp: 28, gx: -0.5, gy: 0.2, gz: -0.12, az: -154, el: 2, ro: 0 }], [0.64, { ...ASTRIDE, hp: 4, tp: 12, gx: -0.4, gy: 0.42, gz: 0.46, az: -20, el: 14, ro: 180 }], [0.74, { ...ASTRIDE, hp: 2, tp: 2, gx: -0.36, gy: 0.8, gz: 0.4, az: 6, el: 56, ro: 180 }]], rec: 0.74 },
  // Thiên Lôi: búa ngắn mà nặng, đòn nào cũng quăng cả thân người theo rồi khựng lại ở cuối
  maulR: { w: { ...BACK, hy: -0.06, hz: -0.06, hp: -6, hw: -46, tp: -10, tw: -34, gx: -0.42, gy: 0.88, gz: -0.08, az: -164, el: 34, ro: 70, ok: 0, ox: 0.16, oy: 0.46, oz: 0.5 }, k: [[0.12, { hw: -6, tp: 14, tw: 0, gx: -0.24, gy: 0.8, gz: 0.42, az: -22, el: 44, ro: 70 }], [0.24, { ...STEP, lz: 0.62, hy: -0.3, hz: 0.14, hw: 26, tp: 32, tw: 32, gx: 0.12, gy: 0.14, gz: 0.4, az: 48, el: -20, ro: 60, ox: 0.5, oy: 0.4, oz: -0.24 }], [0.6, { ...STEP, lz: 0.62, hy: -0.32, hz: 0.14, hw: 28, tp: 34, tw: 34, gx: 0.14, gy: 0.12, gz: 0.38, az: 54, el: -23, ro: 60, ox: 0.5, oy: 0.38, oz: -0.26 }]], rec: 0.62 },
  maulL: { w: { ...L0, hy: -0.28, tp: 26, gx: 0.2, gy: 0.02, gz: 0.28, az: 112, el: -22, ro: 220 }, k: [[0.12, { ...L1, gy: 0.3, el: 4, ro: 220 }], [0.26, { ...L2, hy: -0.08, hp: -6, tp: -12, gx: -0.40, gy: 0.56, gz: 0.14, az: -100, el: 46, ro: 220, rp: 34 }], [0.6, { ...L3, hy: -0.06, hp: -6, tp: -14, gx: -0.40, gy: 0.60, gz: 0.06, az: -118, el: 54, ro: 220, rp: 34 }]], rec: 0.62 }, // múc ngược từ dưới lên
  smash: { w: { hy: 0.02, hz: -0.08, hp: -10, hw: -6, tp: -24, tw: -4, np: 8, gx: -0.06, gy: 1.0, gz: -0.06, az: 0, el: 156, ro: 90, ok: 1, os: 0.3, lx: 0.16, ly: 0.3, lz: 0.3, lp: 14, rx: -0.2, rz: -0.22 }, k: [[0.12, { hp: 4, tp: 10, gx: -0.05, gy: 0.82, gz: 0.4, el: 64, ly: 0.04, lz: 0.6 }], [0.22, { hy: -0.46, hz: 0.12, hp: 12, hw: 0, tp: 44, tw: 0, gx: -0.04, gy: 0.16, gz: 0.48, az: 0, el: -14, ro: 90, lx: 0.2, ly: 0, lz: 0.62, lp: 0, rx: -0.2, ry: 0.02, rz: -0.42, rp: 60 }], [0.66, { hy: -0.48, tp: 46, gy: 0.14, el: -15 }]], rec: 0.7 }, // quỳ một gối giáng cả búa xuống
  smite: { w: { ...BACK, hy: -0.24, hz: -0.1, hw: -50, tp: 18, tw: -42, gx: -0.46, gy: 0.02, gz: -0.26, az: -176, el: -12, ro: 90, ok: 0, ox: 0.1, oy: 0.4, oz: 0.56 }, live: (P, h) => { P.el += Math.min(70, h * 330); P.gy += Math.min(0.6, h * 2.6); }, k: [[0.1, { hy: 0, hp: -4, hw: -8, tp: 0, tw: -6, gx: -0.24, gy: 1.04, gz: 0.2, az: -176, el: 100, ro: 90, ox: 0.3, oy: 0.6, oz: 0.4 }], [0.2, { ...STEP, lz: 0.7, rz: -0.54, hy: -0.42, hz: 0.16, hp: 10, hw: 8, tp: 44, tw: 14, gx: -0.12, gy: 0.14, gz: 0.5, az: -178, el: 194, ro: 90, ox: 0.52, oy: 0.56, oz: -0.3, rp: 46 }], [0.62, { ...STEP, lz: 0.7, rz: -0.54, hy: -0.44, hz: 0.16, hp: 10, hw: 10, tp: 46, tw: 16, gx: -0.12, gy: 0.12, gz: 0.5, az: -178, el: 195, ro: 90, ox: 0.52, oy: 0.54, oz: -0.32, rp: 46 }]], rec: 0.66 }, // vòng búa từ sau lưng qua đầu rồi bổ xuống sân, một tay
  summon: { w: { hy: -0.04, hw: 10, tp: -8, tw: 14, np: -18, gx: -0.46, gy: 0.0, gz: 0.16, az: -34, el: -30, ro: 180, ok: 0, ox: 0.26, oy: 1.08, oz: 0.12, lx: 0.24, lz: 0.2, rx: -0.26, rz: -0.22 }, k: [[0.16, { ...STEP, hy: -0.3, hz: 0.08, hw: -18, tp: 34, tw: -20, np: 0, gx: -0.5, gy: 0.12, gz: -0.1, az: -120, el: -4, ox: 0.1, oy: 0.08, oz: 0.62 }], [0.56, { ...STEP, hy: -0.32, hz: 0.08, hw: -18, tp: 36, tw: -20, np: 0, gx: -0.5, gy: 0.12, gz: -0.12, az: -122, el: -5, ox: 0.1, oy: 0.04, oz: 0.62 }]], rec: 0.6 }, // với tay lên trời giật cột đồng xuống
  bolt: { w: { hy: -0.36, hz: -0.06, hp: 6, hw: -40, tp: 36, tw: -26, np: -8, gx: -0.44, gy: 0.06, gz: -0.3, az: -168, el: -6, ro: 0, ok: 0, ox: 0.12, oy: 0.0, oz: 0.5, lx: 0.16, lz: 0.46, rx: -0.18, rz: -0.5, rp: 40 }, k: [[0.3, { ...STEP, lz: 0.72, rz: -0.6, hy: -0.4, hz: 0.1, hp: 8, hw: 0, tp: 34, tw: 6, gx: -0.1, gy: 0.3, gz: 0.52, az: -8, el: 2, ro: 0, ox: 0.44, oy: 0.36, oz: -0.36 }], [0.46, { ...STEP, lz: 0.66, hy: -0.32, hz: 0.1, hw: 24, tp: 18, tw: 38, gx: 0.16, gy: 0.28, gz: 0.4, az: 92, el: -4, ro: 0, ox: 0.5, oy: 0.44, oz: -0.2 }], [0.66, { ...STEP, lz: 0.66, hy: -0.32, hz: 0.1, hw: 26, tp: 18, tw: 42, gx: 0.2, gy: 0.28, gz: 0.34, az: 106, el: -6, ro: 0, ox: 0.5, oy: 0.44, oz: -0.24 }]], rec: 0.68 },
  storm: { w: { ...BACK, hy: 0, hw: -6, tp: -16, tw: -4, np: -24, gx: -0.2, gy: 1.04, gz: 0.1, az: -10, el: 80, ro: 90, ok: 1, os: 0.3, lx: 0.26, rx: -0.28, lp: 0, rp: 14 }, live: (P, h) => { const q = Math.min(1, h * 3); P.gx += 0.012 * q * Math.sin(h * 90); P.el += 4 * q * Math.sin(h * 70); P.tp -= 5 * q; }, k: [[0.16, { ...STEP, hy: -0.22, hz: 0.1, hw: 6, tp: 24, tw: 10, np: 4, gx: -0.12, gy: 0.5, gz: 0.5, az: 0, el: 10, ro: 90, ok: 1, os: 0.3 }], [0.6, { ...STEP, hy: -0.24, hz: 0.1, hw: 6, tp: 26, tw: 10, np: 4, gx: -0.12, gy: 0.48, gz: 0.5, az: 0, el: 6, ro: 90, ok: 1, os: 0.3 }]], rec: 0.64 }, // giơ búa hứng sét rồi chỉ thẳng vào địch
  skyfall: { w: { ...BACK, lx: 0.28, rx: -0.3, hy: -0.46, hz: -0.04, hp: 8, hw: -24, tp: 40, tw: -26, np: -10, gx: -0.44, gy: 0.1, gz: -0.2, az: -160, el: -4, ro: 90, ok: 0, ox: 0.2, oy: -0.06, oz: 0.46, lp: 10, rp: 26 }, live: (P, h) => { P.hx += 0.012 * Math.sin(h * 80); P.hy -= Math.min(0.06, h * 0.12); }, k: [[0.08, { ...RISE, hy: 0.04, hp: -8, tp: -6, np: -20, gx: -0.3, gy: 1.04, gz: 0.06, az: -20, el: 84, ok: 0, ox: 0.4, oy: 0.2, oz: 0.2 }], [0.3, { ...RISE, hy: 0.02, hp: -14, hw: -10, tp: -30, tw: -8, np: 14, gx: -0.10, gy: 0.84, gz: -0.02, az: 0, el: 162, ro: 90, ok: 1, os: 0.3, lx: 0.16, ly: 0.5, lz: -0.1, lp: 50, rx: -0.16, ry: 0.56, rz: -0.3, rp: 60 }], [0.5, { ...RISE, hy: 0.02, hp: -16, hw: -10, tp: -34, tw: -8, np: 18, gx: -0.10, gy: 0.76, gz: -0.04, az: 0, el: 166, ro: 90, ok: 1, os: 0.3, lx: 0.16, ly: 0.56, lz: -0.14, lp: 50, rx: -0.16, ry: 0.6, rz: -0.34, rp: 60 }], [0.57, { hy: -0.48, hz: 0.1, hp: 12, hw: 0, tp: 46, tw: 0, np: 0, gx: -0.04, gy: 0.14, gz: 0.48, az: 0, el: -14, ro: 90, ok: 1, os: 0.3, lx: 0.22, ly: 0, lz: 0.6, lp: 0, rx: -0.22, ry: 0.02, rz: -0.42, rp: 60, fly: 0 }], [0.8, { hy: -0.5, tp: 48, gy: 0.12, el: -15 }]], rec: 0.82 }, // vọt lên mây rồi theo búa giáng xuống
  // Cao Lỗ: báng nỏ tì vai, bắn phát nào giật phát ấy rồi lên dây lại ngay
  snapA: { w: { ...AIM }, k: [[0.05, { ...AIM, hz: -0.05, tp: -4, gz: 0.1, gy: 0.46, el: 9 }], [0.3, { ...AIM, tp: 2, gz: 0.16, el: 3 }], [0.5, { ...AIM, hw: -40, gy: 0.34, gz: 0.14, el: 14, os: -0.3 }]], rec: 0.56 },
  snapB: { w: { ...AIM, hw: -34, lz: 0.5, hy: -0.2 }, k: [[0.05, { ...AIM, hw: -36, lz: 0.5, hy: -0.18, hz: -0.05, tp: -2, tr: 5, gz: 0.1, gy: 0.46, el: 8 }], [0.3, { ...AIM, hw: -36, lz: 0.5, hy: -0.2, gz: 0.16, el: 3 }], [0.5, { ...AIM, hw: -34, gy: 0.32, gz: 0.14, el: -12, os: -0.3 }]], rec: 0.56 },
  brace: { w: { ...AIM, hy: -0.46, hw: -30, tp: 10, lx: 0.2, lz: 0.44, rx: -0.2, rz: -0.36, rp: 62 }, k: [[0.05, { ...AIM, hy: -0.4, hz: -0.14, hp: -6, hw: -34, tp: -14, gy: 0.52, gz: 0.04, el: 24, lx: 0.2, lz: 0.44, rx: -0.2, rz: -0.36, rp: 50 }], [0.24, { ...AIM, hy: -0.4, hz: -0.16, hw: -34, tp: -6, gy: 0.48, gz: 0.08, el: 14, lz: 0.44, rx: -0.2, rz: -0.36, rp: 50 }], [0.6, { ...AIM, hy: -0.3, gy: 0.34, gz: 0.14, el: 6 }]], rec: 0.62 }, // quỳ một gối bắn phát nặng, cả người giật ngược
  draw: { w: { ...AIM, hy: -0.26, hz: 0, hw: -58, tp: 6, tw: -8, gx: -0.18, gy: 0.46, gz: 0.2, az: 0, el: 0, lx: 0.14, lz: 0.56, rx: -0.2, rz: -0.44 }, live: (P, h) => { const q = Math.min(1, h * 1.4); P.hz -= 0.1 * q; P.gz -= 0.08 * q; P.hy -= 0.05 * q; P.gx += 0.007 * q * Math.sin(h * 88); P.el += 1.2 * q * Math.sin(h * 71); }, // kéo dây tới run cả cánh nỏ
    k: [[0.05, { ...AIM, hy: -0.18, hz: -0.2, hp: -8, hw: -44, tp: -22, gx: -0.2, gy: 0.6, gz: 0.04, el: 36, lz: 0.5, rz: -0.5 }], [0.2, { ...AIM, hy: -0.2, hz: -0.22, hp: -6, hw: -44, tp: -18, gx: -0.2, gy: 0.58, gz: 0.06, el: 30, lz: 0.5, rz: -0.5 }], [0.56, { ...AIM, hz: -0.06, gy: 0.4, gz: 0.14, el: 6, lz: 0.5, rz: -0.5 }]], rec: 0.6 },
  toss: { w: { ...BACK, hy: -0.22, hw: 24, tp: 14, tw: 26, gx: -0.4, gy: 0.1, gz: 0.04, az: -20, el: 26, ro: 40, ok: 0, ox: 0.44, oy: 0.06, oz: -0.36 }, k: [[0.14, { ...STEP, hy: -0.26, hz: 0.12, hw: -26, tp: 30, tw: -22, gx: -0.44, gy: 0.14, gz: -0.1, az: -30, el: 30, ox: 0.12, oy: 0.34, oz: 0.62 }], [0.56, { ...STEP, hy: -0.27, hz: 0.12, hw: -26, tp: 30, tw: -22, gx: -0.44, gy: 0.14, gz: -0.12, az: -32, el: 30, ox: 0.1, oy: 0.3, oz: 0.62 }]], rec: 0.58 }, // tay trái móc bẫy sau hông lia ra sát đất
  vault: { w: { ...AIM, hy: -0.4, tp: 26, el: -6 }, k: [[0.06, { ...TUCK, hy: 0, hp: -20, tp: 10, hw: -10, gx: -0.2, gy: 0.5, gz: 0.22, az: 0, el: 6, ro: 90, ok: 1, os: -0.44, lx: 0.1, ly: 0.5, lz: 0.62, lp: -30, rx: -0.12, ry: 0.4, rz: 0.56, rp: -30, flip: 0 }], [0.36, { ...TUCK, tp: 36, gx: -0.24, gy: 0.34, gz: 0.3, az: 0, el: 20, ro: 90, ok: 1, os: -0.44, flip: -230 }], [0.56, { ...FALL, hw: -20, tp: 10, gx: -0.22, gy: 0.44, gz: 0.24, az: 2, el: -10, ro: 90, ok: 1, os: -0.44, flip: -360 }], [0.66, { ...AIM, hy: -0.44, tp: 24, el: -4, flip: -360, fly: 0 }]], rec: 0.72 }, // đạp vào sức giật mà lộn ngược ra sau
  loft: { w: { ...BACK, hy: -0.34, hz: -0.04, hw: -40, tp: -8, tw: -8, np: -20, gx: -0.2, gy: 0.44, gz: 0.2, az: 0, el: 50, ro: 90, ok: 1, os: -0.44, lz: 0.44, rx: -0.24, rz: -0.36, rp: 40 }, live: (P, h) => { P.el += Math.min(18, h * 90); }, k: [[0.06, { hy: -0.42, hz: -0.1, hp: -4, tp: -20, np: -16, gy: 0.34, gz: 0.1, el: 78 }], [0.5, { hy: -0.36, hz: -0.08, tp: -16, np: -18, gy: 0.38, gz: 0.14, el: 72 }]], rec: 0.56 }, // ngửa nỏ bắn thẳng lên trời
  oracle: { w: { hy: 0, hw: 0, tp: -14, tw: 0, np: -16, gx: -0.2, gy: 1.0, gz: 0.16, az: 88, el: 4, ro: 0, ok: 0, ox: 0.4, oy: 0.96, oz: 0.16, lx: 0.24, lz: 0.12, rx: -0.24, rz: -0.12, lp: 6, rp: 6 }, live: (P, h) => { P.hy += Math.min(0.03, h * 0.05); P.gx += 0.01 * Math.sin(h * 76); }, k: [[0.12, { ...AIM, hy: -0.42, hw: -52, tp: 8, gx: -0.18, gy: 0.44, gz: 0.22, az: 0, el: 0, lz: 0.62, rz: -0.5 }], [0.36, { ...AIM, hy: -0.44, hw: -52, tp: 8, gx: -0.18, gy: 0.44, gz: 0.2, az: 0, el: 0, lz: 0.62, rz: -0.5 }], [0.4, { ...AIM, hy: -0.34, hz: -0.28, hp: -10, hw: -44, tp: -24, gx: -0.2, gy: 0.58, gz: 0.02, el: 32, lz: 0.56, rz: -0.56 }], [0.72, { ...AIM, hy: -0.3, hz: -0.26, hw: -44, tp: -14, gx: -0.2, gy: 0.54, gz: 0.06, el: 22, lz: 0.56, rz: -0.56 }]], rec: 0.76 }, // nâng nỏ khấn trời, hạ xuống ngắm rồi bắn cả vạn mũi
  uplift: { w: { ...BACK, lx: 0.3, rx: -0.3, hy: -0.44, hz: 0.02, hw: -10, tp: 40, tw: -6, gx: -0.46, gy: 0.34, gz: 0.18, az: 0, el: 88, ro: 0, ok: 0, ox: 0.2, oy: -0.1, oz: 0.52 }, live: (P, h) => { P.oy += 0.02 * Math.sin(h * 60); }, // áp tay xuống đất, rồi nhấc cả ngọn núi lên quá đầu
    k: [[0.18, { ...BACK, lx: 0.28, rx: -0.28, hy: 0.02, hp: -4, tp: -16, np: -20, hw: 0, tw: 0, gx: -0.4, gy: 0.98, gz: 0.12, az: -30, el: 84, ox: 0.34, oy: 1.06, oz: 0.16, lp: 12, rp: 12 }], [0.64, { ...BACK, lx: 0.28, rx: -0.28, hy: 0.01, hp: -4, tp: -18, np: -20, hw: 0, tw: 0, gx: -0.4, gy: 1.0, gz: 0.1, az: -30, el: 84, ox: 0.34, oy: 1.08, oz: 0.14, lp: 12, rp: 12 }]], rec: 0.68 },
};
const LASTS = { cutR: 0.42, cutL: 0.42, cutV: 0.62, spin: 0.52, stir: 0.6, surf: 0.75, plunge: 0.8, heave: 0.9, inkR: 0.52, inkL: 0.6, flick: 0.55, rise: 0.62, paint: 0.62, stroke: 0.9, cleave: 0.8, reap: 0.8, grasp: 0.6, gape: 0.85, slip: 0.55, eclipse: 0.95, push: 0.8, stabA: 0.42, stabC: 0.66, rally: 0.72, wheel: 1.02, hurl: 0.9, ignite: 0.8, sweepR: 0.46, sweepL: 0.46, sweepV: 0.66, wrench: 1.55, release: 0.8, breathe: 1, bound: 0.84, charge: 0.7, loose: 0.62, canter: 0.88, uplift: 0.95, maulR: 0.5, maulL: 0.5, smash: 0.82, smite: 0.78, summon: 0.6, bolt: 0.62, storm: 0.8, skyfall: 1.5, snapA: 0.42, snapB: 0.42, brace: 0.62, draw: 0.62, toss: 0.6, vault: 0.66, loft: 0.72, oracle: 1.1 }; // giây từ lúc vung tới lúc về thế thủ
export const CLIP_NAMES = Object.keys(CLIPS), lasts = (key) => LASTS[key], fade = (key, sw) => 1 - ss(CLIPS[key].rec, 1, sw);

function strike(id, act) {
  const C = CLIPS[act.key], base = { ...ZERO, ...STAND[id] }, W = { ...base, ...C.w }; if (act.sw <= 0) { C.live?.(W, act.h ?? 0); return W; }
  let a = W, ta = 0; for (let i = 0; i < C.k.length; i++) { const [tb, p] = C.k[i], b = { ...a, ...p }; if (act.sw < tb) { const q = (act.sw - ta) / (tb - ta); return blend(a, b, i === 0 ? q ** 1.25 : out(q, 2)); } a = b; ta = tb; }
  return a;
}

// p: { walk, run, dir: hướng chạy so với mặt, air, vy, land, dash: { k, x, z }, tuck, flip, lean, raise, rest, limp, hurt, act: { key, wu, sw, a, h } }
export function compose(F, p, t) {
  const id = F.name, br = Math.sin(t * 1.9), up = !!p.seat, run = up ? 0 : p.run ?? 0, air = up ? 0 : p.air ?? 0, act = p.act; let P = { ...ZERO, ...(up ? SADDLE : STAND[id]) };
  if (up) { const r = p.run ?? 0, b = Math.sin((p.walk ?? 0) * 1.6); P.tp += 12 * r + 3 * r * b; P.gy += 0.02 * r * b; P.el += 4 * r * b; } // người nhấp nhô theo nước phi
  if (p.rest) P = blend(P, { ...P, ...REST[id] }, p.rest);
  P.hy += 0.008 * br; P.tp += 1.2 * br; P.gy += 0.01 * br; P.oy += 0.012 * br; P.hx += 0.012 * Math.sin(t * 0.8); P.el += 1.5 * Math.sin(t * 1.9 - 0.9);
  if (run > 0.01) P = gait(P, id, p);
  if (air > 0.01) { const [u, d] = AIRED[id], fall = clamp(0.5 - (p.vy ?? 0) / 13), A = blend({ ...P, ...RISE, ...u }, { ...P, ...FALL, ...d }, fall); P = blend(P, A, air); }
  if (p.tuck && !up) P = blend(P, { ...P, ...TUCK }, p.tuck);
  if (p.dash?.k > 0 && up) P.tp += 24 * p.dash.k * Math.sign(p.dash.z || 1);
  else if (p.dash?.k > 0) {
    const { k, x, z } = p.dash, n = Math.abs(x) + Math.abs(z) || 1, C = CARRY[id], W = { ...P, ...C }, side = { ...W, ...(x > 0 ? DASH.l : DASH.r) }, along = { ...W, ...(z > 0 ? DASH.f : DASH.b) };
    if (z <= 0) Object.assign(along, { gx: STAND[id].gx, gy: STAND[id].gy + 0.06, gz: STAND[id].gz + 0.1, az: STAND[id].az, el: STAND[id].el }); P = blend(P, blend(along, side, Math.abs(x) / n), k); // né lùi thì giữ vũ khí che trước
  }
  if (p.land && !up) { P.hy -= 0.3 * p.land; P.tp += 20 * p.land; P.lx += 0.08 * p.land; P.rx -= 0.08 * p.land; P.ox += 0.14 * p.land; if (P.el < 0) P.el *= 1 - 0.6 * p.land; } // nhún xuống thì nhấc mũi vũ khí khỏi mặt đất
  if (p.raise) P = blend(P, { ...P, ...RAISE }, p.raise);
  if (act) { const a = act.a ?? 1, w = a * (act.sw > 0 ? 1 : ss(0, 1, act.wu)), S = strike(id, act); P = { ...blend(P, S, w, w * (1 - 0.85 * ss(0.35, 0.9, run)) * (1 - 0.8 * air)), turn: S.turn }; }
  if (p.hurt) P = blend(P, { ...P, ...HURT }, p.hurt, p.hurt * (1 - air));
  if (p.limp) { const s = Math.sin(t * 2.1) * 0.05; P = blend(P, { ...P, ...LIMP, gy: LIMP.gy + s, oy: LIMP.oy - s, lz: LIMP.lz + s }, p.limp); }
  if (p.lean) { P.hr -= p.lean * 0.4; P.tr -= p.lean; }
  if (up) for (const q of LEGS) P[q] = ASTRIDE[q] ?? 0; else P.flip += p.flip ?? 0; return P;
}

// ---------- Từ dáng ra khớp ----------
const vec = () => new THREE.Vector3(), quat = () => new THREE.Quaternion();
const T = vec(), N = vec(), U = vec(), X = vec(), Y = vec(), Z = vec(), H = vec(), S = vec(), G = vec(), D = vec(), L = vec(), O = vec(), pole = vec(), M4 = new THREE.Matrix4();
const qh = quat(), qt = quat(), qa = quat(), qb = quat(), qi = quat(), E = new THREE.Euler();

// Tay hoặc chân hai đốt: gốc ở o, với tới to, khuỷu lệch về phía pole. sign 1 là gối (gập ra sau), -1 là khuỷu. Trả về hướng của đốt dưới, ghi điểm chạm thật vào to
function limb(up, low, parent, o, to, a, b, sign, q) {
  T.copy(to).sub(o); const d = clamp(T.length(), Math.abs(a - b) + 0.03, (a + b) * 0.998); if (T.lengthSq() < 1e-8) T.set(0, -1, 0); T.normalize();
  N.copy(pole).addScaledVector(T, -pole.dot(T)); if (N.lengthSq() < 1e-6) N.set(0, 0, 1).addScaledVector(T, -T.z); N.normalize();
  const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  U.copy(T).multiplyScalar(ca).addScaledVector(N, sa); Z.copy(N).multiplyScalar(ca * sign).addScaledVector(T, -sa * sign); Y.copy(U).negate(); X.crossVectors(Y, Z); q.setFromRotationMatrix(M4.makeBasis(X, Y, Z));
  up.quaternion.copy(qi.copy(parent).invert()).multiply(q); low.rotation.set(sign * (Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1))), 0, 0);
  to.copy(o).addScaledVector(T, d); return q.multiply(low.quaternion);
}

export function solve(F, P) {
  const B = F.size, leg = (B.thigh + B.shin) * 0.985; F.body.rotation.set(P.flip * RAD, P.turn * RAD, 0, 'YXZ');
  // hông tự hạ để bàn chân đang trụ với tới đất
  let hy = P.hy; const feet = [[P.lx, P.ly, P.lz, 1], [P.rx, P.ry, P.rz, -1]];
  for (const [x, y, z, s] of feet) hy = Math.min(hy, y + 0.075 + Math.sqrt(Math.max(0.05, leg * leg - (x - P.hx - s * 0.105) ** 2 - (z - P.hz) ** 2)) - F.hipY + 0.02 + 4 * Math.max(0, y - 0.04) + P.fly);
  H.set(P.hx, hy, P.hz); F.hips.position.copy(H); F.hips.rotation.set(P.hp * RAD, P.hw * RAD, P.hr * RAD, 'YXZ'); qh.copy(F.hips.quaternion);
  F.torso.rotation.set(P.tp * RAD, P.tw * RAD, P.tr * RAD); qt.copy(qh).multiply(F.torso.quaternion);
  F.head.quaternion.identity().slerp(qi.copy(qt).invert().multiply(qa.setFromEuler(E.set(P.np * RAD, P.nw * RAD, 0, 'YXZ'))), 0.8); // đầu luôn cố nhìn thẳng dù thân xoay
  feet.forEach(([x, y, z, s], i) => {
    const [th, kn, an] = i ? [F.lR, F.kR, F.fR] : [F.lL, F.kL, F.fL], pitch = (i ? P.rp : P.lp) * RAD; S.set(s * 0.105, -0.02, 0).applyQuaternion(qh).add(H); L.set(x, y + 0.055 + 0.13 * Math.max(0, Math.sin(pitch)) - F.hipY, z); pole.set(s * 0.22, 0.3, 1).applyAxisAngle(Y.set(0, 1, 0), P.hw * RAD * 0.6);
    limb(th, kn, qh, S, L, B.thigh, B.shin, 1, qa); an.quaternion.copy(qi.copy(qa).invert()).multiply(qb.setFromEuler(E.set(pitch, P.hw * RAD * 0.6 + s * 0.2, 0, 'YXZ')));
  });
  const az = P.az * RAD, el = P.el * RAD, ro = P.ro * RAD, fore = B.fore + 0.06;
  D.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  S.set(-B.shoulder, B.shoulderY, 0).applyQuaternion(qt).add(H); G.set(P.gx, P.gy, P.gz).add(H); pole.set(-0.75, -0.6, -0.4); limb(F.aR, F.eR, qt, S, G, B.upper, fore, -1, qa);
  Y.copy(D).negate(); X.set(Math.cos(az), 0, -Math.sin(az)).multiplyScalar(Math.cos(ro)).addScaledVector(T.set(-Math.sin(az) * Math.sin(el), Math.cos(el), -Math.cos(az) * Math.sin(el)), -Math.sin(ro)); Z.crossVectors(X, Y);
  F.hold.quaternion.copy(qi.copy(qa).invert()).multiply(qb.setFromRotationMatrix(M4.makeBasis(X, Y, Z)));
  // tay trái: nắm cán ở chỗ gần os nhất mà với tới, hoặc buông
  S.set(B.shoulder, B.shoulderY, 0).applyQuaternion(qt).add(H); L.set(P.ox, P.oy, P.oz).add(H);
  if (P.ok > 0) { const c = O.copy(S).sub(G).dot(Y), off = (B.upper + fore) * 0.985, h2 = off * off - O.addScaledVector(Y, -c).lengthSq(), w = Math.sqrt(Math.max(0, h2)), s = clamp(clamp(P.os, c - w, c + w), F.grip[0], F.grip[1]); L.lerp(O.copy(G).addScaledVector(Y, s), P.ok); }
  pole.set(0.75, -0.6, -0.3); limb(F.aL, F.eL, qt, S, L, B.upper, fore, -1, qa); F.drape?.(P);
}
export const pose = (F, p, t) => solve(F, compose(F, p, t));

// ---------- Nối dáng ----------
// Đổi động tác đột ngột thì giữ phần lệch so với dáng cũ rồi cho tắt nhanh, nên tay chân không bao giờ nhảy cóc
export function createFlow() {
  let last = null, off = null, rate = 20;
  return {
    reset() { last = off = null; },
    cut(k = 20) { if (last) { off = 'new'; rate = k; } },
    step(P, dt) {
      if (off === 'new') { off = {}; for (const q of KEYS) off[q] = last[q] - P[q]; for (const q of WRAP) off[q] -= Math.round(off[q] / 360) * 360; }
      const r = { ...P }; if (off) { const k = Math.exp(-dt * rate); let big = 0; for (const q of KEYS) { off[q] *= k; r[q] += off[q]; big = Math.max(big, Math.abs(off[q])); } if (big < 0.002) off = null; }
      return (last = r);
    },
  };
}
