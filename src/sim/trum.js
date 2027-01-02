// Đấu trùm: một tới bốn tướng cùng đánh Chằn Tinh. Trùm là người cuối trong m.f (chỗ m.big), luật của tướng giữ nguyên như đấu hai người.
// Mọi số của trùm nằm ở đây chứ không ở data.js, để phòng đấu hai người của bản cũ và bản mới vẫn vào chung được.
import { KITS, RULES, TICK } from './data.js';
import { clampArena } from './arena.js';
import { bump, crumble, dent, doll, lagged, mountUp, risen, runShots, runZones, tower, within } from './skills.js';
import { HELD, behind, control, damage, idle, ink, move, spawn, timers } from './match.js';

const DT = 1 / TICK, s = (sec) => Math.round(sec * TICK), TAU = Math.PI * 2;

// at: nhịp đòn giáng. lane: [dài, nửa bề rộng], arc: [tầm, cos], disc: bán kính. red: không đỡ được, phải né. wave: vòng chấn động chạy sát đất, nhảy qua.
// hold: trăn mổ xong thì đầu nằm lại trên sân mấy nhịp. rest: đòn xong đứng thở mấy nhịp, đó là lúc đánh trả.
export const MOVES = {
  bo: { beats: [{ at: s(0.9), lane: [9.5, 1.7], dmg: 90, stun: s(0.5), push: 7, up: 5 }], rest: s(0.75) },
  quet: { beats: [{ at: s(0.78), arc: [7.6, -0.17], dmg: 62, stun: s(0.4), push: 9, up: 3 }, { at: s(1.4), arc: [7.6, -0.17], dmg: 62, stun: s(0.4), push: 11, up: 4 }], rest: s(0.7) },
  giam: { beats: [{ at: s(0.85), disc: 4.2, dmg: 60, stun: s(0.4), push: 6, up: 7, wave: [17, 13, 45] }], rest: s(0.7) },
  nhay: { wind: s(0.6), air: s(0.8), high: 7, lock: s(0.42), disc: 5, dmg: 95, stun: s(0.6), push: 8, up: 8, wave: [11, 14, 40], rest: s(0.85) },
  lien: { beats: [{ at: s(0.66), lane: [8.5, 1.6], dmg: 58, stun: s(0.3), push: 4, up: 2 }, { at: s(1.2), lane: [8.5, 1.6], dmg: 58, stun: s(0.3), push: 4, up: 2 }, { at: s(2.25), lane: [11, 2.3], dmg: 105, stun: s(0.6), push: 9, up: 6, wave: [9, 14, 35] }], rest: s(1) }, // nhát ba cố ý chậm lại, bấm đỡ theo nhịp hai nhát đầu là hụt
  huc: { wind: s(0.85), speed: 21, half: 2, lock: s(0.2), dmg: 95, stun: s(0.6), push: 11, up: 8, daze: s(1.25), ram: 18, wall: 34 },
  phun: { wind: s(0.7), life: s(1.1), every: 11, range: 11.5, cos: 0.86, turn: 0.95, dmg: 15, rest: s(0.6) },
  gam: { time: s(2.1), blow: s(0.75), r: 11 },
  hoa: { time: s(3.6), sink: s(2.2) },
  troi: { time: s(1) },
  // giai đoạn trăn
  mo: { beats: [{ at: s(0.75), lane: [11, 1.5], dmg: 66, stun: s(0.4), push: 6, up: 3, hold: s(0.25) }, { at: s(1.35), lane: [11, 1.5], dmg: 66, stun: s(0.4), push: 6, up: 3, hold: s(0.25) }, { at: s(2.4), lane: [12, 2], dmg: 105, stun: s(0.6), push: 9, up: 6, hold: s(1.2) }], rest: s(1.35) },
  quat: { wind: s(0.8), len: 16, speed: 2.7, gap: s(0.5), dmg: 62, stun: s(0.4), push: 9, up: 5, high: 1.1, rest: s(0.5) },
  lan: { sink: s(0.55), chase: s(1.4), fast: 9.5, lock: s(0.55), disc: 4.8, dmg: 120, stun: s(0.7), push: 5, up: 11, rest: s(0.9) },
  siet: { sink: s(0.55), rise: s(0.8), r: 13, end: 3.4, close: s(3.6), thick: 1.05, high: 1.9, dmg: 24, every: s(0.5), squeeze: 150, rest: s(1.5) },
};

export const BOSS = {
  name: 'Chằn Tinh', r: 1.7, tall: 5.4, hp: 6000, more: 1.2, party: 4, show: s(4.2), // more: mỗi người thêm thì máu trùm dài thêm chừng này phần
  run: [4.4, 5.6], turn: [2.4, 3], stages: [0.66, 0.33], heal: 0.25, // stages: máu còn chừng này thì sang giai đoạn sau. heal: qua giai đoạn mỗi người được hồi
  calm: s(0.8), // hết phim chiêu cuối thì còn miễn đòn chừng này, kẻo đòn đang dở của trùm giáng ngay vào mặt
  lock: s(0.24), rest: [s(0.75), s(0.45), s(0.55)],
  poise: { hit: 0.055, perfect: 13, ult: 30, charm: 14, ease: 2.5, calm: s(3), fall: s(4), more: 1.5, harder: 1.18 }, // thế trụ: đầy 100 thì trùm gục fall nhịp, ăn đòn nhân more. harder: lần sau khó gục hơn
  save: { near: 2.6, time: s(2.6), slow: 0.5, hp: 0.4 }, // đứng cạnh đồng đội ngã đủ lâu thì đồng đội dậy. slow: ngã lần sau thì cứu lâu hơn
  pool: { r: 2.4, life: s(5.5), every: s(0.5), dmg: 10 },
  boon: { hoa: 1.36, ho: 1.33, son: 1.24, loi: 1.03, ly: 1.05, giong: 1.05, thuy: 0.92, cao: 1.07, lac: 1 }, // trùm không choáng, không bị kéo đi, nên tướng sống nhờ khống chế được bù sát thương
  crowd: { hurt: 0.3, rest: 0.17, poise: 0.75 }, // mỗi người thêm: đòn đau hơn, nghỉ ngắn hơn, thế trụ vững hơn
  shard: { r: 2.5, delay: s(0.95), dmg: 52 }, // đánh đông người thì mỗi cú giáng làm mảnh trống bật lên dưới chân những người không bị nhắm
  levels: { de: { hurt: 0.6, hp: 0.75, slow: 1.22, rest: 1.5 }, vua: { hurt: 0.78, hp: 0.95, slow: 1.1, rest: 1.15 }, kho: { hurt: 1, hp: 1.12, slow: 1, rest: 1 }, cuc: { hurt: 1.2, hp: 1.2, slow: 0.9, rest: 0.78 } },
};

