// Đồ nặng nằm ngoài mã: lưới, ảnh. Bản đã gói thì tên tệp có mã băm (tools/build.mjs thay __ASSETS__), chạy từ mã nguồn thì lấy thẳng trong assets/
const LIST = typeof __ASSETS__ === 'undefined' ? null : __ASSETS__, nap = (t) => new Promise((ok) => setTimeout(ok, t));
export const BUILT = !!LIST;
export const asset = (name) => (LIST ? LIST[name] : `assets/${name}`);
// Mạng yếu hay đang bật tiết kiệm dữ liệu: chỉ kéo thứ đang cần
export const thrifty = () => { const c = navigator.connection; return !!c && (c.saveData || /2g|3g/.test(c.effectiveType ?? '')); };
const QUIET = 12000; // im lặng chừng này mili giây thì coi như đường truyền đã chết
// Kéo một tệp về, đứt thì kéo lại. Mất mạng thì chờ có mạng rồi mới kéo tiếp, không bỏ cuộc giữa trận
export async function pull(name, tries = 8) {
  if (!asset(name)) throw new Error(`không mang theo ${name}`); // trang xem chỉ gói đồ của vài tướng
  for (let n = 0; ; n++) {
    const cut = new AbortController(); let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => cut.abort(), QUIET); };
    try {
      alive(); const r = await fetch(asset(name), { signal: cut.signal }); if (!r.ok) throw new Error(`${name}: ${r.status}`);
      const parts = [], body = r.body.getReader(); for (;;) { const { done, value } = await body.read(); if (done) break; alive(); parts.push(value); }
      const b = await new Blob(parts).arrayBuffer(); if (!asset(name).endsWith('.json')) return b;
      return Uint8Array.from(atob(JSON.parse(new TextDecoder().decode(b))), (c) => c.charCodeAt(0)); // nơi nào không cho tải tệp nhị phân thì gói thành chữ
    } catch (e) { if (n + 1 >= tries) throw e; } finally { clearTimeout(timer); }
    if (navigator.onLine === false) await Promise.race([new Promise((ok) => addEventListener('online', ok, { once: true })), nap(15000)]); else await nap(Math.min(8000, 800 * 2 ** n));
  }
}
export async function image(name, wide) { const b = await createImageBitmap(new Blob([await pull(name)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(wide && { resizeWidth: wide, resizeHeight: wide, resizeQuality: 'high' }) }); return b; }
