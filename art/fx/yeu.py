"""Ba con yêu trong phim Trảm Tam Yêu của Lạc Long Quân: Ngư Tinh, Hồ Tinh, Mộc Tinh. Mặt nhìn về +z, chân ở y = 0, cao chừng mười mấy mét.
Nặn bằng trường khoảng cách (dây cầu nối mượt), rút lưới bằng Blender, chẻ sẵn thành mảnh để phim cho nổ tung. Không dùng ảnh: nét khắc vàng do shader vẽ theo đường chạy dọc từng khúc (s, góc).
python yeu.py <thư mục ra> [ngu|ho|moc]"""
import sys, os, gzip, json, struct, time, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from kit import spline as sp, unit, ss, sweep, ngon, grid, M, orient
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import bpy
from mathutils.bvhtree import BVHTree; from mathutils import Vector
A = lambda *v: np.array(v, float); TAU = 2 * np.pi; T0 = time.time(); lap = lambda *s: print(f'{time.time() - T0:5.1f}s', *s, flush=True)

class Yeu:
    def __init__(s, seed): s.day, s.khoet, s.cung, s.sang, s.rng = [], [], [], [], np.random.default_rng(seed)
    def k(s, P, k=.35, go=0., ren=0., det=(1, 1, 1)):  # một khúc: [(x, y, z, bán kính)], k: độ nhoè chỗ nối, go: gân gồ ghề, ren: gân xoắn
        P = np.array(P, float); n = max(24, int(np.linalg.norm(np.diff(P[:, :3], axis=0), axis=1).sum() / .07)); Q = np.c_[sp(P[:, :3], n), np.maximum(.02, sp(np.c_[P[:, 3], P[:, 3] * 0, P[:, 3] * 0], n)[:, 0])]; s.day.append((Q, k, go, ren)); return Q
    def doi(s, P, **k): s.k(P, **k); s.k([(-x, *r) for x, *r in P], **k)
    def cat(s, P, k=.25): P = np.array(P, float); n = 40; s.khoet.append((np.c_[sp(P[:, :3], n), np.maximum(.02, sp(np.c_[P[:, 3], P[:, 3] * 0, P[:, 3] * 0], n)[:, 0])], k))
    def them(s, m, loai, du=0.): m = orient(m) if loai != 3 else m; s.cung.append((m.V, m.F, loai, m.uv))
    def gai(s, P, r, loai=1, n=6, sides=6): s.them(sweep(sp(np.array(P, float), n), ngon(sides, 1), size=lambda t: (r * (1 - t) ** .8 + .004,) * 2, up=(.3, .9, .2)), loai)
    def nan(s, h):  # trường khoảng cách rồi trích mặt
        al = np.vstack([q[0] for q in s.day]); lo = (al[:, :3] - al[:, 3:] - .5).min(0); hi = (al[:, :3] + al[:, 3:] + .5).max(0); N = np.ceil((hi - lo) / h).astype(int) + 1; F = np.full(N, 9., np.float32); ax = [lo[i] + h * np.arange(N[i]) for i in range(3)]
        def chay(Q, k, op):
            # chia khúc dài ra từng đoạn để hộp tính được nhỏ
            m = (Q[:, 3].max() + k + .15); step = 40
            a = [max(0, int((Q[:, i].min() - m - lo[i]) / h)) for i in range(3)]; b = [min(N[i], int((Q[:, i].max() + m - lo[i]) / h) + 2) for i in range(3)]; sl = tuple(slice(p, q) for p, q in zip(a, b)); G = np.stack(np.meshgrid(*[ax[i][sl[i]] for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
            t = cKDTree(Q[:, :3]); d, j = t.query(G, k=3, distance_upper_bound=m + .6); j = np.minimum(j, len(Q) - 1); d = np.where(np.isinf(d), 9., d - Q[j, 3]).min(1).reshape(tuple(q - p for p, q in zip(a, b))).astype(np.float32); f = F[sl]
            if op > 0: q = np.clip(.5 + .5 * (f - d) / k, 0, 1); F[sl] = f * (1 - q) + d * q - k * q * (1 - q)
            else: q = np.clip(.5 - .5 * (f + d) / k, 0, 1); F[sl] = f * (1 - q) - d * q + k * q * (1 - q)
        for Q, k, *_ in s.day: chay(Q, k, 1)
        for Q, k in s.khoet: chay(Q, k, -1)
        V, T, _, _ = marching_cubes(F, 0., spacing=(h,) * 3); V = V + lo; return V, T[:, ::-1]
    def truc(s, V):  # mỗi điểm: nằm ở khúc nào, đi dọc bao xa, quay góc nào, khúc to bao nhiêu
        Q = np.vstack([q[0] for q in s.day]); ids = np.concatenate([np.full(len(q[0]), i) for i, q in enumerate(s.day)]); S, T, N = [], [], []
        for q, *_ in s.day:
            P = q[:, :3]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = unit(np.gradient(P, axis=0)); S.append(L); T.append(t); n = np.zeros_like(t); u = A(0, .2, 1) if abs(t[0][1]) > .7 else A(0, 1, .1); u = unit(u - t[0] * (u @ t[0]))
            for i in range(len(t)): u = unit(u - t[i] * (u @ t[i])); n[i] = u
            N.append(n)
        S, T, N = np.concatenate(S), np.vstack(T), np.vstack(N); d, j = cKDTree(Q[:, :3]).query(V, k=12); j = np.take_along_axis(j, (d - Q[j, 3]).argmin(1)[:, None], 1)[:, 0]; v = V - Q[j, :3]; a = np.arctan2((v * np.cross(T[j], N[j])).sum(1), (v * N[j]).sum(1)); return ids[j], S[j], a, Q[j, 3]

def obj(name, V, F): me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(V).tolist(), [], [tuple(map(int, f)) for f in F]); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def rut(V, F, n):
    o = obj('a', V, F); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; md = o.modifiers.new('s', 'SMOOTH'); md.factor = .5; md.iterations = 2; bpy.ops.object.modifier_apply(modifier='s'); tot = len(o.data.polygons); md = o.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, n / tot); md.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; a = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', a); return a.reshape(-1, 3), np.array([list(p.vertices) for p in me.polygons])
def phap(V, F): n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], n) for i in range(3)]; return unit(N)

