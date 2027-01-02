// Mạng yếu: tải đứt thì nối, việc gấp đi trước, bản cũ bản mới không lẫn nhau
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const at = (f) => new URL(`../${f}`, import.meta.url), nap = (t) => new Promise((ok) => setTimeout(ok, t)), B = (n, k = 1) => Uint8Array.from({ length: n }, (_, i) => (i * 31 * k + (i >> 8)) & 255), ma = (b) => createHash('sha1').update(b).digest('hex').slice(0, 8);
// ---------- Kho tệp giả trên mạng ----------
const tep = { 'a.bin': B(90000), 'b.bin': B(60000, 3), 'c.bin': B(60000, 5), 'd.bin': B(40000, 7), 'anh.webp': B(50000, 9), 'nho/anh.webp': B(9000, 11) }, LIST = Object.fromEntries(Object.entries(tep).map(([k, b]) => [k, `assets/${k.replace('.', `-${ma(b)}.`)}`]));
const ngan = new Map(); globalThis.caches = { open: async () => ({ match: async (u) => { const b = ngan.get(String(u)); return b && new Response(b.slice()); }, put: async (u, r) => { ngan.set(String(u), new Uint8Array(await r.arrayBuffer())); }, delete: async (u) => ngan.delete(String(u)) }) };
globalThis.__ASSETS__ = LIST; globalThis.__CO__ = Object.fromEntries(Object.entries(tep).map(([k, b]) => [k, b.length])); globalThis.createImageBitmap = async (b) => ({ width: b.size });
const goi = []; let kieu = () => ({}); // kieu(tên, lần thứ mấy): { dut: đứt sau mấy byte, cham: ms giữa hai khúc, ma: mã lỗi, sai: gửi nội dung khác, kNoi: không chịu gửi nối }
globalThis.fetch = async (u, { signal, headers } = {}) => {
  const ten = Object.keys(LIST).find((k) => String(u).endsWith(LIST[k])), tu = Number(/bytes=(\d+)-/.exec(headers?.range ?? '')?.[1] ?? 0), K = kieu(ten, goi.filter((g) => g.ten === ten).length); goi.push({ ten, tu }); if (K.ma) return new Response('', { status: K.ma }); const b = K.sai ?? tep[ten], noi = tu && !K.kNoi; let o = noi ? tu : 0; const het = K.dut ?? b.length;
  return new Response(new ReadableStream({ async pull(c) { await nap(K.cham ?? 0); if (signal?.aborted) return c.error(signal.reason); if (o >= het && het < b.length) return c.error(new Error('đứt')); if (o >= b.length) return c.close(); const q = b.slice(o, Math.min(o + 10000, het)); o += q.length; c.enqueue(q); } }), { status: noi ? 206 : 200, headers: noi ? { 'content-range': `bytes ${tu}-${b.length - 1}/${b.length}` } : {} });
};
const { NEN, image, nhanh, pull, tien, yen } = await import('../src/view/assets.js'), moi = async () => { await nap(10); goi.length = 0; ngan.clear(); kieu = () => ({}); }, bang = (x, k) => assert.deepEqual(new Uint8Array(x), tep[k], k);

