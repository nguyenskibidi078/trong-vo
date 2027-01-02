import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), css = read('src/view/style.css') + read('src/view/mobile.css'), rules = (sel) => css.split('}').filter((r) => r.split('{').at(-2)?.trim().endsWith(sel)).map((r) => r.split('{').at(-1)).join(';');
test('bảng dùng chung: mép màu và hình cắt đứng yên, chỉ phần bên trong cuộn', () => {
  assert.match(read('index.html'), /<div id="panel" hidden><div role="dialog"[^>]*><div id="cuon"[^>]*><h1 id="ptitle">.*id="pbody".*class="row foot"/); // chân bảng nằm trong phần cuộn để phím mũi tên vẫn cuộn được khi đang chọn nút
  assert.match(rules('#panel > div'), /clip-path/); assert.doesNotMatch(rules('#panel > div'), /overflow/); assert.match(rules('#cuon'), /overflow-y: auto/);
});
test('ô phím trong Cài đặt rộng bằng nhau dù tên phím dài ngắn', () => { const r = rules('.bind button'); assert.match(r, /flex: none/); assert.match(r, /(^|[; ])width: \d+px/); assert.doesNotMatch(r, /min-width/); });
