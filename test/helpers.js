import { createMatch, idle, step } from '../src/sim/match.js';

// Vào thẳng lúc đang đấu, hai người đứng ở chỗ chỉ định và nhìn nhau
export function fight(a, b, pa = [0, 0, 5], pb = [0, 0, 0]) {
  const m = createMatch(a, b);
  while (m.phase === 'ready') step(m, [idle(), idle()]);
  [pa, pb].forEach(([x, y, z], i) => Object.assign(m.f[i], { x, y, z, vx: 0, vy: 0, vz: 0 }));
  return m;
}
export const at = (f) => ({ x: f.x, y: f.y + 0.9, z: f.z });
// Thao tác nhìn vào địch, giữ các phím cho trước
export const press = (m, i, keys = {}) => ({ ...idle(), aim: at(m.f[1 - i]), ...keys });
export function run(m, n, a = {}, b = {}) {
  const seen = [];
  for (let k = 0; k < n; k++) {
    const pick = (x, i) => press(m, i, typeof x === 'function' ? x(k) : x);
    step(m, [pick(a, 0), pick(b, 1)]);
    seen.push(...m.events);
  }
  return seen;
}
export const tap = (key, extra = {}) => (k) => (k === 0 ? { [key]: true, ...extra } : extra);
