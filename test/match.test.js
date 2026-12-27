import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, damage, idle, step } from '../src/sim/match.js';
import { KITS, RULES } from '../src/sim/data.js';
import { fight, run, tap } from './helpers.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} khác ${b}`);

test('trần combo: mất đúng 40% máu rồi được miễn sát thương 1 giây', () => {
  const m = fight('hoa', 'thuy');
  for (let k = 0; k < 10; k++) damage(m, 0, { dmg: 100, stun: 30, key: 'z' });
  near(m.f[1].hp, KITS.thuy.hp * 0.6);
  assert.equal(m.f[1].invuln, 60);
});

test('trần combo tính theo máu gốc của người dính', () => {
  const m = fight('thuy', 'hoa');
  for (let k = 0; k < 10; k++) damage(m, 0, { dmg: 100, stun: 30, key: 'z' });
  near(m.f[1].hp, KITS.hoa.hp * 0.6);
});

test('choáng giảm còn 85% ở mỗi đòn sau', () => {
  const m = fight('hoa', 'thuy');
  damage(m, 0, { dmg: 10, stun: 60, key: 'z' });
  assert.equal(m.f[1].stun, 60);
  m.f[1].stun = 0;
  damage(m, 0, { dmg: 10, stun: 60, key: 'z' });
  assert.equal(m.f[1].stun, 51);
});

test('combo xoá sau nửa giây tự do', () => {
  const m = fight('hoa', 'thuy', [0, 0, 20]);
  damage(m, 0, { dmg: 100, stun: 10, key: 'z' });
  run(m, 10 + 25);
  assert.equal(m.f[1].combo.dmg, 100);
  run(m, 10);
  assert.equal(m.f[1].combo.dmg, 0);
  assert.equal(m.f[1].combo.n, 0);
});

test('né: lướt 6 m, miễn sát thương 12 nhịp, có 2 lượt, 4 giây hồi một lượt', () => {
  const m = fight('hoa', 'thuy', [0, 0, 20]);
  const x0 = m.f[1].x, z0 = m.f[1].z;
  run(m, 1, {}, { dash: true, side: 1 });
  assert.equal(damage(m, 0, { dmg: 100, stun: 10, key: 'z' }), false);
  assert.equal(m.f[1].hp, KITS.thuy.hp);
  run(m, 14);
  const d = Math.hypot(m.f[1].x - x0, m.f[1].z - z0);
  assert.ok(d > 5.7 && d < 7.2, `lướt ${d}`);
  assert.equal(damage(m, 0, { dmg: 100, stun: 0, key: 'z' }), true);
  run(m, 1, {}, { dash: true });
  assert.equal(m.f[1].dashes, 0);
  run(m, 20);
  run(m, 1, {}, { dash: true });
  assert.equal(m.f[1].iframes, 0, 'hết lượt thì không né được');
  run(m, 245);
  assert.equal(m.f[1].dashes, 1);
});

test('không né được khi đang choáng', () => {
  const m = fight('hoa', 'thuy', [0, 0, 20]);
  damage(m, 0, { dmg: 10, stun: 30, key: 'z' });
  run(m, 5, {}, tap('dash'));
  assert.equal(m.f[1].iframes, 0);
  assert.equal(m.f[1].dashes, 2);
});

test('nộ: gây 500 được 40, chịu 500 được 60, tối đa 100', () => {
  const m = fight('hoa', 'ho');
  for (let k = 0; k < 5; k++) { damage(m, 0, { dmg: 100, stun: 0, key: 'z' }); m.f[1].combo.dmg = 0; m.f[1].invuln = 0; }
  near(m.f[0].rage, 40);
  near(m.f[1].rage, 60);
  for (let k = 0; k < 5; k++) { damage(m, 0, { dmg: 100, stun: 0, key: 'z' }); m.f[1].combo.dmg = 0; m.f[1].invuln = 0; }
  assert.equal(m.f[1].rage, 100);
});

test('đánh thường: chuỗi 25, 25, 25, 40', () => {
  const m = fight('thuy', 'ho', [0, 0, 1.6]);
  const hits = run(m, 100, { atk: true }).filter((e) => e.t === 'hit').slice(0, 4).map((e) => e.dmg);
  assert.deepEqual(hits, [25, 25, 25, 40]);
});

