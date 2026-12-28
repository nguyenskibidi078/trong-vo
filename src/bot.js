import { KITS, RULES, TICK, canUlt, kitOf } from './sim/data.js';
import { idle } from './sim/match.js';
import { PARRY, carry, out } from './sim/skills.js';

const DT = 1 / TICK;
// delay: số nhịp thấy chậm; read: số nhịp để biết đòn của chính mình đã trúng (đoán trước được nên nhanh hơn); miss: mét ngắm lệch; dodge: tỉ lệ chịu né; combo: số chiêu nối tiếp; think: nghỉ giữa hai chiêu.
// Mốc đo bằng người giả lập trong test/level.test.js: người mới thắng phần lớn trận ở Dễ, khoảng một nửa ở Vừa; người quen tay thắng khoảng 40% ở Khó.
// Mục theo nhân vật ghi đè số chung, để năm đối thủ khó ngang nhau ở mọi mức (Họa Sư hồi chiêu lâu nên cần né khá hơn).
export const LEVELS = {
  de: { delay: 33, read: 30, miss: 3, dodge: 0.1, combo: 1, think: 79, thuy: { think: 66 }, hoa: { dodge: 0.32, think: 70 }, ho: { dodge: 0.2, think: 71 }, giong: { dodge: 0.3, think: 44 }, son: { dodge: 0.45, think: 46 } },
  vua: { delay: 32, read: 24, miss: 2.4, dodge: 0.1, combo: 1, think: 51, thuy: { think: 40 }, hoa: { dodge: 0.32, think: 44 }, ho: { dodge: 0.2, think: 53 }, giong: { dodge: 0.3, think: 28 }, son: { dodge: 0.47, think: 28 } },
  kho: { delay: 19, read: 14, miss: 0.9, dodge: 0.36, combo: 3, think: 22, hoa: { dodge: 0.52, think: 24 }, ho: { dodge: 0.48, think: 18 }, giong: { dodge: 0.45, think: 20 }, son: { dodge: 0.48, think: 20 } },
  cuc: { delay: 13, read: 12, miss: 0.5, dodge: 0.48, combo: 5, think: 12, giong: { think: 18 } },
};

