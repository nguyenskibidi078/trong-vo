"""Phần chung của các tướng: thân người, đầu, tay chân, giáp váy. Số đo tính theo khổ người của từng tướng"""
import numpy as np
from kit import *
import body as BD, kit
x, y, z = 0, 1, 2
def rib(o, d, L, bend, n=4): d = unit(np.array(d, float)); b = np.array(bend, float); return [np.array(o) + d * L * t + b * L * t * t for t in np.linspace(0, 1, n)]
ip = lambda t, K: np.interp(t, *zip(*K))
SEC4 = [(-1, 0), (0, 1), (1, 0), (0, -1)]

class Hero:
    def __init__(s, targets, S, fat, mark=0.86):
        B = BD.build(targets, S, fat); s.B, s.S, s.names, s.palm = B, S, B['names'], B['palm']; s.ix = {n: i for i, n in enumerate(s.names)}; s.rest = {k: list(v) for k, v in B['rest'].items()}
        s.skin = M(B['V'], [B['F'][i] for i in B['G']['body']], None, B['W']).compact(); s.eye = B['V'][sorted({i for k in B['G']['helper-l-eye'] for i in B['F'][k]})].mean(0); s.out, s.ex, s.chains, s.meta = [], {}, [], {}
        s.h = S['hip']; s.sy = s.h + S['shoulderY']; s.HY = s.rest['head'][0][1]; s.HB = A(0, s.HY, 0); s.ky = s.h - 0.02 - S['thigh']; s.sx = S['shoulder']
        kit.REF[:] = [(A(0, s.h - 0.02, 0), A(0, s.HY, -0.01)), (A(0, s.HY, -0.01), A(0, s.HY + 0.2, 0)), *[(np.array(s.rest[k][0]) * A(q, 1, 1), np.array(s.rest[k][1]) * A(q, 1, 1)) for k in ('armL', 'foreL', 'handL', 'thighL', 'shinL', 'footL') for q in (1, -1)]]
        s.torso = s.part((s.wt('hips', 'spine', 'chest', 'clavL', 'clavR', 'neck', 'thighL', 'thighR', 'armTL', 'armTR') > 0.6) & (s.skin.V[:, y] > s.h - 0.15) & (s.skin.V[:, y] < s.sy + 0.19)); s.soft = s.torso.smooth(10, 0.6)
        V = s.skin.V; hd = s.wt('head') > 0.6; s.HF = V[hd & (V[:, z] > 0.02)]; s.top = V[:, y].max(); s.sc = A(0, s.top - 0.105, -0.004); s.HV = V[hd & (V[:, y] > s.sc[1] - 0.13)] - s.sc; s.HU = unit(s.HV); s.skull = s.part(hd & (V[:, y] > s.sc[1] - 0.11))
        s.a1 = np.array(s.rest['armL'][0]); s.e1, s.w1 = [np.array(q) for q in s.rest['foreL']]; s.fa = BD.frame(*[np.array(q) for q in s.rest['armL']], A(0, 0, 1)); s.ff = BD.frame(s.e1, s.w1, A(0, 0, 1)); s.L2 = np.linalg.norm(s.w1 - s.e1); s.L1 = np.linalg.norm(s.e1 - s.a1)
        s.t1, s.k1 = [np.array(q) for q in s.rest['thighL']]; s.ft = BD.frame(s.t1, s.k1, A(0, 0, 1)); s.f1 = np.array(s.rest['shinL'][1]); s.fs = BD.frame(s.k1, s.f1, A(0, 0, 1)); s.O = A(1.5, 1.0, 0); s.ex['hold'] = (s.O, s.O + A(0, -0.3, 0))
    # --- tiện ích ---
    def wt(s, *b): return sum(s.skin.W[:, s.ix[q]] for q in b)
    def part(s, keep): return M(s.skin.V, [f for f in s.skin.F if keep[list(f)].all()], s.skin.uv, s.skin.W).compact()
    def add(s, n, m, mat, w, mirror=False, dens=1.0, **k): m = orient(m); s.out.append(dict(n=n, m=m, mat=mat, w=w, mirror=mirror, dens=dens, **k)); return m
    def cyl(s, m, ax=(0, 0), r=0.15): return M(m.V, m.F, np.stack([np.arctan2(m.V[:, 0] - ax[0], m.V[:, 2] - ax[1]) * r, -m.V[:, 1]], 1), m.W)
    def half(s, m): return m.clip(lambda V: V[:, 0] + 1e-9)
    def Y(s, v): return s.h + (v - 1.0) * s.S['shoulderY'] / 0.53  # đổi độ cao trên thân mẫu sang khổ người này
    def front(s, x0, y0, back=False, S=None): V = (S or s.soft).V; g = V[:, z] * (-1 if back else 1); return V[(((V[:, x] - x0) ** 2 + (V[:, y] - y0) ** 2) + (g < 0.02) * 9).argmin()].copy()
    def face(s, px, py): return s.HF[np.argsort((s.HF[:, x] - px) ** 2 + (s.HF[:, y] - py) ** 2)[:3], z].max()
    def hr(s, d, k=1.0): q = unit(np.array(d, float)); return s.sc + q * np.linalg.norm(s.HV[np.argsort(-(s.HU @ q))[:4]], axis=1).mean() * k  # điểm trên da đầu theo hướng d
    def girth(s, yy):  # nửa bề ngang, trước, sau của thân ở độ cao yy
        V = s.soft.V; m = (np.abs(V[:, y] - yy) < 0.022) & (np.abs(V[:, x]) < s.sx * 1.1); Q = V[m]; return np.abs(Q[:, x]).max(), Q[:, z].max(), Q[:, z].min()
    def ring(s, yy, out=0.0):  # hàm góc -> điểm quanh thân; góc 0 là chính diện
        rx, zf, zb = s.girth(yy); c, r = (zf + zb) / 2, (zf - zb) / 2; return lambda a, o=0.0, dy=0.0: np.stack([np.sin(a) * (rx + out + o), np.full_like(a, yy) + dy, c + np.cos(a) * (r + out + o)], 1)
    # --- đầu ---
    def eyes(s, r=0.0172): s.add('eye', ball((r, r * 0.96, r), 12, 8, s.eye), 'eye', 'head', mirror=True, dens=1.5)
    def brow(s, mat='hair', k=1.0, pts=((-0.022, 0.0175, 0.002), (-0.006, 0.0245, 0.0025), (0.013, 0.0305, 0.002), (0.034, 0.0265, -0.001))):
        P = [A(s.eye[0] + a, s.eye[1] + b, s.face(s.eye[0] + a, s.eye[1] + b) + c) for a, b, c in pts]; s.add('brow', lock(P, 0.0058 * k, 0.0036 * k, 5, up=(0, 0.2, 1), sides=5, tip=0.1), mat, 'head', mirror=True)
    def headskin(s, HL, low=None, dens=2.3):
        yy = s.HY - 0.105 if low is None else low; head = s.part((s.wt('head', 'neck', 'chest') > 0.5) & (s.skin.V[:, y] > yy) & (np.abs(s.skin.V[:, x]) < 0.125)); s.add('head', head.clip(lambda V: np.minimum(0.022 - HL(V), V[:, z] + 0.075 + 9 * (V[:, y] > s.HY))), 'skin', 'body', dens=dens, lod=0.45)
    def scalp(s, HL, mat='hair', d=0.006): s.add('scalp', s.cyl(s.skull.clip(HL).smooth(3).inflate(d)), mat, 'head', dens=0.6, lod=0.3)
    def band(s, y0, hh, out, front=0.0, mat='lacquer', trimm='gold', name='band', drop=0.10):  # đai quanh trán
        BY = lambda V: s.sc[1] + y0 + drop * (V[:, z] - 0.09) * (V[:, z] < 0.09); BH = lambda V: hh + front * ss(0.050, 0.0, np.abs(V[:, x])) * (V[:, z] > 0); m = s.skull.smooth(6).clip(lambda V: np.minimum(BY(V) + BH(V) - V[:, y], V[:, y] - (BY(V) - hh - 0.4 * front * ss(0.03, 0.0, np.abs(V[:, x])) * (V[:, z] > 0)))).inflate(out)
        s.add(name, s.cyl(m.rim(0.008), (0, 0), 0.1), mat, 'head', dens=1.3, lod=0.5); s.add(name + 'T', trim(m, 0.0046, 0.018, 5, 0.0), trimm, 'head'); return m
    # --- thân ---
    def shell(s, name, fn, d, mat, trimm=None, tr=0.0085, dens=1.1, mirror=False, thick=0.014, smooth=0, lod=0.5, pick=None, src=None):  # mảnh giáp cắt ra từ thân, phồng lên d
        m = src or s.soft; m = s.half(m) if mirror else m; m = m.clip(fn); m = m.smooth(smooth) if smooth else m; m = m.inflate(d(m.V) if callable(d) else d); s.add(name, s.cyl(m.rim(thick)), mat, 'body', mirror=mirror, dens=dens, lod=lod)
        if trimm: s.add(name + 'T', trim(m, tr, 0.028, 5, 0.002, pick=pick), trimm, 'body', mirror=mirror, dens=0.8)
        return m
    def belt(s, name, yy, hh, out, mat, trimm=None, bul=0.004, wob=0.0, w=None, tr=0.0055, dens=0.8, n=30, dip=0.0):
        f = s.ring(yy); w = w or ('mix', {'hips': 0.75, 'spine': 0.25}); m = grid(n, 7 if wob else 2, lambda u, v: f(u * 2 * np.pi, out + bul * np.sin(v * np.pi) + wob * np.sin(v * 9 + 3 * np.sin(u * 12.566)), -(v - 0.5) * hh - dip * np.cos(u * 2 * np.pi)), loop=True, scale=(1.1, hh)); s.add(name, m, mat, w, dens=dens)
        if trimm: s.add(name + 'T', trim(m, tr, 0.034, 5, 0.0), trimm, w, dens=0.7)
        return f
    def plate(s, name, ang, y0, L, w0, w1, mat, trimm=None, out=0.022, flare=0.10, curve=0.5, tip=None, layers=1, step=0.55, dens=0.95, tr=0.0068, thick=0.010, mirror=None, stiff=120, r=0.115, nu=8, nv=6, wmax=1.0):
        """Phiến giáp váy cứng, treo ở đai, mỗi phiến một xương, đùi đẩy tới đâu bật tới đó. ang: độ, 0 là chính diện, dương là bên trái"""
        q = np.radians(ang); f = s.ring(y0); c = f(np.array([q]), out)[0]; e = 1e-3; tx = unit(f(np.array([q + e]), out)[0] - f(np.array([q - e]), out)[0]); n0 = unit(np.cross(A(0, 1, 0), tx) * -1); n0 = n0 if n0 @ (c * A(1, 0, 1)) > 0 else -n0; mirror = (0 < ang < 180) if mirror is None else mirror; bone = name + ('L' if mirror else ''); last = None
        for k in range(layers):
            l = L * (1 - step * (layers - 1 - k) / max(1, layers - 1) * 1.0) if layers > 1 else L; o_ = 0.010 * (layers - 1 - k)
            def g(u, v, l=l, o_=o_): sx = (u - 0.5) * 2; hw = (w0 + (w1 - w0) * v ** 0.8) / 2; b = 0.0 if tip is None else tip(sx); return c + tx * (sx * hw)[:, None] + n0 * (o_ + flare * v ** 1.15 - curve * hw * sx ** 2)[:, None] + np.stack([0 * u, -(l + b) * v, 0 * u], 1)
            m = grid(nu, nv, g, scale=(max(w0, w1), l)); s.add(f'{name}{k}', m.rim(thick), mat if isinstance(mat, str) else mat[k], bone, mirror=mirror, dens=dens)
            if trimm: s.add(f'{name}T{k}', trim(m, tr, 0.030, 5, 0.002), trimm, bone, mirror=mirror, dens=0.75)
            last = (m, g)
        for sd, sg in ((('L', 1), ('R', -1)) if mirror else (('', 1),)):
            a = c * A(sg, 1, 1); b = (c + n0 * flare * 0.9 + A(0, -L, 0)) * A(sg, 1, 1); s.ex[name + sd] = (a, b); s.chains.append(dict(parent='hips', names=[name + sd], stiff=[stiff], drag=9, grav=5, out=1, r=r, w=round((w0 + w1) / 4 * 0.8, 3)))
        return c, tx, n0, last
    def chain(s, parent, names, pts, stiff, drag=5.5, grav=4, both=False, **k):  # dây mềm: tóc, dải lụa, vạt áo
        for sd, sg in ((('L', 1), ('R', -1)) if both else (('', 1),)):
            P = [np.array(p) * A(sg, 1, 1) for p in pts]
            for i, n in enumerate(names): s.ex[n + sd] = (P[i], P[i + 1])
            s.chains.append(dict(parent=parent + (sd if parent in ('fore', 'arm', 'foreT', 'hand', 'pau') else ''), names=[n + sd for n in names], stiff=stiff, drag=drag, grav=grav, **k))
    # --- tay ---
    def armskin(s, x0=None, mat='skin', dens=0.7, x1=0.9): V = s.skin.V; m = s.part((s.wt('armL', 'armTL', 'foreL', 'clavL', 'foreTL') > 0.55) & (V[:, x] > (x0 or s.sx + 0.005)) & (V[:, x] < x1) & (((V - s.e1) @ unit(s.w1 - s.e1)) < 0.09 * (mat == 'skin') + (mat != 'skin') * 0.3)); return s.add('arm', s.cyl(m), mat, 'body', mirror=True, dens=dens, lod=0.45)
    def arm_at(s, m, t): return m.at(s.fa, s.a1 + s.fa @ A(0, -s.L1 * t, 0))
    def fo(s, m): return m.at(s.ff, s.e1)
    WF = property(lambda s: ('chain0', 'foreL', 'foreTL', s.e1, s.w1))
    def bracer(s, prof, mat, trimm, cut=0.036, fold=None, dens=1.05, tr=0.0062, name='bracer', n=20):
        m = lathe(prof, n, 1, 1, fold=fold); r = prof[0][0]; m = m.clip(lambda V: cut * (V[:, x] / r * 0.6 - V[:, z] / r * 0.8) + 0.004 - V[:, y]) if cut else m; s.add(name, s.fo(m.rim(0.008)), mat, s.WF, mirror=True, dens=dens); s.add(name + 'T', s.fo(trim(m, tr, 0.024, 5, 0.001)), trimm, s.WF, mirror=True, dens=0.75)
    def hand(s, mat='skin', d=0.0, dens=1.0, lod=0.22): m = s.part((s.wt('handL', 'foreTL', 'fiAL', 'fiBL', 'thAL', 'thBL') > 0.6) & (((s.skin.V - s.w1) @ unit(s.w1 - s.e1)) > -0.035)); s.add('hand', m.inflate(d) if d else m, mat, 'body', mirror=True, dens=dens, lod=lod)
    # --- chân ---
    def pants(s, mat='trouser', y0=None, y1=None, puff=0.018, base=0.004, dens=0.6, fold=0.007, hem=None):
        V = s.skin.V; y0 = s.ky - 0.15 if y0 is None else y0; y1 = s.h + 0.055 if y1 is None else y1; m = s.half(s.part((s.wt('hips', 'thighL', 'thighR', 'shinL', 'shinR', 'spine') > 0.7) & (V[:, y] > y0) & (V[:, y] < y1 + 0.03)).clip(lambda V: y1 - V[:, y]).smooth(6)); f = lambda V: base + 0.012 * ss(s.h - 0.08, s.h - 0.20, V[:, y]) + puff * ss(s.h - 0.05, s.h - 0.40, V[:, y]) * ss(s.ky - 0.07, s.ky + 0.05, V[:, y]) + fold * np.sin(V[:, y] * 62 + 2.2 * np.sin(np.arctan2(V[:, x] - 0.12, V[:, z]) * 2 + V[:, y] * 9))
        m = m.inflate(f(m.V)); s.add('pants', s.cyl(m, (0.12, 0), 0.09), mat, 'body', mirror=True, dens=dens, lod=0.5)
        if hem: s.add('pantsT', trim(m, 0.0065, 0.026, 5, 0.0, pick=lambda c, V: c[1] < y0 + 0.06), hem, 'body', mirror=True, dens=0.7)
    def legskin(s, y0, y1, dens=0.7): V = s.skin.V; m = s.half(s.part((s.wt('hips', 'thighL', 'shinL', 'footL') > 0.6) & (V[:, y] > y0) & (V[:, y] < y1) & (V[:, x] > -0.01))); s.add('leg', s.cyl(m, (0.12, 0), 0.09), 'skin', 'body', mirror=True, dens=dens, lod=0.4)
    def calf(s): V = s.skin.V; return s.part((s.wt('shinL', 'footL', 'thighL') > 0.8) & (V[:, y] > 0.03) & (V[:, y] < s.ky + 0.09) & (V[:, x] > 0)).smooth(5)
    def greave(s, mat, trimm, d=0.017, flare=0.012, up=0.075, tr=0.0075, dens=1.0):
        c = s.calf(); m = c.inflate(d + flare * ss(s.ky - 0.15, s.ky - 0.05, c.V[:, y])).clip(lambda V: np.minimum(V[:, y] - (0.095 + 0.02 * (V[:, z] < -0.02)), s.ky - 0.075 + up * ss(0.0, 0.05, V[:, z]) - V[:, y])); s.add('greave', s.cyl(m.rim(0.010), (0.13, -0.01), 0.06), mat, 'shinL', mirror=True, dens=dens, lod=0.45); s.add('greaveT', trim(m, tr, 0.028, 5, 0.002), trimm, 'shinL', mirror=True, dens=0.75); return m
    def knee_at(s, m, dz=0.066): return m.at(None, (0.128, s.ky + 0.004, dz))
    def boot(s, mat, cap=None, curl=0.058, wide=0.0, point=0.0, dens=0.7, capz=0.085, ankle=None):
        fx, fz0, FL = 0.146, -0.088, 0.305 + point
        def bootf(d=0.0, t0=0.0): return lambda u, v: (lambda t, a: np.stack([fx + 0.012 * t + np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.75 * (ip(t, [(0, .022), (.06, .036), (.16, .043), (.35, .042), (.62, .054 + wide), (.82, .044 + wide - point * 0.15), (.94, .024 + wide * 0.6), (1, .006)]) + d), (lambda lo, hi: lo + (hi - lo) * (0.5 + 0.5 * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.8))(-0.006 + curl * ss(0.72, 1.0, t) ** 1.6 - d * 0.3, ip(t, [(0, .06), (.08, .105), (.22, .135), (.36, .118), (.55, .080), (.78, .058), (.92, .055 * (curl > 0.03) + 0.036 * (curl <= 0.03)), (1, curl)]) + d), fz0 + FL * t], 1))(t0 + (1 - t0) * v, u * 2 * np.pi)
        s.add('boot', grid(14, 11, bootf(), loop=True, scale=(0.24, 0.3)).weld(1e-6), mat, ('foot',), mirror=True, dens=dens); s.add('shaft', lathe([(0.050, 0.205), (0.047, 0.15), (0.050, 0.085)], 14, 1, 1.12).at(None, (0.139, 0, -0.026)), mat, 'body', mirror=True, dens=0.5)
        if cap: s.add('toecap', grid(14, 6, bootf(0.0045, 0.50), loop=True, scale=(0.24, 0.15)).weld(1e-6).clip(lambda V: V[:, z] - capz - 0.9 * np.abs(V[:, x] - 0.153)), cap, ('foot',), mirror=True, dens=0.8)
        if ankle: s.add('ankle', lathe([(0.052, 0.030), (0.061, 0.022), (0.061, -0.004), (0.054, -0.012)], 16, 1, 1.12).at(None, (0.139, 0.098, -0.024)), ankle, 'shinL', mirror=True, dens=0.6)
    # --- vai, vũ khí ---
    def pau_at(s, m, tilt=-34, dy=0.0, o=(0.012, 0.004, 0)): R = rot((0, 0, 1), tilt); return m.at(R, s.a1 + A(*o) + R @ A(0, dy, 0))
    def aw(s, n, m, mat, dens=0.8, w='hold', **k):  # mảnh hở quanh cán thì quay mặt ra xa trục cán
        if not m.ok and m.weld(1e-5).loops(): m = (m if (m.normals() * m.V * A(1, 0, 1)).sum() >= 0 else m.flip()).sure()
        return s.add(n, orient(m).at(None, s.O), mat, w, dens=dens, **k)
    def rings(s, name, ys, r, mat='gold', n=9, h=0.012, d=0.008):
        for k, yy in enumerate(ys): s.aw(f'{name}{k}', lathe([(r, yy + h), (r + d, yy + h * 0.6), (r + d, yy - h * 0.6), (r, yy - h)], n), mat, 0.6)
    def done(s, **pal):
        h, k1 = s.h, s.ky
        for sd, k in (('L', 1), ('R', -1)):
            m_ = lambda *v: A(v[0] * k, v[1], v[2]); s.ex.setdefault('knee' + sd, (m_(0.128, k1 + 0.001, 0.0), m_(0.128, k1 - 0.11, 0.0))); s.ex.setdefault('pau' + sd, (m_(s.sx, s.sy + 0.015, 0), m_(s.sx + 0.125, s.sy - 0.07, 0)))
        return dict(extra=s.ex, chains=s.chains, pieces=s.out, names=s.names, rest=s.rest, eye=s.eye, skin=s.skin, palm=s.palm, sc=s.sc, HY=s.HY, sy=s.sy, h=s.h, O=s.O, **s.meta, **pal)

