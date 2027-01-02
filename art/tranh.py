"""Bản khắc gà trống của bộ Tranh Đông Hồ, tự vẽ bằng đường cong theo lối tranh khắc gỗ dân gian: mỗi màu một ván, sau cùng là ván nét.
ve(n, tron) trả về mảng n×n×4: son, vàng hòe, xanh lá, nét than. Người mặc, ấn tròn và phim chiêu cuối đều lấy từ đây."""
import numpy as np
from PIL import Image, ImageChops, ImageDraw
A = lambda *q: np.array(q, float)

def cong(P, n=14, kin=False):  # đường cong trơn qua các điểm
    P = np.asarray(P, float); Q = np.r_[P[-1:], P, P[:2]] if kin else np.r_[2 * P[:1] - P[1:2], P, 2 * P[-1:] - P[-2:-1]]; o = []; t = np.linspace(0, 1, n, endpoint=False)[:, None]
    for i in range(len(Q) - 3): a, b, c, d = Q[i:i + 4]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(o + ([] if kin else [P[-1:]]))
def day(Q): d = np.gradient(Q, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1), 1e-9)[:, None]; return np.c_[-d[:, 1], d[:, 0]]
def chay(Q, t): L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; return np.c_[np.interp(t * L[-1], L, Q[:, 0]), np.interp(t * L[-1], L, Q[:, 1])]

class Van:  # bộ ván: tô một mảng thì mảng ấy che mọi thứ nằm dưới, rồi khắc nét quanh
    def __init__(s, n, k=3, co=.86, dx=.17, dy=-.03): s.n, s.k, s.co, s.o = n, k, co, A(dx, dy); s.v = [Image.new('L', (n * k, n * k)) for _ in range(4)]; s.v.append(Image.new('L', (n * k, n * k))); s.d = [ImageDraw.Draw(v) for v in s.v]; s.net_ = .0105  # tấm thứ năm: chỗ nào có giấy
    def px(s, Q): return [tuple(q) for q in (((np.asarray(Q) * s.co + s.o) * A(1, -1) * .5 + .5) * s.n * s.k)]
    def mang(s, Q, mau=None, net=1.):  # mau: 0 son, 1 vàng, 2 lá, 3 than, None giấy
        p = s.px(Q)
        for i in range(5): s.d[i].polygon(p, fill=255 if i in (mau, 4) else 0)
        if net: s.net(np.r_[Q, Q[:1]], net)
    def net(s, Q, w=1., nhon=0., mau=3):  # nét dao: nhon 1 thì thon hai đầu, 2 thì thon đầu cuối
        Q = np.asarray(Q, float); t = np.linspace(0, 1, len(Q)); W = s.net_ * w * (np.ones_like(t) if not nhon else np.sin(np.pi * np.clip(t, .03, .97)) ** .6 if nhon == 1 else np.clip(1 - t, .08, 1) ** .6)
        for i in range(len(Q) - 1): s.cham(Q[i], W[i], mau); m = (Q[i] + Q[i + 1]) / 2; s.cham(m, (W[i] + W[i + 1]) / 2, mau); N = day(Q[i:i + 2])[0]; s.d[mau].polygon(s.px([Q[i] + N * W[i], Q[i + 1] + N * W[i + 1], Q[i + 1] - N * W[i + 1], Q[i] - N * W[i]]), fill=255)
        s.cham(Q[-1], W[-1], mau)
    def cham(s, c, r, mau=3): (x, y), = s.px([c]); q = r * .5 * s.co * s.n * s.k; s.d[mau].ellipse([x - q, y - q, x + q, y + q], fill=255)
    def la(s, P, w, mau, song=1., net=1., goc=.25, rang=0, n=12):  # lông: sống theo đường cong P, bụng rộng w, ngọn nhọn; rang: số nét tơ mỗi bên
        Q = cong(P, n); t = np.linspace(0, 1, 46); Q = chay(Q, t); N = day(Q); W = w * (goc + (1 - goc) * np.sin(np.pi * np.clip(t * .72 + .10, 0, 1)) ** .8) * np.clip((1 - t) / .30, 0, 1) ** .62; s.mang(np.r_[Q + N * W[:, None], (Q - N * W[:, None])[::-1]], mau, net)
        if song: s.net(Q[2:-4], .62 * song, 2)
        for i in range(rang):
            j = int(6 + (i + .5) / rang * 30)
            for e in (-1, 1): s.net(cong([Q[j] + N[j] * e * W[j] * .22, Q[min(j + 3, 45)] + N[j] * e * W[j] * .55, Q[min(j + 5, 45)] + N[j] * e * W[j] * .80], 4), .42, 1)
    def xuat(s): s.v[4] = ImageChops.lighter(s.v[4], s.v[3]); return np.stack([np.asarray(v.resize((s.n, s.n), Image.LANCZOS), float) / 255 for v in s.v], -1)

