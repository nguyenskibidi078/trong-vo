// Lưới gói thành chữ base64: trang chia sẻ công khai không cho tải tệp nhị phân lạ
// Gói trang xem thử: node art/xem/gom.mjs <thư mục đồ đã nướng> <thư mục ra>
import { build } from 'esbuild'; import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
const [from, to] = process.argv.slice(2), files = ['thuy', 'hoa', 'ho', 'giong', 'son'].flatMap((id) => [`${id}.json`, `${id}-mau.webp`, `${id}-noi.webp`, `${id}-chat.webp`]); mkdirSync(to, { recursive: true });
const sizes = Object.fromEntries(files.map((f) => { if (f.endsWith('.json')) writeFileSync(`${to}/${f}`, JSON.stringify(readFileSync(`${from}/${f.replace('.json', '.bin')}`).toString('base64'))); else copyFileSync(`${from}/${f}`, `${to}/${f}`); return [f, statSync(`${to}/${f}`).size]; }));
await build({ entryPoints: ['art/xem/trang.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', outfile: `${to}/xem.js`, define: { __SIZES__: JSON.stringify(sizes) } }); copyFileSync('art/xem/index.html', `${to}/index.html`);
console.log(sizes, 'xem.js', statSync(`${to}/xem.js`).size, 'nén', gzipSync(readFileSync(`${to}/xem.js`)).length);
