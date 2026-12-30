"""Gói phần dùng chung và bộ của bốn tướng: python goi2.py <thư mục dựng> <thư mục ra> [chung dat lua muc khong set no]
<bộ>.bin: các lưới; <bộ>.webp + <bộ>-huong.webp: màu và hướng mặt; chung-*.webp: khói lửa, đá, mặt sân nứt, dải chém"""
import sys, io, json, gzip, struct, numpy as np; from PIL import Image; from scipy import ndimage as nd
SRC, OUT = sys.argv[1:3]; WANT = sys.argv[3:] or ['chung', 'dat', 'lua', 'muc', 'khong', 'set', 'no', 'suong']; KB = {}
def fill(a, m): return a[tuple(nd.distance_transform_edt(~m, return_distances=False, return_indices=True))]
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
def webp(a, name, q, aq=60, exact=True):
    im = Image.fromarray((np.clip(a[..., :3], 0, 1) * 255 + .5).astype('u1'))
    if a.shape[-1] == 4: im = im.convert('RGB'); im.putalpha(Image.fromarray((np.clip(a[..., 3], 0, 1) * 255 + .5).astype('u1')))
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, alpha_quality=aq, exact=exact); open(f'{OUT}/{name}.webp', 'wb').write(b.getvalue()); Image.open(io.BytesIO(b.getvalue())).save(f'{SRC}/{name}.png'); KB[name] = round(len(b.getvalue()) / 1024)
shrink = lambda a, w, h, f=Image.LANCZOS: np.stack([np.asarray(Image.fromarray(a[..., i].astype('f')).resize((w, h), f)) for i in range(a.shape[-1])], -1)
def small(a, m):
    h, w = m.shape; a = a.reshape(h // 2, 2, w // 2, 2, -1); k = m.reshape(h // 2, 2, w // 2, 2, 1).astype(float); s = k.sum((1, 3)); return (a * k).sum((1, 3)) / np.maximum(s, 1e-6), s[..., 0] > 0
def octa(n): n = n / np.abs(n).sum(1, keepdims=True); a = n[:, :2].copy(); b = n[:, 2] < 0; a[b] = (1 - np.abs(n[b][:, 1::-1])) * np.where(n[b][:, :2] >= 0, 1, -1); return np.clip(np.round(a * 127), -127, 127).astype(int) & 255
def planes(a, bits):
    a = np.diff(a.astype(np.int64), axis=0, prepend=0) & ((1 << bits) - 1); return b''.join(((a[:, c] >> s) & 255).astype('u1').tobytes() for c in range(a.shape[1]) for s in range(0, bits, 8))
class Bin:
    def __init__(s): s.h, s.raw = {}, b''
    def add(s, name, V, tri, uv=None, n=None, j=None, ao=None):  # thứ tự: vị trí, uv, hướng mặt, khớp, bóng khe
        lo, hi = V.min(0), V.max(0); C = [np.round((V - lo) / (hi - lo) * 4095).astype(int)]; W = [3]; B = [16]
        for a, w, b in ((None if uv is None else np.round(np.clip(uv, 0, 1) * 4095).astype(int), 2, 16), (None if n is None else octa(n), 2, 8), (None if j is None else np.round(j * [1, 1, 255, 255]).astype(int), 4, 8), (None if ao is None else np.round(np.clip(ao, 0, 1) * 255).astype(int)[:, None], 1, 8)):
            if a is not None: C.append(a); W.append(w); B.append(b)
        rec = np.concatenate(C, 1); uq, inv = np.unique(rec, axis=0, return_inverse=True); t = inv.ravel()[tri]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; order, seen = [], {}
        for k in t.ravel():
            if k not in seen: seen[k] = len(order); order.append(k)
        t = np.array([seen[k] for k in t.ravel()]).reshape(-1, 1); uq = uq[order]; s.h[name] = dict(v=len(uq), t=len(t) // 3, lo=np.round(lo, 4).tolist(), hi=np.round(hi, 4).tolist(), at=len(s.raw), a=''.join(k for k, q in zip('unja', (uv, n, j, ao)) if q is not None)); c = 0
        for w, b in zip(W, B): s.raw += planes(uq[:, c:c + w], b); c += w
        s.raw += planes(t, 16)
    def save(s, name, **more): hd = json.dumps(dict(luoi=s.h, **more), separators=(',', ':')).encode(); hd += b' ' * (-len(hd) % 4); b = gzip.compress(struct.pack('<I', len(hd)) + hd + s.raw, 9); open(f'{OUT}/{name}.bin', 'wb').write(b); KB[name + '.bin'] = round(len(b) / 1024)
def atlas(b, spots, W, H, name, q=(56, 64), k=.62, aq=50):  # các con chung một tấm
    col, nor = np.zeros((H, W, 4)), np.full((H, W, 3), .5)
    for n, (x, y, size) in spots.items():
        d = np.load(f'{SRC}/{n}-khoi.npz'); cov = d['cov']; occ = d['occ'].astype(float); occ = nd.zoom(fill(occ, occ > 0), 2, order=1); c = d['color'].astype(float); c[..., :3] *= (.32 + .68 * np.clip(occ, 0, 1))[..., None]; c2, m = small(c, cov); n2, _ = small(d['nor'].astype(float), cov); n2 /= np.linalg.norm(n2, axis=-1, keepdims=True) + 1e-6; c2, n2 = fill(c2, m), fill(n2, m); col[y:y + size, x:x + size] = shrink(c2, size, size)[::-1]; nor[y:y + size, x:x + size] = shrink(n2, size, size)[::-1] * .5 + .5
        uv = d['uv'].astype(float); b.add(n, d['V'].astype(float), d['tri'], uv=np.stack([(x + uv[:, 0] * size) / W, (y + (1 - uv[:, 1]) * size) / H], 1), j=d['J'].astype(float))
    col[..., :3] = srgb(np.clip(col[..., :3], 0, 1)); webp(col, name, q[0], aq); webp(shrink(nor, int(W * k), int(H * k)), name + '-huong', q[1])
def da(b, n): d = np.load(f'{SRC}/da-{n}.npz'); b.add(n, d['V'].astype(float), d['tri'], n=d['N'].astype(float), ao=d['ao'].astype(float))
if 'chung' in WANT:
    CELL = [('no', 192, 124, 8), ('cuon', 128, 128, 12), ('luoi', 96, 160, 16)]; TW = 1536; R = {}; y = 0; T = []
    for n, w, h, cols in CELL:
        d = np.load(f'{SRC}/may-{n}.npz'); F = d['frames'].astype(float); N = len(F); rows = -(-N // cols); S = np.zeros((rows * h, TW, 4))
        for i, f in enumerate(F):
            if f.max() > 2: f = f / 255
            a = np.clip(f[..., 3], 0, 1); m = a > .02; c = fill(f[..., :3], m) if m.any() else f[..., :3]; r = shrink(np.concatenate([c, a[..., None]], -1), w, h, Image.BOX); yy, xx = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(xx, w - 1 - xx) / (w * .07), yy / (h * .06)); r[..., 3] *= np.clip(e, 0, 1); 
            if n != 'no' and n != 'luoi': r[..., 3] *= np.clip((h - 1 - yy) / (h * .07), 0, 1)
            S[i // cols * h:(i // cols + 1) * h, i % cols * w:(i % cols + 1) * w] = r
        R[n] = dict(u=w / TW, h=h, y=y, c=cols, n=N, wide=float(d['wide']), tall=float(d['tall']), T=float(d['T'])); y += rows * h; T.append(S)
    for r in R.values(): r['v'] = r.pop('h') / y; r['y'] = r['y'] / y
    webp(np.vstack(T), 'chung-may', 42, 26, False); webp(np.load(f'{SRC}/tam-da.npy'), 'chung-da', 58); webp(np.load(f'{SRC}/tam-nen.npy'), 'chung-nen', 40, 40); webp(np.load(f'{SRC}/tam-dai.npy'), 'chung-dai', 46, 40, False); b = Bin(); [da(b, f'tang{i}') for i in range(3)]; b.save('chung', may=R)
if 'dat' in WANT: b = Bin(); atlas(b, dict(steed=(0, 0, 448), tusker=(448, 0, 512), cock=(0, 512, 400)), 960, 912, 'dat'); [da(b, n) for n in ('vach', 'nui0', 'nui1')]; b.save('dat')
if 'lua' in WANT: b = Bin(); atlas(b, dict(iron=(0, 0, 576), giao=(576, 0, 224)), 800, 576, 'lua'); b.save('lua')
if 'muc' in WANT: b = Bin(); atlas(b, dict(tiger=(0, 0, 544), head=(544, 0, 512), crane=(0, 544, 400)), 1056, 944, 'muc', q=(52, 62)); b.save('muc'); webp(np.load(f'{SRC}/tam-vay.npy'), 'muc-vay', 60)
if 'set' in WANT: b = Bin(); atlas(b, dict(riu=(0, 0, 352), cot=(352, 0, 288)), 640, 352, 'set'); da(b, 'may'); b.save('set')
if 'no' in WANT: b = Bin(); atlas(b, dict(thanh=(0, 0, 416), bay=(416, 0, 224), chong=(416, 224, 192), ten=(640, 0, 160), quy=(800, 0, 384)), 1184, 416, 'no'); b.save('no')
if 'suong' in WANT: b = Bin(); atlas(b, dict(bach=(0, 0, 448)), 448, 448, 'suong'); b.save('suong')
if 'khong' in WANT:
    b = Bin(); nu, nv = 14, 48; v, u = np.meshgrid(np.linspace(0, 1, nv + 1), np.linspace(0, 1, nu + 1), indexing='ij')
    def at(u, v): a = (v - .5) * 4.5; w = .6 * np.sin(np.pi * np.clip(v, .0001, .9999)) ** .75; s = np.sin(u * 2 * np.pi); r = 1.5 + np.cos(u * 2 * np.pi) * w; return np.stack([np.sin(a) * r, np.cos(a) * r, np.sign(s) * np.abs(s) ** 1.5 * w * .55], -1)
    P = at(u, v); e = 1e-3; du = at(u + e, v) - at(u - e, v); dv = at(u, np.clip(v + e, 0, 1)) - at(u, np.clip(v - e, 0, 1)); n = np.cross(du, dv); l = np.linalg.norm(n, axis=-1, keepdims=True); n = np.where(l > 1e-12, n / np.maximum(l, 1e-12), [0, 0, 1.]); c = np.stack([np.sin((v - .5) * 4.5) * 1.5, np.cos((v - .5) * 4.5) * 1.5, 0 * v], -1); s = np.sign(((P - c) * n).sum(-1, keepdims=True)); n = n * np.where(s == 0, 1, s); F = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]; T = np.array([t for f in F for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))]); b.add('trang', P.reshape(-1, 3), T, uv=np.stack([u, v], -1).reshape(-1, 2), n=n.reshape(-1, 3)); b.save('khong'); webp(np.load(f'{SRC}/tam-trang.npy'), 'khong-trang', 58)
print(KB, 'tổng', sum(KB.values()), 'KB')
