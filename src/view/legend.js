import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, shared } from './glsl.js';
import { ball, both, foil, hull, sew, spline } from './beasts.js';
import { pair, sheet, tube } from './ink.js';

// Vật trong truyền thuyết của Thánh Gióng và Sơn Tinh, dựng bằng code: ngựa sắt và ngựa chín hồng mao (cùng một khung), voi chín ngà, gà chín cựa, bụi tre đằng ngà, núi đá. Đầu hướng +z, lưng +y, gốc ở mặt đất, đơn vị là mét
const HIDE = 0, MANE = 1, GOLD = 2, RED = 3, EYE = 4, BONE = 5, EDGE = 6, LEAF = 7, WING = 8, EAR = 9, TRUNK = 10, ROOT = 11, ROCK = 12, PLUME = 13, SHELL = 14, PLATE = 15, CREST = 16, CREED = 17;
const KIND = { steed: 0, iron: 0, tusker: 1, cock: 2, clump: 3, rock: 4, range: 4, cliff: 4 }, TAU = Math.PI * 2, { sin, cos, max } = Math;
const rnd = (n) => { const s = sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
// aL cho shader biết phần nào cử động. Chân: (cao độ háng, z của háng, pha, cao độ gối). Bờm và đuôi: (0, 0, số thứ tự, -1)
const move = (g, ...v) => { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(v, i * 4); g.setAttribute('aL', new THREE.BufferAttribute(a, 4)); return g; };
const leg = (x, z, y, ph, st, part = HIDE, nu = 14, nv = 30) => move(tube(st.map(([h, r, d = 0]) => [x, h, z + d, r]), part, false, nu, nv), y, z, ph, st[2][0]);
// Dải lông bay về sau. root: gốc, dir: hướng, up: bề ngang của dải nằm theo hướng nào
const plume = (i, root, dir, len, wide, up, part = MANE) => move(sheet(part, (u, v) => root.map((q, k) => q + dir[k] * len * v + up[k] * (u - 0.5) * wide * (1 - v) ** 0.6 * (0.55 + 0.45 * sin(v * 3 + 0.6))), 4, 18), 0, 0, i, -1);

// Núi đá vôi: vách dựng, đỉnh tù, mặt đẽo. Độ lồi lõm tính từ số thứ tự nên mép nối luôn khít
const crag = (x, z, r, h, k, lean = 0) => sew(15, 13, ROCK, (u, v) => { const i = Math.round(u * 15) % 15, j = Math.round(v * 13), a = (i / 15) * TAU + 0.3 * rnd(j * 3 + k), w = v > 0.99 ? 0 : r * (1 - v ** 1.6) ** 0.62 * (0.66 + 0.34 * rnd(i * 7.3 + k) + 0.22 * rnd(i * 3.7 + j * 3.1 + k)) * (j ? 1 : 1.2), l = Math.hypot(x, z) || 1; return [x + cos(a) * w + (x / l) * lean * v * h, h * (v + (v > 0 && v < 0.99 ? 0.06 * (rnd(i + j * 11 + k) - 0.5) : 0)), z + sin(a) * w + (z / l) * lean * v * h]; });

const MAKE = {
  // Vai cao 1,6 m. Phi thì chân tự guồng theo uT, uQ 1 là co vó trước duỗi vó sau
  steed: () => {
    const head = [hull([[0.60, -0.03, 0, 0, 0], [0.56, -0.03, 0.08, 0.065, 0.085], [0.38, -0.01, 0.088, 0.08, 0.1], [0.15, 0.03, 0.12, 0.12, 0.16], [-0.06, 0.03, 0.13, 0.125, 0.18], [-0.2, 0, 0.085, 0.085, 0.11], [-0.26, 0, 0, 0, 0]], HIDE, 20, 24), ...ball(0.108, 0.055, 0.1, 0.032), ...ball(0.05, 0.0, 0.54, 0.026, EDGE), ...both([[0.06, 0.12, -0.08, 0.1, 0.05], [0.09, 0.25, -0.1, 0.075, 0.03], [0.085, 0.36, -0.05, 0, 0]], HIDE),
      foil([[0, 0.14, 0.12, 0.5, 0.16], [0, 0.2, 0.12, 0.42, 0.09], [0, 0.235, 0.1, 0, 0]], GOLD), foil([[0, 0.2, 0.14, 0.09, 0.06], [0, 0.34, 0.2, 0.05, 0.03], [0, 0.46, 0.27, 0, 0]], GOLD)].map((g) => g.rotateX(0.66).translate(0, 2.44, 1.45)); // mũ trán có sừng
    return [
      hull([[1.06, 1.44, 0, 0, 0], [0.98, 1.44, 0.22, 0.22, 0.25], [0.68, 1.42, 0.35, 0.33, 0.40], [0.2, 1.38, 0.37, 0.28, 0.42], [-0.35, 1.38, 0.36, 0.27, 0.36], [-0.8, 1.42, 0.38, 0.32, 0.34], [-1.1, 1.42, 0.26, 0.24, 0.26], [-1.22, 1.4, 0, 0, 0]], HIDE, 26, 34), tube([[0, 1.46, 0.60, 0.34], [0, 1.8, 0.96, 0.255], [0, 2.14, 1.23, 0.19], [0, 2.42, 1.4, 0.15]], HIDE, false, 18, 22), ...head,
      ...[1, -1].flatMap((s) => [leg(s * 0.2, 0.70, 1.36, s > 0 ? 0 : 0.55, [[1.46, 0.19], [1.1, 0.135, 0.03], [0.74, 0.085], [0.42, 0.058], [0.17, 0.064, 0.01], [0.09, 0.095, 0.04], [0, 0.105, 0.06]]), leg(s * 0.21, -0.80, 1.4, s > 0 ? 2.7 : 3.25, [[1.46, 0.24], [1.08, 0.18, 0.06], [0.74, 0.092, -0.12], [0.42, 0.062, -0.11], [0.17, 0.066, -0.07], [0.09, 0.095, -0.04], [0, 0.105, -0.02]])]),
      ...Array.from({ length: 9 }, (_, i) => { const k = i / 8, w = ((i % 3) - 1) * 0.3; return plume(i, [w * 0.1, 2.56 - 0.86 * k, 1.36 - 0.9 * k], [w, 0.42 - 0.2 * k, -1], 1.15 + 0.5 * rnd(i), 0.3, [i % 2 ? 0.55 : -0.55, 0.8, 0.2]); }), // chín dải hồng mao
      ...Array.from({ length: 5 }, (_, i) => plume(i + 9, [0, 1.56, -1.14], [(i - 2) * 0.16, 0.12 - 0.12 * (i % 2), -1], 1.35 + 0.3 * rnd(i + 3), 0.3, [i % 2 ? 0.7 : -0.7, 0.7, 0])),
      sheet(RED, (u, v) => { const a = (u - 0.5) * 2.5; return [sin(a) * 0.405, 1.36 + cos(a) * 0.335 - 0.02 * sin(v * 3.14), 0.34 - 0.86 * v]; }, 16, 10), hull([[0.24, 1.72, 0, 0, 0], [0.2, 1.74, 0.12, 0.1, 0.06], [0, 1.68, 0.2, 0.04, 0.06], [-0.3, 1.7, 0.2, 0.05, 0.06], [-0.42, 1.76, 0.16, 0.12, 0.06], [-0.48, 1.76, 0, 0, 0]], GOLD, 14, 14), ...pair([[0.33, 1.5, 0.12, 0.018], [0.4, 1.2, 0.14, 0.016], [0.42, 1.02, 0.16, 0.03]], GOLD),
      tube([[0, 1.75, 1.18, 0.02], [0.24, 1.8, 0.8, 0.017], [0.2, 1.95, 0.35, 0.014], [0, 2.02, 0.1, 0.02]], RED), tube([[0, 1.75, 1.18, 0.02], [-0.24, 1.8, 0.8, 0.017], [-0.2, 1.95, 0.35, 0.014], [0, 2.02, 0.1, 0.02]], RED), // dây cương
    ];
  },
  // Ngựa sắt của Thánh Gióng: giáp chàm ghép phiến góc cạnh, mào cam đặc như mào mũ chạm hồi văn, khiên cam trên vai. Khung xương và chỗ ngồi khớp với steed
  iron: () => {
    const head = [hull([[0.62, -0.05, 0, 0, 0], [0.6, -0.05, 0.085, 0.06, 0.08], [0.36, -0.01, 0.092, 0.09, 0.1], [0.16, 0.03, 0.13, 0.12, 0.17], [-0.08, 0.04, 0.145, 0.13, 0.2], [-0.24, 0, 0.1, 0.09, 0.12], [-0.3, 0, 0, 0, 0]], HIDE, 8, 14), ...[1, -1].map((s) => sheet(PLATE, (u, v) => [s * (0.118 + 0.05 * sin(u * 3.14)), 0.17 - 0.34 * u, 0.16 - 0.36 * v + 0.12 * (u - 0.5)], 4, 5)), // tấm che má
      ...both([[0.118, 0.115, 0.1, 0.13, 0.03], [0.128, 0.09, 0.17, 0.11, 0.045], [0.105, 0.055, 0.25, 0.02, 0.02]], EYE), ...ball(0.052, -0.01, 0.55, 0.027, EDGE), ...both([[0.07, 0.12, -0.1, 0.12, 0.06], [0.1, 0.29, -0.13, 0.085, 0.035], [0.085, 0.43, -0.06, 0, 0]], PLATE),
      foil([[0, 0.12, 0.3, 0.34, 0.12], [0, 0.17, 0.24, 0.3, 0.1], [0, 0.23, 0.16, 0.1, 0.03]], PLATE)].map((g) => g.rotateX(0.66).translate(0, 2.44, 1.45));
    const neck = spline([[1.46, 0.6, 0.34], [1.8, 0.96, 0.255], [2.14, 1.23, 0.19], [2.42, 1.4, 0.155]]), mane = spline([[2.6, 1.58, 3.02, 1.68], [2.6, 1.34, 3.12, 1.26], [2.3, 1.05, 2.84, 0.7], [1.98, 0.74, 2.42, 0.3], [1.72, 0.36, 1.86, 0.02]]);
    return [
      hull([[1.08, 1.42, 0, 0, 0], [1.02, 1.42, 0.24, 0.22, 0.26], [0.68, 1.42, 0.36, 0.33, 0.42], [0.2, 1.38, 0.36, 0.28, 0.42], [-0.35, 1.38, 0.34, 0.27, 0.34], [-0.8, 1.42, 0.37, 0.31, 0.33], [-1.12, 1.42, 0.26, 0.24, 0.26], [-1.24, 1.4, 0, 0, 0]], HIDE, 12, 16), ...head,
      ...Array.from({ length: 4 }, (_, i) => { const a = neck(i / 4 - (i ? 0.03 : 0)), b = neck((i + 1) / 4); return tube([[0, a[0], a[1], a[2] * 0.98], [0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) * 0.52], [0, b[0], b[1], b[2] * 1.2]], PLATE, false, 9, 4); }), // cổ bốn khoanh giáp úp nhau
      ...Array.from({ length: 4 }, (_, i) => { const z = -0.22 - i * 0.26; return sheet(PLATE, (u, v) => { const a = (u - 0.5) * 4, w = 0.40 + 0.055 * v - (i > 2 ? 0.2 * v * v : 0); return [sin(a) * w, 1.4 + cos(a) * w * 0.86, z - 0.34 * v]; }, 9, 2); }), // mông lợp phiến như mai tê tê
      ...[1, -1].map((s) => sheet(PLATE, (u, v) => { const a = (u - 0.5) * 2.2; return [s * (0.30 + 0.13 * cos(a)), 1.66 - 0.72 * v + 0.05 * cos(a), 0.72 + sin(a) * 0.32 * (1 - 0.3 * v)]; }, 7, 4)), ...[1, -1].map((s) => sheet(CREED, (u, v) => [s * (0.452 + 0.02 * cos((u - 0.5) * 3)), 1.68 - 0.5 * v, 0.70 + (0.5 - u) * 0.44 * (1 - 0.75 * max(0, (v - 0.62) / 0.38) ** 1.4)], 6, 10)), // khiên cam trên vai
      ...[1, -1].map((s) => sheet(CREST, (u, v) => { const [y, z, Y, Z] = mane(v), k = Math.sqrt(max(0, sin(v * 3.1416))); return [s * (0.085 - 0.03 * u) * k, y + (Y - y) * u, z + (Z - z) * u]; }, 5, 26)), sheet(CREST, (u, v) => { const [, , Y, Z] = mane(v), k = Math.sqrt(max(0, sin(v * 3.1416))); return [(u - 0.5) * 0.11 * k, Y, Z]; }, 1, 26), // mào đặc
      ...[1, -1].flatMap((s) => [leg(s * 0.2, 0.70, 1.36, s > 0 ? 0 : 0.55, [[1.46, 0.21], [1.1, 0.165, 0.03], [0.76, 0.088], [0.70, 0.112], [0.42, 0.066], [0.17, 0.074, 0.01], [0.10, 0.12, 0.04], [0, 0.125, 0.06]], HIDE, 7, 16), leg(s * 0.21, -0.80, 1.4, s > 0 ? 2.7 : 3.25, [[1.46, 0.26], [1.08, 0.205, 0.06], [0.76, 0.095, -0.12], [0.70, 0.12, -0.12], [0.42, 0.07, -0.11], [0.17, 0.076, -0.07], [0.10, 0.12, -0.04], [0, 0.125, -0.02]], HIDE, 7, 16)]),
      ...Array.from({ length: 9 }, (_, i) => { const [y, z, Y, Z] = mane(0.06 + 0.1 * i), w = ((i % 3) - 1) * 0.22; return plume(i, [w * 0.1, y + (Y - y) * 0.6, z + (Z - z) * 0.6], [w, 0.55 - 0.03 * i, -1], 1.0 + 0.55 * rnd(i), 0.34, [i % 2 ? 0.5 : -0.5, 0.85, 0.2]); }), // lửa trên mào, chỉ hiện lúc cháy
      ...Array.from({ length: 6 }, (_, i) => plume(i + 9, [0, 1.58, -1.16], [(i - 2.5) * 0.14, 0.05 - 0.22 * (i % 2), -1], 1.25 + 0.35 * rnd(i + 3), 0.34, [i % 2 ? 0.7 : -0.7, 0.7, 0])),
      sheet(RED, (u, v) => { const a = (u - 0.5) * 2.7; return [sin(a) * 0.415, 1.36 + cos(a) * 0.345, 0.32 - 0.62 * v]; }, 12, 6), hull([[0.26, 1.72, 0, 0, 0], [0.22, 1.78, 0.13, 0.12, 0.06], [0, 1.69, 0.2, 0.04, 0.06], [-0.3, 1.71, 0.2, 0.05, 0.06], [-0.42, 1.8, 0.17, 0.13, 0.06], [-0.48, 1.8, 0, 0, 0]], RED, 12, 14), ...pair([[0.33, 1.5, 0.12, 0.02], [0.41, 1.2, 0.14, 0.018], [0.43, 1.02, 0.16, 0.034]], GOLD),
      tube([[0, 1.75, 1.2, 0.022], [0.25, 1.8, 0.8, 0.02], [0.2, 1.95, 0.35, 0.016], [0, 2.02, 0.1, 0.02]], RED), tube([[0, 1.75, 1.2, 0.022], [-0.25, 1.8, 0.8, 0.02], [-0.2, 1.95, 0.35, 0.016], [0, 2.02, 0.1, 0.02]], RED),
      ...[0.3, 0.62].map((v) => { const [y, z, r] = neck(v), P = (a, q) => [cos(a) * r * q, y - 0.62 * sin(a) * r * q, z + 0.78 * sin(a) * r * q]; return sheet(GOLD, (u, w) => { const p = P(u * 3.6 - 0.23, 1.26); return [p[0], p[1] + 0.05 * w, p[2] + 0.042 * w]; }, 14, 1); }), // hai vòng cam ở cổ họng
    ];
  },
  // Lưng cao 3 m, chín ngà xoè như bàn cào ở tầm 2 m, mũi ngà cách gốc 3,9 m về phía trước
  tusker: () => [
    hull([[1.3, 2.35, 0, 0, 0], [1.2, 2.35, 0.5, 0.5, 0.52], [0.6, 2.28, 0.86, 0.75, 0.88], [-0.2, 2.2, 0.95, 0.88, 0.98], [-1, 2.16, 0.88, 0.78, 0.86], [-1.5, 2.06, 0.58, 0.52, 0.56], [-1.72, 2, 0, 0, 0]], HIDE, 34, 40), hull([[2.2, 2.42, 0, 0, 0], [2.12, 2.46, 0.34, 0.42, 0.42], [1.75, 2.62, 0.6, 0.68, 0.62], [1.35, 2.62, 0.6, 0.6, 0.58], [0.95, 2.45, 0.38, 0.36, 0.36], [0.8, 2.4, 0, 0, 0]], HIDE, 28, 26), ...ball(0.52, 2.62, 1.92, 0.055),
    ...[1, -1].flatMap((s) => [leg(s * 0.46, 0.72, 1.95, s > 0 ? 0 : 3.1, [[2.1, 0.36], [1.5, 0.31], [0.95, 0.25], [0.4, 0.245], [0.1, 0.29], [0, 0.30]]), leg(s * 0.46, -1.05, 1.9, s > 0 ? 1.6 : 4.7, [[2.0, 0.42], [1.45, 0.34], [0.92, 0.25, -0.06], [0.4, 0.24, -0.04], [0.1, 0.28], [0, 0.29]])]),
    ...Array.from({ length: 4 }, (_, k) => pair([[0.2 + 0.085 * k, 2.02 + 0.07 * k, 1.92 - 0.12 * k, 0.1], [0.34 + 0.17 * k, 1.68 + 0.04 * k, 2.62 - 0.12 * k, 0.088], [0.42 + 0.26 * k, 1.58 + 0.07 * k, 3.25 - 0.18 * k, 0.062], [0.38 + 0.33 * k, 1.95 + 0.1 * k, 3.85 - 0.28 * k, 0]], BONE)).flat(), tube([[0, 1.85, 2.1, 0.095], [0, 1.5, 2.7, 0.08], [0, 1.42, 3.3, 0.055], [0, 1.8, 3.9, 0]], BONE),
    move(sew(14, 34, TRUNK, (u, v) => [u, v, 0], false), 0, 0, 0, 0), ...[1, -1].map((s) => sheet(EAR, (u, v) => { const w = 0.72 + 0.45 * sin(u * 2.7 + 0.3); return [s * (0.56 + v * 0.62 * w), 3.02 - 1.15 * u - 0.1 * v, 1.42 - v * 0.62 * w + 0.12 * sin(u * 9) * v]; }, 14, 10)), tube([[0, 2.3, -1.66, 0.06], [0, 1.8, -1.86, 0.035], [0.05, 1.3, -1.84, 0.03], [0.05, 1.12, -1.84, 0.075], [0.05, 0.95, -1.84, 0]], HIDE),
    hull([[0.36, 3.02, 0, 0, 0], [0.3, 3.04, 0.42, 0.2, 0.1], [-0.2, 3.0, 0.56, 0.12, 0.1], [-0.72, 3.0, 0.46, 0.22, 0.1], [-0.8, 3.02, 0, 0, 0]], GOLD, 20, 18), // bành voi
  ],
  // Gà đang đá: hai chân duỗi tới trước, năm cựa bên trái, bốn cựa bên phải. Gốc ở giữa thân
  cock: () => [
    hull([[0.44, 0.12, 0, 0, 0], [0.38, 0.11, 0.14, 0.14, 0.15], [0.1, 0.02, 0.22, 0.19, 0.23], [-0.2, 0, 0.19, 0.17, 0.19], [-0.46, 0.09, 0.08, 0.08, 0.08], [-0.56, 0.13, 0, 0, 0]], HIDE, 20, 24), tube([[0, 0.1, 0.24, 0.2], [0, 0.36, 0.42, 0.125], [0, 0.58, 0.5, 0.075]], SHELL, false, 16, 18), hull([[0.68, 0.61, 0, 0, 0], [0.64, 0.62, 0.05, 0.05, 0.05], [0.53, 0.63, 0.078, 0.078, 0.072], [0.42, 0.6, 0.05, 0.05, 0.05], [0.37, 0.58, 0, 0, 0]], SHELL, 14, 12), hull([[0.86, 0.58, 0, 0, 0], [0.76, 0.605, 0.022, 0.022, 0.018], [0.66, 0.615, 0.036, 0.034, 0.03], [0.6, 0.62, 0, 0, 0]], GOLD, 10, 8), ...ball(0.07, 0.655, 0.57, 0.016),
    sheet(RED, (u, v) => [0.012 * (1 - v), 0.68 + v * (0.09 + 0.09 * Math.abs(sin(u * 9.4))) * (0.5 + sin(u * 3)), 0.66 - 0.32 * u - 0.05 * v], 20, 4), ...ball(0.03, 0.52, 0.64, 0.035, RED),
    ...Array.from({ length: 9 }, (_, i) => { const w = (i - 4) / 4, L = 1.05 + 0.25 * cos(w * 1.5); return move(sheet(PLUME, (u, v) => { const t = v * 2.3, wd = 0.15 * sin(3.14 * (0.06 + 0.94 * v) ** 0.6); return [w * (0.06 + 0.4 * v) + (u - 0.5) * wd * 0.7, 0.12 + sin(t) * 0.62 * L + (u - 0.5) * wd, -0.42 - (1 - cos(t)) * 0.48 * L]; }, 4, 18), 0, 0, i, -0.5); }), // chín lông đuôi cong
    ...[1, -1].map((s) => sheet(WING, (u, v) => { const chord = 0.62 * (1 - 0.15 * v) + 0.14 * sin(v * 3.14); return [s * (0.12 + v * 1.3), 0.12 + 0.05 * sin(u * 3.14), 0.26 + 0.2 * sin(v * 2.3) - 0.4 * v * v - u * chord]; }, 12, 22)),
    ...pair([[0.1, -0.1, 0.04, 0.085], [0.13, -0.26, 0.26, 0.045], [0.13, -0.28, 0.56, 0.03], [0.13, -0.2, 0.74, 0.03]], GOLD), ...[[-0.06, 0.02], [0, 0.05], [0.06, 0.02]].flatMap(([d, y]) => pair([[0.13, -0.2, 0.72, 0.024], [0.13 + d, -0.13 + y, 0.88, 0.016], [0.13 + d * 1.6, -0.2 + y, 0.99, 0]], GOLD)),
    ...Array.from({ length: 9 }, (_, i) => { const s = i % 2 ? -1 : 1, k = i >> 1, z = 0.24 + 0.1 * k, a = (k - 2) * 0.35; return tube([[s * 0.13, -0.28, z, 0.03], [s * (0.13 + 0.12 * sin(a)), -0.42, z + 0.1, 0.024], [s * (0.13 + 0.22 * sin(a)), -0.44, z + 0.3, 0.013], [s * (0.13 + 0.25 * sin(a)), -0.34, z + 0.46, 0]], EDGE, false, 8, 14); }),
  ],
  // Bụi tre nhổ cả gốc: gốc ở tay cầm, ngọn vươn lên +y dài 6 m
  clump: () => [
    ...Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, r = 0.27 * Math.sqrt((i + 0.5) / 15), h = 4.9 + 1.1 * rnd(i + 2), o = 0.35 + 0.6 * Math.sqrt((i + 0.5) / 15), P = (v) => [cos(a) * (r + o * v * v), h * v, sin(a) * (r + o * v * v)], w = 0.095 - 0.025 * rnd(i);
      return [tube([0, 0.33, 0.66, 1].map((v) => [...P(v), w * (1 - 0.72 * v)]), HIDE, false, 9, 30), ...Array.from({ length: 9 }, (_, j) => { const s = 0.3 + 0.7 * ((j + rnd(i * 9 + j)) / 9), [x, y, z] = P(s), b = a + j * 2.2, L = 0.75 + 0.45 * rnd(i + j * 5); return sheet(LEAF, (u, v) => { const q = sin(3.14 * v ** 0.7) * 0.115; return [x + cos(b) * L * v - sin(b) * (u - 0.5) * 2 * q, y + L * (0.42 * v - 0.75 * v * v), z + sin(b) * L * v + cos(b) * (u - 0.5) * 2 * q]; }, 2, 5); })]; }).flat(),
    sew(12, 8, ROOT, (u, v) => { const i = Math.round(u * 12) % 12, j = Math.round(v * 8), a = (i / 12) * TAU, q = sin(v * 3.1416) * (0.32 + 0.14 * rnd(i * 3 + j * 7)); return [cos(a) * q, 0.12 - 0.62 * v, sin(a) * q]; }), ...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7 + 0.3; return tube([[cos(a) * 0.25, -0.2, sin(a) * 0.25, 0.04], [cos(a) * 0.5, -0.5, sin(a) * 0.5, 0.025], [cos(a + 0.5) * 0.55, -0.85, sin(a + 0.5) * 0.55, 0]], ROOT, false, 6, 8); }),
  ],
  rock: () => [crag(0, 0, 0.6, 1, 1), crag(0.52, 0.2, 0.4, 0.66, 5), crag(-0.42, 0.42, 0.38, 0.55, 9), crag(-0.36, -0.46, 0.42, 0.72, 13), crag(0.3, -0.56, 0.34, 0.44, 17)],
  // Vách núi: một dãy đỉnh nối nhau theo trục x, dài từ -1 tới 1, cao 1
  cliff: () => Array.from({ length: 9 }, (_, i) => { const x = -0.86 + i * 0.215; return [crag(x, 0.02 * (i % 2 ? 1 : -1), 0.17, 0.8 + 0.2 * rnd(i + 3), i * 3 + 60), crag(x + 0.1, i % 2 ? 0.1 : -0.1, 0.1, 0.42 + 0.3 * rnd(i + 21), i * 5 + 90)]; }).flat(),
  // Vòng núi vây quanh, bán kính 1, các ngọn chụm vào trong
  range: () => Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * TAU, b = a + 0.24; return [crag(cos(a) * 0.96, sin(a) * 0.96, 0.30, 0.78 + 0.34 * rnd(i + 4), i * 3 + 2, -0.42), crag(cos(b) * 1.14, sin(b) * 1.14, 0.22, 0.42 + 0.2 * rnd(i + 9), i * 3 + 40, -0.2)]; }).flat(),
};
const GEO = {}, geo = (k) => (GEO[k] ??= mergeGeometries(MAKE[k]().map((g) => (g.attributes.aL ? g : move(g, 0, 0, 0, 0)))));

