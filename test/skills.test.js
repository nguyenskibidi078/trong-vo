import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMatch, damage, idle, step } from '../src/sim/match.js';
import { KITS, RULES, canUlt } from '../src/sim/data.js';
import { doll, hole, mountUp, prey, ringOf, risen, soul, tower } from '../src/sim/skills.js';
import { createRoll } from '../src/net/roll.js';
const LATE = 18; // nhịp: người chơi ngắm trễ chừng này
import { at, fight, press, run, tap } from './helpers.js';

const lost = (m, i) => Math.round(m.f[i].max - m.f[i].hp);
const full = (m, i) => { m.f[i].rage = 100; };
const cuts = (ev) => ev.filter((e) => e.t === 'cut').length;

for (const [id, key, dist, hits] of [
  ['thuy', 'z', 12, 3], ['thuy', 'c', 8, 1],
  ['hoa', 'z', 7, 2], ['son', 'z', 12, 1], ['loi', 'z', 9, 1], ['loi', 'c', 7, 1],
]) test(`${KITS[id][key].name} trúng ${hits} lần, mỗi lần đúng sát thương trong bảng`, () => {
  const dmg = KITS[id][key].dmg * hits, foe = id === 'thuy' ? 'ho' : 'thuy', m = fight(id, foe, [0, 0, dist]);
  run(m, 200, tap(key));
  assert.equal(lost(m, 1), dmg);
  assert.equal(lost(m, 0), 0);
});

test('Vòi Bạch Tuộc: vài nhát cắt nhỏ trong lúc hút, rồi một cú nổ choáng', () => {
  const k = KITS.thuy.x, m = fight('thuy', 'ho', [0, 0, 10]), hits = run(m, 200, tap('x')).filter((e) => e.t === 'hit').map((e) => e.dmg);
  assert.deepEqual(hits, [...Array(Math.floor((k.life - k.delay - 1) / k.every)).fill(k.tick), k.dmg]);
});

test('Cá Voi Phá Sóng: húc, cõng lên cao rồi đập xuống; đòn khác không gỡ ra được, chạm trần combo thì rơi khỏi mõm cá', () => {
  const k = KITS.thuy.v, start = () => { const m = fight('thuy', 'ho', [1, 0, 12]); run(m, k.wind + k.delay + 2, tap('v')); assert.equal(lost(m, 1), k.dmg); return m; }, e = (m) => m.f[1];
  let m = start(), top = 0; damage(m, 0, { dmg: 10, stun: 5, push: [30, 0, 0], key: 'z' });
  for (let i = 0; i < k.air - 4; i++) { run(m, 1, {}, { jump: i % 2 === 0, dash: i % 2 === 0 }); top = Math.max(top, e(m).y); assert.ok(e(m).stun > 0 && e(m).force?.ride); }
  assert.ok(top > k.high - 0.2, `${top}`); run(m, 4); const x = e(m).x, z = e(m).z; assert.equal(lost(m, 1), k.dmg + 10 + k.slam); assert.equal(e(m).force, null); assert.ok(Math.abs(Math.hypot(x, z) - k.over) < 0.6, `${x} ${z}`);
  run(m, 60); assert.equal(e(m).stun, 0); assert.equal(e(m).y, 0);
  m = start(); damage(m, 0, { dmg: 900, stun: 5, key: 'z' }); assert.equal(e(m).force, null); const hp = e(m).hp; run(m, 80); assert.equal(e(m).hp, hp);
});

// Tung V rồi theo dõi người bị bắt từng nhịp
function caught(id, key, from) {
  const k = KITS[id].v, m = fight(id, id === 'ho' ? 'thuy' : 'ho', from), path = []; for (let i = 0; i < 90 && !m.f[1].force?.ride; i++) run(m, 1, i ? {} : { [key]: true }); assert.equal(lost(m, 1), k.dmg);
  while (m.f[1].force?.ride) { run(m, 1, {}, { jump: true, dash: true }); path.push({ ...m.f[1] }); } return { k, m, path, e: m.f[1] };
}


test('Giáo Xuyên Trận: một nhát thật dài, trúng mũi giáo thì đau hơn áp sát, đứng lệch sang bên thì trượt', () => {
  const k = KITS.giong.z, go = (z, x = 0) => { const m = fight('giong', 'thuy', [0, 0, z], [x, 0, 0]), ev = run(m, 40, tap('z', { aim: { x: 0, y: 1, z: -20 } })); return [lost(m, 1), ev.filter((e) => e.t === 'tip').length]; };
  assert.deepEqual([go(3), go(8), go(8, 2.2), go(k.range + 2)], [[k.dmg, 0], [k.end, 1], [0, 0], [0, 0]]);
});
test('Ngựa Sắt Đi Về: húc lúc đi, đứng chờ ở chỗ ngắm, ấn lần nữa thì húc về và lôi địch theo; ấn sớm quá thì thôi', () => {
  const k = KITS.giong.x, m = fight('giong', 'ho', [0, 0, 8]), horse = () => m.shots.find((s) => s.kind === 'steed'); run(m, k.wind, tap('x', { aim: { x: 0, y: 0, z: -6 } })); assert.ok(horse().z > m.f[0].z, 'từ sau lưng');
  run(m, 3, tap('x')); assert.ok(!horse().call); run(m, 70); assert.equal(lost(m, 1), k.dmg); assert.ok(horse().stay && Math.abs(horse().z + 6) < 0.6, `${horse().z}`); assert.equal(m.f[0].act, null);
  Object.assign(m.f[1], { x: 0, y: 0, z: 0, vx: 0, vz: 0 }); const cd = m.f[0].cd.x; run(m, 1, tap('x')); assert.ok(horse().back && m.f[0].cd.x < cd, 'gọi về không tốn thêm hồi chiêu'); run(m, 60); assert.equal(lost(m, 1), k.dmg + k.back); assert.ok(m.f[1].z > 1, `${m.f[1].z}`); assert.equal(horse(), undefined);
  const n = fight('giong', 'ho', [0, 0, 8], [15, 0, 0]); run(n, k.wind + 60, tap('x', { aim: { x: 0, y: 0, z: -6 } })); assert.ok(n.shots[0].stay); run(n, k.wait + 60); assert.deepEqual([n.shots.length, lost(n, 1)], [0, 0]); // không ai gọi thì tự về
});
test('Múa Giáo Che Thân: gạt đạn, Z không ngắt được, vòng cuối quét văng; chiêu V vẫn ngắt', () => {
  const k = KITS.giong.c, m = fight('giong', 'thuy', [0, 0, 4]); run(m, k.time + 2, tap('c')); assert.equal(lost(m, 1), k.dmg * Math.floor((k.time - 1) / k.every) + k.end); assert.equal(m.f[0].act, null);
  const n = fight('giong', 'thuy', [0, 0, 14]), ev = []; for (let t = 0; t < 60; t++) { step(n, [{ ...idle(), c: t === 24, aim: { x: 0, y: 1, z: 0 } }, { ...idle(), z: t === 0, aim: { x: 0, y: 1, z: n.f[0].z } }]); ev.push(...n.events); }
  assert.ok(ev.some((e) => e.t === 'block' && e.by === 0)); assert.equal(lost(n, 0), 0);
});
test('Ghim Giáo Ngựa Giày: giáo trúng thì địch dính chặt dưới đất, ăn đủ các lượt giày rồi mới văng; giáo trượt thì thôi', () => {
  const k = KITS.giong.v, { m, path, e } = caught('giong', 'v', [0, 0, 12]); assert.equal(path.length, k.air); assert.ok(Math.max(...path.slice(12).map((p) => p.y)) < 0.05); assert.equal(lost(m, 1), k.dmg + k.n * k.tick + k.slam); run(m, 30); assert.ok(e.z < -3, `${e.z}`);
  const n = fight('giong', 'thuy', [0, 0, 12], [4, 0, 0]); run(n, 120, tap('v', { aim: { x: 0, y: 1, z: -10 } })); assert.deepEqual([lost(n, 1), n.zones.length], [0, 0]);
});
test('lên ngựa lúc ngựa sắt còn ở ngoài sân thì chính con đó về dưới yên, không thành hai con', () => {
  const m = fight('giong', 'ho', [0, 0, 20], [20, 0, 0]); full(m, 0); run(m, 30, tap('x', { aim: { x: 0, y: 0, z: 2 } })); run(m, RULES.ult.wind + 2, tap('f')); assert.equal(m.phase, 'cut'); assert.equal(m.shots.length, 0);
});