def xoan(c, r, v, a0, ch=1, n=40): t = np.linspace(0, 1, n); a = a0 + ch * t * v * 2 * np.pi; q = r * (1 - t) ** .8; return np.c_[c[0] + q * np.cos(a), c[1] + q * np.sin(a)]
def hoa(s, c, r, mau, n=8, a0=0.):  # bông cúc
    for k in range(n): a = a0 + k * 2 * np.pi / n; d = A(np.cos(a), np.sin(a)); m = A(-d[1], d[0]); s.mang(cong([c + d * r * .25, c + d * r * .7 + m * r * .30, c + d * r, c + d * r * .7 - m * r * .30], 6, True), mau, .8)
    s.mang(cong([c + r * .30 * A(np.cos(a), np.sin(a)) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)], 5, True), 1 if mau != 1 else 0, .8)

def ga(s):
    # ---------- Đuôi: lông mã phụng cong vút rồi rủ, xếp từ sau ra trước ----------
    def uon(a0, a1, L, k=1.35): t = np.linspace(0, 1, 15); a = np.radians(a0 + (a1 - a0) * t ** k); return A(-.16, .0) + np.r_[[A(0, 0)], np.cumsum(np.c_[np.cos(a), np.sin(a)] * L / 14, axis=0)[:-1]]
    for a0, a1, L, w, m in ((66, 205, 1.42, .058, 1), (84, 232, 1.56, .064, 2), (100, 250, 1.56, .070, 0), (116, 262, 1.44, .070, 1), (132, 266, 1.26, .068, 2), (148, 268, 1.06, .066, 0), (164, 266, .88, .060, 1), (180, 262, .72, .052, 2)): s.la(uon(a0, a1, L), w, m, rang=7, n=4)
    for a0, a1, L, w, m in ((120, 210, .74, .046, 0), (142, 222, .68, .048, 1), (163, 230, .60, .046, 2), (184, 236, .52, .042, 0)): s.la(uon(a0, a1, L), w, m, rang=3, n=4)
    # ---------- Chân: cựa nhọn, vảy ngang ----------
    def chan(h, g, b, sau):
        h, g, b = A(*h), A(*g), A(*b); Q = cong([h, g, b], 10); N = day(Q); W = np.linspace(.040, .026, len(Q))[:, None]; 
        for d in ((.17, -.045), (.13, .035), (.02, -.075), (-.13, -.035)): s.la([b + A(0, .01), b + A(*d) * .55 + A(0, .025), b + A(*d)], .026, 1, 0, .9, .6)
        s.mang(np.r_[Q + N * W, (Q - N * W)[::-1]], 1)
        for i in range(3, len(Q) - 1, 2): s.net([Q[i] + N[i] * W[i], Q[i] - N[i] * W[i]], .55)
        c = Q[-5]; s.la([c, c + A(-.06, .01), c + A(-.13, .05)], .024, 3, 0, 0)
    chan((.02, -.38), (-.03, -.62), (-.02, -.88), 1); chan((.20, -.38), (.30, -.60), (.22, -.80), 0)
    # ---------- Mình ----------
    M = cong([(.36, .66), (.47, .60), (.50, .47), (.50, .28), (.55, .06), (.50, -.18), (.30, -.37), (.06, -.42), (-.14, -.32), (-.27, -.12), (-.26, .05), (-.10, .10), (.08, .20), (.18, .42), (.25, .60)], 10, True); s.mang(M, 0)
    for r, (y0, n) in enumerate(((.0, 3), (-.10, 4), (-.20, 3), (-.29, 2))):  # vảy ức
        for i in range(n): c = A(.445 - .105 * i - .045 * r, y0 - .01 * i); t = np.linspace(-.25, np.pi + .1, 12) + np.pi + .15; s.net(c + .060 * np.c_[np.cos(t), np.sin(t)], .7, 1); s.cham(c + A(-.004, -.022), .011)
    for h, k in (((.02, -.30), 1), ((.20, -.33), -1)):  # đùi: cụm lông rủ
        for i, d in enumerate((-.075, .0, .075)): h_ = A(*h) + A(d, 0); s.la([h_ + A(-d * .4, .10), h_ + A(0, -.02), h_ + A(d * .3, -.17)], .044, 2 if i == 1 else 1, .7, .9, .4)
    # ---------- Cánh: vai cuộn mây, năm lông cánh dài ----------
    for i, (a, b, m) in enumerate((((-.10, -.25), (-.38, -.27), 2), ((-.08, -.18), (-.44, -.16), 1), ((-.06, -.11), (-.47, -.045), 0), ((-.04, -.04), (-.46, .06), 2), ((.0, .02), (-.38, .14), 1))): a, b = A(*a), A(*b); s.la([A(.22, -.08), a, (a + b) / 2 + A(0, -.02), b], .058, m, rang=3, goc=.5)
    V = cong([(.36, -.02), (.33, .10), (.20, .13), (.02, .09), (-.10, .00), (-.12, -.12), (-.04, -.22), (.12, -.25), (.28, -.18)], 8, True); s.mang(V, 1)
    W2 = cong([(.33, -.01), (.28, .07), (.18, .07), (.08, .01), (.06, -.08), (.14, -.16), (.26, -.13)], 8, True); s.mang(W2, 2); s.net(xoan(A(.20, -.04), .085, 1.35, .6), .9, 2)
    for k in range(6): a = np.pi * (.62 + .17 * k); c = A(.13, -.05) + A(.185, .135) * A(np.cos(a), np.sin(a)); s.cham(c, .016, 0); s.cham(c, .007, 3)
    # ---------- Cổ: lông mã xếp ba lớp ----------
    for r, (y0, n, l, m) in enumerate(((.30, 6, .24, 1), (.41, 5, .21, 2), (.52, 4, .18, 1))):
        for i in range(n): u = i / (n - 1); x0 = np.interp(y0, [.3, .41, .52], [.13, .17, .21]) * (1 - u) + np.interp(y0, [.3, .41, .52], [.50, .49, .48]) * u; sp = (u - .5) * 2; s.la([A(x0, y0 + .07), A(x0 + .015 * sp, y0 - l * .4), A(x0 + .055 * sp + (.02 if u > .5 else -.02), y0 - l)], .047, m if i % 2 == 0 else (0 if r != 1 else 1), .8, .95, .5)
    dau(s)
