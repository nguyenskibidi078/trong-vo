import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { KITS } from '../src/sim/data.js';
import { RECIPES } from '../src/view/synth.js';
import { baoDo, loot } from '../src/view/loot.js';
import { BO, CAP, ROI, boCua, capOf, clean, goc, mac, nhanMa, sap, tep, tu } from '../src/view/trangphuc.js';

const at = (f) => new URL(`../${f}`, import.meta.url), src = (f) => readFileSync(at(`src/${f}`), 'utf8');

const DANG = ROI.mo; ROI.mo = true; // các bài dưới xét lúc trùm có rơi đồ, bài cuối xét lúc đang tắt

test('bộ nào cũng khai đủ, có đủ tệp hình và không nặng quá', () => {
  for (const [id, B] of Object.entries(BO)) {
    assert.ok(KITS[B.cua] && CAP[B.cap] && B.ten && B.ke, id); if (B.cap > 1) assert.ok(B.ha, `${id} thiếu lời báo hạ`);
    const files = ['.bin', '-mau.webp', '-noi.webp', '-chat.webp', ...(B.anh ?? []).map((k) => `-${k}.webp`)].map((k) => `assets/tuong/${tep(id, k)}`); for (const f of [...files, ...[B.dai, B.tron].filter(Boolean).map((f) => `assets/${f}`)]) assert.ok(existsSync(at(f)), f);
    assert.ok(files.reduce((n, f) => n + statSync(at(f)).size, 0) < 760 * 1024, `${id} nặng quá`);
  }
  for (const h in KITS) if (h !== 'chung' && h !== 'lac') /* Lạc Long Quân mới ra, chưa có trang phục */ assert.deepEqual(boCua(h).map(capOf), [1, 2, 3, 4], `${h} phải có đủ bốn cấp, xếp từ thấp lên cao`);
  assert.deepEqual(CAP.slice(1).map((c) => c.chac), [3, 10, 25, 60]); for (let i = 2; i < CAP.length; i++) assert.ok(CAP[i].ti < CAP[i - 1].ti && CAP[i].chac > CAP[i - 1].chac);
});
test('luật trận không biết tới trang phục, nên mặc hay không cũng đánh như nhau', () => {
  for (const d of ['sim', 'net']) for (const f of readdirSync(at(`src/${d}`))) assert.doesNotMatch(readFileSync(at(`src/${d}/${f}`), 'utf8'), /trangphuc|thuy-long/, `${d}/${f}`); assert.doesNotMatch(src('bot.js'), /trangphuc/);
});
test('mỗi bên mặc riêng, chưa có đồ thì dùng bản thường', () => {
  sap('thuy-long', ''); assert.equal(mac(0, 'thuy'), 'thuy-long'); assert.equal(mac(1, 'thuy'), 'thuy'); assert.equal(mac(0, 'son'), 'son'); assert.equal(mac(0, 'giong+'), 'giong+'); sap('', 'thuy-long'); assert.equal(mac(1, 'thuy'), 'thuy-long'); sap(); assert.equal(mac(0, 'thuy'), 'thuy');
  assert.equal(goc('thuy-long'), 'thuy'); assert.equal(goc('hoa'), 'hoa'); assert.equal(capOf('thuy-long'), 4); assert.equal(capOf('thuy'), 0);
});
test('mã lạ từ máy bên kia hay từ bộ nhớ hỏng thì bỏ qua', () => {
  for (const k of [null, 7, {}, '', 'x', '__proto__', 'constructor', 'toString']) assert.equal(nhanMa(k, 'thuy'), ''); assert.equal(nhanMa('thuy-long', 'son'), ''); assert.equal(nhanMa('thuy-long', 'thuy'), 'thuy-long');
  for (const x of [null, 3, 'a', { co: 5 }, { co: ['x', '__proto__'], on: { thuy: 'x' } }, { on: { thuy: 'thuy-long' } }]) assert.deepEqual(clean(x), { co: [], on: {}, may: {}, cho: [0, 0, 0, 0, 0] }); assert.deepEqual(clean({ co: ['thuy-long', 'thuy-long'], on: { thuy: 'thuy-long', son: 'thuy-long' } }), { co: ['thuy-long'], on: { thuy: 'thuy-long' }, may: {}, cho: [0, 0, 0, 0, 0] }); assert.deepEqual(clean({ cho: [9, 99, -4, 2.5, 'x'] }).cho, [0, 3, 0, 0, 0]);
});
test('phải có đồ mới mặc được, nhận rồi thì mặc được ngay', () => {
  assert.equal(tu.mac('thuy', 'thuy-long'), false); assert.equal(tu.on('thuy'), ''); assert.equal(tu.nhan('không có'), false); assert.equal(tu.nhan('thuy-long'), true); assert.equal(tu.nhan('thuy-long'), false, 'rơi trùng');
  assert.equal(tu.mac('son', 'thuy-long'), false); assert.equal(tu.mac('thuy', 'thuy-long'), true); assert.equal(tu.on('thuy'), 'thuy-long'); tu.mac('thuy', ''); assert.equal(tu.on('thuy'), '');
});
test('màn ra sân và phim chiêu cuối dài đúng bằng bản thường, không thì online lệch nhịp', () => {
  const num = (f, k) => +src(`view/${f}.js`).match(new RegExp(`\\b${k} = ([\\d.]+)`))[1]; for (const [a, b] of [['long', 'thuy'], ['nham', 'son'], ['nga', 'giong'], ['nguyet', 'ho'], ['diep', 'hoa'], ['sam', 'loi'], ['quy', 'cao']]) { assert.equal(num(`canh-${a}`, 'VAO'), num(`canh-${b}`, 'VAO')); assert.equal(num(`phim-${a}`, 'LEN'), num(`phim-${b}`, 'LEN')); } assert.equal(num('canh-bach', 'VAO'), num('canh-ly', 'VAO')); assert.match(src('view/phim-bach.js'), /buildLake\(o/); // Bạch Hồ dùng thẳng nhịp phim của Hồ Ly Tinh
  assert.match(src('view/canh.js'), /KITS|CANH/); for (const k of Object.keys(RECIPES).filter((k) => k.includes('@'))) assert.ok(BO[k.split('@')[1]], `${k} là tiếng của bộ không có`);
});
test('màu khói, bụi, đá của bộ đồ phải là màu: lỡ để trùng tên với một hàm thì khói thành mảng đen kịt', () => {
  for (const f of readdirSync(at('src/view'))) for (const [dong] of src(`view/${f}`).matchAll(/^ {2}return \{ \.\.\.K.*$/gm)) for (const k of ['khoi', 'da', 'bui', 'nut', 'loe']) assert.doesNotMatch(dong, new RegExp(`[{,] ${k}[,(}]`), `${f}: ${k}`);
});
test('đang tắt rơi đồ: tám bộ Hóa Thần ai cũng mặc được và mở lại game vẫn nhớ, ba cấp thấp thì không, hạ trùm không rơi và không nhắc gì', () => {
  assert.equal(DANG, false); ROI.mo = false; tu.xoa();
  for (const k in BO) { const h = BO[k].cua, duoc = BO[k].cap === 4; assert.equal(tu.co(k), duoc, k); assert.equal(tu.mac(h, k), duoc, k); assert.equal(clean({ on: { [h]: k } }).on[h], duoc ? k : undefined, k); tu.mac(h, ''); }
  for (let i = 0; i < 80; i++) assert.equal(loot({ f: [{ id: 'son' }] }, 0), null); assert.equal(tu.cho(4), 0, 'đang tắt thì không đếm'); assert.equal(baoDo(null), '');
  ROI.mo = true; assert.equal(tu.co('thuy-long'), false, 'bật lại thì đồ phải rơi mới có'); ROI.mo = false;
});
test('chọn đồ cho bot: nhớ riêng với đồ của mình, bản lưu hỏng hay sai tướng thì bỏ qua', () => {
  assert.deepEqual(clean({ may: { thuy: '', ly: 'ly-bach', son: 'ly-bach', hoa: 'x', loi: 3 } }).may, { thuy: '', ly: 'ly-bach' }); assert.equal(tu.may('ho'), undefined); const cu = tu.on('ho'); tu.macMay('ho', 'ho-nguyet'); assert.equal(tu.may('ho'), 'ho-nguyet'); assert.equal(tu.on('ho'), cu); tu.macMay('ho', ''); assert.equal(tu.may('ho'), ''); tu.macMay('ho'); assert.equal(tu.may('ho'), undefined);
});
