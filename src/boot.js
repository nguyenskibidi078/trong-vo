// Chạy đầu tiên, nhẹ, để mặt trống hiện ngay rồi mới kéo phần nặng về. Mạng yếu hay đứt giữa chừng thì tự kéo lại, không bắt người chơi tải lại trang
import { shell } from './view/shell.js';

const { main, ma } = document.documentElement.dataset, MA = JSON.parse(ma ?? '[]'), nap = (t) => new Promise((ok) => setTimeout(ok, t)); // chỉ bản đã gói bằng tools/build.mjs mới có hai số này. MA: [tệp mã, cỡ thật, cỡ sau khi nén]
const QUIET = 12000; // im lặng chừng này mili giây thì coi như đường truyền đã chết
const ve = MA.map(() => 0), tong = MA.reduce((s, q) => s + q[2], 0), T0 = performance.now(); // ve: mỗi tệp đã về mấy phần
// Tệp không còn trên mạng nghĩa là game vừa có bản mới mà trang này còn cũ: mở lại trang, nhưng đừng mở lại liên tục
const moLai = () => { let cu = 0; try { cu = +sessionStorage.getItem('trong-vo-lai') || 0; sessionStorage.setItem('trong-vo-lai', Date.now()); } catch { cu = Date.now(); } if (Date.now() - cu > 30000) location.reload(); };

async function pull(i, n) {
  const [f, size] = MA[i], cut = new AbortController(); let timer, got = 0; const alive = () => { clearTimeout(timer); timer = setTimeout(() => cut.abort(), QUIET); };
  try {
    alive(); const dead = new Promise((_, no) => cut.signal.addEventListener('abort', () => no(new Error('im lặng')))); dead.catch(() => {});
    const r = await Promise.race([(n ? null : self.game?.[i]) ?? fetch(f, { signal: cut.signal }), dead]); if (r.status === 404) moLai(); if (!r.ok) throw new Error(r.status);
    for (const body = r.body.getReader(); ;) { const { done, value } = await Promise.race([body.read(), dead]); if (done) break; alive(); got += value.length; ve[i] = Math.min(1, got / size); bao(); } ve[i] = 1;
  } finally { clearTimeout(timer); }
}
const bao = () => { const kb = MA.reduce((s, q, i) => s + q[2] * ve[i], 0); if (performance.now() - T0 > 120) shell.progress((kb / tong) * 0.6, `Đang tải ${Math.round(kb / 1024)}/${Math.round(tong / 1024)} KB`); };
// Tệp nào đứt thì kéo lại riêng tệp ấy, mấy tệp đã xong thì thôi
await Promise.all(MA.map(async (_, i) => { for (let n = 0; ; n++) {
  try { return await pull(i, n); } catch { ve[i] = 0; if (n > 12) location.reload(); }
  if (navigator.onLine) { shell.progress(0, 'Mạng yếu, đang thử lại'); await nap(Math.min(3000, 300 * 2 ** n)); }
  else { shell.progress(0, 'Mất mạng, có lại là tải tiếp'); await Promise.race([new Promise((ok) => addEventListener('online', ok, { once: true })), nap(8000)]); }
} }));
// Tốc độ mạng đo từ chính mấy tệp vừa kéo, view/assets.js dùng để chọn ảnh lớn hay nhỏ. Lấy từ máy ra thì không tính
const L = performance.getEntriesByType('resource').filter((q) => q.transferSize > 0 && !q.workerStart && MA.some(([f]) => q.name.endsWith(f))), dai = Math.max(...L.map((q) => q.responseEnd)) - Math.min(...L.map((q) => q.responseStart));
if (L.length * 2 > MA.length && dai > 5) self.toc = (L.reduce((s, q) => s + q.encodedBodySize, 0) * 8) / dai;
// Phông chữ đẹp để sau mã game: mạng yếu mà kéo cùng lúc thì chia mất đường. Mạng chặn Google Fonts thì game vẫn chạy bằng chữ của máy
document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Phudu:wght@700;800&family=Sofia+Sans+Semi+Condensed:wght@400;600;800&display=swap' }));
shell.progress(0.04, 'Đang dựng sân'); await Promise.race([new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok)))), nap(300)]); // dựng sân bắt đầu bằng hơn nửa giây bận liền một mạch, nên để mặt trống hiện ra đã
try { await import('./main.js'); } catch (e) { if (!main || !(e instanceof TypeError) || !/module/i.test(e.message)) throw e; console.warn(e); await nap(1500); moLai(); } // đứt đúng lúc trình duyệt ghép mã: mở lại trang, mấy tệp kia đã nằm trong máy
