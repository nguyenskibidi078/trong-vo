import { KITS, RULES, TICK, canUlt, foe, hostile, kitOf } from './data.js';
import { clampArena } from './arena.js';
import { bodies, nearest } from './trum.js';

const DT = 1 / TICK, G = RULES.gravity;
const fwd = (f) => [-Math.sin(f.yaw), -Math.cos(f.yaw)];

function aimDir(f) {
  const x = f.aim.x - f.x, y = f.aim.y - f.y - 1.2, z = f.aim.z - f.z, l = Math.hypot(x, y, z);
  if (l < 0.3) { const [a, b] = fwd(f); return [a, 0, b]; }
  return [x / l, y / l, z / l];
}
// Hướng ngắm trên mặt phẳng ngang
function flatDir(f) {
  const x = f.aim.x - f.x, z = f.aim.z - f.z, l = Math.hypot(x, z);
  return l < 0.3 ? fwd(f) : [x / l, z / l];
}
// Điểm dưới đất mà tâm ngắm chỉ tới, quá tầm thì rơi ở rìa tầm
function aimGround(f, range) {
  let x = f.aim.x - f.x, z = f.aim.z - f.z; const l = Math.hypot(x, z);
  if (l > range) { x *= range / l; z *= range / l; }
  return clampArena({ x: f.x + x, z: f.z + z, y: 0 });
}
// Khoảng cách từ một điểm tới thân người
function bodyDist(d, x, y, z) { const cy = Math.min(Math.max(y, d.y + 0.3), d.y + 1.5); return Math.hypot(d.x - x, cy - y, d.z - z); }
const away = (d, x, z, v, up = 0) => { const dx = d.x - x, dz = d.z - z, l = Math.hypot(dx, dz) || 1; return [(dx / l) * v, up, (dz / l) * v]; };

// Hình nhân của Họa Sư. Đòn trượt người thật mà chạm nó thì nó vỡ
export const doll = (m, i) => m.zones.find((q) => q.kind === 'doll' && q.by === i && !q.pop);
// Địch mà bên kia nhìn thấy: lúc Họa Sư tàng hình thì là hình nhân. Đạn tự đuổi, bot, máy quay và tự ngắm đều hỏi hàm này
export const prey = (m, i) => (m.f[i].hide > 0 && doll(m, i)) || m.f[i];
// Hồn mà Hồ Ly Tinh i đang kéo ra khỏi người địch
export const soul = (m, i) => m.zones.find((q) => q.kind === 'soul' && q.by === i && !q.gone);
// Đòn chạm hồn thì người cũng đau một phần, chạm cả hai trong một đòn thì cộng lại. Chỉ chạm hồn thì không khựng, không bị đẩy, không tính đánh sau lưng
function wound(m, by, test, spec, hit) { const q = soul(m, by), d = m.f[foe(m, by)], e = q && { ...d, soul: true, x: q.x, y: q.y, z: q.z, force: null, iframes: 0, invuln: 0 }; if (!q || !test(e)) return hit; const s = typeof spec === 'function' ? spec(e) : spec, more = Math.round(s.dmg * KITS.ly.c.share); if (s.ult || !(more > 0)) return hit; q.hurt = q.t; const at = { x: q.x, y: q.y, z: q.z }; return hit ? { ...hit, dmg: hit.dmg + more, soul: at } : { dmg: more, stun: 0, key: s.key, soul: at, only: true }; }
// Đòn từ đâu tới, để biết đỡ có đúng hướng không. src: viên đạn hay vùng đang tính, không có thì là chính người đánh (đang lao tới thì tính từ chỗ vừa rời đi). far: không phải đòn tay. any: nổ ngay sát người thì hướng nào cũng đỡ được
let src = null; const AROUND = { any: true, far: true }, came = (f) => ({ x: f.x - (f.force?.vx ?? 0) * 0.1, z: f.z - (f.force?.vz ?? 0) * 0.1 });
const fromShot = (s) => (s.kind === 'dragon' ? AROUND : { x: s.x - s.vx * 0.1, z: s.z - s.vz * 0.1, far: true }), fromZone = (q, d) => (Math.hypot(q.x - d.x, q.z - d.z) < 2.5 ? AROUND : { x: q.x, z: q.z, far: true });
// Perfect block thì phần ăn theo của đòn cũng mất: hồn không bị lôi ra, Vuốt Hồ không được lướt tiếp, sắt nung rơi xuống sân chứ không kẹt trong người
export function foil(m, by, spec) { const a = m.f[by]; if (a.id === 'lac' && spec.key === 'x') for (const q of m.zones) if (q.kind === 'lo' && q.by === by) q.on = false; if (a.id !== 'ly') return; if (spec.key === 'c') { const q = soul(m, by); if (q && q.t === 0) q.gone = true; } if (spec.key === 'z' && a.pawT) { a.paw = a.pawT = 0; a.cd.z = KITS.ly.z.cd; } }
// Chiêu đang giữ được người này. Trùm thì nặng quá không nhấc nổi nên chỉ nhớ là đã bị chiêu nào bắt (hooks)
const held = (d, id) => (d.hooks ? d.hooks.includes(id) : d.force?.ride === id);
const strike = (m, by, test, spec, from = src ?? came(m.f[by])) => m.later.push(() => { if (m.big !== undefined) { const d = bodies(m, by, from).find((e) => test(e)), hit = wound(m, by, test, spec, d ? { ...(typeof spec === 'function' ? spec(d) : spec), at: d } : null); return hit && { by, spec: { ...hit, from } }; }
  const d = m.f[foe(m, by)], hit = wound(m, by, test, spec, test(d) ? (typeof spec === 'function' ? spec(d) : spec) : null); batter(m, by, test, spec); if (hit) return { by, spec: { ...hit, from } }; const q = doll(m, foe(m, by)); if (q && q.t > 6 && test({ ...d, x: q.x, y: 0, z: q.z, force: null, iframes: 0, invuln: 0 })) q.pop = true; return null; });
const shot = (m, by, s) => m.shots.push({ id: m.nextId++, by, t: 0, ...s });
const zone = (m, by, s) => m.zones.push({ id: m.nextId++, by, t: 0, ...s });
const chest = (f, d) => ({ x: f.x + d[0] * 0.6, y: f.y + 1.2 + d[1] * 0.6, z: f.z + d[2] * 0.6 });
const flight = (k) => Math.round((k.range / k.speed) * TICK);
const free = (d) => d.iframes <= 0 && d.invuln <= 0;
const surfing = (d) => (d.id === 'thuy' || d.id === 'loi') && d.act?.key === 'c'; // Cưỡi Cá Mập và Hóa Chớp xuyên qua đạn
const spinning = (d) => d.id === 'giong' && !d.ride && d.act?.key === 'c'; // Múa Giáo gạt được đạn
const ease = (u) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
// Xoay dần hướng a về hướng b, mỗi nhịp nhiều nhất chừng `top` rad
function turn(a, b, top) { const w = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]), k = Math.min(top, Math.max(-top, w)), S = Math.sin(k), C = Math.cos(k); return [a[0] * C - a[1] * S, a[0] * S + a[1] * C]; }
// Chỗ ngắm dưới đất kèm hướng từ người tung tới đó
function reach(f, range) { const p = aimGround(f, range), dx = p.x - f.x, dz = p.z - f.z, l = Math.hypot(dx, dz), [sx, sz] = l > 0.5 ? [dx / l, dz / l] : fwd(f); return { ...p, sx, sz, l }; }
// Hướng phím di chuyển theo camera, dài tối đa 1
export function steer(input) { const s = -Math.sin(input.yaw), c = -Math.cos(input.yaw), x = s * input.fwd - c * input.side, z = c * input.fwd + s * input.side, l = Math.max(1, Math.hypot(x, z)); return [x / l, z / l]; }
const again = (f, input, key) => input[key] && !f.prev[key]; // vừa bấm lại phím của chính chiêu đang dở
function tug(d, x, z, v) { const dx = x - d.x, dz = z - d.z, l = Math.hypot(dx, dz); if (!free(d) || l < 0.15) return; const p = Math.min(l, v * DT); d.x += (dx / l) * p; d.z += (dz / l) * p; clampArena(d); }

// Con ngựa sắt đang ở ngoài sân và gọi về được
export const PARRY = ['blade', 'moon', 'cock', 'spear', 'tiger', 'dart', 'arrow', 'lure', 'sat']; // đạn mà múa giáo gạt được
const EAT = PARRY, SMASH = ['steed', 'pyre', 'wave', 'void', 'dragon', 'rong']; // EAT: đạn mà Miệng Vực nuốt được. SMASH: thứ quá nặng, vách núi chỉ vỡ chứ không cản nổi
export const out = (m, i) => m.shots.find((s) => s.kind === 'steed' && s.by === i && !s.back);
// Cửa lỗ sâu còn mở ở chỗ cũ, ấn C lần nữa là về đó
export const hole = (m, i) => m.zones.find((q) => q.kind === 'hole' && q.by === i);
export function startSkill(m, i, key) {
  const f = m.f[i], k = kitOf(f)[key];
  if (key === 'f') { if (!canUlt(f)) return; if (!f.ride) { f.rage = RULES.rageMax / 2; f.stats.ults++; } } // trúng thì mất nốt nửa còn lại
  else {
    const h = key === 'x' && out(m, i); if (h) { if (h.t > 14 || h.stay) h.call = true; return; } // ngựa sắt đang ở ngoài sân: ấn lần nữa là gọi nó về, không phải ra chiêu mới
    const g = key === 'c' && f.id === 'ho' && hole(m, i); if (g) { if (g.t > 12) { f.act = { key, t: 0, n: 0, back: true }; m.events.push({ t: 'cast', by: i, key, x: f.x, y: f.y, z: f.z }); } return; }
    if (f.cd[key] > 0) return; f.cd[key] = k.cd;
  }
  f.stats.casts[key]++; if (f.hide) f.hide = 0; // ra chiêu là lộ mặt
  f.act = { key, t: 0, n: 0 };
  if (k.armor) f.act.armor = true; // gồng chiêu này thì Z và đánh thường của địch không ngắt được
  m.events.push({ t: 'cast', by: i, key, up: f.ride > 0, x: f.x, y: f.y, z: f.z }); // up: đang cưỡi ngựa cháy
}

const fire = (m, i, more) => m.events.push({ t: 'fire', by: i, key: m.f[i].act.key, up: m.f[i].ride > 0, x: m.f[i].x, y: m.f[i].y, z: m.f[i].z, ...more });

// Phần gồng chung của chiêu F: hướng khoá lại 0,2 giây trước khi tung
function ultWind(f, a, wind = RULES.ult.wind) {
  const { lock } = RULES.ult;
  if (a.t <= wind - lock || !a.dir) { a.dir = aimDir(f); a.flat = flatDir(f); }
  return a.t >= wind;
}

// Lên ngựa thì máu dâng và chiêu nào cũng sẵn; xuống ngựa thì máu tối đa về như cũ
export function mountUp(f) { const K = KITS[f.id].ride; f.ride = K.life; f.rage = 0; f.max += K.hp; f.hp += K.hp; for (const k in f.cd) f.cd[k] = 0; }
export function dismount(f) { f.ride = 0; f.max = KITS[f.id].hp; f.hp = Math.min(f.hp, f.max); }

// Nhảy vồng tới chỗ ngắm rồi giáng xuống
const pounce = (kind) => (m, i, a, f, k) => {
  if (a.t === 1) { const p = aimGround(f, k.dist), T = k.time * DT; a.v = [(p.x - f.x) / T, -f.y / T, (p.z - f.z) / T]; a.to = p; fire(m, i); }
  if (a.t <= k.time) { f.force = { vx: a.v[0], vy: a.v[1] + ((k.high * Math.PI) / (k.time * DT)) * Math.cos((Math.PI * (a.t - 0.5)) / k.time), vz: a.v[2], t: 2 }; return false; }
  f.force = null; f.y = 0; f.vx = f.vy = f.vz = 0;
  strike(m, i, (d) => Math.hypot(d.x - f.x, d.z - f.z) < k.r + RULES.body * 0.5 && d.y < 2, (d) => ({ dmg: k.dmg, stun: k.stun, push: away(d, f.x, f.z, 2, 5), key: 'c' }));
  m.events.push({ t: 'land', by: i, kind, x: f.x, y: 0, z: f.z, r: k.r }); return true;
};

