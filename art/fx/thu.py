"""Thú và vật trong chiêu của Sơn Tinh, Thánh Gióng, Họa Sư: lấy khung con vật cũ (xuat.mjs) làm phôi, Blender hàn thành thân liền, đắp cơ bắp, nướng hướng mặt và bóng khe, rồi tô bằng numpy.
Mỗi đỉnh nhớ nó thuộc chân nào, lọn bờm nào, cánh nào (4 số) để game còn cử động được. python thu.py <tên> <thư mục phôi và ra>"""
import json; import khoi; from khoi import *
OUT = sys.argv[2] if len(sys.argv) > 2 else '.'; RIGID, LEG, LOCK, WING, TAIL, EAR, TRUNK, LEAF = range(8); LEAFG, SON = A(.86, .50, .16), A(.52, .028, .014)
nz = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def phoi(name): return json.load(open(f'{OUT}/phoi-{name}.json'))
class Part:  # V, F, uv theo đỉnh, tag: loại chất liệu, j: (loại khớp, số thứ tự, trọng số 0..1, dọc 0..1)
    gon = False
    def __init__(s, V, F, uv, tag, cls=RIGID, idx=0, w=1., v=None): s.V, s.F, s.uv, s.tag = np.asarray(V, float), F, np.asarray(uv, float), tag; n = len(s.V); s.j = np.stack([np.full(n, float(cls)), np.full(n, float(idx)), np.broadcast_to(w, n) * 1., np.zeros(n) if v is None else np.broadcast_to(v, n) * 1.], 1)
def raw(q, tag, cls=RIGID, **k): p = Part(q['v'], [tuple(f) for f in q['f']], q['t'], tag, cls, **k); p.gon = len(q['f']) > 90; return p
def surf(P, tag, wrap=False, **k):  # lưới (nv, nu, 3) thành mảnh
    nv, nu = P.shape[:2]; V, F = grid(P, wrap); uv = np.stack(np.meshgrid(np.arange(nu) / (nu - (0 if wrap else 1)), np.linspace(0, 1, nv)), -1).reshape(-1, 2); vk = k.pop('along', None); return Part(V, F, uv, tag, v=uv[:, 1] if vk else None, **k)
def lock(root, d, L, wide, thick, up, tag, idx, hi=1, bend=(0, 0), nv=9, nu=6, wave=.6, cls=LOCK):  # một lọn lông dày: gốc tròn, giữa phồng, ngọn nhọn
    root, d, up = map(lambda q: np.array(q, float), (root, d, up)); d = nz(d); v = np.linspace(0, 1, nv); side = nz(np.cross(d, up)); nn = nz(np.cross(side, d)); u = np.arange(nu) / nu * TAU; w = wide * (.42 + .58 * np.sin(np.clip(v * 2.2, 0, np.pi / 2))) * (1 - v ** 2.2) ** .75; C = root + d * (L * v)[:, None] + nn * (bend[0] * v ** 2 * L + .10 * L * wave * np.sin(v * 4.6 + idx))[:, None] + side * (bend[1] * v ** 2 * L + .07 * L * wave * np.sin(v * 5.3 + idx * 2.1))[:, None]
    P = C[:, None] + side * (np.cos(u)[None] * w[:, None] * .5)[..., None] + nn * (np.sin(u)[None] * thick * .5 * (w / wide)[:, None])[..., None]; return surf(P, tag, True, cls=cls, idx=idx, along=1)
def feather(root, d, nrm, L, wide, tag, droop=.12, nv=6, nu=4, camber=.12, cls=WING, idx=0, cut=.5, v=0.):  # lông vũ: phiến mỏng khum, ngọn tròn
    root, d, nrm = map(lambda q: np.array(q, float), (root, d, nrm)); d = nz(d); side = nz(np.cross(nrm, d)); nn = nz(np.cross(d, side)); t = np.linspace(0, 1, nv); u = np.linspace(-1, 1, nu + 1); w = wide * .5 * np.sin(np.clip(t * 2.6 + .35, 0, np.pi / 2)) * np.sqrt(np.clip(1 - ((t - cut) / (1.0001 - cut)).clip(0) ** 2.6, 0, 1))
    P = root + d * (L * t)[:, None, None] + side * (u[None] * w[:, None])[..., None] + nn * (-droop * L * t[:, None] ** 2 - camber * w[:, None] * u[None] ** 2)[..., None]; q = surf(P, tag, cls=cls, idx=idx); q.j[:, 3] = v; return q
def sweep(st, tag, nu=10, nv=22, **k):  # ống theo các điểm [x, y, z, bán kính]
    S = spline(st); v = np.linspace(0, 1, nv); q = S(v); T = nz(S(np.minimum(v + .02, 1))[:, :3] - S(np.maximum(v - .02, 0))[:, :3]); r = np.where(np.abs(T[:, :1]) < .8, A(1, 0, 0), A(0, 1, 0)); B = nz(r - (r * T).sum(1, keepdims=True) * T); N = np.cross(T, B); u = np.arange(nu) / nu * TAU; P = q[:, None, :3] + (B[:, None] * np.cos(u)[None, :, None] + N[:, None] * np.sin(u)[None, :, None]) * np.maximum(q[:, 3], 0)[:, None, None]; return surf(P, tag, True, **k)
blob = lambda P, c, r, a: a * np.exp(-(((P - np.array(c)) / np.array(r)) ** 2).sum(1))
def ring(x, c, w): return ss(w, w * .5, np.abs(x - c))
def drum(p, R):  # mặt trống đồng: sao, vành chấm, vành răng cưa. p: (n, 2)
    r = np.hypot(*p.T) / R; a = np.arctan2(p[:, 1], p[:, 0]); s = ss(.02, -.02, r - (.10 + .24 * np.abs(np.cos(a * 5)) ** 4)); o = np.maximum.reduce([ring(r, .42, .02), ring(r, .47, .012), ring(r, .72, .02), ring(r, .77, .012), ring(r, .97, .035)]); dot = ss(.055, .035, np.hypot((r - .595), (np.mod(a * 16 / TAU, 1) - .5) * r * TAU / 16)) ; saw = ((r > .80) & (r < .92) & (np.abs(np.mod(a * 24 / TAU, 1) - .5) * 2 < (.92 - r) / .12)) * 1.; return np.maximum.reduce([s, o, dot, saw]) * (r < 1.02)

# ---------- Ngựa chín hồng mao ----------
def horse_body(name):
    Q = phoi(name); soft = [q for q in Q if q['m'] == 0]; legs = [q for q in soft if q['l'] and q['l'][3] > 0]; rest = [q for q in soft if q not in legs]; return Q, rest, legs
def leg_joint(legs, rest, hip=.42):
    from scipy.spatial import cKDTree
    LV = [np.array(q['v']) for q in legs]; tb = cKDTree(np.vstack([np.array(q['v']) for q in rest])); tl = [cKDTree(v) for v in LV]
    def f(V):
        db = tb.query(V)[0]; dl = np.stack([t.query(V)[0] for t in tl], 1); k = dl.argmin(1); hy = np.array([q['l'][0] for q in legs])[k]; on = dl.min(1) < db + .02; w = np.where(on, ss(hy + .06, hy - hip, V[:, 1]), 0); return np.stack([np.where(w > .01, LEG, RIGID).astype(float), k.astype(float), w, 0 * w], 1)
    return f
