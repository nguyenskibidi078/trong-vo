"""Khối đặc của chiêu nước: cá mập, cá voi, cá kiếm, sóng lớn, vòi bạch tuộc. Nặn lưới dày trong Blender, nướng hướng mặt và bóng khe xuống lưới gọn, tô màu theo vị trí.
python khoi.py <tên> <thư mục ra>"""
import sys, time, math, os, numpy as np, bpy, bmesh
T0 = time.time(); lap = lambda *s: print(f'{time.time() - T0:5.1f}s', *s, flush=True); TAU = 2 * np.pi
A = lambda *v: np.array(v, float); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, k: a + (b - a) * k
sc = None
def spline(st):
    st = np.array(st, float); n = len(st)
    def f(v):
        x = np.clip(v, 0, 1) * (n - 1); i = np.minimum(n - 2, np.floor(x)).astype(int); k = (x - i)[..., None]; a, b, c, d = st[np.maximum(0, i - 1)], st[i], st[i + 1], st[np.minimum(n - 1, i + 2)]
        return b + .5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)))
    return f
def grid(P, wrap=True):  # P: (nv, nu, 3)
    nv, nu = P.shape[:2]; V = P.reshape(-1, 3); m = nu if wrap else nu - 1; F = [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv - 1) for i in range(m)]; return V, F
def hull(st, nu=96, nv=200):  # [z, y, nửa ngang, cao lưng, cao bụng]
    S = spline(st); v = np.linspace(0, 1, nv); q = S(v); u = np.arange(nu) / nu * TAU; c, s = np.cos(u), np.sin(u); P = np.zeros((nv, nu, 3)); P[..., 0] = np.maximum(0, q[:, 2:3]) * s; P[..., 1] = q[:, 1:2] + np.where(c > 0, np.maximum(0, q[:, 3:4]), np.maximum(0, q[:, 4:5])) * c; P[..., 2] = q[:, 0:1]; return grid(P)
def foil(st, thick=1., nu=40, nv=70):  # [x, y, z, bề rộng, bề dày]
    S = spline(st); v = np.linspace(0, 1, nv); q = S(v); a, b = S(v - .02), S(v + .02); d = (b - a)[:, :2]; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; u = np.arange(nu) / nu * TAU; h = np.maximum(0, q[:, 4:5]) * .5 * thick * np.sin(u); P = np.zeros((nv, nu, 3)); P[..., 0] = q[:, 0:1] + d[:, 1:2] * h; P[..., 1] = q[:, 1:2] - d[:, 0:1] * h; P[..., 2] = q[:, 2:3] + np.cos(u) * np.maximum(0, q[:, 3:4]) * .5; return grid(P)
