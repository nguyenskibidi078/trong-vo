"""Rồng sắt nung của Lạc Long Quân: rồng thời Lý thân trơn lẳn như rắn, mào lửa cuộn chữ S trên mũi, bờm dài bay về sau, không sừng, chân gầy ba móng.
Nặn thẳng đuột dọc trục z, mõm ở gốc toạ độ, đuôi ở -z; vào game mới uốn theo đường bay và tô màu sắt nung bằng shader (src/view/rong-lac.js), nên không cần ảnh.
python ronglac.py <tệp ra .bin>   Cùng cách gói với ba con yêu (moYeu trong src/view/yeu.js)"""
import sys, os, gzip, json, struct, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from kit import A, M, ball, grid, lock, ngon, orient, spline, sweep, unit
DAU, THAN = 1.0, 3.0  # đầu giữ nguyên cỡ, thân co giãn theo đường bay. Trùng với hai số trong rong-lac.js
OUT = []  # (khối, loại): 0 vảy, 1 bụng, 2 bờm và vây, 3 mắt, 4 nanh vuốt, 5 mào và mày
def add(m, loai): OUT.append((orient(m), loai))
S = lambda s, *p: [A(q[0] * s, q[1], q[2]) for q in p]
# ---------- Đầu: gáy ở z = -.95, mõm ở 0 ----------
Z = [-1.02, -.86, -.70, -.56, -.44, -.30, -.16, -.05, .0]; W = [.118, .135, .158, .160, .128, .098, .088, .080, .040]; T = [.125, .150, .178, .178, .128, .100, .094, .092, .050]; B = [.120, .118, .085, .045, .030, .020, .010, .004, -.010]; Y = [0, .012, .03, .035, .03, .03, .038, .055, .070]
def so(u, v):
    a = u * 2 * np.pi; i = v * (len(Z) - 1); q = np.arange(len(Z)); g = lambda P: np.interp(i, q, P); s, c = np.sin(a), np.cos(a); return np.stack([np.sign(s) * np.abs(s) ** .85 * g(W), g(Y) + np.sign(c) * np.abs(c) ** .85 * np.where(c > 0, g(T), g(B)), g(Z)], 1)
add(grid(18, 18, so, loop=True, scale=(.8, 1)), 0)
J = spline([A(0, -.085, -.84), A(0, -.150, -.66), A(0, -.205, -.48), A(0, -.235, -.30), A(0, -.215, -.14)], 9); add(sweep(J, [(-1, .2), (-.55, 1), (.55, 1), (1, .2), (.7, -.8), (-.7, -.8)], size=lambda t: (.112 * (1 - .55 * t ** 2), .036 * (1 - .4 * t)), up=(0, 1, 0)), 0)
add(sweep(spline([A(0, -.09, -.62), A(0, -.13, -.40), A(0, -.10, -.22), A(0, -.03, -.10), A(0, -.05, .02)], 10), ngon(6, .034), size=lambda t: (1.1 - .9 * t, .5), up=(0, 1, 0)), 2)  # lưỡi lửa
for s in (1, -1):
    add(ball((.040, .046, .046), 10, 7, A(.128 * s, .128, -.545)), 3)
    add(lock(S(s, (.060, .165, -.44), (.125, .205, -.50), (.170, .200, -.60), (.180, .255, -.68), (.145, .300, -.66)), .040, .022, 9, up=(s * .3, 1, 0), sides=6, tip=.15), 5)  # mày cuộn
    add(sweep(spline(S(s, (.060, .035, -.10), (.072, -.050, -.075), (.066, -.120, -.110)), 6), ngon(6, .017), size=lambda t: (1.05 - t,) * 2, up=(0, 0, 1)), 4)
    add(sweep(spline(S(s, (.060, -.205, -.19), (.084, -.110, -.150), (.092, .000, -.170), (.076, .085, -.215)), 8), ngon(6, .017), size=lambda t: (1.05 - t,) * 2, up=(0, 0, 1)), 4)  # nanh dưới vểnh dài
    for i in range(3): add(sweep([A((.084 + .008 * i) * s, .020, -.20 - .085 * i), A((.084 + .008 * i) * s, -.040, -.205 - .085 * i)], ngon(4, .012), size=lambda t: (1.05 - t,) * 2, up=(0, 0, 1)), 4)
    add(sweep(spline(S(s, (.070, .070, -.06), (.190, .110, -.02), (.300, .030, -.14), (.370, .100, -.34), (.430, .020, -.56), (.420, .090, -.74)), 20), ngon(5, .012), size=lambda t: (1.05 - .85 * t,) * 2, up=(0, 1, 0)), 5)  # râu
    for (x0, y0, z0), (x1, y1), L, w in (((.110, .165, -.74), (.20, .20), 1.10, .060), ((.140, .080, -.78), (.30, .05), 1.25, .066), ((.130, -.010, -.80), (.27, -.12), 1.05, .060), ((.100, -.080, -.78), (.17, -.28), .85, .052), ((.145, .120, -.66), (.34, .22), .80, .046)):
        add(lock(S(s, (x0, y0, z0), (x0 + x1 * .55, y0 + y1 * .55 + .05, z0 - L * .22), (x0 + x1 * .95, y0 + y1 * .95 - .03, z0 - L * .50), (x0 + x1 * .75, y0 + y1 + .07, z0 - L * .76), (x0 + x1 * 1.0, y0 + y1 + .02, z0 - L)), w, .016, 13, up=(s, .25, 0), sides=5, tip=.05), 2)  # bờm dài
    add(lock(S(s, (.120, .150, -.70), (.215, .215, -.74), (.250, .265, -.84), (.225, .285, -.95)), .046, .014, 6, up=(0, 1, .4), sides=5, tip=.05), 5)  # tai
