import { buildTramYeu } from '../view/phim-lac.js';
export { moYeu } from '../view/yeu.js';
export { createNung } from '../view/nung.js';
export { default as canh } from '../view/canh-lac.js';
export const DO = {}; // ba yêu quái và bức khắc rồng, kits.js bỏ vào khi tải xong
export const phim = { lac: (o) => buildTramYeu({ ...o, ...DO }) };