def dong(y, name, h, tris, manh, go):
    V, F = y.nan(h); lap(name, 'nặn', len(F)); N = phap(V, F); ids, S, a, r = y.truc(V)
    if go: V = V + N * go(y, V, N, ids, S, a, r)[:, None]
    V, F = rut(V, F, tris); N = phap(V, F); ids, S, a, r = y.truc(V); lap('gọn', len(F))
    K = np.zeros(len(V), int); U = np.stack([S, a, np.minimum(r, 3.)], 1)
    for v, f, loai, uv in y.cung:
        g = np.array([(q[0], q[i], q[i + 1]) for q in f for i in range(1, len(q) - 1)]); n = phap(v, g); F = np.vstack([F, g + len(V)]); V, N = np.vstack([V, v]), np.vstack([N, n]); K = np.r_[K, np.full(len(v), loai)]; U = np.vstack([U, np.c_[uv[:, 1], uv[:, 0], np.full(len(v), .5)]])
    # bóng khe: bắn tia quanh từng đỉnh
    bv = BVHTree.FromPolygons(V.tolist(), F.tolist()); rg = np.random.default_rng(1); D = unit(rg.normal(size=(28, 3))); ao = np.zeros(len(V))
    for i in range(len(V)):
        d = D * np.sign(D @ N[i])[:, None]; o = Vector(V[i] + N[i] * .05); ao[i] = np.mean([1. if (q := bv.ray_cast(o, Vector(e), 3.5))[0] is None else min(1, q[3] / 3.5) for e in d])
    sang = np.zeros(len(V))
    for c, R in y.sang: sang = np.maximum(sang, np.clip(1.15 - np.linalg.norm(V - A(*c), axis=1) / R, 0, 1))
    lap('bóng khe')
    # chẻ mảnh: hạt Voronoi rải trên mặt, mỗi mặt thuộc một mảnh; răng, vây đi theo mảnh gần nhất
    C = V[F].mean(1); c = C[rg.choice(len(C), manh, False)]
    for _ in range(4): lb = cKDTree(c).query(C * A(1, 1, 1))[1]; c = np.array([C[lb == i].mean(0) if (lb == i).any() else c[i] for i in range(manh)])
    lb = cKDTree(c).query(C)[1]
    # đỉnh theo mặt: gỡ chỗ góc nhảy từ 180 về -180, rồi gộp lại
    u = U[F].copy(); da = u[..., 1] - u[:, :1, 1]; k0 = K[F[:, 0]] == 0; u[..., 1] = np.where(k0[:, None], u[:, :1, 1] + (da + np.pi) % TAU - np.pi, u[..., 1]); jm = (np.ptp(u[..., 0], axis=1) > 1.2) & k0  # mặt bắc qua hai khúc: nét khắc ở đó gãy, che bớt bằng cờ
    vi = F.ravel(); rec = np.c_[vi, np.round(u.reshape(-1, 3) * 64).astype(int), np.repeat(lb, 3)]; uq, inv = np.unique(rec, axis=0, return_inverse=True); idx = inv.ravel().reshape(-1, 3); w = uq[:, 0]; lap(name, len(uq), 'đỉnh', len(idx), 'mặt')
    return dict(V=V[w], N=N[w], U=uq[:, 1:4] / 64., K=K[w], ao=ao[w], sang=sang[w], lb=uq[:, 4], c=c, I=idx, id=np.r_[ids, np.full(len(V) - len(ids), 0)][w])

