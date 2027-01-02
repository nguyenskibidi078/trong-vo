// sound.js chỉ cần bảng mốc tiếng của từng phim và tên các tiếng. Nạp nguyên tệp thì kéo theo cả phim, cả bộ dựng tiếng (đằng nào cũng chạy ở luồng riêng) vào phần phải tải trước màn chính.
// Nên lúc gói thì tính sẵn bảng ấy rồi chép thẳng số vào. Chạy từ mã nguồn thì không đụng tới
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const diem = { name: 'diem', setup(b) {
  b.onResolve({ filter: /\/((phim|canh)-\w+|synth)\.js$/ }, (a) => (/[\\/]view[\\/]sound\.js$/.test(a.importer) ? { path: resolve(a.resolveDir, a.path), namespace: 'diem' } : null));
  b.onLoad({ filter: /./, namespace: 'diem' }, async ({ path }) => {
    const M = await import(pathToFileURL(path)); if (path.endsWith('synth.js')) return { contents: `export const SR=${M.SR},RECIPES=${JSON.stringify(Object.fromEntries(Object.keys(M.RECIPES).map((k) => [k, 1])))}` };
    const s = JSON.stringify(M.SCORE); if (JSON.stringify(JSON.parse(s)) !== s || /undefined|NaN/.test(s)) throw new Error(`bảng tiếng của ${path} không chép ra chữ được`); return { contents: `export const SCORE=${s}` };
  });
} };
