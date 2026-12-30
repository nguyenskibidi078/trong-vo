"""Đồ trong chiêu của Cao Lỗ: mũi tên đồng ba cạnh, tháp nỏ và giàn nỏ trên tháp, thành Cổ Loa xoáy ốc. python no.py <ten|thap|gian|thanh|quy> <thư mục ra>. Dùng lò nướng của thu.py"""
from thu import *
from set import turn, plate, dong, COP, VERD
def hexa(q, T):  # ô lục giác: khoảng cách tới mép (0 giữa, .5 mép), số hiệu ô
    s3 = 3 ** .5; r = A(1., s3); q = q / T; a = np.mod(q, r) - r / 2; b = np.mod(q - r / 2, r) - r / 2; g = np.where((a * a).sum(1)[:, None] < (b * b).sum(1)[:, None], a, b); d = np.maximum(np.abs(g[:, 0]), np.abs(g[:, 0]) * .5 + np.abs(g[:, 1]) * s3 / 2); return d, vn(np.c_[(q - g) * 3.7 + 1.3, 0 * d])
def ten():  # mũi tên hướng +z, dài 1.6: mũi đồng ba cạnh có ngạnh như mũi tên Cổ Loa, cán son, đuôi ba lông
    H = []; R = lambda q, k: (lambda c, s: np.stack([q[:, 0] * c - q[:, 1] * s, q[:, 0] * s + q[:, 1] * c, q[:, 2]], 1))(np.cos(k * TAU / 3), np.sin(k * TAU / 3))
    for k in range(3): p = plate([(0, .92), (.050, .70), (.095, .46), (.060, .50), (.030, .40), (0, .40)], .012, 0, .45); q = p.V[:, [0, 2, 1]]; p.V = R(q, k); H.append(p)
    c = turn([[0, .82], [.022, .60], [.030, .42], [.020, .34], [0, .33]], 0, 8); c.V = c.V[:, [0, 2, 1]] * A(1, -1, 1); H.append(c); s = turn([[0, .36], [.015, .35], [.015, -.70], [0, -.71]], 1, 8); s.V = s.V[:, [0, 2, 1]] * A(1, -1, 1); H.append(s)
    for z in (.33, .22, -.30, -.66): g = turn([[.012, z - .018], [.024, z], [.012, z + .018]], 2, 10); g.V = g.V[:, [0, 2, 1]] * A(1, -1, 1); H.append(g)
    for k in range(3): p = plate([(.012, -.32), (.075, -.42), (.105, -.62), (.085, -.70), (.012, -.64)], .006, 3, .3); q = p.V[:, [0, 2, 1]]; p.V = R(q, k); H.append(p)
    def look(P, N, uv, tag, O):
        x, y, z = P.T; n = fbm(P * 11.); fine = fbm(P * 60.); r = np.hypot(x, y); C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x
        m = tag == 0; c = mix(dong(P, n, .5), A(1.1, .74, .30), ss(.040, .085, r)[:, None] * .8); C[m] = c[m]; h = np.where(m, .002 * fine, h); g = np.where(m, .30 * ss(.045, .09, r), g)
        m = tag == 1; C[m] = mix(SON * .8, SON * 1.5, n[:, None])[m]; m = tag == 2; C[m] = (LEAFG * 1.15 * (.8 + .4 * fine[:, None]))[m]; g = np.where(m, .25, g)
        m = tag == 3; st = vn(np.c_[z * 90 + r * 120, 0 * z, 0 * z]); c = mix(A(.70, .60, .46), A(1.05, .98, .86), st[:, None]); c = mix(c, A(.72, .07, .02), (ss(-.52, -.56, z) * ss(-.66, -.62, z))[:, None]); C[m] = c[m]; h = np.where(m, .002 * st, h); return C, h, g
    return dict(hard=H, look=look, vox=.02, size=160, ao=.06)
