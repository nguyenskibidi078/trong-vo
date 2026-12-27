import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS } from '../src/sim/data.js';
import { playMatch } from '../tools/balance.mjs';

// Người chơi giả lập: thấy chậm, ngắm lệch, ít né. Trả về tỉ lệ thắng trận trước bot ở một mức, qua đủ chín cặp nhân vật
const MOI = { delay: 28, read: 22, miss: 2, dodge: 0.12, combo: 1, think: 48 }, QUEN = { delay: 19, read: 14, miss: 0.9, dodge: 0.4, combo: 3, think: 20 };
function odds(who, level, n = 12) { const ids = Object.keys(KITS); let win = 0; for (const a of ids) for (const b of ids) for (let k = 0; k < n; k++) if (playMatch([a, b], [who, level], k + 1).m.winner === 0) win++; return win / (n * 9); }

test('người mới: thắng phần lớn trận ở Dễ, khoảng một nửa ở Vừa', () => {
  const de = odds(MOI, 'de'), vua = odds(MOI, 'vua'); assert.ok(de >= 0.75, `Dễ ${de}`); assert.ok(vua >= 0.4 && vua <= 0.65, `Vừa ${vua}`);
});
test('người quen tay: qua Vừa dễ dàng, vất vả ở Khó, hiếm khi thắng Cực khó', () => {
  const vua = odds(QUEN, 'vua'), kho = odds(QUEN, 'kho'), cuc = odds(QUEN, 'cuc'); assert.ok(vua >= 0.85, `Vừa ${vua}`); assert.ok(kho >= 0.25 && kho <= 0.6, `Khó ${kho}`); assert.ok(cuc < kho, `Cực khó ${cuc}`);
});
