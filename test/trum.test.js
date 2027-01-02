import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS, RULES } from '../src/sim/data.js';
import { idle, step } from '../src/sim/match.js';
import { BOSS, MOVES, boss, createRaid, inside, marks, maul, threat } from '../src/sim/trum.js';
import { createBot } from '../src/bot.js';
import { clip } from '../src/view/trum.js';
import { compose, createFlow } from '../src/view/moves.js';

const open = (ids, level = 'kho', seed = 3) => { const m = createRaid(ids, level, seed); while (m.phase === 'ready') step(m, ids.map(() => idle())); return m; };
const all = (m, fn) => m.f.slice(0, m.big).map((_, i) => ({ ...idle(), aim: { x: 0, y: 1, z: 0 }, ...fn?.(i) }));
// Bắt trùm tung đúng một đòn vào người đứng ở (x, z)
function force(m, key, x = 0, z = 4) { const b = boss(m), f = m.f[0]; Object.assign(b, { x: 0, z: 0, yaw: Math.atan2(-(x - 0), -(z - 0)), rest: 0, on: 0, act: null, snake: ['mo', 'quat', 'lan', 'siet'].includes(key) }); if (b.snake) b.stage = 3; Object.assign(f, { x, z, y: 0, vx: 0, vz: 0 }); for (let i = 0; i < 4000 && b.act?.key !== key; i++) { b.act = null; b.rest = 0; b.last = ''; b.since = 0; Object.assign(b, { x: 0, z: 0, y: 0, away: false }); Object.assign(f, { x, z, y: 0, vx: 0, vz: 0, hp: f.max, stun: 0, force: null }); m.haz = []; step(m, all(m)); } assert.equal(b.act?.key, key); }

