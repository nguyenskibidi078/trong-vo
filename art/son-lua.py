"""Trang phục Hỏa Diệm Sơn của Sơn Tinh: giáp đá núi lửa nứt dung nham, vương miện là miệng núi lửa, sau lưng dựng hàng cột đá bazan, râu tóc than hồng.
Chạy: python bake.py son-lua <thư mục ra>"""
from cu import *
from paint import C, ss, mix, vn, fbm, cells, level
x, y, z = 0, 1, 2

def mep(p):  # 0 ở cán rìu, 1 ở mép lưỡi
    X, Y = p[:, 0] - 1.5, p[:, 1] - 1.0; out = np.zeros(len(p), np.float32)
    for s_, E in ((1, [(.050, -.930), (.200, -.800), (.335, -.745), (.430, -.860), (.475, -1.080), (.430, -1.300), (.330, -1.440), (.190, -1.380), (.050, -1.260)]), (-1, [(-.040, -.945), (-.130, -.950), (-.235, -1.010), (-.265, -1.095), (-.235, -1.180), (-.130, -1.235), (-.040, -1.245)])):
        P = spline([A(*e, 0) for e in E], 80)[:, :2] - A(0, -1.095); a = np.arctan2(P[:, 1], P[:, 0] * s_); o = np.argsort(a); q = X * s_ > 0; out[q] = np.hypot(X[q], Y[q] + 1.095) / np.interp(np.arctan2(Y[q] + 1.095, X[q] * s_), a[o], np.hypot(P[:, 0], P[:, 1])[o])
    return np.clip(out, 0, 1)
LAVA = lambda k: mix(mix(C(.30, .012, .002), C(1., .16, .010), ss(0., .45, k)), C(1., .72, .16), ss(.45, 1., k))  # nguội đỏ sẫm, nóng cam, rất nóng vàng
def nut(p, w, near, lo, sc=5., seed=0, big=.10):  # mạng khe nứt có dung nham: độ nóng, độ nghiêng mặt đá, sắc từng tảng
    q = p + .010 * np.stack([fbm(p * 30, 2), fbm(p * 30 + 5, 2), fbm(p * 30 + 9, 2)], 1); d, e, i, sl = cells(q, w, seed); on = ss(lo, lo + .14, fbm(p * sc + 11 + seed, 2)); return ss(big, .012, e) * on, ss(.16, .05, e), sl, i, on
