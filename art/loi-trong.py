"""Trang phục Trống Sấm của Thiên Lôi: bảy chiếc trống đồng treo thành vành sau lưng, nối nhau bằng tia sét vàng; lưỡi tầm sét thành chiếc búa trống hai mặt; da trời đêm chạy vân sét vàng.
Chạy: python bake.py loi-trong <thư mục ra>"""
from cu import *
from paint import C, ss, mix, vn, fbm, cells, level
x, y, z = 0, 1, 2
TIM, SET = C(.44, .17, 1.), C(1., .84, .46)
DONG = lambda k: mix(mix(C(.050, .026, .014), C(.36, .175, .050), ss(0., .5, k)), C(.95, .68, .30), ss(.5, 1., k))  # đồng đỏ sẫm, đồng, đồng đánh bóng
ZIG = lambda P, n: resample([A(*p, 0) if len(p) == 2 else A(*p) for p in P], n=n)
SEC4 = [(-1, 0), (0, 1), (1, 0), (0, -1)]
def flatmesh(m):  # tách đỉnh theo mặt để mặt đẽo phẳng, sắc cạnh
    V, F, uv, W = [], [], [], []
    for f in m.F: F.append(tuple(range(len(V), len(V) + len(f)))); V += [m.V[i] for i in f]; uv += [m.uv[i] for i in f]; W += [] if m.W is None else [m.W[i] for i in f]
    return M(V, F, uv, np.array(W) if W else None).sure(m.ok)
def huong(a, b=(0, 1, 0)):  # khung quay trục y về hướng a
    y_ = unit(A(*a)); z_ = unit(A(*b) - y_ * (A(*b) @ y_)); return np.stack([np.cross(y_, z_), y_, z_], 1)
def mat(R, n=26): m = lathe([(.0001, .012), (R * .24, .014), (R * .34, .006), (R * .95, .005)], n); m.uv = m.V[:, [0, 2]] * .060 / R; return m  # mặt trống; uv bán kính luôn là 0,06
def tang(R, H, n=26, hai=False):  # tang trống. hai: loe cả hai đầu, hai mặt như nhau
    P = [(1.00, 0.), (1.05, -.03), (1.04, -.10), (.96, -.14), (1.01, -.24), (.98, -.38), (.80, -.50)]; P = P + [(a, -1 - b) for a, b in P[-2::-1]] if hai else P + [(.74, -.64), (.76, -.80), (.94, -1.0)]
    m = lathe([(R * a, H * b) for a, b in P], n); t = np.arctan2(m.V[:, 0], m.V[:, 2]); t = np.where((t < -np.pi + 1e-4) & (m.uv[:, 0] > m.uv[:, 0].max() * .5), t + 2 * np.pi, t); m.uv = np.stack([m.uv[:, 0], m.V[:, 1] / H * .2], 1); return m
vanh = lambda R, n=26: lathe([(R * .95, .004), (R * 1.0, .018), (R * 1.075, .010), (R * 1.075, -.012), (R * 1.01, -.020)], n)

