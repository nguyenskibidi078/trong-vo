import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { RECIPES } from '../src/view/synth.js';

const OUT = 'node_modules/.thu-goi', read = (f) => readFileSync(`${OUT}/${f}`, 'utf8');
test('bản đã gói: tệp mã nào cũng mang mã băm, máy còn giữ bản cũ không lấy nhầm bộ tiếng cũ', () => {
  execFileSync('node', ['tools/build.mjs'], { env: { ...process.env, OUT }, stdio: 'ignore' });
  const files = JSON.parse(/FILES=(\[.*?\])/.exec(read('sw.js'))[1]).filter((f) => f !== './'), named = files.filter((f) => !f.startsWith('node_modules/')); // peerjs là bản cố định của nhà làm ra nó, không đổi theo game
  assert.ok(named.length >= 4); for (const f of named) assert.match(f, /-[A-Z0-9]{8}\.js$/, `${f} trùng tên giữa các bản thì trang mới sẽ chạy với tệp cũ`);
  const synth = named.find((f) => f.includes('synth')), main = read(named.find((f) => f.includes('main-'))); assert.ok(main.includes(`"./${synth}"`), 'game phải gọi đúng bộ tiếng của bản này'); assert.ok(!main.includes('view/synth.js'));
  const code = read(synth); for (const k of ['loiz', 'lyf', 'caov', 'ch_gam']) assert.ok(RECIPES[k] && code.includes(k), k);
  rmSync(OUT, { recursive: true, force: true });
});