export function createRaid(ids, level = 'vua', seed = 1, show = 0) {
  const L = BOSS.levels[level], n = ids.length, big = n;
  const men = ids.map((id, i) => spawn(id, [Math.sin((i - (n - 1) / 2) * 0.32) * 1.15, Math.cos((i - (n - 1) / 2) * 0.32) * 1.15])), hp = Math.round(BOSS.hp * L.hp * (1 + BOSS.more * (n - 1)));
  men.forEach((f) => { f.down = f.save = f.left = f.falls = 0; f.film = null; }); // film: đang xem phim chiêu cuối của chính mình
  const b = { ...spawn('thuy', [0, -0.9]), id: 'chan', hp, max: hp, cd: {}, stage: 1, snake: false, away: false, poise: 0, calm: 0, sill: Math.round(100 * (1 + BOSS.crowd.poise * (n - 1))), fall: 0, rest: s(1), on: 0, last: '', since: 0, hooks: [] };
  return { tick: 0, big, level, seed: seed >>> 0 || 1, show, skip: ids.map(() => 0), phase: 'ready', phaseT: RULES.ready, clock: 0, round: 1, played: 0, winner: -1, roundWin: -1, f: [...men, b], haz: [], shots: [], zones: [], nextId: 1, cut: null, events: [], later: [], ults: [] };
}

export const boss = (m) => m.f[m.big];
export const standing = (f) => !f.down && !f.left;
const roll = (m) => { m.seed = (Math.imul(m.seed, 1664525) + 1013904223) >>> 0; return m.seed / 4294967296; };
const fwd = (b) => [-Math.sin(b.yaw), -Math.cos(b.yaw)];
const ease = (u) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
const say = (m, t, more) => m.events.push({ t, by: m.big, x: boss(m).x, y: boss(m).y, z: boss(m).z, ...more });
const beatAt = (a, q) => Math.round(q.at * a.slow);

// ---------- Thân trùm ----------
// Trăn đang vươn đầu ra tới đâu, 0 là ngóc thẳng, 1 là mổ hết tầm. back: đang ngửa ra lấy đà. Hình vẽ cũng hỏi hàm này nên đầu trăn luôn khớp với chỗ đánh trúng
export function stretch(b) {
  if (b.fall) return { k: 0.6 * ease(Math.min((BOSS.poise.fall - b.fall) / 16, b.fall / 20)), back: 0 };
  const a = b.act; if (a?.key !== 'mo') return { k: 0, back: 0 };
  const Q = MOVES.mo.beats; for (let j = Q.length - 1; j >= 0; j--) {
    const T = beatAt(a, Q[j]), next = Q[j + 1] ? beatAt(a, Q[j + 1]) - 24 : 1e9, out = Math.min(T + Q[j].hold, next); if (a.t < T - 7) continue;
    return { k: a.t < T ? ((a.t - T + 7) / 7) ** 2 : 1 - ease((a.t - out) / 16), back: a.t > out + 8 ? ease((a.t - out - 8) / 16) : 0 };
  }
  return { k: 0, back: ease(a.t / 24) };
}
export const ringR = (a) => { const X = MOVES.siet, t = a.t - X.sink - a.rise; return X.r + (X.end - X.r) * ease(t / a.close) ** 1.15; };
// Trùm chiếm chỗ nào trên sân: các khối trụ đứng. soft: chỗ mềm, đánh đau hơn
export function parts(b) {
  if (b.away) return [];
  if (!b.snake) return [{ x: b.x, z: b.z, y: b.y, r: BOSS.r, h: BOSS.tall }];
  const a = b.act, out = []; if (a?.key === 'siet') { if (a.t < MOVES.siet.sink) return [{ x: b.x, z: b.z, y: 0, r: 1.25, h: 4 }]; if (a.t < MOVES.siet.sink + a.rise * 0.6) return []; const R = ringR(a); for (let n = 0; n < 18; n++) out.push({ x: a.x + Math.cos((n * TAU) / 18) * R, z: a.z + Math.sin((n * TAU) / 18) * R, y: 0, r: MOVES.siet.thick, h: 2, ring: true }); return out; }
  out.push({ x: b.x, z: b.z, y: 0, r: 1.25, h: 5 }); const { k } = stretch(b), [x, z] = fwd(b);
  if (k > 0.4) for (const u of [0.35, 0.65, 1]) out.push({ x: b.x + x * 9.6 * k * u, z: b.z + z * 9.6 * k * u, y: 0, r: u === 1 ? 1.35 : 1, h: 2, ...(u === 1 && { soft: true }) });
  return out;
}
const at = (b, q, x, z, y) => { const d = Object.create(b); d.x = x; d.z = z; d.y = Math.min(Math.max(y, q.y), q.y + q.h - 1.5); d.of = b; if (q.soft) d.soft = true; return d; };
const toward = (b, q, x, z, y) => { const dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz) || 1, p = Math.min(l, Math.max(0, q.r - RULES.body)); return at(b, q, q.x + (dx / l) * p, q.z + (dz / l) * p, y); };
// Chiêu của tướng viết cho địch cỡ người. Trùm to nên đưa cho chiêu một "người" đứng ngay mép thân trùm phía gần viên đạn nhất
export function nearest(m, x, y, z) {
  const b = boss(m); let best = null, l = 1e9; for (const q of parts(b)) { const d = Math.hypot(q.x - x, q.z - z) - q.r; if (d < l) { l = d; best = q; } }
  return best ? toward(b, best, x, z, y - 0.9) : Object.assign(Object.create(b), { x: 9e3, z: 9e3, of: b });
}
// Đòn quét và vùng nổ thì thử vài chỗ quanh thân, chỗ nào chạm là trúng
export function bodies(m, by, from) {
  const b = boss(m), f = m.f[by], out = []; for (const q of parts(b)) { out.push(toward(b, q, f.x, f.z, f.y)); if (Number.isFinite(from?.x)) out.push(toward(b, q, from.x, from.z, 0)); out.push(at(b, q, q.x, q.z, 0)); if (!q.ring) for (let n = 0; n < 6; n++) out.push(toward(b, q, q.x + Math.cos((n * TAU) / 6) * 9, q.z + Math.sin((n * TAU) / 6) * 9, 0)); }
  const l = (d) => Math.hypot(d.x - f.x, d.z - f.z) - (d.soft ? 2 : 0); return out.sort((p, q) => l(p) - l(q));
}

