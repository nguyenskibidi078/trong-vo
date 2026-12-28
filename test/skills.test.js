import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, damage, idle, step } from '../src/sim/match.js';
import { KITS, RULES } from '../src/sim/data.js';
import { mountUp } from '../src/sim/skills.js';
import { fight, press, run, tap } from './helpers.js';

const lost = (m, i) => Math.round(m.f[i].max - m.f[i].hp);
const full = (m, i) => { m.f[i].rage = 100; };
const cuts = (ev) => ev.filter((e) => e.t === 'cut').length;

for (const [id, key, dist, hits] of [
  ['thuy', 'z', 12, 3], ['thuy', 'c', 8, 1],
  ['hoa', 'z', 5, 2], ['hoa', 'x', 12, 1], ['ho', 'c', 6, 1],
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
test('Vẽ Rồng Điểm Mắt: rồng quấn nhấc địch vào giữa vòng, ấn son đóng thẳng xuống đất', () => {
  const { k, m, path, e } = caught('hoa', 'v', [3, 0, 12]); assert.equal(path.length, k.air); const mid = path[k.air >> 1]; assert.ok(Math.abs(mid.y - k.high) < 0.1, `${mid.y}`);
  assert.equal(lost(m, 1), k.dmg + k.slam); assert.ok(e.vy < -10); run(m, 8); assert.equal(e.y, 0); assert.ok(e.stun > 20 && Math.hypot(e.x, e.z) < 0.5);
});
test('Siêu Tân Tinh: hút địch vào quay hai vòng quanh ngôi sao rồi nổ hất ra đúng hướng cũ', () => {
  const { k, m, path, e } = caught('ho', 'v', [0, 0, 7]), c = m.f[0], turn = path.reduce((s, p, i) => { if (!i) return 0; const a = Math.atan2(p.z - c.z, p.x - c.x) - Math.atan2(path[i - 1].z - c.z, path[i - 1].x - c.x); return s + Math.atan2(Math.sin(a), Math.cos(a)); }, 0);
  assert.equal(lost(m, 1), k.dmg + k.slam); assert.ok(Math.abs(turn / Math.PI - 4) < 0.15, `${turn / Math.PI}`); assert.ok(path.at(-8).y > k.high - 0.5); run(m, 60); assert.ok(e.z < c.z - 4 && Math.abs(e.x) < 1.5, `${e.x} ${e.z}`); assert.equal(e.y, 0);
  const n = fight('ho', 'thuy', [0, 0, 7]); run(n, k.wind - 5, tap('v')); assert.ok(n.f[1].z > 1.5, 'chưa bị hút lại gần'); // đứng yên lúc đang gồng thì bị kéo dần vào
  const o = fight('ho', 'thuy', [0, 0, 12]); run(o, k.wind + 2, tap('v')); assert.equal(o.f[0].act, null); assert.equal(lost(o, 1), 0); // đứng ngoài tầm thì không sao, người tung cũng không phải đứng chờ
});
test('Trăng Khuyết: cắt lúc bay đi, quay về cắt thêm nhát nữa và lôi địch lại gần', () => {
  const k = KITS.ho.z, m = fight('ho', 'thuy', [0, 0, 12]), hits = run(m, 120, tap('z')).filter((e) => e.t === 'hit').map((e) => e.dmg); assert.deepEqual(hits, [k.dmg, k.back]); assert.ok(m.f[1].z > 1.2, `${m.f[1].z}`); assert.equal(m.shots.length, 0);
  const n = fight('ho', 'thuy', [0, 0, 12], [9, 0, 0]), away = { x: 0, y: 1, z: -30 }; let ev = run(n, 60, (t) => ({ z: t === 0, aim: away })); assert.equal(ev.filter((e) => e.t === 'turn').length, 0); Object.assign(n.f[1], { x: 0, z: 4 }); ev = run(n, 60); // né lượt đi mà đứng vào đường về thì vẫn dính một nhát
  assert.deepEqual(ev.filter((e) => e.t === 'hit').map((e) => e.dmg), [k.back]);
});
test('Hệ Hành Tinh: đập từng nhịp trong lúc hút, cuối cùng đổ sập vào tâm', () => {
  const k = KITS.ho.x, m = fight('ho', 'thuy', [0, 0, 10]), hits = run(m, 220, tap('x')).filter((e) => e.t === 'hit').map((e) => e.dmg); assert.deepEqual(hits, [...Array(Math.floor((k.life - 1) / k.every)).fill(k.dmg), k.crunch]);
});
test('đang bị kéo đi mà hiệp kết thúc thì rơi xuống, không treo lơ lửng', () => {
  const { m } = (() => { const m = fight('ho', 'thuy', [0, 0, 5]); run(m, KITS.ho.v.wind + 20, tap('v')); return { m }; })(); assert.ok(m.f[1].force?.ride); m.f[0].hp = 0; run(m, KITS.ho.v.air + 50); assert.equal(m.phase, 'over'); assert.equal(m.f[1].y, 0);
});

test('Lỗ Sâu: chém xuyên qua địch và dừng sau lưng, ai đứng ngoài đường rạch thì không sao', () => {
  const m = fight('ho', 'thuy', [0, 0, 6]); run(m, 20, tap('c')); assert.ok(m.f[0].z < m.f[1].z - 1, `${m.f[0].z} ${m.f[1].z}`); assert.equal(lost(m, 1), KITS.ho.c.dmg);
  const n = fight('ho', 'thuy', [0, 0, 6]); run(n, 20, (t) => ({ c: t === 0, aim: { x: 6, y: 0.9, z: 0 } })); assert.equal(lost(n, 1), 0);
});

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
test('Gà Chín Cựa: bám lấy địch bổ đủ ba cựa, lướt né thì hất được nó ra', () => {
  const k = KITS.son.z, m = fight('son', 'thuy', [0, 0, 9]); assert.deepEqual(run(m, 120, tap('z')).filter((e) => e.t === 'hit').map((e) => e.dmg), [k.dmg, k.dmg, k.dmg]); assert.equal(m.shots.length, 0);
  const n = fight('son', 'thuy', [0, 0, 9]); let ev = []; for (let i = 0; i < 90 && !n.shots[0]?.on; i++) run(n, 1, i ? {} : { z: true }); n.f[1].iframes = 30; ev = run(n, 60); assert.ok(ev.some((e) => e.t === 'gone' && e.why === 'shed')); assert.equal(lost(n, 1), k.dmg);
});
test('Dời Núi: chạy sát đất tới chỗ ngắm, ai đứng gần thì bị hất lên, nhảy đúng lúc thì qua', () => {
  const k = KITS.son.x, m = fight('son', 'thuy', [0, 0, 12]); let top = 0; run(m, 1, tap('x')); for (let i = 0; i < 80; i++) { run(m, 1); top = Math.max(top, m.f[1].y); } assert.equal(lost(m, 1), k.dmg); assert.ok(top > 1, `${top}`);
  const n = fight('son', 'thuy', [0, 0, 12]); run(n, 1, tap('x', { aim: { x: 9, y: 0, z: 12 } })); run(n, 80, { aim: { x: 9, y: 0, z: 12 } }); assert.equal(lost(n, 1), 0);
});
test('Ngựa Chín Hồng Mao: lượn theo tâm ngắm, húc đúng một lần rồi chạy thẳng qua', () => {
  const k = KITS.son.c, m = fight('son', 'thuy', [0, 0, 7]); run(m, k.time + 2, tap('c')); assert.equal(lost(m, 1), k.dmg); assert.ok(m.f[0].z < -2, `${m.f[0].z}`);
  const n = fight('son', 'thuy', [0, 0, 20], [25, 0, 0]); run(n, k.time, (t) => ({ c: t === 0, aim: t < 2 ? { x: 0, y: 1, z: 0 } : { x: 25, y: 1, z: 20 } })); assert.ok(n.f[0].x > 4, `${n.f[0].x}`);
});
test('Voi Chín Ngà: xúc lên ngà, hất tung rồi quật xuống phía trước', () => {
  const { k, m, path, e } = caught('son', 'v', [0, 0, 12]); assert.equal(path.length, k.air); assert.ok(Math.max(...path.map((p) => p.y)) > k.high - 0.3); assert.equal(lost(m, 1), k.dmg + k.slam); assert.ok(Math.abs(e.z + k.over) < 0.6, `${e.z}`); run(m, 60); assert.equal(e.y, 0);
});
test('hai nhà ở gần nhau thì đứng sang hai phía đối diện, cặp nào cũng cách xa', () => {
  for (const a in KITS) for (const b in KITS) { const m = createMatch(a, b); assert.ok(Math.hypot(m.f[0].x - m.f[1].x, m.f[0].z - m.f[1].z) >= 9.9, `${a} ${b}`); }
});

for (const [id, dist] of [['thuy', 14], ['hoa', 20], ['ho', 14], ['son', 12]]) {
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
  const m = fight('hoa', 'thuy', [0, 0, 10]); full(m, 0); full(m, 1);
  m.f[0].act = { key: 'f', t: RULES.ult.wind - 1, n: 0, dir: [0, 0, -1], flat: [0, -1] }; m.f[0].rage = 50; m.f[1].rage = 50;
  m.shots.push({ id: 99, by: 1, kind: 'wave', x: 0, y: 0, z: 9.6, vx: 0, vy: 0, vz: 22, r: 6, t: 0, life: 60 });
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

test('Siêu Tân Tinh: Z và đánh thường không ngắt được, V thì ngắt', () => {
  const start = () => { const m = fight('ho', 'thuy', [0, 0, 6]); run(m, 20, tap('v')); return m; };
  let m = start(); damage(m, 1, { dmg: 30, stun: 20, key: 'z' }); damage(m, 1, { dmg: 25, stun: 20, key: 'atk' });
  assert.equal(lost(m, 0), 55); assert.equal(m.f[0].stun, 0); run(m, 110); assert.equal(lost(m, 1), KITS.ho.v.dmg + KITS.ho.v.slam);
  m = start(); damage(m, 1, { dmg: 170, stun: 20, key: 'v' }); run(m, 60); assert.equal(lost(m, 1), 0);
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

test('Rừng Trúc: tối đa 3 vũng, địch trong vũng chậm 35%', () => {
  const m = fight('hoa', 'thuy', [0, 0, 12]);
  for (let k = 0; k < 4; k++) { m.f[0].cd.x = 0; run(m, 60, tap('x')); m.f[1].combo.dmg = 0; m.f[1].invuln = 0; }
  run(m, 30); // măng đội lên rồi rơi xuống lại
  assert.equal(m.zones.filter((z) => z.kind === 'pool').length, 3);
  assert.equal(m.f[1].slow, 0.65);
  assert.equal(m.f[0].slow, 1);
  run(m, 600); assert.equal(m.zones.length, 0);
});

test('Hóa Hạc: hiện ra ở vũng gần tâm ngắm nhất và gây sát thương', () => {
  const m = fight('hoa', 'thuy', [0, 0, 14]);
  m.zones.push({ id: 90, by: 0, kind: 'pool', x: 1, y: 0, z: 1, r: 3, t: 0, delay: 0, life: 600 }, { id: 91, by: 0, kind: 'pool', x: 10, y: 0, z: 14, r: 3, t: 0, delay: 0, life: 600 });
  run(m, 20, tap('c'));
  assert.ok(Math.hypot(m.f[0].x - 1, m.f[0].z - 1) < 1, `${m.f[0].x}, ${m.f[0].z}`);
  assert.equal(lost(m, 1), KITS.hoa.c.dmg);
});

test('Hóa Hạc không có vũng: lướt 10 m, không gây sát thương', () => {
  const m = fight('hoa', 'thuy', [0, 0, 6]);
  run(m, 18, tap('c', { aim: { x: 30, y: 1, z: 6 } }));
  assert.ok(Math.abs(m.f[0].x - KITS.hoa.c.dist) < 0.7, `${m.f[0].x}`);
  assert.equal(lost(m, 1), 0);
});

test('Hệ Hành Tinh bẻ cong đạn của cả hai bên mà không đổi tốc độ', () => {
  for (const by of [0, 1]) {
    const m = fight('ho', 'thuy', [-20, 0, 0], [20, 0, 10]);
    m.zones.push({ id: 90, by: 0, kind: 'field', x: 0, y: 0, z: 4, r: 7, t: 0, delay: 0, life: 180 });
    m.shots.push({ id: 91, by, kind: 'meteor', x: -5, y: 1.2, z: 0, vx: 16, vy: 0, vz: 0, r: 0.8, t: 0, life: 200, dmg: 100, stun: 20 });
    run(m, 20); const [s] = m.shots;
    assert.ok(s.vz > 3, `vz ${s.vz}`);
    assert.ok(Math.abs(Math.hypot(s.vx, s.vy, s.vz) - 16) < 1e-6);
  }
});

test('Lỗ Sâu: đi 10 m, ở rìa vẫn nằm trong sân', () => {
  const m = fight('ho', 'thuy', [0, 0, 20], [20, 0, -5]);
  run(m, KITS.ho.c.wind + 2, tap('c', { aim: { x: 0, y: 1, z: -40 } })); assert.ok(Math.abs(m.f[0].z - 10) < 0.8, `${m.f[0].z}`);
  Object.assign(m.f[0], { x: 0, y: 0, z: 28 }); m.f[0].cd.c = 0;
  run(m, KITS.ho.c.wind + 2, tap('c', { aim: { x: 0, y: 1, z: 80 } })); assert.ok(Math.hypot(m.f[0].x, m.f[0].z) <= 30);
});

test('ngắm lên trời: chiêu đặt dưới đất rơi ở rìa tầm', () => {
  for (const [id, key] of [['thuy', 'v'], ['thuy', 'x'], ['hoa', 'v'], ['ho', 'x'], ['son', 'v']]) {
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