// Mỗi hàm trả về true khi chiêu tung xong
const ACTS = {
  thuy: {
    z(m, i, a, f, k) {
      if (a.t >= k.wind && (a.t - k.wind) % k.gap === 0) {
        const d = aimDir(f); shot(m, i, { kind: 'blade', ...chest(f, d), vx: d[0] * k.speed, vy: d[1] * k.speed, vz: d[2] * k.speed, r: k.r, life: flight(k), dmg: k.dmg, stun: k.stun, n: a.n });
        fire(m, i, { n: a.n }); a.n++;
      }
      return a.n >= k.n;
    },
    x(m, i, a, f, k, input) {
      a.spot = aimGround(f, k.range); a.r = k.r + (k.rMax - k.r) * Math.min(1, a.t / k.hold);
      if (input.x && a.t < k.hold) return false;
      zone(m, i, { kind: 'whirl', ...a.spot, r: a.r, delay: k.delay, life: k.life }); fire(m, i); return true;
    },
    c(m, i, a, f, k) {
      if (a.t === 1) { a.flat = flatDir(f); const v = k.dist / (k.time * DT); f.force = { vx: a.flat[0] * v, vy: 0, vz: a.flat[1] * v, t: k.time }; fire(m, i); }
      const { flat } = a;
      if (!a.hit) strike(m, i, (d) => { if (a.hit || bodyDist(d, f.x, f.y + 0.9, f.z) > 1.6) return false; a.hit = d.iframes <= 0; return a.hit; }, { dmg: k.dmg, stun: k.stun, push: [flat[0] * 3, 3, flat[1] * 3], key: 'c' });
      return a.t >= k.time;
    },
    v(m, i, a, f, k) {
      if (a.t < k.wind) return false;
      const p = aimGround(f, k.range), dx = p.x - f.x, dz = p.z - f.z, l = Math.hypot(dx, dz), n = l > 0.1 ? [-dz / l, dx / l] : [1, 0], w = n[0] * p.x + n[1] * p.z > 0 ? -1 : 1; // nhảy ngang tầm nhìn của người tung, luôn đổ về phía giữa sân
      zone(m, i, { kind: 'whale', ...p, sx: n[0] * w, sz: n[1] * w, r: k.r, delay: k.delay, life: k.delay + k.air + 54 }); fire(m, i); return true;
    },
    f(m, i, a, f, k) {
      if (!ultWind(f, a)) return false;
      shot(m, i, { kind: 'wave', x: f.x, y: 0, z: f.z, vx: a.flat[0] * k.speed, vy: 0, vz: a.flat[1] * k.speed, r: k.half, life: flight(k) }); fire(m, i); return true;
    },
  },
  hoa: {
    z(m, i, a, f, k) { // hai con hổ tách sang hai bên rồi tự vòng lại đuổi địch, xem tiger trong runShots
      if (a.t < k.wind) return false;
      const d = flatDir(f); for (const n of [0, 1]) { const w = (n ? 1 : -1) * k.side, S = Math.sin(w), C = Math.cos(w), x = d[0] * C - d[1] * S, z = d[0] * S + d[1] * C; shot(m, i, { kind: 'tiger', n, x: f.x + x, y: 0.9, z: f.z + z, vx: x * k.speed, vy: 0, vz: z * k.speed, r: k.r, life: k.life, c: 0, dmg: k.dmg, stun: k.stun, push: k.push }); }
      fire(m, i); return true;
    },
    x(m, i, a, f, k) { // hình nhân chạy về phía ngắm, người thật tan vào mực
      if (a.t < k.wind) return false;
      const p = reach(f, k.range), old = doll(m, i); if (old) old.pop = true;
      zone(m, i, { kind: 'doll', x: f.x, y: 0, z: f.z, vx: p.sx * k.speed, vy: 0, vz: p.sz * k.speed, yaw: Math.atan2(-p.sx, -p.sz), run: Math.max(6, Math.round((p.l / k.speed) * TICK)), r: k.r, delay: 0, life: k.life });
      f.hide = k.hide; fire(m, i); return true;
    },
    c(m, i, a, f, k, input) { // bay theo phím di chuyển, bấm lần nữa hoặc hết hơi thì bổ xuống chỗ ngắm
      if (a.t === 1) { a.v = [f.vx, f.vz]; fire(m, i); }
      if (!a.to) {
        let [x, z] = steer(input); if (!x && !z && Math.hypot(f.aim.x - f.x, f.aim.z - f.z) > 4) [x, z] = flatDir(f).map((v) => v * 0.6); // không giữ phím thì lượn chậm về phía ngắm
        a.v = [a.v[0] + (x * k.speed - a.v[0]) * 0.14, a.v[1] + (z * k.speed - a.v[1]) * 0.14]; f.force = { vx: a.v[0], vy: Math.max(-9, Math.min(11, (k.high - f.y) * 7)), vz: a.v[1], t: 2 };
        if (a.t < k.time && !(a.t > 12 && again(f, input, 'c'))) return false;
        a.to = aimGround(f, k.range); a.at = a.t; const T = k.dive * DT; a.v = [(a.to.x - f.x) / T, -f.y / T, (a.to.z - f.z) / T]; m.events.push({ t: 'dive', by: i, x: f.x, y: f.y, z: f.z });
      }
      if (a.t - a.at < k.dive) { f.force = { vx: a.v[0], vy: a.v[1], vz: a.v[2], t: 2 }; return false; }
      f.force = null; f.y = 0; f.vx = f.vy = f.vz = 0;
      strike(m, i, (d) => Math.hypot(d.x - f.x, d.z - f.z) < k.r + RULES.body * 0.5 && d.y < 2.2, (d) => ({ dmg: k.dmg, stun: k.stun, push: away(d, f.x, f.z, 3, 4), key: 'c' }));
      m.events.push({ t: 'land', by: i, kind: 'crane', x: f.x, y: 0, z: f.z, r: k.r }); return true;
    },
    v(m, i, a, f, k, input) { // giữ bút dẫn đầu rồng, bấm lần nữa để điểm mắt; bị ngắt thì rồng bay thẳng rồi tự nổ
      if (a.t < k.wind) return false;
      if (a.t === k.wind) { const d = aimDir(f), o = chest(f, d); a.ride = m.nextId; shot(m, i, { kind: 'dragon', ...o, vx: d[0] * k.speed, vy: d[1] * k.speed, vz: d[2] * k.speed, r: k.r, life: k.life, p: [f.x, f.y + 1.1, f.z, o.x, o.y, o.z], eye: 0 }); fire(m, i); return false; }
      const s = m.shots.find((q) => q.id === a.ride); if (!s || s.eye) return true;
      if (a.t > k.wind + 12 && again(f, input, 'v')) { s.eye = 1; m.events.push({ t: 'eye', by: i, x: s.x, y: s.y, z: s.z }); return true; } return false;
    },
    f(m, i, a, f, k) { // nét chém đi qua hai chỗ ngắm: chỗ lúc bấm và chỗ lúc khoá hướng
      const p = aimGround(f, k.range); if (a.t === 1) a.a = p; if (!a.b || a.t <= RULES.ult.wind - RULES.ult.lock) a.b = p; if (!ultWind(f, a)) return false;
      zone(m, i, { kind: 'stroke', ...across(f, a.a, a.b), y: 0, r: k.half, l: k.long, delay: k.delay, life: k.delay + 45 }); fire(m, i); return true;
    },
  },
  ho: {
    z(m, i, a, f, k) { // ba vầng trăng quay quanh người, vòng nở ra rồi thu về, xem moon trong runShots
      if (a.t < k.wind) return false;
      const far = Math.hypot(f.aim.x - f.x, f.aim.z - f.z), [x, z] = flatDir(f); let th = Math.atan2(z, x); for (let t = 1; t < k.life / 2 && wide(k, t) < far; t++) th -= Math.min(k.spin, k.speed / wide(k, t)) * DT; // lùi góc lúc đầu lại, để vầng thứ nhất nở ra tới đúng chỗ ngắm
      for (let n = 0; n < k.n; n++) { const w = th + (n * Math.PI * 2) / k.n; shot(m, i, { kind: 'moon', n, th: w, x: f.x + Math.cos(w) * k.near, y: f.y + 1, z: f.z + Math.sin(w) * k.near, vx: 0, vy: 0, vz: 0, r: k.r, life: k.life }); } fire(m, i); return true;
    },
    x(m, i, a, f, k, input) { // há miệng hút cả người lẫn đạn, ai tới sát thì nuốt vào rồi nhổ ra chỗ ngắm
      if (a.ride) return !m.zones.some((q) => q.id === a.ride);
      a.flat = a.flat ? turn(a.flat, flatDir(f), k.turn * DT) : flatDir(f); if (a.t < k.wind) return false; if ((a.t - k.wind) % 16 === 0) m.events.push({ t: 'slice', by: i, kind: 'maw', x: f.x, y: f.y, z: f.z });
      m.later.push(() => {
        const d = m.big === undefined ? m.f[foe(m, i)] : nearest(m, f.x, f.y, f.z), [x, z] = a.flat; if (f.act !== a) return null;
        const seen = (e, tall) => { const dx = e.x - f.x, dz = e.z - f.z, l = Math.hypot(dx, dz); return l < k.range && Math.abs(e.y - f.y) < tall && (l < 1.4 || (dx * x + dz * z) / l >= k.cos); };
        m.shots = m.shots.filter((s) => { if (!hostile(m, s.by, i) || !EAT.includes(s.kind) || !seen({ x: s.x, y: s.y - 1, z: s.z }, 3)) return true; const l = Math.hypot(s.x - f.x, s.z - f.z); if (l < 2.6) { m.events.push({ t: 'eat', by: i, x: s.x, y: s.y, z: s.z }); return false; } return true; });
        if (!free(d) || d.force?.ride || !seen(d, 3)) return null;
        tug(d, f.x, f.z, k.pull); if (Math.hypot(d.x - f.x, d.z - f.z) > k.mouth || Math.abs(d.y - f.y) > 2) return null;
        m.events.push({ t: 'land', by: i, kind: 'gulp', x: d.x, y: d.y, z: d.z, r: k.mouth }); a.ride = m.nextId; zone(m, i, { kind: 'maw', x: f.x, y: f.y, z: f.z, sx: x, sz: z, r: k.mouth, delay: 0, life: k.keep });
        return { by: i, spec: { at: d, dmg: k.bite, stun: k.keep, key: 'x', force: { ride: a.ride, kind: 'maw', t: k.keep, n: k.keep, x: f.x, z: f.z, ox: d.x - f.x, oy: d.y, oz: d.z - f.z, sx: x, sz: z } } };
      });
      return a.t >= k.hold || (a.t >= k.min && !input.x);
    },
    c(m, i, a, f, k) { // xuyên không tới chỗ ngắm, để lại một cửa ở chỗ cũ. Ấn lần nữa thì về, cả hai cửa cùng sập
      const go = (x, y, z) => { const from = { x: f.x, y: f.y, z: f.z }; f.x = x; f.y = Math.max(0, y); f.z = z; f.vy = 0; clampArena(f); m.events.push({ t: 'blink', by: i, from, x: f.x, y: f.y, z: f.z }); return from; };
      if (a.back) {
        if (a.t < 5) return false; const q = hole(m, i); if (!q) return true; const at = go(q.x, 0, q.z); q.life = q.t;
        const by = (d) => [at, f].find((p) => Math.hypot(d.x - p.x, d.z - p.z) < k.r + RULES.body * 0.5 && d.y < 3); strike(m, i, by, (d) => { const p = by(d); return { dmg: k.dmg, stun: k.stun, push: [(p.x - d.x) * 1.5, 4, (p.z - d.z) * 1.5], key: 'c' }; }, AROUND);
        for (const p of [at, f]) m.events.push({ t: 'land', by: i, kind: 'crush', x: p.x, y: 0, z: p.z, r: k.r }); fire(m, i, { n: 1 }); return true;
      }
      if (a.t < k.wind) return false;
      const d = aimDir(f), e = prey(m, foe(m, i)), on = Math.hypot(f.aim.x - e.x, f.aim.z - e.z) < 1.2 && Math.abs(f.aim.y - e.y - 0.9) < 1.5; // ngắm vào người địch thì hiện ra sau lưng họ
      const l = Math.min(k.dist, Math.hypot(f.aim.x - f.x, f.aim.y - f.y, f.aim.z - f.z) + (on ? 2 : 0)), from = go(f.x + d[0] * l, f.y + d[1] * l, f.z + d[2] * l);
      zone(m, i, { kind: 'hole', x: from.x, y: 0, z: from.z, r: k.r, delay: 0, life: k.life }); fire(m, i, { n: 0 }); return true;
    },
    v(m, i, a, f, k) { if (a.t < k.wind) return false; zone(m, i, { kind: 'eclipse', x: f.x, y: 0, z: f.z, r: k.r, delay: 0, life: k.life }); fire(m, i); return true; },
    f(m, i, a, f, k) {
      if (!ultWind(f, a)) return false;
      const [x, z] = a.flat; shot(m, i, { kind: 'void', x: f.x + x * 2, y: 1.4, z: f.z + z * 2, vx: x * k.speed, vy: 0, vz: z * k.speed, r: k.from, life: k.life }); fire(m, i); return true;
    },
  },
  giong: {
    z(m, i, a, f, k) { // một nhát đâm thật dài: đứng xa vừa tầm mũi giáo thì đau hơn hẳn, áp sát thì chỉ ăn cán
      if (a.t < k.wind) return false;
      const [x, z] = fwd(f), tip = (d) => (d.x - f.x) * x + (d.z - f.z) * z > k.range - k.tip;
      strike(m, i, (d) => lane(f, d, k.range, k.wide), (d) => { if (!tip(d)) return { dmg: k.dmg, stun: k.stun, push: [x * 6, 0, z * 6], key: 'z' }; if (free(d) && !d.guard) m.events.push({ t: 'tip', by: i, x: d.x, y: d.y + 1.1, z: d.z }); return { dmg: k.end, stun: k.long, push: [x * 9, 4, z * 9], key: 'z' }; });
      f.vx += x * k.lunge; f.vz += z * k.lunge; fire(m, i); return true;
    },
    x(m, i, a, f, k) { // ngựa sắt từ sau lưng phi vượt tới chỗ ngắm rồi đứng lại đó, xem steed trong runShots
      if (a.t < k.wind) return false;
      const p = reach(f, k.range); shot(m, i, { kind: 'steed', x: f.x - p.sx * 2.5, y: 1, z: f.z - p.sz * 2.5, vx: p.sx * k.speed, vy: 0, vz: p.sz * k.speed, r: k.r, life: Math.round(((Math.max(p.l, 3) + 2.5) / k.speed) * TICK) }); fire(m, i); return true;
    },
    c(m, i, a, f, k) { // múa giáo thành bánh xe: vừa lướt tới vừa gạt đạn, vòng cuối quét văng
      if (a.t === 1) { a.flat = flatDir(f); fire(m, i); }
      a.flat = turn(a.flat, flatDir(f), k.turn * DT); const [x, z] = a.flat, last = a.t >= k.time; f.force = { vx: x * k.speed, vy: f.y > 0 ? -9 : 0, vz: z * k.speed, t: 2 };
      if (last || a.t % k.every === 0) strike(m, i, (d) => Math.hypot(d.x - f.x, d.z - f.z) < k.r + RULES.body && Math.abs(d.y - f.y) < 2.2, (d) => (last ? { dmg: k.end, stun: k.stun, push: away(d, f.x, f.z, 10, 5), key: 'c' } : { dmg: k.dmg, stun: 0, key: 'c' }));
      if (last) { f.force = null; m.events.push({ t: 'land', by: i, kind: 'wheel', x: f.x, y: f.y, z: f.z, r: k.r }); } return last;
    },
    v(m, i, a, f, k) { // phóng giáo; trúng thì ghim, xem stake trong runZones
      if (a.t < k.wind) return false;
      const d = aimDir(f); shot(m, i, { kind: 'spear', ...chest(f, d), vx: d[0] * k.speed, vy: d[1] * k.speed, vz: d[2] * k.speed, r: k.r, life: flight(k) }); fire(m, i); return true;
    },
    f(m, i, a) { if (a.t < RULES.ult.wind) return false; fire(m, i); m.later.push(() => ({ by: i, spec: { mount: true } })); return true; },
    ride: {
      z(m, i, a, f, k) { // vung bó tre quét nửa vòng trước mặt, ngựa vẫn chạy
        if (a.t < k.wind || (a.t - k.wind) % k.gap) return false;
        const last = a.n === k.n - 1, [x, z] = fwd(f);
        strike(m, i, (d) => arc(f, d, k.range, k.cos), (d) => ({ dmg: last ? k.end : k.dmg, stun: k.stun, push: last ? away(d, f.x, f.z, 9, 4) : [x * 5, 0, z * 5], key: 'z' }));
        fire(m, i, { n: a.n }); return ++a.n >= k.n;
      },
      x(m, i, a, f, k) {
        if (a.t === k.wind) { const [sx, sz] = flatDir(f); zone(m, i, { kind: 'blaze', x: f.x, y: f.y, z: f.z, sx, sz, r: k.range, delay: 0, life: k.life }); fire(m, i); }
        return a.t >= k.wind + k.life;
      },
      c: pounce('stomp'),
      v(m, i, a, f, k) { // giữ cả bụi tre trên tay cho tới lúc quật xong, bị đánh choáng trước khi quét trúng thì tuột
        if (a.t === k.wind) { const p = reach(f, k.range); a.ride = m.nextId; zone(m, i, { kind: 'bamboo', ...p, l: Math.min(4, Math.max(0, p.l - 2)), r: k.r, delay: k.delay, life: k.delay + k.air + 30 }); fire(m, i); }
        return a.t > k.wind + k.delay && !held(m.f[foe(m, i)], a.ride);
      },
      f(m, i, a, f, k) { // nhảy ngược khỏi yên, thả con ngựa cháy lao đi một mình
        if (!ultWind(f, a, k.wind)) return false;
        const [x, z] = a.flat; shot(m, i, { kind: 'pyre', key: 'f', ult: true, x: f.x + x, y: 1, z: f.z + z, vx: x * k.speed, vy: 0, vz: z * k.speed, r: k.r, life: flight(k), dmg: k.dmg });
        fire(m, i); dismount(f); f.vx = -x * 7; f.vz = -z * 7; f.vy = 6; f.ground = false; f.jumps = 1; return true;
      },
    },
  },
  son: {
    z(m, i, a, f, k) { // gà bay thẳng, bật vách bật vành trống, xem cock trong runShots
      if (a.t < k.wind) return false;
      const d = aimDir(f); shot(m, i, { kind: 'cock', ...chest(f, d), vx: d[0] * k.speed, vy: d[1] * k.speed, vz: d[2] * k.speed, r: k.r, life: flight(k), dmg: k.dmg, stun: k.stun, push: k.push, n: 0, skip: 0 }); fire(m, i); return true;
    },
    x(m, i, a, f, k) { // dựng một vách núi chắn ngang hướng ngắm, xem wall trong runZones và bump
      if (a.t < k.wind) return false;
      const p = reach(f, k.range), mine = m.zones.filter((q) => risen(q) && q.by === i); if (mine.length >= k.max) crumble(m, mine[0]);
      zone(m, i, { kind: 'wall', x: p.x, y: 0, z: p.z, sx: p.sx, sz: p.sz, r: k.half, delay: k.delay, life: k.life, hp: k.hp }); fire(m, i); return true;
    },
    c(m, i, a, f, k) { // phi nước đại, húc trúng thì ủi địch đi theo; đập được vào vách hay vành trống thì đau hẳn
      const d = m.f[foe(m, i)]; if (a.t === 1) { a.flat = flatDir(f); a.end = k.time; fire(m, i); }
      a.flat = turn(a.flat, flatDir(f), (a.hit ? 0.4 : 1) * k.turn * DT); const [x, z] = a.flat; f.force = { vx: x * k.speed, vy: f.y > 0 ? -9 : 0, vz: z * k.speed, t: 2 };
      if (!a.hit) strike(m, i, (e) => !a.hit && free(e) && bodyDist(e, f.x, f.y + 0.9, f.z) < 1.7, (e) => { if (e.of) { a.hit = true; a.end = a.t; f.force = null; f.vx = -x * 6; f.vz = -z * 6; m.events.push({ t: 'land', by: i, kind: 'ram', x: e.x, y: e.y, z: e.z, r: 3 }); return { dmg: k.dmg + k.slam, stun: k.long, key: 'c' }; } a.hit = a.hold = true; a.end = Math.max(a.end, a.t + k.more); return { dmg: k.dmg, stun: k.stun, key: 'c', force: { vx: x * k.speed, vy: 0, vz: z * k.speed, t: 3, shove: true } }; });
      if (a.hold && (!d.force?.shove || !free(d))) a.hold = false;
      if (a.hold) {
        const hard = m.zones.find((q) => risen(q) && q.by === i && within(q, d.x, d.z, RULES.body + 0.35)), rim = Math.hypot(d.x, d.z) > RULES.radius - RULES.body - 0.3 && d.x * x + d.z * z > 0;
        if (hard || rim) { if (hard) crumble(m, hard); d.force = null; f.force = null; f.vx = f.vz = 0; strike(m, i, () => true, { dmg: k.slam, stun: k.long, push: [-x * 3, 4, -z * 3], key: 'c' }); m.events.push({ t: 'land', by: i, kind: 'ram', x: d.x, y: d.y, z: d.z, r: 3 }); return true; }
        d.stun = Math.max(d.stun, 4); d.force = { vx: x * k.speed + (f.x + x * 1.7 - d.x) * 9, vy: -Math.min(9, d.y / DT), vz: z * k.speed + (f.z + z * 1.7 - d.z) * 9, t: 3, shove: true }; // giữ địch ngay trước mũi ngựa
      }
      if (a.t < a.end) return false; if (a.hold) { d.force = null; d.vx = x * 9; d.vz = z * 9; } return true;
    },
    v(m, i, a, f, k) { if (a.t < k.wind) return false; zone(m, i, { kind: 'elephant', ...reach(f, k.range), r: 2.6, delay: k.delay, life: k.delay + k.every * (k.n - 1) + 40 }); fire(m, i); return true; },
    f(m, i, a, f, k) { // vòng núi mọc quanh chỗ ngắm rồi khép dần lại, chỗ ngắm khoá cùng lúc với hướng
      if (!a.spot || a.t <= RULES.ult.wind - RULES.ult.lock) a.spot = aimGround(f, k.range);
      if (!ultWind(f, a)) return false;
      zone(m, i, { kind: 'cage', ...a.spot, r: k.r, delay: k.delay, life: k.delay + 45 }); fire(m, i); return true;
    },
  },
  loi: {
    z(m, i, a, f, k) { // bổ lưỡi tầm sét xuống sân, tia sét bò đi tìm địch, xem bolt trong runShots
      if (a.t < k.wind) return false;
      const [x, z] = flatDir(f); shot(m, i, { kind: 'bolt', x: f.x + x * 1.6, y: 0.4, z: f.z + z * 1.6, vx: x * k.speed, vy: 0, vz: z * k.speed, dx: x, dz: z, r: k.r, life: flight(k) }); shock(m, i, f.x + x * 1.6, f.z + z * 1.6); fire(m, i); return true;
    },
    x(m, i, a, f, k) { // cột cũ thu về, cắm cột mới xuống chỗ ngắm
      if (a.t < k.wind) return false;
      for (const q of m.zones) if (q.kind === 'rod' && q.by === i) q.life = Math.min(q.life, q.t + 1);
      zone(m, i, { kind: 'rod', ...aimGround(f, k.range), r: k.r, delay: k.delay, life: k.delay + k.life, hot: -99 }); fire(m, i); return true;
    },
    c(m, i, a, f, k) { // xuyên qua địch; chạm cột đồng của mình thì bật khỏi cột về phía địch, đánh thêm lượt nữa
      if (a.t < k.wind) return false; if (!a.flat) { a.flat = flatDir(f); a.end = k.wind + Math.round((k.dist / k.speed) * TICK); fire(m, i, { n: 0 }); }
      const [x, z] = a.flat, q = rod(m, i); f.force = { vx: x * k.speed, vy: 0, vz: z * k.speed, t: 2 };
      if (!a.hit) strike(m, i, (d) => { if (a.hit || bodyDist(d, f.x, f.y + 0.9, f.z) > 1.7) return false; a.hit = d.iframes <= 0; return a.hit; }, () => { shock(m, i, f.x, f.z); return { dmg: k.dmg, stun: k.stun, push: [x * 2, 3, z * 2], key: 'c' }; });
      if (!a.leg && q && Math.hypot(q.x - f.x, q.z - f.z) < k.touch) { const e = prey(m, foe(m, i)), dx = e.x - q.x, dz = e.z - q.z, l = Math.hypot(dx, dz) || 1; a.leg = 1; a.hit = false; f.x = q.x; f.z = q.z; a.flat = [dx / l, dz / l]; a.end = a.t + Math.round((Math.min(k.dist, l + 3) / k.speed) * TICK); shock(m, i, q.x, q.z); fire(m, i, { n: 1 }); }
      if (a.t < a.end) return false; f.force = null; f.vx = a.flat[0] * 6; f.vz = a.flat[1] * 6; return true;
    },
    v(m, i, a, f, k) { if (a.t < k.wind) return false; zone(m, i, { kind: 'cloud', ...aimGround(f, k.range), r: k.r, delay: k.delay, life: k.delay + 40 }); fire(m, i); return true; },
    f(m, i, a, f, k) { // bay vút lên mây không ai chạm tới, ném lưỡi tầm sét khổng lồ xuống rồi theo nó đáp đất
      if (!a.spot || a.t <= RULES.ult.wind - RULES.ult.lock) a.spot = aimGround(f, k.range); if (!ultWind(f, a)) return false;
      if (!a.ride) { a.ride = m.nextId; a.from = [f.x, f.z]; zone(m, i, { kind: 'heaven', ...a.spot, r: k.r, delay: k.delay, life: k.delay + 45 }); fire(m, i); }
      const u = (a.t - RULES.ult.wind + 1) / k.delay, q = m.zones.find((w) => w.id === a.ride); if (!q || u > 1) { f.force = null; f.y = 0; f.vx = f.vy = f.vz = 0; return true; }
      const s = ease(u), y = k.high * (u < 0.82 ? ease(u / 0.4) : 1 - ((u - 0.82) / 0.18) ** 2), [sx, sz] = a.flat; f.force = { vx: (a.from[0] + (q.x - sx * 2 - a.from[0]) * s - f.x) / DT, vy: (y - f.y) / DT, vz: (a.from[1] + (q.z - sz * 2 - a.from[1]) * s - f.z) / DT, t: 2 }; f.iframes = 2; return false;
    },
  },
  cao: {
    z(m, i, a, f, k, input) { // giữ phím là nhả tên, càng lâu càng dồn; dừng tay thì khựng một nhịp rồi phát chót
      if (a.t < k.wind) return false; if (a.n === undefined) { a.n = 0; a.next = a.t; }
      if (a.end) { if (a.t < a.end) return false; const u = Math.min(1, (a.n - 1) / (k.n - 1)), d = aimDir(f); loose(m, i, f, d, k.speed, k.range, { key: 'z', r: k.r + 0.1, u: 0.4 + 0.6 * u, dmg: Math.round(k.last[0] + (k.last[1] - k.last[0]) * u), stun: Math.round(k.stun * (0.4 + 0.6 * u)), push: k.push * (0.3 + 0.7 * u), up: 3 * u }); f.vx -= d[0] * 6 * u; f.vz -= d[2] * 6 * u; fire(m, i, { n: u > 0.6 ? 1 : 0 }); return true; }
      if (a.n && (!input.z || a.n >= k.n)) { a.end = a.t + k.rest; return false; } if (a.t < a.next) return false;
      const d = aimDir(f), w = Math.sin(a.n * 2.4) * k.sway, S = Math.sin(w), C = Math.cos(w); loose(m, i, f, [d[0] * C - d[2] * S, d[1], d[0] * S + d[2] * C], k.speed, k.range, { key: 'z', r: k.r, u: 0, dmg: k.dmg, stun: 0 });
      m.events.push({ t: 'bolt', by: i, n: a.n, x: f.x, y: f.y, z: f.z }); a.next = a.t + Math.round(k.gap[0] + (k.gap[1] - k.gap[0]) * Math.min(1, a.n / k.quick)); a.n++; return false;
    },
    x(m, i, a, f, k) { // dựng một tháp nỏ, tháp cũ thì xếp lại
      if (a.t < k.wind) return false; for (const q of m.zones) if (q.kind === 'tower' && q.by === i && !q.gone) q.gone = 'fold'; const p = aimGround(f, k.range), [sx, sz] = flatDir(f);
      zone(m, i, { kind: 'tower', ...p, ox: f.x, oz: f.z, sx, sz, hp: k.hp, r: k.body, delay: k.delay, life: k.delay + k.life }); fire(m, i); return true;
    },
    c(m, i, a, f, k) { // bắn một phát ngay trước mũi rồi đạp nỏ bật ngược ra sau, bật ngang được theo phím đang giữ
      if (a.t < k.wind) return false; const T = k.time * DT;
      if (a.t === k.wind) { a.flat = flatDir(f); a.y = f.y; loose(m, i, f, aimDir(f), k.speed, k.range, { key: 'c', r: k.r, u: 0.5, dmg: k.dmg, stun: k.stun, push: k.push, full: true }); fire(m, i); }
      const u = (a.t - k.wind + 1) / k.time; if (u > 1) { f.force = null; f.vx *= 0.35; f.vz *= 0.35; return true; }
      f.force = { vx: (-a.flat[0] * k.dist) / T, vy: (k.high * Math.PI * Math.cos(Math.PI * u)) / T - (f.y > 0 ? a.y / T : 0), vz: (-a.flat[1] * k.dist) / T, t: 2 }; f.iframes = Math.max(f.iframes, u < 0.55 ? 2 : 0); return false;
    },
    v(m, i, a, f, k) { if (a.t < k.wind) return false; zone(m, i, { kind: 'rain', ...aimGround(f, k.range), r: k.r, delay: k.delay, life: k.delay + k.every * k.n + 30 }); fire(m, i); return true; },
    f(m, i, a, f, k) { // thành ốc dựng quanh chân, một phát xòe ra thành vạn mũi tên phủ cả một góc sân
      if (!ultWind(f, a)) return false; const [sx, sz] = a.flat;
      zone(m, i, { kind: 'volley', x: f.x, y: 0, z: f.z, sx, sz, r: k.range, delay: k.delay, life: k.delay + 45 }); fire(m, i); return true;
    },
  },
  ly: {
    z(m, i, a, f, k) { // lướt xuyên qua địch mà cào; trúng thì được lướt tiếp ngay, lần thứ ba xong mới hồi
      if (a.t < k.wind) return false; if (a.t === k.wind) { a.n = f.pawT > 0 ? f.paw : 0; f.pawT = f.paw = 0; a.flat = flatDir(f); fire(m, i, { n: a.n, sx: a.flat[0], sz: a.flat[1] }); }
      if (a.t - k.wind >= k.time) { f.force = null; f.vx *= 0.4; f.vz *= 0.4; return true; }
      const v = k.dist / (k.time * DT), n = a.n; f.force = { vx: a.flat[0] * v, vy: 0, vz: a.flat[1] * v, t: 2 }; f.iframes = Math.max(f.iframes, 2);
      claw(m, i, a, f, k.r, () => { if (n < 2) { f.paw = n + 1; f.pawT = k.again; f.cd.z = 0; } return { dmg: k.dmg[n], stun: k.stun, push: [a.flat[0] * 1.5, n === 2 ? k.up * 2 : k.up, a.flat[1] * 1.5], key: 'z' }; }); return false;
    },
    x(m, i, a, f, k) { if (a.t < k.wind) return false; const d = aimDir(f); shot(m, i, { kind: 'lure', ...chest(f, d), vx: d[0] * k.speed, vy: d[1] * k.speed, vz: d[2] * k.speed, r: k.r, life: flight(k), dmg: k.dmg, stun: k.charm, charm: true, key: 'x' }); fire(m, i); return true; },
    c(m, i, a, f, k) { // lướt xuyên qua địch, trúng thì lôi hồn họ ra đứng chơ vơ phía sau lưng
      if (a.t < k.wind) return false; if (a.t === k.wind) { a.flat = flatDir(f); fire(m, i, { sx: a.flat[0], sz: a.flat[1] }); }
      const over = a.gone && Math.hypot(f.x - a.gone.x, f.z - a.gone.z) >= k.out + k.past && (f.x - a.gone.x) * a.flat[0] + (f.z - a.gone.z) * a.flat[1] > 0; // giật được hồn thì lướt quá chỗ hồn đứng một chút, để hồn nằm giữa mình và người
      if (over || a.t - k.wind >= (a.gone ? k.time * 2 : k.time)) { f.force = null; f.vx *= 0.3; f.vz *= 0.3; return true; }
      const [x, z] = a.flat, v = k.dist / (k.time * DT); f.force = { vx: x * v, vy: 0, vz: z * v, t: 2 }; f.iframes = Math.max(f.iframes, 2);
      if (!a.cut) strike(m, i, (d) => !d.soul && !d.tower && !a.cut && free(d) && Math.abs(d.y - f.y) < 2 && Math.hypot(d.x - f.x, d.z - f.z) < k.r + RULES.body * 0.5, (d) => {
        a.cut = true; a.gone = { x: d.x, z: d.z }; const old = soul(m, i); if (old) old.gone = true; const w = d.of ? k.out + 2.6 : k.out, p = clampArena({ x: d.x + x * w, y: 0, z: d.z + z * w }); // trùm to nên hồn phải văng xa hơn mới ra khỏi thân
        zone(m, i, { kind: 'soul', ...p, fx: d.x, fy: d.y, fz: d.z, yaw: d.yaw, r: k.touch, delay: 0, life: k.life }); return { dmg: k.dmg, stun: k.stun, push: [0, 1.5, 0], key: 'c' };
      }); return false;
    },
    v(m, i, a, f, k) { // chín đuôi quật quanh người, đuôi cuối quấn lấy địch mà quăng ra sau
      if (a.t < k.wind) return false; if (a.t === k.wind) { a.flat = flatDir(f); fire(m, i); }
      const n = (a.t - k.wind) / k.every, near = (r) => (d) => Math.hypot(d.x - f.x, d.z - f.z) < r + RULES.body * 0.5 && Math.abs(d.y - f.y) < 2.6; if (!Number.isInteger(n)) return false;
      if (n < k.n) { strike(m, i, near(k.r), (d) => ({ dmg: k.dmg, stun: n ? 0 : 10, push: away(f, d.x, d.z, 2), key: 'v' })); m.events.push({ t: 'slice', by: i, kind: 'tail', n, x: f.x, y: f.y, z: f.z, r: k.r }); return false; }
      const flat = flatDir(f); strike(m, i, near(k.r + 0.4), (d) => ({ dmg: k.end, stun: k.stun, push: [0, 6, 0], force: toss(f, d, flat, k.throw), loose: true, key: 'v' })); m.events.push({ t: 'land', by: i, kind: 'fling', x: f.x, y: f.y, z: f.z, sx: flat[0], sz: flat[1], r: k.r }); return true;
    },
  },
  lac: {
    z(m, i, a, f, k) { // ba nhát chém đầu, thân, đuôi, mỗi nhát rạch một đường nứt đỏ; xem khe trong runZones
      if (a.t < k.wind || (a.t - k.wind) % k.gap) return false;
      const n = a.n++, last = n === k.n - 1, [x, z] = fwd(f), w = [-k.fan, k.fan, 0][n], S = Math.sin(w), C = Math.cos(w); if (!n) { a.khe = m.nextId; zone(m, i, { kind: 'khe', x: f.x, y: 0, z: f.z, a: [], r: k.long, delay: 9999, life: k.gap * k.n + 50 }); }
      strike(m, i, (d) => arc(f, d, k.range * hot(f), k.cos), { dmg: k.dmg[n], stun: k.stun, push: last ? [x * k.push, 0, z * k.push] : undefined, key: 'z' });
      const q = m.zones.find((e) => e.id === a.khe); if (q) { q.a.push([f.x, f.z, x * C - z * S, x * S + z * C]); if (last) { q.delay = q.t + k.delay; q.life = q.delay + 40; } }
      f.vx += x * k.lunge[n]; f.vz += z * k.lunge[n]; fire(m, i, { n, sx: x, sz: z }); return last;
    },
    x(m, i, a, f, k) { if (a.t < k.wind) return false; const d = aimDir(f); shot(m, i, { kind: 'sat', ...chest(f, d), vx: d[0] * k.speed, vy: d[1] * k.speed, vz: d[2] * k.speed, r: k.r, life: flight(k) }); fire(m, i); return true; }, // xem sat trong runShots, lo trong runZones
    c(m, i, a, f, k) { // hóa rồng lao tới, chạm địch thì quấn mấy vòng quanh người họ rồi hiện lại sau lưng
      if (a.t < k.wind) return false; if (a.t === k.wind) { a.flat = flatDir(f); fire(m, i, { n: 0, sx: a.flat[0], sz: a.flat[1] }); } f.iframes = Math.max(f.iframes, 2);
      if (a.c) {
        const e = m.f[foe(m, i)], u = (a.t - a.at) / k.coil; if (m.big === undefined && free(e)) a.c = [e.x, e.z, a.c[2]];
        if (u >= 1) { f.force = null; f.y = 0; f.vx = f.vy = f.vz = 0; strike(m, i, (d) => Math.hypot(d.x - f.x, d.z - f.z) < a.c[2] + 1.3 && Math.abs(d.y - f.y) < 2.6, (d) => ({ dmg: k.end, stun: k.stun, push: away(d, f.x, f.z, 4, 3), key: 'c' })); m.events.push({ t: 'land', by: i, kind: 'quan', x: a.c[0], y: 0, z: a.c[1], fx: f.x, fz: f.z, r: 2 }); return true; }
        const th = a.th + k.round * 2 * Math.PI * ease(u), x = a.c[0] + Math.cos(th) * a.c[2], z = a.c[1] + Math.sin(th) * a.c[2]; f.force = { vx: (x - f.x) / DT, vy: (1.3 * Math.sin(Math.PI * u) - f.y) / DT, vz: (z - f.z) / DT, t: 2 }; return false;
      }
      if (a.t - k.wind >= k.time) { f.force = null; f.vx *= 0.3; f.vz *= 0.3; return true; }
      const v = k.dist / (k.time * DT); f.force = { vx: a.flat[0] * v, vy: 0, vz: a.flat[1] * v, t: 2 };
      strike(m, i, (d) => !d.soul && !d.tower && !a.c && free(d) && Math.abs(d.y - f.y) < 2 && Math.hypot(d.x - f.x, d.z - f.z) < k.r + RULES.body * 0.5, (d) => { a.c = [d.x, d.z, d.of ? 3.2 : k.wrap]; a.at = a.t; a.th = Math.atan2(f.z - d.z, f.x - d.x); m.events.push({ t: 'quan', by: i, x: d.x, y: d.y, z: d.z, r: a.c[2], th: a.th }); return { dmg: k.dmg, stun: k.coil + 8, push: [0, 0, 0], key: 'c' }; }); return false;
    },
    v(m, i, a, f, k, input) { // giữ phím vừa bước vừa chém, mỗi lúc một nhanh; buông ra thì trăm vết chém dồn thành con rồng, xem rong trong runShots
      if (a.t < k.wind) return false; if (a.next === undefined) { a.next = a.t; fire(m, i, { n: 0 }); } const [x, z] = fwd(f);
      if (a.end) { if (a.t < a.end) return false; const u = Math.min(1, a.n / k.n); shot(m, i, { kind: 'rong', x: f.x + x * 1.4, y: 1.1, z: f.z + z * 1.4, vx: x * k.speed, vy: 0, vz: z * k.speed, r: k.r, u, life: 200, dmg: Math.round(k.last[0] + (k.last[1] - k.last[0]) * u) }); f.vx -= x * 5; f.vz -= z * 5; fire(m, i, { n: 1, u, sx: x, sz: z }); return true; }
      if (a.n && (!input.v || a.n >= k.n)) { a.end = a.t + k.rest; m.events.push({ t: 'gom', by: i, n: a.n, x: f.x, y: f.y, z: f.z, sx: x, sz: z }); return false; } if (a.t < a.next) return false;
      strike(m, i, (d) => arc(f, d, k.range * hot(f), k.cos), { dmg: k.dmg, stun: k.stun, key: 'v', nhe: a.n % 5 !== 4 }); m.events.push({ t: 'slice', by: i, kind: 'tram', n: a.n, x: f.x, y: f.y, z: f.z, sx: x, sz: z });
      a.next = a.t + Math.round(k.gap[0] + (k.gap[1] - k.gap[0]) * Math.min(1, a.n / k.quick)); a.n++; return false;
    },
    f(m, i, a, f, k) { // hóa thành vệt kiếm đỏ lao thẳng theo hướng đã khóa
      if (!ultWind(f, a)) return false; const [x, z] = a.flat; if (!a.go) { a.go = a.t; fire(m, i, { sx: x, sz: z }); }
      if (a.t - a.go >= flight(k)) { f.force = null; f.vx = x * 6; f.vz = z * 6; return true; }
      f.force = { vx: x * k.speed, vy: f.y > 0 ? -f.y * 12 : 0, vz: z * k.speed, t: 2 }; f.iframes = Math.max(f.iframes, 2); strike(m, i, (d) => bodyDist(d, f.x, f.y + 0.9, f.z) < k.r, { ult: true, key: 'f' }); return false;
    },
  },
};