def dome(R, t0, t1, sc_, wave=0.0, n=3, nu=22, nv=6, pw=1.0): return grid(nu, nv, lambda u, v: (lambda a, t: np.stack([np.sin(a) * np.sin(t) * R * sc_[0], np.cos(t) * R * sc_[1], np.cos(a) * np.sin(t) * R * sc_[2]], 1))(u * 2 * np.pi, t0 + (t1 - t0) * v ** pw * (1 + wave * np.cos(u * 2 * np.pi * n))), loop=True, scale=(0.9, 0.16))
def rock(P, n=1): return P
def octa(rx, ry, rz, c=(0, 0, 0)): V = A(1, 1, 1) * np.array([(rx, 0, 0), (-rx, 0, 0), (0, ry, 0), (0, -ry, 0), (0, 0, rz), (0, 0, -rz)]); F = [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)]; m = M(V + np.array(c), F, V[:, :2] * 0.7 + 0.3 * V[:, [2, 2]]); return m
def flatmesh(m):  # tách đỉnh theo mặt để mặt đẽo phẳng, sắc cạnh
    V, F, uv, W = [], [], [], []
    for f in m.F: F.append(tuple(range(len(V), len(V) + len(f)))); V += [m.V[i] for i in f]; uv += [m.uv[i] for i in f]; W += [] if m.W is None else [m.W[i] for i in f]
    return M(V, F, uv, np.array(W) if W else None).sure(m.ok)
