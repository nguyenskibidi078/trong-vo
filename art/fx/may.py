"""Khói, bụi, lửa: giải dòng khí ba chiều (khử phân kỳ bằng FFT, giữ xoáy, sức nổi của khí nóng), rồi chiếu tia ra tờ khung hình.
Mỗi điểm ảnh giữ: R nắng từ trên, G nắng từ bên phải, B độ nóng, A độ dày. Trong game ánh sáng của từng miền mới tô màu lên.
python may.py <no|cuon|luoi> <thư mục ra>"""
import sys, time, numpy as np, scipy.fft as sf; from scipy import ndimage as nd
T0 = time.time(); f4 = np.float32; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Khi:
    def __init__(s, n, h, seed=1):  # n: số ô (x, y, z), z hướng lên; h: cỡ ô, mét
        s.n, s.h = n, h; s.u = np.zeros((3, *n), f4); s.d = np.zeros(n, f4); s.t = np.zeros(n, f4); s.X = np.stack(np.meshgrid(*[np.arange(k, dtype=f4) for k in n], indexing='ij')); s.w = s.X.copy()  # w: chỗ cũ của từng ô khí, để rắc nhiễu mịn chảy theo dòng
        k = [2 * np.pi * (sf.fftfreq(n[0])), 2 * np.pi * sf.fftfreq(n[1]), 2 * np.pi * sf.rfftfreq(n[2] * 2)]; s.K = np.stack(np.meshgrid(*k, indexing='ij')).astype(f4); s.k2 = (s.K ** 2).sum(0); s.k2[0, 0, 0] = 1
        r = np.random.default_rng(seed); s.rng = r; e = [np.minimum(np.arange(k), np.arange(k)[::-1]) for k in n]; s.edge = np.minimum.outer(np.minimum.outer(ss(0, 7, e[0]), ss(0, 7, e[1])), np.where(np.arange(n[2]) < n[2] / 2, 1, ss(0, 7, e[2]))).astype(f4)
    def noise(s, f, seed):  # nhiễu khối mịn, cỡ hạt f ô
        r = np.random.default_rng(seed); a = r.normal(size=[max(3, int(k / f) + 2) for k in s.n]).astype(f4); return nd.zoom(a, [k / q for k, q in zip(s.n, a.shape)], order=3, mode='nearest', grid_mode=True)[:s.n[0], :s.n[1], :s.n[2]]
    def solve(s):  # soi gương qua mặt đất nên khí không chui xuống sàn
        n = s.n[2]; g = np.concatenate([s.u, s.u[..., ::-1] * np.array([1, 1, -1], f4)[:, None, None, None]], -1); G = sf.rfftn(g, axes=(1, 2, 3), workers=4); p = (s.K * G).sum(0) / s.k2; G -= s.K * p; s.u = sf.irfftn(G, s=g.shape[1:], axes=(1, 2, 3), workers=4)[..., :n].astype(f4)
    def step(s, dt, buoy=6., weight=0., curl=.35, cool=1., thin=.2, drag=.0):
        q = dt / s.h; b = s.X - s.u * q; b = s.X - np.stack([nd.map_coordinates(c, b * .5 + s.X * .5, order=1, mode='nearest') for c in s.u]) * q
        go = lambda a: nd.map_coordinates(a, b, order=1, mode='nearest').astype(f4); s.u = np.stack([go(c) for c in s.u]); s.d = go(s.d) * np.exp(-thin * dt) * s.edge; s.t = go(s.t); s.w = np.stack([go(c) for c in s.w]); s.t *= np.exp(-cool * dt * (.4 + s.t))
        s.u[2] += dt * (buoy * s.t - weight * s.d); g = np.gradient(s.u, axis=(1, 2, 3)); w = np.stack([g[1][2] - g[2][1], g[2][0] - g[0][2], g[0][1] - g[1][0]]); m = np.sqrt((w ** 2).sum(0)); N = np.stack(np.gradient(m)); N /= np.sqrt((N ** 2).sum(0)) + 1e-4
        s.u += curl * dt / s.h * np.cross(N, w, axis=0).astype(f4) * s.h * 10; s.u *= np.exp(-drag * dt) * s.edge; s.solve(); s.u[2, :, :, 0] = np.maximum(s.u[2, :, :, 0], 0)
