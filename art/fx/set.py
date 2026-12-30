"""Đồ trong chiêu của Thiên Lôi: cột đồng hứng sét, lưỡi tầm sét khổng lồ, đám mây giông. python set.py <cot|riu|may> <thư mục ra>. Cột và lưỡi dùng lò nướng của thu.py, mây ra kiểu của da.py"""
import khoi, thu; from thu import *
from mathutils.bvhtree import BVHTree; from mathutils import Vector
def turn(pr, tag, nu=16, sq=1.):  # tiện tròn quanh trục y: [bán kính, cao]
    p = np.array(pr, float); a = np.arange(nu) / nu * TAU; P = np.stack([p[:, None, 0] * np.sin(a), np.repeat(p[:, None, 1], nu, 1), p[:, None, 0] * np.cos(a) * sq], -1); q = surf(P, tag, True); q.uv[:, 1] = (q.V[:, 1] - p[:, 1].min()) / np.ptp(p[:, 1]); return q
def plate(pts, t, tag, bev=.35):  # phiến theo đường viền trong mặt phẳng xy, giữa dày mép mỏng
    q = np.array(pts, float); c = q.mean(0); n = len(q); inn = c + (q - c) * (1 - bev); V = np.vstack([np.c_[q, 0 * q[:, 0]], np.c_[inn, 0 * q[:, 0] + t], np.c_[inn, 0 * q[:, 0] - t], [[*c, t * 1.25], [*c, -t * 1.25]]]); F = []
    for i in range(n): j = (i + 1) % n; F += [(i, j, n + j, n + i), (j, i, 2 * n + i, 2 * n + j), (n + i, n + j, 3 * n), (2 * n + j, 2 * n + i, 3 * n + 1)]
    uv = np.r_[np.zeros(n), np.ones(2 * n), 1.2, 1.2]; return Part(V, F, np.c_[uv, np.zeros(len(uv))], tag)
def bolts(P, f=2.2, w=.05): return ss(w, w * .2, np.abs(fbm(P * f + 5.) - .47)) * ss(.40, .55, vn(P * f * .8 + 2.))
VERD, COP = A(.05, .23, .20), A(.80, .27, .09)
def dong(P, n, k): c = mix(A(.20, .095, .030), LEAFG * 1.05, (.25 + .75 * n)[:, None]); return mix(c, VERD, (ss(.52, .70, fbm(P * 5. + 3.)) * k)[:, None])
def cot():  # cột thu lôi: đế trống đồng, thân quấn dây đồng đỏ, ba tầng đĩa, trên đầu bốn sừng cong ôm một ngọn sét
    H = [turn([[0, 0], [.46, 0], [.46, .06], [.34, .16], [.30, .30], [.40, .40], [.45, .50], [.43, .56], [0, .57]], 0, 24), turn([[.13, .55], [.095, .75], [.085, 1.5], [.075, 2.45]], 1, 8)]
    t = np.linspace(0, 1, 60); H.append(sweep([[.115 * np.cos(k * TAU * 7), .82 + 1.18 * k, .115 * np.sin(k * TAU * 7), .024] for k in t], 2, 5, 90))
    for y, r in ((.70, .19), (2.08, .22), (2.30, .29)): H.append(turn([[.05, y - .05], [r * .7, y - .03], [r, y], [r * .7, y + .035], [.05, y + .06]], 3, 18))
    for i in range(4): a = i * TAU / 4 + .4; c, s = np.cos(a), np.sin(a); H.append(sweep([[c * r, y, s * r, w] for r, y, w in ((.05, 2.36, .045), (.24, 2.42, .050), (.36, 2.62, .040), (.33, 2.86, .024), (.25, 3.02, .0))], 3, 6, 10))
    z = [(-.05, 2.35), (.10, 2.62), (.01, 2.64), (.13, 2.95), (.03, 2.97), (.10, 3.40), (-.10, 2.90), (-.01, 2.88), (-.12, 2.60), (-.03, 2.58)]; H.append(plate(z, .035, 4)); q = plate(z, .035, 4); q.V = q.V[:, [2, 1, 0]]; H.append(q)
    def look(P, N, uv, tag, O):
        x, y, z = P.T; n = fbm(P * 9.); fine = fbm(P * 40.); C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x; a = np.arctan2(x, z); r = np.hypot(x, z)
        m = (tag == 0) | (tag == 3); c = dong(P, n, .75); k = 0 * x; top = (N[:, 1] > .6) & (tag == 0); k = np.where(top, drum(P[:, [0, 2]], .43), k); side = (tag == 0) & ~top; saw = (np.abs(np.mod(a * 20 / TAU, 1) - .5) * 2 < np.mod(y * 9, 1)) * ss(.07, .10, y) * ss(.52, .47, y); k = np.where(side, np.maximum(saw * (np.mod(y * 4.5, 1) < .5), ring(y, .28, .018)), k); k = np.where(tag == 3, line(a * 24 / TAU, .22) * ss(.1, .16, r), k)
        c = mix(c, A(1.0, .66, .26), (k * .8)[:, None]); C[m] = c[m]; h = np.where(m, .010 * k + .004 * fine, h); g = np.where(m, k * .35 * (tag == 0), g)
        m = tag == 1; w = np.maximum(line(y * 9, .10), 0); c = mix(A(.045, .035, .040), A(.13, .09, .075), n[:, None]); C[m] = c[m]; h = np.where(m, .004 * w, h); m = tag == 2; C[m] = (COP * (.7 + .5 * fine[:, None]))[m]; g = np.where(m, .45, g)
        m = tag == 4; C[m] = A(.45, .75, 1.15); g = np.where(m, 1., g); return C, h, g
    return dict(hard=H, look=look, vox=.03, size=320, ao=.16)
