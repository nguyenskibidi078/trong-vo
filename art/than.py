"""Thân người lấy lại từ lưới đã nướng của tướng cũ (thân Thiên Lôi, đầu Thánh Gióng), trả về đúng khuôn của body.build nên mọi hàm nặn trong common.py dùng được mà không cần dữ liệu MakeHuman"""
import os, numpy as np
from kit import *
from cu import Cu
import luoi

def build(gay=(.95, .90, .92)):  # gay: thân, tay, cẳng tay thon lại bao nhiêu
    s, g = Cu('loi'), Cu('giong'); ten = s.names; n0 = len(ten); P = []  # [(đỉnh, mặt, trọng số)]
    def lay(c, ids, dy=0.0):
        ids = np.atleast_1d(ids); q = np.isin(c.LF, ids); u, i = np.unique(c.I[q], return_inverse=True); i = i.reshape(-1, 3); W = c.D['W'][u]; w = np.zeros((len(u), n0))
        for j, b in enumerate(c.bones):
            k = 'head' if b in ('jaw', 'browL', 'browR', 'lidL', 'lidR') else b
            if k in ten: w[:, ten.index(k)] += W[:, j]
        return M(c.V[u] + A(0, dy, 0), i, c.T[u], w / np.maximum(w.sum(1, keepdims=True), 1e-6)).sure()
    def guong(m):
        o = m.mirror(); w = m.W; o.W = w.copy()
        for j, b in enumerate(ten):
            if b.endswith('L'): k = ten.index(b[:-1] + 'R'); o.W[:, j], o.W[:, k] = w[:, k], w[:, j]
        return o
    def thon(m):  # co ngang quanh trục thân và trục tay
        V, W, r = m.V.copy(), m.W, s.rest; wt = sum(W[:, ten.index(k)] for k in ('hips', 'spine', 'chest')); k = 1 - (1 - gay[0]) * wt * ss(1.55, 1.40, V[:, 1]); V[:, 0] *= k; V[:, 2] *= k
        for b, t, q in (('armL', 'armTL', gay[1]), ('foreL', 'foreTL', gay[2])):
            a, e = r[b]; d = unit(e - a); v = V - a; c = a + np.outer(v @ d, d); w = (W[:, ten.index(b)] + W[:, ten.index(t)])[:, None]; V = V + (c - V) * (1 - q) * w
        return M(V, m.F, m.uv, W).sure()
    dy = s.rest['head'][0][1] - g.rest['head'][0][1]; tay = thon(lay(s, 98)).weld(3e-4); ban = lay(s, 107).weld(3e-4); than = thon(lay(s, 0)).weld(3e-4); dau = lay(g, 17, dy).weld(3e-4); so = lay(g, 13, dy).weld(3e-4); so = so.inflate(-.006); quan = lay(s, 38).weld(3e-4); quan = quan.inflate(-.016)
    k1, f1 = s.rest['shinL']
    def ong(u, v): a = u * 2 * np.pi; t = np.interp(v, [0, .10, .32, .55, .85, 1], [.064, .062, .070, .062, .043, .044]); c = k1 + np.outer(v * 1.04 - .02, f1 - k1); return c + np.stack([np.sin(a) * t, 0 * a, np.cos(a) * t * 1.08 - .016 * np.sin(np.pi * np.clip(v * 1.5, 0, 1))], 1)
    chan = grid(16, 14, ong, loop=True, scale=(.4, .45)).weld(1e-5); w = np.zeros((len(chan.V), n0)); w[:, ten.index('shinL')] = 1; chan.W = w; chan = orient(chan); chan.sure()
    V, F, W = [], [], []; n = 0
    for m in (than, tay, guong(tay), ban, guong(ban), dau, so, quan, guong(quan), chan, guong(chan)): V.append(m.V); F += [tuple(i + n for i in f) for f in m.F]; W.append(m.W); n += len(m.V)
    mat_ = lay(g, 64, dy); V.append(mat_.V); W.append(mat_.W); nb = len(F); F += [tuple(i + n for i in f) for f in mat_.F]; V, W = np.vstack(V), np.vstack(W); rest = {k: (v[0], v[1]) for k, v in s.rest.items()}
    return dict(V=V, F=F, G={'body': range(nb), 'helper-l-eye': range(nb, len(F))}, W=W, names=ten, rest=rest, palm={k: np.array(v) for k, v in s.H['palm'].items()}, mieng=(g, 17, dy), than=than)
