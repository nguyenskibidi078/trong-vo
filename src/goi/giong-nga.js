import { buildNga, buildGoiNgua } from '../view/phim-nga.js';
export { createNga } from '../view/tre-nga.js';
export { default as canh } from '../view/canh-nga.js';
export const phim = { 'giong-nga': buildNga, 'giong-nga:mount': buildGoiNgua };
