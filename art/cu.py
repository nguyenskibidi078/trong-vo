"""Làm trang phục từ lưới có sẵn của một tướng: lấy lại từng mảnh (đúng xương, đúng dáng đòn), tô chất mới, bỏ mảnh thừa, nặn thêm mảnh.
Xem số hiệu các mảnh: python cu.py <mã tướng>"""
import os, sys, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from kit import *
import kit, luoi
DAY = os.path.dirname(os.path.abspath(__file__))

def tach(D):  # số hiệu không đổi chừng nào tệp .bin còn nguyên
    V, I = D['V'], D['I']; sym = np.arange(len(V)) < D['mv']; _, k = np.unique(np.round(V / 2e-4).astype(int), axis=0, return_inverse=True); _, k = np.unique(k.ravel() * 2 + sym, return_inverse=True); k = k.ravel(); e = np.r_[k[I[:, :2]], k[I[:, 1:]]]; n = k.max() + 1
    return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1][k], sym

class Cu:
    def __init__(s, hero):
        D = s.D = luoi.doc(f'{DAY}/../assets/tuong/{hero}.bin'); s.L, s.sym = tach(D); s.H, s.V, s.T, s.I = D['H'], D['V'], D['T'], D['I']; s.names = list(s.H['rest']); s.bones = s.H['bones']; s.out = []; s.used = set()
        s.extra = {k: [np.array(a), np.array(b)] for k, (a, b) in s.H['extra'].items()}; s.rest = {k: [np.array(a), np.array(b)] for k, (a, b) in s.H['rest'].items()}; r = s.rest; h0, h1 = r['head']
        kit.REF[:] = [(A(0, .98, 0), A(0, h0[1], -.01)), (A(0, h0[1], -.01), A(0, h0[1] + .2, 0)), *[(r[k][0] * A(q, 1, 1), r[k][1] * A(q, 1, 1)) for k in ('armL', 'foreL', 'handL', 'thighL', 'shinL', 'footL') for q in (1, -1)]]
        s.LF = s.L[s.I[:, 0]]; s.n = s.L.max() + 1
    def add(s, n, m, mat, w, mirror=False, dens=1.0, **k): m = orient(m); s.out.append(dict(n=n, m=m, mat=mat, w=w, mirror=mirror, dens=dens, **{'crease': 100, **k})); return m
    def lay(s, ids):
        ids = np.atleast_1d(ids); q = np.isin(s.LF, ids); u, i = np.unique(s.I[q], return_inverse=True); i = i.reshape(-1, 3); m = M(s.V[u], i, s.T[u] * 1.0).sure(); W = s.D['W'][u]; tree = cKDTree(s.V[u])
        return m, lambda P: (lambda k: {b: W[k, j] for j, b in enumerate(s.bones) if W[:, j].any()})(tree.query(P)[1])
    def cu(s, n, ids, mat, dens=1.0, ax=None, r=.15, smart=True, f=None, crease=48, cut=78, w=None):  # ax: trải hoa văn quanh trục đứng; f: bẻ lại hình, giữ trọng số cũ
        ids = np.atleast_1d(ids); s.used |= set(ids.tolist()); m, w0 = s.lay(ids); sy = bool(s.sym[np.isin(s.L, ids)][0]); uv = m.uv if ax is None else np.stack([np.arctan2(m.V[:, 0] - ax[0], m.V[:, 2] - ax[1]) * r, -m.V[:, 1]], 1)
        _, a, b = np.unique(np.c_[np.round(m.V, 5), np.round(uv, 4)], axis=0, return_index=True, return_inverse=True); b = b.ravel(); F = [tuple(b[list(g)]) for g in m.F]; V0 = m.V[a]; F = [g for g in F if len(set(g)) == 3]
        if f: V1 = f(V0.copy()); t = cKDTree(V1); t0 = V0; g0 = w0; w0 = lambda P: g0(t0[t.query(P)[1]])
        else: V1 = V0
        m = M(V1, F, uv[a]).sure(); s.out.append(dict(n=n, m=m, mat=mat, w=w or w0, mirror=sy, dens=dens, crease=crease if smart else 110, cut=cut, uv='smart' if smart else 'pat')); return m
    def mat(s, i):  # mặt: tách da mặt với lòng miệng (các mặt dồn về một điểm ảnh tối)
        m, w = s.lay(i); s.used.add(i); d = np.round(m.uv, 4); _, inv, ct = np.unique(d, axis=0, return_inverse=True, return_counts=True); inn = ct[inv.ravel()] > 20; A_ = [g for g in m.F if not inn[list(g)].all()]; B_ = [g for g in m.F if inn[list(g)].all()]
        def piece(F): _, a, b = np.unique(np.round(m.V, 5), axis=0, return_index=True, return_inverse=True); b = b.ravel(); return M(m.V[a], [tuple(b[list(g)]) for g in F if len(set(b[list(g)])) == 3], m.uv[a]).compact().sure()
        s.out.append(dict(n='head', m=piece(A_), mat='skin', w=w, mirror=False, dens=2.2, uv='smart', crease=180))
        if B_: s.out.append(dict(n='mieng', m=piece(B_), mat='mieng', w=w, mirror=False, dens=.15, uv='smart', crease=180))
    def con(s, bo=()):  # mảnh chưa dùng tới
        return [i for i in range(s.n) if i not in s.used and i not in bo]
    def ve(s, eye, pal, skinids=None, **k):
        W = s.D['W'][:, :len(s.names)]; q = W.sum(1) > .5 if skinids is None else np.isin(s.L, skinids); W = W / np.maximum(W.sum(1, keepdims=True), 1e-6)
        return dict(q3=(78, 74, 72), extra={k: (a, b) for k, (a, b) in s.extra.items()}, pieces=s.out, names=s.names, rest=s.rest, eye=eye, skin=M(s.V[q], [(0, 1, 2)], None, W[q]), palm={k: np.array(v) for k, v in s.H['palm'].items()}, HY=s.rest['head'][0][1], h=s.rest['hips'][0][1], sy=s.rest['armL'][0][1], pal=pal, **({'chains': s.H['chains']} if s.H.get('chains') else {}), **k)

if __name__ == '__main__':
    from PIL import Image
    h = sys.argv[1]; s = Cu(h); f = f'{DAY}/../assets/tuong/{h}-'; mau, chat = [np.asarray(Image.open(f + k + '.webp').convert('RGB')) / 255. for k in ('mau', 'chat')]
    uv = np.clip(s.T, 0, 1); px = lambda im: im[np.minimum((uv[:, 1] * im.shape[0]).astype(int), im.shape[0] - 1), np.minimum((uv[:, 0] * im.shape[1]).astype(int), im.shape[1] - 1)]; c, k = px(mau), px(chat); W = s.D['W']
    cnt = np.bincount(s.LF, minlength=s.n)
    for i in np.argsort(-cnt):
        q = s.L == i; w = W[q].mean(0); b = np.argsort(-w)[:2]; lo, hi = s.V[q].min(0), s.V[q].max(0)
        print(i, f't{cnt[i]}', 'S' if s.sym[q][0] else '.', *(f'{a:.2f}:{b_:.2f}' for a, b_ in zip(lo, hi)), ' '.join(f'{s.bones[j]}{w[j]:.1f}' for j in b if w[j] > .08), 'rgb', *(c[q].mean(0) * 255).astype(int), 'kl', *(k[q].mean(0) * 100).astype(int))
    print('chains' , s.H.get('chains'), s.n)