// ---------- Tướng đánh trùm ----------
// Trùm nặng quá nên không choáng, không bị đẩy; đòn nào cũng làm lung lay thế trụ, đầy thì gục
export function sway(m, v) {
  const b = boss(m), P = BOSS.poise; if (b.fall || b.invuln > 0 || b.hp <= 0 || b.away) return; b.poise = Math.min(b.sill, b.poise + v); b.calm = P.calm;
  if (b.poise < b.sill) return; b.fall = P.fall; b.act = null; b.sill = Math.round(b.sill * P.harder); b.y = 0; say(m, 'topple');
}
export function maul(m, by, spec) {
  const a = m.f[by], b = boss(m), at = spec.at ?? b; if (b.hp <= 0 || b.away || b.invuln > 0) return false;
  const B = KITS[a.id].back, back = !!B && spec.key !== 'f' && !spec.only && behind(a, b, B.cos), k = (BOSS.boon[a.id] ?? 1) * (back ? B.more : 1) * (a.rong > 0 && spec.key !== 'f' ? KITS[a.id].xam.more : 1) * (b.fall ? BOSS.poise.more : 1) * (at.soft ? 1.25 : 1), T = BOSS.stages[b.stage - 1], low = T ? Math.ceil(b.max * T) : 0;
  const dealt = Math.max(0, Math.min(Math.round(spec.dmg * k), b.hp - low)); b.hp -= dealt; b.combo.n++; b.combo.dmg += dealt; b.combo.free = 0;
  if (dealt) ink(m, by, spec); const M = KITS[a.id].mark; if (M && !spec.mute) { b.mark = Math.min(M.max, b.mark + 1); b.markT = M.life; }
  if (spec.force?.ride) { b.hooks.push(spec.force.ride); if (b.hooks.length > 8) b.hooks.shift(); } // chiêu bắt giữ: không nhấc nổi trùm, nhưng cú kết của chiêu vẫn tính là trúng
  a.stats.dealt += dealt; if (!a.ride) a.rage = Math.min(RULES.rageMax, a.rage + dealt * RULES.rageDealt);
  sway(m, spec.key === 'f' ? BOSS.poise.ult : dealt * BOSS.poise.hit + (spec.charm ? BOSS.poise.charm : 0));
  m.events.push({ t: 'hit', by, to: m.big, key: spec.key, dmg: dealt, n: b.combo.n, back, crit: !!b.fall || !!at.soft, ...(spec.soul && { soul: spec.soul, only: !!spec.only }), x: at.x, y: at.y + 1, z: at.z });
  if (low && b.hp <= low) { b.fall = 0; start(m, b.stage === 1 ? 'gam' : 'hoa'); }
  return true;
}

