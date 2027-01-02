// Gói game vào _site để đưa lên mạng: 40 tệp và cả three.js gộp thành vài tệp đã nén. Chơi trên máy thì không cần, npm start chạy thẳng từ mã nguồn
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { diem } from './diem.mjs';
import { gon } from './luoi.mjs';

const OUT = process.env.OUT ?? '_site', PEER = 'node_modules/peerjs/dist/peerjs.min.js', read = (f) => readFileSync(f, 'utf8'), opts = { bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8' };
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT);
// Lưới và ảnh trong assets/: chép ra với tên có mã băm, để bản cũ trong máy người chơi vẫn dùng được nếu tệp không đổi. TEXT=1 thì gói tệp nhị phân thành chữ, cho nơi không phục vụ được tệp lạ
const ASSETS = {}, CO = {}; let heavy = 0; for (const f of readdirSync('assets', { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => extname(f)).sort()) {
  let b = readFileSync(`assets/${f}`), ext = extname(f); if (ext === '.bin' && !f.startsWith('fx/')) b = gon(b); if (process.env.TEXT && ext === '.bin') { b = Buffer.from(JSON.stringify(b.toString('base64'))); ext = '.json'; }
  const to = ASSETS[f] = `assets/${f.slice(0, -extname(f).length)}-${createHash('sha1').update(b).digest('hex').slice(0, 8)}${ext}`; mkdirSync(`${OUT}/${dirname(to)}`, { recursive: true }); writeFileSync(`${OUT}/${to}`, b); heavy += b.length; CO[f] = b.length;
}
// Bộ dựng tiếng chạy riêng một luồng nên là một tệp riêng. Tên phải có mã băm như mọi tệp khác: để tên cố định thì máy còn giữ bản cũ sẽ chạy trang mới với bộ tiếng cũ, tướng và trang phục mới câm hết
const tieng = Object.keys((await build({ ...opts, entryPoints: ['src/view/synth.js'], metafile: true, outdir: `${OUT}/src`, entryNames: '[name]-[hash]' })).metafile.outputs)[0].slice(OUT.length + 1);
// Ép esbuild tách mã thành mấy tệp vừa phải, để đứt mạng giữa chừng thì chỉ phải kéo lại một tệp. three.js đứng riêng hai tệp: game đổi bản thì nó vẫn y nguyên, người chơi cũ khỏi tải lại.
// Chỉ gom đúng những tên của three mà game có gọi tới, không thì nó mang theo cả phần không dùng
const src = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => read(`src/${f}`)).join('\n'), LOI = './node_modules/three/build/three.core.js', T = await import('three'), T0 = await import(`../${LOI}`), ten = [...new Set([...src.matchAll(/\bTHREE\.(\w+)/g)].map((q) => q[1]).concat([...src.matchAll(/import \{([^}]*)\} from 'three'/g)].flatMap((q) => q[1].split(',').map((k) => k.trim().split(' ')[0]))))].filter((k) => k in T).sort();
const RIENG = { core: `export { ${ten.filter((k) => k in T0).join(', ')} } from '${LOI}'`, three: `export { ${ten.join(', ')} } from 'three'`, canh: "export { buildCutscenes } from './src/view/cutscene.js'; export { createLair } from './src/view/trum.js'; export { buildStage } from './src/view/stage.js'" };
const rieng = { name: 'rieng', setup(b) { b.onResolve({ filter: /^rieng:/ }, (a) => ({ path: a.path.slice(6), namespace: 'rieng' })); b.onLoad({ filter: /./, namespace: 'rieng' }, ({ path }) => ({ contents: RIENG[path], resolveDir: process.cwd() })); } };
const { metafile } = await build({ ...opts, entryPoints: [{ in: 'src/boot.js', out: 'boot' }, ...Object.keys(RIENG).map((k) => ({ in: `rieng:${k}`, out: `rieng-${k}` }))], plugins: [diem, rieng], splitting: true, metafile: true, define: { __ASSETS__: JSON.stringify(ASSETS), __CO__: JSON.stringify(CO), __TIENG__: JSON.stringify(`./${tieng}`) }, outdir: `${OUT}/src`, entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]' });
cpSync(PEER, `${OUT}/${PEER}`);
// Mã chia thành nhiều tệp: truoc là những tệp phải có trước màn chính, còn lại là của riêng từng tướng, tới lượt ai mới kéo. Danh sách nằm trong trang chính chứ không nằm trong mã, vì tên tệp đổi theo ruột của nó
const O = metafile.outputs, outs = Object.keys(O).filter((f) => !O[f].entryPoint?.startsWith('rieng:')), cat = (f) => f.slice(OUT.length + 1), of = (k) => outs.find((f) => O[f].entryPoint === k), xep = (k, L = new Set()) => { if (!L.has(k)) { L.add(k); for (const i of O[k].imports) if (i.kind === 'import-statement') xep(i.path, L); } return L; };
const boot = of('src/boot.js'), main = of('src/main.js'), dau = xep(boot), truoc = [...xep(main)].filter((f) => !dau.has(f)).sort((a, b) => O[b].bytes - O[a].bytes), sz = (f) => { const b = readFileSync(f); return [cat(f), b.length, gzipSync(b).length]; };
const GOI = Object.fromEntries(outs.map((f) => [/^src\/goi\/([\w-]+)\.js$/.exec(O[f].entryPoint ?? '')?.[1], f]).filter(([id]) => id).map(([id, f]) => [id, [...xep(f)].filter((k) => !dau.has(k) && !truoc.includes(k)).map(cat)]));
for (const f in O) if (!outs.includes(f)) rmSync(f); // chỉ để ép tách tệp, không ai gọi
let html = read('index.html'); const swap = (a, b) => { const n = html.split(a).length - 1; if (n !== 1) throw new Error(`index.html phải có đúng một chỗ khớp với ${a}, đang có ${n}`); html = html.replace(a, () => b); };
const css = (await transform(read('src/view/style.css') + read('src/view/mobile.css'), { loader: 'css', minify: true, charset: 'utf8', target: 'esnext' })).code;
swap('<html lang="vi">', `<html lang="vi" data-main="${cat(main)}" data-ma='${JSON.stringify(truoc.map(sz))}' data-goi='${JSON.stringify(GOI)}'>`);
swap('<link rel="stylesheet" href="./src/view/style.css">\n<link rel="stylesheet" href="./src/view/mobile.css">', `<script>self.game=${JSON.stringify(truoc.map(cat))}.map((f)=>{const p=fetch(f);p.catch(()=>{});return p})</script>\n${[...dau].filter((f) => f !== boot).map((f) => `<link rel="modulepreload" href="${cat(f)}">`).join('\n')}\n<style>${css}</style>`);
swap(html.match(/<script type="importmap">[^]*?<\/script>\n/)[0], '');
// Đến tệp khởi động nhỏ xíu mà cũng đứt giữa chừng thì chỉ còn cách mở lại trang
swap('<script type="module" src="./src/boot.js"></script>', `<script type="module" src="${cat(boot)}" onerror="const f=()=>location.reload();navigator.onLine?setTimeout(f,3000):addEventListener('online',f)"></script>`);
writeFileSync(`${OUT}/index.html`, html);

const files = ['./', ...outs.map(cat), tieng, PEER], hash = createHash('sha1'); for (const f of files) hash.update(readFileSync(`${OUT}/${f === './' ? 'index.html' : f}`));
writeFileSync(`${OUT}/sw.js`, `const V=${JSON.stringify(hash.digest('hex').slice(0, 10))},MAIN=${JSON.stringify(cat(main))},FILES=${JSON.stringify(files)},HEAVY=${JSON.stringify(Object.values(ASSETS))};\n${read('src/sw.js')}`);
const gui = (L) => `${L.length} tệp, gửi đi ${(L.reduce((s, f) => s + gzipSync(readFileSync(f)).length, 0) / 1024).toFixed(0)} KB`, V = (k) => k.padEnd(44); console.log(V('trước màn chính'), gui([`${OUT}/index.html`, ...dau, ...truoc])); console.log(V('luồng dựng tiếng, tải cùng lúc'), gui([`${OUT}/${tieng}`])); for (const id in GOI) console.log(V(`riêng ${id}`), gui(GOI[id].map((f) => `${OUT}/${f}`)));
console.log(`assets/ (${Object.keys(ASSETS).length} tệp, kéo về sau khi vào game)`.padEnd(44), `${(heavy / 1024).toFixed(0)} KB`);
