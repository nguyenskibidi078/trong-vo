// Đo cân bằng: bot đấu bot, không hình. node tools/balance.mjs [số trận mỗi cặp] [mức] [số mồi] [cặp, đếm từ 0]
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createMatch, step } from '../src/sim/match.js';
import { createBot } from '../src/bot.js';
import { KITS, RULES, TICK } from '../src/sim/data.js';

export function playMatch(ids, levels, seed) {
  const m = createMatch(...ids), bots = levels.map((l, i) => createBot(l, seed * 2 + i + 1)); let fightTicks = 0;
  while (m.phase !== 'done') { if (m.phase === 'fight') fightTicks++; step(m, [bots[0](m, 0), bots[1](m, 1)]); if (m.tick > TICK * 1800) throw new Error('trận không kết thúc'); }
  return { m, fightTicks };
}

export function series(a, b, n, level = 'cuc', seed = 0) {
  const r = { a, b, wins: 0, rounds: 0, ticks: 0, combo: 0, ults: { [a]: 0, [b]: 0 }, hits: { [a]: 0, [b]: 0 }, casts: { [a]: {}, [b]: {} } };
  for (let k = 0; k < n; k++) {
    const ids = k % 2 ? [b, a] : [a, b], { m, fightTicks } = playMatch(ids, [level, level], seed + k + 1);
    if (m.f[m.winner].id === a) r.wins++;
    r.rounds += m.played; r.ticks += fightTicks;
    for (const f of m.f) { r.combo = Math.max(r.combo, f.stats.maxCombo); r.ults[f.id] += f.stats.ults; r.hits[f.id] += f.stats.ultHits; for (const c in f.stats.casts) r.casts[f.id][c] = (r.casts[f.id][c] ?? 0) + f.stats.casts[c]; }
  }
  return r;
}

const IDS = Object.keys(KITS);
export const PAIRS = IDS.flatMap((a, i) => IDS.slice(i + 1).map((b) => [a, b]));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [n = 1000, level = 'cuc', seed = 0, pair] = process.argv.slice(2);
  if (pair === undefined) { // mỗi cặp một tiến trình, chừa lại hai nhân máy
    const codes = [], left = PAIRS.map((_, i) => i), run = async () => { while (left.length) { const i = left.shift(); codes.push(await new Promise((done) => spawn(process.execPath, [process.argv[1], n, level, seed, i], { stdio: 'inherit' }).on('close', done))); } };
    await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 2) }, run));
    process.exitCode = codes.some(Boolean) ? 1 : 0;
  } else {
    const [a, b] = PAIRS[pair], r = series(a, b, +n, level, +seed), win = (r.wins / n) * 100, sec = r.ticks / r.rounds / TICK, per = (id) => r.ults[id] / r.rounds, hit = (id) => (r.hits[id] / r.ults[id]) * 100;
    const ok = win >= 45 && win <= 55 && sec >= 35 && sec <= 70 && r.combo <= RULES.comboCap + 1e-4 && [a, b].every((id) => per(id) >= 0.5 && per(id) <= 1.5 && hit(id) >= 35 && hit(id) <= 65);
    console.log(`${ok ? 'ĐẠT ' : 'CHƯA'} ${KITS[a].name} thắng ${KITS[b].name} ${win.toFixed(1)}% | hiệp ${sec.toFixed(0)} giây | combo lớn nhất ${(r.combo * 100).toFixed(0)}% | F mỗi hiệp ${per(a).toFixed(2)} / ${per(b).toFixed(2)} | F trúng ${hit(a).toFixed(0)}% / ${hit(b).toFixed(0)}%`);
    process.exitCode = ok ? 0 : 1;
  }
}
