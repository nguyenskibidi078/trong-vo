import { KITS, RULES, TICK } from './data.js';
import { clampArena } from './arena.js';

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

const strike = (m, by, test, spec) => m.later.push(() => { const d = m.f[1 - by]; return test(d) ? { by, spec: typeof spec === 'function' ? spec(d) : spec } : null; });
const shot = (m, by, s) => m.shots.push({ id: m.nextId++, by, t: 0, ...s });
const zone = (m, by, s) => m.zones.push({ id: m.nextId++, by, t: 0, ...s });
const chest = (f, d) => ({ x: f.x + d[0] * 0.6, y: f.y + 1.2 + d[1] * 0.6, z: f.z + d[2] * 0.6 });
const flight = (k) => Math.round((k.range / k.speed) * TICK);

export function startSkill(m, i, key) {
  const f = m.f[i], k = KITS[f.id][key];
  if (key === 'f') { if (f.rage < RULES.rageMax) return; f.rage = RULES.rageMax / 2; f.stats.ults++; } // trúng thì mất nốt nửa còn lại
  else { if (f.cd[key] > 0) return; f.cd[key] = k.cd; }
  f.stats.casts[key]++;
  f.act = { key, t: 0, n: 0 };
  if (f.id === 'ho' && key === 'v') f.act.armor = true;
  m.events.push({ t: 'cast', by: i, key, x: f.x, y: f.y, z: f.z });
}

const fire = (m, i, more) => m.events.push({ t: 'fire', by: i, key: m.f[i].act.key, x: m.f[i].x, y: m.f[i].y, z: m.f[i].z, ...more });