def steed():
    Q, rest, legs = horse_body('steed'); gold = [q for q in Q if q['m'] == 2]; red = [q for q in Q if q['m'] == 3]; eye = [q for q in Q if q['m'] == 4]; nose = [q for q in Q if q['m'] == 6]; rr = np.random.default_rng(3)
    H = [raw(q, 2) for q in gold] + [raw(q, 3) for q in red] + [raw(q, 4) for q in eye] + [raw(q, 5) for q in nose]
    for i in range(9):  # chín lọn hồng mao, mỗi lọn hai sợi lớn chồng nhau
        k = i / 8; w = ((i % 3) - 1) * .3; L = 1.05 + .5 * rr.random(); H += [lock([w * .16, 2.55 - .86 * k, 1.34 - .9 * k], [w * 1.1, .50 - .2 * k, -1], L, .30, .13, [w * .5, 1, .35], 1, i, bend=(-.10, w * .4)), lock([w * .1 - .05, 2.50 - .86 * k, 1.30 - .9 * k], [w * .5 - .22, .25 - .2 * k, -1], L * .74, .22, .10, [-.4, 1, .2], 1, i + 4, bend=(-.22, -.2))]
    H += [lock([(i - 2) * .05, 1.56, -1.12], [(i - 2) * .18, .16 - .12 * (i % 2), -1], 1.35 + .3 * rr.random(), .27, .15, [(i - 2) * .3, 1, 0], 1, i + 9, bend=(-.34, (i - 2) * .06), nv=11) for i in range(5)]
    H += [lock([s * .03, 2.62, 1.52], [s * .3, .35, 1.0], .34, .11, .06, [0, 1, 0], 1, 20 + s, bend=(-.6, 0), nv=6, nu=5) for s in (-1, 0, 1)]
    for k, q in enumerate(legs):  # túm lông quanh cổ chân
        c = np.array(q['v']); lo = c[(c[:, 1] > .10) & (c[:, 1] < .24)].mean(0)
        for i in range(5): a = np.pi + (i - 2) * .75; H.append(lock([lo[0] + .05 * np.sin(a), .27, lo[2] + .05 * np.cos(a)], [np.sin(a) * .75, -1, np.cos(a) * .75], .25, .13, .05, [np.sin(a), .3, np.cos(a)], 1, k, nv=5, nu=5, wave=.2, cls=LEG))
    def form(P):  # cơ bắp
        x, y, z = P.T; ax = np.abs(x); q = P.copy(); q[:, 0] = ax; h = blob(q, (.30, 1.52, .62), (.16, .26, .20), .085) + blob(q, (.33, 1.52, -.86), (.17, .24, .26), .095) + blob(q, (.20, 1.26, .98), (.13, .16, .16), .080) - blob(q, (.36, 1.42, .36), (.10, .30, .06), .060) - blob(q, (.36, 1.42, -.52), (.10, .24, .06), .050) + blob(q, (.24, 1.02, .72), (.09, .16, .10), .038) + blob(q, (.26, 1.04, -.80), (.10, .16, .12), .045)
        h += blob(q, (.12, 2.42, 1.62), (.05, .10, .10), .020) - blob(q, (.13, 2.33, 1.80), (.05, .04, .10), .018); s = ss(1.62, 1.8, y) * ss(2.4, 2.2, y); h += s * .014 * np.sin((y * 1.0 - z * .9) * 26) * ss(.05, .16, ax); h += .010 * (fbm(P * 5.) - .5); k = ss(.70, .30, y); h += k * (.010 * np.sin(z * 30 + x * 9) * .3); return h
    def look(P, N, uv, tag, O):
        x, y, z = P.T; n = fbm(P * 4.2); fine = fbm(P * 26.); C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x; b = tag == 0
        coat = mix(A(.70, .60, .46), A(.93, .87, .74), ss(.25, .75, n)[:, None]); sp = ss(.60, .72, vn(P * 7.)) * ss(1.1, 1.5, y) * ss(.2, -.6, z); coat = mix(coat, A(.98, .95, .86), sp[:, None] * .6); sock = ss(1.02, .52, y + .20 * (n - .5)); coat = mix(coat, SON * (1.0 + .5 * n[:, None]), sock[:, None]); coat = mix(coat, LEAFG, (ring(y, .92, .016) + ring(y, .86, .010)).clip(0, 1)[:, None] * ss(.9, .3, np.abs(x))[:, None] * (y < 1)[:, None])
        muz = ss(1.72, 2.02, z) * ss(1.9, 2.2, y); coat = mix(coat, A(.40, .24, .20), muz[:, None] * .7); hoof = ss(.115, .095, y); coat = mix(coat, LEAFG * .85, hoof[:, None]); hair = np.sin((x * 60 + y * 90 - z * 40) + 6 * n) * .0016 + .004 * (fine - .5); C[b] = coat[b]; h = np.where(b, hair, h); h = np.where(b & (y < .12), .004 * np.sin(y * 160), h)
        m = tag == 1; st = .5 + .5 * np.sin(uv[:, 0] * TAU * 7 + 2 * np.sin(uv[:, 1] * 5)); st2 = vn(np.c_[uv[:, 0] * 22, uv[:, 1] * 3, x * 0]); hm = mix(A(.34, .012, .008), A(.86, .075, .022), (st * .55 + st2 * .45)[:, None]); hm = mix(hm, LEAFG * 1.05, ss(.55, .92, uv[:, 1] + .16 * (st2 - .5))[:, None]); C[m] = hm[m]; h = np.where(m, .010 * st * (1 - uv[:, 1]), h)
        m = tag == 2; C[m] = (LEAFG * (.8 + .4 * fine[:, None]))[m]; h = np.where(m, .004 * (vn(P * 40) > .55), h)
        m = tag == 3; ed = np.minimum(np.minimum(uv[:, 0], 1 - uv[:, 0]) * 1.5, np.minimum(uv[:, 1], 1 - uv[:, 1])); cloth = y < 1.78; lo = np.abs(np.mod(uv[:, 0] * 7, 1) - .5) + np.abs(np.mod(uv[:, 1] * 4, 1) - .5); pat = np.maximum(ss(.085, .070, ed) * ss(.02, .035, ed), np.maximum(ring(lo, .40, .05), ss(.16, .12, lo)) * (ed > .11)) * cloth; c = mix(SON * (.9 + .4 * fine[:, None]), LEAFG, pat[:, None]); C[m] = c[m]; h = np.where(m, .006 * pat, h)
        m = tag == 4; C[m] = mix(A(.02, .01, .008), A(1.6, .9, .2), ss(.0, .9, fine)[:, None] * .15)[m]; m = tag == 5; C[m] = A(.10, .03, .02); return C, h, g
    return dict(body=rest + legs, hard=H, form=form, look=look, joint=leg_joint(legs, rest), vox=.022, tris=3000, size=560, ao=.30, smooth=6)

