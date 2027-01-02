"""Trang phục Tre Ngà của Thánh Gióng: giáp nan tre đằng ngà óng như ngà vàng trên nền sơn ngọc, măng vàng mọc quanh đầu, đôi cánh lá tre sau vai, giáo là một cây tre ngà.
Chạy: python bake.py giong-nga <thư mục ra>"""
from cu import *
from paint import C, ss, mix, vn, fbm, cells, level
x, y, z = 0, 1, 2
VANG = lambda k: mix(mix(C(.30, .135, .020), C(.70, .395, .075), ss(0., .55, k)), C(.92, .76, .40), ss(.5, 1., k))  # bóng đất, vàng tre, ngà sáng
NGOC = lambda k: mix(mix(C(.004, .030, .016), C(.020, .165, .070), ss(0., .5, k)), C(.22, .62, .20), ss(.5, 1., k))

def nan(p, r=.0215, dot_=.105, cx=0., cz=0., seed=0):  # nan tre dựng quanh thân: u ngang nan -1..1, số nan, khoảng tới đốt
    R = np.clip(np.hypot(p[:, 0] - cx, p[:, 2] - cz), .06, .3); a = np.arctan2(p[:, 0] - cx, p[:, 2] - cz); n = np.round(2 * np.pi * np.median(R) / r); q = a / 2 / np.pi * n + .5; i = np.floor(q); u = (q - i - .5) * 2; t = p[:, 1] / dot_ + .37 * np.sin(i * 7.1 + seed) + .13 * i; d = np.abs(t - np.round(t)) * dot_; return u, i, d, np.round(t)
