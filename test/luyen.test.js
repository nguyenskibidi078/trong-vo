import test from 'node:test';
import assert from 'node:assert/strict';
import { KITS, RULES, TICK } from '../src/sim/data.js';
import { idle, step } from '../src/sim/match.js';
import { DRILLS, ahead, arena, createLuyen, fresh } from '../src/luyen.js';
import { createBot } from '../src/bot.js';

const IDS = Object.keys(KITS), seed = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; }, EDGE = RULES.block.perfect;
// Chạy phòng tập. hand(m, L, t): phím người chơi ở nhịp này, tự nhìn vào hình nộm
function play(a, b, opt, n, hand = () => ({}), more = {}) {
  const m = arena(a, b), L = createLuyen({ ...fresh(), ...opt }, { rnd: seed(7), ...more }), log = [];
  for (let t = 0; t < n; t++) { const q = { ...idle(), aim: { x: m.f[1].x, y: m.f[1].y + 0.9, z: m.f[1].z }, ...hand(m, L, t) }; step(m, [q, L.dich(m, 1)]); const E = m.events; L.sau(m, q); log.push(...L.lay().map((o) => ({ ...o, tick: m.tick })), ...E.filter((e) => e.t !== 'dam').map((e) => ({ sim: e, tick: m.tick }))); }
  return { m, L, log, cham: log.filter((e) => e.t === 'cham') };
}
// Người bấm lần lượt từng chiêu, chiêu trước xong mới bấm chiêu sau
const masher = () => { let n = 0, free = 0; return (m) => { free = m.phase === 'fight' && !m.f[0].act && m.f[0].stun <= 0 ? (free + 1) % 60 : 0; return { [['z', 'x', 'c', 'v', 'atk', 'f'][(free === 10 ? n++ : n) % 6]]: free === 10 }; }; };
// Người canh nhịp: bấm Block trước lúc đòn chạm off nhịp, giữ thêm long nhịp
const timed = (off, long = 14) => { let on = 0; return (m, L) => { const P = L.plan; if (P && !P.done && P.lead !== null && P.at - m.tick - 1 === off) on = Math.max(1, off + long); return { block: on > 0 && !!on-- }; }; };

