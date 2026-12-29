"""Gói mọi thứ đã dựng thành tệp cho game: python goi.py <thư mục dựng> <thư mục ra>
nuoc-khoi.bin (lưới), nuoc-khoi.webp + nuoc-huong.webp (màu, hướng mặt), nuoc-tung.webp (tờ khung hình), nuoc-vai.webp (dải nước, vòi, bọt)"""
import sys, io, json, gzip, struct, numpy as np; from PIL import Image; from scipy import ndimage as nd
SRC, OUT = sys.argv[1:3]; Q = lambda k, d: d
def fill(a, m, n=24):  # loang màu ra ngoài mép để thu nhỏ không dính nền
    i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); return a[tuple(i)]
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
def webp(a, name, q, alpha=None, aq=70):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1'));
    if alpha is not None: im = im.convert('RGB'); im.putalpha(Image.fromarray((np.clip(alpha, 0, 1) * 255 + .5).astype('u1')))
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, alpha_quality=aq, exact=True); open(f'{OUT}/{name}.webp', 'wb').write(b.getvalue()); im.save(f'{SRC}/{name}.png'); return len(b.getvalue()) / 1024
def small(a, m, k):  # thu nhỏ k lần, chỉ lấy điểm có dữ liệu
    h, w = m.shape; a = a.reshape(h // k, k, w // k, k, -1); w_ = m.reshape(h // k, k, w // k, k, 1).astype(float); s = w_.sum((1, 3)); return (a * w_).sum((1, 3)) / np.maximum(s, 1e-6), s[..., 0] > 0
# ---------- Khối ----------
W, H = 1536, 1280; SPOT = dict(whale=(0, 0, 704), song=(704, 0, 832), shark=(0, 704, 576), re=(576, 832, 448), sword=(1024, 832, 384)); col = np.zeros((H, W, 3)); nor = np.full((H, W, 3), .5); head, raw = {}, b''
def octa(n): n = n / (np.abs(n).sum(1, keepdims=True) + 1e-9); a = n[:, :2].copy(); b = n[:, 2] < 0; a[b] = (1 - np.abs(n[b][:, 1::-1])) * np.where(n[b][:, :2] >= 0, 1, -1); return np.clip(np.round(a * 127), -127, 127).astype(int)
def planes(a, bits): a = np.diff(a.astype(np.int64), axis=0, prepend=0) & ((1 << bits) - 1); return b''.join(((a[:, c] >> s) & 255).astype('u1').tobytes() for c in range(a.shape[1]) for s in range(0, bits, 8))
for name, (x, y, size) in SPOT.items():
    d = np.load(f'{SRC}/{name}-khoi.npz'); cov = d['cov']; S = cov.shape[0]; occ = d['occ'].astype(float); om = occ > 0; occ = nd.zoom(fill(occ, om), 2, order=1); c = d['color'].astype(float); g = c[..., 3:]; ao = np.clip(occ, 0, 1)[..., None]
    c = c[..., :3] * (.30 + .70 * ao) * (1 + .0 * g); c2, m = small(c, cov, 2); n2, _ = small(d['nor'].astype(float), cov, 2); n2 /= np.linalg.norm(n2, axis=-1, keepdims=True) + 1e-6
    c2, n2 = fill(c2, m), fill(n2, m); im = lambda a: np.stack([np.asarray(Image.fromarray(a[..., i].astype('f')).resize((size, size), Image.LANCZOS)) for i in range(3)], -1); c2, n2 = im(c2)[::-1], im(n2)[::-1]  # lật để hàng đầu ảnh ứng với v lớn
    col[y:y + size, x:x + size] = c2; nor[y:y + size, x:x + size] = n2 * .5 + .5
    V, uv, tri = d['V'].astype(float), d['uv'].astype(float), d['tri']; U = np.stack([(x + uv[:, 0] * size) / W, (y + (1 - uv[:, 1]) * size) / H], 1); lo, hi = V.min(0), V.max(0); rec = np.concatenate([np.round((V - lo) / (hi - lo) * 65535).astype(int), octa(d['N']), np.round(U * 65535).astype(int)], 1)
    uq, inv = np.unique(rec, axis=0, return_inverse=True); t = inv.ravel()[tri]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; order, seen = [], {}
    for k in t.ravel():
        if k not in seen: seen[k] = len(order); order.append(k)
    t = np.array([seen[k] for k in t.ravel()]).reshape(-1, 1); uq = uq[order]; head[name] = dict(v=len(uq), t=len(t) // 3, lo=np.round(lo, 4).tolist(), hi=np.round(hi, 4).tolist(), at=len(raw)); raw += planes(uq[:, :3], 16) + planes(uq[:, 3:5], 8) + planes(uq[:, 5:7], 16) + planes(t, 16)
kb = dict(khoi=webp(srgb(np.clip(col, 0, 1)), 'nuoc-khoi', 62), huong=webp(nor, 'nuoc-huong', 60))
# ---------- Tờ khung hình ----------
CELL = dict(vanh=(256, 152), cot=(224, 252), toe=(192, 136)); N = 24; COL = 8; rows, y = {}, 0; TW = 2048; TH = sum(h * 3 for _, h in CELL.values()); T = np.zeros((TH, TW, 4)); T[..., :2] = .5
for name, (w, h) in CELL.items():
    d = np.load(f'{SRC}/{name}.npz'); F = d['frames'].astype(float); pick = np.linspace(0, 30, N)
    for i, p in enumerate(pick):
        f = F[int(round(p))]; a = np.clip(f[..., 3], 0, 1); m = a > .2; c = np.where(m[..., None], f[..., :3] / np.maximum(a[..., None], 1e-3), 0); c = fill(c, m) if m.any() else c; c = np.concatenate([c, a[..., None]], -1); r = np.stack([np.asarray(Image.fromarray(c[..., k].astype('f')).resize((w, h), Image.BOX)) for k in range(4)], -1); r[:1] = r[-1:] = 0; r[:, :1] = r[:, -1:] = 0
        gx, gy = (i % COL) * w, y + (i // COL) * h; T[gy:gy + h, gx:gx + w] = r
    rows[name] = dict(u=w / TW, v=h / TH, y=y / TH, wide=float(d['wide']), tall=float(d['tall']), T=float(d['T']) * 31 / 32, n=N, col=COL); y += 3 * h
print('tờ nước', T.shape); kb['tung'] = webp(T[..., :3], 'nuoc-tung', 46, T[..., 3], 45)
# ---------- Dải nước ----------
d = np.load(f'{SRC}/vai.npz')['frames'][0].astype(float); a = np.clip(d[..., 3], 0, 1); m = a > .2; c = fill(np.where(m[..., None], d[..., :3] / np.maximum(a[..., None], 1e-3), 0), m); kb['vai'] = webp(c, 'nuoc-vai', 60, a, 60)
# ---------- Vòi bạch tuộc (một nhịp giác hút) và bọt ren, lặp lại được ----------
n = 256; v, u = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n, indexing='ij'); rng = np.random.default_rng(2)
def tile(fx, fy, seed, k=5):  # nhiễu lặp khít mép
    r = np.random.default_rng(seed); s = 0
    for i in range(1, k + 1):
        for _ in range(3): a_, b_ = r.integers(-fx * i, fx * i + 1), r.integers(-fy * i, fy * i + 1); s = s + np.sin(2 * np.pi * (a_ * u + b_ * v) + r.uniform(0, 6.28)) / i
    return s
hh = .10 * tile(4, 4, 1) * .25 + .05 * tile(12, 10, 5) * .3; sk = .5 + .16 * tile(3, 2, 8)
su = np.zeros((n, n)); cup = su.copy()
for s_, off in ((-1, 0.), (1, .5)):
    for k in range(-1, 3): dx, dy = (u - (.5 + s_ * .098)) / .088, (v - (off + k + .25) ) / .23; r = np.hypot(dx, dy); hh = np.maximum(hh, .9 * np.exp(-((r - .74) / .20) ** 2) + .1) * (r < 1.25) + hh * (r >= 1.25); hh = np.where(r < .55, .10 + .25 * r, hh); su = np.maximum(su, (r < 1.02) * 1.); cup = np.maximum(cup, (r < .50) * 1.)
hh = nd.gaussian_filter(hh, 1.6, mode='wrap'); gy, gx = np.gradient(np.pad(hh, 1, mode='wrap')); gx, gy = gx[1:-1, 1:-1] * 7.5, gy[1:-1, 1:-1] * 7.5; L = np.sqrt(1 + gx ** 2 + gy ** 2); mask = np.clip(.12 + .30 * sk * .6 + su * .55 - cup * .60 + .0, 0, 1); kb['voi'] = webp(np.stack([-gx / L * .5 + .5, -gy / L * .5 + .5, mask], -1), 'nuoc-voi', 70)
n = 512; v, u = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n, indexing='ij'); wx, wy = .018 * tile(2, 2, 11), .018 * tile(2, 2, 12)
def cells(k, seed):
    p = np.random.default_rng(seed).uniform(.08, .92, (k, k, 2)); X, Y = ((u + wx) % 1) * k, ((v + wy) % 1) * k; ix, iy = np.floor(X).astype(int), np.floor(Y).astype(int); D = []
    for j in (-1, 0, 1):
        for i in (-1, 0, 1): q = p[(iy + j) % k, (ix + i) % k]; D.append(np.hypot(ix + i + q[..., 0] - X, iy + j + q[..., 1] - Y))
    D = np.sort(np.stack(D), 0); return D[1] - D[0], D[0]
e1, d1 = cells(7, 1); e2, d2 = cells(17, 2); e3, d3 = cells(37, 3); g = .5 + .22 * tile(3, 3, 21); lace = np.clip(1 - e1 / (.10 + .22 * np.clip(g, 0, 1)), 0, 1) ** .8 * .9 + np.clip(1 - e2 / .22, 0, 1) * .55 * np.clip(g * 1.3, 0, 1) + np.clip(1 - e3 / .25, 0, 1) * .25; lace = np.clip(lace * (.35 + .9 * g), 0, 1); strk = np.clip(.5 + .16 * tile(2, 20, 31, 6), 0, 1); hgt = np.clip(.5 + .14 * tile(4, 4, 41, 7), 0, 1)
kb['bot'] = webp(np.stack([lace, strk, hgt], -1), 'nuoc-bot', 55)
hd = json.dumps(dict(khoi=head, tung=rows), separators=(',', ':')).encode(); hd += b' ' * (-len(hd) % 4); blob = gzip.compress(struct.pack('<I', len(hd)) + hd + raw, 9); open(f'{OUT}/nuoc.bin', 'wb').write(blob); kb['bin'] = len(blob) / 1024
print({k: round(x) for k, x in kb.items()}, 'tổng', round(sum(kb.values())), 'KB')
