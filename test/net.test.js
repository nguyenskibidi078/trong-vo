import test from 'node:test';
import assert from 'node:assert/strict';
import { createBot } from '../src/bot.js';
import { createMatch } from '../src/sim/match.js';
import { MAX, createRoll, decode, dongGoi, encode, holdFor, moGoi, pack } from '../src/net/roll.js';
import { ICE } from '../src/net/relay.js';
import { findCode, linkTo, newCode, openRoom } from '../src/net/room.js';
import { EventEmitter } from 'node:events';

const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 2 ** 32;
// Hai máy, mỗi máy một bot, nối qua mạng giả: trễ một chiều lag nhịp, dao động jit, rớt gói loss. Gói phím rớt là mất hẳn, gói trạng thái đến muộn, như hai đường truyền thật
function duel(a, b, { lag = 2, jit = 0, loss = 0, seed = 1, sec = 400, hold = holdFor((lag * 2 + jit) * 16.67), hook } = {}) {
  const R = rng(seed), wire = [[], []], seen = [[], []], S = [0, 1].map((me) => ({ me, bot: createBot('kho', seed * 7 + me), acc: 0, late: 0, stall: 0 })); let now = 0;
  const post = (to) => (p) => { const lost = R() < loss; if (!p.i) wire[to].push({ at: now + lag + R() * jit + (lost ? 12 + lag * 2 : 0), p: JSON.stringify(p) }); else if (!lost) wire[to].push({ at: now + lag + R() * jit, b: encode(1, p) }); };
  S.forEach((s) => { s.roll = createRoll(a, b, s.me, post(1 - s.me), hold); });
  for (; now < sec * 60 && !S.every((s) => s.end); now++) for (const s of S) {
    wire[s.me] = wire[s.me].filter((w) => { if (w.at > now) return true; s.roll.recv(w.b ? decode(w.b) : JSON.parse(w.p)); return false; });
    if (s.end) { s.roll.nudge(); continue; } hook?.(s, now); s.roll.settle(); s.acc += s.roll.pace; while (s.acc >= 1) { s.acc--; if (s.roll.ready) s.roll.advance(s.bot(s.roll.m, s.me)); else { s.stall++; s.roll.nudge(); } }
    for (const e of s.roll.take()) { if (e.t === 'hit') s.shown = (s.shown ?? 0) + e.dmg; if (['cut', 'round', 'done'].includes(e.t)) seen[s.me].push(`${e.t} ${e.by ?? ''} ${e.key ?? ''} ${e.win ?? ''} ${e.dmg ?? ''}`); if (e.t === 'done') s.end = true; }
  }
  return { S, seen, now };
}
const same = ({ S, seen }, name, slip = 0.08) => { assert.ok(S.every((s) => s.end), `${name}: trận không kết thúc`); assert.deepEqual(seen[0], seen[1], name); assert.ok(seen[0].length > 2, name); const real = S.map((s) => s.roll.m.f[0].stats.dealt + s.roll.m.f[1].stats.dealt); assert.equal(real[0], real[1], name);
  S.forEach((s, i) => assert.ok(Math.abs(s.shown / real[i] - 1) < slip, `${name}: số sát thương hiện trên máy ${i} lệch ${((s.shown / real[i] - 1) * 100).toFixed(1)}%`)); }; // đòn báo ngay nên có thể đoán sai, nhưng phải hiếm: đo 72 trận, trễ 250 ms thì trận tệ nhất lệch 7%; 48 trận trễ 400 ms rớt 12% thì tệ nhất 12%

