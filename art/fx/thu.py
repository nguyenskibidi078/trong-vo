"""Thú và vật trong chiêu của Sơn Tinh, Thánh Gióng, Họa Sư: lấy khung con vật cũ (xuat.mjs) làm phôi, Blender hàn thành thân liền, đắp cơ bắp, nướng hướng mặt và bóng khe, rồi tô bằng numpy.
Mỗi đỉnh nhớ nó thuộc chân nào, lọn bờm nào, cánh nào (4 số) để game còn cử động được. python thu.py <tên> <thư mục phôi và ra>"""
import json; import khoi; from khoi import *
OUT = sys.argv[2] if len(sys.argv) > 2 else '.'; RIGID, LEG, LOCK, WING, TAIL, EAR, TRUNK, LEAF = range(8); LEAFG, SON = A(.86, .50, .16), A(.52, .028, .014)
nz = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def phoi(name): return json.load(open(f'{OUT}/phoi-{name}.json'))
class Part:  # V, F, uv theo đỉnh, tag: loại chất liệu, j: (loại khớp, số thứ tự, trọng số 0..1, dọc 0..1)
    def __init__(s, V, F, uv, tag, cls=RIGID, idx=0, w=1., v=None): s.V, s.F, s.uv, s.tag = np.asarray(V, float), F, np.asarray(uv, float), tag; n = len(s.V); s.j = np.stack([np.full(n, float(cls)), np.full(n, float(idx)), np.broadcast_to(w, n) * 1., np.zeros(n) if v is None else np.broadcast_to(v, n) * 1.], 1)
def raw(q, tag, cls=RIGID, **k): return Part(q['v'], [tuple(f) for f in q['f']], q['t'], tag, cls, **k)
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
    def form(P):  # cơ bắp
        x, y, z = P.T; ax = np.abs(x); q = P.copy(); q[:, 0] = ax; h = blob(q, (.30, 1.52, .62), (.16, .26, .20), .050) + blob(q, (.33, 1.52, -.86), (.17, .24, .26), .055) + blob(q, (.20, 1.26, .98), (.13, .16, .16), .045) - blob(q, (.36, 1.42, .36), (.10, .30, .06), .035) - blob(q, (.36, 1.42, -.52), (.10, .24, .06), .030) + blob(q, (.24, 1.02, .72), (.09, .16, .10), .020) + blob(q, (.26, 1.04, -.80), (.10, .16, .12), .024)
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

# ---------- Chạy ----------
def pieces(L):  # nhiều mảnh thành một lưới, giữ uv, tag và khớp theo đỉnh
    V, F, U, T, J, n = [], [], [], [], [], 0
    for p in L: V.append(p.V); F.extend(tuple(i + n for i in f) for f in p.F); U.append(p.uv); T.append(np.full(len(p.V), float(p.tag))); J.append(p.j); n += len(p.V)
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
    hv, hf, hu, ht, hj = pieces(D['hard']); K = obj('cung', hv, hf); [attr(K, f'j{k}', hj[:, k]) for k in range(4)]; attr(K, 'u', hu[:, 0]); attr(K, 'v', hu[:, 1]); attr(K, 'tag', ht); K2 = K.copy(); K2.data = K.data.copy(); sc.collection.objects.link(K2)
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
MAKE2 = dict(steed=steed, tusker=tusker, cock=cock)
if __name__ == '__main__': run2(*sys.argv[1:3])