add(lock([A(0, .125, -.06), A(0, .235, .035), A(0, .345, -.005), A(0, .350, -.105), A(0, .300, -.140), A(0, .395, -.215), A(0, .520, -.200), A(0, .600, -.285), A(0, .570, -.390)], .048, .020, 26, up=(1, 0, 0), sides=7, tip=.06), 5)  # mào lửa chữ S, dấu hiệu rồng Lý
add(lock([A(0, .130, -.16), A(0, .220, -.215), A(0, .245, -.310), A(0, .330, -.370)], .044, .020, 9, up=(1, 0, 0), sides=6, tip=.06), 5)
for i in range(4): add(lock([A(0, .190 - .012 * i, -.58 - .11 * i), A(0, .330, -.68 - .12 * i), A(0, .360, -.88 - .13 * i), A(0, .420 - .03 * i, -1.06 - .15 * i)], .054, .018, 8, up=(1, 0, 0), sides=5, tip=.05), 2)  # bờm gáy
add(lock([A(0, -.235, -.26), A(0, -.330, -.28), A(0, -.390, -.40), A(0, -.360, -.55), A(0, -.420, -.68)], .044, .016, 11, up=(1, 0, 0), sides=5, tip=.05), 2)  # râu cằm
# ---------- Thân ----------
L = DAU + THAN; r = lambda d: np.interp(d, [.9, 1.15, 1.6, 2.4, 3.2, 3.7, L], [.112, .120, .132, .122, .082, .042, .006]); n = 72
def than(u, v): a = u * 2 * np.pi; d = .93 + (L - .93) * v; R = r(d); return np.stack([np.sin(a) * R * .92, np.cos(a) * R * 1.06, -d], 1)
m = grid(14, n, than, loop=True); add(M(m.V, m.F, np.stack([m.uv[:, 0], .93 + (L - .93) * m.uv[:, 1]], 1)), 0)
def bung(u, v): a = np.pi + (u - .5) * 1.7; d = .95 + (L - 1.1) * v; R = r(d) * 1.06 + .003; return np.stack([np.sin(a) * R * .92, np.cos(a) * R * 1.06, -d], 1)
m = grid(5, n, bung); add(M(m.V, m.F, np.stack([m.uv[:, 0], .95 + (L - 1.1) * m.uv[:, 1]], 1)), 1)
for i in range(30): d = 1.10 + i * .094; R = r(d); h = R * 1.15 + .034; b = A(0, R * 1.04 - .012, -d); add(lock([b + A(0, 0, .035), b + A(0, h * .60, .0), b + A(0, h * 1.02, -.085), b + A(0, h * 1.12, -.190)], .050, .011, 5, up=(1, 0, 0), sides=4, tip=.05), 2)  # vây lưng liền nhau như ngọn lửa
for d, k in ((1.62, 1.), (2.72, .82)):  # bốn chân gầy, ba móng
    for s in (1, -1):
        o = A(s * r(d) * .7, -.05, -d); P = [o, o + A(s * .15, -.05, -.05) * k, o + A(s * .22, -.17, .04) * k, o + A(s * .20, -.235, .17) * k]; add(sweep(spline(P, 8), ngon(7, .036), size=lambda t: (1.35 - .85 * t,) * 2, up=(0, 1, 0)), 0); f = P[-1]
        for c in (-1, 0, 1): add(sweep(spline([f, f + A(.035 * c, .022, .055) * k, f + A(.055 * c, -.030, .105) * k], 5), ngon(5, .013), size=lambda t: (1.1 - .98 * t,) * 2, up=(0, 1, 0)), 4)
        add(lock([P[1], P[1] + A(s * .06, .07, -.09), P[1] + A(s * .10, .05, -.20), P[1] + A(s * .08, .13, -.32)], .034, .010, 7, up=(0, 1, 0), sides=5, tip=.06), 2)