test('mạng êm, mạng trễ và mạng rớt gói: hai máy thấy cùng một trận', () => {
  for (const [name, a, b, o] of [['êm', 'thuy', 'hoa', { lag: 1 }], ['trễ 100 ms', 'hoa', 'ho', { lag: 6, jit: 3 }], ['rớt 8%', 'ho', 'thuy', { lag: 3, jit: 4, loss: 0.08 }], ['rớt 25%', 'hoa', 'thuy', { lag: 2, jit: 3, loss: 0.25 }], ['cùng nhân vật', 'ho', 'ho', { lag: 3, jit: 2 }]]) { const r = duel(a, b, o); same(r, name); assert.equal(r.S[1].roll.fixes, 0, `${name}: phải khớp mà không cần sửa`); }
});
test('một máy tính lệch thì được kéo về theo chủ phòng trong hai giây', () => {
  let at = 0, back = 0; duel('thuy', 'ho', { lag: 3, hold: 6, sec: 12, hook: (s, now) => { if (s.me !== 1) return; if (now === 300) { s.roll.m.f[0].hp -= 50; s.roll.m.f[0].x += 0.5; at = now; } if (at && !back && s.roll.fixes) back = now; } });
  assert.ok(back && back - at < 120, `sửa sau ${back - at} nhịp`);
});
test('mất mạng thì đứng chờ, có lại thì đánh tiếp', () => {
  const box = []; const A = createRoll('thuy', 'hoa', 0, (p) => box.push(p), 1), B = createRoll('thuy', 'hoa', 1, (p) => A.recv(p), 1), press = { fwd: 1, side: 0, yaw: 0, aim: { x: 0, y: 1, z: 0 } };
  for (let i = 0; i < 200; i++) { A.settle(); if (A.ready) A.advance(press); } assert.equal(A.m.tick, MAX);
  for (let i = 0; i < 300; i++) { box.splice(0).forEach((p) => B.recv(p)); for (const s of [A, B]) { s.settle(); if (s.ready) s.advance(press); } } assert.ok(A.m.tick > 250 && B.m.tick > 250);
});
test('gói tin hỏng từ máy kia không làm vỡ trận', () => {
  const A = createRoll('thuy', 'hoa', 1, () => {}, 3), bad = [{}, { i: 'x' }, { i: [null, [NaN, 'a', {}, Infinity]], k: 0, n: 0 }, { s: '{', n: 1 }, { s: '{"tick":1}', n: 1 }, { i: [[255, 9e9, -9e9, 1, 1, 1, 1]], k: 2, a: 1e9, d: 'z' }];
  for (let i = 0; i < 40; i++) { A.recv(bad[i % bad.length]); A.settle(); if (A.ready) A.advance({ fwd: 0, side: 0, yaw: 0, aim: null }); }
  assert.ok(A.m.f.every((f) => Number.isFinite(f.x + f.y + f.z + f.hp)) && Number.isFinite(A.ping));
});
test('gói phím đóng rồi mở ra y nguyên, gói lạ thì bỏ', () => {
  const p = { n: 70000, k: 69990, a: 69991, d: 2.5, i: [[129, -1, 1, 1.25, -3.3125, 1.125, 29], [256, 1, 1, 0, 0, 1, 0], [511, -1, -1, 0, 0, 1, 0], [0, 0, 0, 0, 0, 1, 0], [1, 0, 0, -3.1416, 99, -99, 0]] }; assert.deepEqual(decode(encode(7, p)), { g: 7, ...p });
  for (const b of [null, 'x', new ArrayBuffer(3), new ArrayBuffer(40)]) assert.equal(decode(b), null);
});
test('quay mặt đúng 180 độ thì hai máy vẫn hiểu một góc, xong trận không dội gói qua lại', () => {
  for (const yaw of [Math.PI, -Math.PI, 3 * Math.PI, 1e3, Math.fround(Math.PI)]) { // máy B nhận phím trước khi tính nên không được lệch một số lẻ nào
    let B; const A = createRoll('thuy', 'hoa', 0, (p) => B.recv(p.i ? decode(encode(1, p)) : p)), box = []; B = createRoll('thuy', 'hoa', 1, (p) => box.push(p), 1);
    for (let t = 0; t < 130; t++) { A.advance({ fwd: 0, side: 0, yaw, aim: { ...A.m.f[0] } }); B.settle(); B.advance({ fwd: 0, side: 0, yaw: 0, aim: null }); box.splice(0).forEach((p) => A.recv(p)); A.settle(); } assert.equal(JSON.stringify(B.m.f[0]), JSON.stringify(A.m.f[0]), `góc ${yaw}`);
  }
  let sent = 0; const C = createRoll('thuy', 'hoa', 0, () => sent++);
  C.m.phase = 'done'; for (let i = 0; i < 20; i++) C.recv({ n: 0, k: 0, i: [], a: 0, d: 0 }); assert.equal(sent, 0);
});
test('mã phòng: gõ tay, có khoảng trắng hay dán cả link đều nhận', () => {
  for (const t of ['472918', ' 472 918 ', '472-918', 'https://a.b/trong-vo/#phong=472918', '#phong=472918']) assert.equal(findCode(t), '472918', t);
  for (const t of ['', '47291', '4729181', 'abc', 'https://a.b/123456/x']) assert.equal(findCode(t), null, t); for (let i = 0; i < 200; i++) { const c = newCode(); assert.equal(findCode(c), c); }
});
test('hai người cùng nhân vật thì xuất phát ở hai phía', () => { const [p, q] = createMatch('ho', 'ho').f; assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 15); });
test('sóng rất yếu: trận vẫn chạy, không tự làm nghẽn đường truyền', () => {
  let bytes = 0, seq = 0; const A = createRoll('thuy', 'hoa', 0, (p) => { if (p.i) { bytes += encode(1, p).byteLength + 90; seq++; } }, 3), press = { fwd: 1, side: 0, yaw: 0, aim: { x: 0, y: 1, z: 0 } }; // 90 byte: đầu gói UDP, DTLS, SCTP
  for (let i = 0; i < 600; i++) { A.recv({ n: i, k: 0, i: Array(0), a: Math.max(0, i - 20), d: 0 }); A.recv({ n: i, k: Math.max(0, i - 60), i: Array(60).fill([0, 0, 0, 0, 0, 1, 0]), a: Math.max(0, i - 20), d: 0 }); A.settle(); if (A.ready) A.advance(press); }
  assert.ok(A.m.tick > 500, 'trận phải chạy'); assert.ok(bytes * 8 / 10 < 90e3, `gửi ${(bytes * 8 / 1e4).toFixed(0)} kbps`);
  const r = duel('hoa', 'ho', { lag: 9, jit: 6, loss: 0.12, seed: 3 }); same(r, 'trễ 400 ms rớt 12%', 0.13); for (const s of r.S) assert.ok(s.stall / r.now < 0.12, `đứng ${((s.stall / r.now) * 100).toFixed(1)}% thời gian`);
});