def ngu():
    y = Yeu(3)
    y.k([(0, -3, -2.2, 1.9), (0, .5, -3.6, 2.15), (0, 4.0, -3.5, 2.1), (0, 7.0, -2.2, 1.95), (0, 8.9, -.2, 1.80), (0, 9.5, 1.5, 1.60)], k=.5)
    y.doi([(.45, 9.7, .6, 1.45), (.85, 10.3, 2.4, 1.10), (.95, 10.1, 4.0, .72), (.62, 9.75, 5.3, .46), (.15, 9.7, 5.8, .34)], k=.5); y.doi([(.6, 8.3, .7, 1.1), (1.05, 7.0, 2.0, .72), (1.0, 6.0, 3.4, .52), (.55, 5.6, 4.5, .42), (.1, 5.6, 4.8, .36)], k=.45); y.k([(0, 10.9, .4, .8), (0, 11.1, 2.2, .62), (0, 10.5, 4.6, .36)], k=.5)
    y.cat([(0, 8.5, -.6, .7), (0, 8.5, 1.6, 1.15), (0, 8.1, 3.4, 1.45), (0, 7.7, 5.2, 1.4), (0, 7.6, 6.4, 1.2)], k=.25); y.sang += [((0, 8.4, .4), 2.6)]
    y.doi([(1.15, 10.95, 2.0, .62), (1.55, 11.15, 2.9, .40), (1.5, 10.9, 3.6, .2)], k=.25)
    for s in (1, -1): y.them(M(*hinh_cau((s * 1.72, 10.45, 2.75), .46)), 2)
    def rang(P, n, L, dr, lech=0):  # hàng răng dọc một hàm
        Q = sp(np.array(P, float), n - 1)
        for i, q in enumerate(Q): l = L * (1.25 if i % 3 == 1 else .7) * (1 - .35 * i / n); y.gai([q, q + A(0, dr * l * .6, .10 * l), q + A(-.10 * q[0], dr * l, .30 * l)], .20 * l ** .5, sides=5, n=4)
    for s in (1, -1): rang([(s * 1.40, 9.5, 1.2), (s * 1.52, 9.55, 2.9), (s * 1.25, 9.35, 4.5), (s * .25, 9.35, 5.75)], 10, 1.35, -1); rang([(s * 1.45, 7.1, 1.7), (s * 1.40, 6.35, 3.0), (s * .95, 5.95, 4.3), (s * .2, 5.9, 4.8)], 9, 1.25, 1)
    for s in (1, -1):  # râu dài quẫy
        for P, r in (([(1.1, 9.9, 5.0), (2.6, 9.3, 6.8), (4.2, 10.4, 7.0), (5.6, 9.6, 5.6), (7.4, 10.6, 5.2)], .17), ([(1.25, 6.2, 3.3), (2.6, 4.9, 4.6), (3.9, 5.3, 5.6), (4.9, 4.0, 5.8), (5.9, 4.3, 5.0)], .13)): y.gai([(s * a, b, c) for a, b, c in P], r, loai=1, n=20, sides=5)
        for i, (yy, zz) in enumerate(((.8, -3.0), (2.2, -3.2), (3.6, -3.1), (5.0, -2.6), (6.3, -1.9))):  # chân rết
            b = A(s * 1.9, yy, zz + .5); L = 1 + .12 * i; y.gai([b, b + A(s * 1.5, 1.1, .9) * L, b + A(s * 2.9, .9, 2.0) * L, b + A(s * 3.5, -.6, 2.9) * L, b + A(s * 3.3, -1.7, 3.2) * L], .34, loai=1, n=10, sides=5)
    def vay(G, D, H, nu=4, lom=.28):  # vây: G chân vây, D hướng gai, H dài gai; màng lõm giữa các gai
        G, D = np.array(G, float), unit(np.array(D, float)); n = len(G); g = np.array(H)[:, None]; U = np.linspace(0, 1, (n - 1) * nu + 1); k = U * (n - 1); i = np.minimum(k.astype(int), n - 2); f = (k - i)[:, None]; gg = G[i] * (1 - f) + G[i + 1] * f; dd = unit(D[i] * (1 - f) + D[i + 1] * f); hh = (g[i] * (1 - f) + g[i + 1] * f) * (1 - lom * 4 * f * (1 - f)); R = np.linspace(0, 1, 6); P = gg[None] + dd[None] * hh[None] * R[:, None, None]; nv, m = P.shape[:2]; V = P.reshape(-1, 3); uv = np.stack([np.tile(k, nv), np.repeat(R, m)], 1); y.them(M(V, [(a * m + b, a * m + b + 1, (a + 1) * m + b + 1, (a + 1) * m + b) for a in range(nv - 1) for b in range(m - 1)], uv).sure(), 3)
    vay([(0, .5, -5.6), (0, 2.2, -5.7), (0, 3.9, -5.5), (0, 5.5, -5.0), (0, 7.0, -4.0), (0, 8.5, -2.8), (0, 9.9, -1.6), (0, 11.0, -.4), (0, 11.6, .8)], [(0, .2, -1), (0, .35, -1), (0, .5, -1), (0, .7, -1), (0, .9, -.9), (0, 1, -.75), (0, 1, -.55), (0, 1, -.4), (0, 1, -.1)], [1.4, 2.6, 3.4, 3.9, 4.2, 4.4, 4.0, 3.0, 1.2])
    for s in (1, -1): vay([(s * 1.5, 7.0, -.6), (s * 1.7, 7.9, -.5), (s * 1.75, 8.8, -.2), (s * 1.7, 9.7, .1), (s * 1.5, 10.6, .4)], [(s, -.75, -.2), (s, -.25, -.45), (s, .2, -.55), (s, .7, -.5), (s * .8, 1.2, -.3)], [2.6, 3.6, 4.2, 3.8, 2.6])
    return y, dict(h=.085, tris=7200, manh=60, go=lambda y, V, N, i, S, a, r: .05 * np.sin(S * 7.5) * (i == 0) * ss(.2, -.6, np.cos(a)) + .03 * (np.sin(S * 3 + a * 9) * np.sin(a * 11)))
