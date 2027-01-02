// Đo độ khó của trùm: bot đánh trùm, không hình. node tools/trum.mjs [số trận] [mức] [số người] [mức của bot] [mồi]
import { createBot } from '../src/bot.js';
import { KITS, TICK } from '../src/sim/data.js';
import { step } from '../src/sim/match.js';
import { createRaid } from '../src/sim/trum.js';

export function playRaid(ids, level, brain, seed, most = TICK * 900) {
  const m = createRaid(ids, level, seed), bots = ids.map((_, i) => createBot(brain, seed * 7 + i + 1)), log = {}, by = {}; let falls = 0;
  while (m.phase !== 'done' && m.tick < most) { step(m, bots.map((b, i) => b(m, i))); for (const e of m.events) { if (e.t === 'boss') log[e.key] = (log[e.key] ?? 0) + 1; if (e.t === 'topple') falls++; if (e.t === 'hit' && e.by === m.big) { const k = m.f[m.big].act?.key ?? 'haz'; by[k] = (by[k] ?? 0) + e.dmg; } } }
  return { m, log, by, falls, win: m.won === true, sec: m.clock / TICK };
}
if (process.argv[1]?.endsWith('trum.mjs')) {
  const [n = 12, level = 'vua', party = 1, brain = 'kho', seed = 0] = process.argv.slice(2), ids = Object.keys(KITS);
  for (const [k, id] of ids.entries()) {
    let win = 0, sec = 0, falls = 0, left = 0; const by = {}, deals = {};
    for (let j = 0; j < +n; j++) { const team = Array.from({ length: +party }, (_, q) => ids[(k + q * (1 + (j % 3))) % 8]), r = playRaid(team, level, brain, +seed + j * 31 + k + 1); win += r.win; sec += r.sec; falls += r.falls; left += r.m.f[r.m.big].hp / r.m.f[r.m.big].max; for (const q in r.by) by[q] = (by[q] ?? 0) + r.by[q]; }
    console.log(`${id.padEnd(6)} thắng ${((win / n) * 100).toFixed(0).padStart(3)}%  ${(sec / n).toFixed(0)}s  gục ${(falls / n).toFixed(1)}  trùm còn ${((left / n) * 100).toFixed(0)}%  đau: ${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([q, v]) => `${q} ${(v / n).toFixed(0)}`).join(' ')}`);
  }
}