// ---------- Trùm đánh ----------
export const crew = (m) => m.f.reduce((n, f, i) => n + (i < m.big && !f.left ? 1 : 0), 0);
const has = (L, i) => L.includes(i);
function lash(m, test, spec, props = true) { // thử với từng người; tháp nỏ và hình nhân đứng trong đòn cũng vỡ
  const hurt = BOSS.levels[m.level].hurt * (1 + BOSS.crowd.hurt * (crew(m) - 1)); for (let i = 0; i < m.big; i++) m.later.push(() => { const d = m.f[i]; if (!standing(d) || !test(d, i)) return null; const p = typeof spec === 'function' ? spec(d, i) : spec; return { by: m.big, to: i, spec: { key: 'z', ...p, dmg: Math.round(p.dmg * hurt) } }; });
  if (props) for (let i = 0; i < m.big; i++) { const q = tower(m, i), p = doll(m, i); if (q && test({ x: q.x, y: 0, z: q.z, iframes: 0 }, -1)) dent(m, q, 45); if (p && p.t > 6 && test({ x: p.x, y: 0, z: p.z, iframes: 0 }, -1)) p.pop = true; }
}
const away = (d, x, z, v, up) => { const dx = d.x - x, dz = d.z - z, l = Math.hypot(dx, dz) || 1; return [(dx / l) * v, up, (dz / l) * v]; };
// from any: đòn chạy khắp sân (vòng chấn động, đuôi quét) tới từ hướng nào cũng đỡ được, vì người chơi đang nhìn trùm chứ không nhìn chỗ nó tới
// Một chỗ sắp ăn đòn. Vẽ vệt báo trên sân, máy né đòn và tính trúng đều hỏi chung hàm này
export function inside(q, d, e = RULES.body * 0.5) {
  const x = d.x - q.x, z = d.z - q.z, l = Math.hypot(x, z); if (q.lane) { const a = x * q.dx + z * q.dz; return a > -1 && a < q.lane[0] + e && Math.abs(x * q.dz - z * q.dx) < q.lane[1] + e; }
  if (q.arc) return l < q.arc[0] + e && (l < 1.6 || (x * q.dx + z * q.dz) / l >= q.arc[1]); return l < q.disc + e;
}
const wave = (m, x, z, [reach, speed, dmg]) => m.haz.push({ id: m.nextId++, kind: 'wave', t: 0, x, z, reach, speed, dmg, cut: [] });
function shatter(m) { const b = boss(m); for (let i = 0; i < m.big; i++) if (i !== b.on && standing(m.f[i])) m.haz.push({ id: m.nextId++, kind: 'shard', t: 0, x: m.f[i].x, z: m.f[i].z }); }
function start(m, key) {
  const b = boss(m), L = BOSS.levels[m.level], a = b.act = { key, t: 0, id: m.nextId++, slow: key === 'gam' || key === 'hoa' ? 1 : L.slow * (b.stage > 1 && !b.snake ? 0.9 : 1), set: [], cut: [] }; b.last = key; b.since = key === 'siet' ? 0 : b.since + 1; b.vx = b.vz = 0;
  if (key === 'gam' || key === 'hoa') { b.invuln = MOVES[key].time + 10; m.haz = []; b.poise = 0; }
  say(m, 'boss', { key }); return a;
}
function choose(m) {
  const b = boss(m), on = m.f[b.on], l = Math.hypot(on.x - b.x, on.z - b.z), W = {};
  if (b.snake) { W.mo = l < 12.5 ? 1.5 : 0; W.quat = l < 15 ? 0.9 : 0.3; W.lan = l > 11 ? 2 : 0.5; W.phun = l > 3 && l < 12 ? 0.8 : 0; W.siet = b.since > 4 ? 2.2 : 0; }
  else {
    const near = m.f.filter((f, i) => i < m.big && standing(f) && Math.hypot(f.x - b.x, f.z - b.z) < 7).length; W.bo = l < 9 ? 1.1 : 0; W.quet = l < 7.5 ? 0.9 + 0.5 * (near - 1) : 0; W.giam = l < 9 ? 0.8 : 0.2; W.nhay = l > 8 ? 1.1 : 0.25;
    if (b.stage > 1) { W.lien = l < 8.5 ? 1.5 : 0; W.huc = l > 7 ? 1.7 : 0.35; W.phun = l > 3 && l < 12 ? 1 : 0; W.bo *= 0.4; }
  }
  if (W[b.last]) W[b.last] *= 0.2; let n = roll(m) * Object.values(W).reduce((p, v) => p + v, 0); for (const k in W) if ((n -= W[k]) <= 0 && W[k]) return k; return b.snake ? 'lan' : 'giam';
}
// Chọn người để đánh: hay nhắm người gần, thỉnh thoảng đổi, không đánh người đã ngã
function pick(m, far) { const b = boss(m); let best = b.on, v = -1e9; for (let i = 0; i < m.big; i++) { const f = m.f[i]; if (!standing(f)) continue; const l = Math.hypot(f.x - b.x, f.z - b.z), w = (far ? l : -l) + roll(m) * 7 - (!far && i === b.on ? 3 : 0) - (f.film ? 99 : 0); if (w > v) { v = w; best = i; } } return best; }
const face = (b, x, z, top) => { const w = Math.atan2(-(x - b.x), -(z - b.z)), d = Math.atan2(Math.sin(w - b.yaw), Math.cos(w - b.yaw)); b.yaw += Math.max(-top * DT, Math.min(top * DT, d)); return Math.abs(d); };

// Các vệt báo đang hiện trên sân. u: 0 tới 1 là lúc giáng, left: còn mấy nhịp
export function marks(m) {
  const b = m.f[m.big], a = b.act, out = m.haz.filter((q) => q.kind === 'shard').map((q) => ({ id: q.id, x: q.x, y: 0, z: q.z, disc: BOSS.shard.r, u: q.t / BOSS.shard.delay, left: BOSS.shard.delay - q.t })); if (!a || b.fall) return out; const M = MOVES[a.key], [dx, dz] = fwd(b);
  const add = (q, from, T, more) => { // id: mỗi vệt giữ nguyên một tên từ lúc hiện tới lúc giáng
    if (a.t >= from && a.t < T) out.push({ id: `${a.id}:${from}`, y: 0, ...q, u: (a.t - from + 1) / (T - from), left: T - a.t, ...more }); };
  if (M.beats) M.beats.forEach((q, j) => { const T = beatAt(a, q), from = j ? Math.max(beatAt(a, M.beats[j - 1]) + 4, T - 48) : 0; add({ ...(a.set[j] ?? { x: b.x, z: b.z, dx, dz }), ...(q.lane ? { lane: q.lane } : q.arc ? { arc: q.arc } : { disc: q.disc }) }, from, T, { red: q.red }); });
  else if (a.key === 'nhay' && a.spot) add({ ...a.spot, disc: M.disc }, 0, a.land, { red: true });
  else if (a.key === 'huc') add({ x: b.x, z: b.z, dx, dz, lane: [a.far ?? 20, M.half] }, 0, a.wind, { red: true });
  else if (a.key === 'phun') add({ x: b.x, z: b.z, dx, dz, arc: [M.range, M.cos] }, 0, a.wind);
  else if (a.key === 'lan' && a.spot) add({ ...a.spot, disc: M.disc }, M.sink, a.land, { red: true });
  else if (a.key === 'quat' && a.t < a.wind) out.push({ id: `${a.id}:q`, x: b.x, z: b.z, y: 0, spin: M.len, th: a.th, way: a.way, u: a.t / a.wind, left: a.wind - a.t, jump: true });
  else if (a.key === 'siet') { if (a.t >= M.sink && a.t < M.sink + a.rise) out.push({ id: `${a.id}:s`, x: a.x, z: a.z, y: 0, ring: M.r, u: (a.t - M.sink) / a.rise, left: M.sink + a.rise - a.t, red: true }); else if (a.t >= M.sink + a.rise) add({ x: a.x, z: a.z, disc: M.end + 1.2 }, M.sink + a.rise, M.sink + a.rise + a.close, { red: true }); }
  return out;
}