def thap():  # chòi canh Cổ Loa: bốn chân gỗ sơn son choãi ra, giằng chéo, sàn bát giác bịt đồng, lan can răng thành. Mặt sàn cao 1.12
    H = []; cs = lambda a: (np.cos(a), np.sin(a))
    for i in range(4):
        c, s = cs(i * TAU / 4 + TAU / 8); H.append(sweep([[c * .74, .0, s * .74, .060], [c * .60, .50, s * .60, .054], [c * .44, 1.06, s * .44, .050]], 0, 8, 8)); H += [sweep([[c * .755, .0, s * .755, .095], [c * .735, .07, s * .735, .092], [c * .725, .11, s * .725, .070]], 1, 8, 4), sweep([[c * .615, .44, s * .615, .072], [c * .590, .53, s * .590, .072]], 1, 8, 3)]
        c2, s2 = cs((i + 1) * TAU / 4 + TAU / 8); H += [sweep([[c * .70, .14, s * .70, .026], [c2 * .47, .94, s2 * .47, .024]], 0, 6, 4), sweep([[c2 * .70, .14, s2 * .70, .026], [c * .47, .94, s * .47, .024]], 0, 6, 4)]
    H += [turn([[0, 1.02], [.62, 1.02], [.66, 1.06], [.66, 1.12], [.60, 1.14], [0, 1.14]], 2, 8), turn([[.655, 1.045], [.70, 1.06], [.70, 1.10], [.655, 1.125]], 1, 8), turn([[0, 1.14], [.20, 1.14], [.17, 1.26], [.13, 1.34], [0, 1.35]], 1, 14)]
    for i in range(8):
        a = (i + .5) * TAU / 8; c, s = cs(a); b = plate([(-.17, 0), (.17, 0), (.17, .17), (.06, .17), (.06, .25), (-.06, .25), (-.06, .17), (-.17, .17)], .035, 3, .9); b.V = b.V[:, [0, 1, 2]] @ np.array([[-s, 0, c], [0, 1, 0], [c, 0, s]]) + A(c * .585, 1.12, s * .585); H.append(b)
    def look(P, N, uv, tag, O):
        x, y, z = P.T; n = fbm(P * 8.); fine = fbm(P * 46.); a = np.arctan2(x, z); C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x
        m = tag == 0; st = vn(np.c_[a * 30, y * 5, 0 * x]); C[m] = (mix(SON * .55, SON * 1.55, n[:, None]) * (.75 + .5 * st[:, None]))[m]; h = np.where(m, .004 * st, h); m = tag == 1; k = ring(np.mod(a * 22 / TAU, 1), .5, .32); C[m] = mix(dong(P, n, .5), A(1.10, .74, .30), (k * .6)[:, None])[m]; h = np.where(m, .004 * k + .002 * fine, h)
        m = tag == 2; r = np.hypot(x, z); pl = ring(np.mod(x * 7, 1), .5, .46); c = mix(A(.10, .040, .016), A(.42, .20, .08), (.2 + .8 * n)[:, None]) * (.55 + .45 * pl[:, None]); C[m] = c[m]; m = tag == 3; d = np.maximum(np.abs(np.mod((x * .7 + z) * 9, 1) - .5), np.abs(np.mod(y * 11, 1) - .5)); C[m] = mix(SON * 1.5, A(1.2, .82, .36), ss(.36, .46, d)[:, None])[m]; g = np.where(m, .10 * ss(.40, .48, d), g)
        return C, h, g
    return dict(hard=H, look=look, vox=.02, size=288, ao=.16)