def blade2(E, S_, prof, th, n, tw=None):  # lưỡi hai mặt giữa mép E và sống S_. prof: [(u, bề dày)]
    out = None; E, S_ = np.array(E), np.array(S_); n = len(E) - 1
    for sd in (1, -1):
        def f(u, v, sd=sd): i = np.minimum((v * n).astype(int), n - 1); q = (v * n - i)[:, None]; a = S_[i] * (1 - q) + S_[i + 1] * q; b = E[i] * (1 - q) + E[i + 1] * q; p = a + (b - a) * u[:, None]; p[:, 2] = p[:, 2] + sd * np.interp(u, *zip(*prof)) * th * (1 if tw is None else np.interp(v, *zip(*tw))); return p
        g = grid(len(prof) - 1 if len(prof) > 5 else 6, n, f, scale=(1, 1)); g = g if sd > 0 else g.flip(); out = g.sure() if out is None else (out + g.sure())
    return (out if (np.sign(out.V[:, 2]) * out.normals()[:, 2]).sum() > 0 else out.flip()).sure()

def peak(c, r, h, lean=(0, 0), n=6, seed=1, rows=(0.0, 0.30, 0.62, 0.86), jit=0.16, tip=0.10):  # chóp núi đẽo: c chân núi, lean ngọn ngả đi đâu
    g = np.random.default_rng(seed); V, F = [], []; c = np.array(c, float); ph = g.uniform(0, 6)
    for j, t in enumerate(rows):
        for i in range(n): a = ph + (i + 0.5 * (j % 2) + g.uniform(-0.2, 0.2)) / n * 2 * np.pi; q = r * (1 - t) ** 0.85 * (1 + g.uniform(-jit, jit)); V.append(c + A(np.cos(a) * q + lean[0] * h * t, h * (t + g.uniform(-0.03, 0.03) * (j > 0)), np.sin(a) * q + lean[1] * h * t))
    V.append(c + A(lean[0] * h, h, lean[1] * h)); m = len(rows)
    for j in range(m - 1):
        for i in range(n): a, b, d, e = j * n + i, j * n + (i + 1) % n, (j + 1) * n + i, (j + 1) * n + (i + 1) % n; F += [(a, d, b), (b, d, e)] if j % 2 == 0 else [(a, d, e), (a, e, b)]
    F += [((m - 1) * n + i, m * n, (m - 1) * n + (i + 1) % n) for i in range(n)]; V = np.array(V); o = M(V, F, np.stack([V[:, 0] + V[:, 2], -V[:, 1]], 1)); s_ = 0.0
    for f in o.F: p = o.V[list(f)]; q = p.mean(0) - c; s_ += np.cross(p[1] - p[0], p[2] - p[0]) @ (q * A(1, 0.2, 1))
    return flatmesh(o if s_ > 0 else o.flip()).sure()
def boulder(c, r, seed=1, k=0.16):  # tảng đá: cầu ít mặt, lồi lõm
    g = np.random.default_rng(seed); b = ball((1, 1, 1), 8, 5); q = 1 + g.uniform(-k, k, len(b.V)); m = M(b.V * q[:, None] * np.array(r, float) + np.array(c, float), b.F, b.uv); return flatmesh(orient(m)).sure()
