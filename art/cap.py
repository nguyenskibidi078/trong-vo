"""Ba cấp trang phục thấp của mọi tướng: giữ nguyên lưới, chỉ tô lại. Men Lam là gốm trắng vẽ lam, Thổ Cẩm là vải dệt với bạc chạm, Sơn Son Thếp Vàng là gỗ sơn đỏ chạm nổi dát vàng.
Da, mắt, tóc giữ như bản thường. Hoa văn của từng tướng ở hoavan.py.
Chạy: python cap.py <thư mục ra> [mã tướng…] [men|cam|vang]"""
import sys, os, numpy as np
from PIL import Image
from cu import Cu, DAY
from paint import C, ss, mix, fbm, vn, fill
import hoavan
N = 1024
# da: da người, mặt, mắt, răng, đồ giữ nguyên; toc: râu tóc; vk: mảnh nào của vũ khí là lưỡi; da_: đá, gỗ tính là giáp dù nhám
MANH = dict(
    thuy=dict(da=[9, 53, 104, 112], toc=[50, 24, 25, 55, 30, 59, 52, 26, 29], giap=[], vk=[129]),
    son=dict(da=[21, 41, 42, 55, 90, 98], toc=[18, 52, 62, 11, 22, 59, 56, 47, 23, 36, 31, 43, 28, 72, 73, 29, 35, 37, 39, 51, 54, 34, 53, 46, 30, 49, 50], giap=[1, 60, 66, 74, 82, 69, 95], vk=[119]),
    giong=dict(da=[17, 40, 41, 64, 2, 95, 101, 103, 60], toc=[13, 62], giap=[], vk=[105]),
    hoa=dict(da=[27, 51, 41, 42, 73], toc=[28, 47, 37, 39, 45, 40, 34, 53, 54, 32, 33, 31, 58], giap=[4], vk=[]),
    ho=dict(da=[0, 14, 56, 63], toc=[], giap=[], vk=[77]),
    loi=dict(da=[22, 60, 58, 0, 98, 107], toc=[19, 57, 35, 34, 30, 10, 9, 37, 11, 15, 17, 29, 50, 71, 42, 41, 53, 63, 61, 62, 49, 32, 52, 67, 51, 72, 66, 33, 12, 56, 40, 26, 31, 46, 27, 68, 74, 54, 36, 59, 39, 55], giap=[91, 99, 104, 16, 28, 113, 70, 3, 23, 79, 89, 94], vk=[127]),
    cao=dict(da=[48, 83, 69, 68, 122, 131], toc=[45, 76, 54, 49, 88, 102, 92, 60, 78, 64, 67, 81, 73, 77, 80, 63], giap=[], vk=[]),
    ly=dict(da=[46, 82, 65, 66, 129], toc=[81, 80, 44, 60, 62, 70, 77, 75, 57, 51, 92, 78, 59], giap=[53, 47, 86], vk=[133, 135, 140]))
# nền vải và ba màu chỉ dệt của bộ Thổ Cẩm
CHI = dict(thuy=('#0d1b3a', '#18a6b4', '#f2e9d2', '#e3a02a'), son=('#11231a', '#4fa33a', '#f0e4c8', '#d8482a'), giong=('#15152b', '#e2452c', '#f4e6c4', '#3f9a4a'), hoa=('#221822', '#d5283a', '#f6ecd8', '#2f6f8f'), ho=('#170f24', '#b03bb5', '#efe2ea', '#e98a2c'), loi=('#101530', '#4a63d8', '#f0e9d8', '#e8b32e'), cao=('#2a110c', '#d8341f', '#f5e2b8', '#2e8f7c'), ly=('#24102a', '#e23a6e', '#f8ecec', '#7a55c8'))
lin = lambda s: (lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4))(np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])).astype(np.float32)
sl = lambda a: np.where(a <= .04045, a / 12.92, ((np.maximum(a, 1e-6) + .055) / 1.055) ** 2.4); ls = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)

