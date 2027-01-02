import test from 'node:test';
import assert from 'node:assert/strict';
import { createBot } from '../src/bot.js';
import { createBand, decode, encode } from '../src/net/band.js';
import { findCode, linkTo, newCode } from '../src/net/nhom.js';
import { findCode as findDuel } from '../src/net/room.js';

const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 2 ** 32;
// Cả đội cùng đánh qua mạng giả. lag: trễ một chiều của từng khách (nhịp), jit: dao động, loss: rớt gói phím; gói thường thì tới muộn nhưng đúng thứ tự
export function raid(ids, { lag = [2, 2, 2], jit = 0, loss = 0, seed = 1, sec = 300, level = 'vua', bot = 'vua', hook } = {}) {
  const R = rng(seed), wire = ids.map(() => []), box = [], S = ids.map((_, me) => ({ me, bot: createBot(bot, seed * 7 + me), acc: 0, stall: 0, out: 0, seen: [], deep: 0 })); let now = 0, bytes = 0;
  const post = (me) => (to, p, fast) => { const far = lag[(me || to) - 1], at = now + far + R() * jit, L = wire[to]; if (S[me].cut || S[to].cut) { if (fast) return; } if (fast) { const b = encode({ g: 1, ...p }); if (me === 0) bytes += b.byteLength + 60; if (R() >= loss) L.push({ at, b, me }); } else { const was = Math.max(0, ...L.filter((w) => w.s && w.me === me).map((w) => w.at)); L.push({ at: Math.max(was, at + (R() < loss ? 12 + far * 2 : 0)), s: JSON.stringify(p), me }); } };
  S.forEach((s) => { s.net = createBand(ids, level, seed, s.me, post(s.me)); });
  for (; now < sec * 60 && !S.every((s) => s.end || s.off); now++) for (const s of S) {
    hook?.(s, now, S); if (s.off) continue; const due = wire[s.me].filter((w) => w.at <= now).sort((a, b) => a.at - b.at); wire[s.me] = wire[s.me].filter((w) => w.at > now); if (!s.cut) for (const w of due) s.net.recv(w.b ? decode(w.b) : JSON.parse(w.s), w.me);
    if (s.cut) continue; s.net.settle(); s.deep = Math.max(s.deep, s.net.lag); if (s.end) { s.net.nudge(); } else { s.acc += s.net.pace; while (s.acc >= 1) { s.acc--; if (s.net.ready) s.net.advance(s.bot(s.net.m, s.me)); else { s.stall++; s.net.nudge(); } } }
    for (const e of s.net.take()) { if (['down', 'raise', 'topple', 'slain', 'round', 'done', 'left'].includes(e.t)) s.seen.push([e.t, e.by, e.win].join()); if (e.t === 'done') s.end = s.net.m.won; if (e.t === 'done' && s.end === undefined) s.end = false; if (s.end === false) s.end = 'thua'; }
  }
  return { S, now, kbs: bytes / 1024 / (now / 60) };
}
const same = ({ S }, name) => { const live = S.filter((s) => !s.off), n = Math.min(...live.map((s) => s.seen.length)); for (const s of live) assert.deepEqual(s.seen.slice(0, n), live[0].seen.slice(0, n), `${name}: máy ${s.me}`); assert.ok(n > 0, name); };
const level = (S) => { const live = S.filter((s) => !s.off), t = live.map((s) => s.net.m.tick); return Math.max(...t) - Math.min(...t); };