const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// level là tên mức hoặc một bộ số riêng (để giả lập người chơi khi đo độ khó).
// Bot bấm phím như người. Nó chỉ thấy địch qua ảnh chụp cũ `delay` nhịp, còn thân mình thì biết ngay.
export function createBot(level, seed) {
  const T = LEVELS[level] ?? level, rnd = random(seed); let L = T;
  let seen, wait, chain, turn, turnT, roll, err, guess, holdX, lastKey;
  const reset = () => { seen = []; wait = 20 + rnd() * 30; chain = 0; turn = rnd() < 0.5 ? 1 : -1; turnT = 60; roll = new Map(); err = [0, 0]; guess = 1; holdX = 0; lastKey = null; };
  reset();

  const snap = (m, i) => {
    const e = m.f[1 - i], R = e.force?.ride && e.force, to = R && carry(R, 1); if (R?.kind === 'nova') for (const [k, c] of [[0, R.x], [2, R.z]]) to[k] += (to[k] - c) * 2.2; // R: địch đang bị V của mình giữ, nhắm sẵn vào chỗ sẽ rơi; sao nổ còn hất ra thêm hơn bốn mét
    return {
      ...(R ? { x: to[0], y: 0, z: to[2], vx: 0, vz: 0, stun: R.t + kitOf(m.f[i]).v.stun * RULES.stunDecay, up: R.t } : { x: e.x, y: e.y, z: e.z, vx: e.vx, vz: e.vz, stun: e.stun, up: 0 }), id: e.id, ride: e.ride, ground: e.ground, invuln: e.invuln, act: e.act && { key: e.act.key, t: e.act.t, id: m.tick - e.act.t, dir: e.act.dir, flat: e.act.flat, to: e.act.to, spot: e.act.spot },
      shots: m.shots.filter((s) => s.by !== i).map((s) => ({ ...s })), zones: m.zones.filter((q) => q.by !== i).map((q) => ({ ...q })),
    };
  };
  const willing = (id) => { if (!roll.has(id)) roll.set(id, rnd() < L.dodge); return roll.get(id); };

  // Tìm mối nguy gần nhất: { dx, dz: hướng thoát, t: giây còn lại, jump, walk }
  function danger(me, o, foeId) {
    const late = L.delay * DT; let worst = null;
    const add = (id, d) => { if (willing(id) && (!worst || d.t < worst.t)) worst = d; };
    for (const s of o.shots) {
      if (s.kind === 'lob' || s.on || s.stay) continue; // ngựa sắt đang đứng đợi thì chưa hại ai
      const x = s.x + s.vx * late, z = s.z + s.vz * late, v = Math.hypot(s.vx, s.vz) || 1, ux = s.vx / v, uz = s.vz / v, dx = me.x - x, dz = me.z - z, along = dx * ux + dz * uz, lat = dx * -uz + dz * ux, t = along / v;
      if (t < -0.05 || t > 0.9) continue;
      if (s.kind === 'wave') { if (Math.abs(lat) < s.r + 0.6 && me.y < 1) add(s.id, { t, jump: true }); } else if (Math.abs(lat) < s.r + 0.95) { const k = lat >= 0 ? 1 : -1; add(s.back ? `b${s.id}` : s.id, { t, dx: -uz * k, dz: ux * k, parry: PARRY.includes(s.kind) }); }
    }
    for (const q of o.zones) {
      const dx = me.x - q.x, dz = me.z - q.z, l = Math.hypot(dx, dz) || 1, need = q.r + 0.6 - l; if (need <= 0) continue;
      if (q.kind === 'blaze') { if ((dx * q.sx + dz * q.sz) / l > 0.8) { const k = dx * -q.sz + dz * q.sx >= 0 ? 1 : -1; add(q.id, { t: 0.15, dx: -q.sz * k, dz: q.sx * k, walk: l > q.r - 2 }); } }
      else if (['whale', 'dragon', 'bamboo', 'tusk', 'cage'].includes(q.kind)) { const t = (q.delay - q.t) * DT - late; if (t > -0.05) add(q.id, { t, dx: dx / l, dz: dz / l, walk: need / 7 < t }); }
      else if (q.kind === 'whirl') add(q.id, { t: 0.15, dx: dx / l, dz: dz / l, walk: false });
      else if (q.kind === 'field') add(q.id, { t: 0.6, dx: dx / l, dz: dz / l, walk: true });
    }
    const a = o.act;
    const spot = (id, p, r, t) => { const dx = me.x - p.x, dz = me.z - p.z, l = Math.hypot(dx, dz) || 1, need = r + 0.8 - l; if (need > 0) add(id, { t, dx: dx / l, dz: dz / l, walk: need / 7 < t }); };
    if (a?.key === 'c' && foeId === 'giong' && a.to) spot(`c${a.id}`, a.to, kitOf(o).c.r, (kitOf(o).c.time - a.t) * DT - late);
    if (a?.key === 'c' && foeId === 'giong' && !a.to) spot(`c${a.id}`, o, KITS.giong.c.r + 1, (KITS.giong.c.time - a.t) * DT - late); // đang múa giáo tới thì lùi ra
    if (a?.key === 'c' && foeId === 'son' && a.flat) { // ngựa đang phi thẳng tới thì tránh sang bên
      const dx = me.x - o.x, dz = me.z - o.z, along = dx * a.flat[0] + dz * a.flat[1], lat = dx * -a.flat[1] + dz * a.flat[0], k = lat >= 0 ? 1 : -1; if (along > 0 && Math.abs(lat) < 2.6) add(`c${a.id}`, { t: along / KITS.son.c.speed - late, dx: -a.flat[1] * k, dz: a.flat[0] * k });
    }
    if (a?.key === 'f' && foeId === 'son' && a.spot) spot(`f${a.id}`, a.spot, KITS.son.f.r, (RULES.ult.wind + KITS.son.f.delay - a.t) * DT - late);
    if (a?.key === 'f' && foeId === 'hoa' && a.dir) {
      const dx = me.x - o.x, dz = me.z - o.z, side = dx * -a.dir[2] + dz * a.dir[0], k = side >= 0 ? 1 : -1, l = Math.hypot(a.dir[0], a.dir[2]) || 1;
      add(`f${a.id}`, { t: (RULES.ult.wind - a.t) * DT - late, dx: (-a.dir[2] * k) / l, dz: (a.dir[0] * k) / l });
    }
    if (a?.key === 'v' && foeId === 'ho') { const dx = me.x - o.x, dz = me.z - o.z, l = Math.hypot(dx, dz) || 1, need = KITS.ho.v.r + 0.8 - l; if (need > 0) { const t = (KITS.ho.v.wind - a.t) * DT - late; add(`v${a.id}`, { t, dx: dx / l, dz: dz / l, walk: need / 7 < t }); } }
    return worst;
  }

  // Điểm cho từng chiêu theo tình huống; cao nhất thì tung
  function options(me, d, st, foe, m, i) {
    const k = kitOf(me), up = (key) => (key === 'f' ? canUlt(me) : me.cd[key] <= 0), S = {};
    const mine = (kind, x, z, r) => m.zones.some((q) => q.by === i && q.kind === kind && Math.hypot(q.x - x, q.z - z) < r);
    if (d < 3.7) S.atk = st > 0.05 ? 2.4 : 1.4;
    if (me.id === 'thuy') {
      if (up('z') && d < 26) S.z = st > 0 ? 1.9 : 1.15;
      if (up('x') && d < 17) S.x = st > 0.2 ? 2.1 : 1.3;
      if (up('c') && d > 3.5 && d < 11) S.c = st > 0.15 ? 2.0 : 0.95;
      if (up('v') && d < 19) S.v = st > 0.45 || mine('whirl', foe.x, foe.z, 4) ? 4 : 0.85;
      if (up('f') && d < 20) S.f = st > 0.4 && d < 9 ? 5 : foe.ground && d < 7 ? 0.9 : 0;
    } else if (me.id === 'hoa') {
      if (up('z') && d < k.z.range - 0.6) S.z = st > 0 ? 2.9 : 2;
      if (up('x') && d < 21) S.x = mine('pool', foe.x, foe.z, k.x.r - 0.5) ? 0.6 : 1.3;
      if (up('c')) S.c = mine('pool', foe.x, foe.z, k.c.r) ? 2.3 : d > 12 && d < 20 ? 0.9 : 0;
      if (up('v') && d < 21) S.v = st > 0.5 ? 4 : mine('pool', foe.x, foe.z, k.x.r) ? 1.8 : 0.75;
      if (up('f') && d < 27) S.f = st > 0.3 ? 5 : d < 6 ? 0.75 : 0;
    } else if (me.id === 'giong' && me.ride) { // trên lưng ngựa cháy: áp sát quật tre, lửa sắp tàn thì tìm lúc phóng ngựa
      if (d < k.atk) S.atk = st > 0.05 ? 2.4 : 1.4;
      if (up('z') && d < k.z.range - 0.4) S.z = st > 0 ? 2.6 : 1.8;
      if (up('x') && d < 9.5) S.x = st > 0.15 ? 2 : 1.2;
      if (up('c') && d > 3.5 && d < 15) S.c = st > 0.25 ? 2.1 : 1.15;
      if (up('v') && d < 14.5) S.v = st > 0.45 ? 4 : 0.85;
      if (up('f') && d < 24) S.f = st > 0.3 ? 5 : me.ride < 70 ? 3.4 : d < 9 ? 1.2 : 0;
    } else if (me.id === 'giong') {
      const h = out(m, i), tip = d > k.z.range - k.z.tip && d < k.z.range;
      if (up('z') && d < k.z.range) S.z = (tip ? 2 : 1.3) + (st > 0 ? 0.8 : 0); // nhắm cho trúng mũi giáo
      if (h) { const vx = me.x - h.x, vz = me.z - h.z, l = Math.hypot(vx, vz) || 1, q = ((foe.x - h.x) * vx + (foe.z - h.z) * vz) / l; if ((h.stay || h.t > 14) && q > 1 && q < l && Math.abs((foe.x - h.x) * vz - (foe.z - h.z) * vx) / l < k.x.r + 0.7) S.x = 2.6; } // địch đứng giữa ngựa và mình thì gọi ngựa về
      else if (up('x') && d < k.x.range - 2) S.x = st > 0.15 ? 2.1 : 1.35;
      if (up('c') && d < 8) S.c = st > 0.25 ? 1.9 : 1.1;
      if (up('v') && d < k.v.range - 1) S.v = st > 0.25 ? 4 : d < 13 ? 1.2 : 0.85;
      if (up('f')) S.f = st > 0.3 || d > 8 ? 4.5 : 1.6; // lên ngựa càng sớm càng lợi, chỉ sợ bị ngắt lúc đứng gọi lửa
    } else if (me.id === 'son') {
      if (up('z') && d < 22) S.z = st > 0 ? 1.9 : 1.2;
      if (up('x') && d < 19) S.x = st > 0.2 ? 2.1 : 1.25;
      if (up('c') && d > 3.5 && d < 13) S.c = st > 0.15 ? 2 : 0.95;
      if (up('v') && d < 19.5) S.v = st > 0.5 ? 4 : 0.85;
      if (up('f') && d < 17) S.f = st > 0.55 ? 5 : d < 5 ? 0.75 : 0;
    } else {
      const caught = mine('field', foe.x, foe.z, k.x.r);
      if (up('z') && d < 24) S.z = st > 0 ? 1.8 : 1.2;
      if (up('x') && d < 17) S.x = 1.35;
      if (up('c')) S.c = d > 3 && d < 11 ? (caught || st > 0.2 ? 2.2 : up('v') ? 1.25 : 0.9) : 0; // vừa là đòn chém xuyên, vừa để áp sát mà tung Siêu Tân Tinh
      if (up('v') && d < 7) S.v = st > 0.6 ? 4 : caught && d < 6 ? 2.4 : d < 5 ? 1.1 : 0;
      if (up('f') && d < 20) S.f = st > 0.4 && d < 9 ? 5 : caught && d < 7 ? 2.6 : d < 4 ? 0.8 : 0;
    }
    return S;
  }

  // Thời gian từ lúc bấm tới lúc đòn chạm, để ngắm đón đầu
  function lead(me, key, d) {
    const k = kitOf(me)[key], id = me.id; if (key === 'atk') return 0.08;
    if (key === 'f') return 0.5 + (k.speed ? d / k.speed : k.time ? (k.time * DT * d) / k.range : (k.delay ?? 0) * DT);
    if (id === 'giong' && key === 'c') return me.ride ? k.time * DT : 0.15;
    if (k.speed) return (k.wind ?? 0) * DT + d / k.speed;
    if (id === 'hoa' && key === 'x') return 0.5 + d * 0.022;
    return ((k.wind ?? 0) + (k.delay ?? 0)) * DT;
  }

  return function think(m, i) {
    const input = idle(), me = m.f[i], foeId = m.f[1 - i].id;
    if (m.phase === 'cut') return input;
    L = { ...T, ...T[me.id] };
    if (m.phase !== 'fight') { if (seen.length) reset(); return input; }
    seen.push(snap(m, i)); if (seen.length <= L.delay) return input;
    if (seen.length > L.delay + 1) seen.shift();
    const o = seen[0], late = L.delay * DT, st = (seen[seen.length - 1 - L.read].stun - L.read) * DT, d0 = st > 0 ? 0.3 : 0.85;
    const foe = { x: o.x + o.vx * late * d0, y: o.y, z: o.z + o.vz * late * d0, ground: o.ground };
    let dx = foe.x - me.x, dz = foe.z - me.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    if (roll.size > 60) roll.clear();
    if (wait > 0) wait--;
    if (st <= 0 && wait <= 0) chain = 0;

    // Đi lại: giữ khoảng cách hợp nhân vật, chạy vòng, tránh rìa
    if (--turnT <= 0) { turn = -turn; turnT = 35 + rnd() * 80; }
    const ready = (k) => me.cd[k] <= 0;
    // Thủy Tinh đứng ngoài tầm Siêu Tân Tinh, Hố Đen chờ ở rìa tầm hút của nó, Họa Sư đứng giữa tầm Song Hổ để địch khó lùi ra kịp, Thánh Gióng đứng vừa tầm mũi giáo, Sơn Tinh đứng ngoài Song Hổ và ngoài tầm Gióng nhảy tới. Gặp Thánh Gióng thì ai cũng đứng ngoài tầm giáo
    let pref = me.id === 'thuy' ? 12.4 : me.id === 'hoa' ? (foeId === 'giong' ? 12 : ready('z') || ready('c') ? 6 : 12) : me.id === 'giong' ? (me.ride ? 5 : 7.4) : me.id === 'son' ? { hoa: 11.8, giong: 14 }[foeId] ?? 8 : foeId === 'giong' ? (ready('v') ? 5 : 11.5) : ready('v') ? 7.3 : 10;
    if (st > 0.15) pref = 2.6;
    const pull = Math.max(-1, Math.min(1, (d - pref) * 0.3)), strafe = st > 0.15 ? 0.1 : 0.85;
    let wx = dx * pull - dz * turn * strafe, wz = dz * pull + dx * turn * strafe;
    const rr = Math.hypot(me.x, me.z); if (rr > 24) { wx -= (me.x / rr) * (rr - 24) * 0.4; wz -= (me.z / rr) * (rr - 24) * 0.4; }

    if (rnd() < 0.006) input.jump = !me.prev.jump;

    // Né
    const w = me.stun > 0 ? null : danger(me, o, foeId);
    if (w) {
      if (w.jump) { if (w.t < 0.26) input.jump = !me.prev.jump; } else {
        wx = w.dx; wz = w.dz;
        if (!w.walk && w.t < 0.2 && me.dashes > 0 && !me.act) input.dash = !me.prev.dash;
      }
    }
    const l = Math.max(1, Math.hypot(wx, wz)); input.yaw = 0; input.side = wx / l; input.fwd = -wz / l;

    // Ra chiêu
    let key = me.act?.key ?? null;
    if (!key && me.stun <= 0 && !me.force && o.invuln * DT - late <= 0 && !(w && !w.walk && w.t < 0.25)) {
      const combo = st > 0 && chain < L.combo;
      if (wait <= 0 || combo) {
        const S = options(me, d, st, foe, m, i); let best = 0.8;
        for (const k in S) if (o.up * DT - late <= lead(me, k, d)) { const v = S[k] * (0.8 + rnd() * 0.4); if (v > best) { best = v; key = k; } }
        if (key) {
          chain = st > 0 ? chain + 1 : 1; const e = L.miss * (0.35 + d / 14), a = rnd() * 6.283, q = Math.sqrt(rnd()) * e; err = [Math.cos(a) * q, Math.sin(a) * q]; guess = 0.7 + rnd() * 0.4;
          wait = key === 'atk' ? 2 : L.think + rnd() * L.think; holdX = st > 0.2 ? 0 : rnd() * 40;
          if (key === 'atk') input.atk = true; else input[key] = !me.prev[key];
        }
      }
    }
    if (!me.act && w?.parry && w.t < 0.3 && me.id === 'giong' && !me.ride && me.stun <= 0 && ready('c')) { input.dash = me.prev.dash; input.c = !me.prev.c; lastKey = 'c'; err = [0, 0]; } // múa giáo gạt đạn thay vì né
    if (me.act?.key === 'x' && me.id === 'thuy') input.x = me.act.t < holdX;
    lastKey = key ?? lastKey;

    const t = st > 0 ? 0 : lead(me, lastKey ?? 'atk', d) * guess, ground = lastKey === 'x' || (lastKey === 'v' && (me.id !== 'giong' || me.ride)); // ngọn giáo phóng thì nhắm thân, không nhắm chân
    input.aim = { x: foe.x + o.vx * t + err[0], y: ground ? foe.y : foe.y + 0.9, z: foe.z + o.vz * t + err[1] };
    return input;
  };
}
