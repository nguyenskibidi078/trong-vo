"""Rồng của bộ Long Vương: đầu rồng thời Lý dùng chung cho rồng vàng quấn vai, siêu đao và con rồng nước của chiêu.
Rồng nước nặn thẳng đuột dọc trục z, mõm ở gốc toạ độ, đuôi ở phía -z; vào game mới uốn theo đường bay (src/view/rong.js).
Chạy: python bake.py rong <thư mục ra>  rồi đổi tên sang assets/fx/"""
import numpy as np
from kit import *
import kit
x, y, z = 0, 1, 2

def dau_rong(m=1):
    """Đầu rồng thời Lý, mõm hướng +z, gáy ở gốc toạ độ, dài chừng 1. Trả về {chất: khối}. m: nhân số cạnh và số đoạn, 1 cho hình gắn trên giáp, 2 cho rồng nước"""
    G = {}
    def add(k, m): G[k] = m if k not in G else G[k] + m
    S = lambda a, sx=1: np.array(a, float) * A(sx, 1, 1)
    # sọ và hàm trên: tiết diện vòm, gờ mày nhô, mõm hếch
    Z = [-.20, -.02, .14, .28, .42, .58, .74, .88, .97]; W_ = [.17, .215, .235, .225, .175, .150, .150, .140, .085]; T_ = [.17, .215, .245, .235, .165, .135, .140, .165, .120]; B_ = [-.20, -.19, -.13, -.07, -.045, -.030, -.010, .020, .050]; Y0 = [0, .01, .02, .02, .02, .02, .03, .045, .055]
    def so(u, v):
        a = u * 2 * np.pi; i = v * (len(Z) - 1); q = np.arange(len(Z)); g = lambda P: np.interp(i, q, P); s, c = np.sin(a), np.cos(a); w = g(W_); up = np.where(c > 0, g(T_), -g(B_)); k = .82
        return np.stack([np.sign(s) * np.abs(s) ** k * w, g(Y0) + np.sign(c) * np.abs(c) ** k * up, g(Z)], 1)
    add('vay', grid(12 * m, 10 * m, so, loop=True, scale=(1.2, 1.2)).weld(1e-6)); add('vay', grid(7 * m, 1, lambda u, v: (lambda a: np.stack([np.sin(a) * .085 * (1 - v), .055 + np.cos(a) * .10 * (1 - v), .97 + .045 * v], 1))(u * 2 * np.pi), loop=True).weld(1e-6))
    # hàm dưới há rộng
    J = spline([A(0, -.13, -.02), A(0, -.25, .16), A(0, -.335, .38), A(0, -.375, .60), A(0, -.345, .76)], 7)
    add('vay', sweep(J, [(-1, .2), (-.55, 1), (.55, 1), (1, .2), (.7, -.8), (-.7, -.8)], size=lambda t: (.155 * (1 - .55 * t ** 2), .052 * (1 - .5 * t)), up=(0, 1, 0)))
    for s in (1, -1):
        add('ngoc', ball((.046, .046, .040), 7 * m, 5 * m, S((.168, .150, .345), s)))  # mắt
        add('vang', lock([S((.075, .200, .47), s), S((.165, .235, .38), s), S((.215, .250, .24), s), S((.235, .290, .06), s)], .050, .030, 5 * m, up=(s * .3, 1, 0), sides=4 * m, tip=.15))  # gờ mày
        add('vang', lock([S((.045, .165, .99), s), S((.095, .215, .93), s), S((.120, .190, .83), s), S((.100, .150, .76), s)], .034, .026, 5 * m, up=(0, 1, .3), sides=4 * m, tip=.3))  # cánh mũi
        add('nanh', sweep(spline([S((.095, .010, .86), s), S((.100, -.090, .885), s), S((.085, -.185, .860), s)], 4 * m), ngon(4 + m, .026), size=lambda t: (1.05 - t, 1.05 - t), up=(0, 0, 1)))
        add('nanh', sweep(spline([S((.085, -.325, .72), s), S((.105, -.225, .745), s), S((.100, -.140, .725), s)], 4 * m), ngon(4 + m, .024), size=lambda t: (1.05 - t, 1.05 - t), up=(0, 0, 1)))
        for i in range(2): add('nanh', sweep([S((.128 - .006 * i, -.025, .70 - .16 * i), s), S((.128 - .006 * i, -.095 + .012 * i, .70 - .16 * i), s)], ngon(3, .018), size=lambda t: (1.05 - t, 1.05 - t), up=(0, 0, 1)))
        # sừng san hô nhỏ: thân vút ra sau, hai nhánh
        H_ = spline([S((.095, .22, .10), s), S((.16, .40, -.06), s), S((.235, .54, -.30), s), S((.275, .74, -.50), s)], 7); add('sanho', sweep(H_, ngon(4 + m, .040), size=lambda t: (1.08 - .9 * t,) * 2, up=(0, 0, 1)))
        for i, d, l in ((3, (.35, .9, .15), .24), (5, (.6, .5, -.5), .18)): q = unit(S(d, s)); add('sanho', sweep(spline([H_[i], H_[i] + q * l * .5 + A(0, .02, 0), H_[i] + q * l + A(0, .06, 0)], 3 * m), ngon(4 + m, .028), size=lambda t: (1.05 - .9 * t,) * 2, up=(0, 0, 1)))
        # bờm lửa ba lọn mỗi bên, râu má
        for i, (a, h, l) in enumerate(((.20, .16, .62), (.24, .00, .70), (.21, -.15, .58))): add('bom', lock([S((a * .75, h, .10), s), S((a * 1.5, h + .05, -.14), s), S((a * 1.75, h - .02, -.36), s), S((a * 1.35, h + .10, -.10 - l), s)], .075, .024, 6 * m, up=(s, .2, 0), sides=4 * m, tip=.06))
        add('bom', lock([S((.13, -.20, .12), s), S((.20, -.34, .02), s), S((.21, -.44, -.16), s), S((.15, -.44, -.34), s)], .055, .020, 5 * m, up=(s, 0, 0), sides=4 * m, tip=.06))
        add('vang', sweep(spline([S((.120, .09, .93), s), S((.26, .17, 1.02), s), S((.36, .05, .88), s), S((.44, .12, .66), s), S((.52, .04, .46), s)], 9 * m), ngon(4 + m, .0155), size=lambda t: (1.05 - .85 * t,) * 2, up=(0, 1, 0)))  # râu dài
    # mào lửa chữ S trên mõm, đặc trưng rồng Lý; bờm sống lưng
    add('vang', lock([A(0, .17, .93), A(0, .33, .99), A(0, .40, .84), A(0, .33, .70), A(0, .43, .55), A(0, .56, .50)], .060, .030, 9 * m, up=(1, 0, 0), sides=4 * m, tip=.08))
    for i in range(3): add('bom', lock([A(0, .20 - .02 * i, .14 - .15 * i), A(0, .38 - .03 * i, .02 - .16 * i), A(0, .44 - .05 * i, -.20 - .17 * i), A(0, .40 - .08 * i, -.44 - .16 * i)], .060, .030, 5 * m, up=(1, 0, 0), sides=4 * m, tip=.06))
    add('bom', lock([A(0, -.40, .70), A(0, -.52, .66), A(0, -.60, .50), A(0, -.58, .34)], .050, .024, 5 * m, up=(1, 0, 0), sides=4 * m, tip=.06))
    return G
