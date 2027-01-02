import { KITS, RULES, TICK, canUlt, foe, kitOf, tone } from './data.js';
import { clampArena } from './arena.js';
import { bump, carry, dismount, foil, lagged, mountUp, runAct, runShots, runZones, startSkill } from './skills.js';
import { BOSS, maul, stepRaid, sway } from './trum.js';

const DT = 1 / TICK;
const KEYS = ['z', 'x', 'c', 'v', 'f'];
export const HELD = [...KEYS, 'dash', 'jump', 'atk', 'block'];

export const idle = () => ({ fwd: 0, side: 0, yaw: 0, jump: false, dash: false, atk: false, block: false, z: false, x: false, c: false, v: false, f: false, aim: null });

// Chỗ đứng đầu hiệp của hai người. Hai nhà ở gần nhau thì người thứ hai đứng sang phía đối diện
function homes(a, b) { const p = KITS[a].home, q = KITS[b].home; return [p, Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5 ? p.map((v) => -v) : q]; }
export function spawn(id, [hx, hz], old) {
  const k = KITS[id];
  return {
    id, hp: k.hp, max: k.hp, x: hx * 10, y: 0, z: hz * 10, vx: 0, vy: 0, vz: 0, yaw: Math.atan2(hx, hz), ground: true, jumps: 0,
    aim: { x: 0, y: 1, z: 0 }, prev: {}, want: null, wantT: 0,
    dashes: RULES.dash.charges, dashCd: 0, iframes: 0, invuln: 0, stun: 0, slow: 1, force: null,
    cd: { z: 0, x: 0, c: 0, v: 0 }, rage: 0, ride: 0, act: null, chain: 0, chainT: 0, atkCd: 0,
    hide: 0, blind: 0, lag: 0, tap: null, guard: 0, grip: 0, held: 99, rest: 0, whiff: 0, clean: 0, mark: 0, markT: 0, charm: 0, paw: 0, pawT: 0, veil: 0, owed: 0, khuc: 0, khucT: 0, rong: 0, // khuc khucT: hình xăm rồng của Lạc Long Quân đã sáng mấy khúc và còn giữ được mấy nhịp, rong: rồng còn nằm trên kiếm mấy nhịp, veil owed: Hồ Ly Tinh vừa trúng đòn, còn mấy nhịp để phản và được trả lại bao nhiêu máu, guard: đã đỡ được mấy nhịp (0 là không đỡ), grip: tay mỏi tới đâu, held: đã giữ nút Block mấy nhịp, rest: còn mấy nhịp mới lại có perfect, whiff: vừa bấm hụt nhiều tới đâu, clean: lần đỡ này đã perfect nên bấm lại được ngay, mark: ấn sét đang mang trên người, charm: đang bị mê hoặc, paw pawT: Vuốt Hồ đã cào mấy lần và còn mấy nhịp để lướt tiếp, hide: đang tàng hình, blind: mực dính mắt, lag: nhịp nào của thời gian chậm, tap: phím bấm đúng nhịp đứng yên
    combo: { n: 0, dmg: 0, free: 0 }, wins: old?.wins ?? 0,
    stats: old?.stats ?? { dealt: 0, perfect: 0, ults: 0, ultHits: 0, maxCombo: 0, casts: { z: 0, x: 0, c: 0, v: 0, f: 0 } },
  };
}

// show: số nhịp dành cho màn hai tướng ra sân trước hiệp 1, cả hai cùng bấm bỏ qua thì vào hiệp luôn
export function createMatch(a, b, show = 0) {
  const H = homes(a, b);
  return { tick: 0, show, skip: [0, 0], phase: 'ready', phaseT: RULES.ready, clock: RULES.clock, round: 1, played: 0, winner: -1, roundWin: -1, f: [spawn(a, H[0]), spawn(b, H[1])], shots: [], zones: [], nextId: 1, cut: null, events: [], later: [], ults: [] };
}

