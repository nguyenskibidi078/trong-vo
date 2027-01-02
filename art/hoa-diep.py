"""Trang phục Tranh Đông Hồ của Họa Sư: áo giấy điệp óng vỏ sò in hoa cúc và sóng nước, nón quai thao in một bông cúc lớn, đuôi lông gà trống xoè sau lưng, bút lớn chấm đủ ba màu.
Chạy: python bake.py hoa-diep <thư mục ra>"""
from cu import *
from paint import C, ss, mix, vn, fbm, cells, level
x, y, z = 0, 1, 2
SON, HOE, LA, THAN, GIAY = C(.62, .030, .014), C(.86, .46, .055), C(.030, .235, .120), C(.014, .012, .015), C(.80, .73, .58); BA = (SON, HOE, LA)
HN = A(0, 1.800, -.020)  # tâm nón
TI = rot((1, 0, 0), -13)
LW = {}  # lông: bề rộng, dài

def giay(p, fine, big):  # giấy điệp: vệt chổi lá thông chạy ngang, bột vỏ sò lấp lánh
    v = vn(np.stack([p[:, 0] * 5 + p[:, 2] * 5, p[:, 1] * 130, p[:, 2] * 3], 1)); w = vn(np.stack([p[:, 0] * 9 + p[:, 2] * 9, p[:, 1] * 420, p[:, 2] * 3], 1)); d, _, i, _ = cells(p, .0085, 5); sao = ss(.30, .14, d) * (i > .74); return mix(C(.66, .59, .45), C(.90, .84, .70), np.clip(.38 + .42 * v + .22 * w + .15 * (big - .5), 0, 1)), sao
def muc(c0, m, p, c):  # in một màu lên c: mực khắc gỗ không đều, lốm đốm chỗ hụt
    k = .80 + .30 * vn(p * 60) + .16 * (vn(p * 190) - .5); hut = ss(.86, .93, vn(p * 120)) * ss(.5, .75, vn(p * 18 + 3)); return mix(c, c0 * k[:, None], m * (1 - .75 * hut))
def cuc(X, Y, n=10):  # bông cúc bán kính 1: cánh, nét, nhụy
    r, a = np.hypot(X, Y), np.arctan2(Y, X); t = a / 2 / np.pi * n; i = np.round(t); u = np.abs(t - i) * 2; R = .62 + .36 * np.sqrt(np.clip(1 - u ** 2 * .95, 0, 1)); d = r - R; m = ss(.03, -.03, d); net = np.maximum(ss(.085, .035, np.abs(d + .03)), ss(.11, .05, (1 - u) * r * np.pi / n * 1.0) * (r > .34) * m); gan = ss(.05, .02, u * r * np.pi / n) * (r > .45) * (r < .78); nh = ss(.33, .29, r); nn = np.maximum(ss(.06, .03, np.abs(r - .31)), ss(.09, .05, np.hypot((X * 7) % 1 - .5, (Y * 7) % 1 - .5) / 2.2) * (r < .26)); return m, np.maximum(np.maximum(net * m, gan * .9), nn), nh, np.mod(i, 2)
def song(u, v, w):  # sóng nước: vòng cung lồng nhau so le; trả về vòng thứ mấy và nét
    best = np.full(len(u), 9.); ring = np.zeros(len(u))
    for k in range(-1, 3):  # hàng dưới đè hàng trên
        row = np.floor(v / (w * .5)) + k; cx = (np.round(u / w - .5 * (row % 2)) + .5 * (row % 2)) * w; cy = row * w * .5; d = np.hypot(u - cx, (v - cy)) / (w * .56); on = (d < 1) & (v >= cy - 1e-9); best = np.where(on & (ring * 0 + k <= 2), d, best) if k == -1 else np.where(on, d, best)
    return best