# ---------- Voi chín ngà ----------
def tusker():
    Q = phoi('tusker'); soft = [q for q in Q if q['m'] == 0]; legs = [q for q in soft if q['l'][3] > 0]; rest = [q for q in soft if q not in legs]; bone = [q for q in Q if q['m'] == 5]; ear = [q for q in Q if q['m'] == 9]; gold = [q for q in Q if q['m'] == 2]; eye = [q for q in Q if q['m'] == 4]
    H = [raw(q, 2) for q in gold] + [raw(q, 4) for q in eye] + [raw(q, 5) for q in bone]
    for q in ear: p = raw(q, 6, EAR); p.j[:, 3] = p.uv[:, 1]; H.append(p)
    s = np.linspace(0, 1, 34); r = .31 * (1 - .70 * s) * (1 + .05 * (np.abs(np.mod(s * 17, 1) - .5) * 2)); u = np.arange(14) / 14 * TAU; T = np.zeros((34, 14, 3)); T[..., 0] = np.sin(u) * r[:, None]; T[..., 1] = s[:, None] * 2.0; T[..., 2] = np.cos(u) * r[:, None]; T[-1, :, 0] *= .2; T[-1, :, 2] *= .2; t = surf(T + A(0, 8., 0), 7, True, cls=TRUNK, along=1); t.j[:, 3] = np.clip((t.V[:, 1] - 8) / 2, 0, 1); H.append(t)  # vòi nặn thẳng đứng ở chỗ khác, game tự uốn
    for sx in (1, -1):  # tua vàng quanh tấm phủ lưng
        for i in range(9): z = .30 - i * .12; H.append(lock([sx * .93, 1.63, z], [sx * .05, -1, 0], .26, .07, .05, [sx, 0, 0], 8, i, nv=5, nu=5, wave=.1))
    H += [lock([0, 1.0, -1.84], [0, -1, .05], .42, .13, .09, [0, 0, -1], 9, 3, nv=6, nu=6, cls=RIGID)]
    def form(P):
        x, y, z = P.T; ax = np.abs(x); q = P.copy(); q[:, 0] = ax; n = fbm(P * 2.); h = blob(q, (.55, 2.5, .75), (.25, .5, .28), .09) + blob(q, (.60, 2.3, -1.0), (.28, .5, .35), .10) + blob(q, (.30, 3.12, 1.62), (.22, .20, .30), .12) - blob(q, (.0, 3.2, 1.62), (.10, .25, .4), .08) + blob(q, (.48, 2.78, 1.85), (.12, .08, .14), .06) - blob(q, (.42, 2.45, 1.80), (.10, .14, .14), .05); h += .045 * np.abs(np.sin((y * 2.2 + .5 * np.sin(z * 2.5) + n * 1.4) * 3.)) ** 3 * ss(2.6, 1.2, y) * .5
        cloth = ss(.60, .57, np.abs(z + .18)) * ss(1.56, 1.60, y); h += .035 * cloth; fold = np.abs(np.sin(y * 13 + 3 * n)) ** 4 * ss(.9, .6, y) * ss(.2, .35, y); h += .03 * fold; toe = ss(.16, .10, y) * ss(.2, .8, np.cos(np.arctan2(ax - .46, z - np.where(z > 0, .72, -1.05)) * 5)); return h + .02 * toe
    def look(P, N, uv, tag, O):
        x, y, z = P.T; n = fbm(P * 2.6); fine = fbm(P * 15.); C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x; ax = np.abs(x); cell = np.abs(vn(P * A(11, 16, 11)) - .5) * 2; cell2 = np.abs(vn(P * A(27, 34, 27) + 9) - .5) * 2; wr = np.minimum(ss(.0, .16, cell), .35 + .65 * ss(.0, .2, cell2))
        skin = mix(A(.080, .072, .076), A(.235, .210, .200), (wr * (.55 + .6 * n))[:, None]); skin = mix(skin, A(.30, .20, .17), (ss(.9, 1.9, z) * ss(.45, .7, n))[:, None] * .5); b = tag == 0; hh = .014 * wr + .006 * (fine - .5); nail = ss(.13, .09, y) * ss(.25, .7, np.cos(np.arctan2(ax - .46, z - np.where(z > 0, .72, -1.05)) * 5)); skin = mix(skin, A(.55, .47, .36), nail[:, None])
        cl = ss(.585, .575, np.abs(z + .18)) * ss(1.565, 1.58, y); g2 = np.c_[z + .18, (y - 2.24) * 1.04]; pat = np.maximum(drum(g2, .50), np.maximum(ring(np.abs(z + .18), .545, .018), np.maximum(ring(y, 1.625, .02), ring(y, 1.70, .01)))); top = ss(2.85, 2.95, y); zig = ring(np.abs(np.mod((z + .18) * 6, 1) - .5) * .12 + 1.76, y, .010); pat = np.maximum(pat * (1 - top), zig * (y < 1.85)); c = mix(SON * (.8 + .5 * fine[:, None]), LEAFG, pat[:, None]); skin = mix(skin, c, cl[:, None]); hh = np.where(cl > .5, .010 * pat + .002 * np.sin(y * 300), hh)
        fd = np.c_[x, y - 2.74]; fr = np.hypot(*fd.T); f1 = ss(.35, .345, fr) * ss(1.85, 1.95, z); dp = drum(fd, .35); skin = mix(skin, mix(A(.30, .10, .03), LEAFG * 1.1, dp[:, None]), f1[:, None]); hh = np.where(f1 > .5, .014 * dp, hh); C[b] = skin[b]; h = np.where(b, hh, h)
        m = tag == 2; C[m] = mix(SON, LEAFG, ss(.35, .6, vn(P * 9))[:, None])[m]; h = np.where(m, .008 * (np.abs(np.sin(uv[:, 0] * 40)) > .6), h); m = tag == 4; C[m] = A(.9, .35, .05)
        m = tag == 5; v = uv[:, 1]; iv = mix(A(.42, .30, .17), A(.90, .82, .62), ss(.05, .5, v + .2 * vn(np.c_[uv[:, 0] * 9, v * 30, 0 * v]))[:, None]); bd = np.maximum(ring(v, .30, .022), np.maximum(ring(v, .42, .022), ring(v, .36, .010))); iv = mix(iv, LEAFG, bd[:, None]); C[m] = iv[m]; h = np.where(m, .010 * bd + .002 * np.sin(v * 220), h); g = np.where(m, ss(.70, 1., v), g)
        m = tag == 6; v = uv[:, 1]; vein = np.abs(vn(np.c_[uv[:, 0] * 9, v * 3.5, 0 * v]) - .5) * 2; e = mix(A(.10, .085, .085), A(.42, .19, .16), (ss(.05, .75, v) * .85)[:, None]) * (.7 + .5 * vein[:, None]); e = mix(e, LEAFG, ss(.945, .965, v)[:, None]); C[m] = e[m]; h = np.where(m, .012 * vein, h)
        m = tag == 7; s = (y - 8) / 2; rg = np.abs(np.mod(s * 17, 1) - .5) * 2; t = mix(A(.075, .066, .070), A(.23, .20, .19), (rg * .7 + .4 * (fine - .3))[:, None]); band = np.maximum(ring(s, .20, .022), np.maximum(ring(s, .40, .022), ring(s, .60, .018))); t = mix(t, LEAFG, band[:, None]); t = mix(t, A(.45, .22, .19), ss(.93, 1, s)[:, None]); C[m] = t[m]; h = np.where(m, .012 * rg + .012 * band, h); m = tag == 8; C[m] = mix(SON, LEAFG, ss(.12, .3, uv[:, 1])[:, None])[m]; h = np.where(m, .006 * np.sin(uv[:, 0] * TAU * 6), h); m = tag == 9; C[m] = A(.05, .035, .03); return C, h, g
    return dict(body=rest + legs, hard=H, form=form, look=look, joint=leg_joint(legs, rest, .7), vox=.042, tris=3000, size=640, ao=.6, smooth=5)

# ---------- Gà chín cựa ----------
def cock():
    Q = phoi('cock'); body = [q for q in Q if q['m'] == 0]; neck = [q for q in Q if q['m'] == 14]; gold = [q for q in Q if q['m'] == 2]; eye = [q for q in Q if q['m'] == 4]; red = [q for q in Q if q['m'] == 3]; spur = [q for q in Q if q['m'] == 6]; H = [raw(q, 2) for q in gold] + [raw(q, 4) for q in eye] + [raw(q, 6) for q in spur]; rr = np.random.default_rng(5)
    for q in red[1:]: H.append(raw(q, 3))
    for i in range(6): a = i / 5; H.append(lock([0, .68 + .02 * np.sin(a * 3), .70 - .30 * a], [0, 1, .15 - .7 * a], .20 + .10 * np.sin(a * 3.1), .11, .035, [1, 0, 0], 3, i, nv=6, nu=6, wave=.2, cls=RIGID))
    for r_, (y0, z0, rad, L, n, tilt) in enumerate(((.56, .46, .070, .26, 9, .55), (.42, .40, .105, .32, 11, .70), (.24, .30, .165, .34, 13, .9))):  # ba tầng lông cổ
        for i in range(n): a = (i + .5 * (r_ % 2)) / n * TAU; c, s = np.cos(a), np.sin(a); H.append(feather([s * rad, y0 + c * rad * .55, z0 + c * rad * .5], [s * .55, -.72 + c * .25 + .25 * tilt, -.62], [s, c * .7 + .2, .35 * c], L, .10, 14, droop=-.05, nv=5, nu=2, camber=.3, cls=RIGID, cut=.25))
    for i in range(9):  # chín lông đuôi cong vồng
        w = (i - 4) / 4; Lg = 1.15 + .3 * np.cos(w * 1.5) - .12 * (i % 2); t = np.linspace(0, 1, 11); th = t * 2.35; wd = .17 * np.sin(np.pi * (.08 + .90 * t) ** .7); C = np.stack([w * (.06 + .46 * t), .12 + np.sin(th) * .66 * Lg, -.42 - (1 - np.cos(th)) * .52 * Lg], 1); T = nz(np.gradient(C, axis=0)); side = nz(np.cross(T, nz(np.array([w * .8, 1., .15])))); side = np.where(np.abs(side[:, :1]) < 2, side, side); u = np.linspace(-1, 1, 4); nn = nz(np.cross(side, T)); P = C[:, None] + side[:, None] * (u[None] * wd[:, None] * .5)[..., None] - nn[:, None] * (u[None] ** 2 * wd[:, None] * .16)[..., None]; H.append(surf(P, 13, cls=TAIL, idx=i, along=1))
    for s in (1, -1):  # cánh: lông bay, lông cánh thứ, hai lớp lông phủ
        for i in range(11): k = i / 10; x = .30 + 1.02 * k; H.append(feather([s * x, .12 + .02 * k, .30 + .16 * np.sin(k * 2.3) - .30 * k * k], [s * (.05 + .85 * k ** 1.6), -.01, -1 + .35 * k], [0, 1, 0], .62 - .02 * k + .20 * k * k, .17, 8, droop=.05, nv=6, nu=3, idx=i))
        for i in range(8): k = i / 7; x = .20 + .98 * k; H.append(feather([s * x, .155, .31 + .16 * np.sin(k * 2.3) - .28 * k * k], [s * (.05 + .6 * k), .02, -1], [0, 1, 0], .32, .17, 9, droop=.02, nv=4, nu=3, idx=i))
        for i in range(7): k = i / 6; x = .18 + .92 * k; H.append(feather([s * x, .185, .33 + .15 * np.sin(k * 2.3) - .26 * k * k], [s * (.05 + .5 * k), .03, -1], [0, 1, 0], .19, .18, 10, droop=.02, nv=4, nu=2, idx=i))
        q = sweep([[s * .12, .13, .24, .075], [s * .5, .155, .40, .062], [s * .95, .165, .36, .048], [s * 1.36, .16, .12, .030], [s * 1.44, .15, .04, 0]], 10, 8, 12, cls=WING); H.append(q)
    form = lambda P: .006 * (fbm(P * 9.) - .5) + blob(np.c_[np.abs(P[:, 0]), P[:, 1:]], (.10, -.02, .10), (.09, .12, .16), .02)
    def scal(a, b):  # vảy lông xếp lớp
        a = a + .5 * np.mod(np.floor(b), 2); fa, fb = np.mod(a, 1) - .5, np.mod(b, 1); d = np.hypot(fa, (fb - .1) * .8); return ss(.52, .40, d) * (.4 + .6 * fb), ss(.05, .0, np.abs(d - .46)), np.floor(a) * 7.1 + np.floor(b) * 3.3
    def look(P, N, uv, tag, O):
        x, y, z = P.T; C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x; fine = fbm(P * 30.); ang = np.arctan2(x, y - .02) * 14 / TAU; hs, rim, idn = scal(ang, -z * 13 + 20); rd = (np.sin(idn * 12.9) * 43758.5) % 1; b = tag == 0; c = mix(A(.22, .020, .008), A(.62, .12, .025), rd[:, None]) * (.55 + .7 * hs[:, None]); c = mix(c, A(.02, .10, .075), ss(.05, -.12, y + .1 * rd)[:, None] * .85); c = mix(c, LEAFG, rim[:, None] * .5); nk = ss(.30, .42, z) * ss(.05, .25, y); c = mix(c, A(.80, .36, .05), nk[:, None]); hd = ss(.50, .56, y); c = mix(c, A(.62, .035, .02), hd[:, None] * .9); C[b] = c[b]; h = np.where(b, .010 * hs * (1 - hd) + .003 * fine, h)
        u, v = uv.T; q = np.abs(u - .5) * 2; barb = np.sin((v * 34 - q * 9) * TAU * .5) * .5 + .5; shaft = ss(.10, .04, q)
        def plume(m, c0, c1, tipc, tip=.7, H_=.004): nonlocal h; c = mix(c0, c1, ss(.1, .8, v + .15 * barb)[:, None]) * (.75 + .35 * barb[:, None]); c = mix(c, tipc, ss(tip, tip + .16, v)[:, None]); c = mix(c, c * 1.5 + .05, shaft[:, None]); c = mix(c, c * .35, ss(.80, .98, q)[:, None]); C[m] = c[m]; h = np.where(m, H_ * barb * (1 - shaft) + .008 * shaft + .006 * (1 - q), h)
        plume(tag == 14, A(.55, .10, .012), A(.95, .45, .06), LEAFG * 1.15, .6); plume(tag == 13, A(.006, .05, .045), A(.010, .24, .17), A(.02, .55, .42), .78); plume(tag == 8, A(.012, .075, .065), A(.02, .16, .12), LEAFG, .84); plume(tag == 9, A(.50, .055, .012), A(.72, .12, .02), A(.02, .10, .08), .72); plume(tag == 10, A(.62, .16, .025), A(.85, .30, .05), LEAFG, .7)
        m = tag == 2; sc_, r2, _ = scal(uv[:, 0] * 6, uv[:, 1] * 16); C[m] = (mix(A(.55, .28, .05), LEAFG, sc_[:, None]))[m]; h = np.where(m, .006 * sc_, h); m = tag == 3; C[m] = (A(.72, .030, .018) * (.7 + .6 * fine[:, None]))[m]; h = np.where(m, .006 * fine, h); m = tag == 4; C[m] = A(1.4, .7, .1); m = tag == 6; C[m] = mix(A(.30, .28, .26), A(.95, .92, .80), ss(.1, .7, uv[:, 1])[:, None])[m]; g = np.where(m, ss(.25, .9, uv[:, 1]), g); return C, h, g
    return dict(body=body + neck, hard=H, form=form, look=look, joint=lambda V: np.zeros((len(V), 4)), vox=.016, tris=900, size=512, ao=.16, smooth=3)