// Phần gồng chung của chiêu F: hướng khoá lại 0,2 giây trước khi tung
function ultWind(f, a) {
  const { wind, lock } = RULES.ult;
  if (a.t <= wind - lock || !a.dir) { a.dir = aimDir(f); a.flat = flatDir(f); }
  return a.t >= wind;
}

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
    v(m, i, a, f, k) { if (a.t < k.wind) return false; zone(m, i, { kind: 'serpent', ...aimGround(f, k.range), r: k.r, delay: k.delay, life: k.delay + 45 }); fire(m, i); return true; },
    f(m, i, a, f, k) {
      if (!ultWind(f, a)) return false;
      shot(m, i, { kind: 'wave', x: f.x, y: 0, z: f.z, vx: a.flat[0] * k.speed, vy: 0, vz: a.flat[1] * k.speed, r: k.half, life: flight(k) }); fire(m, i); return true;
    },
  },
  hoa: {
    z(m, i, a, f, k) {
      if (a.t < k.wind || (a.t - k.wind) % k.gap) return false;
      strike(m, i, (d) => arc(f, d, k.range, k.cos), (d) => ({ dmg: k.dmg, stun: k.stun, push: away(d, f.x, f.z, k.push), key: 'z' }));
      m.events.push({ t: 'arc', by: i, x: f.x, y: f.y, z: f.z, yaw: f.yaw, n: a.n }); fire(m, i, { n: a.n }); return ++a.n >= k.n;
    },
    x(m, i, a, f, k) {
      if (a.t < k.wind) return false;
      const p = aimGround(f, k.range), y0 = f.y + 1.3, T = 0.35 + Math.hypot(p.x - f.x, p.z - f.z) * 0.022, life = Math.round(T * TICK), t = life * DT;
      shot(m, i, { kind: 'lob', x: f.x, y: y0, z: f.z, vx: (p.x - f.x) / t, vy: (p.y - y0 + 0.5 * G * t * t) / t, vz: (p.z - f.z) / t, r: 0.4, life, to: p }); fire(m, i); return true;
    },
    c(m, i, a, f, k) {
      if (a.t === 1) {
        let best = null, bd = Infinity;
        for (const q of m.zones) if (q.kind === 'pool' && q.by === i) { const d = Math.hypot(q.x - f.aim.x, q.z - f.aim.z); if (d < bd) { bd = d; best = q; } }
        a.to = best && { x: best.x, y: best.y, z: best.z }; f.iframes = k.time + 1; fire(m, i);
        const d = flatDir(f), v = k.dist / ((k.time - 1) * DT);
        f.force = a.to ? { vx: 0, vy: 0, vz: 0, t: k.time - 1 } : { vx: d[0] * v, vy: 0, vz: d[1] * v, t: k.time - 1 };
      }
      if (a.t < k.time) return false;
      if (a.to) {
        f.x = a.to.x; f.y = a.to.y; f.z = a.to.z; f.vx = f.vy = f.vz = 0; clampArena(f);
        strike(m, i, (d) => Math.hypot(d.x - f.x, d.z - f.z) < k.r + RULES.body && Math.abs(d.y - f.y) < 2.5, (d) => ({ dmg: k.dmg, stun: k.stun, push: away(d, f.x, f.z, 2), key: 'c' }));
        m.events.push({ t: 'emerge', by: i, x: f.x, y: f.y, z: f.z });
      }
      return true;
    },
    v(m, i, a, f, k) { if (a.t < k.wind) return false; zone(m, i, { kind: 'seal', ...aimGround(f, k.range), r: k.r, delay: k.delay, life: k.delay + 60 }); fire(m, i); return true; },
    f(m, i, a, f, k) {
      if (!ultWind(f, a)) return false;
      const o = { x: f.x, y: f.y + 1.2, z: f.z }, u = a.dir;
      strike(m, i, (d) => [0.3, 0.9, 1.5].some((h) => {
        const px = d.x - o.x, py = d.y + h - o.y, pz = d.z - o.z, t = Math.min(k.range, Math.max(0, px * u[0] + py * u[1] + pz * u[2]));
        return Math.hypot(px - u[0] * t, py - u[1] * t, pz - u[2] * t) < k.half + RULES.body;
      }), { ult: true, key: 'f' });
      m.events.push({ t: 'line', by: i, ...o, dir: u, len: k.range }); fire(m, i); return true;
    },
  },
  ho: {
    z(m, i, a, f, k) {
      if (a.t < k.wind) return false;
      const d = aimDir(f); shot(m, i, { kind: 'meteor', ...chest(f, d), vx: d[0] * k.speed, vy: d[1] * k.speed, vz: d[2] * k.speed, r: k.r, life: flight(k), dmg: k.dmg, stun: k.stun, push: k.push }); fire(m, i); return true;
    },
    x(m, i, a, f, k) { if (a.t < k.wind) return false; zone(m, i, { kind: 'field', ...aimGround(f, k.range), r: k.r, delay: 0, life: k.life }); fire(m, i); return true; },
    c(m, i, a, f, k) {
      if (a.t < k.wind) return false;
      const d = aimDir(f), e = m.f[1 - i], on = Math.hypot(f.aim.x - e.x, f.aim.z - e.z) < 1.2 && Math.abs(f.aim.y - e.y - 0.9) < 1.5; // ngắm vào người địch thì chém xuyên qua, dừng sau lưng họ
      const l = Math.min(k.dist, Math.hypot(f.aim.x - f.x, f.aim.y - f.y, f.aim.z - f.z) + (on ? 2 : 0)), from = { x: f.x, y: f.y, z: f.z };
      f.x += d[0] * l; f.y = Math.max(0, f.y + d[1] * l); f.z += d[2] * l; f.vy = 0; clampArena(f);
      strike(m, i, (e) => { // ai đứng trên đường rạch thì dính
        const ux = f.x - from.x, uy = f.y - from.y, uz = f.z - from.z, L = ux * ux + uy * uy + uz * uz || 1, t = Math.min(1, Math.max(0, ((e.x - from.x) * ux + (e.y - from.y) * uy + (e.z - from.z) * uz) / L));
        return Math.hypot(e.x - from.x - ux * t, e.z - from.z - uz * t) < k.wide + RULES.body && Math.abs(e.y - from.y - uy * t) < 2;
      }, { dmg: k.dmg, stun: k.stun, key: 'c' });
      m.events.push({ t: 'blink', by: i, from, x: f.x, y: f.y, z: f.z }); fire(m, i); return true;
    },
    v(m, i, a, f, k) {
      if (a.t < k.wind) return false;
      strike(m, i, (d) => bodyDist(d, f.x, f.y + 1, f.z) < k.r, (d) => ({ dmg: k.dmg, stun: k.stun, push: away(d, f.x, f.z, k.push, k.up), key: 'v' }));
      m.events.push({ t: 'collapse', by: i, x: f.x, y: f.y, z: f.z, r: k.r }); fire(m, i); return true;
    },
    f(m, i, a, f, k) {
      if (!ultWind(f, a)) return false;
      const d = a.dir, o = chest(f, d); shot(m, i, { kind: 'void', x: o.x, y: Math.max(o.y, 1), z: o.z, vx: d[0] * k.speed, vy: d[1] * k.speed, vz: d[2] * k.speed, r: k.r, life: flight(k) }); fire(m, i); return true;
    },
  },
};