const ride = KITS.giong.ride, mounted = (foe, ...pos) => { const m = fight('giong', foe, ...pos); mountUp(m.f[0]); return m; };
test('Lên Ngựa Bốc Cháy: hết nộ, máu và tốc độ tăng, chiêu nào cũng sẵn, địch đang tung chiêu gì thì tung tiếp', () => {
  const m = fight('giong', 'ho', [0, 0, 20]), f = m.f[0]; full(m, 0); f.hp = 500; f.cd.v = 300; const ev = run(m, RULES.ult.wind + 1, tap('f'), (t) => ({ v: t === 10 }));
  assert.deepEqual([cuts(ev), m.phase, m.cut.id, f.rage, f.hp, f.max, f.cd.v], [1, 'cut', 'mount', 0, 500 + ride.hp, KITS.giong.hp + ride.hp, 0]); run(m, RULES.cut.mount); assert.equal(m.phase, 'fight'); assert.equal(m.f[1].act.key, 'v'); assert.equal(lost(m, 1), 0);
  const far = (go) => { const n = go(); run(n, 60, { fwd: 1, aim: { x: 0, y: 1, z: -29 } }); return 20 - n.f[0].z; }; assert.ok(far(() => mounted('ho', [0, 0, 20], [20, 0, 0])) > far(() => fight('giong', 'ho', [0, 0, 20], [20, 0, 0])) * 1.2);
});
test('đang cưỡi ngựa thì đánh trúng hay trúng đòn cũng không lên nộ; hết giờ thì xuống ngựa, máu tối đa về như cũ', () => {
  const m = mounted('ho', [0, 0, 20]), f = m.f[0]; damage(m, 0, { dmg: 50, stun: 0, key: 'z' }); damage(m, 1, { dmg: 50, stun: 0, key: 'z' }); assert.equal(f.rage, 0); assert.ok(m.f[1].rage > 0);
  run(m, ride.life - 2); assert.ok(f.ride > 0); run(m, 3); assert.deepEqual([f.ride, f.max, f.hp], [0, KITS.giong.hp, KITS.giong.hp]); damage(m, 0, { dmg: 50, stun: 0, key: 'z' }); assert.ok(f.rage > 0);
});
test('hết giờ giữa lúc đang quật tre thì ngựa đợi quật xong mới tắt', () => {
  const m = mounted('thuy', [0, 0, 10]); m.f[0].ride = 20; run(m, 100, tap('v')); assert.equal(lost(m, 1), ride.v.dmg + ride.v.slam); run(m, 30); assert.equal(m.f[0].ride, 0);
});
test('Phóng Ngựa Lửa: chỉ bấm được lúc sắp hết giờ, trúng thì vào cảnh rồi trừ máu theo bảng, trượt hay trúng cũng về lại đi bộ', () => {
  const early = mounted('ho', [0, 0, 14]); run(early, 60, tap('f')); assert.ok(early.f[0].ride > 0 && !early.shots.length);
  const m = mounted('ho', [0, 0, 14]); m.f[0].ride = ride.last; let ev = []; for (let k = 0; k < 120 && m.phase === 'fight'; k++) ev = ev.concat(run(m, 1, k === 0 ? { f: true } : {}));
  assert.equal(cuts(ev), 1); assert.deepEqual([m.cut.id, m.f[0].ride, m.f[0].stats.ultHits], ['giong', 0, 1]); run(m, RULES.cut.giong); assert.deepEqual([m.phase, lost(m, 1)], ['fight', ride.f.dmg]);
  const n = mounted('ho', [0, 0, 14]); n.f[0].ride = ride.last; run(n, 120, tap('f', { aim: { x: 0, y: 1, z: 60 } })); assert.deepEqual([lost(n, 1), n.f[0].ride, n.shots.length], [0, 0, 0]);
});
test('Bó Tre Quét Giặc: ba nhát quét nửa vòng, đứng lệch hẳn sang bên vẫn trúng', () => {
  const k = ride.z, m = mounted('thuy', [0, 0, 4]); assert.deepEqual(run(m, 90, tap('z')).filter((e) => e.t === 'hit').map((e) => e.dmg), [k.dmg, k.dmg, k.end]);
  const n = mounted('thuy', [0, 0, 1], [4, 0, 0]); run(n, k.wind + 2, tap('z', { aim: { x: 0, y: 1, z: -20 } })); assert.equal(lost(n, 1), k.dmg);
});
test('Ngựa Phun Lửa: thiêu theo hướng ngắm, làm chậm; Z không ngắt được, C thì ngắt', () => {
  const k = ride.x, m = mounted('thuy', [0, 0, 8]); run(m, k.wind + 4, tap('x')); assert.equal(m.f[1].slow, k.slow); const hits = run(m, 90).filter((e) => e.t === 'hit').map((e) => e.dmg);
  assert.deepEqual(hits, [...Array(Math.floor((k.life - 1) / k.every)).fill(k.tick), k.dmg]); assert.equal(m.f[0].act, null);
  const cut = (key) => { const n = mounted('thuy', [0, 0, 8]); run(n, k.wind + 10, tap('x')); damage(n, 1, { dmg: 5, stun: 20, key }); const had = lost(n, 1); run(n, 60); return lost(n, 1) - had; }; assert.ok(cut('z') > 0); assert.equal(cut('c'), 0);
});
test('Vó Lửa: đáp đúng chỗ ngắm và giậm quanh đó', () => {
  const k = ride.c, m = mounted('thuy', [0, 0, 12]); run(m, k.time + 4, tap('c')); assert.equal(lost(m, 1), k.dmg); assert.ok(Math.hypot(m.f[0].x, m.f[0].z) < 1.2);
});
test('Nhổ Tre Đằng Ngà: quét trúng, nhấc lên cao rồi quật xuống ngay chỗ cũ; bị choáng trước khi quét thì tuột tay', () => {
  const k = ride.v, m = mounted('thuy', [0, 0, 10]), e = m.f[1]; let top = 0; run(m, 1, tap('v')); for (let i = 0; i < k.wind + k.delay + k.air + 4; i++) { run(m, 1); top = Math.max(top, e.y); }
  assert.ok(top > k.high - 0.2, `${top}`); assert.equal(lost(m, 1), k.dmg + k.slam); run(m, 8); assert.equal(e.y, 0); assert.ok(Math.hypot(e.x, e.z) < 0.6); assert.equal(m.f[0].act, null);
  const n = mounted('ho', [0, 0, 10]); run(n, k.wind + 5, tap('v')); damage(n, 1, { dmg: 0, stun: 20, key: 'z' }); run(n, 90); assert.equal(lost(n, 1), 0); assert.equal(n.zones.length, 0);
});
// ---------- Họa Sư ----------
const hitsOf = (ev) => ev.filter((e) => e.t === 'hit' && e.by === 0).map((e) => e.dmg), landed = (ev, kind) => ev.filter((e) => e.t === 'land' && e.kind === kind).length;
test('Song Hổ: tự đuổi địch từ hai bên, con sau vồ chậm hơn nên một lần né không tránh được cả hai', () => {
  const k = KITS.hoa.z, go = (b) => { const m = fight('hoa', 'thuy', [0, 0, 8]), ev = run(m, 150, tap('z'), b); return { m, ev, jump: ev.filter((e) => e.t === 'pounce').map((e) => [e.n, e.x]) }; }, a = go({}); assert.deepEqual(a.jump.map(([n]) => n), [0, 1]); assert.ok(a.jump[0][1] * a.jump[1][1] < 0, 'vồ từ hai phía'); assert.equal(a.m.shots.length, 0);
  const b = go((t) => ({ dash: t === 0 })); assert.ok(lost(b.m, 1) > 0); let at = 0; const m = fight('hoa', 'thuy', [0, 0, 8]); for (let t = 0; t < 150; t++) if (run(m, 1, t ? {} : { z: true }, { dash: at === t && t > 0, side: 1 }).some((e) => e.t === 'pounce' && e.n === 0)) at = t + 1; assert.ok(at && lost(m, 1) <= k.dmg, 'né con thứ nhất'); 
});
test('Tranh Thế Thân: hình nhân chạy tới địch, người thật tàng hình và chạy nhanh hơn; ra chiêu hay trúng đòn là lộ mặt', () => {
  const k = KITS.hoa.x, m = fight('hoa', 'thuy', [0, 0, 12]); run(m, k.wind + 20, tap('x', { side: 1 })); const f = m.f[0], q = doll(m, 0); assert.ok(f.hide > 0 && q.z < 11 && f.x > 1); assert.equal(prey(m, 0), q, 'địch chỉ thấy hình nhân');
  assert.ok(Math.hypot(f.vx, f.vz) > RULES.run * KITS.hoa.speed * 1.1); run(m, 1, { z: true }); assert.deepEqual([f.hide, prey(m, 0) === f], [0, true]);
  const n = fight('hoa', 'thuy', [0, 0, 12]); run(n, k.wind + 10, tap('x')); damage(n, 1, { dmg: 5, stun: 0, key: 'z' }); assert.equal(n.f[0].hide, 0);
});
test('Tranh Thế Thân: đánh vỡ hình nhân thì bị mực bắn choáng và mù mắt; không ai đánh thì nó tự vỡ', () => {
  const k = KITS.hoa.x, m = fight('hoa', 'thuy', [0, 0, 9]); run(m, 60, tap('x', { side: 1 })); const q = doll(m, 0); assert.ok(Math.hypot(q.x - m.f[1].x, q.z - m.f[1].z) < 4); const ev = run(m, 30, { side: 1 }, { atk: true, aim: { x: q.x, y: 1, z: q.z } });
  assert.equal(landed(ev, 'doll'), 1); assert.equal(lost(m, 1), k.dmg); assert.ok(m.f[1].blind > 0); assert.equal(doll(m, 0), undefined);
  const n = fight('hoa', 'thuy', [0, 0, 20], [20, 0, 0]), v = run(n, k.wind + k.life + 2, tap('x', { aim: { x: 0, y: 0, z: 10 } })); assert.deepEqual([landed(v, 'doll'), lost(n, 1)], [1, 0]);
});
test('Tranh Thế Thân: đạn trúng hình nhân thì mất, người thật không sao', () => {
  const m = fight('thuy', 'hoa', [0, 0, 12]); run(m, 30, {}, tap('x', { side: 1 })); const ev = run(m, 60, (t) => { const q = prey(m, 1); return { z: t === 0, aim: { x: q.x, y: 1, z: q.z } }; }, { side: 1 }); assert.equal(landed(ev, 'doll'), 1); assert.equal(lost(m, 1), 0);
});
test('Hóa Hạc: bay theo phím, đòn sát đất không tới; ấn lần nữa thì bổ xuống chỗ ngắm, để yên thì tự bổ', () => {
  const k = KITS.hoa.c, m = fight('hoa', 'thuy', [0, 0, 14]), f = m.f[0]; run(m, 40, tap('c', { fwd: 1, yaw: 0 })); assert.ok(f.y > k.high - 0.4 && f.z < 9, `${f.y} ${f.z}`); const ev = run(m, k.dive + 2, tap('c')); assert.equal(landed(ev, 'crane'), 1); assert.equal(lost(m, 1), k.dmg); assert.deepEqual([f.y, f.act], [0, null]);
  const n = fight('hoa', 'thuy', [0, 0, 12]); run(n, k.time + k.dive + 3, tap('c', { fwd: 1, yaw: 0 })); assert.equal(n.f[0].act, null); assert.equal(lost(n, 1), k.dmg);
});
test('Vẽ Rồng Điểm Mắt: đầu rồng bay theo tâm ngắm, ấn lần nữa thì cả thân nổ; bị ngắt thì rồng tự nổ', () => {
  const k = KITS.hoa.v, m = fight('hoa', 'thuy', [0, 0, 12], [8, 0, 0]), aim = { x: 8, y: 1, z: 0 }; run(m, k.wind + 1, tap('v', { aim: { x: -8, y: 1, z: 6 } })); const s = () => m.shots.find((q) => q.kind === 'dragon'), x0 = s().vx; assert.ok(x0 < 0); run(m, 50, { aim }); assert.ok(s().vx > 3 && s().p.length > 30, `${s().vx}`);
  let ev = run(m, 80, (t) => ({ aim, v: t === 40 })); assert.equal(landed(ev, 'ink'), 1); assert.ok(hitsOf(ev).includes(k.burst) || lost(m, 1) >= k.dmg); assert.equal(m.f[0].act, null);
  const n = fight('hoa', 'thuy', [0, 0, 12]); run(n, k.wind + 14, tap('v')); damage(n, 1, { dmg: 5, stun: 40, key: 'x' }); ev = run(n, 80); assert.equal(landed(ev, 'ink'), 1);
  const o = fight('hoa', 'thuy', [0, 0, 10]); assert.deepEqual(hitsOf(run(o, 120, (t) => ({ v: t === 0 || t === k.wind + 40 }))).filter((d) => d !== k.tick), [k.dmg, k.burst], 'đớp một phát, nổ một phát');
});
test('Nhất Bút: nét chém nối hai chỗ ngắm, đứng ngoài nét thì không sao', () => {
  const go = (x) => { const m = fight('hoa', 'thuy', [0, 0, 14], [x, 0, 0]); full(m, 0); return cuts(run(m, RULES.ult.wind + KITS.hoa.f.delay + 3, (t) => ({ f: t === 0, aim: { x: 0, y: 0, z: t < 5 ? 4 : -4 } }))); }; assert.deepEqual([go(0), go(6)], [1, 0]);
});

