import test from 'node:test';
import assert from 'node:assert/strict';
import { bind, clean, defaults, keyName, padCss, usable } from '../src/view/prefs.js';
import { place } from '../src/view/arrange.js';

const D = defaults(true);
test('bản lưu trống hoặc hỏng thì ra đúng mặc định', () => { for (const raw of [null, 5, 'x', [], {}, { sharp: 'constructor', keys: 'abc', pad: 7, calm: 1 }]) assert.deepEqual(clean(raw, D), D); });
test('mục nào hỏng thì chỉ mục đó về mặc định', () => {
  const p = clean({ sharp: 'low', fps: '30', glow: 'nhiều', count: true, keys: { z: 'Digit1', x: 'KeyW' }, pad: { z: { x: 0.2, y: 0.5, m: 1.2 }, x: { x: 3, y: 0, m: 1 }, c: { x: 0.1, y: 0.1, m: '1;}' }, la: { x: 0, y: 0, m: 1 } } }, D);
  assert.deepEqual([p.sharp, p.fps, p.glow, p.count], ['low', '30', 'on', true]); assert.deepEqual([p.keys.z, p.keys.x], ['Digit1', 'KeyX']); assert.deepEqual(p.pad, { z: { x: 0.2, y: 0.5, m: 1.2 } });
});
test('hai chiêu lưu trùng phím thì bỏ cả bộ phím', () => assert.deepEqual(clean({ keys: { z: 'KeyE', x: 'KeyE' } }, D).keys, D.keys));
test('chọn phím của chiêu khác thì hai chiêu đổi phím cho nhau', () => {
  const k = bind(D.keys, 'z', 'KeyF'); assert.deepEqual([k.z, k.f], ['KeyF', 'KeyZ']); assert.equal(new Set(Object.values(k)).size, 8);
  assert.deepEqual(bind(D.keys, 'z', 'KeyZ'), D.keys); assert.equal(bind(D.keys, 'dash', 'ShiftLeft').dash, 'ShiftLeft');
});
test('không cho chọn phím di chuyển, tắt tiếng, thoát và phím của trình duyệt', () => { for (const c of ['KeyW', 'KeyM', 'Escape', 'F5', 'ControlLeft', 'AltLeft', 'MetaLeft', '', undefined, 'toString']) assert.equal(usable(c), false, String(c)); for (const c of ['KeyE', 'Digit1', 'ShiftLeft', 'Numpad4']) assert.ok(usable(c) && keyName(c)); });
test('Block: mặc định là chuột phải, đổi sang phím hay nút chuột khác được, bản lưu cũ không bị mất phím', () => {
  const old = { ...D.keys, z: 'KeyE' }; delete old.block; const p = clean({ keys: old }, D); assert.deepEqual([p.keys.z, p.keys.block], ['KeyE', 'Mouse2']);
  for (const c of ['Mouse1', 'Mouse2', 'Mouse3', 'Mouse4']) assert.ok(usable(c) && keyName(c) !== c, c); assert.equal(usable('Mouse0'), false, 'chuột trái là đánh thường'); assert.equal(clean({ keys: { block: 'KeyE' } }, D).keys.block, 'KeyE');
});
test('nút chưa dời thì không sinh luật nào', () => { assert.equal(padCss({}), ''); assert.match(padCss({ stick: { x: 0.25, y: 0.5, m: 1 } }), /#stick\{--m:1;left:calc\(25\.00%/); });
test('kéo ra ngoài mép thì nút dừng lại, vẫn nằm trọn trong màn hình và dưới thanh máu', () => {
  assert.deepEqual(place(-50, 900, 40, 800, 400, 60), { x: 0.05, y: 0.9 }); assert.deepEqual(place(2000, 0, 40, 800, 400, 60), { x: 0.95, y: 0.25 }); assert.deepEqual(place(400, 200, 40, 800, 400, 60), { x: 0.5, y: 0.5 });
});
