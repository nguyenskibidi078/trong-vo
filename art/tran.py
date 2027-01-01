"""Chằn Tinh hiện nguyên hình: đầu trăn khổng lồ. Chỉ nặn đầu và một khúc cổ, thân dài ngoằng thì game tự vẽ bằng ống uốn (src/view/tran.js).
Cùng xương đầu và xương hàm với chan.py. Chạy: python bake.py tran <thư mục ra>"""
import chan
from chan import *

t = lambda *v: tuple(HB0 + A(*v))
def tren(P):  # sọ, hàm trên và khúc cổ
    Q = P.copy(); Q[..., 0] = np.abs(P[..., 0]); E = lambda c, r, R=None: ell(Q, t(*c), r, R); K = lambda a, b, ra, rb: cap(Q, t(*a), t(*b), ra, rb)
    d = join(Q, [(E((0, .050, -.02), (.165, .085, .170)), .04), (E((.105, .015, -.055), (.090, .085, .135)), .045), (E((0, .052, .130), (.112, .064, .170)), .05), (E((0, .040, .245), (.090, .050, .100)), .04), (K((.046, .096, .215), (.112, .118, .045), .016, .030), .022), (K((.112, .118, .045), (.128, .085, -.060), .030, .030), .03), (E((.036, .072, .300), (.030, .022, .032)), .018),
                 (K((0, .010, -.08), (0, -.020, -.46), .142, .163), .07)])
    d = d + .020 * np.exp(-(((Q - A(*t(.118, .070, .118))) / A(.030, .022, .032)) ** 2).sum(-1))  # hốc mắt
    d = np.maximum(d, -ell(Q, t(.044, .078, .338), (.010, .008, .018)))
    for i in range(5): d = np.maximum(d, -ell(Q, t(.094 - .008 * i, .018, .165 + .030 * i), (.012, .009, .009)))  # hố dò nhiệt dọc môi trên
    d = np.maximum(d, -np.maximum(ell(Q, t(0, -.030, .140), (.098, .052, .225)), t(0, 0, -.045)[2] - Q[..., 2])); return d
def duoi(P):
    Q = P.copy(); Q[..., 0] = np.abs(P[..., 0]); E = lambda c, r: ell(Q, t(*c), r); K = lambda a, b, ra, rb: cap(Q, t(*a), t(*b), ra, rb)
    d = join(Q, [(K((.108, -.040, -.060), (.052, -.060, .255), .040, .028), .03), (E((0, -.082, .080), (.112, .032, .200)), .035), (E((0, -.062, .262), (.066, .030, .058)), .025), (E((.090, -.055, -.060), (.060, .050, .080)), .03)]); return np.maximum(d, -E((0, -.022, .135), (.090, .052, .190)))

