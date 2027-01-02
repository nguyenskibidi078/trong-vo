"""Tám hoa văn cho ba cấp trang phục thấp, mỗi tướng một kiểu. Mỗi ô lặp được bốn phía; trả về (nét, mảng), cả hai 0..1.
Xem thử: python hoavan.py <tệp ảnh>"""
import sys, numpy as np
from PIL import Image, ImageDraw
S, N = 1536, 192  # vẽ to rồi thu nhỏ cho nét mịn
PI = np.pi
class To:
    def __init__(s): s.a = [Image.new('L', (S, S), 0) for _ in 'nm']; s.d = [ImageDraw.Draw(i) for i in s.a]
    def lap(s, P, f):  # vẽ lại ở các ô bên cạnh để mép khớp nhau
        P = np.asarray(P, float); lo, hi = P.min(0), P.max(0)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                if hi[0] + i > -.1 and lo[0] + i < 1.1 and hi[1] + j > -.1 and lo[1] + j < 1.1: f([tuple(q) for q in (P + (i, j)) * S])
    def net(s, P, w=.022):
        k = int(w * S)
        def f(q):
            s.d[0].line(q, 255, k, 'curve')
            for e in (q[0], q[-1]): s.d[0].ellipse((e[0] - k / 2, e[1] - k / 2, e[0] + k / 2, e[1] + k / 2), 255)
        s.lap(P, f)
    def mang(s, P, k=255, xoa=False):  # xoa: che phần đã vẽ phía sau
        if xoa: s.lap(P, lambda q: s.d[0].polygon(q, 0))
        s.lap(P, lambda q: s.d[1].polygon(q, k))
    def hinh(s, P, w=.022, k=130): s.mang(P, k, True); s.net(np.r_[P, P[:1]], w)
    def xong(s): return [np.asarray(i.resize((N, N), Image.BOX), np.float32) / 255 for i in s.a]
def vong(c, r, a=0, b=2 * PI, n=40, k=1.): t = np.linspace(a, b, n); return np.c_[c[0] + r * np.cos(t), c[1] + k * r * np.sin(t)]
def cong(*P, n=14):  # đường cong trơn qua các điểm
    P = np.asarray(P, float); Q = np.r_[2 * P[:1] - P[1:2], P, 2 * P[-1:] - P[-2:-1]]; o = []
    for i in range(1, len(Q) - 2): t = np.linspace(0, 1, n, endpoint=i == len(Q) - 3)[:, None]; a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(o)
def xoan(c, r, a, q=1, v=1.35, n=44): t = np.linspace(0, 1, n); g = a + q * v * 2 * PI * t; R = r * (1 - .82 * t); return np.c_[c[0] + R * np.cos(g), c[1] + R * np.sin(g)]
def la(c, a, l, w):  # một chiếc lá nhọn hai đầu
    t = np.linspace(0, 1, 12); d, e = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)]); h = w * np.sin(PI * t ** .8); return np.r_[np.asarray(c) + d * (t * l)[:, None] + e * h[:, None], (np.asarray(c) + d * (t * l)[:, None] - e * h[:, None])[::-1]]

def song(T):  # Thủy Tinh: sóng vảy chồng, xen ngọn sóng cuộn
    r = .25
    for j in range(-1, 5):
        for i in range(-1, 3):
            c = (i * .5 + .25 * (j % 2), j * .25 + .25)
            for k, f in ((1, 60), (.66, 120), (.33, 200)): T.mang(vong(c, r * k, PI, 2 * PI), f, True); T.net(vong(c, r * k, PI, 2 * PI), .020)
def nui(T):  # Sơn Tinh: ba ngọn núi chồng, mây vắt ngang
    for cx, cy in ((.25, .46), (.75, .96)):
        for dx, h, w in ((-.13, .20, .13), (.13, .22, .13), (0, .34, .17)):
            P = cong((cx + dx - w, cy), (cx + dx - w * .45, cy - h * .55), (cx + dx, cy - h), (cx + dx + w * .45, cy - h * .55), (cx + dx + w, cy)); T.hinh(P, .020, 110); T.net([(cx + dx, cy - h * .80), (cx + dx - w * .22, cy - h * .46), (cx + dx + .01, cy - h * .34), (cx + dx - w * .10, cy - h * .10)], .014)
        for q in (-1, 1): T.net(xoan((cx + q * .245, cy - .385), .062, PI / 2, q), .018); T.net([(cx + q * .245, cy - .323), (cx + q * .12, cy - .323)], .018)
def tre(T):  # Thánh Gióng: thân tre có đốt và chùm lá
    for cx, o in ((.20, 0.), (.70, .25)):
        T.hinh([(cx - .045, -.01), (cx + .045, -.01), (cx + .045, 1.01), (cx - .045, 1.01)], .016, 120)
        for k in range(3): y = (o + k * .34) % 1; T.net([(cx - .062, y), (cx + .062, y)], .026); T.net([(cx - .05, y + .03), (cx + .05, y + .03)], .012)
        for k in range(2):
            b = (cx + .05, (o + .17 + k * .5) % 1)
            for a, l in ((-.75, .20), (-.15, .23), (.45, .19)): T.hinh(la(b, a, l, .030), .012, 200)
            b = (cx - .05, (o + .42 + k * .5) % 1)
            for a, l in ((PI + .7, .19), (PI + .1, .20)): T.hinh(la(b, a, l, .028), .012, 200)
