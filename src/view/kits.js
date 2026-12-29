// Bộ hiệu ứng dựng sẵn của từng tướng. make({ bin(tên), tex(tên, màu, lặp) }) trả về { dạng: (T) => bộ hiệu ứng }
import { FILES, createNuoc, unpackWater } from './nuoc.js';

export const KITS = {
  thuy: { bin: ['nuoc'], tex: FILES.map((k) => ['nuoc-' + k, k === 'khoi', k === 'vai' || k === 'voi' || k === 'bot']), make: ({ bin, tex }) => { const A = { ...unpackWater(bin('nuoc')), tex: Object.fromEntries(FILES.map((k) => [k, tex('nuoc-' + k, k === 'khoi', k === 'vai' || k === 'voi' || k === 'bot')])) }; return { thuy: (T) => createNuoc(A, T) }; } },
};
