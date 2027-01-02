"""Chằn Tinh, trùm của chế độ đấu trùm: thân nặn bằng trường khoảng cách chứ không dùng lưới người, da trăn gấm, hàm dưới chìa nanh, sống lưng dựng vảy, tay cầm chùy gỗ lim bọc đồng.
Nặn theo khổ tướng thường rồi game phóng to lên. Chạy: python bake.py chan <thư mục ra>"""
import os
from common import *
from paint import cells, fbm, mix, C, vn
from skimage.measure import marching_cubes
STEP = float(os.environ.get('BUOC', .0095))

# ---------- Trường khoảng cách ----------
smin = lambda a, b, k: np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)
def ell(P, c, r, R=None):
    q = P - A(*c).astype(np.float32); q = q if R is None else q @ np.array(R, np.float32); r = np.array(r, np.float32); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cap(P, a, b, ra, rb=None):
    a, b = A(*a).astype(np.float32), A(*b).astype(np.float32); d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + ((ra if rb is None else rb) - ra) * t)
def join(P, L, d=None):  # L: [(khoảng cách, độ hoà)]
    for v, k in L: d = v if d is None else smin(d, v, k)
    return d
def mesh(f, lo, hi, step=STEP):
    ax = [np.arange(a, b + step, step, dtype=np.float32) for a, b in zip(lo, hi)]; n = [len(q) for q in ax]; X, Y = np.meshgrid(ax[1], ax[2], indexing='ij'); D = np.empty(n, np.float32)
    for i, v in enumerate(ax[0]): D[i] = f(np.stack([np.full_like(X, v), X, Y], -1))
    V, F, _, _ = marching_cubes(D, 0.0, spacing=(step,) * 3); V = V + A(*lo); m = M(V, F); n_ = np.zeros(3)
    p = V[F]; vol = (np.cross(p[:, 0], p[:, 1]) * p[:, 2]).sum(); return (m if vol > 0 else m.flip()).sure()

S = dict(hip=.86, neck=.64, shoulder=.40, shoulderY=.50, upper=.40, fore=.37, thigh=.37, shin=.37)
SH = A(.40, 1.36, 0); EL = SH + unit(A(.62, -.78, -.05)) * .40; FD = unit(A(.36, -.88, .30)); WR = EL + FD * .35  # vai, khuỷu, cổ tay
HF = unit(FD + A(0, 0, .05)); HA = unit(np.cross(A(1, 0, .25), HF)); HA = HA if HA[2] > 0 else -HA; HN = np.cross(HA, HF); HN = HN if HN[0] < 0 else -HN  # hướng ngón, trục ngang bàn tay về phía ngón cái, hướng lòng bàn tay
TH, KN, AN = A(.118, .83, 0), A(.140, .46, .015), A(.150, .095, -.030); HB0 = A(0, 1.50, .17)
hq = lambda *v: tuple(HB0 + A(*v) * 1.34)  # điểm trên đầu, số đo theo đầu cỡ thường

