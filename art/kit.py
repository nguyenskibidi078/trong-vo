"""Đồ nghề nặn khối bằng số: lưới, cắt mép cong, viền, ống, vây, lọn tóc"""
import numpy as np
A = lambda *v: np.array(v, float)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def rot(axis, deg):
    a = unit(np.array(axis, float)); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K

class M:
    """V đỉnh, F mặt, uv toạ độ hoa văn (mét), W trọng số xương theo đỉnh hoặc None"""
    def __init__(s, V, F, uv=None, W=None): s.V = np.array(V, float).reshape(-1, 3); s.F = [tuple(int(i) for i in f) for f in F]; s.uv = np.zeros((len(s.V), 2)) if uv is None else np.array(uv, float); s.W = W; s.ok = False  # ok: đã biết chắc mặt quay ra ngoài
    def copy(s): return M(s.V.copy(), list(s.F), s.uv.copy(), None if s.W is None else s.W.copy())
    def sure(s, k=True): s.ok = k; return s
    def at(s, R=None, t=(0, 0, 0)): V = s.V if R is None else s.V @ np.array(R).T; return M(V + np.array(t, float), s.F, s.uv, s.W).sure(s.ok)
    def map(s, f): return M(f(s.V), s.F, s.uv, s.W)
    def flip(s): return M(s.V, [f[::-1] for f in s.F], s.uv, s.W)
    def mirror(s): return M(s.V * A(-1, 1, 1), [f[::-1] for f in s.F], s.uv, s.W).sure(s.ok)
    def __add__(s, o):
        if s is None: return o
        n = len(s.V); return M(np.vstack([s.V, o.V]), s.F + [tuple(i + n for i in f) for f in o.F], np.vstack([s.uv, o.uv]), None if s.W is None or o.W is None else np.vstack([s.W, o.W])).sure(s.ok and o.ok)
    def tri(s): return sum(len(f) - 2 for f in s.F)
    def normals(s):
        N = np.zeros_like(s.V)
        for f in s.F:
            p = s.V[list(f)]; n = np.zeros(3)
            for i in range(1, len(f) - 1): n += np.cross(p[i] - p[0], p[i + 1] - p[0])
            for i in f: N[i] += n
        return unit(N)
    def weld(s, eps=1e-5):
        k = {}; mp = []; V = []; uv = []; W = []
        for i, v in enumerate(s.V):
            q = tuple(np.round(v / eps).astype(int))
            if q not in k: k[q] = len(V); V.append(v); uv.append(s.uv[i]); W.append(None if s.W is None else s.W[i])
            mp.append(k[q])
        F = []
        for f in s.F:
            g = [mp[i] for i in f]; g = [x for i, x in enumerate(g) if x != g[i - 1]]
            if len(set(g)) >= 3: F.append(g)
        return M(V, F, uv, None if s.W is None else np.array(W))
    def compact(s):
        u = sorted({i for f in s.F for i in f}); mp = {o: n for n, o in enumerate(u)}; return M(s.V[u], [[mp[i] for i in f] for f in s.F], s.uv[u], None if s.W is None else s.W[u])
    def clip(s, fn):
        """Giữ phần fn > 0, cắt mép mịn theo đường fn = 0"""
        d = np.asarray(fn(s.V), float); V, uv, W = list(s.V), list(s.uv), None if s.W is None else list(s.W); E = {}; F = []
        def cut(a, b):
            k = (min(a, b), max(a, b))
            if k not in E:
                a, b = k; t = d[a] / (d[a] - d[b]); E[k] = len(V); V.append(s.V[a] + (s.V[b] - s.V[a]) * t); uv.append(s.uv[a] + (s.uv[b] - s.uv[a]) * t)
                if W is not None: W.append(s.W[a] + (s.W[b] - s.W[a]) * t)
            return E[k]
        for f in s.F:
            g = []
            for i, a in enumerate(f):
                b = f[(i + 1) % len(f)]
                if d[a] > 0: g.append(a)
                if (d[a] > 0) != (d[b] > 0): g.append(cut(a, b))
            if len(g) >= 3: F.append(g)
        return M(V, F, uv, None if W is None else np.array(W)).compact().weld(1e-4)
    def loops(s):
        cnt = {}
        for f in s.F:
            for i, a in enumerate(f): b = f[(i + 1) % len(f)]; cnt[(a, b)] = 1
        nx = {}
        for (a, b) in cnt:
            if (b, a) not in cnt: nx.setdefault(a, []).append(b)
        out = []
        while nx:
            a = next(iter(nx)); p = [a]
            while p[-1] in nx:
                c = nx[p[-1]].pop()
                if not nx[p[-1]]: del nx[p[-1]]
                if c == a: break
                p.append(c)
            if len(p) > 3: out.append(np.array(p))
        return out
    def smooth(s, n=5, k=0.5, pin=True):
        nb = [set() for _ in s.V]
        for f in s.F:
            for i, a in enumerate(f): b = f[(i + 1) % len(f)]; nb[a].add(b); nb[b].add(a)
        edge = {i for l in s.loops() for i in l} if pin else set(); V = s.V.copy(); idx = [np.array(sorted(x)) if x else np.array([i]) for i, x in enumerate(nb)]
        for _ in range(n):
            U = np.array([V[j].mean(0) for j in idx]); m = np.array([0 if i in edge else k for i in range(len(V))])[:, None]; V = V + (U - V) * m
        return M(V, s.F, s.uv, s.W)
    def inflate(s, d): d = np.asarray(d, float); return M(s.V + s.normals() * (d[:, None] if d.ndim else d), s.F, s.uv, s.W)
    def rim(s, depth=0.012, only=None):
        """Gập mép vào trong cho giáp có bề dày"""
        s = orient(s); N = s.normals(); o = s.copy(); V, uv, F, W = list(s.V), list(s.uv), list(s.F), None if s.W is None else list(s.W)
        for l in s.loops():
            if only is not None and not only(s.V[l].mean(0)): continue
            m = {}
            for i in l:
                m[i] = len(V); V.append(s.V[i] - N[i] * depth); uv.append(s.uv[i])
                if W is not None: W.append(s.W[i])
            for i, a in enumerate(l): b = l[(i + 1) % len(l)]; F.append((b, a, m[a], m[b]))
        return M(V, F, uv, None if W is None else np.array(W))
    def subdiv(s, n=1):
        m = s
        for _ in range(n):
            V, uv, W = list(m.V), list(m.uv), None if m.W is None else list(m.W); E = {}; F = []
            def mid(a, b):
                k = (min(a, b), max(a, b))
                if k not in E:
                    E[k] = len(V); V.append((m.V[a] + m.V[b]) / 2); uv.append((m.uv[a] + m.uv[b]) / 2)
                    if W is not None: W.append((m.W[a] + m.W[b]) / 2)
                return E[k]
            for f in m.F:
                c = len(V); V.append(m.V[list(f)].mean(0)); uv.append(m.uv[list(f)].mean(0))
                if W is not None: W.append(m.W[list(f)].mean(0))
                for i, a in enumerate(f): F.append((a, mid(a, f[(i + 1) % len(f)]), c, mid(f[i - 1], a)))
            m = M(V, F, uv, None if W is None else np.array(W))
        return m

