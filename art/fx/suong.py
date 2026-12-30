"""Đồ trong chiêu của Hồ Ly Tinh: bạch hồ chín đuôi. python suong.py bach <thư mục ra>. Dùng lò nướng của thu.py"""
from thu import *
from set import turn
def bach():  # cáo trắng chín đuôi, mặt nhìn về +z, vai cao chừng 0,85: thân thon, ngực xù, tai to, mõm nhọn, chân đi tất mực
    part = lambda p, l=None: dict(v=p.V, f=p.F, l=l); mir = lambda st: [[-x, y, z, r] for x, y, z, r in st]
    B = [part(sweep([[0, .66, -.66, .03], [0, .69, -.54, .150], [0, .70, -.28, .150], [0, .70, .02, .142], [0, .71, .28, .180], [0, .78, .46, .172], [0, .90, .60, .138], [0, 1.01, .72, .128], [0, 1.03, .84, .122], [0, .985, .97, .074], [0, .955, 1.10, .046], [0, .945, 1.19, .026], [0, .945, 1.215, .003]], 0, 20, 60)), part(sweep([[0, .92, .92, .055], [0, .905, 1.04, .036], [0, .905, 1.13, .020], [0, .905, 1.15, .002]], 0, 12, 14))]
    L = []
    for st, l in (([[.095, .66, .34, .100], [.110, .46, .33, .062], [.112, .30, .34, .040], [.112, .12, .30, .034], [.112, .045, .33, .036], [.112, .035, .42, .032], [.112, .03, .455, .003]], [.62, .34, 0, .32]), ([[.090, .68, -.46, .130], [.118, .50, -.40, .098], [.122, .36, -.46, .054], [.122, .27, -.56, .036], [.122, .12, -.54, .032], [.122, .045, -.50, .035], [.122, .035, -.41, .032], [.122, .03, -.375, .003]], [.64, -.44, 0, .32])):
        for q in (st, mir(st)): L.append(part(sweep(q, 0, 12, 26), l))
    rr = np.random.default_rng(5); H = []
    for i in range(9):  # chín đuôi xòe quạt, mỗi đuôi một lọn lớn kèm hai lọn tua
        w = (i - 4) / 4; a = w * 1.35; d = [np.sin(a) * .62, np.cos(a) * .46 + .16, -1.0]; root = [w * .05, .74 + .03 * np.cos(a), -.60]; ln = 1.10 + .12 * abs(w)
        H.append(lock(root, d, ln, .30, .22, [np.sin(a), np.cos(a), .4], 1, i, bend=(-.18, .10 * np.sign(w)), nv=13, nu=8, wave=.35)); [H.append(lock(np.array(root) + np.array(nz(np.array(d))) * .34 + [.03 * s * np.cos(a), -.03 * s * np.sin(a), 0], np.array(d) + [.05 * s * np.cos(a), -.05 * s * np.sin(a), 0], ln * .66, .15, .12, [np.sin(a), np.cos(a), .4], 1, i, bend=(-.12, .02 * s), nv=7, nu=5, wave=.3)) for s in (-1, 1)]
    for k in range(11):  # yếm lông trước ngực và bờm gáy
        a = (k / 10 - .5) * 2.6; H.append(lock([np.sin(a) * .13, .84 - .10 * np.cos(a), .52 + .07 * np.cos(a)], [np.sin(a) * .55, -.85, .40 * np.cos(a) - .15], .26 + .05 * rr.random(), .12, .05, [np.sin(a), .2, np.cos(a)], 0, 20 + k, bend=(-.15, 0), nv=6, nu=5, wave=.2, cls=RIGID))
    for s in (1, -1):
        H.append(lock([s * .105, 1.00, .76], [s * .75, -.40, -.45], .20, .12, .05, [s, .2, .4], 0, 30, bend=(-.2, 0), nv=6, nu=5, wave=.1, cls=RIGID))
        v = np.linspace(0, 1, 8); u = np.linspace(-1, 1, 7); w = .068 * (1 - v ** 1.5) ** .8 + .001; e0 = np.array([s * .070, 1.11, .74]); ax = np.array([s * .055, .235, -.035]); P = e0 + ax * v[:, None, None] + np.array([1, 0, 0]) * (u[None] * w[:, None])[..., None] * 1. + np.array([0, 0, 1]) * (-.045 * (1 - u[None] ** 2) * (1 - v[:, None]) ** .7)[..., None]; H.append(surf(P if s > 0 else P[:, ::-1], 2, cls=EAR, along=1))
        e = turn([[0, .016], [.018, .012], [.026, 0], [.018, -.012], [0, -.016]], 3, 10); e.V = e.V @ np.array([[.35, 0, s * .6], [0, 1, .2], [-s * .6, 0, 1.]]).T + A(s * .083, 1.045, .905); H.append(e)
    n_ = turn([[0, .022], [.018, .016], [.024, 0], [.012, -.016], [0, -.018]], 4, 9); n_.V = n_.V + A(0, .955, 1.21); H.append(n_)
    def form(P): x, y, z = P.T; ax = np.abs(x); q = P.copy(); q[:, 0] = ax; return blob(q, (.13, .72, .34), (.09, .14, .10), .026) + blob(q, (.14, .66, -.46), (.09, .13, .13), .030) - blob(q, (.12, .66, -.12), (.10, .14, .12), .022) - blob(q, (.075, 1.045, .93), (.030, .022, .040), .014) + .010 * (fbm(P * 14.) - .5)
    def look(P, N, uv, tag, O):
        x, y, z = P.T; ax = np.abs(x); n = fbm(P * 6.); s1 = vn(np.c_[x * 70, y * 70, z * 16]); C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x; fur = mix(A(.42, .42, .50), A(.80, .78, .78), (.25 + .75 * s1)[:, None])
        leg = (y < .40) & (tag == 0); ink = ss(.30, .16, y + .06 * (n - .5)); c = mix(fur, A(.030, .028, .045), ink[:, None]); face = (z > .74) & (y > .88)
        red = np.maximum.reduce([ss(.012, .006, np.abs(y - 1.115 + 4.5 * (ax - .0) ** 2)) * (z > .80) * (ax < .05) * ss(.05, .035, ax), ss(.0085, .004, np.abs((y - .985) - .35 * (ax - .07))) * (ax > .05) * (z < .98) * (z > .82), ss(.0085, .004, np.abs((y - .960) - .20 * (ax - .07))) * (ax > .05) * (z < .97) * (z > .82)]) * face; ey = ss(.050, .030, np.sqrt(((ax - .080) / 1.0) ** 2 + ((y - 1.047) * 1.9) ** 2 + ((z - .90) * .8) ** 2)) * face; c = mix(c, A(.78, .04, .05), red[:, None]); c = mix(c, A(.45, .03, .06), (ey * .85)[:, None]); m = tag == 0; C[m] = c[m]; h = np.where(m, .006 * s1, h)
        m = tag == 1; t = uv[:, 1]; st = vn(np.c_[uv[:, 0] * 26, t * 4, x * 0]); c = mix(A(.40, .40, .50), A(.80, .78, .79), st[:, None]); k_ = ss(.66, .82, t + .18 * (st - .5)); c = mix(c, A(.030, .028, .050), k_[:, None]); C[m] = c[m]; h = np.where(m, .010 * st, h); g = np.where(m, .55 * ss(.58, .68, t) * ss(.80, .70, t), g)
        m = tag == 2; t = uv[:, 1]; inn = ss(.62, .40, np.abs(uv[:, 0] - .5) * 2) * ss(.05, .2, t); c = mix(A(.95, .93, .92), A(.80, .16, .20), inn[:, None]); c = mix(c, A(.03, .028, .05), ss(.62, .80, t)[:, None]); C[m] = c[m]; m = tag == 3; C[m] = A(1.4, .95, .25); g = np.where(m, 1.4, g); m = tag == 4; C[m] = A(.03, .02, .03); return C, h, g
    return dict(body=B + L, hard=H, form=form, look=look, joint=leg_joint(L, B, .20), vox=.013, tris=2600, size=448, ao=.18, smooth=5)
MAKE2.update(bach=bach)
if __name__ == '__main__': run2(*sys.argv[1:3])
