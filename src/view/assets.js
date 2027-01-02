// Đồ nặng nằm ngoài mã: lưới, ảnh. Bản đã gói thì tên tệp có mã băm (tools/build.mjs thay __ASSETS__), chạy từ mã nguồn thì lấy thẳng trong assets/
import { TOUCH } from './device.js';
const LIST = typeof __ASSETS__ === 'undefined' ? null : __ASSETS__, CO = typeof __CO__ === 'undefined' ? {} : __CO__, TEP_MA = JSON.parse(globalThis.document?.documentElement?.dataset?.goi ?? '{}'), nap = (t) => new Promise((ok) => setTimeout(ok, t)); // CO: cỡ từng tệp, TEP_MA: mã riêng của từng tướng nằm ở những tệp nào
export const BUILT = !!LIST;
export const asset = (name) => (LIST ? LIST[name] : `assets/${name}`);
const QUIET = 12000, KEEP = 'do-trong-vo', now = () => performance.now(); // QUIET: im lặng chừng này mili giây thì coi như đường truyền đã chết. KEEP: ngăn lưu trong máy, sw.js dùng chung

// ---------- Mạng nhanh hay chậm ----------
// navigator.connection chỉ biết loại sóng: 4G yếu nó vẫn ghi 4g, còn iPhone thì không có. Nên đo thẳng: trong lúc có tệp đang về thì mỗi giây về được bao nhiêu.
// boot.js đo sẵn lúc kéo mã game (self.toc). Chưa đo được gì thì lấy số của lần chơi trước
const TOC = 'trong-vo-toc', luu = (fn) => { try { return fn(localStorage); } catch { return null; } };
let toc = globalThis.toc || Number(luu((s) => s.getItem(TOC))) || 0, so = 0, lau = 0, tu = 0; // toc: nghìn bit mỗi giây, 0 là chưa biết
function dem(n) { // n byte vừa về
  const t = now(); if (tu) lau += Math.min(t - tu, 3000); tu = t; so += n; if (lau < 400 || (so < 30000 && lau < 2500)) return;
  const k = (so * 8) / lau; toc = toc ? toc + (k - toc) * Math.min(0.7, lau / 1000) : k; so = lau = 0; luu((s) => s.setItem(TOC, Math.round(toc)));
}
export const nhanh = () => toc;
const keu = () => { const c = globalThis.navigator?.connection; return !!c && (c.saveData || /2g|3g/.test(c.effectiveType ?? '')); };
// Mạng yếu hay đang bật tiết kiệm dữ liệu: chỉ kéo thứ đang cần
export const thrifty = () => keu() || (toc > 0 && toc < 1500);
// Chậm vừa vừa thì vẫn tải sẵn được, nhưng lấy bản ảnh nhỏ: trên màn điện thoại nhìn như nhau mà nhẹ bằng một phần ba
const cham = () => keu() || (toc > 0 && toc < (TOUCH ? 12000 : 5000));

// ---------- Ngăn lưu trong máy ----------
// Tự cất lấy, không đợi sw.js: lần mở đầu tiên sw.js chưa chạy, mà người mạng yếu thì càng không nên bắt tải lại ở lần thứ hai
let ngan; const mo = () => (ngan ??= BUILT && globalThis.caches ? caches.open(KEEP).catch(() => null) : Promise.resolve(null));
const url = (name) => new URL(asset(name), globalThis.document?.baseURI ?? 'http://x/').href;
// Tên tệp có mã băm của chính nó, nên tệp hỏng hay tải thiếu là biết ngay
async function dung(name, b) { const co = CO[name]; if (co && b.byteLength !== co) return false; const h = LIST && /-([0-9a-f]{8})\.\w+$/.exec(asset(name))?.[1], S = globalThis.crypto?.subtle; if (!h || !S) return true; const d = new Uint8Array(await S.digest('SHA-1', b)); return [...d.subarray(0, 4)].map((x) => x.toString(16).padStart(2, '0')).join('') === h; }
async function trongMay(name) { try { const c = await mo(), r = await c?.match(url(name)); if (!r) return null; const b = await r.arrayBuffer(); if (await dung(name, b)) return b; await c.delete(url(name)); } catch { /* máy không cho lưu thì tải từ mạng */ } return null; }
const cat = (name, b) => mo().then((c) => c?.put(url(name), new Response(b, { headers: { 'content-type': 'application/octet-stream', 'content-length': String(b.byteLength) } }))).catch(() => {});