def day(p, t):  # phiến mỏng thành tấm dày, có cạnh để bắt sáng
    V, F = p.V, p.F; T = np.array([(f[0], f[k], f[k + 1]) for f in F for k in range(1, len(f) - 1)]); fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); n = np.zeros_like(V); [np.add.at(n, T[:, k], fn) for k in range(3)]; n = nz(n); k = len(V); e = {}
    for f in F:
        for i in range(len(f)): a, b = f[i], f[(i + 1) % len(f)]; e[(a, b)] = e.get((a, b), 0) + 1
    rim = [(a, b) for (a, b) in e if (b, a) not in e]; p.V = np.vstack([V + n * t * .5, V - n * t * .5]); p.F = list(F) + [(b, a, a + k, b + k) for a, b in rim]; p.uv = np.vstack([p.uv, p.uv]); p.j = np.vstack([p.j, p.j]); return p
def hoivan(q):  # hồi văn vuông trong ô 0..1
    p = q - .5; a = np.where(np.abs(p[:, 0]) > np.abs(p[:, 1]), np.where(p[:, 0] > 0, 0, .5), np.where(p[:, 1] > 0, .25, .75)); r = np.abs(p).max(1); return ss(.28, .36, np.abs(np.mod(r * 5.6 - a, 1) - .5)) * (r < .46)

# ---------- Ngựa sắt ----------
def iron():
    Q = phoi('iron'); S0 = [q for q in phoi('steed') if q['m'] == 0]; legs = [q for q in Q if q['m'] == 0 and q['l'][3] > 0]; neck = [q for q in S0 if max(v[1] for v in q['v']) > 2.4 and min(v[1] for v in q['v']) < 1.7][:1]; rest = [q for q in Q if q['m'] == 0 and q['l'][3] == 0] + neck; pick = lambda *m: [q for q in Q if q['m'] in m]; H = []
    for q in pick(15): H.append(day(raw(q, 1), .030))
    for q in pick(17): H.append(day(raw(q, 2), .030))
    for q in pick(16): H.append(raw(q, 3))
    H += [raw(q, 4) for q in pick(4)] + [raw(q, 5) for q in pick(6)] + [day(raw(q, 7), .02) if i == 0 else raw(q, 7) for i, q in enumerate(pick(3))] + [raw(q, 8) for q in pick(2)]; rr = np.random.default_rng(4); sp = spline([[2.6, 1.58, 3.02, 1.68], [2.6, 1.34, 3.12, 1.26], [2.3, 1.05, 2.84, .7], [1.98, .74, 2.42, .3], [1.72, .36, 1.86, .02]])
    for i in range(9): y, z, Y, Z = sp(np.array([.06 + .1 * i]))[0]; w = ((i % 3) - 1) * .22; L = 1.0 + .5 * rr.random(); H += [lock([w * .1, y + (Y - y) * .6, z + (Z - z) * .6], [w, .55 - .03 * i, -1], L, .34, .12, [w, 1, .3], 9, i, bend=(.18, w), wave=1.), lock([w * .1, y + (Y - y) * .45, z + (Z - z) * .45], [-w * 1.4, .25 - .03 * i, -1], L * .7, .28, .10, [-w, 1, .3], 9, i + 3, bend=(.1, -w), wave=1.)]
    H += [lock([(i - 2) * .05, 1.58, -1.14], [(i - 2) * .16, .05 - .15 * (i % 2), -1], 1.25 + .3 * rr.random(), .28, .15, [(i - 2) * .3, 1, 0], 10, i + 9, bend=(-.36, (i - 2) * .07), nv=11) for i in range(5)]
    def seam(P):  # khe ghép: khoảng cách tới đường ghép gần nhất, và dọc theo khe để đóng đinh tán
        x, y, z = P.T; ax = np.abs(x); d = np.full(len(P), 9.); a = np.zeros(len(P)); body = (y > 1.0) & (z < 1.0)
        for c, par in ((z - .30 - .06 * np.cos(y * 4), y), (z + .06, y), (y - 1.30 - .05 * np.sin(z * 3), z)): k = body & (np.abs(c) < np.abs(d)); d = np.where(k, c, d); a = np.where(k, par, a)
        for h in (.98, .74, .42, .20): c = y - h; k = (y < 1.12) & (np.abs(c) < np.abs(d)); d = np.where(k, c, d); a = np.where(k, np.arctan2(ax - .2, z - np.where(z > 0, .70, -.86)) * .12, a)
        hd = (y > 1.95) & (z > 1.05); u = (y - 2.44) * .79 + (z - 1.45) * -.61; v = (z - 1.45) * .79 + (y - 2.44) * .61 * -1
        for c in ((z - 1.45) * .79 - (y - 2.44) * .61 - .22, ax - .088): k = hd & (np.abs(c) < np.abs(d)); d = np.where(k, c, d); a = np.where(k, y + z, a)
        return d, a
    def form(P):  # phiến giáp phồng giữa, lõm ở khe, mặt búa đập
        d, _ = seam(P); x, y, z = P.T; q = P.copy(); q[:, 0] = np.abs(x); h = np.where(y > 1.05, .030, .012) * ss(0, np.where(y > 1.05, .12, .07), np.abs(d)) - np.where(y > 1.05, .012, .004); h += blob(q, (.30, 1.52, -.86), (.18, .24, .26), .05) + blob(q, (.20, 1.30, 1.0), (.14, .18, .16), .04); n = vn(P * 7.); return h + .012 * (np.floor(n * 5) / 5 - .5) - .012 * ss(.16, .06, y)
    def look(P, N, uv, tag, O):
        x, y, z = P.T; C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x; n = fbm(P * 6.); fine = fbm(P * 34.); ham = vn(P * 17.); d, a = seam(P); worn = ss(.75, 1., O) * ss(.5, .75, n)
        fe = mix(A(.030, .042, .072), A(.105, .125, .165), (.35 * n + .65 * ham)[:, None]); fe = mix(fe, A(.16, .070, .030), (ss(.52, .72, n) * .65)[:, None]); fe = mix(fe, A(.40, .42, .46), (worn * .45)[:, None]); b = tag == 0; sm = ss(.022, .010, np.abs(d)); riv = ss(.016, .009, np.hypot(np.abs(d) - .055, (np.mod(a / .11, 1) - .5) * .11)); c = mix(fe, A(.012, .010, .012), sm[:, None]); c = mix(c, A(.62, .33, .10), riv[:, None]); hoof = ss(.115, .10, y); c = mix(c, A(.05, .05, .06), hoof[:, None]); C[b] = c[b]; h = np.where(b, .010 * ham - .020 * sm + .014 * riv + .003 * fine, h); g = np.where(b, np.maximum(sm, ss(.62, .80, fbm(P * 11.)) * .8 * ss(.05, .5, 1 - O + .3)), g)
        m = tag == 1; u, v = uv.T; ed = np.minimum(np.minimum(u, 1 - u) * 1.6, np.minimum(v, 1 - v)); bev = ss(.0, .10, ed); rim = ss(.13, .10, ed) * ss(.03, .05, ed); rv = ss(.028, .016, np.hypot(ed - .20, (np.mod(u * 7, 1) - .5) / 7)); c = mix(fe * 1.15, A(.78, .42, .13), np.maximum(rim, rv)[:, None]); C[m] = c[m]; h = np.where(m, .012 * bev + .008 * rim + .010 * rv + .008 * ham, h); g = np.where(m, ss(.05, .0, ed) + .5 * ss(.66, .8, fbm(P * 11.)), g)
        for t, (nu, nv) in ((2, (1., 1.12)), (3, (1.02, 6.))):  # khiên và mào sơn son khắc hồi văn
            m = tag == t; q = np.c_[np.mod(v * nv, 1), np.mod(u * nu, 1)]; k = hoivan(q); rb = ss(.44, .48, np.abs(q[:, 0] - .5)) if t == 3 else np.maximum(ss(.95, .97, u), ss(.05, .03, u)); c = mix(A(.62, .070, .012) * (.8 + .5 * n[:, None]), A(.88, .48, .13), np.maximum(k, rb)[:, None]); C[m] = c[m]; h = np.where(m, .012 * np.maximum(k, rb), h); g = np.where(m, k * .9, g)
        m = tag == 4; C[m] = A(1.8, .55, .06); g = np.where(m, 1, g); m = tag == 5; C[m] = A(.02, .015, .015); g = np.where(m, 1, g); m = tag == 8; C[m] = (LEAFG * (.8 + .4 * fine[:, None]))[m]; h = np.where(m, .004 * (ham > .5), h)
        m = tag == 7; ed = np.minimum(np.minimum(u, 1 - u) * 1.5, np.minimum(v, 1 - v)); le = mix(A(.10, .035, .014), A(.26, .10, .035), (vn(P * 40.) * .6 + .4 * n)[:, None]); bd = ss(.10, .085, ed) * (y < 1.72); st = ss(.012, .006, np.abs(ed - .13)) * (np.sin((u + v) * 160) > 0) * (y < 1.72); c = mix(le, A(.60, .30, .09), np.maximum(bd * .8, st)[:, None]); C[m] = c[m]; h = np.where(m, .004 * vn(P * 40.) + .006 * bd + .005 * st, h)
        st = .5 + .5 * np.sin(u * TAU * 7 + 2 * np.sin(v * 5)); s2 = vn(np.c_[u * 24, v * 3, x * 0]); hr = mix(A(.030, .014, .010), A(.20, .085, .035), (st * .5 + s2 * .5)[:, None])
        for t in (9, 10): m = tag == t; C[m] = hr[m]; h = np.where(m, .010 * st * (1 - v), h); g = np.where(m, 1., g)
        return C, h, g
    J = leg_joint(legs, rest); return dict(body=rest + legs, hard=H, form=form, look=look, joint=J, vox=.020, tris=3000, size=640, ao=.26, smooth=4)