def than(P):
    E, K = lambda *a: ell(P, *a), lambda *a: cap(P, *a); Q = np.abs(P); mid = lambda a, b, t: a + (b - a) * t
    d = join(P, [(E((0, .88, -.01), (.205, .130, .165)), .05), (E((0, 1.035, .060), (.240, .190, .215)), .09), (E((0, 1.250, -.005), (.290, .195, .200)), .09), (E((0, 1.400, -.120), (.250, .160, .165)), .07), (E((.140, 1.285, .140), (.150, .092, .080), rot((0, 0, 1), -16)), .022),
                 (K((0, 1.440, -.02), (.34, 1.420, -.02), .100, .088), .06), (K((.255, 1.28, -.09), (.14, 1.00, -.07), .092, .046), .032), (E((.205, 1.13, .050), (.052, .080, .100)), .030), (K((0, 1.40, .0), (0, 1.53, .15), .150, .128), .07)])
    a = join(P, [(E(SH + A(.036, .018, 0), (.150, .158, .148), rot((0, 0, 1), 30)), .05), (K(SH, EL, .098, .074), .05), (E(mid(SH, EL, .50) + A(-.004, .012, .040), (.070, .112, .068), rot((0, 0, 1), 38)), .020), (E(mid(SH, EL, .50) + A(.024, .0, -.050), (.072, .128, .062), rot((0, 0, 1), 38)), .030), (E(EL + A(.012, .004, -.040), (.040, .045, .040)), .03)])
    a = join(P, [(K(EL, WR, .084, .070), .05), (E(mid(EL, WR, .30) + A(.026, 0, .006), (.098, .155, .096), rot((0, 0, 1), 20)), .04), (E(mid(EL, WR, .32) + A(-.034, 0, .030), (.066, .140, .070), rot((0, 0, 1), 20)), .018)], a)
    pc = WR + HF * .070; B = np.stack([HA, HF, np.cross(HA, HF)], 1); h = ell(P, pc, (.072, .080, .040), B)
    for i, (o, L) in enumerate(((.050, .078), (.004, .088), (-.044, .078))):  # ba ngón to, mỗi ngón hai đốt
        r0 = WR + HF * .125 + HA * o; r1 = r0 + unit(HF + HN * .30 + HA * o * 2.2) * L; r2 = r1 + unit(HF + HN * .95) * L * .78; h = join(P, [(K(r0, r1, .0275, .0245), .018), (K(r1, r2, .0255, .0190), .010), (E(r1 - HN * .010, (.024,) * 3), .012)], h)
    t0 = WR + HF * .045 + HA * .050; t1 = t0 + unit(HA * .9 + HF * .6 + HN * .35) * .070; t2 = t1 + unit(HF + HN * .35 + HA * .25) * .058; h = join(P, [(K(t0, t1, .032, .026), .022), (K(t1, t2, .026, .019), .010)], h)
    a = smin(a, h, .030); d = smin(d, a, .050)
    g = join(P, [(K(TH, KN, .128, .086), .05), (E(mid(TH, KN, .45) + A(.030, 0, .035), (.090, .165, .088)), .022), (E(mid(TH, KN, .55) + A(-.045, 0, .030), (.055, .120, .060)), .022), (E(KN + A(0, .010, .050), (.052, .056, .040)), .03), (K(KN, AN, .080, .056), .05), (E(mid(KN, AN, .33) + A(.006, 0, -.045), (.066, .115, .060)), .04)])
    f = join(P, [(E((.155, .040, .030), (.078, .050, .115)), .03), (E((.150, .038, -.065), (.056, .046, .050)), .03)])
    for o, zz in ((-.050, .150), (.004, .172), (.056, .150)): f = smin(f, K((.158 + o * .7, .044, .070), (.160 + o * 1.15, .028, zz), .036, .025), .016)
    g = smin(g, f, .045); d = smin(d, g, .055)
    # nếp da: rãnh giữa ngực, rãnh dưới ngực, ngấn bụng
    d = d + .012 * np.exp(-(Q[..., 0] / .020) ** 2) * ss(1.10, 1.24, P[..., 1]) * ss(1.44, 1.34, P[..., 1]) * ss(0, .08, P[..., 2])
    for yy, kk in ((1.145, .010), (1.050, .007), (.965, .007)): d = d + kk * np.exp(-((P[..., 1] - yy + .035 * (Q[..., 0] / .2) ** 2) / .011) ** 2) * ss(.02, .10, P[..., 2]) * ss(.26, .14, Q[..., 0])
    d = d + .009 * np.exp(-((P[..., 1] - 1.215 + .10 * Q[..., 0] - .05 * (Q[..., 0] / .2) ** 2) / .012) ** 2) * ss(.03, .10, P[..., 2]) * ss(.27, .20, Q[..., 0]) * ss(.01, .05, Q[..., 0])
    d = d + .014 * np.exp(-(Q[..., 0] / .016) ** 2) * ss(.02, -.05, P[..., 2]) * ss(.9, 1.0, P[..., 1])
    return np.maximum(d, -P[..., 1] + .002)

def dau(P):  # hộp sọ và hàm trên
    E = lambda c, r, R=None: ell(P, hq(*c), [q * 1.34 for q in r], R); K = lambda a, b, ra, rb: cap(P, hq(*a), hq(*b), ra * 1.34, rb * 1.34); Q = P.copy(); g = lambda d, k: np.maximum(d, -k)
    d = join(P, [(E((0, .085, .020), (.098, .090, .115)), .03), (E((0, .020, .010), (.088, .070, .080)), .05), (K((.006, .101, .146), (.076, .127, .096), .0205, .0235), .014), (E((0, .046, .135), (.066, .034, .062)), .030), (E((.066, .060, .088), (.034, .030, .044)), .022), (E((0, .080, .172), (.030, .022, .026)), .016), (E((.021, .071, .176), (.016, .014, .017)), .010), (K((0, .150, .06), (0, .165, -.04), .030, .030), .04)])
    d = np.maximum(d, -(ell(P, hq(.041, .0905, .140), (.0235 * 1.34, .0170 * 1.34, .030 * 1.34)))) if False else d + .016 * np.exp(-(((P - A(*hq(.041, .088, .136))) / (A(.026, .015, .030) * 1.34)) ** 2).sum(-1))
    d = np.maximum(d, -(E((.018, .070, .196), (.0085, .0070, .016)))); d = np.maximum(d, -E((0, -.006, .115), (.056, .034, .085)))  # lỗ mũi, lòng miệng trên
    for k, yy in enumerate((.096, .108)): d = d + .004 * np.exp(-((P[..., 1] - hq(0, yy + .0, 0)[1] - .10 * np.abs(P[..., 0])) / .0048) ** 2) * (P[..., 2] > hq(0, 0, .150)[2]) * np.exp(-(P[..., 0] / .05) ** 2)  # nếp nhăn sống mũi
    ear = cap(P, hq(.088, .078, .020), hq(.168, .118, -.045), .020 * 1.34, .003); ear2 = cap(P, hq(.088, .066, .020), hq(.150, .060, -.050), .018 * 1.34, .003); return smin(smin(d, ear, .014), ear2, .018)
