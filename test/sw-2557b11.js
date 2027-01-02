// Lưu cả game vào máy. tools/build.mjs chèn V (tên bản), FILES (mã, lưu ngay) và HEAVY (lưới, ảnh trong assets/, dùng tới tệp nào mới lưu tệp ấy) lên đầu tệp này, chạy từ mã nguồn thì không dùng tới
const NAME = 'trong-vo-', KEEP = 'do-trong-vo', path = (u) => new URL(u, location.href).pathname, mine = async (q) => (await caches.open(NAME + V)).match(q);
self.oninstall = (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME + V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' }))))); };
self.onactivate = (e) => e.waitUntil(Promise.all([caches.open(KEEP).then(async (c) => { const now = new Set(HEAVY.map(path)); for (const q of await c.keys()) if (!now.has(path(q.url))) await c.delete(q); }), caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(NAME) && k !== NAME + V).map((k) => caches.delete(k))))]));
self.onfetch = (e) => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  // Tên tệp có mã băm nên đã lưu là đúng mãi
  if (HEAVY.some((f) => path(f) === path(q.url))) return e.respondWith(caches.open(KEEP).then(async (c) => { const old = await c.match(q); if (old) return old; const r = await fetch(q); if (r.ok) e.waitUntil(c.put(q, r.clone()).catch(() => {})); return r; }));
  if (q.mode !== 'navigate') return e.respondWith(mine(q).then((r) => r ?? fetch(q)));
  // Trang chính thì hỏi mạng trước để có bản mới, quá 1,5 giây chưa trả lời thì dùng bản trong máy
  const net = fetch(q.url, { cache: 'no-cache' }).then((r) => (r.ok ? r : Promise.reject(r.status))); net.catch(() => {});
  e.respondWith(mine('./').then((old) => (old ? Promise.race([net.catch(() => old), new Promise((ok) => setTimeout(ok, 1500, old))]) : net)));
};