def da(H):
    def f(p, uv, n, ao, near, edge, name):
        k = len(p); one = np.ones(k, np.float32); o = p - HB0.astype(np.float32); q = np.stack([np.abs(o[:, 0]), o[:, 1], o[:, 2]], 1); big = fbm(q * 7 + 2, 3); fine = fbm(q * 60, 2); under = ss(.1, .75, -n[:, 1]) * ss(.0, -.05, q[:, 1]) * ss(.20, .10, q[:, 0])
        w = C(1, 1, 1) * (fbm(q * 8 + 3, 2) * .05)[:, None]; _, e, i, _ = cells(q * C(1, .9, .8) + w, .125, 2); net = ss(.16, .05, e); gold = ss(.30, .19, e) * (1 - net)
        c = mix(C(.022, .036, .016), C(.110, .125, .038), ss(.2, .9, big * .7 + .5 * i)); c = mix(c, C(.185, .155, .048), ss(.45, .75, e) * .55); c = mix(c, C(.600, .380, .070), gold * .9); c = mix(c, C(.006, .009, .007), net * .96)
        band = np.exp(-((q[:, 1] - .060 + .10 * (q[:, 2] - .12)) / .020) ** 2) * ss(.06, .10, q[:, 0]); c = mix(c, C(.010, .008, .007), band * .85)  # vệt đen chạy qua mắt như trăn thật
        d1, d2, j, _ = cells(q, .0165, 5); D1, D2, J, _ = cells(q, .040, 9); top = ss(.35, .8, n[:, 1]) * ss(-.02, .06, q[:, 2]); h = mix(.0018 * ss(0, .35, d2) * (1 - .55 * d1), .0038 * ss(0, .25, D2), top); ed = mix(ss(.22, .05, d2), ss(.14, .03, D2), top); c = c * (.72 + .56 * mix(j, J, top))[:, None] * (1 - .55 * ed)[:, None]
        s_ = np.abs((q[:, 2] / .036) % 1 - .5) * 2; bar = ss(.82, .97, s_); pale = mix(C(.42, .30, .13), C(.78, .66, .38), ss(.2, .8, big)); c = mix(c, pale * (1 - .6 * bar)[:, None] * (.85 + .3 * fine)[:, None], under); h = mix(h, .004 * (1 - s_ ** 4), under)
        lip = np.exp(-((q[:, 1] - (.000 if name == 'dau' else -.035)) / .013) ** 2) * ss(.02, .10, q[:, 2]); c = mix(c, C(.30, .050, .030), lip * .7)
        inside = ss(.0, .4, -(n * (q - C(0, -.025, .13)) * np.sign(np.stack([o[:, 0], one, one], 1))).sum(1) / .05) * (q[:, 2] > -.05) * (q[:, 0] < .105) * (np.abs(q[:, 1] + .03) < .065); c = mix(c, mix(C(.22, .014, .020), C(.50, .10, .09), fine), inside); h = h * (1 - inside); eye = np.exp(-(((q - C(.118, .070, .118)) / C(.034, .028, .036)) ** 2).sum(1)); c = mix(c, C(.012, .006, .006), eye * .9); c = mix(c, C(.05, .035, .015), .6 * ss(.80, .25, near) * (1 - inside))
        return c.astype(np.float32), .44 + .2 * fine - .12 * ed - .22 * inside, .10 * one, np.zeros(k, np.float32), h
    return f
def mat(H):  # mắt nhìn sang bên, con ngươi khe dọc
    def f(p, uv, n, ao, near, edge, name):
        k = len(p); d = p - H['eye'].astype(np.float32); X, Y = d[:, 2], d[:, 1]; r = np.hypot(X, Y); s = vn(np.stack([np.arctan2(Y, X) * 9, r * 260, r], 1)); c = mix(C(.98, .66, .07), C(.85, .12, .01), ss(.003, .0195, r + .004 * s)); c = mix(c, C(.08, .02, .01), ss(.0200, .0235, r)); slit = ss(.0058, .0034, np.abs(X) + .0004 / np.maximum(.0195 - np.abs(Y), .0009) * .8); c = mix(c, C(.004, .002, .002), slit); hi = ss(.0045, .002, np.hypot(X - .007, Y - .009)) * .9; c = mix(c, C(1, .95, .8), hi)
        return c.astype(np.float32), .08 * np.ones(k, np.float32), np.zeros(k, np.float32), (np.clip(.42 * ss(.0230, .0170, r) * (1 - slit) + hi, 0, 1)).astype(np.float32), np.zeros(k, np.float32)
    return f