def dau(s):
    MO = [(.34, .74), (.25, .83), (.20, .77), (.235, .90), (.30, .84), (.315, .97), (.375, .86), (.415, .98), (.445, .85), (.52, .93), (.515, .80), (.555, .80), (.51, .70), (.42, .69)]; s.mang(cong(MO, 6, True), 0)
    for q in ([(.505, .53), (.555, .44), (.545, .33), (.495, .30), (.465, .38), (.47, .48)], [(.44, .51), (.47, .42), (.455, .33), (.415, .31), (.395, .39), (.41, .48)]): s.mang(cong(q, 7, True), 0)
    s.mang(cong([(.505, .675), (.575, .655), (.645, .60), (.655, .575), (.59, .575), (.515, .565)], 6, True), 1); s.net([(.515, .615), (.575, .612), (.645, .588)], .55, 2); s.cham(A(.548, .638), .011)
    s.mang(cong([(.275, .60), (.315, .70), (.41, .735), (.495, .695), (.525, .62), (.49, .545), (.395, .51), (.305, .53)], 8, True), 1); s.mang(cong([(.345, .61), (.385, .675), (.455, .68), (.505, .635), (.485, .565), (.41, .54), (.355, .56)], 8, True), 0, .8)
    c = A(.432, .622); s.cham(c, .048, 3); 
    for i in range(3): s.d[i].ellipse([*(s.px([c + A(-.037, .037)])[0]), *(s.px([c + A(.037, -.037)])[0])], fill=0)
    (x0, y0), (x1, y1) = s.px([c + A(-.037, .037)])[0], s.px([c + A(.037, -.037)])[0]; s.d[3].ellipse([x0, y0, x1, y1], fill=0); s.cham(c + A(.008, 0), .024)

def bui(s):  # khóm cúc góc trái, vạch đất dưới chân
    for x0, a, l, c in ((-.98, 92, .40, 0), (-.80, 70, .30, 1), (-1.14, 112, .26, 1)):
        g = A(x0, -1.02); d = A(np.cos(np.radians(a)), np.sin(np.radians(a))); Q = cong([g, g + d * l * .5 + A(.02, 0), g + d * l], 8); s.net(Q, 1.5)
        for t, e in ((.35, 1), (.6, -1)): q = g + d * l * t; n = A(-d[1], d[0]) * e; s.la([q, q + n * .07 + d * .05, q + n * .16 + d * .07], .040, 2, 1, .9, .4)
        hoa(s, g + d * l, .135 if c == 0 else .105, c, 9, a)
    s.net([(-1.2, -1.03), (1.2, -1.03)], 1.6)
def ve(n=1024, canh=True):
    s = Van(n)
    if canh: s.co, s.o = .80, A(.14, .01); bui(s)
    ga(s); return s.xuat()