for s in (1, 0, -1):
    e = A(0, 0, -L + .16); add(lock([e, e + A(.05 * s, .06, -.10), e + A(.11 * s, .05, -.25), e + A(.08 * s, .14, -.44)], .036, .011, 8, up=(1, .2, 0), sides=5, tip=.05), 2)

V, N, D, E, I, k = [], [], [], [], [], 0
for m, loai in OUT:
    f = np.array([(q[0], q[i], q[i + 1]) for q in m.F for i in range(1, len(q) - 1)]); nn = m.normals(); uv = m.uv
    if loai == 0 and abs(uv[:, 1]).max() < 1.01 and m.V[:, 2].min() > -1.05: uv = np.stack([uv[:, 0], -m.V[:, 2]], 1)
    t = uv[:, 1] if loai in (0, 1) else (uv[:, 1] - uv[:, 1].min()) / max(np.ptp(uv[:, 1]), 1e-6); g = uv[:, 0] - uv[:, 0].min(); g = g / max(g.max(), 1e-6)
    V.append(m.V); N.append(nn); D.append(np.stack([t, g, np.zeros(len(t))], 1)); E.append(np.full(len(t), loai)); I.append(f + k); k += len(m.V)
V, N, D, E, I = map(np.concatenate, (V, N, D, E, I)); ao = np.clip(.45 + .55 * (V[:, 1] / .14 * .5 + .5), .3, 1); print('đỉnh', len(V), 'mặt', len(I))
lo, hi = V.min(0), V.max(0); q = lambda a, t: np.ascontiguousarray(a.T).astype(t).tobytes()
raw = q(np.round((V - lo) / (hi - lo) * 65535), '<u2') + q(np.round(D * [256, 2048, 2048]), '<i2') + q(np.round(N * 127), 'i1') + q(np.stack([E * 50, ao * 255, E * 0, E * 0], 1), 'u1') + I.astype('<u2').tobytes()
h = json.dumps(dict(v=len(V), t=len(I), lo=np.round(lo, 5).tolist(), hi=np.round(hi, 5).tolist(), c=[[0, 0, 0]])).encode(); h += b' ' * (-len(h) % 4); b = gzip.compress(struct.pack('<I', len(h)) + h + raw, 9, mtime=0); open(sys.argv[1], 'wb').write(b); print(round(len(b) / 1024, 1), 'KB')