function arc(f, d, range, cos) {
  const dx = d.x - f.x, dz = d.z - f.z, l = Math.hypot(dx, dz), [x, z] = fwd(f);
  return l < range + RULES.body && Math.abs(d.y - f.y) < 2.2 && (l < 0.9 || (dx * x + dz * z) / l >= cos);
}

export function runAct(m, i, input) {
  const f = m.f[i], a = f.act; a.t++;
  if (a.key === 'atk') {
    const A = RULES.atk; if (a.t < A.wind) return;
    const n = f.chain, last = n === 3, [x, z] = fwd(f);
    strike(m, i, (d) => arc(f, d, A.range, A.cos), { dmg: A.dmg[n], stun: A.stun, push: last ? [x * A.push, 2, z * A.push] : undefined, key: 'atk' });
    f.vx += x * A.lunge[n]; f.vz += z * A.lunge[n]; m.events.push({ t: 'slash', by: i, n, x: f.x, y: f.y, z: f.z });
    f.chain = (n + 1) % 4; f.chainT = last ? 0 : A.reset; f.atkCd = last ? A.gap * 2 : A.gap; f.act = null; return;
  }
  if (ACTS[f.id][a.key](m, i, a, f, KITS[f.id][a.key], input) && f.act === a) f.act = null;
}

export function runShots(m) {
  const X = KITS.ho.x;
  m.shots = m.shots.filter((s) => {
    const d = m.f[1 - s.by]; s.t++;
    if (s.kind === 'lob') s.vy -= G * DT;
    else if (s.kind !== 'wave') for (const q of m.zones) if (q.kind === 'field') {
      const x = q.x - s.x, y = q.y + 1.2 - s.y, z = q.z - s.z, l = Math.hypot(x, y, z); if (l > q.r || l < 0.2) continue;
      const v = Math.hypot(s.vx, s.vy, s.vz), p = (X.bend * v * DT) / l; s.vx += x * p; s.vy += y * p; s.vz += z * p;
      const w = v / (Math.hypot(s.vx, s.vy, s.vz) || 1); s.vx *= w; s.vy *= w; s.vz *= w; // chỉ đổi hướng, không đổi tốc độ
    }
    s.x += s.vx * DT; s.y += s.vy * DT; s.z += s.vz * DT;
    const gone = (why) => { m.events.push({ t: 'gone', by: s.by, kind: s.kind, why, x: s.x, y: s.y, z: s.z }); return false; };

    if (s.kind === 'lob') {
      if (s.t < s.life) return true;
      const k = KITS.hoa.x, p = s.to;
      strike(m, s.by, (e) => Math.hypot(e.x - p.x, e.z - p.z) < k.r + RULES.body && Math.abs(e.y - p.y) < 2, { dmg: k.dmg, stun: k.stun, key: 'x' });
      const mine = m.zones.filter((q) => q.kind === 'pool' && q.by === s.by); if (mine.length >= k.max) m.zones.splice(m.zones.indexOf(mine[0]), 1);
      zone(m, s.by, { kind: 'pool', ...p, r: k.r, delay: 0, life: k.life }); return gone('land');
    }
    if (s.kind === 'wave') {
      const v = Math.hypot(s.vx, s.vz), ux = s.vx / v, uz = s.vz / v, dx = d.x - s.x, dz = d.z - s.z, on = d.iframes <= 0 && d.invuln <= 0;
      if (on && Math.abs(dx * ux + dz * uz) < 0.75 && Math.abs(dx * -uz + dz * ux) < s.r && d.y < KITS.thuy.f.high) { strike(m, s.by, () => true, { ult: true, key: 'f' }); return gone('hit'); }
      return s.t < s.life || gone('end');
    }
    if (s.kind === 'void') s.y = Math.max(s.y, 1);
    const surf = d.id === 'thuy' && d.act?.key === 'c'; // Cưỡi Sóng xuyên qua đạn
    if (!surf && d.iframes <= 0 && d.invuln <= 0 && bodyDist(d, s.x, s.y, s.z) < s.r + RULES.body) {
      const v = Math.hypot(s.vx, s.vz) || 1, p = s.push ?? 0;
      strike(m, s.by, () => true, s.kind === 'void' ? { ult: true, key: 'f' } : { dmg: s.dmg, stun: s.stun, push: p ? [(s.vx / v) * p, 0, (s.vz / v) * p] : undefined, key: 'z' });
      return gone('hit');
    }
    if (s.kind !== 'void' && s.y < 0) return gone('wall');
    if (Math.hypot(s.x, s.z) > RULES.radius + 4) return gone('end');
    return s.t < s.life || gone('end');
  });
}