def ham(P):  # hàm dưới chìa hẳn ra trước
    E = lambda c, r, R=None: ell(P, hq(*c), [q * 1.34 for q in r], R); K = lambda a, b, ra, rb: cap(P, hq(*a), hq(*b), ra * 1.34, rb * 1.34)
    d = join(P, [(K((.072, .030, .045), (.064, -.022, .110), .034, .031), .02), (K((.064, -.022, .110), (0, -.026, .172), .031, .029), .025), (E((0, -.045, .100), (.060, .024, .075)), .03), (E((0, -.030, .185), (.030, .024, .018)), .02)])
    return np.maximum(d, -E((0, .012, .105), (.050, .042, .066)))

def nanh(a, b, c, r, n=7, tip=.04): return sweep(spline([A(*a), A(*b), A(*c)], n), ngon(7, r), size=lambda t: (max(tip, 1 - t) ** .75, max(tip, 1 - t) ** .75), up=(1, 0, .2))

# ---------- Da trăn gấm ----------
def da(H):
    def f(p, uv, n, ao, near, edge, name):
        k = len(p); one = np.ones(k, np.float32); q = np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1); big = fbm(p * 6, 3); fine = fbm(p * 70, 2); grime = ss(.80, .25, near)
        front = ss(.10, .62, n[:, 2]) * ss(.245, .13, q[:, 0]) * ss(.80, .90, p[:, 1]) * ss(1.50, 1.38, p[:, 1]) * ss(-.02, .06, p[:, 2]) if name == 'than' else ss(1.495, 1.455, p[:, 1]) * ss(0, .6, -n[:, 1]) if name == 'ham' else 0 * one  # bụng và cằm: vảy bản ngang, nhạt màu
        w = C(1, 1, 1) * (fbm(q * 9 + 3, 2) * .05)[:, None]; _, e, i, _ = cells(q * C(1, .78, 1) + w, .118, 2); net = ss(.17, .05, e); gold = ss(.30, .19, e) * (1 - net); inn = ss(.45, .75, e)
        c = mix(C(.020, .034, .016), C(.105, .125, .040), ss(.2, .9, big * .7 + .5 * i)); c = mix(c, C(.170, .150, .048), inn * .55); c = mix(c, C(.560, .360, .070), gold * .85); c = mix(c, C(.006, .009, .007), net * .96)
        d1, d2, j, sl = cells(q, .0150, 5); D1, D2, J, _ = cells(q, .034, 9); large = np.clip(ss(.3, -.5, n[:, 2]) * ss(.95, 1.25, p[:, 1]) + ss(.45, .62, q[:, 0]) * .0, 0, 1) if name == 'than' else .25 * one  # lưng vảy to, bụng và khớp vảy nhỏ
        hs = mix(.0016 * ss(0, .35, d2) * (1 - .55 * d1), .0040 * ss(0, .30, D2) * (1 - .55 * D1), large); ed = mix(ss(.22, .05, d2), ss(.16, .03, D2), large); idv = mix(j, J, large)
        c = c * (.72 + .56 * idv)[:, None] * (1 - .55 * ed)[:, None]; pale = mix(C(.42, .30, .13), C(.78, .66, .38), ss(.2, .8, big)); v = (p[:, 1] + .22 * q[:, 0] ** 2 * 4) / .030; s_ = np.abs(v % 1 - .5) * 2; bar = ss(.80, .97, s_)
        c = mix(c, pale * (1 - .60 * bar)[:, None] * (.85 + .3 * fine)[:, None], front); h = mix(hs, .0042 * (1 - s_ ** 4), front); c = mix(c, C(.05, .035, .015), .70 * grime); red = ss(.55, .8, fbm(p * 11 + 5, 2)) * .25
        if name in ('dau', 'ham'):
            y0 = p[:, 1]; lip = np.exp(-((y0 - hq(0, .020 if name == 'dau' else .000, 0)[1]) / .012) ** 2) * ss(hq(0, 0, .03)[2], hq(0, 0, .09)[2], p[:, 2]); c = mix(c, C(.20, .045, .030), lip * .75); eye = np.exp(-(((q - C(*hq(.041, .088, .130))) / (C(.030, .022, .05) * 1.34)) ** 2).sum(1)); c = mix(c, C(.012, .006, .006), eye * .92)
            inside = ss(.0, .5, (n * (C(0, hq(0, .004, .10)[1], hq(0, 0, .105)[2]) - p * C(1, 1, 1))).sum(1) / .05) * (q[:, 0] < .078) * (np.abs(y0 - hq(0, .004, 0)[1]) < .06) * (p[:, 2] < hq(0, 0, .17)[2]) * (p[:, 2] > hq(0, 0, .03)[2]); c = mix(c, C(.16, .012, .016), inside); h = h * (1 - inside)
        ro = .46 + .22 * fine - .12 * ed + .12 * front; me = .10 * one; em = np.zeros(k, np.float32); return c.astype(np.float32), ro, me, em, h
    return f
