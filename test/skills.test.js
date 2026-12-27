import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, damage, idle, step } from '../src/sim/match.js';
import { KITS, RULES } from '../src/sim/data.js';
import { fight, press, run, tap } from './helpers.js';

const lost = (m, i) => Math.round(m.f[i].max - m.f[i].hp);
const full = (m, i) => { m.f[i].rage = 100; };
const cuts = (ev) => ev.filter((e) => e.t === 'cut').length;

for (const [id, key, dist, hits] of [
  ['thuy', 'z', 12, 3], ['thuy', 'c', 8, 1], ['thuy', 'v', 12, 1],
  ['hoa', 'z', 5, 2], ['hoa', 'x', 12, 1], ['hoa', 'v', 12, 1],
  ['ho', 'z', 12, 1], ['ho', 'x', 10, 6], ['ho', 'c', 6, 1], ['ho', 'v', 6, 1],
]) test(`${KITS[id][key].name} trúng ${hits} lần, mỗi lần đúng sát thương trong bảng`, () => {
  const dmg = KITS[id][key].dmg * hits, foe = id === 'thuy' ? 'ho' : 'thuy', m = fight(id, foe, [0, 0, dist]);
  run(m, 200, tap(key));
  assert.equal(lost(m, 1), dmg);
  assert.equal(lost(m, 0), 0);
});

test('Xoáy Nước: vài nhát cắt nhỏ trong lúc hút, rồi một cú nổ choáng', () => {
  const k = KITS.thuy.x, m = fight('thuy', 'ho', [0, 0, 10]), hits = run(m, 200, tap('x')).filter((e) => e.t === 'hit').map((e) => e.dmg);
  assert.deepEqual(hits, [...Array(Math.floor((k.life - k.delay - 1) / k.every)).fill(k.tick), k.dmg]);
});

test('Rạch Không Gian: chém xuyên qua địch và dừng sau lưng, ai đứng ngoài đường rạch thì không sao', () => {
  const m = fight('ho', 'thuy', [0, 0, 6]); run(m, 20, tap('c')); assert.ok(m.f[0].z < m.f[1].z - 1, `${m.f[0].z} ${m.f[1].z}`); assert.equal(lost(m, 1), KITS.ho.c.dmg);
  const n = fight('ho', 'thuy', [0, 0, 6]); run(n, 20, (t) => ({ c: t === 0, aim: { x: 6, y: 0.9, z: 0 } })); assert.equal(lost(n, 1), 0);
});

