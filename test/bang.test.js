import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), css = read('src/view/style.css') + read('src/view/mobile.css'), rules = (sel) => css.split('}').filter((r) => r.split('{').at(-2)?.trim().endsWith(sel)).map((r) => r.split('{').at(-1)).join(';');
test('bảng dùng chung: mép màu và hình cắt đứng yên, chỉ phần bên trong cuộn', () => {
  assert.match(read('index.html'), /<div id="panel" hidden><div role="dialog"[^>]*><div id="cuon"[^>]*><h1 id="ptitle">.*id="pbody".*class="row foot"/); // chân bảng nằm trong phần cuộn để phím mũi tên vẫn cuộn được khi đang chọn nút
  assert.match(rules('#panel > div'), /clip-path/); assert.doesNotMatch(rules('#panel > div'), /overflow/); assert.match(rules('#cuon'), /overflow-y: auto/);
});
test('ô phím trong Cài đặt rộng bằng nhau dù tên phím dài ngắn', () => { const r = rules('.bind button'); assert.match(r, /flex: none/); assert.match(r, /(^|[; ])width: \d+px/); assert.doesNotMatch(r, /min-width/); });
test('lời bắt xoay ngang nằm sẵn trong trang, trước mọi mã game, và không có nút tắt', () => {
  const t = read('index.html'), i = t.indexOf('id="turn"'); assert.ok(i > 0 && i < t.indexOf('src/boot.js')); assert.ok(!/Đóng|Thoát|Để sau/.test(t.slice(i, t.indexOf('</script>', i))));
  // Chạy chính đoạn mã ấy với màn hình giả: điện thoại thì bắt xoay, máy tính không bao giờ, đang gõ chữ cầm ngang thì bàn phím không bị tưởng là cầm dọc
  const ma = t.slice(t.indexOf('(() => {', i), t.indexOf('</script>', i)), chay = ({ touch = true, w, h, sw = w, sh = h, go }) => {
    const C = new Set(touch ? ['touch'] : []), cl = { contains: (k) => C.has(k), add: (k) => C.add(k), toggle: (k, v) => (v ? C.add(k) : C.delete(k)) }; let mo = false;
    new Function('document', 'screen', 'innerWidth', 'innerHeight', 'addEventListener', 'self', ma)({ documentElement: { classList: cl }, getElementById: () => ({}), activeElement: go ? { tagName: 'INPUT', type: 'text', blur() { mo = true; } } : null }, { width: sw, height: sh, orientation: { type: sh > sw ? 'portrait-primary' : 'landscape-primary' } }, w, h, () => {}, {}); return [C.has('doc'), C.has('nho'), mo];
  };
  assert.deepEqual(chay({ w: 390, h: 760 }), [true, true, false]); assert.deepEqual(chay({ w: 844, h: 330 }), [false, true, false]); assert.deepEqual(chay({ touch: false, w: 700, h: 1000 }), [false, false, false]); assert.deepEqual(chay({ w: 820, h: 1180 }), [true, false, false]); // máy tính bảng: chỉ bắt xoay lúc vào trận
  assert.deepEqual(chay({ w: 844, h: 180, go: true }), [false, true, false]); assert.deepEqual(chay({ w: 390, h: 340, sw: 390, sh: 844, go: true }), [true, true, true]);
});