def trai(s):  # mỗi điểm ảnh của tấm da nằm ở đâu trên người, thuộc mảnh nào
    P = np.zeros((N, N, 3), np.float32); L = np.full((N, N), -1, np.int32); uv = s.T[s.I] * N; V = s.V[s.I]
    for t, v, l in zip(uv, V, s.LF):
        x0, y0 = np.floor(t.min(0) - 1).astype(int); x1, y1 = np.ceil(t.max(0) + 1).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, N - 1), min(y1, N - 1); a, b, c = t; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; w0 = 1 - w1 - w2; e = .75 * np.sqrt(abs(d)) ** -1 * 1.2; ok = (w0 > -e) & (w1 > -e) & (w2 > -e); tr = (w0 >= 0) & (w1 >= 0) & (w2 >= 0); S = (slice(y0, y1 + 1), slice(x0, x1 + 1)); ok &= (L[S] < 0) | tr
        if ok.any(): P[S][ok] = (w0[..., None] * v[0] + w1[..., None] * v[1] + w2[..., None] * v[2])[ok]; L[S][ok] = l
    return P, L
def truc(s, i):  # hệ trục để trải hoa văn lên mảnh i: quấn quanh xương, hoặc ép phẳng nếu là vật cầm tay
    q = s.L == i; V = s.V[q]; w = s.D['W'][q].mean(0); b = s.bones[int(w.argmax())]
    if b in ('hold', 'bam') or b.startswith('tail') or b.startswith('dai') or b.startswith('tab'): c = V.mean(0); U = np.linalg.svd(V - c, full_matrices=False)[2]; return 'phang', c, U[1], U[0] * (1 if U[0][1] <= 0 else -1)
    for k in ('arm', 'fore', 'hand', 'fi'):
        if b.startswith(k): a, e = s.rest['armL' if k == 'arm' else 'foreL']; d = np.array(e) - a; d /= np.linalg.norm(d); return 'ong', np.array(a), d, .060
    if b.startswith('pau'): g = np.sign(V[:, 0].mean()); c = np.array([g * (np.abs(V[:, 0]).min() - .02), V[:, 1].min(), V[:, 2].mean()]); d = np.array([g * .72, .55, .42]); return 'vai', c, d / np.linalg.norm(d), .19  # vai tròn: trải từ giữa mặt vai toả ra cho hoa văn khỏi dồn về chỏm
    for k in ('thigh', 'shin', 'knee', 'foot', 'toe'):
        if b.startswith(k): a, e = s.rest['shinL' if k != 'thigh' else 'thighL']; return 'ong', np.array(a), np.array([0, -1., 0]), .085
    return 'ong', np.array([0, 0, 0.]), np.array([0, -1., 0]), max(.10, .5 * (V[:, 0].max() - V[:, 0].min()) * .8 if abs(V[:, 0].mean()) < .05 else .17)
def toa(T, p):  # toạ độ mét trên mặt mảnh
    k, c, d, r = T; q = p - c
    if k == 'phang': return np.stack([q @ d, q @ r], 1)
    if k == 'vai': n = q / (np.linalg.norm(q, axis=1)[:, None] + 1e-6); x = np.cross(d, [0, 1., 0]); x /= np.linalg.norm(x); z = np.cross(x, d); t = np.arccos(np.clip(n @ d, -1, 1)); e = np.stack([n @ x, -(n @ z)], 1); return e / (np.linalg.norm(e, axis=1)[:, None] + 1e-6) * (t * r)[:, None]
    x = np.cross(d, [0, 0, 1.]); x /= np.linalg.norm(x); z = np.cross(x, d); return np.stack([np.arctan2(q @ x, q @ z) * r, q @ d], 1)
def lay(A, uv, o):  # lấy mẫu ô hoa văn lặp, nội suy hai chiều
    n = A.shape[0]; q = (uv / o % 1) * n - .5; i = np.floor(q).astype(int); f = (q - i).astype(np.float32); g = lambda a, b: A[(i[:, 1] + b) % n, (i[:, 0] + a) % n]; return (g(0, 0) * (1 - f[:, 0]) + g(1, 0) * f[:, 0]) * (1 - f[:, 1]) + (g(0, 1) * (1 - f[:, 0]) + g(1, 1) * f[:, 0]) * f[:, 1]
