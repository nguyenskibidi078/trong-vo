# Ảnh dải ngang (thanh máu, báo hạ) và ấn tròn (nút chiêu cuối, khung chân dung) của trang phục: vẽ như chạm nổi bằng hàm khoảng cách rồi chiếu đèn, không dùng ảnh ngoài.
# python anh.py <mã bộ> <thư mục ra>. Dải 1024×256: 505 điểm trái là đuôi, 344 điểm phải là đầu, khúc giữa được lát lại nên phải đều
import sys, numpy as np
from PIL import Image
K = 2; np.seterr(all='ignore')
def luoi(W, H): x, y = np.meshgrid((np.arange(W * K) + .5) / K, (np.arange(H * K) + .5) / K); return x, y
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(a) and np.ndim(t) >= 2 and np.shape(a)[-1:] == (3,) else t)
rgb = lambda h: (np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255) ** 2.2
def bam(ix, iy, s): h = np.sin(ix * 127.1 + iy * 311.7 + s * 74.7) * 43758.5453; return h - np.floor(h)
def vn(x, y, s=0): i, j = np.floor(x), np.floor(y); f, g = x - i, y - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); return (bam(i, j, s) * (1 - f) + bam(i + 1, j, s) * f) * (1 - g) + (bam(i, j + 1, s) * (1 - f) + bam(i + 1, j + 1, s) * f) * g
def fbm(x, y, s=0, n=4): return sum(vn(x * 2 ** k, y * 2 ** k, s + k) * .5 ** k for k in range(n)) / sum(.5 ** k for k in range(n))
def voro(x, y, s=0):
    a = np.full(x.shape, 9.); b = a.copy(); I = np.zeros(x.shape); i, j = np.floor(x), np.floor(y)
    for u in (-1, 0, 1):
        for v in (-1, 0, 1):
            d = np.hypot(i + u + .15 + .7 * bam(i + u, j + v, s) - x, j + v + .15 + .7 * bam(i + u, j + v, s + 9) - y); h = bam(i + u, j + v, s + 5); m = d < a; b = np.where(m, a, np.minimum(b, d)); I = np.where(m, h, I); a = np.where(m, d, a)
    return b - a, I, a # khoảng tới khe, số ngẫu nhiên của ô, khoảng tới tâm
