// Gói trang xem thử chiêu: node art/xem-chieu/gom.mjs <thư mục tướng đã nướng> <thư mục ra>
import { build } from 'esbuild'; import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
const [from, to] = process.argv.slice(2), W = 'assets/fx', files = [...readdirSync(W).map((f) => [W, f]), ...['thuy.bin', 'thuy-mau.webp', 'thuy-noi.webp', 'thuy-chat.webp'].map((f) => [from, f])]; mkdirSync(to, { recursive: true });
const sizes = Object.fromEntries(files.map(([d, f]) => { const g = f.replace('.bin', '.json'); if (g !== f) writeFileSync(`${to}/${g}`, JSON.stringify(readFileSync(`${d}/${f}`).toString('base64'))); else copyFileSync(`${d}/${f}`, `${to}/${f}`); return [g, statSync(`${to}/${g}`).size]; }));
await build({ entryPoints: ['art/xem-chieu/trang.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', outfile: `${to}/xem.js`, define: { __SIZES__: JSON.stringify(sizes) } }); copyFileSync('art/xem-chieu/index.html', `${to}/index.html`);
console.log(sizes, 'xem.js', statSync(`${to}/xem.js`).size, 'nén', gzipSync(readFileSync(`${to}/xem.js`)).length);