def det(uv, M, seed=0):  # dải dệt thổ cẩm: hàng trám, răng cưa, chữ thập xen vạch; trả về số màu chỉ từng mũi (0 nền)
    mu = .0052; i, j = np.floor(uv[:, 0] / mu).astype(int), np.floor(uv[:, 1] / mu).astype(int); H = 34; r = (j + seed * 7) % H; x = i % 12; d = np.abs(x - 6); o = np.zeros(len(uv), int)
    k = r < 2; o[k] = 1; k = (r >= 3) & (r < 4); o[k] = 2; y = np.abs(r - 11); k = (r >= 5) & (r <= 17); e = d + y; o[k & (e <= 6)] = 1; o[k & (e <= 4)] = 2; o[k & (e <= 2)] = 3; o[k & (e > 7)] = 3; o[k & (e > 9)] = 0
    k = r == 19; o[k] = 2; k = (r >= 20) & (r < 22); o[k] = 1; k = (r >= 24) & (r <= 29); z = np.abs(i % 8 - 4) + (r - 24) * .8; o[k & (z < 4)] = 3; o[k & (z < 2)] = 2; k = (r == 31) | (r == 32); o[k & (i % 4 < 2)] = 2; return o, (uv[:, 0] / mu) % 1, (uv[:, 1] / mu) % 1