// ---------- Lạc Long Quân ----------
// Rồng đang nằm trên kiếm thì chém xa hơn
const hot = (f) => (f.rong > 0 ? KITS[f.id].xam.far : 1);
// Có đứng trên đường nứt nào không. Mỗi đường: [x, z đầu, hướng]
export const onKhe = (q, x, z, e = 0) => q.a.some(([a, b, sx, sz]) => { const dx = x - a, dz = z - b, l = dx * sx + dz * sz; return l > -0.4 - e && l < q.r + e && Math.abs(dx * sz - dz * sx) < KITS.lac.z.half + e; });

// ---------- Hồ Ly Tinh ----------
// Đang lướt tới: đi qua người địch thì cào trúng một lần
function claw(m, i, a, f, r, spec) { const cut = (d) => (d.soul ? 'cutS' : d.tower ? 'cutT' : 'cut'); strike(m, i, (d) => !a[cut(d)] && free(d) && Math.abs(d.y - f.y) < 2 && Math.hypot(d.x - f.x, d.z - f.z) < r + RULES.body * 0.5, (d) => { a[cut(d)] = true; return spec(d); }); }
// Hướng quăng của đuôi thứ chín: rơi xuống chỗ sau lưng người quăng
function toss(f, d, [x, z], far) { const tx = f.x - x * far - d.x, tz = f.z - z * far - d.z; return { vx: tx / 0.42, vy: 6.4, vz: tz / 0.42, t: Math.round(0.42 * TICK) }; }

