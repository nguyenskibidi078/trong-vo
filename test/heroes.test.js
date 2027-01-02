import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { FIGURES } from '../src/view/figures.js';
import { MOI } from '../src/view/heroes.js';
import { inflate, unpack } from '../src/view/flesh.js';
import { compose, createFlow, solve } from '../src/view/moves.js';
import { createLife } from '../src/view/motion.js';
import { U } from '../src/view/glsl.js';

const load = async (id) => unpack(await inflate(readFileSync(new URL(`../assets/tuong/${id}.bin`, import.meta.url))));
const JOINTS = ['root', 'body', 'hips', 'torso', 'head', 'aL', 'eL', 'aR', 'eR', 'lL', 'kL', 'fL', 'lR', 'kR', 'fR', 'hold'];

test('tướng nào cũng có đủ lưới và ba ảnh, cả bộ dưới 4,5 MB', () => {
  const files = readdirSync(new URL('../assets/tuong/', import.meta.url)); let sum = 0;
  for (const id in FIGURES) for (const f of ['.bin', '-mau.webp', '-noi.webp', '-chat.webp']) { assert.ok(files.includes(id + f), id + f); sum += readFileSync(new URL(`../assets/tuong/${id}${f}`, import.meta.url)).length; }
  assert.ok(sum < 4.5 * 1024 * 1024, `${sum}`);
});

for (const id in FIGURES) test(`${id}: bản mới thay được bản cũ`, async () => {
  const body = await load(id), old = FIGURES[id](), F = MOI[id](body, {}); assert.equal(F.name, old.name); assert.deepEqual(F.grip, old.grip);
  for (const k of JOINTS) assert.ok(F[k]?.isObject3D, k); for (const k of ['cloakU', 'form', 'ghost']) assert.equal(!!F[k], !!old[k], k); // main.js và các đoạn chiêu cuối dựa vào mấy thứ này
  for (const k of ['aL', 'eL', 'aR', 'eR', 'lL', 'kL', 'hold', 'head']) assert.ok(F[k].position.distanceTo(old[k].position) < 1e-6, `khớp ${k} phải đúng chỗ cũ để vũ khí chạm đúng tầm`);
  const g = body.geo, w = g.attributes.skinWeight.array, s = g.attributes.skinIndex.array, n = body.bones.length; assert.ok(g.index.count / 3 < 36000);
  for (let i = 0; i < w.length; i += 4) { const t = w[i] + w[i + 1] + w[i + 2] + w[i + 3]; assert.ok(Math.abs(t - 255) <= 1, `đỉnh ${i / 4} nặng ${t}`); for (let k = 0; k < 4; k++) assert.ok(s[i + k] < n); }
  // chạy, đánh, nhảy, ngã ba giây: không khớp nào ra số hỏng, không xương nào văng khỏi người
  const flow = createFlow(), life = createLife(1), v = F.root.position.clone(); F.form?.(1); F.ghost?.(0.5); F.ghost?.(0);
  for (let i = 0; i < 180; i++) {
    const t = i / 60, p = { walk: t * 9, run: i < 90 ? 1 : 0, dir: [0, 1], air: i > 120 ? 1 : 0, vy: 5 - (i - 120) / 6, land: 0, lean: 0, act: i > 60 && i < 110 ? { key: 'cutR', wu: 1, sw: Math.max(1e-4, (i - 60) / 50), a: 1 } : null, hurt: i > 100 && i < 116 ? 1 : 0, limp: 0 };
    U.uTime.value = 50 + t; F.root.position.set(Math.sin(t) * 5, i > 120 ? 1 : 0, t * 6); solve(F, life.step(flow.step(compose(F, p, t), 1 / 60), p, 1 / 60, t));
    for (const b of F.rig.skel.bones) { v.setFromMatrixPosition(b.matrix); assert.ok(Number.isFinite(v.x + v.y + v.z) && v.length() < 4, `${b.name} ở ${v.toArray()}`); }
  }
});