both = lambda st, k=1.: [foil([[x * s, *q] for x, *q in st], k) for s in (1, -1)]
def ball(c, r, n=20): u, v = np.meshgrid(np.arange(n * 2) / (n * 2) * TAU, np.linspace(0, np.pi, n)); return grid(np.stack([c[0] + r * np.sin(v) * np.cos(u), c[1] + r * np.cos(v), c[2] + r * np.sin(v) * np.sin(u)], -1))
def cone(p, d, r, n=6): d = np.array(d, float); L = np.linalg.norm(d); w = d / L; x = np.cross(w, [0, 0, 1.] if abs(w[2]) < .9 else [1., 0, 0]); x /= np.linalg.norm(x); y = np.cross(w, x); a = np.arange(n) / n * TAU; V = np.vstack([np.array(p) + r * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y), [np.array(p) + d]]); return V, [(i, (i + 1) % n, n) for i in range(n)]
def join(parts): V, F, n = [], [], 0; [(V.append(v), F.extend(tuple(i + n for i in f) for f in fs), n := n + len(v)) for v, fs in parts]; return np.vstack(V), F
def obj(name, V, F, smooth=True): me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(V).tolist(), [], F); me.update(); me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons)); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def only(*os_):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os_]; bpy.context.view_layer.objects.active = os_[0]
def apply(o, kind, **k): md = o.modifiers.new('m', kind); [setattr(md, a, b) for a, b in k.items()]; only(o); bpy.ops.object.modifier_apply(modifier='m')
def get(o, what='co', n=3): d = o.data; c = d.vertices if what in ('co', 'normal') else None; a = np.empty(len(c) * n, 'f'); c.foreach_get(what, a); return a.reshape(-1, n).astype(float)
def put(o, V): o.data.vertices.foreach_set('co', V.astype('f').ravel()); o.data.update()
def hash3(i): i = i.astype(np.int64); h = (i[..., 0] * 374761393 + i[..., 1] * 668265263 + i[..., 2] * 2147483647 + 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return ((h ^ (h >> 16)) & 0xffff) / 65535.
def vn(p):
    i = np.floor(p); f = p - i; f = f * f * (3 - 2 * f); r = 0
    for c in np.ndindex(2, 2, 2): r = r + hash3(i + c) * np.prod(np.where(np.array(c), f, 1 - f), -1)
    return r
def fbm(p, o=4): s, a = 0, .5; 
def fbm(p, o=4):
    s, a = 0, .5
    for _ in range(o): s = s + a * vn(p); p = p * 2.03 + 17.1; a *= .5
    return s
line = lambda x, w, soft=.35: ss(w, w * (1 - soft), np.abs(x - np.round(x)))  # vạch lặp mỗi đơn vị, w: nửa bề dày
NAVY, DEEP, JADE, FOAM, GOLD, RED = A(.004, .020, .055), A(.006, .060, .115), A(.012, .24, .30), A(.60, .80, .78), A(.72, .43, .14), A(.45, .025, .018)

# ---------- Từng con: phần thân nặn liền, phần cứng để riêng, và hàm nét(vị trí, hướng) trả về (độ nổi, màu, độ phát sáng) ----------
def shark():
    B = [hull([[2.40, .16, 0, 0, 0], [2.30, .16, .14, .09, .06], [2.02, .14, .31, .21, .08], [1.6, .10, .47, .36, .11], [1.1, .04, .57, .49, .32], [.45, 0, .60, .56, .50], [-.3, 0, .51, .49, .41], [-1.05, .02, .31, .33, .26], [-1.75, .05, .14, .18, .13], [-2.12, .08, .075, .10, .08], [-2.2, .08, 0, 0, 0]]),
         hull([[2.02, -.50, 0, 0, 0], [1.92, -.50, .15, .03, .06], [1.6, -.46, .33, .04, .13], [1.2, -.36, .46, .07, .19], [.8, -.20, .47, .12, .28], [.4, -.12, .2, .1, .2]], 72, 90),
         foil([[0, .36, .10, 1.15, .17], [0, .82, -.18, .80, .10], [0, 1.24, -.50, .42, .055], [0, 1.50, -.80, .10, .03], [0, 1.54, -.86, 0, 0]]), foil([[0, .18, -1.32, .32, .07], [0, .36, -1.48, .18, .04], [0, .43, -1.58, 0, 0]]),
         *both([[.38, -.14, .72, .86, .17], [.98, -.40, .36, .60, .10], [1.52, -.64, -.12, .30, .055], [1.86, -.80, -.52, .06, .03], [1.9, -.82, -.56, 0, 0]]), *both([[.2, -.2, -1.0, .3, .06], [.42, -.4, -1.2, .18, .035], [.52, -.48, -1.32, 0, 0]]),
         foil([[0, .06, -1.95, .46, .12], [0, .62, -2.34, .46, .065], [0, 1.18, -2.86, .24, .04], [0, 1.46, -3.24, 0, 0]]), foil([[0, .04, -1.95, .4, .10], [0, -.44, -2.22, .32, .055], [0, -.84, -2.58, .1, .03], [0, -.9, -2.66, 0, 0]])]
    hard = [ball((s * .44, .24, 1.56), .062, 7) for s in (1, -1)]
    for n, w, z0, d, y, L, sg in ((17, .38, 1.36, .62, .02, .20, -1), (15, .35, 1.34, .56, -.44, .18, 1)):
        for i in range(n): a = (i / (n - 1) - .5) * 2.5; l = L * (.7 if i % 2 else 1); hard.append(cone((w * math.sin(a), y, z0 + d * math.cos(a)), (0, sg * l, .03), L * .30))
    def look(P, N):
        x, y, z = P.T; ax = np.abs(x); r = fbm(P * 3.1); fine = fbm(P * 14.); h = .010 * (fine - .5) + .018 * (r - .5); up = ss(-.18, .22, y + .10 * (r - .5) + .10 * ss(1., 2.2, z)); fin = np.clip(ss(.62, .85, ax) + ss(.62, .80, y) + ss(-1.9, -2.3, z), 0, 1)
        g = 0 * x
        for k in range(5): zk = .98 - .125 * k + .10 * np.abs(y); g = np.maximum(g, ss(.030, .008, np.abs(z - zk)) * ss(.33, .24, np.abs(y - .02)) * ss(.36, .44, ax))  # mang
        h -= .050 * g; mouth = ss(.05, .0, np.abs(y + .11 + .10 * (z - 1.4))) * ss(1.0, 1.3, z); h -= .02 * mouth; h += .022 * ss(.10, .06, np.hypot(y - .24, z - 1.56)) * ss(.25, .35, ax) + .028 * ss(.06, .0, np.abs(y - .34 - .05 * z)) * ss(1.1, 1.5, z) * ss(.1, .3, ax)
        t = z * 1.55 + .55 * np.sin(y * 5.2) + .5 * np.sin(z * 1.3); ln = line(t, .085) * ss(-.05, .10, y) * ss(1.25, .9, z) * ss(-2., -1.6, z) * (1 - fin); t2 = line(t + .16, .035) * ss(-.05, .10, y) * ss(1.25, .9, z) * ss(-2., -1.6, z) * (1 - fin); h += .012 * np.maximum(ln, t2)
        ray = line((z + .75 * np.maximum(y, 0) + .55 * ax) * 7., .12) * fin; h += .008 * ray; c = mix(mix(DEEP, NAVY, ss(.35, .7, y + .3 * (r - .5))[:, None]), JADE, (ss(.30, -.02, y) * .55 + .35 * fin)[:, None]); c = mix(FOAM * (.72 + .3 * r[:, None]), c, np.maximum(up, fin * .85)[:, None])
        c = mix(c, A(.10, .62, .66), ln[:, None]); c = mix(c, GOLD, np.clip(t2 + .55 * ray, 0, 1)[:, None] * .9); c = mix(c, RED * .8, np.clip(g + mouth * .8, 0, 1)[:, None]); inside = ss(1.0, 1.25, z) * ss(-.02, -.09, y) * ss(-.40, -.33, y) * ss(.44, .36, ax); c = mix(c, RED * .55, inside[:, None]); return h, c, ln * .9
    return dict(body=B, hard=hard, hardc=lambda P, N: np.where((np.abs(P[:, 1:2]) > .17) & (P[:, 1:2] > .1), A(2.2, 1.3, .35), A(.85, .80, .66)), look=look, vox=.016, tris=3400, size=640, ao=.35)
def whale():
    B = [hull([[5.1, -.1, 0, 0, 0], [5.0, -.1, .42, .18, .3], [4.55, -.05, .85, .38, .78], [3.6, 0, 1.25, .68, 1.3], [2.2, 0, 1.5, 1.05, 1.55], [.6, 0, 1.46, 1.25, 1.4], [-1.1, .05, 1.08, 1.06, .98], [-2.7, .1, .6, .68, .56], [-3.9, .1, .3, .36, .3], [-4.6, .1, .17, .16, .16], [-4.8, .1, 0, 0, 0]], 160, 300),
         *both([[.02, .1, -4.40, 1.0, .30], [.8, .1, -4.70, 1.15, .18], [1.7, .14, -5.14, .84, .10], [2.6, .26, -5.72, .2, .05], [2.68, .27, -5.78, 0, 0]]), *both([[1.15, -.55, 2.1, 1.15, .34], [2.2, -.88, 1.75, 1.08, .24], [3.3, -1.22, 1.02, .86, .16], [4.3, -1.5, .1, .3, .08], [4.42, -1.53, -.02, 0, 0]]), foil([[0, .9, -1.1, 1.3, .24], [0, 1.40, -1.55, .62, .12], [0, 1.60, -1.98, 0, 0]])]
    hard = [ball((s * 1.24, -.18, 3.1), .13, 8) for s in (1, -1)]
    def look(P, N):
        x, y, z = P.T; ax = np.abs(x); r = fbm(P * 1.2); fine = fbm(P * 6.); a = np.arctan2(ax, -(y + .02)); belly = ss(1.42, 1.24, a + .10 * (r - .5) + .12 * ss(3.4, 4.8, z)) * ss(-2.4, -.8, z); pec = ss(1.55, 1.9, ax) * ss(-1, 0, z); fin = np.clip(pec + ss(-4.1, -4.6, z) + ss(1.15, 1.35, y) * ss(0, -1., z), 0, 1); belly = belly * (1 - fin)
        pl = np.abs(np.sin(a * 13.)) ; groove = ss(.42, .0, pl) * belly * ss(4.95, 4.6, z) * ss(-1.6, -.4, z); h = -.075 * groove + .05 * (r - .5) + .018 * (fine - .5); lip = ss(.05, .0, np.abs(a - 1.50 - .10 * ss(2.8, 4.8, z))) * ss(2.7, 3.2, z); h -= .06 * lip
        bump = 0 * x; q = np.stack([z * 2.1, ax * 2.4], -1); ci = np.round(q); k = np.hypot(*(q - ci - .25 * (hash3(np.stack([ci[:, 0], ci[:, 1], ci[:, 0] * 0], -1))[:, None] - .5)).T); bump = ss(.26, .08, k) * ss(3.0, 3.5, z) * ss(.05, .3, y); h += .07 * bump
        # hoa văn mặt trống trên lưng: vòng tròn đồng tâm nối tiếp tuyến
        rr = 0 * x; dots = 0 * x
        for zc in np.arange(-2.6, 3.2, .92):
            for yc, R in ((.62, .30),): w = .62 + .38 * ss(-3., 0, zc); d = np.hypot((z - zc), (np.arctan2(y, ax) - .78) * 1.15) / (R * w); rr = np.maximum(rr, np.maximum(ss(.13, .06, np.abs(d - 1)), ss(.11, .05, np.abs(d - .58)))); dots = np.maximum(dots, ss(.26, .16, d))
        wav = line(z * .92 + .9 * np.sin(np.arctan2(y, ax) * 5.) * .22, .05) * ss(.10, .25, np.arctan2(y, ax)) * ss(.52, .40, np.arctan2(y, ax)); on = ss(.12, .3, y) * ss(3.5, 3., z) * ss(-3.2, -2.8, z) * (1 - fin); rr *= on; dots *= on; wav *= ss(2.9, 2.6, z) * ss(-3.0, -2.6, z) * (1 - fin); h += .035 * np.maximum(rr, dots) + .02 * wav
        scar = ss(.60, .70, fbm(P * A(2.2, 2.2, .5) + 9.)) * (1 - belly); barn = ss(.60, .74, fbm(P * 2.6 + 4.)) * np.clip(ss(3.0, 4.4, z) + pec * .9, 0, 1) * ss(-.9, .2, y + pec); h += .03 * barn * (fine)
        c = mix(mix(DEEP, NAVY, ss(.2, 1.1, y)[:, None]), JADE * .8, (ss(.5, -.4, y) * .6 + .25 * scar)[:, None]); c = mix(c, FOAM * (.55 + .5 * r[:, None]), belly[:, None]); c = mix(c, A(.02, .10, .14), (groove * .9)[:, None]); c = mix(c, FOAM * .7, (np.maximum(barn, .8 * ss(.35, .7, fbm(P * 1.5 + 2.)) * pec))[:, None]); c = mix(c, A(.08, .60, .66), np.maximum(rr, dots)[:, None]); c = mix(c, GOLD, np.maximum(wav, lip * .5)[:, None]); return h, c, np.maximum(rr, dots) * .9
    return dict(body=B, hard=hard, hardc=lambda P, N: np.tile(A(1.8, 1.1, .3), (len(P), 1)), look=look, vox=.034, tris=4600, size=768, ao=.9)
def sword():
    B = [hull([[.86, 0, 0, 0, 0], [.74, 0, .06, .07, .055], [.5, .01, .135, .175, .14], [.12, .02, .18, .25, .21], [-.35, .02, .135, .19, .16], [-.78, .01, .06, .085, .075], [-1.02, 0, .035, .045, .045], [-1.08, 0, 0, 0, 0]], 96, 160), hull([[2.02, 0, 0, 0, 0], [1.80, 0, .028, .012, .012], [1.3, 0, .050, .022, .022], [.85, 0, .066, .040, .036], [.55, 0, .07, .06, .06]], 48, 80),
         foil([[0, .12, .02, .98, .05], [0, .42, -.04, 1.10, .035], [0, .72, -.16, 1.0, .026], [0, .96, -.32, .56, .02], [0, 1.03, -.42, 0, 0]]), *[foil([[0, 0, -.96, .2, .06], [0, .30 * s, -1.16, .2, .04], [0, .60 * s, -1.44, .12, .025], [0, .80 * s, -1.74, 0, 0]]) for s in (1, -1)], *both([[.12, -.08, .38, .2, .045], [.40, -.22, .16, .14, .03], [.70, -.34, -.14, 0, 0]])]
    def look(P, N):
        x, y, z = P.T; ax = np.abs(x); r = fbm(P * 6.); body = np.clip(1 - ss(.24, .30, y) - ss(-.95, -1.1, z) - ss(.2, .28, ax), 0, 1); bill = ss(.78, .9, z); sail = ss(.26, .32, y); ray = line((z + .25 * y) * 9., .10) * (1 - body) * (1 - bill); h = .010 * ray + .006 * (fbm(P * 22.) - .5) - .012 * ss(.02, .0, np.abs(z - .42 + .3 * np.abs(y - .02))) * body
        st = line(z * 5.5 + .3 * np.sin(y * 20), .10) * body * ss(.0, .06, y) * ss(.5, .3, z); c = mix(FOAM * .8, mix(JADE, NAVY, ss(.0, .16, y)[:, None]), ss(-.06, .02, y)[:, None]); c = mix(c, mix(A(.01, .13, .20), A(.05, .55, .60), ss(.3, 1., y)[:, None]), sail[:, None]); c = mix(c, GOLD, (ray * .8)[:, None]); c = mix(c, A(.12, .75, .78), st[:, None]); c = mix(c, A(.25, .95, .95), bill[:, None]); return h, c, np.clip(st + bill * .9 + sail * ss(.8, 1., y) * .5, 0, 1)
    return dict(body=B, hard=[ball((s * .112, .06, .56), .045, 6) for s in (1, -1)], hardc=lambda P, N: np.tile(A(2.0, 1.2, .3), (len(P), 1)), look=look, vox=.0105, tris=1500, size=384, ao=.16)
def soup(P, r, vox, name='soup'):  # đám điểm thành màng nước, mượn nút hình học của tung.py
    import tung
    if 'nuoc' not in bpy.data.materials: bpy.data.materials.new('nuoc')
    me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype('f').ravel())
    for nm, x in (('r', r), ('b', r * 0)): me.attributes.new(nm, 'FLOAT', 'POINT').data.foreach_set('value', np.broadcast_to(x, len(P)).astype('f'))
    me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); md = o.modifiers.new('n', 'NODES'); md.node_group = tung.tree(vox); ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2 = bpy.data.meshes.new_from_object(ev); V = np.empty(len(m2.vertices) * 3, 'f'); m2.vertices.foreach_get('co', V); F = [tuple(p.vertices) for p in m2.polygons]; bpy.data.objects.remove(o); return V.reshape(-1, 3).astype(float), F
