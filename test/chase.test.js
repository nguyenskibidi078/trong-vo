import test from 'node:test';
import assert from 'node:assert/strict';
import { createChase } from '../src/view/chase.js';

test('dịch chuyển xa thì máy quay lướt theo, không nhảy phắt', () => {
  const c = createChase(), to = { x: 0, z: -20 }; c.reset({ x: 0, z: 0 }); c.step({ x: 0, z: 0 }, 1 / 60); let x = 0, z = 0, far = 0;
  for (let i = 0; i < 36; i++) { c.step(to, 1 / 60); const nx = to.x + c.dx, nz = to.z + c.dz; far = Math.max(far, Math.hypot(nx - x, nz - z)); x = nx; z = nz; } assert.ok(far < 5, `nhảy ${far} m một khung`); assert.ok(Math.hypot(c.dx, c.dz) < 0.1);
});
test('chạy hay lướt liền mạch thì máy quay dính sát, không trễ', () => { const c = createChase(), p = { x: 0, z: 0 }; c.reset(p); for (let i = 0; i < 27; i++) { p.z -= 0.45; c.step(p, 1 / 60); } assert.equal(Math.hypot(c.dx, c.dz), 0); });
