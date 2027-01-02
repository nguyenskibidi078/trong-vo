import test from 'node:test';
import assert from 'node:assert/strict';
import { createVai } from '../src/view/vai.js';

// Ma trận của lưng: đứng ở (x, y, z), quay mặt theo yaw
const lung = (x, y, z, yaw = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y + 1.6, z, 1]; };
// Chỗ của gấu áo so với lưng, đúng như shader của Sơn Tinh tính ở giữa tấm
const gau = (o, t) => [o.duoi[0] + o.bay[2], o.duoi[1] + 0.03 * o.bay[0], o.duoi[2] - 0.13 * o.bay[0] + Math.sin(6 - t * 2.6 - o.gio * 0.5) * 0.05];
// Chạy một kịch bản way(t) => [x, y, z, yaw, tốc độ] ở fps khung mỗi giây, bắt đầu từ giờ t0
function chay(way, fps, sec = 3, t0 = 400) {
  const S = createVai(), ra = []; let v = 0; for (let i = 0; i <= sec * fps; i++) { const t = i / fps, [x, y, z, yaw, toc] = way(t); v += (toc - v) * (1 - Math.exp(-9 / fps)); const o = S.step(lung(x, y, z, yaw), [v, 0, 0], t0 + t); ra.push({ t, w: gau(o, t0 + t).map((q, c) => q + [x, y, z][c]), g: gau(o, t0 + t), tho: structuredClone(o) }); } return ra;
}
// Giật là vận tốc của gấu trong sân đổi phắt giữa hai khung: m/giây. Cách tính cũ ra 12 ở 60 hình, 27 ở 144 hình
const giat = (r, fps) => { let m = 0; for (let i = 2; i < r.length; i++) m = Math.max(m, Math.hypot(...[0, 1, 2].map((c) => r[i].w[c] - 2 * r[i - 1].w[c] + r[i - 2].w[c])) * fps); return m; };
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const chayDung = (t) => { const v = 7 * (ss(0.5, 0.65, t) - ss(1.6, 1.75, t)); return [0, 0, 7 * Math.min(1.1, Math.max(0, t - 0.57)), 0, v]; };

test('bứt tốc rồi phanh: gấu áo không nhảy, dù trận đã đánh bao lâu và máy vẽ bao nhiêu hình', () => {
  for (const fps of [20, 30, 60, 144]) for (const t0 of [1, 400, 3000]) { const g = giat(chay(chayDung, fps, 3, t0), fps); assert.ok(g < 2, `${fps} hình/giây, giờ ${t0}: ${g.toFixed(1)} m/giây`); }
});
test('máy chậm và máy nhanh thấy tấm áo bay như nhau', () => {
  const A = chay(chayDung, 30), B = chay(chayDung, 120); A.forEach((a, i) => { const b = B[i * 4]; assert.ok(Math.hypot(...a.g.map((v, c) => v - b.g[c])) < 0.08, `lệch ở ${a.t}`); });
});
test('đang chạy mà dừng: áo bay quá một chút rồi mới về, sau hai giây thì yên', () => {
  const r = chay(chayDung, 60, 4), luc = r.filter((q) => q.t > 1 && q.t < 1.5).map((q) => q.tho.duoi[2]), sau = r.filter((q) => q.t > 1.65 && q.t < 2.6).map((q) => q.tho.duoi[2]); assert.ok(Math.min(...luc) < -0.12); assert.ok(Math.max(...sau) > 0.02); assert.ok(Math.abs(r.at(-1).tho.duoi[2]) < 0.02);
});
test('dịch chuyển tức thời và đổi cảnh phim không quất tung áo', () => {
  const S = createVai(); for (let i = 0; i < 30; i++) S.step(lung(0, 0, 0), [0, 0, 0], i / 60); const o = S.step(lung(12, 3, -9, 2), [6, 0, 0], 0.5); assert.ok(Math.hypot(...o.duoi) < 0.05); assert.equal(o.bay[0], 6);
});
test('xoay nhanh, lướt, rơi: gấu luôn ở quanh lưng, không chui vào chân', () => {
  const r = chay((t) => [20 * ss(0.5, 0.9, t), 4 * Math.max(0, Math.sin(t * 3)), 0, 9 * ss(1, 1.5, t), 5], 30, 4); for (const q of r) { assert.ok(Math.abs(q.tho.duoi[0]) <= 0.62 && q.tho.duoi[2] >= -0.75 && q.tho.duoi[2] < 0.7, `${q.tho.duoi}`); assert.ok(q.tho.duoi.every(Number.isFinite)); }
});
