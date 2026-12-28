import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KITS } from '../src/sim/data.js';
import { RECIPES, SR, loud, render } from '../src/view/synth.js';

const all = Object.fromEntries(Object.keys(RECIPES).map((k) => [k, render(k)])), src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const peak = (x) => x.reduce((a, v) => Math.max(a, Math.abs(v)), 0), first = (x, p = peak(x) * 0.2) => x.findIndex((v) => Math.abs(v) > p) / SR, end = (x, p = peak(x) * 0.25) => x.findLastIndex((v) => Math.abs(v) > p) / SR;

test('mọi tiếng đều có thật, không vỡ, không cụt đuôi và đúng độ to đã đặt', () => {
  for (const k in all) for (const x of all[k]) { assert.ok(x.every(Number.isFinite), `${k} có số hỏng`); assert.ok(peak(x) < 0.99, `${k} đỉnh ${peak(x)}`); assert.ok(Math.abs(x.at(-1)) < 1e-3, `${k} cụt đuôi`); const lack = RECIPES[k][0] - loud(x); assert.ok(lack > -1.5 && lack < 4, `${k} lệch ${lack.toFixed(1)} dB`); }
});
test('cú va phải kêu ngay lúc trúng', () => { for (const k of [...['nick_', 'hit_', 'heavy_'].flatMap((k) => Object.keys(KITS).map((id) => k + id)), 'seal', 'whale', 'slam', 'field', 'burst', 'clash', 'bite', 'blow', 'fight']) for (const x of all[k]) assert.ok(first(x) < 0.02, `${k} trễ ${first(x)}`); });
test('tiếng gồng và tiếng vùng kéo dài khớp với chiêu', () => {
  const t = (n) => n / 60, near = (k, want, slack) => assert.ok(Math.abs(end(all[k][0]) - want) < slack, `${k} dứt ở ${end(all[k][0]).toFixed(2)}, chiêu ${want.toFixed(2)}`);
  near('hovCast', t(KITS.ho.v.wind), 0.06); near('hoav', t(KITS.hoa.v.delay), 0.06); near('dragon', t(KITS.hoa.v.air), 0.1); near('nova', t(KITS.ho.v.air), 0.08); near('thuyv', t(KITS.thuy.v.delay), 0.08); near('thuyx', t(KITS.thuy.x.delay + KITS.thuy.x.life), 0.12); near('hox', t(KITS.ho.x.life), 0.35);
});
test('trận đấu gọi tiếng nào thì có tiếng đó', () => {
  const want = ['whale', 'slam', 'dragon', 'seal', 'field', 'nova', 'burst', 'whirl', 'emerge', 'lob', 'slice_whirl', 'slice_field', 'jump', 'flip', 'dodge', 'fight', 'clash'];
  for (const id in KITS) want.push(...[...'zxcvf'].map((k) => id + k), ...['pick_', 'swing_', 'big_', 'nick_', 'hit_', 'heavy_', 'dash_', 'ready_', 'step_'].map((k) => k + id));
  for (const m of src('main.js').replaceAll("$('menu')", '').matchAll(/(?:sound\.play|sfx)\(([^;]*)/g)) for (const q of m[1].matchAll(/'([a-z]+)'/gi)) if (!['f', 'v', 'dash', 'land', 'jump'].includes(q[1]) || q[1] === 'land') want.push(q[1]);
  for (const m of src('view/sound.js').matchAll(/\[[\w. +-]+, '(\w+)'/g)) want.push(m[1]);
  assert.deepEqual([...new Set(want)].filter((k) => !RECIPES[k]), []); assert.deepEqual(Object.keys(RECIPES).filter((k) => !want.includes(k)), [], 'tiếng dựng ra mà không ai gọi');
});
