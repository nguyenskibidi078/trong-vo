"""Trang phục Rùa Vàng của Cao Lỗ: mai rùa vàng lớn che kín lưng, khe mai rực ngọc, mũ đầu rùa có quầng vảy mai toả như mặt trời, áo lụa ngà dệt lục giác, râu tóc bạc; nỏ đúc thành một con rùa vàng há miệng nhả tên.
Chạy: python bake.py cao-quy <thư mục ra>"""
from cu import *
from common import octa, flatmesh
from paint import C, ss, mix, vn, fbm, cells, level
x, y, z = 0, 1, 2
VANG = lambda k: mix(mix(C(.26, .095, .014), C(.78, .44, .085), ss(0., .5, k)), C(1., .82, .44), ss(.5, 1., k))
NGOC = lambda k: mix(mix(C(.004, .050, .046), C(.020, .270, .220), ss(0., .5, k)), C(.50, 1., .80), ss(.5, 1., k))
NGA = lambda k: mix(C(.50, .43, .32), C(.93, .88, .76), k)
RUC = C(.045, .66, .46)  # ngọc rực trong khe
SEC4 = [(-1, 0), (0, 1), (1, 0), (0, -1)]
def hexa(u, v, s):  # lưới lục giác cạnh s: khoảng tới mép (0 ở mép, ~0,87 ở tâm), số ngẫu nhiên của ô, toạ độ trong ô
    u, v = u / s, v / s; r = np.array([1.7320508, 3.0]) * .5
    a = np.stack([(u + r[0]) % (2 * r[0]) - r[0], (v + r[1]) % (2 * r[1]) - r[1]], 1); b = np.stack([u % (2 * r[0]) - r[0], v % (2 * r[1]) - r[1]], 1); q = np.where(((a ** 2).sum(1) < (b ** 2).sum(1))[:, None], a, b); i = np.round(np.stack([u, v], 1) - q, 2); d = .8660254 - np.maximum(np.abs(q[:, 0]), np.abs(q[:, 0]) * .5 + np.abs(q[:, 1]) * .8660254); t = np.sin(i[:, 0] * 127.1 + i[:, 1] * 311.7) * 43758.5; return d, t - np.floor(t), q
def vay(d, i, q, p, big, fine, one, z, khe=.10, sang=1.):  # một vảy mai: vòng lớn lên lồng nhau, mép vát, khe ngọc
    r_ = np.clip(d / .866, 0, 1); vg = np.abs(((r_ * 6.5) % 1) - .5) * 2; k = np.clip(.34 + .46 * r_ + .22 * (i - .5) + .14 * (big - .5) + .10 * (fine - .5), 0, 1); c = VANG(k); c = mix(c, VANG(.16), ss(.30, .05, vg) * .55 * (r_ < .85)); tia = vn(np.stack([np.arctan2(q[:, 0], q[:, 1]) * 9, r_ * 2 + i * 30, z], 1)); c = c * (.84 + .32 * tia)[:, None]; kh = ss(khe, khe * .45, d); c = mix(c, RUC, kh); return c, kh, ss(khe, khe * 2.6, d) * .0042 + .0014 * ss(.3, .7, vg) + .0030 * r_

