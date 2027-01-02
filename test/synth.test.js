import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { KITS } from '../src/sim/data.js';
import { RECIPES, SR, loud, render } from '../src/view/synth.js';

const all = Object.fromEntries(Object.keys(RECIPES).map((k) => [k, render(k)])), src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const FORMS = [...Object.keys(KITS), 'giong+']; // Thánh Gióng có hai dạng, mỗi dạng một bộ tiếng
const peak = (x) => x.reduce((a, v) => Math.max(a, Math.abs(v)), 0), first = (x, p = peak(x) * 0.2) => x.findIndex((v) => Math.abs(v) > p) / SR, end = (x, p = peak(x) * 0.25) => x.findLastIndex((v) => Math.abs(v) > p) / SR;

test('mọi tiếng đều có thật, không vỡ, không cụt đuôi và đúng độ to đã đặt', () => {
  for (const k in all) for (const x of all[k]) { assert.ok(x.every(Number.isFinite), `${k} có số hỏng`); assert.ok(peak(x) < 0.99, `${k} đỉnh ${peak(x)}`); assert.ok(Math.abs(x.at(-1)) < 1e-3, `${k} cụt đuôi`); const lack = RECIPES[k][0] - loud(x); assert.ok(lack > -1.5 && lack < 4, `${k} lệch ${lack.toFixed(1)} dB`); }
});
test('cú va phải kêu ngay lúc trúng', () => { for (const k of [...['nick_', 'hit_', 'heavy_', 'do_'].flatMap((k) => FORMS.map((id) => k + id)), 'tip', 'block', 'perfect', 'wheel', 'stake', 'trample', 'rout', 'seal', 'whale', 'slam', 'stomp', 'bamboo', 'thresh', 'cage', 'clash', 'doll', 'crane', 'ink', 'slit', 'hox', 'implode', 'eclipse', 'wall', 'ram', 'stomp3', 'bounce', 'bite', 'blow', 'crash', 'shatter', 'fight', 'chomp', 'rakes', 'nine']) for (const x of all[k]) assert.ok(first(x) < 0.02, `${k} trễ ${first(x)}`); });
test('tiếng gồng và tiếng vùng kéo dài khớp với chiêu', () => {
  const t = (n) => n / 60, near = (k, want, slack) => assert.ok(Math.abs(end(all[k][0]) - want) < slack, `${k} dứt ở ${end(all[k][0]).toFixed(2)}, chiêu ${want.toFixed(2)}`);
  near('hovCast', t(KITS.ho.v.wind), 0.08); near('dot', t(KITS.hoa.v.eye), 0.08); near('stoop', t(KITS.hoa.c.dive), 0.08); near('thuyv', t(KITS.thuy.v.delay), 0.08); near('thuyx', t(KITS.thuy.x.delay + KITS.thuy.x.life), 0.12); near('giongc', t(KITS.giong.c.time), 0.15); near('giong+x', t(KITS.giong.ride.x.life), 0.12); near('sonc', t(KITS.son.c.time), 0.2);
});
test('trận đấu gọi tiếng nào thì có tiếng đó', () => {
  const want = ['whale', 'slam', 'blaze', 'stomp', 'bamboo', 'thresh', 'wheel', 'stake', 'trample', 'rout', 'cage', 'whirl', 'doll', 'crane', 'ink', 'gulp', 'eclipse', 'wall', 'crumble', 'ram', 'stomp3', 'rod', 'zap', 'cloud', 'heaven', 'tower', 'fold', 'topple', 'slice_tower', 'rain', 'volley', 'fling', 'soul', 'slice_tail', 'slice_rain', 'slice_rain+', 'slice_whirl', 'slice_maw', 'slice_eclipse', 'slice_void', 'slice_cage', 'khe', 'lo', 'quan', 'rong', 'slice_tram', 'lachop', 'jump', 'flip', 'dodge', 'fight', 'clash'];
  for (const id of FORMS) want.push(...[...'zxcvf'].map((k) => id + k), ...[...(KITS[id] ? ['pick_'] : []), 'swing_', 'big_', 'nick_', 'hit_', 'heavy_', 'dash_', 'ready_', 'step_', 'do_'].map((k) => k + id));
  for (const m of src('main.js').replaceAll("$('menu')", '').matchAll(/(?:sound\.play|sfx)\(([^;]*)/g)) for (const q of m[1].matchAll(/'([a-z]+)'/gi)) if (!['f', 'v', 'dash', 'land', 'jump', 'crush', 'stroke'].includes(q[1]) || q[1] === 'land') want.push(q[1]);
  for (const f of ['sound', ...readdirSync(new URL('../src/view/', import.meta.url)).filter((f) => /^phim-/.test(f) || (/^canh-/.test(f) && src(`view/${f}`).includes('@'))).map((f) => f.slice(0, -3))]) for (const m of src(`view/${f}.js`).matchAll(/\[[\w. +*-]+, '([\w+@-]+)'/g)) want.push(m[1]);
  for (const k of Object.keys(RECIPES)) if (k.includes('@') && want.includes(k.split('@')[0])) want.push(k); // tiếng trang phục được gọi khi tiếng thường cùng tên được gọi
  for (const [, k] of src('view/trum.js').matchAll(/'(ch_\w+|slam|down|up|blaze|crumble|ram)'/g)) want.push(k); want.push(/play\('(nhan)'/.exec(src('view/nhan.js'))[1], 'nick_chan', 'hit_chan', 'heavy_chan');
  assert.deepEqual([...new Set(want)].filter((k) => !RECIPES[k]), []); assert.deepEqual(Object.keys(RECIPES).filter((k) => !want.includes(k)), [], 'tiếng dựng ra mà không ai gọi');
});
