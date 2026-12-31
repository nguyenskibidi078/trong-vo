"""Đọc và ghi tệp lưới của tướng (assets/tuong/*.bin), cùng khuôn với bake.py và flesh.js. Nhờ vậy sửa xương, thêm mảnh nhỏ mà không phải nướng lại cả tướng"""
import gzip, json, struct, numpy as np

def doc(f):
    raw = gzip.decompress(open(f, 'rb').read()); n = struct.unpack('<I', raw[:4])[0]; H = json.loads(raw[4:4 + n]); at = [4 + n]; v, t = H['v'], H['t']
    def plane(count, bits):
        out = np.zeros(count, np.int64)
        for b in range(0, bits, 8): out |= np.frombuffer(raw, np.uint8, count, at[0]).astype(np.int64) << b; at[0] += count
        return np.cumsum(out) & ((1 << bits) - 1)
    P = np.stack([plane(v, 16) for _ in 'xyz'], 1); O = np.stack([plane(v, 8) for _ in 'xy'], 1); O = np.where(O > 127, O - 256, O); T = np.stack([plane(v, 16) for _ in 'uv'], 1)
    J = np.frombuffer(raw, np.uint8, v * 4, at[0]).reshape(4, v).T.astype(int); at[0] += v * 4; W = np.frombuffer(raw, np.uint8, v * 4, at[0]).reshape(4, v).T.astype(int); at[0] += v * 4; I = plane(t * 3, 16).reshape(-1, 3)
    lo, hi = np.array(H['lo']), np.array(H['hi']); n3 = np.c_[O / 127., np.zeros(v)]; n3[:, 2] = 1 - np.abs(n3[:, :2]).sum(1); b = n3[:, 2] < 0; a = n3[b, :2].copy(); n3[b, 0] = (1 - np.abs(a[:, 1])) * np.where(a[:, 0] < 0, -1, 1); n3[b, 1] = (1 - np.abs(a[:, 0])) * np.where(a[:, 1] < 0, -1, 1); n3 /= np.linalg.norm(n3, axis=1, keepdims=True)
    Wf = np.zeros((v, len(H['bones']))); np.add.at(Wf, (np.repeat(np.arange(v), 4), J.ravel()), W.ravel() / 255.)
    return dict(H=H, V=lo + P / 65535. * (hi - lo), N=n3, T=T / 65535., W=Wf, I=I, mv=H['mv'], mt=H['mt'])  # mv đỉnh đầu và mt mặt đầu là nửa trái, máy tự soi gương

def ghi(f, M):
    """Đỉnh có thể đã thêm bớt: M['sym'] đánh dấu đỉnh thuộc nửa soi gương. Gộp đỉnh trùng, xếp nửa soi gương lên trước, bỏ đỉnh thừa"""
    H, V, N, T, W, I, sym = dict(M['H']), M['V'], M['N'], M['T'], M['W'], M['I'], M['sym']; lo, hi = V.min(0), V.max(0); q = np.round((V - lo) / (hi - lo) * 65535).astype(int)
    n = N / np.abs(N).sum(1, keepdims=True); a = n[:, :2].copy(); b = n[:, 2] < 0; a[b] = (1 - np.abs(n[b][:, 1::-1])) * np.where(n[b][:, :2] >= 0, 1, -1); o = np.clip(np.round(a * 127), -127, 127).astype(int)
    k4 = np.argsort(-W, 1, kind='stable')[:, :4]; w4 = np.take_along_axis(W, k4, 1); w4 = w4 / w4.sum(1, keepdims=True); wq = np.floor(w4 * 255 + .5).astype(int); wq[:, 0] += 255 - wq.sum(1); k4 = np.where(wq > 0, k4, 0)
    rec = np.concatenate([q, o, np.round(np.clip(T, 0, 1) * 65535).astype(int), k4, wq, sym[:, None].astype(int)], 1); uq, inv = np.unique(rec, axis=0, return_inverse=True); t = inv.ravel()[I]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    s = uq[t[:, 0], -1] == 1; t = np.concatenate([t[s], t[~s]]); seen, order = {}, []
    for k in t.ravel():
        if k not in seen: seen[k] = len(order); order.append(k)
    t = np.array([seen[k] for k in t.ravel()]).reshape(-1, 3); uq = uq[order]; mv = int((uq[:, -1] == 1).sum()); mt = int(s.sum()); assert (uq[:mv, -1] == 1).all() and len(uq) + mv < 65536
    def planes(a, bits): d = np.diff(a.astype(np.int64), axis=0, prepend=0) & ((1 << bits) - 1); return b''.join(((d[:, c] >> s_) & 255).astype(np.uint8).tobytes() for c in range(d.shape[1]) for s_ in range(0, bits, 8))
    raw = planes(uq[:, :3], 16) + planes(uq[:, 3:5], 8) + planes(uq[:, 5:7], 16) + uq[:, 7:11].astype(np.uint8).T.tobytes() + uq[:, 11:15].astype(np.uint8).T.tobytes() + planes(t.reshape(-1, 1), 16)
    H.update(v=len(uq), t=len(t), mv=mv, mt=mt, lo=np.round(lo, 5).tolist(), hi=np.round(hi, 5).tolist()); head = json.dumps(H, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4); blob = gzip.compress(struct.pack('<I', len(head)) + head + raw, 9); open(f, 'wb').write(blob); return len(uq), len(t) + mt, len(blob)

def manh(V, I):
    """Số thứ tự mảnh liền của từng đỉnh, coi hai đỉnh cùng chỗ là một"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, k = np.unique(np.round(V, 4), axis=0, return_inverse=True); k = k.ravel(); e = k[np.concatenate([I[:, [0, 1]], I[:, [1, 2]]])]; n = k.max() + 1; return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1][k]