def gian():  # giàn nỏ trên tháp, xoay được: thân nỏ sơn son hướng +z, hai cánh đồng uốn hình cánh chim Lạc, đầu chim ở mũi, mai rùa che lưng. Gốc xoay ở y 0
    H = [sweep([[0, .10, -.52, .050], [0, .12, -.20, .085], [0, .12, .22, .070], [0, .11, .60, .050], [0, .11, .70, .030]], 0, 10, 16), turn([[0, -.05], [.12, -.05], [.10, .06], [0, .07]], 1, 12)]
    for s in (1, -1):
        H.append(sweep([[0, .13, .44, .050], [s * .28, .17, .52, .046], [s * .58, .20, .42, .036], [s * .82, .20, .16, .022], [s * .90, .24, .02, .008]], 1, 9, 26)); H.append(sweep([[s * .84, .21, .13, .007], [s * .42, .17, -.08, .007], [0, .16, -.26, .007]], 3, 5, 8))
        for k in range(5): u = .25 + k * .15; x = s * (.14 + .72 * u); H.append(feather([x, .18, .50 - .42 * u ** 2], [s * .35, .62, -.70], [s * .3, .4, .8], .34 - .03 * k, .11, 2, .1, cls=RIGID))
    H += [sweep([[0, .14, .62, .060], [0, .20, .74, .070], [0, .20, .84, .050], [0, .17, .96, .020], [0, .15, 1.06, .004]], 1, 9, 16), sweep([[0, .24, .74, .040], [0, .38, .62, .034], [0, .44, .46, .018], [0, .46, .36, .003]], 2, 7, 12)]
    d = turn([[0, .36], [.16, .34], [.28, .25], [.34, .14], [.30, .12], [0, .14]], 4, 16); d.V = d.V * A(.78, .9, 1.) + A(0, .04, -.26); H.append(d)
    def look(P, N, uv, tag, O):
        x, y, z = P.T; n = fbm(P * 9.); fine = fbm(P * 50.); C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x
        m = tag == 0; k = ring(np.mod(z * 7, 1), .5, .14); C[m] = mix(mix(SON * .7, SON * 1.6, n[:, None]), A(1.1, .74, .30), k[:, None])[m]; m = tag == 1; C[m] = mix(dong(P, n, .45), A(1.15, .80, .34), ss(.35, .8, fine)[:, None] * .6)[m]; h = np.where(m, .003 * fine, h); g = np.where(m, .06, g); ey = ss(.030, .020, np.hypot(np.abs(x) - .060, np.hypot(y - .225, z - .78))); C = mix(C, A(2.4, 1.3, .3), (ey * m)[:, None]); g = np.maximum(g, ey * m)
        m = tag == 2; t = uv[:, 1]; C[m] = mix(A(.95, .62, .22), A(.60, .04, .015), ss(.25, .85, t)[:, None])[m]; m = tag == 3; C[m] = A(1.0, .92, .76); m = tag == 4; dd, iv = hexa(np.c_[x, z], .15); am = ss(.55, .05, dd + .3 * (n - .5)); C[m] = mix(mix(A(.085, .035, .014), A(.90, .42, .07), am[:, None]), A(1.0, .68, .26), ss(.42, .49, dd)[:, None])[m]; h = np.where(m, .02 * ss(.5, .3, dd), h)
        return C, h, g
    return dict(hard=H, look=look, vox=.02, size=256, ao=.12)
