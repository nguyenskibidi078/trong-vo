// Chạy đầu tiên, nhẹ, để mặt trống hiện ngay rồi mới kéo phần nặng về. Mạng yếu hay đứt giữa chừng thì tự kéo lại, không bắt người chơi tải lại trang
import { shell } from './view/shell.js';

const { main, size, kb } = document.documentElement.dataset, nap = (t) => new Promise((ok) => setTimeout(ok, t)); // chỉ bản đã gói bằng tools/build.mjs mới có ba số này
const QUIET = 12000; // im lặng chừng này mili giây thì coi như đường truyền đã chết

async function pull(n) {
  const cut = new AbortController(); let timer, got = 0; const alive = () => { clearTimeout(timer); timer = setTimeout(() => cut.abort(), QUIET); };
  try {
    alive(); const r = await ((n ? null : self.game) ?? fetch(main, { signal: cut.signal })); if (!r.ok) throw new Error(r.status);
    const body = r.body.getReader(), dead = new Promise((_, no) => cut.signal.addEventListener('abort', () => no(new Error('im lặng')))); dead.catch(() => {});
    for (const t0 = performance.now(); ;) { const { done, value } = await Promise.race([body.read(), dead]); if (done) return; alive(); got += value.length; const k = Math.min(1, got / size); if (performance.now() - t0 > 120) shell.progress(k * 0.6, `Đang tải ${Math.round(k * kb)}/${kb} KB`); }
  } finally { clearTimeout(timer); }
}
if (main) for (let n = 0; ; n++) {
  try { await pull(n); break; } catch { if (n > 5) location.reload(); }
  if (navigator.onLine) { shell.progress(0, 'Mạng yếu, đang thử lại'); await nap(Math.min(8000, 1000 * 2 ** n)); }
  else { shell.progress(0, 'Mất mạng, có lại là tải tiếp'); await Promise.race([new Promise((ok) => addEventListener('online', ok, { once: true })), nap(8000)]); }
}
shell.progress(0.04, 'Đang dựng sân'); await Promise.race([new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok)))), nap(300)]); // dựng sân bắt đầu bằng hơn nửa giây bận liền một mạch, nên để mặt trống hiện ra đã
await import('./main.js');
// Từ lần sau thì mở bằng bản đã lưu trong máy, không cần chờ mạng
if (main) setTimeout(() => navigator.serviceWorker?.register('./sw.js').catch(() => {}), 6000);
