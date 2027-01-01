"""Trang phục Long Vương của Thủy Tinh. Người, tóc, quần và cỡ giáp lấy thẳng từ lưới assets/tuong/thuy.bin nên khớp xương và dáng đòn y hệt bản thường;
chỉ tô lại chất liệu rồi nặn thêm sừng san hô, rồng vàng quấn vai, siêu đao miệng rồng.
Chạy: python bake.py thuy-long <thư mục ra>"""
import os, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from kit import *
import kit, luoi
from rong import CHAT, dau_rong
x, y, z = 0, 1, 2
DAY = os.path.dirname(os.path.abspath(__file__))

def manh(D):  # tách lưới cũ thành từng mảnh rời; số hiệu không đổi chừng nào thuy.bin còn nguyên
    V, I = D['V'], D['I']; sym = np.arange(len(V)) < D['mv']; _, k = np.unique(np.round(V / 2e-4).astype(int), axis=0, return_inverse=True); k = k.ravel() * 2 + sym; e = np.r_[k[I[:, :2]], k[I[:, 1:]]]; n = k.max() + 1
    return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1][k], sym

def make():
    D = luoi.doc(DAY + '/../assets/tuong/thuy.bin'); L, sym = manh(D); H, V, T = D['H'], D['V'], D['T']; names = list(H['rest']); bones = H['bones']; extra = {k: [np.array(a), np.array(b)] for k, (a, b) in H['extra'].items()}; rest = {k: [np.array(a), np.array(b)] for k, (a, b) in H['rest'].items()}
    kit.REF[:] = [(A(0, .98, 0), A(0, 1.66, -.01)), (A(0, 1.66, -.01), A(0, 1.86, 0)), *[(rest[k][0] * A(q, 1, 1), rest[k][1] * A(q, 1, 1)) for k in ('armL', 'foreL', 'handL', 'thighL', 'shinL', 'footL') for q in (1, -1)]]
    out = []
    def add(n, m, mat, w, mirror=False, dens=1.0, **k): m = orient(m); out.append(dict(n=n, m=m, mat=mat, w=w, mirror=mirror, dens=dens, **{'crease': 100, **k})); return m  # nẹp và lọn chỉ bốn cạnh: làm mượt thành tròn, đỡ hẳn số đỉnh
    def lay(ids, f=None):  # lấy lại các mảnh số ids: lưới, toạ độ hoa văn cũ và trọng số đúng từng đỉnh
        ids = np.atleast_1d(ids); q = np.isin(L[D['I'][:, 0]], ids); t = D['I'][q]; u, i = np.unique(t, return_inverse=True); i = i.reshape(-1, 3); m = M(V[u], i, T[u] * 1.0).sure(); W = D['W'][u]; tree = cKDTree(V[u])
        def w(P): k = tree.query(P)[1]; return {b: W[k, j] for j, b in enumerate(bones) if W[:, j].any()}
        return m, w
    def cu(n, ids, mat, dens=1.0, ax=None, r=.15, smart=True, f=None, crease=48, new=None):  # mảnh cũ tô chất mới; ax: trải hoa văn quanh trục đứng
        m, w = lay(ids); s_ = bool(sym[np.isin(L, np.atleast_1d(ids))][0]); uv = m.uv if ax is None else np.stack([np.arctan2(m.V[:, 0] - ax[0], m.V[:, 2] - ax[1]) * r, -m.V[:, 1]], 1); m = M(m.V, m.F, uv).sure()
        k = np.round(m.V, 5); _, a, b = np.unique(np.c_[k, np.round(m.uv, 4)], axis=0, return_index=True, return_inverse=True); b = b.ravel(); F = [tuple(b[list(g)]) for g in m.F]; m = M(m.V[a], [g for g in F if len(set(g)) == 3], m.uv[a]).sure()
        if f: m = M(f(m.V), m.F, m.uv).sure()
        W0 = w
        out.append(dict(n=n, m=m, mat=mat, w=(lambda P: W0(P)) if not f else (lambda P, t=cKDTree(m.V), o=lay(ids)[0].V: W0(P)), mirror=s_, dens=dens, crease=crease if smart else 110, cut=78, uv='smart' if smart else 'pat')); return m
    # ---------- Người ----------
    face, fw = lay(478); dark = np.round(face.uv, 4); _, ct = np.unique(dark, axis=0, return_counts=True); _, inv = np.unique(dark, axis=0, return_inverse=True); inn = ct[inv.ravel()] > 20; inner = [g for g in face.F if inn[list(g)].all()]; outer = [g for g in face.F if not inn[list(g)].all()]  # lòng miệng là các mặt dồn về một điểm ảnh tối
    def piece(F): m = M(face.V, F, face.uv); _, a, b = np.unique(np.round(m.V, 5), axis=0, return_index=True, return_inverse=True); b = b.ravel(); return M(m.V[a], [tuple(b[list(g)]) for g in m.F if len(set(b[list(g)])) == 3], m.uv[a]).compact().sure()
    out.append(dict(n='head', m=piece(outer), mat='skin', w=fw, mirror=False, dens=2.3, uv='smart', crease=180)); out.append(dict(n='mieng', m=piece(inner), mat='mieng', w=fw, mirror=False, dens=.15, uv='smart', crease=180))
    cu('rang', [2601, 2604], 'skin', .4); cu('eye', 4357, 'eye', 1.5, crease=180); cu('brow', 4182, 'hair', 1.0, smart=False); cu('arm', 9805, 'skin', .7, (0, 0)); cu('hand', 11219, 'glove', .9, crease=180); cu('pants', 2661, 'trouser', .55, (.12, 0), .09)
    eye = lay(4357)[0].V.mean(0); HB = A(0, rest['head'][0][1], 0); sk = np.isin(L, [478, 9805, 11219, 2661, 231, 0, 6846, 5455]); Wb = D['W'][:, :len(names)]; Wb = Wb / np.maximum(Wb.sum(1, keepdims=True), 1e-6); skin = M(V[sk], [(0, 1, 2)], None, Wb[sk])
    # tóc dài ngọc trai: giữ đúng lọn cũ cho dây tóc đung đưa như cũ
    for k, i in enumerate((502, 505, 648, 1086, 1277, 2285, 2810, 2907, 4117, 5017, 5049)): cu(f'hair{k}', i, 'toc', .5, smart=False, crease=180)
    for k, i in enumerate((5933, 5981)): cu(f'side{k}', i, 'toc', .6, smart=False, crease=180)
    cu('scalp', 732, 'toc', .5, (0, 0), crease=180); cu('ta', [555, 6881], 'toc', .3)
    sc = A(0, 1.945 - .105, -.004)

    # ---------- Đầu: miện vàng ngậm ngọc, sừng san hô ----------
    cu('band', 678, 'longvay', 1.2, (0, 0), .1); cu('bandT', [595], 'gold', .8, smart=False); cu('earB', 6050, 'gold', .7)
    g0 = A(0, sc[1] + .060, .158); add('gem', ball((.021, .027, .015), 10, 6, g0), 'longngoc', 'head', dens=1.6)
    for s in (1, -1):  # hai tay lửa ôm ngọc trước trán
        for (a, b, h, r) in ((.022, .060, .105, .0100), (.030, .088, .062, .0085)): add('mien', lock([A(s * a * .5, sc[1] + .030, .160), A(s * a * 1.15, sc[1] + .058, .158), A(s * b * .62, sc[1] + .070 + h * .30, .140), A(s * b * .55, sc[1] + .060 + h, .118)], r * 1.25, r * .8, 6, up=(0, 0, 1), sides=5, tip=.08), 'gold', 'head', dens=1.0)
    add('mienG', lock([A(0, sc[1] + .082, .152), A(0, sc[1] + .125, .140), A(0, sc[1] + .175, .098), A(0, sc[1] + .215, .078)], .0125, .009, 6, up=(0, 0, 1), sides=5, tip=.06), 'gold', 'head', dens=1.0)
    # sừng san hô: thân cong vút ra sau rồi hất lên, mỗi bên bốn nhánh, nhánh có chồi
    main = spline([sc + A(.048, .068, .058), sc + A(.088, .150, .050), sc + A(.150, .232, -.005), sc + A(.190, .330, -.055), sc + A(.182, .440, -.060)], 14); horn = sweep(main, ngon(7, .0215), size=lambda t: (1.08 - .80 * t ** 1.2,) * 2, up=(0, 0, 1))
    def nhanh(i, d, l, r, bend=(0, .25, 0), sub=()):
        nonlocal horn
        d = unit(A(*d)); b = A(*bend); P = spline([main[i] + d * l * t + b * l * t * t for t in (0, .35, .7, 1)], 6); horn = horn + sweep(P, ngon(6, r), size=lambda t: (1.05 - .82 * t,) * 2, up=(.1, .1, 1))
        for j, e, m_ in sub: e = unit(A(*e)); horn = horn + sweep([P[j], P[j] + e * m_ * .55 + A(0, .006, 0), P[j] + e * m_ + A(0, .020, 0)], ngon(5, r * .66), size=lambda t: (1.05 - .8 * t,) * 2, up=(0, 0, 1))
    nhanh(3, (.15, .45, .95), .125, .0120, (0, .55, -.1), [(3, (.5, .8, .3), .050)]); nhanh(6, (1.0, .42, .10), .130, .0115, (-.1, .55, 0), [(3, (.6, -.1, .6), .045), (4, (.1, 1, -.5), .05)]); nhanh(9, (-.25, .55, .85), .110, .0105, (0, .5, -.2), [(3, (-.6, .8, 0), .045)]); nhanh(10, (.75, .45, -.55), .115, .0100, (0, .6, 0), [(3, (.8, .2, .3), .045)])
    add('horn', horn, 'sanho', 'head', mirror=True, dens=1.15)
    # bờm rồng dựng giữa đỉnh đầu, bốc ngược như lửa nước
    for k, (a, h, l) in enumerate(((.050, .088, .15), (.010, .100, .19), (-.032, .094, .20), (-.070, .070, .19))): add(f'plume{k}', lock([sc + A(0, h - .012, a), sc + A(0, h + .050, a - .030), sc + A(0, h + .075 + .02 * k, a - .085), sc + A(0, h + .060 + l * .55, a - .085 - l * .75)], .030, .013, 7, up=(1, 0, 0), sides=4, tip=.06), 'bom', 'head', dens=.8)
    # mang rồng hai bên tai: gai vàng, màng nước phát sáng
    ear = [[sc + A(.090, .010 - .016 * i, -.010 - .008 * i) + unit(A(.66, .66 - .44 * i, -.74)) * l * t + A(.05, .16, -.10) * l * t * t for t in np.linspace(0, 1, 4)] for i, l in enumerate((.150, .200, .185, .130))]; b, w = fin(ear, .0070, .42, 3, 5, 5); add('ear', b, 'gold', 'head', mirror=True, dens=.8); add('earW', w, 'mang', 'head', mirror=True, dens=.9)

    # ---------- Thân: giáp vảy rồng ----------
    cu('mail', 231, 'longvayn', 1.0, (0, 0)); cu('cuirass', 0, 'longvay', 1.15, (0, 0)); cu('cuirassT', [139, 2, 9460], 'gold', .8, smart=False); cu('pec', 4643, 'longvay', 1.2, (.02, 0)); cu('pecT', 4509, 'gold', .8, smart=False)
    cu('collar', 560, 'longvay', 1.0, (0, 0)); cu('collarT', [512], 'gold', .8, smart=False)
    cu('sash', 166, 'lua', .8, (0, 0)); cu('belt', 143, 'longvay', .8, (0, 0)); cu('beltT', [161], 'gold', .7, smart=False)
    m0 = A(0, 1.418, .178); add('tim', ball((.030, .030, .020), 10, 7, m0 + A(0, 0, .010)), 'longngoc', 'chest', dens=1.6)  # long châu giữa ngực
    for k in range(6): q = k / 6 * 2 * np.pi + .26; r0 = A(np.sin(q), np.cos(q), 0); t0 = A(np.cos(q), -np.sin(q), 0); add(f'lua{k}', lock([m0 + r0 * .030, m0 + r0 * .052 + t0 * .004 + A(0, 0, .006), m0 + r0 * .070 + t0 * .018, m0 + r0 * .094 + t0 * .012 - A(0, 0, .012)], .0125, .0075, 6, up=(0, 0, 1), sides=5, tip=.08), 'gold', 'chest', dens=.8)
    # váy giáp: hai hàng vảy lớn cũ, vạt trước thêu rồng, vạt sau, dải lụa san hô
    for k, (p, t) in enumerate(((6569, 7019), (7135, 7458), (7542, 7839))): cu(f'tas{k}', p, 'longvay' if k != 1 else 'longvayn', .95, (0, 0), .2); cu(f'tasT{k}', t, 'gold', .75, smart=False)
    cu('tabard', 597, 'gam', 1.0); cu('tabardT', 573, 'gold', .6, smart=False); cu('backp', 137, 'gam', .6)
    for k, i in enumerate((6309, 7240)): cu(f'tail{k}', i, 'lua', .7, smart=False)
    cu('buckle', 1606, 'gold', 1.2, smart=False); cu('buckleG', 2833, 'longngoc', 1.2)

    # ---------- Rồng vàng quấn từ hông qua ngực lên vai trái, đầu ngẩng trên vai ngậm ngọc ----------
    body_ = cKDTree(V[np.isin(L, [0, 231, 4643, 166])]); P = spline([A(-.150, 1.085, -.130), A(-.222, 1.120, .010), A(-.170, 1.165, .158), A(-.030, 1.225, .212), A(.105, 1.300, .190), A(.195, 1.400, .125), A(.262, 1.520, .060), A(.312, 1.640, -.050), A(.325, 1.735, -.135), A(.345, 1.815, -.120), A(.365, 1.840, -.030)], 36)
    cen = A(0, 0, .01); R_ = np.array([unit((p - cen) * A(1, 0, 1)) for p in P]); R_[27:] = np.array([unit(A(.25, .25, -1) * (1 - t) + A(0, 1, -.35) * t) for t in np.linspace(0, 1, len(P) - 27)]); R_[22:27] = np.array([unit(R_[22] * (1 - t) + R_[27] * t) for t in np.linspace(0, 1, 5)])
    th = lambda t: (.010 + .036 * ss(0, .45, t) + .010 * ss(.6, .9, t))
    dsec = [(0, 1.15), (.72, .72), (1, 0), (.72, -.72), (0, -1), (-.72, -.72), (-1, 0), (-.72, .72)]; con = sweep(P, dsec, size=lambda t: (th(t), th(t)), up=R_)
    wl = lambda Q: (lambda k: {'hips': (1 - ss(1.06, 1.15, Q[:, 1])) , 'spine': ss(1.06, 1.15, Q[:, 1]) * (1 - ss(1.17, 1.28, Q[:, 1])), 'chest': ss(1.17, 1.28, Q[:, 1])})(0)
    add('conrong', con, 'longvang', wl, dens=1.15, crease=80)
    for i in range(2, 34, 2):  # vây lưng dựng dọc thân
        a, n, t_ = P[i], R_[i], unit(P[i + 1] - P[i - 1]); h = th(i / 36); s0 = np.cross(t_, n); b0 = a + n * h * .95; q = b0 + n * h * 1.25 - t_ * h * 1.1; vv = [b0 + t_ * h * .8, b0 + s0 * h * .30, b0 - t_ * h * .9, b0 - s0 * h * .30, q]; add(f'vl{i}', M(vv, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], [(0, 0), (.01, 0), (.02, 0), (.03, 0), (.01, .03)]), 'bom', wl, dens=.7)
    Rd = rot((0, 1, 0), 30) @ rot((1, 0, 0), 14) * .225; at = A(.385, 1.845, .005)
    for k, m in dau_rong().items(): add('rv' + k, m.at(Rd, at), CHAT[k], 'chest', dens=.95)
    add('rvchau', ball((.029, .029, .029), 12, 8, at + Rd @ A(0, -.175, .66)), 'longngoc', 'chest', dens=1.2)
    for s in (1, -1):  # hai chân trước bám lên vai và ngực
        for (i, E_, F_) in (((26, A(.335, 1.60, .055), A(.325, 1.565, .105)),) if s > 0 else ((18, A(.05, 1.345, .215), A(.030, 1.318, .212)),)):
            add(f'chan{s}', sweep(spline([P[i], P[i] * .5 + E_ * .5 + A(.02, .02, .02), E_, F_], 6), ngon(5, .017), size=lambda t: (1.1 - .45 * t,) * 2, up=(0, 1, 0)), 'longvang', 'chest', dens=.8)
            for c in (-1, 0, 1): add(f'mong{s}{c}', sweep(spline([F_, F_ + A(.014 * c, .004, .026), F_ + A(.022 * c, -.022, .030)], 3), ngon(4, .0075), size=lambda t: (1.05 - .9 * t,) * 2, up=(0, 1, 0)), 'nanh', 'chest', dens=.5)

    # ---------- Vai: vòm vảy, diềm vây nước hất ngược ----------
    for k, (p, t) in enumerate(((8484, 8323), (8046, 7826), (7402, [7507, 8099]))): cu(f'pau{k}', p, 'longvay' if k != 1 else 'longvayn', 1.15, (.235, 0), .14); cu(f'pauT{k}', t, 'gold', .8, smart=False)
    a1 = rest['armL'][0]; fr_ = [[a1 + A(.010 + .016 * abs(i - 2), .105 - .012 * abs(i - 2), (i - 2) * .052) + unit(A(.78, .62 + .10 * (2 - abs(i - 2)), (i - 2) * .30)) * l * t + A(.0, .30, 0) * l * t * t for t in np.linspace(0, 1, 4)] for i, l in enumerate((.14, .20, .235, .20, .14))]
    b, w = fin(fr_, .0085, .40, 3, 5, 5); add('vai', b, 'gold', 'pauL', mirror=True, dens=.8); add('vaiW', w, 'mang', 'pauL', mirror=True, dens=.95)

    # ---------- Tay chân ----------
    cu('armlet', [10204, 10441], 'gold', .7, smart=False); cu('bracer', 10900, 'longvay', 1.05); cu('bracerT', [10945, 11115], 'gold', .7, smart=False); cu('armfin', [11163, 11297, 11445, 11563], 'gold', .7, smart=False); cu('armfinW', 11170, 'mang', .8, smart=False); cu('bracerR', 11337, 'gold', .6, smart=False)
    cu('greave', 5455, 'longvay', 1.0, (.13, -.01), .06); cu('greaveT', [5199, 6022], 'gold', .7, smart=False); cu('shinR', 7164, 'gold', .7, smart=False); cu('knee', 5270, 'longvayn', 1.1); cu('kneeT', 5711, 'gold', .8, smart=False); cu('kneeG', 7312, 'longngoc', 1.0); cu('boot', 6846, 'leather', .6); cu('shaft', 6427, 'leather', .4); cu('toecap', 6864, 'gold', .8); cu('ankle', 6566, 'gold', .6, smart=False)

    # ---------- Siêu đao miệng rồng: cán và chỗ nắm giữ nguyên, mũi vẫn ở đúng chỗ cũ ----------
    O = A(1.4, 1.0, 0); hold = lambda m: m.at(None, O)
    def aw(n, m, mat, dens=.8, w='hold', **k):
        if not m.ok and m.weld(1e-5).loops(): m = (m if (m.normals() * m.V * A(1, 0, 1)).sum() >= 0 else m.flip()).sure()
        add(n, orient(m).at(None, O), mat, w, dens=dens, **k)
    cu('pole', 12419, 'longvay', .8, (1.4, 0), .02); cu('wrap', [12390, 12393], 'lua', .6, (1.4, 0), .02); cu('ringW', [12313, 12316, 12319, 12322], 'gold', .6, smart=False); cu('pommel', 12274, 'gold', .7); cu('neckW', 12127, 'gold', .8)
    for k, i in enumerate((12069, 12073, 12271, 12281, 12347)): cu(f'tuft{k}', i, 'lua', .5, smart=False)
    Rw = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)  # mõm +z quay xuống -y, đỉnh đầu +y quay ra +z rồi xoay về phía sống đao
    Rw = np.stack([A(0, 0, 1), A(-1, 0, 0), A(0, -1, 0)], 1) * .255; aw_at = A(-.012, -.385, 0)
    for k, m in dau_rong().items(): aw('dao' + k, m.at(Rw, aw_at).sure(), CHAT[k], .95)
    n = 15; ES = spline([A(.050, -.520, 0), A(.120, -.545, 0), A(.222, -.690, 0), A(.275, -.930, 0), A(.250, -1.200, 0), A(.140, -1.460, 0), A(-.050, -1.660, 0)], n); SP = spline([A(-.022, -.520, 0), A(-.058, -.700, 0), A(-.012, -.880, 0), A(-.030, -1.060, 0), A(.022, -1.240, 0), A(.000, -1.460, 0), A(-.050, -1.662, 0)], n)
    def bl(sd):
        def f(u, v): i = np.minimum((v * n).astype(int), n - 1); q = (v * n - i)[:, None]; a = SP[i] * (1 - q) + SP[i + 1] * q; b = ES[i] * (1 - q) + ES[i + 1] * q; r = np.interp(u, [0, .10, .34, .78, 1], [.55, 1.0, .72, .62, 0]) * .0175 * (1 - .75 * v ** 3); p = a + (b - a) * u[:, None]; p[:, 2] = sd * r; return p
        return grid(5, n, f, scale=(1, 1))
    aw('blade', bl(1).flip().sure(), 'luoi', 1.1); aw('bladeB', bl(-1).flip(), 'luoi', 1.1)
    aw('spineW', sweep(SP[1:] + A(-.004, 0, 0), [(-1, 0), (0, 1.1), (1, 0), (0, -.7)], size=lambda t: (.0155 * (1 - .8 * t), .012 * (1 - .7 * t)), up=(-1, 0, 0)), 'gold', .7)
    for k, (v0, l) in enumerate([(4, .120), (7, .105), (10, .080)]):  # ngọn sóng trên sống đao
        a = SP[v0]; aw(f'hook{k}', sweep(spline([a + A(.012, .05, 0), a + A(-.35 * l, .034, 0), a + A(-.80 * l, -.014, 0), a + A(-.84 * l, -.075 * l / .1, 0)], 6), [(-1, 0), (0, 1), (1, 0), (0, -1)], size=lambda t: (.010 * (1 - t) + .001, .024 * (1 - t) + .001), up=(-.4, 1, 0)), 'mang', .8)
    aw('chauW', ball((.030, .030, .030), 10, 8, (.030, -.545, 0)), 'longngoc', 1.0)

    return dict(long=1, extra={k: (a, b) for k, (a, b) in extra.items()}, pieces=out, names=names, rest=rest, eye=eye, skin=skin, palm={k: np.array(v) for k, v in H['palm'].items()}, HY=HB[1], pal=dict(aomin=.38, hair=((.24, .40, .50), (.74, .93, .97)), hairtip=(.10, .62, .78), hairshine=(.22, .30, .32), brow=(.10, .20, .26), gold=((.62, .30, .055), (1.0, .68, .24)), trouser=((.008, .020, .060), (.030, .070, .150)), leather=((.012, .026, .060), (.055, .100, .165)), marks=(((.010, -.021), (.034, -.046)), ((.021, -.018), (.041, -.037))), scalew=.034))