// ---------- Hố Đen ----------
test('Trăng Khuyết: vòng nở ra cắt một nhát, thu về cắt nhát nữa và lôi địch theo; địch đang né thì không sao', () => {
  const k = KITS.ho.z, m = fight('ho', 'thuy', [0, 0, 6]), ev = run(m, k.wind + k.life + 4, tap('z')), d = hitsOf(ev); assert.ok(d.includes(k.dmg) && d.includes(k.back), `${d}`); assert.ok(m.f[1].z > 0.5, `${m.f[1].z}`); assert.equal(m.shots.length, 0); assert.equal(ev.filter((e) => e.t === 'turn').length, 1);
  const n = fight('ho', 'thuy', [0, 0, 7]); run(n, k.wind + 30, tap('z', { side: 1 })); const s = n.shots[0]; assert.ok(Math.hypot(s.x - n.f[0].x, s.z - n.f[0].z) > 4); run(n, 5, { side: 1 }); assert.ok(n.shots.every((q) => Math.abs(q.y - n.f[0].y - 1) < 0.05), 'trăng đi theo người');
});
test('Miệng Vực: hút địch vào nuốt rồi nhổ về phía ngắm, nuốt luôn đạn; hụt thì thôi', () => {
  const k = KITS.ho.x, m = fight('ho', 'thuy', [0, 0, 8]), ev = run(m, k.wind + k.hold + k.keep + 6, (t) => ({ x: t < k.wind + k.hold, aim: m.zones.length ? { x: 20, y: 1, z: 8 } : { x: 0, y: 1, z: 0 } })); assert.deepEqual(hitsOf(ev), [k.bite, k.dmg]); run(m, 20); assert.ok(m.f[1].x > 5, `${m.f[1].x}`); assert.equal(m.f[1].force, null);
  const n = fight('ho', 'thuy', [0, 0, 11]), e = []; for (let t = 0; t < 100; t++) e.push(...run(n, 1, { x: true }, { z: t === 6, dash: t % 20 === 1, fwd: -1, yaw: Math.PI })); assert.ok(e.some((q) => q.t === 'eat')); assert.equal(lost(n, 0), 0);
  const o = fight('ho', 'thuy', [0, 0, 20]); run(o, k.min + 2, tap('x')); assert.equal(o.f[0].act, null); assert.equal(lost(o, 1), 0);
});
test('Miệng Vực: đang ngậm địch mà bị đánh choáng thì địch thoát ra', () => {
  const k = KITS.ho.x, m = fight('ho', 'thuy', [0, 0, 5]); for (let t = 0; t < 90 && !m.f[1].force?.ride; t++) run(m, 1, { x: true }); assert.equal(m.f[1].force.kind, 'maw'); damage(m, 1, { dmg: 5, stun: 20, key: 'x' }); run(m, 60); assert.equal(m.f[1].force, null); assert.equal(lost(m, 1), k.bite);
});
test('đang bị ngậm mà hiệp kết thúc thì rơi xuống, không kẹt lại', () => {
  const m = fight('ho', 'thuy', [0, 0, 5]); for (let t = 0; t < 90 && !m.f[1].force?.ride; t++) run(m, 1, { x: true }); m.f[0].hp = 0; run(m, 80); assert.equal(m.phase, 'over'); assert.deepEqual([m.f[1].y, m.f[1].force], [0, null]);
});
test('Lỗ Sâu: ngắm vào địch thì hiện ra sau lưng; ấn lần nữa thì về chỗ cũ, cả hai cửa cùng sập', () => {
  const k = KITS.ho.c, m = fight('ho', 'thuy', [0, 0, 6]), f = m.f[0]; run(m, k.wind + 2, tap('c')); assert.ok(f.z < m.f[1].z - 1, `${f.z}`); assert.equal(lost(m, 1), 0); assert.ok(hole(m, 0)); const cd = f.cd.c; run(m, 30); let ev = run(m, 8, tap('c')); assert.ok(f.z > 5, `${f.z}`); assert.equal(landed(ev, 'crush'), 2); assert.equal(lost(m, 1), k.dmg); assert.ok(f.cd.c < cd); assert.equal(hole(m, 0), undefined);
  const n = fight('ho', 'thuy', [0, 0, 20], [20, 0, -5]); run(n, k.wind + 2, tap('c', { aim: { x: 0, y: 1, z: -40 } })); assert.ok(Math.abs(n.f[0].z - 10) < 0.8, `${n.f[0].z}`); ev = run(n, k.life + 2); assert.equal(landed(ev, 'crush'), 1); assert.equal(hole(n, 0), undefined); // để yên thì cửa cũ tự sập
  Object.assign(n.f[0], { x: 0, y: 0, z: 28 }); n.f[0].cd.c = 0; run(n, k.wind + 2, tap('c', { aim: { x: 0, y: 1, z: 80 } })); assert.ok(Math.hypot(n.f[0].x, n.f[0].z) <= 30);
});
test('Nhật Thực: địch và đạn của địch chậm đúng một nửa, phím bấm trúng nhịp đứng yên không bị mất, hết giờ thì nổ', () => {
  const k = KITS.ho.v, on = () => { const m = fight('ho', 'thuy', [0, 0, 4]); run(m, k.wind + 2, tap('v')); return m; }, walk = (m) => { const z = m.f[1].z; run(m, 40, {}, { side: 1, yaw: Math.PI / 2 }); return Math.abs(m.f[1].z - z); }, far = walk(fight('ho', 'thuy', [0, 0, 4]));
  let m = on(); const slow = walk(m); assert.ok(slow < far * 0.56 && slow > far * 0.35, `${slow} ${far}`); assert.equal(m.f[0].lag, 0);
  for (const late of [0, 1]) { m = on(); run(m, 4 + late); run(m, 1, {}, { jump: true }); const ev = run(m, 3); assert.ok(m.f[1].y > 0 || ev.some((e) => e.t === 'jump'), `lệch ${late}`); }
  m = on(); m.shots.push({ id: 99, by: 1, kind: 'blade', x: 6, y: 1.2, z: 4, vx: 0, vy: 0, vz: -16, r: 0.8, t: 0, life: 200, dmg: 1, stun: 0 }); run(m, 20); assert.ok(Math.abs(m.shots[0].z - 4 + 16 / 6) < 0.3, `${m.shots[0].z}`);
  m = on(); const ev = run(m, k.life + 2); assert.equal(landed(ev, 'eclipse'), 1); assert.equal(lost(m, 1), k.dmg); assert.equal(m.f[1].lag, 0);
});
test('Nhật Thực: Z và đánh thường không ngắt được lúc gồng, V thì ngắt', () => {
  const start = () => { const m = fight('ho', 'thuy', [0, 0, 6]); run(m, 12, tap('v')); return m; }; let m = start(); damage(m, 1, { dmg: 30, stun: 20, key: 'z' }); damage(m, 1, { dmg: 25, stun: 20, key: 'atk' }); assert.equal(lost(m, 0), 55); assert.equal(m.f[0].stun, 0); run(m, 30); assert.ok(m.zones.some((q) => q.kind === 'eclipse'));
  m = start(); damage(m, 1, { dmg: 170, stun: 20, key: 'v' }); run(m, 60); assert.equal(m.zones.length, 0);
});
test('Chân Trời Sự Kiện: hố đen đuổi theo và lớn dần, nhưng chạy bộ thẳng một mạch thì thoát', () => {
  const k = KITS.ho.f, go = (b) => { const m = fight('ho', 'thuy', [0, 0, 20], [0, 0, 6]); full(m, 0); let r = 0, ev = []; for (let t = 0; t < 420 && m.phase === 'fight'; t++) { ev.push(...run(m, 1, t ? {} : { f: true }, b(m))); r = Math.max(r, m.shots[0]?.r ?? 0); } return [cuts(ev), r]; };
  const [hit] = go(() => ({ side: 0.3 })); assert.equal(hit, 1); const [no, r] = go((m) => { const e = m.f[1], a = Math.atan2(e.x, e.z) + 0.5; return { fwd: 1, aim: { x: Math.sin(a) * 26, y: 1, z: Math.cos(a) * 26 }, yaw: Math.atan2(-(Math.sin(a) * 24 - e.x), -(Math.cos(a) * 24 - e.z)) }; }); assert.equal(no, 0); assert.ok(r > k.r - 0.05, `${r}`);
});