def fbm(P, seed, base, octs=3):  # nhiễu mịn lấy ở chỗ cũ của khí
    r = np.random.default_rng(seed); L = 48; tab = r.random((L, L, L)).astype(f4); s, a = 0, .55
    for i in range(octs): s = s + a * nd.map_coordinates(tab, P * base * 2 ** i + 7.3 * i, order=1, mode='grid-wrap'); a *= .5
    return s
def look(s, W, H, wide, tall, sig, rough=.7, grain=.16, heat=1., persp=0.):  # nhìn dọc trục y. sig: độ đặc
    n = s.n; k = W / (wide / s.h); zx = zz = min(2.4, k); up = lambda a: nd.zoom(a, (zx, 1.3, zz), order=1); d, t = up(s.d), up(s.t); w = np.stack([up(c) for c in s.w]); f = fbm(w, 5, grain); d = np.clip(d * (1 + 1.2 * rough) - rough * 1.7 * np.clip(f - .28, 0, 1) * (d > 0), 0, None); h = s.h / zx; hy = s.h / 1.3
    st = np.exp(-sig * .55 * np.cumsum(d[:, :, ::-1], 2)[:, :, ::-1] * s.h / zz); sr = np.exp(-sig * .55 * np.cumsum(d[::-1], 0)[::-1] * h); amb = .22 + .78 * st; tv = np.exp(-sig * np.cumsum(d, 1) * hy); wgt = d * sig * hy * tv; a = 1 - tv[:, -1]; q = wgt.sum(1) + 1e-5; top = (wgt * amb).sum(1) / q; right = (wgt * sr).sum(1) / q; hot = (np.clip(t * heat, 0, 1.3) ** 1.1 * wgt).sum(1) / q
    o = np.stack([top, right, hot, a], -1).transpose(1, 0, 2)[::-1]; hh, ww = o.shape[:2]; cw, ch = int(round(wide / h)), int(round(tall / (s.h / zz))); x0 = (ww - cw) // 2; o = o[max(0, hh - ch):, max(0, x0):x0 + cw]; o = np.pad(o, ((ch - o.shape[0], 0), (max(0, (cw - o.shape[1]) // 2),) * 2, (0, 0)))
    from PIL import Image; pre = o.copy(); pre[..., :3] *= o[..., 3:] + 1e-4; r = np.stack([np.asarray(Image.fromarray(pre[..., i].astype('f')).resize((W, H), Image.BOX if cw > W else Image.BICUBIC)) for i in range(4)], -1); r[..., :3] /= np.maximum(r[..., 3:], 1e-3) + 1e-4 * 0; return np.clip(r, 0, 1.)
def ball(s, c, r, squash=1.): return np.sqrt(((s.X[0] - s.n[0] / 2 + .5) * s.h - c[0]) ** 2 + ((s.X[1] - s.n[1] / 2 + .5) * s.h - c[1]) ** 2 + (((s.X[2] + .5) * s.h - c[2]) / squash) ** 2) / r

rag = lambda e: np.clip(1 + e, .5, 1.9)
def no():  # cú nổ sát đất: vành khí ép ra bốn phía, lõi nóng cuộn lên thành nấm
    s = Khi((104, 72, 64), .085); dt = 1 / 60; out = []; N = 24; n1, n2 = s.noise(5, 3), s.noise(9, 4); x, y, z = [(s.X[i] - (s.n[i] / 2 - .5 if i < 2 else -.5)) * s.h for i in range(3)]; r = np.sqrt(x * x + y * y) + 1e-3
    for i in range(60):
        if i < 7:
            g = np.exp(-(ball(s, (0, 0, .25), .95, .62) * rag(.34 * n1 + .22 * n2)) ** 2 * 1.5); s.d = np.maximum(s.d, 1.6 * g); s.t = np.maximum(s.t, 1.3 * g ** 1.3 * (1 - i / 14)); p = 13 * (1 - i / 9); s.u[0] += g * x / r * p * .42 * (1 + .5 * n2); s.u[1] += g * y / r * p * .42 * (1 + .5 * n1); s.u[2] += g * p * .30 * (1 + .6 * n1)
        s.step(dt, buoy=24, curl=.45, cool=1.9, thin=.5, drag=.9); s.d *= np.exp(-dt * 1.5 * max(0, i / 60 - .45) * 4)
        if i in PICK: out.append(look(s, 192, 124, 5.7, 3.68, 2.6, grain=.17))
    return out, dict(wide=5.7, tall=3.68, T=1.0)