def bong(T, c, R, n=14, lop=2):  # hoa cúc nhìn thẳng
    for L in range(lop): r0 = R * (1 - .36 * L); [T.hinh(la(np.asarray(c) + .30 * r0 * np.array([np.cos(a), np.sin(a)]), a, r0 * .70, r0 * .16), .011, 90 + 90 * L) for a in np.arange(n) / n * 2 * PI + L * PI / n]
    T.hinh(vong(c, R * .24), .013, 255)
def cuc(T):  # Họa Sư: hoa cúc dây
    T.net(cong((-.02, .55), (.14, .70), (.34, .62), (.50, .48), (.68, .34), (.86, .40), (.98, .55)), .018)
    for c, a, l in (((.36, .60), 1.1, .17), ((.44, .54), -2.4, .15), ((.62, .38), -1.9, .17), ((.70, .35), 1.0, .16), ((.14, .69), 1.7, .15), ((.90, .44), -1.2, .15)): T.hinh(la(c, a, l, .040), .013, 190)
    bong(T, (.24, .28), .21); bong(T, (.76, .78), .21)
def may(T):  # Hố Đen: trăng tròn trong mây cuộn
    for cx, cy in ((.27, .25), (.77, .75)): T.hinh(vong((cx, cy), .135), .018, 220); T.net(vong((cx, cy), .175, .9, 5.6), .012)
    for cx, cy, q in ((.77, .22, 1), (.27, .72, -1)):
        for dx, dy, r, a in ((-.11, .02, .078, 0), (.11, .02, .078, PI), (0, -.07, .092, PI / 2)): T.hinh(vong((cx + dx, cy + dy), r), .016, 90); T.net(xoan((cx + dx, cy + dy), r * .72, a, 1 if dx <= 0 else -1, 1.1), .013)
        T.net(cong((cx - .20, cy + .11), (cx - .06, cy + .13), (cx + .07, cy + .10), (cx + .21, cy + .125)), .018)
def sam(T):  # Thiên Lôi: hồi văn sấm, xen tia sét
    for i in range(2):
        for j in range(2):
            x, y, q = i * .5 + .25, j * .5 + .25, .5 / 9
            if (i + j) % 2 == 0: P = [(-3.6, 3.6), (-3.6, -3.6), (3.6, -3.6), (3.6, 3.6), (-1.6, 3.6), (-1.6, -1.6), (1.6, -1.6), (1.6, 1.6), (.2, 1.6), (.2, 0)]; T.net([(x + a * q, y + b * q) for a, b in P], .030)
            else: T.hinh([(x + a * .030, y + b * .030) for a, b in ((2, -7), (-4.5, .8), (-.6, .8), (-2.4, 7), (4.5, -1.6), (.8, -1.6))], .016, 230); T.net(vong((x, y), .22, .5, 1.9), .012); T.net(vong((x, y), .22, .5 + PI, 1.9 + PI), .012)
def mai(T):  # Cao Lỗ: mai rùa sáu cạnh
    h = .5 / 1.5
    for x, y in ((0, 0), (.5, 0), (.25, .5), (.75, .5)):
        for k, f, w in ((.97, 50, .020), (.62, 130, .013)): T.hinh(np.array([(x + .288 * k * np.cos(a), y + h * k * np.sin(a)) for a in np.arange(6) * PI / 3 + PI / 6]), w, f)
        for a in np.arange(6) * PI / 3: T.hinh(la((x, y), a, .105, .024), .010, 230)
def sen(T):  # Hồ Ly Tinh: sen dây
    for cx, cy, q in ((.25, .33, 1), (.75, .83, -1)):
        for a, l, w, f in ((-.15, .22, .045, 80), (PI + .15, .22, .045, 80), (-.55, .23, .05, 120), (PI + .55, .23, .05, 120), (-1.02, .24, .052, 160), (PI + 1.02, .24, .052, 160), (-PI / 2, .25, .058, 210)): T.hinh(la((cx, cy), a, l, w), .013, f)
        T.hinh(vong((cx, cy + .015), .05, 0, PI, 14), .013, 255); T.net(cong((cx, cy + .06), (cx + q * .05, cy + .17), (cx + q * .20, cy + .20), (cx + q * .30, cy + .10)), .018); T.net(xoan((cx + q * .245, cy + .065), .075, PI * (.5 if q > 0 else .5), -q, 1.2), .016); T.hinh(la((cx + q * .06, cy + .19), PI / 2 + q * .9, .15, .036), .012, 180); T.hinh(la((cx + q * .16, cy + .20), PI / 2 - q * .5, .14, .034), .012, 180)
KIEU = dict(thuy=song, son=nui, giong=tre, hoa=cuc, ho=may, loi=sam, cao=mai, ly=sen)
def ve(h): T = To(); KIEU[h](T); return T.xong()
if __name__ == '__main__':
    o = Image.new('RGB', (1600, 800))
    for k, h in enumerate(KIEU): n, m = ve(h); c = np.array([.94, .95, .96]) * (1 - .55 * m[..., None]) + np.array([.30, .48, .86]) * .55 * m[..., None]; c = c * (1 - n[..., None]) + np.array([.05, .13, .46]) * n[..., None]; c = np.tile(c, (2, 2, 1)); o.paste(Image.fromarray((c * 255).astype(np.uint8)).resize((396, 396), Image.BICUBIC), (k % 4 * 400, k // 4 * 400))
    o.save(sys.argv[1])
