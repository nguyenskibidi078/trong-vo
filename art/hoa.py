"""Họa Sư: người vẽ giấu mặt dưới nón lá, áo giấy trắng tay rộng, gấu áo là bức tranh núi trong sương, dải son, bút lớn hơn người, ống tranh sau lưng"""
from common import *

COLS = [('robF', 0), ('robAL', 48), ('robBL', 94), ('robCL', 138), ('robB', 180), ('robCR', 222), ('robBR', 266), ('robAR', 312)]
def make():
    s = Hero([('macrodetails/asian-male-young', 1.0), ('macrodetails/universal-male-young-averagemuscle-averageweight', 0.55), ('macrodetails/universal-male-young-averagemuscle-minweight', 0.45), ('macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions', 0.9), ('macrodetails/height/male-young-averagemuscle-averageweight-maxheight', 0.5), ('chin/chin-prominent-incr', 0.25), ('head/head-oval', 0.5), ('eyebrows/eyebrows-angle-up', 0.4)] +
             [(f'{a}/{q}-{b}', k) for q in 'lr' for a, b, k in (('eyes', 'eye-scale-incr', 0.85), ('eyes', 'eye-corner2-up', 0.55), ('cheek', 'cheek-bones-incr', 0.4))],
             dict(hip=0.92, neck=0.6, shoulder=0.2, shoulderY=0.5, upper=0.29, fore=0.25, thigh=0.44, shin=0.42), dict(torso=1.0, arm=1.02, fore=1.0, hand=1.10, leg=1.0, shin=0.98, foot=1.02, head=1.04))
    add, Y, sc, h, HB = s.add, s.Y, s.sc, s.h, s.HB; PA, IN, RD = 'paper', 'inkcloth', 'seal'; rng = np.random.default_rng(8); yb = h + 0.050
    # ---------- Đầu: mặt khuất trong bóng nón, tóc đen dài ----------
    HL = lambda V: V[:, y] - (sc[1] + 0.050 - 0.130 * ss(0.050, -0.045, V[:, z]) - 0.090 * ss(0.050, 0.080, np.abs(V[:, x])) * ss(0.066, 0.030, V[:, z]) * (V[:, z] > -0.02))
    s.eyes(0.0168); s.headskin(HL); s.scalp(HL, d=0.009)
    hp = [HB + A(0, 0.045, -0.098), HB + A(0, -0.090, -0.128), HB + A(0, -0.290, -0.150), HB + A(0, -0.560, -0.150)]; hw = ('path', ['head', 'hairA', 'hairB', 'hairC'], hp); s.chain('head', ['hairA', 'hairB', 'hairC'], hp, [60, 30, 18], drag=5.2, grav=5, wall=0.150)
    for r, (n, L, dz) in enumerate([(6, 0.55, 0.012), (5, 0.42, -0.002)]):
        for i in range(n): t = (i / (n - 1) - 0.5) * 2; j = rng.uniform(-1, 1, 4); P = [s.hr((np.sin(t * 1.45), 0.05, -0.80), 1.03), s.hr((np.sin(t * 1.3) * 0.95, -0.35, -1.0), 1.12), HB + A(t * 0.062, -0.060, -0.112 - dz), HB + A(t * 0.050, -0.150, -0.128 - dz), HB + A(t * 0.078 + 0.01 * j[0], -0.070 - L * 0.6, -0.146 - dz), HB + A(t * 0.060 + 0.02 * j[2], -0.070 - L, -0.146 - dz + 0.016 * j[3])]; add(f'hair{r}{i}', lock(P, 0.034, 0.0125, 9, up=(np.sin(t * 1.4), 0.3, -1), tip=0.10), 'hair', hw, dens=0.55)
    P = [s.hr((0.80, 0.42, 0.62), 1.04), s.hr((0.98, 0.0, 0.52), 1.09), HB + A(0.088, 0.005, 0.066), HB + A(0.094, -0.110, 0.092), HB + A(0.078, -0.270, 0.112)]; add('side', lock(P, 0.0145, 0.0075, 9, up=(0.9, 0.1, 0.4), tip=0.10), 'hair', ('path', ['head', 'hsA', 'hsB'], [P[2], P[3], P[4]]), mirror=True, dens=0.7); s.chain('head', ['hsA', 'hsB'], P[2:], [90, 44], drag=6, grav=3, both=True)
    kt = HB + A(0, -0.112, -0.128); add('tie', lathe([(0.030, 0.030), (0.052, 0.022), (0.052, -0.022), (0.030, -0.030)], 14, 1.15, 0.72).at(None, kt), RD, ('path', ['head', 'hairA'], hp[:3][:3]) if False else 'hairA', dens=0.8)
    rb = [kt + A(0.020, 0, -0.030), kt + A(0.075, -0.150, -0.060), kt + A(0.095, -0.390, -0.052)]
    def ribbon(P, w0, w1, n=10, up=(0, 0, 1), wav=0.012): Q = spline(P, n); return grid(2, n, lambda u, v: (lambda i: Q[i] + A(1, 0, 0) * ((u - 0.5) * (w0 + (w1 - w0) * v))[:, None] + A(0, 0, 1) * (wav * np.sin(v * 9) + 0.010 * (u - 0.5) * np.sin(v * 7))[:, None])(np.rint(v * n).astype(int)), scale=(0.04, np.linalg.norm(Q[-1] - Q[0])))
    add('ribB', ribbon(rb, 0.030, 0.046).rim(0.004), RD, ('path', ['hairA', 'ribA', 'ribB'], rb), mirror=True, dens=0.7); s.chain('hairA', ['ribA', 'ribB'], rb, [22, 12], drag=3.6, grav=4, both=True)
    # nón lá: chóp thẳng, nan tròn, sụp thấp trước trán
    TI = rot((1, 0, 0), 7); hat = lambda m: m.at(TI, HB + A(0, 0.0, 0.004)); R0 = 0.318
    cone = [(0.0015, 0.402), (0.040, 0.360), (0.110, 0.292), (0.190, 0.214), (0.262, 0.146), (R0, 0.094)]; o = lathe(cone, 36); q = np.arctan2(o.V[:, 0], o.V[:, 2]); add('hat', hat(M(o.V, o.F, np.stack([np.linspace(0, 1, 37)[np.arange(len(o.V)) % 37] * 2 * np.pi * 0.20, o.uv[:, 1]], 1))), 'hat', 'head', dens=1.35)
    u_ = lathe([(R0 - 0.004, 0.090), (0.190, 0.202), (0.105, 0.276), (0.001, 0.330)], 28); add('hatU', orient(hat(u_)).flip().sure(), 'hatin', 'head', dens=0.5); add('hatE', hat(sweep([A(np.sin(a) * R0, 0.092, np.cos(a) * R0) for a in np.linspace(0, 2 * np.pi, 40, endpoint=False)], ngon(5, 0.0062), closed=True, up=(0, 1, 0))), 'inkwood', 'head', dens=0.6)
    add('hatK', hat(ball((0.014, 0.018, 0.014), 8, 6, (0, 0.404, 0))), RD, 'head', dens=0.8)
    st = [HB + A(0.150, 0.170, 0.030), HB + A(0.112, 0.080, 0.040), s.hr((0.80, -0.72, 0.50), 1.04) + A(0.004, 0, 0), A(0.010, s.eye[1] - 0.122, s.face(0, s.eye[1] - 0.10) - 0.016)]; add('strap', sweep(spline(st, 10), SEC4, size=lambda t: (0.0065, 0.0022), up=(1, 0, 0.4)), RD, 'head', mirror=True, dens=0.6)
    sp = [st[-1], st[-1] + A(0.012, -0.090, 0.030), st[-1] + A(0.018, -0.200, 0.040)]; add('strapT', ribbon(sp, 0.012, 0.022, 6, wav=0.004).rim(0.003), RD, ('path', ['head', 'stA', 'stB'], sp), mirror=True, dens=0.7); s.chain('head', ['stA', 'stB'], sp, [60, 34], drag=5, grav=5, both=True)
    # ---------- Thân: áo giấy vạt chéo, lớp lót son, cổ mây mép mực ----------
    s.shell('robeT', lambda V: np.minimum.reduce([V[:, y] - (h - 0.01), 0.208 - np.abs(V[:, x]), np.hypot(V[:, x], V[:, z] + 0.002) - 0.066 + 9 * (V[:, y] < s.sy + 0.01), Y(1.455) - V[:, y] + 9 * ((np.abs(V[:, x]) < 0.085) & (V[:, z] > 0))]), lambda V: 0.014 + 0.008 * ss(Y(1.30), Y(1.10), V[:, y]), PA, dens=0.95, smooth=2, lod=0.45, thick=0.008)
    def strip(K, w, out, n=22):  # dải vải nằm trên thân: K là các điểm (x, y) nhìn từ trước
        C = spline([A(a, b, 0) for a, b in K], n); T = unit(np.gradient(C, axis=0)); S_ = np.stack([-T[:, 1], T[:, 0], 0 * T[:, 0]], 1); sf = s.soft.V
        def f(u, v): i = np.rint(v * n).astype(int); p = C[i] + S_[i] * ((u - 0.5) * w)[:, None]; fz = np.array([(lambda k: sf[k, 2].mean())(np.argsort((sf[:, 0] - a[0]) ** 2 + (sf[:, 1] - a[1]) ** 2 + 9 * (sf[:, 2] < 0.0))[:4]) for a in p]); p[:, 2] = fz + out + 0.006 * (1 - (2 * u - 1) ** 2); return p
        return grid(3, n, f, scale=(w, 0.5)).smooth(1)
    LA = [(0.078, Y(1.545)), (0.052, Y(1.480)), (0.012, Y(1.390)), (-0.050, Y(1.270)), (-0.105, Y(1.150))]; RA = [(-0.078, Y(1.545)), (-0.052, Y(1.480)), (-0.014, Y(1.395)), (0.020, Y(1.340))]
    add('lapR', strip(RA, 0.046, 0.030).rim(0.007), IN, 'body', dens=1.0); add('lapRr', strip([(a + 0.020, b + 0.006) for a, b in RA], 0.018, 0.029).rim(0.004), RD, 'body', dens=0.8); add('lapL', strip(LA, 0.050, 0.038).rim(0.007), IN, 'body', dens=1.0); add('lapLr', strip([(a - 0.024, b + 0.006) for a, b in LA], 0.016, 0.037).rim(0.004), RD, 'body', dens=0.8)
    n0 = s.sy + 0.052; cw = ('mix', {'chest': 0.8, 'neck': 0.2}); col = lathe([(0.094, n0), (0.074, n0 + 0.036), (0.070, n0 + 0.074)], 20, 1.05, 1.0, 0.16, 0.84).at(None, (0, -n0, 0)).at(rot((1, 0, 0), 10), (0, n0 - 0.004, -0.010)); add('collar', col.rim(0.012), IN, cw, dens=0.9)
    # cổ mây bốn thùy đắp hai lớp quanh vai
    ANG = lambda V: np.arctan2(V[:, 0], V[:, 2] + 0.004); lobe = lambda V, n, p=0.0: np.abs(np.cos((ANG(V) + p) * n / 2)) ** 0.8
    lo1 = lambda V: Y(1.468) - 0.055 * lobe(V, 8, np.pi / 8) + 0.045 * ss(0.10, 0.20, np.abs(V[:, x]))
    for k, (n, y0, am, d, tr) in enumerate([(8, 1.395, 0.075, 0.040, 0.0052), (8, 1.468, 0.055, 0.056, 0.0046)]):
        s.shell(f'cloud{k}', lambda V: np.minimum.reduce([V[:, y] - (Y(y0) - am * lobe(V, n, 0.0 if k == 0 else np.pi / 8) + 0.045 * ss(0.10, 0.20, np.abs(V[:, x]))), np.hypot(V[:, x], V[:, z] + 0.002) - 0.076 + 9 * (V[:, y] < s.sy + 0.01), np.abs(V[:, x]) - 0.030 - 0.030 * k + 9 * (V[:, z] < 0.02), lo1(V) + 0.032 - V[:, y] + 9 * k]), d, PA, 'inktrim', tr=tr, dens=1.1, thick=0.006, lod=0.6, pick=lambda c, V, k=k: True if k else V[:, 1].min() < Y(1.42))
    # ---------- Đai mực, dải son có triện, ấn đá ----------
    f = s.belt('sash', yb, 0.110, 0.026, IN, bul=0.007, wob=0.003); s.belt('cord', yb - 0.004, 0.016, 0.036, RD, dens=0.6); f2 = s.belt('cord2', yb + 0.022, 0.008, 0.035, RD, dens=0.5)
    c0 = f(np.array([0.24]), 0.045)[0]
    kn = c0 + A(-0.004, 0.004, 0.006); add('knot', ball((0.022, 0.018, 0.013), 8, 6, kn), RD, 'hips', dens=0.8); add('knotL', lock([kn, kn + A(0.040, 0.026, 0.006), kn + A(0.054, -0.004, 0.006), kn + A(0.014, -0.012, 0.008)], 0.010, 0.005, 8, tip=0.6), RD, 'hips', dens=0.6); add('knotR', lock([kn, kn + A(-0.040, 0.022, 0.008), kn + A(-0.052, -0.008, 0.008), kn + A(-0.012, -0.012, 0.008)], 0.010, 0.005, 8, tip=0.6), RD, 'hips', dens=0.6)
    q0 = f(np.array([-0.95]), 0.036)[0]; tp = [q0, q0 + A(-0.030, -0.130, 0.018), q0 + A(-0.044, -0.300, 0.026)]; tw = ('path', ['hips', 'anA', 'anB'], tp); add('anS', sweep(spline(tp[:2], 4), ngon(5, 0.0042)), RD, tw, dens=0.5); add('an', boulder((0, 0, 0), (0.024, 0.030, 0.024), 3, 0.04).at(None, tp[1] + A(0, -0.026, 0.002)), 'inkstone', 'anB', dens=1.1); add('anT', lathe([(0.006, 0.012), (0.012, 0.0), (0.015, -0.070), (0.013, -0.110)], 9).at(None, tp[1] + A(-0.004, -0.064, 0.004)), 'tuft', 'anB', dens=0.7); s.chain('hips', ['anA', 'anB'], tp, [30, 20], drag=4.5, grav=8, out=1, r=0.135)
    # ---------- Áo dài: vòng tám cột ba khúc, hai lớp cùng xương nên không cắn nhau ----------
    yt = yb - 0.030; ys = [yt, yt - 0.300, yt - 0.570, 0.105]; rw, zf, zb = s.girth(yb); cz = (zf + zb) / 2
    RP = lambda yy: np.interp(yt - yy, [0, 0.10, 0.30, 0.57, 0.80], [0.0, 0.030, 0.095, 0.178, 0.250])
    def around(a, yy, o=0.0): r = RP(yy); return np.stack([np.sin(a) * (rw + 0.014 + o + r), yy, cz + np.cos(a) * ((zf - zb) / 2 + 0.014 + o + r * 0.92) - 0.030 * ss(0.3, 0.8, yt - yy) * (np.cos(a) < 0) * -np.cos(a) * -1], 1)
    ca = np.radians([a for _, a in COLS]); pts = {n: around(np.full(4, a), np.array(ys), 0.004) for (n, _), a in zip(COLS, ca)}
    for n, _ in COLS:
        nm = [n[:4] + k + n[4:] for k in 'xyz'] if len(n) > 4 else [n + k for k in 'xyz']
        for i in range(3): s.ex[nm[i]] = (pts[n][i], pts[n][i + 1])
        s.chains.append(dict(parent='hips', names=nm, stiff=[95, 46, 26], drag=7, grav=5, out=1, r=0.110, w=0.10))
    bn = lambda n, k: (n[:4] + k + n[4:]) if len(n) > 4 else n + k
    def ringw(V):
        a = np.mod(np.arctan2(V[:, 0], V[:, 2] - cz), 2 * np.pi); e = np.r_[ca, 2 * np.pi]; i = np.clip(np.searchsorted(e, a, side='right') - 1, 0, 7); t = ss(0, 1, (a - e[i]) / (e[i + 1] - e[i])); d = {}
        k = [np.ones(len(V))]; 
        for j, w_ in zip(range(3), (0.05, 0.09, 0.09)): g = ss(ys[j] + w_ * (0.3 if j == 0 else 1), ys[j] - w_, V[:, y]); k = [q * (1 - g) for q in k] + [g]
        d['hips'] = k[0]
        for c in range(8):
            m = np.where(i == c, 1 - t, 0) + np.where((i + 1) % 8 == c, t, 0)
            for j in range(3): d[bn(COLS[c][0], 'xyz'[j])] = m * k[j + 1]
        return d
    def cloth(a0, a1, y0, y1, o, nu, nv, fd, nf, hem=0.0, loop=False):  # nếp áo sâu dần xuống gấu
        def g(u, v): a = np.radians(a0 + (a1 - a0) * u); yy = y0 + (y1 - y0) * v + hem * v ** 3 * (0.5 + 0.5 * np.cos(a * 5 + 0.6)); fl = fd * (0.25 + 0.75 * v) * np.sin(a * nf + 0.8 * np.sin(a * 3)); P = around(a, yy, o + fl); return P
        return grid(nu, nv, g, loop=loop, scale=(np.radians(a1 - a0) * 0.32, y0 - y1))
    add('under', cloth(0, 360, yt + 0.020, 0.075, -0.026, 40, 9, 0.004, 12, loop=True), IN, ringw, dens=0.45, lod=0.7)
    m = cloth(30, 330, yt + 0.028, 0.120, 0.020, 60, 11, 0.013, 11, hem=0.030); add('robe', m.rim(0.007), 'scroll', ringw, dens=1.05, lod=0.75); add('robeE', trim(m, 0.0052, 0.030, 5, 0.0), 'inktrim', ringw, dens=0.6)
    m = cloth(-27, 27, yt + 0.024, 0.200, 0.006, 10, 9, 0.004, 9, hem=0.0); add('front', m.rim(0.006), PA, ringw, dens=0.9, lod=0.8); add('frontE', trim(m, 0.0046, 0.030, 5, 0.0), 'inktrim', ringw, dens=0.6)
    def seal_(u, v): yy = yt + 0.010 - 0.56 * v; a = 0.24 + 0.05 * v + (u - 0.5) * (0.072 + 0.020 * v) / (rw + 0.02 + RP(yy)); return around(a, yy, 0.026 + 0.004 * np.sin(v * 9))
    sm_ = grid(3, 12, seal_, scale=(0.085, 0.57)); add('sealS', sm_.rim(0.005), RD, ringw, dens=1.35)
    # ---------- Tay áo rộng: ống liền từ vai tới cổ tay, túi tay áo rủ xuống dưới cẳng tay ----------
    ua, uf = unit(s.e1 - s.a1), unit(s.w1 - s.e1); D = unit(A(-0.35, -0.30, -0.80)); D = unit(D - uf * (D @ uf)); S_ = np.cross(uf, D); e_end = s.w1 + uf * 0.010
    ax_ = spline([s.a1 - ua * 0.035 + A(-0.02, 0.006, 0), s.a1 + ua * 0.10, s.a1 + ua * 0.21, s.e1 - uf * 0.005, s.e1 + uf * 0.10, s.e1 + uf * 0.17, e_end], 16); L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ax_, axis=0), axis=1))]; TN = unit(np.gradient(ax_, axis=0))
    def slv(u, v):
        i = np.rint(v * 16).astype(int); a = u * 2 * np.pi; q = np.cos(a); t = L_[i] / L_[-1]; r = np.interp(t, [0, .10, .3, .5, .75, 1], [.066, .072, .068, .066, .062, .066]); hh = np.interp(t, [0, .30, .46, .70, .88, 1], [0, .004, .045, .165, .255, .285]); T = TN[i]; d = D - T * (T @ D)[:, None]; d = unit(d); sd = np.cross(T, d)
        fo = 0.010 * np.sin(q * 9 + t * 6) * ss(0.0, 0.6, q) * ss(.4, .8, t); return ax_[i] + d * (r * q + hh * np.maximum(q, 0) ** 1.15)[:, None] + sd * (r * np.sin(a) * (1 - 0.42 * np.maximum(q, 0) * ss(.35, .8, t)) + fo)[:, None] + T * (0.050 * np.maximum(q, 0) * ss(.6, 1., t) * -1)[:, None]
    sm = grid(26, 16, slv, loop=True, scale=(0.75, L_[-1])).flip(); pv = s.e1 + uf * 0.135 + D * 0.050; pw = [pv, pv + D * 0.115 + uf * 0.01, pv + D * 0.235 + uf * 0.02]; s.chain('foreT', ['slvA', 'slvB'], pw, [50, 34], drag=6, grav=9, both=True)
    def slw(V):
        a = (V - s.e1) @ uf / np.linalg.norm(s.w1 - s.e1); k = ss(-0.22, 0.28, a); kt = ss(0.35, 0.95, a) * 0.8; dd = (V - pv) @ D + 0.0; g1, g2 = ss(-0.010, 0.060, dd) * ss(-0.05, 0.30, a), ss(0.090, 0.160, dd) * ss(-0.05, 0.30, a); b = {'armTL': (1 - k) * ss(0.35, 0.0, (V - s.a1) @ ua / s.L1) * 0.8}; b['armL'] = (1 - k) - b['armTL']; b['foreL'] = k * (1 - kt); b['foreTL'] = k * kt; o = {n: q * (1 - g1) for n, q in b.items()}; o['slvAL'] = g1 * (1 - g2); o['slvBL'] = g1 * g2; return o
    add('sleeve', sm.rim(0.006), 'sleeve', slw, mirror=True, dens=0.85, lod=0.8); add('sleeveE', trim(sm, 0.0054, 0.030, 5, 0.0, pick=lambda c, V: (c - s.e1) @ uf > 0.10), 'inktrim', slw, mirror=True, dens=0.7)
    s.bracer([(0.0480, -0.080), (0.0500, -0.10), (0.0430, -0.17), (0.0400, -s.L2 + 0.002)], IN, RD, cut=0, tr=0.0042, n=16); s.hand('skin', d=0.0012)
    # ---------- Chân ----------
    s.pants(IN, y0=s.ky - 0.22, y1=h - 0.36, puff=0.0, base=-0.010, dens=0.4, fold=0.004); s.boot('leather', None, curl=0.030, dens=0.7); add('wrapS', lathe([(0.053, 0.265), (0.058, 0.250), (0.058, 0.120), (0.052, 0.105)], 14, 1, 1.12).at(None, (0.137, 0, -0.022)), 'inkwrap', 'shinL', mirror=True, dens=0.6); add('sole', grid(14, 4, lambda u, v: np.stack([0.146 + 0.012 * v + np.sin(u * 2 * np.pi) * (0.056 * np.sin(np.pi * np.clip(0.12 + v * 0.80, 0, 1)) ** 0.5), 0.004 + 0.012 * (np.cos(u * 2 * np.pi)), -0.080 + 0.275 * v], 1), loop=True, scale=(0.2, 0.28)).weld(1e-6), PA, ('foot',), mirror=True, dens=0.4)
    # ---------- Ống tranh đeo chéo sau lưng ----------
    b0 = A(0, Y(1.335), s.front(0, Y(1.33), back=True)[2] - 0.112); RB = rot((0, 0, 1), 58) @ rot((0, 1, 0), 0); tb = lambda m: m.at(RB, b0)
    add('tube', tb(lathe([(0.001, 0.300), (0.036, 0.300), (0.043, 0.288), (0.043, -0.288), (0.036, -0.300), (0.001, -0.300)], 16)), 'scrollR', 'chest', dens=1.0)
    for i, yy in enumerate((0.270, 0.170, -0.170, -0.270)): add(f'tubeR{i}', tb(lathe([(0.042, yy + 0.014), (0.050, yy + 0.010), (0.050, yy - 0.010), (0.042, yy - 0.014)], 16)), RD if i in (1, 2) else 'inkwood', 'chest', dens=0.6)
    for sg in (1, -1): add(f'tubeK{sg}', tb(lathe([(0.001, 0.060), (0.018, 0.052), (0.022, 0.036), (0.014, 0.018), (0.018, 0.0)], 10).at(rot((1, 0, 0), 0 if sg > 0 else 180), (0, sg * 0.298, 0))), 'inkwood', 'chest', dens=0.7)
    tq = tb(M([(0, -0.345, 0)], [(0, 0, 0)])).V[0]; tq2 = [tq, tq + A(0.0, -0.110, -0.010), tq + A(0.0, -0.250, -0.012)]; add('tasT', lathe([(0.004, 0.0), (0.004, -0.050), (0.013, -0.060), (0.011, -0.085), (0.016, -0.180), (0.013, -0.230)], 9).at(None, tq), 'tuft', ('path', ['chest', 'ttA', 'ttB'], tq2), dens=0.7); s.chain('chest', ['ttA', 'ttB'], tq2, [16, 11], drag=3.4, grav=9, hang=1)
    # ---------- Bút lớn ----------
    aw = s.aw; k = 1.06; oy = -0.42; Yb = lambda v: oy + k * v
    aw('shaft', lathe([(0.0240, Yb(1.05)), (0.0245, Yb(0.6)), (0.0275, Yb(0.0)), (0.0310, Yb(-0.80))], 10), 'wood', 0.75); s.rings('ring', (Yb(1.00), Yb(0.62), Yb(0.18), Yb(-0.36), Yb(-0.70)), 0.0270, 'inkwood', n=10, h=0.016, d=0.007)
    aw('cap', lathe([(0.001, 0.085), (0.020, 0.070), (0.026, 0.045), (0.016, 0.026), (0.030, 0.012), (0.030, -0.012)], 12).at(None, (0, Yb(1.05), 0)), 'inkwood', 0.9)
    tq = [A(0, Yb(1.05) + 0.050, 0) + s.O, A(0.045, Yb(1.05) - 0.030, 0.0) + s.O, A(0.060, Yb(1.05) - 0.200, 0) + s.O]; bt = ('path', ['hold', 'tufA', 'tufB'], tq); add('bts', sweep(spline([tq[0], tq[0] + A(0.045, 0.010, 0), tq[1]], 6), ngon(5, 0.0045)), RD, bt, dens=0.5); add('btk', ball((0.017, 0.020, 0.017), 8, 6, tq[1]), 'inkstone', 'tufA', dens=0.9); add('btt', lathe([(0.008, -0.012), (0.015, -0.026), (0.012, -0.046), (0.022, -0.150), (0.018, -0.205)], 10).at(None, tq[1]), 'tuft', bt, dens=0.8); s.chain('hold', ['tufA', 'tufB'], tq, [16, 10], drag=3.5, grav=9, hang=1)
    aw('ferr', lathe([(0.030, Yb(-0.78)), (0.044, Yb(-0.80)), (0.050, Yb(-0.835)), (0.043, Yb(-0.860)), (0.047, Yb(-0.905)), (0.056, Yb(-0.925)), (0.050, Yb(-0.940))], 16), 'inkwood', 1.0); aw('ferrR', lathe([(0.0445, Yb(-0.856)), (0.0515, Yb(-0.862)), (0.0515, Yb(-0.880)), (0.0445, Yb(-0.886))], 16), RD, 0.7)
    aw('brush', lathe([(0.046, Yb(-0.925)), (0.080, Yb(-0.985)), (0.103, Yb(-1.065)), (0.104, Yb(-1.145)), (0.086, Yb(-1.245)), (0.056, Yb(-1.345)), (0.024, Yb(-1.440)), (0.002, Yb(-1.525))], 22, fold=lambda a, q: 1 + 0.045 * np.sin(a * 7 + q * 9)), 'bristle', 1.25)
    for i in range(7): a = i / 7 * 2 * np.pi + 0.3; d = A(np.sin(a), 0, np.cos(a)); aw(f'tuftb{i}', lock([d * 0.046 + A(0, Yb(-0.930), 0), d * 0.106 + A(0, Yb(-1.040), 0), d * 0.112 + A(0, Yb(-1.140), 0), d * 0.070 + A(0, Yb(-1.300 - 0.05 * (i % 3)), 0)], 0.030, 0.010, 7, up=d, tip=0.05), 'bristle', 0.8)
    return s.done(pal=dict(shadow=(.36, .36, .41), aomin=.42, skin=((.62, .43, .33), (.78, .58, .46)), hair=((.006, .007, .010), (.040, .042, .055)), hairtip=(.030, .032, .045), hairshine=(.10, .11, .14), brow=(.012, .012, .016), iris=((.20, .02, .012), (.75, .10, .05)), eyeglow=.35, leather=((.010, .011, .015), (.045, .047, .058)), wood=((.30, .012, .008), (.66, .050, .025)), tuft=((.30, .012, .008), (.78, .060, .028)), jade=((.12, .48, .04), (.72, 1., .30)), marks=(((.014, -.013), (.040, -.004)),)))