def riu():  # lưỡi tầm sét: một bên lưỡi rìu gãy khúc bằng thép đen nứt sét, một bên đầu trống đồng, cán ngắn. Mũi lưỡi quay về -y, lớn chừng 2 đơn vị
    out = [(-.10, .20), (-.52, .28), (-.86, .04), (-.66, -.12), (-1.02, -.44), (-.74, -.52), (-.92, -.98), (-.42, -.86), (-.26, -1.32), (-.02, -.90), (.24, -1.16), (.34, -.72), (.66, -.80), (.58, -.42), (.86, -.22), (.56, -.04), (.62, .22), (.20, .16)]
    B = plate(out, .16, 0, .42); H = [B, turn([[0, .98], [.50, .98], [.55, .93], [.52, .80], [.36, .62], [.33, .44], [.44, .26], [.47, .16], [0, .15]], 1, 28), *[turn([[.30, y - .04], [.41, y], [.30, y + .04]], 2, 20) for y in (.50, .58)]]
    p = turn([[0, 1.9], [.05, 1.88], [.075, 1.8], [.07, 1.2], [.085, .95], [0, .94]], 3, 8); H += [p, *[turn([[.06, y - .04], [.12, y], [.06, y + .04]], 2, 12) for y in (1.05, 1.42, 1.82)]]
    for s in (1, -1): H.append(sweep([[s * .30, .22, 0, .07], [s * .56, .34, 0, .075], [s * .78, .58, 0, .05], [s * .80, .84, 0, .0]], 2, 7, 10))
    def look(P, N, uv, tag, O):
        x, y, z = P.T; n = fbm(P * 5.); fine = fbm(P * 26.); C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x; a = np.arctan2(x, z); r = np.hypot(x, z)
        m = tag == 0; e = uv[:, 0]; st = mix(A(.040, .060, .115), A(.18, .24, .36), (.4 * n + .6 * vn(P * 9.))[:, None]); ed = ss(.55, .05, e); v = np.maximum(bolts(P, 1.7, .040), bolts(P + 7., 3.3, .030) * .8) * ss(.0, .25, e); c = mix(st, A(.62, .74, .95), ed[:, None]); c = mix(c, A(.35, .75, 1.3), v[:, None]); C[m] = c[m]; h = np.where(m, .02 * vn(P * 9.) - .03 * v, h); g = np.where(m, np.maximum(v, ss(.16, .02, e)), g)
        m = tag == 1; top = N[:, 1] > .7; k = np.where(top, drum(P[:, [0, 2]], .52), np.maximum((np.abs(np.mod(a * 26 / TAU, 1) - .5) * 2 < np.mod(y * 6, 1)) * (np.mod(y * 3, 1) < .5) * 1., 0)); c = mix(dong(P, n, .6), A(1.05, .70, .28), (k * .8)[:, None]); C[m] = c[m]; h = np.where(m, .018 * k, h); g = np.where(m, k * .5, g)
        m = tag == 2; C[m] = (dong(P, n, .3) * 1.1)[m]; m = tag == 3; C[m] = mix(A(.10, .02, .015), A(.42, .05, .025), (np.abs(np.mod(y * 14 + a / TAU, 1) - .5) * 2)[:, None])[m]; return C, h, g
    return dict(hard=H, look=look, vox=.05, size=384, ao=.35)
