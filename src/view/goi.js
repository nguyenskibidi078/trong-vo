// Mã riêng của từng tướng và từng trang phục: hiệu ứng, phim chiêu cuối, màn ra sân. Ai sắp ra sân thì mới kéo phần của người ấy, nên lúc mở game không phải chờ phần của cả mười sáu bộ.
// Thêm một bộ: viết src/goi/<mã>.js theo mẫu các tệp bên cạnh rồi thêm một dòng ở đây
import { lay } from './assets.js';
const GOI = {
  thuy: () => import('../goi/thuy.js'),
  hoa: () => import('../goi/hoa.js'),
  ho: () => import('../goi/ho.js'),
  giong: () => import('../goi/giong.js'),
  son: () => import('../goi/son.js'),
  loi: () => import('../goi/loi.js'),
  cao: () => import('../goi/cao.js'),
  ly: () => import('../goi/ly.js'),
  lac: () => import('../goi/lac.js'),
  'thuy-long': () => import('../goi/thuy-long.js'),
  'son-lua': () => import('../goi/son-lua.js'),
  'ho-nguyet': () => import('../goi/ho-nguyet.js'),
  'hoa-diep': () => import('../goi/hoa-diep.js'),
  'loi-trong': () => import('../goi/loi-trong.js'),
  'cao-quy': () => import('../goi/cao-quy.js'),
  'ly-bach': () => import('../goi/ly-bach.js'),
  'giong-nga': () => import('../goi/giong-nga.js'),
};
export const MA = {}; // phần đã về tới nơi: { hàm dựng hiệu ứng, phim, canh }
export const goi = async (id) => (MA[id] ??= GOI[id] ? await lay(GOI[id], id) : {});
