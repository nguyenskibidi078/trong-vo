// Lưu cả game vào máy. tools/build.mjs chèn V (tên bản) và FILES lên đầu tệp này, chạy từ mã nguồn thì không dùng tới
const NAME = 'trong-vo-', mine = async (q) => (await caches.open(NAME + V)).match(q);
self.oninstall = (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME + V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' }))))); };
self.onactivate = (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(NAME) && k !== NAME + V).map((k) => caches.delete(k)))));
self.onfetch = (e) => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  if (q.mode !== 'navigate') return e.respondWith(mine(q).then((r) => r ?? fetch(q)));
  // Trang chính thì hỏi mạng trước để có bản mới, quá 1,5 giây chưa trả lời thì dùng bản trong máy
  const net = fetch(q.url, { cache: 'no-cache' }).then((r) => (r.ok ? r : Promise.reject(r.status))); net.catch(() => {});
  e.respondWith(mine('./').then((old) => (old ? Promise.race([net.catch(() => old), new Promise((ok) => setTimeout(ok, 1500, old))]) : net)));
};
