import { buildSun, buildKindle } from '../view/phim-giong.js';
export { createLua } from '../view/lua.js';
export { default as canh } from '../view/canh-giong.js';
export const phim = { giong: buildSun, mount: buildKindle };
