import test from 'node:test';
import assert from 'node:assert/strict';
import { NEWS } from '../src/view/news.js';
import { KITS } from '../src/sim/data.js';

// Mỗi lần mở game là nạp lại tệp từ đầu. box: đồ lưu trong máy, null là trình duyệt chặn lưu
let n = 0; const KEY = 'trong-vo-co-gi-moi', total = NEWS.length;
function open(box, full = false) {
  globalThis.localStorage = { getItem: (k) => { if (!box) throw new Error('chặn lưu'); return box[k] ?? null; }, setItem: (k, v) => { if (!box || full) throw new Error('không ghi được'); box[k] = String(v); } };
  return import(`../src/view/news.js?${n++}`);
}

test('người mới hay người cũ mở game đều tự hiện', async () => { for (const box of [{}, { 'trong-vo': '{}' }, { [KEY]: 'hỏng' }]) assert.equal((await open(box)).due(), true); });
test('bấm Đóng thì lần sau vẫn hiện, bấm Không hiện lại thì thôi', async () => {
  const box = {}; await open(box); const again = await open(box); assert.equal(again.due(), true); again.mute(); assert.equal(again.due(), false); assert.equal((await open(box)).due(), false);
});
test('có mục mới thì hiện lại cho cả người đã bấm Không hiện lại', async () => { assert.equal((await open({ [KEY]: String(total - 1) })).due(), true); });
test('không lưu được thì không tự hiện, vì có bấm Không hiện lại cũng chẳng nhớ', async () => { assert.equal((await open(null)).due(), false); assert.equal((await open({}, true)).due(), false); });
test('mục nào cũng đủ ngày, lời và tướng có thật', async () => {
  const { page } = await open({}), html = page({}, {}); for (const e of NEWS) { assert.ok(e.day && e.list.length); for (const id in e.heroes) assert.ok(KITS[id] && html.includes(KITS[id].name)); } assert.ok(!/undefined|=>/.test(html.replace(/color:undefined|--c:undefined/g, '')));
});
