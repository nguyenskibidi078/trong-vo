// Gói game vào _site để đưa lên mạng: 40 tệp và cả three.js gộp thành vài tệp đã nén. Chơi trên máy thì không cần, npm start chạy thẳng từ mã nguồn
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname } from 'node:path';
import { gzipSync } from 'node:zlib';

const OUT = process.env.OUT ?? '_site', PEER = 'node_modules/peerjs/dist/peerjs.min.js', read = (f) => readFileSync(f, 'utf8'), opts = { bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8' };
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT);
// Lưới và ảnh trong assets/: chép ra với tên có mã băm, để bản cũ trong máy người chơi vẫn dùng được nếu tệp không đổi. TEXT=1 thì gói tệp nhị phân thành chữ, cho nơi không phục vụ được tệp lạ
const ASSETS = {}; let heavy = 0; for (const f of readdirSync('assets', { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => extname(f)).sort()) {
  let b = readFileSync(`assets/${f}`), ext = extname(f); if (process.env.TEXT && ext === '.bin') { b = Buffer.from(JSON.stringify(b.toString('base64'))); ext = '.json'; }
  const to = ASSETS[f] = `assets/${f.slice(0, -extname(f).length)}-${createHash('sha1').update(b).digest('hex').slice(0, 8)}${ext}`; mkdirSync(`${OUT}/${dirname(to)}`, { recursive: true }); writeFileSync(`${OUT}/${to}`, b); heavy += b.length;
}
// Bộ dựng tiếng chạy riêng một luồng nên là một tệp riêng. Tên phải có mã băm như mọi tệp khác: để tên cố định thì máy còn giữ bản cũ sẽ chạy trang mới với bộ tiếng cũ, tướng và trang phục mới câm hết
const tieng = Object.keys((await build({ ...opts, entryPoints: ['src/view/synth.js'], metafile: true, outdir: `${OUT}/src`, entryNames: '[name]-[hash]' })).metafile.outputs)[0].slice(OUT.length + 1);
const { metafile } = await build({ ...opts, entryPoints: ['src/boot.js'], splitting: true, metafile: true, define: { __ASSETS__: JSON.stringify(ASSETS), __TIENG__: JSON.stringify(`./${tieng}`) }, outdir: `${OUT}/src`, entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]' });
cpSync(PEER, `${OUT}/${PEER}`);
const outs = Object.keys(metafile.outputs), of = (src) => outs.find((f) => metafile.outputs[f].entryPoint === src).slice(OUT.length + 1), boot = of('src/boot.js'), main = of('src/main.js'), code = readFileSync(`${OUT}/${main}`);

let html = read('index.html'); const swap = (a, b) => { const n = html.split(a).length - 1; if (n !== 1) throw new Error(`index.html phải có đúng một chỗ khớp với ${a}, đang có ${n}`); html = html.replace(a, () => b); };
const css = (await transform(read('src/view/style.css') + read('src/view/mobile.css'), { loader: 'css', minify: true, charset: 'utf8', target: 'esnext' })).code;
swap('<html lang="vi">', `<html lang="vi" data-main="${main}" data-size="${code.length}" data-kb="${Math.round(gzipSync(code).length / 1024)}">`);
swap('<link rel="stylesheet" href="./src/view/style.css">\n<link rel="stylesheet" href="./src/view/mobile.css">', `<script>self.game=fetch("${main}");game.catch(()=>{})</script>\n${outs.map((f) => f.slice(OUT.length + 1)).filter((f) => f !== main && f !== boot).map((f) => `<link rel="modulepreload" href="${f}">`).join('\n')}\n<style>${css}</style>`);
swap(html.match(/<script type="importmap">[^]*?<\/script>\n/)[0], '');
// Đến tệp khởi động nhỏ xíu mà cũng đứt giữa chừng thì chỉ còn cách mở lại trang
swap('<script type="module" src="./src/boot.js"></script>', `<script type="module" src="${boot}" onerror="const f=()=>location.reload();navigator.onLine?setTimeout(f,3000):addEventListener('online',f)"></script>`);
writeFileSync(`${OUT}/index.html`, html);

const files = ['./', ...outs.map((f) => f.slice(OUT.length + 1)), tieng, PEER], hash = createHash('sha1'); for (const f of files) hash.update(readFileSync(`${OUT}/${f === './' ? 'index.html' : f}`));
writeFileSync(`${OUT}/sw.js`, `const V=${JSON.stringify(hash.digest('hex').slice(0, 10))},FILES=${JSON.stringify(files)},HEAVY=${JSON.stringify(Object.values(ASSETS))};\n${read('src/sw.js')}`);
for (const f of files) { const b = readFileSync(`${OUT}/${f === './' ? 'index.html' : f}`); console.log(f.padEnd(44), `${(b.length / 1024).toFixed(0)} KB, gửi đi ${(gzipSync(b).length / 1024).toFixed(0)} KB`); }
console.log(`assets/ (${Object.keys(ASSETS).length} tệp, kéo về sau khi vào game)`.padEnd(44), `${(heavy / 1024).toFixed(0)} KB`);
