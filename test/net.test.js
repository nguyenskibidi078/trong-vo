import test from 'node:test';
import assert from 'node:assert/strict';
import { createBot } from '../src/bot.js';
import { createMatch } from '../src/sim/match.js';
import { createRoll, MAX } from '../src/net/roll.js';

const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 2 ** 32;
// Hai máy, mỗi máy một bot, nối qua mạng giả: trễ một chiều lag nhịp, dao động jit, rớt gói loss (kênh thật gửi lại gói rớt nên ở đây gói rớt đến muộn)
function duel(a, b, { lag = 2, jit = 0, loss = 0, seed = 1, sec = 400, hook } = {}) {
  const R = rng(seed), wire = [[], []], seen = [[], []], S = [0, 1].map((me) => ({ me, bot: createBot('kho', seed * 7 + me), acc: 0, late: 0, stall: 0 })); let now = 0;
  const post = (to) => (p) => wire[to].push({ at: now + lag + R() * jit + (R() < loss ? 12 + lag * 2 : 0), p: JSON.stringify(p) });
  S.forEach((s) => { s.roll = createRoll(a, b, s.me, post(1 - s.me), 3); });
  for (; now < sec * 60 && !S.every((s) => s.end); now++) for (const s of S) {
    wire[s.me] = wire[s.me].filter((w) => { if (w.at > now) return true; s.roll.recv(JSON.parse(w.p)); return false; });
    if (s.end) continue; hook?.(s, now); s.roll.settle(); s.acc += s.roll.pace; while (s.acc >= 1) { s.acc--; if (s.roll.ready) s.roll.advance(s.bot(s.roll.m, s.me)); else s.stall++; }
    for (const e of s.roll.take()) { if (['hit', 'cut', 'round', 'done'].includes(e.t)) seen[s.me].push(`${e.t} ${e.by ?? ''} ${e.key ?? ''} ${e.win ?? ''} ${e.dmg ?? ''}`); if (e.t === 'done') s.end = true; }
  }
  return { S, seen, now };
}
const same = ({ S, seen }, name) => { assert.ok(S.every((s) => s.end), `${name}: trận không kết thúc`); assert.deepEqual(seen[0], seen[1], name); assert.ok(seen[0].length > 10, name); assert.deepEqual(S.map((s) => s.roll.m.winner)[0], S[1].roll.m.winner, name); };

test('mạng êm, mạng trễ và mạng rớt gói: hai máy thấy cùng một trận', () => {
  for (const [name, a, b, o] of [['êm', 'thuy', 'hoa', { lag: 1 }], ['trễ 100 ms', 'hoa', 'ho', { lag: 6, jit: 3 }], ['rớt 8%', 'ho', 'thuy', { lag: 3, jit: 4, loss: 0.08 }], ['cùng nhân vật', 'ho', 'ho', { lag: 3, jit: 2 }]]) { const r = duel(a, b, o); same(r, name); assert.equal(r.S[1].roll.fixes, 0, `${name}: phải khớp mà không cần sửa`); }
});
test('một máy tính lệch thì được kéo về theo chủ phòng trong hai giây', () => {
  let at = 0, back = 0; duel('thuy', 'ho', { lag: 3, sec: 12, hook: (s, now) => { if (s.me !== 1) return; if (now === 300) { s.roll.m.f[0].hp -= 50; s.roll.m.f[0].x += 0.5; at = now; } if (at && !back && s.roll.fixes) back = now; } });
  assert.ok(back && back - at < 120, `sửa sau ${back - at} nhịp`);
});
test('mất mạng thì đứng chờ, có lại thì đánh tiếp', () => {
  const box = []; const A = createRoll('thuy', 'hoa', 0, (p) => box.push(p), 3), B = createRoll('thuy', 'hoa', 1, (p) => A.recv(p), 3), press = { fwd: 1, side: 0, yaw: 0, aim: { x: 0, y: 1, z: 0 } };
  for (let i = 0; i < 200; i++) { A.settle(); if (A.ready) A.advance(press); } assert.equal(A.m.tick, MAX);
  for (let i = 0; i < 300; i++) { box.splice(0).forEach((p) => B.recv(p)); for (const s of [A, B]) { s.settle(); if (s.ready) s.advance(press); } } assert.ok(A.m.tick > 250 && B.m.tick > 250);
});
test('gói tin hỏng từ máy kia không làm vỡ trận', () => {
  const A = createRoll('thuy', 'hoa', 1, () => {}, 3), bad = [{}, { i: 'x' }, { i: [null, [NaN, 'a', {}, Infinity]], k: 0, n: 0 }, { s: '{', n: 1 }, { s: '{"tick":1}', n: 1 }, { i: [[255, 9e9, -9e9, 1, 1, 1, 1]], k: 2, a: 1e9, d: 'z' }];
  for (let i = 0; i < 40; i++) { A.recv(bad[i % bad.length]); A.settle(); if (A.ready) A.advance({ fwd: 0, side: 0, yaw: 0, aim: null }); }
  assert.ok(A.m.f.every((f) => Number.isFinite(f.x + f.y + f.z + f.hp)) && Number.isFinite(A.ping));
});
test('hai người cùng nhân vật thì xuất phát ở hai phía', () => { const [p, q] = createMatch('ho', 'ho').f; assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 15); });