# ---------- Cây giáo ----------
def giao():
    def blade(z, a):  # lưỡi lá: mặt cắt thoi
        w = np.interp(z, [0, .08, .22, .5, .8, 1.], [.045, .10, .155, .135, .075, 0.]); t = np.interp(z, [0, .15, 1.], [.035, .030, .004]); s = np.sin(a); c = np.cos(a); k = 1 / (np.abs(c) + np.abs(s)); return np.stack([c * k * w, s * k * t, 0 * w], -1)
    nz_, na = 26, 12; Z = np.linspace(0, 1, nz_); a = np.arange(na) / na * TAU; B = np.stack([blade(np.full(na, z), a) for z in Z]); B[..., 2] = 1.42 + Z[:, None] * .98; H = [surf(B, 0, True)]
    H += [sweep([[0, 0, -1.75, .026], [0, 0, 0, .031], [0, 0, 1.36, .030]], 1, 10, 40), sweep([[0, 0, 1.18, .030], [0, 0, 1.24, .062], [0, 0, 1.30, .046], [0, 0, 1.38, .070], [0, 0, 1.46, .040]], 2, 12, 16), sweep([[0, 0, -1.80, 0], [0, 0, -1.76, .040], [0, 0, -1.66, .046], [0, 0, -1.58, .028]], 2, 10, 8)]
    H += [lock([.05 * np.cos(t), .05 * np.sin(t), 1.24], [np.cos(t) * .8, np.sin(t) * .8, -1], .30, .09, .05, [np.cos(t), np.sin(t), 0], 3, i, nv=5, nu=5, cls=RIGID) for i, t in enumerate(np.arange(7) / 7 * TAU)]
    def look(P, N, uv, tag, O):
        x, y, z = P.T; C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x; n = fbm(P * A(14, 14, 7)); m = tag == 0; s = (z - 1.42) / .98; w = np.interp(s, [0, .08, .22, .5, .8, 1.], [.045, .10, .155, .135, .075, 0.]); e = np.abs(x) / np.maximum(w, .004); ln = np.sin(x * 420 + n * 9) * .5 + .5; c = mix(A(.20, .23, .28), A(.55, .60, .68), (n * .6 + .4 * ln)[:, None]); eng = ss(.55, .75, vn(np.c_[x * 40, z * 26, 0 * x])) * ss(.62, .52, e) * ss(.05, .1, s) * ss(.55, .45, s); c = mix(c, LEAFG, eng[:, None]); c = mix(c, A(.92, .95, 1.), ss(.80, .97, e)[:, None]); C[m] = c[m]; h = np.where(m, .006 * eng + .001 * ln, h); g = np.where(m, ss(.75, .98, e), g)
        m = tag == 1; wr = np.abs(np.mod((z + np.arctan2(y, x) / TAU * .06) / .06, 1) - .5) * 2; gr = ss(.45, .5, np.abs(z)) < .5; c = mix(A(.16, .045, .018), A(.40, .15, .05), (vn(np.c_[x * 60, y * 60, z * 4]))[:, None]); c = np.where(gr[:, None], mix(A(.05, .02, .012), A(.45, .06, .02), wr[:, None]), c); C[m] = c[m]; h = np.where(m & gr, .006 * wr, h); m = tag == 2; C[m] = (LEAFG * (.75 + .5 * n[:, None]))[m]; h = np.where(m, .004 * np.sin(z * 300), h); m = tag == 3; C[m] = mix(A(.75, .05, .02), LEAFG, ss(.7, .95, uv[:, 1])[:, None])[m]; return C, h, g
    return dict(hard=H, look=look, vox=.02, size=256, ao=.08)

# ---------- Thú trong tranh Họa Sư: khối nặn thật, tô như vẽ mực lên giấy. Kênh A là mảng mực (1) hay mảng giấy (0) ----------
PAPER, INKC, SONC = A(.86, .78, .63), A(.012, .013, .018), A(.62, .035, .016)
def co_(P, d, w, f=60.):  # mép nét cọ khô: xơ theo thớ
    n = vn(P * f) * .5 + vn(P * f * 2.3) * .5; return ss(w, w * .35, d + w * .9 * (n - .45))
