"""Trang phục Bạch Hồ của Hồ Ly Tinh: cáo tuyết chín đuôi. Tóc bạc, tai cáo thật, cổ lông trắng, áo lụa trắng nhuộm dần xuống xanh đêm dệt hoa tuyết, chín đuôi lớn ngọn cháy lửa băng, vuốt đúc bằng băng.
Chạy: python bake.py ly-bach <thư mục ra>"""
from cu import *
from common import octa, flatmesh, lock, ball, grid
from paint import C, ss, mix, vn, fbm, cells, level
x, y, z = 0, 1, 2
TUYET = lambda k: mix(mix(C(.10, .15, .30), C(.44, .53, .70), ss(0., .5, k)), C(.80, .84, .90), ss(.5, 1., k))
BANG = lambda k: mix(mix(C(.010, .050, .20), C(.045, .36, .86), ss(0., .5, k)), C(.66, 1., 1.), ss(.5, 1., k))
DEM = lambda k: mix(mix(C(.006, .010, .045), C(.022, .060, .20), ss(0., .5, k)), C(.11, .27, .58), ss(.5, 1., k))
BAC = lambda k: mix(mix(C(.14, .16, .22), C(.56, .62, .72), ss(0., .5, k)), C(.98, 1., 1.), ss(.5, 1., k))
T0 = A(0, .985, -.115)  # gốc chùm đuôi
SEC4 = [(-1, 0), (0, 1), (1, 0), (0, -1)]
def hoatuyet(u, v, s):  # hoa tuyết sáu cánh rải trên lưới so le: trả về độ đậm
    u, v = u / s, v / s; j = np.floor(v); u = u + .5 * (j % 2); i = np.floor(u); a, b = u - i - .5, v - j - .5; h = np.sin(i * 12.9 + j * 78.2) * 43758.5; h = h - np.floor(h); k = .30 + .16 * h; t = np.arctan2(b, a) + h * 6; r = np.hypot(a, b) / k; t = np.abs((t + np.pi / 6) % (np.pi / 3) - np.pi / 6); px, py = r * np.cos(t), r * np.sin(t); d = np.where(px < 1, py, 9.)
    for c, l in ((.45, .34), (.72, .24)): q = py * .5 + (px - c) * .8660; e = np.abs((px - c) * .5 - py * .8660 * 0 - py * .8660) ; d = np.minimum(d, np.where((q > 0) & (q < l), np.abs((px - c) * .8660 - py * .5) , 9.))
    return ss(.085, .035, d) * (h > .22)