const VERT = NOISE + /* glsl */`
uniform float uTime,uT,uQ,uSeed,uAlt; uniform int uK; attribute float aM; attribute vec4 aL; varying vec3 vW,vN,vP; varying vec2 vT; varying float vM,vI;
vec2 rot(vec2 q,float a){ float c=cos(a),s=sin(a); return vec2(q.x*c-q.y*s,q.x*s+q.y*c); } // (y, z) quanh trục x, a âm là đưa ra trước
void main(){ vec3 p=position,n=normal; int m=int(aM+.5); vM=aM; vT=uv; vP=position; vI=aL.z;
  if(aL.w>0.){ float w=aL.z+uT,fr=step(0.,aL.y),big=uK==1?.5:1.,a=mix(.95*big*sin(w),fr>.5?-1.25:.95,uQ),b=mix(1.45*big*max(0.,sin(w+1.3)),fr>.5?1.9:.35,uQ)*smoothstep(.10,-.10,p.y-aL.w); vec2 k=vec2(aL.w,aL.y),h=aL.xy;
    p.yz=rot(rot(p.yz-k,b)+k-h,a)+h; n.yz=rot(rot(n.yz,b),a); }
  else if(aL.w<-.75){ float v=uv.y,i=aL.z; p.x+=(sin(v*5.5-uTime*15.+i*1.9)*.16+sin(v*11.-uTime*22.+i)*.05)*v; p.y+=(sin(v*4.6-uTime*12.+i*2.7)*.17+.10*v)*v; }
  else if(aL.w<-.25) p.y+=sin(uTime*18.+aL.z)*.05*uv.y;
  if(m==${TRUNK}){ float s=position.y,ds=s/12.; vec2 q=vec2(0.); float th=0.; for(int k=0;k<=12;k++){ float x=(float(k)+.5)*ds; th=mix(1.42+.35*x-2.5*x*x*x,.35-3.3*x,uQ)+.16*sin(uTime*4.+x*4.)*x; if(k<12) q+=vec2(-sin(th),cos(th))*2.0*ds; } // vòi: buông xuống, hoặc cuộn ngược lên trán
    float r=.30*(1.-.70*s)*(1.+.035*sin(s*110.)),b=position.x*6.2832; vec2 up=vec2(cos(th),sin(th)); n=vec3(sin(b),up*cos(b)); p=vec3(0.,2.36,2.02)+vec3(0.,q)+n*r; vP=vec3(0.,s,0.); }
  else if(m==${EAR}){ float f=sin(uTime*7.)*uv.y; p.z+=.26*f; p.x+=sign(p.x)*.10*f; }
  else if(m==${WING}){ float s=sign(p.x),d=abs(p.x)-.12,i=min(d,.55),o=max(d-.55,0.),a=.35+.95*sin(uTime*26.),b=a+.7*sin(uTime*26.-1.1); p.x=s*(.12+i*cos(a)+o*cos(b)); p.y+=i*sin(a)+o*sin(b); n=vec3(-s*sin(a),cos(a),.12); }
  if(uK==3){ float b=uQ*.022*p.y*p.y; p.z-=b; p.y-=abs(uQ)*.004*p.y*p.y; if(m==${LEAF}) p+=vec3(sin(uTime*9.+position.y*7.),cos(uTime*8.+position.x*9.),0.)*.05*uv.y; }
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = NOISE + /* glsl */`
uniform float uTime,uFoe,uFade,uSeed,uAlt,uHot,uMist; uniform vec3 uL; uniform int uK; varying vec3 vW,vN,vP; varying vec2 vT; varying float vM,vI;
const vec3 LEAFG=vec3(1.45,.88,.28),FIRE=vec3(2.9,.86,.12),FOE=vec3(1.75,.30,.78);
float maze(vec2 p){ p-=.5; float a=abs(p.x)>abs(p.y)?(p.x>0.?0.:.5):(p.y>0.?.25:.75),r=max(abs(p.x),abs(p.y)); return smoothstep(.30,.36,abs(fract(r*5.6-a)-.5)+.02)*step(r,.47); } // hồi văn vuông
float line(float x,float w){ float d=abs(fract(x)-.5)*2.,a=fwidth(x)*2.; return smoothstep(w+a,w,1.-d); }
void main(){
  float D=distance(vW,cameraPosition); if(h21(floor(gl_FragCoord.xy))>smoothstep(uK==4?2.4:1.2,uK==4?5.:3.2,D)) discard; // sát ống kính thì tan ra
  float n1=fbm3(vP.zx*2.4+vP.y*1.7+uSeed),left=uFade-n1*1.1; if(left<0.) discard;
  vec3 V=normalize(cameraPosition-vW),N=normalize(vN); int m=int(vM+.5); if(m==${ROCK}||m==${ROOT}) N=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(N,V)<0.) N=-N;
  float nl=max(dot(N,uL),0.),nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,3.),lit=.36+1.0*nl; vec3 R=reflect(-V,N),c; float sp=pow(max(dot(R,uL),0.),30.),be=1.-abs(vT.x*2.-1.);
  vec3 sky=mix(vec3(.012,.012,.016),vec3(.95,.42,.13),exp(-abs(R.y-.08)*5.))*.5+vec3(.03,.06,.09)*max(R.y,0.); bool iron=uK==0&&uAlt<.5;
  if(m==${HIDE}||m==${PLATE}){
    if(iron){ // giáp chàm góc cạnh, khe ghép tối; cháy thì lò lửa trong bụng hắt ra các khe
      vec3 F=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(F,V)<0.) F=-F; vec3 M=normalize(mix(N,F,.85)); float d=max(dot(M,uL),0.),ham=fbm3(vP.zy*vec2(9.,14.)+vP.x*5.),s2=pow(max(dot(reflect(-V,M),uL),0.),18.); vec2 q=vec2(vT.x*4.,vT.y*7.); q.x+=.5*mod(floor(q.y),2.); vec2 f=abs(fract(q)-.5); float seam=m==${PLATE}?smoothstep(.90,.95,vT.y):smoothstep(.455,.485,max(f.x,f.y));
      c=mix(vec3(.008,.014,.034),vec3(.026,.043,.088),ham)*(.40+1.8*d)+vec3(.55,.75,1.10)*s2*(.30+ham)+mix(vec3(.004,.007,.014),vec3(.10,.17,.31),smoothstep(-.1,.95,M.y))*.32+sky*.10; if(m==${PLATE}) c=mix(c,vec3(.95,.27,.03)*(.4+1.1*nl),seam*(1.-uHot)); else c*=1.-.65*seam*(1.-uHot);
      float beat=.65+.35*sin(uTime*9.+vP.z*4.); c+=vec3(1.5,.20,.015)*uHot*smoothstep(.50,.85,ham)*.8; c=mix(c,FIRE*beat,uHot*seam*smoothstep(.22,.55,ham+.18)); c=mix(c,c*vec3(1.6,.7,.5)+vec3(.05,.008,.0),uHot*.6); }
    else if(uK==0){ c=mix(vec3(.26,.17,.12),vec3(1.02,.90,.72),smoothstep(.25,1.15,lit+.16*(n1-.4)))+vec3(.5,.42,.3)*sp*.35; c=mix(c,vec3(.62,.05,.02)*lit,smoothstep(.85,.30,vP.y+.35*n1)); c=mix(c,LEAFG*(.35+nl),step(vP.y,.10)); } // ngựa trắng ngà, bốn chân đỏ, móng vàng
    else if(uK==1){ float w=fbm3(vec2(vT.x*24.,vP.z*9.+vP.y*7.)),k=line(vP.y*3.1+w*1.6+vP.z,.16); c=mix(vec3(.085,.080,.085),vec3(.30,.275,.26),w)*(.35+1.1*nl)-vec3(.03)*k; float bl=smoothstep(.62,.58,abs(vP.z+.18))*step(1.55,vP.y); // tấm phủ lưng sơn son in mặt trống
      vec2 g=vec2(vP.z+.18,(vP.y-2.25)*1.05); float r=length(g),a=atan(g.y,g.x),pat=max(max(step(r,.10+.20*pow(abs(cos(a*6.)),4.)),step(abs(r-.40),.022)),max(step(abs(r-.48),.012),step(.555,abs(vP.z+.18)))); pat=max(pat,step(abs(vP.y-1.64),.05)); c=mix(c,mix(vec3(.50,.030,.014)*lit,LEAFG*(.35+.9*nl+sp),pat),bl);
      float fh=smoothstep(.36,.33,length(vec2(vP.x,vP.y-2.72)))*step(1.9,vP.z); float fr2=length(vec2(vP.x,vP.y-2.72)); c=mix(c,LEAFG*(.30+.9*nl+sp)*(.55+.45*step(.35,abs(fract(fr2*11.)-.5)*2.)),fh); }
    else if(uK==3){ float nd=vP.y*2.3+vI,f=fract(nd),e=min(f,1.-f); c=mix(vec3(.42,.27,.05),vec3(1.22,.86,.22),smoothstep(.2,1.1,lit))*(.8+.35*vn(vec2(vT.x*14.,floor(nd)*3.))); c=mix(c,vec3(.10,.26,.05)*lit,step(.72,vn(vec2(vT.x*18.,floor(nd)+3.)))*.8); c=mix(c,vec3(.10,.055,.015),smoothstep(.055,.02,e)); c+=vec3(1.1,.9,.45)*smoothstep(.10,.06,abs(f-.10))*.35*lit; c=mix(c,vec3(.03,.015,.01),smoothstep(1.3,.1,vP.y)*.75); } // tre đằng ngà vàng óng, gốc cháy đen vì lửa ngựa
    else { vec2 q=vec2(vT.x*14.,vP.z*13.); q.x+=.5*mod(floor(q.y),2.); float d=length(vec2(fract(q.x)-.5,(fract(q.y)-.1)*.8)),rim=smoothstep(.10,.02,abs(d-.46)); c=mix(vec3(.16,.018,.010),vec3(.62,.11,.03),h21(floor(q)))*lit*(.6+.6*smoothstep(.5,.1,d))+LEAFG*rim*.28*lit; }
  } else if(m==${SHELL}){ float st=vn(vec2(vT.x*46.,vT.y*3.)); c=mix(vec3(.62,.20,.03),vec3(1.5,.86,.20),st)*lit+LEAFG*sp*.5; } // cườm cổ gà vàng rực
  else if(m==${MANE}){ float n=fbm3(vec2(vT.x*3.+vI*3.7,vT.y*3.6-uTime*(iron?5.:1.2))),e=abs(vT.x-.5)*2.;
    if(iron&&uHot<.3){ if(vI<8.5||.96-vT.y-.35*e*vT.y-.3*vn(vec2(vT.x*20.,vI))*vT.y<.05) discard; c=mix(vec3(.045,.018,.010),vec3(.34,.13,.05),vn(vec2(vT.x*26.+vI*5.,vT.y*2.)))*lit+vec3(.5,.22,.1)*fr*.4; } // đuôi nâu
    else if(iron){ float k=1.05-vT.y-.55*e+.9*(n-.45); if(k<.12) discard; c=mix(vec3(1.3,.10,.01),vec3(3.3,1.35,.28),smoothstep(.2,.85,k))+vec3(1.5,1.3,.8)*smoothstep(.85,1.25,k); } // bờm lửa
    else { if(1.02-vT.y-.30*e*vT.y-.25*vn(vec2(vT.x*22.,vI))*vT.y<.06) discard; float st=vn(vec2(vT.x*26.+vI*5.,vT.y*2.)); c=mix(vec3(.30,.012,.006),vec3(1.15,.085,.030),st)*lit+vec3(1.2,.35,.10)*fr*.5; c=mix(c,LEAFG*(.5+.8*lit),smoothstep(.62,.95,vT.y+.12*st)*.85); } } // hồng mao ngọn vàng
  else if(m==${CREST}||m==${CREED}){ // sơn cam chạm hồi văn; cháy thì lửa chạy trong nét chạm
    vec2 q=m==${CREST}?vec2(fract(vT.y*6.),fract(vT.x*1.02)):vec2(vT.x,vT.y*1.12); float k=maze(q),rib=m==${CREST}?smoothstep(.44,.48,abs(q.x-.5)):0.,rim=max(rib,smoothstep(.93,.96,max(vT.x,m==${CREED}?max(vT.y,1.-min(vT.x,vT.y)):0.)));
    c=mix(vec3(.95,.24,.018),vec3(.34,.055,.008),k*.85)*(.42+1.15*nl)+vec3(1.4,.9,.5)*sp*.6; c=mix(c,vec3(.022,.035,.075)*(.5+1.4*nl),rim); float n=fbm3(vP.zy*5.-vec2(0.,uTime*2.)); c=mix(c,mix(vec3(1.6,.22,.02),vec3(3.4,1.5,.3),k*.7+n*.5),uHot*smoothstep(.15,.5,n+.25)*(1.-rim)); }
  else if(iron&&(m==${GOLD}||m==${RED})){ vec3 b=m==${GOLD}?vec3(1.0,.30,.035):mix(vec3(.17,.060,.022),vec3(.42,.16,.05),vn(vP.zy*31.)); float ed=m==${RED}?smoothstep(.10,.07,min(min(vT.x,1.-vT.x)*1.6,min(vT.y,1.-vT.y))):0.; c=mix(b,vec3(.95,.30,.04),ed*step(vP.y,1.72))*(.35+1.1*nl)+vec3(1.2,.8,.4)*sp*.4+vec3(2.,.5,.06)*uHot*(m==${GOLD}?.6:.12); }
  else if(m==${GOLD}) c=LEAFG*(.26+.85*nl)+vec3(1.8,1.2,.5)*sp+sky*.35;
  else if(m==${RED}){ float ed=min(min(vT.x,1.-vT.x),min(vT.y,1.-vT.y)); c=vec3(.58,.030,.014)*lit+vec3(.5,.05,.02)*fr; if(uK==0&&vP.y<1.8) c=mix(c,LEAFG*(.35+.9*nl),max(smoothstep(.07,.05,ed),smoothstep(.40,.46,abs(fract(vT.x*7.)-.5)+abs(fract(vT.y*4.)-.5)-.42)*.8)); }
  else if(m==${EYE}) c=iron?mix(vec3(2.6,.85,.10),vec3(4.2,2.2,.6),uHot):mix(vec3(2.4,1.2,.22),vec3(.02),smoothstep(.72,.88,nv));
  else if(m==${BONE}){ c=mix(vec3(.30,.20,.10),vec3(.92,.80,.56),smoothstep(.2,1.15,lit))*(.8+.2*vn(vec2(vT.x*9.,vT.y*40.)))+vec3(.8,.7,.5)*sp*.4; float b=max(smoothstep(.035,.025,abs(vT.y-.36)),smoothstep(.035,.025,abs(vT.y-.50))); c=mix(c,LEAFG*(.35+.9*nl+sp),b); c+=(uFoe>.5?FOE*1.2:vec3(1.4,1.2,.5))*smoothstep(.80,1.,vT.y)*.8; }
  else if(m==${EDGE}){ c=uK==0?(iron?mix(vec3(.02,.03,.05),vec3(4.,1.5,.3),uHot):vec3(.10,.03,.02)):mix(vec3(.55,.50,.42)*lit,uFoe>.5?vec3(2.8,.55,1.35):vec3(2.6,2.1,.75),smoothstep(.15,.75,vT.y)); }
  else if(m==${LEAF}){ c=mix(vec3(.030,.075,.012),vec3(.34,.50,.10),smoothstep(.2,1.,lit+.2*n1))+vec3(.9,.8,.3)*smoothstep(.12,.02,abs(vT.x-.5))*.22; }
  else if(m==${WING}){ float f=vT.y*11.,g=abs(fract(f)-.5),tip=.80+.20*smoothstep(.5,.0,g); if(vT.x>tip) discard; float k=smoothstep(.35,.60,vT.x+.2*vT.y); c=mix(vec3(.72,.17,.035),vec3(.010,.085,.055),k)*lit+vec3(.05,.55,.34)*fr*k*.8; c=mix(c,LEAFG*(.3+.6*nl),smoothstep(.40,.47,g)*step(.2,vT.x)*.7); }
  else if(m==${PLUME}){ float e=abs(vT.x-.5)*2.; c=mix(vec3(.006,.060,.045),vec3(.02,.34,.22),.5+.5*sin(vT.y*5.+vI))*lit+vec3(.04,.60,.40)*pow(1.-nv,2.)*.8; c=mix(c,LEAFG*(.35+.7*nl),smoothstep(.72,.90,e)); }
  else if(m==${EAR}){ float e=vT.y+.08*sin(vT.x*14.); c=mix(vec3(.10,.09,.095),vec3(.42,.20,.17),smoothstep(.1,.8,e)*.8)*lit*(.8+.3*vn(vec2(vT.x*30.,vT.y*6.))); c=mix(c,LEAFG*(.35+.8*nl),smoothstep(.93,.97,vT.y)); }
  else if(m==${TRUNK}){ float w=vn(vec2(vT.x*20.,vP.y*60.)); c=mix(vec3(.085,.080,.085),vec3(.30,.27,.255),w)*(.35+1.1*nl)*(1.-.45*line(vP.y*26.,.22)); c=mix(c,LEAFG*(.3+.9*nl+sp),step(abs(fract(vP.y*5.)-.5),.10)*step(vP.y,.62)*step(.15,vP.y)); }
  else if(m==${ROOT}){ c=mix(vec3(.055,.030,.016),vec3(.21,.125,.065),n1*1.3)*(.45+1.1*nl); c*=.6+.7*vn(vP.xz*17.+vP.y*13.); c+=vec3(1.6,.42,.06)*smoothstep(.70,.86,vn(vP.xz*15.+vP.y*11.))*.35; }
  else { // núi đá vôi: vách xám sọc nước chảy, thớ ngang, cây cỏ bám trên bậc
    float h=vP.y,st=fbm3(vec2((vP.x+vP.z)*9.,h*2.2)),ly=line(h*7.+st*1.4+vP.x,.18); c=mix(vec3(.13,.135,.135),vec3(.62,.60,.52),st*1.15)*(.22+1.15*nl)*(1.-.42*ly); c*=.72+.5*vn(vec2((vP.x-vP.z)*23.,h*7.)); float up=smoothstep(.38,.70,N.y+.55*(vn(vP.xz*11.+h*7.)-.5)); c=mix(c,mix(vec3(.018,.050,.016),vec3(.13,.22,.055),vn(vP.xz*29.+h*19.))*(.45+1.2*nl),up*.9);
    vec3 v=voro(vec2((vP.x-vP.z)*3.4,h*3.6+vP.x)); float ck=smoothstep(.030,.0,v.y)*smoothstep(1.,.15,h-.25*uHot+.3*st); c=mix(c,vec3(.02),ck*.7); c+=(uFoe>.5?FOE*1.3:vec3(1.35,1.75,.42)*1.2)*ck*uHot; c*=mix(.40,1.,smoothstep(0.,.16,h)); }
  if(m!=${EYE}&&m!=${EDGE}&&!(iron&&m==${MANE})) c+=(uFoe>.5?FOE:iron?mix(vec3(.14,.28,.60),vec3(1.6,.45,.08),uHot):vec3(.95,.72,.34))*fr*(uFoe>.5?(m==${ROCK}?.5:1.):.42);
  c=mix(iron&&uHot>.3?FIRE:uFoe>.5?FOE:vec3(1.5,1.1,.42),c,smoothstep(0.,.09,left+step(1.,uFade)));
  c=mix(c,vec3(.90,.87,.80),uMist*(1.-exp(-max(D-14.,0.)*.017)*smoothstep(-.1,.75,vP.y))); // núi xa chìm vào sương như tranh thủy mặc
  gl_FragColor=vec4(c,1.); }`;

// alt 1: ngựa chín hồng mao thay cho ngựa sắt. uHot: độ rực của kẽ núi, với ngựa sắt thì 0 là sắt nguội, 1 là bốc cháy
export function fabled(kind, { foe = false, alt = 0, hot = 0.5 } = {}) {
  const v = (value) => ({ value }), o = new THREE.Mesh(geo(kind), new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG,
    uniforms: shared({ uK: v(KIND[kind]), uT: v(0), uQ: v(0), uAlt: v(alt), uHot: v(hot), uMist: v(0), uFoe: v(foe ? 1 : 0), uFade: v(1), uSeed: v(Math.random() * 9) }) }));
  o.frustumCulled = false; return o;
}