// ---------- Nỏ thần của Cao Lỗ ----------
// Lực còn lại của mũi tên theo quãng đường đã bay
const force = (l) => { const k = KITS.cao.far; return k.low + (1 - k.low) * ease((l - k.from) / (k.to - k.from)); };
function loose(m, i, f, d, speed, range, more) { const p = chest(f, d); shot(m, i, { kind: 'arrow', ...p, ox: f.x, oz: f.z, vx: d[0] * speed, vy: d[1] * speed, vz: d[2] * speed, life: Math.round((range / speed) * TICK), ...more }); }
// Tháp nỏ đang đứng. Đòn của địch chạm vào thì tháp mất máu; đòn nào trúng cả nơi xa tít nghĩa là đã trúng sẵn người, không tính cho tháp
export const tower = (m, i) => m.zones.find((q) => q.kind === 'tower' && q.by === i && !q.gone && q.t >= q.delay);
export function dent(m, q, dmg) { q.hp -= dmg; q.hurt = q.t; m.events.push({ t: 'dent', by: foe(m, q.by), x: q.x, y: 1.2, z: q.z, dmg, hp: q.hp }); if (q.hp <= 0) q.gone = 'fall'; }
function batter(m, by, test, spec) {
  const q = tower(m, foe(m, by)); if (!q) return; const e = (x, z) => ({ ...m.f[foe(m, by)], tower: true, x, y: 0, z, force: null, iframes: 0, invuln: 0 }), at = e(q.x, q.z);
  if (!test(at) || test(e(9e3, 9e3))) return; const s = typeof spec === 'function' ? spec(at) : spec; dent(m, q, s.ult ? q.hp : s.dmg ?? 0);
}

