import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS, tone } from '../src/sim/data.js';
import { mountUp } from '../src/sim/skills.js';
import { idle, step } from '../src/sim/match.js';
import { PLACED, SHAPES, SIDE, createAimer, drag, nearest, plan, point, stick, track } from '../src/view/touchaim.js';
import { fight } from './helpers.js';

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
function play(id, foe, key, v, { n = 90, run = 0, at = [0, 0, 9], ride = 0 } = {}) {
  const m = fight(id, foe, at, [0, 0, 0]); if (ride) { mountUp(m.f[0]); m.f[0].ride = ride; }
  const A = createAimer(), seen = [], hold = v && plan(m.f[0], SHAPES[tone(m.f[0])][key], v, 0); A.cast(key, hold);
  for (let i = 0; i < n; i++) { const a = { ...idle(), [key]: SHAPES[tone(m.f[0])][key].hold === true ? i < 70 : i === 0, aim: A.at(m.f[0], m.f[1]) }, b = { ...idle(), yaw: 0, side: run }; step(m, [a, b]); seen.push(...m.events); }
  return seen.filter((e) => (e.t === 'hit' || e.t === 'cut') && e.by === 0).length;
}
test('chạm một cái là chiêu tự trúng địch đứng yên', () => { for (const [id, k, z] of [['thuy', 'z', 9], ['thuy', 'x', 9], ['thuy', 'c', 9], ['thuy', 'v', 9], ['hoa', 'z', 7], ['hoa', 'x', 9], ['hoa', 'c', 7], ['hoa', 'v', 9], ['ho', 'z', 6], ['ho', 'x', 9], ['ho', 'v', 6], ['giong', 'z', 5], ['giong', 'x', 8], ['giong', 'c', 9], ['giong', 'v', 9], ['son', 'z', 9], ['son', 'x', 9], ['son', 'c', 7], ['son', 'v', 9]]) assert.ok(play(id, 'thuy', k, null, { at: [0, 0, z], n: 240 }) > 0, `${id} ${k}`); });
test('Thánh Gióng cưỡi ngựa: chạm và kéo theo đúng bộ chiêu mới, sắp hết giờ thì chạm F phóng ngựa', () => {
  for (const [k, z] of [['z', 5], ['x', 8], ['c', 9], ['v', 9], ['f', 12]]) { const ride = k === 'f' ? 120 : 600; assert.ok(play('giong', 'hoa', k, null, { at: [0, 0, z], ride }) > 0, k); }
  assert.equal(play('giong', 'hoa', 'v', { x: 1, y: 0 }, { ride: 600 }), 0);
});
test('kéo sang hướng khác thì đánh ra hướng đó, không tự kéo về địch', () => { for (const [id, k] of [['thuy', 'z'], ['thuy', 'v'], ['ho', 'x'], ['hoa', 'v'], ['giong', 'v'], ['son', 'z'], ['son', 'x']]) { assert.equal(play(id, 'hoa', k, { x: 1, y: 0 }), 0, `${id} ${k}`); assert.ok(play(id, 'hoa', k, { x: 0, y: SHAPES[id][k].len && PLACED[SHAPES[id][k].kind] ? -9 / SHAPES[id][k].len : -1 }) > 0, `${id} ${k} kéo thẳng`); } });
test('tự ngắm không phải là trúng chắc: địch chạy ngang ở xa vẫn thoát được đạn', () => { assert.equal(play('son', 'hoa', 'z', null, { run: 1, at: [0, 0, 22], n: 60 }), 0); });
test('Lỗ Sâu: chạm thì hiện ra sau lưng địch, chạm lần nữa thì về', () => {
  const m = fight('ho', 'thuy', [0, 0, 7]), A = createAimer(), go = (on) => { if (on) A.cast('c'); for (let i = 0; i < 30; i++) step(m, [{ ...idle(), c: on && i === 0, aim: A.at(m.f[0], m.f[1]) }, idle()]); }; go(true); assert.ok(m.f[0].z < m.f[1].z - 1); go(true); assert.ok(m.f[0].z > 6);
});
test('Vẽ Rồng: kéo tới đâu rồng bay tới đó, thả tay ra là bấm lần nữa nên rồng nổ', () => {
  const m = fight('hoa', 'thuy', [0, 0, 9]), A = createAimer(), s = SHAPES.hoa.v, live = (v) => ({ key: 'v', plan: plan(m.f[0], s, v, 0) }); assert.equal(s.hold, 'steer'); A.cast('v'); let x = 0, boom = 0;
  for (let i = 0; i < 120; i++) { step(m, [{ ...idle(), v: i === 0 || i === 70, aim: A.at(m.f[0], m.f[1], i < 70 ? live({ x: i < 40 ? 0.8 : -0.8, y: -0.3 }) : null) }, idle()]); const d = m.shots.find((q) => q.kind === 'dragon'); if (d && i < 45) x = Math.max(x, d.x); boom += m.events.some((e) => e.t === 'land' && e.kind === 'ink'); } assert.ok(x > 3, `${x}`); assert.equal(boom, 1);
});
test('chạm thì ngắm chậm hơn địch một nhịp: địch đang chạy phải kéo tay đón đầu mới trúng', () => {
  const m = fight('ho', 'hoa', [0, 0, 9], [0, 0, 0]), A = createAimer(), go = (key) => { let p; if (key) A.cast(key); for (let i = 0; i < 5; i++) { m.f[1].x += 0.1; p = A.at(m.f[0], m.f[1]); } return m.f[1].x - p.x; };
  for (let i = 0; i < 40; i++) A.at(m.f[0], m.f[1]); near(go(null), 0); near(go('x'), 1); A.reset(); near(go('c'), 0); // đánh thường và dịch chuyển ra sau lưng thì bám ngay
  near(A.spot(m.f[0], m.f[1], 'x').x, m.f[1].x - 0.4); // vòng báo trên sân phải chỉ đúng chỗ sẽ nhắm
});
test('chiêu tung xong thì hết khoá hướng, chiêu sau lại tự ngắm địch', () => {
  const m = fight('ho', 'hoa', [0, 0, 9], [0, 0, 0]), A = createAimer(); A.cast('x', plan(m.f[0], SHAPES.ho.x, { x: 1, y: 0 }, 0)); let side = 0;
  for (let i = 0; i < 80; i++) { const aim = A.at(m.f[0], m.f[1]); if (m.f[0].act) side = Math.max(side, aim.x); step(m, [{ ...idle(), x: i === 0, aim }, idle()]); }
  assert.ok(side > 3); const p = A.at(m.f[0], m.f[1]); near(p.x, m.f[1].x, 0.01); near(p.z, m.f[1].z, 0.01);
});
test('bấm hụt vì đang hồi chiêu thì khoá hướng cũng tự hết', () => {
  const m = fight('ho', 'hoa', [0, 0, 9], [0, 0, 0]), A = createAimer(); m.f[0].cd.x = 200; A.cast('x', plan(m.f[0], SHAPES.ho.x, { x: 1, y: 0 }, 0));
  let p; for (let i = 0; i < 30; i++) p = A.at(m.f[0], m.f[1]); near(p.x, 0, 0.01);
});