def to(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
    me = z; ro = .55 * one
    if mat in ('ao', 'tay', 'diep'):
        c, sao = giay(p, fine, big); net = z
        if mat == 'ao':  # gấu áo: sóng nước ba màu dưới một dải son, phía trên rải hoa cúc
            a = np.arctan2(p[:, 0], p[:, 2]); u = a / 2 / np.pi * 22; v = p[:, 1]; w = 1.; d = song(u, (v - .10) / .105 * 1.0, w); b = v < .375 + .0 * u; q = d * 3.3; k = np.floor(q); col = np.stack([SON, HOE, LA, C(.80, .73, .58)])[np.clip([0, 1, 2, 3], 0, 3)][np.clip(k, 0, 3).astype(int)]; bm = ss(.382, .378, v); c = muc(col, bm * 1., p, c); net = np.maximum(net, bm * np.maximum(ss(.13, .05, np.abs(q - np.round(q))) , 0))
            r1 = ss(.012, .009, np.abs(v - .395)); c = muc(SON, r1, p, c); net = np.maximum(net, np.maximum(ss(.0032, .0018, np.abs(v - .382)), ss(.0032, .0018, np.abs(v - .408))))
            X, Y = (a / 2 / np.pi * 9), (v - .44) / .190; j = np.floor(Y); X = X + .5 * (j % 2); i = np.floor(X); R = .36; fx, fy = ((X - i) - .5) / R * 1.0, ((Y - j) - .42) / (R * 1.05); m, n_, nh, od = cuc(fx, fy); s_ = (i * 3 + j * 5) % 3; on = (v > .42) & (v < .93); m, n_, nh = m * on, n_ * on, nh * on
            c0 = np.stack(BA)[s_.astype(int)]; c = muc(c0, m, p, c); c = muc(HOE * 1.0, nh * (s_ != 1), p, c); c = muc(SON, nh * (s_ == 1), p, c); net = np.maximum(net, n_)
        elif mat == 'tay':  # tay áo: cúc rải và viền sóng ở miệng túi
            u, v = uv[:, 0] / .17, uv[:, 1] / .17; j = np.floor(v); u = u + .5 * (j % 2); i = np.floor(u); m, n_, nh, od = cuc(((u - i) - .5) / .36, ((v - j) - .5) / .36); s_ = ((i * 2 + j * 7) % 3).astype(int); c = muc(np.stack(BA)[s_], m, p, c); c = muc(HOE, nh * (s_ != 1), p, c); c = muc(SON, nh * (s_ == 1), p, c); net = np.maximum(net, n_)
        c = mix(c, C(1., .97, .90), sao * .75 * (1 - net)); c = mix(c, THAN, np.clip(net, 0, 1)); ro = .52 - .34 * sao; me = .25 * sao; em = .05 * sao; c = c * (1 - .25 * grime)[:, None]; h += .0006 * net
    elif mat in ('son', 'hoe', 'cham', 'than'):
        c0 = {'son': SON, 'hoe': HOE, 'cham': LA, 'than': C(.022, .020, .026)}[mat]; c = muc(c0, one, p, c0 * .8 + .1 * GIAY); ro = .50 - .15 * fine; c = mix(c, GIAY, wear * .35)
    elif mat == 'long':  # lông gà: mảng màu phẳng, sống và tơ khắc nét than, mép than
        W, L, k = LW[name]; u, v = np.abs(uv[:, 0]), uv[:, 1]; t = np.clip(v / L, 0, 1); w = W * np.interp(t, LT, LV); e = u / np.maximum(w, 1e-4); c = muc(BA[k], one, p, BA[k]); c = mix(c, BA[(k + 1) % 3] * (.85 + .3 * vn(p * 60))[:, None], ss(.18, .14, t) * 1.); c = mix(c, GIAY, ss(.012, .007, np.abs(t - .165)))
        q = (v - u * 1.25) / .034; to_ = ss(.16, .07, np.abs(q - np.round(q)) * (1 + .0 * u)) * ss(.16, .30, e) * ss(.92, .74, e) * (t > .19) * (t < .93); net = np.maximum(np.maximum(ss(.0042, .0026, u * (1 + .8 * t)), ss(.80, .90, e)), to_ * .95); c = mix(c, THAN, np.clip(net, 0, 1)); ro = .40 * one; h += .0010 * (1 - net); em = .05 * (1 - net)
    elif mat == 'nonmat':  # mặt nón: một bông cúc lớn hai lớp cánh, quanh vành là nét răng cưa
        q = (p - HN) @ TI; X, Y = q[:, 0], q[:, 2]; r = np.hypot(X, Y); a = np.arctan2(Y, X); c, sao = giay(np.stack([X, r * .5, Y], 1), fine, big); m, n_, nh, od = cuc(X / .305, Y / .305, 16); c0 = np.where((od > .5)[:, None], SON[None], HOE[None]); c = muc(c0, m, p, c); net = n_ * (r > .10)
        g = a + np.pi / 9; m2, n2, nh2, od2 = cuc((X * np.cos(.2) - Y * np.sin(.2)) / .165, (X * np.sin(.2) + Y * np.cos(.2)) / .165, 9); c = muc(LA, m2, p, c); net = net * (1 - m2); net = np.maximum(net, n2); c = muc(SON, nh2, p, c)
        t = a / 2 / np.pi * 44; f = np.abs(t - np.round(t)) * 2; ra = ss(.0, .0022, .318 + .026 * f - r) * 1.; vn_ = ss(.345, .347, r); c = muc(SON, (1 - ra) * (r > .316), p, c); net = np.maximum(net, ss(.0030, .0016, np.abs(r - (.318 + .026 * f)))); net = np.maximum(net, ss(.0032, .0018, np.abs(r - .312)))
        thanh = q[:, 1] < .034; c = np.where((thanh & (r > .33))[:, None], muc(SON, one, p, SON), c); net = np.where(thanh & (r > .33), ss(.0028, .0016, np.abs(q[:, 1] - .020)) + ss(.0028, .0016, np.abs(q[:, 1] + .010)), net); c = mix(c, C(1., .97, .90), sao * .7 * (1 - net) * (r < .30)); c = mix(c, THAN, np.clip(net, 0, 1)); ro = .46 - .2 * sao; h += .0006 * net
    elif mat == 'go':
        g = vn(np.stack([p[:, 0] * 90, p[:, 1] * 9, p[:, 2] * 90], 1)); c = mix(C(.20, .075, .022), C(.55, .27, .09), np.clip(.2 + .6 * g + .2 * big, 0, 1)); ro = .42 * one; c = mix(c, C(.75, .46, .2), wear * .6)
    elif mat == 'can':  # cán bút sơn son, khoanh vàng khoanh lá
        v = p[:, 1]; c = muc(SON, one, p, SON); t = (v + .2) / .42; d = np.abs(t - np.round(t)) * .42; kh = ss(.034, .032, d); c = muc(HOE, kh, p, c); c = muc(LA, ss(.014, .012, d), p, c); net = np.maximum(ss(.0036, .002, np.abs(d - .034)), ss(.0036, .002, np.abs(d - .014))); c = mix(c, THAN, net); ro = .26 * one; me = .1 * one
    elif mat == 'ngoibut':  # ngọi bút lá thông: gốc nâu, bụng giấy, ngọn đẫm ba màu theo múi
        X, Z_ = p[:, 0] - 1.5, p[:, 2]; v = p[:, 1]; a = np.arctan2(X, Z_); s = vn(np.stack([a * 26, v * 5, one], 1)); s2 = vn(np.stack([a * 70, v * 7, one], 1)); k = np.floor(((a + 1.6 * (v + 1.2)) / 2 / np.pi * 6) % 3).astype(int); t = ss(-.50, -.64, v + .10 * (s - .5)); c = mix(mix(C(.16, .075, .030), C(.60, .38, .17), .3 + .7 * s), np.stack(BA)[k] * (.75 + .5 * s2)[:, None], t); f = ((a + 1.6 * (v + 1.2)) / 2 / np.pi * 6) % 1; c = mix(c, THAN, ss(.06, .03, np.minimum(f, 1 - f)) * t); ro = .45 - .25 * t; em = .16 * t; h += .003 * s
    else: return None
    return c, ro, me, em, h

LT, LV = [0, .05, .16, .35, .62, .84, .95, 1], [.20, .30, .55, .86, 1., .70, .34, .05]
def longga(P, W, up, n=7, gap=.20):  # một lông gà: sống P, rộng W; uv mét, u=0 ở sống
    C0 = spline([A(*q) for q in P], n); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C0, axis=0), axis=1))]; T = unit(np.gradient(C0, axis=0)); B = unit(np.cross(T, A(*up))); N = np.cross(B, T); t = L / L[-1]; w = W * np.interp(t, LT, LV); V, uv, F = [], [], []
    for s_ in (-1, 0, 1): V += list(C0 + B * (s_ * w)[:, None] + N * (abs(s_) * w * gap)[:, None]); uv += [(s_ * a, b) for a, b in zip(w, L)]
    m = len(C0)
    for k in (0, 1): F += [(k * m + i, k * m + i + 1, (k + 1) * m + i + 1, (k + 1) * m + i) for i in range(m - 1)]
    return M(np.array(V), F, np.array(uv)).sure().rim(.0035), L[-1]