// Đòn sắp chạm vào người f mà gần nhất: còn mấy nhịp, đỏ hay vàng. Dùng để nhắc người chơi bấm gì và bấm lúc nào
export function threat(m, f) {
  const b = boss(m), a = b.act, out = marks(m).filter((q) => !q.spin && inside(q, f, 0.3)).map((q) => ({ left: q.left, red: !!q.red })), wait = (rad, v) => (rad / v) * TICK;
  for (const q of m.haz) if (q.kind === 'wave') { const l = Math.hypot(f.x - q.x, f.z - q.z), R = q.speed * q.t * DT; if (l > R + 0.8 && l < q.reach) out.push({ left: wait(l - R - 0.8, q.speed), red: false, hop: true }); }
  if (a?.key === 'quat' && a.th !== undefined && a.turn !== 2 && !b.fall) { const x = f.x - b.x, z = f.z - b.z, d = (((Math.atan2(z, x) - a.th) * a.way) % TAU + TAU) % TAU; if (Math.hypot(x, z) < MOVES.quat.len && a.gone + d < TAU * 0.96) out.push({ left: wait(Math.max(0, d - 0.55 / (Math.hypot(x, z) || 1)), MOVES.quat.speed / a.slow) + Math.max(0, a.wind - a.t) + (a.pause || 0), red: false, hop: true }); }
  return out.sort((p, q) => p.left - q.left)[0] ?? null;
}

