import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANDS, HUB, RING, STAR, defs, frame, plate, ray, shards, split } from '../src/view/hoavan.js';

const points = (s) => [...s.matchAll(/ d="([^"]*)"/g)].flatMap((m) => [...m[1].matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((p) => [+p[1], +p[2]])), far = (p) => Math.hypot(...p);
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

test('Các vành hoa văn không đè lên nhau, chừa chỗ cho vòng báo mức tải', () => {
  const span = BANDS.map((b) => { const r = points(defs(b)).map(far); return [Math.min(...r), Math.max(...r)]; });
  assert.ok(HUB < STAR && STAR < span[0][0] - 20); assert.ok(span[0][1] < 480, `người múa ra tới ${span[0][1]}`); assert.ok(span[1][0] > 500 && span[1][1] < RING - 40, `chim ${span[1]}`); assert.ok(span[2][0] > RING + 20 && span[2][1] < 1010, `thuyền ${span[2]}`);
  for (const [i, b] of BANDS.entries()) assert.ok(b.out >= span[i][1] + 1, `${b.id} bị cắt mép`);
});

test('Hình trong cùng một vành không chạm nhau', () => {
  for (const b of BANDS) { const a = points(defs(b)).map(([x, y]) => Math.atan2(y, x) + Math.PI / 2), wide = Math.max(...a) - Math.min(...a); assert.ok(wide < (Math.PI * 2) / b.n, `${b.id}: rộng ${wide.toFixed(2)}`); }
});

test('Hai khung dáng luôn khác nhau ở từng hình, và chỉ gọi tới hình có thật', () => {
  for (const b of BANDS) {
    const ids = new Set([...defs(b).matchAll(/id="([^"]+)"/g)].map((m) => m[1])), [p, q] = [0, 1].map((k) => [...frame(b, k).matchAll(/href="#([^"]+)" transform="([^"]+)"/g)]);
    assert.equal(p.length, b.n); p.forEach((u, i) => { assert.ok(ids.has(u[1]) && ids.has(q[i][1])); assert.notEqual(u[1], q[i][1]); assert.equal(u[2], q[i][2]); });
  }
});

test('Cả mặt trống sáng hết trước khi tải xong', () => { for (const b of BANDS) assert.ok(b.lit[0] >= 0 && b.lit[0] < b.lit[1] && b.lit[1] <= 100); assert.equal(BANDS.length, 3); });

test('Chuỗi vẽ không có số hỏng', () => { const all = [plate(), ...BANDS.flatMap((b) => [defs(b), frame(b, 0)]), ray(3), split(0, 0, seeded(3)), split(700, -650, seeded(9))].join(''); assert.doesNotMatch(all, /NaN|undefined|Infinity/); });

test('Vết nứt bắt đầu đúng chỗ gõ và không chạy ra ngoài mặt trống', () => {
  for (let s = 1; s < 200; s++) { const d = split(300, -400, seeded(s)), abs = [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]); assert.deepEqual(abs[0], [300, -400]); assert.ok(abs.every((p) => far(p) <= 1001)); }
});

test('Mảnh vỡ phủ kín mặt trống, không chồng nhau', () => {
  for (let s = 1; s < 60; s++) { const list = shards(seeded(s)), area = list.reduce((t, p) => t + Math.abs(p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2, 0) / (Math.PI * 1050 ** 2); assert.ok(area > 0.93 && area < 1.03, `lần ${s}: phủ ${area}`); assert.ok(list.length <= 26); }
});

test('Phần hiện ra trước khi tải phải nhẹ: không kéo theo tệp nào của game', () => {
  const seen = new Set(), walk = (f) => { if (seen.has(f)) return; seen.add(f); for (const m of readFileSync(new URL(`../src/view/${f}`, import.meta.url), 'utf8').matchAll(/^import .* from '([^']+)'/gm)) { assert.match(m[1], /^\.\//, `${f} nhập ${m[1]}`); walk(m[1].slice(2)); } };
  walk('shell.js'); assert.deepEqual([...seen].sort(), ['hoavan.js', 'khaitrong.js', 'shell.js', 'tiengtrong.js']);
});
