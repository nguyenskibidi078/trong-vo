import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FIGURES } from '../src/view/figures.js';
import { CLIP_NAMES, compose, createFlow, fade, solve, stride } from '../src/view/moves.js';

const cast = Object.fromEntries(Object.entries(FIGURES).map(([id, make]) => [id, make()])), V = () => new THREE.Vector3();
// Đo dáng thật trên khung xương, sau khi mọi khớp đã quay
function look(F, P) {
  solve(F, P); F.root.updateMatrixWorld(true); const at = (o, x = 0, y = 0, z = 0) => o.localToWorld(V().set(x, y, z)), hip = at(F.body);
  const hand = at(F.hold), left = at(F.eL, 0, -F.size.fore - 0.06, 0), axis = at(F.hold, 0, 1, 0).sub(hand).normalize(), want = V().set(P.gx, P.gy, P.gz).add(F.hips.position).applyQuaternion(F.body.quaternion).add(hip);
  return { hand, left, tip: at(F.hold, 0, { ho: -1.86, thuy: -1.62, giong: -2.45, son: -1.45, loi: -1.5, cao: -1.2, ly: -0.36, lac: -1.36 }[F.name] ?? -2, 0), slip: hand.distanceTo(want), off: V().copy(left).sub(hand).cross(axis).length(), soles: [F.fL, F.fR].map((f) => Math.min(at(f, 0, -0.045, 0.175).y, at(f, 0, -0.045, -0.075).y)), feet: [F.fL, F.fR].map((f) => at(f)) };
}
const OWN = { thuy: ['flowR', 'flowL', 'flowS', 'flowV', 'castA', 'castB', 'castC', 'stir', 'surf', 'plunge', 'heave'], hoa: ['brushR', 'brushL', 'brushS', 'brushV', 'unroll', 'inkR', 'inkL', 'flick', 'rise', 'paint', 'stroke'], ho: ['voidR', 'voidL', 'voidS', 'voidV', 'cleave', 'reap', 'grasp', 'gape', 'slip', 'eclipse', 'push'], giong: ['stabA', 'buttL', 'reapG', 'pound', 'stabC', 'rally', 'wheel', 'hurl', 'ignite'], 'giong+': ['breathe', 'bound', 'charge', 'sweepR', 'sweepL', 'sweepV', 'wrench', 'release'], son: ['hewR', 'hewL', 'hewS', 'hewV', 'loose', 'prise', 'canter', 'stamp', 'uplift'], loi: ['maulR', 'maulL', 'whirl', 'smash', 'smite', 'summon', 'bolt', 'storm', 'skyfall'], cao: ['snapA', 'snapB', 'brace', 'spray', 'toss', 'vault', 'loft', 'oracle'], ly: ['rakeR', 'rakeL', 'twist', 'rend', 'lungeA', 'lungeB', 'lungeC', 'charm', 'wrest', 'pounce', 'tails', 'howl'], lac: ['chemR', 'chemL', 'chemS', 'chemV', 'khucA', 'khucB', 'khucC', 'nemSat', 'hoaRong', 'quanC', 'tramA', 'tramB', 'tramC', 'gomNhat', 'laoKiem'] }, RIDING = [...OWN['giong+'], 'canter', 'skyfall', 'vault', 'pounce', 'hoaRong'], SEAT = 1.17; // ngồi trên yên thì mũi vũ khí còn cách đất thêm chừng ấy
cast['giong+'] = cast.giong; const seat = (id) => id === 'giong+';
const clipsOf = (id) => CLIP_NAMES.filter((k) => OWN[id].includes(k) || (!seat(id) && !Object.values(OWN).some((list) => list.includes(k))));

