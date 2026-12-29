"""Hố Đen, vua nhật thực: thân là khoảng trời sao nhìn xuyên qua được, giáp đen khắc vòng trống đồng, mép cháy lửa, vai trăng khuyết, đại kiếm chẻ đôi. Đầu hố đen, vành tia và áo choàng trời đêm vẽ bằng shader như bản cũ"""
from common import *

def moon(R, open_, thick, deep, n=22, sec=((-1, 0), (0, 1), (1, 0), (0, -1)), z=0.0):  # vầng trăng khuyết: cung tròn dày giữa, nhọn hai mũi; hở lên trên
    far = np.pi - open_; T = np.linspace(-far, far, n + 1); th = lambda t: thick * (1 - (2 * t - 1) ** 2) ** 0.75 + 0.002; P = np.array([A(np.sin(a) * (R - th(i / n) / 2), -np.cos(a) * (R - th(i / n) / 2), z) for i, a in enumerate(T)])
    return sweep(P, sec, size=lambda t: (deep * (0.25 + 0.75 * (1 - (2 * t - 1) ** 2) ** 0.5), th(t) / 2), up=np.array([A(np.sin(a), -np.cos(a), 0) for a in T])), np.array([A(np.sin(a) * (R + 0.002), -np.cos(a) * (R + 0.002), z) for a in T])