export const canHit = (d) => d.iframes <= 0 && d.invuln <= 0 && d.hp > 0;

// Người đánh a đang ở phía sau lưng d
export const behind = (a, d, cos) => { const x = a.x - d.x, z = a.z - d.z, l = Math.hypot(x, z) || 1; return (x * -Math.sin(d.yaw) + z * -Math.cos(d.yaw)) / l < cos; };
// Đòn trúng lúc này được giảm mấy phần: 1 là perfect, 0 là không đỡ. Muốn đổi cách tính ngưỡng Block thì chỉ sửa ở đây
export function soften(f) { const B = RULES.block; return !f.guard ? 0 : f.guard <= B.perfect ? 1 : B.top + (B.low - B.top) * Math.min(1, f.grip / B.fade); }
// Chiêu cuối, đòn đánh vào hồn và đòn tới từ sau lưng thì không đỡ được. spec.from: chỗ đòn bay tới, không ghi thì là từ chính người đánh
const cover = (a, d, spec) => (spec.key === 'f' || spec.only || spec.red || (!spec.from?.any && behind(spec.from ?? a, d, RULES.block.cos)) ? 0 : soften(d));
function parry(m, by, spec, to) {
  const B = RULES.block, a = m.f[by], d = m.f[to], x = a.x - d.x, z = a.z - d.z, l = Math.hypot(x, z) || 1, hand = !spec.from?.far && l < B.near; d.clean = 1; d.stats.perfect++; foil(m, by, spec);
  if (by === m.big) sway(m, BOSS.poise.perfect); else if (hand) { if (a.act) m.events.push({ t: 'break', by, key: a.act.key }); a.act = null; a.force = null; a.stun = Math.max(a.stun, B.stagger); a.vx = (x / l) * 5; a.vz = (z / l) * 5; } // đòn tay bị gạt thì người đánh khựng, đạn và bẫy thì không
  m.events.push({ t: 'perfect', by: to, key: spec.key, hand, x: d.x, y: d.y + 1, z: d.z }); return true;
}
// Gây sát thương lên đối thủ của `by`. Trả về false nếu bị né hoặc đang được miễn.
export function damage(m, by, spec, to = foe(m, by)) {
  if (to === m.big) return maul(m, by, spec);
  const a = m.f[by], d = m.f[to], C = d.combo;
  if (!canHit(d)) { if (d.iframes > 0) m.events.push({ t: 'dodge', by: to, x: d.x, y: d.y, z: d.z }); return false; }
  const block = cover(a, d, spec); if (block === 1) return parry(m, by, spec, to);
  const B = KITS[a.id]?.back, back = !!B && spec.key !== 'f' && !spec.only && !block && behind(a, d, B.cos); if (back) spec = { ...spec, dmg: Math.round(spec.dmg * B.more) }; // Hồ Ly Tinh đánh vào lưng
  if (a.rong > 0 && spec.key !== 'f') spec = { ...spec, dmg: Math.round(spec.dmg * KITS[a.id].xam.more) };
  if (block) spec = { ...spec, dmg: Math.round(spec.dmg * (1 - block)) };
  const cap = RULES.comboCap * d.max, dealt = Math.max(0, Math.min(spec.dmg, cap - C.dmg));
  d.hp = Math.max(0, d.hp - dealt); C.dmg += dealt; if (d.hide) d.hide = 0; const T = KITS[d.id].f; if (T.window && dealt && d.hp > 0 && !block && !spec.only && spec.key !== 'f') { d.veil = T.window; d.owed = Math.min(T.most, d.owed + dealt); } if (spec.blind) d.blind = spec.blind;
  if (dealt) ink(m, by, spec);
  const M = KITS[a.id]?.mark; if (M && !spec.mute) { d.mark = Math.min(M.max, d.mark + 1); d.markT = M.life; }
  a.stats.dealt += dealt; a.stats.maxCombo = Math.max(a.stats.maxCombo, C.dmg / d.max);
  if (!a.ride) a.rage = Math.min(RULES.rageMax, a.rage + dealt * RULES.rageDealt); // đang cưỡi ngựa cháy thì nộ đứng yên
  if (!d.ride) d.rage = Math.min(RULES.rageMax, d.rage + dealt * RULES.rageTaken);

  const armored = d.act?.armor && (spec.key === 'z' || spec.key === 'atk');
  if (d.charm) { d.charm = 0; d.stun = 0; } // bị đánh thì tỉnh khỏi mê hoặc
  if (block && !spec.force && !spec.charm) { if (spec.push) { d.vx = spec.push[0] * RULES.block.slide; d.vz = spec.push[2] * RULES.block.slide; } } // đỡ được thì chỉ bị đẩy trượt lùi. Chiêu bắt giữ thì vẫn bị cuốn đi, phải perfect mới thoát
  else if (spec.stun && !armored) {
    if (spec.charm) d.charm = spec.stun;
    d.stun = Math.max(d.stun, Math.round(spec.stun * RULES.stunDecay ** C.n)); C.n++; C.free = 0;
    if (d.act) { m.events.push({ t: 'break', by: to, key: d.act.key }); d.act = null; }
    if (!d.force?.ride || spec.key === 'v' || spec.loose) { // đang bị V kéo đi thì đòn khác không hất ra được. loose: cú kết của chiêu khác cũng giữ người kiểu đó
      d.force = spec.force ?? null; const p = spec.push ?? [d.vx * 0.2, 0, d.vz * 0.2];
      d.vx = p[0]; d.vz = p[2]; if (p[1]) { d.vy = p[1]; d.ground = false; }
    }
  }
  const capped = C.dmg >= cap - 1e-6;
  if (capped && d.hp > 0) {
    let dx = d.x - a.x, dz = d.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    d.act = null; d.force = null; d.vx = dx * 11; d.vz = dz * 11; d.vy = 7; d.ground = false; d.stun = 24; d.invuln = RULES.capInvuln;
  }
  m.events.push({ t: 'hit', by, ...(m.big !== undefined && { to, red: !!spec.red }), key: spec.key, dmg: dealt, n: C.n, capped, back, ...(block && { block }), charm: !!d.charm, ...(spec.soul && { soul: spec.soul, only: !!spec.only }), x: d.x, y: d.y + 1, z: d.z });
  return true;
}