def tron(f, n=512):  # ấn tròn: gà giữa vành cánh cúc
    s = Van(n, 4, 1., 0, 0); O = lambda r, m=64: np.c_[r * np.cos(t := np.linspace(0, 2 * np.pi, m, endpoint=False)), r * np.sin(t)]; s.net_ = .016; N = 24
    for k in range(N): a = k * 2 * np.pi / N; d = A(np.cos(a), np.sin(a)); m_ = A(-d[1], d[0]); s.mang(cong([d * .74 - m_ * .10, d * .90 - m_ * .088, d * .965, d * .90 + m_ * .088, d * .74 + m_ * .10], 6, True), k % 2, .9); s.net([d * .80, d * .90], .7, 1)
    s.mang(O(.80, 90), 2); s.mang(O(.715, 90), None)
    for k in range(36): a = (k + .5) * 2 * np.pi / 36; s.cham(.757 * A(np.cos(a), np.sin(a)), .030, 3)
    s.net_ = .0125; s.co, s.o = .62, A(.115, -.005); ga(s); anh(s.xuat(), f)
def dai(f):  # dải ngang: đầu gà bên phải, thân xếp lông, đuôi vút về bên trái. 1 đơn vị là 512 điểm, khúc 505..680 lát được
    s = Van(1024, 3, 1., 0, 0); s.net_ = .0085; P_ = 175 / 6 / 512; cao = lambda x: .030 + .062 * np.clip((x + .95) / .75, 0, 1) ** 1.3
    for e, L, w, m, k in ((1, .66, .034, 1, .185), (-1, .66, .034, 2, .185), (1, .58, .036, 0, .115), (-1, .58, .036, 0, .115), (1, .46, .034, 2, .055), (-1, .46, .034, 1, .055), (0, .52, .036, 1, 0)): s.la([A(-.28, .03 * e), A(-.28 - L * .35, e * k * .62), A(-.28 - L * .72, e * k * 1.05), A(-.28 - L, e * k * .80)], w, m, rang=6, n=8)
    X = np.arange(-.46, .66, P_)
    for i, x0 in enumerate(X):
        j = int(round((x0 - (505 / 512 - 1)) / P_)); c = cao(x0)
        for e in (-1, 1): s.la([A(x0 + .03, e * c * .55), A(x0 - .05, e * c * 1.25), A(x0 - .125, e * c * 1.72)], .030, (j + (1 if e > 0 else 2)) % 3, .8, .9, .5, n=6)
        s.la([A(x0 + .05, 0), A(x0 - .03, 0), A(x0 - .12, 0)], .046 * c / .092, j % 3, .9, 1., .6, n=6)
    s.net_ = .0125; s.co, s.o = .56, A(.50, -.345)
    for r, (x1, n) in enumerate(((.20, 5), (.27, 5), (.34, 4))):
        for i in range(n): u = (i / (n - 1) - .5) * 2; s.la([A(x1 + .15, .615 + u * .15), A(x1 - .02, .615 + u * .26), A(x1 - .20, .615 + u * .33)], .060, (i + r) % 3, .9, 1., .5)
    dau(s); anh(s.xuat()[384:640], f)
def anh(P, f):
    h, w = P.shape[:2]; c = xem(P[..., :4]); rng = np.random.default_rng(2); g = np.asarray(Image.fromarray((rng.random((h // 3 + 1, w // 3 + 1)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float)[..., None] / 255; c = np.clip(c * (.93 + .12 * g), 0, 1); Image.fromarray((np.dstack([c, P[..., 4]]) * 255 + .5).astype('uint8'), 'RGBA').save(f, 'WEBP', quality=88, alpha_quality=90, method=6)
def van(f, n=1024): P = ve(n); k = P[..., 3:4]; Image.fromarray((np.clip(P[..., :3] * (1 - k) + k, 0, 1) * 255 + .5).astype('uint8')).save(f, 'WEBP', quality=82, method=6)  # ba kênh là ba màu, cả ba cùng sáng là nét than
MAU = [A(.78, .105, .055), A(.96, .66, .13), A(.10, .40, .24), A(.045, .035, .04)]; GIAY = A(.93, .88, .76)
def xem(P, lech=.0):  # chồng bốn ván lên giấy điệp
    c = np.broadcast_to(GIAY, P.shape[:2] + (3,)) * 1.
    for i in range(4): c = c * (1 - P[..., i:i + 1]) + MAU[i] * P[..., i:i + 1]
    return c
if __name__ == '__main__': import sys; ra = sys.argv[1]; dai(f'{ra}/hoa-diep-dai.webp'); tron(f'{ra}/hoa-diep-tron.webp'); van(f'{ra}/hoa-diep-them.webp')  # python tranh.py <thư mục ra>