export function runZones(m) {
  m.zones = m.zones.filter((q) => {
    const d = m.f[1 - q.by], k = KITS[m.f[q.by].id], dx = q.x - d.x, dz = q.z - d.z, l = Math.hypot(dx, dz); q.t++;
    const free = d.iframes <= 0 && d.invuln <= 0;
    const drag = (v) => { if (!free || l < 0.15) return; const p = Math.min(l, v * DT); d.x += (dx / l) * p; d.z += (dz / l) * p; clampArena(d); };
    const land = () => m.events.push({ t: 'land', by: q.by, kind: q.kind, x: q.x, y: q.y, z: q.z, r: q.r });
    const slice = () => m.events.push({ t: 'slice', by: q.by, kind: q.kind, x: q.x, y: q.y, z: q.z, r: q.r });
    const inside = (r, up) => (e) => Math.hypot(q.x - e.x, q.z - e.z) < r + RULES.body * 0.5 && e.y > q.y - 1 && e.y < q.y + up;

    if (q.kind === 'pool') { if (l < q.r && Math.abs(d.y - q.y) < 0.6) d.slow = k.x.slow; }
    else if (q.kind === 'field') {
      if (Math.hypot(dx, q.y + 1.2 - d.y - 0.9, dz) < q.r) { drag(k.x.pull); if (q.t % k.x.every === 0) { strike(m, q.by, () => true, { dmg: k.x.dmg, stun: 0, key: 'x' }); slice(); } }
    } else if (q.kind === 'whirl') {
      if (q.t > q.delay && inside(q.r, 2.5)(d)) drag(k.x.pull);
      if (q.t > q.delay && q.t < q.life && (q.t - q.delay) % k.x.every === 0) { strike(m, q.by, inside(q.r * 0.8, 2.5), { dmg: k.x.tick, stun: 0, key: 'x' }); slice(); }
      if (q.t === q.life) { strike(m, q.by, inside(q.r * 0.8, 2.5), { dmg: k.x.dmg, stun: k.x.stun, key: 'x' }); land(); }
    } else if (q.t === q.delay) { // thuồng luồng và ấn triện
      strike(m, q.by, inside(q.r, 5), (e) => ({ dmg: k.v.dmg, stun: k.v.stun, push: [(e.x - q.x) * 0.5, k.v.up, (e.z - q.z) * 0.5], key: 'v' })); land();
    }
    return q.t < q.life;
  });
}
