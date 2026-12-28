import test from 'node:test';
import assert from 'node:assert/strict';
import { createTuner } from '../src/view/tuner.js';

// Máy giả: mỗi khung mất cpu ms cộng gpu ms nhân số điểm, làm tròn lên nhịp màn hình
function phone(cost, sec = 40, hz = 60, want) {
  let s = 1.25; const tune = createTuner(() => s, (k) => { s = Math.min(1.25, Math.max(0.6, s * k)); }, want), seen = []; let t = 0, i = 0;
  while (t < sec * 1000) { const raw = Math.max(1, Math.ceil(cost(s, t) / (1000 / hz) - 1e-6)) * (1000 / hz); tune(i++ % 50 === 7 ? 95 : raw); t += raw; seen.push(s); } return { s, seen, raw: cost(s, t) };
}
test('máy khoẻ thì giữ nguyên độ nét, dù thỉnh thoảng có một khung khựng', () => assert.equal(phone(() => 9).s, 1.25));
test('máy yếu thì hạ dần tới khi đủ nhanh', () => { const r = phone((s) => 3 + 22 * s * s); assert.ok(r.s < 1 && r.raw < 17, `${r.s} ${r.raw}`); });
test('máy nóng lên giữa trận thì hạ lúc đó', () => { const r = phone((s, t) => (t < 15000 ? 10 : 24) * (s / 1.25) ** 2); assert.ok(r.seen[300] === 1.25 && r.s < 1.25); });
test('nghẽn không phải do phần vẽ thì trả lại độ nét', () => assert.ok(Math.abs(phone(() => 33).s - 1.25) < 1e-9));
test('hạ một nấc chưa đủ để lọt nhịp màn hình thì hạ tiếp, đừng vội trả lại', () => { const r = phone((s) => 3 + 18.5 * s * s); assert.ok(r.s < 1 && r.raw < 17, `${r.s} ${r.raw}`); });
test('người chơi chọn 30 hình một giây thì 33 ms là đủ nhanh, không hạ độ nét', () => { assert.equal(phone(() => 12, 40, 30, 33.4).s, 1.25); assert.ok(phone((s) => 5 + 30 * s * s, 40, 60, 33.4).s < 1.25); });