def tiger():
    Q = phoi('tiger'); soft = [q for q in Q if q['m'] == 0]; H = [raw(q, 2) for q in Q if q['m'] == 2] + [raw(q, 3) for q in Q if q['m'] == 3] + [raw(q, 4) for q in Q if q['m'] == 4]; rr = np.random.default_rng(7)
    for s in (1, -1):  # má xù, chùm lông ngực, khuỷu, ria
        for i in range(7): a = -.9 + i * .33; H.append(lock([s * .42, .42 + .30 * np.sin(a), 1.30 - .05 * i], [s * .75, .55 * np.sin(a) - .15, -.75], .34 + .08 * (i % 2), .15, .06, [0, 1, .2], 1, i, nv=6, nu=5, wave=.3, cls=RIGID))
        for i in range(3): H.append(lock([s * .34, -.18 - .03 * i, .80 - .1 * i], [s * .2, -.8, -1], .30, .12, .06, [s, .2, 0], 1, i, nv=5, nu=5, cls=RIGID))
        for i in range(4): H.append(sweep([[s * .16, .40 - .04 * i, 2.18, .010], [s * .46, .46 - .08 * i, 2.20, .007], [s * .78, .40 - .13 * i, 1.98 - .05 * i, 0]], 5, 4, 7))
    for i in range(9): H.append(lock([0, np.interp(.62 - .23 * i, [-1.3, -.95, -.5, 0, .45, .62], [.16, .34, .33, .34, .46, .52]), .62 - .23 * i], [.18 * (-1) ** i, .32, -1], .30, .13, .06, [1, 0, 0], 1, i, nv=5, nu=5, cls=RIGID))
    H += [lock([-.09, .84, -2.50], [.35 * np.sin(i), -.3 + .4 * np.cos(i * 2), -1], .30, .14, .08, [0, 1, 0], 6, i, nv=5, nu=5, cls=RIGID) for i in range(4)]
    def form(P):
        q = P.copy(); q[:, 0] = np.abs(q[:, 0]); x, y, z = q.T; h = blob(q, (.36, .22, .62), (.16, .26, .26), .110) + blob(q, (.12, .42, .78), (.22, .16, .26), .10) + blob(q, (.30, .0, -.98), (.16, .22, .24), .075) + blob(q, (.18, .74, 1.86), (.14, .05, .10), .055) - blob(q, (.27, .70, 1.96), (.08, .06, .06), .045) + blob(q, (.15, .42, 2.20), (.12, .11, .12), .050) + blob(q, (.0, .58, 2.30), (.08, .05, .07), .040) - blob(q, (.0, .36, 2.33), (.02, .12, .10), .03) + blob(q, (.36, .42, 1.55), (.14, .18, .18), .05); paw = ss(2.02, 2.16, z) * (y < .25) * ((z > 2) & (y < .3)); h += paw * .025 * np.cos((x - .41) * TAU / .085); h += -.03 * ss(.30, .0, np.abs(y - .05)) * ss(.2, -.1, z) * ss(-.7, -.3, z); return h + .014 * (fbm(P * A(7, 7, 3)) - .5)
    def look(P, N, uv, tag, O):
        x, y, z = P.T; ax = np.abs(x); C = np.zeros((len(P), 3)); h = 0 * x; n = fbm(P * 3.); fur = vn(np.c_[x * 34 + y * 20, y * 34, z * 9]); C[:] = PAPER * (.80 + .35 * n[:, None]); be = ss(-.75, .1, N[:, 1]); warp = z * 2.35 + .55 * be + 1.0 * vn(np.c_[z * 1.6, x * 2.2, y * 1.8]) + .35 * ax; i = np.floor(warp); f = np.abs(np.abs(np.mod(warp, 1) - .5) - .16 * (np.mod(i, 2))); w = .135 * be * (.45 + .9 * vn(np.c_[i * 3.1, x * 3, y * 3])); hd = ss(1.05, 1.25, z) * ss(-.1, .1, y); d = co_(P, f, w + 1e-4) * (w > .02) * (1 - hd)
        # mặt hổ: chữ Vương trên trán, quầng mắt, sọc má
        f1 = np.minimum.reduce([np.where(ax < .17 - .02 * k, np.abs(y - (.98 - .085 * k) + .25 * ax * (1 - k)), 9) for k in range(3)] + [np.where((y > .80) & (y < 1.0), ax * .9, 9)]); e = np.hypot((ax - .28) / 1.25, (y - .72)); f2 = np.abs(e - .115); ck = np.abs(np.mod((ax * .8 + (z - 1.3) * -.9 + (y - .4) * .7) * 5.2, 1) - .5) / 5.2; d2 = np.maximum.reduce([co_(P, f1, .030), co_(P, f2, .032) * (z > 1.6), co_(P, ck, .036) * ss(.30, .36, ax) * (z < 1.75), ss(.045, .03, np.abs(np.hypot(x, (y - .60) * 1.4) - .0)) * (z > 2.24)]); d = np.maximum(d, d2 * hd); leg = (y < -.02) & ((z > .7) | (z < -.9)); rg = np.abs(np.mod((z * 1.0 + y * .6) * 5.5, 1) - .5) / 5.5; d = np.maximum(d, co_(P, rg, .030) * leg * ss(.3, .7, vn(P * 4.) + .25)); tl = (z < -1.45) & (y > .05); d = np.maximum(d, tl * ((np.mod((y * .8 - z) * 4.4, 1) < .42) | (z < -2.42)))
        dark = np.where(tag == 0, d, 0.); h = np.where(tag == 0, .006 * fur, h); u, v = uv.T; st = vn(np.c_[u * 18, v * 3, x * 0]); m = tag == 1; dark = np.where(m, ss(.45, .7, v + .3 * (st - .5)) * .9, dark); h = np.where(m, .010 * st, h); m = tag == 6; dark = np.where(m, 1, dark); h = np.where(m, .01 * st, h); m = tag == 2; C[m] = mix(A(.75, .62, .42), A(1.05, .98, .82), v[:, None])[m]; m = tag == 3; C[m] = (SONC * (.6 + .9 * n[:, None]))[m]; h = np.where(m, .01 * n, h); m = tag == 4; e2 = np.hypot(x - np.sign(x) * .285, y - .72); C[m] = np.where((np.abs(np.abs(x) - .285) < .012)[:, None], INKC, A(2.2, .95, .10))[m]; m = tag == 5; dark = np.where(m, 1., dark); return C, h, dark
    return dict(body=soft, hard=H, form=form, look=look, joint=lambda V: np.zeros((len(V), 4)), vox=.022, tris=4200, size=640, ao=.22, smooth=4)
def crane():
    Q = phoi('crane'); body = [Q[0], Q[1], Q[2]]; H = [raw(Q[3], 3), raw(Q[4], 2), raw(Q[5], 4), raw(Q[6], 4), raw(Q[7], 5), raw(Q[8], 5)]
    for i in range(7): a = (i - 3) * .24; H.append(feather([.05 * np.sin(a), .07, -.62], [np.sin(a), .02, -np.cos(a)], [0, 1, 0], .62 - .03 * abs(i - 3), .20, 7, droop=.10, nv=5, nu=3, cls=RIGID))
    for s in (1, -1):
        for i in range(17): k = i / 16; x = .28 + 1.42 * k; tip = ss(.45, .7, k); H.append(feather([s * x, .10 + .02 * k, .16 + .30 * np.sin(k * 2.4) - .46 * k * k], [s * (.04 + 1.05 * k ** 1.7), -.01, -1 + .35 * k], [0, 1, 0], .62 + .24 * k, .19, 8 if k > .42 else 9, droop=.06, nv=5, nu=3, idx=i))
        for i in range(11): k = i / 10; x = .20 + 1.42 * k; H.append(feather([s * x, .135, .18 + .30 * np.sin(k * 2.4) - .44 * k * k], [s * (.04 + .7 * k), .02, -1], [0, 1, 0], .34, .21, 9, droop=.02, nv=4, nu=2, idx=i))
        for i in range(9): k = i / 8; x = .16 + 1.36 * k; H.append(feather([s * x, .16, .20 + .29 * np.sin(k * 2.4) - .42 * k * k], [s * (.04 + .5 * k), .03, -1], [0, 1, 0], .20, .21, 9, droop=.02, nv=4, nu=2, idx=i))
        H.append(sweep([[s * .08, .09, .10, .085], [s * .55, .12, .40, .060], [s * 1.05, .13, .44, .046], [s * 1.6, .12, .16, .030], [s * 1.92, .11, -.12, 0]], 10, 8, 14, cls=WING))
    def look(P, N, uv, tag, O):
        x, y, z = P.T; C = np.zeros((len(P), 3)); h = 0 * x; n = fbm(P * 5.); u, v = uv.T; C[:] = PAPER * (.85 + .28 * n[:, None]); q = np.abs(u - .5) * 2; barb = np.sin((v * 30 - q * 8) * np.pi) * .5 + .5; a = np.arctan2(x, y) * 10 / TAU; b = -z * 9; a = a + .5 * np.mod(np.floor(b), 2); r = np.hypot(np.mod(a, 1) - .5, (np.mod(b, 1) - .1) * .8); sc = ss(.52, .4, r); m0 = tag == 0; nk = ss(.62, .76, z) * ss(1.60, 1.50, z) + ss(1.62, 1.68, z) * ss(1.78, 1.72, z) * (y < .33); dark = np.where(m0, np.maximum(nk * ss(.2, .4, n + nk * .6), ss(.05, .0, np.abs(r - .47)) * .45 * (1 - nk)), 0.); h = np.where(m0, .008 * sc, h)
        for t, dk in ((7, 1.), (8, 1.), (9, 0.)): m = tag == t; e = ss(.86, .98, q) * .55 + ss(.93, .99, v) * .6 + ss(.08, .03, q) * .35; dark = np.where(m, np.where(dk > .5, ss(.18, .34, v + .12 * barb), np.clip(e, 0, 1)), dark); h = np.where(m, .004 * barb + .008 * ss(.10, .03, q) + .005 * (1 - q), h)
        m = tag == 10; h = np.where(m, .006 * vn(P * 40.), h); m = tag == 5; dark = np.where(m, 1, dark); m = tag == 3; C[m] = SONC * 1.3; h = np.where(m, .004 * vn(P * 90.), h); m = tag == 2; C[m] = mix(A(.32, .27, .16), A(.62, .55, .34), n[:, None])[m]; m = tag == 4; C[m] = INKC; return C, h, dark
    return dict(body=body, hard=H, form=lambda P: .010 * (fbm(P * 7.) - .5), look=look, joint=lambda V: np.zeros((len(V), 4)), vox=.016, tris=900, size=512, ao=.14, smooth=3)
