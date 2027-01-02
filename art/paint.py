"""Tô màu, độ nhám, độ kim loại, chỗ lồi lõm và chỗ phát sáng cho từng chất liệu, tính thẳng trên từng điểm ảnh"""
import numpy as np
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
_v3 = lambda q, k: np.shape(q) == (3,) or np.ndim(q) > np.ndim(k)
mix = lambda a, b, k: a + (b - a) * (k[..., None] if np.ndim(k) and (_v3(a, k) or _v3(b, k)) else k)  # a, b là màu còn k là một số cho mỗi điểm thì tự nhân đủ ba kênh
C = lambda *v: np.array(v, np.float32)
rng = np.random.default_rng(3); T3 = rng.random((32, 32, 32), np.float32)
def vn(p):
    i = np.floor(p).astype(np.int32); f = (p - i).astype(np.float32); f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + T3[(i[:, 0] + a) & 31, (i[:, 1] + b) & 31, (i[:, 2] + c) & 31] * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return r
def fbm(p, n=3): return sum(vn(p * 2.03 ** k + 7.3 * k) * 0.5 ** k for k in range(n)) / sum(0.5 ** k for k in range(n))
def lift(uv): return np.concatenate([uv, np.zeros((len(uv), 1), np.float32)], 1)

def scales(uv, w):
    """Vảy xếp lớp như ngói. Trả về độ cao, gần mép, sắc độ từng vảy"""
    rh = w * 0.62; J = np.floor(uv[:, 1] / rh); h = np.zeros(len(uv), np.float32); e = np.zeros_like(h); idv = np.zeros_like(h); done = np.zeros(len(uv), bool)
    for k in (2, 1, 0):
        j = J - k; x = uv[:, 0] / w + 0.5 * (j % 2); i = np.floor(x); du = (x - i - 0.5) * 2; dv = (uv[:, 1] - j * rh) / (rh * 2.0); bot = 0.42 + 0.56 * np.sqrt(np.clip(1 - du ** 2, 0, 1)); s = (~done) & (dv < bot)
        h[s] = (0.30 * w * dv * 0.5 + 0.07 * w * (1 - du ** 2) + 0.05 * w * (np.abs(du) < 0.09) * (dv < bot - 0.2))[s]; e[s] = ss(0.16, 0.02, bot - dv)[s]; idv[s] = T3[(i.astype(int) & 31), (j.astype(int) & 31), 5][s]; done |= s
    return h, e, idv

KEY = np.zeros((7, 7), bool)
def _key():
    a, b = 0, 0; KEY[b, a] = True
    for dx, dy, k in ((1, 0, 6), (0, 1, 6), (-1, 0, 6), (0, -1, 4), (1, 0, 4), (0, 1, 2), (-1, 0, 2)):
        for _ in range(k): a += dx; b += dy; KEY[b, a] = True
_key()
def key(u, v, w):  # ô hồi văn vuông: u, v trong [-1, 1]
    i, j = np.floor((u + 1) * 3.5), np.floor((v + 1) * 3.5); ok = (i >= 0) & (i < 7) & (j >= 0) & (j < 7); m = np.zeros(len(u), np.float32); m[ok] = KEY[j[ok].astype(int), i[ok].astype(int)]; return m
def level(p, f0, sc, n, w):  # đường đồng mức dày đều w mét của một trường fbm
    F = lambda q: fbm(q * sc + f0, 2) + 0.10 * q[:, 1]; f = F(p); it = np.abs(((f * n) % 1) - 0.5); g = np.linalg.norm(np.stack([F(p + d) - F(p - d) for d in (C(.002, 0, 0), C(0, .002, 0), C(0, 0, .002))], 1), axis=1) / 0.004 * n + 1e-3; return ss(1.5, 0.7, (0.5 - it) / g / w)
def cells(p, w, seed=0):  # ô Voronoi ba chiều: khoảng cách tới mầm, tới vách, số hiệu ô, độ nghiêng mặt đẽo
    q = p / w + seed * 3.7; i0 = np.floor(q).astype(np.int32); d1 = np.full(len(p), 9., np.float32); d2 = d1.copy(); idv = np.zeros(len(p), np.float32); sl = np.zeros(len(p), np.float32)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                k = i0 + np.array([a, b, c]); I = (k[:, 0] & 31, k[:, 1] & 31, k[:, 2] & 31); J = (I[1], I[2], I[0]); K = (I[2], I[0], I[1]); o = np.stack([T3[I], T3[J], T3[K]], 1); r = q - k - o; d = np.sqrt((r * r).sum(1)); n = o * 2 - 1; t = (r * n).sum(1)
                m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); idv = np.where(m, T3[K[0], I[0], J[0]], idv); sl = np.where(m, t, sl); d1 = np.where(m, d, d1)
    return d1, d2 - d1, idv, sl
def glyphs(H, name, p, uv):  # các ô hồi văn đắp trên mảnh tên name
    m = np.zeros(len(p), np.float32)
    for g in H.get('glyphs', {}).get(name, []):
        if g[0] == 'uv': u, v, r = (uv[:, 0] - g[1]) / (g[3] / 2), (uv[:, 1] - g[2]) / (g[3] / 2), 1
        else: u, v = (np.abs(p[:, 0]) - g[0]) / (g[2] / 2), (g[1] - p[:, 1]) / (g[2] / 2)
        m = np.maximum(m, key(u, v, 0))
    return m

