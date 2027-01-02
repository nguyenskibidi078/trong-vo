import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { KITS } from '../src/sim/data.js';

const el = () => { const e = { hidden: false, innerHTML: '', after() {}, append() {} }; return e; };
// Mạng giả: Peer nối qua bảng tên chung, mỗi dây có thể cắt riêng
function world(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); const names = new Map(); let id = 0, loading = 0;
  class Conn extends EventEmitter { open = false; peerConnection = { createDataChannel: () => ({ readyState: 'connecting' }) }; send(d) { if (!this.dead) setTimeout(() => { if (!this.dead && this.other.open) this.other.emit('data', structuredClone(d)); }, 20); } close(quiet) { if (!this.open) return; this.open = false; this.emit('close'); if (!this.dead && !quiet) setTimeout(() => this.other.close(true), 20); } }
  class Peer extends EventEmitter { constructor(name = `khach${++id}`) { super(); this.id = name; this.all = []; setTimeout(() => { if (names.has(name)) return this.emit('error', { type: 'unavailable-id' }); names.set(name, this); this.open = true; this.emit('open'); }, 10); } connect(to, o) { const a = new Conn(), b = new Conn(), host = names.get(to); a.other = b; b.other = a; b.peer = this.id; b.metadata = o.metadata; this.all.push(a); if (!host) setTimeout(() => this.emit('error', { type: 'peer-unavailable' }), 500); else setTimeout(() => { host.all.push(b); host.emit('connection', b); a.open = b.open = true; b.emit('open'); a.emit('open'); }, 50); return a; } disconnect() {} destroy() { this.destroyed = true; names.delete(this.id); this.all.forEach((c) => c.close()); } }
  globalThis.Peer = Peer; globalThis.document = { title: '', createElement: () => { const e = el(); setTimeout(() => e.onload?.(), 1); loading++; return e; }, head: { append() {} }, getElementById: el, documentElement: { classList: { contains: () => false, toggle() {} } } }; t.after(() => { delete globalThis.Peer; delete globalThis.document; });
  return { names, run: async (ms) => { for (let i = 0; i < ms; i += 10) { t.mock.timers.tick(10); await null; } } };
}
test('phòng chờ: bốn người vào, người thứ năm bị từ chối, đủ sẵn sàng thì cùng vào một trận', async (t) => {
  const W = world(t); globalThis.matchMedia = () => ({ matches: false, addEventListener() {} }); const { createHoi } = await import('../src/view/hoi.js');
  const face = {}, color = Object.fromEntries(Object.keys(KITS).map((k) => [k, '#fff'])), make = (me) => { const A = { pick: { me, foe: 'hoa', level: me === 'son' ? 'kho' : 'vua' }, notes: [], games: [], stops: [], live: false }; A.hoi = createHoi({ pick: A.pick, color, face, note: (s) => A.notes.push(s), sound() {}, change() {}, playing: () => A.live, begin(ids, i, band) { A.games.push({ ids, i, band }); A.live = true; }, stop(s) { A.stops.push(s); } }); return A; };
  const H = make('son'); H.hoi.open('1234567', true); await W.run(200); const G = ['ly', 'cao', 'ho'].map(make); for (const A of G) { A.hoi.open('1234567', false); await W.run(300); } assert.ok([H, ...G].every((A) => A.hoi.linked), 'chưa nối đủ'); assert.ok(G.every((A) => A.pick.level === 'kho'), 'độ khó theo chủ phòng');
  const late = make('loi'); late.hoi.open('1234567', false); await W.run(400); assert.ok(!late.hoi.on && /đủ người/.test(late.notes.at(-1)), late.notes.at(-1));
  G[1].pick.me = 'loi'; G[1].hoi.hero(); for (const A of G) A.hoi.ready(); await W.run(200); assert.equal(H.games.length, 0, 'chủ phòng chưa sẵn sàng'); H.hoi.ready(); await W.run(200);
  const all = [H, ...G]; assert.ok(all.every((A) => A.games.length === 1)); assert.deepEqual(all.map((A) => A.games[0].i), [0, 1, 2, 3]); for (const A of all) assert.deepEqual(A.games[0].ids, ['son', 'ly', 'loi', 'ho']);
  const press = { fwd: 1, side: 0, yaw: 0.4, aim: { x: 0, y: 1, z: 0 } }, play = async (n, who = all) => { for (let i = 0; i < n; i++) { for (const A of who) { const b = A.games.at(-1).band; b.settle(); if (b.ready) b.advance(press); b.take(); } await W.run(20); } };
  await play(400); const at = all.map((A) => A.games[0].band.m.tick); assert.ok(Math.min(...at) > 350, `các máy ở nhịp ${at}`);
  // một người đóng game giữa trận: ba người kia đánh tiếp, phòng còn ba
  G[0].hoi.leave(); await W.run(100); const rest = [H, G[1], G[2]]; await play(120, rest); for (const A of rest) { assert.ok(A.games[0].band.m.f[1].left, 'người rời trận phải bị gỡ ra'); assert.equal(A.stops.length, 0); }
  for (const A of rest) { A.live = false; A.hoi.ready(); } await W.run(200); assert.ok(rest.every((A) => A.games.length === 2)); assert.deepEqual(H.games[1].ids, ['son', 'loi', 'ho']); await play(100, rest); assert.ok(rest.every((A) => A.games[1].band.m.tick > 60));
  H.hoi.leave(); await W.run(200); assert.ok([G[1], G[2]].every((A) => A.stops.length === 1 && !A.hoi.on), 'chủ phòng rời thì khách được báo');
});