def may(out):  # đám mây giông: nhiều khối tròn chồng nhau, đáy phẳng, quanh rìa cuộn thành vân xoắn như mây trên trống đồng
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = khoi.sc = bpy.context.scene; r = np.random.default_rng(12); B = [ball((0, .10, 0), .42, 14)]
    for i in range(7): a = i / 7 * TAU + r.uniform(-.2, .2); q = r.uniform(.40, .52); B.append(ball((np.sin(a) * q, r.uniform(-.02, .12), np.cos(a) * q), r.uniform(.22, .30), 12))
    for i in range(6): a = i / 6 * TAU + .5; q = r.uniform(.12, .32); B.append(ball((np.sin(a) * q, r.uniform(.30, .44), np.cos(a) * q), r.uniform(.20, .28), 10))
    for i in range(9):  # vân xoắn quanh rìa
        a = i / 9 * TAU + .2; e = A(np.sin(a), 0, np.cos(a)); k = np.linspace(0, 1, 26); th = 1.2 - k * 6.6; R = .24 * (1 - .74 * k); C = e * (.86 + .03 * (i % 3)) + e * (R * np.cos(th))[:, None] + A(0, 1, 0) * (R * np.sin(th) + .02 + .05 * (i % 2))[:, None]; q = sweep([[*c, w] for c, w in zip(C, .105 * (1 - .50 * k))], 0, 8, 40); B.append((q.V, q.F))
    o = obj('may', *join(B)); apply(o, 'REMESH', mode='VOXEL', voxel_size=.022, adaptivity=0, use_smooth_shade=True); apply(o, 'SMOOTH', factor=.5, iterations=5); V, N = get(o), get(o, 'normal'); V[:, 1] = np.where(V[:, 1] < -.10, -.10 + (V[:, 1] + .10) * .45, V[:, 1]); put(o, V + N * (.05 * (fbm(V * 6.) - .5))[:, None]); D = o.copy(); D.data = o.data.copy(); sc.collection.objects.link(D); apply(D, 'DECIMATE', ratio=3400 / sum(len(f.vertices) - 2 for f in D.data.polygons), use_collapse_triangulate=True)
    V, N = get(D), get(D, 'normal'); F = np.array([tuple(p.vertices) for p in D.data.polygons]); bvh = BVHTree.FromPolygons(V.tolist(), F.tolist()); R = nz(r.normal(size=(64, 3))); occ = np.nan_to_num(np.array([np.mean([1. if (h := bvh.ray_cast(Vector(v + n * .02), Vector(k), .5))[0] is None else (h[3] / .5) * .8 for k in R[(R @ n) > .05]]) for v, n in zip(V, N)]), nan=.5); np.savez_compressed(f'{out}/da-may.npz', V=V.astype('f'), N=N.astype('f'), ao=occ.astype('f'), tri=F); lap('may', len(V), len(F))
MAKE2.update(cot=cot, riu=riu)
if __name__ == '__main__': may(sys.argv[2]) if sys.argv[1] == 'may' else run2(*sys.argv[1:3])
