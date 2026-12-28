import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS } from '../src/sim/data.js';
import { NEED, clean, feed, grown, quest, share } from '../src/view/quest.js';
import { LORE } from '../src/view/lore.js';

test('bảy trận trong đó thắng ba thì Gióng lớn, thiếu bên nào cũng chưa', () => {
  let q = clean(null); assert.deepEqual(q, { com: 0, ca: 0 }); for (let i = 0; i < 6; i++) q = feed(q, i < 3); assert.ok(!grown(q)); assert.ok(share(q) < 1); assert.ok(grown(feed(q, false)));
  q = clean(null); for (let i = 0; i < 20; i++) q = feed(q, false); assert.deepEqual(q, { com: NEED.com, ca: 0 }); assert.ok(!grown(q));
});
test('bản lưu hỏng thì tính lại từ đầu, không mở khóa nhầm', () => { for (const raw of [undefined, 'x', [], { com: '7', ca: '3' }, { com: NaN, ca: Infinity }, { com: 6.5, ca: -4 }]) assert.deepEqual(clean(raw), { com: 0, ca: 0 }); assert.deepEqual(clean({ com: 99, ca: 1 }), { com: 7, ca: 1 }); });
test('mật khẩu sai thì Gióng vẫn khóa, đúng thì mở như đã nuôi đủ', async () => { const { quest: q } = await import('../src/view/quest.js?rieng'); for (const s of ['', '090', '9040', '904', '09040', 'abcd']) { assert.ok(!q.open(s)); assert.ok(q.locked('giong')); } assert.ok(q.open(' 0904 ')); assert.ok(!q.locked('giong')); assert.ok(grown(q.now)); });
test('chỉ Thánh Gióng bị khóa, và ai cũng có tôn hiệu cùng tiểu sử ngắn', () => { for (const id in KITS) { assert.equal(quest.locked(id), id === 'giong'); assert.ok(LORE[id][0].length < 34 && LORE[id][1].length > 80 && LORE[id][1].length < 260, `${id} ${LORE[id][1].length}`); } });