for (const [id, dist] of [['thuy', 14], ['hoa', 20], ['ho', 14]]) {
  test(`F của ${id}: trúng thì mất hết nộ, vào cutscene, xong mới trừ 300`, () => {
    const m = fight(id, id === 'ho' ? 'thuy' : 'ho', [0, 0, dist]); full(m, 0);
    let ev = []; for (let k = 0; k < 200 && m.phase === 'fight'; k++) ev = ev.concat(run(m, 1, k === 0 ? { f: true } : {}));
    assert.equal(cuts(ev), 1);
    assert.equal(m.f[0].rage, 0);
    assert.equal(lost(m, 1), 0);
    const clock = m.clock; m.f[0].cd.z = 50;
    run(m, RULES.cut - 1);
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
  run(m, RULES.cut);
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

test('Sập Lõi: Z và đánh thường không ngắt được, V thì ngắt', () => {
  const start = () => { const m = fight('ho', 'thuy', [0, 0, 6]); run(m, 20, tap('v')); return m; };
  let m = start(); damage(m, 1, { dmg: 30, stun: 20, key: 'z' }); damage(m, 1, { dmg: 25, stun: 20, key: 'atk' });
  assert.equal(lost(m, 0), 55); assert.equal(m.f[0].stun, 0); run(m, 60); assert.equal(lost(m, 1), KITS.ho.v.dmg);
  m = start(); damage(m, 1, { dmg: 170, stun: 20, key: 'v' }); run(m, 60); assert.equal(lost(m, 1), 0);
});

test('Dâng Nước: nhảy qua được, đứng yên thì dính', () => {
  const m = fight('thuy', 'ho', [0, 0, 14]); full(m, 0);
  // sóng tới nơi sau khoảng 0,5 giây gồng + 14 m / 22 m/s = 68 nhịp
  const ev = run(m, 120, tap('f'), (k) => ({ jump: k === 52 || k === 68 }));
  assert.equal(cuts(ev), 0);
});

test('Cưỡi Sóng xuyên qua đạn nhưng vẫn dính đánh thường', () => {
  const m = fight('thuy', 'ho', [0, 0, 11]);
  m.shots.push({ id: 99, by: 1, kind: 'meteor', x: 0, y: 1.2, z: 6, vx: 0, vy: 0, vz: 16, r: 0.8, t: 0, life: 200, dmg: 100, stun: 20 });
  run(m, 20, tap('c')); assert.equal(lost(m, 0), 0);
  const n = fight('thuy', 'ho', [0, 0, 11]); run(n, 5, tap('c')); assert.equal(damage(n, 1, { dmg: 25, stun: 10, key: 'atk' }), true);
});

test('Cưỡi Sóng đi 12 m', () => {
  const m = fight('thuy', 'ho', [0, 0, 20], [20, 0, -10]);
  run(m, 28, (k) => ({ c: k === 0, aim: { x: 0, y: 1, z: -40 } }));
  assert.ok(Math.abs(20 - m.f[0].z - 12) < 0.6, `${20 - m.f[0].z}`);
});

test('Vẩy Mực: tối đa 3 vũng, địch trong vũng chậm 35%', () => {
  const m = fight('hoa', 'thuy', [0, 0, 12]);
  for (let k = 0; k < 4; k++) { m.f[0].cd.x = 0; run(m, 60, tap('x')); m.f[1].combo.dmg = 0; m.f[1].invuln = 0; }
  assert.equal(m.zones.filter((z) => z.kind === 'pool').length, 3);
  assert.equal(m.f[1].slow, 0.65);
  assert.equal(m.f[0].slow, 1);
  run(m, 600); assert.equal(m.zones.length, 0);
});

test('Độn Mực: hiện ra ở vũng gần tâm ngắm nhất và gây sát thương', () => {
  const m = fight('hoa', 'thuy', [0, 0, 14]);
  m.zones.push({ id: 90, by: 0, kind: 'pool', x: 1, y: 0, z: 1, r: 3, t: 0, delay: 0, life: 600 }, { id: 91, by: 0, kind: 'pool', x: 10, y: 0, z: 14, r: 3, t: 0, delay: 0, life: 600 });
  run(m, 20, tap('c'));
  assert.ok(Math.hypot(m.f[0].x - 1, m.f[0].z - 1) < 1, `${m.f[0].x}, ${m.f[0].z}`);
  assert.equal(lost(m, 1), KITS.hoa.c.dmg);
});

test('Độn Mực không có vũng: lướt 10 m, không gây sát thương', () => {
  const m = fight('hoa', 'thuy', [0, 0, 6]);
  run(m, 18, tap('c', { aim: { x: 30, y: 1, z: 6 } }));
  assert.ok(Math.abs(m.f[0].x - KITS.hoa.c.dist) < 0.7, `${m.f[0].x}`);
  assert.equal(lost(m, 1), 0);
});

test('Trường Hấp Dẫn bẻ cong đạn của cả hai bên mà không đổi tốc độ', () => {
  for (const by of [0, 1]) {
    const m = fight('ho', 'thuy', [-20, 0, 0], [20, 0, 10]);
    m.zones.push({ id: 90, by: 0, kind: 'field', x: 0, y: 0, z: 4, r: 7, t: 0, delay: 0, life: 180 });
    m.shots.push({ id: 91, by, kind: 'meteor', x: -5, y: 1.2, z: 0, vx: 16, vy: 0, vz: 0, r: 0.8, t: 0, life: 200, dmg: 100, stun: 20 });
    run(m, 20); const [s] = m.shots;
    assert.ok(s.vz > 3, `vz ${s.vz}`);
    assert.ok(Math.abs(Math.hypot(s.vx, s.vy, s.vz) - 16) < 1e-6);
  }
});

test('Rạch Không Gian: đi 10 m, ở rìa vẫn nằm trong sân', () => {
  const m = fight('ho', 'thuy', [0, 0, 20], [20, 0, -5]);
  run(m, KITS.ho.c.wind + 2, tap('c', { aim: { x: 0, y: 1, z: -40 } })); assert.ok(Math.abs(m.f[0].z - 10) < 0.8, `${m.f[0].z}`);
  Object.assign(m.f[0], { x: 0, y: 0, z: 28 }); m.f[0].cd.c = 0;
  run(m, KITS.ho.c.wind + 2, tap('c', { aim: { x: 0, y: 1, z: 80 } })); assert.ok(Math.hypot(m.f[0].x, m.f[0].z) <= 30);
});

test('ngắm lên trời: chiêu đặt dưới đất rơi ở rìa tầm', () => {
  for (const [id, key] of [['thuy', 'v'], ['thuy', 'x'], ['hoa', 'v'], ['ho', 'x']]) {
    const m = fight(id, id === 'ho' ? 'thuy' : 'ho', [0, 0, 20], [20, 0, 0]);
    run(m, 20, tap(key, { aim: { x: 0, y: 60, z: -30 } }));
    const [q] = m.zones; assert.ok(Math.abs(20 - q.z - KITS[id][key].range) < 0.5, `${id} ${key} ${q.z}`);
  }
});

test('ngắm trùng chỗ đứng hoặc ngắm hỏng thì không ra NaN', () => {
  for (const id of ['thuy', 'hoa', 'ho']) for (const key of ['atk', 'z', 'x', 'c', 'v', 'f']) for (const bad of ['self', null, { x: NaN, y: 0, z: 0 }]) {
    const m = fight(id, id === 'ho' ? 'thuy' : 'ho', [0, 0, 5]); full(m, 0);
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