// Lạc Long Quân đánh trúng thì hình xăm sáng thêm một khúc, đủ khúc thì rồng bò xuống kiếm. nhe: nhát lẻ trong Trăm Nhát, không tính
export function ink(m, by, spec) { const f = m.f[by], k = KITS[f.id]?.xam; if (!k || f.rong || spec.nhe || spec.key === 'f') return; f.khucT = k.keep; if (++f.khuc < k.max) return; f.khuc = f.khucT = 0; f.rong = k.life; m.events.push({ t: 'rong', by, x: f.x, y: f.y, z: f.z }); }

// Chiêu F của Hồ Ly Tinh: vừa trúng đòn thì bấm được, kể cả đang choáng hay đang bị cuốn đi. Đòn ấy hóa ra chỉ trúng ảo ảnh: trả lại máu rồi vào phim
function trick(m, i) {
  const f = m.f[i], d = m.f[foe(m, i)], k = KITS[f.id].f; if (!canUlt(f) || !f.veil || !canHit(d)) return;
  f.hp = Math.min(f.max, f.hp + f.owed); d.stats.dealt -= f.owed; f.combo = { n: 0, dmg: 0, free: 0 }; Object.assign(f, { veil: 0, owed: 0, want: null, act: null, force: null, stun: 0, charm: 0, vx: 0, vy: 0, vz: 0, invuln: k.safe }); f.stats.ults++; f.stats.casts.f++;
  m.events.push({ t: 'fire', by: i, key: 'f', x: f.x, y: f.y, z: f.z }); m.later.push(() => { d.iframes = d.invuln = 0; return { by: i, spec: { ult: true, key: 'f', dmg: k.dmg } }; }); // địch vừa kịp lướt đúng nhịp này thì vẫn dính, vì phản đã thành rồi
}