def hinh_cau(c, r, n=9): u, v = np.meshgrid(np.linspace(0, TAU, n + 1), np.linspace(0, np.pi, n)); P = np.stack([c[0] + r * np.sin(v) * np.sin(u), c[1] + r * np.cos(v), c[2] + r * np.sin(v) * np.cos(u)], -1).reshape(-1, 3); m = n + 1; return P, [(a * m + b, (a + 1) * m + b, (a + 1) * m + b + 1, a * m + b + 1) for a in range(n - 1) for b in range(n)], np.stack([u.ravel() / TAU, v.ravel() / np.pi], 1)

def ho():
    y = Yeu(7); rg = y.rng
    y.k([(0, 3.4, -4.4, 1.5), (0, 3.7, -3.2, 1.9), (0, 4.0, -1.4, 1.5), (0, 4.6, .6, 2.0), (0, 6.2, 1.7, 1.55), (0, 7.5, 2.6, 1.35), (0, 7.5, 3.6, 1.05)], k=.5)
    y.k([(0, 7.35, 3.3, .95), (0, 7.05, 4.5, .62), (0, 6.85, 5.6, .42), (0, 6.85, 6.15, .28)], k=.35); y.k([(0, 6.5, 3.2, .75), (0, 5.55, 4.2, .44), (0, 5.0, 5.1, .30), (0, 4.85, 5.6, .16)], k=.3); y.cat([(0, 6.4, 3.0, .35), (0, 6.15, 4.4, .46), (0, 5.95, 6.0, .55)], k=.15); y.sang += [((0, 6.25, 3.6), 1.5)]
    y.doi([(.55, 7.9, 3.3, .50), (.95, 7.9, 2.7, .55), (1.3, 7.5, 2.0, .5)], k=.35)  # gò má
    y.doi([(.75, 8.2, 2.3, .62), (1.20, 9.3, 1.9, .60), (1.62, 10.5, 1.4, .34), (1.85, 11.4, 1.0, .04)], k=.3); y.cat([(.85, 8.6, 2.95, .20), (1.30, 9.4, 2.55, .34), (1.66, 10.3, 1.85, .16)], k=.12); y.cat([(-.85, 8.6, 2.95, .20), (-1.30, 9.4, 2.55, .34), (-1.66, 10.3, 1.85, .16)], k=.12)
    y.doi([(1.1, 4.6, .6, 1.25), (1.75, 2.9, .9, .78), (1.85, 1.5, .5, .50), (1.85, .55, .8, .46), (1.85, .38, 1.9, .44)], k=.45); y.doi([(1.1, 3.4, -3.4, 1.7), (1.9, 2.3, -2.2, 1.15), (2.0, 1.2, -3.7, .58), (2.0, .5, -3.5, .45), (2.0, .36, -2.3, .42)], k=.45)
    for s in (1, -1):
        y.them(M(*hinh_cau((s * .78, 7.78, 3.93), .25)), 2)
        for x0, z0 in ((1.85, 1.9), (2.0, -2.3)):
            for d in (-.3, 0., .3): y.gai([(s * x0 + d, .42, z0 + .25), (s * x0 + d * 1.3, .40, z0 + .75), (s * x0 + d * 1.5, .02, z0 + 1.1)], .13, n=4, sides=5)
        for i, (z, l) in enumerate(((6.05, .95), (5.5, .42), (5.1, .36), (4.7, .40), (4.3, .34))): y.gai([(s * (.20 + .05 * i), 6.62, z), (s * (.22 + .05 * i), 6.62 - l, z + .06), (s * (.20 + .05 * i), 6.62 - l * 1.25, z - .05)], .10 + .03 * (i == 0), n=4, sides=5)
        for i, (z, yy, l) in enumerate(((5.45, 5.0, .75), (5.0, 5.15, .34), (4.6, 5.4, .30))): y.gai([(s * (.13 + .05 * i), yy, z), (s * (.15 + .05 * i), yy + l, z + .10)], .09, n=3, sides=5)
    for i in range(9):  # chín đuôi xoè như quạt lửa, cao hơn cả thân
        w = (i - 4) / 4; a = w * 1.18; L = 12.2 - 1.6 * abs(w); e = A(np.sin(a), np.cos(a), 0); b = A(w * .7, 4.0, -4.8); q = [b + e * L * t + A(.55 * np.sin(t * 5 + i) * (1 if i % 2 else -1) * np.cos(a), -.4 * np.sin(t * 5 + i) * np.sin(a), -2.2 * np.sin(np.pi * min(1, t * .8)) + 1.9 * t * t) for t in np.linspace(0, 1, 7)]; y.k([(*p, r) for p, r in zip(q, (.34, .62, .92, 1.08, .98, .62, .05))], k=.18)
    for i in range(34):  # bờm gáy, ức: lọn lông nhọn
        t = i / 33; a = (i * 2.4) % TAU; c = A(0, 4.6, .4) * (1 - t) + A(0, 7.4, 2.2) * t; r = 1.85 - .6 * t; d = A(np.sin(a), np.cos(a) * .9, -.25); p = c + d * r * .8; y.gai([p, p + d * .55 + A(0, .1, -.5), p + d * .85 + A(0, -.10, -1.5)], .42, loai=4, n=5, sides=5)
    def lon(p, d, L, r, cong=(0, -.1, 0)): p, d = A(*p), unit(A(*d)); y.gai([p - d * .2, p + d * L * .5 + A(*cong) * -.3, p + d * L + A(*cong)], r, loai=4, n=4, sides=5)
    for s in (1, -1):  # lông má, lông khuỷu, lông ức, tai lông: mép nào cũng tua tủa, không trơn như da
        for i in range(7): w = -1.1 + i * .36; lon((s * 1.18, 7.35 + .16 * i * np.cos(w), 2.35 - .05 * i), (s * 1.0, np.sin(w) * 1.1, -.75), 1.55 - .12 * abs(i - 3), .36)
        for i in range(4): lon((s * 1.75, 3.5 - .6 * i, .35 - .08 * i), (s * .5, -.35, -1), 1.15 - .1 * i, .30)
        for i in range(4): lon((s * 2.0, 3.0 - .55 * i, -3.2 - .15 * i), (s * .5, -.3, -1), 1.3 - .12 * i, .34)
        for i in range(3): lon((s * (.95 + .12 * i), 8.5 + .55 * i, 1.85 - .15 * i), (s * .35, .5, -1), .9, .24)
        for i in range(3): lon((s * (.45 + .1 * i), 8.15 + .10 * i, 3.55 - .5 * i), (s * .35, .75, -.55), .75 + .2 * i, .20)
    for i in range(22): a = (i * 2.4) % 2.6 - 1.3; h_ = 5.9 - 3.1 * i / 21; lon((np.sin(a) * 1.5, h_, 1.1 + 1.0 * np.cos(a)), (np.sin(a) * .7, -1.1, .45), 1.25, .38, (0, -.2, 0))
    for i in range(12): z = 1.2 - i * .5; lon((.35 * (-1) ** i, 6.0 - .18 * i if i < 5 else 5.35 - .02 * i, z), (.2 * (-1) ** i, .75, -1), 1.2, .34)
    return y, dict(h=.08, tris=8200, manh=64, go=lambda y, V, N, i, S, a, r: .045 * np.sin(a * 9 + 1.5 * np.sin(S * 2.1)) * np.minimum(r, 1))