def song():  # con sóng Dâng Nước: rộng 12 m, lưng thoải, ngọn cuộn về trước (+z), mép xoè thành vuốt như tranh sóng cổ. Ngọn cao chừng 1,2 m vì luật cho nhảy qua
    import tung
    rng = np.random.default_rng(4); X = 6.; prof = spline([[-2.3, -.10], [-1.5, .16], [-.75, .58], [-.15, .98], [.30, 1.16], [.62, 1.06], [.58, .84], [.36, .60], [.26, .30], [.40, .02], [.44, -.12]])
    def cap(x): return 1 - .80 * np.abs(x / X) ** 5
    def bend(x): return -.95 * np.abs(x / X) ** 3 + .10 * np.sin(x * 1.3 + 1) + .06 * np.sin(x * 2.9)
    def swell(x): return 1 + .07 * np.sin(x * 1.7 + 2) + .06 * np.sin(x * 3.7)
    nx, nv = 260, 90; x = np.linspace(-X, X, nx); q = prof(np.linspace(0, 1, nv)); P = np.zeros((nx, nv + 1, 3)); k = (cap(x) * swell(x))[:, None]
    P[:, :nv, 0] = x[:, None]; P[:, :nv, 1] = q[None, :, 1] * k; P[:, :nv, 2] = q[None, :, 0] * (.55 + .45 * k) + bend(x)[:, None]; P[:, nv] = P[:, 0]; P[:, nv, 2] += .01; body = grid(P); V, F = body; F = F + [tuple(range(nv + 1))[::-1], tuple(range((nx - 1) * (nv + 1), nx * (nv + 1)))]
    n = 210000; x = rng.uniform(-X * .97, X * .97, n); s = rng.uniform(0, 1, n); f = sum(a * np.sin(x * w + p) for a, w, p in ((.5, 2.3, 0), (.5, 4.9, 1.3), (.45, 8.3, 4.), (.35, 13.7, 2.))); L = (.16 + .62 * np.maximum(f, 0) ** 1.3) * cap(x); k = cap(x) * swell(x); hook = s * L
    z = .52 * (.55 + .45 * k) + bend(x) + hook * .95; y = 1.08 * k + .22 * s * L - 1.05 * (hook) ** 2 - .02; wob = tung.noise3(np.c_[x * 1.6, s * 2.2, x * 0], 3) * .035 * s[:, None]; Q = np.stack([x + .10 * np.sin(x * 9) * s * L, y, z], 1) + wob; keep = rng.uniform(0, 1, n) < 1.05 - .6 * s; Q = Q[keep]; r = (.052 * (1 - .62 * s))[keep]
    m = 1500; xd = rng.uniform(-X * .9, X * .9, m); D = np.stack([xd, 1.08 * cap(xd) * swell(xd) + rng.normal(.10, .12, m), .95 + bend(xd) + rng.normal(0, .22, m)], 1); SV, SF = soup(np.vstack([Q, D]), np.r_[r, rng.uniform(.016, .042, m)], .026)
    def look(P, N):
        x, y, z = P.T; zz = z - bend(x); k = cap(x) * swell(x); yy = y / np.maximum(k, .2); r = fbm(P * A(1.1, 1.6, 1.6)); face = ss(.05, .5, N[:, 2]); up = np.stack([x * 5.5 + .8 * np.sin(y * 3), y * .9, zz * .7], -1); st = fbm(up, 4); back = ss(.2, -.2, N[:, 2]) * ss(.2, -.3, zz)
        rib = line(x * 1.55 + .30 * np.sin(yy * 3.1 + x) + .25 * r, .10) * ss(.05, .25, yy) * ss(.98, .80, yy); h = .035 * (st - .5) * 2 + .02 * rib + .02 * (fbm(P * 7.) - .5)
        lace = ss(.10, .03, np.abs(fbm(P * A(1.7, 1.7, 2.6) + 3.) - .47)) * back; crest = np.clip(ss(.93, 1.06, yy) + ss(.60, .72, zz) , 0, 1); foam = np.clip(crest * (.55 + .8 * st) + .75 * lace * ss(.1, .5, yy) + ss(.60, .74, st) * face * .8 + ss(.12, .0, yy) * face, 0, 1); h += .03 * foam * r
        c = mix(mix(NAVY, DEEP, ss(0, .5, yy)[:, None]), A(.015, .30, .36), (ss(.35, 1.0, yy) * (.45 + .55 * face))[:, None]); c = mix(c, A(.05, .50, .55), (rib * .8)[:, None]); c = mix(c, FOAM * 1.05, foam[:, None]); return h, c, rib * .6
    return dict(body=[(V, F), (SV, SF)], hard=[], hardc=None, look=look, vox=.024, tris=5200, size=896, ao=.30, smooth=2)