def make():
    s = Hero([('macrodetails/caucasian-male-young', 0.6), ('macrodetails/african-male-young', 0.4), ('macrodetails/universal-male-young-maxmuscle-averageweight', 1.0), ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions', 1.0), ('macrodetails/height/male-young-maxmuscle-averageweight-maxheight', 0.6)],
             dict(hip=0.98, neck=0.7, shoulder=0.29, shoulderY=0.55, upper=0.32, fore=0.30, thigh=0.46, shin=0.45), dict(torso=1.18, arm=1.20, fore=1.10, hand=1.22, leg=1.05, shin=1.0, foot=1.05, head=1.0))
    add, Y, h = s.add, s.Y, s.h; TR, OB = 'ember', 'obsid'
    # ---------- Thân trời sao ----------
    nb = s.torso.smooth(2).clip(lambda V: np.minimum.reduce([V[:, y] - (h - 0.10), (s.HY - 0.02) - V[:, y]])); add('bodyN', s.cyl(nb), 'night', 'body', dens=0.3, lod=0.5)
    # ---------- Giáp ngực hai mảnh, hở giữa ----------
    core = s.front(0, Y(1.405)); s.meta['core'] = core
    gap = lambda V: 0.020 + 0.05 * ss(Y(1.34), Y(1.22), V[:, y]) + 0.045 * ss(Y(1.46), Y(1.56), V[:, y])
    s.shell('cuirass', lambda V: np.minimum.reduce([V[:, y] - (Y(1.235) + 0.10 * ss(0.03, 0.18, V[:, x])), V[:, x] - gap(V) * (V[:, z] > 0.0), np.hypot(V[:, x], V[:, z] + 0.002) - 0.100 + 9 * (V[:, y] < s.sy + 0.02), 0.258 - V[:, x] - 0.07 * ss(Y(1.40), Y(1.30), V[:, y])]), lambda V: 0.024 + 0.014 * ss(Y(1.36), Y(1.46), V[:, y]) * (V[:, z] > 0), OB, TR, tr=0.0062, mirror=True, dens=1.2, lod=0.5)
    s.shell('pec', lambda V: np.minimum.reduce([V[:, z] - 0.0, V[:, x] - 0.060 - 0.06 * ss(Y(1.44), Y(1.54), V[:, y]), V[:, y] - (Y(1.360) + 0.10 * np.maximum(V[:, x] - 0.10, 0)), Y(1.545) - V[:, y] - 0.12 * ss(0.10, 0.20, V[:, x]), 0.236 - V[:, x]]), 0.046, OB, 'gold', tr=0.0058, dens=1.3, mirror=True, smooth=3, lod=0.55, thick=0.016)
    for k in range(3): c = s.front(0.052 + 0.012 * k, Y(1.300 - 0.045 * k)); add(f'rib{k}', sweep(spline([c + A(-0.030, -0.018, 0.022), c + A(0.010, 0.0, 0.026), c + A(0.062, 0.012, 0.002), c + A(0.095, 0.036, -0.045)], 7), SEC4, size=lambda t: (0.012 * (1 - 0.7 * t), 0.012 * (1 - 0.7 * t)), up=(0, 0, 1)), OB, 'body', mirror=True, dens=0.9)
    # cổ giáp loe chín cạnh, năm gai dựng sau gáy
    n0 = s.HY - 0.085; col = lathe([(0.118, n0), (0.128, n0 + 0.036), (0.160, n0 + 0.080), (0.196, n0 + 0.125)], 18, 1.0, 0.92, 0.085, 0.915).at(None, (0, -n0, 0)).at(rot((1, 0, 0), -6), (0, n0, -0.004)); cw = ('mix', {'chest': 0.7, 'neck': 0.3}); add('collar', col.rim(0.012), OB, cw, dens=1.1); add('collarT', trim(col, 0.0060, 0.026, 5, 0.0), TR, cw, dens=0.7)
    for i, a in enumerate((-64, -32, 0, 32, 64)): q = np.radians(180 + a); d = A(np.sin(q), 0, np.cos(q)); b = A(0, n0 + 0.10, 0) + d * 0.155; add(f'spike{i}', sweep(spline([b, b + d * 0.050 + A(0, 0.085, 0), b + d * 0.085 + A(0, 0.185 - 0.03 * abs(a) / 32, 0)], 5), SEC4, size=lambda t: (0.022 * (1 - t) + 0.001, 0.010 * (1 - t) + 0.001), up=d), OB, cw, dens=0.8)
    # ---------- Vai: trăng khuyết ôm quả cầu đen ----------
    for k, (R, t0, t1, dy) in enumerate([(0.132, 0.0, 1.35, 0.020), (0.142, 0.95, 1.60, -0.040)]): d = dome(R, t0, t1, (1.02, 0.86, 1.05), 0.0, nv=7 if k == 0 else 3); d = d if k == 0 else d.clip(lambda V: 0.6 + V[:, x] * 5); add(f'pau{k}', s.pau_at(d.rim(0.012), -26, dy), OB, 'pauL', mirror=True, dens=1.15); add(f'pauT{k}', s.pau_at(trim(d, 0.0062, 0.030, 5, 0.002), -26, dy), TR, 'pauL', mirror=True, dens=0.7)
    for k, (R, op, th, dp, tilt, o, dz) in enumerate([(0.300, 0.62, 0.130, 0.042, 34, A(0.055, 0.170, -0.020), 0), (0.185, 0.78, 0.074, 0.028, 48, A(0.100, 0.055, 0.080), 1)]):
        m, ed = moon(R, op, th, dp); Rr = rot((0, 0, 1), -tilt) @ rot((0, 1, 0), 10 if k == 0 else -34); add(f'moon{k}', m.at(Rr, s.a1 + o), OB, 'pauL', mirror=True, dens=1.15); add(f'moonT{k}', sweep(ed @ Rr.T + s.a1 + o, ngon(4, 1), size=lambda t: (0.0068 * (1 - (2 * t - 1) ** 2) ** 0.4 + 0.0008,) * 2, up=Rr @ A(0, 0, 1)), TR, 'pauL', mirror=True, dens=0.7)
    # ---------- Tay: bắp tay trời sao, giáp cẳng tay loe, gai khuỷu, vuốt ----------
    s.armskin(mat='night', dens=0.3); s.hand(OB, d=0.0035, dens=0.9, lod=0.26); add('armlet', s.arm_at(lathe([(0.0700, 0.030), (0.0770, 0.018), (0.0740, -0.020), (0.0660, -0.034)], 14), 0.62), OB, 'armL', mirror=True, dens=0.8)
    s.bracer([(0.094, 0.040), (0.078, -0.01), (0.072, -0.07), (0.076, -0.13), (0.068, -0.19), (0.058, -s.L2 + 0.004)], OB, TR, cut=0.050, tr=0.0060); add('ringF', s.fo(lathe([(0.074, -0.185), (0.081, -0.192), (0.081, -0.206), (0.072, -0.214)], 18)), TR, 'foreTL', mirror=True, dens=0.7)
    ob = unit(A(0.55, 0, -0.83))
    for k, (yy, L) in enumerate([(0.0, 0.215), (-0.075, 0.135), (-0.135, 0.090)]): b = ob * 0.062 + A(0, yy, 0); add(f'fspk{k}', s.fo(sweep(spline([b, b + ob * L * 0.35 + A(0, L * 0.45, 0), b + ob * L * 0.42 + A(0, L, 0)], 5), SEC4, size=lambda t: (0.020 * (1 - t) + 0.001, 0.011 * (1 - t) + 0.001), up=ob)), OB, 'foreL', mirror=True, dens=0.8)
    P = {k: np.array(v) for k, v in s.palm.items()}; HV, W = s.skin.V, s.wt('fiBL'); fi = HV[W > 0.6]; u = fi @ P['a']; cen = np.quantile(u, [0.10, 0.38, 0.64, 0.92])
    for _ in range(12): lab = np.abs(u[:, None] - cen).argmin(1); cen = np.array([u[lab == j].mean() for j in range(4)])
    fdir = unit(np.array(s.rest['fiBL'][1]) - np.array(s.rest['fiBL'][0]))
    for j in range(4): q = fi[lab == j]; tip = q[np.argsort(-(q @ fdir))[:6]].mean(0); add(f'claw{j}', sweep(spline([tip - fdir * 0.024, tip + fdir * 0.012, tip + fdir * 0.036 + P['n'] * 0.012], 4), ngon(5, 1), size=lambda t: ((0.0125 * (1 - t) ** 0.8 + 0.0008),) * 2, up=P['n']), OB, 'fiBL', mirror=True, dens=0.8)
    th = HV[s.wt('thBL') > 0.6]; td = unit(np.array(s.rest['thBL'][1]) - np.array(s.rest['thBL'][0])); tip = th[np.argsort(-(th @ td))[:6]].mean(0); add('clawT', sweep(spline([tip - td * 0.024, tip + td * 0.010, tip + td * 0.032 + P['n'] * 0.008], 4), ngon(5, 1), size=lambda t: ((0.0135 * (1 - t) ** 0.8 + 0.0008),) * 2, up=P['n']), OB, 'thBL', mirror=True, dens=0.8)
    for k, yy in enumerate((0.30, 0.62)): c = s.w1 + P['f'] * 0.085 * yy - P['n'] * 0.021; add(f'handP{k}', boulder((0, 0, 0), (0.036, 0.030, 0.012), 5 + k, 0.05).at(np.stack([P['a'], P['f'], np.cross(P['a'], P['f'])], 1), c), OB, 'handL', mirror=True, dens=0.9)
    # ---------- Hông: đai, sáu phiến nhọn như tia mặt trời, vạt trời sao ----------
    yb = h + 0.040; f = s.belt('belt', yb, 0.078, 0.022, OB, TR, bul=0.008, tr=0.0060); zf = f(np.array([0.0]), 0.032)[0]; add('buckle', flatmesh(octa(0.044, 0.060, 0.022, zf)), OB, 'hips', dens=1.3); add('buckleG', flatmesh(octa(0.017, 0.030, 0.014, zf + A(0, 0, 0.018))), TR, 'hips', dens=1.0)
    for nm, a, L in (('plA', 30, 0.54), ('plB', 90, 0.46), ('plC', 146, 0.56)):
        c, tx, n1, (m, g) = s.plate(nm, a, yb - 0.022, L, 0.190, 0.090, OB, TR, out=0.030, flare=0.135, curve=0.30, tip=lambda q: 0.115 * (1 - np.abs(q)), tr=0.0058, thick=0.014, stiff=110, r=0.120, dens=1.05)
        q = c + n1 * (0.135 * 0.22 ** 1.15 + 0.020) + A(0, -(L + 0.115) * 0.22, 0); Rq = np.stack([tx, A(0, 1, 0), n1], 1); add(f'{nm}G', flatmesh(octa(0.018, 0.034, 0.014)).at(Rq, q), TR, nm + 'L', mirror=True, dens=0.7)
    zt = s.girth(yb)[1] + 0.016
    def tb(u, v): return np.stack([(u - 0.5) * (0.125 + 0.075 * v), yb - 0.03 - 0.60 * v - 0.075 * v * (1 - np.abs(2 * u - 1)), zt + 0.018 + 0.040 * v + 0.010 * v * np.cos((u - 0.5) * 12) - 0.03 * (2 * u - 1) ** 2], 1)
    tw = [A(0, yb - 0.02, zt), A(0, yb - 0.30, zt + 0.030), A(0, yb - 0.68, zt + 0.055)]; pw = ('path', ['hips', 'tabA', 'tabB'], tw); t_ = grid(8, 11, tb, scale=(0.2, 0.65)); add('tabard', t_, 'night', pw, dens=0.3); add('tabardT', trim(t_, 0.0050, 0.034, 4, 0.0), TR, pw, dens=0.55); s.chain('hips', ['tabA', 'tabB'], tw, [60, 26], drag=6, grav=7, leg=1)
    # ---------- Chân ----------
    V = s.skin.V; lg = s.half(s.part((s.wt('hips', 'thighL', 'shinL', 'footL') > 0.6) & (V[:, y] > 0.09) & (V[:, y] < h + 0.02) & (V[:, x] > -0.01))).smooth(2); add('leg', s.cyl(lg, (0.12, 0), 0.09), 'night', 'body', mirror=True, dens=0.3, lod=0.4)
    cs = lathe([(0.108, 0.0), (0.104, -0.07), (0.094, -0.15), (0.088, -0.20)], 18, 1.0, 1.05).clip(lambda V: 0.35 + V[:, x] * 3.0 + V[:, z] * 5.0 + 0.0 * V[:, y]); add('cuisse', cs.rim(0.010).at(s.ft, s.t1 + s.ft @ A(0.004, -0.135, 0.006)), OB, 'thighL', mirror=True, dens=1.0); add('cuisseT', trim(cs, 0.0058, 0.028, 5, 0.001).at(s.ft, s.t1 + s.ft @ A(0.004, -0.135, 0.006)), TR, 'thighL', mirror=True, dens=0.7)
    s.greave(OB, TR, d=0.020, flare=0.016, up=0.060, tr=0.0060); add('knee', s.knee_at(flatmesh(octa(0.070, 0.128, 0.056)), 0.056), OB, 'kneeL', mirror=True, dens=1.2); add('kneeG', s.knee_at(flatmesh(octa(0.020, 0.046, 0.016)), 0.104), TR, 'kneeL', mirror=True, dens=0.9)
    sr = [A(0.137, 0.105, 0.056), A(0.136, 0.22, 0.074), A(0.133, s.ky - 0.10, 0.094)]; add('shinR', sweep(spline(sr, 6), SEC4, size=lambda t: (0.016, 0.018 - 0.008 * t), up=(0, 0, 1)), OB, 'shinL', mirror=True, dens=0.8)
    s.boot(OB, None, curl=0.012, point=0.070, dens=0.9)
    for k in range(3): add(f'sab{k}', sweep(spline([A(0.090 + 0.006 * k, 0.020, 0.085 + 0.042 * k), A(0.150, 0.082 - 0.012 * k, 0.070 + 0.046 * k), A(0.212 - 0.006 * k, 0.020, 0.085 + 0.042 * k)], 6), SEC4, size=lambda t: (0.020, 0.010), up=(0, 1, 0.3)), OB, ('foot',), mirror=True, dens=0.7)
    add('spur', sweep(spline([A(0.139, 0.120, -0.070), A(0.139, 0.165, -0.115), A(0.139, 0.235, -0.135)], 5), SEC4, size=lambda t: (0.013 * (1 - t) + 0.001, 0.016 * (1 - t) + 0.001), up=(0, 0, -1)), OB, 'shinL', mirror=True, dens=0.7)
    # ---------- Đại kiếm Nhật Thực: hai lưỡi đen kẹp khe lửa, chắn tay là vầng trăng ----------
    aw = s.aw; aw('grip', lathe([(0.0255, 0.345), (0.0275, 0.20), (0.0265, 0.05), (0.0285, -0.085)], 10), 'wrap', 0.9); s.rings('ring', (0.345, 0.130, -0.075), 0.0275, 'gold', h=0.014, d=0.010)
    aw('pommel', flatmesh(octa(0.046, 0.072, 0.046, (0, 0.405, 0))), OB, 1.0); aw('pommelG', flatmesh(octa(0.050, 0.030, 0.020, (0, 0.405, 0))), TR, 0.7); aw('pommelH', flatmesh(octa(0.020, 0.030, 0.050, (0, 0.405, 0))), TR, 0.7)
    m, ed = moon(0.215, 0.92, 0.080, 0.030); fl = A(1, -1, 1); aw('guard', m.at(rot((0, 0, 1), 180), (0, -0.115, 0)).at(None, (0, 0, 0)), OB, 1.1); aw('guardT', sweep((ed @ rot((0, 0, 1), 180).T) + A(0, -0.115, 0), ngon(4, 1), size=lambda t: (0.0075 * (1 - (2 * t - 1) ** 2) ** 0.4 + 0.0008,) * 2, up=(0, 0, 1)), TR, 0.7)
    C_ = lambda P, n=22: spline([A(*p, 0) for p in P], n)
    ER = C_([(0.055, -0.235), (0.158, -0.360), (0.138, -0.620), (0.142, -0.900), (0.178, -1.230), (0.140, -1.520), (0.076, -1.720), (0.004, -1.872)]); SR = C_([(0.012, -0.235), (0.018, -0.330), (0.024, -0.620), (0.026, -0.900), (0.026, -1.230), (0.018, -1.480), (0.006, -1.620), (0.002, -1.870)])
    EL = C_([(-0.055, -0.235), (-0.124, -0.360), (-0.088, -0.620), (-0.096, -0.900), (-0.130, -1.200), (-0.090, -1.460), (-0.042, -1.700), (0.0, -1.872)]); SL = C_([(-0.012, -0.235), (-0.014, -0.330), (-0.006, -0.620), (-0.002, -0.900), (-0.002, -1.230), (-0.002, -1.480), (0.002, -1.620), (0.002, -1.870)])
    pf = [(0, .55), (.10, 1.0), (.42, .90), (.60, .52), (.84, .34), (1, 0)]; tw_ = [(0, 1), (.75, .85), (1, .12)]; aw('bladeR', blade2(ER, SR, pf, 0.030, 22, tw_), 'eclblade', 1.2); aw('bladeL', blade2(EL, SL, pf, 0.030, 22, tw_).flip(), 'eclblade', 1.2)
    aw('fire', sweep(C_([(0.0, -0.250), (0.004, -0.62), (0.011, -0.95), (0.011, -1.25), (0.006, -1.50), (0.004, -1.66)], 14), SEC4, size=lambda t: (0.013 * np.sin(np.pi * min(1, 0.12 + 0.88 * t)) ** 0.5 + 0.001, 0.018 * (1 - 0.5 * t)), up=(0, 0, 1)), TR, 0.7)
    for k, (yy, L) in enumerate([(-0.300, 0.115), (-0.395, 0.080)]):
        for sg in (1, -1): aw(f'barb{k}{sg}', sweep(spline([A(sg * 0.075, yy, 0), A(sg * (0.120 + L * 0.5), yy + 0.005, 0), A(sg * (0.130 + L * 0.9), yy + L * 0.65, 0)], 5), SEC4, size=lambda t: (0.012 * (1 - t) + 0.001, 0.024 * (1 - t) + 0.001), up=(0, 1, 0)), OB, 0.8)
    for sd in (1, -1): aw(f'eye{sd}', lathe([(0.0001, 0.016), (0.012, 0.014), (0.017, 0.006), (0.030, 0.008), (0.036, 0.002), (0.034, -0.010)], 16).at(rot((1, 0, 0), 90 * sd), (0, -0.165, sd * 0.030)), 'gold', 1.0); aw(f'eyeG{sd}', ball((0.013, 0.013, 0.008), 8, 6, (0, -0.165, sd * 0.043)), TR, 0.7)
    return s.done(pal=dict(gold=((.52, .25, .055), (.98, .62, .22)), wrap=((.030, .010, .040), (.110, .040, .130)), marks=None))