doan = lambda x, y, ax, ay, bx, by: (lambda t: (np.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t), t))(np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1))
class To: # lần lượt đắp từng mảnh lên nhau, mảnh sau che mảnh trước và đổ một vệt tối quanh mép
    def __init__(s, W, H): s.x, s.y = luoi(W, H); z = s.x * 0; s.h = z.copy(); s.a = z.copy(); s.c = np.zeros(z.shape + (3,)); s.e = s.c.copy(); s.b = z + .5; s.g = z.copy()
    def dap(s, d, c, r=10, h=None, e=0, bong=.5, kim=0, be=1.0, vien=None, rv=2.0, ne=.5, do=None): # d<0 là trong; r: bo tròn cỡ nào; kim: ánh kim loại; vien: nét viền
        k = np.clip(-d / 1. + .5, 0, 1); t = np.clip(-d / r, 0, 1); H = (np.sqrt(1 - (1 - t) ** 2) * r * be if h is None else h) + (0 if do is None else do)
        sh = np.exp(-np.clip(d, 0, None) / 5) * ne * (1 - k); s.c *= (1 - sh)[..., None]; s.e *= (1 - sh)[..., None]
        C = np.broadcast_to(c, s.c.shape) * 1.; E = np.broadcast_to(e, s.c.shape) * 1.
        if vien is not None: q = np.clip((d + rv) / 1. + .5, 0, 1)[..., None]; C = C * (1 - q) + vien * q; E = E * (1 - q)
        q = k[..., None]; s.c = s.c * (1 - q) + C * q; s.e = s.e * (1 - q) + E * q; s.h = np.where(k > .5, H, s.h); s.b = s.b * (1 - k) + bong * k; s.g = s.g * (1 - k) + kim * k; s.a = np.maximum(s.a, k); return s
    def xuat(s, f, sang=1.0, phang=0, quang=None): # phang 1: in phẳng, không chiếu đèn
        gy, gx = np.gradient(s.h * K); nz = 1.1; L = np.sqrt(gx ** 2 + gy ** 2 + nz * nz); n = np.stack([-gx / L, -gy / L, nz / L], -1); d = lambda v: np.clip(n @ (np.array(v) / np.linalg.norm(v)), 0, 1)
        dif = d([-.45, -.75, .62]); hat = d([.6, .7, .3]); spec = d([-.25, -.5, 1.]) ** (8 + 60 * s.b); C = s.c * ((.22 + 1.15 * dif + .22 * hat)[..., None]); R = np.clip(n[..., 1] * -1.3 + .25, 0, 1); C = mix(C, s.c * (.25 + 2.6 * R ** 2.2)[..., None], s.g * .7) + (spec * (.10 + .5 * s.b))[..., None] * mix(np.ones(s.c.shape), s.c * 2.2 + .15, s.g)
        C = mix(C * sang, s.c, np.full(s.h.shape, float(phang))) + s.e; C = np.clip(C, 0, None); C = C / (1 + np.clip(C - .75, 0, None) * .6); A = s.a
        if quang is not None: # quầng sáng loe ra ngoài mép
            from PIL import ImageFilter
            E = np.clip(s.e.max(-1) * A, 0, 1); g = np.asarray(Image.fromarray((E * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(9 * K))) / 255.; C = C * A[..., None] + quang * (g * (1 - A))[..., None]; A2 = np.clip(A + g * .9 * (1 - A), 0, 1); C = C / np.maximum(A2, 1e-3)[..., None]; A = A2
        C = np.clip(C, 0, 1) ** (1 / 2.2); P = np.concatenate([C * A[..., None], A[..., None]], -1); h, w = P.shape[0] // K, P.shape[1] // K; P = P.reshape(h, K, w, K, 4).mean((1, 3)); P[..., :3] /= np.maximum(P[..., 3:], 1e-4)
        Image.fromarray((np.clip(P, 0, 1) * 255 + .5).astype('uint8'), 'RGBA').save(f, 'WEBP', quality=86, alpha_quality=90, method=6)
def nhon(x, y, ax, ay, bx, by, r, cong=0): # gai nhọn từ a tới b, gốc rộng r, uốn cong
    q = np.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / q, (by - ay) / q; u = ((x - ax) * ux + (y - ay) * uy) / q; v = -(x - ax) * uy + (y - ay) * ux - cong * np.sin(np.clip(u, 0, 1) * np.pi) * q; return np.maximum(np.abs(v) - r * np.clip(1 - u, 0, None) ** .8, np.maximum(-u * q - r * .3, (u - 1) * q)), u, v
lua = lambda h: mix(mix(np.array([.10, .012, .004]) + 0 * h[..., None], np.array([1.3, .17, .015]) + 0 * h[..., None], ss(0, .42, h)), mix(np.array([1.6, .62, .08]) + 0 * h[..., None], np.array([1.5, 1.2, .62]) + 0 * h[..., None], ss(.72, 1.05, h)), ss(.36, .78, h))
VANG, VANG2 = rgb('#f2b63c'), rgb('#8a5312')

def son_lua(W, H):
    T = To(W, H); x, y = T.x, T.y; q, i, _ = voro(x / 30, y / 30, 3); n = fbm(x / 26, y / 26, 2); da = mix(rgb('#17100f') + 0 * x[..., None], rgb('#5a4540') + 0 * x[..., None], n); khe = ss(.13, .0, q)
    def lava(k=1.): return lua(khe * (.5 + .5 * k) * (.65 + .5 * n)) * (khe ** .8)[..., None]
    return T, x, y, q, i, n, da, khe, lava
def dai_son_lua(f):
    T, x, y, q, i, n, da, khe, lava = son_lua(1024, 256); than = lambda x: 30 * ss(20, 330, x) # nửa bề dày
    for k in range(26): # gai đá dựng dọc sống lưng, lát đều ở khúc giữa (bước 35)
        X = 90 + 35 * k
        if X > 800: break
        g = ss(60, 430, np.array(float(X))); d, u, v = nhon(x, y, X, 128 - 16 * g, X + 20 + 10 * g, 128 - (30 + (64 if k % 2 else 44) * g), 10 + 10 * g, -.08); T.dap(d, da * .9, r=9, e=lava(.5) * (ss(.75, .1, u))[..., None], bong=.75, h=np.clip(-d, 0, 12) * .9)
    for k in range(22):
        X = 120 + 35 * k
        if X > 800: break
        g = ss(60, 430, np.array(float(X))); d, u, v = nhon(x, y, X, 128 + 14 * g, X + 26 * g + 8, 128 + 20 + 34 * g, 8 + 8 * g, .1); T.dap(d, da * .7, r=8, e=lava(.3) * ss(.7, .1, u)[..., None], bong=.7)
    d = np.maximum(np.abs(y - 128 - 3 * np.sin(x * 2 * np.pi / 175)) - than(x), np.maximum(12 - x, x - 905)); mach = ss(.6, .0, np.abs(y - 128 - 3 * np.sin(x * 2 * np.pi / 175) + 9 * (fbm(x / 35, y / 50, 7) - .5)) / (than(x) + 1)); T.dap(d, da, r=28, e=lava(1) + lua(mach * (.55 + .6 * fbm(x / 20, y / 16, 5))) * (mach * .95)[..., None], do=-9 * khe + 4 * i, bong=.35)
    cx, cy = 890, 128; R = np.hypot(x - cx, y - cy) # khối dung nham trong vuốt đá
    for a in (-2.5, -1.9, 1.9, 2.5): d, u, v = nhon(x, y, cx - 60, cy + 18 * np.sign(a), cx - 60 + 105 * np.cos(a * .55), cy + 105 * np.sin(a * .55) , 17, -.16 * np.sign(a)); T.dap(d, da, r=12, e=lava(.7) * ss(.9, .1, u)[..., None], bong=.7)
    w = fbm(x / 22 + 2 * n, y / 22, 11); T.dap(R - 58, lua(.3 + .0 * x), r=58, e=lua(np.clip(.35 + 1.0 * (w - .2) + .5 * ss(58, 10, R), 0, 1.1)) * .95, bong=.2)
    for a, l in ((-1.05, 92), (-.5, 112), (0, 122), (.5, 112), (1.05, 92)): d, u, v = nhon(x, y, cx + 42 * np.cos(a), cy + 42 * np.sin(a), cx + l * np.cos(a * .82), cy + l * np.sin(a * .82), 13, .0); T.dap(d, da * .8, r=9, e=lua(ss(.75, .0, u) * .8) * ss(.8, .1, u)[..., None], bong=.75)
    T.xuat(f, quang=np.array([1., .25, .03]))
def tron_son_lua(f):
    T, x, y, q, i, n, da, khe, lava = son_lua(512, 512); X, Y = x - 256, y - 256; R, a = np.hypot(X, Y), np.arctan2(Y, X)
    for k in range(22):
        w = k * 2 * np.pi / 22 + .1; l = 236 if k % 2 else 212; d, u, v = nhon(x, y, 256 + 168 * np.cos(w), 256 + 168 * np.sin(w), 256 + l * np.cos(w + .10), 256 + l * np.sin(w + .10), 25, .06); T.dap(d, da, r=12, e=lava(.6) * ss(.85, .0, u)[..., None], bong=.75, h=np.clip(-d, 0, 14))
    d = np.abs(R - 158) - 40; T.dap(d, da, r=34, e=lava(1.1), do=-9 * khe + 5 * i, bong=.4); m = ss(1, 0, np.abs(R - 158 + 16 * (fbm(a * 4, R / 40, 4) - .5)) / 20); T.e += lua(m * (.5 + .6 * fbm(x / 18, y / 18, 8))) * (m * .9)[..., None]
    for k in range(9): w = k * 2 * np.pi / 9; d, u, v = nhon(x, y, 256 + 126 * np.cos(w), 256 + 126 * np.sin(w), 256 + 84 * np.cos(w - .16), 256 + 84 * np.sin(w - .16), 20, .05); T.dap(d, da * .85, r=10, e=lava(.5), bong=.75)
    w = fbm(x / 18 + 2 * n, y / 18, 12); T.dap(R - 46, lua(.3 + 0 * x), r=46, e=lua(np.clip(.4 + 1.0 * (w - .2) + .5 * ss(46, 5, R), 0, 1.1)), bong=.2); T.xuat(f, quang=np.array([1., .25, .03]))

# ---------- Tre Ngà ----------
def la_tre(T, ax, ay, bx, by, w, cong=0, dam=.5, e=.35): # một lá tre: gân sáng, gốc xanh ngọn vàng
    x, y = T.x, T.y; q = np.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / q, (by - ay) / q; u = ((x - ax) * ux + (y - ay) * uy) / q; v = -(x - ax) * uy + (y - ay) * ux - cong * np.sin(np.clip(u, 0, 1) * np.pi) * q; W = w * np.clip(np.interp(u, [0, .08, .3, .6, .85, 1], [.15, .5, 1, .85, .4, 0]), 0, None); d = np.maximum(np.abs(v) - W, np.maximum(-u, u - 1) * q)
    f = vn(v * .9, u * 7, 3); c = mix(mix(rgb('#04281a') + 0 * x[..., None], rgb('#1f8a3a') + 0 * x[..., None], ss(0, .6, u + .3 * (f - .5) + .4 * dam)), rgb('#f0c95a') + 0 * x[..., None], ss(.5, 1.05, u + .2 * (f - .5))); g = ss(1.8, .5, np.abs(v)) * ss(1.02, .9, u); c = mix(c, rgb('#fff0b0') + 0 * x[..., None], g); T.dap(d, c, r=w * .9, h=np.abs(v) * .55 * ss(0, 4, -d), e=(rgb('#d8ff7a') * (g * e)[..., None]), bong=.55)
def mau_tre(x, y, s, i, n=0): # óng ngà vàng, thớ dọc, vài vệt ngọc
    g = vn(x * .05 + i * 7, y * .45, 2 + n); k = np.clip(.45 + .5 * g, 0, 1); c = mix(rgb('#8f5a14') + 0 * x[..., None], rgb('#ffdf8a') + 0 * x[..., None], k); return mix(c, rgb('#2f9a3e') + 0 * x[..., None], ss(.70, .78, vn(x * .018 + i * 5.3, y * .11, 9 + n)) * .85)
def dai_giong_nga(f):
    T = To(1024, 256); x, y = T.x, T.y; than = lambda X: 7 + 17 * ss(20, 420, X); S_ = 87.5 # một đốt 87.5 điểm, khúc lát lại 175 điểm là hai đốt
    for k in range(9):
        X = 155 + 87.5 * k; g = ss(60, 430, np.array(X))
        if X > 800: break
        for e, l, h in ((-1, 92, 58), (1, 84, 52), (-1, 60, 84), (1, 58, 74)): la_tre(T, X, 128 + e * than(X) * .7, X + l * (.5 + .5 * g), 128 + e * (than(X) + h * (.35 + .65 * g)), 10 * (.5 + .5 * g), .10 * e)
    c0 = 128; t = (x - 67.5) / S_; i = np.floor(t); u = (t - i) * S_; u = np.minimum(u, S_ - u); w = than(x) * (1 + .18 * np.exp(-(u / 5) ** 2)); d = np.maximum(np.abs(y - c0) - w, np.maximum(34 - x, x - 812)); c = mau_tre(x, y, 1, np.mod(i, 2)); nut = np.exp(-(u / 2.6) ** 2); c = mix(c, rgb('#fff6cf') + 0 * x[..., None], nut); c = c * (1 - .6 * np.exp(-((u - 7) / 3) ** 2))[..., None]; T.dap(d, c, r=30, e=rgb('#fff0a0') * (nut * .8)[..., None], bong=.75, do=3 * nut, kim=.15)
    for k, (a, l) in enumerate(((2.75, 58), (-2.75, 58), (2.3, 42), (-2.3, 42), (3.14, 64))): d, u, v = nhon(x, y, 60, 128 + 4 * np.sign(a), 60 + l * np.cos(a), 128 + l * np.sin(a) * .8, 5, .1 * np.sign(a)); T.dap(d, rgb('#a87428'), r=5, bong=.4) # rễ
    for e in (-1, 1): # đầu giáo: bẹ lá rồi lưỡi lá lớn
        la_tre(T, 800, 128 + 8 * e, 905, 128 + 74 * e, 15, .16 * e, .6); la_tre(T, 812, 128 + 10 * e, 868, 128 + 98 * e, 13, .16 * e, .5)
    X = (x - 815) / 195; W = 46 * np.clip(np.interp(X, [0, .10, .34, .6, .85, 1], [.25, .62, 1, .74, .28, 0]), 0, None); v = np.abs(y - 128); d = np.maximum(v - W, np.maximum(-X, X - 1) * 195); g = vn(x * .05, y * .3, 5); c = mix(rgb('#fff3cf') + 0 * x[..., None], rgb('#c79a45') + 0 * x[..., None], .5 * g + .3 * (1 - X)); k = ss(.62, 1., v / np.maximum(W, 1)); c = mix(c, rgb('#4be06a') + 0 * x[..., None], k); ga = ss(4.5, 1.5, v); c = mix(c, rgb('#ffd24a') + 0 * x[..., None], ga); ve_ = ss(.35, .1, np.abs((X * 9 + v / 26) % 1 - .5)) * (1 - k) * (1 - ga); c = mix(c, rgb('#7fb35a') + 0 * x[..., None], ve_ * .4); T.dap(d, c, r=40, h=np.clip(-d, 0, 30) * .55, e=rgb('#6dff7a') * (k * .55)[..., None] + rgb('#fff0a0') * (ga * .5)[..., None], bong=.9)
    d = doan(x, y, 806, 128, 826, 128)[0] - 27; T.dap(d, mix(rgb('#8a5a12') + 0 * x[..., None], rgb('#ffe08a') + 0 * x[..., None], ss(.2, .9, np.abs(((x + .4 * y) / 9) % 1 - .5) * 2)), r=14, bong=.8, kim=.6); T.xuat(f, quang=np.array([.35, .9, .2]))
def tron_giong_nga(f):
    T = To(512, 512); x, y = T.x, T.y; X, Y = x - 256, y - 256; R, a = np.hypot(X, Y), np.arctan2(Y, X)
    for k in range(16): w = k * 2 * np.pi / 16; l = 246 if k % 2 == 0 else 222; r0 = 168; la_tre(T, 256 + r0 * np.cos(w), 256 + r0 * np.sin(w), 256 + l * np.cos(w + .30), 256 + l * np.sin(w + .30), 17, .10, .5)
    for k in range(10): w = k * 2 * np.pi / 10 + .15; la_tre(T, 256 + 140 * np.cos(w), 256 + 140 * np.sin(w), 256 + 84 * np.cos(w - .55), 256 + 84 * np.sin(w - .55), 13, -.12, .4)
    N = 10; t = a / 2 / np.pi * N; i = np.floor(t); u = (t - i) * 2 * np.pi * 160 / N; L = 2 * np.pi * 160 / N; u = np.minimum(u, L - u); w = 24 * (1 + .18 * np.exp(-(u / 6) ** 2)); d = np.abs(R - 160) - w; c = mau_tre(a * 160, (R - 160) * 1., 1, i, 3); nut = np.exp(-(u / 3) ** 2); c = mix(c, rgb('#fff6cf') + 0 * x[..., None], nut); c = c * (1 - .6 * np.exp(-((u - 8) / 3.5) ** 2))[..., None]; T.dap(d, c, r=26, e=rgb('#fff0a0') * (nut * .8)[..., None], bong=.75, do=3 * nut, kim=.15)
    d = R - 46; g = fbm(x / 20, y / 20, 4); T.dap(d, mix(rgb('#0d7a34') + 0 * x[..., None], rgb('#d9ffb0') + 0 * x[..., None], ss(44, 4, R) * .8 + .2 * g), r=46, e=rgb('#b8ff8a') * (.25 + .6 * ss(40, 0, R))[..., None], bong=.95); T.xuat(f, quang=np.array([.35, .9, .2]))

# ---------- Trăng Máu ----------
def da_trang(x, y, k=1.): # đá mặt trăng: biển tối, hố va chạm; trả về màu và độ lồi
    n = fbm(x / 60, y / 60, 21); q, i, r = voro(x / 17, y / 17, 22); _, i2, r2 = voro(x / 8, y / 8, 23); a, b = .18 + .24 * i, .15 + .25 * i2; lo = ss(a, a * .6, r) * (i > .45); vg = np.exp(-((r - a * 1.1) / .07) ** 2) * (i > .45); lo2 = ss(b, b * .6, r2) * (i2 > .6); t = np.clip(.72 - .42 * ss(.48, .62, n) - .25 * lo + .3 * vg - .14 * lo2, 0, 1) * k
    return mix(mix(rgb('#1d1a28') + 0 * x[..., None], rgb('#9d98ab') + 0 * x[..., None], ss(0, .55, t)), rgb('#f6f0f4') + 0 * x[..., None], ss(.5, 1, t)), -3.2 * lo + 2.2 * vg - 1.2 * lo2
def khuyet(x, y, cx, cy, R, day, w): # vành trăng khuyết, bụng quay về hướng w, chỗ dày nhất bằng day
    r2 = R * 1.02; d = day + r2 - R; X, Y = x - cx, y - cy; return np.maximum(np.hypot(X, Y) - R, r2 - np.hypot(X + np.cos(w) * d, Y + np.sin(w) * d))
def trang_mau(T, cx, cy, R, e=.9): # viên trăng máu: vết nứt sáng, một vành bạc ở mép dưới
    x, y = T.x, T.y; X, Y = (x - cx) / R, (y - cy) / R; c, h = da_trang((x - cx) * 40 / R + 900, (y - cy) * 40 / R + 300); l = c.mean(-1); g = np.hypot(X + .22, Y + .18); a = np.arctan2(Y + .18, X + .22); w = .9 * (fbm(X * 3, Y * 3, 31) - .5) * np.minimum(g * 2, 1.6); ray = np.abs(((a + w) / 2 / np.pi * 7) % 1 - .5) * 2 * np.pi / 7 * g; nut = ss(.045, .012, ray * (1 + g)) * ss(1.15, .7, g); nut = np.maximum(nut, ss(.030, .008, np.abs(g - .42 - .12 * vn(X * 5, Y * 5, 3))) * ss(.3, .6, vn(X * 4, Y * 4, 6)))
    bac = ss(.02, .16, np.hypot(X + .20, Y + .34) - .98); m = mix(rgb('#3a0206') + 0 * x[..., None], rgb('#ff3a22') + 0 * x[..., None], np.clip(.25 + 1.3 * l, 0, 1)); m = mix(m, c * 1.3, bac); T.dap(np.hypot(x - cx, y - cy) - R, m, r=R, do=h, bong=.3, e=m * ((.35 + .45 * l) * (1 - bac) * e + .25 * bac)[..., None] + np.array([1.5, .75, .35]) * (nut * (1 - bac) * e)[..., None])
DO = np.array([1., .10, .08])
def dai_ho_nguyet(f):
    T = To(1024, 256); x, y = T.x, T.y; than = lambda X: 8 + 34 * ss(20, 400, X); c, h = da_trang(x, y)
    d = np.maximum(np.abs(y - 128) - than(x) * .42, np.maximum(40 - x, x - 860)); m = ss(1, 0, np.abs(y - 128) / (than(x) * .42)); g = fbm(x / 16, y / 10, 5); T.dap(d, rgb('#20040a'), r=14, e=mix(rgb('#c00a12') + 0 * x[..., None], rgb('#ffb08a') + 0 * x[..., None], ss(.55, 1.1, m * (.5 + .9 * g))) * (m * (.35 + .8 * g))[..., None], bong=.6) # dòng máu trăng chạy giữa
    for k in range(25): # chuỗi trăng khuyết gối lên nhau như vảy, bước 35
        X = 62 + 35 * k
        if X > 860: break
        q = ss(20, 400, np.array(float(X))); R = (than(X) * 1.02 + 4) * (1.22 if k % 2 else 1.); d = khuyet(x, y, X, 128, R, R * .42, 0.); T.dap(d, c, r=12, do=h * .6, bong=.6, kim=.25, vien=rgb('#fff4f2'), rv=1.3, ne=.8)
        if k % 2 and X > 120:
            for e in (-1, 1): d, u, v = nhon(x, y, X - R * .25, 128 + e * R * .86, X - R * .25 - 46 * q, 128 + e * (R * .86 + 44 * q), 9 * q + 2, .16 * e); T.dap(d, c, r=8, bong=.75, kim=.4, vien=rgb('#fff4f2'), rv=1.1)
    for e in (-1, 1): d, u, v = nhon(x, y, 846, 128 + 40 * e, 812, 128 + 112 * e, 15, .14 * e); T.dap(d, c, r=10, bong=.75, kim=.4, vien=rgb('#fff4f2'), rv=1.3)
    d = khuyet(x, y, 900, 128, 104, 44, np.pi); T.dap(d, c, r=24, do=h, bong=.65, kim=.25, vien=rgb('#fff6f4'), rv=2.2, ne=.8); trang_mau(T, 918, 128, 52); T.xuat(f, quang=DO)
def tron_ho_nguyet(f):
    T = To(512, 512); x, y = T.x, T.y; X, Y = x - 256, y - 256; R = np.hypot(X, Y); c, h = da_trang(x, y)
    for k in range(24): w = (k + .5) * 2 * np.pi / 24; l = 232 if k % 3 == 1 else 212; d, u, v = nhon(x, y, 256 + 186 * np.cos(w), 256 + 186 * np.sin(w), 256 + l * np.cos(w + .03), 256 + l * np.sin(w + .03), 9, .0); T.dap(d, c, r=8, bong=.75, kim=.4, vien=rgb('#fff4f2'), rv=1.1)
    d = np.abs(R - 158) - 30; g = fbm(x / 20, y / 20, 6); m = ss(1, 0, np.abs(R - 158) / 30); T.dap(d, rgb('#1c0309'), r=16, e=mix(rgb('#a8060e') + 0 * x[..., None], rgb('#ff9a78') + 0 * x[..., None], ss(.6, 1.1, m * (.5 + .9 * g))) * (m * (.25 + .6 * g))[..., None], bong=.6)
    for w in (-.62, np.pi - .62): d = khuyet(x, y, 256, 256, 198, 62, w); d = np.maximum(d, 0 * d + np.where(np.cos(np.arctan2(Y, X) - w) < -.28, 9., d)); T.dap(d, c, r=26, do=h, bong=.65, kim=.25, vien=rgb('#fff6f4'), rv=2., ne=.8)
    for k in range(8): # tám tuần trăng
        w = k * np.pi / 4 - .62 + np.pi / 2; r = 21 if k % 4 == 0 else 15; q = 158 if k % 4 == 0 else 162; cx, cy = 256 + q * np.cos(w), 256 + q * np.sin(w); D = np.hypot(x - cx, y - cy) - r; T.dap(D - 3, rgb('#14060c'), r=4, bong=.5); l = np.cos(k * np.pi / 4); sx = ((x - cx) * np.cos(w) + (y - cy) * np.sin(w)) / r; sy = (-(x - cx) * np.sin(w) + (y - cy) * np.cos(w)) / r; lit = ss(-.08, .08, sx + l * np.sqrt(np.clip(1 - sy * sy, 0, 1))); T.dap(D, mix(rgb('#4a060c') + 0 * x[..., None], rgb('#fff4f2') + 0 * x[..., None], lit), r=r, e=mix(rgb('#8a0a10') + 0 * x[..., None], rgb('#ffd8cc') + 0 * x[..., None], lit) * .45, bong=.3)
    for k in range(8): w = (k + .5) * np.pi / 4; d, u, v = nhon(x, y, 256 + 130 * np.cos(w), 256 + 130 * np.sin(w), 256 + 92 * np.cos(w - .18), 256 + 92 * np.sin(w - .18), 12, .08); T.dap(d, c, r=8, bong=.75, kim=.4, vien=rgb('#fff4f2'), rv=1.1)
    trang_mau(T, 256, 256, 48); T.xuat(f, quang=DO)
def them_ho_nguyet(f): # mặt trăng trải phẳng: R sáng tối đã có bóng hố, G biển tối, B vết nứt
    from paint import fbm as F3, cells
    W, H = 1024, 512; u, v = np.meshgrid((np.arange(W) + .5) / W * 2 * np.pi, (np.arange(H) + .5) / H * np.pi); d = np.stack([np.sin(v) * np.cos(u), np.cos(v), np.sin(v) * np.sin(u)], -1).reshape(-1, 3).astype(np.float32); cao = np.zeros(len(d)); tia = np.zeros(len(d))
    for w, s, lo, k in ((.55, 3, .35, 1.), (.26, 7, .40, .6), (.11, 9, .45, .32)): a, e, i, _ = cells(d + .2 * w * F3(d / w * .9, 2)[:, None], w, s); r = .16 + .32 * i; on = i > lo; cao += k * on * (-1.0 * ss(r, r * .7, a) + .75 * np.exp(-((a - r * 1.06) / .06) ** 2) + .3 * ss(r * .22, 0, a)); tia += on * (i > .86) * ss(r * 2.6, r, a) * k * .5
    bien = ss(.44, .62, F3(d * 1.6 + 4, 4)); cao = cao.reshape(H, W) + .5 * F3(d * 14, 3).reshape(H, W); gy, gx = np.gradient(cao); gx /= np.maximum(np.sin(v), .15); l = .60 - .30 * bien.reshape(H, W) + .18 * (F3(d * 9, 3).reshape(H, W) - .5) + .30 * tia.reshape(H, W) + 2.0 * (-gx * .7 - gy * .7)
    q = d + .16 * np.stack([F3(d * 4, 3), F3(d * 4 + 5, 3), F3(d * 4 + 9, 3)], 1); e1, e2 = cells(q, .62, 11)[1], cells(q, .24, 13)[1]; nut = np.maximum(ss(.055, .0, e1), .6 * ss(.045, .0, e2) * ss(.42, .55, F3(d * 2.4 + 8, 2)))
    P = np.stack([np.clip(l, 0, 1), bien.reshape(H, W), nut.reshape(H, W)], -1); Image.fromarray((P * 255).astype('uint8')).save(f, 'WEBP', quality=72, method=6)

# ---------- Trống Sấm ----------
def dong(k): k = np.clip(k, 0, 1); return mix(mix(rgb('#2a140a') + 0 * k[..., None], rgb('#a8662a') + 0 * k[..., None], ss(0, .5, k)), rgb('#ffd98a') + 0 * k[..., None], ss(.5, 1, k))
TIMS, SETV = np.array([.42, .13, 1.]), np.array([1.5, 1.15, .52])
def set_(T, P, w, e=1.): # tia sét gãy khúc thon dần: lõi trắng vàng, mép tím
    D = np.full(T.x.shape, 1e9); L = [0]; n = len(P) - 1
    for (ax, ay), (bx, by) in zip(P, P[1:]): L.append(L[-1] + np.hypot(bx - ax, by - ay))
    for i in range(n): d, t = doan(T.x, T.y, *P[i], *P[i + 1]); u = (L[i] + (L[i + 1] - L[i]) * t) / L[-1]; D = np.minimum(D, d - w * np.clip(1 - u, 0, 1) ** .7 - .2)
    k = ss(0, -w * .55, D); T.dap(D, mix(rgb('#ffb43a') + 0 * k[..., None], rgb('#fffbe8') + 0 * k[..., None], k), r=w, e=mix(np.array([1., .55, .12]) + 0 * k[..., None], SETV + 0 * k[..., None], k) * .55 * e, bong=.6, be=.6)
def mat_trong(T, cx, cy, R0, n=14, chi=1): # mặt trống đồng nhìn thẳng: vành, răng cưa, vòng tròn tiếp tuyến, sao giữa rực
    x, y = T.x - cx, T.y - cy; r = np.hypot(x, y) / R0; a = np.arctan2(y, x) / 2 / np.pi; f = lambda k: np.abs(((a * k) % 1) - .5) * 2; g = fbm(T.x / 22, T.y / 22, 3); T.dap((r - 1.10) * R0, dong(.72 + .25 * g), r=R0 * .10, bong=.8, kim=.9, ne=.9); w = 1.2 / R0
    noi = np.maximum.reduce([ss(.012 + w, .004, np.abs(r - q)) for q in (.46, .50, .70, .88, .97)]); noi = np.maximum(noi, ss(.030, .012, np.abs(np.hypot((((a * 20 * chi) % 1) - .5) * 2 * np.pi / 20 / chi * .60, r - .60) - .050)) * (r > .52) * (r < .68)); noi = np.maximum(noi, ss(-.02, .02, (.72 + .14 * f(36 * chi)) - r) * (r > .71)); noi = np.maximum(noi, ss(.45, .25, f(60 * chi)) * (r > .90) * (r < .95))
    T.dap((r - 1.) * R0, mix(mix(dong(.22 + .2 * g), rgb('#14564e') + 0 * r[..., None], ss(.55, .8, fbm(T.x / 12, T.y / 12, 9)) * .6), dong(.84 + .2 * g), noi), r=R0 * .3, h=3 + 3.2 * noi, bong=.7, kim=.8)
    S = .17 + .27 * f(n) ** 1.25; co = ss(S + .09, S + .02, r); T.dap((r - S - .09) * R0, rgb('#1a0a38'), r=3, e=TIMS * (.9 * co)[..., None], bong=.3, h=2.); k = ss(S, .05, r); T.dap((r - S) * R0, mix(rgb('#ffcf5a') + 0 * k[..., None], rgb('#fffdf0') + 0 * k[..., None], k), r=R0 * .12, e=(.35 + .65 * k)[..., None] * SETV * .7, bong=.5, be=.5)
def dai_loi_trong(f):
    T = To(1024, 256); x, y = T.x, T.y; than = lambda X: 5 + 29 * ss(20, 400, X); g = fbm(x / 30, y / 18, 4)
    for k in range(25): # tia sét bắn ra hai bên, lát đều khúc giữa (bước 35)
        X = 70 + 35 * k
        if X > 810: break
        q = float(ss(40, 430, np.array(float(X)))); h = (70 if k % 2 else 44) * q + 6
        for e in (-1, 1): set_(T, [(X + 14, 128 + e * than(np.array(float(X))) * .8), (X + 2, 128 + e * (30 * q + h * .45)), (X + 11, 128 + e * (30 * q + h * .52)), (X - 12, 128 + e * (26 * q + h))], 5.5 * q + 1.2, .8)
    d = np.maximum(np.abs(y - 128) - than(x), np.maximum(14 - x, x - 880)); v = (y - 128) / than(x); u = (x % 35) / 35; rc = ss(.0, .06, .80 + .0 * v - np.abs(v)); tr = np.abs(u - .5) * 2; zz = ss(.16, .06, np.abs(v - .42 * (tr * 2 - 1))) ; qz = np.exp(-(np.abs(v - .42 * (tr * 2 - 1)) / .26) ** 2); vi = np.maximum(ss(.10, .04, np.abs(np.abs(v) - .90)), ss(.5, .3, np.abs(((x / 8.75) % 1) - .5) * 2) * (np.abs(v) > .68) * (np.abs(v) < .84)); c = mix(rgb('#1c0b3c') + 0 * x[..., None], rgb('#3c1c74') + 0 * x[..., None], g); T.dap(d, mix(c, dong(.85 + .2 * g), vi), r=16, do=2.2 * vi, e=SETV * (zz * .95)[..., None] + TIMS * (qz * .6 * (1 - zz))[..., None], bong=.5, kim=.0 + .7 * vi)
    for a in (-2.35, -1.85, -1.35, -.85, -.35, 0.12, .6, 1.1, 1.6, 2.1, 2.6): l = 118 if abs(np.cos(a)) < .9 else 124; o = .10; set_(T, [(898 + 70 * np.cos(a), 128 + 70 * np.sin(a)), (898 + (l - 26) * np.cos(a + o), 128 + (l - 26) * np.sin(a + o)), (898 + (l - 22) * np.cos(a - o * .8), 128 + (l - 22) * np.sin(a - o * .8)), (898 + l * np.cos(a + .05), 128 + l * np.sin(a + .05))], 9)
    mat_trong(T, 898, 128, 78); T.xuat(f, quang=np.array([.55, .22, 1.]))
def tron_loi_trong(f):
    T = To(512, 512); x, y = T.x, T.y
    for k in range(14): a = k * 2 * np.pi / 14 + .2; l = 250 if k % 2 else 226; o = .07; set_(T, [(256 + 180 * np.cos(a), 256 + 180 * np.sin(a)), (256 + (l - 30) * np.cos(a + o), 256 + (l - 30) * np.sin(a + o)), (256 + (l - 24) * np.cos(a - o), 256 + (l - 24) * np.sin(a - o)), (256 + l * np.cos(a + .03), 256 + l * np.sin(a + .03))], 13)
    mat_trong(T, 256, 256, 178); T.xuat(f, quang=np.array([.55, .22, 1.]))

# ---------- Rùa Vàng ----------
def vangq(k): k = np.clip(k, 0, 1); return mix(mix(rgb('#4a2406') + 0 * k[..., None], rgb('#c98a22') + 0 * k[..., None], ss(0, .5, k)), rgb('#ffe79a') + 0 * k[..., None], ss(.5, 1, k))
NGQ = np.array([.06, .95, .62])
def luc(x, y, s): # lục giác cạnh s: khoảng tới mép, số ngẫu nhiên
    u, v = x / s, y / s; a = ((u + .8660254) % 1.7320508 - .8660254, (v + 1.5) % 3 - 1.5); b = (u % 1.7320508 - .8660254, v % 3 - 1.5); g = a[0] ** 2 + a[1] ** 2 < b[0] ** 2 + b[1] ** 2; q = (np.where(g, a[0], b[0]), np.where(g, a[1], b[1])); i, j = np.round(u - q[0], 1), np.round(v - q[1], 1); h = np.sin(i * 12.9898 + j * 78.233) * 43758.5453; return .8660254 - np.maximum(np.abs(q[0]), np.abs(q[0]) * .5 + np.abs(q[1]) * .8660254), h - np.floor(h)
def phien_(T, cx, cy, a, w, l, e=.55): # phiến mai lục giác dài, vòng lớn lồng nhau, mép ngọc
    X, Y = (T.x - cx) * np.cos(a) + (T.y - cy) * np.sin(a), -(T.x - cx) * np.sin(a) + (T.y - cy) * np.cos(a); u, v = np.abs(X) / l, np.abs(Y) / w; d = np.maximum(v - 1, (u - 1) + .5 * v) ; r = np.clip(-d, 0, 1); vg = np.abs((r * 5) % 1 - .5) * 2; me = ss(.20, .06, r); D = np.maximum((v - 1) * w, (u + .5 * v - 1) * l * .8); T.dap(D, mix(mix(vangq(.45 + .5 * r), vangq(.2 + 0 * r), ss(.35, .05, vg) * .6), NGQ + 0 * r[..., None], me * .8), r=w * .7, e=NGQ * (me * e)[..., None], bong=.7, kim=.8 * (1 - 0), ne=.7)
def dai_cao_quy(f):
    T = To(1024, 256); x, y = T.x, T.y; than = lambda X: 6 + 33 * ss(20, 420, X)
    for k in range(25): # hai hàng phiến mép xếp gối, bước 35
        X = 74 + 35 * k
        if X > 830: break
        q = float(ss(40, 440, np.array(float(X))))
        for e in (-1, 1): phien_(T, X, 128 + e * (float(than(np.array(float(X)))) + 11 * q), e * (1.57 - .35 * e * e) * 1., 8 * q + 3, 27 * q + 5, .5)
    d = np.maximum(np.abs(y - 128) - than(x), np.maximum(16 - x, x - 880)); dm, i = luc(x + 4, y - 128, 35 / 1.7320508); r = np.clip(dm / .866, 0, 1); vg = np.abs((r * 4.5) % 1 - .5) * 2; kh = ss(.14, .05, dm); c = mix(mix(vangq(.36 + .5 * r + .2 * (i - .5)), vangq(.2 + 0 * r), ss(.35, .05, vg) * .5), NGQ + 0 * r[..., None], kh * .85); T.dap(d, c, r=30, do=5 * r, e=NGQ * (kh * .8)[..., None], bong=.7, kim=.75)
    for a in np.linspace(-2.45, 2.45, 13): phien_(T, 896 + 86 * np.cos(a), 128 + 86 * np.sin(a), a, 15, 34, .6)
    X, Y = x - 896, y - 128; R = np.hypot(X, Y); dm, i = luc(X, Y, 27); r = np.clip(dm / .866, 0, 1); vg = np.abs((r * 5) % 1 - .5) * 2; kh = ss(.12, .04, dm); T.dap(R - 80, vangq(.7 + 0 * R), r=10, bong=.85, kim=.9); T.dap(R - 72, mix(mix(vangq(.4 + .5 * r), vangq(.18 + 0 * r), ss(.35, .05, vg) * .55), NGQ + 0 * r[..., None], kh * .85), r=72, do=6 * r, e=NGQ * (kh * .85)[..., None], bong=.7, kim=.75); T.xuat(f, quang=np.array([.10, 1., .70]))
def tron_cao_quy(f):
    T = To(512, 512); x, y = T.x, T.y; X, Y = x - 256, y - 256; R = np.hypot(X, Y)
    for k in range(16): a = (k + .5) * 2 * np.pi / 16; phien_(T, 256 + 196 * np.cos(a), 256 + 196 * np.sin(a), a, 31, 54, .6)
    T.dap(R - 178, vangq(.72 + 0 * R), r=16, bong=.85, kim=.9); dm, i = luc(X, Y, 50); r = np.clip(dm / .866, 0, 1); vg = np.abs((r * 7) % 1 - .5) * 2; kh = ss(.10, .035, dm); c = mix(mix(vangq(.40 + .48 * r + .25 * (i - .5)), vangq(.18 + 0 * r), ss(.35, .05, vg) * .55), NGQ + 0 * r[..., None], kh * .85); T.dap(R - 162, c, r=150, do=12 * r + 2 * vg, e=NGQ * (kh * .9)[..., None], bong=.7, kim=.75); T.xuat(f, quang=np.array([.10, 1., .70]))

# ---------- Bạch Hồ ----------
def tuyetq(k): k = np.clip(k, 0, 1); return mix(mix(rgb('#4a5f92') + 0 * k[..., None], rgb('#b9cbe6') + 0 * k[..., None], ss(0, .5, k)), rgb('#ffffff') + 0 * k[..., None], ss(.5, 1, k))
def bangq(k): k = np.clip(k, 0, 1); return mix(mix(rgb('#0a2a78') + 0 * k[..., None], rgb('#2aa0ff') + 0 * k[..., None], ss(0, .5, k)), rgb('#dcfbff') + 0 * k[..., None], ss(.5, 1, k))
def chom(T, ax, ay, bx, by, r, cong=0, xa=0., e=.0): # chòm lông nhọn: gốc trắng, xa là phần ngọn ngả lửa băng
    d, u, v = nhon(T.x, T.y, ax, ay, bx, by, r, cong); so = vn(v / 2.6, u * 3, 4); k = np.clip(.52 + .5 * so - .18 * np.abs(v) / max(r, 1), 0, 1); t = ss(1.02 - xa, 1.25 - xa, u + .25 * (so - .5)) if xa > 0 else 0 * u; T.dap(d, mix(tuyetq(k), bangq(.45 + .6 * u * t), t), r=r * .8, e=bangq(.5 + .5 * u) * (t * .55 + e)[..., None], bong=.35, ne=.45, do=1.6 * so)
def dai_ly_bach(f):
    T = To(1024, 256); x, y = T.x, T.y; than = lambda X: 7 + 31 * ss(30, 400, X) + 5 * np.sin(np.clip(X, 0, 505) * np.pi / 505 * 1.)
    for a, l, r in ((-.55, 74, 13), (.55, 74, 13), (-.24, 104, 16), (.26, 100, 16), (0, 120, 15)): chom(T, 128, 128, 128 - l * np.cos(a), 128 + l * np.sin(a) * .9, r, -.10 * np.sign(a), 1.1, .25) # ngọn đuôi cháy
    for k in range(24):
        X = 130 + 35 * k
        if X > 830: break
        g = float(ss(60, 420, np.array(float(X)))); h = float(than(np.array(float(X))))
        for e in (-1, 1): chom(T, X + 30, 128 + e * h * .5, X - 34, 128 + e * (h + 5 + 17 * g), 12 + 9 * g, e * .12, .34)
    so = vn(y / 2.4, np.sin(x * 2 * np.pi / 175) * 1.5, 7); d = np.maximum(np.abs(y - 128) - than(x), np.maximum(70 - x, x - 880)); xa = ss(250, 110, x + 26 * (so - .5)); T.dap(d, mix(tuyetq(.50 + .5 * so - .2 * np.abs(y - 128) / 45), bangq(.5 + .4 * so), xa), r=32, do=2.2 * so, e=bangq(.6 + 0 * x) * (xa * .5)[..., None], bong=.35)
    for a, l in ((2.55, 92), (2.95, 104), (-2.55, 96), (-2.95, 106), (2.2, 74), (-2.15, 78)): chom(T, 884, 136, 884 + l * np.cos(a), 136 - l * np.sin(a), 20, .10 * np.sign(a), .25) # bờm
    for ax, ay, bx, by, r in ((846, 108, 806, 8, 24), (884, 92, 868, -2, 23)): # tai
        d, u, v = nhon(x, y, ax, ay, bx, by, r, -.04); T.dap(d, mix(tuyetq(.7 + .2 * so), bangq(.55 + 0 * u), ss(.62, .95, u)), r=12, e=bangq(.6 + 0 * u) * (ss(.7, 1, u) * .5)[..., None], bong=.4); d, u, v = nhon(x, y, ax + 3, ay - 8, bx + 6, by + 26, r * .5, -.04); T.dap(d, rgb('#d98a9c') * (.6 + .5 * so)[..., None], r=8, bong=.3, ne=.2)
    X, Y = x - 880, y - 128; c0 = np.hypot(X * .95, Y * 1.08) - 50; t = np.clip((X - 6) / 118, 0, 1); mom = np.maximum(np.abs(Y - 14 - 16 * t) - (37 * (1 - t) ** .9 + 9 * (1 - t ** 6)), np.maximum(-X, X - 124)); d = np.minimum(c0, mom); T.dap(d, tuyetq(.60 + .42 * so - .30 * ss(10, 50, Y)), r=30, do=1.4 * so, bong=.4)
    for a, l in ((-.35, 60), (-.75, 66), (-1.15, 58)): chom(T, 890, 150, 890 + l * np.cos(a) * -.75, 150 - l * np.sin(a), 13, .1, 0)
    T.dap(np.hypot(X - 119, (Y - 26) * 1.15) - 9, rgb('#10162e'), r=8, bong=.9, ne=.2) # mũi
    q = doan(X, Y, 42, 46, 104, 42)[0]; T.dap(q - 1.9, rgb('#1a2248'), r=3, bong=.3, ne=.2)
    ex, ey = X - 42, Y + 4; er = (ex * .94 + ey * -.34, ex * .34 + ey * .94); d = np.maximum(np.hypot(er[0], er[1] + 20) - 27, np.hypot(er[0], er[1] - 20) - 27); T.dap(d - 4, rgb('#c62436'), r=4, ne=.3); T.dap(d, bangq(.75 + .25 * ss(9, 2, np.abs(er[0]))), r=8, e=bangq(.8 + 0 * X) * .9, bong=.9); T.dap(np.maximum(np.abs(er[0]) - 2.2, np.abs(er[1]) - 8), rgb('#060a1c'), r=2, ne=0) # mắt xếch kẻ son
    T.xuat(f, quang=np.array([.16, .62, 1.]))
def tron_ly_bach(f):
    T = To(512, 512); x, y = T.x - 256, T.y - 256
    for k in range(9): # chín đuôi cuộn quanh bông tuyết
        a0 = k * 2 * np.pi / 9; P = [(r, a0 + .95 * ((r - 70) / 178) ** 1.25) for r in np.linspace(70, 248, 13)]; best = np.full(x.shape, 9e9); U = x * 0; Vv = x * 0
        for i in range(12):
            (r0, a), (r1, b) = P[i], P[i + 1]; d, t = doan(x, y, r0 * np.cos(a), r0 * np.sin(a), r1 * np.cos(b), r1 * np.sin(b)); m = d < best; best = np.where(m, d, best); U = np.where(m, (i + t) / 12, U); sg = (x - r0 * np.cos(a)) * (r1 * np.sin(b) - r0 * np.sin(a)) - (y - r0 * np.sin(a)) * (r1 * np.cos(b) - r0 * np.cos(a)); Vv = np.where(m, np.sign(sg) * d, Vv)
        w = 34 * np.sin(np.pi * np.clip(U, 0, 1) ** 1.15 * .97 + .06) ** .8 * (1 + .10 * np.sin(U * 46)); so = vn(Vv / 2.8, U * 9, k); xa = ss(.60, .82, U + .14 * (so - .5)); T.dap(best - w, mix(tuyetq(.50 + .52 * so - .25 * np.abs(Vv) / 34), bangq(.45 + .6 * U * xa), xa), r=26, do=1.8 * so, e=bangq(.45 + .5 * U) * (xa * .7)[..., None], bong=.35, ne=.8)
    R = np.hypot(x, y); T.dap(R - 80, rgb('#0d1f58') * (.7 + .5 * vn(x / 20, y / 20, 2))[..., None], r=30, bong=.8, ne=.8); T.dap(np.abs(R - 78) - 4.5, rgb('#dbe6f5'), r=6, bong=.9, kim=.9)
    a = np.abs((np.arctan2(y, x) + np.pi / 6) % (np.pi / 3) - np.pi / 6); px, py = R * np.cos(a), R * np.sin(a); d = np.where(px < 66, py - 4.2, 9.) # bông tuyết giữa
    for c, l in ((24, 15), (40, 19), (54, 11)): q = (px - c) * .5 + py * .866; e = np.abs((px - c) * .866 - py * .5); d = np.minimum(d, np.where((q > -2) & (q < l), e - 3.0, 9.))
    d = np.minimum(d, R * np.cos(a) - 13); T.dap(d, bangq(.9 + 0 * x), r=4, e=bangq(.85 + 0 * x) * .8, bong=.9); T.xuat(f, quang=np.array([.16, .62, 1.]))

if __name__ == '__main__':
    k, ra = sys.argv[1].replace('-', '_'), sys.argv[2]; globals()['dai_' + k](f'{ra}/{sys.argv[1]}-dai.webp'); globals()['tron_' + k](f'{ra}/{sys.argv[1]}-tron.webp')
    if 'them_' + k in globals(): globals()['them_' + k](f'{ra}/{sys.argv[1]}-them.webp')