def grid(nu, nv, fn, loop=False, scale=(1, 1)):
    """fn(u, v) với u, v trong [0, 1] là mảng -> (n, 3)"""
    U = np.linspace(0, 1, nu + 1)[: nu if loop else nu + 1]; k = len(U); u, v = np.meshgrid(U, np.linspace(0, 1, nv + 1)); u, v = u.ravel(), v.ravel(); V = fn(u, v)
    F = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(nv) for i in range(nu)]
    if loop:  # lặp vòng thì hoa văn bị nối tắt ở mép, nên tách đường nối
        u2, v2 = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); V = np.array(V).reshape(nv + 1, k, 3); V = np.concatenate([V, V[:, :1]], 1).reshape(-1, 3); k += 1; u, v = u2.ravel(), v2.ravel(); F = [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(nv) for i in range(nu)]
    return M(V, F, np.stack([u * scale[0], v * scale[1]], 1))

def resample(P, step=None, n=None, closed=False):
    P = np.array(P, float); Q = np.vstack([P, P[:1]]) if closed else P; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; n = n or max(3, int(round(L[-1] / step))); t = np.linspace(0, L[-1], n + 1); R = np.stack([np.interp(t, L, Q[:, i]) for i in range(3)], 1); return R[:-1] if closed else R
def relax(P, n=2, closed=False):
    P = np.array(P, float)
    for _ in range(n):
        if closed: P = 0.25 * np.roll(P, 1, 0) + 0.5 * P + 0.25 * np.roll(P, -1, 0)
        else: P[1:-1] = 0.25 * P[:-2] + 0.5 * P[1:-1] + 0.25 * P[2:]
    return P