// ---------- Sơn Tinh ----------
const build = (m, x, z, sx = 0, sz = -1) => { m.zones.push({ id: m.nextId++, by: 0, kind: 'wall', x, y: 0, z, sx, sz, r: 3.6, delay: 2, t: 0, life: 400, hp: KITS.son.x.hp }); run(m, 3); return m.zones.find((q) => q.kind === 'wall'); };
test('Gà Chín Cựa: bật vách núi hay vành trống thì quay đầu về phía địch, đau thêm; bật nhiều nhất hai lần', () => {
  const k = KITS.son.z, m = fight('son', 'thuy', [0, 0, 10], [6, 0, 4]); build(m, 0, -2); let ev = run(m, 90, tap('z', { aim: { x: 0, y: 1.2, z: -20 } })); assert.ok(ev.some((e) => e.t === 'bounce')); assert.deepEqual(hitsOf(ev), [k.dmg + k.more]);
  const n = fight('son', 'thuy', [0, 0, -6], [9, 0, -10]); ev = run(n, 160, tap('z', { aim: { x: 0, y: 1.2, z: -40 } })); assert.ok(ev.filter((e) => e.t === 'bounce').length <= k.n); assert.ok(hitsOf(ev)[0] > k.dmg, `${hitsOf(ev)}`); assert.equal(n.shots.length, 0);
});
test('Dời Núi: mọc trúng địch thì hất lên; chặn địch và đạn của địch, chủ nhân đi xuyên, nhảy thì qua được', () => {
  const k = KITS.son.x, m = fight('son', 'thuy', [0, 0, 12]); let top = 0; run(m, 1, tap('x')); for (let i = 0; i < 80; i++) { run(m, 1); top = Math.max(top, m.f[1].y); } assert.equal(lost(m, 1), k.dmg); assert.ok(top > 1, `${top}`);
  const n = fight('son', 'thuy', [0, 0, 6], [0, 0, -6]), w = build(n, 0, 0); run(n, 90, {}, { fwd: 1, yaw: Math.PI }); assert.ok(n.f[1].z < -0.89, `${n.f[1].z}`); run(n, 30, {}, (t) => ({ fwd: 1, yaw: Math.PI, jump: t === 0 || t === 14 })); assert.ok(n.f[1].z > 0.5, `${n.f[1].z}`);
  const o = fight('son', 'thuy', [0, 0, 8], [0, 0, -8]); build(o, 0, 0); run(o, 60, {}, tap('z')); assert.equal(lost(o, 0), 0); run(o, 40, { fwd: 1, yaw: 0 }); assert.ok(o.f[0].z < 4, 'chủ nhân không bị cản'); assert.ok(w.hp > 0);
});
test('Dời Núi: tối đa hai vách, ăn đủ đạn thì đổ, để lâu cũng đổ', () => {
  const k = KITS.son.x, m = fight('son', 'thuy', [0, 0, 20], [20, 0, 0]); for (const x of [-6, 0, 6]) { m.f[0].cd.x = 0; run(m, 40, tap('x', { aim: { x, y: 0, z: 10 } })); } assert.equal(m.zones.filter(risen).length, 2); run(m, k.life + 30); assert.equal(m.zones.length, 0);
  const n = fight('son', 'thuy', [0, 0, 12], [0, 0, -4]), w = build(n, 0, 2); w.hp = 2; run(n, 60, {}, tap('z')); assert.equal(n.zones.some(risen), false);
});
test('Ngựa Chín Hồng Mao: húc rồi ủi đi, đập được vào vách hay vành trống thì đau gấp ba', () => {
  const k = KITS.son.c, m = fight('son', 'thuy', [0, 0, 7]); run(m, k.time + k.more + 4, tap('c')); assert.equal(lost(m, 1), k.dmg); assert.ok(m.f[1].z < -4, `${m.f[1].z}`); assert.equal(m.f[0].act, null);
  const n = fight('son', 'thuy', [0, 0, 7]); build(n, 0, -5); let ev = run(n, 70, tap('c')); assert.deepEqual([hitsOf(ev), landed(ev, 'ram'), landed(ev, 'crumble')], [[k.dmg, k.slam], 1, 1]);
  const o = fight('son', 'thuy', [0, 0, -18], [0, 0, -24]); ev = run(o, 70, tap('c')); assert.deepEqual(hitsOf(ev), [k.dmg, k.slam]);
  const p = fight('son', 'thuy', [0, 0, 20], [25, 0, 0]); run(p, k.time, (t) => ({ c: t === 0, aim: t < 2 ? { x: 0, y: 1, z: 0 } : { x: 25, y: 1, z: 20 } })); assert.ok(p.f[0].x > 3, `${p.f[0].x}`);
});
test('Voi Chín Ngà: ba vòng chấn động, nhảy đúng lúc thì qua, cú thứ ba làm vách núi nổ theo', () => {
  const k = KITS.son.v, m = fight('son', 'thuy', [0, 0, 14]), aim = { x: 0, y: 0, z: 5 }, ev = run(m, 200, tap('v', { aim })); assert.equal(landed(ev, 'stomp3'), 3); assert.deepEqual(hitsOf(ev), [k.dmg, k.dmg, k.end]);
  const n = fight('son', 'thuy', [0, 0, 14]); run(n, 200, tap('v', { aim }), () => { const w = n.zones.find((q) => q.kind === 'ripple' && !q.seen && Math.hypot(n.f[1].x - q.x, n.f[1].z - q.z) - (k.wave * q.t) / 60 < 2.4); if (w) w.seen = 1; return { jump: !!w }; }); assert.equal(lost(n, 1), 0);
  const o = fight('son', 'thuy', [0, 0, 20], [0, 0, -14]); build(o, 0, -8); const v = run(o, 200, tap('v', { aim: { x: 0, y: 0, z: 9 } })); assert.ok(hitsOf(v).includes(k.burst)); assert.equal(landed(v, 'crumble'), 1);
});
test('Núi Cao Bấy Nhiêu: vòng núi khép dần giữ người bên trong, lướt né thì chui ra được', () => {
  const k = KITS.son.f, go = (b) => { const m = fight('son', 'thuy', [0, 0, 14]); full(m, 0); let out = 0, ev = []; for (let t = 0; t < RULES.ult.wind + k.delay + 3 && m.phase === 'fight'; t++) { ev.push(...run(m, 1, t ? {} : { f: true }, b(t))); const q = m.zones.find((z) => z.kind === 'cage'); if (q?.in && q.t < k.delay) out = Math.max(out, Math.hypot(m.f[1].x - q.x, m.f[1].z - q.z) - ringOf(q)); } return [cuts(ev), out]; };
  const [hit, out] = go(() => ({ side: 1, yaw: 0 })); assert.equal(hit, 1); assert.ok(out <= 0, `${out}`); assert.equal(go((t) => ({ side: 1, yaw: 0, dash: t % 24 === 12 }))[0], 0);
});
// ---------- Thiên Lôi ----------
const plant = (m, x, z) => { m.f[0].cd.x = 0; run(m, 34, tap('x', { aim: { x, y: 0, z } })); m.f[0].cd.x = 0; return m.zones.find((q) => q.kind === 'rod'); }; // cắm sẵn một cột ở x z
test('ấn sét: đòn nào trúng cũng để lại một ấn, nhiều nhất năm, để lâu thì tan, sang hiệp mới thì hết', () => {
  const k = KITS.loi.mark, m = fight('loi', 'thuy', [0, 0, 9]); run(m, 60, tap('z')); assert.equal(m.f[1].mark, 1); for (let i = 0; i < 9; i++) { m.f[1].combo.dmg = m.f[1].invuln = 0; damage(m, 0, { dmg: 1, key: 'z' }); } assert.equal(m.f[1].mark, k.max); run(m, k.life + 2); assert.equal(m.f[1].mark, 0);
  const n = fight('thuy', 'loi', [0, 0, 9]); damage(n, 0, { dmg: 10, key: 'z' }); assert.equal(n.f[1].mark, 0);
});
test('Bổ Sét: tia sét chạy ngoằn ngoèo mà vẫn tìm tới địch, nhảy lên thì qua', () => {
  const m = fight('loi', 'thuy', [0, 0, 12]), xs = []; for (let t = 0; t < 40; t++) { run(m, 1, t ? {} : { z: true }); if (m.shots[0]) xs.push(m.shots[0].x); } assert.ok(Math.max(...xs) > 0.2 && Math.min(...xs) < -0.2, `${xs}`); run(m, 40); assert.equal(lost(m, 1), KITS.loi.z.dmg);
  const n = fight('loi', 'thuy', [0, 0, 9]); run(n, 90, tap('z'), () => ({ jump: n.shots.some((s) => s.z < 4.5) })); assert.equal(lost(n, 1), 0);
});
test('Cột Thu Lôi: cắm trúng thì choáng; sét đánh gần cột thì cột giật lan; cắm cột mới thì cột cũ thu về', () => {
  const k = KITS.loi.x, m = fight('loi', 'thuy', [0, 0, 9]); run(m, 60, tap('x')); assert.equal(lost(m, 1), k.dmg);
  const n = fight('loi', 'thuy', [0, 0, 10], [4, 0, 0]); plant(n, 0, 0); assert.equal(lost(n, 1), 0); const ev = run(n, 70, tap('z', { aim: { x: 0, y: 1, z: 0 } })); assert.ok(landed(ev, 'zap') >= 1); assert.ok(hitsOf(ev).includes(k.zap), `${hitsOf(ev)}`);
  plant(n, 0, 6); run(n, 3); assert.equal(n.zones.filter((q) => q.kind === 'rod').length, 1);
});
test('Hóa Chớp: xuyên qua người địch; chạm cột của mình thì bật thêm lần nữa về phía địch', () => {
  const k = KITS.loi.c, m = fight('loi', 'thuy', [0, 0, 4]); run(m, 40, tap('c')); assert.equal(lost(m, 1), k.dmg); assert.ok(m.f[0].z < -4, `${m.f[0].z}`);
  const n = fight('loi', 'thuy', [0, 0, 6], [7, 0, 0]); plant(n, 0, 0); const ev = run(n, 60, tap('c', { aim: { x: 0, y: 1, z: 0 } })); assert.equal(ev.filter((e) => e.t === 'fire' && e.key === 'c').length, 2); assert.ok(hitsOf(ev).includes(k.dmg), `${hitsOf(ev)}`); assert.ok(n.f[0].x > 6, `${n.f[0].x}`);
});
test('Thiên Phạt: mây bám theo địch, càng nhiều ấn càng đau, giáng xong thì hết ấn', () => {
  const k = KITS.loi.v; for (const n of [0, 3]) { const m = fight('loi', 'thuy', [0, 0, 9]); m.f[1].mark = n; m.f[1].markT = 999; const ev = run(m, k.wind + k.delay + 4, tap('v')); assert.deepEqual(hitsOf(ev), [k.dmg + k.more * n]); assert.equal(m.f[1].mark, 0); }
  const o = fight('loi', 'thuy', [0, 0, 9]); let q; run(o, k.wind + k.delay - k.lock, tap('v'), { side: 1, yaw: 0 }); q = o.zones.find((w) => w.kind === 'cloud'); assert.ok(q.x > 2, `${q.x}`); const at = q.x; run(o, k.lock + 2, {}, { side: 1, yaw: 0 }); assert.ok(Math.abs(q.x - at) < 0.3, 'nhịp cuối mây đứng lại');
});
// Người chơi thật chê chiêu này khó trúng: trước đây vòng sét chạy chậm hơn người nên cứ chạy thẳng là thoát
const chased = (key, foe, d, ang, late, dash = -1, id = 'loi') => { const m = fight(id, foe, [0, 0, d / 2], [0, 0, -d / 2]), past = [], w = ang * Math.PI / 180, yaw = Math.atan2(-Math.sin(w), -Math.cos(w)), hp = m.f[1].hp; full(m, 0); for (let t = 0; t < 130; t++) { past.push(at(m.f[1])); if (past.length > late + 1) past.shift(); step(m, [press(m, 0, { [key]: t === 0, aim: past[0] }), press(m, 1, { fwd: 1, yaw, dash: t === dash })]); if (m.f[1].hp < hp || m.phase !== 'fight') return true; } return false; };
test('Trời Giáng và Thiên Phạt: chỉ chạy thẳng thì không thoát, ngắm chuột hay chạm đều trúng; lướt sớm vẫn trúng, lướt đúng lúc mới thoát', () => {
  for (const key of 'fv') for (const late of [0, LATE]) {
    for (const foe of Object.keys(KITS)) for (const d of [5, 10, 15]) for (const ang of [0, 45, 90, 135, 180, 270]) if (foe !== 'loi') assert.ok(chased(key, foe, d, ang, late), `${key} ${foe} ${d} m, hướng ${ang}, trễ ${late}`);
    const land = key === 'f' ? RULES.ult.wind + KITS.loi.f.delay : KITS.loi.v.wind + KITS.loi.v.delay; assert.ok(chased(key, 'thuy', 10, 90, late, 20), 'lướt sớm mà thoát'); assert.ok(!chased(key, 'thuy', 10, 90, late, land - 12), 'lướt đúng lúc mà vẫn trúng');
  }
});
test('Nỏ Thần Kim Quy: thành xoay theo, chạy vòng quanh không thoát; lướt đúng lúc mới thoát', () => {
  for (const late of [0, LATE]) { for (const foe of Object.keys(KITS)) for (const d of [5, 10, 15]) for (const ang of [0, 45, 90, 135, 180, 270]) if (foe !== 'cao') assert.ok(chased('f', foe, d, ang, late, -1, 'cao'), `${foe} ${d} m, hướng ${ang}, trễ ${late}`); assert.ok(!chased('f', 'thuy', 10, 90, late, RULES.ult.wind + KITS.cao.f.delay - 8, 'cao'), 'lướt đúng lúc mà vẫn trúng'); }
});
// Bầy Hồ Ly là đòn phản: struck(n) là Hồ Ly Tinh đầy nộ, vừa trúng một đòn n máu
const struck = (n = 60, spec = {}, foe = 'thuy') => { const m = fight('ly', foe, [0, 0, 3]); full(m, 0); damage(m, 1, { dmg: n, stun: 40, key: 'z', ...spec }); return m; }, F = KITS.ly.f;
test('Bầy Hồ Ly: vừa trúng đòn thì bấm F là lấy lại máu và vào phim, kể cả đang choáng; địch mất đúng dmg', () => {
  for (const wait of [0, F.window - 2]) { const m = struck(); assert.equal(lost(m, 0), 60); run(m, wait); assert.ok(m.f[0].stun > 0); const hp = m.f[1].hp, ev = run(m, 1, { f: true }); assert.equal(cuts(ev), 1, `chờ ${wait} nhịp`); assert.equal(m.f[0].hp, m.f[0].max); assert.equal(m.f[0].rage, 0); run(m, RULES.cut.ly + 1); assert.equal(m.phase, 'fight'); assert.equal(hp - m.f[1].hp, F.dmg); assert.equal(m.f[0].stun, 0); }
});
test('Bầy Hồ Ly: đủ nộ là nút sáng, không đợi trúng đòn; bấm lúc không có gì để phản thì hụt và mất nửa nộ', () => {
  const hut = (ev) => ev.filter((e) => e.t === 'hut').length, half = RULES.rageMax * F.hut, m = fight('ly', 'thuy', [0, 0, 3]); full(m, 0); assert.ok(canUlt(m.f[0])); const ev = run(m, 60, (t) => ({ f: t % 9 === 0 })); assert.equal(cuts(ev), 0); assert.equal(hut(ev), 1); assert.equal(m.f[0].rage, half); assert.ok(!canUlt(m.f[0]));
  const n = struck(); run(n, F.window + 1); const e2 = run(n, 30, tap('f')); assert.equal(cuts(e2), 0); assert.equal(n.f[0].rage, half); assert.equal(lost(n, 0), 60); // muộn một nhịp cũng là hụt
  const o = struck(); o.f[0].rage = 60; const e3 = run(o, 20, tap('f')); assert.equal(cuts(e3) + hut(e3), 0); assert.equal(o.f[0].rage, 60); // chưa đủ nộ thì bấm không sao
});
test('Bầy Hồ Ly: bấm liên hồi không kéo dài được quãng bấm sớm, bấm vội phím khác cũng không rút lại được', () => {
  const m = fight('ly', 'thuy', [0, 0, 3]); full(m, 0); run(m, RULES.buffer + 1, (t) => ({ f: t % 2 === 0 })); assert.equal(m.f[0].rage, RULES.rageMax * F.hut);
  const n = fight('ly', 'thuy', [0, 0, 3]); full(n, 0); run(n, 1, { f: true }); run(n, 1, { z: true }); assert.equal(n.f[0].rage, RULES.rageMax * F.hut); assert.equal(n.f[0].act?.key, 'z');
});
test('Bầy Hồ Ly: bấm sớm một chút trước khi đòn tới vẫn được nhận', () => { const m = fight('ly', 'thuy', [0, 0, 3]); full(m, 0); run(m, 4, tap('f')); damage(m, 1, { dmg: 60, key: 'z' }); assert.equal(cuts(run(m, 2)), 1); });
test('Bầy Hồ Ly: đòn nhiều nhát thì trả lại các nhát vừa trúng, có mức trần; đòn chết người, chiêu cuối, đòn đã đỡ và đòn trúng hồn thì không phản được', () => {
  const m = struck(20); for (let i = 0; i < 3; i++) { run(m, 6); damage(m, 1, { dmg: 20, key: 'z' }); } const gone = lost(m, 0); run(m, 1, { f: true }); assert.equal(gone, 80); assert.equal(lost(m, 0), 0);
  const n = struck(F.most + 50); run(n, 1, { f: true }); assert.equal(lost(n, 0), 50); const e = fight('ly', 'thuy', [0, 0, 3]); full(e, 0); e.f[0].hp = 40; damage(e, 1, { dmg: 60, key: 'z' }); assert.equal(e.f[0].veil, 0);
  assert.equal(struck(60, { key: 'f' }).f[0].veil, 0); assert.equal(struck(60, { only: true }).f[0].veil, 0); const b = fight('ly', 'thuy', [0, 0, 3]); full(b, 0); run(b, RULES.block.perfect + 3, { block: true }); damage(b, 1, { dmg: 60, key: 'z' }); assert.ok(lost(b, 0) > 0); assert.equal(b.f[0].veil, 0);
});
test('Bầy Hồ Ly: tướng nào đánh thật trúng cũng phản được, kể cả đang bị cuốn đi; địch lướt đúng nhịp ấy cũng không thoát', () => {
  for (const foe of Object.keys(KITS)) for (const key of ['atk', 'z', 'x', 'c', 'v']) { const m = fight('ly', foe, [0, 0, 3.2]); full(m, 0); let cut = 0, hit = false; for (let t = 0; t < 240 && !cut; t++) { const ev = run(m, 1, { f: canUlt(m.f[0]) && m.f[0].veil > 0 && m.f[0].veil < F.window - 12 }, { [key]: key === 'atk' || t === 0 || (key === 'z' && foe === 'cao') || (key === 'x' && ['ho', 'thuy'].includes(foe)) }); hit ||= ev.some((e) => e.t === 'hit' && e.by === 1); cut += cuts(ev); } if (hit) assert.equal(cut, 1, `${foe} ${key}: trúng mà không phản được`); if (cut) { assert.equal(m.f[0].force, null); run(m, RULES.cut.ly + 40); assert.equal(m.phase, 'fight', `${foe} ${key}`); } }
  const m = struck(); assert.equal(cuts(run(m, 1, { f: true }, { dash: true, side: 1 })), 1);
});
test('Bầy Hồ Ly: hai máy online phím tới trễ, tua lại vẫn ra cùng máu và cùng vào phim', () => {
  const A = createRoll('ly', 'son', 0, (p) => pipe[1].push(p)), B = createRoll('ly', 'son', 1, (p) => pipe[0].push(p)), pipe = [[], []]; let cut = [0, 0]; const near = [A, B].map((r) => r.m);
  for (let k = 0; k < 1500; k++) { [A, B].forEach((r, i) => { while (pipe[i].length > 7) r.recv(pipe[i].shift()); r.settle(); const f = r.m.f[i], e = r.m.f[1 - i], d = Math.hypot(f.x - e.x, f.z - e.z); if (r.ready) r.advance({ ...idle(), fwd: d > 2 ? 1 : 0, yaw: Math.atan2(f.x - e.x, f.z - e.z), aim: at(e), atk: i === 1, f: i === 0 && k % 5 === 0 }); cut[i] += cuts(r.take()); }); }
  assert.ok(cut[0] > 0, 'chưa phản được lần nào'); assert.ok(Math.abs(cut[0] - cut[1]) <= 1); assert.equal(A.fixes + B.fixes, 0); assert.ok(near.every((m) => m.f[0].hp > 0));
});
test('Trời Giáng: đang ở trên mây thì không ai đánh trúng', () => {
  const m = fight('loi', 'thuy', [0, 0, 9]); full(m, 0); run(m, RULES.ult.wind + 14, tap('f'), { side: 1, yaw: 0 }); assert.ok(m.f[0].y > 2, `${m.f[0].y}`); assert.equal(damage(m, 1, { dmg: 50, key: 'z' }), false);
});
test('hiệp đấu có đủ chiêu mới thì chép trạng thái ra chữ rồi đọc lại vẫn chạy y hệt, để chơi online tua lại được', () => {
  for (const [a, b] of [['hoa', 'ho'], ['ho', 'son'], ['son', 'hoa'], ['loi', 'son'], ['hoa', 'loi'], ['cao', 'giong'], ['thuy', 'cao'], ['ly', 'hoa']]) { let m = createMatch(a, b), n = createMatch(a, b); const keys = ['z', 'x', 'c', 'v', 'atk', 'dash', 'jump', 'f']; for (let k = 0; k < 2400; k++) { const q = (w, i) => press(w, i, { [keys[(k >> (3 + i)) % 8]]: k % (8 << i) < 3 + i, fwd: i || (k >> 5) % 2, side: ((k >> 6) % 3) - 1 }); if (k % 500 === 0) for (const w of [m, n]) w.f.forEach((f) => { f.rage = 100; f.hp = f.max; }); step(m, [q(m, 0), q(m, 1)]); step(n, [q(n, 0), q(n, 1)]); if (k % 7 === 0) n = JSON.parse(JSON.stringify(n)); } assert.equal(JSON.stringify(n), JSON.stringify(m), `${a} ${b}`); }
});