// Bấm F mà chẳng có đòn nào để phản: ảo ảnh tan, mất nộ như mọi chiêu cuối đánh trượt, nên bấm liên hồi cầu may thì lỗ
function flop(m, i) { const f = m.f[i], k = KITS[f.id].f; if (!k.window || !canUlt(f) || f.veil) return; f.rage = RULES.rageMax * k.hut; m.events.push({ t: 'hut', by: i, x: f.x, y: f.y, z: f.z }); }

// Giơ vũ khí lên đỡ. Bấm đúng lúc thì perfect nhịp đầu là perfect; giữ sẵn từ trước hoặc vừa buông đã bấm lại thì vào thẳng phần đỡ thường
function brace(m, i, on) {
  const f = m.f[i], B = RULES.block; if (f.rest > 0) f.rest--;
  if (!on) { if (f.whiff > 0) f.whiff--; if (f.guard) { f.guard = 0; f.rest = f.clean ? 0 : B.again + (f.whiff >> 1); f.whiff = f.clean ? 0 : Math.min(B.tire, f.whiff + B.spam); f.clean = 0; } f.grip = Math.max(0, f.grip - B.ease); return; }
  if (!f.guard) { f.guard = f.held <= RULES.buffer && !f.rest ? 1 : B.perfect + 1; m.events.push({ t: 'guard', by: i, x: f.x, y: f.y, z: f.z }); } else f.guard++;
  if (f.guard > B.perfect + 1) f.grip = Math.min(B.fade, f.grip + 1);
}