function perform(m, b) {
  const a = b.act, M = MOVES[a.key], on = m.f[b.on]; a.t++; const done = (rest) => { b.act = null; b.rest = Math.round((rest + BOSS.rest[b.stage - 1]) * BOSS.levels[m.level].rest * (1 - BOSS.crowd.rest * (crew(m) - 1))); b.on = pick(m); };
  const hit = (p) => (d) => d.y < 3.4 && inside(p, d);
  if (M.beats) {
    const j = M.beats.findIndex((q) => a.t <= beatAt(a, q)); if (j < 0) { if (a.t >= beatAt(a, M.beats.at(-1)) + Math.round(M.rest * 0.6)) done(M.rest * 0.4); return; }
    const q = M.beats[j], T = beatAt(a, q); if (!a.set[j]) { face(b, on.x, on.z, j ? 3.2 : 4.5); if (a.t >= T - Math.round(BOSS.lock * a.slow)) { const [dx, dz] = fwd(b); a.set[j] = { x: b.x, z: b.z, dx, dz }; } }
    if (a.t < T) return; const p = { ...a.set[j], lane: q.lane, arc: q.arc, disc: q.disc }, [ex, ez] = q.lane ? [p.x + p.dx * q.lane[0] * 0.75, p.z + p.dz * q.lane[0] * 0.75] : [p.x, p.z];
    lash(m, hit(p), (d) => ({ dmg: q.dmg, stun: q.stun, push: q.lane ? [p.dx * q.push, q.up, p.dz * q.push] : away(d, p.x, p.z, q.push, q.up) })); if (q.wave) wave(m, ex, ez, q.wave); if (j === M.beats.length - 1) shatter(m); say(m, 'slam', { key: a.key, n: j, x: ex, y: 0, z: ez, sx: p.dx, sz: p.dz, r: q.disc ?? q.arc?.[0] ?? q.lane[1] }); return;
  }
  if (a.key === 'nhay') { // khuỵu gối lấy đà rồi nhảy bổ xuống người xa nhất; vòng đỏ đứng lại lock nhịp cuối
    const wind = Math.round(M.wind * a.slow), air = Math.round(M.air * a.slow); a.land = wind + air; if (a.t === 1) b.on = pick(m, true); const o = m.f[b.on]; if (a.t < a.land - M.lock) a.spot = clampArena({ x: o.x, z: o.z }); if (a.t < a.land) face(b, a.spot.x, a.spot.z, 5);
    if (a.t <= wind) { a.from = [b.x, b.z]; return; } if (a.t < a.land) { const u = (a.t - wind) / air, k = ease(u); b.x = a.from[0] + (a.spot.x - a.from[0]) * k; b.z = a.from[1] + (a.spot.z - a.from[1]) * k; b.y = M.high * 4 * u * (1 - u); return; }
    if (a.t === a.land) { b.y = 0; b.x = a.spot.x; b.z = a.spot.z; const p = { ...a.spot, disc: M.disc }; lash(m, (d) => d.y < 4 && inside(p, d), (d) => ({ dmg: M.dmg, stun: M.stun, push: away(d, p.x, p.z, M.push, M.up), red: true })); wave(m, p.x, p.z, M.wave); shatter(m); say(m, 'slam', { key: 'nhay', n: 0, x: p.x, y: 0, z: p.z, r: M.disc }); }
    if (a.t >= a.land + M.rest) done(0); return;
  }
  if (a.key === 'huc') { // húc thẳng tới vành trống; đâm vào vành hay vách núi của Sơn Tinh thì tự choáng
    a.wind = Math.round(M.wind * a.slow); if (a.t <= a.wind) { if (a.t < a.wind - M.lock) face(b, on.x, on.z, 4); const [x, z] = fwd(b), p = b.x * x + b.z * z, R = RULES.radius - 2.4; a.far = Math.max(4, -p + Math.sqrt(Math.max(0, p * p - (b.x * b.x + b.z * b.z) + R * R))); a.run = 0; return; }
    if (a.stop) { if (a.t >= a.stop + M.daze) done(0); return; }
    const [x, z] = fwd(b), v = M.speed * DT; b.x += x * v; b.z += z * v; a.run += v; const p = { x: b.x, z: b.z }, wall = m.zones.find((q) => risen(q) && within(q, b.x + x * 1.4, b.z + z * 1.4, 1));
    lash(m, (d, i) => !has(a.cut, i) && d.iframes <= 0 && d.y < 3.5 && Math.hypot(d.x - p.x, d.z - p.z) < M.half + 0.5, (d, i) => { a.cut.push(i); const w = (d.x - p.x) * z - (d.z - p.z) * x > 0 ? 1 : -1; return { dmg: M.dmg, stun: M.stun, push: [(x + z * w * 0.6) * M.push, M.up, (z - x * w * 0.6) * M.push], red: true }; });
    if (wall || a.run >= a.far) { if (wall) crumble(m, wall); a.stop = a.t; shatter(m); say(m, 'ram', { hard: !!wall, sx: x, sz: z }); sway(m, wall ? M.wall : M.ram); } return;
  }
  if (a.key === 'phun') {
    a.wind = Math.round(M.wind * a.slow); if (a.t <= a.wind) { face(b, on.x, on.z, 3.4); return; } const t = a.t - a.wind; if (t > M.life) { if (t >= M.life + M.rest) done(0); return; } face(b, on.x, on.z, M.turn); const [dx, dz] = fwd(b), p = { x: b.x, z: b.z, dx, dz, arc: [M.range, M.cos] };
    if (t === 1) say(m, 'spit'); if (t % M.every === 0) lash(m, hit(p), (d) => ({ dmg: M.dmg, stun: 0, key: 'x' }));
    if (t === M.life) for (const r of [4, 7.4, 10.4]) { const c = clampArena({ x: b.x + dx * r, z: b.z + dz * r }); m.haz.push({ id: m.nextId++, kind: 'pool', t: 0, x: c.x, z: c.z }); } return;
  }
  if (a.key === 'gam') { // gầm lên cuồng nộ: hất mọi người ra, rồi cả đội được hồi sức
    if (a.t === M.blow) { const p = { x: b.x, z: b.z, disc: M.r }; for (const f of m.f) if (f !== b && standing(f) && inside(p, f)) { const v = away(f, b.x, b.z, 14, 6); f.act = null; f.vx = v[0]; f.vy = v[1]; f.vz = v[2]; f.ground = false; f.stun = Math.max(f.stun, 18); } say(m, 'roar'); }
    if (a.t >= M.time) { b.stage = 2; refresh(m); done(0); } return;
  }
  if (a.key === 'hoa') { // vỡ chùy, chìm xuống mặt trống rồi trồi lên thành trăn
    if (a.t === M.sink) { b.away = true; say(m, 'sink'); } if (a.t < M.time) return; b.stage = 3; b.snake = true; b.away = false; const l = Math.hypot(b.x, b.z); if (l > 9) { b.x *= 9 / l; b.z *= 9 / l; } refresh(m); start(m, 'troi'); b.since = 2; say(m, 'rise'); return;
  }
  if (a.key === 'troi') { face(b, on.x, on.z, 2); if (a.t >= M.time) done(0); return; }
  if (a.key === 'quat') { // đuôi trồi lên rồi quét vòng sát mặt trống hai lượt ngược chiều: nhảy qua
    a.wind = Math.round(M.wind * a.slow); const w = M.speed / a.slow; if (a.t === 1) { a.way = roll(m) < 0.5 ? 1 : -1; a.th = Math.atan2(on.z - b.z, on.x - b.x) - a.way * 1.9; a.gone = 0; a.cut = m.f.map(() => -99); } if (a.t <= a.wind || (a.pause && a.pause-- > 0)) return; if (a.turn === 2) { done(M.rest); return; }
    a.th += a.way * w * DT; a.gone += w * DT; const th = a.th, way = a.way; lash(m, (d, i) => { const x = d.x - b.x, z = d.z - b.z, l = Math.hypot(x, z), e = Math.atan2(Math.sin(Math.atan2(z, x) - th), Math.cos(Math.atan2(z, x) - th)); return l < M.len && l > 1 && d.y < M.high && Math.abs(e) * l < 0.55 + l * w * DT && d.iframes <= 0 && (i < 0 || a.t - a.cut[i] > 30); }, (d, i) => { a.cut[i] = a.t; const x = -Math.sin(th) * way, z = Math.cos(th) * way; return { dmg: M.dmg, stun: M.stun, push: [x * M.push, M.up, z * M.push], from: { any: true } }; }, a.t % 12 === 0);
    if (a.gone >= TAU * 0.96) { a.turn = (a.turn ?? 0) + 1; a.gone = 0; a.way *= -1; a.pause = Math.round(M.gap * a.slow); say(m, 'lash', { n: a.turn }); } return;
  }
  if (a.key === 'lan') { // lặn mất, vệt đỏ đuổi theo người xa nhất, đứng lại một nhịp rồi trồi lên đớp
    a.land = M.sink + Math.round((M.chase + M.lock) * a.slow); if (a.t === 1) b.on = pick(m, true); const o = m.f[b.on]; if (a.t < M.sink) { a.spot = { x: b.x, z: b.z }; return; } if (a.t === M.sink) { b.away = true; say(m, 'sink'); }
    if (a.t < a.land - Math.round(M.lock * a.slow)) { const x = o.x - a.spot.x, z = o.z - a.spot.z, l = Math.hypot(x, z) || 1, p = Math.min(l, M.fast * DT); a.spot = { x: a.spot.x + (x / l) * p, z: a.spot.z + (z / l) * p }; const r = Math.hypot(a.spot.x, a.spot.z); if (r > 22) { a.spot.x *= 22 / r; a.spot.z *= 22 / r; } }
    if (a.t === a.land) { b.x = a.spot.x; b.z = a.spot.z; b.away = false; const p = { ...a.spot, disc: M.disc }; lash(m, (d) => d.y < 4.5 && inside(p, d), (d) => ({ dmg: M.dmg, stun: M.stun, push: away(d, p.x, p.z, M.push, M.up), red: true })); say(m, 'rise', { hard: true }); } if (a.t > a.land) face(b, o.x, o.z, 2.4); if (a.t >= a.land + M.rest) done(0); return;
  }
  if (a.key === 'siet') { // thân trăn quây thành vòng quanh cả đội rồi khép lại: lướt xuyên thân hoặc nhảy hai lần để thoát
    if (a.t === 1) { let x = 0, z = 0, n = 0; for (let i = 0; i < m.big; i++) if (standing(m.f[i])) { x += m.f[i].x; z += m.f[i].z; n++; } x /= n || 1; z /= n || 1; const l = Math.hypot(x, z), R = RULES.radius - M.r - 1.5; if (l > R) { x *= R / l; z *= R / l; } Object.assign(a, { x, z, rise: Math.round(M.rise * a.slow), close: Math.round(M.close * a.slow) }); }
    const t = a.t - M.sink - a.rise; if (a.t === M.sink) say(m, 'sink'); if (t < 0) return; if (t === 0) say(m, 'coil', { x: a.x, z: a.z }); const R = ringR(a);
    if (t <= a.close) lash(m, (d, i) => i >= 0 && d.iframes <= 0 && d.y < M.high && Math.abs(Math.hypot(d.x - a.x, d.z - a.z) - R) < M.thick + 0.5 && a.t - (a.cut[i] ?? -99) > M.every, (d, i) => { a.cut[i] = a.t; return { dmg: M.dmg, stun: 8, push: away(d, a.x, a.z, Math.hypot(d.x - a.x, d.z - a.z) < R ? -9 : 9, 2), from: { any: true } }; }, false);
    if (t === a.close) { lash(m, (d) => d.y < 3 && Math.hypot(d.x - a.x, d.z - a.z) < M.end + 1.2, (d) => ({ dmg: M.squeeze, stun: s(0.8), push: away(d, a.x, a.z, 10, 9), red: true })); say(m, 'crush', { x: a.x, z: a.z, r: M.end }); }
    if (t >= a.close + M.rest) { b.x = a.x; b.z = a.z; start(m, 'troi'); } return;
  }
}
// Sang giai đoạn mới: người ngã đứng dậy, cả đội hồi sức, để không ai phải ngồi xem quá lâu
function refresh(m) { for (let i = 0; i < m.big; i++) { const f = m.f[i]; if (f.left) continue; if (f.down) raise(m, i); f.hp = Math.min(f.max, f.hp + Math.round(f.max * BOSS.heal)); m.events.push({ t: 'heal', by: i, x: f.x, y: f.y, z: f.z }); } }