CHAT = dict(vay='longvang', vang='gold', ngoc='longngoc', nanh='nanh', sanho='sanho', bom='bom')

DAU, THAN = .95, 3.05  # khúc đầu giữ nguyên cỡ, khúc thân co giãn theo độ dài đường bay. Trùng với hai số trong rong.js
def make():
    kit.REF[:] = [(A(0, 0, .1), A(0, 0, -4.1))]; out = []
    def add(n, m, mat, dens=1.0, **k): out.append(dict(n=n, m=orient(m), mat=mat, w=('mix', {'than': 1}), mirror=False, dens=dens, **{'crease': 100, **k}))
    K = .56
    for k, m in dau_rong(2).items(): add('dau' + k, m.at(np.eye(3) * K, (0, 0, -.97 * K)), dict(CHAT, vay='longvay')[k], 1.35, crease=70)
    L = DAU + THAN; r = lambda d: np.interp(d, [.40, .62, 1.2, 1.9, 2.8, 3.5, L], [.100, .118, .138, .142, .110, .060, .010])
    n = 64; D = np.linspace(.42, L, n + 1); ng = 14
    def than(u, v): a = u * 2 * np.pi; d = .42 + (L - .42) * v; R = r(d); return np.stack([np.sin(a) * R * .94, np.cos(a) * R * 1.06 - .012, -d], 1)
    m = grid(ng, n, than, loop=True, scale=(.72, L - .42)); add('than', m, 'longvay', 1.0, crease=180, uv='pat')
    def bung(u, v): a = np.pi + (u - .5) * 1.75; d = .44 + (L - .60) * v; R = r(d) * 1.05 + .0035; return np.stack([np.sin(a) * R * .94, np.cos(a) * R * 1.06 - .012, -d], 1)
    add('bung', grid(5, n, bung, scale=(.20, L - .6)), 'bung', .8, crease=180, uv='pat')  # bụng đốt vàng
    for i in range(28):  # kỳ lưng: lá nước ngả về sau, to nhất ở giữa thân
        d = .70 + i * .114; R = r(d); h = R * 1.25 + .045; b = A(0, R * 1.04 - .02, -d); add(f'ky{i}', lock([b + A(0, 0, .045), b + A(0, h * .55, .015), b + A(0, h * .98, -.080), b + A(0, h * 1.02, -.200)], .058, .013, 5, up=(1, 0, 0), sides=4, tip=.05), 'bom', .7)
    for d, s0 in ((1.15, .34), (2.35, .28)):  # bốn chân xoãn, vuốt quặp
        for s in (1, -1):
            o = A(s * r(d) * .75, -.045, -d); P = [o, o + A(s * .15, -.035, .03) * (s0 / .3), o + A(s * .20, -.135, .12) * (s0 / .3), o + A(s * .16, -.170, .22) * (s0 / .3)]; add(f'chan{d}{s}', sweep(spline(P, 7), ngon(7, .040), size=lambda t: (1.25 - .75 * t,) * 2, up=(0, 1, 0)), 'longvay', .9); f = P[-1]
            for c in (-1, 0, 1, 2): q = f + A(.026 * c, .004, .0) ; add(f'mong{d}{s}{c}', sweep(spline([f, q + A(.01 * c, .012, .040), q + A(.016 * c, -.020, .075)], 4), ngon(5, .0125), size=lambda t: (1.1 - .98 * t,) * 2, up=(0, 1, 0)), 'nanh', .5)
            add(f'long{d}{s}', lock([P[1], P[1] + A(s * .05, .04, -.08), P[1] + A(s * .07, .03, -.17), P[1] + A(s * .05, .09, -.27)], .030, .010, 5, up=(0, 1, 0), sides=4, tip=.06), 'bom', .7)
    for s in (1, 0, -1):  # chùm lông đuôi
        for q in (0, 1): e = A(0, 0, -L + .10); add(f'duoi{s}{q}', lock([e, e + A(.05 * s, .07 - .10 * q, -.08), e + A(.10 * s, .10 - .17 * q, -.20), e + A(.07 * s, .17 - .25 * q, -.36)], .034, .012, 5, up=(1, .2, 0), sides=4, tip=.05), 'bom', .7)
    return dict(long=1, extra={}, pieces=out, names=['than', 'b', 'c', 'd'], rest={k: [A(0, 0, 0), A(0, 0, 1)] for k in ('than', 'b', 'c', 'd')}, eye=A(9, 9, 9), skin=M([(0, 0, 0)] * 8, [(0, 1, 2)], None, np.eye(4)[[0] * 8]), palm={}, pal=dict(gold=((.62, .30, .055), (1.0, .68, .24)), shadow=(.34, .36, .52)))