def to(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
    me = z
    if mat in ('nga', 'ngavai', 'ngatay', 'ngachan'):  # giáp nan tre
        cx, cz, r = {'nga': (0, 0, .0235), 'ngavai': (.30 * np.sign(p[:, 0]), 0, .024), 'ngatay': (0, 0, .020), 'ngachan': (.13 * np.sign(p[:, 0]), -.01, .021)}[mat]
        if mat == 'ngatay': q = uv[:, 0] / r; i = np.floor(q); u = (q - i - .5) * 2; t = uv[:, 1] / .07 + .37 * np.sin(i * 7.1); d = np.abs(t - np.round(t)) * .07; j = np.round(t)
        else: u, i, d, j = nan(p, r, .105, cx, cz)
        g = vn(np.stack([i * 9 + u * 7, p[:, 1] * 9, j], 1)); g2 = vn(np.stack([i * 9 + u * 26, p[:, 1] * 14, j + 4], 1)); tone = vn(np.stack([i * 3.7, j * 2.3, one], 1)); k = np.clip(.44 + .30 * tone + .22 * (g - .5) + .14 * (g2 - .5) + .16 * big, 0, 1); c = VANG(k); xanh = ss(.70, .80, vn(np.stack([i * 5.1, p[:, 1] * 3, j * 3.3], 1)) * .8 + .3 * g); c = mix(c, NGOC(.35 + .5 * g), xanh * .85)
        khe = ss(.72, .98, np.abs(u)); node = np.exp(-(d / .0045) ** 2); vong = np.exp(-((d - .009) / .004) ** 2); c = mix(c, C(1., .90, .60), node * .55); c = mix(c, C(.20, .085, .016), vong * .55); c = mix(c, C(.006, .045, .022), khe * .92); em = .30 * khe * ss(.3, .8, vn(p * 20)); ro = .30 + .14 * fine + .2 * khe; me = .34 * (1 - khe); h += .0040 * np.sqrt(np.clip(1 - u * u, 0, 1)) + .0022 * node - .0012 * vong; c = c * (1 - .45 * grime)[:, None]; c = mix(c, C(1., .95, .74), wear * .6)
    elif mat == 'vangtre':  # gờ vàng son: sợi mây quấn chéo
        q = ((p[:, 0] + p[:, 1] * .9 + p[:, 2]) / .0105) % 1; r_ = np.abs(q - .5) * 2; c = mix(VANG(.72 + .26 * big), C(.30, .12, .020), ss(.72, 1., r_) * .8); ro = .24 + .14 * fine; me = .92 * one; h += .0020 * np.sqrt(np.clip(1 - r_ * r_, 0, 1)); c = mix(c, C(1., .95, .72), wear * .8)
    elif mat in ('ngoc', 'ngocvai'):  # sơn ngọc sẫm, lá tre dát vàng rải đều
        T = .060; a = uv / T; i = np.floor(a); b = z; 
        for dx in (0, 1):
            for dy in (0, 1):
                o = np.floor(a + .5 * dx * np.array([1, 0]) + .5 * dy * np.array([0, 1])); q0 = a + .5 * dx * np.array([1, 0]) + .5 * dy * np.array([0, 1]) - o - .5; s_ = np.sin(o[:, 0] * 12.9 + o[:, 1] * 78.2 + dx * 3 + dy * 7) * 43758.5; s_ = s_ - np.floor(s_); w = s_ * 6.28; X = q0[:, 0] * np.cos(w) + q0[:, 1] * np.sin(w); Y = -q0[:, 0] * np.sin(w) + q0[:, 1] * np.cos(w); l = np.abs(Y) / (.085 * np.sqrt(np.clip(1 - (X / .40) ** 2, 1e-4, 1)) * (1 - .5 * X) + 1e-4); m = (np.abs(X) < .40) * ss(1.1, .8, l) * (1 - .8 * ss(.18, .06, l)); b = np.maximum(b, m * (s_ > .25))
        c = mix(NGOC(.10 + .34 * big + .10 * fine), VANG(.55 + .35 * big), b); me = .85 * b; ro = .22 + .10 * b + .08 * fine; h += .0012 * b; em = .10 * b; c = c * (1 - .4 * grime * (1 - b))[:, None]; c = mix(c, C(.30, .55, .22), wear * .4)
    elif mat in ('la', 'lab'):  # lá tre: gân giữa phát sáng, mép vàng; uv tính bằng mét, u 0 ở gân
        u, v = np.abs(uv[:, 0]), uv[:, 1]; f = vn(np.stack([uv[:, 0] * 520, v * 9, one], 1)); f2 = vn(np.stack([uv[:, 0] * 190, v * 5, one + 5], 1)); L = .62 if mat == 'la' else .26; t = np.clip(v / L, 0, 1); k = .14 + .46 * t + .20 * (f2 - .5) + .14 * (f - .5); c = NGOC(k); c = mix(c, VANG(.55 + .4 * t), ss(.45, 1.15, t + .35 * (f2 - .5)) * .95); gan_ = ss(.0052, .0018, u * (1 + .4 * t)); gx = ss(.30, .06, np.abs(((v * .9 + u * 1.5) / .021) % 1 - .5)) * .5
        c = mix(c, VANG(.9), gan_ * .9); ro = .34 + .16 * f; me = .30 * ss(.3, 1., t) + .4 * gan_; em = .50 * gan_ + .10 * ss(.55, 1., t) * f2; c = mix(c, NGOC(.20), gx * (1 - gan_) * .5); h += .0011 * f + .0020 * gan_
    elif mat == 'mang':  # măng vàng: bẹ xếp vảy, mép bẹ sáng
        v = p[:, 1]; a = np.arctan2(p[:, 0], p[:, 2]); q = v / .030 + a * .8; r_ = q - np.floor(q); g = vn(np.stack([a * 40, v * 20, z], 1)); c = VANG(.30 + .55 * r_ + .22 * (g - .5)); c = mix(c, NGOC(.5), ss(.35, .0, r_) * .45); e_ = ss(.84, .97, r_); c = mix(c, C(1., .95, .70), e_ * .8); ro = .34 * one; me = .45 * one; em = .34 * e_ + .10 * ss(.5, 1., r_); h += .0040 * r_
    elif mat == 'caytre':  # thân tre ngà của cây giáo và bó tre
        v = p[:, 1]; L = .17 if name[:3] != 'bam' else .30; t = v / L; d = np.abs(t - np.round(t)) * L; j = np.round(t); a = np.arctan2(p[:, 0] - (np.median(p[:, 0])), p[:, 2]); g = vn(np.stack([a * 9, v * 6, j], 1)); g2 = vn(np.stack([a * 26, v * 8, j + 3], 1)); c = VANG(.50 + .34 * g + .18 * (g2 - .5)); c = mix(c, NGOC(.55), ss(.66, .76, vn(np.stack([a * 3, j * 3.1, z], 1))) * .8); node = np.exp(-(d / .0055) ** 2); c = mix(c, C(1., .93, .66), node * .8); c = mix(c, C(.20, .09, .02), np.exp(-((d - .012) / .005) ** 2) * .6); ro = .24 + .1 * g; me = .30 * one; em = .34 * node; h += .0030 * node
    elif mat == 'luoinga':  # lưỡi giáo ngà: thân sáng, mép ngọc rực, gân giữa vàng
        X, Y = np.abs(p[:, 0] - 1.5), p[:, 1]; w = np.clip(edge + ss(.55, 1., near) * .0, 0, 1); g = vn(np.stack([p[:, 0] * 60, Y * 9, p[:, 2] * 60], 1)); W = np.interp(Y, [-1.45, -1.30, -1.10, -.90, -.73], [.002, .060, .108, .100, .030]); u = np.clip(X / np.maximum(W, .004), 0, 1.2); c = mix(C(.72, .62, .40), C(.50, .34, .12), .5 * g + .3 * ss(-1.3, -.8, Y)); k = ss(.70, 1.08, u); c = mix(c, C(.20, .80, .28), k); gan_ = ss(.13, .05, u) ; c = mix(c, VANG(.95), gan_); em = .34 * k + .40 * gan_; ro = .18 + .12 * g; me = .25 + .5 * gan_; vein = ss(.24, .10, np.abs(((-Y * .7 + X * 1.6) / .034) % 1 - .5)) * (1 - k) * (1 - gan_); c = mix(c, C(.30, .55, .22), vein * .5); em = em + .10 * vein; h += .0016 * gan_ + .0008 * vein
    elif mat == 'ngocsang': c = mix(C(.10, .85, .34), C(.80, 1., .55), ss(.3, .7, fbm(p * 50, 3))); ro = .08 * one; em = .42 * one
    elif mat == 'toctre':  # tóc và chùm lông đầu: gốc đen ngọc, ngọn lá vàng
        q = p - A(0, 2.05, -.07); v = np.linalg.norm(q, axis=1); a = np.arctan2(q[:, 0], .12) * .2; s = vn(np.stack([a * 420, v * 7, z], 1)); s2 = vn(np.stack([a * 150, v * 5, z + 5], 1)); g = .5 * s + .5 * s2; t = np.clip(ss(.05, .58, v) + .5 * (g - .5), 0, 1) if name[:2] == 'pl' else z; c = mix(C(.006, .014, .010), C(.040, .075, .045), g); c = mix(c, NGOC(.35 + .5 * t), ss(.1, .5, t)); c = mix(c, VANG(.5 + .5 * g), ss(.45, .95, t)); ro = .42 * one; me = .14 * one; em = .26 * ss(.6, 1., t) * g; h += .0022 * g
    elif mat == 'skin' and name in ('abs', 'arm', 'armm'):  # da rám, hình xăm dây tre vàng sáng
        return None
    elif mat == 'lua5': # lụa ngọc gấu vàng
        w = vn(np.stack([uv[:, 0] * 34, uv[:, 1] * 7, z + 3], 1)); c = NGOC(.16 + .36 * w); ro = .55 * one; h += .0034 * w; l = ss(.45, .2, np.abs(((uv[:, 0] - uv[:, 1]) / .030) % 1 - .5)) * ss(.45, .2, np.abs(((uv[:, 0] + uv[:, 1]) / .030) % 1 - .5)); c = mix(c, VANG(.7), l * .55); me = .5 * l
    else: return None
    return c, ro, me, em, h

def latre(P, W, up, n=7, tip=.03, gap=.28):  # một lá tre: sống P, rộng W, gập dọc gân; uv mét, u=0 ở gân
    C0 = spline([A(*q) for q in P], n); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C0, axis=0), axis=1))]; T = np.gradient(C0, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; B = np.cross(T, A(*up)); B /= np.linalg.norm(B, axis=1)[:, None]; N = np.cross(B, T); t = L / L[-1]; w = W * np.interp(t, [0, .08, .30, .55, .80, 1], [.22, .55, 1., .92, .52, tip]); V, uv, F = [], [], []
    for s_ in (-1, 0, 1): V += list(C0 + B * (s_ * w)[:, None] + N * (abs(s_) * w * gap)[:, None]); uv += [(s_ * a, b) for a, b in zip(w, L)]
    m = len(C0)
    for k in (0, 1): F += [(k * m + i, k * m + i + 1, (k + 1) * m + i + 1, (k + 1) * m + i) for i in range(m - 1)]
    return M(np.array(V), F, np.array(uv)).sure().rim(.0035)

def make():
    s = Cu('giong'); add, cu, rest = s.add, s.cu, s.rest; rng = np.random.default_rng(3); J = rng.uniform(-1, 1, 99)
    # ---------- Người ----------
    s.mat(17); cu('rang', [40, 41], 'skin', .3); cu('eye', 64, 'eye', 1.5, crease=180); eye = s.lay(64)[0].V.mean(0); eye = A(abs(eye[0]), eye[1], eye[2]); cu('brow', 62, 'toctre', 1.0, smart=False); cu('abs', 2, 'skin', .9, (0, 0)); cu('arm', 95, 'skin', .7); cu('hand', [101, 103], 'skin', .8, crease=180); cu('thigh', 60, 'skin', .5)
    cu('scalp', 13, 'toctre', .5, smart=False, crease=180)
    for k, i in enumerate((39, 23, 53, 49, 25, 58, 33, 59, 26)): cu(f'up{k}', i, 'toctre', .5, smart=False, crease=180)
    for k, i in enumerate((24, 55, 56, 51, 44, 31, 43, 48, 9, 16, 8)): cu(f'pl{k}', i, 'toctre', .6, smart=False, crease=180)
    s.used |= {47, 28, 35, 7, 27, 50}
    # ---------- Mũ: vành vàng, tán măng xoè như vầng hào quang ----------
    cu('band', 21, 'ngoc', 1.0, (0, 0), .1); cu('bandT', [15, 22], 'vangtre', .8, smart=False); cu('tie', [34, 32], 'vangtre', .8, smart=False); cu('cheek', 70, 'ngoc', 1.0); cu('cheekT', 75, 'vangtre', .7, smart=False); cu('gem', 45, 'ngocsang', 1.5); s.used.add(38)
    sec = [(np.cos(a), np.sin(a) * .72) for a in np.linspace(0, 2 * np.pi, 7)[:-1]]
    for k, (a, l, r) in enumerate(((0, .205, .024), (.52, .165, .021), (-.52, .165, .021), (1.02, .150, .020), (-1.02, .150, .020), (1.52, .135, .018), (-1.52, .135, .018))):
        d0 = A(np.sin(a) * .112, 1.945, .020 + np.cos(a) * .135); d = unit(A(np.sin(a) * .50, 1., .12 * np.cos(a) - .05)); add(f'mang{k}', sweep([d0, d0 + d * l * .32 + A(np.sin(a) * .010, 0, .006), d0 + d * l * .66 + A(np.sin(a) * .012, 0, .004), d0 + d * l], sec, size=lambda t, r=r: (r * np.interp(t, [0, .25, .6, 1], [.80, 1.0, .66, .04]),) * 2, up=(0, 0, 1)), 'mang', 'head', dens=1.25, crease=40)
    for k, (a, l) in enumerate(((.26, .13), (-.26, .13), (1.28, .15), (-1.28, .15))): d0 = A(np.sin(a) * .116, 1.930, .020 + np.cos(a) * .140); add(f'ladau{k}', latre([d0, d0 + A(np.sin(a) * .05, l * .45, .030), d0 + A(np.sin(a) * .13, l * .78, .030), d0 + A(np.sin(a) * .22, l * .86, .000)], .020, (np.sin(a), .3, np.cos(a)), 5), 'lab', 'head', dens=1.1, crease=180)
    # ---------- Thân ----------
    cu('cuirass', 1, 'nga', 1.2, (0, 0)); cu('cuirassT', [3, 0, 94], 'vangtre', .75, smart=False); cu('pec', 63, 'nga', 1.25); cu('pecT', 61, 'vangtre', .8, smart=False); cu('collar', 11, 'ngoc', .9, (0, 0), .11); cu('collarT', [10, 12], 'vangtre', .7, smart=False); cu('belt', 4, 'ngoc', .9, (0, 0), .2); cu('beltT', [5, 6], 'vangtre', .7, smart=False); cu('buckle', 29, 'vangtre', 1.1); cu('buckleG', 30, 'ngocsang', 1.1)
    m0 = A(0, 1.50, .196); add('tamngoc', ball((.026, .034, .016), 10, 7, m0), 'ngocsang', 'chest', dens=1.3)
    for k, e in enumerate((-1, 1)):  # hai lá ôm hai bên ngực
        add(f'langu{k}', latre([m0 + A(e * .018, .006, 0), m0 + A(e * .085, .050, .006), m0 + A(e * .170, .074, -.038), m0 + A(e * .235, .120, -.110)], .026, (0, 0, 1), 7), 'lab', 'chest', dens=1.1, crease=180); add(f'langub{k}', latre([m0 + A(e * .012, -.018, 0), m0 + A(e * .030, -.075, .010), m0 + A(e * .020, -.150, -.004)], .016, (0, 0, 1), 5), 'lab', 'chest', dens=1.0, crease=180)
    for n, p, t, p2, t2 in (('plF', 19, 14, 20, 18), ('plA', 72, 69, 73, 74), ('plB', 82, 83, 84, 85), ('plC', 54, 46, 57, 52)): cu(n, p, 'ngoc', .8, (0, 0), .2); cu(n + 'T', t, 'vangtre', .6, smart=False); cu(n + 'u', p2, 'nga', .9, (0, 0), .2); cu(n + 'uT', t2, 'vangtre', .6, smart=False)
    cu('pants', 37, 'lua5', .5, (.12, 0), .09); cu('pantsT', 36, 'vangtre', .5, smart=False)
    for k, (X, l, n) in enumerate(((.100, .31, 'plA'), (.205, .26, 'plB'))): add(f'lavay{k}', latre([A(X * .85, 1.05, .170 - .35 * X), A(X * 1.05, .98, .215 - .30 * X), A(X * 1.28, .86, .220 - .24 * X), A(X * 1.55, 1.05 - l, .170 - .15 * X)], .034, (.3, .1, 1), 6), 'lab', n + 'L', mirror=True, dens=.9, crease=180)
    # ---------- Đôi cánh lá tre sau vai ----------
    for k, (X, top, out_, W) in enumerate(((.035, .74, .20, .046), (.055, .66, .42, .050), (.075, .50, .60, .050), (.090, .30, .68, .046), (.095, .08, .62, .040), (.085, -.14, .46, .034))):
        P0 = A(X, 1.47 - .022 * k, -.165); add(f'canh{k}', latre([P0, P0 + A(out_ * .22, top * .30 + .03, -.085), P0 + A(out_ * .58, top * .72 + .05, -.130), P0 + A(out_ * 1.0, top * 1.0, -.110)], W, (0, .05, -1), 8, gap=.34), 'la', 'chest', mirror=True, dens=1.0, crease=180)
    add('gocla', ball((.060, .095, .034), 10, 6, A(0, 1.43, -.172)), 'ngoc', 'chest', dens=.9); add('goclaG', ball((.030, .044, .024), 8, 6, A(0, 1.43, -.198)), 'ngocsang', 'chest', dens=1.0)
    # ---------- Tay, vai ----------
    cu('pau', 92, 'ngavai', 1.1); cu('pau1', 90, 'ngocvai', 1.0); cu('pau2', 86, 'ngocvai', .9); cu('pauT', [89, 91, 87, 88], 'vangtre', .6, smart=False); cu('pauG', 93, 'vangtre', .7, smart=False); cu('armlet', 96, 'vangtre', .8, smart=False); cu('bracer', 98, 'ngatay', 1.1, smart=False); cu('bracerT', 99, 'vangtre', .7, smart=False); cu('bracerG', [100, 102] if 102 < s.n else 100, 'ngocsang', .9)
    for k, (Y, Z_, l, a) in enumerate(((1.700, .055, .30, .35), (1.715, -.045, .36, -.10), (1.660, -.125, .28, -.55))): P0 = A(.300, Y - .03, Z_); add(f'lavai{k}', latre([P0, P0 + A(.085, .10, a * .05), P0 + A(.185, l * .62, a * .15), P0 + A(.250, l * .98, a * .30)], .036, (1, -.6, 0), 6, gap=.34), 'lab', 'pauL', mirror=True, dens=1.0, crease=180)
    # ---------- Chân ----------
    cu('greave', 66, 'ngachan', 1.05, (.13, -.01), .06); cu('greaveT', [65, 71, 67, 78], 'vangtre', .6, smart=False); cu('ridge', 81, 'vangtre', .7, smart=False); cu('knee', 68, 'mang', 1.1); cu('kneeG', 80, 'ngocsang', 1.0); cu('boot', 79, 'leather', .6); cu('toe', 77, 'ngoc', .8); cu('heel', 76, 'ngoc', .6)
    # ---------- Giáo: một cây tre ngà, lưỡi lá ----------
    O = A(1.5, 0, 0); prof = []; nut = np.arange(-.68, 2.05, .17)
    for q in nut: prof += [(.0205, q - .010), (.0262, q), (.0205, q + .010), (.0188, q + .085)]
    prof = [(.0200, -.70)] + prof + [(.0150, 2.07), (.0002, 2.20)]; add('can', lathe(prof[::-1], 7).at(None, O), 'caytre', 'hold', dens=.55, crease=60); s.used |= {119, 115, 114, 116, 112, 113, 111, 117, 107, 125, 108, 123, 121, 106, 120, 122, 104, 124, 110}; cu('grip', 118, 'wrap', .8, smart=False, f=lambda V: O * A(1, 0, 0) + A(0, 1, 0) * V + (V - O) * A(1.18, 0, 1.18))
    cu('blade', 105, 'luoinga', 1.35); cu('blcol', 109, 'mang', 1.0)
    for k in range(6): a = k / 6 * 2 * np.pi + .3; d = A(np.sin(a), 0, np.cos(a)); add(f'lagiao{k}', latre([O + A(0, -.60, 0) + d * .022, O + A(0, -.68, 0) + d * .070, O + A(0, -.80, 0) + d * (.115 if abs(d[0]) > .5 else .085), O + A(0, -.94 - .04 * (k % 2), 0) + d * (.150 if abs(d[0]) > .5 else .075)], .024, d, 5), 'lab', 'hold', dens=.95, crease=180)
    for k, (Y, a) in enumerate(((.17, 1.2), (.85, 3.0), (1.53, 5.1))):
        for e in (-.5, .6): d = A(np.sin(a + e), 0, np.cos(a + e)); P0 = O + A(0, Y, 0) + d * .02; add(f'lacan{k}{e}', latre([P0, P0 + d * .055 + A(0, .045, 0), P0 + d * .13 + A(0, .070, 0), P0 + d * .19 + A(0, .050, 0)], .014, (0, 1, 0), 4), 'lab', 'hold', dens=.7, crease=180)
    # ---------- Bó tre lúc cưỡi ngựa ----------
    for k, i in enumerate((138, 160, 162, 163, 167, 144, 145)): cu(f'bam{k}', i, 'caytre', .4, smart=False)
    cu('bamT', [147, 151, 150], 'vangtre', .5, smart=False)
    for k, i in enumerate((126, 127, 159, 157, 161, 164, 166, 129, 135, 136, 128, 142, 140, 148, 152, 174, 175, 173)): cu(f'bla{k}', i, 'lab', .4, smart=False, crease=180)
    s.used |= {i for i in range(126, s.n)}; left = s.con(); print('chưa dùng:', left)
    return s.ve(eye, dict(aomin=.34, hot=1, skin=((.56, .300, .170), (.72, .43, .28)), iris=((.05, .60, .16), (.75, 1., .35)), eyeglow=.9, trouser=((.006, .030, .018), (.030, .090, .050)), leather=((.060, .032, .014), (.22, .125, .055)), wrap=((.010, .070, .030), (.060, .26, .10)), marks=None), to=to)
