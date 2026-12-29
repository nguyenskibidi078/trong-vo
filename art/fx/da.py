"""Đá, vách núi, ngọn núi đá vôi của Sơn Tinh: từng tảng góc cạnh có vát mép trong Blender, chồng lên nhau, bỏ mặt khuất, tính bóng khe từng đỉnh. python da.py <thư mục ra>; ra da-<tên>.npz (V, N, ao, tri)"""
import khoi; from khoi import *; from mathutils.bvhtree import BVHTree; from mathutils import Vector
OUT = sys.argv[1]; nz = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def pillar(r, c, rx, rz, h, lean=(0, 0), top=.62, y0=-.3, n=6, skew=.16, yaw=0.):  # tảng dựng đứng: bao lồi của bốn vòng điểm lệch
    P = []
    for t, k in ((0, 1.04), (.38, 1.), (.76, .5 + .5 * top + .08), (1, top)):
        for j in range(n): a = yaw + (j + r.uniform(-.28, .28)) / n * TAU; q = k * r.uniform(1 - skew, 1 + skew * .5); y = y0 + h * (t + (r.uniform(-.10, .06) if t > .9 else r.uniform(-.05, .05) if t else 0)); P.append([c[0] + lean[0] * t + np.sin(a) * rx * q, y, c[1] + lean[1] * t + np.cos(a) * rz * q])
    return np.array(P)
def build(name, parts, bevel, ao, floor=None, keep=.03):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = khoi.sc = bpy.context.scene; O = []
    for i, P in enumerate(parts):
        bm = bmesh.new(); [bm.verts.new(p) for p in P]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=.16, verts=bm.verts, edges=bm.edges); me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('t%d' % i, me); sc.collection.objects.link(o); apply(o, 'BEVEL', width=bevel, segments=1, limit_method='ANGLE', angle_limit=math.radians(24)); apply(o, 'TRIANGULATE'); O.append(o)
    only(*O); bpy.ops.object.join() if len(O) > 1 else None; o = bpy.context.active_object; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); V = get(o); F = np.array([tuple(p.vertices) for p in o.data.polygons]); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); ar = np.linalg.norm(fn, axis=1); fn = nz(fn)
    # hướng mặt của đỉnh lấy theo mảng phẳng lớn nhất quanh nó: mặt phẳng ra phẳng, mép vát ra tròn
    N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k], fn * (ar[:, None] / ar.mean()) ** 2)
    N = nz(N); bvh = BVHTree.FromPolygons(V.tolist(), F.tolist()); r = np.random.default_rng(1); D = nz(r.normal(size=(56, 3))); occ = np.zeros(len(V))
    for a in range(len(V)):
        p = Vector(V[a] + N[a] * .02); q = D[(D @ N[a]) > .05]; occ[a] = np.mean([1. if (h := bvh.ray_cast(p, Vector(k), ao))[0] is None else min(1., h[3] / ao) ** .8 * .85 * (h[1].dot(Vector(k)) < 0) for k in q])
    fin = (occ[F].max(1) > keep) & (V[F][:, :, 1].max(1) > (-99 if floor is None else floor)); F = F[fin]; u, inv = np.unique(F, return_inverse=True); V, N, occ, F = V[u], N[u], occ[u], inv.reshape(-1, 3); np.savez_compressed(f'{OUT}/da-{name}.npz', V=V.astype('f'), N=N.astype('f'), ao=np.clip(occ, 0, 1).astype('f'), tri=F); lap(name, len(V), 'đỉnh', len(F), 'tam giác')
JOB = {}
def tang(s): r = np.random.default_rng(s); q = nz(r.normal(size=(13, 3))) * r.uniform(.80, 1.12, (13, 1)) * A(1.05, .76, .90); build(f'tang{s}', [q], .075, .3)
for i in range(3): JOB[f'tang{i}'] = lambda i=i: tang(i)
def vach():
    r = np.random.default_rng(8); P = []
    for i in range(10): x = -3.30 + i * .735; e = 1 - .34 * (abs(x) / 3.6) ** 2; P.append(pillar(r, (x + r.uniform(-.1, .1), r.uniform(-.12, .12)), .56, .50, (1.95 + .55 * r.random()) * e, (r.uniform(-.16, .16), r.uniform(-.08, .08)), .66, yaw=r.uniform(0, 6)))
    for i in range(15): x = -3.5 + i * .5 + r.uniform(-.1, .1); s = 1 if i % 2 else -1; P.append(pillar(r, (x, s * r.uniform(.40, .62)), r.uniform(.26, .42), r.uniform(.22, .34), r.uniform(.62, 1.30), (0, -s * .10), .58, yaw=r.uniform(0, 6), n=5))
    build('vach', P, .035, .8, floor=-.12)
JOB['vach'] = vach
def nui(k):
    r = np.random.default_rng(k + 21); P = [pillar(r, (0, 0), .72, .62, 4.4, (.16, .05), .46, yaw=k), pillar(r, (.05, .0), .92, .78, 3.0, (0, 0), .62, yaw=k + 2)]
    for i in range(6): a = i * 1.047 + r.uniform(-.25, .25); q = r.uniform(.55, .80); P.append(pillar(r, (np.sin(a) * q, np.cos(a) * q), r.uniform(.34, .50), r.uniform(.32, .46), r.uniform(1.1, 2.9), (-.12 * np.sin(a), -.12 * np.cos(a)), .55, yaw=r.uniform(0, 6), n=5))
    build(f'nui{k}', P, .055, 1.2, floor=-.1)
for k in range(2): JOB[f'nui{k}'] = lambda k=k: nui(k)
for k in (sys.argv[2:] or JOB): JOB[k]()