test('mọi đòn: tay với tới vũ khí, hai tay nắm đúng cán, chân đứng trên mặt đất', () => {
  const bad = [];
  for (const id in cast) for (const key of clipsOf(id)) { let slip = 0, off = 0, sink = 9, lift = 0, tip = 9; for (let i = 0; i <= 40; i++) {
    const P = compose(cast[id], { seat: seat(id), act: { key, wu: 1, sw: i / 40, a: 1, h: 0.3 } }, 0), r = look(cast[id], P); slip = Math.max(slip, r.slip); if (P.ok > 0.99) off = Math.max(off, r.off); sink = Math.min(sink, ...r.soles); lift = Math.max(lift, Math.min(...r.soles)); tip = Math.min(tip, r.tip.y); } // vault: lộn ngược khi đang ở trên cao gần hai mét nên đầu nỏ chúc xuống không chạm đất
    if (slip > 0.1 || off > 0.08 || sink < -0.05 || (lift > 0.1 && !RIDING.includes(key)) || (tip < (seat(id) ? -SEAT : -0.3) && key !== 'plunge' && key !== 'vault')) bad.push(`${id} ${key}: tay hụt ${slip.toFixed(2)}, tay trái lệch cán ${off.toFixed(2)}, chân ${sink.toFixed(2)}..${lift.toFixed(2)}, mũi ${tip.toFixed(2)}`); }
  assert.deepEqual(bad, []);
});
test('đứng, chạy mọi hướng, tiếp đất: chân không lún, tay không hụt', () => {
  const bad = [];
  for (const id in cast) for (const [name, p] of [['đứng', {}], ['menu', { rest: 1 }], ['chạy', { run: 1 }], ['đi', { run: 0.4 }], ['ngang', { run: 1, dir: [1, 0] }], ['lùi', { run: 1, dir: [0, -1] }], ['nhún', { land: 1 }], ['lướt tới', { dash: { k: 1, x: 0, z: 1 } }], ['lướt lùi', { dash: { k: 1, x: 0, z: -1 } }], ['lướt trái', { dash: { k: 1, x: 1, z: 0 } }], ['lướt phải', { dash: { k: 1, x: -1, z: 0 } }]]) { let slip = 0, sink = 9, off = 0, tip = 9; for (let i = 0; i < 24; i++) { const P = compose(cast[id], { seat: seat(id), ...p, walk: i * 0.262 }, i), r = look(cast[id], P); slip = Math.max(slip, r.slip); sink = Math.min(sink, ...r.soles); tip = Math.min(tip, r.tip.y); if (P.ok > 0.99) off = Math.max(off, r.off); }
    if (slip > 0.06 || sink < -0.05 || off > 0.06 || tip < -0.12) bad.push(`${id} ${name}: tay hụt ${slip.toFixed(2)}, lệch cán ${off.toFixed(2)}, chân ${sink.toFixed(2)}, mũi ${tip.toFixed(2)}`); }
  assert.deepEqual(bad, []);
});
test('dáng Block: tay với tới vũ khí, hai tay nắm đúng cán, chân đứng trên đất, kể cả lúc bị nện và lúc perfect', () => {
  const bad = []; for (const id in cast) for (const g of [{ k: 1 }, { k: 1, hit: 1 }, { k: 1, ok: 1 }]) for (const p of [{}, { run: 0.45, walk: 1 }, { run: 0.45, walk: 3, dir: [1, 0] }]) { const P = compose(cast[id], { seat: seat(id), ...p, guard: g }, 0), r = look(cast[id], P), sink = Math.min(...r.soles);
    if (r.slip > 0.1 || (P.ok > 0.99 && r.off > 0.08) || sink < -0.05 || r.hand.z < (g.hit ? 0.08 : 0.15)) bad.push(`${id} ${JSON.stringify(g)} ${p.run ?? 0}: tay hụt ${r.slip.toFixed(2)}, lệch cán ${r.off.toFixed(2)}, chân ${sink.toFixed(2)}, tay trước ${r.hand.z.toFixed(2)}`); }
  assert.deepEqual(bad, []);
});
test('chạy không trượt chân: bàn chân đang bám đất đứng yên so với sân', () => {
  for (const run of [0.4, 0.7, 1]) { const v = run * 8, dt = 1 / 60, step = (dt * v * Math.PI * 2) / stride(run); let walk = 0, z = 0, was = null, slide = 0, n = 0;
    for (let i = 0; i < 120; i++) { const r = look(cast.thuy, compose(cast.thuy, { run, walk }, 0)); r.feet.forEach((f, s) => { if (was && f.y < 0.07 && was[s].y < 0.07) { slide += Math.abs(f.z - was[s].z + v * dt); n++; } }); was = r.feet; walk += step; }
    assert.ok(n > 5); assert.ok(slide / n < 0.03, `chạy ${run}: trượt ${(slide / n).toFixed(3)} m mỗi khung`); }
});
test('đổi động tác giữa chừng thì tay không nhảy cóc', () => {
  for (const id in cast) for (const a of clipsOf(id)) for (const b of clipsOf(id)) {
    const F = cast[id], flow = createFlow(), at = (key, sw) => compose(F, { seat: seat(id), act: { key, wu: 1, sw, a: 1 } }, 0), one = look(F, flow.step(at(a, 0.3), 1 / 60)).hand; flow.cut(24); const two = look(F, flow.step(at(b, 0.001), 1 / 60)).hand; assert.ok(one.distanceTo(two) < 0.62, `${id} ${a} sang ${b}: ${one.distanceTo(two).toFixed(2)} m`); }
});
test('đòn nào cũng về hẳn thế thủ ở khung cuối, không ra số hỏng', () => {
  for (const id in cast) for (const key of clipsOf(id)) { assert.equal(fade(key, 0), 1, key); assert.equal(fade(key, 1), 0, key);
    for (const sw of [1e-4, 0.5, 1]) { const P = compose(cast[id], { seat: seat(id), act: { key, wu: 1, sw, a: fade(key, sw) }, run: 0.5, air: 0.3, land: 0.5 }, 0); for (const q in P) assert.ok(Number.isFinite(P[q]), `${id} ${key} ${sw}: ${q}`); } }
});
