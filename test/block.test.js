import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS, RULES } from '../src/sim/data.js';
import { createMatch, damage, idle, soften, step } from '../src/sim/match.js';
import { mountUp } from '../src/sim/skills.js';
import { createBot } from '../src/bot.js';
import { createRoll } from '../src/net/roll.js';
import { fight, press, run, tap } from './helpers.js';

const B = RULES.block, hit = { dmg: 100, stun: 30, key: 'z' }, hold = { block: true };
// Người thứ hai giữ Block được n nhịp rồi ăn một đòn 100. Trả về máu đã mất
function take(n, spec = hit, m = fight('hoa', 'thuy', [0, 0, 3])) { run(m, n, {}, hold); m.events = []; const hp = m.f[1].hp; damage(m, 0, spec); return { m, lost: hp - m.f[1].hp, d: m.f[1] }; }

test('perfect block: bấm sát lúc trúng thì không mất máu, không khựng, không văng', () => {
  for (const n of [1, B.perfect]) { const { lost, d, m } = take(n, { ...hit, push: [9, 5, 0] }); assert.equal(lost, 0, `nhịp ${n}`); assert.equal(d.stun, 0); assert.equal(d.vy, 0); assert.ok(m.events.some((e) => e.t === 'perfect' && e.by === 1)); }
});
test('đỡ thường: giảm 70% lúc vừa đỡ rồi tụt dần tới 30%, không bị choáng', () => {
  const first = take(B.perfect + 1), late = take(B.perfect + B.fade + 60); assert.equal(first.lost, 30); assert.equal(late.lost, 70); assert.equal(first.d.stun, 0); assert.ok(first.d.guard > 0, 'vẫn còn đang đỡ');
  let was = 0; for (let n = B.perfect + 1; n < B.perfect + B.fade; n += 7) { const { lost } = take(n); assert.ok(lost >= was && lost >= 30 && lost <= 70, `${n}: ${lost}`); was = lost; }
});
test('sát thương hiện trong sự kiện đúng bằng máu mất, có ghi mức đã giảm', () => { const { m, lost } = take(B.perfect + 1), e = m.events.find((q) => q.t === 'hit'); assert.equal(e.dmg, lost); assert.equal(e.block, B.top); });
test('buông tay thì sức đỡ hồi lại', () => { const m = fight('hoa', 'thuy', [0, 0, 20]); run(m, B.perfect + B.fade + 10, {}, hold); const low = soften(m.f[1]); run(m, B.fade); run(m, B.perfect + 1, {}, hold); assert.ok(low < B.low + 0.01 && soften(m.f[1]) > B.top - 0.02); });
test('nhấp nút liên tục không ăn gian được perfect', () => {
  const m = fight('hoa', 'thuy', [0, 0, 20]); let good = 0; for (let k = 0; k < 240; k++) { run(m, 1, {}, { block: k % 4 < 2 }); if (soften(m.f[1]) === 1) good++; } assert.ok(good < 240 * 0.12, `${good} nhịp perfect`);
});
test('lỡ bấm sớm một lần: buông ra, 0,2 giây sau bấm lại vẫn có perfect', () => { const m = fight('hoa', 'thuy', [0, 0, 20]); run(m, B.perfect + 6, {}, hold); run(m, 13); run(m, 1, {}, hold); assert.equal(soften(m.f[1]), 1); });
test('nhấp theo nhịp nào cũng không ăn gian được: perfect chiếm chưa tới ba phần mười thời gian', () => {
  let top = [0]; for (let on = 1; on < 30; on += 2) for (let off = 1; off < 60; off += 2) { const m = fight('hoa', 'thuy', [0, 0, 20]); let good = 0; for (let k = 0; k < 600; k++) { run(m, 1, {}, { block: k % (on + off) < on }); if (soften(m.f[1]) === 1) good++; } if (good / 600 > top[0]) top = [good / 600, on, off]; } assert.ok(top[0] < 0.3, String(top));
});
test('vừa perfect xong thì được bấm lại ngay cho nhát sau', () => { const { m } = take(2); run(m, 3); run(m, 1, {}, hold); assert.equal(soften(m.f[1]), 1); });
test('giữ sẵn nút từ trước, hết choáng mới đỡ được thì không tính là perfect', () => {
  const m = fight('hoa', 'thuy', [0, 0, 20]); damage(m, 0, hit); run(m, 32, {}, hold); assert.ok(m.f[1].guard > 0); assert.ok(soften(m.f[1]) < 1);
});
test('đang choáng thì không giơ lên đỡ được, bấm liên tục cũng không', () => {
  for (const every of [1, 3]) { const m = fight('hoa', 'thuy', [0, 0, 3]); damage(m, 0, hit); while (m.f[1].stun > 1) { run(m, 1, {}, { block: m.tick % every === 0 }); assert.equal(soften(m.f[1]), 0, `còn choáng ${m.f[1].stun}`); } }
});
test('đòn từ sau lưng thì không đỡ được', () => { const m = fight('hoa', 'thuy', [0, 0, 3]); run(m, 4, {}, { ...hold, aim: { x: 0, y: 1, z: -9 } }); const hp = m.f[1].hp; damage(m, 0, hit); assert.equal(hp - m.f[1].hp, 100); });
test('đang đỡ thì đi chậm, không ra chiêu, vẫn lướt né được', () => {
  const m = fight('hoa', 'thuy', [0, 0, 20]); run(m, 40, {}, { ...hold, side: 1 }); const v = Math.hypot(m.f[1].vx, m.f[1].vz); assert.ok(v < RULES.run * (B.move + 0.05) && v > 1, `${v}`);
  run(m, 10, {}, { ...hold, z: true, atk: true }); assert.equal(m.f[1].act, null); run(m, 1, {}, { ...hold, dash: true, side: 1 }); assert.ok(m.f[1].iframes > 0 && !m.f[1].guard);
});
test('perfect block đòn đánh gần thì kẻ đánh khựng lại', () => {
  const m = fight('thuy', 'hoa', [0, 0, 2]); run(m, RULES.atk.wind - 1, { atk: true }); const E = run(m, 3, {}, hold); assert.ok(E.some((e) => e.t === 'perfect' && e.hand)); assert.ok(m.f[0].stun > 15, `khựng ${m.f[0].stun}`); assert.equal(m.f[1].hp, m.f[1].max);
});
test('perfect block đạn từ xa thì người bắn không khựng', () => { const m = fight('thuy', 'hoa', [0, 0, 12]); let k = 0; const E = run(m, 60, tap('z'), () => ({ block: m.shots.some((s) => s.z < 3.5) && k++ >= 0 })); assert.ok(E.some((e) => e.t === 'perfect' && !e.hand)); assert.equal(m.f[0].stun, 0); });
test('chiêu bắt giữ: đỡ thường vẫn bị cuốn đi, perfect thì thoát hẳn', () => {
  const go = (late) => { const m = fight('thuy', 'hoa', [0, 0, 8]), k = KITS.thuy.v, at = k.wind + k.delay; let rode = false; run(m, 140, tap('v'), (t) => { rode ||= !!m.f[1].force?.ride; return { block: t >= at - late && t < at + 4 }; }); return { rode, lost: m.f[1].max - m.f[1].hp }; };
  const slow = go(30), good = go(4), none = (() => { const m = fight('thuy', 'hoa', [0, 0, 8]); run(m, 140, tap('v')); return m.f[1].max - m.f[1].hp; })();
  assert.ok(slow.rode && slow.lost < none && slow.lost > 0, `${slow.lost}/${none}`); assert.deepEqual(good, { rode: false, lost: 0 });
});
test('Giật Hồn: perfect thì hồn không bị lôi ra, đòn đánh vào hồn thì không đỡ được', () => {
  const m = fight('ly', 'hoa', [0, 0, 5]); let n = 0; run(m, 40, tap('c'), () => ({ block: Math.hypot(m.f[0].x - m.f[1].x, m.f[0].z - m.f[1].z) < 4 && n++ < 8 })); assert.equal(m.f[1].hp, m.f[1].max); assert.ok(!m.zones.some((q) => q.kind === 'soul'));
  assert.equal(take(3, { ...hit, only: true }).lost, 100);
});
test('chiêu cuối của mọi tướng xuyên qua Block', () => {
  for (const id of [...Object.keys(KITS).filter((q) => q !== 'giong'), 'giong+']) for (const wait of [0, 1]) {
    const m = fight(id.replace('+', ''), id === 'hoa' ? 'thuy' : 'hoa', [0, 0, 6]); if (id === 'giong+') { mountUp(m.f[0]); m.f[0].ride = 60; } m.f[0].rage = 100; const hp = m.f[1].hp; let cut = false; if (id === 'ly') damage(m, 1, { dmg: 5, key: 'z' }); // F của Hồ Ly Tinh là đòn phản, phải trúng đòn trước
    for (let k = 0; k < 900 && !(cut && m.phase === 'fight'); k++) { step(m, [press(m, 0, { f: k === 0 }), press(m, 1, { block: wait ? k % 30 < 6 : true })]); cut ||= m.phase === 'cut'; }
    assert.ok(cut, `${id}: không vào phim`); assert.ok(hp - m.f[1].hp >= 150, `${id}: chỉ mất ${hp - m.f[1].hp}`);
  }
});
test('chiêu thường nào cũng đỡ được: đứng đỡ thì mất ít máu hơn đứng không', () => {
  for (const id in KITS) for (const key of 'zxcv') { const go = (b) => { const m = fight(id, id === 'hoa' ? 'thuy' : 'hoa', [0, 0, 6]); m.f[1].hp = m.f[1].max = 5000; run(m, 200, (k) => ({ [key]: k < 40 && k !== 1 }), b); return 5000 - m.f[1].hp; }, bare = go({}), safe = go(hold); assert.ok(bare === 0 || safe < bare, `${id} ${key}: ${safe} so với ${bare}`); }
});
test('hết hiệp hay vào phim thì thôi đỡ', () => { const m = fight('hoa', 'thuy', [0, 0, 3]); run(m, 5, {}, hold); m.f[0].hp = 1; damage(m, 1, { ...hit, dmg: 50 }); step(m, [idle(), press(m, 1, hold)]); assert.equal(m.phase, 'over'); assert.equal(m.f[1].guard, 0); });
test('máy biết đỡ, mức càng cao càng hay đỡ và canh giờ chuẩn hơn, nhưng không lần nào cũng perfect', () => {
  const of = (level) => { const c = { guard: 0, perfect: 0, block: 0, hit: 0 }; ['thuy', 'son', 'giong', 'loi'].forEach((a, k) => { const m = createMatch(a, 'ho'), P = [createBot(level, k + 1), createBot(level, k + 9)]; while (m.phase !== 'done') { step(m, P.map((p, i) => p(m, i))); for (const e of m.events) { if (e.t in c) c[e.t]++; if (e.block) c.block++; } } }); return c; };
  const de = of('de'), cuc = of('cuc'); assert.ok(de.guard > 0 && cuc.guard > de.guard, `${de.guard} ${cuc.guard}`); assert.ok(cuc.block > 5 && cuc.perfect > 3, JSON.stringify(cuc)); assert.ok(cuc.perfect / cuc.guard < 0.45, `perfect ${cuc.perfect}/${cuc.guard} lần giơ`); assert.ok(cuc.hit > cuc.perfect * 5);
});
test('online: hai máy tính Block và perfect ra y hệt nhau dù mạng trễ', () => {
  const box = [[], []], R = [0, 1].map((me) => createRoll('thuy', 'loi', me, (p) => box[1 - me].push({ at: now + 5 + (now % 3), p: JSON.parse(JSON.stringify(p)) }), 1)), bots = [createBot('cuc', 3), createBot('cuc', 4)], seen = [{}, {}]; let now = 0;
  for (; now < 4000; now++) R.forEach((r, i) => { box[i] = box[i].filter((q) => { if (q.at > now) return true; r.recv(q.p); return false; }); r.settle(); if (r.ready) r.advance(bots[i](r.m, i)); for (const e of r.take()) if (e.t === 'perfect') seen[i].n = (seen[i].n ?? 0) + 1; });
  for (let k = 0; k < 40; k++) R.forEach((r, i) => { box[i].splice(0).forEach((q) => r.recv(q.p)); r.settle(); r.nudge(); });
  const [p, q] = R.map((r) => r.m.f.map((f) => [f.stats.perfect, f.stats.dealt])); assert.deepEqual(p, q); assert.ok(p[0][0] + p[1][0] > 0, 'trận phải có perfect'); assert.equal(R[1].fixes, 0, 'khớp mà không cần sửa');
});
