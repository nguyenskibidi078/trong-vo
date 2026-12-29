// Gói trang xem thử: node art/xem/gom.mjs <thư mục đồ đã nướng> <thư mục ra>
import { build } from 'esbuild'; import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
const [from, to] = process.argv.slice(2), files = ['thuy.bin', 'thuy-mau.webp', 'thuy-noi.webp', 'thuy-chat.webp']; mkdirSync(to, { recursive: true });
const sizes = Object.fromEntries(files.map((f) => { copyFileSync(`${from}/${f}`, `${to}/${f}`); return [f, statSync(`${from}/${f}`).size]; }));
await build({ entryPoints: ['art/xem/trang.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', outfile: `${to}/xem.js`, define: { __SIZES__: JSON.stringify(sizes) } }); copyFileSync('art/xem/index.html', `${to}/index.html`);
console.log(sizes, 'xem.js', statSync(`${to}/xem.js`).size, 'nén', gzipSync(readFileSync(`${to}/xem.js`)).length);
