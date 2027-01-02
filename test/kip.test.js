import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createKip } from '../src/view/kip.js';

const may = () => { let t = 0; const viec = []; return { now: () => t, nap: async (ms) => { t += ms; for (const [at, f] of viec) if (at <= t && f) { f(); viec[viec.findIndex((v) => v[1] === f)] = [at, null]; } }, sau: (at, f) => viec.push([at, f]) }; };
test('bấm Đấu: chờ áo, phim và tiếng về đủ rồi mới vào trận', async () => {
  const M = may(), kip = createKip(M); let du = false; M.sau(3000, () => { du = true; }); assert.equal(await kip.cho(() => du), true); assert.ok(M.now() >= 3000 && M.now() < 3200); assert.equal(kip.dang, false);
  const t = M.now(); assert.equal(await kip.cho(() => true), true); assert.equal(M.now(), t, 'đủ rồi thì vào ngay');
});
test('mạng yếu: không bắt chờ mãi, bấm lần nữa là vào luôn, bỏ đi thì thôi vào trận', async () => {
  let M = may(), kip = createKip(M); assert.equal(await kip.cho(() => false, { lau: 9000 }), true); assert.ok(M.now() >= 9000 && M.now() < 9200);
  M = may(); kip = createKip(M); M.sau(500, () => { assert.equal(kip.dang, true); kip.luon(); }); assert.equal(await kip.cho(() => false), true); assert.ok(M.now() < 700);
  M = may(); kip = createKip(M); M.sau(500, () => kip.thoi()); assert.equal(await kip.cho(() => false), false);
  M = may(); kip = createKip(M); let con = true; M.sau(500, () => { con = false; }); assert.equal(await kip.cho(() => false, { con: () => con }), false);
});
test('ngoài màn chính, đường nào vào trận cũng phải qua bước chờ đồ', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), lines = main.split('\n'), has = (head) => lines.slice(lines.findIndex((l) => l.startsWith(head))).join('\n').slice(0, 1400);
  for (const head of ['async function vao()', 'async function ready()', 'async function enterTap()']) assert.match(has(head), /await kipDo\(/, head);
  assert.ok(!/onsubmit = .*begin\(\)/.test(lines.find((l) => l.startsWith("$('menu').onsubmit"))));
});
test('kho hiệu ứng: còn đang dựng, chưa thay vào sân hay vừa thay mà còn dịch shader thì chưa phải là đủ', async () => {
  const { createStore } = await import('../src/view/kho.js'), { KITS } = await import('../src/view/kits.js'), cu = { ...KITS }, yen = () => new Promise((ok) => setTimeout(ok, 5)); for (const k in KITS) KITS[k] = { bin: [], tex: [], make: () => ({}) };
  let cho = []; const dich = async () => { await yen(); for (const f of cho.splice(0)) f(); await yen(); }, stage = { scene: {}, pack: () => ({}), compile: () => new Promise((ok) => cho.push(ok)), taste: async () => {} };
  const S = createStore({ fx: {}, cuts: { scenes: [], dress() {} }, stage }); S.want('thuy'); assert.equal(S.ready, false); for (let i = 0; i < 4; i++) { assert.equal(S.ready, false); await dich(); }
  assert.ok(S.live.has('thuy')); assert.equal(S.ready, false, 'dựng xong nhưng chưa thay'); S.settle(); assert.equal(S.ready, false, 'thay rồi, phim chưa dịch xong'); await dich(); assert.equal(S.ready, true); S.want('loi'); assert.equal(S.ready, false); Object.assign(KITS, cu);
});