def make():
    s = Yeu(); add = s.add; half = lambda m: m.clip(lambda V: V[:, 0] + 1e-9); T = lambda *v: A(*t(*v)); s.eye = T(.121, .072, .122); step = STEP * .62
    lo, hi = t(-.06, -.24, -.46), t(.24, .20, .36); md, mh = mesh(tren, lo, hi, step), mesh(duoi, lo, hi, step)
    add('dau', s.cyl(half(md), r=.15) if False else half(md), 'da', 'head', mirror=True, dens=1.5, lod=.30, uv='smart', src=md); add('ham', half(mh), 'da', 'jaw', mirror=True, dens=1.3, lod=.28, uv='smart', src=mh)
    add('eye', ball(.0245, 14, 10, (0, 0, 0)).at(rot((0, 1, 0), 78), s.eye), 'mat', 'head', mirror=True, dens=1.6)
    add('nanhT', nanh(T(.058, .018, .262), T(.064, -.060, .282), T(.058, -.128, .252), .0165, 10), 'nga', 'head', mirror=True, dens=1.2); add('nanhT2', nanh(T(.030, .010, .290), T(.033, -.030, .304), T(.030, -.066, .290), .0110, 7), 'nga', 'head', mirror=True)
    for i in range(7): z = .215 - .034 * i; x = .066 + .0052 * i; L = .046 - .002 * i; add(f'rt{i}', nanh(T(x, .008, z), T(x + .003, -.018, z + .006), T(x, .008 - L, z - .006), .0085, 5), 'nga', 'head', mirror=True)
    add('nanhD', nanh(T(.044, -.052, .262), T(.050, .000, .276), T(.046, .046, .258), .0125, 8), 'nga', 'jaw', mirror=True, dens=1.1)
    for i in range(6): z = .222 - .036 * i; x = .058 + .0062 * i; add(f'rd{i}', nanh(T(x, -.052, z), T(x + .003, -.030, z + .005), T(x, -.010, z - .005), .0080, 5), 'nga', 'jaw', mirror=True)
    P = spline([T(0, -.062, .02), T(0, -.040, .16), T(0, -.030, .28), T(0, -.046, .36)], 12); add('luoi', sweep(P, ngon(8, 1), size=lambda u: (.026 * (1 - .55 * u), .008 * (1 - .4 * u)), up=(0, 1, 0)), 'luoi', 'jaw', dens=.8)
    add('cheL', sweep(spline([T(.004, -.046, .355), T(.022, -.050, .400), T(.044, -.036, .440)], 7), ngon(6, 1), size=lambda u: (.011 * max(.08, 1 - u), .005 * max(.08, 1 - u)), up=(0, 1, 0)), 'luoi', 'jaw', mirror=True, dens=.7)
    V = md.V; mid = V[np.abs(V[:, 0]) < .012]
    def gai(c, n, L, w, lean, nm, bone='head', mir=False):
        n = unit(n); e = A(0, -.1, -1); sec = [(np.cos(a) * .24, np.sin(a)) for a in np.linspace(0, 2 * np.pi, 7, endpoint=False)]; P = spline([c - n * L * .18, c + n * L * .45 + e * L * lean * .25, c + n * L * .92 + e * L * lean], 6); m = sweep(P, sec, size=lambda u: (w * max(.03, (1 - u) ** .8), w * max(.03, (1 - u) ** .9)), up=e); m.uv = np.stack([m.uv[:, 0], m.uv[:, 1] / m.uv[:, 1].max()], 1); add(nm, m, 'vay', bone, mirror=mir, dens=.9)
    for i, (z, L) in enumerate(((.20, .030), (.145, .048), (.085, .070), (.020, .095), (-.055, .115), (-.140, .125), (-.230, .120), (-.325, .115), (-.415, .110))):
        k = mid[np.abs(mid[:, 2] - t(0, 0, z)[2]) < .012]; c = k[k[:, 1].argmax()] * A(0, 1, 1); gai(c, A(0, 1, -.35), L, L * .46, .75, f'mao{i}')
    for i, (x, y, z, L) in enumerate(((.118, .125, .035, .120), (.150, .070, -.075, .100), (.158, .020, -.120, .075))): gai(T(x, y, z), A(.9 - .25 * (i == 0), .75 - .35 * i, -.5), L, L * .32, .55, f'sung{i}', mir=True)
    s.ex['jaw'] = (T(0, -.015, -.070), T(0, -.060, .200)); s.ex['co'] = (T(0, -.020, -.40), T(0, -.020, -.50))
    for sd, sg in (('L', 1), ('R', -1)):
        m_ = lambda v: A(v[0] * sg, v[1], v[2]); s.ex['pau' + sd] = (m_(SH), m_(SH + A(.14, -.07, 0))); s.ex['knee' + sd] = (m_(KN), m_(KN - A(0, .11, 0)))
        for n in ('brow', 'lid'): s.ex[n + sd] = (m_(s.eye), m_(s.eye + A(0, 0, .03)))
    s.ex['hold'] = (s.O, s.O + A(0, -.3, 0)); R = s.done(pal=dict()); luoi = lambda H: lambda p, uv, n, ao, near, edge, name: (mix(C(.20, .008, .014), C(.05, .004, .010), ss(.33, .42, p[:, 2] - HB0[2])).astype(np.float32), .3 * np.ones(len(p), np.float32), np.zeros(len(p), np.float32), np.zeros(len(p), np.float32), np.zeros(len(p), np.float32))
    R['to'] = dict(da=da(R), vay=chan.vay(R), nga=chan.nga(R), mat=mat(R), luoi=luoi(R)); return R