def moc():
    y = Yeu(11); rg = y.rng; G = dict(go=1, ren=1)
    y.k([(0, 1.6, 0, 2.1), (0, 3.6, -.2, 1.65), (0, 5.6, -.3, 1.75), (0, 7.6, 0, 2.25), (0, 9.0, .2, 1.5)], k=.6, **G); y.doi([(.6, 8.0, .1, 1.5), (2.3, 8.7, 0, 1.45), (3.6, 8.3, .2, 1.05)], k=.6, **G)
    y.doi([(3.2, 8.5, .1, 1.1), (4.9, 7.3, .9, .80), (5.7, 5.4, 2.1, .72), (5.3, 3.9, 3.6, .78)], k=.4, **G)
    for s in (1, -1):
        for d, l in ((-.55, 2.2), (-.1, 2.7), (.4, 2.5), (.85, 1.8)): b = A(s * (5.3 + d * .8), 3.7, 3.8); y.k([(*b, .36), (*(b + A(s * d * .9, -.2, .55 * l)), .27), (*(b + A(s * d * 1.1, -1.1, .85 * l)), .17), (*(b + A(s * d * .8, -1.9, .80 * l)), .03)], k=.25, **G)
    for i in range(9):  # rễ toả ra thành chân
        a = i / 9 * TAU + .2; d = A(np.sin(a), 0, np.cos(a)); q = A(np.cos(a), 0, -np.sin(a)) * (.9 if i % 2 else -.9); y.k([(*(d * .7 + A(0, 2.6, 0)), 1.0), (*(d * 2.3 + A(0, 1.3, 0)), .78), (*(d * 4.0 + q * .6 + A(0, .35, 0)), .50), (*(d * 5.8 + q * 1.5 + A(0, .25, 0)), .27), (*(d * 7.2 + q * 1.2 + A(0, -.1, 0)), .05)], k=.5, **G)
    y.k([(0, 9.0, .5, 1.35), (0, 10.3, .9, 1.40), (0, 11.4, .7, 1.05)], k=.5, **G); y.k([(-.95, 10.85, 1.85, .30), (0, 10.55, 2.25, .42), (.95, 10.85, 1.85, .30)], k=.25); y.k([(0, 10.5, 2.1, .30), (0, 9.95, 2.45, .30), (0, 9.7, 2.3, .22)], k=.2)
    y.cat([(.25, 10.15, 2.35, .20), (.68, 10.32, 2.10, .30), (1.05, 10.55, 1.7, .22)], k=.10); y.cat([(-.25, 10.15, 2.35, .20), (-.68, 10.32, 2.10, .30), (-1.05, 10.55, 1.7, .22)], k=.10); y.cat([(-1.0, 9.15, 1.5, .24), (-.5, 8.85, 1.95, .46), (0, 8.7, 2.05, .58), (.5, 8.85, 1.95, .46), (1.0, 9.15, 1.5, .24)], k=.12); y.cat([(0, 8.9, .9, .7), (0, 8.8, 2.4, .5)], k=.15); y.sang += [((0, 8.8, 1.25), 1.5), ((.62, 10.3, 1.75), .62), ((-.62, 10.3, 1.75), .62)]
    for s in (1, -1): y.them(M(*hinh_cau((s * .64, 10.3, 1.90), .20)), 2)
    for i in range(7): x = (i - 3) * .27; y.gai([(x, 9.28 - .10 * abs(i - 3) * 0 + .03 * (i - 3) ** 2, 2.15 - .1 * abs(x)), (x * 1.02, 8.75, 2.30 - .1 * abs(x)), (x, 8.45 + .2 * (i % 2), 2.2)], .13, n=4, sides=5)
    for i in range(6): x = (i - 2.5) * .30; y.gai([(x, 8.25 + .06 * (i - 2.5) ** 2, 2.20 - .12 * abs(x)), (x, 8.72, 2.35 - .1 * abs(x))], .12, n=3, sides=5)
    def canh(b, d, L, r, tang):  # cành chẻ đôi dần
        d = unit(d); q = unit(np.cross(d, rg.normal(size=3))); m = b + d * L * .5 + q * L * .16; e = b + d * L - q * L * .05; y.k([(*b, r), (*m, r * .78), (*e, r * .55 if tang else .03)], k=.22, **G)
        if tang:
            for s in (1, -1): canh(e, d + q * s * .75 + A(0, .30, 0), L * .68, r * .55, tang - 1)
            canh(m, d * .5 + q * 1.0 + A(0, .4, 0), L * .45, r * .42, 0)
    for a, el, L, r in ((-.95, .75, 2.9, .52), (-.45, 1.15, 3.2, .50), (.05, 1.35, 3.3, .46), (.50, 1.1, 3.3, .52), (1.0, .72, 2.8, .50)): canh(A(np.sin(a) * .9, 11.3, .1), A(np.sin(a) * np.cos(el) * 1.6, np.sin(el), -.35), L, r, 2)
    for s in (1, -1): canh(A(s * 2.9, 9.4, -.4), A(s * .55, 1, -.5), 2.6, .5, 1); canh(A(s * 1.5, 9.1, -1.2), A(s * .2, .8, -1), 2.4, .45, 1); canh(A(s * 5.2, 6.6, 1.2), A(s * 1, .5, -.5), 1.7, .30, 0)
    for s in (1, -1):  # dây leo rũ
        for k in range(4): x = 2.0 + k * .9; y.gai([(s * x, 8.0 - .25 * k, .5), (s * (x + .2), 6.2 - .5 * k, .9), (s * (x - .1), 4.4 - .3 * k, .7), (s * (x + .15), 3.0 + .2 * k, .9)], .075, loai=1, n=8, sides=4)
    def go(y, V, N, i, S, a, r): w = np.minimum(r, 1.4); g = np.abs(((a * np.maximum(2, np.round(r * 4)) / np.pi + S * .55 + .5 * np.sin(S * 1.7)) % 1) - .5) * 2; return (.15 * (ss(.1, .8, g) - .5) + .05 * np.sin(S * 6 + a * 4)) * w
    return y, dict(h=.085, tris=10500, manh=70, go=go)