// ---------- Cao Lỗ ----------
test('nỏ thần: đánh thường bắn tên, địch ở xa thì đủ lực, áp sát thì yếu', () => {
  const k = KITS.cao, one = (d) => { const m = fight('cao', 'thuy', [0, 0, d]); return hitsOf(run(m, 45, { atk: true }))[0]; }; assert.equal(one(12), k.basic.dmg[0]); assert.ok(one(3) <= Math.round(k.basic.dmg[0] * 0.6), `${one(3)}`);
});
test('Liên Châu: giữ phím thì tên dồn dần, thả ra là phát chót, bắn đủ thì phát chót nặng nhất và đẩy địch ra', () => {
  const k = KITS.cao.z, go = (hold) => { const m = fight('cao', 'thuy', [0, 0, 11]); m.f[1].hp = m.f[1].max = 5000; const at = [], ev = []; for (let t = 0; t < 190; t++) for (const e of run(m, 1, { z: t < hold })) { ev.push(e); if (e.t === 'bolt') at.push(t); } return { m, ev, at }; };
  const a = go(190), gap = a.at.slice(1).map((t, i) => t - a.at[i]); assert.equal(a.at.length, k.n); assert.equal(gap[0], k.gap[0]); assert.equal(gap.at(-1), k.gap[1]); assert.ok(gap.every((g, i) => !i || g <= gap[i - 1]), `${gap}`); assert.equal(hitsOf(a.ev).at(-1), k.last[1]); assert.ok(a.m.f[1].z < -1 || Math.hypot(a.m.f[1].x - a.m.f[0].x, a.m.f[1].z - a.m.f[0].z) > 12.5);
  const b = go(20); assert.ok(b.at.length >= 2 && b.at.length < 6, `${b.at.length}`); assert.ok(b.ev.filter((e) => e.t === 'fire').length === 1); assert.ok(lost(b.m, 1) < lost(a.m, 1) / 2);
  const c = fight('cao', 'giong', [0, 0, 2.6]); run(c, 60, { z: true }, { atk: true }); assert.ok(lost(c, 0) > 0, 'đứng xả tên sát mặt địch mà không bị phạt'); // tên nhỏ không làm khựng
});
test('Tháp Nỏ: tự bắn địch, mỗi lúc một tháp, hết giờ thì tự xếp', () => {
  const k = KITS.cao.x, m = fight('cao', 'thuy', [0, 0, 14]), ev = run(m, k.delay + k.life + 40, tap('x')); assert.equal(landed(ev, 'tower'), 1); assert.equal(hitsOf(ev).length, Math.round(k.life / k.every)); assert.ok(hitsOf(ev).every((d) => d === k.dmg)); assert.equal(landed(ev, 'fold'), 1); assert.equal(tower(m, 0), undefined);
  const n = fight('cao', 'thuy', [0, 0, 14]); run(n, 60, tap('x')); const a = tower(n, 0); n.f[0].cd.x = 0; run(n, 60, tap('x', { aim: { x: 4, y: 0, z: 9 } })); assert.equal(n.zones.filter((q) => q.kind === 'tower').length, 1); assert.notEqual(tower(n, 0).id, a.id);
});
test('Tháp Nỏ: tướng nào cũng đập vỡ được bằng đánh thường, đạn của địch trúng tháp cũng làm tháp hỏng', () => {
  for (const id of Object.keys(KITS)) { const m = fight('cao', id, [0, 0, 20]); run(m, 60, tap('x')); const q = tower(m, 0); Object.assign(m.f[1], { x: q.x, z: q.z - (id === 'cao' ? 6 : 1.6), yaw: Math.PI }); const ev = run(m, 260, {}, (t) => ({ atk: t % 3 === 0, yaw: Math.PI, aim: { x: q.x, y: 1, z: q.z } })); assert.equal(landed(ev, 'topple'), 1, `${id} đập không vỡ: ${JSON.stringify(ev.filter((e) => e.t === 'dent').map((e) => e.hp))}`); }
});
test('Đạp Nỏ: bắn một phát rồi bật lùi ra xa', () => { const k = KITS.cao.c, m = fight('cao', 'thuy', [0, 0, 3]); run(m, 60, tap('c')); assert.equal(lost(m, 1), k.dmg); assert.ok(m.f[0].z > 3 + k.dist * 0.8, `${m.f[0].z}`); });
test('Mưa Tên: ở lại thì ăn đủ, chạy ngay ra ngoài thì không sao', () => {
  const k = KITS.cao.v, m = fight('cao', 'thuy', [0, 0, 12]), hits = hitsOf(run(m, 220, tap('v'))); assert.deepEqual(hits, [...Array(k.n - 1).fill(k.dmg), k.end].slice(0, hits.length)); assert.equal(hits.at(-1), k.end);
  const n = fight('cao', 'thuy', [0, 0, 12]); run(n, 220, tap('v'), { side: 1, yaw: 0 }); assert.equal(lost(n, 1), 0);
});