PICK = set(np.round(np.linspace(0, 59, 24) ** 1.0).astype(int))
def cuon():  # một cuộn khói rời: phồng ra, xoắn, nguội dần rồi tan. Dùng làm bụi, khói, cầu lửa, mực loang
    s = Khi((64, 56, 66), .05, 4); dt = 1 / 40; out = []; n1, n2 = s.noise(5, 13), s.noise(9, 14)
    for i in range(48):
        if i < 6: g = np.exp(-(ball(s, (0, 0, .85), .50) * rag(.42 * n1 + .25 * n2)) ** 2 * 1.4); s.d = np.maximum(s.d, 1.35 * g); s.t = np.maximum(s.t, 1.2 * g ** 1.2); [s.u.__setitem__(k, s.u[k] + g * 2.6 * (n1 if k == 0 else n2 if k == 1 else .5 + n1 * .8)) for k in range(3)]; c = ball(s, (0, 0, .85), 1); s.u += g * np.stack([(s.X[k] - (s.n[k] / 2 - .5)) * s.h if k < 2 else (s.X[2] + .5) * s.h - .85 for k in range(3)]) / (c + .1) * 1.8
        s.step(dt, buoy=5., curl=.40, cool=1.5, thin=.5, drag=.8); s.d *= np.exp(-dt * 2.4 * max(0, i / 48 - .4) * 2)
        if i % 2 == 1: out.append(look(s, 128, 128, 2.9, 2.9, 4.2, grain=.17, rough=.8))
    return out, dict(wide=2.9, tall=2.9, T=1.2)
def luoi():  # ngọn lửa cháy đều, lặp khít: nửa sau trộn dần về nửa đầu
    s = Khi((48, 40, 88), .034, 6); dt = 1 / 50; F = []; n1, n2 = s.noise(4, 23), s.noise(7, 24)
    for i in range(96):
        a = i * .55; sw = .10 * np.sin(a * .7); g = np.exp(-(ball(s, (sw, .06 * np.cos(a * .9), .10), .25, .55) * rag(.4 * np.roll(n1, i * 3, 0) + .3 * np.roll(n2, i * 2, 1))) ** 2 * 1.6); s.d = np.maximum(s.d, 1.1 * g); s.t = np.maximum(s.t, 1.3 * g)
        s.step(dt, buoy=34, curl=.5, cool=2.6, thin=3.0, drag=1.4)
        if i >= 40 and i % 2 == 0: F.append(look(s, 88, 160, 1.45, 2.65, 5.5, grain=.20, rough=.8, heat=1.0))
    n = 16; k = np.linspace(0, 1, len(F) - n)[:, None, None, None] if len(F) > n else 0; o = F[:n]
    for i in range(len(F) - n): w = 1 - i / (len(F) - n); o[i] = F[n + i] * w + F[i] * (1 - w)
    return o, dict(wide=1.45, tall=2.65, T=16 / 25, loop=1)
if __name__ == '__main__':
    name, out = sys.argv[1:3]; F, m = globals()[name](); F = np.stack(F); np.savez_compressed(f'{out}/may-{name}.npz', frames=F.astype('f2'), **m); print(name, F.shape, f'{time.time() - T0:.1f}s', 'nóng', F[..., 2].max(axis=(1, 2)).round(2)[::4])
    from PIL import Image
    def fire(h): return np.stack([ss(.0, .5, h) * 1.2, ss(.25, .8, h) ** 1.3, ss(.6, 1.05, h) ** 1.6], -1)
    def sheet(kind):
        A = F[..., 3:]; L = .30 + .75 * F[..., :1] + .35 * F[..., 1:2]; c = L * (np.array([.62, .52, .40]) if kind == 0 else np.array([.10, .09, .09])) + (0 if kind == 0 else fire(F[..., 2]) * 1.5); bg = np.array([.20, .13, .11]); im = c * A + bg * (1 - A); return im
    im = np.concatenate([np.concatenate(list(sheet(k)[::max(1, len(F) // 12)][:12]), 1) for k in (0, 1)], 0); Image.fromarray((np.clip(im, 0, 1) ** .7 * 255).astype('u1')).save(f'/root/work/tmp/may-{name}.png')
