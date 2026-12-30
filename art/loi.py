"""Thiên Lôi, thần sét: da xanh mây giông có vân sét, tóc dựng ngược, sừng đồng hình tia chớp, hai vai là hai chiếc trống sấm bằng đồng, cầm lưỡi tầm sét một bên là lưỡi gãy khúc, một bên là mặt trống"""
from common import *

ZIG = lambda P, n: resample([A(*p, 0) if len(p) == 2 else A(*p) for p in P], n=n)  # đường gãy khúc, giữ góc nhọn
def drum(R, H_, n=26):  # trống đồng thu nhỏ: mặt chờm ra, tang phình, lưng thắt, chân loe. Mặt ở y = 0
    return lathe([(R * 1.00, 0.0), (R * 1.05, -0.05 * H_), (R * 0.98, -0.12 * H_), (R * 1.02, -0.26 * H_), (R * 0.98, -0.42 * H_), (R * 0.74, -0.56 * H_), (R * 0.72, -0.76 * H_), (R * 0.96, -1.0 * H_)], n)
def disc(R, n=26):  # mặt trống nhô nhẹ, hoa văn sao nhiều cánh
    m = lathe([(0.0001, 0.010), (R * 0.30, 0.012), (R * 0.42, 0.006), (R * 0.93, 0.004), (R * 1.0, 0.012), (R * 1.04, 0.0)], n); m.uv = m.V[:, [0, 2]] * 0.060 / R; return m
def face(a, b=(0, 0, 1)):  # khung quay trục y về hướng a
    y_ = unit(A(*a)); z_ = unit(A(*b) - y_ * (A(*b) @ y_)); return np.stack([np.cross(y_, z_), y_, z_], 1)

