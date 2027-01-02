// Bộ hiệu ứng dựng sẵn của từng tướng. make({ bin(tên), tex(tên) }) trả về { dạng: (T) => bộ hiệu ứng }. chung: phần mọi trận đều cần, phải cài trước
import { FILES, createNuoc, unpackWater } from './nuoc.js';
import { createChung, unpackKit } from './chung.js';
import { createDat } from './dat.js';
import { createLua } from './lua.js';
import { createMuc } from './muc.js';
import { createKhong } from './khong.js';
import { createSet } from './set.js';
import { createNo } from './no.js';
import { createSuong } from './suong.js';
import { createRong, unpackRong } from './rong.js';
import { createNham } from './dung-nham.js';
import { createNga } from './tre-nga.js';
import { createNguyet } from './nguyet.js';
import { createDiep } from './diep.js';
import { createSam } from './trong-sam.js';
import { createMai } from './mai-rua.js';
import { createTuyet } from './tuyet.js';
import { COVET, vetCap } from './cap.js';

// tex: [tên tệp, có phải màu không, có lặp không]
const two = (k) => [[k, true], [k + '-huong', false]], pack = (k) => ({ bin, tex }) => ({ ...unpackKit(bin(k)), mau: tex(k), huong: tex(k + '-huong') });
let lua; // ngựa, giáo của Thánh Gióng, bộ Tre Ngà dùng chung
let dat; // phần đất đá của Sơn Tinh, bộ Hỏa Diệm Sơn dùng chung
let muc; // hổ, hạc, rồng của Họa Sư, bộ Tranh Đông Hồ dùng chung
let set; // mây, tia sét của Thiên Lôi, bộ Trống Sấm dùng chung
let no; // nỏ, tên, rùa của Cao Lỗ, bộ Rùa Vàng dùng chung
let suong; // cáo trắng của Hồ Ly Tinh, bộ Bạch Hồ dùng chung
let khong; // trăng khắc và vân của Hố Đen, bộ Trăng Máu dùng chung
let nuoc; // phần nước của Thủy Tinh, bộ Long Vương dùng chung chứ không tải lại
export const KITS = {
  chung: { bin: ['chung'], tex: [['chung-may', false], ['chung-da', false, true], ['chung-nen', false], ['chung-dai', false, true]], make: ({ bin, tex }) => { const A = { ...unpackKit(bin('chung')), tex: { may: tex('chung-may'), da: tex('chung-da'), nen: tex('chung-nen'), dai: tex('chung-dai') } }; return { chung: (T) => createChung(A, T) }; } },
  thuy: { bin: ['nuoc'], tex: FILES.map((k) => ['nuoc-' + k, k === 'khoi', k === 'vai' || k === 'voi' || k === 'bot']), make: ({ bin, tex }) => { const A = nuoc = { ...unpackWater(bin('nuoc')), tex: Object.fromEntries(FILES.map((k) => [k, tex('nuoc-' + k)])) }; return { thuy: (T) => createNuoc(A, T) }; } },
  'thuy-long': { bin: ['rong'], tex: [['rong-mau', true], ['rong-noi', false], ['rong-chat', false], ['rong-tron', true]], make: ({ bin, tex }) => { const R = { ...unpackRong(bin('rong')), mau: tex('rong-mau'), huong: tex('rong-noi'), chat: tex('rong-chat'), tron: tex('rong-tron') }; return { 'thuy-long': (T) => createRong(nuoc, R, T) }; } },
  giong: { bin: ['lua'], tex: two('lua'), make: (G) => { const P = lua = pack('lua')(G); let k; const once = (T) => (k ??= createLua(P, T)); return { giong: once, 'giong+': once }; } },
  ho: { bin: ['khong'], tex: [['khong-trang', false, true]], make: ({ bin, tex }) => { const P = khong = { ...unpackKit(bin('khong')), trang: tex('khong-trang') }; return { ho: (T) => createKhong(P, T) }; } },
  hoa: { bin: ['muc'], tex: [...two('muc'), ['muc-vay', false, true]], make: (G) => { const P = muc = { ...pack('muc')(G), vay: G.tex('muc-vay') }; return { hoa: (T) => createMuc(P, T) }; } },
  loi: { bin: ['set'], tex: two('set'), make: (G) => { const P = set = pack('set')(G); return { loi: (T) => createSet(P, T) }; } },
  cao: { bin: ['no'], tex: two('no'), make: (G) => { const P = no = pack('no')(G); return { cao: (T) => createNo(P, T) }; } },
  ly: { bin: ['suong'], tex: two('suong'), make: (G) => { const P = suong = pack('suong')(G); return { ly: (T) => createSuong(P, T) }; } },
  son: { bin: ['dat'], tex: two('dat'), make: (G) => { const P = dat = pack('dat')(G); return { son: (T) => createDat(P, T) }; } },
  'son-lua': { bin: [], tex: [['nham-tron', true]], make: () => ({ 'son-lua': (T) => createNham(dat, T) }) },
  'ho-nguyet': { bin: [], tex: [['nguyet-tron', true], ['nguyet-mat', false, true]], make: ({ tex }) => { const A = { tron: tex('nguyet-tron'), mat: tex('nguyet-mat') }; return { 'ho-nguyet': (T) => createNguyet(khong, A, T) }; } },
  'hoa-diep': { bin: [], tex: [['diep-tron', true], ['diep-van', false]], make: ({ tex }) => { const A = { tron: tex('diep-tron'), van: tex('diep-van') }; return { 'hoa-diep': (T) => createDiep(muc, A, T) }; } },
  'loi-trong': { bin: [], tex: [['sam-tron', true]], make: ({ tex }) => { const A = { tron: tex('sam-tron') }; return { 'loi-trong': (T) => createSam(set, A, T) }; } },
  'cao-quy': { bin: [], tex: [['quy-tron', true]], make: ({ tex }) => { const A = { tron: tex('quy-tron') }; return { 'cao-quy': (T) => createMai(no, A, T) }; } },
  'ly-bach': { bin: [], tex: [['bach-tron', true]], make: ({ tex }) => { const A = { tron: tex('bach-tron') }; return { 'ly-bach': (T) => createTuyet(suong, A, T) }; } },
  'giong-nga': { bin: [], tex: [['nga-tron', true]], make: ({ tex }) => { const A = { tron: tex('nga-tron') }; let k; const once = (T) => (k ??= createNga(lua, A, T)); return { 'giong-nga': once, 'giong-nga+': once }; } },
};
for (const id of COVET) KITS[id] = { bin: [], tex: [], make: () => { let k; const once = (T) => (k ??= vetCap(id)(T)); return { [id]: once, ...(id.startsWith('giong') && { [id + '+']: once }) }; } }; // Thổ Cẩm và Sơn Son Thếp Vàng: chỉ đổi màu vệt chém