def head():
    Q = phoi('head'); H = [raw(Q[2], 3)]; rr = np.random.default_rng(9)
    for s in (1, -1):
        H += [sweep([[s * .17, .40, .05, .075], [s * .27, .70, -.26, .062], [s * .33, .92, -.72, .045], [s * .52, 1.20, -1.12, .022], [s * .60, 1.42, -1.20, 0]], 2, 10, 26), sweep([[s * .30, .78, -.40, .042], [s * .50, 1.02, -.34, .028], [s * .62, 1.26, -.42, 0]], 2, 8, 12), sweep([[s * .37, 1.0, -.85, .034], [s * .62, 1.10, -.98, .020], [s * .74, 1.22, -1.10, 0]], 2, 8, 10)]
        H.append(sweep([[s * .15, .14, 1.16, .040], [s * .62, .34, 1.34, .030], [s * 1.08, .16, .92, .022], [s * 1.32, .34, .36, .014], [s * 1.68, .20, -.02, 0]], 6, 7, 26))
        for i in range(7): z = 1.16 - .15 * i; H.append(sweep([[s * (.13 + .018 * i), .02 - .012 * i, z, .030 - .001 * i], [s * (.145 + .018 * i), -.10, z + .012, .018], [s * (.145 + .018 * i), -.17 - (.07 if i == 1 else 0), z + .03, 0]], 5, 6, 5))
        for i in range(6): z = .98 - .15 * i; H.append(sweep([[s * (.10 + .02 * i), -.26 + .022 * i, z, .026], [s * (.11 + .02 * i), -.16 + .02 * i, z + .01, .015], [s * (.11 + .02 * i), -.10 + .02 * i + (.05 if i == 0 else 0), z + .02, 0]], 5, 6, 5))
        for i, (x, y, L, w) in enumerate(((.20, .40, 1.15, .30), (.30, .26, 1.45, .34), (.36, .06, 1.55, .36), (.33, -.12, 1.30, .32), (.24, -.27, 1.0, .28), (.30, .16, 1.0, .26), (.32, -.03, 1.05, .26))): H.append(lock([x * s, y, -.08 - .12 * (i > 4)], [s * (.42 + .25 * x), (y - .06) * .9, -1], L, w, .11, [s * .6, .8, 0], 1, i, bend=(.28, s * .15), nv=11, nu=6, wave=1.2, cls=RIGID))
        H.append(raw(Q[22 if s > 0 else 23], 4)); H.append(lock([s * .22, .42, .42], [s * .35, .55, -1], .34, .13, .07, [0, 1, 0], 1, 3, nv=6, nu=5, cls=RIGID))
    for i in range(4): H.append(lock([0, .36 + .02 * i, .10 - .24 * i], [0, .72, -1], .72 - .06 * i, .26, .10, [1, 0, 0], 1, i, bend=(.1, 0), nv=8, nu=6, cls=RIGID))
    H += [lock([0, .17, 1.18], [0, 1, .28], .92, .30, .12, [0, .2, 1], 1, 0, bend=(.35, 0), nv=11, nu=7, wave=1.5, cls=RIGID), lock([0, .15, 1.02], [0, 1, -.15], .55, .22, .10, [0, .2, 1], 1, 2, bend=(-.3, 0), nv=8, nu=6, wave=1.2, cls=RIGID)] + [lock([.05 * (i - 1.5), -.32, .80 - .10 * i], [.12 * (i - 1.5), -1, -.35 - .1 * i], .55 - .05 * i, .16, .08, [1, 0, 0], 1, i, bend=(.25, 0), nv=8, nu=5, cls=RIGID) for i in range(4)]
    def form(P):
        q = P.copy(); q[:, 0] = np.abs(q[:, 0]); x, y, z = q.T; h = blob(q, (.21, .42, .55), (.12, .07, .20), .075) - blob(q, (.26, .30, .60), (.07, .07, .11), .045) + blob(q, (.12, .19, 1.20), (.06, .06, .09), .055) - blob(q, (.13, .19, 1.30), (.025, .025, .05), .06) + blob(q, (.30, .12, .20), (.14, .16, .22), .055) + .018 * np.sin(z * 34) * ss(.70, .85, z) * ss(1.15, 1.0, z) * ss(.05, .15, y); return h
    def look(P, N, uv, tag, O):
        x, y, z = P.T; C = np.zeros((len(P), 3)); h = 0 * x; n = fbm(P * 4.); u, v = uv.T; C[:] = PAPER * (.8 + .35 * n[:, None]); a = np.arctan2(x, y) * 22 / TAU; b = -z * 9.5; a = a + .5 * np.mod(np.floor(b), 2); r = np.hypot(np.mod(a, 1) - .5, (np.mod(b, 1) - .1) * .8); m0 = tag == 0; bl = ss(-.35, -.7, N[:, 1]); face = ss(.62, .8, z); sc = ss(.52, .40, r); d = np.clip(.95 - .75 * ss(.06, .0, np.abs(r - .46)) * (1 - face), 0, 1) * (1 - bl * .85); wr = np.abs(np.sin(z * 34)); d = np.where(face > .5, .92 - .6 * ss(.85, 1., wr) * (y > .1), d); lip = ss(.05, .02, np.abs(y + .015 - .0 * z)) * (z > .1); d = d * (1 - .9 * lip); dark = np.where(m0, d, 0.); h = np.where(m0, .012 * sc * (1 - face) + .004 * vn(P * 30.), h)
        st = .5 + .5 * np.sin(u * TAU * 6 + 3 * v); m = tag == 1; c = mix(SONC * .55, SONC * 1.7, (st * .6 + .4 * n)[:, None]); c = mix(c, A(1.05, .55, .14), ss(.62, .98, v + .15 * st)[:, None]); C[m] = c[m]; dark = np.where(m, ss(.22, .0, v) * .9, dark); h = np.where(m, .014 * st * (1 - v), h)
        m = tag == 2; rg = np.abs(np.mod(v * 15, 1) - .5) * 2; c = mix(A(.50, .38, .20), A(1.0, .90, .66), (.4 * rg + .6 * v)[:, None]); C[m] = c[m]; dark = np.where(m, ss(.12, .0, rg) * .6, dark); h = np.where(m, .010 * rg, h); m = tag == 3; C[m] = (SONC * (.7 + .8 * n[:, None]))[m]; h = np.where(m, .02 * np.sin(z * 30), h); m = tag == 4; C[m] = PAPER * 1.15; m = tag == 5; C[m] = A(1.05, .98, .82); m = tag == 6; C[m] = mix(SONC, A(1.0, .55, .15), v[:, None])[m]; return C, h, dark
    return dict(body=[Q[0], Q[1]], hard=H, form=form, look=look, joint=lambda V: np.zeros((len(V), 4)), vox=.017, tris=2400, size=640, ao=.20, smooth=4)

# ---------- Chạy ----------
def outward(p):  # quay mọi mặt ra ngoài: vật kín theo thể tích, phiến mỏng thì mặt đẹp ngửa lên và hướng ra xa thân
    if isinstance(p, dict): V, F = np.array(p['v'], float), [tuple(f) for f in p['f']]
    else: V, F = p.V, p.F
    T = np.array([(f[0], f[k], f[k + 1]) for f in F for k in range(1, len(f) - 1)]); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; n = np.cross(b - a, c - a); m = V.mean(0); ar = np.abs(n).sum() + 1e-12; e = {}
    for f in F:
        for i in range(len(f)): k = tuple(sorted((f[i], f[(i + 1) % len(f)]))); e[k] = e.get(k, 0) + 1
    sheet = sum(v == 1 for v in e.values()) > len(e) * .12 and np.linalg.norm(n.sum(0)) > .45 * np.linalg.norm(n, axis=1).sum(); s = (n.sum(0) @ (np.array([0, 1.2, 0]) + nz(m * A(1, .3, .3)))) if sheet else (n * ((a + b + c) / 3 - m)).sum()
    if s < 0: F = [tuple(f[::-1]) for f in F]
    if isinstance(p, dict): p['f'] = F
    else: p.F = F
    return p