def thanh():  # thành Cổ Loa: một dải tường xoáy ốc ba vòng, càng vào trong càng cao, có lỗ châu mai và vọng lâu mái cong
    n, T = 150, 2.75; k = np.linspace(0, 1, n); a = k * T * TAU; r = 1.0 - .74 * k; hh = .16 + .46 * k ** 1.2; th = .050 - .014 * k; c = np.stack([np.cos(a), np.sin(a)], 1); pr = lambda ro, y: np.stack([c[:, 0] * ro, y, c[:, 1] * ro], 1)
    tooth = np.where(np.floor(k * n / 2) % 2 == 0, .050, .0) * (.8 + .5 * k); top = hh + tooth; W = np.stack([pr(r + th * 1.7, 0 * k), pr(r + th * 1.15, hh * .55), pr(r + th, hh), pr(r + th, top), pr(r - th * .4, top), pr(r - th * .4, hh), pr(r - th, hh), pr(r - th * 1.3, 0 * k)], 1); H = [surf(W, 0, False)]
    for q in (0, -1): H.append(Part(W[q], [tuple(range(8))[::1 if q else -1]], np.zeros((8, 2)), 0))
    def tower(x, z, y0, s, tag=1):
        o = [turn([[.0, y0 + s * 1.0], [s * .52, y0 + s * .98], [s * .60, y0], [0, y0]], 1, 4)]
        for j in range(2): y = y0 + s * (.95 + .72 * j); w = s * (1.08 - .34 * j); o.append(turn([[0, y + s * .62], [w * .16, y + s * .52], [w * .48, y + s * .20], [w * 1.02, y + s * .10], [w * .92, y + s * .02], [0, y + s * .02]], 2, 4)); o.append(turn([[0, y + s * .74], [s * .34 * (1 - .3 * j), y + s * .74], [s * .36 * (1 - .3 * j), y + s * .3], [0, y + s * .3]], 1, 4))
        o.append(turn([[0, y0 + s * 2.75], [s * .05, y0 + s * 2.5], [s * .13, y0 + s * 2.32], [0, y0 + s * 2.2]], 3, 6))
        for p in o: p.V = p.V + A(x, 0, z); H.append(p)
    # giữa thành để trống cho người đứng
    for u in (.0, .30, .56, .80): i = int(u * (n - 1)); tower(c[i, 0] * r[i], c[i, 1] * r[i], hh[i] * .9, .085 + .02 * u)
    def look(P, N, uv, tag, O):
        x, y, z = P.T; n = fbm(P * 7.); fine = fbm(P * 34.); a = np.arctan2(z, x); rr = np.hypot(x, z); C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x; m = tag == 0; ho = np.floor(y / .045); u = a * rr / .105 + .5 * np.mod(ho, 2); j = np.maximum(ss(.10, .04, np.minimum(np.mod(y / .045, 1), 1 - np.mod(y / .045, 1))), ss(.06, .02, np.minimum(np.mod(u, 1), 1 - np.mod(u, 1)))) * (np.abs(N[:, 1]) < .6)
        iv = vn(np.c_[np.floor(u) * 3.3, ho * 2.7, 0 * u]); c = mix(A(.24, .085, .035), A(.62, .27, .10), (.25 + .75 * iv)[:, None] * (.7 + .5 * n[:, None])); c = mix(c, A(1.05, .66, .22), (j * .75 * ss(.0, .20, y))[:, None]); c = mix(c, A(1.15, .78, .32), ((N[:, 1] > .6) * .55)[:, None]); C[m] = c[m]; h = np.where(m, -.006 * j + .004 * fine, h); g = np.where(m, .45 * j, g)
        m = tag == 1; C[m] = mix(SON * .8, SON * 1.6, n[:, None])[m]; m = tag == 2; k = ring(np.mod(np.arctan2(np.mod(x * 1.0, 1), z) * 0 + (x + z) * 34, 1), .5, .35); C[m] = mix(A(.075, .030, .018), A(.95, .55, .17), (k * .6 + .25 * (N[:, 1] < .2))[:, None])[m]; h = np.where(m, .004 * k, h); m = tag == 3; C[m] = A(1.3, .72, .2); g = np.where(m, 1., g); return C, h, g
    return dict(hard=H, look=look, vox=.02, size=416, ao=.10)
