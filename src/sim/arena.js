import { RULES } from './data.js';

export function clampArena(p) {
  const d = Math.hypot(p.x, p.z), max = RULES.radius - RULES.body;
  if (d > max) { p.x *= max / d; p.z *= max / d; }
  return p;
}