def pieces(L):  # nhiều mảnh thành một lưới, giữ uv, tag và khớp theo đỉnh
    V, F, U, T, J, n = [], [], [], [], [], 0
    for p in map(outward, L): V.append(p.V); F.extend(tuple(i + n for i in f) for f in p.F); U.append(p.uv); T.append(np.full(len(p.V), float(p.tag))); J.append(p.j); n += len(p.V)
    return np.vstack(V), F, np.vstack(U), np.concatenate(T), np.vstack(J)
def attr(o, name, a): t = o.data.attributes.new(name, 'FLOAT', 'POINT'); t.data.foreach_set('value', np.asarray(a, 'f'))
def read(o, name): a = np.empty(len(o.data.vertices), 'f'); o.data.attributes[name].data.foreach_get('value', a); return a.astype(float)
def bump(P, N, h, cov, lim=1.1):  # nét nổi mịn: lệch hướng mặt theo độ dốc của h, đo bằng khoảng cách thật giữa hai điểm ảnh
    def d(a, ax): r = np.zeros_like(a); s0 = np.roll(a, 1, ax); s1 = np.roll(a, -1, ax); return (s1 - s0) * .5
    Pu, Pv = d(P, 1), d(P, 0); hu, hv = d(h[..., None], 1)[..., 0], d(h[..., None], 0)[..., 0]; ok = cov & np.roll(cov, 1, 0) & np.roll(cov, -1, 0) & np.roll(cov, 1, 1) & np.roll(cov, -1, 1); a, b = np.cross(Pv, N), np.cross(N, Pu); det = (Pu * a).sum(-1); det = np.where(np.abs(det) < 1e-12, 1e-12, det); g = (a * hu[..., None] + b * hv[..., None]) / det[..., None]; l = np.linalg.norm(g, axis=-1, keepdims=True); g *= np.minimum(1, lim / (l + 1e-9)) * ok[..., None]; return nz(N - g)
def run2(name, out):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = khoi.sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.view_settings.view_transform = 'Raw'; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('CPU', 4)); D = MAKE2[name](); L0, H0 = [], []
    if D.get('body'):
        for i, q in enumerate(D['body']):  # khép kín từng mảnh thân rồi hàn liền
            o = obj('b%d' % i, q['v'], [tuple(f) for f in q['f']]); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); L0.append(o)
        only(*L0); bpy.ops.object.join(); H = bpy.context.active_object; H.name = 'cao'; apply(H, 'REMESH', mode='VOXEL', voxel_size=D['vox'], adaptivity=0, use_smooth_shade=True); apply(H, 'SMOOTH', factor=.5, iterations=D.get('smooth', 4)); lap('hàn', len(H.data.vertices), 'đỉnh')
        L = H.copy(); L.data = H.data.copy(); L.name = 'gon'; sc.collection.objects.link(L); V, Nn = get(L), get(L, 'normal'); put(L, V + Nn * D['form'](V)[:, None]); apply(L, 'DECIMATE', ratio=D['tris'] / sum(len(f.vertices) - 2 for f in L.data.polygons), use_collapse_triangulate=True); apply(H, 'SUBSURF', levels=1) if D.get('sub') else None; V, Nn = get(H), get(H, 'normal'); put(H, V + Nn * D['form'](V)[:, None]); V = get(L); J = D['joint'](V)
        me = L.data; e = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); w = J[:, 2].copy()
        for _ in range(4): s = np.zeros(len(w)); c = np.zeros(len(w)); np.add.at(s, e[:, 0], w[e[:, 1]]); np.add.at(s, e[:, 1], w[e[:, 0]]); np.add.at(c, e.ravel(), 1); w = np.maximum(.5 * w + .5 * s / np.maximum(c, 1), J[:, 2] * (J[:, 2] > .97))
        J[:, 2] = w * (J[:, 0] == LEG); [attr(L, f'j{k}', J[:, k]) for k in range(4)]; [attr(L, k, np.zeros(len(V))) for k in ('u', 'v', 'tag')]; lap('gọn', len(L.data.polygons))
    def hard(list_, name): hv, hf, hu, ht, hj = pieces(list_); K = obj(name, hv, hf); [attr(K, f'j{k}', hj[:, k]) for k in range(4)]; attr(K, 'u', hu[:, 0]); attr(K, 'v', hu[:, 1]); attr(K, 'tag', ht); return K
    K2 = hard(D['hard'], 'cungcao'); thin = [p for p in D['hard'] if not p.gon]; fat = [p for p in D['hard'] if p.gon]; KK = [hard(thin, 'cung')] if thin else []
    if fat: q = hard(fat, 'cungday'); apply(q, 'DECIMATE', ratio=D.get('gon', .32), use_collapse_triangulate=True); KK.append(q)
    only(*KK); bpy.ops.object.join() if len(KK) > 1 else None; K = bpy.context.active_object
    if D.get('body'): only(L, K); bpy.ops.object.join(); only(H, K2); bpy.ops.object.join()
    else: L, H = K, K2
    apply(L, 'TRIANGULATE'); only(L); L.data.uv_layers.new(name='uv'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(D.get('cut', 62)), island_margin=0); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, rotate_method='ANY', margin_method='FRACTION', margin=.0032, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); lap('trải da', len(L.data.polygons), 'tam giác')
    S = D['size'] * 2; sc.render.bake.margin = 0; out_ = {}
    def mat(o):
        mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; N = nt.nodes; N.clear(); o.data.materials.clear(); o.data.materials.append(mt); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons)); mo, em, im = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeEmission'), N.new('ShaderNodeTexImage'); nt.links.new(em.outputs[0], mo.inputs[0]); N.active = im; return nt, em, im
    nh, eh, _ = mat(H); nl_, el, img = mat(L); N = nh.nodes; geo = N.new('ShaderNodeNewGeometry'); add = N.new('ShaderNodeVectorMath'); add.inputs[1].default_value = (16, 16, 16); ao = N.new('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = D['ao']
    def shot(src, samples, size, off, own=False):
        im = bpy.data.images.new('t', size, size, alpha=True, float_buffer=True, is_data=True); img.image = im; sc.cycles.samples = samples; nt, em = (nl_, el) if own else (nh, eh); [nt.links.remove(l) for l in list(em.inputs[0].links)]
        if off: [nt.links.remove(l) for l in list(add.inputs[0].links)]; nt.links.new(src, add.inputs[0]); src = add.outputs[0]
        nt.links.new(src, em.inputs[0]); only(L)
        if own: bpy.ops.object.bake(type='EMIT', margin=0, use_clear=True)
        else: H.select_set(True); bpy.ops.object.bake(type='EMIT', margin=0, use_clear=True, use_selected_to_active=True, cage_extrusion=D['vox'] * 2.5, max_ray_distance=D['vox'] * 6)
        a = np.empty(size * size * 4, 'f'); im.pixels.foreach_get(a); return a.reshape(size, size, 4)
    M = nl_.nodes; cb = M.new('ShaderNodeCombineXYZ'); [nl_.links.new((lambda a: (setattr(a, 'attribute_name', k), a.outputs['Fac'])[1])(M.new('ShaderNodeAttribute')), cb.inputs[i]) for i, k in enumerate(('u', 'v', 'tag'))]
    pos = shot(geo.outputs['Position'], 1, S, True); cov = pos[..., :3].sum(-1) > 1; P = pos[..., :3].astype(float) - 16; nor = shot(geo.outputs['Normal'], 1, S, True)[..., :3].astype(float) - 16; occ = shot(ao.outputs['AO'], 12, S // 2, False)[..., 0]; pt = shot(cb.outputs[0], 1, S, False, True)[..., :3].astype(float); lap('nướng', round(cov.mean(), 2))
    oc = np.kron(occ, np.ones((2, 2)))[cov]; c, h, g = D['look'](P[cov], nor[cov], pt[cov][:, :2], np.round(pt[cov][:, 2]).astype(int), oc); hm = np.zeros((S, S)); hm[cov] = h; nor = np.where(cov[..., None], bump(P, nz(nor), hm, cov), nor); C = np.zeros((S, S, 4), 'f'); C[cov, :3] = c; C[cov, 3] = g
    me = L.data; me.calc_loop_triangles(); nl = len(me.loops); vi = np.empty(nl, int); me.loops.foreach_get('vertex_index', vi); uv = np.empty(nl * 2); me.uv_layers['uv'].data.foreach_get('uv', uv); tri = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', tri); J = np.stack([read(L, f'j{k}') for k in range(4)], 1)[vi]
    np.savez_compressed(f'{out}/{name}-khoi.npz', V=get(L)[vi].astype('f'), uv=uv.reshape(-1, 2).astype('f'), tri=tri.reshape(-1, 3), J=J.astype('f'), color=C.astype('f2'), nor=nor.astype('f2'), occ=occ.astype('f2'), cov=cov); lap(name, 'xong', len(tri) // 3, 'tam giác')
MAKE2 = dict(steed=steed, tusker=tusker, cock=cock, iron=iron, giao=giao, tiger=tiger, crane=crane, head=head)
if __name__ == '__main__': run2(*sys.argv[1:3])
