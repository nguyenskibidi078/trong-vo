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

if __name__ == '__main__':
    k, ra = sys.argv[1].replace('-', '_'), sys.argv[2]; globals()['dai_' + k](f'{ra}/{sys.argv[1]}-dai.webp'); globals()['tron_' + k](f'{ra}/{sys.argv[1]}-tron.webp')