// Mạng giả cho phòng chơi: Peer nối qua bảng tên chung, wire.up = false là hai máy không nghe thấy nhau nữa
function fakeNet(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); const names = new Map(), wire = { up: true }; let id = 0;
  class Conn extends EventEmitter { open = false; peerConnection = { createDataChannel: () => ({ readyState: 'connecting' }) }; send(d) { if (wire.up && !this.dead) setTimeout(() => this.other.emit('data', structuredClone(d)), 20); } close(quiet) { if (!this.open) return; this.open = false; this.emit('close'); if (wire.up && !quiet) setTimeout(() => this.other.close(true), 20); } }
  class Peer extends EventEmitter { constructor(name = `khach${++id}`) { super(); this.id = name; this.all = []; setTimeout(() => { names.set(name, this); this.open = true; this.emit('open'); }, 10); }
    connect(to, o) { const a = new Conn(), b = new Conn(); a.other = b; b.other = a; a.peer = to; b.peer = this.id; b.metadata = o.metadata; const host = names.get(to); this.all.push(a); if (!host) setTimeout(() => this.emit('error', { type: 'peer-unavailable' }), 5000); else if (wire.nat) a.peerConnection.remoteDescription = {}; else if (wire.up) setTimeout(() => { host.all.push(b); host.emit('connection', b); a.open = b.open = true; b.emit('open'); a.emit('open'); }, 50); return a; }
    disconnect() { if (!wire.thuc) return; this.open = false; this.disconnected = true; this.emit('disconnected'); } reconnect() { setTimeout(() => { if (!wire.up) return; this.open = true; this.disconnected = false; this.emit('open'); }, 50); } cut() { for (const c of this.all) if (c.open) c.dead = true; } destroy() { this.destroyed = true; names.delete(this.id); this.all.forEach((c) => c.close()); } }
  globalThis.Peer = Peer; globalThis.document = { createElement: () => ({}), head: { append: (s) => s.onload() } }; t.after(() => { delete globalThis.Peer; delete globalThis.document; });
  const run = async (ms) => { for (let i = 0; i < ms; i += 10) { t.mock.timers.tick(10); await null; } }, side = (code, host) => { const log = [], on = Object.fromEntries(['open', 'taken', 'link', 'back', 'msg', 'gone', 'slow', 'wait', 'fail'].map((k) => [k, (v) => log.push(k === 'msg' ? v : k === 'gone' && v ? 'gone vì mất mạng' : k)])); return { log, room: openRoom(code, host, on) }; }, cut = () => { wire.up = false; names.forEach((p) => p.cut()); };
  return { wire, run, side, cut };
}
test('rớt mạng giữa chừng thì tự nối lại, không ai bị coi là rời phòng', async (t) => {
  const { wire, run, side, cut } = fakeNet(t), H = side('123456', true); await run(100); const G = side('123456', false); await run(300); assert.deepEqual([H.log, G.log], [['open', 'link'], ['link']]);
  wire.up = false; await run(5000); wire.up = true; await run(3000); assert.deepEqual([H.log, G.log], [['open', 'link'], ['link']], 'đường cũ sống lại thì dùng tiếp');
  cut(); await run(9000); wire.up = true; await run(8000); assert.deepEqual([H.log, G.log], [['open', 'link', 'back'], ['link', 'back']], 'đường cũ chết hẳn thì gọi lại');
  H.room.send({ x: 1 }); G.room.send({ x: 2 }); await run(100); assert.deepEqual([H.log.at(-1), G.log.at(-1)], [{ x: 2 }, { x: 1 }]);
  const third = side('123456', false); await run(300); assert.equal(third.log.at(-1), 'fail', 'người thứ ba không chen vào được'); assert.equal(H.log.length, 4);
  G.room.close(); await run(200); assert.equal(H.log.at(-1), 'gone', 'đóng trang thì báo ngay'); const again = side('123456', false); await run(300); assert.deepEqual([again.log, H.log.at(-1)], [['link'], 'link']); H.room.close(); again.room.close();
});
test('chủ phòng đang mở Zalo gửi link nên game bị ngủ: khách đợi, chủ quay lại là vào', async (t) => {
  const { run, side } = fakeNet(t), G = side('246810', false); await run(20000); assert.ok(!G.log.includes('fail'), String(G.log)); assert.equal(G.log[0], 'wait');
  const H = side('246810', true); await run(9000); assert.deepEqual([G.log.at(-1), H.log.at(-1)], ['link', 'link']); await run(90000); assert.deepEqual([G.log.at(-1), H.log.at(-1)], ['link', 'link'], 'vào rồi thì đồng hồ chờ phải tắt'); G.room.close(); H.room.close();
});
test('mã sai thì cuối cùng cũng báo, không chờ mãi', async (t) => { const { run, side } = fakeNet(t), G = side('111111', false); await run(90000); assert.equal(G.log.at(-1), 'fail'); assert.equal(G.log.filter((x) => x === 'fail').length, 1); });
test('chủ phòng có trả lời mà mạng chặn nối thẳng thì báo sau nửa phút, không bảo là thiếu phòng', async (t) => { const { wire, run, side } = fakeNet(t), H = side('222222', true); await run(100); wire.nat = true; const G = side('222222', false); await run(28000); assert.deepEqual(G.log, []); await run(4000); assert.deepEqual(G.log, ['fail']); H.room.close(); });
test('danh sách máy chủ nối mạng đúng dạng, thiếu tài khoản là trình duyệt báo lỗi và hỏng cả phòng', () => {
  for (const s of ICE) for (const u of s.urls) { assert.match(u, /^(stun|turns?):[\w.-]+:\d+(\?transport=(udp|tcp))?$/); if (u.startsWith('turn')) assert.ok(s.username && s.credential, u); } assert.ok(ICE.some((s) => s.urls.some((u) => u.startsWith('turns:'))), 'mạng chỉ mở cổng web thì phải có đường TLS');
});
test('link mời chép từ máy đang làm game vẫn trỏ về bản công khai', () => {
  assert.equal(linkTo('472918', new URL('http://localhost:5321/?mo#x')), 'https://nguyenskibidi078.github.io/trong-vo/#phong=472918'); assert.equal(linkTo('472918', new URL('https://a.b/trong-vo/?fbclid=1#phong=1')), 'https://a.b/trong-vo/#phong=472918'); assert.equal(findCode(linkTo('472918', new URL('http://127.0.0.1:5321/'))), '472918');
});
test('mất mạng quá 20 giây thì thôi chờ, phòng của chủ vẫn mở', async (t) => {
  const { wire, run, side } = fakeNet(t), H = side('654321', true); await run(100); const G = side('654321', false); await run(300); wire.up = false; await run(24000); assert.deepEqual([H.log.at(-1), G.log.at(-1)], ['gone vì mất mạng', 'gone vì mất mạng']); G.room.close();
  wire.up = true; const G2 = side('654321', false); await run(300); assert.deepEqual([G2.log, H.log.at(-1)], [['link'], 'link']); H.room.close(); G2.room.close();
});

