import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, damage, idle, soften, step } from '../src/sim/match.js';
import { createBot } from '../src/bot.js';
import { RULES, TICK } from '../src/sim/data.js';
import { createRoll } from '../src/net/roll.js';
import { CANH, showOf } from '../src/view/canh.js';
import { MA, goi } from '../src/view/goi.js';
import { skinMat } from '../src/view/heroes.js';
import { vaDuoc } from '../src/view/vet.js';

globalThis.Worker ??= class { postMessage() {} terminate() {} };
const { CUTS } = await import('../src/view/sound.js');
const press = { ...idle(), z: true };
test('màn ra sân: không ai bấm thì diễn đủ, rồi vào hiệp 1 như thường, không ai xê dịch', () => {
  const m = createMatch('thuy', 'hoa', 50), at = m.f.map((f) => [f.x, f.z]); for (let i = 0; i < 50; i++) { assert.equal(m.phase, 'ready'); step(m, [idle(), idle()]); }
  assert.equal(m.show, 0); assert.equal(m.phaseT, RULES.ready); assert.deepEqual(m.f.map((f) => [f.x, f.z]), at); for (let i = 0; i < RULES.ready; i++) step(m, [idle(), idle()]); assert.equal(m.phase, 'fight');
});
test('bỏ qua màn ra sân: một người bấm thì chưa, cả hai bấm mới vào hiệp, và phím ấy không thành ra đòn', () => {
  const m = createMatch('thuy', 'hoa', 300); step(m, [press, idle()]); step(m, [idle(), idle()]); assert.ok(m.show > 0); step(m, [idle(), press]); assert.equal(m.show, 0);
  for (let i = 0; i <= RULES.ready; i++) step(m, [idle(), press]); assert.equal(m.phase, 'fight'); assert.equal(m.f[1].act, null);
});
test('online: hai máy bỏ qua ở hai lúc khác nhau vẫn vào hiệp cùng một nhịp', () => {
  const box = [[], []], S = [0, 1].map((me) => createRoll('thuy', 'hoa', me, (p) => box[1 - me].push([p, 6]), 2, 240)), start = [0, 0];
  for (let t = 0; t < 400; t++) S.forEach((R, me) => { for (const q of box[me].splice(0)) if (q[1]-- > 0) box[me].push(q); else R.recv(q[0]); R.settle(); if (R.ready) R.advance(t === (me ? 90 : 30) ? press : idle()); if (!R.m.show && !start[me]) start[me] = R.m.tick; });
  assert.ok(start[0] > 80 && start[0] < 130, String(start)); assert.ok(Math.abs(start[0] - start[1]) <= 24); const [a, b] = S.map((R) => R.m); assert.equal(a.phase, 'fight'); assert.equal(a.phase, b.phase); assert.ok(Math.abs(a.clock + a.tick - b.clock - b.tick) < 2);
});
test('mỗi tướng có màn đều đủ ba phần, có tiếng, và màn ra sân ngắn', async () => {
  for (const [id, c] of Object.entries(CANH)) { await goi(id); const g = MA[id].canh; assert.deepEqual([c.vao, c.mung, c.cau], [g.vao, g.mung, g.cau], `${id}: bảng SO trong canh.js phải khớp với tệp của tướng, lệch thì hai máy online lệch nhịp`); }
  for (const [id, c] of Object.entries(CANH)) { assert.ok(c.vao <= 3.4 && c.mung <= 5.5, id); assert.equal(typeof c.ha, 'function'); assert.ok(c.cau); for (const k of ['vao', 'mung']) { assert.ok(c.phim[`${id}:${k}`]); assert.ok(CUTS[`${id}:${k}`].cues.length > 2); } }
  assert.equal(showOf('thuy', 'thuy'), 2 * Math.round(CANH.thuy.vao * TICK));
});
test('lớp vết thương tìm thấy đủ mốc để ghép vào cách tô của tướng', () => { assert.ok(vaDuoc({ jade: skinMat({}) })); });
test('Block gặp màn ra sân: bấm Block cũng là bỏ qua, giữ sẵn nút vào hiệp thì chỉ được đỡ thường', () => {
  const hold = { ...idle(), block: true }, m = createMatch('thuy', 'hoa', 300); step(m, [hold, hold]); assert.equal(m.show, 0); for (let i = 0; i <= RULES.ready + 1; i++) step(m, [hold, hold]);
  assert.equal(m.phase, 'fight'); for (const f of m.f) { assert.ok(f.guard > 0); assert.ok(soften(f) < 1); }
});
test('Block gặp cú hạ gục: đỡ thường mà hết máu thì vẫn thua hiệp, thôi giơ đỡ; perfect thì còn sống', () => {
  for (const [n, dead] of [[30, true], [3, false]]) { const m = createMatch('hoa', 'thuy'), run = (k, b) => { for (let i = 0; i < k; i++) step(m, [idle(), { ...idle(), block: b, aim: { x: m.f[0].x, y: 1, z: m.f[0].z } }]); }; run(RULES.ready + 1, false); m.f[0].wins = RULES.wins - 1; m.f[1].hp = 5; run(n, true);
    damage(m, 0, { dmg: 100, stun: 20, key: 'z' }); run(1, true); assert.equal(m.phase, dead ? 'over' : 'fight'); assert.equal(m.f[1].guard > 0, !dead); assert.equal(m.f[0].wins, dead ? RULES.wins : RULES.wins - 1); }
});
test('online đủ bộ: có màn ra sân, hai máy biết Block, mạng trễ, vẫn ra cùng một trận', () => {
  let good = 0; for (const [a, b] of [['ly', 'ho'], ['thuy', 'loi'], ['cao', 'ly']]) { let now = 0; const box = [[], []], R = [0, 1].map((me) => createRoll(a, b, me, (p) => box[1 - me].push({ at: now + 5 + (now % 3), p: JSON.parse(JSON.stringify(p)) }), 1, showOf(a, b))), bots = [createBot('cuc', 5), createBot('cuc', 6)], skip = [40, 95], hand = { ...idle(), block: true };
  for (; now < 4000; now++) R.forEach((r, i) => { box[i] = box[i].filter((q) => { if (q.at > now) return true; r.recv(q.p); return false; }); r.settle(); if (r.ready) r.advance(r.m.show ? (now === skip[i] ? hand : idle()) : bots[i](r.m, i)); r.take(); });
  for (let k = 0; k < 40; k++) R.forEach((r, i) => { box[i].splice(0).forEach((q) => r.recv(q.p)); r.settle(); r.nudge(); });
  const [p, q] = R.map((r) => [r.m.show, r.m.round, ...r.m.f.map((f) => [f.wins, f.stats.perfect, f.stats.dealt])]); assert.deepEqual(p, q); assert.equal(p[0], 0); good += p[2][1] + p[3][1]; assert.equal(R[1].fixes, 0, 'khớp mà không cần sửa'); }
  assert.ok(good > 0, 'phải có trận có perfect');
});