test('trận đấu trùm tính ở đâu cũng ra như nhau, chép ra chữ rồi đọc lại vẫn đánh tiếp đúng', () => {
  const play = (cut) => { let m = createRaid(['son', 'loi', 'ly'], 'kho', 11); const B = [0, 1, 2].map((i) => createBot('kho', i + 1)); for (let t = 0; t < 2400; t++) { if (cut && t % 400 === 399) m = JSON.parse(JSON.stringify(m)); step(m, B.map((b, i) => b(m, i))); m.events = []; } return JSON.stringify(m); };
  assert.equal(play(false), play(false)); const [a, b] = [JSON.parse(play(false)), JSON.parse(play(true))]; assert.deepEqual(a, b);
});
test('đứng ngoài vệt báo thì không trúng, đứng giữa thì trúng', () => {
  for (const [key, x, z] of [['bo', 0, 4], ['quet', 0, 4], ['giam', 0, 2.6], ['mo', 0, 7]]) for (const out of [false, true]) {
    const m = open(['thuy']), f = m.f[0]; force(m, key, x, z); const hp = f.hp, T = Math.round(MOVES[key].beats[0].at * boss(m).act.slow); let seen = null;
    for (let t = 0; boss(m).act?.key === key && boss(m).act.t < T + 1; t++) { const q = marks(m).find((w) => w.left <= 20); if (q) seen = q; if (out && seen) { const away = [[11, 0], [-11, 0], [0, 11], [0, -11]].find(([a, c]) => !inside(seen, { ...f, x: a, z: c }, 0.3)); [f.x, f.z] = away; } else if (!out) { f.x = x; f.z = z; } f.vx = f.vz = 0; step(m, all(m)); }
    assert.ok(seen, `${key} không có vệt báo`); out ? assert.equal(f.hp, hp, `${key} trúng cả người đứng ngoài`) : assert.ok(f.hp < hp, `${key} không trúng người đứng giữa`);
  }
});
test('vệt báo nào cũng hiện đủ lâu để kịp tránh, kể cả mức khó nhất', () => {
  const m = open(['cao'], 'cuc', 5), B = createBot('kho', 2), first = new Map(); m.f[0].max = m.f[0].hp = 1e6; for (let t = 0; t < 60 * 200; t++) { if (t === 3000) boss(m).hp = Math.ceil(boss(m).max * 0.5); if (t === 6000) boss(m).hp = Math.ceil(boss(m).max * 0.32); step(m, [B(m, 0)]); for (const q of marks(m)) { const o = first.get(q.id) ?? { k: 0 }; o.k++; o.u = q.u; first.set(q.id, o); } }
  const full = [...first.values()].filter((o) => o.u > 0.95).map((o) => o.k).sort((a, b) => a - b); assert.ok(full.length > 20); assert.ok(full[0] >= 20, `có vệt chỉ hiện ${full[0]} nhịp`); assert.ok(full[full.length >> 1] >= 38, `thường chỉ hiện ${full[full.length >> 1]} nhịp`); // vệt ngắn nhất là nhát nối giữa một chuỗi đòn, người chơi đã được báo từ nhát đầu
});
test('đòn vàng đỡ được, đòn đỏ thì không', () => {
  const take = (key, guard, x, z) => { const m = open(['son']), f = m.f[0]; force(m, key, x, z); const hp = f.hp; let red = false; for (let t = 0; t < 200 && f.hp === hp && boss(m).act; t++) { Object.assign(f, { vx: 0, vz: 0, ...(key !== 'nhay' && { x, z }) }); f.yaw = Math.atan2(-(boss(m).x - f.x), -(boss(m).z - f.z)); step(m, all(m, () => ({ block: guard, yaw: f.yaw }))); red ||= m.events.some((e) => e.t === 'hit' && e.red); } return [hp - f.hp, red]; };
  const [a] = take('bo', false, 0, 4), [b] = take('bo', true, 0, 4); assert.ok(a > 0 && b < a * 0.8, `không đỡ ${a}, đỡ ${b}`); const [c, r] = take('nhay', false, 0, 6), [d] = take('nhay', true, 0, 6); assert.ok(r, 'nhảy dập phải là đòn đỏ'); assert.equal(c, d);
});
test('qua mỗi mốc máu trùm đổi giai đoạn, không nhảy cóc, cả đội được hồi máu', () => {
  const m = open(['ho', 'hoa']), b = boss(m); m.f[0].hp = 100; maul(m, 0, { dmg: 1e6, key: 'z' }); assert.equal(b.hp, Math.ceil(b.max * BOSS.stages[0])); for (let t = 0; t < 400 && b.stage === 1; t++) step(m, all(m)); assert.equal(b.stage, 2); assert.ok(m.f[0].hp > 100);
  for (let t = 0; t < 400 && b.invuln > 0; t++) step(m, all(m)); b.invuln = 0; maul(m, 1, { dmg: 1e6, key: 'z' }); assert.equal(b.hp, Math.ceil(b.max * BOSS.stages[1])); for (let t = 0; t < 600 && !b.snake; t++) step(m, all(m)); assert.ok(b.snake); assert.equal(b.stage, 3);
});
// Dùng bot để tung, vì mỗi tướng nhắm chiêu cuối một kiểu
const ulti = (ids, id, seed) => { const m = open(ids, 'de', seed), B = ids.map((_, i) => createBot('cuc', seed + i)), f = m.f[0]; for (const q of m.f.slice(0, m.big)) q.max = q.hp = 1e5; for (let t = 0; t < 900; t++) { if (!f.act && !f.film) f.rage = RULES.rageMax; boss(m).rest = 30; step(m, B.map((b, i) => b(m, i))); if (m.events.some((e) => e.t === 'cut' && e.by === 0 && e.id === id)) return [m, B]; } return null; };
const find = (ids, id) => { for (let s = 1; s < 7; s++) { const q = ulti(ids, id, s); if (q) return q; } assert.fail(`${id} không tung trúng chiêu cuối`); };
const KEO = ['ly']; // Hồ Ly Tinh phải bị đánh trước mới phản được, bot không dựng lại dễ
test('đánh một mình: chiêu cuối trúng thì cả trận dừng xem phim, hết phim trùm mới mất máu', () => {
  for (const id of Object.keys(KITS).filter((k) => !KEO.includes(k)).concat('mount')) { const [m] = find([id === 'mount' ? 'giong' : id], id), b = boss(m), hp = b.hp, tick = m.clock; assert.equal(m.phase, 'cut'); JSON.parse(JSON.stringify(m)); let n = 0, ult = false; while (m.phase === 'cut') { assert.equal(b.hp, hp); step(m, all(m)); n++; ult ||= m.events.some((e) => e.t === 'ult'); } assert.equal(n, RULES.cut[id]); assert.equal(m.clock, tick); if (id !== 'mount') assert.ok(ult && b.hp < hp, id); }
});
test('đông người: trận không dừng, người đang xem phim không mất máu', () => {
  const [m, B] = find(['son', 'loi', 'cao'], 'son'), f = m.f[0], b = boss(m); assert.equal(m.phase, 'fight'); assert.ok(f.film); const hp = f.hp, c = m.clock; let n = 0; while (f.film) { b.rest = 0; step(m, B.map((q, i) => q(m, i))); assert.equal(f.hp, hp); assert.ok(++n < 400); } assert.ok(m.clock > c + 200); assert.ok(f.invuln > 0);
});
test('đánh trúng nhiều thì trùm gục, lúc gục ăn đau hơn', () => {
  const m = open(['loi']), b = boss(m); let n = 0; while (!b.fall && n++ < 60) { b.hp = b.max; maul(m, 0, { dmg: 80, key: 'z' }); } assert.ok(b.fall > 0 && n > 8, `sau ${n} đòn`); const hp = b.hp; maul(m, 0, { dmg: 100, key: 'z' }); const down = hp - b.hp; b.fall = 0; const was = b.hp; maul(m, 0, { dmg: 100, key: 'z' }); assert.ok(down > (was - b.hp) * 1.3);
});
test('đồng đội ngã thì đứng cạnh cứu được, ngã hết thì thua', () => {
  const m = open(['thuy', 'ly']), [a, c] = m.f, b = boss(m); const still = () => { b.rest = 99; b.act = null; Object.assign(b, { x: 0, z: -11 }); m.haz = []; }; a.hp = 1; const kill = (f) => { f.hp = 0; f.down = 1; f.falls++; f.save = 0; }; kill(a); Object.assign(a, { x: 6, z: 6 }); Object.assign(c, { x: 7, z: 6 });
  for (let t = 0; t < BOSS.save.time + 30 && a.down; t++) { still(); step(m, all(m)); } assert.equal(a.down, 0); assert.ok(a.hp >= a.max * BOSS.save.hp - 1); kill(a); kill(c); still(); step(m, all(m)); assert.equal(m.phase, 'over'); assert.equal(m.won, false); let done = false; for (let t = 0; t < 600 && !done; t++) { step(m, all(m)); done = m.events.some((e) => e.t === 'done'); } assert.ok(done);
});
test('hạ được trùm thì báo đúng một lần', () => {
  const m = open(['cao'], 'de'), b = boss(m); b.stage = 3; b.snake = true; b.hp = 1; maul(m, 0, { dmg: 10, key: 'z' }); const seen = []; for (let t = 0; t < 600; t++) { step(m, all(m)); seen.push(...m.events.map((e) => e.t)); } assert.equal(seen.filter((t) => t === 'slain').length, 1); assert.equal(seen.filter((t) => t === 'done').length, 1); assert.ok(m.won);
});
test('đông người hơn thì trùm trâu hơn, mức khó hơn thì đau hơn', () => {
  const hp = (n, l = 'vua') => boss(createRaid(['thuy', 'hoa', 'ho', 'son'].slice(0, n), l)).max; assert.ok(hp(1) < hp(2) && hp(2) < hp(3) && hp(3) < hp(4)); const L = BOSS.levels; assert.ok(L.de.hurt < L.vua.hurt && L.vua.hurt < L.kho.hurt && L.kho.hurt < L.cuc.hurt); assert.ok(hp(1, 'de') < hp(1, 'cuc'));
});