export function control(m, i, input) {
  const f = m.f[i], R = RULES, down = (k) => input[k] && !f.prev[k];
  const a = input.aim, ok = a && Number.isFinite(a.x + a.y + a.z);
  f.aim = ok ? { x: a.x, y: a.y, z: a.z } : { x: f.x - Math.sin(input.yaw) * 20, y: f.y + 1, z: f.z - Math.cos(input.yaw) * 20 };
  const ax = f.aim.x - f.x, az = f.aim.z - f.z;
  if (f.stun <= 0) f.yaw = Math.hypot(ax, az) > 0.05 ? Math.atan2(-ax, -az) : input.yaw;

  const F = f.want === 'f' && KITS[f.id].f.window && canUlt(f); // đòn phản đã bấm thì chỉ chờ hết quãng bấm sớm: bấm thêm không kéo dài, bấm phím khác không rút lại được
  for (const k of [...KEYS, 'dash']) if (down(k) && !(F && k === 'f')) { if (F && f.want === 'f') flop(m, i); f.want = k; f.wantT = R.buffer; }
  if (f.wantT > 0 && --f.wantT === 0) { if (f.want === 'f') flop(m, i); f.want = null; }

  const tricky = f.want === 'f' && KITS[f.id].f.window; if (tricky) trick(m, i);

  // hướng di chuyển theo camera
  const sx = -Math.sin(input.yaw), sz = -Math.cos(input.yaw);
  let mx = sx * input.fwd - sz * input.side, mz = sz * input.fwd + sx * input.side;
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }

  if (input.block) f.held = f.prev.block ? f.held + 1 : 0; const hold = input.block && !f.force;
  if (f.stun <= 0 && !f.act) {
    if (f.want === 'dash' && f.dashes > 0 && !f.force) {
      const n = l > 0.1 ? [mx / Math.hypot(mx, mz), mz / Math.hypot(mx, mz)] : [Math.sin(f.yaw), Math.cos(f.yaw)]; // đứng yên thì né lùi
      const v = R.dash.dist / (R.dash.time * DT);
      f.force = { vx: n[0] * v, vy: 0, vz: n[1] * v, t: R.dash.time }; f.iframes = R.dash.time + 1;
      if (f.dashes === R.dash.charges) f.dashCd = R.dash.regen;
      f.dashes--; f.want = null; m.events.push({ t: 'dash', by: i, x: f.x, y: f.y, z: f.z });
    } else if (hold) { /* đang đỡ thì không ra chiêu */ } else if (KEYS.includes(f.want) && !tricky && !f.force) {
      const k = f.want; f.want = null; startSkill(m, i, k);
    } else if (input.atk && f.atkCd <= 0 && !f.force) {
      f.act = { key: 'atk', t: 0 }; if (f.hide) f.hide = 0; m.events.push({ t: 'swing', by: i, n: f.chain });
    }
  }
  if (f.act) runAct(m, i, input);
  brace(m, i, hold && f.stun <= 0 && !f.act && !f.force);
  if (down('jump') && f.stun <= 0 && !f.force && !f.guard && !(f.act && f.act.key !== 'atk') && f.jumps < 2) { f.vy = f.jumps ? R.jump2 : R.jump; f.jumps++; f.ground = false; m.events.push({ t: 'jump', by: i, x: f.x, y: f.y, z: f.z }); }

  const K = kitOf(f), slow = f.act && f.act.key !== 'atk' ? K[f.act.key].move ?? R.windMove : f.guard ? R.block.move : 1, top = R.run * K.speed * f.slow * slow * (f.hide > 0 ? K.x.fast : 1);
  const k = f.stun > 0 ? (f.ground ? 5 : 1) : f.ground ? 14 : 6, e = 1 - Math.exp(-k * DT);
  let tx = f.stun > 0 ? 0 : mx * top, tz = f.stun > 0 ? 0 : mz * top;
  if (f.charm > 0 && f.ground && !f.force) { const e = m.f[foe(m, i)], x = e.x - f.x, z = e.z - f.z, d = Math.hypot(x, z) || 1, v = d > 1.6 ? KITS.ly.x.walk : 0; f.yaw = Math.atan2(-x, -z); tx = (x / d) * v; tz = (z / d) * v; } // bị mê hoặc: mặt ngơ ngẩn quay về phía hồ ly mà bước tới
  f.vx += (tx - f.vx) * e; f.vz += (tz - f.vz) * e;
  for (const key of HELD) f.prev[key] = !!input[key];
}

// Bị V kéo đi: bám đúng đường của cá voi hay bụi tre, tới cú kết mới thả
function ride(f) {
  const F = f.force, was = [f.x, f.y, f.z]; if (F.t <= 0) { f.force = null; return; } F.t--; [f.x, f.y, f.z] = carry(F, 1 - F.t / F.n); clampArena(f);
  f.vx = (f.x - was[0]) / DT; f.vy = (f.y - was[1]) / DT; f.vz = (f.z - was[2]) / DT; f.ground = f.y <= 0; f.jumps = 1; f.stun = Math.max(f.stun, 2);
}
export function move(f) {
  if (f.force?.ride) return ride(f);
  if (f.force) { f.vx = f.force.vx; f.vy = f.force.vy; f.vz = f.force.vz; } else f.vy -= RULES.gravity * DT;
  f.x += f.vx * DT; f.y += f.vy * DT; f.z += f.vz * DT; clampArena(f);
  if (f.force && --f.force.t <= 0) { const v = RULES.run / Math.max(RULES.run, Math.hypot(f.vx, f.vz)); f.vx *= v; f.vz *= v; f.vy = 0; f.force = null; }
  f.ground = f.y <= 0 && f.vy <= 0;
  if (f.y <= 0) { f.y = 0; if (f.vy < 0) f.vy = 0; f.jumps = 0; } else if (!f.ground && f.jumps === 0) f.jumps = 1; // bị hất lên vẫn còn một lần nhảy
}