test('đánh thường ngoài tầm 3,5 m thì trượt', () => {
  const m = fight('thuy', 'ho', [0, 0, 4.6]);
  assert.equal(run(m, 18, tap('atk')).filter((e) => e.t === 'hit').length, 0);
});

test('hai bên trúng đòn cùng nhịp thì cùng dính', () => {
  const m = fight('thuy', 'ho', [0, 0, 1.6]);
  run(m, 8, { atk: true }, { atk: true });
  assert.equal(KITS.thuy.hp - m.f[0].hp, 25);
  assert.equal(KITS.ho.hp - m.f[1].hp, 25);
});

test('cùng gục thì đánh lại hiệp đó, không ai được điểm', () => {
  const m = fight('thuy', 'ho', [0, 0, 1.6]);
  m.f[0].hp = m.f[1].hp = 5;
  run(m, 8, { atk: true }, { atk: true });
  assert.equal(m.phase, 'over');
  run(m, RULES.over + 1);
  assert.deepEqual([m.phase, m.round, m.f[0].wins, m.f[1].wins], ['ready', 1, 0, 0]);
});

test('hết giờ: ai còn nhiều phần trăm máu hơn thì thắng', () => {
  const m = fight('thuy', 'ho', [0, 0, 15]);
  m.f[0].hp = KITS.thuy.hp * 0.6; m.f[1].hp = KITS.ho.hp * 0.58;
  m.clock = 2;
  run(m, 3);
  assert.deepEqual([m.phase, m.f[0].wins, m.f[1].wins], ['over', 1, 0]);
});

test('thắng 2 hiệp thì xong trận', () => {
  const m = fight('thuy', 'ho', [0, 0, 15]);
  m.f[1].hp = 0; run(m, 1); run(m, RULES.over + RULES.ready + 2);
  assert.deepEqual([m.phase, m.round], ['fight', 2]);
  m.f[1].hp = 0; run(m, 1); run(m, RULES.over + 2);
  assert.deepEqual([m.phase, m.winner], ['done', 0]);
});

test('sang hiệp mới thì mọi thứ sạch', () => {
  const m = fight('hoa', 'ho', [0, 0, 12]);
  run(m, 60, tap('x'), tap('z'));
  assert.ok(m.zones.length > 0);
  m.f[1].hp = 0; m.f[0].rage = 80; run(m, 1); run(m, RULES.over + 1);
  assert.equal(m.zones.length + m.shots.length, 0);
  for (const f of m.f) { assert.equal(f.hp, f.max); assert.equal(f.rage, 0); assert.equal(f.dashes, 2); assert.equal(f.combo.dmg, 0); assert.ok(Object.values(f.cd).every((c) => c === 0)); }
});

test('phím giữ sẵn từ lúc đếm ngược không tự tung chiêu', () => {
  const m = createMatch('hoa', 'ho');
  for (let k = 0; k < RULES.ready + 20; k++) step(m, [{ ...idle(), v: true }, idle()]);
  assert.equal(m.phase, 'fight');
  assert.equal(m.f[0].cd.v, 0);
});

test('bị hất mạnh ở rìa vẫn nằm trong mặt trống', () => {
  const m = fight('hoa', 'thuy', [0, 0, 20], [29, 0, 0]);
  damage(m, 0, { dmg: 10, stun: 60, push: [60, 5, 0], key: 'v' });
  run(m, 60);
  assert.ok(Math.hypot(m.f[1].x, m.f[1].z) <= 30);
});

test('nhảy đôi cao hơn nhảy đơn, rồi rơi lại đúng mặt trống', () => {
  const top = (...at) => { const m = fight('thuy', 'ho', [-13, 0, -9], [20, 0, 0]); let y = 0; run(m, 120, (k) => { y = Math.max(y, m.f[0].y); return { jump: at.includes(k) }; }); near(m.f[0].y, 0); assert.equal(m.f[0].ground, true); return y; };
  assert.ok(top(0, 20) > top(0) + 1);
});