test('đứt giữa chừng thì tải nối từ chỗ đứt, xong thì cất vào máy, lần sau không hỏi mạng nữa', async () => {
  await moi(); kieu = (k, n) => (n < 2 ? { dut: (n + 1) * 30000 } : {}); bang(await pull('a.bin'), 'a.bin'); assert.deepEqual(goi.map((g) => g.tu), [0, 30000, 60000]); await nap(5); goi.length = 0; bang(await pull('a.bin'), 'a.bin'); assert.equal(goi.length, 0);
});
test('máy chủ không chịu gửi nối thì nhận lại từ đầu, không ghép nhầm', async () => { await moi(); kieu = (k, n) => (n ? { kNoi: true } : { dut: 20000 }); bang(await pull('b.bin'), 'b.bin'); });
test('tệp trong máy hỏng hoặc thiếu thì bỏ đi tải lại; tệp về sai thì tải lại một lần', async () => {
  await moi(); await pull('c.bin'); await nap(5); const [u] = ngan.keys(); ngan.set(u, tep['c.bin'].slice(0, 500)); goi.length = 0; bang(await pull('c.bin'), 'c.bin'); assert.equal(goi.length, 1);
  await moi(); kieu = (k, n) => (n ? {} : { sai: B(60000, 13) }); bang(await pull('b.bin'), 'b.bin'); assert.equal(goi.length, 2);
});
test('việc gấp đi trước: đang tải sẵn thì dừng lại nhường, lát sau tải nối chứ không tải lại', async () => {
  await moi(); kieu = (k) => ({ cham: k === 'a.bin' ? 15 : 2 }); const xong = [], sau = pull('a.bin', { uu: () => NEN }).then((b) => { bang(b, 'a.bin'); xong.push('a'); }); await nap(60); assert.equal(goi.length, 1); await pull('d.bin').then(() => xong.push('d')); assert.deepEqual(xong, ['d']); await sau; const [l1, , l2] = goi; assert.equal(l1.tu, 0); assert.ok(l2.tu >= 10000, `nối từ byte ${l2.tu}`);
});
test('đang đấu online thì không tải sẵn, hết trận mới tải tiếp; đổi ý thành cần gấp thì tải ngay', async () => {
  await moi(); yen(true); let gap = false, ve = 0; const a = pull('a.bin', { uu: () => NEN }).then(() => ve++), b = pull('b.bin', { uu: () => (gap ? 0 : NEN) }).then(() => ve++); await nap(40); assert.equal(goi.length, 0); gap = true; await pull('d.bin'); await b; assert.equal(ve, 1); yen(false); await a; assert.equal(ve, 2);
});
test('phần trăm tải chỉ tính thứ đang cần, chỉ tiến tới 100%', async () => {
  await moi(); kieu = () => ({ cham: 3 }); const L = [pull('a.bin'), pull('b.bin'), pull('c.bin', { uu: () => NEN })]; let was = 0; await nap(5); for (let i = 0; i < 40; i++) { const q = tien(); if (!q) break; assert.ok(q.k >= was && q.k <= 1, `${was} -> ${q.k}`); was = q.k; await nap(3); } assert.ok(was > 0.5); await Promise.all(L);
});
test('mạng chậm lấy ảnh nhỏ, bản lớn có sẵn trong máy thì dùng bản lớn; tệp không còn trên mạng thì báo có bản mới', async () => {
  await moi(); for (let i = 0; i < 6; i++) { await moi(); kieu = () => ({ cham: 60 }); await pull('a.bin'); } assert.ok(nhanh() > 700 && nhanh() < 2500, `đo ra ${nhanh()} nghìn bit mỗi giây, đúng ra khoảng 1200`); await moi(); const ld = globalThis.navigator; Object.defineProperty(globalThis, 'navigator', { value: { connection: { effectiveType: '3g' } }, configurable: true });
  assert.equal((await image('anh.webp')).width, 9000); await pull('anh.webp'); await nap(5); assert.equal((await image('anh.webp')).width, 50000); Object.defineProperty(globalThis, 'navigator', { value: ld, configurable: true });
  let bao = 0; globalThis.dispatchEvent = (e) => { bao += e.type === 'ban-moi'; }; await moi(); kieu = () => ({ ma: 404 }); await assert.rejects(pull('d.bin', { tries: 2 })); assert.equal(bao, 1); delete globalThis.dispatchEvent;
});
test('ảnh nhỏ trong assets/nho theo kịp ảnh gốc: vẽ lại ảnh thì chạy python3 art/nho.py', () => { for (const [k, h] of Object.entries(JSON.parse(readFileSync(at('art/nho.json'))))) { assert.equal(ma(readFileSync(at(`assets/${k}`))), h, k); assert.ok(existsSync(at(`assets/nho/${k}`)), k); } });