def vay(H):
    def f(p, uv, n, ao, near, edge, name):
        k = len(p); v = uv[:, 1]; q = np.clip(v, 0, 1); s = vn(np.stack([uv[:, 0] * 30, v * 5, p[:, 2] * 4], 1)); c = mix(C(.030, .042, .020), C(.34, .25, .075), ss(.05, .75, q + .35 * (s - .5))); c = mix(c, C(.90, .74, .36), ss(.72, 1.02, q + .15 * (s - .5))); w = ss(.02, .12, 1 - edge); c = mix(c, C(.85, .68, .34), w * .5); return (c * (1 - .5 * ss(.7, .2, near))[:, None]).astype(np.float32), .42 + .2 * s, .08 * np.ones(k, np.float32), np.zeros(k, np.float32), .0035 * s
    return f
def nga(H):
    def f(p, uv, n, ao, near, edge, name):
        k = len(p); v = uv[:, 1]; q = np.clip(v / max(v.max(), 1e-5), 0, 1); s = vn(np.stack([uv[:, 0] * 180, v * 24, p[:, 0] * 9], 1)); c = mix(C(.22, .125, .045), C(.86, .76, .54), ss(.02, .45, q + .25 * (s - .5))); c = mix(c, C(.30, .18, .08), .35 * ss(.6, .8, s)); return c.astype(np.float32), .30 + .2 * s, np.zeros(k, np.float32), np.zeros(k, np.float32), .0012 * s
    return f

def mat(H):  # mắt trăn: tròng hổ phách cháy, con ngươi một khe dọc
    def f(p, uv, n, ao, near, edge, name):
        k = len(p); d = p - H['eye'].astype(np.float32); d[:, 0] = np.abs(p[:, 0]) - H['eye'][0]; X, Y = d[:, 0] + .003, d[:, 1]; r = np.hypot(X, Y); s = vn(np.stack([np.arctan2(Y, X) * 9, r * 400, r], 1)); c = mix(C(.95, .62, .06), C(.75, .10, .01), ss(.002, .0125, r + .003 * s)); c = mix(c, C(.10, .02, .01), ss(.0125, .0150, r)); slit = ss(.0034, .0020, np.abs(X) + .00016 / np.maximum(.0122 - np.abs(Y), .0006) * .8); c = mix(c, C(.004, .002, .002), slit); hi = ss(.0030, .0020, np.hypot(X - .004, Y - .005)); c = mix(c, C(1, 1, .9), hi)
        return c.astype(np.float32), .08 * np.ones(k, np.float32), np.zeros(k, np.float32), (np.clip(.95 * ss(.0145, .0110, r) * (1 - slit) + hi, 0, 1)).astype(np.float32), np.zeros(k, np.float32)
    return f

