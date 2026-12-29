"""Thánh Gióng: tráng sĩ trẻ, bụng và tay để trần, giáp sắt chàm nẹp cam khắc hồi văn, vai vảy xanh trời, tóc búi dựng ngược, giáo sắt dài. Lúc cháy thì giáo đổi thành bó tre đằng ngà"""
from common import *

def make():
    s = Hero([('macrodetails/asian-male-young', 0.85), ('macrodetails/caucasian-male-young', 0.15), ('macrodetails/universal-male-young-maxmuscle-averageweight', 1.0), ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions', 0.9), ('macrodetails/height/male-young-maxmuscle-averageweight-maxheight', 0.3),
              ('chin/chin-prominent-incr', 0.30), ('chin/chin-bones-incr', 0.25), ('head/head-square', 0.15), ('head/head-fat-decr', 0.25), ('eyebrows/eyebrows-angle-up', 0.9), ('eyebrows/eyebrows-trans-down', 0.45), ('eyebrows/eyebrows-trans-forward', 0.6), ('mouth/mouth-scale-horiz-decr', 0.1)] +
             [(f'{a}/{q}-{b}', k) for q in 'lr' for a, b, k in (('eyes', 'eye-scale-incr', 0.95), ('eyes', 'eye-corner2-up', 0.45), ('eyes', 'eye-height2-incr', 0.8), ('cheek', 'cheek-bones-incr', 0.35), ('cheek', 'cheek-volume-decr', 0.2))],
             dict(hip=1.03, neck=0.7, shoulder=0.3, shoulderY=0.56, upper=0.32, fore=0.28, thigh=0.48, shin=0.48), dict(torso=1.17, arm=1.30, fore=1.16, hand=1.20, leg=1.12, shin=1.05, foot=1.10, head=1.17))
    add, Y, sc, h = s.add, s.Y, s.sc, s.h; TR = 'lac'
    # ---------- Đầu: tóc chải ngược búi cao, đai mũ sắt nạm ngọc cam, hai miếng che má ----------
    HL = lambda V: V[:, y] - (sc[1] + 0.050 - 0.120 * ss(0.050, -0.045, V[:, z]) - 0.080 * ss(0.052, 0.080, np.abs(V[:, x])) * ss(0.062, 0.030, V[:, z]) * (V[:, z] > -0.02))
    s.eyes(); s.brow(k=1.25); s.headskin(HL); s.scalp(HL, d=0.008)
    bd = s.band(0.044, 0.013, 0.016, 0.026, 'steel', TR); g0 = sc + A(0, 0.052, 0); fz = bd.V[np.abs(bd.V[:, x]) < 0.012][:, z].max()
    add('peak', flatmesh(octa(0.030, 0.066, 0.013, A(0, sc[1] + 0.078, fz + 0.002))), 'steel', 'head', dens=1.6); add('gem', flatmesh(octa(0.0155, 0.027, 0.012, A(0, sc[1] + 0.058, fz + 0.012))), 'amber', 'head', dens=1.6)
    for k, (a0, a1, l) in enumerate([(0.42, 1.10, 0.115)]):  # che má
        def ck(u, v): d = np.stack([np.ones_like(u), 0.16 - 0.86 * v, 0.42 - 0.80 * u + 0.45 * v * (0.62 - u)], 1); return np.array([s.hr(q, 1.10 + 0.05 * e * (1 - e)) for q, e in zip(d, v)])
        m = grid(5, 6, ck, scale=(0.06, 0.12)).clip(lambda V: V[:, y] - (sc[1] - 0.095 + 0.9 * np.maximum(0.018 - V[:, z], 0) * 0)); add('cheek', m.rim(0.007), 'steel', 'head', mirror=True, dens=1.1); add('cheekT', trim(m, 0.0046, 0.018, 5, 0.001), TR, 'head', mirror=True)
    kn = sc + A(0, 0.116, -0.050); ax = unit(A(0, 0.86, -0.50)); Rk = np.stack([A(1, 0, 0), ax, np.cross(A(1, 0, 0), ax)], 1); at = lambda m: m.at(Rk, kn)
    for r in range(9): q = r / 9 * 2 * np.pi; d = A(np.sin(q), 0.86 - 0.10 * np.cos(q), np.cos(q)); add(f'up{r}', lock([s.hr(d * A(1, 0.86, 1), 1.02), s.hr(d + A(0, 0.35, -0.15), 1.07), kn + (s.hr(d) - kn) * 0.36 + ax * 0.006, kn + (s.hr(d) - kn) * 0.12 + ax * 0.030], 0.026, 0.009, 6, up=d, tip=0.5), 'hair', 'head', dens=0.6)
    add('tie', at(lathe([(0.030, -0.006), (0.040, 0.0), (0.042, 0.016), (0.034, 0.036), (0.040, 0.050), (0.036, 0.060), (0.026, 0.062)], 12)), TR, 'head', dens=1.0); add('tieB', at(lathe([(0.043, 0.006), (0.047, 0.012), (0.047, 0.022), (0.043, 0.028)], 12)), 'steel', 'head', dens=0.7)
    rng = np.random.default_rng(8); base = kn + ax * 0.050; PL = [base, base + A(0, 0.17, -0.075), base + A(0, 0.27, -0.235), base + A(0, 0.20, -0.440)]; pw = ('path', ['head', 'plmA', 'plmB', 'plmC'], PL)
    for r in range(17):
        j = rng.uniform(-1, 1, 4); f = r / 14; q = (r * 2.4) % (2 * np.pi); o = Rk @ A(np.sin(q) * 0.020, 0, np.cos(q) * 0.020); L = 0.62 + 0.48 * f; sp = A(np.sin(q) * 0.075 + 0.02 * j[0], 0.02 * j[1], 0)
        add(f'pl{r}', lock([base + o * 0.8, base + o * 1.5 + A(0, 0.115, -0.030) * (0.8 + 0.4 * f), base + o + sp + A(0, 0.235, -0.130 - 0.05 * f) * L, base + sp * 1.7 + A(0, 0.265 - 0.10 * f, -0.270 - 0.07 * j[2]) * L, base + sp * 2.1 + A(0, 0.200 - 0.30 * f, -0.400 - 0.06 * f) * L], 0.033, 0.0125, 9, up=(np.sin(q) * 0.6, 0.6, 0.6), tip=0.14), 'hair', pw, dens=0.55)
    s.chain('head', ['plmA', 'plmB', 'plmC'], PL, [170, 80, 42], drag=6, grav=2.5)
    # ---------- Thân trần, giáp ngực ngắn, cổ giáp ----------
    ab = s.torso.clip(lambda V: np.minimum(V[:, y] - (h - 0.02), Y(1.40) - V[:, y])); add('abs', s.cyl(ab), 'skin', 'body', dens=1.15, lod=0.55)
    low = lambda V: Y(1.262) + 0.045 * np.minimum(np.abs(V[:, x]), 0.17) / 0.17 + 0.02 * (V[:, z] < -0.02)
    s.shell('cuirass', lambda V: np.minimum.reduce([V[:, y] - low(V), np.hypot(V[:, x], V[:, z] + 0.002) - 0.098 + 9 * (V[:, y] < s.sy + 0.02), 0.262 - np.abs(V[:, x]) - 0.07 * ss(Y(1.40), Y(1.30), V[:, y])]), lambda V: 0.020 + 0.010 * ss(Y(1.38), Y(1.46), V[:, y]) * (V[:, z] > 0), 'steel', TR, tr=0.0095)
    s.shell('pec', lambda V: np.minimum.reduce([V[:, z] - 0.0, V[:, x] - 0.016 - 0.045 * ss(Y(1.44), Y(1.52), V[:, y]), V[:, y] - (Y(1.352) - 0.030 * np.sin(np.clip((V[:, x] - 0.02) / 0.20, 0, 1) * np.pi) + 0.035 * ss(0.14, 0.23, V[:, x])), Y(1.545) - V[:, y] - 0.10 * ss(0.10, 0.20, V[:, x]), 0.238 - V[:, x]]), 0.038, 'steel', TR, tr=0.0078, dens=1.35, mirror=True, smooth=3, lod=0.55, thick=0.012)
    pc = s.front(0.115, Y(1.44)); s.meta['glyphs'] = {'pec': [(pc[0], pc[1], 0.090)]}
    n0 = s.sy + 0.055; col = lathe([(0.100, n0), (0.094, n0 + 0.036), (0.102, n0 + 0.072), (0.120, n0 + 0.108)], 22, 1.0, 1.0, 0.075, 0.925); col = col.at(None, (0, -n0, 0)).at(rot((1, 0, 0), 9), (0, n0, -0.012)); col.uv = np.stack([col.uv[:, 0], -col.V[:, y]], 1); cw = ('mix', {'chest': 0.75, 'neck': 0.25}); add('collar', col.rim(0.009), 'steel', cw); add('collarT', trim(col, 0.0075, 0.026, 5, 0.0), TR, cw, dens=0.8)
    # ---------- Hông: đai, khóa bát giác nạm ngọc, quần cộc chàm, bảy phiến giáp ----------
    yb = h + 0.045; f = s.belt('belt', yb, 0.066, 0.026, 'steel', TR, bul=0.006, tr=0.0075); zf = f(np.array([0.0]), 0.032)[0]; add('buckle', flatmesh(lathe([(0.0001, 0.016), (0.034, 0.016), (0.050, 0.006), (0.052, -0.006)], 8)).at(rot((1, 0, 0), 90), zf + A(0, 0, 0.004)), 'steel', 'hips', dens=1.5); add('buckleT', lathe([(0.049, 0.010), (0.057, 0.006), (0.057, -0.004), (0.049, -0.008)], 16).at(rot((1, 0, 0), 90), zf + A(0, 0, 0.004)), TR, 'hips'); add('buckleG', flatmesh(octa(0.020, 0.028, 0.014, zf + A(0, 0, 0.022))), 'amber', 'hips', dens=1.5)
    s.pants('trouser', y0=s.ky + 0.185, puff=0.010, base=0.017, fold=0.005, hem=TR); hem = [(0.0, 0)]
    for nm, a, L, w0, w1 in (('plF', 0, 0.36, 0.150, 0.205), ('plA', 52, 0.35, 0.155, 0.215), ('plB', 104, 0.34, 0.155, 0.215), ('plC', 154, 0.35, 0.150, 0.215)):
        c, tx, n1, (m, g) = s.plate(nm, a, yb - 0.018, L, w0, w1, 'steel', TR, layers=2, out=0.032, flare=0.075, curve=0.42, tip=lambda q: -0.030 * np.abs(q) ** 1.5, tr=0.0076)
        s.meta['glyphs'][f'{nm}1'] = [('uv', w1 * 0.5, L * 0.79, 0.082)]
    # ---------- Tay: bắp tay trần, đai cam, giáp cẳng tay ----------
    s.armskin(); s.hand('skin'); add('armlet', s.arm_at(lathe([(0.0735, 0.014), (0.0795, 0.009), (0.0795, -0.009), (0.0735, -0.014)], 18, 1, 1.0), 0.60), TR, 'armL', mirror=True, dens=0.7)
    s.bracer([(0.0775, 0.010), (0.0745, -0.05), (0.0655, -0.12), (0.0550, -0.19), (0.0540, -s.L2 + 0.004)], 'steel', TR, cut=0.040, tr=0.0072); add('bracerG', s.fo(flatmesh(octa(0.012, 0.030, 0.017, A(0.058, -0.085, -0.036)))), 'amber', 'foreL', mirror=True, dens=1.2)
    add('elbow', s.fo(flatmesh(octa(0.030, 0.058, 0.026, A(0.022, 0.012, -0.062)))), 'steel', 'foreL', mirror=True, dens=0.9)
    # ---------- Vai: vảy trời úp trên hai lớp phiến chàm ----------
    for k, (R, t0, t1, dy, mt) in enumerate([(0.156, 0.0, 1.25, 0.040, 'scale'), (0.158, 0.70, 1.50, -0.008, 'steel'), (0.150, 0.90, 1.62, -0.066, 'steel')]):
        d = dome(R, t0, t1, (1.04, 0.66, 1.08), 0.045, 3 if k else 5, nv=7 if k == 0 else 3); cut = d.clip(lambda V: 0.6 + V[:, x] * 5 + 9 * (V[:, y] > 0.06)) if k else d; add(f'pau{k}', s.pau_at(cut.rim(0.013), -30, dy), mt, 'pauL', mirror=True, dens=1.15); add(f'pauT{k}', s.pau_at(trim(cut.weld(1e-4), 0.0090, 0.030, 5, 0.002, pick=lambda c, V: np.ptp(V, axis=0).max() > 0.12), -30, dy), TR, 'pauL', mirror=True, dens=0.8)
    add('pauG', s.pau_at(flatmesh(octa(0.020, 0.032, 0.040, A(0.160, 0.030, 0))), -30, 0.0), 'amber', 'pauL', mirror=True, dens=1.0)
    # ---------- Chân: đùi trần, giáp ống chân, gối hình thoi, giày sắt ----------
    s.legskin(s.ky - 0.10, s.ky + 0.235); s.greave('steel', TR, d=0.018, flare=0.014, up=0.085)
    sr = [A(0.137, 0.115, 0.054), A(0.136, 0.23, 0.070), A(0.133, s.ky - 0.16, 0.086), A(0.130, s.ky - 0.05, 0.098)]; add('shinR', sweep(spline(sr, 7), SEC4, size=lambda t: (0.010 + 0.012 * t, 0.010 + 0.010 * t), up=(0, 0, 1)), TR, 'shinL', mirror=True, dens=0.8)
    add('knee', s.knee_at(flatmesh(octa(0.066, 0.110, 0.052)), 0.052), 'steel', 'kneeL', mirror=True, dens=1.2); add('kneeG', s.knee_at(flatmesh(octa(0.022, 0.042, 0.018)), 0.098), 'amber', 'kneeL', mirror=True, dens=1.2); add('kneeT', s.knee_at(lathe([(0.066, 0.006), (0.072, 0.003), (0.072, -0.005), (0.066, -0.008)], 16, 1, 1.1).at(None, (0, -0.052, -0.052))), TR, 'kneeL', mirror=True, dens=0.7)
    s.boot('leather', 'steel', curl=0.034, wide=0.006, capz=0.060, ankle=TR)
    # ---------- Giáo sắt: cán sơn đen dài, khâu cam, ngù đỏ, mũi lá có sống. Mũi ở y = -2,45 ----------
    aw = s.aw; aw('pole', lathe([(0.0200, 1.06), (0.0205, 0.3), (0.0205, -0.6), (0.0215, -1.60)], 9), 'wood', 0.55); aw('butt', flatmesh(lathe([(0.0001, 1.21), (0.024, 1.10), (0.029, 1.06), (0.022, 1.02)], 6)), 'steel', 0.8)
    s.rings('ring', (0.99, 0.46, 0.13, -0.13, -0.52, -1.18), 0.0205, TR, h=0.018, d=0.010); aw('grip', lathe([(0.0205, 0.118), (0.0238, 0.110), (0.0238, -0.110), (0.0205, -0.118)], 9), 'wrap', 0.8)
    aw('sock', flatmesh(lathe([(0.022, -1.50), (0.036, -1.53), (0.030, -1.60), (0.044, -1.68), (0.052, -1.735), (0.030, -1.79)], 8, 1.0, 0.8)), 'steel', 0.9); aw('sockT', lathe([(0.030, -1.585), (0.040, -1.592), (0.040, -1.612), (0.030, -1.620)], 12), TR, 0.7)
    C_ = lambda P, n=16: spline([A(*p, 0) for p in P], n); LE = C_([(0.030, -1.735), (0.088, -1.790), (0.122, -1.885), (0.112, -2.030), (0.066, -2.240), (0.004, -2.450)]); CE = C_([(0.0, -1.735), (0.0, -1.80), (0.0, -1.90), (0.0, -2.05), (0.0, -2.25), (0.0, -2.452)])
    pf = [(0, 1.0), (.16, .92), (.22, .55), (.62, .50), (.74, .46), (1, 0)]; aw('blade', blade2(LE, CE, pf, 0.024, 16, [(0, 1), (.7, .8), (1, .1)]), 'spear', 1.2); aw('bladeB', blade2(LE * A(-1, 1, 1), CE, pf, 0.024, 16, [(0, 1), (.7, .8), (1, .1)]).flip(), 'spear', 1.2)
    for sg in (1, -1): aw(f'wing{sg}', sweep(spline([A(0.022 * sg, -1.70, 0), A(0.080 * sg, -1.715, 0), A(0.132 * sg, -1.770, 0), A(0.142 * sg, -1.850, 0)], 7), SEC4, size=lambda t: (0.010 * (1 - t) + 0.001, 0.022 * (1 - t) + 0.001), up=(0, -1, 0.0)), 'steel', 0.8)
    for k in range(8): q = k / 8 * 2 * np.pi; c = A(np.cos(q), 0, np.sin(q)); aw(f'tuft{k}', lock([A(0, -1.545, 0) + c * 0.022, A(0, -1.60, 0) + c * 0.058, A(0, -1.68, 0) + c * 0.072, A(0, -1.78, 0) + c * 0.066], 0.021, 0.008, 6, up=c, sides=5, tip=0.2), 'tuft', 0.5)
    # ---------- Bó tre đằng ngà: bảy cây buộc chạc, lá còn xanh, gốc cháy ----------
    s.ex['bam'] = (s.O + A(0.9, 0, 0), s.O + A(0.9, -0.3, 0)); bw = lambda n, m, mt, dens=0.5: add(n, orient(m).at(None, s.O + A(0.9, 0, 0)), mt, 'bam', dens=dens)
    for i in range(7):
        a = i * 1.05; r, s0 = (0.056, 0.17) if i else (0.0, 0.0); pt = lambda v: A(np.cos(a) * (r + s0 * v * v), 0.62 - 3.35 * v, np.sin(a) * (r + s0 * v * v)); P = np.array([pt(v) for v in np.linspace(0, 1, 27)])
        bw(f'cane{i}', sweep(P, ngon(6, 1), size=lambda t: ((0.036 - 0.014 * t) * (1 + 0.16 * (np.abs(((t * 13) % 1) - 0.5) > 0.42)),) * 2, up=(1, 0, 0)), 'cane', 0.42)
        for j in range(6):
            v = 0.50 + 0.088 * j; b = a + j * 2.3; d = rot((0, 1, 0), np.degrees(b)) @ rot((0, 0, 1), 43 + 14 * np.sin(j * 5 + i)) @ A(0, -1, 0); p0 = pt(v); lf = [p0, p0 + d * 0.20 + A(0, -0.01, 0), p0 + d * 0.42 + A(0, -0.06, 0), p0 + d * 0.62 + A(0, -0.16, 0)]; bw(f'leaf{i}{j}', sweep(spline(lf, 5), [(-1, 0.10), (0, -0.10), (1, 0.10), (0, 0.0)], size=lambda t: (0.050 * np.sin(np.pi * min(1, 0.08 + t * 0.92)) ** 0.8 + 0.002, 0.05), up=(0, 1, 0.2), cap=False), 'frond', 0.4)
    for k, yy in enumerate((0.30, -0.22, -0.95)): r = 0.105 if yy > -0.9 else 0.125; bw(f'bind{k}', lathe([(r - 0.010, yy + 0.030), (r + 0.006, yy + 0.022), (r + 0.006, yy - 0.022), (r - 0.010, yy - 0.030)], 14), TR, 0.6)
    s.meta['cane'] = s.O + A(0.9, 0.62, 0)
    return s.done(pal=dict(hot=1, skin=((.62, .345, .215), (.76, .475, .325)), hair=((.012, .010, .012), (.075, .052, .046)), hairtip=(.16, .075, .035), iris=((.24, .10, .03), (.72, .36, .10)), scale=((.040, .100, .205), (.210, .400, .620), (.62, .80, .95)), scalew=0.040, steel=((.006, .013, .040), (.032, .074, .185)), trouser=((.014, .020, .046), (.040, .058, .115)), leather=((.016, .020, .034), (.055, .066, .095)), marks=None))