def to(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
    me = z
    if mat == 'long':  # đuôi: lông tơ chạy dọc, ngọn bén lửa băng
        q = p - T0; r = np.sqrt((q ** 2).sum(1)); t = np.clip(r / 1.14, 0, 1); a = np.arctan2(q[:, 0], q[:, 1]); g = .55 * vn(np.stack([a * 46, r * 5, q[:, 2] * 40], 1)) + .45 * vn(np.stack([a * 120, r * 9, q[:, 2] * 90], 1)); k = np.clip(.40 + .55 * g + .12 * (big - .5), 0, 1); c = TUYET(k); ng = t + .17 * (g - .5) + .06 * (big - .5); c = mix(c, BANG(.42 + .25 * g), ss(.70, .84, ng)); c = mix(c, BANG(.74), ss(.88, .99, ng)); em = .02 * k + .20 * ss(.74, .92, ng); ro = .72 * one; h += .0044 * g; c = c * (1 - .25 * ss(.20, .0, t))[:, None]
    elif mat == 'longco':  # cổ lông, măng sét
        g = vn(np.stack([p[:, 0] * 120, p[:, 1] * 40, p[:, 2] * 120], 1)); k = np.clip(.46 + .5 * g - .25 * grime, 0, 1); c = TUYET(k); ro = .75 * one; h += .0030 * g; em = .05 * k
    elif mat == 'lua': g = vn(np.stack([p[:, 0] * 60, p[:, 1] * 60, p[:, 2] * 60], 1)); c = BANG(np.clip(.36 + .5 * g, 0, 1)); em = .34 * one; ro = .5 * one
    elif mat == 'toc': g = vn(np.stack([p[:, 0] * 200, p[:, 1] * 10, p[:, 2] * 200], 1)); k = .30 + .65 * g; c = TUYET(k); t = ss(1.55, 1.18, p[:, 1]); c = mix(c, BANG(.66 + .2 * g), t * .75); ro = .36 * one; h += .0016 * g; em = .04 + .16 * t
    elif mat in ('ao', 'vat', 'tayao'):  # lụa trắng nhuộm dần xuống xanh đêm
        w = vn(np.stack([p[:, 0] * 90, p[:, 1] * 8, p[:, 2] * 90], 1)); u = np.arctan2(p[:, 0], p[:, 2] + .01) * .17; v = p[:, 1]
        if mat == 'tayao': q = np.hypot(p[:, 0] - .12, 1.53 - p[:, 1]); t = ss(.16, .46, q + .03 * (big - .5)); hs = hoatuyet(q + .2, p[:, 2] + .3 * p[:, 1], .070)
        elif mat == 'ao': t = ss(1.20, .98, v + .03 * (big - .5)) * .55; hs = hoatuyet(u, v, .075) * ss(1.42, 1.25, v)
        else: t = ss(.96, .50, v + .05 * (big - .5)); hs = hoatuyet(u, v, .078)
        c = mix(TUYET(.50 + .48 * w), DEM(.35 + .6 * w), t); c = mix(c, mix(BANG(.45 + 0 * t), BANG(.9 + 0 * t), t), hs * (.35 + .6 * t)); gau = ss(.090, .030, near) * (mat == 'vat') * ss(.62, .50, v); c = mix(c, BANG(.55 + .3 * w), gau * .55); em = .30 * hs * t + .10 * gau; me = .25 * hs; ro = .52 - .2 * hs; h += .0022 * w + .0007 * hs; c = c * (1 - .25 * grime * (1 - t))[:, None]
    elif mat == 'trong': w = vn(np.stack([p[:, 0] * 120, p[:, 1] * 10, p[:, 2] * 120], 1)); c = DEM(.20 + .45 * w); hs = hoatuyet(np.arctan2(p[:, 0], p[:, 2]) * .17, p[:, 1], .060); c = mix(c, BANG(.75), hs * .8); em = .26 * hs; ro = .5 * one; h += .0015 * w
    elif mat == 'son': w = vn(np.stack([p[:, 0] * 100, p[:, 1] * 100, p[:, 2] * 30], 1)); c = mix(C(.34, .012, .030), C(.86, .060, .085), .3 + .6 * w); ro = .5 * one; h += .0016 * w
    elif mat == 'bac': c = BAC(.50 + .45 * big); c = mix(c, C(.05, .07, .14), grime * .75); c = mix(c, C(1., 1., 1.), wear * .7); ro = .22 + .10 * fine; me = .9 * one
    elif mat in ('bang', 'vuotbang'):  # băng: vệt nứt trắng trong khối xanh
        n = fbm(p * 40, 4); ck = ss(.06, .0, np.abs(n - .5)); k = np.clip(.52 + .5 * (n - .4) + .3 * wear, 0, 1); c = mix(BANG(k), C(.92, 1., 1.), ck * .6 + edge * .5); em = .20 + .22 * edge + .18 * ck; ro = .10 + .12 * n; h += .0008 * ck
    elif mat == 'tai': g = vn(np.stack([p[:, 0] * 90, p[:, 1] * 50, p[:, 2] * 90], 1)); t = ss(1.86, 1.97, p[:, 1]); c = mix(TUYET(.5 + .45 * g), BANG(.45 + .3 * g), t * .9); em = .05 + .16 * t; ro = .75 * one; h += .002 * g
    elif mat == 'taitrong': g = vn(np.stack([p[:, 0] * 160, p[:, 1] * 30, p[:, 2] * 160], 1)); c = mix(C(.78, .30, .36), TUYET(.85), .25 + .5 * g); ro = .7 * one
    elif mat == 'ngocbang': c = mix(BANG(.72), C(.94, 1., 1.), ss(.3, .75, fbm(p * 70, 3))); em = .48 * one; ro = .06 * one
    elif mat == 'hai': w = vn(p * 120); c = mix(TUYET(.45 + .5 * w), DEM(.5), ss(.055, .02, p[:, 1])); ro = .6 * one
    else: return None
    return c, ro, me, em, h

def tai(sg):  # tai cáo: lá nón xếp lòng, chóp hơi ngả ra
    o = A(sg * .058, 1.800, .010); up = unit(A(sg * .36, 1, -.06)); rt = unit(np.cross(up, A(0, 0, 1))) * sg; fw = np.cross(rt, up) * sg
    def f(u, v, d=0.): a = (u - .5) * 2; w = .052 * (1 - v) ** .78 * (1 + .25 * np.sin(np.pi * v)); return o + rt * (a * w)[:, None] + up * (v * .168)[:, None] + fw * (-.034 * (1 - a ** 2) * (1 - v) ** .7 + d)[:, None]
    return f

def make():
    s = Cu('ly'); add, cu, rest = s.add, s.cu, s.rest; rng = np.random.default_rng(5)
    # ---------- Đầu ----------
    s.mat(46); cu('eye', 82, 'eye', 1.5, crease=180); eye = s.lay(82)[0].V.mean(0); eye = A(abs(eye[0]), eye[1], eye[2]); cu('rang', [65, 66], 'bone', .5); cu('lash', 81, 'hair', .8, smart=False, crease=180); cu('brow', 80, 'toc', 1.2, smart=False, crease=180); cu('scalp', 44, 'toc', .8, smart=False, crease=180)
    s.used |= {43, 53, 54, 47, 86, 49, 91, 96, 93, 74, 45, 64}
    for k, i in enumerate((60, 62, 70, 77, 75, 57, 51)):  # suối tóc bạc: bản gốc nở ra, thêm một lớp ngoài dài hơn
        m, w = s.lay(i); s.used.add(i); c = A(0, 1.74, -.11); add(f'toc{k}', M(c + (m.V - c) * A(1.7, 1.06, 1.15), m.F, m.uv).sure(), 'toc', w, dens=.8, crease=180); add(f'tocN{k}', M(c + (m.V - c) * A(3.1, 1.34, 1.25) + A(.006 * (k - 3), .012, -.016), m.F, m.uv).sure(), 'toc', w, dens=.7, crease=180)
    for n, i in (('side', 92), ('ngang', 78)): m, w = s.lay(i); s.used.add(i); add(n, m.sure(), 'toc', w, mirror=True, dens=.8, crease=180)
    cu('tie', 59, 'bac', .8)
    for sg in (1, -1):
        f = tai(sg); m = grid(8, 8, f, scale=(.09, .19)); m = m if sg > 0 else M(m.V, [t[::-1] for t in m.F], m.uv); add(f'tai{sg}', m.sure().rim(.009), 'tai', 'head', dens=1.3, crease=180); g = grid(6, 6, lambda u, v: f(.5 + (u - .5) * .72, .06 + v * .80, .0115), scale=(.06, .15)); add(f'taiT{sg}', M(np.r_[g.V], [t if sg > 0 else t[::-1] for t in g.F], g.uv).sure(), 'taitrong', 'head', dens=1.1, crease=180)
        for k in range(3): b = f(np.array([.30 + .2 * k]), np.array([.02]), .02)[0]; add(f'taiL{sg}{k}', lock([b, b + A(sg * .004 * (k - 1), .040, .020), b + A(sg * .012 * (k - 1), .085, .014)], .014, .006, 5, up=(0, .2, 1), tip=.05), 'longco', 'head', dens=.8, crease=180)
    V0 = lambda a, d, yy: A(np.sin(a) * (.098 + d), yy, np.cos(a) * (.118 + d) + .012)  # vành bạc ôm trán, giữa là trăng lưỡi liềm băng
    add('vanh', sweep(spline([V0(a, .006, 1.790 - .016 * np.cos(a)) for a in np.linspace(-1.9, 1.9, 9)], 20), SEC4, size=lambda t: (.0055, .010), up=(0, 1, 0)), 'bac', 'head', dens=1.0)
    add('vanhN', flatmesh(octa(.013, .026, .010, V0(0, .014, 1.778))), 'ngocbang', 'head', dens=1.6)
    for k, (a, l) in enumerate(((.24, .052), (.46, .040), (.66, .030))): add(f'vanhB{k}', flatmesh(octa(.0075, l, .006, V0(a, .010, 1.800 + l * .5))), 'bang', 'head', mirror=True, dens=1.3)
    # ---------- Thân ----------
    cu('ao', 32, 'ao', 1.15, (0, 0)); cu('canh', 33, 'trong', .8, (0, 0)); cu('yem', 40, 'trong', 1.1); cu('yemT', 38, 'bac', .6, smart=False); cu('nep', 35, 'bac', .7, smart=False); cu('col', 50, 'trong', .8); cu('colT', 56, 'bac', .6, smart=False); cu('yemN', 69, 'ngocbang', 1.4); cu('yemR', 63, 'bac', .9); cu('sash', 36, 'son', .8); cu('cord', 34, 'bac', .6, smart=False)
    n_ = 0
    for lop, (n, r, l, yy, rr) in enumerate(((17, .112, .125, 1.500, .030), (15, .094, .105, 1.535, .027))):  # cổ lông hai lớp

        for i in range(n):
            a = (i + .5 * lop) / n * 2 * np.pi; truoc = np.cos(a) > .93
            if truoc and lop == 0: continue
            d = A(np.sin(a) * 1.28, 0, np.cos(a) * 1.0); b = A(0, yy - .030 * max(0, np.cos(a)), -.012) + d * r * .72; j = rng.uniform(-1, 1, 3) * .010; add(f'lc{n_}', lock([b, b + d * l * .45 + A(0, .020, 0) + j, b + d * l * .85 + A(0, -.040, 0) + j * 2], rr * 1.35, rr * .75, 5, up=(d[0] * .2, 1, d[2] * .2), sides=5, tip=.05), 'longco', 'chest', dens=.8, crease=180); n_ += 1
    # ---------- Tay, vuốt băng ----------
    cu('tay', 105, 'tayao', 1.1, smart=False); cu('tayT', 126, 'bac', .6, smart=False); cu('bracer', 119, 'trong', .8); cu('hand', 129, 'skin', .9, crease=180); cu('bacT', [124, 128, 122, 131], 'bac', .6, smart=False); cu('goc', [132, 134, 138], 'bac', .6); cu('mieng', 130, 'ngocbang', 1.2)
    for k, i in enumerate((133, 135, 140)): m, w = s.lay(i); s.used.add(i); o = m.V[m.V[:, 1].argmax()]; add(f'vuot{k}', M(o + (m.V - o) * 1.22, m.F, m.uv).sure(), 'vuotbang', w, mirror=True, dens=1.5, crease=30)
    e0 = A(.395, 1.215, .060); ax = unit(A(.47, 1.10, .16) - A(.33, 1.33, .00)); sd = unit(np.cross(ax, A(0, 0, 1))); fd = np.cross(sd, ax)
    for i in range(9): a = i / 9 * 2 * np.pi; d = sd * np.cos(a) + fd * np.sin(a); b = e0 + d * .050; add(f'ms{i}', lock([b - ax * .012, b + d * .026 + ax * .012, b + d * .030 + ax * .058], .026, .014, 4, up=d, sides=4, tip=.05), 'longco', 'foreL', mirror=True, dens=.7, crease=180)
    # ---------- Hông ----------
    for n, p, t in (('plC', 55, 52), ('plB', 102, 104), ('plA', 98, 97), ('vat', 89, 84)): cu(n, p, 'vat', .95, (0, 0), .2); cu(n + 'T', t, 'bac', .6, smart=False)
    m, w = s.lay(74); add('dai', m.sure(), 'son', w, mirror=True, dens=.7); c0 = A(0, 1.005, .172); add('noL', flatmesh(octa(.024, .034, .014, c0)), 'ngocbang', 'hips', dens=1.3)
    for sg in (1, -1): add(f'noB{sg}', lock([c0, c0 + A(sg * .050, .034, .008), c0 + A(sg * .082, .002, .004), c0 + A(sg * .044, -.024, .008), c0], .018, .008, 8, up=(0, .3, 1), tip=.7), 'son', 'hips', dens=.8)
    cu('linh', 76, 'trong', .7, (.10, 0), .09)
    # ---------- Chín đuôi lớn, ngọn bén lửa băng ----------
    F_ = lambda V: T0 + (V - T0) * A(1.13, 1.16, 1.10); tubes = (0, 4, 11, 23, 48, 72, 79, 83, 87)
    for k, i in enumerate(tubes):
        m, w = s.lay(i); s.used.add(i); V = F_(m.V); add(f'duoi{k}', M(V, m.F, m.uv).sure(), 'long', w, dens=.95, crease=180, uv='smart'); r = np.linalg.norm(V - T0, axis=1); e = V[r.argmax()]; d = unit(e - V[r > r.max() * .80].mean(0)); q = e - d * .085; X = unit(np.cross(d, A(0, 0, 1)) + A(0, 0, .001)); Y = np.cross(X, d)
        for j in range(4): a = j / 4 * 2 * np.pi + k; o = X * np.cos(a) + Y * np.sin(a); l = .150 + .05 * (j % 2); add(f'lua{k}{j}', lock([q + o * .012, q + o * .040 + d * l * .40, q + o * .020 + d * l * .80, q + o * .040 + d * l * 1.15], .026, .013, 6, up=o, sides=4, tip=.03), 'lua', f'duB{k}', dens=.8, crease=180)
    for i in range(s.n):
        if i in s.used: continue
        m, w = s.lay(i)
        if isinstance(w, str) and w.startswith('du') or len(m.F) <= 40 and m.V[:, 2].max() < -.2: s.used.add(i); c = m.V.mean(0); add(f'chum{i}', M(F_(c) + (m.V - c) * 1.45, m.F, m.uv).sure(), 'long', w, dens=.7, crease=180, uv='smart')
    # ---------- Chân ----------
    cu('hai', 100, 'hai', .8); cu('gothai', 103, 'bac', .5); cu('daichan', [95, 99], 'trong', .7); cu('daichanT', [94, 101], 'bac', .6, smart=False); cu('thanh', 151, 'bac', .4)
    left = s.con(); print('chưa dùng:', left)
    return s.ve(eye, dict(iris=((.01, .16, .55), (.45, 1., 1.)), eyeglow=1.0, skin=((.70, .50, .44), (.96, .80, .74)), hair=((.05, .06, .12), (.20, .24, .36)), lip=(.72, .05, .09), marks=None), to=to)