test('hai nhà ở gần nhau thì đứng sang hai phía đối diện, cặp nào cũng cách xa', () => {
  for (const a in KITS) for (const b in KITS) { const m = createMatch(a, b); assert.ok(Math.hypot(m.f[0].x - m.f[1].x, m.f[0].z - m.f[1].z) >= 9.9, `${a} ${b}`); }
});

for (const [id, dist] of [['thuy', 14], ['hoa', 20], ['ho', 14], ['son', 12], ['loi', 12], ['cao', 14]]) {
  test(`F của ${id}: trúng thì mất hết nộ, vào cutscene, xong mới trừ 300`, () => {
    const m = fight(id, id === 'ho' ? 'thuy' : 'ho', [0, 0, dist]); full(m, 0);
    let ev = []; for (let k = 0; k < 200 && m.phase === 'fight'; k++) ev = ev.concat(run(m, 1, k === 0 ? { f: true } : {}));
    assert.equal(cuts(ev), 1);
    assert.equal(m.f[0].rage, 0);
    assert.equal(lost(m, 1), 0);
    const clock = m.clock; m.f[0].cd.z = 50;
    run(m, RULES.cut[id] - 1);
    assert.deepEqual([m.phase, m.clock, m.f[0].cd.z, lost(m, 1)], ['cut', clock, 50, 0]);
    run(m, 1);
    assert.deepEqual([m.phase, lost(m, 1)], ['fight', 300]);
  });
  test(`F của ${id}: trượt thì còn nửa nộ`, () => {
    const m = fight(id, id === 'ho' ? 'thuy' : 'ho', [0, 0, dist]); full(m, 0);
    const away = { x: 0, y: 1, z: 60 };
    const ev = run(m, 240, (k) => ({ f: k === 0, aim: away }));
    assert.equal(cuts(ev), 0);
    assert.equal(m.f[0].rage, 50);
  });
}