def paint(mat, p, uv, n, ao, near, edge, H, name):
    if mat in H.get('to', {}): return H['to'][mat](p, uv, n, ao, near, edge, name)  # chất liệu riêng của một mẫu thì mẫu đó tự khai
    pal = H.get('pal', {}); two = lambda k, a, b: tuple(C(*q) for q in pal.get(k, (a, b)))
    k = len(p); one = np.ones(k, np.float32); z = np.zeros(k, np.float32); h = z.copy(); em = z.copy(); wear = ss(0.012, 0.10, 1 - edge) * ss(0.35, 0.8, near); big = fbm(p * 7, 3); fine = fbm(p * 60, 3); grime = ss(0.75, 0.25, near)
    if H.get('to') and (r := H['to'](mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em)) is not None: c, ro, me, em, h = r  # trang phục làm từ cu.py tự mang chất liệu theo
    elif H.get('long') and mat in ('longvay', 'longvayn', 'longvang', 'longngoc', 'sanho', 'bom', 'mang', 'toc', 'luoi', 'gam', 'lua', 'nanh', 'mieng', 'bung'): c, ro, me, em, h = rong(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em)
    elif mat == 'gold' or mat == 'medal':
        c = mix(*two('gold', (.60, .30, .075), (.96, .62, .24)), ss(.25, .75, fbm(p * 22, 2))); ro = 0.30 + 0.20 * fine; me = one * 0.96; h += 0.0010 * fbm(p * 95, 2)
        if mat == 'medal':
            q = uv / 0.060; r = np.hypot(q[:, 0], q[:, 1]); a = np.arctan2(q[:, 1], q[:, 0]); tri = np.abs(((a / (2 * np.pi) * 14) % 1) - 0.5) * 2; star = ss(-0.03, 0.03, (0.36 + 0.30 * tri) - r) * ss(0.26, 0.30, r); ring = sum(ss(0.022, 0.010, np.abs(r - x)) for x in (0.72, 0.92)); dots = ss(0.05, 0.03, np.hypot(((a / (2 * np.pi) * 28) % 1 - 0.5) * 2 * np.pi / 28 * 0.82, r - 0.82)) ; m = np.clip(star + ring + dots, 0, 1); h += 0.0022 * m; c = mix(c * .40, c * 1.12, m); ro = mix(ro + .15, ro, m); em = 0.25 * ss(0.36, 0.24, r)
        c = mix(c, C(.14, .050, .020), grime * .85); c = mix(c, C(1., .84, .50), wear * .75); ro = ro - 0.10 * wear + 0.25 * grime
    elif mat == 'lacquer':
        c = mix(C(.006, .070, .125), C(.012, .200, .285), ss(.28, .75, big)); ro = 0.34 + 0.16 * fine; me = one * 0.25
        f = fbm(p * 6.5 + 3.1, 2) + 0.10 * p[:, 1]; it = np.abs(((f * 15) % 1) - 0.5); g = np.linalg.norm(np.stack([fbm((p + d) * 6.5 + 3.1, 2) - fbm((p - d) * 6.5 + 3.1, 2) for d in (C(.002, 0, 0), C(0, .002, 0), C(0, 0, .002))], 1), axis=1) / 0.004 * 15 + 1e-3  # đường đồng mức dày đều
        ln = ss(1.5, 0.7, (0.5 - it) / g / 0.0011) * ss(.42, .56, fbm(p * 5 + 9, 2)) * ss(.35, .7, near); c = mix(c, C(.80, .50, .17), ln * .80); me = mix(me, one, ln); h += 0.0005 * ln
        c = mix(c, C(.10, .42, .46), wear * .55); c = c * (1 - .55 * grime)[:, None]; ro += .25 * grime
    elif mat == 'scale':
        q0, q1, q2 = [C(*q) for q in pal.get('scale', ((.006, .110, .150), (.030, .400, .430), (.75, .50, .20)))]; a, e, i = scales(uv, pal.get('scalew', 0.030)); h += a; c = mix(q0, q1, .30 + .70 * i * (0.4 + 0.6 * big)); c = mix(c, q2, e * .80); c = c * (0.55 + 0.45 * ss(0, 0.004, a))[:, None]; ro = 0.34 + 0.15 * fine - .05 * e; me = 0.35 + .6 * e; c = c * (1 - .5 * grime)[:, None]
    elif mat == 'blade':
        u, v = uv[:, 0], uv[:, 1]; s = vn(np.stack([u * 26 + 3 * vn(np.stack([v * 5, u * 2, z], 1)), v * 7, z], 1)); bev = ss(.70, .74, u); fl = ss(.115, .14, u) * ss(.345, .32, u); c = mix(C(.004, .085, .120), C(.020, .350, .390), ss(.1, .75, u + .35 * (s - .5))); c = mix(c, C(.38, .92, .88), bev * (.55 + .45 * s)); c = mix(c, C(.003, .045, .070), fl * .85); ro = .16 + .12 * s; me = .25 * one
        q = u - .43 - .035 * np.sin(v * 21) ; ln = ss(.016, .008, np.abs(q)) * ss(.05, .12, v) * ss(.93, .80, v) + ss(.012, .005, np.abs(u - .70)) * .8; c = mix(c, C(.80, .52, .20), np.clip(ln, 0, 1) * .9); me = mix(me, one, np.clip(ln, 0, 1)); ro = mix(ro, .32 * one, np.clip(ln, 0, 1)); em = np.clip(.10 * ss(.2, .7, u) + .34 * bev * (.6 + .6 * s) + .5 * ss(.985, 1, u), 0, 1) * (1 - np.clip(ln, 0, 1)); h += .0016 * s * (1 - bev) - .0035 * fl + .0012 * np.clip(ln, 0, 1); c = mix(c, C(.9, 1, .97), wear * .5)
    elif mat == 'jade':
        c = mix(*two('jade', (.01, .36, .32), (.25, .98, .82)), ss(.3, .7, fbm(p * 55, 3))); ro = one * .12; me = z; em = one * .75
    elif mat == 'red':
        f = vn(np.stack([uv[:, 0] * 170, uv[:, 1] * 9, z], 1)); w = vn(np.stack([uv[:, 0] * 34 + 1.4 * vn(np.stack([uv[:, 1] * 12, z, z], 1)), uv[:, 1] * 7, z + 3], 1)); c = mix(*two('red', (.30, .010, .012), (.74, .045, .030)), .25 + .6 * w); ro = .52 + .12 * f; me = z; h += .0040 * w + .0005 * f; c = mix(c, C(.95, .40, .16), wear * .35)
    elif mat in ('cloth', 'trouser'):
        w = vn(np.stack([p[:, 0] * 42, p[:, 1] * 6, p[:, 2] * 42], 1)); wv = .5 + .25 * np.sin(uv[:, 0] * 2 * np.pi / .0032) + .25 * np.sin(uv[:, 1] * 2 * np.pi / .0032)
        if mat == 'trouser': c = mix(*two('trouser', (.016, .030, .060), (.050, .085, .140)), .3 + .6 * w); ro = .82 * one; me = z; h += .0050 * w + .0055 * fbm(np.stack([p[:, 0] * 14, p[:, 1] * 38, p[:, 2] * 14], 1), 2)
        else:
            c = mix(C(.006, .065, .125), C(.018, .180, .270), .25 + .6 * w); T = .092; q = (uv + C(T / 2, 0)) / T; j = np.floor(q[:, 1]); q0 = np.stack([q[:, 0] + .5 * (j % 2), q[:, 1]], 1); f = q0 - np.floor(q0) - .5; r = np.hypot(f[:, 0], f[:, 1]); m = sum(ss(.026, .012, np.abs(r - x)) for x in (.12, .22, .34)) + ss(.055, .035, r); bg = ss(.62, .50, uv[:, 1] / 1) ; c = mix(c, C(.05, .38, .45), np.clip(m, 0, 1) * .55 * bg); ro = .66 - .12 * np.clip(m, 0, 1); me = z
            v = uv[:, 1]; Lh = uv[:, 1].max(); b = v - (Lh - .175); wx = .020 * np.abs(np.sin(uv[:, 0] * np.pi / .050)); s1 = b + wx  # gấu thủy ba: sóng xếp lớp, sọc xiên năm màu
            st = ((uv[:, 0] * .8 + v * 1.0) / .040) % 1; bands = [C(.02, .20, .26), C(.10, .50, .52), C(.80, .52, .20), C(.03, .30, .36), C(.55, .85, .80)]; sc = np.select([st < .22, st < .46, st < .56, st < .82], [bands[0][:, None] * one, bands[1][:, None] * one, bands[2][:, None] * one, bands[3][:, None] * one], bands[4][:, None] * one).T if False else np.where((st < .22)[:, None], bands[0], np.where((st < .46)[:, None], bands[1], np.where((st < .56)[:, None], bands[2], np.where((st < .84)[:, None], bands[3], bands[4]))))
            ins = ss(0, .003, s1); c = mix(c, sc * (.55 + .5 * w)[:, None], ins); gl = ss(.0055, .0030, np.abs(s1)) + ss(.0040, .0022, np.abs(s1 - .016)) * ins; c = mix(c, C(.86, .56, .20), np.clip(gl, 0, 1)); me = np.clip(gl, 0, 1) * .8; ro = mix(ro, .40 * one, np.clip(gl, 0, 1)); h += .0042 * w + .00022 * wv + .0009 * np.clip(gl, 0, 1)
        c = mix(c, C(.16, .32, .38), wear * .25)
    elif mat in ('leather', 'glove'):
        c = mix(*two('leather', (.018, .030, .048), (.065, .100, .135)), .2 + .7 * fbm(p * 30, 3)); ro = .50 + .22 * fine; me = z; h += .0016 * fbm(p * 130, 2); c = mix(c, C(.20, .26, .28), wear * .45)
        if mat == 'glove': c = c * 1.15
    elif mat == 'hair':
        s = vn(np.stack([uv[:, 0] * 420, uv[:, 1] * 5, p[:, 0] * 9], 1)); t = vn(np.stack([uv[:, 0] * 150, uv[:, 1] * 3, p[:, 0] * 9 + 5], 1)); g = .5 * s + .5 * t; tip = ss(1.66, 1.28, p[:, 1]) if 'hair' not in pal else ss(.10, .42, uv[:, 1]) * (name[:2] in ('pl', 'ha', 'si', 'be', 'mu')); c = mix(*two('hair', (.003, .014, .028), (.022, .110, .165)), ss(.25, .8, g)); c = mix(c, C(*pal.get('hairtip', (.02, .34, .38))), tip * (.35 + .5 * g)); HB_ = H['skin'].V[:, 1].max() - .055; band = np.exp(-((p[:, 1] - HB_ - .015 * t) / .020) ** 2) * (p[:, 1] > HB_ - .14); c = c + C(*pal.get('hairshine', (.05, .13, .16))) * (band * ss(.3, .8, g))[:, None]; ro = .40 + .18 * (1 - g); me = z; h += .0021 * g
        if 'hot' in pal and name != 'brow': me = .14 * one
        if name == 'brow': c = C(*pal.get('brow', (.010, .016, .022))) * np.ones((k, 1), np.float32)
    elif mat == 'web':
        v = uv[:, 1]; q = np.clip(v / max(v.max(), 1e-6), 0, 1); s = vn(np.stack([uv[:, 0] * 260, v * 12, z], 1)); c = mix(C(.006, .080, .110), C(.040, .46, .47), ss(.05, .9, q) * (.65 + .5 * s)); ro = .38 * one; me = z; em = .30 * ss(.45, 1, q) * (.5 + .6 * s); h += .0014 * s
    elif mat == 'wave':
        v = uv[:, 1]; q = np.clip(v / v.max(), 0, 1); s = vn(np.stack([uv[:, 0] * 95 + 2.5 * q, v * 7, z], 1)); st = ss(.46, .60, s); c = mix(C(.006, .070, .110), C(.030, .400, .440), ss(.0, .75, q + .25 * (s - .5))); c = mix(c, C(.60, .95, .92), np.clip(ss(.62, .95, q + .30 * (st - .5)) + .30 * st * ss(.2, .6, q), 0, 1)); ro = .24 + .25 * st; me = z; em = .22 * ss(.5, 1, q); h += .0030 * s; c = mix(c, C(.75, 1., .97), wear * .4)
    elif mat == 'eye':
        e = H['eye']; d = p - e.astype(np.float32); r = np.hypot(d[:, 0] + .0006, d[:, 1] - .0004); i0, i1 = two('iris', (.05, .55, .52), (.45, 1., .92)); c = mix(C(.62, .66, .66), i0, ss(.0092, .0084, r)); c = mix(c, i1, ss(.0074, .0050, r)); c = mix(c, C(.004, .02, .025), ss(.0032, .0026, r)); c = mix(c, C(.01, .05, .06), ss(.0010, .0004, np.abs(r - .0088))); c = c * (1 - .55 * ss(.002, .009, d[:, 1]))[:, None]; hi = ss(.0021, .0014, np.hypot(d[:, 0] - .0032, d[:, 1] - .0036)); c = mix(c, C(1, 1, 1), hi); ro = .10 * one; me = z; em = np.clip(pal.get('eyeglow', .75) * ss(.0082, .0060, r) * ss(.0026, .0036, r) + .8 * hi, 0, 1)
    elif mat == 'skin':
        c = mix(*two('skin', (.66, .410, .300), (.80, .540, .410)), big) * (.94 + .12 * fine)[:, None]; ro = .50 + .10 * fine; me = z; h += .0005 * fbm(p * 240, 2)
        e = H['eye'].astype(np.float32); ax = np.abs(p[:, 0]); X, Y, Z = ax - e[0], p[:, 1] - e[1], p[:, 2]; f = (p[:, 2] > .035) & (p[:, 1] > e[1] - .175)
        if name == 'head':
            red = np.exp(-((X - .014) ** 2 + (Y + .036) ** 2) / .00050) * .35 + np.exp(-(ax ** 2 + (Y + .038) ** 2) / .00016) * .30 + (ax > .080) * .35; c = mix(c, C(.62, .20, .14), np.clip(red, 0, 1) * .55 * f + .35 * (ax > .088))
            soc = np.exp(-((X / .026) ** 2 + ((Y - .004) / .0165) ** 2)); c = mix(c, C(.16, .075, .075), soc * .50 * f)
            lid = np.exp(-((Y - .0085 + 9 * (X - .001) ** 2) / .0022) ** 2) * (np.abs(X - .001) < .022); c = mix(c, C(.012, .016, .020), lid * .95 * f)  # viền mi
            tail = np.exp(-((Y - .0045 - .45 * (X - .018)) / .0018) ** 2) * ss(.034, .026, X) * ss(.014, .019, X); c = mix(c, C(.012, .016, .020), tail * .9 * f)
            low = np.exp(-((Y + .0085 - 7 * X ** 2) / .0016) ** 2) * (np.abs(X) < .018); c = mix(c, C(.10, .05, .05), low * .6 * f)
            by = .0195 + .30 * (X + .022) - 3.2 * np.maximum(X - .012, 0) ** 1.35; br = ss(.0052, .0030, np.abs(Y - by) + .0016 * ss(.015, .036, X) * 1.4) * ss(-.027, -.022, X) * ss(.039, .034, X); c = mix(c, C(.010, .016, .022), br * .92 * f)
            my = MOUTH(H); lip = pal.get('lip'); lp = ss(1.15, .75, np.sqrt((p[:, 0] / .0235) ** 2 + ((p[:, 1] - my) / .0085) ** 2)); c = mix(c, C(*(lip or (.40, .125, .105))), lp * (.95 if lip else .75) * f); ro = mix(ro, .28 * one, lp * f * bool(lip)); sm = np.exp(-((p[:, 1] - my + 6 * p[:, 0] ** 2 * .5) / .0011) ** 2) * (ax < .0245); c = mix(c, C(.12, .030, .030), sm * .85 * f)
            jaw = ss(-.078, -.115, Y) * f; c = mix(c, C(.33, .20, .165), jaw * (.12 if lip else .45)); nl = ss(.02, .06, 1 - near) * f; c = mix(c, C(.30, .11, .08), nl * .35)
            for q0, q1 in (pal['marks'] or ()) if 'marks' in pal else (((.010, -.021), (.034, -.046)), ((.021, -.018), (.041, -.037))):  # hai vệt sơn ngọc dưới mắt
                a, b = C(*q0), C(*q1); d = b - a; q = np.stack([X, Y], 1) - a; t = np.clip((q @ d) / (d @ d), 0, 1); r = np.linalg.norm(q - t[:, None] * d, axis=1); s = ss(.0026 * (1.05 - .75 * t) + .0005, .0012 * (1.05 - .75 * t), r) * f; c = mix(c, C(.02, .48, .46), s * .92); em = np.maximum(em, .30 * s); ro = mix(ro, .3 * one, s)
            if lip: sh_ = np.exp(-((Y - .0045 - .55 * (X - .010)) / .0052) ** 2) * ss(-.010, .012, X) * ss(.046, .026, X); c = mix(c, C(.58, .035, .060), sh_ * .80 * f)  # đuôi mắt đánh son như mặt cáo
        elif name == 'abs':  # bụng sáu múi: rãnh giữa, ba rãnh ngang, hai rãnh chéo hông
            y0, s_ = H['h'], (H['sy'] - H['h']) / .53; u, v = np.abs(p[:, 0]), (p[:, 1] - y0) / s_; f = ss(.02, .06, p[:, 2]); w_ = .070; col_ = ss(.004, .016, u) * ss(w_ + .006, w_ - .012, u); row = np.ones(k, np.float32)
            for r in (.105, .165, .225): row = row * ss(.002, .012, np.abs(v - r - .10 * u))
            six = col_ * row * ss(.04, .07, v) * f; obl = ss(.010, .0, np.abs(u - w_ - .006)) * ss(.03, .10, v) * f; h += .0075 * six - .0030 * obl; c = c * (1 - .34 * (1 - six) * ss(w_ + .012, w_ - .004, u) * ss(.05, .09, v) * ss(.32, .28, v) * f - .20 * obl)[:, None]; c = mix(c, C(.46, .19, .11), (1 - six) * ss(w_ + .012, w_ - .004, u) * ss(.05, .09, v) * f * .25); c = mix(c, C(.34, .14, .09), .45 * grime)
        else: c = mix(c, C(.56, .20, .13), .20 * ss(.5, .75, big)); c = mix(c, C(.34, .14, .09), .45 * grime)
        c = mix(c, C(.30, .085, .055), .55 * grime)
    elif mat == 'steel':  # sắt rèn chàm: vệt búa, khắc chìm viền trong, cạnh mòn sáng xanh, ô hồi văn cam
        w = fbm(np.stack([p[:, 0] * 34, p[:, 1] * 11, p[:, 2] * 34], 1), 3); a, b = two('steel', (.010, .022, .062), (.045, .100, .240)); c = mix(a, b, ss(.25, .8, .55 * w + .45 * big)); ro = .30 + .22 * w; me = .55 * one; h += .0010 * w
        ln = level(p, 5.1, 5.0, 11, .0010) * ss(.46, .60, fbm(p * 4.6 + 3, 2)) * ss(.4, .8, near); c = mix(c, C(.16, .30, .55), ln * .55); h -= .0006 * ln
        c = mix(c, C(*pal.get('steelwear', (.34, .52, .85))), wear * .75); c = c * (1 - .60 * grime)[:, None]; ro = ro + .22 * grime - .06 * wear; g = glyphs(H, name, p, uv); a, b = two('lac', (.52, .085, .006), (.96, .27, .020)); c = mix(c, mix(a, b, .35 + .65 * fine), g); me = mix(me, z, g); ro = mix(ro, .30 * one, g); h += .0024 * g; em = .10 * g
    elif mat == 'lac':  # nẹp sơn cam
        a, b = two('lac', (.52, .085, .006), (.96, .27, .020)); c = mix(a, b, ss(.2, .8, fbm(p * 24, 2))); c = mix(c, C(.20, .020, .004), grime * .8); c = mix(c, C(1., .62, .22), wear * .7); ro = .26 + .18 * fine; me = .12 * one; em = .06 * wear
    elif mat == 'amber':
        a, b = two('amber', (.85, .20, .010), (1., .62, .12)); c = mix(a, b, ss(.3, .7, fbm(p * 60, 3))); ro = .10 * one; me = z; em = pal.get('amberglow', .62) * one
    elif mat in ('wood', 'wrap'):
        if mat == 'wood': c = mix(*two('wood', (.010, .008, .009), (.045, .032, .030)), fbm(np.stack([p[:, 0] * 90, p[:, 1] * 6, p[:, 2] * 90], 1), 3)); ro = .22 + .15 * fine; me = z; c = mix(c, C(.20, .13, .10), wear * .4)
        else: t = (uv[:, 1] / .011 + uv[:, 0] / .16) % 1; q = np.abs(t - .5) * 2; c = mix(*two('wrap', (.13, .030, .012), (.42, .105, .035)), .3 + .7 * ss(1, .2, q)); ro = .62 * one; me = z; h += .0028 * (1 - q ** 2)
    elif mat == 'spear':  # mũi giáo: sống tối, vát sáng, rãnh máu, mép cháy xanh
        u, v = uv[:, 0], uv[:, 1]; w = fbm(np.stack([p[:, 0] * 60, p[:, 1] * 16, p[:, 2] * 60], 1), 3); bev = ss(.60, .66, u); c = mix(*two('spear', (.028, .055, .115), (.14, .24, .42)), .35 + .6 * w); c = mix(c, C(.42, .62, .90), bev * (.45 + .4 * w)); me = .75 * one; ro = .26 + .16 * w; fl = ss(.035, .015, np.abs(u - .30 + .10 * v)) * ss(.10, .16, v) * ss(.78, .62, v); c = c * (1 - .7 * fl)[:, None]; h -= .0022 * fl
        q = level(np.stack([p[:, 0] * 2.2, p[:, 1] * 1.4, z], 1), 2.0, 5.5, 13, .0022) * (1 - bev) * ss(.05, .12, u); c = mix(c, C(.96, .34, .04), q * .8 * (H.get('hid') != 'x')); me = mix(me, z, q); em = np.clip(.75 * ss(.955, 1.0, u) + .10 * bev + .20 * q, 0, 1); c = mix(c, C(.55, .90, 1.0), ss(.90, 1., u)); h += .0010 * w * (1 - bev)
    elif mat == 'tuft':
        s = vn(np.stack([uv[:, 0] * 420, uv[:, 1] * 7, z], 1)); c = mix(*two('tuft', (.26, .012, .006), (.86, .110, .020)), s); ro = .62 * one; me = z; h += .0018 * s
    elif mat in ('stone', 'axe'):  # đá núi: mặt đẽo, thớ ngang, rêu bám chỗ ngửa, mạch vàng và mạch nhựa rừng trong khe nứt
        d, e, i, sl = cells(p, .055); d2_, e2, i2, sl2 = cells(p, .022, 3); st = fbm(np.stack([p[:, 0] * 5, p[:, 1] * 24 + 3 * big, p[:, 2] * 5], 1), 3); c = mix(C(.105, .110, .106), C(.420, .410, .360), ss(.25, .8, .55 * st + .45 * i)); c = c * (.88 + .24 * i2)[:, None]; ro = .78 + .14 * fine; me = z; h += .0110 * sl * .55 + .0032 * sl2 * .5 + .0006 * fine
        crack = ss(.075, .020, e); c = mix(c, C(.018, .020, .018), crack * .8); h -= .0040 * crack; c = mix(c, C(.56, .56, .50), wear * .75)
        vein = ss(.050, .016, e) * ss(.52, .60, fbm(p * 5 + 11, 2)); c = mix(c, C(.86, .55, .16), vein); me = mix(me, one, vein); ro = mix(ro, .34 * one, vein); h += .0030 * vein
        if mat == 'stone':
            sap = ss(.045, .014, e) * ss(.39, .32, fbm(p * 5 + 11, 2)); c = mix(c, C(.26, .70, .10), sap); em = .42 * sap
            up = ss(.30, .85, n[:, 1] + .9 * (fbm(p * 26, 3) - .5)); mo = np.clip(up + .55 * ss(.6, .3, near) * ss(.45, .6, big), 0, 1) * (1 - vein) * (1 - sap); f2 = fbm(p * 130, 2); c = mix(c, mix(C(.020, .060, .010), C(.120, .240, .030), f2), mo * .95); ro = mix(ro, .95 * one, mo); h += .0028 * mo * (.5 + f2)
        else:
            c = c * 1.8; u, v = uv[:, 0], uv[:, 1]; edg = ss(.70, .78, u) * (name == 'axe') + ss(.82, .88, u) * (name != 'axe'); c = mix(c, mix(C(.20, .22, .20), C(.52, .56, .48), st), edg); ro = mix(ro, .30 * one, edg); h *= (1 - .8 * edg); X, Y = p[:, 0] - H['O'][0] - .03, p[:, 1] - H['O'][1] + 1.095; r = np.hypot(X, Y); a = np.arctan2(X, Y)
            ring = sum(ss(.0050, .0022, np.abs(r - x)) for x in (.115, .128, .190, .203)); tri = np.abs(((a / (2 * np.pi) * 26) % 1) - .5) * 2; band = ss(-.006, .006, (.138 + .040 * tri) - r) * ss(.132, .136, r); g = np.clip(ring + band, 0, 1) * (1 - edg) * (u < 2); c = mix(c, C(.90, .58, .18), g); me = mix(me, one, g); ro = mix(ro, .32 * one, g); h += .0024 * g; em = np.clip(.9 * ss(.955, 1., u) + .25 * ss(.72, 1., u), 0, 1) * (name == 'axe'); c = mix(c, C(.55, 1., .25), ss(.88, 1., u) * (name == 'axe')); c = c * (1 - .45 * grime)[:, None]
    elif mat == 'mieng': c = C(.10, .035, .04) * np.ones((k, 1), np.float32); ro = .5 * one; me = z
    elif mat == 'night': c = C(.02, .012, .06) * np.ones((k, 1), np.float32); ro = z; me = z  # nhám bằng 0: shader đọc là ô cửa nhìn ra trời sao
    elif mat == 'ember':  # mép cháy
        w = fbm(p * 30, 3); c = mix(C(.95, .16, .012), C(1., .52, .10), ss(.35, .7, w)); ro = .5 * one; me = z; em = (.55 + .45 * ss(.3, .7, w)) if name in ('fire', 'buckleG', 'kneeG', 'pommelG', 'pommelH', 'eyeG1', 'eyeG-1', 'plAG', 'plBG', 'plCG') else .16 + .30 * ss(.45, .75, w)
    elif mat in ('obsid', 'eclblade'):  # đá đêm bóng: khắc vòng đồng tâm và chấm tròn như mặt trống đồng, khe giáp hắt lửa
        w = fbm(p * 11, 3); c = mix(C(.008, .006, .014), C(.034, .026, .060), ss(.3, .75, w)); ro = .20 + .20 * fine; me = .30 * one; h += .0005 * fine
        o = H['core'].astype(np.float32) if name in ('cuirass', 'pec', 'rib0', 'rib1', 'rib2') else p.mean(0) * 1.; d = np.stack([np.abs(p[:, 0]) if name in ('cuirass', 'pec') else p[:, 0], p[:, 1], p[:, 2]], 1) - o; r = np.sqrt((d * d).sum(1)) + .004 * (fbm(p * 6, 2) - .5); T = .0235; j = np.floor(r / T); f = r / T - j; on = T3[(j.astype(int) * 3 + 1) & 31, 7, 3]; a = np.arctan2(d[:, 0], d[:, 1] + .3 * d[:, 2]); ln = ss(.075, .035, np.abs(f - .5)); ln2 = (ss(.060, .030, np.abs(f - .28)) + ss(.060, .030, np.abs(f - .72))) * (on > .55); nd = np.maximum(3, np.round(2 * np.pi * r / .0125)); dot = ss(.0036, .0022, np.hypot((((a / (2 * np.pi) * nd) % 1) - .5) * 2 * np.pi * r / nd, (f - .5) * T)) * (on < .30)
        g = np.clip(ln * (on >= .30) * (on < .62) + ln2 + dot, 0, 1) * ss(.25, .6, near) * (.30 + .70 * ss(.42, .60, fbm(p * 7 + 3, 2)))
        if mat == 'eclblade':
            u, v = uv[:, 0], uv[:, 1]; bev = ss(.56, .62, u); q = np.abs(((v * 13 + u * 1.6) % 1) - .5) * 2; ray = ss(.10, .03, np.abs(q - (.9 - 1.5 * u))) * ss(.08, .14, u) * ss(.50, .44, u) * ss(.06, .10, v) * ss(.80, .74, v); g = np.clip(ray + ss(.018, .009, np.abs(u - .53)) * .9, 0, 1); c = mix(c, C(.10, .080, .150), bev * (.5 + .5 * w)); ro = mix(ro, .24 * one, bev); lit_ = ss(.94, 1., u); c = mix(c, C(1., .48, .10), lit_); em = .95 * lit_ + .5 * ss(.10, .0, u); c = mix(c, C(1., .34, .05), ss(.09, .0, u) * .9)
        c = mix(c, C(.52, .25, .075), g * .8); me = mix(me, one, g); ro = mix(ro, .38 * one, g); h -= .0010 * g; em = np.maximum(em, .05 * g)
        c = mix(c, C(.30, .20, .52), wear * .65); hot = grime * ss(.50, .62, fbm(p * 17, 2)); c = mix(c, C(.95, .24, .02), hot * .55); em = np.maximum(em, .40 * hot)
    elif mat in ('paper', 'scroll', 'sleeve', 'inkcloth', 'inktrim', 'inkwrap', 'inkwood', 'inkstone', 'seal', 'scrollR', 'hat', 'hatin', 'bristle'):  # giấy dó, mực tàu, son
        PAP, PA2, INK, IN2, SON, SO2 = C(.80, .765, .68), C(.66, .625, .55), C(.012, .013, .018), C(.060, .064, .080), C(.62, .040, .022), C(.36, .016, .012); u, v = uv[:, 0], uv[:, 1]; me = z; ro = .82 * one
        fib = vn(np.stack([p[:, 0] * 210, p[:, 1] * 34, p[:, 2] * 210], 1)); w = vn(np.stack([p[:, 0] * 40, p[:, 1] * 7, p[:, 2] * 40], 1)); wash = fbm(p * 6 + 2, 4)
        if mat in ('paper', 'scroll', 'sleeve', 'scrollR'):
            c = mix(PA2, PAP, ss(.2, .75, .5 * wash + .35 * w + .15 * fib)); h += .0036 * w + .0004 * fib; ink = .30 * ss(.55, .80, fbm(p * 4.3 + 9, 3)); red = z
            if mat in ('scroll', 'sleeve'):  # núi trong sương, đậm ở sống núi rồi tan dần xuống
                if mat == 'scroll': s_, yy = np.arctan2(p[:, 0], p[:, 2] + .01) * .36, p[:, 1]; LY = ((.56, .150, 5.2, .11, .46, 1.), (.41, .130, 7.0, .12, .74, 5.), (.265, .090, 9.5, .16, 1.1, 9.))
                else: s_, yy = u, (v.max() - v) * .8 + .02; LY = ((.170, .070, 9., .06, .40, 2.), (.095, .060, 13., .07, .85, 7.))
                n1 = lambda q, sd: fbm(np.stack([q, one * sd, one * sd * 1.7], 1), 4)
                for y0, am, fr, fall, st_, sd in LY:
                    r = np.abs(n1(s_ * fr, sd) * 2 - 1); rg = y0 + am * (1 - 1.9 * r) + .016 * (fbm(np.stack([s_ * 60, one * sd, z], 1), 2) - .5); d = rg - yy; body = ss(-.0015, .0015, d); lay = body * (np.exp(-np.maximum(d, 0) / fall) * (.72 + .5 * fbm(np.stack([s_ * 46, yy * 13, one * sd], 1), 3)) + .55 * ss(.006, .001, np.abs(d))); ink = ink * (1 - body * .85) + st_ * lay
                if mat == 'scroll':  # mặt trời son sau lưng, vài cánh nhạn, triện son
                    r = np.hypot(s_ - .36 * np.pi * np.sign(s_ + 1e-6) + .0, yy - .655) if False else np.hypot((np.abs(s_) - .36 * np.pi) * .72, yy - .640); red = ss(.066, .063, r + .003 * (fib - .5)) * (.75 + .35 * w); red = red * (1 - np.clip(ink * 1.1 - .2, 0, 1))
                    for bx, by, bs in ((.80, .72, .020), (.87, .745, .015), (.745, .755, .013)): X, Yq = (s_ - bx) / bs, (yy - by) / bs; ink = np.maximum(ink, .9 * ss(.16, .06, np.abs(Yq - .55 * np.abs(X) ** .6 + .25)) * (np.abs(X) < 1))
                    ink = np.maximum(ink, .55 * ss(.80, .30, yy) * ss(.62, .80, vn(np.stack([s_ * 150, yy * 8, z], 1))) * ss(.16, .12, yy))
            c = mix(c, C(.60, .055, .030), np.clip(red, 0, 1)); c = mix(c, C(.018, .020, .028), np.clip(ink, 0, .97)); ro = .84 - .20 * np.clip(ink, 0, 1); c = c * (1 - .42 * grime)[:, None]
        elif mat in ('inkcloth', 'inkwrap'):
            c = mix(INK, IN2, .15 + .75 * w); ro = .78 * one; h += .0040 * w
            if name == 'under': c = mix(c, C(.30, .29, .28), ss(.42, .12, p[:, 1]) * ss(.35, .7, wash) * .8)
            if name[:3] == 'lap' or name == 'collar': q = np.abs(((v / .030) % 1) - .5) * 2; g = ss(.30, .10, np.abs(q - np.abs(u / max(u.max(), 1e-6) - .5) * 2)) * .55; c = mix(c, C(.34, .32, .29), g * .55)
            if name == 'sash': ln = ss(.0016, .0008, np.abs(((v / .0185) % 1) - .5) * .0185); c = mix(c, C(.30, .29, .27), ln * .6)
            if mat == 'inkwrap': t = (v / .022 + u / .30) % 1; q = np.abs(t - .5) * 2; c = mix(INK, C(.17, .17, .18), ss(1, .3, q)); h += .0025 * (1 - q * q)
            c = mix(c, C(.22, .22, .23), wear * .35)
        elif mat == 'inktrim': c = mix(INK, IN2, fbm(p * 60, 2)); ro = .55 * one; h += .0012 * fib; c = mix(c, C(.30, .29, .28), wear * .3)
        elif mat == 'inkwood': c = mix(INK, C(.055, .050, .055), fbm(np.stack([p[:, 0] * 90, p[:, 1] * 9, p[:, 2] * 90], 1), 3)); ro = .20 + .14 * fine; c = mix(c, C(.42, .36, .30), wear * .6)
        elif mat == 'inkstone': c = mix(C(.30, .33, .31), C(.62, .66, .60), fbm(p * 30, 3)); ro = .25 * one; c = mix(c, C(.05, .06, .06), level(p, 3., 9., 12, .0016) * .6)
        elif mat == 'seal':  # lụa son, dải dài in triện chữ trắng
            f_ = vn(np.stack([u * 170, v * 9, z], 1)); c = mix(SO2, SON, .25 + .75 * vn(np.stack([p[:, 0] * 55, p[:, 1] * 8, p[:, 2] * 55], 1))); ro = .58 * one; h += .0026 * w + .0004 * f_; c = mix(c, C(.95, .34, .20), wear * .3)
            if name == 'sealS':
                cu = u.max() / 2; g = z.copy()
                for i in range(5): y0 = .215 + i * .066; a, b = (u - cu) / .024, (v - y0) / .027; q = (np.abs(a) < 1) & (np.abs(b) < 1); i_, j_ = np.floor((a + 1) * 3.5).astype(int) & 31, np.floor((b + 1) * 3.5).astype(int) & 31; bar = (j_ % 2 == 0) & (T3[np.minimum(i_, 6 - i_) & 31, j_, (i * 5 + 2) & 31] > .22); stk = (i_ % 3 == 0) & (T3[i_, (j_ // 2) & 31, (i * 7 + 3) & 31] > .42); g = np.maximum(g, (q & (bar | stk)) * 1.)
                g = np.maximum(g, ss(.0022, .0012, np.abs(np.abs(u - cu) - .032)) * (v > .10)); c = mix(c, PAP, g * .92)
            c = c * (1 - .35 * grime)[:, None]
        elif mat == 'hat':  # nón lá: lá xếp nan dọc, vòng nan tròn, vệt mực vẽ núi vòng quanh vành
            a = u / u.max() * 2 * np.pi; r = np.hypot(p[:, 0], p[:, 2] - .01); n_ = 44; f_ = np.abs(((a / (2 * np.pi) * n_) % 1) - .5) * 2; idv = T3[np.floor(a / (2 * np.pi) * n_).astype(int) & 31, 3, 5]; L_ = v / v.max(); st = vn(np.stack([a * 90, v * 6, z], 1)); c = mix(C(.60, .535, .40), C(.86, .81, .68), .25 * idv + .55 * st + .2 * wash); c = c * (1 - .38 * ss(.80, 1., f_))[:, None]; h += .0022 * ss(1., .6, f_) + .0006 * st
            q = np.abs(((L_ * 13) % 1) - .5) * .034; rg = ss(.0032, .0014, q); c = mix(c, C(.30, .235, .15), rg * .55); h -= .0012 * rg; ro = .62 - .1 * st; me = z
            b = fbm(np.stack([np.cos(a) * 1.7 + 4, np.sin(a) * 1.7 + 4, z], 1), 4); d = L_ - (.90 - .62 * ss(.38, .72, b)); m = ss(0, .012, d) * np.exp(-np.maximum(d, 0) / .11) * ss(.30, .40, b); m = m * ss(.18, .50, fbm(np.stack([a * 14, v * 60, z], 1), 2) + .25); c = mix(c, C(.020, .022, .030), np.clip(m, 0, 1) * .92); c = mix(c, C(.02, .022, .03), ss(.10, .055, L_) * .9); c = c * (1 - .25 * grime)[:, None]
        elif mat == 'hatin': a = np.arctan2(p[:, 0], p[:, 2]); f_ = np.abs(((a / (2 * np.pi) * 30) % 1) - .5) * 2; r = np.hypot(p[:, 0], p[:, 2]); c = mix(C(.10, .075, .050), C(.21, .165, .11), .6 * w + .3) * (1 - .4 * ss(.8, 1, f_))[:, None]; rg = ss(.10, .04, np.abs(((r / .030) % 1) - .5)); c = mix(c, C(.04, .03, .02), rg * .7); h += .0015 * rg; ro = .8 * one
        elif mat == 'bristle':  # lông bút: gốc xám tro, bụng và ngọn đẫm mực còn ướt
            q = p[:, 1] - H['O'][1]; t = ss(-1.36, -1.86, q); s = vn(np.stack([np.arctan2(p[:, 0] - H['O'][0], p[:, 2]) * 26, q * 7, z], 1)); s2 = vn(np.stack([np.arctan2(p[:, 0] - H['O'][0], p[:, 2]) * 70, q * 11, z + 4], 1)); g = .55 * s + .45 * s2; wet = ss(.18, .40, t + .30 * (g - .5)); c = mix(mix(C(.16, .15, .14), C(.52, .49, .44), g), mix(C(.006, .007, .011), C(.030, .033, .046), g), wet); ro = .62 - .42 * wet + .10 * g; h += .0048 * g
    elif mat == 'leaf':  # lụa xanh lá rừng dệt ô trám chỉ vàng, gấu dệt hình núi
        w = vn(np.stack([p[:, 0] * 40, p[:, 1] * 6, p[:, 2] * 40], 1)); T = .062; q = np.stack([(uv[:, 0] + uv[:, 1]) / T, (uv[:, 0] - uv[:, 1]) / T], 1); f = np.abs(q - np.floor(q) - .5); m = f.max(1); r = np.abs(q - np.floor(q) - .5).sum(1); ln = ss(.445, .470, m); dot = ss(.13, .09, r) + ss(.022, .010, np.abs(r - .23)); th = .5 + .5 * np.sin(uv[:, 1] * 2 * np.pi / .0028)
        c = mix(C(.006, .046, .024), C(.020, .165, .075), .25 + .65 * w); g = np.clip(ln + dot, 0, 1); c = mix(c, C(.80, .53, .18), g * .85); me = .75 * g; ro = .72 - .34 * g; h += .0040 * w + .0010 * g + .0002 * th
        if name[:2] == 'pl':
            v = uv[:, 1]; Lh = v.max(); b = v - (Lh - .15); mt = np.abs(((uv[:, 0] / .085) % 1) - .5) * .085 + .018 * vn(np.stack([uv[:, 0] * 60, z, z], 1)); s1 = b + .055 - mt * 1.25; ins = ss(0, .003, s1); c = mix(c, mix(C(.004, .034, .020), C(.012, .080, .044), w), ins); gl = ss(.0050, .0028, np.abs(s1)) + ss(.0036, .0020, np.abs(s1 - .017)) * ins + ss(.0036, .0020, np.abs(s1 - .036)) * ins; gl = np.clip(gl, 0, 1); me = mix(me, z, ins) + .8 * gl; ro = mix(ro, .72 * one, ins) - .3 * gl; c = mix(c, C(.88, .58, .20), gl)
        c = c * (1 - .5 * grime)[:, None]; c = mix(c, C(.10, .30, .16), wear * .3)
    elif mat == 'cane':  # tre đằng ngà: vàng óng, sọc xanh, đốt nâu, gốc cháy sém
        o = H['cane']; y = -(p[:, 1] - o[1]); a = np.arctan2(p[:, 0] - o[0], p[:, 2]); t = y / 3.35 * 13; f = np.abs((t % 1) - .5); st = vn(np.stack([uv[:, 0] * 90, np.floor(t) * 7.1, z], 1)); c = mix(C(.40, .225, .030), C(.90, .60, .12), .3 + .6 * fbm(np.stack([uv[:, 0] * 60, uv[:, 1] * 5, z], 1), 2)); c = mix(c, C(.085, .22, .035), ss(.58, .66, st) * .85); nd = ss(.43, .47, f); c = mix(c, C(.14, .070, .018), nd * .8); c = c * (1 - .35 * ss(.30, .44, f))[:, None]; ch = ss(.45, .10, y + .20 * fine); c = mix(c, C(.018, .010, .008), ch * .9); em = np.clip(ch * ss(.52, .68, fbm(p * 38, 3)) * 1.2, 0, 1); c = mix(c, C(1., .30, .02), em); ro = .34 + .2 * fine; me = z; h += .0030 * nd
    elif mat == 'frond':
        s = vn(np.stack([uv[:, 0] * 300, uv[:, 1] * 6, z], 1)); c = mix(C(.030, .115, .016), C(.20, .42, .055), .2 + .8 * s * (.5 + .5 * big)); c = mix(c, C(.52, .50, .10), ss(.62, .8, fbm(p * 9, 2)) * .6); ro = .50 * one; me = z; h += .0012 * s
    elif mat == 'bronze':  # đồng cổ xanh gỉ: dải hoa văn vòng tròn tiếp tuyến và răng cưa của trống đồng, cạnh mòn sáng vàng
        a, b = two('bronze', (.060, .070, .052), (.215, .200, .118)); w = fbm(p * 26, 3); c = mix(a, b, ss(.25, .8, .5 * w + .5 * big)); ro = .36 + .22 * w; me = .80 * one; h += .0010 * w
        T = .050; v = uv[:, 1] / T; j = np.floor(v); f = v - j; u = uv[:, 0] / T; o = j.astype(int) % 3; r = np.hypot((u * 1.5) % 1 - .5, (f - .5) * 1.5); saw = np.abs((u * 2.4) % 1 - .5) * 2; g = np.where(o == 0, ss(.10, .05, np.abs(r - .34)) + ss(.13, .07, r), np.where(o == 1, ss(.05, -.05, f - .18 - .64 * saw), 0)); ln = ss(.09, .04, np.minimum(f, 1 - f)); g = np.clip((g * ss(.12, .20, f) * ss(.12, .20, 1 - f) + ln) * ss(.35, .65, near), 0, 1); c = mix(c, C(.62, .43, .17), g * .72); ro = mix(ro, .32 * one, g); h += .0016 * g
        pat_ = np.clip(ss(.52, .70, fbm(p * 9 + 4, 3)) * .8 + grime * .7, 0, 1) * (1 - .6 * g); c = mix(c, mix(C(.030, .150, .130), C(.120, .400, .330), fine), pat_ * .70); me = me * (1 - .75 * pat_); ro = ro + .32 * pat_; c = mix(c, C(.95, .72, .34), wear * .80); ro = ro - .10 * wear
    elif mat == 'spark':  # ngọc sét
        c = mix(*two('spark', (.10, .36, 1.), (.75, .93, 1.)), ss(.3, .7, fbm(p * 60, 3))); ro = one * .10; me = z; em = one * .95
    elif mat == 'bone': c = mix(C(.42, .34, .22), C(.92, .88, .74), ss(.1, .8, near)) * (.85 + .25 * fine)[:, None]; ro = .34 * one; me = z
    elif mat == 'storm':  # vải mây giông: mây cuộn thêu chỉ bạc trên nền chàm, gấu là hàng tia chớp vàng
        w = vn(np.stack([p[:, 0] * 40, p[:, 1] * 6, p[:, 2] * 40], 1)); c = mix(*two('storm', (.012, .016, .050), (.050, .066, .150)), .2 + .7 * w); me = z; ro = .74 * one; h += .0042 * w
        q = np.stack([uv[:, 0], uv[:, 1], z], 1); f = fbm(q * 13 + 1.6 * vn(q * 9)[:, None], 2); ln = ss(.09, .03, np.abs((f * 7) % 1 - .5)) * ss(.42, .55, f); c = mix(c, C(.24, .32, .56), ln * .65); v = uv[:, 1]; b = v - (v.max() - .135); zz = np.abs((uv[:, 0] / .046) % 1 - .5) * .058; g = np.clip(ss(.0050, .0028, np.abs(b - .030 - zz)) + ss(.0050, .0028, np.abs(b - .052 - zz)) + ss(.0040, .0022, np.abs(b)), 0, 1); c = mix(c, C(.020, .024, .066), ss(0, .003, b) * .7); c = mix(c, C(.88, .60, .22), g); me = .8 * g; ro = mix(ro, .36 * one, g); c = c * (1 - .5 * grime)[:, None]; c = mix(c, C(.30, .38, .62), wear * .25)
    elif mat == 'thunder':  # lưỡi tầm sét: đồng tôi xanh thép, mạch sét chạy trong lưỡi, mép cháy trắng
        u, v = uv[:, 0], uv[:, 1]; w = fbm(np.stack([p[:, 0] * 46, p[:, 1] * 30, p[:, 2] * 46], 1), 3); bev = ss(.68, .74, u); c = mix(C(.026, .044, .095), C(.120, .180, .320), .3 + .7 * w); c = mix(c, C(.46, .62, .92), bev * (.5 + .5 * w)); me = .72 * one; ro = .24 + .18 * w; q = np.stack([p[:, 0], p[:, 1], z], 1); d = np.abs(fbm(q * 15 + 3, 3) - .5); vn_ = ss(.022, .006, d) * (1 - .6 * bev); edg = ss(.90, 1., u); em = np.clip(.95 * vn_ + 1. * edg, 0, 1); c = mix(c, C(.42, .72, 1.), np.clip(vn_ + edg, 0, 1)); h += .0012 * w * (1 - bev) - .0016 * vn_; ln = ss(.016, .008, np.abs(u - .66)); c = mix(c, C(.88, .60, .22), ln); me = mix(me, one, ln)
    elif mat in ('mai', 'son', 'sonmai', 'sashk', 'feather', 'amber', 'cord'): c, ro, me, em, h = nothan(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em)
    elif mat in ('tia', 'hoaly', 'yem', 'nga', 'nhung', 'matna', 'taicao', 'nep', 'daitay', 'dongvuot', 'vuot', 'ngoc', 'linh', 'long', 'hai'): c, ro, me, em, h = holy(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em)
    else: raise KeyError(mat)
    if 'bolt' in pal and mat == 'skin' and name in ('abs', 'arm'):  # vân sét chạy dưới da: đường gãy khúc từ vai xuống ngực và dọc cánh tay
        if name == 'abs': y_, q = p[:, 1], np.abs(p[:, 0]); k0 = [(.120, .050, 21., .3), (.045, .030, 27., 1.9)]; ok = ss(H['h'] + .06, H['h'] + .16, y_) * ss(H['sy'] + .10, H['sy'] + .02, y_)
        else: y_, q = p[:, 1] + .55 * np.abs(p[:, 0]), p[:, 2]; k0 = [(.052, .022, 19., .7), (-.050, .022, 23., 2.6)]; ok = ss(.30, .36, np.abs(p[:, 0]))
        for x0, am, fr, ph in k0:
            tr = lambda s_: np.abs(((s_ + ph) % 2) - 1) * 2 - 1; d = np.abs(q - x0 - am * (.7 * tr(y_ * fr) + .3 * tr(y_ * fr * 2.7))); s = ss(.0042, .0012, d) * ok; g = np.exp(-(d / .012) ** 2) * ok * .25; c = mix(c, C(*((.62, .86, 1.) if pal['bolt'] == 1 else pal['bolt'])), np.clip(s + g, 0, 1)); em = np.maximum(em, .85 * s + .30 * g)
    return c, np.clip(ro, .06, 1), np.clip(me, 0, 1), np.clip(em, 0, 1), h

def rong(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
    """Chất liệu của bộ Long Vương: vảy rồng viền vàng, vàng khắc vảy, san hô sáng ngọn, ngọc trai, bờm nước, lưỡi nước, gấm thêu"""
    me = z
    if mat in ('longvay', 'longvayn'):  # vảy chồng như ngói: lòng vảy lam thẫm ngả tím, gờ giữa xanh ngọc, mép thếp vàng; khe giữa các vảy hắt sáng nước
        w = {'than': .084, 'dauvay': .058}.get(name, .046 if mat == 'longvay' else .030); a, e, i = scales(uv, w); q = np.clip(a / (w * .15), 0, 1); c = mix(C(.004, .022, .090), C(.012, .150, .360), .20 + .80 * i * (.45 + .55 * big)); c = mix(c, C(.022, .33, .44), ss(.60, 1., q) * (.22 + .45 * i)); c = mix(c, C(.20, .10, .42), ss(.62, .95, i) * .35); c = mix(c, C(1., .62, .20), np.clip(e * 1.25, 0, 1) * .96); gap = ss(.16, .02, q) * (1 - e); em = .17 * gap * ss(.35, .75, near) + .03 * ss(.8, 1., q); c = mix(c, C(.03, .42, .55), gap * .40)
        h += a * 1.15; ro = .24 + .14 * fine - .06 * e; me = .38 + .58 * e; c = mix(c, C(.60, .95, 1.), wear * .35); c = c * (1 - .42 * grime)[:, None]
    elif mat == 'longvang':  # thân rồng vàng: vảy nhỏ khắc chìm, sống lưng sáng
        a, e, i = scales(uv, .020 if name[:3] not in ('con', 'cha') else .026); c = mix(C(.50, .20, .035), C(1., .66, .20), .25 + .5 * i + .35 * ss(0, .003, a)); c = mix(c, C(1., .88, .52), e * .6 + wear * .6); c = mix(c, C(.16, .045, .020), np.clip(grime * .8 + ss(.0012, 0, a) * .6, 0, 1)); ro = .26 + .16 * fine; me = .96 * one; h += a * .75; em = .05 * e
    elif mat == 'sanho':  # san hô: gốc đỏ thẫm, thân son, ngọn hồng vàng sáng rực, lấm tấm mắt san hô
        t = np.clip(uv[:, 1] / max(float(uv[:, 1].max()), 1e-6), 0, 1); tip = ss(.25, 1., t); d1, gap, i, _ = cells(p, .0075 if name == 'horn' else .0050, 4); pit = ss(.34, .16, d1) * (i > .35); c = mix(C(.46, .018, .020), C(.98, .135, .070), .25 + .5 * big + .35 * tip); c = mix(c, C(1., .62, .36), tip ** 2 * .85); c = mix(c, C(1., .80, .62), pit * .55); ro = .30 + .18 * fine; h += .0016 * ss(.1, .5, gap) + .0010 * pit; em = .10 + .30 * tip ** 1.4 + .08 * pit; c = c * (1 - .45 * grime)[:, None]
    elif mat == 'longngoc':  # long châu: ngọc trai, xà cừ xoay màu, tự sáng
        f = fbm(p * 26, 3); c = mix(C(.42, .86, .95), C(1., .96, .88), ss(.3, .7, f)); c = mix(c, C(.95, .70, .95), ss(.62, .8, f) * .5); ro = .08 * one; em = .34 * one
    elif mat in ('bom', 'mang'):  # bờm và màng vây bằng nước: gốc lam sâu, ngọn trắng xanh phát sáng, thớ chảy dọc
        q = np.clip(uv[:, 1] / max(float(uv[:, 1].max()), 1e-6), 0, 1); s = vn(np.stack([uv[:, 0] * (240 if mat == 'mang' else 150), uv[:, 1] * 11, z], 1)); k = np.clip(q + .30 * (s - .5), 0, 1); c = mix(C(.004, .060, .190), C(.020, .46, .62), ss(.05, .55, k)); c = mix(c, C(.62, .98, 1.), ss(.55, 1., k)); ro = .22 + .12 * s; em = .06 + .30 * ss(.35, 1., k) * (.55 + .6 * s); h += .0022 * s
    elif mat == 'toc':  # tóc ngọc trai dài, ngọn ngả xanh nước và sáng dần
        s = vn(np.stack([uv[:, 0] * 420, uv[:, 1] * 5, p[:, 0] * 9], 1)); t = vn(np.stack([uv[:, 0] * 150, uv[:, 1] * 3, p[:, 0] * 9 + 5], 1)); g = .5 * s + .5 * t; tip = ss(1.66, 1.20, p[:, 1]); c = mix(C(.12, .22, .32), C(.56, .74, .82), ss(.22, .75, g)); c = mix(c, C(.05, .55, .74), tip * (.45 + .5 * g)); ro = .34 + .18 * (1 - g); h += .0021 * g; em = .42 * tip * ss(.35, .9, g)
    elif mat == 'luoi':  # lưỡi đao là một tia nước ép mỏng: sống lam đen, thớ nước chảy về mũi, mép trắng sáng
        u, v = uv[:, 0], uv[:, 1]; s = vn(np.stack([u * 22 + 4 * vn(np.stack([v * 6, u * 2, z], 1)), v * 6, z], 1)); s2 = vn(np.stack([u * 60 + 7 * s, v * 16, z + 4], 1)); k = np.clip(u + .42 * (s - .5), 0, 1); c = mix(C(.004, .045, .160), C(.010, .34, .52), ss(.05, .55, k)); c = mix(c, C(.55, .97, 1.), ss(.58, .95, k)); ln = ss(.035, .010, np.abs(((k * 3.2) % 1) - .5)) * ss(.03, .12, v); c = mix(c, C(1., .76, .34), ln * .85 * ss(.75, .5, u)); ro = .12 + .14 * s; me = .15 * one + .7 * ln * ss(.75, .5, u); em = np.clip(.05 + .26 * ss(.45, .95, k) + .12 * s2 * ss(.2, .6, k) + .45 * ss(.95, 1., u), 0, 1); h += .0022 * s + .0008 * s2
    elif mat == 'gam':  # gấm lam đen thêu sóng vàng, gấu thủy ba năm màu
        w = vn(np.stack([p[:, 0] * 42, p[:, 1] * 6, p[:, 2] * 42], 1)); c = mix(C(.004, .018, .070), C(.014, .075, .210), .2 + .7 * w); T = .060; j = np.floor(uv[:, 1] / (T * .5)); u = uv[:, 0] / T + .5 * (j % 2); du = (u - np.floor(u) - .5) * T; dv = uv[:, 1] - (j + 1) * T * .5; r = np.hypot(du, dv); arcs = ss(.0024, .0010, np.abs((r / .0088) % 1 - .5) * .0088) * (r < T * .52); c = mix(c, C(.95, .62, .22), arcs * .62); me = .8 * arcs; ro = .60 - .22 * arcs; h += .0040 * w + .0006 * arcs; em = .05 * arcs; c = c * (1 - .4 * grime)[:, None]
    elif mat == 'lua':  # lụa san hô
        w = vn(np.stack([uv[:, 0] * 34 + 1.4 * vn(np.stack([uv[:, 1] * 12, z, z], 1)), uv[:, 1] * 7, z + 3], 1)); c = mix(C(.42, .020, .020), C(.96, .130, .075), .2 + .7 * w); ro = .46 * one; h += .0038 * w; c = mix(c, C(1., .55, .32), wear * .4); c = c * (1 - .35 * grime)[:, None]
    elif mat == 'bung':  # bụng rồng: đốt vàng xếp ngang, khe hắt sáng
        t = uv[:, 1] / .052; q = t - np.floor(t); c = mix(C(.62, .28, .050), C(1., .78, .34), ss(.05, .75, q)); jn = ss(.14, .02, q); c = mix(c, C(.05, .50, .62), jn * .8); ro = .30 + .12 * fine; me = .9 * (1 - jn); em = .30 * jn + .05; h += .010 * q
    elif mat == 'nanh': c = mix(C(.70, .64, .50), C(.98, .96, .88), fine); ro = .25 * one; em = .06 * one; c = c * (1 - .3 * grime)[:, None]
    else: c = C(.10, .035, .04) * np.ones((len(p), 1), np.float32); ro = .5 * one
    return c, ro, me, em, h

def nothan(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
    """Chất liệu của Cao Lỗ: mai rùa, lụa son, sơn mài son, đai đen, lông chim, hổ phách, dây nỏ"""
    if mat == 'mai':  # mai rùa: ô lục giác, mỗi ô vân tuổi đồng tâm, rãnh giữa các ô thếp vàng
        T = .066 if name[:4] in ('back',) else .040 if name[:3] in ('pau', 'cui', 'tz') or name == 'cap' else .034; q = uv / T; s3 = np.sqrt(3.); r_ = C(1., s3); a = np.mod(q, r_) - r_ / 2; b = np.mod(q - r_ / 2, r_) - r_ / 2; g = np.where((a * a).sum(1)[:, None] < (b * b).sum(1)[:, None], a, b); idq = np.round((q - g) * 2).astype(int); d = np.maximum(np.abs(g[:, 0]), np.abs(g[:, 0]) * .5 + np.abs(g[:, 1]) * s3 / 2); iv = T3[idq[:, 0] & 31, idq[:, 1] & 31, 9]
        ring_ = np.abs(((d * 13 + .5 * vn(np.stack([q[:, 0] * 2, q[:, 1] * 2, z], 1))) % 1) - .5) * 2; am = ss(.60, .05, d + .30 * (fbm(p * 34, 3) - .5) + .10 * (iv - .5)); c = mix(C(.030, .012, .008), C(.135, .050, .016), .3 + .7 * iv); c = mix(c, C(.80, .33, .045), am * .80); c = c * (1 - .28 * ss(.55, .95, ring_) * (1 - .5 * am))[:, None]
        jn = ss(.455, .490, d); c = mix(c, C(.80, .52, .19), jn * .9); me = .95 * jn; ro = .20 + .14 * fine + .12 * jn; h += T * (.115 * (1 - ss(.10, .47, d)) + .010 * (1 - ring_)) - .0014 * jn * 0; c = mix(c, C(1., .66, .26), wear * .35); c = c * (1 - .45 * grime)[:, None]
    elif mat == 'son':  # lụa son dệt chìm sóng nước, gấu thêu vòng ốc Cổ Loa
        w = vn(np.stack([p[:, 0] * 38, p[:, 1] * 6, p[:, 2] * 38], 1)); c = mix(C(.165, .014, .006), C(.560, .080, .022), .2 + .75 * w); T = .046; j = np.floor(uv[:, 1] / (T * .5)); u = uv[:, 0] / T + .5 * (j % 2); du = (u - np.floor(u) - .5) * T; dv = uv[:, 1] - (j + 1) * T * .5; r = np.hypot(du, dv); arcs = ss(.0024, .0010, np.abs((r / .0075) % 1 - .5) * .0075) * (r < T * .52); c = mix(c, C(.80, .24, .060), arcs * .38); me = .10 * arcs; ro = .66 - .10 * arcs; h += .0042 * w + .0004 * arcs
        if name[:2] == 'pl':
            v = uv[:, 1]; Lh = v.max(); S_ = .064; y0 = Lh - .078; k_ = np.round(uv[:, 0] / S_); dx = uv[:, 0] - k_ * S_; dy = v - y0; r = np.hypot(dx, dy); a = np.arctan2(dy, dx) / (2 * np.pi); sp = ss(.0034, .0018, np.abs((r / .0098 - a) % 1 - .5) * .0098) * (r < .027) + ss(.0032, .0018, np.abs(r - .0285)); inn = (dy > -.036) & (dy < .036); c = mix(c, C(.030, .012, .010), inn * .92); gl = np.clip(sp * inn + ss(.0040, .0022, np.abs(np.abs(dy) - .0375)), 0, 1); c = mix(c, C(.92, .60, .22), gl); me = np.maximum(me * (1 - inn), .85 * gl); ro = mix(ro, .36 * one, gl)
        c = c * (1 - .5 * grime)[:, None]; c = mix(c, C(.95, .34, .12), wear * .28)
    elif mat == 'sonmai':  # sơn mài son mài bóng, khảm vỏ trứng và vân thếp vàng
        c = mix(C(.200, .010, .005), C(.620, .060, .018), ss(.22, .80, big)); d1, gap, iv, _ = cells(p, .0085, 2); egg = ss(.60, .66, fbm(p * 8 + 5, 2)) * ss(.05, .11, gap); c = mix(c, mix(C(.62, .50, .32), C(.93, .85, .66), iv), egg); f = fbm(p * 8 + 1.7, 2) + .10 * p[:, 1]; it = np.abs(((f * 11) % 1) - .5); g = np.linalg.norm(np.stack([fbm((p + d) * 8 + 1.7, 2) - fbm((p - d) * 8 + 1.7, 2) for d in (C(.002, 0, 0), C(0, .002, 0), C(0, 0, .002))], 1), axis=1) / .004 * 11 + 1e-3
        ln = ss(1.5, .7, (.5 - it) / g / .0011) * ss(.40, .55, fbm(p * 6 + 9, 2)) * (1 - egg); c = mix(c, C(.95, .62, .22), ln * .9); me = .9 * ln; ro = .16 + .10 * fine + .10 * egg; h += .0005 * ln; c = mix(c, C(.045, .010, .008), wear * .6); c = c * (1 - .5 * grime)[:, None]
    elif mat == 'sashk':  # đai lụa đen ánh xanh rêu
        w = vn(np.stack([uv[:, 0] * 34, uv[:, 1] * 7, z + 3], 1)); c = mix(C(.010, .022, .020), C(.040, .090, .075), .2 + .7 * w); ro = .55 * one; me = z; h += .0040 * w; c = mix(c, C(.20, .40, .32), wear * .3)
    elif mat == 'feather':  # lông chim: trắng ngà, tơ chéo hai bên sống lông, đầu lông son rồi đen
        u, v = uv[:, 0], uv[:, 1]; L_ = v / max(float(v.max()), 1e-6); uc = u - .5 * (u.min() + u.max()); s_ = vn(np.stack([np.abs(uc) * 90 + v * 170, z, z + 2], 1)); c = mix(C(.78, .70, .56), C(1., .97, .88), .2 + .8 * s_); t1 = ss(.60, .70, L_ + .10 * (s_ - .5)); c = mix(c, mix(C(.36, .030, .010), C(.86, .15, .035), s_), t1); t2 = ss(.86, .92, L_ + .08 * (s_ - .5)); c = mix(c, C(.030, .020, .022), t2); bn = ss(.030, .012, np.abs(L_ - .50)); c = mix(c, C(.05, .035, .03), bn * .85); ro = .58 * one; me = z; h += .0009 * s_
    elif mat == 'amber': c = mix(C(.95, .34, .030), C(1., .82, .36), ss(.3, .7, fbm(p * 55, 3))); ro = .10 * one; me = z; em = .85 * one
    else: s_ = .5 + .5 * np.sin(uv[:, 1] * 900 + uv[:, 0] * 260); c = mix(C(.30, .22, .13), C(.80, .66, .42), s_); ro = .6 * one; me = z; h += .0008 * s_
    return c, ro, me, em, h

def holy(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
    """Chất liệu của Hồ Ly Tinh: lụa tía, hoa lý, yếm đào, nhung, mặt nạ sơn trắng, đồng vuốt, lông cáo ngọn mực"""
    fold = lambda a=38, b=6: vn(np.stack([p[:, 0] * a, p[:, 1] * b, p[:, 2] * a], 1)); me = z; ro = .6 * one
    if mat == 'tia':  # lụa tía dệt chìm hoa sen Hồ Tây, gấu áo sóng nước chuyển xanh sương
        w = fold(); c = mix(C(.070, .016, .062), C(.300, .085, .235), .15 + .8 * w); T = .070; q = uv / T; j = np.floor(q[:, 1]); q0 = np.stack([q[:, 0] + .5 * (j % 2), q[:, 1]], 1); f = q0 - np.floor(q0) - .5; r = np.hypot(f[:, 0], f[:, 1]); a = np.arctan2(f[:, 0], f[:, 1]); pt = .20 + .13 * np.abs(np.cos(a * 4)); m = ss(.030, .012, np.abs(r - pt)) + ss(.026, .010, np.abs(r - .10)) + ss(.05, .03, r); m = np.clip(m, 0, 1); c = mix(c, C(.52, .22, .42), m * .42); ro = .50 - .12 * m; me = .10 * m; h += .0040 * w + .0004 * m
        if name[:2] in ('pl', 'va'):
            v = uv[:, 1]; Lh = float(v.max()); k_ = ss(Lh - .30, Lh - .02, v); c = mix(c, mix(C(.10, .30, .36), C(.40, .72, .70), w), k_ * .72); b = v - (Lh - .115); S_ = .052; arcs = z
            for i in range(3): x_ = uv[:, 0] / S_ + .5 * (i % 2); du = (x_ - np.floor(x_) - .5) * S_; dv = b - i * .034 - .010; r = np.hypot(du, dv - .026); arcs = np.maximum(arcs, ss(.0024, .0010, np.abs((r / .0085) % 1 - .5) * .0085) * (r < S_ * .52) * (dv < .030) * (dv > -.004))
            c = mix(c, C(.86, .92, .80), arcs * .75); me = np.maximum(me, .35 * arcs); h += .0005 * arcs
        c = c * (1 - .55 * grime)[:, None]; c = mix(c, C(.62, .34, .55), wear * .28)
    elif mat == 'hoaly': w = vn(np.stack([uv[:, 0] * 34, uv[:, 1] * 7, z + 3], 1)); s_ = ss(.75, .95, np.abs(np.sin(uv[:, 0] * 105))); c = mix(C(.105, .230, .120), C(.420, .640, .360), .2 + .7 * w); c = mix(c, C(.74, .86, .55), s_ * .35); c = c * (1 - .5 * grime)[:, None]; h += .0040 * w; ro = .55 * one
    elif mat == 'yem':  # yếm đào thêu cáo cuộn trong vầng trăng, chỉ kim tuyến
        w = fold(30, 9); c = mix(C(.42, .055, .085), C(.86, .235, .250), .2 + .7 * w); T = .042; q = uv / T; q0 = q + .5 * (np.floor(q[:, 1]) % 2)[:, None] * C(1, 0); f = q0 - np.floor(q0) - .5; r = np.hypot(f[:, 0], f[:, 1]); a = np.arctan2(f[:, 1], f[:, 0]); m = ss(.05, .025, np.abs(r - .30 + .11 * ((a / 6.2832) % 1))) * (r < .36); c = mix(c, C(.96, .62, .34), m * .55); me = .6 * m; ro = .52 - .16 * m; h += .0022 * w + .0005 * m; c = c * (1 - .5 * grime)[:, None]
    elif mat == 'nga': w = fold(44, 8); c = mix(C(.52, .47, .42), C(.88, .83, .74), .25 + .7 * w); c = mix(c, C(.40, .30, .30), .5 * grime); h += .0026 * w; ro = .72 * one
    elif mat == 'nhung': s_ = vn(np.stack([uv[:, 0] * 260, uv[:, 1] * 40, z], 1)); c = mix(C(.050, .012, .058), C(.220, .070, .240), .3 * s_ + .6 * fold(16, 40)); c = mix(c, C(.60, .36, .64), ss(.25, .9, 1 - edge) * .20); ro = .88 * one; h += .0014 * s_
    elif mat == 'matna':  # mặt nạ giấy bồi sơn trắng, mắt xếch kẻ mực, vệt son
        X, Y = uv[:, 0], uv[:, 1]; a = np.abs(X); c = mix(C(.72, .68, .60), C(.95, .92, .85), .3 + .7 * fine); q = a - .036; ey = ss(1.12, .86, np.sqrt((q / .021) ** 2 + ((Y - .014 - .42 * q) / (.0068 * (1 + .4 * np.sign(q)))) ** 2)); c = mix(c, C(.012, .012, .018), ey); ot = ss(.0024, .0012, np.abs(np.hypot(q / 1.9, Y - .014 - .42 * q) - .0112)); c = mix(c, C(.62, .030, .030), ot * .9)
        no = ss(1.1, .85, np.hypot(X / .012, (Y + .052) / .009)); c = mix(c, C(.030, .012, .016), no); r3 = ss(.0062, .0040, np.abs(Y - .050 + 5. * a ** 2) + .35 * np.maximum(a - .016, 0)) * ss(.024, .016, a); c = mix(c, C(.70, .040, .030), r3)
        for k_ in range(3): d = np.abs((Y + .022 + .012 * k_) - (.34 - .30 * k_) * (a - .034)); c = mix(c, C(.70, .040, .030), ss(.0024, .0012, d) * ss(.032, .036, a) * ss(.064, .054, a))
        ro = .20 + .12 * fine; c = mix(c, C(.30, .20, .14), .5 * grime); em = .10 * ss(.5, 1, no * 0)
    elif mat == 'taicao': X, Y = uv[:, 0], uv[:, 1]; t = np.clip((Y - .055) / .125, 0, 1); inn = ss(1.05, .75, np.abs(X) / (.024 * (1.05 - t) + 1e-3)) * ss(.02, .12, t); s_ = vn(np.stack([X * 420, Y * 40, z], 1)); c = mix(C(.80, .76, .70), C(.97, .95, .90), s_); c = mix(c, C(.66, .085, .090), inn * .85); c = mix(c, C(.030, .028, .040), ss(.62, .86, t)); ro = .60 * one; h += .0014 * s_
    elif mat == 'nep': c = mix(C(.62, .36, .12), C(.96, .74, .40), fine); c = mix(c, C(.20, .06, .08), grime * .8); ro = .36 * one; me = .85 * one
    elif mat == 'daitay': t = (uv[:, 1] / .013 + uv[:, 0] / .17) % 1; q = np.abs(t - .5) * 2; c = mix(C(.090, .022, .050), C(.360, .105, .170), .25 + .7 * ss(1, .2, q)); h += .0026 * (1 - q ** 2)
    elif mat in ('dongvuot', 'vuot'):  # đồng điếu đánh bóng, gốc ngả xanh, lưỡi sáng mép
        w = fbm(np.stack([p[:, 0] * 50, p[:, 1] * 50, p[:, 2] * 50], 1), 3); c = mix(C(.200, .105, .036), C(.70, .43, .17), .15 + .75 * w); me = .92 * one; ro = .24 + .22 * w
        if mat == 'vuot': u, t = uv[:, 0], uv[:, 1] / .30; c = mix(c, C(1., .86, .58), ss(.36, .06, u) * .85); pat = ss(.40, .02, t) * ss(.42, .62, w); c = mix(c, C(.09, .34, .28), pat * .7); em = .35 * ss(.10, .0, u) * ss(.2, .6, t); ro = .20 + .16 * w
        else: T = .030; q = uv / T; f = q - np.floor(q) - .5; r = np.hypot(f[:, 0], f[:, 1]); a = np.arctan2(f[:, 1], f[:, 0]) / 6.2832; sp = ss(.07, .035, np.abs((r / .15 - a) % 1 - .5) * .32) * (r < .44); c = mix(c, C(.07, .20, .16), sp * .75); h -= .0009 * sp; c = mix(c, C(1., .84, .52), wear * .7); c = c * (1 - .5 * grime)[:, None]
    elif mat == 'ngoc': c = mix(C(.03, .50, .40), C(.50, 1., .82), ss(.3, .7, fbm(p * 60, 3))); ro = .10 * one; em = .85 * one
    elif mat == 'linh': w = fold(30, 5); c = mix(C(.016, .010, .022), C(.085, .058, .105), .2 + .8 * w); ro = .34 + .2 * w; h += .0050 * w
    elif mat == 'hai': c = mix(C(.09, .018, .050), C(.34, .080, .160), .3 + .6 * fine); ro = .55 * one; q = ss(.004, .002, np.abs(((uv[:, 0] * 26) % 1) - .5) * .04); c = mix(c, C(.90, .60, .30), q * .35)
    else:  # lông cáo: tơ dài theo dọc đuôi, trắng ngà, ngọn nhúng mực
        t = np.clip(uv[:, 1], 0, 1); s_ = vn(np.stack([uv[:, 0] * 330, t * 9, p[:, 2] * 5], 1)); g = vn(np.stack([uv[:, 0] * 95, t * 5, p[:, 2] * 5 + 4], 1)); g = .55 * s_ + .45 * g; c = mix(C(.36, .35, .42), C(.76, .74, .75), ss(.15, .75, g)); c = mix(c, C(.62, .40, .44), ss(.34, .02, t) * .55); k_ = ss(.68, .84, t + .16 * (g - .5)); c = mix(c, C(.022, .020, .036), k_); c = mix(c, C(.20, .52, .58), ss(.05, .0, np.abs(t + .16 * (g - .5) - .72)) * .30); ro = .74 * one; h += .0032 * g; c = c * (1 - .30 * grime * (1 - k_))[:, None]
    return c, ro, me, em, h

def MOUTH(H):
    global _my
    if '_my' not in globals():
        V = H['skin'].V; m = (np.abs(V[:, 0]) < .006) & (V[:, 1] < H['eye'][1] - .045) & (V[:, 1] > H['eye'][1] - .095) & (V[:, 2] > .06); Q = V[m]; Q = Q[np.argsort(Q[:, 1])]; _my = float(Q[:, 1][np.argmin(Q[:, 2] - 0.6 * np.interp(Q[:, 1], [Q[0, 1], Q[-1, 1]], [Q[0, 2], Q[-1, 2]]))]) if len(Q) else H['eye'][1] - .07
    return _my

def run(P, H, pos, pt, nrm, occ, cov):
    S = pos.shape[0]; col = np.zeros((S, S, 3), np.float32); ro = np.ones((S, S), np.float32); me = np.zeros_like(ro); em = np.zeros_like(ro); hh = np.zeros_like(ro); pid = np.where(cov, np.round(pt[..., 2]), -1).astype(int); pos = pos.astype(np.float32); pt = pt.astype(np.float32)
    ao, near, edge = occ[..., 0].copy(), occ[..., 1].copy(), occ[..., 2]
    for i, p in enumerate(P):
        m = pid == i
        if not m.any(): print('  mất mảnh', p['n']); continue
        if p['mat'] in ('gold', 'lac', 'ember', 'longvang'): ao[m] = .5 + .5 * ao[m]; near[m] = .45 + .55 * near[m]  # nẹp mỏng chìm nửa thân trong giáp nên bóng khe đo được bị quá tối
        a = paint(p['mat'], pos[m], pt[m][:, :2], nrm[m], ao[m], near[m], edge[m], H, p['n']); col[m], ro[m], me[m], em[m], hh[m] = a
    # sáng tối vẽ tay: khe tối ngả tím, trên sáng dưới sẫm, mặt ngửa lên hứng sáng
    PL = H.get('pal', {}); SH = C(*PL.get('shadow', (.24, .22, .38)))
    if 'aomin' in PL: q = np.isin(pid, [i for i, p in enumerate(P) if p['mat'] not in ('skin', 'eye', 'hatin')]); ao[q] = PL['aomin'] + (1 - PL['aomin']) * ao[q]
    y = pos[..., 1]; top = .70 + .40 * ss(.05, 1.75, y); up = .92 + .14 * nrm[..., 1]; a = np.clip(ao * 1.15, 0, 1) ** 1.1; k = (top * up)[..., None]; keep = em[..., None] * .8
    col = mix(col * mix(C(.24, .22, .38) * np.ones_like(col), np.ones_like(col), a) * k, col, keep[..., 0]) if False else col * (keep + (1 - keep) * mix(np.broadcast_to(SH, col.shape), np.ones_like(col), a) * k)
    # chỗ lồi lõm: đạo hàm theo hai trục của tấm da, tính bằng mét thật
    def grad(ax):
        q = np.roll(pid, -1, ax) == pid; r = np.roll(pid, 1, ax) == pid; ok = q & r & (pid >= 0); d = np.linalg.norm(np.roll(pos, -1, ax) - np.roll(pos, 1, ax), axis=-1); ok &= d < .02; return np.where(ok, (np.roll(hh, -1, ax) - np.roll(hh, 1, ax)) / np.maximum(d, 1e-5), 0)
    gx, gy = np.clip(grad(1), -1.6, 1.6), np.clip(grad(0), -1.6, 1.6); l = 1 / np.sqrt(gx * gx + gy * gy + 1); nor = np.stack([-gx * l * .5 + .5, -gy * l * .5 + .5, em], -1)
    srgb = np.where(col <= .0031308, col * 12.92, 1.055 * np.maximum(col, 1e-6) ** (1 / 2.4) - .055)
    return srgb.astype(np.float32), nor.astype(np.float32), np.stack([np.clip(ao * 1.05, 0, 1), ro, me], -1).astype(np.float32)

def fill(a, m, n=10):  # loang mép ra ngoài để khỏi lem màu khi thu nhỏ
    a = a * m[..., None]; m = m.astype(np.float32)
    for _ in range(n):
        s, w = np.zeros_like(a), np.zeros_like(m)
        for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): s += np.roll(a, d, (0, 1)); w += np.roll(m, d, (0, 1))
        e = (m == 0) & (w > 0); a[e] = s[e] / w[e][:, None]; m[e] = 1
    return a, m
def save(rgb, nor, orm, cov, OUT, hero, size=1024, q3=(84, 82, 80)):
    import os
    from PIL import Image
    kb = []
    for a, name, sz, q in ((rgb, 'mau', size, q3[0]), (nor, 'noi', size, q3[1]), (orm, 'chat', size // 2, q3[2])):
        a, m = fill(a, cov); a[m == 0] = a[cov].mean(0); k = cov.shape[0] // sz; a = a.reshape(sz, k, sz, k, 3).mean((1, 3)); im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); f = f'{OUT}/{hero}-{name}.webp'; im.save(f, quality=q, method=6); im.save(f'{OUT}/{hero}-{name}.png'); kb.append(os.path.getsize(f))
    return kb
if __name__ == '__main__':  # tô lại nhanh từ lần nướng trước: python paint.py thuy <thư mục ra>
    import sys, importlib; hero, OUT = sys.argv[1:3]; H = importlib.import_module(hero).make(); z = np.load(f'/tmp/{hero}-bake.npz'); r = run(H['pieces'], H, z['pos'], z['pt'], z['nrm'].astype(np.float32), z['occ'].astype(np.float32), z['cov']); print([round(k / 1024) for k in save(*r, z['cov'], OUT, hero, q3=H.get('q3', (84, 82, 80)))], 'KB')