def to(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
    me = z
    if mat in ('mai', 'maivai', 'mainho'):
        if mat == 'mai': u, v, s = p[:, 0], p[:, 1] - 1.27, .088
        elif mat == 'maivai': u, v, s = uv[:, 0], uv[:, 1], .050
        else: u, v, s = np.arctan2(p[:, 0], p[:, 2]) * .17, p[:, 1], .030
        d, i, q = hexa(u, v, s); c, kh, hh = vay(d, i, q, p, big, fine, one, z); h += hh * (s / .088) ** .6; em = .40 * kh; ro = .26 + .12 * fine + .2 * kh; me = .72 * (1 - kh); c = c * (1 - .40 * grime * (1 - kh))[:, None]; c = mix(c, C(1., .93, .66), wear * (1 - kh) * .7)
    elif mat == 'tam':  # phiến mai rời: uv từ tâm, 1 là mép
        r_ = 1 - np.clip(np.abs(uv[:, 1]), 0, 1); vg = np.abs(((r_ * 5) % 1) - .5) * 2; c = VANG(.40 + .45 * r_ + .2 * (big - .5)); c = mix(c, VANG(.16), ss(.30, .05, vg) * .55); me_ = ss(.16, .05, r_); c = mix(c, RUC, me_); em = .36 * me_ + .05 * ss(.7, 1., r_); ro = .22 + .1 * fine; me = .85 * (1 - me_); h += .0020 * ss(.3, .7, vg); c = mix(c, C(1., .93, .66), wear * .5)
    elif mat == 'vangbong': c = mix(VANG(.66 + .30 * big), C(.22, .08, .012), grime * .8); c = mix(c, C(1., .93, .66), wear * .8); ro = .20 + .12 * fine; me = .95 * one
    elif mat == 'darua':  # da đầu rùa: vảy nhỏ không đều, viền ngọc rất mảnh
        s = .020 if name[:3] != 'mru' else .017; d, _, i, _ = cells(p, s, 3); k = np.clip(.42 + .30 * i + .30 * ss(.55, .0, d) + .1 * fine, 0, 1); c = VANG(k); kh = ss(.50, .66, d); c = mix(c, NGOC(.34), kh * .85); ro = .30 + .14 * fine; me = .72 * (1 - kh); h += .0022 * ss(.7, .1, d); c = mix(c, C(1., .93, .66), wear * .5); em = .05 * kh
    elif mat == 'ngocsang': c = mix(RUC, C(.45, 1., .78), ss(.3, .75, fbm(p * 60, 3))); em = .46 * one; ro = .06 * one
    elif mat in ('lua', 'vat'):  # lụa ngà dệt lục giác vàng; vạt có gấu ngọc và dải sóng vàng
        u = np.arctan2(p[:, 0], p[:, 2]) * (.20 if mat == 'vat' else .17); v = p[:, 1]; d, i, q = hexa(u, v, .020); net = ss(.13, .05, d); nh = ss(.50, .62, d) * (i > .55); w = vn(np.stack([u * 46, v * 6, z + 3], 1)); c = NGA(.30 + .55 * w); l = np.maximum(net * .75, nh); me_ = z
        if mat == 'vat':
            lo = ss(.055, .045, near * 0 + np.minimum(1, 0 * v + 1) * 0 + _day(p)); me_ = lo; so = np.abs(((u / .030) % 1) - .5) * 2; vong = ss(.16, .07, np.abs(np.hypot(so * .5, (_day(p) - .018) / .034) - .42)); c = mix(c, NGOC(.34 + .2 * w), lo); l = np.where(lo > .5, np.maximum(vong, ss(.006, .003, np.abs(_day(p) - .047))), l)
        c = mix(c, VANG(.88), l * .9); me = .8 * l; ro = .58 - .32 * l + .1 * w; h += .0026 * w + .0008 * l; c = c * (1 - .30 * grime)[:, None]; em = .04 * l
    elif mat == 'dai': w = vn(np.stack([uv[:, 0] * 30, uv[:, 1] * 60, z], 1)); c = NGOC(.20 + .36 * w); ro = .5 * one; h += .002 * w
    elif mat == 'toc':  # râu tóc bạc, ngọn ngả vàng
        g = vn(np.stack([p[:, 0] * 170, p[:, 1] * 11, p[:, 2] * 170], 1)); c = mix(C(.42, .42, .44), C(.96, .95, .92), .25 + .75 * g); t = ss(1.66, 1.50, p[:, 1]) if name[:3] == 'rau' else z; c = mix(c, C(1., .86, .56), t * .6); ro = .46 * one; h += .0018 * g; em = .05 * t
    elif mat == 'canhno':  # cánh nỏ: sống mai xếp đốt, khe ngọc
        t = np.abs(p[:, 2]) / .052; f = t - np.floor(t); c = VANG(.38 + .42 * np.sin(np.pi * f) + .2 * (fine - .5)); kh = ss(.11, .04, np.minimum(f, 1 - f)); c = mix(c, RUC, kh); em = .36 * kh; ro = .24 * one; me = .85 * (1 - kh); h += .0036 * np.sin(np.pi * f); c = mix(c, C(1., .93, .66), wear * .6)
    elif mat == 'bang':  # báng nỏ: sơn ngọc sẫm cẩn vàng lục giác
        d, i, q = hexa(np.arctan2(p[:, 2], p[:, 0] - 1.42) * .045, p[:, 1], .018); l = ss(.15, .06, d) * (i > .25); c = mix(NGOC(.10 + .22 * big), VANG(.9), l); me = .9 * l; ro = .20 + .1 * fine; h += .0008 * l; c = mix(c, NGOC(.6), wear * .4)
    elif mat == 'day': c = C(.40, 1., .78) * one[:, None]; em = .40 * one; ro = .3 * one
    else: return None
    return c, ro, me, em, h
VATDAY = []  # (góc giữa, đáy) của từng vạt để biết cách gấu bao xa
def _day(p):  # khoảng cách tới gấu vạt gần nhất, đo theo chiều dọc
    a = np.arctan2(p[:, 0], p[:, 2]); D = np.array([(0, .35), (.70, .51), (-.70, .51), (1.72, .53), (-1.72, .53), (2.60, .47), (-2.60, .47), (np.pi, .27), (-np.pi, .27)]); k = np.abs((a[:, None] - D[None, :, 0] + np.pi) % (2 * np.pi) - np.pi).argmin(1); return p[:, 1] - D[k, 1]

def phien(c, n, up, w, l, dy=.010):  # phiến mai lục giác dài: tâm c, pháp tuyến n, dọc up, nửa rộng w, nửa dài l, gồ giữa
    n = unit(A(*n)); u = unit(A(*up) - n * (A(*up) @ n)); s = np.cross(u, n); c = A(*c); P = [(0, 1), (1, .50), (1, -.50), (0, -1), (-1, -.50), (-1, .50)]; V = [c + n * dy]; uv = [(0, 0)]
    for k in (.55, 1.): V += [c + s * a * w * k + u * b * l * k + n * dy * (1 - k) * 1.2 for a, b in P]; uv += [(i * .2, k) for i in range(6)]
    F = [(0, 1 + i, 1 + (i + 1) % 6) for i in range(6)] + [(1 + i, 7 + i, 7 + (i + 1) % 6, 1 + (i + 1) % 6) for i in range(6)]; return M(np.array(V), F, np.array(uv)).sure().rim(.008)
def dau(P, R, up, n=9, dep=.86):  # đầu rùa: cổ, sọ, mỏ kéo dọc đường P; R cỡ
    sec = [(np.cos(a), np.sin(a) * (1. if np.sin(a) > 0 else .80)) for a in np.linspace(0, 2 * np.pi, 11)[:-1]]; f = lambda t: np.interp(t, [0, .18, .38, .52, .68, .82, .92, 1.], [.80, .78, .70, .92, 1.06, .86, .52, .10]); return sweep(spline([A(*q) for q in P], n), sec, size=lambda t: (R * f(t), R * f(t) * dep), up=up)

def make():
    s = Cu('cao'); add, cu, rest = s.add, s.cu, s.rest
    # ---------- Đầu: râu tóc bạc, mũ đầu rùa, quầng phiến mai ----------
    s.mat(48); cu('eye', 83, 'eye', 1.5, crease=180); eye = s.lay(83)[0].V.mean(0); eye = A(abs(eye[0]), eye[1], eye[2]); cu('rang', [69, 68], 'bone', .5); cu('scalp', 45, 'toc', .6, smart=False, crease=180)
    for k, i in enumerate((76, 54, 49, 88, 102, 92, 60)): cu(f'toc{k}', i, 'toc', .6, smart=False, crease=180)
    for k, i in enumerate((78, 64, 67, 81, 73, 77)): cu(f'rau{k}', i, 'toc', .7, smart=False, crease=180)
    cu('brow', 80, 'toc', 1.2, smart=False, crease=180); cu('band', 47, 'mainho', 1.2, (0, 0), .1); cu('bandT', 46, 'vangbong', .9, smart=False); cu('mu', [50, 51], 'mainho', 1.0, (0, 0), .1)
    s.used |= {63, 61, 66, 71, 75, 79, 91, 7, 6, 84, 96, 99, 87, 89, 0, 56, 1, 23, 16, 4, 29, 124, 121, 123, 108, 74, 5, 9}
    add('mrua', dau([(0, 1.960, -.060), (0, 1.995, .000), (0, 2.005, .070), (0, 1.985, .145), (0, 1.945, .195)], .058, (0, 1, 0), 9, .80), 'darua', 'head', dens=1.5)
    add('mruam', flatmesh(octa(.013, .010, .016, A(.046, 2.000, .112))), 'ngocsang', 'head', mirror=True, dens=1.6); add('mruag', sweep(spline([A(.016, 2.040, .010), A(.036, 2.046, .070), A(.046, 2.024, .125), A(.030, 1.990, .176)], 6), SEC4, size=lambda t: (.008, .005), up=(0, 1, 0)), 'vangbong', 'head', mirror=True, dens=1.0)
    add('ngoctran', flatmesh(octa(.020, .028, .014, A(0, 1.880, .160))), 'ngocsang', 'head', dens=1.6); add('ngoctranV', lathe([(.020, .006), (.030, 0), (.020, -.006)], 14).at(rot((1, 0, 0), 84), A(0, 1.880, .150)), 'vangbong', 'head', dens=.9)
    K0 = A(0, 1.900, -.095)
    for k, a in enumerate(np.radians((0, 25, -25, 50, -50, 75, -75, 101, -101))):  # chín phiến mai toả quanh đầu
        r0, l, w = [(.285, .150, .054), (.270, .135, .050), (.270, .135, .050), (.250, .118, .045), (.250, .118, .045), (.230, .100, .040), (.230, .100, .040), (.205, .080, .034), (.205, .080, .034)][k]; d = A(np.sin(a), np.cos(a), 0); add(f'quang{k}', phien(K0 + d * r0 + A(0, 0, -.018 * (k % 3)), (0, .10, 1), d, w, l, .016), 'tam', 'plumeA', dens=1.25, crease=30); add(f'quangT{k}', sweep([K0 + d * .07, K0 + d * (r0 - l * .8) + A(0, 0, -.014)], SEC4, size=lambda t: (.009, .007), up=(0, 0, 1)), 'vangbong', 'plumeA', dens=.7)
    # ---------- Thân ----------
    cu('ao', 13, 'lua', 1.1, (0, 0)); cu('giap', 11, 'mainho', 1.2, (0, 0)); cu('co', [31, 42], 'vangbong', .8, smart=False); cu('co2', 36, 'mainho', .8, (0, 0), .1); cu('nutnguc', 57, 'vangbong', 1.2); cu('nutnguc2', 52, 'mainho', 1.0); s.used |= {72, 59}; m0 = A(0, 1.390, .172); add('ngocnguc', flatmesh(octa(.034, .034, .018, m0)), 'ngocsang', 'chest', dens=1.4)
    cu('sash', 22, 'dai', .8); cu('dait', [20, 19, 25], 'vangbong', .7, smart=False); cu('dai2', 17, 'mainho', .8, (0, 0), .2); cu('khoa', 62, 'mainho', 1.1); add('ngockhoa', flatmesh(octa(.022, .026, .014, A(0, 1.030, .194))), 'ngocsang', 'hips', dens=1.3); cu('tui', 14, 'leather', .6); cu('tuit', 15, 'vangbong', .5)
    for n, p, t in (('plF', 44, 41), ('plA', 94, 90), ('plB', 109, 110), ('plC', 86, 85), ('plD', 37, 33)): cu(n, p, 'vat', .9, (0, 0), .2); cu(n + 'T', t, 'vangbong', .6, smart=False)
    for n, p, t in (('tzA', 101, 103), ('tzB', 111, 112)): cu(n, p, 'mainho', 1.0, (0, 0), .2); cu(n + 'T', t, 'vangbong', .6, smart=False)
    cu('quan', 70, 'trouser', .5, (.12, 0), .09)
    # ---------- Mai rùa che kín lưng: vòm lớn, vành răng, phiến mép toả ngọc ----------
    s.used |= {8, 12, 65, 40, 58, 82, 34, 21, 30, 18, 32, 53, 35, 26, 43, 28, 24, 27, 38, 39, 55}; B = A(0, 1.270, -.165); RX, RY, DZ = .365, .470, .225; egg = lambda a: 1 - .10 * np.cos(a)  # hẹp trên rộng dưới
    def vom(u, v): a = u * 2 * np.pi; r = np.sin(v * np.pi / 2); return B + np.stack([np.sin(a) * RX * r * egg(a), np.cos(a) * RY * r, -np.cos(v * np.pi / 2) * DZ], 1)
    m = grid(28, 9, lambda u, v: vom(u, 1 - v), loop=True); add('mai', m.weld(1e-5), 'mai', 'chest', dens=1.35, uv='smart', crease=180)
    day = grid(28, 3, lambda u, v: B + np.stack([np.sin(u * 2 * np.pi) * RX * egg(u * 2 * np.pi) * (1 - .96 * v), np.cos(u * 2 * np.pi) * RY * (1 - .96 * v), .012 * np.sin(v * np.pi)], 1), loop=True); add('maiday', day.weld(1e-5), 'leather', 'chest', dens=.5, uv='smart', crease=180)
    add('maivanh', sweep([B + A(np.sin(a) * RX * egg(a) * 1.01, np.cos(a) * RY * 1.01, 0) for a in np.linspace(0, 2 * np.pi, 41)[:-1]], SEC4, size=lambda t: (.016, .020), up=(0, 0, 1), closed=True), 'vangbong', 'chest', dens=.9)
    for k in range(17):  # phiến mép
        a = (k + .5) / 17 * 2 * np.pi; d = unit(A(np.sin(a) * RY, np.cos(a) * RX, 0)); q = B + A(np.sin(a) * RX * egg(a), np.cos(a) * RY, -.008) + d * .040; add(f'mep{k}', phien(q, (d[0] * -.25, d[1] * -.25, -1), d, .062, .066, .016), 'tam', 'chest', dens=1.1, crease=30); 
    # ---------- Vai, tay ----------
    c0 = A(.33, 1.50, 0); F_ = lambda V: c0 + (V - c0) * A(1.12, 1.12, 1.16)
    for n, i in (('pau', 114), ('pau1', 115), ('pau2', 117)): m, w = s.lay(i); add(n, M(F_(m.V), m.F, np.stack([np.arctan2(m.V[:, 2] - c0[2], m.V[:, 0] - .05) * .22, m.V[:, 1] * 1.3 - m.V[:, 0]], 1)).sure(), 'maivai', 'pauL', mirror=True, dens=1.0, uv='smart', crease=60); s.used.add(i)
    for k, i in enumerate((113, 116, 118)): m, w = s.lay(i); add(f'pauT{k}', M(F_(m.V), m.F, m.uv).sure(), 'vangbong', 'pauL', mirror=True, dens=.6, uv='smart'); s.used.add(i)
    s.used |= {126, 2, 3, 10, 120, 133}; add('pauG', flatmesh(octa(.030, .034, .030, A(.395, 1.655, 0))), 'ngocsang', 'pauL', mirror=True, dens=1.2)
    for k, (Z_, l, a) in enumerate(((.095, .11, .5), (0, .135, 0.), (-.095, .11, -.5))): d = unit(A(.78, .62, a)); add(f'vaip{k}', phien(A(.30, 1.53, 0) + d * .225 + A(0, 0, Z_ * .55), (-.25, .30, 1), d, .050, l, .016), 'tam', 'pauL', mirror=True, dens=1.0, crease=30)
    cu('tay', 122, 'skin', .9); cu('ban', 131, 'skin', .9, crease=180); cu('ao2', 119, 'lua', .8); cu('ao2T', 125, 'vangbong', .6, smart=False); cu('bracer', 127, 'mainho', 1.1, smart=False); cu('bracerT', [128, 129, 130, 132], 'vangbong', .6, smart=False)
    # ---------- Chân ----------
    cu('greave', 98, 'mainho', 1.05, (.13, -.01), .06); cu('greaveT', [93, 100, 105, 95], 'vangbong', .6, smart=False); cu('knee', 97, 'mainho', 1.1); cu('boot', [107, 104], 'leather', .6); cu('toe', 106, 'vangbong', .8)
    # ---------- Nỏ: mai trên báng, đầu rùa há miệng ở mũi ----------
    O = A(1.41, 0, 0); cu('bang', 158, 'bang', .9, smart=False); cu('mang', 176, 'leather', .5, smart=False); cu('nac', [174, 175], 'bang', .8, smart=False); cu('khoen', [170, 171, 172, 173, 166, 167, 168], 'vangbong', .7, smart=False); cu('canh', [162, 163], 'canhno', 1.2, smart=False, f=lambda V: A(1.40, .17, 0) + (V - A(1.40, .17, 0)) * A(1.5, 1.12, 1.10)); cu('khoencanh', 142, 'vangbong', .8, smart=False); cu('ranh', 141, 'vangbong', .6, smart=False); cu('day', [143, 144], 'day', .5, smart=False, f=lambda V: V * A(1, 1, 1.10)); cu('dauc', [160, 161], 'ngocsang', .9, smart=False, f=lambda V: V * A(1, 1, 1.10)); cu('lay', [135, 136, 137, 169], 'vangbong', .7)
    c1 = A(1.372, .64, 0); f1 = lambda V: c1 + (V - c1) * A(1.9, 1.30, 1.42); m, w = s.lay(134); add('maino', M(f1(m.V), m.F, np.stack([m.V[:, 2] * 1.4, m.V[:, 1] * 1.3], 1)).sure(), 'maivai', 'hold', dens=1.3, uv='smart', crease=60); m, w = s.lay(155); add('mainoT', M(f1(m.V), m.F, m.uv).sure(), 'vangbong', 'hold', dens=.8, uv='smart'); s.used |= {134, 155, 156, 157, 159, 139, 140, 138, 164, 165, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154}
    add('drua', dau([(1.420, .060, 0), (1.412, -.040, 0), (1.390, -.130, 0), (1.372, -.225, 0), (1.392, -.315, 0)], .078, (-1, 0, 0), 10, .84), 'darua', 'hold', dens=1.5)
    add('druah', sweep(spline([A(1.450, -.090, 0), A(1.462, -.170, 0), A(1.455, -.260, 0)], 5), [(np.cos(a), np.sin(a) * .5) for a in np.linspace(0, 2 * np.pi, 9)[:-1]], size=lambda t: (.046 * (1 - .55 * t), .040 * (1 - .55 * t)), up=(-1, 0, 0)), 'darua', 'hold', dens=1.2); add('druan', flatmesh(octa(.016, .050, .026, A(1.425, -.250, 0))), 'ngocsang', 'hold', dens=1.3)
    for e in (-1, 1): add(f'druam{e}', flatmesh(octa(.014, .018, .013, A(1.345, -.205, e * .060))), 'ngocsang', 'hold', dens=1.5); add(f'druag{e}', sweep(spline([A(1.345, -.100, e * .030), A(1.315, -.170, e * .052), A(1.322, -.240, e * .060), A(1.360, -.290, e * .038)], 6), SEC4, size=lambda t: (.010, .006), up=(-1, 0, 0)), 'vangbong', 'hold', dens=.9)
    for e in (-1, 1):
        for k, (Z_, Y, l) in enumerate(((.20, -.010, .070), (.36, .015, .080), (.52, .075, .075), (.66, .165, .062))): add(f'vn{e}{k}', phien(A(1.40, Y - l * .75, e * Z_ * 1.08), (-1, 0, 0), (0, -1, e * .45), .034, l, .012), 'tam', 'hold', dens=1.0, crease=30)
    left = s.con(); print('chưa dùng:', left)
    return s.ve(eye, dict(aomin=.36, iris=((.02, .45, .36), (.70, 1., .88)), eyeglow=.9, skin=((.48, .27, .17), (.66, .41, .29)), trouser=((.006, .050, .046), (.020, .140, .120)), leather=((.040, .024, .012), (.17, .10, .045)), marks=None), to=to)