// ---------- Cột Thu Lôi của Thiên Lôi ----------
export const rod = (m, i) => m.zones.find((q) => q.kind === 'rod' && q.by === i && q.t >= q.delay);
// Sét đánh xuống x z: cột đồng ở gần thì giật lan ra quanh nó. Mỗi cột cần một nhịp nghỉ mới giật tiếp
function shock(m, by, x, z) {
  const k = KITS.loi.x, q = rod(m, by); if (!q || q.t - q.hot < k.again || Math.hypot(q.x - x, q.z - z) > k.near) return; q.hot = q.t;
  strike(m, by, (d) => Math.hypot(d.x - q.x, d.z - q.z) < k.wide && d.y < 3.5, (d) => ({ dmg: k.zap, stun: k.shock, push: away(d, q.x, q.z, 1, 2), key: 'x' }), fromZone(q, m.f[foe(m, by)])); m.events.push({ t: 'land', by, kind: 'zap', x: q.x, y: 0, z: q.z, r: k.wide, fx: x, fz: z });
}

// Đường chém của Nhất Bút: tâm và hướng. Hai chỗ ngắm sát nhau quá thì chém ngang tầm nhìn của người vẽ
export function across(f, a, b) {
  let x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z); if (l < 1.5) { x = -(a.z - f.z); z = a.x - f.x; l = Math.hypot(x, z); if (l < 0.3) { const [p, q] = fwd(f); x = -q; z = p; l = 1; } }
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, sx: x / l, sz: z / l };
}

// ---------- Vách núi của Sơn Tinh ----------
export const risen = (q) => q.kind === 'wall' && q.t >= q.delay && !q.fall;
// Điểm x z có nằm trong vách nở thêm e mét không. sx sz là hướng xuyên qua vách
export const within = (q, x, z, e) => { const k = KITS.son.x, dx = x - q.x, dz = z - q.z; return Math.abs(dz * q.sx - dx * q.sz) < k.half + e && Math.abs(dx * q.sx + dz * q.sz) < k.thick / 2 + e; };
export function crumble(m, q) { if (q.fall) return; q.fall = q.t; q.life = q.t + 26; m.events.push({ t: 'land', by: q.by, kind: 'crumble', x: q.x, y: 0, z: q.z, r: 2 }); }
// Vách cản địch của người dựng nó, nhảy qua được; người dựng thì đi xuyên
export function bump(m) {
  const k = KITS.son.x; for (const q of m.zones) {
    if (q.kind === 'cage') { confine(m, q); continue; } if (!risen(q)) continue; const e = m.f[foe(m, q.by)]; if (e.y >= k.high || e.force?.ride || !within(q, e.x, e.z, RULES.body)) continue;
    const dx = e.x - q.x, dz = e.z - q.z, a = dz * q.sx - dx * q.sz, b = dx * q.sx + dz * q.sz, A = k.half + RULES.body, B = k.thick / 2 + RULES.body, side = A - Math.abs(a) < B - Math.abs(b), p = side ? (a < 0 ? -A : A) : a, s = side ? b : b < 0 ? -B : B;
    e.x = q.x + q.sx * s - q.sz * p; e.z = q.z + q.sz * s + q.sx * p; clampArena(e);
  }
}
// Vòng núi khép lại: ai đang ở trong thì chỉ lướt né hoặc dịch chuyển mới ra được
export const ringOf = (q) => { const k = KITS.son.f; return k.r + (k.end - k.r) * ease(q.t / q.delay); };
function confine(m, q) {
  if (!q.in || q.t > q.delay) return; const e = m.f[foe(m, q.by)], R = ringOf(q), x = e.x - q.x, z = e.z - q.z, l = Math.hypot(x, z), leap = Math.hypot(e.x - (q.ex ?? e.x), e.z - (q.ez ?? e.z)) > 1.5;
  if (e.iframes > 0 || e.force?.ride || leap) { if (l > R + 0.2) q.in = false; } else if (l > R - 0.6) { e.x = q.x + (x / l) * (R - 0.6); e.z = q.z + (z / l) * (R - 0.6); clampArena(e); }
  q.ex = e.x; q.ez = e.z;
}

function arc(f, d, range, cos) {
  const dx = d.x - f.x, dz = d.z - f.z, l = Math.hypot(dx, dz), [x, z] = fwd(f);
  return l < range + RULES.body && Math.abs(d.y - f.y) < 2.2 && (l < 0.9 || (dx * x + dz * z) / l >= cos);
}

// Nhát đâm: trúng người đứng trong dải hẹp trước mặt
function lane(f, d, range, wide) {
  const dx = d.x - f.x, dz = d.z - f.z, [x, z] = fwd(f), l = dx * x + dz * z;
  return l > -0.6 && l < range + RULES.body && Math.abs(dx * z - dz * x) < wide + RULES.body * 0.5 && Math.abs(d.y - f.y) < 2.2;
}