def spline(P, n):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for t in np.linspace(0, len(P) - 1, n + 1):
        i = min(int(t), len(P) - 2); f = t - i; a, b, c, d = Q[i:i + 4]; out.append(b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))))
    return np.array(out)

def sweep(P, sec, size=None, up=(0, 1, 0), closed=False, cap=True, twist=None):
    """Kéo tiết diện sec [(a, b)] dọc theo P. size(t) -> (rộng, dày). up: hướng của trục b lúc đầu, hoặc mảng hướng theo từng điểm"""
    P = np.array(P, float); n = len(P); T = unit((np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0)); up = np.array(up, float); sec = np.array(sec, float); k = len(sec); V, uv = [], []; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; b = None
    per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([sec, sec[:1]]), axis=0), axis=1))]
    for i in range(n):
        g = up[i] if up.ndim > 1 else (up if b is None else b); b = unit(g - T[i] * g.dot(T[i])); a = np.cross(b, T[i]); w, h = (1, 1) if size is None else size(i / (n - 1)); q = np.radians(twist(i / (n - 1))) if twist else 0; a2, b2 = a * np.cos(q) + b * np.sin(q), b * np.cos(q) - a * np.sin(q)
        for j in range(k + 1): x, y = sec[j % k]; V.append(P[i] + a2 * x * w + b2 * y * h); uv.append((per[j] * w, L[i]))
    k += 1; m = n if closed else n - 1; F = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1) for i in range(m) for j in range(k - 1)]
    o = M(V, F, uv)
    if cap and not closed: o.F += [tuple(range(k - 1)), tuple((n - 1) * k + j for j in reversed(range(k - 1)))]
    s_ = 0.0
    for f in o.F[: (k - 1) * max(1, m // 2)]: p = o.V[list(f)]; c = p.mean(0); s_ += np.cross(p[1] - p[0], p[2] - p[0]).dot(c - P[((P - c) ** 2).sum(1).argmin()])
    return (o if s_ > 0 else o.flip()).sure()
ngon = lambda n, rx=1, ry=None, o=0: [(np.cos((i + o) / n * 2 * np.pi) * rx, np.sin((i + o) / n * 2 * np.pi) * (ry or rx)) for i in range(n)]

REF = []  # các đoạn xương (đầu, đuôi) làm mốc để biết phía nào là ngoài
def orient(m):
    """Quay mặt ra ngoài: khối kín thì theo thể tích, mảnh hở thì theo hướng xa xương gần nhất"""
    if m.ok: return m
    C, Nn, vol = [], [], 0.0
    for f in m.F:
        p = m.V[list(f)]; n = sum(np.cross(p[i] - p[0], p[i + 1] - p[0]) for i in range(1, len(f) - 1)); c = p.mean(0); C.append(c); Nn.append(n); vol += c.dot(n)
    C, Nn = np.array(C), np.array(Nn); w = m.weld(1e-5)
    if len(w.loops()) == 0: return m if vol >= 0 else m.flip()
    if not REF: return m
    a, b = np.array([r[0] for r in REF]), np.array([r[1] for r in REF]); d = b - a; t = np.clip(((C[:, None] - a) * d).sum(-1) / (d * d).sum(-1), 0, 1); q = a + d * t[..., None]; k = ((C[:, None] - q) ** 2).sum(-1).argmin(1); s = ((C - q[np.arange(len(C)), k]) * Nn).sum()
    return m if s >= 0 else m.flip()

def trim(m, r=0.008, step=0.028, sides=5, lift=0.0, pick=None, flat=1.0, soft=1):
    step, sides, lift = step * 1.7, 4, lift + 0.42 * r
    """Nẹp kim loại chạy theo mép của mảnh m"""
    m = orient(m).weld(1e-4); N = m.normals(); out = None
    for l in m.loops():
        if pick is not None and not pick(m.V[l].mean(0), m.V[l]): continue
        P = relax(resample(m.V[l], step, closed=True), soft, True); d = ((P[:, None] - m.V[l][None]) ** 2).sum(-1).argmin(1); U = N[l[d]]; t = sweep(P + U * lift, ngon(sides, r * 1.15, r * flat * 1.15, 0.0), up=U, closed=True); out = t if out is None else out + t
    return out

def fin(ribs, r=0.006, dip=0.45, nu=3, nt=5, sides=5, bulge=0.0, tip=0.12):
    """Vây: gai cong nhọn dần và màng lõm giữa các gai. ribs: danh sách đường gấp khúc cùng số điểm. Trả về (gai, màng)"""
    R = [spline(p, nt) for p in ribs]; bones = skin = None
    for p in R:
        t = sweep(p, ngon(sides, r), size=lambda t: (max(tip, 1 - t) ** 0.7, max(tip, 1 - t) ** 0.7), up=(0.3, 0.2, 1)); bones = t if bones is None else bones + t
    for a, b in zip(R[:-1], R[1:]):
        def f(u, v, a=a, b=b):
            e = 1 - dip * 4 * u * (1 - u) * (0.7 + 0.3 * v); s = np.clip(v * e, 0, 1) * (len(a) - 1); i = np.minimum(s.astype(int), len(a) - 2); q = (s - i)[:, None]; pa = a[i] * (1 - q) + a[i + 1] * q; pb = b[i] * (1 - q) + b[i + 1] * q; n = unit(np.cross(pb - pa, a[-1] - a[0])); return pa * (1 - u[:, None]) + pb * u[:, None] + n * (bulge * 4 * u * (1 - u) * v)[:, None]
        g = grid(nu, nt, f, scale=(0.05, np.linalg.norm(a[-1] - a[0]))); skin = g if skin is None else skin + g
    return bones, skin

def lock(P, w=0.03, d=0.011, n=8, up=(0, 0, 1), sides=6, tip=0.15, twist=None, root=0.7):
    """Lọn tóc: tiết diện hình hạt đậu dẹt, thon dần"""
    sec = [(np.cos(a), np.sin(a) * (1.0 if np.sin(a) > 0 else 0.55)) for a in np.linspace(0, 2 * np.pi, sides, endpoint=False)]
    f = lambda t: (root + (1 - root) * ss(0, 0.3, t)) * (1 - ss(0.45, 1.0, t) * (1 - tip)); return sweep(spline(P, n), sec, size=lambda t: (w * f(t), d * f(t) ** 0.7), up=up, twist=twist)
def ball(r, nu=12, nv=8, c=(0, 0, 0)):
    r = np.ones(3) * r; return grid(nu, nv, lambda u, v: np.stack([np.sin(u * 2 * np.pi) * np.sin(v * np.pi) * r[0], np.cos(v * np.pi) * r[1], np.cos(u * 2 * np.pi) * np.sin(v * np.pi) * r[2]], 1) + np.array(c), scale=(0.2, 0.1)).weld(1e-6)
def lathe(prof, n=20, sx=1, sz=1, a0=0, a1=1, fold=None):
    """Tiện tròn quanh trục y. prof: [(bán kính, y)]. fold(góc, y) nhân vào bán kính"""
    P = np.array(prof, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    def f(u, v): j = np.rint(v * (len(P) - 1)).astype(int); a = (a0 + (a1 - a0) * u) * 2 * np.pi; r = P[j, 0] * (1 if fold is None else fold(a, P[j, 1])); return np.stack([np.sin(a) * r * sx, P[j, 1], np.cos(a) * r * sz], 1)
    m = grid(n, len(P) - 1, f, loop=(a0 == 0 and a1 == 1)); m.uv = np.stack([m.uv[:, 0] * (a1 - a0) * 2 * np.pi * P[:, 0].mean(), np.repeat(L, len(m.V) // len(P))], 1); return m
