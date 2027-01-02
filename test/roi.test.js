import test from 'node:test';
import assert from 'node:assert/strict';
import { BO, CAP, ROI, capOf, tu } from '../src/view/trangphuc.js';
import { conLai, quay } from '../src/view/roi.js';

ROI.mo = true; // luật rơi đồ đang tạm tắt trong game, ở đây vẫn giữ cho nó chạy đúng để lúc bật lại là dùng được
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, bo = (c) => Object.keys(BO).filter((k) => capOf(k) === c);

test('tới hạn thì chắc chắn rơi, cấp thấp tới hạn sớm hơn', () => {
  tu.xoa(); const xui = () => 0.999; let n = [0, 0, 0, 0, 0]; // xui: lần nào quay cũng trượt
  for (let i = 1; i <= 60; i++) { const id = quay('son', xui), c = capOf(id); if (id) { assert.ok(tu.co(id)); n[c]++; if (n[c] === 1) assert.equal(i >= CAP[c].chac && i <= CAP[c].chac + 3, true, `cấp ${c} rơi ở lần ${i}`); } }
  assert.ok(n[4] >= 1 || conLai(4) <= 1, 'sáu mươi lần phải ra Hóa Thần'); assert.ok(n[3] >= 2 && n[2] >= 5 && n[1] === 8, n.join());
});
test('tỉ lệ rơi đúng như đã hứa', () => {
  const N = 60000, n = [0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) { tu.xoa(); n[capOf(quay('son', rnd))]++; } // mỗi lần đều là lần đầu, nên không dính hạn chắc chắn
  for (let c = 1; c < 5; c++) assert.ok(Math.abs(n[c] / N - CAP[c].ti) < 0.008, `cấp ${c}: ${n[c] / N}`);
});
test('không rơi trùng, đủ bộ rồi thì thôi', () => {
  tu.xoa(); const co = new Set(); let lan = 0; while (co.size < Object.keys(BO).length && lan++ < 3000) { const id = quay('hoa', rnd); if (id) { assert.ok(!co.has(id), `trùng ${id}`); co.add(id); } }
  assert.equal(co.size, 32); assert.equal(quay('hoa', rnd), null); for (let c = 1; c < 5; c++) assert.equal(conLai(c), 0);
});
test('đủ bộ cấp thấp thì lượt trúng cấp ấy không thành cấp cao hơn', () => {
  tu.xoa(); for (const k of bo(1)) tu.nhan(k); assert.equal(quay('son', () => 0.3), null); assert.equal(conLai(1), 0);
});