def quy():  # Thần Kim Quy cõng thành: đầu rùa có sừng mây như trên trống đồng, mai hổ phách chia ô, bốn chân chèo. Mặt nhìn về +z, mai rộng chừng 2.7
    part = lambda p: dict(v=p.V, f=p.F); both = lambda st: [dict(v=q[0], f=q[1]) for q in khoi.both(st)]
    B = [dict(zip('vf', khoi.hull([[-1.55, .06, .0, .0, .0], [-1.40, .06, .55, .12, .14], [-.8, .06, 1.10, .20, .26], [0, .06, 1.24, .22, .30], [.8, .08, 1.02, .22, .28], [1.25, .10, .55, .20, .22], [1.45, .12, .0, .0, .0]], 40, 60))),
         part(sweep([[0, .06, .95, .36], [0, .16, 1.42, .33], [0, .44, 1.86, .27], [0, .82, 2.14, .29], [0, .98, 2.42, .33], [0, .94, 2.74, .25], [0, .84, 2.98, .13], [0, .74, 3.06, .02]], 0, 18, 40)), part(sweep([[0, .72, 2.20, .20], [0, .70, 2.52, .19], [0, .66, 2.84, .10], [0, .66, 2.94, .02]], 0, 14, 20)), part(sweep([[0, .05, -1.3, .20], [0, -.02, -1.75, .10], [0, .06, -2.10, .02]], 0, 10, 16))]
    B += both([[.80, .02, .95, .62, .36], [1.30, -.02, 1.15, .74, .34], [1.80, -.10, 1.18, .60, .20], [2.25, -.14, .98, .36, .10], [2.50, -.10, .78, .08, .04]]) + both([[.72, .02, -1.02, .50, .32], [1.12, -.04, -1.28, .56, .26], [1.50, -.12, -1.46, .40, .13], [1.72, -.12, -1.62, .08, .04]])
    dome = turn([[0, .66], [.34, .655], [.70, .60], [1.00, .47], [1.22, .29], [1.36, .12], [1.44, .04], [1.34, -.02], [0, -.02]], 1, 44); dome.V = dome.V * A(.94, 1, 1.10); H = [dome]
    for i in range(18): a = (i + .5) * TAU / 18; c, s = np.cos(a), np.sin(a); H.append(sweep([[c * 1.26, .12, s * 1.48, .10], [c * 1.42, .10, s * 1.66, .075], [c * 1.52, .17, s * 1.77, .0]], 2, 6, 6))
    for x in (1, -1):
        H.append(sweep([[x * .16, 1.22, 2.42, .075], [x * .26, 1.40, 2.22, .070], [x * .34, 1.50, 1.94, .055], [x * .30, 1.66, 1.70, .040], [x * .18, 1.66, 1.62, .025], [x * .16, 1.56, 1.68, .0]], 2, 7, 18)); H.append(sweep([[x * .20, .78, 2.86, .022], [x * .42, .70, 3.02, .020], [x * .60, .82, 2.96, .014], [x * .72, 1.02, 2.80, .0]], 2, 5, 14))
        H.append(sweep([[x * .20, 1.20, 2.74, .05], [x * .30, 1.20, 2.58, .07], [x * .33, 1.16, 2.38, .04], [x * .30, 1.10, 2.26, .0]], 2, 6, 10)); e = turn([[0, .075], [.055, .055], [.078, 0], [.055, -.055], [0, -.075]], 3, 12); e.V = e.V + A(x * .272, 1.07, 2.60); H.append(e)
    def form(P): x, y, z = P.T; return .020 * (fbm(P * 5.) - .5) + .035 * np.abs(np.sin(y * 16 + z * 5)) ** 3 * ss(1.0, 1.3, z) * ss(2.15, 1.9, z)
    def look(P, N, uv, tag, O):
        x, y, z = P.T; n = fbm(P * 3.); fine = fbm(P * 18.); C = np.zeros((len(P), 3)); h = 0 * x; g = 0 * x; an = np.abs(N); w = np.where((an[:, 1] >= an[:, 0]) & (an[:, 1] >= an[:, 2]), 1, np.where(an[:, 0] > an[:, 2], 0, 2)); q = np.where((w == 1)[:, None], P[:, [0, 2]], np.where((w == 0)[:, None], P[:, [1, 2]], P[:, [0, 1]]))
        d, iv = hexa(q + .03 * (n[:, None] - .5), .17); jn = ss(.36, .48, d); sk = mix(A(.33, .17, .050), A(.92, .56, .17), (.2 + .8 * iv * (1 - jn))[:, None]); sk = mix(sk, A(.05, .026, .014), (jn * .85)[:, None]); sk = mix(sk, VERD, (ss(.58, .76, fbm(P * 4. + 2.)) * .45)[:, None]); m = tag == 0; C[m] = sk[m]; h = np.where(m, .016 * (1 - jn) + .004 * fine, h)
        r = np.hypot(x / .94, z / 1.10); a = np.arctan2(x / .94, z / 1.10); d2, i2 = hexa(np.c_[x / .94, z / 1.10], .46); am = ss(.50, .06, d2 + .35 * (n - .5)); c = mix(A(.075, .028, .012), A(1.0, .46, .075), (am * (.5 + .6 * i2))[:, None]); j2 = ss(.43, .485, d2); c = mix(c, A(1.05, .72, .28), j2[:, None]); gr = ss(.3, .7, np.abs(np.mod(d2 * 13, 1) - .5) * 2); m = tag == 1; C[m] = c[m]; h = np.where(m, .050 * (1 - ss(.10, .47, d2)) + .008 * gr, h); g = np.where(m, .65 * j2 + .25 * am, g)
        m = tag == 2; C[m] = mix(dong(P, n, .35), A(1.15, .80, .34), ss(.35, .8, fine)[:, None])[m]; h = np.where(m, .004 * fine, h); g = np.where(m, .12, g); m = tag == 3; C[m] = A(2.2, 1.2, .25); g = np.where(m, 1.4, g); return C, h, g
    return dict(body=B, hard=H, form=form, look=look, joint=lambda V: np.zeros((len(V), 4)), vox=.032, tris=2200, size=384, ao=.35, smooth=5)
MAKE2.update(ten=ten, thap=thap, gian=gian, thanh=thanh, quy=quy)
if __name__ == '__main__': run2(*sys.argv[1:3])
