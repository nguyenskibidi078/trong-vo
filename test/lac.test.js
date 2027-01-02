import test from 'node:test';
import assert from 'node:assert/strict';
import { idle, step } from '../src/sim/match.js';
import { KITS, RULES } from '../src/sim/data.js';
import { fight, run, tap } from './helpers.js';

const K = KITS.lac, hits = (ev) => ev.filter((e) => e.t === 'hit'), giu = (key, n) => (t) => ({ [key]: t < n });

test('hình xăm rồng: trúng đòn thì sáng thêm một khúc, đủ khúc thì rồng xuống kiếm, bỏ đó thì tắt dần', () => {
  const m = fight('lac', 'son', [0, 0, 2]); m.f[1].hp = m.f[1].max = 1e6; let day = 0;
  const ev = run(m, 400, () => ({ atk: !m.f[0].rong })); day = ev.filter((e) => e.t === 'rong').length;
  assert.equal(day, 1); const d = hits(ev).slice(0, K.xam.max); assert.equal(d.length, K.xam.max); assert.ok(d.every((e) => e.dmg <= Math.max(...K.basic.dmg)), 'rồng chưa xuống kiếm thì chưa đau hơn');
  const n = fight('lac', 'son', [0, 0, 2]); run(n, 60, giu('atk', 20)); const co = n.f[0].khuc; assert.ok(co > 0 && co < K.xam.max); run(n, K.xam.keep + K.xam.fade * K.xam.max + 10); assert.equal(n.f[0].khuc, 0);
});

test('rồng nằm trên kiếm: cùng một nhát mà xa hơn và đau hơn, hết giờ thì thôi', () => {
  const nhat = (rong, dist) => { const m = fight('lac', 'son', [0, 0, dist]); m.f[0].rong = rong; return hits(run(m, 40, tap('atk'))).map((e) => e.dmg)[0] ?? 0; };
  const gan = nhat(0, 2), xa = RULES.atk.range + RULES.body + 0.4; assert.equal(nhat(200, 2), Math.round(gan * K.xam.more)); assert.equal(nhat(0, xa), 0); assert.ok(nhat(200, xa) > 0);
});

test('Ba Khúc Ngư Tinh: ba nhát để lại ba đường nứt rồi cả ba cùng phụt lửa, hất người đứng trên lên', () => {
  const m = fight('lac', 'son', [0, 0, 3]); m.f[1].hp = m.f[1].max = 1e5; const ev = run(m, 120, tap('z')), d = hits(ev).map((e) => e.dmg);
  assert.equal(ev.filter((e) => e.t === 'fire').length, 3); assert.equal(ev.filter((e) => e.t === 'land' && e.kind === 'khe').length, 1); assert.deepEqual(d.slice(0, 3), K.z.dmg); assert.ok(d.at(-1) >= K.z.burst);
});

test('Khối Sắt Nung: trúng thì kẹt trong người, chạy đâu cũng nổ; trượt thì nằm sân, tránh ra là thoát', () => {
  const m = fight('lac', 'son', [0, 0, 7]); m.f[1].hp = m.f[1].max = 1e5;
  const ev = run(m, 130, tap('x'), (t) => ({ side: t > 30 ? 1 : 0 })), d = hits(ev).map((e) => e.dmg); assert.equal(d.length, 2, JSON.stringify(d)); assert.ok(d[1] > d[0]);
  const n = fight('lac', 'son', [0, 0, 7], [4, 0, 0]), e2 = run(n, 160, (t) => ({ x: t === 0, aim: { x: 0, y: 0, z: 0 } })); assert.ok(e2.some((e) => e.t === 'land' && e.kind === 'lo')); assert.equal(hits(e2).length, 0);
});

test('Hóa Rồng: chạm địch thì quấn rồi hiện ra phía sau lưng, không chạm ai thì chỉ là một cú lao', () => {
  const m = fight('lac', 'son', [0, 0, 6]); m.f[1].hp = m.f[1].max = 1e5; const z0 = m.f[1].z, a0 = m.f[0].z, ev = run(m, 90, tap('c')); assert.ok(ev.some((e) => e.t === 'quan')); assert.equal(hits(ev).length, 2); assert.ok(Math.sign(m.f[0].z - m.f[1].z) !== Math.sign(a0 - z0), 'phải ra sau lưng');
  const n = fight('lac', 'son', [0, 0, 20]), e2 = run(n, 90, tap('c')); assert.ok(!e2.some((e) => e.t === 'quan')); assert.equal(hits(e2).length, 0); assert.equal(n.f[0].act, null);
});

test('Trăm Nhát: càng giữ càng dồn dập, thả ra thì thành con rồng chạy tới mép sân rồi nổ', () => {
  const m = fight('lac', 'son', [0, 0, 20]), T = []; let t = 0; const ev = []; for (; t < 260; t++) { step(m, [{ ...idle(), v: t < 200 }, idle()]); for (const e of m.events) { ev.push(e); if (e.t === 'slice' && e.kind === 'tram') T.push(t); } }
  assert.equal(T.length, K.v.n); assert.ok(T[1] - T[0] > T.at(-1) - T.at(-2)); assert.ok(ev.some((e) => e.t === 'gom')); assert.ok(ev.some((e) => e.t === 'land' && e.kind === 'rong'));
  const it = fight('lac', 'son', [0, 0, 20]), e2 = run(it, 200, giu('v', 30)); const u = (q) => q.find((e) => e.t === 'fire' && e.key === 'v' && e.n).u; assert.ok(u(e2) < u(ev), 'chém ít thì rồng nhẹ hơn');
});

test('trạng thái của Lạc Long Quân chép ra chữ rồi đọc lại thì đánh tiếp y hệt, để online tua lại được', () => {
  for (const key of 'zxcv') { const m = fight('lac', 'son', [0, 0, 4]), go = (q, n, from) => { for (let t = from; t < from + n; t++) step(q, [{ ...idle(), [key]: t < 40, atk: t > 90 }, { ...idle(), fwd: 0.5 }]); }; go(m, 25, 0); const k = JSON.parse(JSON.stringify(m)); go(m, 160, 25); go(k, 160, 25); assert.equal(JSON.stringify(k), JSON.stringify(m), key); }
});