class Yeu(Hero):
    """Bộ xương cùng tên với tướng thường, da thì tự nặn: trọng số tính theo khoảng cách tới từng xương"""
    def __init__(s):
        s.S, s.h, s.sy, s.HY, s.ky, s.sx = S, S['hip'], S['hip'] + S['shoulderY'], HB0[1], KN[1], S['shoulder']; s.HB = A(0, s.HY, 0); s.out, s.ex, s.chains, s.meta = [], {}, [], {}
        B = {'hips': (A(0, .84, 0), A(0, .96, -.01)), 'spine': (A(0, .96, -.01), A(0, 1.13, -.03)), 'chest': (A(0, 1.13, -.03), A(0, 1.42, .02)), 'neck': (A(0, 1.42, .03), HB0), 'head': (HB0, HB0 + A(0, .25, 0))}
        kn = WR + HF * .125
        L = {'clav': (A(.08, 1.41, .01), SH), 'armT': (SH, EL), 'arm': (SH, EL), 'fore': (EL, WR), 'foreT': (EL, WR), 'hand': (WR, kn), 'thA': (WR + HF * .045 + HA * .050, WR + HF * .087 + HA * .113 + HN * .024), 'thB': (WR + HF * .087 + HA * .113 + HN * .024, WR + HF * .140 + HA * .128 + HN * .045), 'fiA': (kn, kn + unit(HF + HN * .30) * .082), 'fiB': (kn + unit(HF + HN * .30) * .082, kn + unit(HF + HN * .30) * .082 + unit(HF + HN * .95) * .066), 'thigh': (A(.105, .84, 0), KN), 'shin': (KN, AN), 'foot': (AN, A(.156, .030, .085)), 'toe': (A(.156, .030, .085), A(.160, .025, .185))}
        for k, (a, b) in L.items(): B[k + 'L'] = (a, b); B[k + 'R'] = (a * A(-1, 1, 1), b * A(-1, 1, 1))
        s.names = ['hips', 'spine', 'chest', 'neck', 'head'] + [b + q for q in 'LR' for b in L]; s.ix = {n: i for i, n in enumerate(s.names)}; s.rest = {k: [np.array(a, float), np.array(b, float)] for k, (a, b) in B.items()}
        s.palm = dict(a=HA, f=HF, n=HN, grip=WR + HF * .105 + HN * .046); s.eye = A(*hq(.041, .0855, .1265)); s.a1, s.e1, s.w1 = SH, EL, WR; s.fa = BD.frame(SH, EL, A(0, 0, 1)); s.ff = BD.frame(EL, WR, A(0, 0, 1)); s.L1, s.L2 = .40, .35; s.O = A(1.5, 1.0, 0); s.ex['hold'] = (s.O, s.O + A(0, -.3, 0)); s.sc = A(*hq(0, .09, .02))
        kit.REF[:] = [(A(0, .84, 0), HB0), *[(B[k][0] * A(q, 1, 1), B[k][1] * A(q, 1, 1)) for k in ('armL', 'foreL', 'handL', 'thighL', 'shinL', 'footL') for q in (1, -1)]]
        m = mesh(than, (-.060, -.01, -.30), (1.00, 1.66, .36)); m.W = s.can(m.V); s.skin = m; s.soft = m
    def can(s, V):
        R = {'hips': .17, 'spine': .19, 'chest': .22, 'neck': .13, 'head': .10, 'clavL': .11, 'armTL': .10, 'armL': .09, 'foreL': .09, 'foreTL': .065, 'handL': .050, 'thAL': .028, 'thBL': .022, 'fiAL': .030, 'fiBL': .022, 'thighL': .12, 'shinL': .075, 'footL': .05, 'toeL': .03}; W = np.zeros((len(V), len(s.names)))
        for n, r in R.items():
            a, b = s.rest[n]
            if n == 'armTL': b = a + (b - a) * .45
            if n == 'armL': a = a + (b - a) * .55
            if n == 'foreL': b = a + (b - a) * .45
            if n == 'foreTL': a = a + (b - a) * .55
            if n in ('fiAL', 'fiBL'): o = np.clip((V - a) @ HA, -.055, .055)[:, None] * HA  # một xương cho cả ba ngón
            else: o = 0
            Q = V - o; d = b - a; t = np.clip((Q - a) @ d / (d @ d), 0, 1); D = np.linalg.norm(Q - a - t[:, None] * d, axis=1); W[:, s.ix[n]] = 1 / (np.maximum(D / r, .05) ** 5)
        W[:, s.ix['clavL']] *= .5; far = V[:, 0] > .50; W[far][:, [s.ix[q] for q in ('hips', 'spine', 'chest')]] = 0; W[V[:, 1] > .78, s.ix['shinL']] = 0
        W /= W.sum(1, keepdims=True); k = V[:, 0] < .09; mid = ss(.0, .09, V[:, 0]); r = W[:, s.ix['thighL']] * (.5 + .5 * mid); W[:, s.ix['thighR']] += W[:, s.ix['thighL']] - r; W[:, s.ix['thighL']] = r; c = W[:, s.ix['clavL']] * (.5 + .5 * mid); W[:, s.ix['clavR']] += W[:, s.ix['clavL']] - c; W[:, s.ix['clavL']] = c; return W

