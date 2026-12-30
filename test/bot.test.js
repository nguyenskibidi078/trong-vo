import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createBot, LEVELS } from '../src/bot.js';
import { PAIRS, playMatch, series } from '../tools/balance.mjs';
import { fight } from './helpers.js';

test('bot không phản ứng trước độ trễ của mức', () => {
  for (const level of Object.keys(LEVELS)) {
    for (const [late, change] of [['delay', { x: 15, z: -10 }], ['read', { stun: 50 }]]) { // chỉ khác nhau ở phía địch
      const a = fight('thuy', 'hoa', [0, 0, 12]), b = fight('thuy', 'hoa', [0, 0, 12]), A = createBot(level, 5), B = createBot(level, 5);
      for (let k = 0; k < 60; k++) { A(a, 0); B(b, 0); }
      Object.assign(b.f[1], change);
      for (let k = 0; k < LEVELS[level][late]; k++) assert.deepEqual(A(a, 0), B(b, 0), `${level} ${late} nhịp ${k}`);
      assert.notDeepEqual(A(a, 0), B(b, 0));
    }
  }
});

test('các nhân vật ngang nhau ở mọi mức: không cặp nào quá lệch', async () => { // 60 trận sai số ±6%, đủ đánh trượt nhầm; 300 trận còn ±3%. Mỗi mức đã tự chạy các cặp song song nên làm lần lượt từng mức
  for (const level of Object.keys(LEVELS)) { const text = await new Promise((ok) => execFile(process.execPath, [fileURLToPath(new URL('../tools/balance.mjs', import.meta.url)), '300', level], (_, text) => ok(`${level}\n${text}`))), rates = [...text.matchAll(/([\d.]+)% \| hiệp/g)].map((q) => +q[1]); assert.equal(rates.length, PAIRS.length, text); for (const r of rates) assert.ok(r >= 30 && r <= 70, text); }
});

test('cùng hạt giống thì trận y hệt', () => {
  const go = () => JSON.stringify(playMatch(['hoa', 'ho'], ['kho', 'vua'], 3).m);
  assert.equal(go(), go());
});

test('mỗi nhân vật dùng đủ Z X C V F', () => {
  for (const [a, b] of [['thuy', 'hoa'], ['ho', 'thuy'], ['giong', 'son'], ['loi', 'hoa'], ['cao', 'son'], ['ly', 'thuy']]) { const r = series(a, b, 20); for (const id of [a, b]) for (const k of 'zxcvf') assert.ok(r.casts[id][k] > 0, `${id} ${k}`); if (a === 'giong') assert.ok(r.casts.giong.f > r.ults.giong, 'lên ngựa rồi mà không lần nào phóng ngựa'); }
});