// Màn hình thật vẽ giữa hai nhịp luật: lúc ấy có khung nhìn thấy cú húc dừng lại sớm hơn một phần nhịp, tính ra số hỏng là hình trùm mất hẳn tới hết giai đoạn
test('dáng trùm không bao giờ ra số hỏng, kể cả khi vẽ giữa hai nhịp', () => {
  const F = { name: 'chan' }, whole = (P) => Object.values(P).every((v) => typeof v !== 'number' || Number.isFinite(v));
  for (let seed = 1; seed < 9; seed++) { const m = open(['son', 'giong'], 'vua', seed), B = [createBot('kho', seed), createBot('kho', seed + 50)], flow = createFlow(); let was = '';
    for (let t = 0; t < 7200 && m.phase !== 'done'; t++) { for (const f of m.f.slice(0, 2)) f.hp = f.max; step(m, B.map((b, i) => b(m, i))); const f = m.f[m.big]; if (f.snake) break;
      for (const back of [0.97, 0.4, 0]) { const C = clip(f, f.act ? f.act.t - back : 0), name = C ? C.key + (C.sw > 0) : ''; if (name !== was) { flow.cut(); was = name; } const P = flow.step(compose(F, { walk: t, run: 0, air: 0, act: C }, t / 60), 1 / 180); assert.ok(whole(P), `${f.act?.key} nhịp ${f.act?.t} lùi ${back}`); } } }
});
test('giữ Block thì mọi đòn vàng đều nhẹ đi dù nhìn lệch, đòn đỏ thì vẫn đau nguyên', () => {
  for (const key of ['bo', 'quet', 'giam', 'lien', 'phun', 'mo', 'quat', 'nhay', 'huc', 'lan']) for (const off of [-0.9, 0, 0.9]) {
    const m = open(['son']), b = boss(m), f = m.f[0]; if (['lien', 'huc', 'phun'].includes(key)) b.stage = 2; force(m, key, 0, 4); let yellow = 0; for (let t = 0; t < 420; t++) { b.rest = 999; f.hp = f.max; step(m, [{ ...idle(), yaw: Math.atan2(-(b.x - f.x), -(b.z - f.z)) + off, block: true, aim: { x: 0, y: 1, z: 0 } }]); for (const e of m.events) if (e.t === 'hit' && e.to === 0) { if (e.red) assert.ok(!e.block, key); else if (f.stun <= 0) { yellow++; assert.ok(e.block > 0, `${key} lệch ${off} nhịp ${t}`); } } }
    if (!['nhay', 'huc', 'lan'].includes(key)) assert.ok(yellow, key);
  }
});
test('lời nhắc đếm đúng lúc đòn chạm và đúng màu', () => {
  for (const key of ['bo', 'quet', 'giam', 'mo', 'quat', 'nhay', 'lan']) { const m = open(['son']), b = boss(m), f = m.f[0]; force(m, key, 0, 5); let was = null, ok = false; for (let t = 0; t < 420 && !ok; t++) { b.rest = 999; Object.assign(f, { vx: 0, vz: 0, hp: f.max }); step(m, all(m)); const e = m.events.find((q) => q.t === 'hit' && q.to === 0); if (e) { assert.ok(was && was.left < 4, `${key} ${was?.left}`); assert.equal(!!was.red, !!e.red, key); ok = true; } was = threat(m, f); } assert.ok(ok, key); }
});