export function runAct(m, i, input) {
  const f = m.f[i], a = f.act; a.t++;
  if (a.key === 'atk') {
    const K = kitOf(f), A = K.basic ? { ...RULES.atk, ...K.basic } : RULES.atk; if (a.t < A.wind) return;
    const n = f.chain, last = n === 3, [x, z] = fwd(f);
    if (A.bow) loose(m, i, f, aimDir(f), A.speed, K.atk, { kind: 'dart', key: 'atk', n, r: A.r, dmg: A.dmg[n], stun: A.stun, push: last ? A.push : 2 });
    else strike(m, i, (d) => arc(f, d, (K.atk ?? A.range) * hot(f), A.cos), { dmg: A.dmg[n], stun: A.stun, push: last ? [x * A.push, 2, z * A.push] : undefined, key: 'atk' });
    f.vx += x * A.lunge[n]; f.vz += z * A.lunge[n]; m.events.push({ t: 'slash', by: i, n, x: f.x, y: f.y, z: f.z });
    f.chain = (n + 1) % 4; f.chainT = last ? 0 : A.reset; f.atkCd = last ? A.gap * 2 : A.gap; f.act = null; return;
  }
  if ((f.ride ? ACTS[f.id].ride : ACTS[f.id])[a.key](m, i, a, f, kitOf(f)[a.key], input) && f.act === a) f.act = null;
}

// Đường bay của mõm cá voi, u từ 0 (húc) tới 1 (đập): [dạt ngang, độ cao]
export const leap = (u) => { const k = KITS.thuy.v, a = 1 - u / 0.56, b = (u - 0.56) / 0.44, c = Math.min(1, Math.max(0, (u - 0.12) / 0.88)); return [k.over * c * c * (3 - 2 * c), k.high * (1 - (a > 0 ? a * a : b * b * b))]; };

// Bụi tre nhấc lên rồi quật xuống, 0 là sát đất, 1 là cao nhất
export const swat = (u) => (u < 0.62 ? ease(u / 0.62) : 1 - ((u - 0.62) / 0.38) ** 2);

// Người trúng V bị kéo đi đâu, u từ 0 tới 1. F: tâm (x z), chỗ đứng lúc bị bắt so với tâm (ox oy oz). Hình vẽ cũng hỏi hàm này nên con vật luôn khớp với người
export function carry(F, u) {
  if (F.kind === 'whale') { const [s, h] = leap(u), k = Math.max(0, 1 - u * 6); return [F.x + F.ox * k + F.sx * s, h + F.oy * k, F.z + F.oz * k + F.sz * s]; }
  if (F.kind === 'bamboo') { const [s, h] = [-F.l * swat(u), KITS.giong.ride.v.high * swat(u)], k = Math.max(0, 1 - u * 6); return [F.x + F.ox * k + F.sx * s, h + F.oy * k, F.z + F.oz * k + F.sz * s]; }
  if (F.kind === 'stake') { const k = Math.max(0, 1 - u * 9); return [F.x + F.ox * k, F.oy * k, F.z + F.oz * k]; } // ghim giáo: bị giữ chặt dưới đất
  const k = 1 - ease(u * 4); return [F.x + F.ox * k + F.sx * 0.7 * (1 - k), F.oy * k + 0.5 * (1 - k), F.z + F.oz * k + F.sz * 0.7 * (1 - k)]; // Miệng Vực: bị kéo tuột vào trong rồi nằm yên ở đó
}
const END = { whale: 'slam', bamboo: 'thresh', stake: 'rout' };
// Cú kết: cá voi đập văng đi, ngựa sắt đá văng ra xa, bụi tre ghì thẳng xuống
const fling = (q) => (q.kind === 'whale' ? [q.sx * 3, 4.5, q.sz * 3] : q.kind === 'stake' ? [q.sx * 10, 6, q.sz * 10] : [0, -20, 0]);

// Thời gian trong Nhật Thực trôi chậm một nửa với người và đạn của địch: cứ hai nhịp mới sống một nhịp. 1 là nhịp sống, 2 là nhịp đứng yên
export const lagged = (m, by, x, z) => m.zones.some((q) => q.kind === 'eclipse' && hostile(m, q.by, by) && q.t < q.life && Math.hypot(q.x - x, q.z - z) < q.r);

// Hổ mực: chạy sát đất đuổi theo địch, tới gần thì nép xuống một nhịp rồi vồ thẳng, không đổi hướng nữa
function hunt(m, s) {
  const k = KITS.hoa.z, e = prey(m, foe(m, s.by)), dx = e.x - s.x, dz = e.z - s.z, l = Math.hypot(dx, dz) || 1, wait = k.crouch + s.n * k.lag;
  if (!s.c) { const v = Math.hypot(s.vx, s.vz) || 1, [x, z] = turn([s.vx / v, s.vz / v], [dx, dz], k.turn * DT); s.vx = x * k.speed; s.vz = z * k.speed; if (l > k.sight) return; }
  if (++s.c <= wait) { s.vx = (dx / l) * 1.5; s.vz = (dz / l) * 1.5; s.life = s.t + k.air + wait + 9; if (s.c === wait) { s.vx = (dx / l) * k.leap; s.vz = (dz / l) * k.leap; s.hi = Math.max(0, Math.min(3, e.y)); m.events.push({ t: 'pounce', by: s.by, n: s.n, x: s.x, y: s.y, z: s.z }); } return; }
  const u = (s.c - wait) / k.air; s.vy = ((s.hi + 0.7) * Math.PI * Math.cos(Math.PI * Math.min(1, u - 0.5 / k.air))) / (k.air * DT);
}
// Rồng mực: còn giữ bút thì đầu rồng quay dần về chỗ ngắm, thân rồng là đường đã đi qua
function guide(m, s, o) {
  const k = KITS.hoa.v; if (s.eye) { s.vx = s.vy = s.vz = 0; return; }
  if (o.act?.ride === s.id) {
    const x = o.aim.x - s.x, y = Math.max(0.9, o.aim.y) - s.y, z = o.aim.z - s.z, l = Math.hypot(x, z), h = Math.hypot(s.vx, s.vz) || 1e-3;
    if (l > 0.6) { const [p, q] = turn([s.vx / h, s.vz / h], [x, z], k.turn * DT), up = Math.max(-0.7, Math.min(0.7, y / Math.max(1, l))), c = Math.sqrt(1 - up * up); s.vx = p * c * k.speed; s.vz = q * c * k.speed; s.vy += (up * k.speed - s.vy) * 0.2; }
  } else s.loose = (s.loose ?? 0) + 1;
  if (s.y < 0.9 && s.vy < 0) s.vy = 0; if (s.t % 4 === 0) s.p.push(s.x, s.y, s.z); clampArena(s);
}
// Tia sét bò dưới đất: hướng chính lượn dần về phía địch, đường chạy thì gãy khúc sang hai bên
function crawl(m, s) {
  const k = KITS.loi.z, e = prey(m, foe(m, s.by)); [s.dx, s.dz] = turn([s.dx, s.dz], [e.x - s.x, e.z - s.z], k.turn * DT);
  const w = (Math.floor((s.t + k.zig / 2) / k.zig) % 2 ? 1 : -1) * k.bend, S = Math.sin(w), C = Math.cos(w), v = k.speed / C; s.vx = (s.dx * C - s.dz * S) * v; s.vz = (s.dx * S + s.dz * C) * v; shock(m, s.by, s.x, s.z);
}
// Lửa hồ lững lờ bay theo địch
function drift(m, s) { const k = KITS.ly.x, e = prey(m, foe(m, s.by)), h = Math.hypot(s.vx, s.vz) || 1, x = e.x - s.x, z = e.z - s.z, l = Math.hypot(x, z) || 1; if ((x * s.vx + z * s.vz) / (l * h) < 0) return; const [p, q] = turn([s.vx / h, s.vz / h], [x, z], k.turn * DT); s.vx = p * h; s.vz = q * h; s.vy += ((e.y + 1 - s.y) * 3 - s.vy) * 0.12; }
// Trăng: quay quanh Hố Đen, đi đâu theo đó. Vòng nở ra tới xa nhất ở giữa đường rồi thu về
const wide = (k, t) => k.near + (k.far - k.near) * Math.sin((Math.PI * t) / k.life);
function orbit(m, s, o) {
  const k = KITS.ho.z, R = wide(k, s.t); s.th += Math.min(k.spin, k.speed / R) * DT; const x = o.x + Math.cos(s.th) * R, z = o.z + Math.sin(s.th) * R;
  s.vx = (x - s.x) / DT; s.vy = (o.y + 1 - s.y) / DT; s.vz = (z - s.z) / DT;
}