function prowl(m, b) {
  if (b.fall) { if (--b.fall === 0) { b.poise = 0; b.rest = 24; say(m, 'getup'); } return; }
  if (b.act) return perform(m, b); if (!standing(m.f[b.on])) b.on = pick(m); const on = m.f[b.on]; if (!standing(on)) return;
  const q = (on.hide > 0 && doll(m, b.on)) || on, l = Math.hypot(q.x - b.x, q.z - b.z), off = face(b, q.x, q.z, BOSS.turn[Math.min(1, b.stage - 1)]), v = b.snake || l < 4.4 ? 0 : BOSS.run[b.stage - 1], [x, z] = fwd(b); b.vx += (x * v - b.vx) * 0.08; b.vz += (z * v - b.vz) * 0.08; b.x += b.vx * DT; b.z += b.vz * DT;
  if (--b.rest <= 0 && (off < 0.9 || b.rest < -40)) start(m, choose(m));
}

function hazards(m) {
  m.haz = m.haz.filter((q) => { q.t++;
    if (q.kind === 'wave') { const R = q.speed * q.t * DT; lash(m, (d, i) => i >= 0 && !has(q.cut, i) && d.iframes <= 0 && d.y < 0.7 && Math.abs(Math.hypot(d.x - q.x, d.z - q.z) - R) < 0.8, (d, i) => { q.cut.push(i); return { dmg: q.dmg, stun: 20, push: away(d, q.x, q.z, 3, 4), from: { any: true } }; }, false); return R < q.reach; }
    if (q.kind === 'shard') { const S = BOSS.shard; if (q.t === S.delay) { lash(m, (d, i) => i >= 0 && d.iframes <= 0 && d.y < 2.5 && Math.hypot(d.x - q.x, d.z - q.z) < S.r + 0.2, (d) => ({ dmg: S.dmg, stun: 20, push: away(d, q.x, q.z, 3, 8), from: { any: true } }), false); say(m, 'shard', { x: q.x, y: 0, z: q.z }); } return q.t < S.delay; }
    const P = BOSS.pool; if (q.t > 20 && q.t % P.every === 0) lash(m, (d, i) => i >= 0 && d.y < 1 && Math.hypot(d.x - q.x, d.z - q.z) < P.r, () => ({ dmg: P.dmg, stun: 0, key: 'x', from: { any: true } }), false); return q.t < P.life;
  });
}

function raise(m, i) { const f = m.f[i]; f.down = f.save = f.stun = 0; f.hp = Math.round(f.max * BOSS.save.hp); f.invuln = s(1.2); f.vy = 5; f.ground = false; f.combo = { n: 0, dmg: 0, free: 0 }; m.events.push({ t: 'raise', by: i, x: f.x, y: f.y, z: f.z }); }
function rescue(m) {
  const S = BOSS.save; for (let i = 0; i < m.big; i++) {
    const f = m.f[i]; if (f.left) continue;
    if (!f.down && f.hp <= 0) { if (f.ride) { f.ride = 0; f.max = KITS[f.id].hp; } Object.assign(f, { down: 1, save: 0, act: null, force: null, guard: 0, hide: 0, hp: 0, rage: f.rage / 2, want: null }); f.falls++; m.events.push({ t: 'down', by: i, x: f.x, y: f.y, z: f.z }); }
    if (!f.down) continue; const n = m.f.filter((o, j) => j < m.big && j !== i && standing(o) && o.stun <= 0 && Math.hypot(o.x - f.x, o.z - f.z) < S.near).length; f.save = n ? f.save + n : Math.max(0, f.save - 0.5); if (f.save >= S.time * (1 + S.slow * (f.falls - 1))) raise(m, i);
  }
}
function collide(m, f) {
  if (f.iframes > 0 || ['c', 'z'].includes(f.act?.key) && f.force) return; for (const q of parts(boss(m))) { if (f.y > q.y + q.h - 0.3 || f.y + RULES.tall < q.y) continue; const dx = f.x - q.x, dz = f.z - q.z, l = Math.hypot(dx, dz) || 1, R = q.r + RULES.body; if (l < R) { const p = Math.min(R - l, 0.3); f.x += (dx / l) * p; f.z += (dz / l) * p; } } clampArena(f);
}
function finish(m, win) { m.phase = 'over'; m.phaseT = win ? s(5.2) : s(3); m.won = win; m.winner = m.roundWin = win ? 0 : m.big; m.played = 1; m.haz = []; m.shots = []; boss(m).act = null; boss(m).fall = 0; for (const f of m.f) { f.act = null; f.hide = f.guard = f.lag = 0; } m.events.push({ t: 'round', win: m.winner }); if (win) say(m, 'slain'); }