def make():
    s = Yeu(); add = s.add; rng = np.random.default_rng(5); half = lambda m: m.clip(lambda V: V[:, 0] + 1e-9)
    add('than', s.cyl(half(s.skin), r=.25), 'da', 'body', src=s.skin, mirror=True, dens=1.0, lod=float(os.environ.get('LOD', .085)), uv='smart')
    lo, hi = hq(-.030, -.10, -.14), hq(.18, .21, .23); md, mh = mesh(dau, lo, hi, STEP * .55), mesh(ham, lo, hi, STEP * .55); add('dau', half(md), 'da', 'head', mirror=True, dens=1.9, lod=.16, uv='smart', src=md); add('ham', half(mh), 'da', 'jaw', mirror=True, src=mh, dens=1.9, lod=.16, uv='smart'); H = lambda *v: A(*hq(*v))
    add('eye', ball(.0200, 12, 8, s.eye), 'mat', 'head', mirror=True, dens=1.8)
    # ---------- Nanh, răng, vuốt ----------
    add('nanhD', nanh(H(.046, -.004, .150), H(.060, .040, .176), H(.058, .100, .172), .0155 * 1.34, 9), 'nga', 'jaw', mirror=True, dens=1.3); add('nanhD2', nanh(H(.060, -.002, .112), H(.070, .022, .124), H(.072, .048, .120), .0095 * 1.34), 'nga', 'jaw', mirror=True, dens=1.1)
    for i, (u, L) in enumerate(((.008, .020), (.023, .024))): add(f'rangD{i}', nanh(H(u, -.004, .168 - u * .5), H(u * 1.05, .008, .174 - u * .5), H(u * 1.05, -.004 + L, .172 - u * .5), .0075 * 1.34, 4), 'nga', 'jaw', mirror=True, dens=1.0)
    for i, (u, zz, L) in enumerate(((.012, .182, .020), (.032, .170, .036), (.050, .142, .022), (.058, .112, .020))): add(f'rangT{i}', nanh(H(u, .030, zz), H(u, .030 - L * .5, zz + .004), H(u, .030 - L, zz), .0080 * 1.34, 4), 'nga', 'head', mirror=True, dens=1.0)
    for i, (o, L) in enumerate(((.050, .078), (.004, .088), (-.044, .078))):
        r0 = WR + HF * .125 + HA * o; r1 = r0 + unit(HF + HN * .30 + HA * o * 2.2) * L; d2 = unit(HF + HN * .95); r2 = r1 + d2 * L * .78; add(f'vuot{i}', nanh(r2 - d2 * .012 - HN * .004, r2 + d2 * .030, r2 + d2 * .055 + HN * .030, .0150, 5), 'nga', 'fiBL', mirror=True, dens=1.0)
    t1 = WR + HF * .087 + HA * .113 + HN * .024; td = unit(HF + HN * .35 + HA * .25); add('vuotC', nanh(t1 + td * .045, t1 + td * .080, t1 + td * .105 + HN * .018, .0150, 5), 'nga', 'thBL', mirror=True, dens=1.0)
    for i, (o, zz) in enumerate(((-.050, .150), (.004, .172), (.056, .150))): q = A(.160 + o * 1.15, .030, zz); add(f'mong{i}', nanh(q + A(0, .006, .002), q + A(0, .008, .034), q + A(0, -.022, .062), .0185, 5), 'nga', ('foot',), mirror=True, dens=.9)
    # ---------- Sống lưng dựng vảy, mào đầu ----------
    V = s.skin.V; mid = V[np.abs(V[:, 0]) < .02]; ht = A(*hq(0, 0, 0))
    def gai(c, n, L, w, lean, nm, bone, mir=False, sx=0.0):
        n = unit(n); sd = A(1, 0, 0); e = unit(np.cross(sd, n)); e = e if e[1] < 0 else -e  # e: chạy xuống dọc sống lưng
        sec = [(np.cos(a) * .24, np.sin(a)) for a in np.linspace(0, 2 * np.pi, 7, endpoint=False)]; P = spline([c - n * L * .18, c + n * L * .45 + e * L * lean * .25, c + n * L * .92 + e * L * lean], 6); m = sweep(P, sec, size=lambda t: (w * max(.03, (1 - t) ** .8), w * max(.03, (1 - t) ** .9)), up=e); m.uv = np.stack([m.uv[:, 0], m.uv[:, 1] / m.uv[:, 1].max()], 1); add(nm, m, 'vay', bone, mirror=mir, dens=.9)
    T = np.linspace(0, 1, 11)
    for i, t in enumerate(T):  # từ gáy xuống hông, to nhất ở bướu lưng
        yy = 1.545 - .66 * t; k = mid[(np.abs(mid[:, 1] - yy) < .02)]; c = k[k[:, 2].argmin()]; q = mid[(np.abs(mid[:, 1] - yy - .04) < .02)]; u = q[q[:, 2].argmin()]; q = mid[(np.abs(mid[:, 1] - yy + .04) < .02)]; b = q[q[:, 2].argmin()]; tt = u - b; n = np.cross(A(1, 0, 0), tt); n = n if n[2] < 0 else -n; L = .075 + .125 * np.exp(-((t - .24) / .22) ** 2); gai(c * A(0, 1, 1), n + A(0, .30, 0), L * 1.15, L * .62, .75, f'gai{i}', 'body')
        if 0 < i < 9: k = V[(np.abs(V[:, 1] - yy + .030) < .014) & (np.abs(V[:, 0] - .085 - .03 * np.sin(t * 3)) < .012)]; c = k[k[:, 2].argmin()]; gai(c, n + A(.45, .2, 0), L * .62, L * .40, .8, f'gaib{i}', 'body', True)
    for i, (a, L) in enumerate(((.155, .050), (.110, .070), (.055, .085), (-.005, .085), (-.060, .075))): c = H(0, .168 - .9 * abs(a - .03) ** 1.6 * 1.6, a - .02); gai(c, A(0, 1, .55 - 5.5 * (.11 - a)), L * 1.34, L * .46, .30, f'mao{i}', 'head')
    for i, (u, v_, zz, L) in enumerate(((.078, .135, .060, .050), (.092, .112, .015, .060))): gai(H(u, v_, zz), A(.9, .6, -.35), L * 1.34, L * .42, .1, f'sung{i}', 'head', True)
    for i, (t, L) in enumerate(((.10, .085), (.42, .070))): gai(SH + A(.085 + .06 * t, .125 - .13 * t, -.02), A(.75, .8, -.25), L * 1.5, L * .62, .3, f'vai{i}', 'pauL', True)
    for i in range(3): c = s.e1 + s.ff @ A(.088 - .010 * i, -.05 - .075 * i, -.030); gai(c, s.ff @ A(1, .25, -.55), .085 - .014 * i, .034, .2, f'cang{i}', 'foreL', True)
    # ---------- Bờm ----------
    hp = [H(0, .10, -.070), H(0, -.02, -.120), H(0, -.16, -.150), H(0, -.30, -.160)]; hw = ('path', ['head', 'hairA', 'hairB', 'hairC'], hp); s.chain('head', ['hairA', 'hairB', 'hairC'], hp, [60, 30, 18], drag=5, grav=4, wall=.24)
    for r, (n, L, dz) in enumerate([(7, .36, .010), (6, .27, 0)]):
        for i in range(n): t = (i / (n - 1) - .5) * 2; j = rng.uniform(-1, 1, 4); P = [H(t * .085, .13 - .05 * abs(t), -.045 + .035 * abs(t)), H(t * .105, .07, -.090 + .02 * abs(t) - dz), H(t * .125, -.03, -.125 - dz), H(t * .14 + .012 * j[0], -L * .55, -.150 - dz), H(t * .15 + .02 * j[1], -L, -.150 - dz + .02 * j[2])]; add(f'hair{r}{i}', lock(P, .038, .013, 8, up=(np.sin(t * 1.4), .3, -1), tip=.06), 'hair', hw, dens=.5)
    # ---------- Khố da, đai thừng, mặt trống đồng ----------
    yb = .905; s.belt('thung', yb, .060, .020, 'wrap', bul=.014, dens=.9); s.belt('thung2', yb - .050, .036, .026, 'wrap', bul=.010, dens=.9); f = s.ring(yb); zf = f(np.array([0.]), .034)[0]
    disc = lathe([(.0001, .016), (.020, .016), (.030, .011), (.070, .008), (.086, .015), (.094, .005), (.090, -.014)], 28); disc.uv = disc.V[:, [0, 2]] * .80; add('medal', disc.at(rot((1, 0, 0), 84), zf + A(0, -.010, .012)), 'medal', 'hips', dens=1.8)
    for nm, a, L, w0, w1 in (('plF', 0, .44, .190, .225), ('plA', 62, .25, .150, .190), ('plB', 112, .30, .160, .200), ('plD', 180, .42, .200, .250)):
        s.plate(nm, a, yb - .055, L, w0, w1, 'leather', None, out=.030, flare=.050, curve=.30, tip=lambda q, a=a: .050 * np.abs(np.sin(q * 7 + a)) * (.4 + .6 * np.abs(q)), stiff=46, thick=.010, nu=10, nv=8, dens=.8, r=.140)
    for k, t in enumerate((.10, .62)): c = s.e1 + s.ff @ A(0, -s.L2 * (.52 + .30 * t), 0); rr = .086 - .016 * t; add(f'vong{k}', s.fo(lathe([(rr, .020), (rr + .016, .015), (rr + .019, 0), (rr + .016, -.015), (rr, -.020)], 18, 1.06, 1.0).at(None, (.004, -s.L2 * (.55 + .30 * t), .004))), 'gold', s.WF, mirror=True, dens=.9)
    add('bap', s.arm_at(lathe([(.100, .024), (.118, .017), (.121, 0), (.117, -.017), (.098, -.024)], 18, 1.0, 1.08), .47), 'gold', 'armL', mirror=True, dens=.9)
    # ---------- Chùy gỗ lim bọc đồng, đóng cọc ----------
    aw = s.aw; wob = lambda a, q: 1 + .07 * np.sin(a * 3 + q * 7) * ss(-.25, -.7, q) + .03 * np.sin(a * 7 - q * 19)
    aw('pole', lathe([(.006, .335), (.034, .330), (.037, .290), (.029, .260), (.029, .0), (.032, -.22), (.054, -.42), (.098, -.68), (.136, -.96), (.150, -1.16), (.136, -1.30), (.084, -1.375), (.004, -1.390)], 15, fold=wob), 'wood', .9); aw('grip', lathe([(.030, .195), (.036, .185), (.036, -.155), (.031, -.165)], 11), 'wrap', .8)
    for k, (yy, r) in enumerate(((-.47, .066), (-.78, .118), (-1.12, .154))): aw(f'dai{k}', lathe([(r - .010, yy + .034), (r + .010, yy + .030), (r + .016, yy + .012), (r + .010, yy), (r + .016, yy - .012), (r + .010, yy - .030), (r - .010, yy - .034)], 18), 'gold', 1.0)
    for k in range(9):  # lưỡi rìu xéo của những người từng tới đánh nó, còn găm lại
        a = k * 2.4; yy = -.64 - .62 * (k / 8); r = np.interp(-yy, [.42, .68, .96, 1.16, 1.30], [.054, .098, .136, .150, .136]); w = 1.05 + .40 * rng.uniform(); E_ = spline([A(*q, 0) for q in ((.075, .052), (.118, .060), (.132, .020), (.120, -.040), (.085, -.078), (.062, -.060))], 12) * w; S0 = np.linspace(A(-.030, .020, 0), A(-.030, -.020, 0), 13) * w; ax = blade2(E_, S0, [(0, .9), (.5, 1), (.85, .55), (1, .04)], .013, 12); ax.uv = ax.V[:, :2].copy()
        aw(f'riu{k}', ax.at(rot((0, 1, 0), np.degrees(-a)) @ rot((0, 0, 1), rng.uniform(-25, 25)) @ rot((1, 0, 0), rng.uniform(-35, 35)), (np.cos(a) * (r + .012), yy, np.sin(a) * (r + .012))), 'gold', .9)
    for sd, sg in (('L', 1), ('R', -1)):
        m_ = lambda v: A(v[0] * sg, v[1], v[2]); s.ex['pau' + sd] = (m_(SH + A(0, .02, 0)), m_(SH + A(.14, -.07, 0))); s.ex['knee' + sd] = (m_(KN), m_(KN - A(0, .11, 0)))
        for n, c, d in (('brow', hq(.041, .115, .140), A(0, 0, .02)), ('lid', hq(.041, .088, .128), A(0, 0, .03))): s.ex[n + sd] = (m_(A(*c)), m_(A(*c) + d))
    s.ex['jaw'] = (H(0, .030, .030), H(0, -.02, .150)); R = s.done(pal=dict(iris=((.95, .30, .02), (1., .82, .18)), eyeglow=1., hair=((.004, .005, .004), (.040, .040, .026)), hairtip=(.10, .07, .03), hairshine=(.02, .02, .01), leather=((.030, .020, .012), (.125, .075, .038)), wood=((.018, .010, .006), (.110, .055, .026)), wrap=((.060, .040, .018), (.30, .20, .085)), gold=((.055, .085, .050), (.50, .36, .13)), shadow=(.26, .20, .30)))
    R['to'] = {}; R['to'].update(da=da(R), vay=vay(R), nga=nga(R), mat=mat(R)); return R