export function runShots(m) {
  m.shots = m.shots.filter((s) => {
    const d = m.big === undefined ? m.f[foe(m, s.by)] : nearest(m, s.x, s.y, s.z), o = m.f[s.by]; if (s.lag || lagged(m, s.by, s.x, s.z)) { s.lag = lagged(m, s.by, s.x, s.z) ? (s.lag === 1 ? 2 : 1) : 0; if (s.lag === 2) return true; } s.t++;
    if (s.kind === 'tiger') hunt(m, s); else if (s.kind === 'dragon') guide(m, s, o); else if (s.kind === 'moon') orbit(m, s, o); else if (s.kind === 'bolt') crawl(m, s); else if (s.kind === 'lure') drift(m, s);
    s.x += s.vx * DT; s.y += s.vy * DT; s.z += s.vz * DT; src = fromShot(s);
    const gone = (why) => { m.events.push({ t: 'gone', by: s.by, kind: s.kind, why, x: s.x, y: s.y, z: s.z }); return false; };

    if (PARRY.includes(s.kind) && spinning(d) && bodyDist(d, s.x, s.y, s.z) < s.r + KITS.giong.c.guard) { m.events.push({ t: 'block', by: foe(m, s.by), x: s.x, y: s.y, z: s.z }); return gone('block'); }
    const wall = m.zones.find((q) => risen(q) && hostile(m, q.by, s.by) && s.y < KITS.son.x.high + 0.5 && within(q, s.x, s.z, 0.3)); // vách núi của địch chặn đường bay
    if (wall) { if (SMASH.includes(s.kind)) crumble(m, wall); else { if (--wall.hp <= 0) crumble(m, wall); return gone('wall'); } }
    const bait = doll(m, foe(m, s.by)); if (bait && bait.t > 6 && !s.stay && Math.hypot(s.x - bait.x, s.z - bait.z) < (s.kind === 'wave' ? 1.2 : s.r + RULES.body) && s.y < 2.6 + s.r) { bait.pop = true; if (!SMASH.includes(s.kind)) return gone('hit'); }
    const post = !s.bash && tower(m, foe(m, s.by)); if (post && bodyDist({ x: post.x, y: 0, z: post.z }, s.x, s.y, s.z) < s.r + KITS.cao.x.body) { s.bash = true; dent(m, post, s.dmg ?? 45); if (EAT.includes(s.kind) && s.kind !== 'moon' && s.kind !== 'cock') return gone('hit'); }
    if (s.kind === 'steed') { // ngựa sắt: phi tới chỗ ngắm, đứng đó chờ, được gọi hoặc chờ quá lâu thì phi về. Mỗi lượt húc một lần
      const k = KITS.giong.x, face = () => { const x = o.x - s.x, z = o.z - s.z, l = Math.hypot(x, z) || 1; s.vx = (x / l) * k.home; s.vz = (z / l) * k.home; return l; };
      if (s.done) return gone('call');
      if (!s.back && !s.stay && (s.t >= s.life || (Math.hypot(s.x, s.z) > RULES.radius - 1 && s.x * s.vx + s.z * s.vz > 0))) { s.stay = true; s.sx = s.vx / k.speed; s.sz = s.vz / k.speed; s.vx = s.vz = s.t = 0; m.events.push({ t: 'stay', by: s.by, x: s.x, y: 0, z: s.z }); }
      if (!s.back && (s.call || (s.stay && s.t >= k.wait))) { s.back = true; s.stay = s.cut = false; s.t = 0; face(); m.events.push({ t: 'turn', by: s.by, kind: 'steed', x: s.x, y: 0, z: s.z }); }
      if (s.back && (face() < 1.3 || s.t > TICK * 3)) return gone('back');
      if (!s.stay && !s.cut && free(d) && !surfing(d) && bodyDist(d, s.x, s.y, s.z) < s.r + RULES.body) {
        s.cut = true; const v = Math.hypot(s.vx, s.vz), p = s.back ? k.pull : k.push;
        strike(m, s.by, () => true, { dmg: s.back ? k.back : k.dmg, stun: k.stun, push: [(s.vx / v) * p, k.up, (s.vz / v) * p], key: 'x' });
      }
      return true;
    }
    if (s.kind === 'spear' && free(d) && !surfing(d) && bodyDist(d, s.x, s.y, s.z) < s.r + RULES.body) { // giáo cắm trúng: ghim người đó xuống đất, ngựa đang ở đâu cũng bỏ về giày
      const l = Math.hypot(s.vx, s.vz) || 1; zone(m, s.by, { kind: 'stake', x: d.x, y: 0, z: d.z, sx: s.vx / l, sz: s.vz / l, r: 1.6, delay: 1, life: 1 + KITS.giong.v.air + 40 });
      const h = out(m, s.by); if (h) h.done = true; return gone('hit');
    }
    if (s.kind === 'wave') {
      const v = Math.hypot(s.vx, s.vz), ux = s.vx / v, uz = s.vz / v, dx = d.x - s.x, dz = d.z - s.z, on = free(d);
      if (on && Math.abs(dx * ux + dz * uz) < 0.75 && Math.abs(dx * -uz + dz * ux) < s.r && d.y < KITS.thuy.f.high) { strike(m, s.by, () => true, { ult: true, key: 'f' }); return gone('hit'); }
      return s.t < s.life || gone('end');
    }
    if (s.kind === 'bolt') { // chạy sát đất nên nhảy lên là qua
      const k = KITS.loi.z; if (free(d) && !surfing(d) && d.y < 0.9 && Math.hypot(d.x - s.x, d.z - s.z) < s.r + RULES.body) { strike(m, s.by, () => true, { dmg: k.dmg, stun: k.stun, push: [s.dx * 3, k.up, s.dz * 3], key: 'z' }); return gone('hit'); }
      return (s.t < s.life && Math.hypot(s.x, s.z) < RULES.radius) || gone('end');
    }
    if (s.kind === 'cock') { // gà bật vách nhà hay vành trống thì quay đầu về phía địch, mỗi lần một nhanh và đau hơn
      const k = KITS.son.z, hard = s.skip > 0 ? s.skip-- && false : m.zones.some((q) => risen(q) && q.by === s.by && s.y < 2.4 && within(q, s.x, s.z, 0.35)), rim = Math.hypot(s.x, s.z) > RULES.radius - 0.6 && s.x * s.vx + s.z * s.vz > 0; if (s.y < 0.6) { s.y = 0.6; s.vy = Math.max(0, s.vy); }
      if ((hard || rim) && s.n < k.n) {
        const e = prey(m, foe(m, s.by)), x = e.x - s.x, y = e.y + 0.9 - s.y, z = e.z - s.z, l = Math.hypot(x, y, z) || 1, v = Math.hypot(s.vx, s.vy, s.vz) * k.fast; s.vx = (x / l) * v; s.vy = (y / l) * v; s.vz = (z / l) * v;
        s.n++; s.dmg += k.more; s.t = 0; s.skip = 14; m.events.push({ t: 'bounce', by: s.by, n: s.n, x: s.x, y: s.y, z: s.z }); return true;
      }
      if (rim) return gone('end');
    }
    if (s.kind === 'moon') { // mỗi vầng trăng cắt một nhát lúc vòng nở ra, một nhát lúc thu về
      const k = KITS.ho.z; if (!s.back && s.t * 2 >= s.life) { s.back = true; s.cut = false; if (!s.n) m.events.push({ t: 'turn', by: s.by, x: o.x, y: o.y + 1, z: o.z }); }
      if (s.t >= s.life) return !s.n && gone('back');
      if (!s.cut && free(d) && !surfing(d) && bodyDist(d, s.x, s.y, s.z) < s.r + RULES.body) { s.cut = true; strike(m, s.by, () => true, s.back ? { dmg: k.back, stun: k.stun, push: away(o, d.x, d.z, k.tow), key: 'z' } : { dmg: k.dmg, stun: k.stun, push: [0, 0, 0], key: 'z' }); }
      return true;
    }
    if (s.kind === 'dragon') { // đầu rồng đớp một lần, thân rồng sượt theo nhịp, điểm mắt xong thì cả thân nổ
      const k = KITS.hoa.v, touch = (e, r) => { for (let j = 0; j < s.p.length; j += 3) if (bodyDist(e, s.p[j], s.p[j + 1], s.p[j + 2]) < r + RULES.body) return true; return false; };
      if (s.eye) { if (s.eye++ === k.eye) { strike(m, s.by, (e) => touch(e, k.wide), { dmg: k.burst, stun: k.long, push: [0, 6, 0], key: 'v' }); m.events.push({ t: 'land', by: s.by, kind: 'ink', x: s.x, y: s.y, z: s.z, r: k.wide }); } return s.eye < k.eye + 34; }
      if (!s.bit && free(d) && !surfing(d) && bodyDist(d, s.x, s.y, s.z) < s.r + RULES.body) { s.bit = true; const v = Math.hypot(s.vx, s.vz) || 1; strike(m, s.by, () => true, { dmg: k.dmg, stun: k.stun, push: [(s.vx / v) * 4, 2, (s.vz / v) * 4], key: 'v' }); }
      else if (s.t % k.every === 0) strike(m, s.by, (e) => free(e) && touch(e, 0.7), { dmg: k.tick, stun: 0, key: 'v' });
      if (s.t >= s.life || s.loose > 18) { s.eye = 1; s.vx = s.vy = s.vz = 0; } return true;
    }
    if (s.kind === 'pyre') { const v = Math.hypot(s.vx, s.vz), [x, z] = turn([s.vx / v, s.vz / v], [prey(m, foe(m, s.by)).x - s.x, prey(m, foe(m, s.by)).z - s.z], KITS.giong.ride.f.turn * DT); s.vx = x * v; s.vz = z * v; }
    if (s.kind === 'void') { // hố đen lớn dần, lững thững đuổi theo địch và hút họ lại gần
      const k = KITS.ho.f, e = prey(m, foe(m, s.by)), v = Math.hypot(s.vx, s.vz), [x, z] = turn([s.vx / v, s.vz / v], [e.x - s.x, e.z - s.z], k.turn * DT); s.vx = x * v; s.vz = z * v; s.r = k.from + (k.r - k.from) * Math.min(1, s.t / k.grow); s.y = 1.1 + s.r * 0.25; clampArena(s); if (s.t % 36 === 1) m.events.push({ t: 'slice', by: s.by, kind: 'void', x: s.x, y: 0, z: s.z, r: s.r });
      if (Math.hypot(d.x - s.x, d.z - s.z) < k.reach + s.r) tug(d, s.x, s.z, k.pull);
      if (free(d) && bodyDist(d, s.x, s.y, s.z) < s.r * 0.8 + RULES.body) { strike(m, s.by, () => true, { ult: true, key: 'f' }); return gone('hit'); } return s.t < s.life || gone('end');
    }
    if (s.kind === 'tiger' && s.c > KITS.hoa.z.crouch + s.n * KITS.hoa.z.lag + KITS.hoa.z.air) return gone('end'); // vồ hụt thì tan thành mực
    if ((s.kind === 'arrow' || s.kind === 'dart') && !s.full) s.k = force(Math.hypot(s.x - s.ox, s.z - s.oz));
    if (s.kind === 'sat') { // sắt nung: trúng thì kẹt trong người địch, trượt thì nằm lại dưới sân, đằng nào cũng nổ
      const k = KITS.lac.x, lo = (on, p, y) => zone(m, s.by, { kind: 'lo', on, x: p.x, y, z: p.z, r: k.wide, delay: k.delay, life: k.delay + 40 });
      if (free(d) && !surfing(d) && bodyDist(d, s.x, s.y, s.z) < s.r + RULES.body) { const v = Math.hypot(s.vx, s.vz) || 1; lo(true, d, d.y); strike(m, s.by, () => true, { dmg: k.dmg, stun: k.stun, push: [(s.vx / v) * 3, 0, (s.vz / v) * 3], key: 'x' }); return gone('hit'); }
      if (s.y > 0.2 && s.t < s.life && Math.hypot(s.x, s.z) < RULES.radius - 0.5) return true; lo(false, clampArena({ x: s.x, y: 0, z: s.z }), 0); return gone('wall');
    }
    if (s.kind === 'rong') { // rồng ghép bằng trăm vết chém: xuyên qua địch, chạy tới vành trống thì nổ
      const k = KITS.lac.v, v = Math.hypot(s.vx, s.vz) || 1; if (!s.cut && free(d) && !surfing(d) && bodyDist(d, s.x, s.y, s.z) < s.r + RULES.body) { s.cut = true; strike(m, s.by, () => true, { dmg: s.dmg, stun: k.long, push: [(s.vx / v) * k.push, k.up, (s.vz / v) * k.push], key: 'v' }); }
      if (s.t < s.life && !(Math.hypot(s.x, s.z) > RULES.radius - 1.5 && s.x * s.vx + s.z * s.vz > 0)) return true;
      strike(m, s.by, (e) => Math.hypot(e.x - s.x, e.z - s.z) < k.wide + RULES.body * 0.5 && e.y < 5, (e) => ({ dmg: k.boom, stun: k.long, push: away(e, s.x, s.z, 4, 6), key: 'v' })); m.events.push({ t: 'land', by: s.by, kind: 'rong', x: s.x, y: 0, z: s.z, r: k.wide, u: s.u }); return false;
    }
    if (!surfing(d) && free(d) && bodyDist(d, s.x, s.y, s.z) < s.r + RULES.body) {
      const v = Math.hypot(s.vx, s.vz) || 1, p = s.push ?? 0;
      strike(m, s.by, () => true, s.ult ? { ult: true, key: 'f', dmg: s.dmg } : { dmg: Math.round(s.dmg * (s.k ?? 1)), stun: s.stun, push: p ? [(s.vx / v) * p, s.up ?? 0, (s.vz / v) * p] : undefined, charm: s.charm, key: s.key ?? 'z' });
      return gone('hit');
    }
    if (s.y < 0) return gone('wall');
    if (Math.hypot(s.x, s.z) > RULES.radius + 4) return gone('end');
    return s.t < s.life || gone('end');
  }); src = null;
}