def re():  # nước rẽ hai bên mũi cá mập: một bên, bên kia soi gương trong game. Mũi +z, tấm nước cong ra ngoài rồi đổ xuống
    import tung
    rng = np.random.default_rng(9); n = 170000; u = rng.uniform(0, 1, n); s = rng.uniform(0, 1, n); f = sum(a * np.sin(u * w + p) for a, w, p in ((.5, 9., 0), (.5, 17., 1.3), (.4, 29., 4.), (.3, 47., 2.))); tall = np.sin(np.pi * np.clip(u * .92 + .06, 0, 1)) ** .7 * (1 + .30 * f + .35 * np.maximum(f, 0) ** 1.6)
    z = 1.75 - 4.3 * u - .55 * s * tall; x = .34 + .62 * u ** .8 + s * (.34 + .62 * u) * (.6 + .4 * tall); y = .02 + tall * (1.55 * s - 1.05 * s * s) * (1.05 - .25 * u); P = np.stack([x, y, z], 1) + tung.noise3(np.c_[u * 7, s * 2.4, u * 0], 5) * .05 * s[:, None]; g = tung.noise3(np.c_[u * 26, s * 2.2, u * 0], 15)[:, 0]; keep = (rng.uniform(0, 1, n) < 1.1 - .55 * s) & (g > -2.6 + 2.5 * s ** 2); P = P[keep]; r = (.050 * (1 - .55 * s))[keep]
    m = 900; ud = rng.uniform(.05, .95, m); D = np.stack([.9 + .9 * ud + rng.normal(0, .16, m), .62 + rng.normal(0, .2, m), 1.2 - 4.3 * ud + rng.normal(0, .2, m)], 1)
    def look(P, N):
        x, y, z = P.T; u = (1.75 - z) / 4.8; st = fbm(np.stack([z * 5 + x * 2, y * 1.2, x * 1.2], -1)); foam = np.clip(ss(.42, .62, y + .22 * (st - .5)) + ss(.60, .72, st) * .8 + ss(.8, 1., u) * .5, 0, 1); c = mix(DEEP, A(.015, .32, .38), ss(.0, .45, y)[:, None]); return .02 * (st - .5) * 2, mix(c, FOAM * 1.05, foam[:, None]), 0 * x
    return dict(body=[soup(np.vstack([P, D]), np.r_[r, rng.uniform(.014, .036, m)], .024)], hard=[], hardc=None, look=look, vox=.022, tris=1900, size=448, ao=.2, smooth=1)