def ghi(f, D):
    V, N, U, I = D['V'], D['N'], D['U'], D['I']; lo, hi = V.min(0), V.max(0); q = np.round((V - lo) / (hi - lo) * 65535).astype('<u2'); u = np.round(np.stack([U[:, 0] * 256, U[:, 1] * 2048, U[:, 2] * 2048], 1)).clip(-32767, 32767).astype('<i2'); n = np.round(N * 127).astype(np.int8); e = np.stack([D['K'] * 50, D['ao'] * 255, D['sang'] * 255, D['lb']], 1).round().astype(np.uint8)
    head = json.dumps(dict(v=len(V), t=len(I), lo=lo.round(4).tolist(), hi=hi.round(4).tolist(), c=D['c'].round(3).tolist())).encode(); head += b' ' * (-len(head) % 4); raw = struct.pack('<I', len(head)) + head + b''.join(a.T.tobytes() for a in (q, u, n, e)) + I.astype('<u2').tobytes(); b = gzip.compress(raw, 9); open(f, 'wb').write(b); return len(b) // 1024
def xem(f, D, png):
    import view
    s = view.reset(); s.cycles.samples = 8; view.lights(); cl = {0: (.20, .14, .12), 1: (.85, .75, .55), 2: (1, .5, .1), 3: (.5, .12, .05), 4: (.3, .2, .18)}; ps = []; c = D['K'][D['I'][:, 0]]
    for k in np.unique(c): view.mesh(f'm{k}', D['V'], D['I'][c == k], view.flat(f'c{k}', cl[int(k)], .5))
    for i, yaw in enumerate((.0, .6, 2.6)): p = f'/tmp/yeu{f}{i}.png'; view.shot(p, yaw, (0, 7.5, 0), 36, 30, .02, (560, 640)); ps.append(p)
    view.join(ps, png)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or ('ngu', 'ho', 'moc'): bpy.ops.wm.read_factory_settings(use_empty=True); y, k = globals()[n](); D = dong(y, n, k['h'], k['tris'], k['manh'], k['go']); lap(n, ghi(f'{out}/yeu-{n}.bin', D), 'KB'); xem(n, D, f'/tmp/yeu-{n}.png'); lap('xem')