test('F bị ngắt khi đang gồng thì tính như trượt', () => {
  const m = fight('hoa', 'ho', [0, 0, 10]); full(m, 0);
  run(m, 10, tap('f'));
  damage(m, 1, { dmg: 0, stun: 20, key: 'z' });
  const ev = run(m, 60);
  assert.equal(cuts(ev), 0);
  assert.equal(m.f[0].rage, 50);
});

test('chưa đủ nộ thì F không ra', () => {
  const m = fight('hoa', 'ho', [0, 0, 10]); m.f[0].rage = 99;
  run(m, 5, tap('f'));
  assert.equal(m.f[0].act, null);
  assert.equal(m.f[0].rage, 99);
});

test('hai F trúng cùng nhịp thì triệt tiêu, mỗi người còn nửa nộ', () => {
  const m = fight('thuy', 'thuy', [0, 0, 10]); m.f[0].rage = 50; m.f[1].rage = 50;
  for (const [by, z, v] of [[0, 0.4, -22], [1, 9.6, 22]]) m.shots.push({ id: 98 + by, by, kind: 'wave', x: 0, y: 0, z, vx: 0, vy: 0, vz: v, r: 6, t: 0, life: 60 });
  const ev = run(m, 2);
  assert.equal(ev.filter((e) => e.t === 'clash').length, 1);
  assert.deepEqual([m.phase, m.f[0].rage, m.f[1].rage], ['fight', 50, 50]);
});

test('F sau combo vẫn không vượt trần 40% máu', () => {
  const m = fight('hoa', 'thuy', [0, 0, 8]); full(m, 0);
  run(m, 28, tap('f'));
  damage(m, 0, { dmg: 250, stun: 60, key: 'z' });
  while (m.phase !== 'cut') run(m, 1);
  run(m, RULES.cut[m.f[m.cut.by].id]);
  assert.equal(lost(m, 1), KITS.thuy.hp * 0.4);
});

test('choáng khi gồng thì chiêu bị huỷ và vẫn phải hồi', () => {
  const m = fight('ho', 'thuy', [0, 0, 10]);
  run(m, 6, tap('z'));
  damage(m, 1, { dmg: 10, stun: 20, key: 'z' });
  assert.equal(m.f[0].act, null);
  run(m, 60);
  assert.equal(lost(m, 1), 0);
  assert.ok(m.f[0].cd.z > 0);
});


test('Dâng Nước: nhảy qua được, đứng yên thì dính', () => {
  const m = fight('thuy', 'ho', [0, 0, 14]); full(m, 0);
  // sóng tới nơi sau khoảng 0,5 giây gồng + 14 m / 22 m/s = 68 nhịp
  const ev = run(m, 120, tap('f'), (k) => ({ jump: k === 52 || k === 68 }));
  assert.equal(cuts(ev), 0);
});

test('Cưỡi Cá Mập xuyên qua đạn nhưng vẫn dính đánh thường', () => {
  const m = fight('thuy', 'ho', [0, 0, 11]);
  m.shots.push({ id: 99, by: 1, kind: 'meteor', x: 0, y: 1.2, z: 6, vx: 0, vy: 0, vz: 16, r: 0.8, t: 0, life: 200, dmg: 100, stun: 20 });
  run(m, 20, tap('c')); assert.equal(lost(m, 0), 0);
  const n = fight('thuy', 'ho', [0, 0, 11]); run(n, 5, tap('c')); assert.equal(damage(n, 1, { dmg: 25, stun: 10, key: 'atk' }), true);
});

test('Cưỡi Cá Mập đi 12 m', () => {
  const m = fight('thuy', 'ho', [0, 0, 20], [20, 0, -10]);
  run(m, 28, (k) => ({ c: k === 0, aim: { x: 0, y: 1, z: -40 } }));
  assert.ok(Math.abs(20 - m.f[0].z - 12) < 0.6, `${20 - m.f[0].z}`);
});






test('ngắm lên trời: chiêu đặt dưới đất rơi ở rìa tầm', () => {
  for (const [id, key] of [['thuy', 'v'], ['thuy', 'x'], ['son', 'x'], ['son', 'v']]) {
    const m = fight(id, id === 'ho' ? 'thuy' : 'ho', [0, 0, 20], [20, 0, 0]);
    run(m, 20, tap(key, { aim: { x: 0, y: 60, z: -30 } }));
    const [q] = m.zones; assert.ok(Math.abs(20 - q.z - KITS[id][key].range) < 0.5, `${id} ${key} ${q.z}`);
  }
});

test('ngắm trùng chỗ đứng hoặc ngắm hỏng thì không ra NaN', () => {
  for (const [id, ride] of [...Object.keys(KITS).map((k) => [k, 0]), ['giong', 170]]) for (const key of ['atk', 'z', 'x', 'c', 'v', 'f']) for (const bad of ['self', null, { x: NaN, y: 0, z: 0 }]) {
    const m = fight(id, id === 'ho' ? 'thuy' : 'ho', [0, 0, 5]); full(m, 0); if (ride) { mountUp(m.f[0]); m.f[0].ride = ride; }
    for (let k = 0; k < 90; k++) { const f = m.f[0]; step(m, [{ ...idle(), [key]: k === 0, aim: bad === 'self' ? { x: f.x, y: f.y + 1.2, z: f.z } : bad }, idle()]); }
    for (const o of [...m.f, ...m.shots, ...m.zones]) assert.ok(Number.isFinite(o.x + o.y + o.z), `${id} ${key}`);
  }
});

