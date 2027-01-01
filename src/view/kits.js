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

// tex: [tên tệp, có phải màu không, có lặp không]
const two = (k) => [[k, true], [k + '-huong', false]], pack = (k) => ({ bin, tex }) => ({ ...unpackKit(bin(k)), mau: tex(k), huong: tex(k + '-huong') });
let nuoc; // phần nước của Thủy Tinh, bộ Long Vương dùng chung chứ không tải lại
export const KITS = {
  chung: { bin: ['chung'], tex: [['chung-may', false], ['chung-da', false, true], ['chung-nen', false], ['chung-dai', false, true]], make: ({ bin, tex }) => { const A = { ...unpackKit(bin('chung')), tex: { may: tex('chung-may'), da: tex('chung-da'), nen: tex('chung-nen'), dai: tex('chung-dai') } }; return { chung: (T) => createChung(A, T) }; } },
  thuy: { bin: ['nuoc'], tex: FILES.map((k) => ['nuoc-' + k, k === 'khoi', k === 'vai' || k === 'voi' || k === 'bot']), make: ({ bin, tex }) => { const A = nuoc = { ...unpackWater(bin('nuoc')), tex: Object.fromEntries(FILES.map((k) => [k, tex('nuoc-' + k)])) }; return { thuy: (T) => createNuoc(A, T) }; } },
  'thuy-long': { bin: ['rong'], tex: [['rong-mau', true], ['rong-noi', false], ['rong-chat', false], ['rong-tron', true]], make: ({ bin, tex }) => { const R = { ...unpackRong(bin('rong')), mau: tex('rong-mau'), huong: tex('rong-noi'), chat: tex('rong-chat'), tron: tex('rong-tron') }; return { 'thuy-long': (T) => createRong(nuoc, R, T) }; } },
  giong: { bin: ['lua'], tex: two('lua'), make: (G) => { const P = pack('lua')(G); let k; const once = (T) => (k ??= createLua(P, T)); return { giong: once, 'giong+': once }; } },
  ho: { bin: ['khong'], tex: [['khong-trang', false, true]], make: ({ bin, tex }) => { const P = { ...unpackKit(bin('khong')), trang: tex('khong-trang') }; return { ho: (T) => createKhong(P, T) }; } },
  hoa: { bin: ['muc'], tex: [...two('muc'), ['muc-vay', false, true]], make: (G) => { const P = { ...pack('muc')(G), vay: G.tex('muc-vay') }; return { hoa: (T) => createMuc(P, T) }; } },
  loi: { bin: ['set'], tex: two('set'), make: (G) => { const P = pack('set')(G); return { loi: (T) => createSet(P, T) }; } },
  cao: { bin: ['no'], tex: two('no'), make: (G) => { const P = pack('no')(G); return { cao: (T) => createNo(P, T) }; } },
  ly: { bin: ['suong'], tex: two('suong'), make: (G) => { const P = pack('suong')(G); return { ly: (T) => createSuong(P, T) }; } },
  son: { bin: ['dat'], tex: two('dat'), make: (G) => { const P = pack('dat')(G); return { son: (T) => createDat(P, T) }; } },
};