def to(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
    me = z
    if mat == 'mattrong':  # mặt trống: sao mười bốn cánh rực sáng, các vành hoa văn nổi, rãnh tím
        q = uv / .060; r = np.hypot(q[:, 0], q[:, 1]); a = np.arctan2(q[:, 1], q[:, 0]) / 2 / np.pi; f = lambda n: np.abs(((a * n) % 1) - .5) * 2; sao = ss(-.02, .03, (.17 + .30 * f(14) ** 1.3) - r); k = .30 + .22 * big + .10 * fine; c = DONG(k); noi = z
        for R in (.50, .54, .70, .86, .96): noi = np.maximum(noi, ss(.016, .006, np.abs(r - R)))
        vong = ss(.030, .016, np.abs(np.hypot((((a * 22) % 1) - .5) * 2 * np.pi / 22 * .62, r - .62) - .045)); rang = ss(-.02, .02, (.72 + .12 * f(40)) - r) * (r > .715); gach = ss(.5, .2, f(64)) * (r > .875) * (r < .945); noi = np.maximum.reduce([noi, vong * (r < .69) * (r > .55), rang, gach * .8]); cong = ss(.02, .05, (.17 + .30 * f(14) ** 1.3 + .05) - r) * (1 - sao)
        c = mix(c * .55, DONG(.86 + .14 * big), noi); xanh = ss(.55, .78, vn(np.stack([q[:, 0] * 7, q[:, 1] * 7, z + 3], 1))) * (1 - noi); c = mix(c, C(.030, .20, .19), xanh * .55); c = mix(c, TIM, cong * .95); c = mix(c, SET, sao); em = .80 * sao * ss(.50, .05, r) + .30 * sao + .48 * cong; ro = .46 - .26 * noi + .1 * fine; me = (.55 + .45 * noi) * (1 - sao) * (1 - cong); h += .0026 * noi + .0030 * sao
    elif mat == 'tangtrong':  # tang trống: vành răng cưa, vành vòng tròn, rãnh sét tím giữa lưng
        u, v = uv[:, 0], -uv[:, 1] / .2; f = lambda w: np.abs(((u / w) % 1) - .5) * 2; k = .34 + .24 * big + .10 * fine; c = DONG(k); noi = z
        for V in (.13, .20, .30, .40, .58, .70, .84, .92): noi = np.maximum(noi, ss(.014, .005, np.abs(v - V)))
        rc = ss(-.05, .05, .20 + .09 * f(.020) - v) * (v > .205) + ss(-.05, .05, .84 + .07 * f(.020) - v) * (v > .845); vt = ss(.20, .10, np.abs(np.hypot((((u / .022) % 1) - .5) * 1.1, (v - .35) / .10) - .32)) * (v > .305) * (v < .395); noi = np.maximum.reduce([noi, rc, vt]); xanh = ss(.50, .80, vn(p * 22) * .8 + .35 * grime) * (1 - noi); ran = np.exp(-((v - .64 - .030 * (f(.05) - .5)) / .016) ** 2)
        c = mix(c * .60, DONG(.84 + .16 * big), noi); c = mix(c, C(.026, .19, .18), xanh * .6); c = mix(c, TIM, ran * .9); em = .46 * ran; ro = .42 - .2 * noi + .1 * fine; me = (.6 + .4 * noi) * (1 - ran); c = c * (1 - .4 * grime)[:, None]; c = mix(c, C(1., .85, .52), wear * .6); h += .0022 * noi
    elif mat == 'dongbong': c = mix(DONG(.66 + .30 * big), C(.20, .085, .020), grime * .8); c = mix(c, C(1., .90, .60), wear * .8); ro = .24 + .14 * fine; me = .94 * one
    elif mat == 'dong':  # giáp đồng trơn: dải hoa văn chạy ngang theo chiều cao
        v = p[:, 1] / .034; i = np.floor(v); r_ = v - i; a = (p[:, 0] + p[:, 2]) / .016; rc = ss(-.08, .08, .15 + .7 * np.abs((a % 1) - .5) * 2 - r_) * (i % 2 == 0); gan = ss(.10, .03, np.minimum(r_, 1 - r_)); m = np.maximum(rc * .9, gan); c = mix(DONG(.26 + .26 * big), DONG(.80 + .2 * big), m); c = mix(c, C(.026, .18, .17), ss(.6, .85, vn(p * 20) * .8 + .3 * grime) * (1 - m) * .6); ro = .44 - .2 * m + .1 * fine; me = .6 + .35 * m; c = c * (1 - .45 * grime)[:, None]; c = mix(c, C(1., .86, .54), wear * .7); h += .0018 * m
    elif mat == 'tiaset': k = ss(.35, .8, edge) ; c = mix(C(1., .95, .80), SET, k); c = mix(c, C(1., .62, .20), ss(.75, 1., edge) * .6); em = (.50 - .16 * k); ro = .2 * one
    elif mat == 'da': c = mix(TIM, C(.95, .86, 1.), ss(.3, .75, fbm(p * 60, 3))); em = .62 * one; ro = .08 * one
    elif mat == 'vaysam':  # vạt váy: gấm đêm tím, dải sét vàng gãy khúc, gấu răng cưa vàng
        a = np.arctan2(p[:, 0], p[:, 2]); u = a * .22; v = p[:, 1]; w = vn(np.stack([u * 40, v * 7, z + 3], 1)); c = mix(C(.022, .008, .050), C(.110, .035, .200), .2 + .6 * w); tr = lambda s_: np.abs((s_ % 2) - 1) * 2 - 1; l = z
        for V, am in ((.66, .020), (.70, .020), (.86, .012)): l = np.maximum(l, ss(.0060, .0030, np.abs(v - V - am * tr(u / .022))))
        kv = ss(.0040, .0015, np.abs(np.abs(((u / .050) % 1) - .5) + np.abs(((v / .050) % 1) - .5) - .28) * .05) * ((v > .73) & (v < .84)); l = np.maximum(l, kv * .8); c = mix(c, DONG(.90), l); me = .8 * l; ro = .62 - .3 * l; em = .10 * l; h += .0010 * l + .0026 * w; c = c * (1 - .35 * grime)[:, None]
    elif mat == 'dai': w = vn(np.stack([uv[:, 0] * 30, uv[:, 1] * 60, z], 1)); c = mix(C(.42, .020, .030), C(.80, .10, .060), w); ro = .6 * one; h += .002 * w  # khăn son thắt lưng
    elif mat == 'tocsam':  # tóc dựng: gốc đêm tím, ngọn cháy trắng vàng
        q = p - A(0, 1.86, -.03); v = np.linalg.norm(q, axis=1); g = vn(np.stack([p[:, 0] * 150, p[:, 1] * 12, p[:, 2] * 150], 1)); t = np.clip(ss(.06, .36, v) + .4 * (g - .5), 0, 1) if name[:4] == 'hair' else ss(1.72, 1.60, p[:, 1]) * .55 * one; c = mix(C(.014, .006, .030), C(.10, .035, .22), .3 + .6 * g); c = mix(c, TIM, ss(.30, .62, t)); c = mix(c, C(1., .90, .62), ss(.62, .98, t)); ro = .44 * one; em = .42 * ss(.40, 1., t); h += .0018 * g
    else: return None
    return c, ro, me, em, h

def make():
    s = Cu('loi'); add, cu, rest = s.add, s.cu, s.rest
    # ---------- Đầu ----------
    s.mat(22); cu('eye', 60, 'eye', 1.5, crease=180); eye = s.lay(60)[0].V.mean(0); eye = A(abs(eye[0]), eye[1], eye[2]); cu('brow', 57, 'dongbong', 1.0, smart=False); cu('rang', 58, 'bone', .8)
    cu('scalp', 19, 'tocsam', .6, smart=False, crease=180)
    for k, i in enumerate((35, 34, 30, 10, 9, 37, 11, 15, 17, 29, 50, 71, 42, 41, 53, 63, 61, 62, 49, 32, 52, 67, 51)): cu(f'hair{k}', i, 'tocsam', .55, smart=False)
    for k, i in enumerate((72, 66, 33, 12, 56, 40, 26)): cu(f'nape{k}', i, 'tocsam', .5, smart=False, crease=180)
    for k, i in enumerate((31, 46, 27, 68, 74, 54, 36, 59, 39, 55)): cu(f'rau{k}', i, 'tocsam', .6, smart=False, crease=180)
    cu('band', 23, 'dong', 1.2, (0, 0), .1); cu('bandT', [20, 24], 'dongbong', .9, smart=False); cu('gem', 48, 'da', 1.6); cu('khoen', [45, 44], 'dongbong', .8, smart=False)
    for n, i in (('sung', 78), ('sungb', 82)): c0 = A(.085, 1.82, 0); cu(n, i, 'tiaset' if n == 'sung' else 'dongbong', 1.1, smart=False, f=lambda V: c0 + (V - c0) * A(1.25, 1.22, 1.2))
    # ---------- Thân ----------
    cu('abs', 0, 'skin', 1.3, (0, 0)); cu('strap', [1, 7], 'leather', .9); cu('strapT', [2, 8], 'dongbong', .7, smart=False); s.used |= {16, 25, 43, 28, 47}
    nga = rot((1, 0, 0), 84); m0 = A(0, 1.352, .190)
    def trongmat(n, R, Rm, c, w, d=.030, k=22, g=True, mirror=False):  # một mặt trống gắn lên người: mặt, vành, tang mỏng, ngọc giữa
        add(n, mat(R, k).at(Rm, c), 'mattrong', w, mirror=mirror, dens=max(1.3, R * 15)); add(n + 'V', vanh(R, k).at(Rm, c), 'dongbong', w, mirror=mirror, dens=.8)
        if d: add(n + 'B', lathe([(R * 1.02, -.016), (R * .98, -d), (R * .5, -d - .004)], k).at(Rm, c), 'dong', w, mirror=mirror, dens=.6)
    trongmat('nguc', .112, nga, m0, 'chest')
    cu('sash', 6, 'dai', .8); cu('belt', 3, 'dong', .9, (0, 0), .2); cu('beltT', [4, 5], 'dongbong', .7, smart=False); trongmat('khoa', .082, rot((1, 0, 0), 88), A(0, 1.020, .214), 'hips', k=20)
    for n, p, t in (('plF', 21, 18), ('plA', 80, 77), ('plB', 90, 92), ('plC', 65, 64), ('plD', 14, 13)): cu(n, p, 'vaysam', .85, (0, 0), .2); cu(n + 'T', t, 'dongbong', .6, smart=False)
    for n, p, t in (('tzA', 87, 89), ('tzB', 93, 94), ('tzC', 76, 79)): cu(n, p, 'dong', 1.0, (0, 0), .2); cu(n + 'T', t, 'dongbong', .6, smart=False)
    cu('pants', 38, 'trouser', .5, (.12, 0), .09)
    # ---------- Tay, vai ----------
    cu('arm', 98, 'skin', .95); cu('hand', 107, 'skin', .9, crease=180); cu('armlet', 100, 'dong', .8, smart=False); cu('bracer', 104, 'dong', 1.1, smart=False); cu('bracerT', 105, 'dongbong', .75, smart=False); cu('bracerT2', 108, 'dongbong', .75, smart=False); cu('bracerG', 109, 'da', 1.1); cu('elbow', 106, 'tiaset', .9, smart=False)
    s.used |= {99, 91, 103, 95, 97, 101, 102}; F_ = huong((.80, .60, .10), (0, 0, 1)); c0 = np.array(rest['armL'][0]) + A(.118, .112, 0); R = .172
    add('vai', tang(R, .225, 24).at(F_, c0), 'tangtrong', 'pauL', mirror=True, dens=1.25); trongmat('vaiM', R, F_, c0, 'pauL', 0, 24, mirror=True); cu('pauS', 96, 'tiaset', 1.0, smart=False, f=lambda V: c0 + (V - c0) * 1.25)
    for k in range(4): a = k * np.pi / 2 + .785; q = lambda r, yy: F_ @ A(np.sin(a) * r, yy, np.cos(a) * r) + c0; add(f'quai{k}', sweep(np.array([q(R, -.045), q(R * 1.17, -.082), q(R, -.126)]), ngon(5, 1), size=lambda t: (.012, .008), up=(0, 1, 0)), 'dongbong', 'pauL', mirror=True, dens=.6)
    # ---------- Chân ----------
    cu('greave', 70, 'dong', 1.05, (.13, -.01), .06); cu('greaveT', [69, 73, 81, 86], 'dongbong', .6, smart=False); cu('knee', 75, 'dong', 1.2); cu('kneeG', 88, 'da', 1.0); cu('boot', [84, 85], 'leather', .6); cu('toe', 83, 'dongbong', .8)
    # ---------- Vành bảy trống sau lưng ----------
    K0 = A(0, 1.555, -.335); RR = .655; cung = lambda a, r=RR, dz=0.: K0 + A(np.sin(a) * r, np.cos(a) * r, dz)
    add('vanhT', sweep(np.array([cung(a) for a in np.radians(np.linspace(-118, 118, 33))]), SEC4, size=lambda t: (.017 * (.45 + .55 * np.sin(np.pi * t)), .014), up=(0, 0, 1)), 'dongbong', 'chest', dens=.9)
    for e in (-1, 1): add(f'cang{e}', sweep(spline([A(e * .05, 1.42, -.17), A(e * .16, 1.50, -.30), A(e * .36, 1.72, -.335), cung(e * .72)], 8), SEC4, size=lambda t: (.020, .014), up=(0, 0, 1)), 'dong', 'chest', dens=.8)
    for k, (d, R) in enumerate(((0, .158), (39, .140), (-39, .140), (76, .122), (-76, .122), (109, .102), (-109, .102))):
        a = np.radians(d); M_ = huong((np.sin(a) * .30, np.cos(a) * .30, 1.), (np.sin(a), np.cos(a), 0)); H = R * .95; c = cung(a); o = M_ @ A(0, H / 2, 0); n = 19 if k < 3 else 16
        add(f'trong{k}', tang(R, H, n, True).at(M_, c + o), 'tangtrong', 'chest', dens=1.1); trongmat(f'mt{k}', R, M_, c + o, 'chest', 0, n); add(f'ms{k}', mat(R, n).at(M_ @ rot((1, 0, 0), 180), c - o), 'mattrong', 'chest', dens=max(1.3, R * 13)); add(f'msV{k}', vanh(R, n).at(M_ @ rot((1, 0, 0), 180), c - o), 'dongbong', 'chest', dens=.7)
    for k, (d0, d1) in enumerate(((14, 27), (-14, -27), (52, 64), (-52, -64), (88, 99), (-88, -99))):  # tia sét nhảy từ trống này sang trống kia
        t = np.linspace(0, 1, 5); P = [cung(np.radians(d0 + (d1 - d0) * u), RR + (.034 if i % 2 else -.030) * (i not in (0, 4)), .02) for i, u in enumerate(t)]; add(f'noi{k}', flatmesh(sweep(P, SEC4, size=lambda t: (.019 * (.3 + .7 * np.sin(np.pi * t)), .013), up=(0, 0, 1))), 'tiaset', 'chest', dens=1.0)
    for k, (d, l) in enumerate(((0, .20), (20, .17), (-20, .17), (58, .15), (-58, .15), (93, .12), (-93, .12))):  # ngạnh sét chĩa ra ngoài vành
        a = np.radians(d); r0 = RR + (.150 if k == 0 else .02); e = A(np.cos(a), -np.sin(a), 0) * .028; P = [cung(a, r0), cung(a, r0 + l * .42) + e * .8, cung(a, r0 + l * .56) - e * .8, cung(a, r0 + l)]; add(f'nganh{k}', flatmesh(sweep(P, SEC4, size=lambda t: (.030 * (1 - t) + .001, .014 * (1 - t) + .001), up=(0, 0, 1))), 'tiaset', 'chest', dens=1.0)
    # ---------- Búa trống hai mặt ----------
    O = A(1.5, 0, 0); cu('pole', 126, 'wood', .7, smart=False); cu('grip', 125, 'wrap', .8, smart=False); cu('khoenC', [119, 120, 121, 122], 'dongbong', .7, smart=False); cu('pomm', 117, 'dongbong', 1.0); s.used |= {127, 113, 110, 111, 112, 114, 115, 116, 118, 123, 124}
    R = .205; L = .60; M_ = huong((-1, 0, 0), (0, 0, 1)); add('bua', tang(R, L, 26, True).at(M_, O + A(-L / 2, 0, 0)), 'tangtrong', 'hold', dens=1.35)
    for e in (-1, 1): trongmat(f'buaM{e}', R, huong((e, 0, 0), (0, 0, 1)), O + A(e * L / 2, 0, 0), 'hold', 0, 26)
    for e in (-1, 1): add(f'vongb{e}', lathe([(R * .84, .012), (R * .93, .0), (R * .84, -.012)], 24).at(M_, O + A(e * .030, 0, 0)), 'dongbong', 'hold', dens=.7)
    for k, (X, l, w) in enumerate(((0, .40, .060), (-.115, .25, .040), (.115, .25, .040))):  # ngạnh sét trên đầu búa
        P = [(1.5 + X, -R * .70), (1.5 + X * 1.25 + .035, -R * .70 - l * .42), (1.5 + X * 1.3 - .030, -R * .70 - l * .50), (1.5 + X * 1.9, -R * .70 - l)]; add(f'chop{k}', flatmesh(sweep(ZIG(P, 7), SEC4, size=lambda t, w=w: (w * (1 - t) + .001, w * .42 * (1 - t) + .001), up=(0, 0, 1))), 'tiaset', 'hold', dens=1.1)
    for k, Z in enumerate((-1, 1)): add(f'dab{k}', flatmesh(ball((.040, .040, .018), 6, 4, O + A(0, 0, Z * R * .84))), 'da', 'hold', dens=1.2, uv='smart')
    left = s.con(); print('chưa dùng:', left)
    return s.ve(eye, dict(aomin=.34, bolt=(1., .82, .42), skin=((.052, .030, .150), (.235, .125, .440)), iris=((.95, .72, .10), (1., 1., .72)), eyeglow=1., trouser=((.016, .007, .030), (.060, .026, .100)), leather=((.030, .016, .018), (.120, .060, .050)), wood=((.022, .010, .014), (.11, .045, .040)), wrap=((.20, .012, .020), (.52, .060, .050)), marks=None), to=to)
