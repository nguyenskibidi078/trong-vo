"""Rồng thời Lý vẽ bằng nét: thân uốn hình sin thắt dần về đuôi, vòi cuộn, bờm bay, vây lửa. Dùng cho hình xăm của Lạc Long Quân và vệt kiếm trong phim.
Xem thử: python rongly.py <tệp ảnh>"""
import sys, numpy as np
from PIL import Image, ImageDraw
from kit import spline, resample

def khung(P, n):  # đường sống đều bước: điểm, hướng, pháp tuyến, tham số 0..1 từ đầu tới đuôi
    Q = resample(np.c_[P, np.zeros(len(P))], n=n)[:, :2]; T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; return Q, T, np.c_[-T[:, 1], T[:, 0]], np.linspace(0, 1, len(Q))
cong = lambda *P, n=40: spline(np.c_[np.array(P, float), np.zeros(len(P))], n)[:, :2]

class Giay:
    """net: nét sáng, mang: mảng thân, s: đi tới đâu dọc thân (đầu 0, đuôi 1). Toạ độ thật, hộp (x0, y0, x1, y1), y lên trên"""
    def __init__(g, box, N=1024, S=3):
        g.box, g.N, g.S = box, N, S; k = (box[2] - box[0]) / (box[3] - box[1]); g.sz = (int(N * S * min(1, k)), int(N * S * min(1, 1 / k))); g.im = {q: Image.new('L', g.sz, 0) for q in ('net', 'mang', 's')}; g.d = {q: ImageDraw.Draw(i) for q, i in g.im.items()}
    def px(g, P): P = np.asarray(P, float); return [((a - g.box[0]) / (g.box[2] - g.box[0]) * g.sz[0], (g.box[3] - b) / (g.box[3] - g.box[1]) * g.sz[1]) for a, b in P]
    def to(g, P, q='net', v=255): g.d[q].polygon(g.px(P), int(v))
    def vuot(g, P, w0, w1=0., q='net', v=255, bung=0.):  # nét vuốt: dày w0 ở gốc, w1 ở ngọn, bung: phình giữa
        P = np.asarray(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; N = np.c_[-T[:, 1], T[:, 0]]; t = np.linspace(0, 1, len(P)); w = ((w0 + (w1 - w0) * t) + bung * np.sin(np.pi * t))[:, None] / 2; g.to(np.r_[P + N * w, (P - N * w)[::-1]], q, v)
    def xong(g):
        o = []
        for q in ('net', 'mang', 's'): o.append(np.asarray(g.im[q].resize((g.sz[0] // g.S, g.sz[1] // g.S), Image.BOX), np.float32) / 255)
        return o

def ve(g, P, w, lat=1, ngoc=True, vay=1.0, chan=True):
    """P: đường sống từ ĐẦU tới ĐUÔI. w: bề rộng thân ở cổ. lat: 1 hay -1, lưng quay về bên nào"""
    L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = int(L / w * 9); Q, T, N, t = khung(P, n); N = N * lat; W = w * np.interp(t, [0, .06, .35, .8, 1], [.80, 1.0, 1.0, .55, .06]); W_ = W[:, None]
    for i in range(n): a, b = Q[i], Q[min(i + 1, n)]; M = np.array([a + N[i] * W[i] * 1.5, b + N[min(i + 1, n)] * W[i] * 1.5, b - N[min(i + 1, n)] * W[i] * 1.2, a - N[i] * W[i] * 1.2]); g.to(M, 's', 12 + 243 * t[i])
    g.to(np.r_[Q + N * W_ / 2, (Q - N * W_ / 2)[::-1]], 'mang', 255)
    for k in (1, -1): R = Q + k * N * W_ / 2; g.vuot(R, w * .13, w * .03)
    R = Q - N * W_ * .24; g.vuot(R, w * .07, w * .015)  # đường bụng
    step = 9 * .30
    for j in np.arange(3, n - 6, step):  # đốt bụng và vảy
        i = int(j); a = Q[i] - N[i] * W[i] * .24; b = Q[i] - N[i] * W[i] * .5 - T[i] * W[i] * .10; g.vuot(np.linspace(a, b, 5), w * .055 * vay, w * .03)
    for j in np.arange(3, n - 9, 9 * .42):
        i = int(j)
        for r, off in ((.02, 0), (.27, .5)):
            i2 = min(n, int(i + off * 9 * .42)); c = Q[i2] + N[i2] * W[i2] * r; a = np.linspace(-1.35, 1.35, 9); R = W[i2] * .17; g.vuot(c + R * (np.outer(np.cos(a), T[i2] * -1) * -1 + np.outer(np.sin(a), N[i2])), w * .045 * vay, w * .045 * vay)
    for j in np.arange(6, n - 4, 9 * .62):  # vây lưng hình ngọn lửa, ngả về đuôi
        i = int(j); h = W[i] * (.62 + .18 * np.sin(j)); a = Q[i] + N[i] * W[i] * .46; g.vuot(cong(a, a + N[i] * h * .6 + T[i] * h * .25, a + N[i] * h * 1.0 + T[i] * h * .95, n=10), W[i] * .34, 0.)
    if chan:  # bốn chân gầy, móng chim, bờm khuỷu
        for c, k in ((.15, 1), (.20, -1), (.55, 1), (.61, -1)):
            i = int(c * n); b = Q[i] + N[i] * W[i] * .35 * -abs(k); d = -N[i]; e = -T[i] * k
            K = b + d * w * 1.0 + e * w * .35; F = K + d * w * .55 - e * w * .75; g.vuot(cong(b, K, F, n=14), w * .42, w * .17); g.vuot(cong(b, K, F, n=14), w * .40, w * .15, 'mang')
            for a in (-.8, -.2, .5): u = unit2(d * np.cos(a) - e * np.sin(a) * 1.2); g.vuot(cong(F, F + u * w * .36, F + u * w * .62 + e * w * .12, n=8), w * .13, 0.)
            g.vuot(cong(K, K - d * w * .1 + e * w * .5, K - d * w * .5 + e * w * .9, n=8), w * .16, 0.)
    # ---------- Đầu ----------
    o, f = Q[0], -T[0]; u = N[0]; X = lambda *p: o + np.outer(np.array(p, float)[:, 0] * w, f) + np.outer(np.array(p, float)[:, 1] * w, u); C = lambda *p, n=24: cong(*X(*p), n=n)
    for p, a in (([(-.3, .5), (-1.3, 1.5), (-2.6, 1.4), (-3.7, 2.1)], .36), ([(-.3, .35), (-1.4, 1.05), (-2.9, .85), (-4.3, 1.35)], .34), ([(-.2, .6), (-.9, 1.9), (-1.9, 2.3), (-2.6, 3.1)], .30), ([(-.3, -.35), (-1.1, -.95), (-2.1, -.85), (-2.9, -1.35)], .26), ([(.2, -.55), (-.1, -1.2), (-.8, -1.5), (-1.3, -2.1)], .22)): g.vuot(C(*p), w * a, 0., bung=w * .10); g.vuot(C(*p), w * a, 0., 's', 10)
    dau = np.r_[C((-.5, .48), (0, .78), (.45, .72), (.9, .46), (1.35, .42), n=20), C((1.35, .42), (1.0, .16), (.55, .08), (.2, -.02), n=10), C((.2, -.02), (.55, -.20), (1.05, -.22), (1.42, .0), n=10), C((1.42, .0), (1.10, -.46), (.45, -.62), (-.5, -.48), n=14)]; g.to(dau, 'mang'); g.to(dau, 's', 10); g.to(dau, 'net', 0)
    for p, a in (([(-.5, .48), (0, .78), (.45, .72), (.9, .46), (1.35, .42)], .11), ([(1.35, .42), (1.0, .16), (.55, .08), (.2, -.02)], .09), ([(.2, -.02), (.55, -.20), (1.05, -.22), (1.42, .0)], .09), ([(1.42, .0), (1.10, -.46), (.45, -.62), (-.5, -.48)], .11)): g.vuot(C(*p), w * a, w * a)
    g.vuot(C((1.05, .46), (1.65, .62), (2.05, 1.15), (1.95, 1.80), (1.50, 2.05), (1.22, 1.75), (1.45, 1.48), n=40), w * .40, w * .05)  # vòi cuộn ngược lên
    g.vuot(C((.95, .18), (1.02, -.02), (.92, -.20), n=8), w * .15, 0.); g.vuot(C((1.18, -.14), (1.22, .06), (1.12, .22), n=8), w * .13, 0.)  # răng nanh
    a = np.linspace(0, 2 * np.pi, 20); g.to(X(*np.c_[.34 + .17 * np.cos(a), .40 + .15 * np.sin(a)])); g.to(X(*np.c_[.37 + .07 * np.cos(a), .40 + .07 * np.sin(a)]), 'net', 0); g.vuot(C((.60, .62), (.35, .72), (.02, .58), (-.18, .76), (-.05, .96), n=16), w * .13, 0.)  # mắt, mày cuộn chữ S
    if ngoc: g.to(X(*np.c_[2.55 + .34 * np.cos(a), .30 + .34 * np.sin(a)])); g.to(X(*np.c_[2.55 + .17 * np.cos(a), .30 + .17 * np.sin(a)]), 'net', 90); g.vuot(C((2.75, .55), (3.2, .9), (3.1, 1.4), n=10), w * .22, 0.); g.vuot(C((2.85, .30), (3.4, .35), (3.7, .8), n=10), w * .20, 0.)
def unit2(v): return v / (np.linalg.norm(v) + 1e-9)
def luon(a, b, song, bien, n=160, pha=0.):  # đường lượn hình sin từ a (đầu) tới b (đuôi), biên độ và bước sóng nhỏ dần
    t = np.linspace(0, 1, n); a, b = np.array(a, float), np.array(b, float); d = b - a; p = np.array([-d[1], d[0]]) / np.linalg.norm(d); g = 2 * np.pi * song * (t + .30 * t ** 2) / 1.3 + pha; return a + np.outer(t, d) + np.outer(np.sin(g) * bien * (1 - .62 * t) * np.minimum(1, t * 7 + .1), p)

if __name__ == '__main__':
    g = Giay((-.5, -.5, .5, .5)); ve(g, luon((.28, .30), (-.36, -.38), 3.2, .11), .060, 1); a = g.xong(); Image.fromarray((np.stack([a[0], a[1] * .5, a[2]], -1) * 255).astype(np.uint8)).save(sys.argv[1])
