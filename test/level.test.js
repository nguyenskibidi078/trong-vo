import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS } from '../src/sim/data.js';
import { playMatch } from '../tools/balance.mjs';
import { createBot } from '../src/bot.js';
import { createMatch, step } from '../src/sim/match.js';
import { createAimer } from '../src/view/touchaim.js';

// Người chơi giả lập: thấy chậm, ngắm lệch, ít né. Trả về tỉ lệ thắng trận trước bot ở một mức, qua đủ mọi cặp nhân vật
const MOI = { delay: 28, read: 22, miss: 2, dodge: 0.12, combo: 1, think: 48 }, QUEN = { delay: 19, read: 14, miss: 0.9, dodge: 0.4, combo: 3, think: 20 };
function odds(who, level, n = 5) { const ids = Object.keys(KITS); let win = 0; for (const a of ids) for (const b of ids) for (let k = 0; k < n; k++) if (playMatch([a, b], [who, level], k + 1).m.winner === 0) win++; return win / (n * ids.length ** 2); }

test('người mới: thắng phần lớn trận ở Dễ, khoảng một nửa ở Vừa', () => {
  const de = odds(MOI, 'de'), vua = odds(MOI, 'vua'); assert.ok(de >= 0.75, `Dễ ${de}`); assert.ok(vua >= 0.4 && vua <= 0.65, `Vừa ${vua}`);
});
test('người quen tay: qua Vừa dễ dàng, vất vả ở Khó, hiếm khi thắng Cực khó', () => {
  const vua = odds(QUEN, 'vua'), kho = odds(QUEN, 'kho'), cuc = odds(QUEN, 'cuc'); assert.ok(vua >= 0.85, `Vừa ${vua}`); assert.ok(kho >= 0.25 && kho <= 0.6, `Khó ${kho}`); assert.ok(cuc < kho, `Cực khó ${cuc}`);
});

// Cùng tay nghề, một người chạm điện thoại, một người ngắm chuột. Cả hai tự xoay như nhau, người chạm được nới tâm một chút nhưng thấy chậm hơn
export function touchOdds(who, n) {
  const ids = Object.keys(KITS), win = {}; for (const a of ids) { win[a] = 0; for (const b of ids) for (let k = 0; k < n; k++) {
    const m = createMatch(a, b), P = [createBot(who, k * 2 + 1), createBot(who, k * 2 + 2)], A = createAimer();
    while (m.phase !== 'done') { const f = m.f[0], I = P.map((p, i) => p(m, i)); if (m.phase === 'fight') { for (const c of 'zxcvf') if (I[0][c] && !f.prev[c]) A.cast(c); const a = I[0].aim ?? { x: f.x - Math.sin(I[0].yaw) * 9, y: 1, z: f.z - Math.cos(I[0].yaw) * 9 }, l = Math.hypot(a.x - f.x, a.z - f.z) || 1; I[0].aim = A.at(f, m.f[1], { x: f.x, z: f.z, dx: (a.x - f.x) / l, dz: (a.z - f.z) / l, far: a }); } else A.reset(); step(m, I); }
    win[a] += (m.winner === 0) / (n * ids.length); } }
  return win;
}
test('chạm trên điện thoại không lấn át người ngắm chuột cùng tay nghề, cũng không lép vế', () => { const w = Object.values(touchOdds(QUEN, 4)), all = w.reduce((s, v) => s + v / w.length, 0); assert.ok(all >= 0.38 && all <= 0.64, `${all}`); });