const RIDES = { ly: 'zc', thuy: 'c', 'giong+': 'c', son: 'c', loi: 'c' };
function separate(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = RULES.body * 2;
  const through = (f) => f.iframes > 0 || (RIDES[tone(f)] ?? '').includes(f.act?.key ?? '-'); // đang né hoặc đang cưỡi con vật thì đi xuyên qua nhau
  if (d >= min || Math.abs(a.y - b.y) > RULES.tall || through(a) || through(b)) return;
  const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, p = (min - d) / 2;
  a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p; clampArena(a); clampArena(b);
}

export function timers(f) {
  for (const k in f.cd) if (f.cd[k] > 0) f.cd[k]--;
  if (f.iframes > 0) f.iframes--;
  if (f.hide > 0) f.hide--; if (f.blind > 0) f.blind--;
  if (f.invuln > 0) f.invuln--;
  if (f.atkCd > 0) f.atkCd--;
  if (f.veil > 0 && --f.veil === 0) f.owed = 0;
  if (f.rong > 0) f.rong--; if (f.khucT > 0 && --f.khucT === 0 && --f.khuc > 0) f.khucT = KITS[f.id].xam.fade;
  if (f.markT > 0 && --f.markT === 0) f.mark = 0;
  if (f.ride > 1 || (f.ride && !f.act && !f.force && f.stun <= 0)) if (--f.ride === 0) dismount(f); // đang dở chiêu thì ngựa đợi xong mới tắt
  if (f.chainT > 0 && --f.chainT === 0) f.chain = 0;
  if (f.dashes < RULES.dash.charges && --f.dashCd <= 0) { f.dashes++; f.dashCd = RULES.dash.regen; }
  if (f.pawT > 0 && --f.pawT === 0) { f.paw = 0; f.cd.z = KITS[f.id].z.cd; } // không lướt tiếp thì Vuốt Hồ bắt đầu hồi
  if (f.stun > 0) { f.stun--; if (f.charm > 0) f.charm--; } else f.charm = 0;
  if (f.stun <= 0 && ++f.combo.free >= RULES.comboFree) { f.combo.n = 0; f.combo.dmg = 0; }
}

function endRound(m, win) {
  m.phase = 'over'; m.phaseT = RULES.over; m.roundWin = win; m.played++; m.cut = null;
  if (win >= 0) m.f[win].wins++;
  m.f.forEach((f) => { f.act = null; f.lag = f.hide = f.blind = f.guard = 0; });
  m.events.push({ t: 'round', win });
}
function checkKo(m) {
  const dead = m.f.map((f) => f.hp <= 0);
  if (dead[0] || dead[1]) endRound(m, dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0);
}

function cutTo(m, by, id, dmg = 0) { m.f.forEach((f) => { f.lag = f.hide = f.blind = f.guard = 0; }); m.phase = 'cut'; m.cut = { by, t: 0, id, dmg }; m.events.push({ t: 'cut', by, id }); }

function physics(m) {
  m.f.forEach((f) => { if (f.lag !== 2) move(f); }); bump(m); separate(m.f[0], m.f[1]);
}