test('hai, ba, bốn máy cùng thấy một trận, kể cả mạng trễ và rớt gói', () => {
  for (const [name, ids, o] of [['hai người êm, đánh tới hết trận', ['son', 'ly'], { lag: [1], level: 'de' }], ['ba người lệch nhau', ['cao', 'hoa', 'loi'], { lag: [3, 9], jit: 3, sec: 45 }], ['bốn người rớt gói', ['thuy', 'ho', 'giong', 'son'], { lag: [2, 5, 8], jit: 3, loss: 0.08, sec: 45, level: 'kho' }]]) {
    const r = raid(ids, o); same(r, name); if (process.env.NOI) console.log(name, r.S.map((s) => `chờ ${s.stall} sửa ${s.net.fixes} sâu ${s.deep}`), r.kbs.toFixed(1), 'KB/s', r.now, r.S[0].seen.length);
    if (!o.sec) assert.ok(r.S.every((s) => s.end), `${name}: trận không kết thúc`); assert.ok(r.S.every((s) => s.net.fixes < 2), `${name}: phải sửa lệch quá nhiều lần`); assert.ok(r.S.every((s) => s.stall < 60), `${name}: đứng chờ quá lâu`); assert.ok(level(r.S) < 30, name); assert.ok(r.kbs < 60, `${name}: tốn ${r.kbs} KB/s`);
  }
});
test('một máy tính lệch thì được kéo về theo chủ phòng trong ba giây', () => {
  const still = () => ({ fwd: 0, side: 0, yaw: 0, aim: { x: 0, y: 1, z: 0 } }); let at = 0, back = 0; // đứng yên thì không có gì để tua lại, nên chỗ lệch không tự hết
  raid(['thuy', 'loi'], { lag: [3], sec: 14, hook: (s, now) => { s.bot = still; if (s.me !== 1) return; if (now === 400) { s.net.m.f[2].hp -= 500; at = now; } if (at && !back && s.net.fixes) back = now; } });
  assert.ok(back && back - at < 180, `sửa sau ${back - at} nhịp`);
});
test('một người rớt mạng sáu giây thì cả đội vẫn đánh, nối lại là vào tiếp đúng trận', () => {
  let stall = 0, fixed = 0; const r = raid(['son', 'cao', 'ly'], { lag: [2, 4], sec: 34, level: 'de', hook: (s, now, S) => { if (now === 500 && s.me === 1) s.cut = true; if (now === 860 && s.me === 0) { S[1].cut = false; S[0].net.back(1); stall = S[2].stall; } if (now === 1300) fixed = S[1].net.fixes; } });
  assert.ok(stall < 30, 'người còn lại phải đứng chờ'); assert.ok(level(r.S) < 30, `lệch ${level(r.S)} nhịp`); const t = Math.min(...r.S.map((s) => s.net.m.tick)); assert.ok(t > 1800); assert.ok(fixed >= 1); assert.equal(r.S[1].net.fixes, fixed, 'nối lại rồi mà vẫn còn lệch'); assert.ok(!r.S[0].net.m.f[1].left);
});
test('có người bỏ trận thì những người còn lại đánh tiếp và trùm nhẹ máu đi', () => {
  let was = 0; const r = raid(['son', 'cao', 'ly'], { lag: [2, 4], sec: 20, hook: (s, now, S) => { if (now === 500 && s.me === 0) { was = S[0].net.m.f[3].max; S[1].off = true; S[0].net.drop(1); } } });
  same(r, 'bỏ trận'); for (const k of [0, 2]) { const m = r.S[k].net.m; assert.ok(m.f[1].left); assert.ok(m.f[3].max < was); assert.ok(m.tick > 1000); }
});
test('gói tin hỏng không làm vỡ trận', () => {
  const bad = [null, {}, 7, 'x', { r: 'x' }, { r: [[1, 0, [null, [NaN, 'a', {}]]]], a: [1e9, -5, 'q'], n: 'z' }, { s: '{', i: 0, k: 1, n: 1 }, { s: '{"tick":1}', i: 0, k: 1, n: 1, l: [] }, { want: 1 }, { h: 'x', n: 'y' }, { r: [[9, 0, [[1, 2, 3]]]], a: [], n: 3 }], press = { fwd: 1, side: 0, yaw: 0, aim: null };
  for (const me of [0, 1]) { const A = createBand(['thuy', 'hoa'], 'vua', 3, me, () => {}); for (let i = 0; i < 90; i++) { A.recv(bad[i % bad.length], 1 - me); A.settle(); if (A.ready) A.advance(press); } assert.ok(A.m.f.every((f) => Number.isFinite(f.x + f.hp))); }
  assert.equal(decode(new ArrayBuffer(4)), null); assert.equal(decode('x'), null); const p = { g: 3, w: 2, n: 900, d: 1.5, x: 4, a: [1, 2, 3], r: [[1, 7, [[513, 1, -1, 0.5, 2, 3, 4]]]] }; assert.deepEqual(decode(encode(p)), p);
});
test('mã phòng đấu trùm bảy số, không lẫn với phòng đấu hai người', () => {
  for (let i = 0; i < 50; i++) { const c = newCode(); assert.match(c, /^\d{7}$/); assert.equal(findCode(c), c); assert.equal(findDuel(c), null); } const link = linkTo('1234567', new URL('https://x.y/g/')); assert.equal(link, 'https://x.y/g/#trum=1234567'); assert.equal(findCode(link), '1234567'); assert.equal(findDuel(link), null); assert.equal(findCode('472 918'), null); assert.equal(findCode('#phong=472918'), null);
});