def to(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
    me = z
    if mat in ('hac', 'hacn', 'hacl', 'riu'):  # đá núi lửa: mặt vỡ bóng như thủy tinh, khe nứt chảy dung nham
        w = .050 if mat == 'hac' else .036; hot, crk, sl, i, on = nut(p, w, near, {'hacn': .40, 'hacl': .36}.get(mat, .44)); d2, e2, i2, sl2 = cells(p, .019, 3); c = mix(C(.010, .009, .012), C(.085, .070, .068), ss(.15, .9, .5 * i + .5 * big)) * (.8 + .5 * i2)[:, None]; gl = ss(.55, .8, i2); ro = .62 - .42 * gl + .10 * fine; h += .0090 * sl * .5 + .0030 * sl2 * .5
        c = mix(c, C(.30, .20, .17), wear * .55); c = c * (1 - .7 * crk * (1 - on))[:, None]; h -= .0050 * crk; halo = ss(.34, .0, cells(p, w)[1]) * on; c = mix(c, C(.42, .050, .010), halo * .45); k = np.clip(hot * (.55 + .6 * vn(p * 40)), 0, 1); c = mix(c, LAVA(k), ss(.05, .5, hot)); em = np.clip(.80 * hot * (.35 + .65 * k) + .05 * halo, 0, 1); ro = mix(ro, .45 * one, hot)
        if mat == 'riu':  # lưỡi rìu: mép nung chảy, nhạt dần vào trong
            u = mep(p); fl = fbm(np.stack([p[:, 0] * 16, p[:, 1] * 16, z], 1), 3); k = np.clip(ss(.66, 1.02, u + .30 * (fl - .5)), 0, 1); c = mix(c, LAVA(k * 1.05), ss(.02, .35, k)); em = np.maximum(em, .62 * k); me = .25 * (1 - k); ro = mix(ro, .30 * one, k); h *= 1 - .7 * k
    elif mat == 'nham':  # dung nham lỏng: vảy nguội trôi trên nền sáng
        d, e, i, sl = cells(p + .01 * fbm(p * 40, 2)[:, None], .024, 7); k = np.clip(1.05 - 1.1 * ss(.04, .34, e) * ss(.30, .55, i), 0, 1); c = mix(C(.060, .012, .006), LAVA(.35 + .65 * k), ss(.10, .55, k)); em = .06 + .66 * k; ro = .5 * one; h += .0030 * (1 - k)
    elif mat == 'toclua':  # râu tóc than hồng: gốc tro đen, thân đỏ rực, ngọn vàng sáng
        v = p[:, 1]; t = np.clip((1.74 - v) / .42, 0, 1); a_ = np.arctan2(p[:, 0], p[:, 2] + .01) * .11; s = vn(np.stack([a_ * 620, v * 7, z], 1)); s2 = vn(np.stack([a_ * 210, v * 10, z + 5], 1)); g = .5 * s + .5 * s2; lo = 0. if name in ('scalp', 'brow') else 1.; k = np.clip(ss(.10, .88, t + .55 * (g - .5)) * lo, 0, 1); c = mix(C(.016, .013, .014), C(.110, .080, .074), ss(.3, .8, g)); c = mix(c, LAVA(.08 + .92 * k), ss(.06, .42, k) * (.45 + .55 * ss(.25, .6, g))); em = np.clip(.62 * k ** 1.5 * (.2 + .9 * g), 0, 1); ro = .48 + .2 * (1 - g); h += .0021 * g
        if name == 'brow': c = mix(c, C(.9, .20, .02), .6 * ss(.3, .7, g)); em = .16 * ss(.3, .7, g)
    elif mat == 'gamlua':  # gấm đen dệt ngọn lửa vàng xếp tầng, gấu cháy than
        w = vn(np.stack([p[:, 0] * 40, p[:, 1] * 6, p[:, 2] * 40], 1)); T = .050; v, u0 = uv[:, 1], uv[:, 0]; c = mix(C(.016, .008, .010), C(.090, .016, .014), .15 + .75 * w); m = z.copy(); f2 = z.copy()
        for k in (0, 1):
            j = np.floor(v / T + .5 * k); u = u0 / T + .5 * ((j + k) % 2); du = (u - np.floor(u) - .5) * 2; dv = v / T + .5 * k - j; sw = du + .22 * np.sin(dv * 5.2); q = np.abs(sw) / (.62 * np.sqrt(np.clip(dv, 0, 1)) * (1 - dv ** 3) + 1e-3); m = np.maximum(m, ss(.16, .06, np.abs(q - 1)) * ss(.02, .10, dv)); f2 = np.maximum(f2, ss(.55, .35, q) * ss(.25, .4, dv) * (1 - k))
        c = mix(c, C(.85, .42, .10), m * .8); c = mix(c, C(.72, .070, .012), f2 * .8); me = .85 * m; ro = .66 - .28 * m; h += .0042 * w + .0006 * m
        b = .475 - p[:, 1] + .10 * (fbm(np.stack([u0 * 26, v * 9, z], 1), 3) - .5); k = np.clip(b / .10 + .25, 0, 1) if name[:2] == 'pl' and name[-1] != 'T' else z; c = mix(c, LAVA(k * .85), ss(.15, .7, k)); em = np.clip(k ** 2 * .55, 0, 1); me = me * (1 - ss(.1, .5, k)); c = c * (1 - .45 * grime * (1 - k))[:, None]
    elif mat == 'dai':  # đai da cháy, sọc than hồng
        w = vn(np.stack([uv[:, 0] * 34, uv[:, 1] * 7, z + 3], 1)); q = np.abs(((uv[:, 1] / .018 + uv[:, 0] * 3) % 1) - .5) * 2; c = mix(C(.10, .006, .004), C(.46, .030, .012), .2 + .7 * w); ro = .5 * one; h += .0036 * w; l = ss(.88, .97, q); c = mix(c, C(1., .36, .04), l * .8); em = .45 * l
    elif mat == 'tayda':  # bàn tay hóa đá nham thạch
        hot, crk, sl, i, on = nut(p, .026, near, .40, 9., 2, .13); c = mix(C(.030, .020, .018), C(.150, .085, .065), .35 * i + .55 * big); ro = .62 * one; h += .0035 * sl * .5 - .0025 * crk; c = mix(c, LAVA(hot), ss(.05, .5, hot)); em = .9 * hot; c = mix(c, C(.34, .17, .11), wear * .5)
    elif mat == 'ngoclua': c = mix(C(1., .22, .012), C(1., .80, .30), ss(.3, .7, fbm(p * 45, 3))); ro = .10 * one; em = .60 * one
    elif mat == 'vangden':  # vàng cháy: lòng sẫm đỏ, gờ sáng
        c = mix(C(.34, .105, .020), C(.95, .52, .15), ss(.3, .8, .5 * near + .5 * fbm(p * 24, 2))); ro = .30 + .20 * fine; me = .96 * one; h += .0010 * fbm(p * 95, 2); c = mix(c, C(.10, .018, .008), grime * .9); c = mix(c, C(1., .84, .46), wear * .8)
    else: return None
    return c, ro, me, em, h

def make():
    s = Cu('son'); add, cu, rest = s.add, s.cu, s.rest
    # ---------- Người ----------
    s.mat(21); cu('rang', [41, 42], 'skin', .3); cu('eye', 55, 'eye', 1.5, crease=180); eye = s.lay(55)[0].V.mean(0); eye = A(abs(eye[0]), eye[1], eye[2]); cu('brow', 52, 'toclua', 1.0, smart=False); cu('arm', 90, 'skin', .7, (0, 0)); cu('hand', 98, 'tayda', .85, crease=180); cu('scalp', 18, 'toclua', .5, (0, 0), crease=180); s.used |= {25, 70}
    for k, i in enumerate((62, 11, 22, 59, 56, 47, 23, 36, 31, 43, 28)): cu(f'hair{k}', i, 'toclua', .5, smart=False, crease=180)
    for k, i in enumerate((72, 73)): cu(f'side{k}', i, 'toclua', .6, smart=False, crease=180)
    for k, i in enumerate((29, 35, 37, 39, 51, 54, 34, 53, 46, 30, 49)): cu(f'beard{k}', i, 'toclua', .75, smart=False, crease=180)
    cu('must', 50, 'toclua', .8, smart=False, crease=180)
    # ---------- Vương miện: miệng núi lửa giữa vành đá nhọn ----------
    cu('band', 19, 'vangden', 1.0, (0, 0), .1); cu('bandT', [17, 20], 'vangden', .8, smart=False); cu('gem', 45, 'ngoclua', 1.5); s.used.add(27)
    for k, i in enumerate((33, 58, 15, 9, 24, 57, 48)): c0 = s.lay(i)[0].V; b = c0.min(0)[1]; cu(f'crown{k}', i, 'hacn', 1.1, f=lambda V, b=b: A(0, b, 0) + (V - A(0, b, 0)) * A(1.10, .98, 1.10))
    rng = np.random.default_rng(5); J = rng.uniform(-1, 1, 64)
    def nui(prof, n, sd, amp=.10): f = lambda a, q: 1 + amp * np.interp((a / 2 / np.pi) % 1, np.linspace(0, 1, 15), np.r_[J[sd:sd + 14], J[sd]]) * (1 + 0 * q); return lathe(prof, n, fold=f)  # chóp núi gồ ghề
    add('nuimu', nui([(.122, 1.880), (.100, 1.945), (.078, 2.020), (.061, 2.085), (.055, 2.125), (.046, 2.138), (.037, 2.116)], 11, 0, .15), 'hacn', 'head', dens=1.25, uv='smart', crease=42); add('nuimuL', nui([(.0385, 2.119), (.026, 2.108), (.0002, 2.102)], 9, 0), 'nham', 'head', dens=1.3, uv='smart')
    for k, a in enumerate((.4, 1.9, 3.2, 4.6, 5.6)): d = A(np.sin(a), 0, np.cos(a)); add(f'chay{k}', lock([A(0, 2.136, 0) + d * .044, A(0, 2.10, 0) + d * .062, A(0, 2.03, 0) + d * .078 + A(.010 * J[k + 9], 0, .010 * J[k + 3]), A(0, 1.960 - .02 * J[k], 0) + d * .100], .0105, .0060, 5, up=d, sides=4, tip=.25), 'nham', 'head', dens=.9)  # dòng dung nham tràn qua vành
    # ---------- Thân ----------
    cu('tunic', 2, 'gamlua', .9, (0, 0)); cu('cuirass', 1, 'hac', 1.2, (0, 0)); cu('cuirassT', [6, 13, 0, 89], 'vangden', .75, smart=False); cu('pec', 60, 'hac', 1.25); cu('collar', 8, 'gamlua', .9, (0, 0)); cu('collarT', 7, 'vangden', .8, smart=False)
    cu('medal', 26, 'vangden', 1.5); cu('tim', 40, 'ngoclua', 1.2); m0 = s.lay(40)[0].V.mean(0); add('tamlua', ball((.034, .034, .022), 12, 8, m0), 'nham', 'chest', dens=1.6)
    for k in range(8): q = k / 8 * 2 * np.pi + .39; r0, t0 = A(np.sin(q), np.cos(q), 0), A(np.cos(q), -np.sin(q), 0); add(f'mong{k}', lock([m0 + r0 * .078 - A(0, 0, .012), m0 + r0 * .066 + A(0, 0, .016), m0 + r0 * .046 + t0 * .004 + A(0, 0, .026), m0 + r0 * .026 + t0 * .010 + A(0, 0, .024)], .0135, .0085, 5, up=(0, 0, 1), sides=4, tip=.08), 'hacn', 'chest', dens=.9, crease=40)  # vuốt đá giữ lõi dung nham
    cu('sash', 5, 'dai', .8, (0, 0)); cu('belt', [3, 4], 'vangden', .7, smart=False); cu('buckle', 32, 'hacn', 1.2); cu('buckleG', 44, 'ngoclua', 1.2)
    for n, p, t in (('plF', 16, 14), ('plA', 67, 65), ('plB', 81, 83), ('plC', 64, 61), ('plD', 12, 10)): cu(n, p, 'gamlua', .8, (0, 0), .2); cu(n + 'T', t, 'vangden', .65, smart=False)
    for n, i in (('slA', 74), ('slB', 82), ('slC', 69)): cu(n, i, 'hac', 1.0)
    # ---------- Vành đá núi lửa vỡ nhọn dựng xoè sau lưng ----------
    for k, (X, top, r, lean) in enumerate(((0, 2.150, .062, .03), (.085, 2.030, .054, .20), (-.085, 2.060, .056, -.17), (.160, 1.880, .050, .48), (-.160, 1.905, .050, -.43), (.215, 1.680, .042, .86), (-.215, 1.700, .044, -.80))):
        P0 = A(X * .75, 1.40 - .5 * abs(X), -.150 + .10 * abs(X)); d = unit(A(np.sin(lean), np.cos(lean), -.26)); L = (top - P0[1]) / d[1]; b = unit(A(np.cos(lean), -np.sin(lean), 0)) * .016 * J[k]; sec = [(np.cos(a) * r * (1 + .25 * J[k * 6 + i]), np.sin(a) * r * .62 * (1 + .25 * J[k * 6 + i + 3])) for i, a in enumerate(np.linspace(0, 2 * np.pi, 6)[:-1])]
        m = sweep([P0, P0 + d * L * .40, P0 + d * L * .66 + b, P0 + d * L * .86 + b * .3, P0 + d * L], sec, size=lambda t: (np.interp(t, [0, .25, .5, .75, 1], [.8, 1.05, .92, .52, .03]),) * 2, up=(0, 0, 1)); add(f'cot{k}', m, 'hacl', 'chest', dens=1.05, crease=22, uv='smart')
    c1 = A(0, 1.405, -.205); R1 = rot((1, 0, 0), -90 - 8); add('dia', lathe([(.0002, .030), (.040, .026), (.052, .034), (.082, .024), (.094, .030), (.100, .010), (.092, -.020)], 14).at(R1, c1), 'vangden', 'chest', dens=1.0); add('diaL', ball((.042, .042, .030), 10, 6, c1 + A(0, 0, -.026)), 'nham', 'chest', dens=1.2)
    # ---------- Tay, vai ----------
    cu('sleeve', 88, 'gamlua', .8); cu('sleeveT', 93, 'vangden', .7, smart=False); cu('bracer', 95, 'hac', 1.1); cu('bracerT', [96, 99], 'vangden', .7, smart=False); cu('bspur', [97, 100, 101], 'hacn', .9)
    cu('pauB', 84, 'hac', 1.15); cu('pauT', 80, 'vangden', .7, smart=False); c0 = A(.262, 1.560, -.008); ax = unit(A(.42, .90, 0)); Rv = np.stack([unit(np.cross(ax, A(0, 0, 1))), ax, A(0, 0, 1)], 1); s.used.add(87)
    add('nuivai', nui([(.128, 0), (.104, .070), (.084, .140), (.070, .200), (.064, .238), (.056, .250), (.046, .232)], 12, 20, .12).at(Rv, c0), 'hacn', 'pauL', mirror=True, dens=1.15, uv='smart', crease=42); add('nuivaiL', nui([(.048, .234), (.030, .220), (.0002, .214)], 9, 20, .12).at(Rv, c0), 'nham', 'pauL', mirror=True, dens=1.2, uv='smart')
    for k, a in enumerate((.9, 2.4, 3.9, 5.3)): d = A(np.sin(a), 0, np.cos(a)); add(f'chayv{k}', lock([A(0, .248, 0) + d * .055, A(0, .205, 0) + d * .076, A(0, .130, 0) + d * (.092 + .004 * J[k + 30]), A(0, .045 + .03 * J[k + 33], 0) + d * .116], .0115, .0060, 5, up=d, sides=4, tip=.25).at(Rv, c0), 'nham', 'pauL', mirror=True, dens=.9)
    for k, i in enumerate((85, 94, 92, 86, 91)): c1 = s.lay(i)[0].V; b = c1.mean(0); cu(f'mt{k}', i, 'hacn', 1.0, f=lambda V, b=b: c0 + (V - c0) * 1.12)
    # ---------- Chân ----------
    cu('pants', 38, 'trouser', .5, (.12, 0), .09); cu('greave', 66, 'hac', 1.05, (.13, -.01), .06); cu('greaveT', [63, 71, 76], 'vangden', .7, smart=False); cu('knee', 68, 'hacn', 1.15); cu('kneeG', 79, 'ngoclua', 1.0); cu('boot', 75, 'leather', .6); cu('tongue', 77, 'leather', .4); cu('toe', 78, 'hac', .9)
    # ---------- Rìu: hai lưỡi đá núi lửa mép nung chảy ----------
    cu('pole', 114, 'wood', .7, smart=False); cu('ringW', [113, 111, 110, 106, 107], 'vangden', .7, smart=False); cu('grip', 112, 'wrap', .8, smart=False); cu('butt', 108, 'hacn', .9); cu('axe', 119, 'riu', 1.25); cu('axeB', [104, 105], 'riu', 1.0); cu('topW', 109, 'hacn', 1.0); cu('gemW', [117, 118], 'nham', 1.2); cu('gemR', [115, 116], 'vangden', .8, smart=False); cu('spk', [102, 103], 'hacn', .9)
    O = A(1.5, 1.0, 0)
    for k, (Y_, Z_, l) in enumerate(((-.885, .0, .115), (-1.315, .0, .100))):  # răng đá mọc quanh cổ rìu
        for a in (0.5, 2.1, 3.7, 5.3): d = A(np.sin(a) * .8, .75 if k == 0 else -.75, np.cos(a) * .55); add(f'rang{k}{a}', sweep([A(0, Y_, 0) + d * .020, A(0, Y_, 0) + d * l], ngon(4, .020), size=lambda t: (1.05 - t, 1.05 - t), up=(0, 0, 1)).at(None, O), 'hacn', 'hold', dens=.7, crease=30)
    left = s.con(); print('chưa dùng:', left)
    return s.ve(eye, dict(aomin=.36, shadow=(.34, .20, .20), skin=((.30, .135, .080), (.46, .225, .135)), iris=((1., .25, .01), (1., .86, .30)), eyeglow=1.3, trouser=((.014, .008, .010), (.060, .030, .030)), leather=((.022, .012, .012), (.085, .045, .036)), wood=((.020, .008, .008), (.085, .028, .018)), wrap=((.16, .012, .006), (.52, .060, .020)), marks=None), to=to)