def to(h, cap, s, P, L, goc):
    mau, chat, noi = goc; M = MANH[h]; net, mang = hoavan.ve(h); cov = L >= 0; col = sl(mau); ro, me = chat[..., 1].copy(), chat[..., 2].copy(); ao = chat[..., 0]; em = noi[..., 2]; hh = np.zeros((N, N), np.float32); nen, *chi = [lin(c) for c in CHI[h]]; cnt = np.bincount(s.LF, minlength=s.n); giu = np.ones((N, N), bool)
    VANG = lambda k: mix(mix(C(.22, .085, .012), C(.80, .49, .085), ss(0, .5, k)), C(1., .82, .34), ss(.5, 1, k)); BAC = lambda k: mix(mix(C(.05, .055, .07), C(.42, .44, .48), ss(0, .5, k)), C(.94, .95, .96), ss(.5, 1, k)); LAM = lambda k: mix(C(.006, .020, .125), C(.035, .130, .46), k); MEN = lambda k: mix(C(.36, .45, .54), C(.62, .66, .67), k)
    for i in range(s.n):
        if i in M['da'] or i in M['toc']: continue
        W = s.D['W'][s.L == i].mean(0)
        if sum(W[j] for j, b in enumerate(s.bones) if b.startswith(('hair', 'hs', 'brd'))) > .08 and me[L == i].mean() < .3: continue  # tóc mai, bím tóc, râu
        q = L == i
        if not q.any(): continue
        mm, rr = me[q].mean(), ro[q].mean()
        if rr < .09: continue  # ô cửa nhìn ra trời sao của Hố Đen
        p = P[q]; uv = toa(truc(s, i), p); a = ao[q]; e = em[q]; m0 = ss(.55, .80, me[q]) * (i not in M['giap'] or mm < .5); k = len(p); one = np.ones(k, np.float32); big = fbm(p * 9, 3); fine = fbm(p * 70, 2); y = p[:, 1]; o = .205 if mm < .2 and rr > .5 else .165; cam_ = s.bones[int(W.argmax())] in ('hold', 'bam')
        loai = 'luoi' if i in M['vk'] else 'giap' if i in M['giap'] else 'nep' if mm > .6 else 'giap' if mm >= .2 or rr < .46 else 'vai'
        if h == 'hoa' and i in (76, 75, 77, 94, 89, 88, 93, 78): continue  # ngòi bút giữ mực
        if h == 'ly' and s.bones[int(W.argmax())].startswith('du'): loai = 'duoi'
        if h == 'giong' and s.bones[int(W.argmax())].startswith('pl'): loai = 'duoi'
        if h == 'cao' and s.bones[int(W.argmax())].startswith('plume'): loai = 'duoi'
        n, f = lay(net, uv, o), lay(mang, uv, o); gau = ss(.055, .048, y - y.min()) * (loai == 'vai') * (y.max() - y.min() > .25) * (not cam_); g0 = ss(.0035, .0015, np.abs(y - y.min() - .051)) * (gau.max() > 0) + ss(.0035, .0015, np.abs(y - y.min() - .006)) * (gau.max() > 0); h_ = np.zeros(k, np.float32)
        if cap == 'men':
            if loai == 'vai': w = vn(np.stack([uv[:, 0] * 260, uv[:, 1] * 260, 0 * one], 1)); c = mix(C(.010, .028, .115), C(.030, .075, .25), .3 * w + .7 * big); t = np.clip(n * .9 + .35 * f, 0, 1); c = mix(c, C(.66, .76, .88), t * .88 * (1 - gau)); c = mix(c, mix(MEN(big), LAM(.5 + 0 * one), n), gau); c = mix(c, MEN(one), np.clip(g0, 0, 1)); r_, m_ = .80 - .25 * gau, 0 * one
            elif loai == 'nep' : c = mix(LAM(.25 + .6 * big), C(.20, .42, .90), ss(.6, .95, a) * .35); r_, m_ = .12 * one, .10 * one
            elif loai == 'duoi': c = mix(LAM(.4 + .6 * fine), MEN(fine), ss(.35, .75, col[q] @ C(.3, .5, .2) * 2.2)); r_, m_ = .6 * one, 0 * one
            else:
                if loai == 'luoi': uv = uv * .8; n, f = lay(net, uv, o), lay(mang, uv, o)
                c = MEN(np.clip(.45 + .7 * big, 0, 1)); c = mix(c, C(.16, .33, .74), f * .50); c = mix(c, LAM(.35 + .5 * big), ss(.25, .7, n)); ran = ss(.06, .0, np.abs(fbm(p * 46, 2) - .5)); c = mix(c, C(.48, .55, .60), ran * .22 * (1 - n)); c = mix(c, LAM(.3 + .6 * big), m0 * .95); r_, m_ = .07 + .05 * fine, 0 * one
            e = e * .55
        elif cap == 'cam':
            if loai == 'duoi': g = ss(.35, .75, col[q] @ C(.3, .5, .2) * 2.2); c = mix(mix(nen, chi[0], .55 + .4 * fine), chi[1] * (.45 + .45 * fine)[:, None], g); r_, m_ = .7 * one, 0 * one  # lông đuôi để trơn cho đỡ rối, chỉ nhuộm ngọn
            elif loai == 'vai' or loai == 'giap' and not cam_ and (mm < .2 or True) and i % 3 != 1:
                t, fx, fy = det(uv, None, i % 4); pal = np.stack([nen, *chi]); c = pal[t]; soi = np.where((np.floor(uv[:, 0] / .0026) + np.floor(uv[:, 1] / .0026)) % 2 > 0, 1., .80); c = c * (.78 + .35 * big)[:, None] * soi[:, None]; c = mix(c, chi[0], gau * .0); r_, m_ = .88 * one, 0 * one; h_ = .0010 * (t > 0) + .0006 * soi; c = mix(c, BAC(.4 + .5 * big), m0); r_ = mix(r_, .28 * one, m0); m_ = mix(m_, one, m0)
            elif loai == 'nep': kh = ss(.055, .0, np.abs(vn(p * 95) - .5)); c = BAC(np.clip(.25 + .75 * a + .2 * big, 0, 1)); c = mix(c, C(.03, .035, .05), kh * .55); r_, m_ = .24 + .15 * fine, .96 * one
            else: c = mix(nen * .6, nen * 1.5, big); c = mix(c, BAC(.55 + .4 * big), ss(.3, .7, n)); c = mix(c, chi[0] * .8, f * .55 * (1 - n)); c = mix(c, BAC(.6 * one), m0); m_ = np.clip(ss(.3, .7, n) + m0, 0, 1) * .95; r_ = .34 * one
            e = e * .7
        else:
            SON = mix(C(.16, .006, .004), C(.50, .016, .008), np.clip(.25 + .75 * big, 0, 1)); SON = mix(SON, C(.80, .08, .03), ss(.85, 1., a) * .15)
            if loai == 'vai': w = vn(np.stack([uv[:, 0] * 30, uv[:, 1] * 5, 0 * one], 1)); c = mix(C(.060, .003, .006), C(.30, .010, .014), .2 + .7 * w); t = np.clip(ss(.25, .7, n) + .30 * f, 0, 1); t = np.maximum(t * (1 - gau), np.clip(g0, 0, 1)); t = np.maximum(t, gau * ss(.5, .1, np.abs((uv[:, 0] / .035) % 1 - .5) * 2 - (y - y.min()) / .051 * .9 + .5)); c = mix(c, VANG(.45 + .4 * big), t * .92); r_, m_ = .62 - .30 * t, .9 * t; h_ = .0010 * t
            elif loai == 'nep': c = VANG(np.clip(.15 + .75 * a + .25 * fine, 0, 1)); r_, m_ = .20 + .16 * fine, .98 * one
            elif loai == 'duoi': c = mix(SON, VANG(.4 + .5 * fine), ss(.35, .8, col[q] @ C(.3, .5, .2) * 2.2)); r_, m_ = .5 * one, .3 * one
            else: t = np.clip(np.maximum(ss(.2, .6, n), ss(.45, .8, f) * .8 + f * .25), 0, 1); mon = ss(.60, .74, fbm(p * 24 + 5, 3)) * .8; t = t * (1 - mon * .6); c = mix(SON, VANG(np.clip(.30 + .30 * f + .55 * n + .2 * fine, 0, 1)), t); c = mix(c, VANG(.75 * one), m0); m_ = np.clip(t + m0, 0, 1) * .96; r_ = mix(.16 + .10 * fine, .28 * one, np.clip(t + m0, 0, 1)); h_ = .0032 * f + .0022 * n
            e = e * .8
        sh = mix(C(.20, .18, .30) * np.ones((k, 1), np.float32), np.ones((k, 3), np.float32), np.clip(a * 1.1, 0, 1)) * (.72 + .36 * ss(.05, 1.75, y))[:, None]
        if loai == 'giap' or loai == 'nep': sh = .15 + .85 * sh
        gl = ss(.25, .6, e) * (m0 < .5); c = c * sh; c = mix(c, col[q] if cap != 'men' else C(.20, .55, 1.) * one[:, None], gl); col[q] = c; ro[q] = r_; me[q] = m_; em[q] = e; hh[q] = h_; giu[q] = False
    for i in M['toc']:  # râu tóc ngả theo bộ rất nhẹ
        q = L == i; col[q] = mix(col[q], col[q] @ C(.3, .5, .2)[:, None] * dict(men=C(.75, .95, 1.5), cam=C(1., .95, 1.), vang=C(1.25, .9, .75))[cap] if False else col[q], 1.)
    nor = noi.copy(); nor[..., 2] = em
    if cap == 'vang':
        def grad(ax): a, b = np.roll(L, -1, ax) == L, np.roll(L, 1, ax) == L; d = np.linalg.norm(np.roll(P, -1, ax) - np.roll(P, 1, ax), axis=-1); return np.where(a & b & cov & (d < .02), (np.roll(hh, -1, ax) - np.roll(hh, 1, ax)) / np.maximum(d, 1e-5), 0)
        z0 = noi[..., :2] * 2 - 1; z = np.sqrt(np.clip(1 - (z0 ** 2).sum(-1), .05, 1)); gx, gy = np.clip(-z0[..., 0] / z * .7 + grad(1), -1.6, 1.6), np.clip(-z0[..., 1] / z * .7 + grad(0), -1.6, 1.6); l = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); g = np.stack([-gx * l * .5 + .5, -gy * l * .5 + .5], -1); nor[..., :2] = np.where(giu[..., None], noi[..., :2], g)
    return ls(np.clip(col, 0, 1)), np.stack([ao, ro, me], -1), nor, cov

