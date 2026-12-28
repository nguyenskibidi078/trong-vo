// Gói game vào _site để đưa lên mạng: 40 tệp và cả three.js gộp thành vài tệp đã nén. Chơi trên máy thì không cần, npm start chạy thẳng từ mã nguồn
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const OUT = '_site', PEER = 'node_modules/peerjs/dist/peerjs.min.js', read = (f) => readFileSync(f, 'utf8'), opts = { bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8' };
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT);
const { metafile } = await build({ ...opts, entryPoints: ['src/boot.js'], splitting: true, metafile: true, outdir: `${OUT}/src`, entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]' });
await build({ ...opts, entryPoints: ['src/view/synth.js'], outfile: `${OUT}/src/view/synth.js` }); cpSync(PEER, `${OUT}/${PEER}`);
const outs = Object.keys(metafile.outputs), of = (src) => outs.find((f) => metafile.outputs[f].entryPoint === src).slice(OUT.length + 1), boot = of('src/boot.js'), main = of('src/main.js'), code = readFileSync(`${OUT}/${main}`);

let html = read('index.html'); const swap = (a, b) => { const n = html.split(a).length - 1; if (n !== 1) throw new Error(`index.html phải có đúng một chỗ khớp với ${a}, đang có ${n}`); html = html.replace(a, () => b); };
const css = (await transform(read('src/view/style.css') + read('src/view/mobile.css'), { loader: 'css', minify: true, charset: 'utf8', target: 'esnext' })).code;
swap('<html lang="vi">', `<html lang="vi" data-main="${main}" data-size="${code.length}" data-kb="${Math.round(gzipSync(code).length / 1024)}">`);
swap('<link rel="stylesheet" href="./src/view/style.css">\n<link rel="stylesheet" href="./src/view/mobile.css">', `<script>self.game=fetch("${main}");game.catch(()=>{})</script>\n${outs.map((f) => f.slice(OUT.length + 1)).filter((f) => f !== main && f !== boot).map((f) => `<link rel="modulepreload" href="${f}">`).join('\n')}\n<style>${css}</style>`);
swap(html.match(/<script type="importmap">[^]*?<\/script>\n/)[0], '');
// Đến tệp khởi động nhỏ xíu mà cũng đứt giữa chừng thì chỉ còn cách mở lại trang
swap('<script type="module" src="./src/boot.js"></script>', `<script type="module" src="${boot}" onerror="const f=()=>location.reload();navigator.onLine?setTimeout(f,3000):addEventListener('online',f)"></script>`);
writeFileSync(`${OUT}/index.html`, html);

const files = ['./', ...outs.map((f) => f.slice(OUT.length + 1)), 'src/view/synth.js', PEER], hash = createHash('sha1'); for (const f of files) hash.update(readFileSync(`${OUT}/${f === './' ? 'index.html' : f}`));
writeFileSync(`${OUT}/sw.js`, `const V=${JSON.stringify(hash.digest('hex').slice(0, 10))},FILES=${JSON.stringify(files)};\n${read('src/sw.js')}`);
for (const f of files) { const b = readFileSync(`${OUT}/${f === './' ? 'index.html' : f}`); console.log(f.padEnd(44), `${(b.length / 1024).toFixed(0)} KB, gửi đi ${(gzipSync(b).length / 1024).toFixed(0)} KB`); }
