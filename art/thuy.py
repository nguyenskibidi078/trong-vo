"""Thủy Tinh, thần nước: giáp sơn mài xanh nước sâu nẹp vàng, vảy cá, vây rồng, vai là sóng đang đổ"""
import numpy as np
from kit import *
import body as BD, kit
x, y, z = 0, 1, 2

def make():
    B = BD.build(BD.THUY, fat=dict(torso=1.03, arm=1.1, fore=1.06, hand=1.16, leg=1.02, shin=1.0, foot=1.04, head=1.15)); names = B['names']; ix = {n: i for i, n in enumerate(names)}; rest = {k: list(v) for k, v in B['rest'].items()}
    skin = M(B['V'], [B['F'][i] for i in B['G']['body']], None, B['W']).compact(); eyeV = B['V'][sorted({i for k in B['G']['helper-l-eye'] for i in B['F'][k]})]; eye = eyeV.mean(0)
    wt = lambda *b, W=skin.W: sum(W[:, ix[q]] for q in b); part = lambda keep: M(skin.V, [f for f in skin.F if keep[list(f)].all()], skin.uv, skin.W).compact()
    out = []
    def add(n, m, mat, w, mirror=False, dens=1.0, **k): m = orient(m); out.append(dict(n=n, m=m, mat=mat, w=w, mirror=mirror, dens=dens, **k)); return m
    cyl = lambda m, ax=(0, 0), r=0.15: M(m.V, m.F, np.stack([np.arctan2(m.V[:, 0] - ax[0], m.V[:, 2] - ax[1]) * r, -m.V[:, 1]], 1), m.W)
    half = lambda m: m.clip(lambda V: V[:, 0] + 1e-9)
    kit.REF[:] = [(A(0, 0.98, 0), A(0, 1.66, -0.01)), (A(0, 1.66, -0.01), A(0, 1.86, 0)), *[(np.array(rest[k][0]) * A(q, 1, 1), np.array(rest[k][1]) * A(q, 1, 1)) for k in ('armL', 'foreL', 'handL', 'thighL', 'shinL', 'footL') for q in (1, -1)]]
    HB = A(0, rest['head'][0][1], 0)  # gốc đầu
    torso = part((wt('hips', 'spine', 'chest', 'clavL', 'clavR', 'neck', 'thighL', 'thighR', 'armTL', 'armTR') > 0.6) & (skin.V[:, y] > 0.85) & (skin.V[:, y] < 1.72))
    soft = torso.smooth(10, 0.6)
    front = lambda x0, y0, S=soft: S.V[(((S.V[:, x] - x0) ** 2 + (S.V[:, y] - y0) ** 2) + (S.V[:, z] < 0.02) * 9).argmin()]

    # ---------- Đầu: mặt trẻ, tóc dài vuốt ngược, đai vàng ngọc bích, mào vây rồng ----------
    head = part((wt('head', 'neck', 'chest') > 0.5) & (skin.V[:, y] > 1.555) & (np.abs(skin.V[:, x]) < 0.125)); 
    for s in (1,): add('eye', ball((0.0172, 0.0165, 0.0172), 12, 8, eye), 'eye', 'head', mirror=True, dens=1.5)
    HF = skin.V[(wt('head') > 0.6) & (skin.V[:, z] > 0.02)]; face = lambda px, py: HF[np.argsort((HF[:, x] - px) ** 2 + (HF[:, y] - py) ** 2)[:3], z].max()
    brow = [A(eye[0] + a, eye[1] + b, face(eye[0] + a, eye[1] + b) + c) for a, b, c in ((-0.022, 0.0175, 0.002), (-0.006, 0.0245, 0.0025), (0.013, 0.0305, 0.002), (0.034, 0.0265, -0.001))]
    add('brow', lock(brow, 0.0058, 0.0036, 5, up=(0, 0.2, 1), sides=5, tip=0.1), 'hair', 'head', mirror=True)
    top = skin.V[:, y].max(); sc = A(0, top - 0.105, -0.004); HV = skin.V[(wt('head') > 0.6) & (skin.V[:, y] > sc[1] - 0.13)] - sc; HU = unit(HV); hr = lambda d, k=1.0: (lambda q: sc + q * np.linalg.norm(HV[np.argsort(-(HU @ q))[:4]], axis=1).mean() * k)(unit(np.array(d, float)))  # điểm trên da đầu theo hướng d
    HL = lambda V: V[:, y] - (sc[1] + 0.052 - 0.135 * ss(0.050, -0.045, V[:, z]) - 0.030 * ss(0.045, 0.080, np.abs(V[:, x])) * (V[:, z] > -0.02))  # đường chân tóc
    add('head', head.clip(lambda V: np.minimum(0.022 - HL(V), V[:, z] + 0.075 + 9 * (V[:, y] > 1.66))), 'skin', 'body', dens=2.3, lod=0.45)
    skull = part((wt('head') > 0.6) & (skin.V[:, y] > sc[1] - 0.11)); scalp = skull.clip(HL).smooth(3).inflate(0.006); add('scalp', cyl(scalp), 'hair', 'head', dens=0.6, lod=0.3)
    # mai tóc ôm má
    for k, (a, w) in enumerate([(0.0, 0.021), (0.016, 0.017)]):
        P = [hr((0.80, 0.62, 0.45 - a * 9), 1.03), hr((1.0, 0.10, 0.50 - a * 10), 1.07), hr((1.0, -0.45, 0.46 - a * 11), 1.12), HB + A(0.106 + a, -0.035, 0.050 - a), HB + A(0.118 + a, -0.125, 0.085 - a), HB + A(0.104 + a * 2, -0.235, 0.118)]
        add(f'side{k}', lock(P, w, 0.008, 9, up=(0.9, 0.1, 0.4), tip=0.1), 'hair', ('chain', ['head', 'hsA', 'hsB'], [HB[1] + 0.03, HB[1] - 0.06, HB[1] - 0.15]), mirror=True, dens=0.8)
    # tóc sau: ba lớp lọn vuốt ngược rồi đổ xuống lưng
    rng = np.random.default_rng(5); hchain = ('chain', ['head', 'hairA', 'hairB', 'hairC'], [HB[1] + 0.04, HB[1] - 0.06, HB[1] - 0.2, HB[1] - 0.34])
    for r, (n, e, L, w, dz) in enumerate([(5, 0.85, 0.30, 0.034, 0.0), (6, 0.45, 0.40, 0.035, 0.012), (6, 0.12, 0.50, 0.036, 0.0)]):
        for i in range(n):
            t = (i / (n - 1) - 0.5) * 2; ax = t * (0.72 if r == 0 else 0.98); d0 = A(np.sin(ax * 1.35), e, 0.55 - 0.5 * r + -abs(t) * 0.25) if r < 2 else A(np.sin(ax * 1.5), 0.1, -0.75); j = rng.uniform(-1, 1, 4)
            P = [hr(d0, 1.05), hr((d0[0] * 1.02, d0[1] * 0.75, d0[2] - 0.75), 1.10 + 0.02 * (r == 0)), hr((d0[0] * 0.85, -0.25, -1.0), 1.16), HB + A(t * 0.075, -0.035, -0.112 - dz), HB + A(t * 0.095 + 0.010 * j[0], -0.035 - L * 0.45, -0.150 - dz - 0.015 * j[1]), HB + A(t * 0.115 + 0.018 * j[2], -0.035 - L, -0.158 - dz + 0.018 * j[3])]
            add(f'hair{r}{i}', lock(P, w * (1 - 0.12 * abs(t)), 0.0115, 9, up=(d0[0] * 0.8, 0.8, 0.5) if r < 2 else (d0[0], 0.3, -1), tip=0.08), 'hair', hchain, dens=0.62)
    # đai trán, mặt ngọc
    BY = lambda V: sc[1] + 0.040 + 0.10 * (V[:, z] - 0.09) * (V[:, z] < 0.09); BH = lambda V: 0.0115 + 0.024 * ss(0.050, 0.0, np.abs(V[:, x])) * (V[:, z] > 0)
    band = skull.smooth(6).clip(lambda V: np.minimum(BY(V) + BH(V) - V[:, y], V[:, y] - (BY(V) - 0.0115 - 0.010 * ss(0.03, 0.0, np.abs(V[:, x])) * (V[:, z] > 0)))).inflate(0.0145); add('band', cyl(band.rim(0.008), (0, 0), 0.1), 'lacquer', 'head', dens=1.3, lod=0.5); add('bandT', trim(band, 0.0046, 0.018, 5, 0.0), 'gold', 'head')
    g0 = band.V[((np.abs(band.V[:, x]) < 0.012) * 1.0 * band.V[:, z]).argmax()] * A(0, 0, 1) + A(0, sc[1] + 0.050, 0); add('gem', ball((0.0115, 0.0185, 0.008), 8, 6, g0 + A(0, 0, 0.002)), 'jade', 'head', dens=1.5)
    # mào giữa và vây tai
    def rib(o, d, L, bend, n=4): d = unit(np.array(d, float)); b = np.array(bend, float); return [np.array(o) + d * L * t + b * L * t * t for t in np.linspace(0, 1, n)]
    crest = [rib(sc + A(0, 0.082 - 0.030 * t * t - 0.045 * t ** 3, 0.082 - 0.165 * t), (0, 1.0 - 0.50 * t, 0.42 - 1.35 * t), l, (0, 0.10, -0.42)) for t, l in zip(np.linspace(0, 1, 7), (0.105, 0.165, 0.200, 0.205, 0.185, 0.150, 0.110))]
    b, w = fin(crest, 0.0072, 0.42, 3, 5, 5); add('crest', b, 'gold', 'head', dens=0.8); add('crestW', w, 'web', 'head', dens=0.9)
    ear = [rib(sc + A(0.088, 0.014 - 0.016 * i, -0.012 - 0.006 * i), (0.62 - 0.05 * i, 0.86 - 0.40 * i, -0.62 - 0.08 * i), l, (0.10, 0.10, -0.20)) for i, l in enumerate((0.150, 0.180, 0.160, 0.115))]
    b, w = fin(ear, 0.0066, 0.42, 3, 5, 5); add('ear', b, 'gold', 'head', mirror=True, dens=0.8); add('earW', w, 'web', 'head', mirror=True, dens=0.9); add('earB', ball((0.012, 0.021, 0.019), 8, 5, sc + A(0.090, 0.0, -0.016)), 'gold', 'head', mirror=True)
    horn = [sc + A(0.052, 0.062, 0.060), sc + A(0.082, 0.118, 0.050), sc + A(0.108, 0.172, 0.010), sc + A(0.112, 0.222, -0.052)]
    add('horn', sweep(spline(horn, 8), ngon(6, 0.0115), size=lambda t: (1.05 - 0.98 * t, 1.05 - 0.98 * t), up=(0, 0, 1)), 'gold', 'head', mirror=True, dens=0.9)

    # ---------- Thân: áo vảy, giáp ngực sơn mài, cổ giáp, huy hiệu mặt trời ----------
    mail = soft.clip(lambda V: np.minimum.reduce([V[:, y] - 1.02, 1.33 - V[:, y], 0.24 - np.abs(V[:, x])])).inflate(0.010); add('mail', cyl(mail), 'scale', 'body', dens=1.0, lod=0.45)
    ch = soft.clip(lambda V: np.minimum.reduce([V[:, y] - (1.225 + 0.10 * np.minimum(np.abs(V[:, x]), 0.16) / 0.16 + 0.03 * (V[:, z] < -0.02)), np.hypot(V[:, x], V[:, z] + 0.002) - 0.094 + 9 * (V[:, y] < 1.56), 0.215 - np.abs(V[:, x]) - 0.06 * ss(1.40, 1.30, V[:, y])]))
    ch = ch.inflate(0.022 + 0.010 * ss(1.38, 1.46, ch.V[:, y]) * (ch.V[:, z] > 0)); add('cuirass', cyl(ch.rim(0.014)), 'lacquer', 'body', dens=1.15, lod=0.5); add('cuirassT', trim(ch, 0.0085, 0.030, 5, 0.002), 'gold', 'body', dens=0.8)
    # hai mảnh ngực úp ngoài
    pec = half(soft.inflate(0.036)).clip(lambda V: np.minimum.reduce([V[:, z] - 0.0, V[:, x] - 0.030 - 0.05 * ss(1.44, 1.52, V[:, y]), V[:, y] - (1.375 - 0.030 * np.sin(np.clip((V[:, x] - 0.03) / 0.16, 0, 1) * np.pi) + 0.035 * ss(0.12, 0.19, V[:, x])), 1.545 - V[:, y] - 0.10 * ss(0.08, 0.17, V[:, x]), 0.196 - V[:, x]])).smooth(4)
    add('pec', cyl(pec.rim(0.012)), 'lacquer', 'body', mirror=True, dens=1.2, lod=0.55); add('pecT', trim(pec, 0.0072, 0.026, 5, 0.002), 'gold', 'body', mirror=True, dens=0.8)
    m0 = front(0, 1.40) + A(0, 0.005, 0.034); disc = lathe([(0.0001, 0.012), (0.018, 0.012), (0.024, 0.009), (0.052, 0.006), (0.060, 0.010), (0.064, 0.004), (0.062, -0.008)], 28); disc.uv = disc.V[:, [0, 2]].copy(); add('medal', disc.at(rot((1, 0, 0), 84), m0), 'medal', 'chest', dens=2.0); add('medalG', ball((0.0165, 0.0165, 0.010), 10, 6, m0 + A(0, 0.001, 0.012)), 'jade', 'chest', dens=1.6)
    for k in range(3): c = front(0.0, 1.325 - 0.030 * k) + A(0, 0, 0.030 - 0.004 * k); add(f'spineG{k}', ball((0.013 - 0.002 * k, 0.017 - 0.002 * k, 0.008), 6, 4, c), 'gold', 'body', dens=0.8)
    # cổ giáp loe, hở trước
    col = lathe([(0.094, 1.590), (0.086, 1.630), (0.094, 1.668), (0.112, 1.705)], 22, 1.0, 1.0, 0.085, 0.915).at(rot((1, 0, 0), 9), (0, -0.002, -0.262)); col.uv = np.stack([col.uv[:, 0], -col.V[:, y]], 1); add('collar', col.rim(0.008), 'lacquer', ('mix', {'chest': 0.75, 'neck': 0.25}), dens=1.0); add('collarT', trim(col, 0.0070, 0.026, 5, 0.0), 'gold', ('mix', {'chest': 0.75, 'neck': 0.25}), dens=0.8)

    # ---------- Hông: đai lụa son, khóa đầu sóng, giáp váy vảy, vạt trước vạt sau ----------
    ry = lambda a, yy: A(np.sin(a) * 0.186, yy, np.cos(a) * 0.146 + 0.012)
    def ringf(y0, h, bul, out, wob=0): return lambda u, v: np.stack([np.sin(u * 2 * np.pi) * (0.178 + out + bul * np.sin(v * np.pi) + wob * np.sin(v * 9 + 3 * np.sin(u * 12.566))), np.full_like(u, y0) - (v - 0.5) * h + 0.012 * np.cos(u * 2 * np.pi), np.cos(u * 2 * np.pi) * (0.138 + out + bul * np.sin(v * np.pi) + wob * np.sin(v * 9 + 3 * np.sin(u * 12.566))) + 0.012], 1)
    add('sash', grid(30, 7, ringf(1.075, 0.098, 0.012, 0.0, 0.0035), loop=True, scale=(1.05, 0.1)), 'red', ('mix', {'hips': 0.6, 'spine': 0.4}), dens=0.8)
    belt = grid(30, 2, ringf(1.058, 0.034, 0.004, 0.014), loop=True, scale=(1.05, 0.034)); add('belt', belt, 'lacquer', ('mix', {'hips': 0.8, 'spine': 0.2}), dens=0.8); add('beltT', trim(belt, 0.0055, 0.034, 5, 0.0), 'gold', ('mix', {'hips': 0.8, 'spine': 0.2}), dens=0.7)
    # khóa đai: khiên nhỏ hình vỏ sò có ngọc
    def shell(R, H, n=7, th=0.012, nu=14, nv=6): return lambda u, v: np.stack([np.sin((u - 0.5) * 2.5) * R * v * (1 + 0.05 * np.cos((u - 0.5) * 2 * np.pi * n)), -np.cos((u - 0.5) * 2.5) * H * v * (1 + 0.07 * np.cos((u - 0.5) * 2 * np.pi * n)) + H * 0.35, th * np.sin(np.clip(v, 0, 1) * np.pi * 0.85) + 0.0035 * np.cos((u - 0.5) * 2 * np.pi * n) * v], 1)
    bk = grid(28, 5, shell(0.062, 0.080), scale=(0.14, 0.08)); add('buckle', bk.rim(0.012).at(None, (0, 1.066, 0.166)), 'gold', 'hips', dens=1.4); add('buckleG', ball((0.014, 0.018, 0.010), 8, 6, (0, 1.080, 0.176)), 'jade', 'hips', dens=1.3)
    # giáp váy hai bên: ba lớp phiến vảy gấu lượn sóng
    for k in range(3):
        y1, h, ou = 1.035 - 0.118 * k, 0.175, 0.012 + 0.030 * k
        def tas(u, v, y1=y1, h=h, ou=ou, k=k): a = np.radians(30 + 112 * u); r = 1 + (ou + 0.055 * v) / 0.17; wv = 0.016 * np.cos((u - 0.5) * 2 * np.pi * 3); return np.stack([np.sin(a) * 0.184 * r, y1 - (h + wv) * v, np.cos(a) * 0.146 * r + 0.006], 1)
        t = grid(12, 5, tas, scale=(0.36, 0.175)); add(f'tas{k}', t.rim(0.010, None), 'scale' if k != 1 else 'lacquer', 'tas', mirror=True, dens=0.95); add(f'tasT{k}', trim(t, 0.0068, 0.030, 5, 0.002), 'gold', 'tas', mirror=True, dens=0.75)
    # vạt trước, vạt sau: lụa xanh thẫm viền vàng
    def drape(z0, sg, w0, w1, y0, y1, amp, out): return lambda u, v: np.stack([(u - 0.5) * (w0 + (w1 - w0) * v ** 0.8), y0 - (y0 - y1) * v + 0.05 * v * (1 - (2 * u - 1) ** 2) * -1 * (v > 0), sg * (z0 + out * v ** 1.2 + amp * v ** 0.7 * np.cos((u - 0.5) * 2 * np.pi * 2.0) - 0.035 * (2 * u - 1) ** 2)], 1)
    fr = grid(12, 12, drape(0.170, 1, 0.125, 0.215, 1.045, 0.40, 0.012, 0.045), scale=(0.2, 0.62)); add('tabard', fr, 'cloth', ('chain', ['hips', 'tabA', 'tabB'], [1.04, 0.86, 0.62]), dens=0.9); add('tabardT', trim(fr, 0.0058, 0.036, 4, 0.0, soft=1), 'gold', ('chain', ['hips', 'tabA', 'tabB'], [1.04, 0.86, 0.62]), dens=0.6)
    bkp = grid(14, 12, drape(0.150, -1, 0.250, 0.40, 1.045, 0.36, 0.014, 0.06), scale=(0.4, 0.66)).flip(); add('backp', bkp, 'cloth', ('chain', ['hips', 'bakA', 'bakB'], [1.04, 0.86, 0.60]), dens=0.65)
    # dải lụa son buông hông trái
    for k, (ang, L, w0) in enumerate([(36, 0.60, 0.062), (47, 0.47, 0.056)]):
        q = np.radians(ang); n0 = unit(A(np.sin(q) * 1.0, 0, np.cos(q) * 1.15)); t0_ = np.cross(A(0, 1, 0), n0)
        def tl(u, v, L=L, w0=w0, n0=n0, t0_=t0_, k=k): s_ = (u - 0.5) * w0 * (0.75 + 0.5 * v); fork = 0.055 * np.abs(2 * u - 1) * (v > 0.99); yy = 1.085 - (L + fork) * v; o_ = 0.178 + 0.022 + 0.052 * ss(0, 0.35, v) - 0.012 * k + 0.0085 * np.cos((u - 0.5) * 9.5) * (0.4 + v); return n0 * A(1, 1, 0.80) * o_[:, None] + t0_ * s_[:, None] + np.stack([0 * u, yy, 0 * u + 0.012], 1)
        tm = grid(6, 10, tl, scale=(w0, L)); add(f'tail{k}', tm, 'red', ('chain', ['hips', 'tailA', 'tailB'], [1.0, 0.86, 0.68]), dens=0.75)

    # ---------- Chân: quần vải thẫm phồng, xà cạp giáp, ủng mũi cong ----------
    leg = part((wt('hips', 'thighL', 'thighR', 'shinL', 'shinR', 'spine') > 0.7) & (skin.V[:, y] > 0.36) & (skin.V[:, y] < 1.10)); leg = half(leg.smooth(6)); fold = lambda V: 0.004 + 0.012 * ss(0.92, 0.80, V[:, y]) + 0.018 * ss(0.95, 0.60, V[:, y]) * ss(0.44, 0.56, V[:, y]) + 0.007 * np.sin(V[:, y] * 62 + 2.2 * np.sin(np.arctan2(V[:, x] - 0.12, V[:, z]) * 2 + V[:, y] * 9))
    add('pants', cyl(leg.inflate(fold(leg.V)), (0.12, 0), 0.09), 'trouser', 'body', mirror=True, dens=0.6, lod=0.5)
    sh = part((wt('shinL', 'footL', 'thighL') > 0.8) & (skin.V[:, y] > 0.03) & (skin.V[:, y] < 0.60) & (skin.V[:, x] > 0)).smooth(5); kx = 0.128
    gr = sh.inflate(0.017 + 0.012 * ss(0.36, 0.46, sh.V[:, y])).clip(lambda V: np.minimum(V[:, y] - (0.095 + 0.02 * (V[:, z] < -0.02)), 0.435 + 0.075 * ss(0.0, 0.05, V[:, z]) - V[:, y])); add('greave', cyl(gr.rim(0.010), (0.13, -0.01), 0.06), 'lacquer', 'shinL', mirror=True, dens=1.0, lod=0.45); add('greaveT', trim(gr, 0.0075, 0.028, 5, 0.002), 'gold', 'shinL', mirror=True, dens=0.75)
    ridge = [A(0.134, 0.115, 0.052), A(0.134, 0.22, 0.066), A(0.132, 0.34, 0.080), A(0.130, 0.44, 0.088)]; add('shinR', sweep(spline(ridge, 7), ngon(4, 0.016, 0.012), size=lambda t: (0.45 + 0.75 * t, 0.5 + 0.7 * t), up=(0, 0, 1)), 'gold', 'shinL', mirror=True, dens=0.8)
    kn = grid(20, 5, shell(0.074, 0.098, 7, 0.030), scale=(0.18, 0.1)); kk = lambda m: m.at(rot((1, 0, 0), 180) @ rot((0, 1, 0), 180), (0.128, 0.515, 0.066)); add('knee', kk(kn.rim(0.012)), 'scale', 'kneeL', mirror=True, dens=1.2); add('kneeT', kk(trim(kn, 0.0068, 0.024, 5, 0.002)), 'gold', 'kneeL', mirror=True, dens=0.8); add('kneeG', ball((0.013, 0.017, 0.010), 8, 5, (0.128, 0.492, 0.098)), 'jade', 'kneeL', mirror=True, dens=1.2)
    ip = lambda t, K: np.interp(t, *zip(*K)); fx, fz0, FL = 0.146, -0.088, 0.305
    def bootf(d=0.0, t0=0.0): return lambda u, v: (lambda t, a: np.stack([fx + 0.012 * t + np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.75 * (ip(t, [(0, .022), (.06, .036), (.16, .043), (.35, .042), (.62, .054), (.82, .044), (.94, .024), (1, .006)]) + d), (lambda lo, hi: lo + (hi - lo) * (0.5 + 0.5 * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.8))(-0.006 + 0.058 * ss(0.72, 1.0, t) ** 1.6 - d * 0.3, ip(t, [(0, .06), (.08, .105), (.22, .135), (.36, .118), (.55, .080), (.78, .058), (.92, .055), (1, .058)]) + d), fz0 + FL * t], 1))(t0 + (1 - t0) * v, u * 2 * np.pi)
    bt = grid(14, 11, bootf(), loop=True, scale=(0.24, 0.3)).weld(1e-6); add('boot', bt, 'leather', ('foot',), mirror=True, dens=0.7)
    add('shaft', lathe([(0.050, 0.205), (0.047, 0.15), (0.050, 0.085)], 14, 1, 1.12).at(None, (0.139, 0, -0.026)), 'leather', 'body', mirror=True, dens=0.5)
    cap = grid(14, 6, bootf(0.0045, 0.50), loop=True, scale=(0.24, 0.15)).weld(1e-6).clip(lambda V: V[:, z] - 0.085 - 0.9 * np.abs(V[:, x] - 0.153)); add('toecap', cap, 'gold', ('foot',), mirror=True, dens=0.8); add('ankle', lathe([(0.052, 0.030), (0.061, 0.022), (0.061, -0.004), (0.054, -0.012)], 16, 1, 1.12).at(None, (0.139, 0.098, -0.024)), 'gold', 'shinL', mirror=True, dens=0.6)

    # ---------- Vai: ba lớp giáp và ngọn sóng đang đổ ----------
    a1 = np.array(rest['armL'][0]); Rs = rot((0, 0, 1), -34)  # trục vai ngả ra ngoài
    def dome(R, th0, th1, sc_, wave=0.0, n=3): return lambda u, v: (lambda a, t: np.stack([np.sin(a) * np.sin(t) * R * sc_[0], np.cos(t) * R * sc_[1], np.cos(a) * np.sin(t) * R * sc_[2]], 1))(u * 2 * np.pi, th0 + (th1 - th0) * v * (1 + wave * np.cos(u * 2 * np.pi * n)))
    for k, (R, t0, t1, dy) in enumerate([(0.150, 0.0, 1.30, 0.030), (0.146, 0.75, 1.52, -0.018), (0.136, 0.95, 1.62, -0.070)]):
        d = grid(22, 6 if k == 0 else 3, dome(R, t0, t1, (0.98, 0.80, 1.08), 0.05), loop=True, scale=(0.9, 0.16)); d = d.weld(1e-6) if k == 0 and False else d
        cut = d.clip(lambda V: 0.6 + V[:, x] * 6 + 9 * (V[:, y] > 0.05)) if k else d; P = lambda m, dy=dy: m.at(Rs, a1 + A(0.012, 0.004, 0) + Rs @ A(0, dy, 0))
        add(f'pau{k}', P(cut.rim(0.012)), 'lacquer' if k != 1 else 'scale', 'pauL', mirror=True, dens=1.15); add(f'pauT{k}', P(trim(cut, 0.0085, 0.030, 5, 0.002, pick=lambda c, V: np.ptp(V, axis=0).max() > 0.12)), 'gold', 'pauL', mirror=True, dens=0.8)
    # ba ngọn sóng cong móc xếp từ trước ra sau
    for k, (zz, S, yaw) in enumerate([(0.075, 0.78, -26), (0.0, 1.0, 0), (-0.078, 0.84, 28)]):
        W = [A(-0.085, 0.020, 0), A(-0.050, 0.105, 0), A(0.005, 0.178, 0), A(0.072, 0.226, 0), A(0.138, 0.226, 0), A(0.172, 0.182, 0), A(0.150, 0.146, 0), A(0.126, 0.156, 0)]
        R = rot((0, 1, 0), yaw) @ rot((0, 0, 1), -6); base = a1 + A(0.004, 0.040, zz); C0 = [p * A(0.95, 0.88, 1) * S for p in W]
        w = sweep(spline(C0, 13), [(-1, -0.45), (-0.62, 0.35), (0, 0.85), (0.62, 0.35), (1, -0.45), (0, -0.55)], size=lambda t: (0.056 * S * (1 - t ** 1.5) ** 0.8 + 0.003, 0.026 * S * (1 - t) ** 0.6 + 0.003), up=(-0.9, 0.3, 0)); add(f'wave{k}', w.at(R, base), 'wave', 'pauL', mirror=True, dens=0.95)
        e = sweep(spline([p + unit(A(-0.7, 0.5, 0)) * (0.021 * S * (1 - i / 7) + 0.002) for i, p in enumerate(C0)], 11), ngon(4, 1), size=lambda t: ((0.0090 * (1 - t) + 0.0025) * S,) * 2, up=(-0.8, 0.6, 0)); add(f'waveT{k}', e.at(R, base), 'gold', 'pauL', mirror=True, dens=0.7)

    # ---------- Tay ----------
    arm = part((wt('armL', 'armTL', 'foreL', 'clavL') > 0.55) & (skin.V[:, x] > 0.24) & (skin.V[:, x] < 0.50)); add('arm', cyl(arm), 'skin', 'body', mirror=True, dens=0.7, lod=0.45)
    fa = BD.frame(*[np.array(q) for q in rest['armL']], A(0, 0, 1)); arm_at = lambda m, t: m.at(fa, a1 + fa @ A(0, -0.31 * t, 0))
    for k, t in enumerate((0.56, 0.70)): add(f'armlet{k}', arm_at(lathe([(0.0590, 0.012), (0.0640, 0.008), (0.0640, -0.008), (0.0590, -0.012)], 18), t), 'gold', 'armL', mirror=True, dens=0.7)
    e1, w1 = [np.array(q) for q in rest['foreL']]; ff = BD.frame(e1, w1, A(0, 0, 1)); L = np.linalg.norm(w1 - e1); fo = lambda m: m.at(ff, e1)
    br = lathe([(0.066, 0.012), (0.064, -0.05), (0.057, -0.12), (0.047, -0.19), (0.0455, -L + 0.004)], 20, 1.0, 1.0).clip(lambda V: 0.0 - V[:, y] + 0.036 * (V[:, x] / 0.066 * 0.6 - V[:, z] / 0.066 * 0.8) + 0.004); add('bracer', fo(br.rim(0.008)), 'lacquer', ('chain0', 'foreL', 'foreTL', e1, w1), mirror=True, dens=1.05); add('bracerT', fo(trim(br, 0.0062, 0.024, 5, 0.001)), 'gold', ('chain0', 'foreL', 'foreTL', e1, w1), mirror=True, dens=0.75)
    add('bracerR', fo(lathe([(0.0535, -0.150), (0.0575, -0.156), (0.0565, -0.166), (0.0510, -0.171)], 18)), 'gold', 'foreTL', mirror=True, dens=0.7)
    out_ = unit(A(0.75, 0, -0.66)); fr_ = [[A(*(out_ * 0.050 + A(0, -0.055 - 0.048 * i, 0))) + (out_ * 0.62 + A(0, 0.95 - 0.16 * i, 0)) * l * t + out_ * -0.25 * l * t * t for t in np.linspace(0, 1, 4)] for i, l in enumerate((0.150, 0.135, 0.105, 0.070))]
    b, w = fin(fr_, 0.0060, 0.40, 3, 5, 5); add('armfin', fo(b), 'gold', 'foreL', mirror=True, dens=0.7); add('armfinW', fo(w), 'web', 'foreL', mirror=True, dens=0.8)
    hand = part((wt('handL', 'foreTL', 'fiAL', 'fiBL', 'thAL', 'thBL') > 0.6) & (((skin.V - w1) @ unit(w1 - e1)) > -0.035)); add('hand', hand, 'glove', 'body', mirror=True, dens=1.0, lod=0.22)
    # ---------- Siêu đao: cán sơn mài, cổ đao miệng rồng ngậm sóng, lưỡi ngọc nước. Mũi ở phía -y, sống lưng phía -x ----------
    O = A(1.4, 1.0, 0); hold = lambda m: m.at(None, O); aw = lambda n, m, mat, dens=0.8, w='hold', **k: add(n, hold(orient(m)), mat, w, dens=dens, **k)
    aw('pole', lathe([(0.0185, 0.66), (0.0195, 0.40), (0.0185, 0.10), (0.0195, -0.20), (0.0200, -0.47)], 9), 'lacquer', 0.8)
    for k, (y0, y1) in enumerate([(0.44, 0.27), (0.10, -0.10)]): aw(f'wrap{k}', lathe([(0.0195, y0), (0.0228, y0 - 0.008), (0.0228, y1 + 0.008), (0.0195, y1)], 9), 'red', 0.7)
    for k, yy in enumerate((0.455, 0.255, 0.115, -0.115)): aw(f'ring{k}', lathe([(0.0195, yy + 0.012), (0.0275, yy + 0.007), (0.0275, yy - 0.007), (0.0195, yy - 0.012)], 9), 'gold', 0.6)
    aw('pommel', lathe([(0.0001, 0.80), (0.012, 0.765), (0.026, 0.725), (0.030, 0.70), (0.022, 0.675), (0.026, 0.655), (0.020, 0.640)], 9), 'gold', 0.7)
    aw('neck', lathe([(0.020, -0.33), (0.031, -0.345), (0.024, -0.365), (0.026, -0.40), (0.040, -0.435), (0.047, -0.47), (0.043, -0.50), (0.030, -0.525)], 12, 1.12, 0.92), 'gold', 0.9)
    ES = spline([A(0.034, -0.470, 0), A(0.135, -0.560, 0), A(0.225, -0.735, 0), A(0.262, -0.960, 0), A(0.235, -1.210, 0), A(0.135, -1.450, 0), A(-0.050, -1.660, 0)], 18); SP = spline([A(-0.034, -0.470, 0), A(-0.060, -0.640, 0), A(-0.030, -0.850, 0), A(0.018, -1.060, 0), A(0.022, -1.270, 0), A(-0.005, -1.470, 0), A(-0.050, -1.662, 0)], 18)
    def bl(sd):
        def f(u, v): i = np.minimum((v * 18).astype(int), 17); q = (v * 18 - i)[:, None]; a = SP[i] * (1 - q) + SP[i + 1] * q; b = ES[i] * (1 - q) + ES[i + 1] * q; r = np.interp(u, [0, .10, .34, .78, 1], [0.55, 1.0, 0.72, 0.62, 0.0]) * 0.0165 * (1 - 0.75 * v ** 3); p = a + (b - a) * u[:, None]; p[:, 2] = sd * r; return p
        g = grid(5, 18, f, scale=(1, 1)); return g
    aw('blade', bl(1).flip().sure(), 'blade', 1.0); aw('bladeB', bl(-1).flip(), 'blade', 1.0)
    aw('spineW', sweep(SP + A(-0.004, 0, 0), [(-1, 0), (0, 1.1), (1, 0), (0, -0.7)], size=lambda t: (0.0165 * (1 - 0.8 * t), 0.012 * (1 - 0.7 * t)), up=(-1, 0, 0)), 'gold', 0.7)
    for k, (v0, L) in enumerate([(4, 0.115), (7, 0.095), (10, 0.075)]):  # ba móc sóng trên sống đao
        a = SP[v0]; aw(f'hook{k}', sweep(spline([a + A(0.012, 0.03, 0), a + A(-0.035 * L / 0.1, 0.030, 0), a + A(-0.080 * L / 0.1, -0.010, 0), a + A(-0.088 * L / 0.1, -0.060 * L / 0.1, 0)], 6), [(-1, 0), (0, 1), (1, 0), (0, -1)], size=lambda t: (0.010 * (1 - t) + 0.001, 0.021 * (1 - t) + 0.001), up=(-0.4, 1, 0)), 'gold', 0.7)
    for sd in (1, -1):  # hai hàm ngậm lưỡi và sừng
        aw(f'jaw{sd}', sweep(spline([A(-0.030, -0.440, sd * 0.024), A(0.020, -0.500, sd * 0.030), A(0.082, -0.560, sd * 0.024), A(0.128, -0.640, sd * 0.012)], 6), ngon(5, 1), size=lambda t: (0.017 * (1 - t) + 0.002, 0.012 * (1 - t) + 0.002), up=(0, 0, 1)), 'gold', 0.8)
        aw(f'hornW{sd}', sweep(spline([A(-0.012, -0.425, sd * 0.024), A(-0.050, -0.390, sd * 0.046), A(-0.088, -0.330, sd * 0.052), A(-0.098, -0.262, sd * 0.040)], 6), ngon(5, 1), size=lambda t: (0.010 * (1 - t) + 0.001,) * 2, up=(0, 0, 1)), 'gold', 0.7)
    aw('gemW', ball((0.020, 0.020, 0.044), 8, 6, (0.012, -0.468, 0)), 'jade', 1.0)
    fb, fw = fin([[A(-0.028, -0.445 - 0.018 * i, 0) + A(-np.cos(q) * l * t - 0.02 * t * t, np.sin(q) * l * t, 0) for t in np.linspace(0, 1, 4)] for i, (q, l) in enumerate([(0.95, 0.10), (0.42, 0.135), (-0.12, 0.130), (-0.62, 0.095)])], 0.0052, 0.42, 3, 4, 4); aw('finW', fb, 'gold', 0.6); aw('finWW', fw, 'web', 0.8)
    for k in range(5): q = k / 5 * 2 * np.pi; aw(f'tuft{k}', lock([A(-0.022, -0.345, 0) + A(np.cos(q) * 0.010 * j, -0.055 * j, np.sin(q) * 0.010 * j) * A(1, 1, 1) for j in np.array([0, 1, 2.2, 3.6, 4.6])], 0.0115, 0.0075, 6, up=(np.cos(q), 0, np.sin(q)), sides=5, tip=0.25), 'red', 0.6, ('chain', ['hold', 'tufA', 'tufB'], [0.660, 0.625, 0.54]))
    HX, HY = 0.0, rest['head'][0][1]; ex = dict(hold=(O, O + A(0, -0.3, 0)), tufA=(O + A(-0.022, -0.345, 0), O + A(-0.022, -0.45, 0)), tufB=(O + A(-0.022, -0.45, 0), O + A(-0.022, -0.60, 0)),
        hairA=(A(0, HY + 0.03, -0.095), A(0, HY - 0.07, -0.135)), hairB=(A(0, HY - 0.07, -0.135), A(0, HY - 0.21, -0.152)), hairC=(A(0, HY - 0.21, -0.152), A(0, HY - 0.44, -0.160)), tabA=(A(0, 1.04, 0.165), A(0, 0.76, 0.190)), tabB=(A(0, 0.76, 0.190), A(0, 0.40, 0.212)), bakA=(A(0, 1.04, -0.140), A(0, 0.74, -0.170)), bakB=(A(0, 0.74, -0.170), A(0, 0.38, -0.205)), tailA=(A(0.128, 1.06, 0.150), A(0.134, 0.80, 0.188)), tailB=(A(0.134, 0.80, 0.188), A(0.136, 0.48, 0.200)))
    for sd, k in (('L', 1), ('R', -1)): m_ = lambda *v: A(v[0] * k, v[1], v[2]); ex.update({'knee' + sd: (m_(0.128, 0.511, 0.0), m_(0.128, 0.40, 0.0)), 'pau' + sd: (m_(0.235, 1.545, 0), m_(0.36, 1.46, 0)), 'tas' + sd: (m_(0.150, 1.04, 0.0), m_(0.20, 0.66, 0.0)), 'hsA' + sd: (m_(0.094, HY + 0.02, 0.040), m_(0.110, HY - 0.075, 0.060)), 'hsB' + sd: (m_(0.110, HY - 0.075, 0.060), m_(0.106, HY - 0.235, 0.110))})
    return dict(extra=ex, pieces=out, names=names, rest=rest, eye=eye, skin=skin, palm=B['palm'])
