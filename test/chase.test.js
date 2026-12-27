import test from 'node:test';
import assert from 'node:assert/strict';
import { createChase } from '../src/view/chase.js';

const DT = 1 / 60, foe = { x: 0, z: -8 };
const off = (yaw, p, e) => Math.abs(Math.atan2(Math.sin(Math.atan2(p.x - e.x, p.z - e.z) - yaw), Math.cos(Math.atan2(p.x - e.x, p.z - e.z) - yaw)));
// Đứng yên một lúc nhìn góc yaw, dịch chuyển tới `to`, rồi trả về góc nhìn sau `sec` giây
function hop(yaw, to, { sec = 0.6, turn = 0 } = {}) {
  const c = createChase(), from = { x: 0, z: 0 }; c.reset(from); for (let i = 0; i < 5; i++) yaw = c.step(from, foe, false, yaw, DT);
  let far = 0, x = c.dx, z = c.dz; for (let i = 0; i < sec * 60; i++) { yaw = c.step(to, foe, false, yaw + turn, DT); const nx = to.x + c.dx, nz = to.z + c.dz; if (i) far = Math.max(far, Math.hypot(nx - x, nz - z)); else far = Math.hypot(nx, nz); x = nx; z = nz; }
  return { yaw, far, left: Math.hypot(c.dx, c.dz) };
}

test('dịch chuyển ra sau lưng địch thì máy quay tự quay lại thấy địch', () => {
  const to = { x: 0, z: -10 }, { yaw } = hop(0, to); assert.ok(off(yaw, to, foe) < 0.3, `lệch ${off(yaw, to, foe)}`);
});
test('dịch chuyển xa thì máy quay lướt theo, không nhảy phắt', () => {
  const r = hop(0, { x: 0, z: -20 }); assert.ok(r.far < 5, `nhảy ${r.far} m một khung`); assert.ok(r.left < 0.1, `còn tụt ${r.left} m`);
});
test('đang không nhìn địch, hoặc tự xoay chuột đi, thì không giành góc nhìn', () => {
  assert.ok(Math.abs(hop(Math.PI, { x: 0, z: -10 }).yaw - Math.PI) < 1e-9); // quay lưng lại từ trước
  const r = hop(0, { x: 0, z: 3 }, { turn: 0.05 }); assert.ok(Math.abs(r.yaw - 36 * 0.05) < 1e-9); // lùi ra rồi xoay đi chỗ khác
});
test('lướt xuyên qua địch cũng được quay theo', () => {
  const c = createChase(), p = { x: 0.3, z: 0 }; let yaw = 0; c.reset(p); c.step(p, foe, false, yaw, DT);
  for (let i = 0; i < 27; i++) { p.z -= 12 / 27; yaw = c.step(p, foe, true, yaw, DT); } for (let i = 0; i < 30; i++) yaw = c.step(p, foe, false, yaw, DT);
  assert.ok(off(yaw, p, foe) < 0.3, `lệch ${off(yaw, p, foe)}`); assert.equal(Math.hypot(c.dx, c.dz), 0);
});
test('hai cú dịch chuyển liền nhau: cú sau vẫn tìm lại được địch', () => {
  const c = createChase(), a = { x: 0, z: 0 }, b = { x: 0, z: -12 }; let yaw = 0; c.reset(a); for (let i = 0; i < 5; i++) yaw = c.step(a, foe, false, yaw, DT);
  for (let i = 0; i < 33; i++) yaw = c.step(b, foe, false, yaw, DT); assert.ok(off(yaw, b, foe) < 0.2); // vừa quay xong thì lại nhảy về chỗ cũ
  for (let i = 0; i < 36; i++) yaw = c.step(a, foe, false, yaw, DT); assert.ok(off(yaw, a, foe) < 0.3, `lệch ${off(yaw, a, foe)}`);
});
test('đánh sát người: địch đứng ngang hông vẫn trong khung hình thì lướt đi vẫn được quay theo', () => {
  const c = createChase(), p = { x: 0, z: 0 }, near = { x: 1.4, z: 0.2 }; let yaw = 0; c.reset(p); for (let i = 0; i < 5; i++) yaw = c.step(p, near, false, yaw, DT);
  assert.equal(yaw, 0); for (let i = 0; i < 12; i++) { p.z -= 0.5; yaw = c.step(p, near, true, yaw, DT); } for (let i = 0; i < 36; i++) yaw = c.step(p, near, false, yaw, DT);
  assert.ok(off(yaw, p, near) < 0.3, `lệch ${off(yaw, p, near)}`);
});
test('địch dịch chuyển ra sau lưng mình thì cũng được quay theo', () => {
  const c = createChase(), p = { x: 0, z: 0 }; let yaw = 0; c.reset(p); for (let i = 0; i < 5; i++) yaw = c.step(p, foe, false, yaw, DT);
  const back = { x: 0.5, z: 3 }; for (let i = 0; i < 36; i++) yaw = c.step(p, back, false, yaw, DT); assert.ok(off(yaw, p, back) < 0.3, `lệch ${off(yaw, p, back)}`); assert.equal(Math.hypot(c.dx, c.dz), 0);
});
test('vừa mất dấu địch chưa tới 1 giây mà lướt thì được quay theo, lâu hơn thì thôi', () => {
  const go = (wait) => { const c = createChase(), p = { x: 0, z: 0 }; let yaw = 0; c.reset(p); for (let i = 0; i < 5; i++) yaw = c.step(p, foe, false, yaw, DT);
    yaw = 1.6; for (let i = 0; i < wait; i++) yaw = c.step(p, foe, false, yaw, DT); const to = { x: 0, z: -20 }; for (let i = 0; i < 40; i++) yaw = c.step(to, foe, false, yaw, DT); return off(yaw, to, foe); };
  assert.ok(go(30) < 0.3); assert.ok(go(90) > 1);
});
