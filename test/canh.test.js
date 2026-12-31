import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, idle, step } from '../src/sim/match.js';
import { RULES, TICK } from '../src/sim/data.js';
import { createRoll } from '../src/net/roll.js';
import { CANH, showOf } from '../src/view/canh.js';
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
test('mỗi tướng có màn đều đủ ba phần, có tiếng, và màn ra sân ngắn', () => {
  for (const [id, c] of Object.entries(CANH)) { assert.ok(c.vao <= 3.4 && c.mung <= 5.5, id); assert.equal(typeof c.ha, 'function'); assert.ok(c.cau); for (const k of ['vao', 'mung']) { assert.ok(c.phim[`${id}:${k}`]); assert.ok(CUTS[`${id}:${k}`].cues.length > 2); } }
  assert.equal(showOf('thuy', 'thuy'), 2 * Math.round(CANH.thuy.vao * TICK));
});
test('lớp vết thương tìm thấy đủ mốc để ghép vào cách tô của tướng', () => { assert.ok(vaDuoc({ jade: skinMat({}) })); });
