"""Cho mặt cử động: thêm xương hàm, mày, mí mắt vào lưới đã nướng, tô tối lòng miệng và gắn hai hàm răng. Thân gốc vốn có sẵn khoang miệng, chỉ là chưa ai mở ra.
Chạy sau bake.py: python art/mat.py loi assets/tuong  (chạy lại nhiều lần cũng ra như một lần)"""
import sys, numpy as np
from PIL import Image
from luoi import doc, ghi, manh
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# khe: chỗ hai môi chạm nhau so với gốc xương đầu; ham: những mảnh râu, nanh đi theo hàm dưới nằm thấp hơn mức này; day: dây râu gắn vào hàm
FACE = dict(loi=dict(khe=-.0376, ham=-.020), thuy=dict(khe=-.0397, ham=-.03), son=dict(khe=-.0390, ham=-.02, day='brd'), giong=dict(khe=-.0379, ham=-.03), hoa=dict(khe=-.0355, ham=-.03), cao=dict(khe=-.0376, ham=-.02, day='brd'), ly=dict(khe=-.0368, ham=-.03), lac=dict(khe=-.0376, ham=-.02))
XUONG = ['jaw', 'browL', 'browR', 'lidL', 'lidR']

def mau_gan(D, id, want, dark=False):  # một điểm trên tấm ảnh có màu gần với màu cần, không tự sáng
    c = np.asarray(Image.open(f'{D}/{id}-mau.webp').convert('RGB'), float) / 255; e = np.asarray(Image.open(f'{D}/{id}-noi.webp').convert('RGB').resize(c.shape[1::-1]), float)[..., 2] / 255
    d = np.abs(c - np.array(want)).sum(-1) + 6 * e; k = 9; q = np.stack([np.roll(d, (i, j), (0, 1)) for i in (-k // 2, 0, k // 2) for j in (-k // 2, 0, k // 2)]).max(0); q[:12] = q[-12:] = 9; q[:, :12] = q[:, -12:] = 9; i = np.unravel_index(q.argmin(), q.shape); print('  màu', c[i].round(2), 'cần', want); return np.array([(i[1] + .5) / c.shape[1], (i[0] + .5) / c.shape[0]])

def lam(id, D):
    f = f'{D}/{id}.bin'; M = doc(f); H, K = M['H'], FACE[id]; b = H['bones']
    if 'jaw' in b: return print(id, 'đã có mặt cử động, bỏ qua')
    V, W, I, N, T = M['V'], M['W'], M['I'], M['N'], M['T']; hd = b.index('head'); O = np.array(H['rest']['head'][0]) * [0, 1, 0]; Q = V - O; comp = manh(V, I); sym = np.arange(len(V)) < M['mv']; km = K['khe']; W = np.c_[W, np.zeros((len(V), 5))]; J, BL, LL = len(b), len(b) + 1, len(b) + 3
    face = max(np.unique(comp), key=lambda k: ((comp == k) & (np.abs(Q[:, 1]) < .12) & (Q[:, 2] > .08) & (np.abs(Q[:, 0]) < .05) & (W[:, hd] > .5)).sum()); s = comp == face
    # ---------- Hàm: môi nào thuộc nửa trên, nửa dưới thì lần theo lưới, vì hai môi chồm qua nhau chừng một milimét ----------
    _, wd = np.unique(np.round(V, 4), axis=0, return_inverse=True); wd = wd.ravel(); near = s & (np.abs(Q[:, 0]) < .034) & (Q[:, 2] > .075) & (np.abs(Q[:, 1] - km) < .035); tri = I[near[I].all(1)]; e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); L = np.linalg.norm(V[e[:, 0]] - V[e[:, 1]], axis=1) + 1e-6; n = wd.max() + 1; G = coo_matrix((L, (wd[e[:, 0]], wd[e[:, 1]])), (n, n)).tocsr()
    up = np.unique(wd[near & (Q[:, 1] > km + .007)]); lo = np.unique(wd[near & (Q[:, 1] < km - .007)]); du = dijkstra(G, False, up, min_only=True)[wd]; dl = dijkstra(G, False, lo, min_only=True)[wd]; low = np.where(near, dl < du, Q[:, 1] < km)
    hy, hz = .012, .030; line = hy + (km - hy) * (Q[:, 2] - hz) / (.118 - hz); soft = ss(-.004, .026, line - Q[:, 1]) * ss(hz - .03, hz + .035, Q[:, 2]); sharp = ss(.031, .020, np.abs(Q[:, 0])) * ss(.075, .095, Q[:, 2]); wj = (sharp * low + (1 - sharp) * soft) * ss(-.112, -.085, Q[:, 1]); k = s & (W[:, hd] > .01); W[k, J] = W[k, hd] * wj[k]; W[k, hd] -= W[k, J]
    for c in np.unique(comp[W[:, hd] > .9]):  # râu, nanh: cả mảnh đi theo hàm
        q = comp == c; y0, y1 = Q[q, 1].min(), Q[q, 1].max()
        if c != face and (Q[q, 1].mean() < K['ham'] and y1 < .012 and Q[q, 2].mean() > .10 or (y1 - y0 < .045 and y0 < km + .001 and y1 < .0 and Q[q, 2].min() > .12)): W[q, J] = W[q, hd]; W[q, hd] = 0; print('  theo hàm', c, q.sum())
    # ---------- Mắt, mày ----------
    eye = None
    for c in np.unique(comp[W[:, hd] > .9]):
        q = Q[comp == c]; r = np.ptp(q, 0)
        if sym[comp == c].all() and (np.abs(r - r.mean()) < .003).all() and .024 < r.mean() < .042 and q[:, 2].mean() > .06: eye = q.mean(0) if eye is None or q.mean(0)[2] > eye[2] else eye
    if eye is None: k = Q[s & (Q[:, 1] > .03)]; eye = np.array([.036, .05, .108]); print('  không thấy tròng mắt, dùng số mẫu')
    print('  mắt', eye.round(3)); 
    for sg, c0 in ((1, 0), (-1, 1)):
        E_ = eye * [sg, 1, 1]; d = Q - E_; r = np.linalg.norm(d, axis=1); w = ss(.0285, .0215, r) * ss(-.004, .003, d[:, 1]) * ss(-.004, .006, d[:, 2]) * s; W[:, LL + c0] = W[:, hd] * w; W[:, hd] -= W[:, LL + c0]
        by = eye[1] + .026; w = np.exp(-((Q[:, 1] - by) / .013) ** 2) * ss(-.004, .006, sg * Q[:, 0]) * ss(.075, .055, np.abs(Q[:, 0])) * ss(.05, .085, Q[:, 2]) * s * .8; W[:, BL + c0] = W[:, hd] * w; W[:, hd] -= W[:, BL + c0]
    for c in np.unique(comp[sym & (W[:, hd] > .9)]):
        q = comp == c; m = Q[q].mean(0); r = np.ptp(Q[q], 0)
        if .012 < m[1] - eye[1] < .062 and m[2] > .09 and r[1] < .065 and r[0] < .10 and m[0] < .075: W[q, BL] = W[q, hd]; W[q, hd] = 0; print('  mày', c, q.sum())
    # ---------- Lòng miệng tối, răng ----------
    mid = np.array([0, km + .004, .072]); inn = s & (np.einsum('ij,ij->i', N, mid - Q) > 0) & (np.abs(Q[:, 0]) < .05) & (Q[:, 1] > -.085) & (Q[:, 1] < .035) & (Q[:, 2] < .126) & (Q[:, 2] > .0)
    dark = mau_gan(D, id, (.10, .035, .04)); bone = mau_gan(D, id, (.86, .82, .70)); t = inn[I].all(1); u, iv = np.unique(I[t], return_inverse=True); n0 = len(V); I = I.copy(); I[t] = (n0 + iv).reshape(-1, 3); V = np.r_[V, V[u]]; N = np.r_[N, N[u]]; T = np.r_[T, np.repeat(dark[None], len(u), 0)]; W = np.r_[W, W[u]]; sym = np.r_[sym, np.zeros(len(u), bool)]; print('  lòng miệng', t.sum(), 'mặt')
    zl = Q[near & (np.abs(Q[:, 0]) < .004), 2].max()
    for top in (1, 0):  # mỗi hàm một dải răng cong, chân răng dày, ngọn khía răng cưa cho khỏi thành một tấm phẳng
        nu = 14; a = np.linspace(-1.15, 1.15, nu + 1); x = np.sin(a) * .0235; z = zl - .0165 - (1 - np.cos(a)) * .030; g = 1 if top else -1; yb = km + g * .0125; yt = np.full(nu + 1, km + g * .0015) + g * .0018 * (np.arange(nu + 1) % 2); P = np.r_[np.c_[x, 0 * x + yb, z], np.c_[x * 1.01, yt, z + .0012]] + O; n1 = np.r_[np.c_[np.sin(a), 0 * a, np.cos(a)]] ; F = [q for i in range(nu) for q in ((i, i + 1, nu + 2 + i), (i, nu + 2 + i, nu + 1 + i))]; F = np.array(F); F = F if g < 0 else F[:, ::-1]
        w = np.zeros((len(P), W.shape[1])); w[:, hd if top else J] = 1; I = np.r_[I, F + len(V)]; V = np.r_[V, P]; N = np.r_[N, n1, n1]; T = np.r_[T, np.repeat(bone[None], len(P), 0)]; W = np.r_[W, w]; sym = np.r_[sym, np.zeros(len(P), bool)]
    # ---------- Khai xương ----------
    H['bones'] = b + XUONG; H['extra'] = {**H['extra'], 'jaw': [[0, O[1] + hy, hz], [0, O[1] + km - .03, .12]], **{f'{n}{q}': [[round(v, 4) for v in (O + p * [g, 1, 1])], [round(v, 4) for v in (O + p * [g, 1, 1] + [0, 0, .03])]] for q, g in (('L', 1), ('R', -1)) for n, p in (('brow', eye + [.004, .026, .012]), ('lid', eye))}}
    if K.get('day'): H['chains'] = [{**c, 'parent': 'jaw'} if c['names'][0].startswith(K['day']) else c for c in H['chains']]
    # khớp nào không có tên trong rest thì flesh.js lấy ở extra, nên thứ tự bones giữ nguyên, chỉ nối thêm vào cuối
    M.update(H=H, V=V, W=W, I=I, N=N, T=T, sym=sym); print(id, 'đỉnh, mặt, byte:', *ghi(f, M))
if __name__ == '__main__':
    for id in sys.argv[1].split(','): lam(id, sys.argv[2])