def make():
    s = Hero([('macrodetails/asian-male-young', 0.62), ('macrodetails/african-male-young', 0.18), ('macrodetails/asian-male-old', 0.20), ('macrodetails/universal-male-young-maxmuscle-averageweight', 1.0), ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions', 0.5),
              ('chin/chin-prominent-incr', 0.55), ('chin/chin-width-incr', 0.55), ('chin/chin-bones-incr', 0.5), ('head/head-square', 0.55), ('eyebrows/eyebrows-angle-up', 1.0), ('eyebrows/eyebrows-trans-down', 0.7), ('eyebrows/eyebrows-trans-forward', 1.0), ('nose/nose-scale-horiz-incr', 0.55)] +
             [(f'{a}/{q}-{b}', k) for q in 'lr' for a, b, k in (('eyes', 'eye-scale-incr', 1.1), ('eyes', 'eye-corner2-up', 0.6), ('eyes', 'eye-height2-incr', 0.9), ('cheek', 'cheek-bones-incr', 0.9))],
             dict(hip=0.98, neck=0.66, shoulder=0.30, shoulderY=0.54, upper=0.31, fore=0.28, thigh=0.46, shin=0.45), dict(torso=1.30, arm=1.42, fore=1.30, hand=1.30, leg=1.22, shin=1.14, foot=1.16, head=1.22))
    add, Y, sc, h = s.add, s.Y, s.sc, s.h; TR, BR = 'gold', 'bronze'; rng = np.random.default_rng(6)
    # ---------- Đầu: đai trán đồng, sừng tia chớp, tóc dựng như lửa điện, râu quai nón nhọn, nanh ----------
    HL = lambda V: V[:, y] - (sc[1] + 0.048 - 0.120 * ss(0.050, -0.045, V[:, z]) - 0.088 * ss(0.052, 0.080, np.abs(V[:, x])) * ss(0.064, 0.030, V[:, z]) * (V[:, z] > -0.02))
    s.eyes(); s.brow(k=2.1, pts=((-0.026, 0.0140, 0.005), (-0.008, 0.0235, 0.0065), (0.016, 0.0370, 0.005), (0.050, 0.0560, 0.000))); s.headskin(HL); s.scalp(HL, d=0.008)
    bd = s.band(0.040, 0.013, 0.016, 0.020, BR, TR); fz = bd.V[np.abs(bd.V[:, x]) < 0.012][:, z].max(); add('gem', flatmesh(octa(0.017, 0.030, 0.013, A(0, sc[1] + 0.046, fz + 0.006))), 'spark', 'head', dens=1.6)
    for k, (P, w) in enumerate([([(0.088, 0.035, 0.030), (0.150, 0.075, 0.020), (0.128, 0.128, 0.008), (0.212, 0.190, -0.010), (0.176, 0.232, -0.022), (0.236, 0.352, -0.050)], 0.034), ([(0.090, 0.018, -0.010), (0.150, 0.028, -0.034), (0.140, 0.070, -0.044), (0.205, 0.096, -0.070), (0.236, 0.180, -0.094)], 0.024)]):  # sừng gãy khúc
        add(f'horn{k}', flatmesh(sweep(np.array([sc + A(*p) for p in P]), SEC4, size=lambda t, w=w: (w * (1 - t) ** 0.7 + 0.002, 0.42 * w * (1 - t) ** 0.7 + 0.002), up=(0.2, 0.1, 1))), TR if k else BR, 'head', mirror=True, dens=1.1)
    kn = sc + A(0, 0.060, -0.020); PL = [kn + A(0, 0.05, 0), kn + A(0, 0.17, -0.030), kn + A(0, 0.30, -0.085)]; pw = ('path', ['head', 'topA', 'topB'], PL); s.chain('head', ['topA', 'topB'], PL, [210, 110], drag=7, grav=-1.5)
    for r, (n, tilt, L) in enumerate([(9, 1.05, 0.17), (8, 0.62, 0.25), (6, 0.24, 0.32)]):
        for i in range(n):
            a = (i + 0.5 * r) / n * 2 * np.pi; j = rng.uniform(-1, 1, 3); d = A(np.sin(a) * np.sin(tilt), np.cos(tilt), np.cos(a) * np.sin(tilt) - 0.10); q = s.hr(d + A(0, 0.25, 0), 0.99); l = L * (1 + 0.22 * j[0]) * (1 - 0.35 * (np.cos(a) > 0.6) * (r == 0)); o = unit(d * A(0.85, 1, 0.85) + A(0, 0.5, -0.12)); sd = unit(np.cross(o, A(0, 0, 1) + d)); z_ = 0.030 * (1 if (i + r) % 2 else -1)
            add(f'hair{r}{i}', flatmesh(sweep(np.array([q - o * 0.02, q + o * l * 0.32 + sd * z_ * 0.5, q + o * l * 0.62 - sd * z_ * 0.5, q + o * l + A(0, 0.02, -0.03)]), ngon(5, 1), size=lambda t: (0.034 * (1 - t) ** 0.75 + 0.002, 0.018 * (1 - t) ** 0.75 + 0.002), up=d)), 'hair', pw if r else 'head', dens=0.55)
    for i in range(7): t = (i / 6 - 0.5) * 2; P = [s.hr((np.sin(t * 1.3), -0.05, -0.85), 1.02), s.hr((np.sin(t * 1.2), -0.35, -1.0), 1.14), s.HB + A(t * 0.105, -0.055, -0.135), s.HB + A(t * 0.135, -0.150, -0.160 + 0.03 * abs(t))]; add(f'nape{i}', lock(P, 0.034, 0.013, 6, up=(np.sin(t * 1.4), 0.3, -1), tip=0.08), 'hair', ('mix', {'head': 0.7, 'chest': 0.3}), dens=0.55)
    mz = lambda px, py: s.face(px, py); ey = s.eye[1]
    for r in range(9):  # râu quai nón, ngọn nhọn chĩa ra như tia lửa
        t = (r / 8 - 0.5) * 2; j = rng.uniform(-1, 1, 2); x0 = 0.066 * t; y0 = ey - 0.100 + 0.050 * abs(t) ** 2; L = 0.120 - 0.030 * abs(t); P = [A(x0, y0, mz(x0, y0) - 0.006), A(x0 * 1.15, y0 - L * 0.40, mz(x0 * 0.8, y0 - 0.01) + 0.012), A(x0 * 1.45 + 0.010 * j[0], y0 - L, mz(x0 * 0.6, y0 - 0.01) + 0.026 + 0.010 * j[1])]; add(f'beard{r}', lock(P, 0.019, 0.0105, 5, up=(t * 0.8, 0.1, 1), tip=0.06), 'hair', 'head', dens=0.8)
    y0 = ey - 0.062; add('must', lock([A(0.003, y0 + 0.004, mz(0.003, y0) + 0.004), A(0.026, y0 - 0.002, mz(0.026, y0) + 0.010), A(0.054, y0 - 0.012, mz(0.048, y0 - 0.01) + 0.016), A(0.082, y0 + 0.006, mz(0.056, y0) + 0.014), A(0.108, y0 + 0.046, mz(0.06, y0) - 0.002)], 0.0135, 0.0090, 9, up=(0.2, 0.3, 1), tip=0.06), 'hair', 'head', mirror=True, dens=0.9)
    add('tusk', sweep(spline([A(0.017, ey - 0.090, mz(0.017, ey - 0.085) + 0.002), A(0.020, ey - 0.076, mz(0.017, ey - 0.08) + 0.010), A(0.022, ey - 0.060, mz(0.017, ey - 0.075) + 0.010)], 4), ngon(6, 1), size=lambda t: (0.0050 * (1 - t) + 0.0008,) * 2), 'bone', 'head', mirror=True, dens=1.0)
    # ---------- Thân trần, dây da chéo, đĩa trống trước ngực ----------
    ab = s.torso.clip(lambda V: np.minimum(V[:, y] - (h - 0.02), s.sy + 0.10 - V[:, y])); add('abs', s.cyl(ab), 'skin', 'body', dens=1.3, lod=0.5)
    st = lambda w, y0, k: (lambda V: w - np.abs(V[:, y] - (Y(y0) + k * V[:, x])))
    s.shell('strapA', lambda V: np.minimum.reduce([st(0.026, 1.36, 0.95)(V), 0.265 - np.abs(V[:, x]), V[:, y] - (h + 0.03)]), 0.010, 'leather', TR, tr=0.0050, dens=0.9, lod=0.6, thick=0.010); s.shell('strapB', lambda V: np.minimum.reduce([st(0.026, 1.36, -0.95)(V), 0.265 - np.abs(V[:, x]), V[:, y] - (h + 0.03)]), 0.017, 'leather', TR, tr=0.0050, dens=0.9, lod=0.6, thick=0.010)
    m0 = s.front(0, Y(1.365)) + A(0, 0, 0.034); add('medal', disc(0.088, 28).rim(0.022).at(rot((1, 0, 0), 84), m0), 'medal', 'chest', dens=2.0); add('medalT', lathe([(0.088, 0.010), (0.098, 0.004), (0.098, -0.010), (0.088, -0.016)], 24).at(rot((1, 0, 0), 84), m0), TR, 'chest'); add('medalG', flatmesh(octa(0.024, 0.024, 0.014, m0 + A(0, 0.001, 0.010))), 'spark', 'chest', dens=1.4)
    # ---------- Vai: hai chiếc trống sấm nằm nghiêng, mặt trống ngửa ra ngoài ----------
    F_ = face((0.80, 0.60, 0.10)); c0 = s.a1 + A(0.115, 0.105, 0.0); at = lambda m, o=0.0: m.at(F_, c0 + F_ @ A(0, o, 0))
    add('pauD', at(drum(0.150, 0.215)), BR, 'pauL', mirror=True, dens=1.25); add('pauF', at(disc(0.150)), 'medal', 'pauL', mirror=True, dens=1.7); add('pauT', at(lathe([(0.150, 0.012), (0.164, 0.006), (0.164, -0.010), (0.150, -0.016)], 26)), TR, 'pauL', mirror=True, dens=0.8); add('pauG', at(flatmesh(octa(0.024, 0.030, 0.024)), 0.014), 'spark', 'pauL', mirror=True, dens=1.0)
    for k in range(4): a = k * np.pi / 2 + 0.785; q = lambda r, yy, da=0.0: F_ @ A(np.sin(a + da) * r, yy, np.cos(a + da) * r) + c0; add(f'lug{k}', sweep(np.array([q(0.150, -0.045), q(0.176, -0.080), q(0.150, -0.122)]), ngon(5, 1), size=lambda t: (0.011, 0.007), up=(0, 1, 0)), TR, 'pauL', mirror=True, dens=0.6)  # quai trống
    sp = [A(0.02, 0.05, -0.05), A(0.03, 0.19, -0.10), A(-0.03, 0.22, -0.13), A(0.06, 0.40, -0.20)]; add('pauS', flatmesh(sweep(np.array([s.a1 + p for p in sp]), SEC4, size=lambda t: (0.034 * (1 - t) + 0.002, 0.014 * (1 - t) + 0.002), up=(0.2, 0, 1))), TR, 'pauL', mirror=True, dens=0.8)  # ngạnh sét sau vai
    # ---------- Hông: đai đồng, khóa mặt trống, vạt mây giông, phiến đồng nhọn ----------
    yb = h + 0.040; s.belt('sash', yb + 0.040, 0.090, 0.014, 'red', bul=0.010, wob=0.003); f = s.belt('belt', yb, 0.070, 0.030, BR, TR, bul=0.008, tr=0.0070); zf = f(np.array([0.0]), 0.036)[0]; add('buckle', disc(0.066, 24).rim(0.020).at(rot((1, 0, 0), 88), zf + A(0, 0, 0.008)), 'medal', 'hips', dens=2.0); add('buckleG', flatmesh(octa(0.019, 0.019, 0.012, zf + A(0, 0, 0.018))), 'spark', 'hips', dens=1.2)
    s.pants('trouser', puff=0.030, base=0.006, fold=0.009, hem=TR)
    for nm, a, L, w0, w1 in (('plF', 0, 0.56, 0.150, 0.210), ('plA', 50, 0.44, 0.165, 0.235), ('plB', 98, 0.50, 0.165, 0.240), ('plC', 142, 0.46, 0.165, 0.235), ('plD', 180, 0.60, 0.160, 0.235)):
        s.plate(nm, a, yb - 0.022, L, w0, w1, 'storm', TR, out=0.026, flare=0.100, curve=0.36, tip=lambda q: 0.060 * (1 - np.abs(((q * 1.5 + 2.5) % 1) - 0.5) * 2) - 0.02, stiff=66, thick=0.007, nu=12, nv=7, tr=0.0066, dens=0.85, r=0.126)
    for nm, a in (('tzA', 50), ('tzB', 98), ('tzC', 142)):
        s.plate(nm, a, yb - 0.020, 0.22, 0.140, 0.060, BR, TR, out=0.044, flare=0.070, curve=0.42, tip=lambda q: 0.075 * (1 - np.abs(q)), stiff=110, thick=0.014, nu=6, nv=4, tr=0.0060, dens=1.0, r=0.150)
    # ---------- Tay: đai bắp tay, giáp cẳng tay đồng có gai ----------
    s.armskin(dens=0.95); s.hand('skin'); add('armlet', s.arm_at(lathe([(0.0820, 0.024), (0.0920, 0.015), (0.0920, -0.015), (0.0820, -0.024)], 18), 0.62), BR, 'armL', mirror=True, dens=0.8)
    s.bracer([(0.0900, 0.016), (0.0860, -0.04), (0.0760, -0.11), (0.0660, -0.18), (0.0640, -s.L2 + 0.004)], BR, TR, cut=0.040, tr=0.0076); add('bracerG', s.fo(flatmesh(octa(0.013, 0.034, 0.018, A(0.066, -0.085, -0.040)))), 'spark', 'foreL', mirror=True, dens=1.1)
    ob = unit(A(0.45, 0, -0.89)); b = ob * 0.070 + A(0, -0.010, 0); add('elbow', s.fo(flatmesh(sweep(np.array([b, b + ob * 0.055 + A(0, 0.050, 0), b + ob * 0.045 + A(0, 0.085, 0), b + ob * 0.105 + A(0, 0.175, 0)]), SEC4, size=lambda t: (0.026 * (1 - t) + 0.001, 0.015 * (1 - t) + 0.001), up=ob))), BR, 'foreL', mirror=True, dens=0.8)
    # ---------- Chân: ống đồng, gối nhọn, giày da bọc mũi đồng ----------
    s.greave(BR, TR, d=0.020, flare=0.016, up=0.070, tr=0.0080); add('knee', s.knee_at(flatmesh(octa(0.070, 0.104, 0.052)), 0.054), BR, 'kneeL', mirror=True, dens=1.2); add('kneeG', s.knee_at(flatmesh(octa(0.020, 0.036, 0.016)), 0.100), 'spark', 'kneeL', mirror=True, dens=1.0)
    s.boot('leather', BR, curl=0.040, wide=0.012, capz=0.055, ankle=TR)
    # ---------- Lưỡi tầm sét: cán ngắn quấn da, một bên lưỡi đồng gãy khúc như tia chớp, một bên là mặt trống để giáng ----------
    aw = s.aw; aw('pole', lathe([(0.0250, 0.56), (0.0250, 0.1), (0.0260, -0.55), (0.0290, -1.02)], 10), 'wood', 0.7); s.rings('ring', (0.54, 0.21, -0.17, -0.62), 0.0255, TR, h=0.020, d=0.012); aw('grip', lathe([(0.0258, 0.190), (0.0292, 0.182), (0.0292, -0.142), (0.0258, -0.150)], 10), 'wrap', 0.8)
    aw('pomm', flatmesh(octa(0.040, 0.066, 0.040, (0, 0.610, 0))), BR, 1.0)
    n = 40; E = ZIG([(0.045, -0.800), (0.255, -0.590), (0.300, -0.800), (0.470, -0.790), (0.395, -0.965), (0.570, -1.090), (0.375, -1.150), (0.390, -1.420), (0.045, -1.215)], n); S_ = np.linspace(A(0.0, -0.830, 0), A(0.0, -1.190, 0), n + 1)
    pf = [(0, .85), (.20, 1.0), (.32, .84), (.66, .66), (.76, .38), (1, 0)]; aw('axe', blade2(E, S_, pf, 0.050, n), 'thunder', 1.3)
    R_ = face((-1, 0, 0)); aw('ham', drum(0.150, 0.250, 22).at(R_, (-0.250, -1.010, 0)), BR, 1.2); aw('hamF', disc(0.150, 24).at(R_, (-0.250, -1.010, 0)), 'medal', 1.6); aw('hamT', lathe([(0.150, 0.014), (0.166, 0.008), (0.166, -0.012), (0.150, -0.018)], 24).at(R_, (-0.250, -1.010, 0)), TR, 0.8); aw('hamG', flatmesh(octa(0.022, 0.030, 0.030)).at(None, (-0.264, -1.010, 0)), 'spark', 1.0)
    aw('core', flatmesh(lathe([(0.030, -0.770), (0.062, -0.800), (0.074, -0.900), (0.074, -1.120), (0.062, -1.220), (0.030, -1.250)], 8)), BR, 1.0); s.rings('cr', (-0.800, -1.220), 0.060, TR, h=0.018, d=0.012, n=10)
    aw('tip', flatmesh(sweep(ZIG([(0.0, -1.230), (0.030, -1.330), (-0.020, -1.370), (0.006, -1.520)], 6), SEC4, size=lambda t: (0.038 * (1 - t) + 0.001, 0.022 * (1 - t) + 0.001), up=(0, 0, 1))), 'thunder', 0.9)
    for sd in (1, -1): aw(f'gemW{sd}', flatmesh(octa(0.030, 0.050, 0.018, (0.0, -1.010, sd * 0.074))), 'spark', 1.1)
    return s.done(pal=dict(bolt=1, skin=((.040, .135, .330), (.130, .330, .600)), hair=((.010, .014, .040), (.055, .085, .190)), hairtip=(.30, .66, 1.0), hairshine=(.05, .09, .20), brow=(.60, .82, 1.0), iris=((.95, .72, .10), (1., 1., .72)), eyeglow=1.0, gold=((.50, .24, .060), (.96, .64, .25)), trouser=((.010, .014, .034), (.034, .044, .090)), red=((.12, .010, .022), (.36, .030, .055)), leather=((.022, .018, .024), (.080, .062, .070)), wood=((.012, .012, .020), (.060, .055, .080)), wrap=((.090, .018, .020), (.300, .060, .050)), marks=None))