test('giữ X quá 1 giây thì tự tung với bán kính 5 m', () => {
  const m = fight('thuy', 'ho', [0, 0, 10]);
  run(m, RULES.ult.wind + 40, { x: true });
  assert.equal(m.zones[0].r, 5);
  assert.equal(m.f[0].act, null);
});

test('bấm chiêu sớm vài nhịp khi đang choáng vẫn được nhận', () => {
  const m = fight('thuy', 'ho', [0, 0, 10]);
  m.f[0].stun = 5; run(m, 8, tap('z'));
  assert.ok(m.f[0].cd.z > 0);
});

test('cùng chuỗi thao tác thì ra cùng kết quả', () => {
  const play = () => {
    const m = createMatch('hoa', 'ho'), keys = ['z', 'x', 'c', 'v', 'atk', 'dash', 'jump'];
    for (let k = 0; k < 3000; k++) step(m, [press(m, 0, { [keys[(k >> 3) % 7]]: k % 8 < 3, fwd: (k >> 5) % 2, side: ((k >> 6) % 3) - 1 }), press(m, 1, { [keys[(k >> 4) % 7]]: k % 16 < 4, fwd: 1, side: ((k >> 5) % 3) - 1 })]);
    return JSON.stringify(m);
  };
  const a = play(); assert.equal(a, play()); assert.ok(!a.includes('null,"y"') && a.length > 500);
});

// ---------- Hồ Ly Tinh ----------
test('Vuốt Hồ: cào trúng thì lướt tiếp được, ba lần là hết; Mê Hoặc: địch tự bước lại gần', () => {
  const k = KITS.ly.z, m = fight('ly', 'thuy', [0, 0, 3]), ev = run(m, 120, (t) => ({ z: t % 28 === 0 })); assert.equal(ev.filter((e) => e.t === 'fire' && e.key === 'z').length, 3); assert.ok(m.f[0].cd.z > k.cd - 90);
  const n = fight('ly', 'thuy', [0, 0, 8]); run(n, 50, tap('x')); assert.ok(n.f[1].charm > 0); const z = n.f[1].z; run(n, 20); assert.ok(n.f[1].z > z + 0.5, `${n.f[1].z}`);
});
const pull = (foe = 'thuy') => { const m = fight('ly', foe, [0, 0, 3]); run(m, 30, tap('c')); assert.ok(soul(m, 0)); m.f[1].stun = 0; m.f[1].combo.dmg = 0; return m; };
test('Giật Hồn: lướt ra sau lưng địch, hồn đứng sau lưng họ và cách một quãng', () => {
  const k = KITS.ly.c, m = fight('ly', 'thuy', [0, 0, 3]); run(m, 30, tap('c')); assert.equal(lost(m, 1), k.dmg); const q = soul(m, 0); assert.ok(m.f[0].z < m.f[1].z - 1.5, `${m.f[0].z}`); assert.ok(Math.abs(m.f[1].z - q.z - k.out) < 0.4, `${q.z}`);
  const n = fight('ly', 'thuy', [0, 0, 9]); run(n, 30, tap('c')); assert.equal(soul(n, 0), undefined, 'lướt hụt thì không có hồn');
  const o = fight('ly', 'thuy', [0, 0, 3]); run(o, 30, tap('c'), (t) => ({ dash: t === 5, yaw: Math.PI / 2, fwd: 1 })); assert.equal(soul(o, 0), undefined, 'lướt né đúng lúc thì giữ được hồn');
});
test('Giật Hồn: cào trúng hồn thì người đau một phần mà không khựng; trúng cả hai thì cộng lại', () => {
  const k = KITS.ly, m = pull(), q = soul(m, 0), base = k.basic.dmg[0]; Object.assign(m.f[1], { x: 0, z: 20 }); Object.assign(m.f[0], { x: q.x, y: 0, z: q.z + 1.6, chain: 0, atkCd: 0, act: null, force: null }); let hp = m.f[1].hp; const ev = run(m, 12, tap('atk', { aim: { x: q.x, y: 1, z: q.z } }), { yaw: 0 }).filter((e) => e.t === 'hit'); assert.deepEqual(ev.map((e) => [e.dmg, e.only]), [[Math.round(base * k.c.share), true]]); assert.equal(hp - m.f[1].hp, Math.round(base * k.c.share)); assert.equal(m.f[1].stun, 0);
  const n = pull(), p = soul(n, 0); Object.assign(n.f[1], { x: p.x, z: p.z - 0.6, stun: 5 }); Object.assign(n.f[0], { x: p.x, y: 0, z: p.z + 1.6, chain: 0, atkCd: 0, act: null, force: null }); hp = n.f[1].hp; run(n, 8, tap('atk', { aim: { x: p.x, y: 1, z: p.z } })); const got = hp - n.f[1].hp; assert.ok(got >= base + Math.round(base * k.c.share), `${got}`);
});
test('Giật Hồn: chạy lại chạm vào hồn thì nhập lại, để lâu cũng tự nhập; mỗi lần chỉ một hồn; không chiêu nào vượt trần combo', () => {
  const k = KITS.ly.c, m = pull(), q = { ...soul(m, 0) }; run(m, k.arm); Object.assign(m.f[1], { x: q.x, z: q.z + 0.5 }); const ev = run(m, 3); assert.equal(soul(m, 0), undefined); assert.ok(ev.some((e) => e.t === 'land' && e.kind === 'soul' && e.back));
  const n = pull(); run(n, k.life, {}, { yaw: 0 }); assert.equal(soul(n, 0), undefined); const o = pull(); o.f[0].cd.c = 0; o.f[0].z = o.f[1].z - 3; o.f[0].act = o.f[0].force = null; run(o, 30, tap('c')); assert.equal(o.zones.filter((w) => w.kind === 'soul').length, 1);
  const w = pull('hoa'), s = soul(w, 0); Object.assign(w.f[1], { x: s.x + 1, z: s.z }); Object.assign(w.f[0], { x: s.x, z: s.z + 1, act: null, force: null }); w.f[1].combo.dmg = 0; const hp = w.f[1].hp; w.f[0].cd.v = 0; run(w, 90, tap('v')); assert.ok(hp - w.f[1].hp <= w.f[1].max * RULES.comboCap + 1, `${hp - w.f[1].hp}`); assert.ok(w.f[1].hp > 0);
});
test('Cửu Vĩ: tám đuôi quật rồi quăng địch ra sau lưng mình', () => { const m = fight('ly', 'thuy', [0, 0, 2]); run(m, 100, tap('v')); assert.ok(m.f[1].z > m.f[0].z + 1.5, `${m.f[1].z} ${m.f[0].z}`); });
test('đạn và vùng nào cũng có hình bản nhẹ, để kho hình chưa về mà ra chiêu thì game không sập', () => {
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), sim = read('sim/skills.js'), fx = read('view/effects.js'), [shots, zones] = fx.split('const makeZone = {');
  for (const [, what, kind] of sim.matchAll(/(zone|shot)\(m, [\w.]+, \{ kind: '(\w+)'/g)) assert.match(what === 'zone' ? zones.split('install(id')[0] : shots.split('const makeShot = {')[1], new RegExp(`(^|[ {,])${kind}: \\(`, 'm'), `thiếu hình bản nhẹ cho ${what} ${kind}`);
});
test('phim của Hố Đen có màu cho mọi tướng bị hút, thiếu một tướng là phim sập', () => {
  for (const f of ['phim-ho', 'cut-horizon']) { const t = readFileSync(new URL(`../src/view/${f}.js`, import.meta.url), 'utf8').match(/TINT = \{(.*?)\};/)[1]; for (const id of Object.keys(KITS)) assert.ok(t.includes(`${id}: [`), `${f} thiếu ${id}`); }
});

test('đòn thường của Hồ Ly Tinh: đánh sát trước mặt không đau hơn bộ đòn chung, trúng hai nhát từ sau lưng là lướt ra được', () => {
  const bout = (id, flee) => { const m = fight(id, 'son', [0, 0, 2]), [a, d] = m.f, H = []; d.hp = d.max = flee ? d.hp : 1e6;
    for (let t = 0; t < 360; t++) { const x = d.x - a.x, z = d.z - a.z, yaw = Math.atan2(-x, -z), look = { x: a.x, y: 1, z: a.z }; if (!H.length && flee) look.x = d.x + x * 9, look.z = d.z + z * 9;
      step(m, [{ ...idle(), yaw, atk: true, fwd: Math.hypot(x, z) > 1.6 ? 1 : 0, aim: { x: d.x, y: 1, z: d.z } }, { ...idle(), yaw, aim: look, side: 1, dash: !!flee && H.length > 0 && t % 2 > 0 }]);
      for (const e of m.events) { if (e.t === 'hit') H.push([t, e.dmg, e.back]); if (flee && e.t === 'dash') return H; } } return H; };
  const dps = (id) => { const h = bout(id), n = h.length - 1 - (h.length - 1) % 4; return h.slice(0, n).reduce((s, e) => s + e[1], 0) / (h[n][0] - h[0][0]) * 60; };
  assert.ok(dps('ly') <= dps('thuy') * 1.02, `${dps('ly')} so với ${dps('thuy')}`); const h = bout('ly', true); assert.ok(h[0][2]); assert.equal(h.length, 2);
});