test('đoạn phím nén lại mở ra y nguyên, và nhỏ hẳn đi', () => {
  const R = rng(5); let tho = 0, nen = 0; for (let k = 0; k < 200; k++) {
    let yaw = R() * 6 - 3, x = R() * 20 - 10, z = R() * 20 - 10, b = 0; const L = Array.from({ length: 1 + Math.floor(R() * 60) }, () => { const nhay = R() < 0.03; if (R() < 0.1) b = Math.floor(R() * 512); if (R() < 0.6) { yaw += nhay ? R() * 6 - 3 : (R() - 0.5) * 0.02; x += nhay ? R() * 60 - 30 : (R() - 0.5) * 0.3; z += (R() - 0.5) * 0.3; } return pack({ jump: b & 1, dash: b & 2, atk: b & 4, z: b & 8, x: b & 16, c: b & 32, v: b & 64, f: b & 128, block: b & 256, fwd: (b % 3) - 1, side: ((b >> 2) % 3) - 1, yaw, aim: { x, y: 1, z } }); });
    const B = dongGoi(L), [q, o] = moGoi(new DataView(Uint8Array.from(B).buffer), 0, L.length); assert.deepEqual(q, L); assert.equal(o, B.length); tho += L.length * 10; nen += B.length;
  } assert.ok(nen < tho * 0.65, `${nen}/${tho}`);
  assert.deepEqual(moGoi(new DataView(new ArrayBuffer(0)), 0, 0), [[], 0]); const day = new Uint8Array(encode(1, { n: 1, k: 0, a: 0, d: 0, i: [[0, 0, 0, 0, 0, 1, 0], [1, 0, 0, 0, 0, 1, 0]] })); assert.equal(decode(day.slice(0, -1).buffer), null, 'gói cụt thì bỏ');
});
// Đường 64 kbps mỗi chiều: trước đây gói phím tự làm nghẽn đường, trận đứng hơn 80% thời gian
test('đường truyền hẹp 64 kbps: tự gửi thưa lại, trận vẫn chạy và hai máy vẫn khớp', () => {
  const R = rng(9), wire = [[], []], free = [0, 0], S = [0, 1].map((me) => ({ me, bot: createBot('kho', 50 + me), dung: 0 })); let now = 0;
  S.forEach((s) => { const to = 1 - s.me; s.roll = createRoll('ly', 'loi', s.me, (p) => { const b = p.i ? encode(1, p) : null, size = (b?.byteLength ?? JSON.stringify(p).length) + 90; if (b && free[to] - now > 20) return false; free[to] = Math.max(free[to], now) + (size * 8) / (64000 / 60); const at = free[to] + 9 + R() * 5; if (!b || R() > 0.03) wire[to].push({ at, b, p: b ? 0 : JSON.stringify(p) }); }, 5); });
  for (; now < 2400; now++) for (const s of S) { wire[s.me] = wire[s.me].filter((w) => { if (w.at > now) return true; s.roll.recv(w.b ? decode(w.b) : JSON.parse(w.p)); return false; }); s.roll.settle(); if (s.roll.ready) s.roll.advance(s.bot(s.roll.m, s.me)); else { s.dung++; s.roll.nudge(); } s.roll.take(); }
  for (const s of S) { assert.ok(s.dung < 2400 * 0.06, `đứng ${s.dung} trong 2400 nhịp`); assert.equal(s.roll.fixes, 0); }
});
test('đổi wifi sang 4G giữa trận: có mạng lại là nối ngay, không đợi', async (t) => {
  const nghe = new Set(), cu = [globalThis.addEventListener, globalThis.removeEventListener]; globalThis.addEventListener = (k, f) => { if (k === 'online') nghe.add(f); }; globalThis.removeEventListener = (k, f) => nghe.delete(f);
  const { wire, run, side, cut } = fakeNet(t); wire.thuc = true; const H = side('123456', true); await run(100); const G = side('123456', false); await run(300); assert.deepEqual([H.log, G.log], [['open', 'link'], ['link']]);
  cut(); await run(600); wire.up = true; for (const f of [...nghe]) f(); await run(1200); assert.deepEqual([H.log, G.log], [['open', 'link', 'back'], ['link', 'back']]); H.room.send({ x: 1 }); G.room.send({ x: 2 }); await run(100); assert.deepEqual([H.log.at(-1), G.log.at(-1)], [{ x: 2 }, { x: 1 }]);
  H.room.close(); G.room.close(); await run(100); assert.equal(nghe.size, 0, 'rời phòng thì thôi nghe'); [globalThis.addEventListener, globalThis.removeEventListener] = cu;
});
