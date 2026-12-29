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

def paint(mat, p, uv, n, ao, near, edge, H, name):
    k = len(p); one = np.ones(k, np.float32); z = np.zeros(k, np.float32); h = z.copy(); em = z.copy(); wear = ss(0.012, 0.10, 1 - edge) * ss(0.35, 0.8, near); big = fbm(p * 7, 3); fine = fbm(p * 60, 3); grime = ss(0.75, 0.25, near)
    if mat == 'gold' or mat == 'medal':
        c = mix(C(.60, .30, .075), C(.96, .62, .24), ss(.25, .75, fbm(p * 22, 2))); ro = 0.30 + 0.20 * fine; me = one * 0.96; h += 0.0010 * fbm(p * 95, 2)
        if mat == 'medal':
            q = uv / 0.060; r = np.hypot(q[:, 0], q[:, 1]); a = np.arctan2(q[:, 1], q[:, 0]); tri = np.abs(((a / (2 * np.pi) * 14) % 1) - 0.5) * 2; star = ss(-0.03, 0.03, (0.36 + 0.30 * tri) - r) * ss(0.26, 0.30, r); ring = sum(ss(0.022, 0.010, np.abs(r - x)) for x in (0.72, 0.92)); dots = ss(0.05, 0.03, np.hypot(((a / (2 * np.pi) * 28) % 1 - 0.5) * 2 * np.pi / 28 * 0.82, r - 0.82)) ; m = np.clip(star + ring + dots, 0, 1); h += 0.0022 * m; c = mix(c * .40, c * 1.12, m); ro = mix(ro + .15, ro, m); em = 0.25 * ss(0.36, 0.24, r)
        c = mix(c, C(.14, .050, .020), grime * .85); c = mix(c, C(1., .84, .50), wear * .75); ro = ro - 0.10 * wear + 0.25 * grime
    elif mat == 'lacquer':
        c = mix(C(.006, .070, .125), C(.012, .200, .285), ss(.28, .75, big)); ro = 0.34 + 0.16 * fine; me = one * 0.25
        f = fbm(p * 6.5 + 3.1, 2) + 0.10 * p[:, 1]; it = np.abs(((f * 15) % 1) - 0.5); g = np.linalg.norm(np.stack([fbm((p + d) * 6.5 + 3.1, 2) - fbm((p - d) * 6.5 + 3.1, 2) for d in (C(.002, 0, 0), C(0, .002, 0), C(0, 0, .002))], 1), axis=1) / 0.004 * 15 + 1e-3  # đường đồng mức dày đều
        ln = ss(1.5, 0.7, (0.5 - it) / g / 0.0011) * ss(.42, .56, fbm(p * 5 + 9, 2)) * ss(.35, .7, near); c = mix(c, C(.80, .50, .17), ln * .80); me = mix(me, one, ln); h += 0.0005 * ln
        c = mix(c, C(.10, .42, .46), wear * .55); c = c * (1 - .55 * grime)[:, None]; ro += .25 * grime
    elif mat == 'scale':
        a, e, i = scales(uv, 0.030); h += a; c = mix(C(.006, .110, .150), C(.030, .400, .430), .30 + .70 * i * (0.4 + 0.6 * big)); c = mix(c, C(.75, .50, .20), e * .80); c = c * (0.55 + 0.45 * ss(0, 0.004, a))[:, None]; ro = 0.34 + 0.15 * fine - .05 * e; me = 0.35 + .6 * e; c = c * (1 - .5 * grime)[:, None]
    elif mat == 'blade':
        u, v = uv[:, 0], uv[:, 1]; s = vn(np.stack([u * 26 + 3 * vn(np.stack([v * 5, u * 2, z], 1)), v * 7, z], 1)); bev = ss(.70, .74, u); fl = ss(.115, .14, u) * ss(.345, .32, u); c = mix(C(.004, .085, .120), C(.020, .350, .390), ss(.1, .75, u + .35 * (s - .5))); c = mix(c, C(.38, .92, .88), bev * (.55 + .45 * s)); c = mix(c, C(.003, .045, .070), fl * .85); ro = .16 + .12 * s; me = .25 * one
        q = u - .43 - .035 * np.sin(v * 21) ; ln = ss(.016, .008, np.abs(q)) * ss(.05, .12, v) * ss(.93, .80, v) + ss(.012, .005, np.abs(u - .70)) * .8; c = mix(c, C(.80, .52, .20), np.clip(ln, 0, 1) * .9); me = mix(me, one, np.clip(ln, 0, 1)); ro = mix(ro, .32 * one, np.clip(ln, 0, 1)); em = np.clip(.10 * ss(.2, .7, u) + .34 * bev * (.6 + .6 * s) + .5 * ss(.985, 1, u), 0, 1) * (1 - np.clip(ln, 0, 1)); h += .0016 * s * (1 - bev) - .0035 * fl + .0012 * np.clip(ln, 0, 1); c = mix(c, C(.9, 1, .97), wear * .5)
    elif mat == 'jade':
        c = mix(C(.01, .36, .32), C(.25, .98, .82), ss(.3, .7, fbm(p * 55, 3))); ro = one * .12; me = z; em = one * .75
    elif mat == 'red':
        f = vn(np.stack([uv[:, 0] * 170, uv[:, 1] * 9, z], 1)); w = vn(np.stack([uv[:, 0] * 34 + 1.4 * vn(np.stack([uv[:, 1] * 12, z, z], 1)), uv[:, 1] * 7, z + 3], 1)); c = mix(C(.30, .010, .012), C(.74, .045, .030), .25 + .6 * w); ro = .52 + .12 * f; me = z; h += .0040 * w + .0005 * f; c = mix(c, C(.95, .40, .16), wear * .35)
    elif mat in ('cloth', 'trouser'):
        w = vn(np.stack([p[:, 0] * 42, p[:, 1] * 6, p[:, 2] * 42], 1)); wv = .5 + .25 * np.sin(uv[:, 0] * 2 * np.pi / .0032) + .25 * np.sin(uv[:, 1] * 2 * np.pi / .0032)
        if mat == 'trouser': c = mix(C(.016, .030, .060), C(.050, .085, .140), .3 + .6 * w); ro = .82 * one; me = z; h += .0050 * w + .0055 * fbm(np.stack([p[:, 0] * 14, p[:, 1] * 38, p[:, 2] * 14], 1), 2)
        else:
            c = mix(C(.006, .065, .125), C(.018, .180, .270), .25 + .6 * w); T = .092; q = (uv + C(T / 2, 0)) / T; j = np.floor(q[:, 1]); q0 = np.stack([q[:, 0] + .5 * (j % 2), q[:, 1]], 1); f = q0 - np.floor(q0) - .5; r = np.hypot(f[:, 0], f[:, 1]); m = sum(ss(.026, .012, np.abs(r - x)) for x in (.12, .22, .34)) + ss(.055, .035, r); bg = ss(.62, .50, uv[:, 1] / 1) ; c = mix(c, C(.05, .38, .45), np.clip(m, 0, 1) * .55 * bg); ro = .66 - .12 * np.clip(m, 0, 1); me = z
            v = uv[:, 1]; Lh = uv[:, 1].max(); b = v - (Lh - .175); wx = .020 * np.abs(np.sin(uv[:, 0] * np.pi / .050)); s1 = b + wx  # gấu thủy ba: sóng xếp lớp, sọc xiên năm màu
            st = ((uv[:, 0] * .8 + v * 1.0) / .040) % 1; bands = [C(.02, .20, .26), C(.10, .50, .52), C(.80, .52, .20), C(.03, .30, .36), C(.55, .85, .80)]; sc = np.select([st < .22, st < .46, st < .56, st < .82], [bands[0][:, None] * one, bands[1][:, None] * one, bands[2][:, None] * one, bands[3][:, None] * one], bands[4][:, None] * one).T if False else np.where((st < .22)[:, None], bands[0], np.where((st < .46)[:, None], bands[1], np.where((st < .56)[:, None], bands[2], np.where((st < .84)[:, None], bands[3], bands[4]))))
            ins = ss(0, .003, s1); c = mix(c, sc * (.55 + .5 * w)[:, None], ins); gl = ss(.0055, .0030, np.abs(s1)) + ss(.0040, .0022, np.abs(s1 - .016)) * ins; c = mix(c, C(.86, .56, .20), np.clip(gl, 0, 1)); me = np.clip(gl, 0, 1) * .8; ro = mix(ro, .40 * one, np.clip(gl, 0, 1)); h += .0042 * w + .00022 * wv + .0009 * np.clip(gl, 0, 1)
        c = mix(c, C(.16, .32, .38), wear * .25)
    elif mat in ('leather', 'glove'):
        c = mix(C(.018, .030, .048), C(.065, .100, .135), .2 + .7 * fbm(p * 30, 3)); ro = .50 + .22 * fine; me = z; h += .0016 * fbm(p * 130, 2); c = mix(c, C(.20, .26, .28), wear * .45)
        if mat == 'glove': c = c * 1.15
    elif mat == 'hair':
        s = vn(np.stack([uv[:, 0] * 420, uv[:, 1] * 5, p[:, 0] * 9], 1)); t = vn(np.stack([uv[:, 0] * 150, uv[:, 1] * 3, p[:, 0] * 9 + 5], 1)); g = .5 * s + .5 * t; tip = ss(1.66, 1.28, p[:, 1]); c = mix(C(.003, .014, .028), C(.022, .110, .165), ss(.25, .8, g)); c = mix(c, C(.02, .34, .38) * 1.0, tip * (.35 + .5 * g)); band = np.exp(-((p[:, 1] - 1.80 - .015 * t) / .020) ** 2) * (p[:, 1] > 1.66); c = c + C(.05, .13, .16) * (band * ss(.3, .8, g))[:, None]; ro = .40 + .18 * (1 - g); me = z; h += .0021 * g
        if name == 'brow': c = C(.010, .016, .022) * np.ones((k, 1), np.float32)
    elif mat == 'web':
        v = uv[:, 1]; q = np.clip(v / max(v.max(), 1e-6), 0, 1); s = vn(np.stack([uv[:, 0] * 260, v * 12, z], 1)); c = mix(C(.006, .080, .110), C(.040, .46, .47), ss(.05, .9, q) * (.65 + .5 * s)); ro = .38 * one; me = z; em = .30 * ss(.45, 1, q) * (.5 + .6 * s); h += .0014 * s
    elif mat == 'wave':
        v = uv[:, 1]; q = np.clip(v / v.max(), 0, 1); s = vn(np.stack([uv[:, 0] * 95 + 2.5 * q, v * 7, z], 1)); st = ss(.46, .60, s); c = mix(C(.006, .070, .110), C(.030, .400, .440), ss(.0, .75, q + .25 * (s - .5))); c = mix(c, C(.60, .95, .92), np.clip(ss(.62, .95, q + .30 * (st - .5)) + .30 * st * ss(.2, .6, q), 0, 1)); ro = .24 + .25 * st; me = z; em = .22 * ss(.5, 1, q); h += .0030 * s; c = mix(c, C(.75, 1., .97), wear * .4)
    elif mat == 'eye':
        e = H['eye']; d = p - e.astype(np.float32); r = np.hypot(d[:, 0] + .0006, d[:, 1] - .0004); c = mix(C(.62, .66, .66), C(.05, .55, .52), ss(.0092, .0084, r)); c = mix(c, C(.45, 1., .92), ss(.0074, .0050, r)); c = mix(c, C(.004, .02, .025), ss(.0032, .0026, r)); c = mix(c, C(.01, .05, .06), ss(.0010, .0004, np.abs(r - .0088))); c = c * (1 - .55 * ss(.002, .009, d[:, 1]))[:, None]; hi = ss(.0021, .0014, np.hypot(d[:, 0] - .0032, d[:, 1] - .0036)); c = mix(c, C(1, 1, 1), hi); ro = .10 * one; me = z; em = np.clip(.75 * ss(.0082, .0060, r) * ss(.0026, .0036, r) + .8 * hi, 0, 1)
    elif mat == 'skin':
        c = mix(C(.66, .410, .300), C(.80, .540, .410), big) * (.94 + .12 * fine)[:, None]; ro = .50 + .10 * fine; me = z; h += .0005 * fbm(p * 240, 2)
        e = H['eye'].astype(np.float32); ax = np.abs(p[:, 0]); X, Y, Z = ax - e[0], p[:, 1] - e[1], p[:, 2]; f = (p[:, 2] > .035) & (p[:, 1] > 1.60)
        if name == 'head':
            red = np.exp(-((X - .014) ** 2 + (Y + .036) ** 2) / .00050) * .35 + np.exp(-(ax ** 2 + (Y + .038) ** 2) / .00016) * .30 + (ax > .080) * .35; c = mix(c, C(.62, .20, .14), np.clip(red, 0, 1) * .55 * f + .35 * (ax > .088))
            soc = np.exp(-((X / .026) ** 2 + ((Y - .004) / .0165) ** 2)); c = mix(c, C(.16, .075, .075), soc * .50 * f)
            lid = np.exp(-((Y - .0085 + 9 * (X - .001) ** 2) / .0022) ** 2) * (np.abs(X - .001) < .022); c = mix(c, C(.012, .016, .020), lid * .95 * f)  # viền mi
            tail = np.exp(-((Y - .0045 - .45 * (X - .018)) / .0018) ** 2) * ss(.034, .026, X) * ss(.014, .019, X); c = mix(c, C(.012, .016, .020), tail * .9 * f)
            low = np.exp(-((Y + .0085 - 7 * X ** 2) / .0016) ** 2) * (np.abs(X) < .018); c = mix(c, C(.10, .05, .05), low * .6 * f)
            by = .0195 + .30 * (X + .022) - 3.2 * np.maximum(X - .012, 0) ** 1.35; br = ss(.0052, .0030, np.abs(Y - by) + .0016 * ss(.015, .036, X) * 1.4) * ss(-.027, -.022, X) * ss(.039, .034, X); c = mix(c, C(.010, .016, .022), br * .92 * f)
            my = MOUTH(H); lp = ss(1.15, .75, np.sqrt((p[:, 0] / .0235) ** 2 + ((p[:, 1] - my) / .0085) ** 2)); c = mix(c, C(.40, .125, .105), lp * .75 * f); sm = np.exp(-((p[:, 1] - my + 6 * p[:, 0] ** 2 * .5) / .0011) ** 2) * (ax < .0245); c = mix(c, C(.12, .030, .030), sm * .85 * f)
            jaw = ss(-.078, -.115, Y) * f; c = mix(c, C(.33, .20, .165), jaw * .45); nl = ss(.02, .06, 1 - near) * f; c = mix(c, C(.30, .11, .08), nl * .35)
            for q0, q1 in (((.010, -.021), (.034, -.046)), ((.021, -.018), (.041, -.037))):  # hai vệt sơn ngọc dưới mắt
                a, b = C(*q0), C(*q1); d = b - a; q = np.stack([X, Y], 1) - a; t = np.clip((q @ d) / (d @ d), 0, 1); r = np.linalg.norm(q - t[:, None] * d, axis=1); s = ss(.0026 * (1.05 - .75 * t) + .0005, .0012 * (1.05 - .75 * t), r) * f; c = mix(c, C(.02, .48, .46), s * .92); em = np.maximum(em, .30 * s); ro = mix(ro, .3 * one, s)
        else: c = mix(c, C(.56, .20, .13), .20 * ss(.5, .75, big)); c = mix(c, C(.34, .14, .09), .45 * grime)
        c = mix(c, C(.30, .085, .055), .55 * grime)
    else: raise KeyError(mat)
    return c, np.clip(ro, .06, 1), np.clip(me, 0, 1), np.clip(em, 0, 1), h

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
        if p['mat'] == 'gold': ao[m] = .5 + .5 * ao[m]; near[m] = .45 + .55 * near[m]  # nẹp mỏng chìm nửa thân trong giáp nên bóng khe đo được bị quá tối
        a = paint(p['mat'], pos[m], pt[m][:, :2], nrm[m], ao[m], near[m], edge[m], H, p['n']); col[m], ro[m], me[m], em[m], hh[m] = a
    # sáng tối vẽ tay: khe tối ngả tím, trên sáng dưới sẫm, mặt ngửa lên hứng sáng
    y = pos[..., 1]; top = .70 + .40 * ss(.05, 1.75, y); up = .92 + .14 * nrm[..., 1]; a = np.clip(ao * 1.15, 0, 1) ** 1.1; k = (top * up)[..., None]; keep = em[..., None] * .8
    col = mix(col * mix(C(.24, .22, .38) * np.ones_like(col), np.ones_like(col), a) * k, col, keep[..., 0]) if False else col * (keep + (1 - keep) * mix(np.broadcast_to(C(.24, .22, .38), col.shape), np.ones_like(col), a) * k)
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
def save(rgb, nor, orm, cov, OUT, hero, size=1024):
    import os
    from PIL import Image
    kb = []
    for a, name, sz, q in ((rgb, 'mau', size, 84), (nor, 'noi', size, 86), (orm, 'chat', size // 2, 82)):
        a, m = fill(a, cov); a[m == 0] = a[cov].mean(0); k = cov.shape[0] // sz; a = a.reshape(sz, k, sz, k, 3).mean((1, 3)); im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); f = f'{OUT}/{hero}-{name}.webp'; im.save(f, quality=q, method=6); im.save(f'{OUT}/{hero}-{name}.png'); kb.append(os.path.getsize(f))
    return kb
if __name__ == '__main__':  # tô lại nhanh từ lần nướng trước: python paint.py thuy <thư mục ra>
    import sys, importlib; hero, OUT = sys.argv[1:3]; H = importlib.import_module(hero).make(); z = np.load(f'/tmp/{hero}-bake.npz'); r = run(H['pieces'], H, z['pos'], z['pt'], z['nrm'].astype(np.float32), z['occ'].astype(np.float32), z['cov']); print([round(k / 1024) for k in save(*r, z['cov'], OUT, hero)], 'KB')
