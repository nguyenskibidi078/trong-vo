import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS, tone } from '../src/sim/data.js';
import { mountUp } from '../src/sim/skills.js';
import { idle, step } from '../src/sim/match.js';
import { PLACED, SHAPES, SIDE, createAimer, drag, nearest, plan, point, sees, stick } from '../src/view/touchaim.js';
import { fight } from './helpers.js';

// Tia giữa màn hình từ người f, lệch a rad so với hướng tới địch e
const tia = (f, e, a = 0) => { const y = Math.atan2(e.x - f.x, e.z - f.z) + a, dx = Math.sin(y), dz = Math.cos(y); return { x: f.x, z: f.z, dx, dz, far: { x: f.x + dx * 9, y: 0, z: f.z + dz * 9 } }; };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} khác ${b}`);

test('cần gạt chốt về tám hướng như phím WASD', () => {
  assert.deepEqual(stick(0, -40, 10), [1, 0]); assert.deepEqual(stick(40, 0, 10), [0, 1]); assert.deepEqual(stick(-30, 30, 10), [-1, -1]);
  assert.deepEqual(stick(4, -40, 10), [1, 0]); assert.deepEqual(stick(25, -30, 10), [1, 1]); assert.deepEqual(stick(5, 5, 10), [0, 0]);
  for (let a = 0; a < 6.3; a += 0.05) for (const v of stick(Math.cos(a) * 50, Math.sin(a) * 50, 10)) assert.ok([-1, 0, 1].includes(v) && !Object.is(v, -0));
});
test('chạm hơi lệch vẫn trúng nút gần nhất, chạm xa thì không', () => {
  const list = [{ k: 'atk', x: 100, y: 100, r: 40 }, { k: 'q', x: 20, y: 100, r: 24 }, { k: 'z', x: 0, y: 0, r: 0 }];
  assert.equal(nearest(list, 104, 90), 'atk'); assert.equal(nearest(list, 44, 100), 'q'); assert.equal(nearest(list, 100, 160), null); assert.equal(nearest(list, 0, 0), null); // nút đang ẩn có bán kính 0
});
test('kéo ít thì coi như chạm, kéo quá vòng thì dừng ở mép', () => {
  assert.equal(drag(6, 6, 14, 70), null); const v = drag(300, 0, 14, 70); near(v.x, 1); near(v.y, 0); const h = drag(0, -42, 14, 70); near(h.x, 0); near(h.y, -0.6);
});
test('mọi chiêu của mọi nhân vật đều có vùng ngắm', () => { for (const id in KITS) for (const k of 'zxcvf') assert.ok(SHAPES[id][k]?.kind, `${id} ${k}`); });

test('kéo lên là ra phía trước máy quay, kéo phải là sang phải', () => {
  const f = { x: 1, y: 0, z: 2 }, e = { x: 1, y: 0, z: -8 }, s = { kind: 'spot', len: 20, r: 3 };
  let p = point(plan(f, s, { x: 0, y: -1 }, 0), f, e); near(p.x, 1); near(p.z, -18);
  p = point(plan(f, s, { x: 0.5, y: 0 }, 0), f, e); near(p.x, 11); near(p.z, 2);
  p = point(plan(f, s, { x: 0, y: -1 }, Math.PI / 2), f, e); near(p.x, -19); near(p.z, 2);
});
test('thả tay rồi chạy tiếp: chiêu thả xuống đất giữ nguyên chỗ, chiêu bắn thẳng giữ nguyên hướng', () => {
  const f = { x: 0, y: 0, z: 0 }, e = { x: 0, y: 0, z: -10 }, spot = plan(f, { kind: 'spot', len: 20, r: 3 }, { x: 0, y: -0.5 }, 0), line = plan(f, { kind: 'line', len: 24, half: 1 }, { x: 1, y: 0 }, 0), g = { x: 4, y: 0, z: 4 };
  near(point(spot, g, e).x, 0); near(point(spot, g, e).z, -10); const p = point(line, g, e); assert.ok(p.x > 8); near(p.z, 4);
});

// Đánh thật trong trận mô phỏng bằng đúng đường đi của bản điện thoại
function play(id, foe, key, v, { n = 90, run = 0, at = [0, 0, 9], ride = 0, lech = 0 } = {}) {
  const m = fight(id, foe, at, [0, 0, 0]); if (ride) { mountUp(m.f[0]); m.f[0].ride = ride; }
  const A = createAimer(), seen = [], hold = v && plan(m.f[0], SHAPES[tone(m.f[0])][key], v, 0); A.cast(key, hold);
  for (let i = 0; i < n; i++) { const a = { ...idle(), [key]: SHAPES[tone(m.f[0])][key].hold === true ? i < 70 : i === 0, aim: A.at(m.f[0], m.f[1], tia(m.f[0], m.f[1], lech)) }, b = { ...idle(), yaw: 0, side: run }; step(m, [a, b]); seen.push(...m.events); }
  return seen.filter((e) => (e.t === 'hit' || e.t === 'cut') && e.by === 0).length;
}
test('để địch vào giữa màn hình rồi chạm là trúng địch đứng yên', () => { for (const [id, k, z] of [['thuy', 'z', 9], ['thuy', 'x', 9], ['thuy', 'c', 9], ['thuy', 'v', 9], ['hoa', 'z', 7], ['hoa', 'x', 9], ['hoa', 'c', 7], ['hoa', 'v', 9], ['ho', 'z', 6], ['ho', 'x', 9], ['ho', 'v', 6], ['giong', 'z', 5], ['giong', 'x', 8], ['giong', 'c', 9], ['giong', 'v', 9], ['son', 'z', 9], ['son', 'x', 9], ['son', 'c', 7], ['son', 'v', 9]]) assert.ok(play(id, 'thuy', k, null, { at: [0, 0, z], n: 240 }) > 0, `${id} ${k}`); });
test('Thánh Gióng cưỡi ngựa: chạm và kéo theo đúng bộ chiêu mới, sắp hết giờ thì chạm F phóng ngựa', () => {
  for (const [k, z] of [['z', 5], ['x', 8], ['c', 9], ['v', 9], ['f', 12]]) { const ride = k === 'f' ? 120 : 600; assert.ok(play('giong', 'hoa', k, null, { at: [0, 0, z], ride }) > 0, k); }
  assert.equal(play('giong', 'hoa', 'v', { x: 1, y: 0 }, { ride: 600 }), 0);
});
test('kéo sang hướng khác thì đánh ra hướng đó, không tự kéo về địch', () => { for (const [id, k] of [['thuy', 'z'], ['thuy', 'v'], ['ho', 'x'], ['hoa', 'v'], ['giong', 'v'], ['son', 'z'], ['son', 'x']]) { assert.equal(play(id, 'hoa', k, { x: 1, y: 0 }), 0, `${id} ${k}`); assert.ok(play(id, 'hoa', k, { x: 0, y: SHAPES[id][k].len && PLACED[SHAPES[id][k].kind] ? -9 / SHAPES[id][k].len : -1 }) > 0, `${id} ${k} kéo thẳng`); } });
test('tự ngắm không phải là trúng chắc: địch chạy ngang ở xa vẫn thoát được đạn', () => { assert.equal(play('son', 'hoa', 'z', null, { run: 1, at: [0, 0, 22], n: 60 }), 0); });
test('Lỗ Sâu: chạm thì hiện ra sau lưng địch, chạm lần nữa thì về', () => {
  const m = fight('ho', 'thuy', [0, 0, 7]), A = createAimer(), go = (on) => { if (on) A.cast('c'); for (let i = 0; i < 30; i++) step(m, [{ ...idle(), c: on && i === 0, aim: A.at(m.f[0], m.f[1], tia(m.f[0], m.f[1])) }, idle()]); }; go(true); assert.ok(m.f[0].z < m.f[1].z - 1); go(true); assert.ok(m.f[0].z > 6);
});
test('Vẽ Rồng: kéo tới đâu rồng bay tới đó, thả tay ra là bấm lần nữa nên rồng nổ', () => {
  const m = fight('hoa', 'thuy', [0, 0, 9]), A = createAimer(), s = SHAPES.hoa.v, live = (v) => ({ key: 'v', plan: plan(m.f[0], s, v, 0) }); assert.equal(s.hold, 'steer'); A.cast('v'); let x = 0, boom = 0;
  for (let i = 0; i < 120; i++) { step(m, [{ ...idle(), v: i === 0 || i === 70, aim: A.at(m.f[0], m.f[1], tia(m.f[0], m.f[1]), i < 70 ? live({ x: i < 40 ? 0.8 : -0.8, y: -0.3 }) : null) }, idle()]); const d = m.shots.find((q) => q.kind === 'dragon'); if (d && i < 45) x = Math.max(x, d.x); boom += m.events.some((e) => e.t === 'land' && e.kind === 'ink'); } assert.ok(x > 3, `${x}`); assert.equal(boom, 1);
});
test('đưa địch vào tâm rồi chạm chỉ nhắm chỗ nó đang đứng: địch chạy ngang thì trượt, phải tự nhìn chếch ra trước mặt nó mới trúng', () => {
  const ban = (don) => { const m = fight('thuy', 'hoa', [0, 0, 14], [0, 0, 0]), A = createAimer(), f = m.f[0], e = m.f[1]; let don0 = 0; A.cast('z');
    for (let i = 0; i < 70; i++) { const q = { x: e.x + (i > 2 ? don * (e.x > 0 ? 1 : -1) : 0), z: e.z }, r = tia(f, q); step(m, [{ ...idle(), z: i === 0, aim: A.at(f, e, r) }, { ...idle(), yaw: 0, side: 1 }]); don0 += m.events.filter((v) => v.t === 'hit' && v.by === 0).length; } return don0; };
  assert.equal(ban(0), 0); assert.ok(ban(3.2) > 0);
  const m = fight('ho', 'hoa', [0, 0, 9], [0, 0, 0]), A = createAimer(), t = tia(m.f[0], m.f[1]), a = A.spot(m.f[0], m.f[1], 'x', t), b = A.at(m.f[0], m.f[1], t); near(a.x, b.x); near(a.z, b.z); // vòng báo trên sân phải chỉ đúng chỗ sẽ nhắm
});
test('chiêu tung xong thì hết khoá hướng, chiêu sau lại theo tâm màn hình', () => {
  const m = fight('ho', 'hoa', [0, 0, 9], [0, 0, 0]), A = createAimer(); A.cast('x', plan(m.f[0], SHAPES.ho.x, { x: 1, y: 0 }, 0)); let side = 0;
  for (let i = 0; i < 80; i++) { const aim = A.at(m.f[0], m.f[1], tia(m.f[0], m.f[1])); if (m.f[0].act) side = Math.max(side, aim.x); step(m, [{ ...idle(), x: i === 0, aim }, idle()]); }
  assert.ok(side > 3); const p = A.at(m.f[0], m.f[1], tia(m.f[0], m.f[1])); near(p.x, m.f[1].x, 0.01); near(p.z, m.f[1].z, 0.01);
});
test('bấm hụt vì đang hồi chiêu thì khoá hướng cũng tự hết', () => {
  const m = fight('ho', 'hoa', [0, 0, 9], [0, 0, 0]), A = createAimer(); m.f[0].cd.x = 200; A.cast('x', plan(m.f[0], SHAPES.ho.x, { x: 1, y: 0 }, 0));
  let p; for (let i = 0; i < 30; i++) p = A.at(m.f[0], m.f[1], tia(m.f[0], m.f[1])); near(p.x, 0, 0.01);
});

test('không tự ngắm: địch ngoài tâm thì chạm chiêu nào cũng trượt, dù đứng gần', () => {
  for (const [id, k, z] of [['thuy', 'z', 9], ['thuy', 'v', 9], ['ho', 'x', 9], ['son', 'z', 9], ['son', 'x', 9], ['hoa', 'v', 9], ['loi', 'z', 8], ['cao', 'f', 9], ['ly', 'x', 9], ['giong', 'v', 9]]) for (const lech of [0.9, -0.9, 2.5]) assert.equal(play(id, 'thuy', k, null, { at: [0, 0, z], lech, n: 60 }), 0, `${id} ${k} lệch ${lech}`);
  const m = fight('ly', 'thuy', [0, 0, 2.2], [0, 0, 0]), A = createAimer(), p = A.at(m.f[0], m.f[1], tia(m.f[0], m.f[1], Math.PI / 2)); assert.ok(Math.hypot(p.x - m.f[1].x, p.z - m.f[1].z) > 2); // đánh thường cũng ra đúng hướng đang nhìn
});
test('ngón tay lệch chút ít vẫn tính là vào tâm, càng xa càng nới nhưng không quá bốn độ', () => {
  const r = { x: 0, z: 0, dx: 0, dz: -1 }; assert.ok(sees(r, { x: 0.6, z: -3 })); assert.ok(!sees(r, { x: 0.8, z: -3 })); assert.ok(sees(r, { x: 1.1, z: -20 })); assert.ok(!sees(r, { x: 1.4, z: -20 })); assert.ok(!sees(r, { x: 0, z: 3 })); assert.ok(SIDE > 1);
});