export function runZones(m) {
  const born = []; m.zones = m.zones.filter((q) => {
    const d = m.big === undefined ? m.f[foe(m, q.by)] : nearest(m, q.x, q.y, q.z), K = KITS[m.f[q.by].id], k = ['blaze', 'bamboo'].includes(q.kind) ? K.ride : K, dx = q.x - d.x, dz = q.z - d.z; q.t++; src = fromZone(q, d);
    const drag = (v) => tug(d, q.x, q.z, v);
    const land = () => m.events.push({ t: 'land', by: q.by, kind: q.kind, x: q.x, y: q.y, z: q.z, r: q.r });
    const slice = () => m.events.push({ t: 'slice', by: q.by, kind: q.kind, x: q.x, y: q.y, z: q.z, r: q.r });
    const inside = (r, up) => (e) => Math.hypot(q.x - e.x, q.z - e.z) < r + RULES.body * 0.5 && e.y > q.y - 1 && e.y < q.y + up;

    if (q.kind === 'soul') { // hồn đứng yên chờ; hết giờ hoặc chủ nó chạy lại chạm vào thì nhập về người
      const S = KITS.ly.c, back = q.t > S.arm && d.stun <= 0 && Math.hypot(dx, dz) < S.touch && d.y < 1.6; if (q.gone || d.hp <= 0) return false; if (back || q.t >= q.life) { m.events.push({ t: 'land', by: q.by, kind: 'soul', x: q.x, y: q.y, z: q.z, r: q.r, back }); return false; } d.slow = Math.min(d.slow, S.slow); return true;
    }
    if (q.kind === 'doll') { // hình nhân chạy tới chỗ ngắm rồi áp sát địch vung bút; bị đánh trúng hoặc hết giờ thì vỡ, mực bắn mù mắt
      const E = m.f[foe(m, q.by)], k = KITS.hoa.x, x = E.x - q.x, z = E.z - q.z, w = Math.hypot(x, z) || 1, go = q.t < q.run ? 1 : w > 2.4 ? 0.7 : 0; if (q.t >= q.run) { q.vx = (x / w) * k.speed * go; q.vz = (z / w) * k.speed * go; q.yaw = Math.atan2(-x, -z); }
      q.x += q.vx * DT; q.z += q.vz * DT; clampArena(q); if (!q.pop && q.t < q.life) return true;
      strike(m, q.by, inside(k.r, 2.4), (e) => ({ dmg: k.dmg, stun: k.stun, blind: k.blind, push: away(e, q.x, q.z, 3, 3), key: 'x' })); m.events.push({ t: 'land', by: q.by, kind: 'doll', x: q.x, y: 0, z: q.z, r: k.r }); return false;
    }
    if (q.kind === 'wall') { if (q.t === q.delay) { strike(m, q.by, (e) => e.y < 1.6 && within(q, e.x, e.z, RULES.body + 0.5), (e) => ({ dmg: k.x.dmg, stun: k.x.stun, push: [q.sx * 2, k.x.up, q.sz * 2], key: 'x' })); land(); } if (!q.fall && q.t >= q.life - 26) crumble(m, q); }
    else if (q.kind === 'maw') { // đang ngậm địch trong miệng, đủ nhịp thì nhổ về phía ngắm. Người ngậm bị ngắt thì địch thoát
      const o = m.f[q.by]; if (q.t > 1 && !held(d, q.id)) return false; if (o.act?.ride !== q.id) { m.later.push(() => { if (held(d, q.id)) d.force = null; return null; }); return false; } [q.sx, q.sz] = flatDir(o);
      if (q.t === q.life) { strike(m, q.by, (e) => held(e, q.id), (e) => { e.x = q.x + q.sx * 1.5; e.z = q.z + q.sz * 1.5; clampArena(e); return { dmg: k.x.dmg, stun: k.x.stun, push: [q.sx * k.x.push, 4, q.sz * k.x.push], loose: true, key: 'x' }; }); fire(m, q.by); m.events.push({ t: 'land', by: q.by, kind: 'spit', x: q.x, y: q.y, z: q.z, sx: q.sx, sz: q.sz, r: 2 }); }
    } else if (q.kind === 'hole') { if (inside(k.c.r + 1, 3)(d)) drag(k.c.pull); if (q.t === q.life) { strike(m, q.by, inside(k.c.r, 3), (e) => ({ dmg: k.c.dmg, stun: k.c.stun, push: [(q.x - e.x) * 1.5, 4, (q.z - e.z) * 1.5], key: 'c' })); m.events.push({ t: 'land', by: q.by, kind: 'crush', x: q.x, y: 0, z: q.z, r: k.c.r }); } }
    else if (q.kind === 'eclipse') { if (q.t % 30 === 1) slice(); if (q.t === q.life) { strike(m, q.by, inside(q.r, 6), (e) => ({ dmg: k.v.dmg, stun: k.v.stun, push: away(e, q.x, q.z, 9, 5), key: 'v' })); land(); } }
    else if (q.kind === 'stroke') { if (q.t === q.delay) { strike(m, q.by, (e) => { const x = e.x - q.x, z = e.z - q.z; return e.y < 6 && Math.abs(x * q.sz - z * q.sx) < q.r + RULES.body * 0.5 && Math.abs(x * q.sx + z * q.sz) < q.l; }, { ult: true, key: 'f' }); land(); } }
    else if (q.kind === 'khe') { if (q.t === q.delay) { strike(m, q.by, (e) => e.y < 2.2 && onKhe(q, e.x, e.z, RULES.body * 0.5), { dmg: k.z.burst, stun: k.z.stun, push: [0, k.z.up, 0], key: 'z' }, AROUND); land(); } }
    else if (q.kind === 'lo') { if (q.on && q.t <= q.delay && free(d)) { q.x = d.x; q.y = d.y; q.z = d.z; } if (q.t === q.delay) { strike(m, q.by, inside(q.r, k.x.high), (e) => ({ dmg: q.on ? k.x.burst : k.x.miss, stun: k.x.long, push: [0, k.x.up, 0], key: 'x' })); land(); } }
    else if (q.kind === 'elephant') { // ba cú giậm, mỗi cú một vòng chấn động; cú cuối làm mọi vách núi của mình nổ theo
      const n = (q.t - q.delay) / k.v.every; if (q.t >= q.delay && Number.isInteger(n) && n < k.v.n) {
        const last = n === k.v.n - 1, wave = (x, z, dmg) => born.push([q.by, { kind: 'ripple', x, y: 0, z, r: k.v.reach, delay: 0, life: Math.round((k.v.reach / k.v.wave) * TICK), dmg, stun: last ? k.v.long : k.v.stun }]); wave(q.x, q.z, last ? k.v.end : k.v.dmg);
        if (last) for (const w of m.zones.filter((w) => risen(w) && w.by === q.by)) { crumble(m, w); wave(w.x, w.z, k.v.burst); } m.events.push({ t: 'land', by: q.by, kind: 'stomp3', n, x: q.x, y: 0, z: q.z, r: 3 });
      }
    } else if (q.kind === 'ripple') { // vòng chấn động chạy sát đất, chân rời đất lúc nó lướt qua thì không sao
      if (!q.cut) strike(m, q.by, (e) => free(e) && e.y < 0.7 && Math.abs(Math.hypot(e.x - q.x, e.z - q.z) - KITS.son.v.wave * q.t * DT) < 0.8, (e) => { q.cut = true; return { dmg: q.dmg, stun: q.stun, push: away(e, q.x, q.z, 1.5, KITS.son.v.up), key: 'v' }; });
    } else if (q.kind === 'whirl') {
      if (q.t > q.delay && inside(q.r, 2.5)(d)) drag(k.x.pull);
      if (q.t > q.delay && q.t < q.life && (q.t - q.delay) % k.x.every === 0) { strike(m, q.by, inside(q.r * 0.8, 2.5), { dmg: k.x.tick, stun: 0, key: 'x' }); slice(); }
      if (q.t === q.life) { strike(m, q.by, inside(q.r * 0.8, 2.5), { dmg: k.x.dmg, stun: k.x.stun, key: 'x' }); land(); }
    } else if (q.kind === 'blaze') { // luồng lửa đi theo người thúc ngựa, bị ngắt thì tắt
      const o = m.f[q.by], X = k.x; if (o.act?.key !== 'x') return false; q.x = o.x; q.y = o.y; q.z = o.z; [q.sx, q.sz] = turn([q.sx, q.sz], flatDir(o), X.turn * DT);
      const burnt = (e) => { const ex = e.x - q.x, ez = e.z - q.z, w = Math.hypot(ex, ez); return w < q.r + RULES.body && Math.abs(e.y - q.y) < 2.6 && (w < 1 || (ex * q.sx + ez * q.sz) / w >= X.cos); };
      if (burnt(d)) d.slow = X.slow; if (q.t === q.life) { strike(m, q.by, burnt, { dmg: X.dmg, stun: X.stun, push: [q.sx * 7, 4, q.sz * 7], key: 'x' }); land(); } else if (q.t % X.every === 0) strike(m, q.by, burnt, { dmg: X.tick, stun: 0, key: 'x' });
    } else if (q.kind === 'rod') { if (q.t === q.delay) { strike(m, q.by, inside(q.r, 3), (e) => ({ dmg: k.x.dmg, stun: k.x.stun, push: away(e, q.x, q.z, 4, 3), key: 'x' })); land(); } }
    else if (q.kind === 'cloud' || q.kind === 'heaven') { // bám theo địch, tới mấy nhịp cuối thì đứng lại cho người ta kịp né rồi mới giáng
      const X = q.kind === 'cloud' ? k.v : k.f, e = prey(m, foe(m, q.by)); if (q.t < q.delay - X.lock) { const x = e.x - q.x, z = e.z - q.z, l = Math.hypot(x, z), p = Math.min(l, X.chase * DT); if (l > 0.05) { q.x += (x / l) * p; q.z += (z / l) * p; clampArena(q); } }
      if (q.t === q.delay) {
        if (q.kind !== 'cloud') strike(m, q.by, inside(q.r, 6), { ult: true, key: 'f' });
        else { const n = q.n = d.mark; strike(m, q.by, inside(q.r, 6), (o) => { const w = o.of ?? o; w.mark = w.markT = 0; return { dmg: X.dmg + X.more * n, stun: X.stun, push: away(o, q.x, q.z, 1, 7), key: 'v', mute: true }; }); }
        shock(m, q.by, q.x, q.z); land();
      }
    } else if (q.kind === 'tower') { // xoay theo địch, khóa hướng lock nhịp rồi bắn
      const X = k.x; if (q.gone || q.t >= q.life) { m.events.push({ t: 'land', by: q.by, kind: q.gone === 'fall' ? 'topple' : 'fold', x: q.x, y: 0, z: q.z, r: 1.6, sx: q.sx, sz: q.sz }); return false; }
      if (q.t === q.delay) land(); if (q.t < q.delay) return true; const c = (q.t - q.delay) % X.every, e = prey(m, foe(m, q.by)), l = Math.hypot(e.x - q.x, e.z - q.z), v = e.force ?? e, T = X.lock * DT + l / X.speed;
      if (c < X.every - X.lock) [q.sx, q.sz] = turn([q.sx, q.sz], [e.x + v.vx * T - q.x, e.z + v.vz * T - q.z], X.turn * DT);
      if (c === X.every - 1 && l < X.reach && e.hp !== 0) { const h = Math.max(l, 1), dy = (e.y + 1 - 1.5) / h, n = Math.hypot(1, dy), g = (w) => (w / n) * X.speed; shot(m, q.by, { kind: 'arrow', x: q.x + q.sx * 0.9, y: 1.5, z: q.z + q.sz * 0.9, ox: q.x, oz: q.z, vx: g(q.sx), vy: g(dy), vz: g(q.sz), life: Math.round((X.reach / X.speed) * TICK), key: 'x', r: X.r, u: 0.25, dmg: X.dmg, stun: X.stun, full: true }); m.events.push({ t: 'slice', by: q.by, kind: 'tower', x: q.x, y: 1.5, z: q.z, sx: q.sx, sz: q.sz }); }
    } else if (q.kind === 'rain') { // tên trút từng lượt, đứng trong đó thì chậm chân; lượt chót đau nhất
      const n = (q.t - q.delay) / k.v.every; if (q.t === q.delay) land(); if (q.t >= q.delay && n < k.v.n) {
        if (inside(q.r, 5)(d) && free(d)) d.slow = Math.min(d.slow, k.v.slow); const last = n === k.v.n - 1; if (Number.isInteger(n)) { strike(m, q.by, inside(q.r, 5), last ? { dmg: k.v.end, stun: k.v.stun, key: 'v' } : { dmg: k.v.dmg, stun: 0, key: 'v' }); m.events.push({ t: 'slice', by: q.by, kind: last ? 'rain+' : 'rain', x: q.x, y: 0, z: q.z, r: q.r }); }
      }
    } else if (q.kind === 'volley') {
      if (q.t < q.delay - k.f.lock) { const e = prey(m, foe(m, q.by)), x = e.x - q.x, z = e.z - q.z, d = Math.atan2(q.sz * x - q.sx * z, q.sx * x + q.sz * z), g = Math.max(-k.f.turn * DT, Math.min(k.f.turn * DT, d)), c = Math.cos(g), s = Math.sin(g); [q.sx, q.sz] = [q.sx * c + q.sz * s, q.sz * c - q.sx * s]; }
      if (q.t === q.delay) { strike(m, q.by, (e) => { const x = e.x - q.x, z = e.z - q.z, l = Math.hypot(x, z); return l < q.r + RULES.body && e.y < 6 && (l < 1.2 || (x * q.sx + z * q.sz) / l >= k.f.cos); }, { ult: true, key: 'f' }); land(); } }
    else if (q.kind === 'cage') { if (q.t === 1) q.in = Math.hypot(dx, dz) < q.r; if (q.t < q.delay && q.t % 17 === 1) slice(); if (q.t === q.delay) { strike(m, q.by, (e) => q.in && (e === d || m.big !== undefined), { ult: true, key: 'f' }); land(); } }
    else { // các chiêu V: bắt lấy, kéo đi, rồi mới tới cú kết
      const { dmg, slam, stun, air, over = 0 } = k.v; if (q.kind === 'bamboo' && q.t < q.delay && m.f[q.by].act?.key !== 'v') return false;
      if (q.kind === 'stake' && q.t > q.delay && q.t < q.delay + air && (q.t - q.delay) % (air / (k.v.n + 1)) === 0) { strike(m, q.by, (e) => held(e, q.id), { dmg: k.v.tick, stun: 0, key: 'v' }); m.events.push({ t: 'land', by: q.by, kind: 'trample', x: q.x, y: 0, z: q.z, r: q.r }); }
      if (['bamboo', 'stake'].includes(q.kind) && q.t > q.delay && q.t <= q.delay + air && !held(d, q.id)) return false; // không giữ được ai thì bụi tre tuột tay, không quật suông
      if (q.t === q.delay) { strike(m, q.by, inside(q.r, 5), (e) => ({ dmg, stun, key: 'v', force: { ride: q.id, kind: q.kind, t: air, n: air, x: q.x, z: q.z, ox: e.x - q.x, oy: e.y, oz: e.z - q.z, sx: q.sx, sz: q.sz, l: q.l ?? 0 } })); land(); }
      if (q.t === q.delay + air) { strike(m, q.by, (e) => held(e, q.id), (e) => ({ dmg: slam, stun, push: fling(q), key: 'v' })); m.events.push({ t: 'land', by: q.by, kind: END[q.kind], x: q.x + (q.sx ?? 0) * over, y: 0, z: q.z + (q.sz ?? 0) * over, r: q.r }); }
    }
    return q.t < q.life;
  }); src = null;
  for (const [by, q] of born) zone(m, by, q);
}