test('mọi đòn đem ra tập đều với tới người đứng yên, và chạm đúng nhịp đã báo', () => {
  for (const id of IDS) for (const [key, d] of Object.entries(DRILLS[id])) { const m = arena('thuy', id); m.f[0].x = m.f[0].z = m.f[1].x = 0; m.f[1].z = d; const t = ahead(m, 1, key); assert.ok(t > 1 && t < 170, `${id} ${key}: ${t}`); }
});
test('bấm đúng lúc là perfect với mọi tướng, ở cả ba nhịp', () => {
  for (const id of IDS) for (const nhip of ['cham', 'nhanh', 'bat']) { const { cham, L } = play('thuy', id, { bai: 'do', nhip }, TICK * 40, timed(5)); assert.ok(cham.length >= 7, `${id} ${nhip}: chỉ có ${cham.length} đòn`); assert.ok(L.so.perfect / L.so.n > 0.9, `${id} ${nhip}: ${cham.map((c) => c.key + c.kind)}`); assert.ok(L.so.dai >= 5); }
});
test('bấm sớm, bấm muộn, không bấm đều được chấm đúng và đúng số', () => {
  const som = play('hoa', 'thuy', { bai: 'do', don: 'atk' }, TICK * 30, timed(EDGE + 6)).cham; assert.ok(som.length > 6 && som.every((c) => c.kind === 'som' && Math.abs(c.by - 7) <= 1 && c.block > 0.5), JSON.stringify(som));
  const muon = play('hoa', 'son', { bai: 'do', don: 'atk' }, TICK * 30, (() => { let hit = -99; return (m) => { if (m.events.some((e) => e.t === 'hit' && e.by === 1)) hit = m.tick; return { block: m.tick - hit > 6 && m.tick - hit < 20 }; }; })()).cham; assert.ok(muon.length > 6 && muon.every((c) => c.kind === 'muon' && Math.abs(c.by - 7) <= 1), JSON.stringify(muon));
  const khong = play('hoa', 'ho', { bai: 'do' }, TICK * 30).cham; assert.ok(khong.length > 5 && khong.every((c) => c.kind === 'khong'), JSON.stringify(khong));
  const buong = play('hoa', 'loi', { bai: 'do', don: 'atk' }, TICK * 30, timed(14, -9)).cham; assert.ok(buong.length > 6 && buong.every((c) => c.kind === 'buong'), JSON.stringify(buong));
});
test('quay lưng lại thì báo đòn tới từ sau lưng', () => {
  const { cham } = play('hoa', 'thuy', { bai: 'do', don: 'atk' }, TICK * 20, (m) => ({ block: true, aim: { x: 2 * m.f[0].x - m.f[1].x, y: 1, z: 2 * m.f[0].z - m.f[1].z } })); assert.ok(cham.length > 3 && cham.every((c) => c.kind === 'lung'), JSON.stringify(cham));
});
test('nhịp chậm và nhịp nhanh đều phách, có hai tiếng gõ báo trước; bất ngờ thì không báo', () => {
  for (const [nhip, beat] of [['cham', 150], ['nhanh', 90]]) { const { cham, log } = play('hoa', 'thuy', { bai: 'do', don: 'atk', nhip }, TICK * 30, timed(5)); for (let i = 1; i < cham.length; i++) assert.ok(Math.abs((cham[i].tick - cham[i - 1].tick) % (beat / 2) - 0) <= 1 || Math.abs((cham[i].tick - cham[i - 1].tick) % (beat / 2) - beat / 2) <= 1, `${nhip} ${cham[i].tick - cham[i - 1].tick}`); assert.ok(log.filter((e) => e.t === 'go').length >= cham.length * 2 - 2); }
  const { cham, log } = play('hoa', 'thuy', { bai: 'do', nhip: 'bat' }, TICK * 30); assert.equal(log.filter((e) => e.t === 'go').length, 0); assert.ok(new Set(cham.slice(1).map((c, i) => c.tick - cham[i].tick)).size > 3);
});
test('vừa chạy vừa đỡ thì hình nộm vẫn tìm được mình, và đòn trượt không bị tính', () => {
  for (const id of IDS) { const { cham, L } = play('ly', id, { bai: 'do', nhip: 'nhanh' }, TICK * 60, (m, L) => ({ side: 1, yaw: Math.atan2(-(m.f[1].x - m.f[0].x), -(m.f[1].z - m.f[0].z)), block: L.plan?.at - m.tick < 30 })); assert.ok(cham.length > 12, `${id} ${cham.length}`); assert.equal(L.so.n, cham.length); }
});
test('thử chiêu: bấm liên hồi đủ năm chiêu, không ai gục, hết giờ hay hết hiệp, chiêu và nộ đầy lại ngay', () => {
  for (const a of IDS) for (const nom of ['yen', 'di', 'do', 'danh']) {
    const { m, log, L } = play(a, 'thuy', { nom }, TICK * 100, masher(), { fight: createBot('cuc', 3) });
    assert.ok(['fight', 'cut'].includes(m.phase), `${a} ${nom} ${m.phase}`); assert.equal(log.filter((e) => e.sim?.t === 'round').length, 0); assert.ok(m.clock >= RULES.clock - 1); assert.ok(m.f.every((f) => f.hp > 0 && f.wins === 0));
    const casts = m.f[0].stats.casts; for (const k of 'zxcv') assert.ok(casts[k] > (nom === 'danh' ? 0 : 3), `${a} ${nom} ${k} ${casts[k]}`); if (a !== 'ly' || nom === 'danh') assert.ok(m.f[0].stats.ults > 0 || a === 'ly', `${a} không ra được chiêu cuối`); assert.ok(L.dam.top > 0 || nom === 'danh');
  }
});
test('như trận thật thì hồi chiêu và nộ không bị đụng tới', () => {
  const { m } = play('thuy', 'hoa', { hoi: 'that' }, TICK * 2, (M, _, t) => ({ v: t === 5 })); assert.ok(m.f[0].cd.v > KITS.thuy.v.cd - 130); assert.ok(m.f[0].rage < 50);
});
test('bị đánh xong một lúc thì máu đầy lại', () => { const { m } = play('thuy', 'hoa', {}, TICK * 6, (M, _, t) => ({ z: t === 5, v: t === 90 })); assert.ok(m.f[1].stats && m.f[0].stats.dealt > 50); assert.equal(m.f[1].hp, m.f[1].max); });
test('Hồ Ly Tinh bấm chiêu cuối lúc chưa trúng đòn thì được nhắc, trúng đòn rồi thì ra chiêu', () => {
  assert.ok(play('ly', 'thuy', {}, 200, (m, L, t) => ({ f: t === 150 })).log.some((e) => e.t === 'phan'));
  const { m } = play('ly', 'thuy', { nom: 'danh' }, TICK * 40, (M) => ({ f: M.f[0].veil > 0 && M.tick % 2 === 0 }), { fight: createBot('cuc', 3) }); assert.ok(m.f[0].stats.ults > 0);
});
test('bỏ qua phim chiêu cuối thì sát thương vẫn tính', () => {
  let cut = 0; const { m } = play('son', 'thuy', {}, TICK * 12, (M, L, t) => { if (M.phase === 'cut') { cut++; L.bo(M); } return { f: t % 90 === 80 }; }); assert.ok(cut > 0 && cut < 8, String(cut)); assert.ok(m.f[0].stats.dealt >= 300);
});
