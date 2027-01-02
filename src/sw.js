// Lưu cả game vào máy. tools/build.mjs chèn V (tên bản), MAIN (tệp mã chính của bản), FILES (mã, lưu ngay) và HEAVY (lưới, ảnh trong assets/, trang tự cất khi tải về, xem src/view/assets.js) lên đầu tệp này, chạy từ mã nguồn thì không dùng tới
const NAME = 'trong-vo-', KEEP = 'do-trong-vo', path = (u) => new URL(u, location.href).pathname, mine = async (q) => (await caches.open(NAME + V)).match(q), nang = new Set(HEAVY.map(path));
// Tên tệp có mã băm nên bản trước đã có thì chép sang, khỏi tải lại. Đứt giữa chừng thì cái nào xong vẫn còn đó, lần mở sau chỉ tải phần thiếu. Đủ hết mới được dùng, nên không bao giờ lẫn nửa cũ nửa mới
async function luu() {
  const c = await caches.open(NAME + V), con = [...FILES]; const mot = async () => { for (let f; (f = con.shift()); ) {
    if (f !== './' && (await c.match(f))) continue; let r = f !== './' && /-\w{8}\.js$/.test(f) ? await caches.match(f) : null; if (!r) { r = await fetch(f, f === './' ? { cache: 'no-cache' } : {}); if (!r.ok) throw new Error(`${f}: ${r.status}`); }
    if (f === './' && !(await r.clone().text()).includes(MAIN)) throw new Error('trang chính và sw.js đang là hai bản khác nhau'); await c.put(f, r); // máy chủ vừa đổi bản đúng lúc này thì thôi, để lần sau
  } }; await Promise.all([mot(), mot()]); // mỗi lúc hai tệp thôi, nhường đường truyền cho người đang chơi
}
self.oninstall = (e) => { self.skipWaiting(); e.waitUntil(luu()); };
// Giữ lại bản ngay trước: trang cũ còn đang mở ở thẻ khác vẫn gọi tới mã của nó, mà trên mạng thì đã xoá rồi
self.onactivate = (e) => e.waitUntil(Promise.all([caches.open(KEEP).then(async (c) => { for (const q of await c.keys()) if (!nang.has(path(q.url))) await c.delete(q); }), caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(NAME) && k !== NAME + V).slice(0, -1).map((k) => caches.delete(k))))]));
self.onfetch = (e) => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin || q.headers.has('range')) return; // đang tải nối thì để nguyên cho mạng lo
  if (nang.has(path(q.url))) return e.respondWith(caches.open(KEEP).then(async (c) => { const old = await c.match(q); if (old) return old; const r = await fetch(q); if (r.ok && q.destination === 'image') e.waitUntil(c.put(q, r.clone()).catch(() => {})); return r; })); // ảnh do CSS gọi thì trang không tự cất được
  if (q.mode !== 'navigate') return e.respondWith(mine(q).then(async (r) => r || (await caches.match(q, { ignoreSearch: true })) || fetch(q))); // không có trong bản này thì là trang của bản trước đang hỏi;
  // Trang chính thì hỏi mạng trước để có bản mới, quá 1,5 giây chưa trả lời thì dùng bản trong máy. Có bản mới mà mạng ì ạch thì cũng chơi bản trong máy trước, bản mới tải dần ở phía sau cho lần mở sau
  const t0 = Date.now(), net = fetch(q.url, { cache: 'no-cache' }).then((r) => (r.ok ? r : Promise.reject(r.status))); net.catch(() => {});
  const cho = async (old) => Promise.race([net.then(async (r) => (Date.now() - t0 > 700 && !(await r.clone().text()).includes(MAIN) ? old : r)).catch(() => old), new Promise((ok) => setTimeout(ok, 1500, old))]);
  e.respondWith(mine('./').then((old) => (old ? cho(old) : net)));
};
