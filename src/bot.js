import { KITS, RULES, TICK, canUlt, foe as rival, hostile, kitOf } from './sim/data.js';
import { idle } from './sim/match.js';
import { PARRY, across, carry, hole, onKhe, out, prey, ringOf, risen, rod, soul, tower, within } from './sim/skills.js';
import { BOSS, marks, nearest, ringR, standing } from './sim/trum.js';

const DT = 1 / TICK;
// delay: số nhịp thấy chậm; read: số nhịp để biết đòn của chính mình đã trúng (đoán trước được nên nhanh hơn); miss: mét ngắm lệch; dodge: tỉ lệ chịu né; combo: số chiêu nối tiếp; think: nghỉ giữa hai chiêu; near: mét đứng xa thêm (âm là gần lại) trước từng đối thủ; slow: gặp đối thủ này thì nghỉ lâu gấp mấy lần.
// guard: tỉ lệ chịu giơ lên đỡ đòn mà mình không né, sharp: trong số đó mấy phần canh perfect, slip: canh lệch chừng mấy nhịp
// foil: Hồ Ly Tinh vừa trúng đòn thì mấy phần nhớ bấm F phản, wink: bấm sau lúc trúng chừng mấy nhịp (quãng được phép chỉ có nửa giây, bấm chậm là hụt và mất nửa nộ như người chơi)
// Mốc đo bằng người giả lập trong test/level.test.js: người mới thắng phần lớn trận ở Dễ, khoảng một nửa ở Vừa; người quen tay thắng khoảng 40% ở Khó.
// Mục theo nhân vật ghi đè số chung, để tám đối thủ khó ngang nhau ở mọi mức (Họa Sư hồi chiêu lâu nên cần né khá hơn).
export const LEVELS = {
  de: { foil: 0.74, wink: 20, guard: 0.14, sharp: 0.05, slip: 10, delay: 33, read: 30, miss: 3, dodge: 0.1, combo: 1, think: 79, thuy: { think: 66, near: { son: -2.2, loi: -9.2, cao: -1, ly: -4.5 } }, hoa: { dodge: 0.23, think: 92, near: { thuy: -4.2, son: 0.8, cao: -1, ly: -5, loi: -1.5, giong: 5 } }, ho: { dodge: 0.21, think: 88, near: { thuy: 1, giong: 6, ly: -5, son: 2.2 } }, giong: { dodge: 0.3, think: 44, near: { hoa: -6.4, ho: -6, son: 1.2, cao: 1, loi: -1, ly: -6 } }, son: { dodge: 0.36, think: 88, near: { hoa: 3, ho: -2.7, cao: 6.5, ly: -3.5, thuy: 2.5, giong: 1.5 } }, loi: { dodge: 0.33, think: 62, near: { thuy: -2.2, hoa: 0.5, giong: 3.7, son: 4.8, cao: 2.2, ly: 7.5 } }, cao: { miss: 1.6, think: 130, dodge: 0.1, near: { giong: 3, ly: -6.5, hoa: -3, son: -2.5 }, slow: { loi: 0.5, giong: 0.92 } }, ly: { think: 33, dodge: 0.4, miss: 1.3, near: { ho: 3, hoa: 4.8, thuy: 4, loi: 2.5, son: 3.5, cao: 6, giong: 6 }, slow: { loi: 0.97, hoa: 0.965, thuy: 0.94, ho: 0.9, cao: 0.95, son: 1.06 } }, lac: { dodge: 0.24, think: 70, near: { thuy: -1.1, hoa: -4.2, ho: -1.5, giong: -0.02, son: 0.3, loi: 0.36, cao: 0.2, ly: 3 } } },
  vua: { foil: 0.68, wink: 19, guard: 0.22, sharp: 0.1, slip: 8, delay: 30, read: 24, miss: 2.4, dodge: 0.1, combo: 1, think: 51, thuy: { think: 40, near: { giong: -2.8, son: -1.5, loi: -4, cao: -3.5, ly: -8.5, ho: -1.3, hoa: -6 }, slow: { cao: 1.4 } }, hoa: { dodge: 0.25, think: 77, near: { thuy: 6, ho: 0.2, cao: 6, ly: 5.5, son: -0.5, loi: 2.5 } }, ho: { dodge: 0.37, think: 70, near: { thuy: 2.2, hoa: 2.2, giong: -0.5, cao: 6, ly: -5, son: 8.5, loi: 2.5 } }, giong: { dodge: 0.3, think: 28, near: { son: 6, cao: 0.6, hoa: 1.5, thuy: 1 } }, son: { dodge: 0.18, think: 54, near: { giong: -6, hoa: -4.5, ho: -8.5, cao: 2.6, ly: -8, loi: -0.5 } }, loi: { dodge: 0.33, think: 40, near: { thuy: -3, hoa: -3, ho: -3.1, giong: 2.9, cao: 7, ly: 1, son: -1.5 } }, cao: { miss: 1.3, think: 80, dodge: 0.2, near: { hoa: -6, thuy: -3, son: -4.5, giong: 2, loi: 0.3, ho: -6, ly: -8.5 } }, ly: { think: 23, dodge: 0.42, miss: 1.1, near: { thuy: 6.5, ho: 3.5, hoa: 0.5, cao: 8, loi: 5, son: 11.5, giong: 1.5 }, slow: { loi: 0.94, ho: 0.915, son: 0.83, cao: 0.95, thuy: 0.95 } }, lac: { dodge: 0.24, think: 48, near: { thuy: -0.1, hoa: -2.1, ho: -0.5, giong: 0.55, son: 0.5, loi: 0.8, cao: -0.15, ly: 1.2 } } },
  kho: { foil: 0.6, wink: 18, guard: 0.36, sharp: 0.25, slip: 6, delay: 19, read: 14, miss: 0.9, dodge: 0.36, combo: 3, think: 22, thuy: { near: { giong: -5.2, loi: -2.5, cao: -0.5, ho: 1.5 }, slow: { cao: 1.3 } }, hoa: { dodge: 0.34, think: 22, near: { giong: -1.5, thuy: -4, ho: 1.1, son: 2.4, cao: 6, ly: 2.5 } }, ho: { dodge: 0.4, think: 18, near: { giong: 2.8, thuy: -2, cao: -7, ly: 9.5, hoa: -1.5, loi: 2.5 }, slow: { giong: 1.2 } }, giong: { dodge: 0.45, think: 20, near: { hoa: 0.6, son: 6, ly: -7.5, thuy: 1.5 } }, son: { dodge: 0.37, think: 21, near: { loi: -4, cao: 2, hoa: -1, ho: 1.5, giong: -6 } }, loi: { dodge: 0.42, think: 16, near: { hoa: -0.9, giong: 2.6, son: -4.8, cao: 5.5, ly: 5, thuy: -0.5, ho: -2.5 }, slow: { giong: 2.6 } }, cao: { think: 21, dodge: 0.32, near: { ho: 3.5, loi: -0.5, thuy: -2.5, ly: -3, son: 1.5, giong: -1.5, hoa: 6 }, slow: { ho: 1.3, giong: 1.6 } }, ly: { think: 17, dodge: 0.5, near: { thuy: -2.5, ho: -8.5, son: 8.5, loi: 5.5, hoa: -4 }, slow: { thuy: 1.6, hoa: 1.8, giong: 1.25, loi: 0.95, cao: 1.25 } }, lac: { dodge: 0.34, think: 25, near: { thuy: 2.2, hoa: -0.4, ho: 2, giong: 3, son: 6, loi: 4.7, cao: -0.65, ly: 1.5 } } },
  cuc: { foil: 0.54, wink: 18, guard: 0.46, sharp: 0.3, slip: 5, delay: 13, read: 12, miss: 0.5, dodge: 0.48, combo: 5, think: 12, thuy: { near: { hoa: -4.3, ho: 1, giong: -2.6, loi: -1.5, ly: -6, son: -1.5 }, slow: { hoa: 1.6 } }, hoa: { dodge: 0.5, near: { thuy: 0.1, ho: 1.2, cao: 6, ly: 8, loi: -1.5 }, slow: { cao: 2.6, loi: 1.6, ly: 0.7 } }, ho: { dodge: 0.43, think: 13, near: { giong: 3.1, hoa: 1.3, thuy: 0.9, cao: -6.2, ly: 6.5, loi: -1.6 } }, giong: { think: 18, near: { son: -2.1, ly: -6, cao: -3, ho: -2.5, thuy: -1.5, loi: -6 }, slow: { cao: 1.6, son: 2, thuy: 1.6 } }, son: { dodge: 0.37, think: 13, near: { thuy: -2.3, loi: -0.5, giong: 2.5, ho: 1.5, cao: -6 }, slow: { hoa: 2 } }, loi: { think: 15, near: { thuy: -2.2, ho: 2.4, giong: -6, son: -5.9, ly: 5, hoa: -1.5 } }, cao: { think: 14, dodge: 0.38, near: { giong: -5.5, ho: -0.5, hoa: 7.5, ly: 8.5, loi: 1.5, son: 1.5, thuy: -6 }, slow: { ho: 2, ly: 2.6 } }, ly: { think: 17, dodge: 0.44, near: { hoa: 5, son: 6, ho: -2, loi: 3.5, cao: -3.5, thuy: -2, giong: -3 }, slow: { loi: 0.9, hoa: 3.9, thuy: 1.9, giong: 1.6, son: 1.2, ho: 0.72, cao: 0.85 } }, lac: { dodge: 0.52, think: 11, near: { thuy: 6.1, hoa: -0.8, ho: 0.2, giong: 1.8, son: 3, loi: 1.8, cao: -5, ly: 1.55 } } },
};