// ---------- Service worker ----------
// Máy chủ giả giữ một bản game, máy người chơi giữ caches qua nhiều bản sw.js
const sw = readFileSync(at('src/sw.js'), 'utf8'), ban = (v, { xoa = [] } = {}) => { const M = `src/main-${v.repeat(8).slice(0, 8)}.js`, T = 'src/three-AAAAAAAA.js', S = `src/synth-${v.repeat(8).slice(0, 8)}.js`; return { V: v, MAIN: M, FILES: ['./', M, T, S].filter((f) => !xoa.includes(f)), HEAVY: [`assets/x-${v.repeat(8).slice(0, 8)}.webp`], tep: { './': `html ${M}`, [M]: `mã ${v}`, [T]: 'three', [S]: `tiếng ${v}` } }; };
function may() {
  const G = 'https://a.b/trong-vo/', kho = new Map(), key = (q) => new URL(typeof q === 'string' ? q : q.url, G).href, net = { ban: null, dut: () => false, log: [], cham: 0 };
  const C = (m) => ({ match: async (q, o) => { const u = key(q), k = o?.ignoreSearch ? u.split('?')[0] : u; return m.has(k) ? new Response(m.get(k)) : undefined; }, put: async (q, r) => { m.set(key(q), await r.text()); }, addAll: async (L) => { const R = await Promise.all(L.map(fetch)); if (!R.every((r) => r.ok)) throw new TypeError('addAll'); await Promise.all(R.map(async (r, i) => m.set(key(L[i]), await r.text()))); }, delete: async (q) => m.delete(key(q)), keys: async () => [...m.keys()].map((url) => ({ url })) });
  const caches = { open: async (n) => { if (!kho.has(n)) kho.set(n, new Map()); return C(kho.get(n)); }, keys: async () => [...kho.keys()], delete: async (n) => kho.delete(n), match: async (q, o) => { for (const m of kho.values()) { const r = await C(m).match(q, o); if (r) return r; } } };
  const fetch = async (q) => { const u = key(q), f = u.split('?')[0].slice(G.length) || './'; net.log.push(f); await nap(net.cham); if (net.dut(f)) throw new TypeError('Failed to fetch'); const b = net.ban.tep[f]; return new Response(b ?? '', { status: b === undefined ? 404 : 200 }); };
  const dung = (b, code = sw) => { const self = { skipWaiting() {} }, cx = vm.createContext({ self, caches, fetch, Response, Request: class { constructor(f) { this.url = key(f); } }, URL, Promise, Set, Date, setTimeout, location: new URL('sw.js', G), console }); vm.runInContext(`const V=${JSON.stringify(b.V)},MAIN=${JSON.stringify(b.MAIN)},FILES=${JSON.stringify(b.FILES)},HEAVY=${JSON.stringify(b.HEAVY)};\n${code}`, cx); const phat = async (t) => { let p; self[t]({ waitUntil(q) { p = q; } }); await p; };
    return { cai: () => phat('oninstall'), chay: () => phat('onactivate'), hoi: async (f, mode = 'cors') => { let r; self.onfetch({ request: { method: 'GET', url: key(f), mode, headers: new Headers(), destination: '' }, respondWith(q) { r = q; }, waitUntil() {} }); const q = await r; return q.status === 200 ? q.text() : q.status; } }; };
  return { net, kho, dung };
}
// Mở game như trình duyệt: lấy trang, rồi lấy mọi tệp mà trang ấy gọi. Trả về các bản đã gặp
async function moGame(S, cu) { const html = await S.hoi('./', 'navigate'), v = /main-(\w)/.exec(html)[1], L = [await S.hoi(ban(v).MAIN), await S.hoi(ban(v).FILES[3])]; assert.deepEqual(L, [`mã ${v}`, `tiếng ${v}`], 'trang, mã và tiếng phải cùng một bản'); if (cu) assert.equal(v, cu); return v; }
test('đổi bản: trang, mã và bộ tiếng luôn cùng một bản, cũng khi cập nhật đứt giữa chừng; tệp không đổi thì không tải lại', async () => {
  const M = may(); M.net.ban = ban('A'); const a = M.dung(ban('A')); await a.cai(); await a.chay(); await moGame(a, 'A');
  M.net.ban = ban('B'); await moGame(a, 'B'); // sw cũ, trang mới từ mạng
  const b = M.dung(ban('B')); M.net.dut = (f) => f.includes('synth-B'); await assert.rejects(b.cai()); M.net.dut = () => true; await moGame(a, 'A'); // cài dở thì bản cũ vẫn nguyên vẹn, mất mạng vẫn mở được
  M.net.dut = () => false; M.net.log.length = 0; const b2 = M.dung(ban('B')); await b2.cai(); assert.ok(!M.net.log.includes('src/three-AAAAAAAA.js'), 'tệp không đổi thì chép trong máy'); assert.ok(!M.net.log.includes(ban('B').MAIN), 'phần đã xong thì khỏi tải lại'); await b2.chay();
  M.net.dut = () => true; await moGame(b2, 'B'); assert.equal(await b2.hoi(ban('A').MAIN), 'mã A', 'trang cũ còn mở vẫn lấy được mã của nó');
  M.net.dut = () => false; M.net.ban = ban('C'); const c = M.dung(ban('C')); await c.cai(); await c.chay(); assert.deepEqual([...M.kho.keys()].filter((k) => k.startsWith('trong-vo-')), ['trong-vo-B', 'trong-vo-C'], 'chỉ giữ thêm một bản trước'); await moGame(c, 'C');
});
test('máy chủ đổi bản đúng lúc đang cài thì không cất nửa nọ nửa kia', async () => { const M = may(); M.net.ban = { ...ban('A'), tep: { ...ban('A').tep, ...ban('B').tep } }; await assert.rejects(M.dung(ban('A')).cai()); });
test('có bản mới mà mạng ì ạch: chơi ngay bản trong máy, không đứng chờ tải bản mới', async () => { const M = may(); M.net.ban = ban('A'); const a = M.dung(ban('A')); await a.cai(); M.net.ban = ban('B'); M.net.cham = 900; await moGame(a, 'A'); });
// Mã của hai bản đã phát hành: 2557b11 để bộ tiếng ở tên cố định src/synth.js, f24b6b5 cũng vậy. Giờ tên có mã băm nên không thể lấy nhầm
const CU = readFileSync(at('test/sw-2557b11.js'), 'utf8');
test('máy còn giữ bản 2557b11: trang mới không bao giờ chạy với bộ tiếng cũ', async () => {
  const M = may(), old = { ...ban('O'), FILES: ['./', ban('O').MAIN, 'src/synth.js'], tep: { './': `html ${ban('O').MAIN}`, [ban('O').MAIN]: 'mã O', 'src/synth.js': 'tiếng O' } }; M.net.ban = old; const o = M.dung(old, CU); await o.cai(); await o.chay();
  M.net.ban = ban('N'); await moGame(o, 'N'); M.net.dut = (f) => f.includes('main-N'); const n = M.dung(ban('N')); await assert.rejects(n.cai()); M.net.dut = () => false; await moGame(o, 'N'); const n2 = M.dung(ban('N')); await n2.cai(); await n2.chay(); await moGame(n2, 'N'); M.net.dut = () => true; await moGame(n2, 'N'); assert.equal(await n2.hoi('src/synth.js'), 'tiếng O', 'trang cũ còn mở thì vẫn được phục vụ đúng bộ của nó');
});