// Chiêu cuối trúng trùm
function blow(m, by, s) { const a = m.f[by]; if (!maul(m, by, s)) return; a.rage = 0; a.stats.ultHits++; m.events.push({ t: 'ult', by, x: s.at.x, y: s.at.y, z: s.at.z }); }
// Chiếu phim. Một mình thì dừng cả trận. Đông người thì chỉ người tung chiêu đứng xem, không ai đánh được họ, còn đồng đội đánh tiếp
function film(m, by, id, spec = null) {
  const a = m.f[by]; a.invuln = Math.max(a.invuln, 1); if (crew(m) > 1) { a.act = a.force = null; a.guard = 0; a.film = { id, t: 0 }; }
  else { m.f.forEach((f) => { f.lag = f.hide = f.blind = f.guard = 0; }); m.phase = 'cut'; m.cut = { by, id, t: 0, spec }; } m.events.push({ t: 'cut', by, id });
}

export function stepRaid(m, inputs) {
  m.events = []; m.tick++; const b = boss(m), men = m.f.slice(0, m.big), IN = men.map((f, i) => inputs[i] ?? idle()), keep = () => men.forEach((f, i) => { for (const k of HELD) f.prev[k] = !!IN[i][k]; });
  men.forEach((f, i) => { if (!IN[i].left || f.left) return; const n = men.filter((o) => !o.left).length, k = (1 + BOSS.more * (n - 2)) / (1 + BOSS.more * (n - 1)); f.left = 1; f.act = f.force = null; if (n > 1) { b.hp = Math.ceil(b.hp * k); b.max = Math.ceil(b.max * k); } m.events.push({ t: 'left', by: i, x: f.x, y: f.y, z: f.z }); }); // có người bỏ trận thì máu trùm bớt đi cho vừa số người còn lại
  if (m.show > 0) { men.forEach((f, i) => { if (f.left || HELD.some((k) => IN[i][k] && !f.prev[k])) m.skip[i] = 1; }); m.show = m.skip.every(Boolean) ? 0 : m.show - 1; return keep(); }
  if (m.phase === 'ready') { keep(); if (--m.phaseT <= 0) { m.phase = 'fight'; m.events.push({ t: 'fight' }); } return; }
  if (m.phase === 'over') { m.zones = m.zones.filter((q) => ++q.t < q.life); men.forEach((f) => { if (f.stun > 0) f.stun--; f.vx *= 0.9; f.vz *= 0.9; move(f); }); keep(); if (--m.phaseT <= 0) { m.phase = 'done'; m.events.push({ t: 'done', win: m.winner }); } return; }
  if (m.phase === 'done') return;
  if (m.phase === 'cut') { // đánh một mình: cả trận dừng lại xem phim, hết phim đòn mới giáng
    keep(); const c = m.cut; if (++c.t < RULES.cut[c.id]) return; m.phase = 'fight'; m.cut = null; const a = m.f[c.by]; a.invuln = Math.max(a.invuln, BOSS.calm); if (c.spec) blow(m, c.by, c.spec); if (b.hp <= 0) finish(m, true); return;
  }
  m.clock++; b.lag = lagged(m, m.big, b.x, b.z) ? (b.lag % 3) + 1 : 0; // trong Nhật Thực trùm cứ ba nhịp thì đứng một nhịp
  men.forEach((f, i) => { if (standing(f) && !f.film) control(m, i, IN[i]); else { f.vx *= 0.8; f.vz *= 0.8; } }); keep();
  if (b.lag !== 3) prowl(m, b); clampArena(b);
  men.forEach((f) => { if (!f.left) move(f); }); bump(m); men.forEach((f) => { if (standing(f)) collide(m, f); }); m.f.forEach((f) => { f.slow = 1; });
  runShots(m); runZones(m); hazards(m);
  const hits = m.later.map((fn) => fn()).filter(Boolean); m.later = [];
  for (const h of hits) {
    const a = m.f[h.by]; if (h.spec.mount) { mountUp(a); m.shots = m.shots.filter((q) => q.kind !== 'steed' || q.by !== h.by); m.events.push({ t: 'mount', by: h.by, x: a.x, y: a.y, z: a.z }); film(m, h.by, 'mount'); }
    else if (h.spec.ult) { const p = h.spec.at ?? b, s = { key: 'f', dmg: h.spec.dmg ?? RULES.ult.dmg, at: { x: p.x, y: p.y, z: p.z, soft: !!p.soft } }; if (b.hp <= 0 || b.away || b.invuln > 0 || m.phase === 'cut') continue; if (crew(m) > 1) blow(m, h.by, s); if (b.hp > 0) film(m, h.by, a.id, s); }
    else damage(m, h.by, h.spec, h.to);
  }
  men.forEach((f) => { if (f.film) { if (++f.film.t >= RULES.cut[f.film.id]) { f.film = null; f.invuln = Math.max(f.invuln, BOSS.calm); } } else if (standing(f)) timers(f); }); if (b.invuln > 0) b.invuln--; if (b.markT > 0 && --b.markT === 0) b.mark = 0; if (++b.combo.free > 60) { b.combo.n = 0; b.combo.dmg = 0; } if (b.calm > 0) b.calm--; else if (!b.fall) b.poise = Math.max(0, b.poise - BOSS.poise.ease * DT);
  if (b.hp <= 0) return finish(m, true); rescue(m); if (!men.some(standing)) finish(m, false);
}