const SPACE = { hoa: { thuy: 0.8, ho: -0.5, giong: -1.5 }, ho: { thuy: -2.3, hoa: -2.1 }, son: { thuy: 2.4, ho: 2.7, giong: -0.8 } }; // mét đứng xa thêm hay gần lại tuỳ đối thủ, đo bằng tools/balance.mjs

const RAW = ['wave', 'void', 'pyre', 'heaven', 'cage'], HOLDS = { thuy: 'v', ho: 'x', giong: 'v', son: 'c', ly: 'x' }; // RAW: chiêu cuối, đỡ không được. HOLDS: chiêu bắt giữ, đỡ thường vẫn bị cuốn đi

const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// level là tên mức hoặc một bộ số riêng (để giả lập người chơi khi đo độ khó).
// Bot bấm phím như người. Nó chỉ thấy địch qua ảnh chụp cũ `delay` nhịp, còn thân mình thì biết ngay.
export function createBot(level, seed) {
  const T = LEVELS[level] ?? level, rnd = random(seed); let L = T;
  let seen, wait, chain, turn, turnT, roll, err, guess, holdX, lastKey, arms, cover, up, down, veil, snare; // arms: định đỡ từng đòn thế nào, cover: đòn sắp tới mà mình định đỡ, up down: còn mấy nhịp thì giơ, thì hạ, veil: quãng được phản của nhịp trước, snare: còn mấy nhịp thì bấm F phản (âm là không định phản)
  const reset = () => { seen = []; wait = 20 + rnd() * 30; chain = 0; turn = rnd() < 0.5 ? 1 : -1; turnT = 60; roll = new Map(); err = [0, 0]; guess = 1; holdX = 0; lastKey = null; arms = new Map(); cover = null; up = down = veil = 0; snare = -1; };
  reset();

  const snap = (m, i) => {
    const e = m.f[rival(m, i)], R = e.force?.ride && e.force, maw = R?.kind === 'maw', to = R && (maw ? [R.x + R.sx * 6, 0, R.z + R.sz * 6] : carry(R, 1)), p = m.big === undefined ? prey(m, 1 - i) : e.away ? e : nearest(m, m.f[i].x, m.f[i].y, m.f[i].z); // R: địch đang bị chiêu của mình giữ, nhắm sẵn vào chỗ sẽ rơi. p: Họa Sư tàng hình thì chỉ thấy hình nhân
    return {
      ...(R ? { x: to[0], y: 0, z: to[2], vx: 0, vz: 0, stun: R.t + kitOf(m.f[i])[maw ? 'x' : 'v'].stun * RULES.stunDecay, up: R.t } : { x: p.x, y: p.y, z: p.z, vx: p.vx, vz: p.vz, stun: e.fall || e.stun, up: 0 }), id: e.id, ride: e.ride, ground: e.ground, invuln: e.away ? 99 : e.invuln, peril: m.big === undefined ? null : peril(m), guard: e.guard, yaw: e.yaw, charm: e.charm, act: e.act && { key: e.act.key, t: e.act.t, id: m.tick - e.act.t, dir: e.act.dir, flat: e.act.flat, to: e.act.to, at: e.act.at, a: e.act.a, b: e.act.b, go: e.act.go },
      shots: m.shots.filter((s) => hostile(m, s.by, i)).map((s) => ({ ...s })), zones: m.zones.filter((q) => hostile(m, q.by, i)).map((q) => ({ ...q })),
    };
  };
  // Đấu trùm: mọi thứ sắp giáng xuống sân, chụp lại để bot thấy chậm như người
  const peril = (m) => { const b = m.f[m.big], a = b.act; return { marks: marks(m).map((q) => ({ ...q })), haz: m.haz.map((q) => ({ ...q })), run: a?.key === 'huc' && a.t > a.wind && !a.stop ? { x: b.x, z: b.z, yaw: b.yaw, id: a.id } : null, spin: a?.key === 'quat' && a.t > a.wind && !a.pause ? { x: b.x, z: b.z, th: a.th, way: a.way, id: a.id, w: 2.7 / a.slow } : null, coil: a?.key === 'siet' && a.close && a.t > 80 ? { x: a.x, z: a.z, r: ringR(a), id: a.id } : null, spray: a?.key === 'phun' && a.t > a.wind ? { x: b.x, z: b.z, yaw: b.yaw, id: a.id } : null }; };
  const willing = (id) => { if (!roll.has(id)) roll.set(id, rnd() < L.dodge); return roll.get(id); };

  const early = (n) => (n > 8 ? n + 9 : n); // máy không định canh perfect thì giơ sớm hẳn, và thấy muộn quá thì có lúc bỏ lỡ (dud), để người chơi được nới nhịp mà máy không giỏi lên theo
  // Có đỡ đòn này không: null là không, off là giơ lên trước lúc trúng mấy nhịp. Canh perfect thì giơ sát giờ, còn lại giơ sớm cho chắc
  const plan = (id) => { if (!arms.has(id)) { const yes = rnd() < (L.guard ?? 0), fine = rnd() < (L.sharp ?? 0), slip = (rnd() + rnd() + rnd() - 1.5) * 2 * (L.slip ?? 0); arms.set(id, yes ? { off: early(fine ? 5 + slip : 12 + rnd() * 12), dud: !fine && rnd() < 0.4 } : null); } return arms.get(id); };

  // Tìm mối nguy gần nhất: { dx, dz: hướng thoát, t: giây còn lại, jump, walk }
  function danger(me, o, foeId) {
    const late = L.delay * DT; let worst = null, raw = false; cover = null; // raw: đang xét một chiêu cuối
    const add = (id, d) => { if (!raw && !d.walk && (!cover || d.t < cover.t)) { const a = plan(id); if (a) cover = { t: d.t, ...a }; } if (willing(id) && (!worst || d.t < worst.t)) worst = d; };
    for (const s of o.shots) { raw = s.ult || RAW.includes(s.kind);
      if (s.stay) continue; // ngựa sắt đang đứng đợi thì chưa hại ai
      if (s.kind === 'void') { const dx = me.x - s.x, dz = me.z - s.z, l = Math.hypot(dx, dz) || 1; if (l < s.r + 5) add(`${s.id}:${Math.floor(s.t / 80)}`, { t: (l - s.r - 0.6) / 9, dx: dx / l, dz: dz / l, walk: l > s.r + 1.9 }); continue; }
      if (s.kind === 'tiger') { // đoán lúc hổ vồ: còn chạy tới tầm vồ, nép xuống, rồi mới nhảy
        const k = KITS.hoa.z, dx = me.x - s.x, dz = me.z - s.z, l = Math.hypot(dx, dz) || 1, wait = k.crouch + s.n * k.lag; if (s.c > wait + 6 || l > 14) continue;
        const t = (Math.max(0, wait - s.c) * DT) + Math.max(0, l - k.sight) / k.speed + Math.min(l, k.sight) / k.leap - late, side = s.n ? 1 : -1; if (t > -0.05) add(s.id, { t, dx: (-dz / l) * side, dz: (dx / l) * side, walk: false, parry: true }); continue;
      }
      if (s.kind === 'dragon') { // tránh cả thân rồng, nhất là lúc sắp nổ
        const k = KITS.hoa.v; let near = 9, nx = 0, nz = 0; for (let j = 0; j < s.p.length; j += 3) { const dx = me.x - s.p[j], dz = me.z - s.p[j + 2], l = Math.hypot(dx, dz); if (l < near) { near = l; nx = dx / (l || 1); nz = dz / (l || 1); } }
        if (near < k.wide + 1) add(`${s.id}:${s.eye ? 'e' : Math.floor(s.t / 50)}`, { t: s.eye ? (k.eye - s.eye) * DT - late : 0.4, dx: nx, dz: nz, walk: !s.eye }); if (s.eye) continue;
      }
      const x = s.x + s.vx * late, z = s.z + s.vz * late, v = Math.hypot(s.vx, s.vz) || 1, ux = s.vx / v, uz = s.vz / v, dx = me.x - x, dz = me.z - z, along = dx * ux + dz * uz, lat = dx * -uz + dz * ux, t = along / v;
      if (t < -0.05 || t > 0.9) continue;
      if (s.kind === 'wave' || s.kind === 'bolt') { if (Math.abs(lat) < s.r + 0.6 && me.y < 1) add(s.id, { t, jump: true }); } else if (Math.abs(lat) < s.r + 0.95) { const k = lat >= 0 ? 1 : -1; add(s.back ? `b${s.id}` : s.kind === 'cock' && s.n ? `${s.id}:${s.n}` : s.id, { t, dx: -uz * k, dz: ux * k, parry: PARRY.includes(s.kind) }); }
    }
    for (const q of o.zones) { raw = RAW.includes(q.kind);
      const dx = me.x - q.x, dz = me.z - q.z, l = Math.hypot(dx, dz) || 1, need = q.r + 0.6 - l; if (need <= 0) continue;
      if (q.kind === 'blaze') { if ((dx * q.sx + dz * q.sz) / l > 0.8) { const k = dx * -q.sz + dz * q.sx >= 0 ? 1 : -1; add(q.id, { t: 0.15, dx: -q.sz * k, dz: q.sx * k, walk: l > q.r - 2 }); } }
      else if (q.kind === 'whale' || q.kind === 'bamboo') { const t = (q.delay - q.t) * DT - late; if (t > -0.05) add(q.id, { t, dx: dx / l, dz: dz / l, walk: need / 7 < t }); }
      else if (q.kind === 'cloud' || q.kind === 'heaven') { const t = (q.delay - q.t) * DT - late; if (t > -0.05) add(q.id, { t: t < 0.32 ? Math.min(t, 0.15) : t, dx: dx / l, dz: dz / l, walk: t >= 0.32 }); } // còn đang bám theo thì chạy, tới lúc nó đứng lại mới lướt né
      else if (q.kind === 'rain') { if (q.t < q.life - 40) add(`${q.id}:${Math.floor(q.t / 50)}`, { t: q.t < q.delay ? 0.4 : 0.15, dx: dx / l, dz: dz / l, walk: q.t < q.delay - 20 }); }
      else if (q.kind === 'rod') { const t = (q.delay - q.t) * DT - late; if (t > -0.05) add(q.id, { t, dx: dx / l, dz: dz / l, walk: false }); }
      else if (q.kind === 'khe') { const t = (q.delay - q.t) * DT - late; if (t < 1 && t > -0.05 && onKhe(q, me.x, me.z, 0.5)) { const [, , sx, sz] = q.a[2] ?? q.a[0], k = dx * -sz + dz * sx >= 0 ? 1 : -1; add(q.id, { t, dx: -sz * k, dz: sx * k }); } }
      else if (q.kind === 'lo') { const t = (q.delay - q.t) * DT - late; if (t > -0.05) add(q.id, q.on ? { t, dx: me.x / (Math.hypot(me.x, me.z) || 1) * -1, dz: me.z / (Math.hypot(me.x, me.z) || 1) * -1 } : { t, dx: dx / l, dz: dz / l, walk: need / 7 < t }); } // sắt kẹt trong người thì chạy không thoát, chỉ canh đúng lúc nổ mà lướt né
      else if (q.kind === 'whirl') add(q.id, { t: 0.15, dx: dx / l, dz: dz / l, walk: false });
      else if (q.kind === 'eclipse' || q.kind === 'hole') add(q.id, { t: Math.max(0.1, (q.life - q.t) * DT - late), dx: dx / l, dz: dz / l, walk: q.life - q.t > 14 });
      else if (q.kind === 'cage') { const R = ringOf({ ...q, t: Math.min(q.delay, q.t + L.delay) }); if (l < R + 0.5 && q.t + L.delay < q.delay) add(q.id, { t: R - l < 5 ? 0.1 : 0.5, dx: dx / l, dz: dz / l, walk: R - l >= 5 }); }
      else if (q.kind === 'ripple') { const t = (l - KITS.son.v.wave * (q.t * DT + late)) / KITS.son.v.wave; if (t > -0.05 && t < 0.6) add(q.id, { t, jump: true }); }
    }
    if (o.peril) { beware(me, o.peril, add, late, (on) => { raw = on; }); return worst; }
    const a = o.act; raw = a?.key === 'f';
    const spot = (id, p, r, t) => { const dx = me.x - p.x, dz = me.z - p.z, l = Math.hypot(dx, dz) || 1, need = r + 0.8 - l; if (need > 0) add(id, { t, dx: dx / l, dz: dz / l, walk: need / 7 < t }); };
    if (a?.key === 'v' && foeId === 'ly') spot(`v${a.id}`, o, KITS.ly.v.r + 0.6, 0.12); // chín đuôi đang quật thì lùi ra
    if (a?.key === 'c' && foeId === 'giong' && a.to) spot(`c${a.id}`, a.to, kitOf(o).c.r, (kitOf(o).c.time - a.t) * DT - late);
    if (a?.key === 'c' && foeId === 'giong' && !a.to) spot(`c${a.id}`, o, KITS.giong.c.r + 1, (KITS.giong.c.time - a.t) * DT - late); // đang múa giáo tới thì lùi ra
    if (a?.key === 'c' && foeId === 'son' && a.flat) { // ngựa đang phi thẳng tới thì tránh sang bên
      const dx = me.x - o.x, dz = me.z - o.z, along = dx * a.flat[0] + dz * a.flat[1], lat = dx * -a.flat[1] + dz * a.flat[0], k = lat >= 0 ? 1 : -1; if (along > 0 && Math.abs(lat) < 2.6) add(`c${a.id}`, { t: along / KITS.son.c.speed - late, dx: -a.flat[1] * k, dz: a.flat[0] * k });
    }
    if (a?.key === 'c' && foeId === 'loi' && a.t < 12) { const dx = me.x - o.x, dz = me.z - o.z, l = Math.hypot(dx, dz) || 1, k = a.id % 2 ? 1 : -1; if (l < KITS.loi.c.dist + 1) add(`c${a.id}`, { t: 0.1, dx: (-dz / l) * k, dz: (dx / l) * k }); } // vừa thấy gồng là phải né ngay
    if (foeId === 'lac' && a && 'cvf'.includes(a.key)) { // lao thẳng hoặc chém thẳng trước mặt: tránh sang bên
      const q = a.flat ?? [-Math.sin(o.yaw), -Math.cos(o.yaw)], K = KITS.lac, dx = me.x - o.x, dz = me.z - o.z, along = dx * q[0] + dz * q[1], lat = dx * -q[1] + dz * q[0], k = lat >= 0 ? 1 : -1, R = a.key === 'c' ? K.c.dist + 1 : a.key === 'v' ? K.v.range + 1.2 : K.f.range + 1;
      if (along > 0 && along < R && Math.abs(lat) < (a.key === 'v' ? 2.4 : 2.2)) add(`${a.key}${a.id}`, { t: a.key === 'f' ? (RULES.ult.wind - a.t) * DT + along / K.f.speed - late : a.key === 'c' ? 0.1 : 0.15, dx: -q[1] * k, dz: q[0] * k });
    }
    if (a?.key === 'f' && foeId === 'cao' && a.flat) { // sắp có vạn mũi tên xòe ra: canh lướt né đúng lúc, ở gần thì lách ra sau lưng
      const dx = me.x - o.x, dz = me.z - o.z, l = Math.hypot(dx, dz) || 1, side = dx * -a.flat[1] + dz * a.flat[0], k = side >= 0 ? 1 : -1; if (l < KITS.cao.f.range + 1 && (dx * a.flat[0] + dz * a.flat[1]) / l > KITS.cao.f.cos - 0.04) add(`f${a.id}`, { t: (RULES.ult.wind + KITS.cao.f.delay - a.t) * DT - late, dx: -a.flat[1] * k, dz: a.flat[0] * k });
    }
    if (a?.key === 'f' && foeId === 'hoa' && a.a && a.b) { // nét bút sẽ chém qua hai chỗ ngắm
      const q = across(o, a.a, a.b), side = (me.x - q.x) * -q.sz + (me.z - q.z) * q.sx, k = side >= 0 ? 1 : -1; if (Math.abs(side) < KITS.hoa.f.half + 0.7) add(`f${a.id}`, { t: (RULES.ult.wind + KITS.hoa.f.delay - a.t) * DT - late, dx: -q.sz * k, dz: q.sx * k });
    }
    if (a?.key === 'c' && foeId === 'hoa' && a.to) spot(`c${a.id}`, a.to, KITS.hoa.c.r, (KITS.hoa.c.dive - a.t + a.at) * DT - late);
    if (a?.key === 'x' && foeId === 'ho' && a.flat) { // đang bị hút thì chạy ngang ra khỏi luồng
      const dx = me.x - o.x, dz = me.z - o.z, l = Math.hypot(dx, dz) || 1, side = dx * -a.flat[1] + dz * a.flat[0], k = side >= 0 ? 1 : -1; if (l < KITS.ho.x.range + 1 && (dx * a.flat[0] + dz * a.flat[1]) / l > KITS.ho.x.cos - 0.05) add(`x${a.id}`, { t: 0.15, dx: -a.flat[1] * k, dz: a.flat[0] * k, walk: l > 7 });
    }
    return worst;
  }

  // Né đòn của trùm. add: cùng hàm gom mối nguy ở trên
  function beware(me, P, add, late, red) {
    const side = (q, dx, dz) => { const x = me.x - q.x, z = me.z - q.z, lat = x * -dz + z * dx, k = lat >= 0 ? 1 : -1; return { lat: Math.abs(lat), along: x * dx + z * dz, dx: -dz * k, dz: dx * k }; }, out = (q) => { const x = me.x - q.x, z = me.z - q.z, l = Math.hypot(x, z) || 1; return { l, dx: x / l, dz: z / l }; };
    for (const q of P.marks) {
      red(!!q.red); const t = q.left * DT - late; if (t < -0.05 || q.spin) continue;
      if (q.lane) { const s = side(q, q.dx, q.dz), need = q.lane[1] + 0.7 - s.lat; if (need > 0 && s.along > -1.5 && s.along < q.lane[0] + 1) add(q.id, { t, dx: s.dx, dz: s.dz, walk: need / 7 < t }); }
      else if (q.arc || q.disc) { const s = out(q), R = q.arc ? q.arc[0] : q.disc, need = R + 0.7 - s.l; if (need > 0 && (!q.arc || (s.dx * q.dx + s.dz * q.dz) >= q.arc[1] - 0.05)) add(q.id, { t, dx: s.dx, dz: s.dz, walk: need / 7 < t }); }
    }
    red(true); if (P.run) { const s = side(P.run, -Math.sin(P.run.yaw), -Math.cos(P.run.yaw)); if (s.lat < 2.9 && s.along > 0) add(`r${P.run.id}`, { t: s.along / 21 - late, dx: s.dx, dz: s.dz }); }
    red(false); if (P.spray) { const s = side(P.spray, -Math.sin(P.spray.yaw), -Math.cos(P.spray.yaw)), q = out(P.spray); if (q.l < 12.5 && s.along > 0 && s.lat < q.l * 0.6) add(`p${P.spray.id}`, { t: 0.15, dx: s.dx, dz: s.dz }); }
    if (P.spin) { const q = out(P.spin), a = Math.atan2(q.dz, q.dx); let d = ((a - P.spin.th) * P.spin.way) % (Math.PI * 2); if (d < 0) d += Math.PI * 2; const t = d / P.spin.w - late; if (q.l < 16.5 && t > -0.05 && t < 0.8) add(`${P.spin.id}:${P.spin.way}`, { t: t + 0.08, jump: true }); }
    red(true); if (P.coil) { const q = out(P.coil), gap = P.coil.r - q.l; if (gap > -1.6) add(`c${P.coil.id}`, { t: gap < 2.6 ? 0.1 : 0.6, dx: q.dx, dz: q.dz, walk: gap >= 2.6 }); }
    red(false); for (const q of P.haz) { const s = out(q); if (q.kind === 'wave') { const t = (s.l - q.speed * (q.t * DT + late)) / q.speed; if (t > -0.05 && t < 0.6) add(q.id, { t, jump: true }); } else if (q.kind === 'pool' && s.l < BOSS.pool.r + 0.5) add(`${q.id}:${Math.floor(q.t / 60)}`, { t: 0.4, dx: s.dx, dz: s.dz, walk: true }); }
  }

  // Điểm cho từng chiêu theo tình huống; cao nhất thì tung. rash: bot Dễ và Vừa thấy chậm, bấm F cả khi địch còn tỉnh; bot giỏi chờ địch choáng cho khỏi bị ngắt lúc gồng
  function options(me, d, st, foe, m, i) {
    const rash = L.combo < 2, k = kitOf(me), up = (key) => (key === 'f' ? canUlt(me) && !k.f.window : me.cd[key] <= 0), S = {};
    const mine = (kind, x, z, r) => m.zones.some((q) => q.by === i && q.kind === kind && Math.hypot(q.x - x, q.z - z) < r);
    if (d < (me.id === 'cao' ? 17 : me.id === 'ly' ? 3 : 3.7)) S.atk = me.id === 'cao' ? (st > 0.05 ? 1.7 : 1) : st > 0.05 ? 2.4 : 1.4;
    if (me.id === 'thuy') {
      if (up('z') && d < 26) S.z = st > 0 ? 1.9 : 1.15;
      if (up('x') && d < 17) S.x = st > 0.2 ? 2.1 : 1.3;
      if (up('c') && d > 3.5 && d < 11) S.c = st > 0.15 ? 2.0 : 0.95;
      if (up('v') && d < 19) S.v = st > 0.45 || mine('whirl', foe.x, foe.z, 4) ? 4 : 0.85;
      if (up('f') && d < 20) S.f = st > 0.4 && d < 9 ? 5 : foe.ground && d < 7 ? 0.9 : 0;
    } else if (me.id === 'hoa') {
      if (up('z') && d < 22) S.z = st > 0 ? 1.9 : 1.3;
      if (up('x') && d < 17) S.x = st > 0.1 ? 0.9 : 1.35;
      if (up('c') && d > 4 && d < 17) S.c = st > 0.3 ? 1.7 : 1.05;
      if (up('v') && d < 18) S.v = st > 0.35 ? 3.6 : 1.1;
      if (up('f') && d < 23) S.f = rash ? (st > 0.4 ? 5 : d < 9 ? 0.85 : 0) : st > 0.1 ? 5 : 0;
    } else if (me.id === 'giong' && me.ride) { // trên lưng ngựa cháy: áp sát quật tre, lửa sắp tàn thì tìm lúc phóng ngựa
      if (d < k.atk) S.atk = st > 0.05 ? 2.4 : 1.4;
      if (up('z') && d < k.z.range - 0.4) S.z = st > 0 ? 2.6 : 1.8;
      if (up('x') && d < 9.5) S.x = st > 0.15 ? 2 : 1.2;
      if (up('c') && d > 3.5 && d < 15) S.c = st > 0.25 ? 2.1 : 1.15;
      if (up('v') && d < 14.5) S.v = st > 0.45 ? 4 : 0.85;
      if (up('f') && d < 24) S.f = rash ? (st > 0.3 ? 5 : me.ride < 70 ? 3.4 : d < 9 ? 1.2 : 0) : st > 0.15 ? 5 : me.ride < 70 && d < 14 ? 3.4 : 0;
    } else if (me.id === 'giong') {
      const h = out(m, i), tip = d > k.z.range - k.z.tip && d < k.z.range;
      if (up('z') && d < k.z.range) S.z = (tip ? 2 : 1.3) + (st > 0 ? 0.8 : 0); // nhắm cho trúng mũi giáo
      if (h) { const vx = me.x - h.x, vz = me.z - h.z, l = Math.hypot(vx, vz) || 1, q = ((foe.x - h.x) * vx + (foe.z - h.z) * vz) / l; if ((h.stay || h.t > 14) && q > 1 && q < l && Math.abs((foe.x - h.x) * vz - (foe.z - h.z) * vx) / l < k.x.r + 0.7) S.x = 2.6; } // địch đứng giữa ngựa và mình thì gọi ngựa về
      else if (up('x') && d < k.x.range - 2) S.x = st > 0.15 ? 2.1 : 1.35;
      if (up('c') && d < 8) S.c = st > 0.25 ? 1.9 : 1.1;
      if (up('v') && d < k.v.range - 1) S.v = st > 0.25 ? 4 : d < 13 ? 1.2 : 0.85;
      if (up('f')) S.f = st > 0.3 || d > 8 ? 4.5 : 1.6; // lên ngựa càng sớm càng lợi, chỉ sợ bị ngắt lúc đứng gọi lửa
    } else if (me.id === 'son') {
      const walls = m.zones.filter((q) => q.by === i && risen(q)), ux = (foe.x - me.x) / d, uz = (foe.z - me.z) / d, back = walls.some((q) => [2, 4, 6, 8].some((s) => within(q, foe.x + ux * s, foe.z + uz * s, 0.8))) || Math.hypot(foe.x + ux * 8, foe.z + uz * 8) > RULES.radius; // back: sau lưng địch có vách hay vành trống để húc vào
      if (up('z') && d < 26) S.z = st > 0 ? 1.8 : 1.25;
      if (up('x') && d < 16) S.x = st > 0.15 ? 2 : 1.35;
      if (up('c') && d > 2 && d < 12) S.c = (back ? 2.3 : 1.05) + (st > 0.15 ? 0.8 : 0);
      if (up('v') && d < 15) S.v = st > 0.3 ? 2.6 : walls.length ? 1.5 : 1.15;
      if (up('f') && d < 17) S.f = rash ? (st > 0.35 ? 5 : d < 8 ? 1 : 0) : st > 0.2 ? 5 : 0;
    } else if (me.id === 'loi') { // cắm cột gần địch trước, rồi Bổ Sét và Thiên Phạt giật lan qua cột; ấn sét càng nhiều càng nên gọi mây
      const q = rod(m, i), hot = q && Math.hypot(q.x - foe.x, q.z - foe.z) < k.x.wide, n = m.f[rival(m, i)].mark;
      if (up('z') && d < 17) S.z = (st > 0 ? 2 : 1.35) + (hot ? 0.4 : 0);
      if (up('x') && d < 14 && !hot) S.x = st > 0.1 ? 1.9 : 1.4;
      if (up('c') && d > 2.5 && d < 10) S.c = (st > 0.1 ? 2.1 : 1.05) + (hot ? 0.5 : 0);
      if (up('v') && d < 18) S.v = 0.7 + 0.42 * n + (st > 0.4 ? 1.4 : 0) + (hot ? 0.3 : 0);
      if (up('f') && d < 17) S.f = rash ? (st > 0.3 ? 5 : d < 10 ? 1.1 : 0) : st > 0.12 ? 5 : d > 11 ? 0.9 : 0;
    } else if (me.id === 'ly') { // thả lửa hồ trước, địch ngẩn ra thì vòng sau lưng mà cào; đã cào trúng thì lướt tiếp cho đủ ba lần
      if (up('z') && d < 6) S.z = me.pawT > 0 ? 3.4 : st > 0 ? 2.5 : d < 5 ? 1.5 : 0;
      if (up('x') && !foe.lone && d < 14.5) S.x = st > 0.1 ? 0.5 : 1.55;
      if (up('c') && !foe.lone && d < 6.4) S.c = st > 0.1 ? 2.3 : d < 5.2 ? 1.75 : 1;
      if (up('v') && d < 3.3) S.v = st > 0.2 ? 2.7 : 1.3;
    } else if (me.id === 'lac') { // ném sắt rồi hóa rồng áp sát, đã kề thì chém liên hồi cho hình xăm sáng
      const far = me.rong > 0 ? k.xam.far : 1; if (d < 3.4 * far) S.atk = st > 0.05 ? 2.4 : 1.5;
      if (up('z') && d < 4.8 * far) S.z = st > 0 ? 2.5 : 1.6;
      if (up('x') && d < 16) S.x = st > 0.1 ? 1.7 : d > 5 ? 1.5 : 1.1;
      if (up('c') && d > 2.2 && d < 9) S.c = st > 0.1 ? 2.1 : d > 4 ? 1.55 : 1;
      if (up('v') && d < 4.6 * far) S.v = st > 0.25 ? 3.2 : 1.2;
      if (up('f') && d < 18) S.f = rash ? (st > 0.3 ? 5 : d < 9 ? 1 : 0) : st > 0.12 ? 5 : 0;
    } else if (me.id === 'cao') { // giữ xa mà bắn; dựng tháp rồi đứng xả tên, địch áp sát thì đạp nỏ lùi ra
      const T = tower(m, i);
      if (up('z') && d < 27) S.z = st > 0.1 ? 2.2 : d > 8 ? 1.9 : d > 5 ? 1.1 : 0.3;
      if (up('x') && !T && d < 20) S.x = d > 4 ? 2.1 : 1;
      if (up('c') && d < 13) S.c = d < 6 ? 2.3 : st > 0.15 ? 1.7 : 0.8;
      if (up('v') && d < 21) S.v = st > 0.35 ? 3.2 : 1.15;
      if (up('f') && d < 22) S.f = rash ? (st > 0.3 ? 5 : d < 12 ? 0.9 : 0) : st > 0.1 ? 5 : 0;
    } else {
      const slow = m.zones.some((q) => q.by === i && q.kind === 'eclipse' && Math.hypot(q.x - foe.x, q.z - foe.z) < q.r), g = hole(m, i);
      if (up('z') && d < 10.5) S.z = st > 0 ? 2.1 : 1.4;
      if (up('x') && d < 12) S.x = st > 0.1 || slow ? 2.4 : d < 9 ? 1.35 : 1;
      if (g) { if (g.t > 12) S.c = [g, me].some((p) => Math.hypot(p.x - foe.x, p.z - foe.z) < k.c.r - 0.3) ? 3 : me.hp < 300 && d < 5 ? 1.3 : 0; } else if (up('c') && d > 4 && d < 13) S.c = st > 0.2 ? 1.9 : d > 8 ? 1.6 : 1.05;
      if (up('v') && d < 8) S.v = st > 0.25 ? 3 : 1.25;
      if (up('f') && d < 16) S.f = slow ? 5 : st > 0.5 ? 4 : d < 7 ? 1 : 0;
    }
    if (foe.guard) { S.atk &&= S.atk * 0.8; if (S.f) S.f += 1.2; for (const k of HOLDS[me.id] ?? '') if (S[k]) S[k] += 0.9; } // địch đang thủ thì dùng chiêu cuối và chiêu bắt giữ
    if (m.big !== undefined && me.id !== 'ly' && up('f') && d < 12) S.f = Math.max(S.f ?? 0, 3); // trùm to và chậm, đầy nộ là tung luôn
    return S;
  }

  // Thời gian từ lúc bấm tới lúc đòn chạm, để ngắm đón đầu
  function lead(me, key, d) {
    const k = kitOf(me)[key], id = me.id; if (key === 'atk') return id === 'cao' ? 0.14 + d / KITS.cao.basic.speed : 0.08;
    if (id === 'cao') return { z: d / 54, x: 0, c: 0.08 + d / k.speed, v: 0.9, f: 0.82 }[key];
    if (id === 'lac') return { z: 0.12, x: 0.16 + d / k.speed, c: 0.1 + d / 35, v: 0.2, f: 0.5 + d / k.speed }[key];
    if (id === 'ly') return { z: 0.1, x: 0.2 + d / k.speed, c: 0.15, v: 0.2 }[key];
    if (id === 'hoa') return { z: 0.2, x: 0, c: k.dive * DT, v: 0.12, f: 0.62 }[key];
    if (id === 'ho') return { z: 0.14 + (Math.asin(Math.min(1, Math.max(0, (d - k.near) / (k.far - k.near)))) / Math.PI) * k.life * DT, x: 0.1, c: 0.1, v: 0.3, f: 0.5 }[key];
    if (id === 'loi' && 'vf'.includes(key)) return key === 'v' ? 0.4 : 0.6; // mây và lưỡi tầm sét còn bám theo địch
    if (id === 'son' && 'cf'.includes(key)) return key === 'c' ? 0.15 : 0.4;
    if (key === 'f') return 0.5 + (k.speed ? d / k.speed : (k.delay ?? 0) * DT);
    if (id === 'giong' && key === 'c') return me.ride ? k.time * DT : 0.15;
    if (k.speed) return (k.wind ?? 0) * DT + d / k.speed;
    return ((k.wind ?? 0) + (k.delay ?? 0)) * DT;
  }

  return function think(m, i) {
    const input = idle(), me = m.f[i], foeId = m.f[rival(m, i)].id;
    if (me.down || me.left) return input;
    if (m.phase === 'cut') return input;
    L = { ...T, ...T[me.id] };
    if (m.phase !== 'fight') { if (seen.length) reset(); return input; }
    seen.push(snap(m, i)); if (seen.length <= L.delay) return input;
    if (seen.length > L.delay + 1) seen.shift();
    const o = seen[0], late = L.delay * DT, st = (seen[seen.length - 1 - L.read].stun - L.read) * DT, d0 = st > 0 ? 0.3 : 0.85;
    const foe = { x: o.x + o.vx * late * d0, y: o.y, z: o.z + o.vz * late * d0, ground: o.ground, guard: o.guard > 12 && L.combo > 1 };
    const ghost = me.id === 'ly' && soul(m, i); if (ghost && st <= 0 && Math.hypot(ghost.x - me.x, ghost.z - me.z) < Math.hypot(foe.x - me.x, foe.z - me.z) - 0.8) Object.assign(foe, { x: ghost.x, y: 0, z: ghost.z, lone: true }); // hồn ở gần hơn người thì cào hồn
    const post = foeId === 'cao' && tower(m, rival(m, i)); if (post && st <= 0) { const a = Math.hypot(post.x - me.x, post.z - me.z), b = Math.hypot(foe.x - me.x, foe.z - me.z); if (a < b - 1 && a < 7 && Math.sin(post.id * 91.7) * 0.5 + 0.5 < 0.35 + L.dodge) Object.assign(foe, { x: post.x, y: 0, z: post.z, lone: true }); } // tháp nỏ chắn đường thì đập tháp trước
    let dx = foe.x - me.x, dz = foe.z - me.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    if (roll.size > 60) roll.clear(); if (arms.size > 60) arms.clear();
    if (wait > 0) wait--;
    if (st <= 0 && wait <= 0) chain = 0;

    // Đi lại: giữ khoảng cách hợp nhân vật, chạy vòng, tránh rìa
    if (--turnT <= 0) { turn = -turn; turnT = 35 + rnd() * 80; }
    const ready = (k) => me.cd[k] <= 0;
    // Thủy Tinh đứng xa cho cá bơi, Hố Đen đứng trong tầm trăng quay, Họa Sư đứng xa để hổ và rồng làm việc, Thánh Gióng đứng vừa tầm mũi giáo, Sơn Tinh đứng tầm trung chờ dồn địch vào vách. Gặp Thánh Gióng thì ai cũng đứng ngoài tầm giáo
    let pref = me.id === 'thuy' ? 12.4 : me.id === 'hoa' ? (ready('z') || ready('v') ? 10 : 13) : me.id === 'giong' ? (me.ride ? 5 : 7.4) : me.id === 'son' ? (foeId === 'giong' ? 12.5 : 9) : me.id === 'cao' ? 14 : me.id === 'ly' ? (ready('z') || me.pawT > 0 ? 3.4 : 7) : me.id === 'loi' ? (ready('z') || ready('c') ? 6.5 : 9) : me.id === 'lac' ? (me.rong > 0 || ready('z') || ready('v') ? 4.2 : 7.5) : ready('z') || ready('x') || ready('v') ? (foeId === 'giong' ? 8 : 6.8) : 11.5;
    pref += (SPACE[me.id]?.[foeId] ?? 0) + (L.near?.[foeId] ?? 0); if (st > 0.15 && me.id !== 'cao') pref = 2.6;
    const pull = Math.max(-1, Math.min(1, (d - pref) * 0.3)), strafe = st > 0.15 ? 0.1 : 0.85;
    let wx = dx * pull - dz * turn * strafe, wz = dz * pull + dx * turn * strafe;
    if (me.id === 'ly' && st > 0.2 && d < 7) { const bx = foe.x + Math.sin(o.yaw) * 1.7 - me.x, bz = foe.z + Math.cos(o.yaw) * 1.7 - me.z, q = Math.hypot(bx, bz) || 1; wx = bx / q - dz * 0.4 * turn; wz = bz / q + dx * 0.4 * turn; } // địch đang đơ thì vòng ra sau lưng
    const own = foeId === 'ly' && !me.act && soul(m, rival(m, i)); if (own && own.t > KITS.ly.c.arm - 10 && Math.sin(own.id * 91.7) * 0.5 + 0.5 < 0.3 + L.dodge) { const sx = own.x - me.x, sz = own.z - me.z, q = Math.hypot(sx, sz) || 1; wx = sx / q; wz = sz / q; } // hồn mình bị giật thì chạy lại nhập vào, bot giỏi thì nhớ hơn
    const rr = Math.hypot(me.x, me.z); if (rr > 24) { wx -= (me.x / rr) * (rr - 24) * 0.4; wz -= (me.z / rr) * (rr - 24) * 0.4; }

    const hurt = m.big !== undefined && m.f.find((f, j) => j < m.big && f.down && !f.left); if (hurt) { const x = hurt.x - me.x, z = hurt.z - me.z, q = Math.hypot(x, z) || 1; wx = q > 1.4 ? x / q : 0; wz = q > 1.4 ? z / q : 0; } // đồng đội ngã thì chạy lại cứu
    if (me.veil && !veil) snare = rnd() < (L.foil ?? 0) ? Math.round((L.wink ?? 0) + rnd() * 14) : -1;
    veil = me.veil; if (snare >= 0 && snare-- === 0 && canUlt(me)) input.f = !me.prev.f;

    if (rnd() < 0.006) input.jump = !me.prev.jump;

    // Né
    const w = me.stun > 0 ? null : danger(me, o, foeId);
    if (w) {
      if (w.jump) { if (w.t < 0.26) input.jump = !me.prev.jump; } else {
        wx = w.dx; wz = w.dz;
        if (!w.walk && w.t < 0.2 && me.dashes > 0 && !me.act) input.dash = !me.prev.dash;
      }
    }
    // Đỡ: đòn nào không né thì có khi giơ lên đỡ. Địch đang chém liên hồi ngay trước mặt thì thủ một lúc
    if (up > 0) up--; if (down > 0) down--; const dash = w && !w.walk && me.dashes > 0;
    if (me.stun <= 0 && cover && !dash && cover.t * TICK <= cover.off && !(cover.dud && !me.guard && cover.t * TICK < RULES.block.perfect)) { up = 0; down = Math.max(down, Math.min(30, Math.max(0, cover.t * TICK)) + 5); }
    if (o.act?.key === 'atk' && !o.peril && foeId !== 'cao' && d < (KITS[foeId].atk ?? RULES.atk.range) + 1.4 && down <= 0 && st <= 0) { const a = plan(`a${Math.floor(o.act.id / 50)}`); if (a && !a.used) { a.used = true; up = Math.round(rnd() * 10); down = up + 16 + Math.round(rnd() * 22); } }
    const ward = down > 0 && up <= 0 && !me.act && !input.dash && st <= 0; if (ward) input.block = true;
    if (me.id === 'hoa' && me.act?.key === 'c') { wx = dx; wz = dz; if (!me.act.to && me.act.t > 13 && d < 5.5 - me.act.t * 0.01) input.c = !me.prev.c; } // hạc bay tới trên đầu địch rồi mới bổ xuống
    const l = Math.max(1, Math.hypot(wx, wz)); input.yaw = 0; input.side = wx / l; input.fwd = -wz / l;

    // Ra chiêu
    let key = me.act?.key ?? null;
    if (!key && !ward && me.stun <= 0 && !me.force && o.invuln * DT - late <= 0 && !(w && !w.walk && w.t < 0.25)) {
      const combo = st > 0 && chain < L.combo;
      if (wait <= 0 || combo) {
        const S = options(me, d, st, foe, m, i); let best = 0.8; if (foe.lone) delete S.f;
        for (const k in S) if (o.up * DT - late <= lead(me, k, d)) { const v = S[k] * (0.8 + rnd() * 0.4); if (v > best) { best = v; key = k; } }
        if (key) {
          chain = st > 0 ? chain + 1 : 1; const e = (L.miss + (me.blind > 0 ? 3 : 0)) * (0.35 + d / 14), a = rnd() * 6.283, q = Math.sqrt(rnd()) * e; err = [Math.cos(a) * q, Math.sin(a) * q]; guess = 0.7 + rnd() * 0.4;
          wait = key === 'atk' ? 2 : (L.think + rnd() * L.think) * (L.slow?.[foeId] ?? 1); holdX = st > 0.2 ? 0 : rnd() * 40;
          if (key === 'atk') input.atk = true; else input[key] = !me.prev[key];
        }
      }
    }
    if (!me.act && w?.parry && w.t < 0.3 && me.id === 'giong' && !me.ride && me.stun <= 0 && ready('c')) { input.dash = me.prev.dash; input.c = !me.prev.c; lastKey = 'c'; err = [0, 0]; } // múa giáo gạt đạn thay vì né
    if (me.act?.key === 'x' && me.id === 'thuy') input.x = me.act.t < holdX;
    if (me.act?.key === 'z' && me.id === 'cao') input.z = d > 4.2 && !(w && !w.walk && w.t < 0.6); // địch tới sát, hoặc sắp phải né, thì thôi mà bắn phát chót
    if (me.act?.key === 'v' && me.id === 'lac') input.v = d < KITS.lac.v.range + 0.8 || me.act.n < 2; // địch còn trong tầm thì còn chém, thoát ra rồi thì thả rồng
    if (me.act?.key === 'x' && me.id === 'ho') input.x = d < KITS.ho.x.range; // còn hút được thì còn giữ
    if (me.act?.key === 'v' && me.id === 'hoa') { const s = m.shots.find((q) => q.id === me.act.ride); if (s && s.t > 24) { let near = 9; for (let j = 0; j < s.p.length; j += 3) near = Math.min(near, Math.hypot(s.p[j] - foe.x, s.p[j + 2] - foe.z)); if (near < (s.bit ? 1.7 : 1.1)) input.v = !me.prev.v; } } // địch đang đứng sát thân rồng thì điểm mắt
    if (foeId === 'son' && me.ground && m.zones.some((q) => q.by !== i && risen(q) && within(q, me.x + (wx / l) * 1.1, me.z + (wz / l) * 1.1, 0.6))) input.jump = !me.prev.jump; // vướng vách núi thì nhảy qua
    lastKey = key ?? lastKey;

    const t = st > 0 || foe.lone ? 0 : lead(me, lastKey ?? 'atk', d) * guess, ground = lastKey === 'x' || (lastKey === 'v' && (me.id !== 'giong' || me.ride)); // ngọn giáo phóng thì nhắm thân, không nhắm chân
    input.aim = { x: foe.x + o.vx * t + err[0], y: ground ? foe.y : foe.y + 0.9, z: foe.z + o.vz * t + err[1] };
    return input;
  };
}