const lateral = (yaw, p, e) => (e.x - p.x) * Math.cos(yaw) - (e.z - p.z) * Math.sin(yaw), ahead = (yaw, p, e) => -(e.x - p.x) * Math.sin(yaw) - (e.z - p.z) * Math.cos(yaw);
test('máy quay tự xoay cho tới khi địch nằm giữa màn hình', () => {
  for (const e of [{ x: 5, z: 5 }, { x: -8, z: 1 }, { x: 0, z: 12 }, { x: 3, z: -3 }]) { let y = 0; const p = { x: 0, z: 0 }; for (let i = 0; i < 120; i++) y = track(y, p, e, 1 / 60); near(lateral(y, p, e), SIDE, 0.1); assert.ok(ahead(y, p, e) > 0); }
});
test('máy quay không quay phắt khi hai người đi xuyên qua nhau', () => {
  const p = { x: 0, z: 0 }; let y = 0, max = 0; for (let i = 0; i < 60; i++) { const e = { x: 0.3, z: -1.5 + i * 0.05 }, n = track(y, p, e, 1 / 60); max = Math.max(max, Math.abs(n - y)); y = n; } assert.ok(max < 0.1, `${max} rad một khung`);
  assert.equal(track(1.2, p, { x: 0, z: 0 }, 1 / 60), 1.2); // đứng chồng lên nhau thì giữ nguyên
});