// ---------- Hàng chờ ----------
// uu(): số càng nhỏ càng cần, hỏi lại mỗi lần nên đổi ý giữa chừng cũng được. Từ NEN trở lên là tải sẵn: chỉ chạy khi không còn gì gấp, có việc gấp thì dừng tại chỗ, lát sau tải nối từ chỗ đó
export const NEN = 9; const viec = new Set(); let im = false;
const gap = (v) => v.uu() < NEN, chay = () => [...viec].filter((v) => v.cut);
export const yen = (on) => { im = on; dieu(); }; // đang đấu online thì đừng tải sẵn, nhường đường truyền cho trận
function dieu() {
  const can = [...viec].filter(gap).sort((a, b) => a.uu() - b.uu()); let on = chay(); const nhieu = im ? 1 : toc && toc < 1500 ? 3 : 6, sanDuoc = !im && !thrifty();
  if (can.length || !sanDuoc) for (const v of on) if (!gap(v)) { v.nhuong = true; v.cut.abort(); }
  on = on.filter((v) => !v.nhuong); for (const v of can.length ? can : sanDuoc ? viec : []) { if (on.length >= (can.length ? nhieu : 2)) break; if (!v.cut && v.san) { v.san = false; on.push(v); keo(v); } }
  if (can.length) can.forEach(gop); else tong = ve = 0;
}
let tong = 0, ve = 0; // của những tệp cần cho trận sắp đánh: phải về bao nhiêu byte, đã về bao nhiêu
const gop = (v) => { if (!v.tinh && v.uu() < NEN - 1) { v.tinh = true; tong += v.co; ve += v.got; } };
// Đã tải được mấy phần những thứ đang cần, và ước chừng còn mấy giây. Không tải gì thì trả null
export const tien = () => { for (const v of viec) gop(v); return tong ? { k: Math.min(1, ve / tong), con: toc ? ((tong - ve) * 8) / toc / 1000 : Infinity } : null; };
// Cất cả game vào máy để lần sau mở là có ngay. Chờ tải xong phần cần cho trận đầu đã
export async function cho() { for (let i = 0; i < 60 && [...viec].some(gap); i++) await nap(2000); if (BUILT) navigator.serviceWorker?.register('./sw.js').catch(() => {}); }
const lai = (v) => { if (v.tinh) ve -= v.got; v.got = 0; v.parts = []; };
async function keo(v) {
  const cut = (v.cut = new AbortController()); let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => cut.abort(), QUIET); }; let loi = null; if (!chay().some((q) => q !== v)) tu = now(); // đường vừa rảnh xong thì đừng tính quãng rảnh vào tốc độ
  try {
    if (!v.co || v.got < v.co) { // đứt đúng lúc vừa nhận đủ thì khỏi hỏi lại
      alive(); const r = await fetch(asset(v.name), { signal: cut.signal, ...(v.got && { headers: { range: `bytes=${v.got}-` } }) }); if (r.status === 404 && BUILT) cu(); if (r.status === 416) lai(v); if (!r.ok) throw new Error(`${v.name}: ${r.status}`);
      if (v.got && !(r.status === 206 && new RegExp(`^bytes ${v.got}-`).test(r.headers.get('content-range') ?? ''))) lai(v); // máy chủ không chịu gửi nối thì nhận lại từ đầu
      const body = r.body.getReader(); for (;;) { const { done, value } = await body.read(); if (done) break; alive(); dem(value.length); v.parts.push(value); v.got += value.length; if (v.tinh) ve += value.length; v.n = 0; }
    }
    const b = await new Blob(v.parts).arrayBuffer(); const tot = await dung(v.name, b); if (!tot && v.got < v.co) throw new Error(`${v.name}: về thiếu`); if (!tot && !v.hong) { v.hong = true; lai(v); throw new Error(`${v.name}: tệp hỏng`); }
    if (tot) cat(v.name, b); /* hai lần đều không khớp thì có ai đó giữa đường đổi tệp, dùng tạm chứ không cất */ viec.delete(v); v.ok(b);
  } catch (e) { loi = e; } finally { clearTimeout(timer); v.cut = null; }
  if (!loi) return dieu(); if (v.nhuong) { v.nhuong = false; v.san = true; return dieu(); }
  if (++v.n >= v.tries) { viec.delete(v); if (v.tinh) { tong -= v.co; ve -= v.got; } v.no(loi); return dieu(); }
  dieu(); if (globalThis.navigator?.onLine === false) await Promise.race([new Promise((ok) => addEventListener('online', ok, { once: true })), nap(15000)]); else await nap(Math.min(8000, 300 * 3 ** (v.n - 1)));
  v.san = true; dieu();
}
// Kéo một tệp về, đứt thì nối tiếp. Mất mạng thì chờ có mạng rồi mới kéo tiếp. tries: thua liền mấy lần không thêm được byte nào thì mới bỏ cuộc
export async function pull(name, { uu = () => 0, tries = 8 } = {}) {
  if (!asset(name)) throw new Error(`không mang theo ${name}`); // trang xem chỉ gói đồ của vài tướng
  const b = (await trongMay(name)) ?? (await new Promise((ok, no) => { viec.add({ name, uu, tries, ok, no, co: CO[name] ?? 0, parts: [], got: 0, n: 0, san: true, cut: null }); dieu(); }));
  return asset(name).endsWith('.json') ? Uint8Array.from(atob(JSON.parse(new TextDecoder().decode(b))), (c) => c.charCodeAt(0)) : b; // nơi nào không cho tải tệp nhị phân thì gói thành chữ
}
// Mạng chậm thì lấy bản thu nhỏ trong assets/nho/ (art/nho.py), trừ khi bản lớn đã nằm sẵn trong máy. wide: máy này đằng nào cũng thu ảnh về cỡ ấy, vậy thì lấy luôn bản nhỏ
const coSan = async (name) => !!(await mo().then((c) => c?.match(url(name))).catch(() => null));
export async function image(name, wide, opt) {
  const nho = `nho/${name}`, co = LIST && LIST[nho]; if (co && (wide || (cham() && !(await coSan(name))))) { name = nho; wide = 0; }
  return createImageBitmap(new Blob([await pull(name, opt)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(wide && { resizeWidth: wide, resizeHeight: wide, resizeQuality: 'high' }) });
}

// ---------- Mã riêng của từng tướng ----------
// Tải trước bằng fetch để đứt thì thử lại được, xong mới import: import đứt giữa chừng thì có trình duyệt nhớ luôn là hỏng, gọi lại mấy lần cũng vậy, nên lần sau gọi bằng địa chỉ khác đi một chút
export async function lay(goi, id) {
  const L = (TEP_MA[id] ?? []).map((f) => new URL(f, document.baseURI).href); if (!L.length) return goi();
  for (let n = 0, h = 0; ; n++) { // h: số lần chính lệnh import hỏng
    try { await Promise.all(L.map(async (f) => { const r = await fetch(f, { signal: AbortSignal.timeout?.(40000) }); if (r.status === 404) cu(); if (!r.ok) throw new Error(`${f}: ${r.status}`); await r.arrayBuffer(); })); try { return await (h ? import(`${L[0]}?${h}`) : goi()); } catch (e) { h++; throw e; } }
    catch (e) { console.warn(e); } await nap(Math.min(8000, 300 * 3 ** n));
  }
}
// Tệp của bản đang chạy không còn trên mạng nữa, nghĩa là game vừa có bản mới
let bao = false; function cu() { if (bao) return; bao = true; globalThis.dispatchEvent?.(new Event('ban-moi')); }