export function step(m, inputs) {
  if (m.big !== undefined) return stepRaid(m, inputs);
  m.events = []; m.tick++;
  const keep = () => m.f.forEach((f, i) => { for (const k of HELD) f.prev[k] = !!inputs[i][k]; });

  if (m.show > 0) {
    m.f.forEach((f, i) => { if (HELD.some((k) => inputs[i][k] && !f.prev[k])) m.skip[i] = 1; });
    m.show = m.skip[0] && m.skip[1] ? 0 : m.show - 1; return keep();
  }
  if (m.phase === 'ready') { keep(); if (--m.phaseT <= 0) { m.phase = 'fight'; m.events.push({ t: 'fight' }); } return; }
  if (m.phase === 'cut') {
    keep(); if (++m.cut.t < RULES.cut[m.cut.id]) return;
    if (m.cut.id === 'mount') { m.phase = 'fight'; m.cut = null; return; }
    const { by, dmg } = m.cut, a = m.f[by], d = m.f[1 - by]; let dx = d.x - a.x, dz = d.z - a.z; const l = Math.hypot(dx, dz) || 1;
    m.phase = 'fight'; m.cut = null; d.iframes = d.invuln = 0;
    damage(m, by, { dmg, stun: RULES.ult.stun, push: [(dx / l) * 8, 6, (dz / l) * 8], key: 'f' });
    d.invuln = Math.max(d.invuln, RULES.ult.guard); checkKo(m); return;
  }
  if (m.phase === 'over') {
    m.zones = m.zones.filter((q) => ++q.t < q.life); // hình của chiêu dưới đất diễn nốt, không gây đòn nữa
    m.f.forEach((f) => { if (f.stun > 0) f.stun--; f.vx *= 0.9; f.vz *= 0.9; }); physics(m); keep();
    if (--m.phaseT > 0) return;
    const w = m.f.findIndex((f) => f.wins >= RULES.wins);
    if (w >= 0) { m.phase = 'done'; m.winner = w; m.events.push({ t: 'done', win: w }); return; }
    if (m.roundWin >= 0) m.round++;
    const H = homes(m.f[0].id, m.f[1].id); m.f = m.f.map((f, i) => spawn(f.id, H[i], f)); m.shots = []; m.zones = []; m.clock = RULES.clock; m.phase = 'ready'; m.phaseT = RULES.ready; keep();
    return;
  }
  if (m.phase === 'done') return;

  // Đang đấu. Mọi đòn trong nhịp được gom lại rồi tính sau khi cả hai đã di chuyển, để không ai được lợi vì đi trước.
  m.f.forEach((f, i) => { f.lag = lagged(m, i, f.x, f.z) ? (f.lag === 1 ? 2 : 1) : 0; });
  m.f.forEach((f, i) => { // nhịp đứng yên thì không làm gì, chỉ nhớ phím vừa bấm để nhịp sau dùng
    if (f.lag === 2) { for (const k of HELD) if (inputs[i][k] && !f.prev[k]) (f.tap ??= {})[k] = true; return; }
    control(m, i, f.tap ? { ...inputs[i], ...f.tap } : inputs[i]); f.tap = null;
  });
  physics(m);
  m.f.forEach((f) => { f.slow = 1; });
  runShots(m); runZones(m);
  const hits = m.later.map((fn) => fn()).filter(Boolean); m.later = [];
  for (const h of hits) if (!h.spec.ult && !h.spec.mount) damage(m, h.by, h.spec);
  const ults = hits.filter((h) => h.spec.ult && canHit(m.f[1 - h.by]));
  m.f.forEach((f) => { if (f.lag !== 2) timers(f); });
  checkKo(m); if (m.phase !== 'fight') return;
  if (ults.length === 2) m.events.push({ t: 'clash', x: (m.f[0].x + m.f[1].x) / 2, z: (m.f[0].z + m.f[1].z) / 2 });
  else if (ults.length === 1) {
    const { by, spec } = ults[0]; m.f[by].rage = 0; m.f[by].stats.ultHits++; m.f.forEach((f) => { f.act = null; f.force = null; });
    return cutTo(m, by, m.f[by].id, spec.dmg ?? RULES.ult.dmg);
  }
  const up = hits.filter((h) => h.spec.mount); up.forEach((h) => { mountUp(m.f[h.by]); m.shots = m.shots.filter((s) => s.kind !== 'steed' || s.by !== h.by); });
  if (up.length) return cutTo(m, up[0].by, 'mount'); // chỉ dừng hình, địch đang tung chiêu gì thì xong cảnh tung tiếp
  if (--m.clock <= 0) { const p = m.f.map((f) => f.hp / f.max); endRound(m, Math.abs(p[0] - p[1]) < 1e-9 ? -1 : p[0] > p[1] ? 0 : 1); }
}