def make():
    s = Cu('hoa'); add, cu = s.add, s.cu; O = A(1.5, 0, 0)
    def long_(n, P, W, up, k, w, mirror=False, seg=7, dens=1.0): m, L = longga(P, W, up, seg); LW[n] = (W, L, k); add(n, m, 'long', w, mirror=mirror, dens=dens, crease=180)
    # ---------- Người, tóc ----------
    s.mat(27); cu('scalp', 28, 'hair', .5, smart=False, crease=180)
    for i in (47, 37, 39, 45, 40, 34, 53, 54, 32, 33, 31, 58): cu(f'hair{i}', i, 'hair', .5, smart=False, crease=180)
    cu('tie', 36, 'son', .7); cu('ribB', 49, 'son', .6, smart=False); cu('strap', 50, 'than', .6, smart=False); cu('strapT', 46, 'son', .6, smart=False); cu('hand', 73, 'skin', .9, crease=180)
    cu('eye', 51, 'eye', 1.5, crease=180); eye = s.lay(51)[0].V.mean(0); cu('rang', [41, 42], 'skin', .3)
    s.used |= {3, 4, 5, 44, 11 + 0 * 1} - {11}
    # ---------- Nón quai thao ----------
    add('non', lathe([(.001, .062), (.10, .062), (.20, .058), (.305, .050), (.345, .040), (.356, .026), (.358, -.016), (.347, -.022), (.340, .016), (.16, .034), (.110, .026), (.108, -.060), (.100, -.060), (.098, .030), (.001, .030)], 44).at(TI, HN), 'nonmat', 'head', dens=1.5, crease=40, uv='smart')
    for e in (-1, 1):  # quai thao: dây bện và chùm thao son, rủ hai bên
        q = HN + TI @ A(e * .340, -.030, .060); add(f'quai{e}', sweep(spline([q, q + A(e * .006, -.060, .004), q + A(e * .002, -.130, .006)], 5), ngon(5, .0055)), 'hoe', 'head', dens=.6); add(f'nut{e}', ball((.015, .017, .015), 8, 6, q + A(e * .002, -.140, .006)), 'cham', 'head', dens=.8); add(f'thao{e}', lathe([(.004, 0), (.014, -.012), (.011, -.028), (.020, -.115), (.016, -.165)], 9).at(None, q + A(e * .002, -.150, .006)), 'son', 'head', dens=.8)
    # ---------- Áo ----------
    cu('robe', 0, 'ao', 1.15, smart=False); cu('under', 1, 'than', .4, smart=False); cu('robeE', 2, 'son', .5, smart=False); cu('front', 20, 'ao', 1.0, smart=False); cu('frontE', 22, 'son', .5, smart=False); cu('sealS', 48, 'hoe', .9, smart=False)
    cu('torso', 15, 'diep', .9, smart=False); cu('cloud', 11, 'diep', 1.0, smart=False); cu('cloud1', 8, 'son', 1.0, smart=False); cu('cloudT', [10, 6], 'than', .8, smart=False); cu('lapL', 26, 'cham', .9, smart=False); cu('lapR', 29, 'cham', .9, smart=False); cu('lapr', [25, 35], 'hoe', .7, smart=False); cu('collar', 30, 'son', .8, smart=False)
    cu('sash', 23, 'cham', .9, smart=False); cu('cord', [21, 18], 'hoe', .7, smart=False); cu('knot', [43, 55, 52], 'son', .7); cu('an', [16, 17, 19], 'hoe', .7)
    cu('sleeve', 64, 'tay', 1.0, smart=False); cu('sleeveE', 72, 'son', .6, smart=False); cu('bracer', [70, 71, 74], 'cham', .7, smart=False)
    cu('pants', 57, 'than', .5); cu('wrap', 59, 'hoe', .6); cu('boot', 62, 'than', .7); cu('sole', 61, 'son', .5); cu('wr2', 60, 'than', .5) if 60 < s.n else 0
    s.used |= {12, 7, 67, 13, 24, 63, 65, 68}
    # ---------- Đuôi gà: lông mã cong vút từ thắt lưng, toả hai bên rồi rủ ----------
    B0 = A(0, 1.03, -.205)
    def uon(P0, az, t0, t1, L, n=14, k=1.15): h = A(np.sin(np.radians(az)), 0, -np.cos(np.radians(az))); q = np.radians(t0 + (t1 - t0) * np.linspace(0, 1, n) ** k); return [P0 + v for v in np.r_[[A(0, 0, 0)], np.cumsum((h * np.cos(q)[:, None] + A(0, 1, 0) * np.sin(q)[:, None]) * L / (n - 1), axis=0)[:-1]]], A(0, .18, -1)
    for k, (az, t0, t1, L, W, c) in enumerate(((58, 86, -30, 1.00, .066, 1), (66, 76, -52, 1.14, .072, 0), (70, 64, -66, 1.16, .072, 2), (74, 48, -76, 1.04, .068, 1), (78, 28, -80, .88, .062, 0), (82, 6, -80, .70, .054, 2))): P, up = uon(B0 + A(.020 + .006 * k, -.012 * k, -.010 * (5 - k)), az, t0, t1, L); long_(f'duoi{k}', P, W, up, c, 'hips', True, 11)
    for k, (az, t0, t1, L, W, c) in enumerate(((50, 82, -20, .56, .046, 2), (62, 58, -50, .56, .046, 1), (74, 24, -70, .46, .042, 0))): P, up = uon(B0 + A(.012 + .010 * k, -.030, -.075 + .012 * k), az, t0, t1, L, 10); long_(f'nho{k}', P, W, up, c, 'hips', True, 8)
    add('gocduoi', ball((.060, .046, .040), 10, 6, B0 + A(0, 0, .010)), 'son', 'hips', dens=.8); m0 = B0 + A(0, .0, -.030); add('cucduoi', ball((.034, .034, .020), 10, 6, m0), 'hoe', 'hips', dens=.8)
    # ---------- Bút lớn: ngọi chổi lá thông chấm ba màu, tua lông gà ở cổ bút ----------
    cu('shaft', 87, 'can', .8, smart=False); cu('brush', 76, 'ngoibut', 1.2, smart=False)
    for i in (75, 77, 94, 89, 88, 93, 78): cu(f'br{i}', i, 'ngoibut', .7, smart=False)
    cu('ferr', 79, 'go', .9); cu('ferrR', 80, 'hoe', .7)
    for k, i in enumerate((82, 81, 85, 83, 84, 86)): cu(f'ring{i}', i, 'than', .6)
    cu('tua', [90, 91], 'son', .7); cu('tuaK', 92, 'cham', .8)
    for k in range(6): a = k / 6 * 2 * np.pi + .5; d = A(np.sin(a), 0, np.cos(a)); Q = O + A(0, -.255, 0); long_(f'colong{k}', [Q + d * .040, Q + d * .085 + A(0, .050, 0), Q + d * .150 + A(0, .050, 0), Q + d * .205 + A(0, -.010, 0)], .024, d * .2 + A(0, 1, 0), k % 3, 'hold', False, 4, .8)
    left = s.con(); print('chưa dùng:', left)
    return s.ve(A(abs(eye[0]), eye[1], eye[2]), dict(shadow=(.36, .34, .36), aomin=.42, skin=((.62, .43, .33), (.78, .58, .46)), hair=((.006, .007, .010), (.040, .042, .055)), hairtip=(.030, .032, .045), hairshine=(.10, .11, .14), brow=(.012, .012, .016), iris=((.20, .02, .012), (.75, .10, .05)), eyeglow=.35, leather=((.010, .011, .015), (.045, .047, .058)), wood=((.30, .012, .008), (.66, .050, .025)), tuft=((.30, .012, .008), (.78, .060, .028)), jade=((.12, .48, .04), (.72, 1., .30)), marks=None), to=to)