MAKE = dict(shark=shark, whale=whale, sword=sword, song=song, re=re)

def bakeable(o, size):
    mt = bpy.data.materials.new('b'); mt.use_nodes = True; nt = mt.node_tree; N = nt.nodes; N.clear(); o.data.materials.clear(); o.data.materials.append(mt); out, em, img = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeEmission'), N.new('ShaderNodeTexImage'); nt.links.new(em.outputs[0], out.inputs[0]); N.active = img; return nt, em, img
def bake(nt, em, img, src, size, samples=1, high=None, dist=.06):
    im = bpy.data.images.new('t', size, size, alpha=True, float_buffer=True, is_data=True); img.image = im; sc.cycles.samples = samples; return im
def run(name, out):
    global sc
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.view_settings.view_transform = 'Raw'; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('CPU', 4)); D = MAKE[name](); H = obj('cao', *join(D['body'])); apply(H, 'REMESH', mode='VOXEL', voxel_size=D['vox'], adaptivity=0, use_smooth_shade=True); apply(H, 'SMOOTH', factor=.5, iterations=D.get('smooth', 3)); lap('nặn', len(H.data.vertices), 'đỉnh')
    L = H.copy(); L.data = H.data.copy(); L.name = 'gon'; sc.collection.objects.link(L); apply(L, 'DECIMATE', ratio=D['tris'] / sum(len(f.vertices) - 2 for f in L.data.polygons), use_collapse_triangulate=True); lap('gọn', len(L.data.polygons), 'tam giác')
    V, Nn = get(H), get(H, 'normal'); h, _, _ = D['look'](V, Nn); put(H, V + Nn * h[:, None]); lap('nét nổi')
    hv, hf = join(D['hard']) if D['hard'] else (np.zeros((0, 3)), []); nb = len(L.data.polygons)
    if hf: K = obj('cung', hv, hf); at = K.data.attributes.new('cung', 'FLOAT', 'FACE'); at.data.foreach_set('value', [1.] * len(hf)); K2 = K.copy(); K2.data = K.data.copy(); sc.collection.objects.link(K2); only(L, K); bpy.ops.object.join(); only(H, K2); bpy.ops.object.join(); apply(L, 'TRIANGULATE')
    only(L); L.data.uv_layers.new(name='uv'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, rotate_method='ANY', margin_method='FRACTION', margin=.0035, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); lap('trải da')
    S = D['size'] * 2; sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = D['vox'] * 4; sc.render.bake.max_ray_distance = D['vox'] * 9; sc.render.bake.margin = 0
    # vật liệu nướng gắn trên lưới dày: vị trí, hướng mặt, bóng khe
    mt = bpy.data.materials.new('h'); mt.use_nodes = True; nt = mt.node_tree; N = nt.nodes; N.clear(); H.data.materials.clear(); H.data.materials.append(mt); H.data.polygons.foreach_set('material_index', [0] * len(H.data.polygons)); mo, em = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeEmission'); nt.links.new(em.outputs[0], mo.inputs[0]); geo = N.new('ShaderNodeNewGeometry'); add = N.new('ShaderNodeVectorMath'); add.inputs[1].default_value = (8, 8, 8); ao = N.new('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = D['ao']
    _, _, img = bakeable(L, S)
    def shot(src, samples, size, off):
        im = bpy.data.images.new('t', size, size, alpha=True, float_buffer=True, is_data=True); img.image = im; sc.cycles.samples = samples; [nt.links.remove(l) for l in list(em.inputs[0].links)]
        if off: [nt.links.remove(l) for l in list(add.inputs[0].links)]; nt.links.new(src, add.inputs[0]); src = add.outputs[0]
        nt.links.new(src, em.inputs[0]); only(L); H.select_set(True); bpy.ops.object.bake(type='EMIT', margin=0, use_clear=True, use_selected_to_active=True, cage_extrusion=D['vox'] * 4, max_ray_distance=D['vox'] * 9); a = np.empty(size * size * 4, 'f'); im.pixels.foreach_get(a); return a.reshape(size, size, 4)
    pos = shot(geo.outputs['Position'], 1, S, True); cov = pos[..., :3].sum(-1) > 1; P = pos[..., :3] - 8; nor = shot(geo.outputs['Normal'], 1, S, True)[..., :3] - 8; occ = shot(ao.outputs['AO'], 14, S // 2, False)[..., 0]; lap('nướng', round(cov.mean(), 2))
    C = np.zeros((S, S, 4), 'f'); hh, c, g = D['look'](P[cov], nor[cov]); C[cov, :3] = c; C[cov, 3] = g
    # phần cứng: nhận ra theo mặt của lưới gọn
    me = L.data; me.calc_loop_triangles(); nl = len(me.loops); vi = np.empty(nl, int); me.loops.foreach_get('vertex_index', vi); uv = np.empty(nl * 2); me.uv_layers['uv'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); cu = np.zeros(len(me.polygons)); 
    if 'cung' in me.attributes: me.attributes['cung'].data.foreach_get('value', cu)
    from PIL import Image, ImageDraw
    mk = Image.new('1', (S, S)); dr = ImageDraw.Draw(mk)
    for f in me.polygons:
        if cu[f.index] > .5: dr.polygon([tuple(q) for q in (uv[f.loop_start:f.loop_start + f.loop_total] * S).tolist()], fill=1, outline=1)
    mk = np.asarray(mk) & cov
    if mk.any(): C[mk, :3] = D['hardc'](P[mk], nor[mk]); C[mk, 3] = 0
    Vv = get(L)[vi]; cn = np.empty(nl * 3); me.corner_normals.foreach_get('vector', cn); tri = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', tri)
    np.savez_compressed(f'{out}/{name}-khoi.npz', V=Vv.astype('f'), N=cn.reshape(-1, 3).astype('f'), uv=uv.astype('f'), tri=tri.reshape(-1, 3), color=C.astype('f2'), nor=nor.astype('f2'), occ=occ.astype('f2'), cov=cov); lap(name, 'xong', len(tri) // 3, 'tam giác')
if __name__ == '__main__': run(*sys.argv[1:3])