def doc(h):
    a = [Image.open(f'{DAY}/../assets/tuong/{h}-{k}.webp').convert('RGB') for k in ('mau', 'chat', 'noi')]; return [np.asarray(i.resize((N, N), Image.BICUBIC), np.float32) / 255 for i in a]
def ghi(a, cov, f, sz, q):
    a, m = fill(a.copy(), cov, 8); a[m == 0] = a[cov].mean(0); k = N // sz; a = a.reshape(sz, k, sz, k, 3).mean((1, 3)); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f, quality=q, method=6); return os.path.getsize(f) // 1024
if __name__ == '__main__':
    ra, *k = sys.argv[1:]; os.makedirs(ra, exist_ok=True); caps = [c for c in ('men', 'cam', 'vang') if c in k] or ['men', 'cam', 'vang']
    for h in [x for x in k if x in MANH] or MANH:
        s = Cu(h); P, L = trai(s); goc = doc(h)
        for c in caps: m, x, n, cov = to(h, c, s, P, L, [g.copy() for g in goc]); kb = [ghi(m, cov, f'{ra}/{h}-{c}-mau.webp', N, 76), ghi(x, cov, f'{ra}/{h}-{c}-chat.webp', N // 2, 70)] + ([ghi(n, cov, f'{ra}/{h}-{c}-noi.webp', N, 72)] if c == 'vang' else []); print(h, c, kb, 'KB', flush=True)
