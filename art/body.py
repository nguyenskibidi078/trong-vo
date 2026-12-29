"""Thân người gốc: lưới MakeHuman (CC0) nắn theo tỉ lệ của game, gộp về bộ xương mà game dùng.
Trục: x sang trái nhân vật, y lên trên, z ra trước mặt. Đơn vị mét."""
import json, os, numpy as np
MH = os.environ.get('MH', '/root/kit/mh/src/makehuman/data')

def load_obj():
    V, F, G, UV, FT, g = [], [], {}, [], [], None
    for l in open(f'{MH}/3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): UV.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): g = l.split()[1]; G.setdefault(g, [])
        elif l.startswith('f '):
            q = [t.split('/') for t in l.split()[1:]]; G[g].append(len(F)); F.append([int(t[0]) - 1 for t in q]); FT.append([int(t[1]) - 1 for t in q])
    return np.array(V), F, G, np.array(UV), FT

def target(V, name, k=1.0):
    for l in open(f'{MH}/targets/{name}.target'):
        if l.startswith('#') or not l.strip(): continue
        i, x, y, z = l.split()[:4]; V[int(i)] += k * np.array([float(x), float(y), float(z)])

# xương của game <- xương MakeHuman
def merge_map(names):
    M = {}
    for n in names:
        b, s = (n[:-2], n[-1]) if n[-2:] in ('.L', '.R') else (n, '')
        if b in ('root', 'pelvis'): t = 'hips'
        elif b in ('spine05', 'spine04'): t = 'spine'
        elif b in ('spine03', 'spine02', 'spine01', 'breast'): t = 'chest'
        elif b.startswith('neck'): t = 'neck'
        elif b in ('clavicle', 'shoulder01'): t = 'clav' + s
        elif b == 'upperarm01': t = 'armT' + s
        elif b == 'upperarm02': t = 'arm' + s
        elif b == 'lowerarm01': t = 'fore' + s
        elif b == 'lowerarm02': t = 'foreT' + s
        elif b == 'wrist' or b.startswith('metacarpal'): t = 'hand' + s
        elif b == 'finger1-1': t = 'thA' + s
        elif b in ('finger1-2', 'finger1-3'): t = 'thB' + s
        elif b.startswith('finger'): t = ('fiA' if b.endswith('-1') else 'fiB') + s
        elif b.startswith('upperleg'): t = 'thigh' + s
        elif b.startswith('lowerleg'): t = 'shin' + s
        elif b == 'foot': t = 'foot' + s
        elif b.startswith('toe'): t = 'toe' + s
        else: t = 'head'
        M[n] = t
    return M

SIZE = dict(hip=1.0, neck=0.63, shoulder=0.235, shoulderY=0.53, upper=0.31, fore=0.27, thigh=0.47, shin=0.46)

def frame(a, b, front):
    """Khung xương: -y dọc theo xương từ a tới b, +z gần hướng front nhất"""
    y = a - b; y /= np.linalg.norm(y); z = front - y * front.dot(y); z /= np.linalg.norm(z); return np.stack([np.cross(y, z), y, z], 1)

def build(targets, S=SIZE, fat=None):
    """Trả về đỉnh, mặt, uv, trọng số đã nắn, và khung nghỉ của từng xương"""
    V, F, G, UV, FT = load_obj()
    for n, k in targets: target(V, n, k)
    R = json.load(open(f'{MH}/rigs/default.mhskel')); J = {k: V[v].mean(0) * 0.1 for k, v in R['joints'].items()}; V *= 0.1
    H = lambda b: J[R['bones'][b]['head']]; T = lambda b: J[R['bones'][b]['tail']]
    W0 = json.load(open(f'{MH}/rigs/default_weights.mhw'))['weights']; mm = merge_map(W0)
    names = ['hips', 'spine', 'chest', 'neck', 'head'] + [b + s for s in 'LR' for b in ('clav', 'armT', 'arm', 'fore', 'foreT', 'hand', 'thA', 'thB', 'fiA', 'fiB', 'thigh', 'shin', 'foot', 'toe')]
    ix = {n: i for i, n in enumerate(names)}; W = np.zeros((len(V), len(names)))
    for b, l in W0.items():
        c = ix[mm[b]]
        for i, w in l: W[i, c] += w
    s = W.sum(1); W[s > 0] /= s[s > 0, None]
    FR = np.array([0, 0, 1.]); bone = {}  # tên -> (đầu nguồn, đuôi nguồn, đầu đích, đuôi đích, hướng trước nguồn, hướng trước đích, phình ngang)
    fat = {**dict(torso=1.0, arm=1.0, fore=1.0, hand=1.0, leg=1.0, shin=1.0, foot=1.0, head=1.0), **(fat or {})}
    hip0 = (H('upperleg01.L') + H('upperleg01.R')) / 2; hip1 = np.array([0, S['hip'] - 0.02, 0])
    neck0, neck1 = H('head'), np.array([0, S['hip'] + S['neck'], 0.0]); lean = np.array([0, 0, 0.0])
    base0 = H('neck01'); sh0 = (H('upperarm01.L') + H('upperarm01.R')) / 2
    chest0 = H('spine03'); k = (S['shoulderY'] + 0.02) / (sh0[1] - hip0[1]); ty = lambda y: hip1[1] + (y - hip0[1]) * k
    zoff = -sh0[2]  # đường khớp vai nằm đúng mặt phẳng z = 0 của thân
    mid = lambda p: np.array([0, ty(p[1]), p[2] + zoff])
    bone['hips'] = (hip0, H('spine04'), np.array([0, hip1[1], 0]), mid(H('spine04')), FR, FR, fat['torso'])
    bone['spine'] = (H('spine04'), chest0, mid(H('spine04')), mid(chest0), FR, FR, fat['torso'])
    bone['chest'] = (chest0, base0, mid(chest0), mid(base0), FR, FR, fat['torso'])
    n1 = np.array([0, neck1[1] + 0.088, 0.016]); bone['neck'] = (base0, neck0, mid(base0), n1, FR, FR, 1.06)
    bone['head'] = (neck0, neck0 + [0, 0.2, 0], n1, n1 + [0, 0.2 * fat['head'], 0], FR, FR, fat['head'])
    for sd, sg in (('L', 1), ('R', -1)):
        q = '.' + sd; a0, e0, w0 = H('upperarm01' + q), H('lowerarm01' + q), H('wrist' + q); d1, d2 = e0 - a0, w0 - e0; d1 /= np.linalg.norm(d1); d2 /= np.linalg.norm(d2)
        a1 = np.array([sg * S['shoulder'], S['hip'] + S['shoulderY'], 0]); e1 = a1 + d1 * S['upper']; w1 = e1 + d2 * (S['fore'] - 0.02); pole = np.cross(d1, np.array([0, 0, 1.])); 
        fr = np.array([0, 0, 1.])
        bone['clav' + sd] = (H('clavicle' + q), a0, mid(H('clavicle' + q)) + [H('clavicle' + q)[0] * 1.0, 0, 0], a1, FR, FR, 1.0)
        bone['armT' + sd] = bone['arm' + sd] = (a0, e0, a1, e1, fr, fr, fat['arm'])
        bone['fore' + sd] = bone['foreT' + sd] = (e0, w0, e1, w1, fr, fr, fat['fore'])
        hk = fat['hand']; hf = lambda p: w1 + (p - w0) * hk
        for n, a, b in (('hand', H('wrist' + q), T('metacarpal2' + q)), ('thA', H('finger1-1' + q), T('finger1-1' + q)), ('thB', H('finger1-2' + q), T('finger1-3' + q)), ('fiA', (H('finger2-1' + q) + H('finger5-1' + q)) / 2, (T('finger2-1' + q) + T('finger5-1' + q)) / 2), ('fiB', (H('finger2-2' + q) + H('finger5-2' + q)) / 2, (T('finger2-3' + q) + T('finger5-3' + q)) / 2)):
            bone[n + sd] = (a, b, hf(a), hf(b), fr, fr, hk)
        if sd == 'L':  # mốc bàn tay: trục ngang lòng bàn tay (về phía ngón cái), hướng ngón, hướng lòng bàn tay, chỗ cán vũ khí nằm
            kn0, kn1, mid_ = hf(H('finger2-1' + q)), hf(H('finger5-1' + q)), hf((H('finger3-1' + q) + H('finger4-1' + q)) / 2); f_ = mid_ - w1; ln = np.linalg.norm(f_); f_ /= ln; a_ = kn0 - kn1; a_ -= f_ * a_.dot(f_); a_ /= np.linalg.norm(a_); n_ = np.cross(a_, f_); n_ *= np.sign(n_.dot(hf(T('finger3-3' + q)) - mid_)); palm = dict(a=a_, f=f_, n=n_, grip=mid_ - f_ * 0.012 + n_ * 0.034 * hk)
        t0, k0, f0 = H('upperleg01' + q), H('lowerleg01' + q), H('foot' + q); t1 = np.array([sg * 0.105, hip1[1], 0]); dl = np.array([sg * 0.05, -1, 0.0]); dl /= np.linalg.norm(dl); k1 = t1 + dl * S['thigh']; ds = np.array([sg * 0.02, -1, -0.05]); ds /= np.linalg.norm(ds); f1 = k1 + ds * S['shin']
        bone['thigh' + sd] = (t0, k0, t1, k1, FR, FR, fat['leg']); bone['shin' + sd] = (k0, f0, k1, f1, FR, FR, fat['shin'])
        fk = fat['foot']; toe = H('toe3-1' + q); tip = T('toe3-3' + q)
        bone['foot' + sd] = (f0, toe, f1, f1 + (toe - f0) * fk, np.array([0, 1., 0]), np.array([0, 1., 0]), fk); bone['toe' + sd] = (toe, tip, f1 + (toe - f0) * fk, f1 + (tip - f0) * fk, np.array([0, 1., 0]), np.array([0, 1., 0]), fk)
    N = np.zeros_like(V)
    for n, i in ix.items():
        a, b, a1, b1, u, u1, w = bone[n]; A, B = frame(a, b, u), frame(a1, b1, u1); L = np.linalg.norm(b1 - a1) / np.linalg.norm(b - a); M = B @ np.diag([w, L, w]) @ A.T
        N += W[:, i:i + 1] * ((V - a) @ M.T + a1)
    rest = {n: (bone[n][2], bone[n][3]) for n in names}
    return dict(V=N, F=F, G=G, UV=UV, FT=FT, W=W, names=names, rest=rest, palm=palm)

THUY = [('macrodetails/asian-male-young', 0.45), ('macrodetails/caucasian-male-young', 0.55), ('macrodetails/universal-male-young-maxmuscle-averageweight', 0.9), ('macrodetails/universal-male-young-averagemuscle-averageweight', 0.1),
        ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions', 0.8), ('macrodetails/height/male-young-maxmuscle-averageweight-maxheight', 0.4),
        ('chin/chin-prominent-incr', 0.35), ('chin/chin-width-decr', 0.25), ('chin/chin-bones-incr', 0.35), ('head/head-invertedtriangular', 0.35), ('head/head-fat-decr', 0.35), ('eyebrows/eyebrows-angle-up', 0.8), ('eyebrows/eyebrows-trans-down', 0.35), ('eyebrows/eyebrows-trans-forward', 0.6), ('nose/nose-greek-incr', 0.25), ('mouth/mouth-scale-horiz-decr', 0.15)] + \
       [(f'{a}/{s}-{b}', k) for s in 'lr' for a, b, k in (('eyes', 'eye-scale-incr', 1.0), ('eyes', 'eye-corner2-up', 0.55), ('eyes', 'eye-height2-incr', 0.9), ('cheek', 'cheek-bones-incr', 0.6), ('cheek', 'cheek-volume-decr', 0.5))]
