"""Lạc Long Quân, thủy tổ dòng rồng: nửa người khoác giáp đồng vảy rồng, nửa người trần xăm rồng thời Lý, mũ sừng rồng, tóc dài buộc cao, tay phải cầm kiếm sắt nung.
Thân lấy lại từ than.py. Chạy: python bake.py lac <thư mục ra>"""
from common import *
from paint import C, mix, vn, fbm, cells, level, scales
import body as BD, than, rongly
from scipy.spatial import cKDTree
SIZE = dict(hip=.98, neck=.66, shoulder=.30, shoulderY=.54, upper=.31, fore=.28, thigh=.46, shin=.45)

# ---------- Hình xăm: một con cuộn từ hông trái lên ngực phải, một con lớn dọc lưng, một con quấn cánh tay ----------
def xam():
    a = rongly.Giay((-.30, .92, .30, 1.62), 1024); rongly.ve(a, rongly.cong((-.115, 1.475), (-.185, 1.405), (-.120, 1.345), (-.020, 1.370), (.045, 1.315), (-.030, 1.255), (-.125, 1.240), (-.130, 1.165), (-.030, 1.150), (.070, 1.170), (.105, 1.110), (.030, 1.065), (-.060, 1.060), (-.100, 1.010), n=220), .050, 1, ngoc=False, chan=False)
    b = rongly.Giay((-.30, .92, .30, 1.62), 1024); rongly.ve(b, rongly.luon((.060, 1.470), (-.020, .985), 2.7, .105, 200), .058, -1, ngoc=True)
    c = rongly.Giay((0, -.62, .46, .06), 1024); rongly.ve(c, rongly.cong((.12, -.05), (.33, -.11), (.34, -.21), (.12, -.27), (.09, -.37), (.30, -.44), (.33, -.53), n=200), .050, 1, ngoc=False, chan=False)
    return [(g.box, *g.xong()) for g in (a, b, c)]
def lay_anh(q, X, Y):  # đọc tấm hình xăm: nét, mảng, quãng đường
    (x0, y0, x1, y1), *L = q; h, w = L[0].shape; u, v = (X - x0) / (x1 - x0) * (w - 1), (y1 - Y) / (y1 - y0) * (h - 1); ok = (u >= 0) & (v >= 0) & (u <= w - 1) & (v <= h - 1); i, j = np.clip(u, 0, w - 1).astype(int), np.clip(v, 0, h - 1).astype(int); return [a[j, i] * ok for a in L]
_X = None

LUA = lambda k: mix(mix(C(.22, .006, .002), C(1., .12, .010), ss(0., .45, k)), C(1., .74, .26), ss(.45, 1., k))
def to(H):
    def f(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
        global _X; me = z
        if mat == 'da':  # da trần có hình xăm; nhám lẻ .47 là dấu để shader biết chỗ nào là mực xăm
            c = mix(C(.50, .270, .170), C(.66, .400, .270), big) * (.94 + .12 * fine)[:, None]; ro = .46 + .10 * fine; h += .0005 * fbm(p * 240, 2); _X = _X or xam()
            if name == 'abs':
                y0, s_ = H['h'], (H['sy'] - H['h']) / .53; u, v = np.abs(p[:, 0]), (p[:, 1] - y0) / s_; f_ = ss(.02, .06, p[:, 2]); w_ = .064; col_ = ss(.004, .016, u) * ss(w_ + .006, w_ - .012, u); row = np.ones(len(p), np.float32)
                for r in (.105, .165, .225): row = row * ss(.002, .012, np.abs(v - r - .10 * u))
                six = col_ * row * ss(.04, .07, v) * f_; h += .0070 * six; c = c * (1 - .30 * (1 - six) * ss(w_ + .012, w_ - .004, u) * ss(.05, .09, v) * ss(.32, .28, v) * f_)[:, None]
                n1, m1, s1 = lay_anh(_X[0], p[:, 0], p[:, 1]); n2, m2, s2 = lay_anh(_X[1], -p[:, 0], p[:, 1]); q = p[:, 2] > .02; n_, m_, s_ = np.where(q, n1, n2), np.where(q, m1, m2), np.where(q, s1, s2)
            else:
                a, e = H['rest']['armL'][0], H['rest']['foreL'][1]; el = H['rest']['foreL'][0]; d = unit(el - a); t = (p - a) @ d; fr = unit(A(0, 0, 1) - d * d[2]); sd = np.cross(d, fr); q = p - a - t[:, None] * d; g = (np.arctan2(q @ sd, q @ fr) / (2 * np.pi)) % 1; n_, m_, s_ = lay_anh(_X[2], g * .46, -t * 1.35)
            c = mix(c, C(.34, .14, .09), .45 * grime + .30 * grime); c = mix(c, C(.115, .030, .026), m_ * .26); c = mix(c, C(.055, .010, .012), ss(.15, .6, n_) * .92); em = np.clip(ss(.12, .6, n_) * .95 + m_ * .20, 0, 1); ro = mix(ro, .42 * one, n_); me = np.where(em > .02, .10, 0).astype(np.float32)
        elif mat == 'vay':  # vảy đồng chồng như ngói: lòng vảy đồng sẫm ngả xanh gỉ, mép mòn sáng vàng, khe hắt than hồng
            w = {'pau0': .046, 'pau1': .046, 'pau2': .046, 'vaiC': .046}.get(name, .034); a, e, i = scales(uv, w); q = np.clip(a / (w * .15), 0, 1); c = mix(C(.050, .036, .024), C(.300, .170, .070), .15 + .85 * i * (.4 + .6 * big)); pt = ss(.50, .72, fbm(p * 13 + 4, 3)) * (1 - e); c = mix(c, C(.050, .190, .160), pt * .55); c = mix(c, C(.98, .62, .24), np.clip(e * .85 + wear * .6, 0, 1)); h += a; ro = .36 + .16 * fine - .10 * e + .25 * pt; me = .88 - .5 * pt; c = c * (.45 + .55 * ss(0, .22, q))[:, None] * (1 - .45 * grime)[:, None]
        elif mat == 'dong':  # đồng đen khắc vành hoa văn
            w = fbm(p * 26, 3); c = mix(C(.060, .040, .026), C(.235, .135, .060), ss(.25, .8, .5 * w + .5 * big)); ro = .32 + .22 * w; me = .90 * one; T = .040; v = uv[:, 1] / T; j = np.floor(v); f_ = v - j; u = uv[:, 0] / T; o = j.astype(int) % 2; r = np.hypot((u * 1.5) % 1 - .5, (f_ - .5) * 1.5); saw = np.abs((u * 2.2) % 1 - .5) * 2; g = np.where(o == 0, ss(.10, .05, np.abs(r - .34)) + ss(.13, .07, r), ss(.05, -.05, f_ - .18 - .64 * saw)); ln = ss(.09, .04, np.minimum(f_, 1 - f_)); g = np.clip((g * ss(.12, .20, f_) * ss(.12, .20, 1 - f_) + ln) * ss(.35, .65, near), 0, 1); c = mix(c, C(.86, .52, .18), g * .8); h += .0016 * g + .0008 * w; c = mix(c, C(1., .74, .34), wear * .85); ro = ro - .10 * wear; c = c * (1 - .55 * grime)[:, None]
        elif mat == 'son':  # lụa son sơn mài: sóng nước thếp vàng, gấu than hồng
            w = vn(np.stack([p[:, 0] * 44, p[:, 1] * 6, p[:, 2] * 44], 1)); c = mix(C(.085, .004, .005), C(.400, .020, .014), .15 + .8 * w); ro = .52 - .14 * w; h += .0044 * w; W_ = .085; gx, gy = uv[:, 0] / W_, uv[:, 1] / (W_ * .5); g = z.copy()
            for o in (0, 1): j = np.floor(gy / 2 - .5 * o); cx = (gx + .5 * o) % 1 - .5; cy = gy / 2 - .5 * o - j; r = np.hypot(cx, cy * 1.0); q = ss(.055, .020, np.abs(((r * 7.0) % 1) - .5) * .5) * (r < .5) * (cy > 0); g = np.maximum(g, q * (1 if o else .8))
            v = uv[:, 1]; vm = max(float(v.max()), 1e-4); gau = ss(.42, .95, v / vm); g = g * gau; c = mix(c, C(.95, .56, .16), g * .85); me = .8 * g; ro = mix(ro, .30 * one, g); c = c * (1 - .55 * grime)[:, None]; c = mix(c, C(.70, .10, .04), wear * .3)
        elif mat == 'den': w = vn(np.stack([p[:, 0] * 40, p[:, 1] * 6, p[:, 2] * 40], 1)); c = mix(C(.006, .005, .006), C(.050, .034, .032), .2 + .7 * w); ro = .80 * one; h += .0046 * w; c = c * (1 - .5 * grime)[:, None]  # vải quần then
        elif mat == 'dai': q = np.abs(((uv[:, 1] / .020 + uv[:, 0] * 2.5) % 1) - .5) * 2; w = vn(np.stack([uv[:, 0] * 30, uv[:, 1] * 9, z + 3], 1)); c = mix(C(.13, .004, .005), C(.52, .024, .016), .2 + .7 * w); ro = .46 * one; h += .0034 * w; l = ss(.86, .96, q); c = mix(c, C(.95, .58, .18), l * .8); me = .8 * l; c = c * (1 - .5 * grime)[:, None]
        elif mat == 'sat':  # lưỡi sắt nung: sắt rèn đen, vệt búa; độ nóng (kênh sáng) cao ở mép, thấp ở sống, rãnh máu khắc rồng. Kim loại .36 là dấu cho shader
            u, v = uv[:, 0], uv[:, 1]; w = fbm(np.stack([p[:, 0] * 40, p[:, 1] * 15, p[:, 2] * 40], 1), 3); c = mix(C(.020, .016, .017), C(.105, .078, .070), .25 + .75 * w); ro = .34 + .26 * w; me = .36 * one; h += .0014 * w; em = np.clip(.10 + .62 * ss(.30, 1.0, u + .18 * (w - .5)) + .30 * ss(.90, 1., u), .02, 1); c = mix(c, C(.48, .34, .28), ss(.90, .98, u) * .6)
            s_ = (-(p[:, 1] - 1.0) - .22) / 1.30; lx = (p[:, 0] - 1.5); wv = .013 * np.sin(s_ * 44 * (1 + .25 * s_)) * (1 - .6 * s_); d = np.abs(lx - wv); ok = ss(.02, .06, s_) * ss(.86, .78, s_); r = ss(.0062, .0030, d) * ok; c = mix(c, C(.010, .006, .006), r * .8); em = np.clip(em + .55 * r, 0, 1); h -= .0020 * r; fn = ss(.0030, .0012, np.abs(d - .0135)) * ok * (np.sin(s_ * 260) > -.2); em = np.clip(em + .30 * fn, 0, 1)
        elif mat == 'than': c = mix(C(.90, .10, .012), C(1., .66, .18), ss(.3, .7, fbm(p * 55, 3))); ro = .12 * one; em = .60 * one  # ngọc than hồng
        elif mat == 'sung':  # sừng rồng: gốc đồng đen, ngọn đỏ rực
            t = np.clip(uv[:, 1] / max(float(uv[:, 1].max()), 1e-4), 0, 1); s_ = vn(np.stack([uv[:, 0] * 160, uv[:, 1] * 10, z], 1)); k = np.clip(ss(.35, 1.0, t + .25 * (s_ - .5)), 0, 1); c = mix(mix(C(.050, .030, .022), C(.20, .105, .052), s_), LUA(k), ss(.05, .5, k)); ro = .34 * one; me = .5 * (1 - k); em = .55 * k ** 1.5; h += .0020 * s_ * (1 - k); c = mix(c, C(.9, .55, .22), wear * .6 * (1 - k))
        else: return None
        return c, ro, me, em, h
    return f

def make():
    goc = BD.build; B = than.build(); BD.build = lambda *a: B
    s = Hero(None, SIZE, None); BD.build = goc; add, Y, sc, h = s.add, s.Y, s.sc, s.h; TR = 'gold'; rng = np.random.default_rng(3); J = rng.uniform(-1, 1, 400)
    # ---------- Đầu ----------
    g, i, dy = B['mieng']; n0 = len(s.out); tam = g.out; g.out = []; g.mat(i)
    for q in g.out: q['m'] = M(q['m'].V + A(0, dy, 0), q['m'].F, q['m'].uv).sure(); w0 = q['w']; q['w'] = (lambda P, w0=w0: gop(w0(P - A(0, dy, 0)))); q['mat'] = 'skin' if q['n'] == 'head' else q['mat']; s.out.append(q)
    s.eyes(.0168); s.brow(k=1.7, pts=((-.0235, .0155, .0030), (-.006, .0230, .0040), (.016, .0330, .0030), (.044, .0400, -.0005)))
    mz = lambda a, b: s.face(a, b); ey = s.eye[1]
    top = A(0, s.top, 0); nut = A(0, s.top + .050, -.055)  # búi tóc
    HL = lambda V: V[:, y] - (sc[1] + .046 - .125 * ss(.050, -.045, V[:, z]) - .090 * ss(.052, .080, np.abs(V[:, x])) * ss(.064, .030, V[:, z]) * (V[:, z] > -.02)); s.scalp(HL, d=.010)
    for r, (m, el, L) in enumerate(((13, .18, 1), (11, .62, 1), (8, 1.05, 1))):  # tóc vuốt ngược về búi
        for k in range(m):
            a = (k + .5 * r) / m * 2 * np.pi; d = A(np.sin(a) * np.cos(el), np.sin(el) + .05, np.cos(a) * np.cos(el)); q0, q1 = s.hr(d, 1.045), s.hr(d * A(.7, 1, .7) + A(0, .75, -.25), 1.13); add(f'hair{r}{k}', lock([q0 - unit(d) * .010, q0 * .55 + q1 * .45 + unit(d) * .014, q1, nut + A(.022 * np.sin(a), -.016, .022 * np.cos(a))], .030, .012, 6, up=d, tip=.55), 'hair', 'head', dens=.6)
    add('bui', ball((.046, .040, .046), 12, 8, nut + A(0, .004, 0)), 'hair', 'head', dens=.8); add('dayb', lathe([(.034, .022), (.050, .014), (.050, -.012), (.036, -.022)], 16).at(rot((1, 0, 0), -38), nut + A(0, .020, -.024)), TR, 'head', dens=.8)
    TA = [nut + A(0, .030, -.030), nut + A(0, .050, -.160), nut + A(0, -.110, -.270), nut + A(0, -.330, -.310), nut + A(0, -.590, -.300)]; pw = ('path', ['head', 'tocA', 'tocB', 'tocC'], TA[:1] + TA[1:4] if 0 else [TA[0], TA[1], TA[2], TA[3], TA[4]][:4]); pw = ('path', ['tocA', 'tocB', 'tocC'], [TA[0], TA[2], TA[3], TA[4]])
    for k in range(9):  # đuôi tóc dài buông sau lưng
        a = k * 2.4; rr = .018 + .030 * (k / 9) ** .5; o = A(np.sin(a) * rr, np.cos(a) * rr * .6, 0); e = A(np.sin(a) * (rr * 2.6 + .030), .035 * J[k], .05 * np.cos(a)); add(f'toc{k}', lock([TA[0] + o * .6, TA[1] + o * 1.2, TA[2] + o * 1.5, TA[3] + e, TA[4] + e * 1.35 + A(0, .10 * J[k + 20], 0)], .046, .017, 11, up=(0, .6, -1), tip=.03, root=.6), 'hair', pw, dens=.5)
    s.chain('head', ['tocA', 'tocB', 'tocC'], [TA[0], TA[2], TA[3], TA[4]], [60, 30, 18], drag=5, grav=4.5, wall=.170)
    for sd in (1, -1):  # hai lọn dài buông trước vai
        P = [s.hr((sd * .80, .30, .55), 1.05), s.hr((sd * 1.0, -.15, .42), 1.12), s.HB + A(sd * .118, -.055, .070), s.HB + A(sd * .128, -.200, .120), s.HB + A(sd * .112, -.330, .150)]; nm = 'L' if sd > 0 else 'R'; add(f'lon{nm}', lock(P, .0155, .0085, 10, up=(sd, .1, .5), tip=.05), 'hair', ('path', ['head', 'lonA' + nm, 'lonB' + nm], [P[1], P[2], P[4]]), dens=.7); add(f'lonb{nm}', lock([p + A(sd * .010, -.01, -.016) for p in P[:4]], .0120, .0070, 8, up=(sd, .1, .5), tip=.05), 'hair', ('path', ['head', 'lonA' + nm, 'lonB' + nm], [P[1], P[2], P[4]]), dens=.7); s.chain('head', ['lonA' + nm, 'lonB' + nm], [P[1], P[2], P[4]], [110, 60], drag=7, grav=3)
    for r in range(7):  # râu cằm ngắn vuốt nhọn
        t = (r / 6 - .5) * 2; x0 = .021 * t; y0 = ey - .119 + .020 * abs(t) ** 2; L = .070 - .034 * abs(t); add(f'beard{r}', lock([A(x0, y0 + .004, mz(x0, y0) - .004), A(x0 * .9, y0 - L * .5, mz(x0, y0) + .008), A(x0 * .35, y0 - L, mz(x0, y0) + .014)], .0088, .0058, 5, up=(t * .6, .1, 1), tip=.06), 'hair', 'head', dens=.9)
    y0 = ey - .0650; add('must', lock([A(.002, y0 + .003, mz(.002, y0) + .0025), A(.016, y0 - .001, mz(.016, y0) + .0050), A(.031, y0 - .013, mz(.030, y0 - .01) + .0055), A(.040, y0 - .036, mz(.036, y0 - .02) + .0050)], .0056, .0038, 8, up=(.2, .3, 1), tip=.06), 'hair', 'head', mirror=True, dens=1.0)
    # mũ: vành đồng, trán dựng ngọn lửa ba lớp, hai sừng rồng vuốt ra sau có nhánh
    bd = s.band(.036, .015, .018, .030, 'dong', TR); fz = bd.V[np.abs(bd.V[:, x]) < .012][:, z].max(); b0 = A(0, sc[1] + .048, fz + .004); add('gem', flatmesh(octa(.0135, .024, .011, b0 + A(0, .004, .006))), 'than', 'head', dens=1.6)
    for k, (q, L, w) in enumerate((((0, 1, -.15), .150, .030), ((.42, 1, -.12), .112, .022), ((.95, .85, -.10), .088, .018))): d = unit(A(*q)); o = b0 + A(.030 * k, .012 - .004 * k, -.008 * k * k); sdv = A(.030 * (1 if k else 0), 0, 0); P = [o, o + d * L * .35 + sdv * .5 + A(0, 0, .016), o + d * L * .72 - sdv * .2 + A(0, 0, .012), o + d * L + sdv * .6 + A(0, 0, -.014)]; add(f'lua{k}', sweep(spline(P, 7), SEC4, size=lambda t, w=w: (w * (np.sin(np.pi * min(1, .25 + .75 * t)) + .02), .0085 * (1 - t) + .001), up=(0, 0, 1)), TR, 'head', mirror=k > 0, dens=1.1)
    HP = [A(.098, .046, .010), A(.150, .090, -.020), A(.176, .165, -.085), A(.170, .245, -.170), A(.196, .330, -.235)]; HP = [sc + p for p in HP]; add('sung', sweep(spline(HP, 16), ngon(7, 1), size=lambda t: (.0215 * (1 - t) ** .75 * (1 + .10 * np.sin(t * 40)) + .0012,) * 2, up=(0, 0, 1)), 'sung', 'head', mirror=True, dens=1.2)
    add('sungB', sweep(spline([HP[2] + A(0, -.01, 0), HP[2] + A(.046, .050, .010), HP[2] + A(.056, .125, -.006)], 8), ngon(6, 1), size=lambda t: (.0125 * (1 - t) ** .75 + .001,) * 2, up=(0, 0, 1)), 'sung', 'head', mirror=True, dens=1.1); add('sungC', sweep(spline([HP[3], HP[3] + A(-.028, .045, -.030), HP[3] + A(-.024, .100, -.050)], 6), ngon(5, 1), size=lambda t: (.0095 * (1 - t) ** .75 + .001,) * 2, up=(0, 0, 1)), 'sung', 'head', mirror=True, dens=1.0); add('chansung', lathe([(.024, .016), (.033, .008), (.033, -.010), (.026, -.018)], 12).at(rot((0, 0, 1), -52), HP[0] + A(.006, .004, 0)), TR, 'head', mirror=True, dens=.8)
    cw0 = ('mix', {'chest': .55, 'neck': .45})
    # ---------- Thân: trần có hình xăm, giáp vảy đồng khoác chéo nửa trái ----------
    ab = B['than'].clip(lambda V: np.minimum(V[:, y] - (h - .03), s.sy + .125 - V[:, y])); add('abs', s.cyl(ab), 'da', 'body', dens=1.9, lod=.5)
    cheo = lambda V: V[:, x] - (-.020 - .62 * (V[:, y] - 1.30)) * 1.0; ao = lambda V: np.minimum.reduce([cheo(V), .262 - V[:, x], V[:, y] - (h + .02), s.sy + .085 - V[:, y] - .10 * ss(.10, .02, np.abs(V[:, x]))])
    s.shell('giap', ao, lambda V: .020 + .010 * ss(1.28, 1.42, V[:, y]) * (V[:, z] > 0), 'vay', TR, tr=.0080, dens=1.25, lod=.5, smooth=2)
    st = lambda w, a, k: (lambda V: w - np.abs(V[:, y] - (a + k * V[:, x]))); s.shell('dayc', lambda V: np.minimum.reduce([st(.024, 1.335, -.62)(V) if 0 else st(.026, 1.345, .78)(V), .25 - np.abs(V[:, x]), V[:, y] - (h + .05), s.sy + .08 - V[:, y]]), lambda V: .012 + .026 * ss(-.02, .03, cheo(V)), 'dai', TR, tr=.0048, dens=.9, lod=.6, thick=.010)
    m0 = s.front(.040, 1.385) + A(0, 0, .046); md = lathe([(.0001, .010), (.018, .012), (.025, .006), (.054, .004), (.060, .012), (.066, -.004), (.058, -.014)], 24); md.uv = md.V[:, [0, 2]] * .060 / .062; add('medal', md.at(rot((1, 0, 0), 80), m0), 'medal', 'chest', dens=2.0)
    # kiềng đồng ba vòng quanh cổ
    for k, (yy, r_, d_) in enumerate(((s.HY - .088, .084, .016), (s.HY - .064, .080, .013), (s.HY - .044, .077, .010))): a = np.linspace(0, 2 * np.pi, 27)[:-1]; P = np.stack([np.sin(a) * r_, yy + .014 * np.cos(a) * -1 + 0 * a, np.cos(a) * r_ * 1.02 - .006], 1); add(f'kieng{k}', sweep(P, ngon(6, 1), size=lambda t, d_=d_: (d_, d_), up=(0, 1, 0), closed=True), TR if k == 1 else 'dong', cw0, dens=.9)
    # cổ giáp dựng bên trái
    c0 = lathe([(.116, s.HY - .118), (.132, s.HY - .088), (.158, s.HY - .052)], 16, 1, .94, .09, .56); cw = ('mix', {'chest': .8, 'neck': .2}); add('co', c0.rim(.010), 'dong', cw, dens=1.0); add('coT', trim(c0, .0062, .028, 5, 0.), TR, cw, dens=.7)
    # ---------- Vai trái: bốn tầng lá đồng vảy rồng, sống vai dựng vây lửa. Vai phải trần ----------
    at = lambda m, tilt=-30, dyy=0.: s.pau_at(m, tilt, dyy, (.016, .008, 0))
    for k, (R, t0, t1, d_) in enumerate(((.170, 0., 1.20, .020), (.176, .82, 1.45, -.030), (.170, 1.02, 1.62, -.082), (.158, 1.12, 1.74, -.130))):
        d = dome(R, t0, t1, (1.02, .84, 1.06), .045, n=5, nu=26, nv=7 if k == 0 else 4); d = d if k == 0 else d.clip(lambda V: .05 + V[:, x]); add(f'pau{k}', at(d.rim(.012), -30, d_), 'vay', 'pauL', dens=1.25); add(f'pauT{k}', at(trim(d, .0082, .030, 5, .002, pick=lambda c, V: np.ptp(V, axis=0).max() > .12), -30, d_), TR, 'pauL', dens=.8)
    Rv = rot((0, 0, 1), -30); vo = s.a1 + A(.016, .008, 0)
    for k, (a, L) in enumerate(((-.62, .13), (-.30, .185), (.04, .215), (.38, .175), (.70, .12))):  # vây lửa dọc sống vai, ngọn ngả ra sau
        b = vo + Rv @ A(np.sin(a) * .155, .020 + np.cos(a) * .140, .0); d = unit(Rv @ A(np.sin(a), np.cos(a), 0)); P = [b - d * .02, b + d * L * .45 + A(0, 0, .018), b + d * L * .85 + A(0, .0, -.030), b + d * L + A(0, .010, -.090)]; add(f'vay{k}', sweep(spline(P, 7), SEC4, size=lambda t: (.046 * (1 - t) ** .8 + .001, .0100 * (1 - t) + .001), up=(0, 0, 1)), 'sung', 'pauL', dens=1.0)
    # ---------- Tay ----------
    s.armskin(mat='skin', dens=1.35); s.out[-1]['mat'] = 'da'; s.hand('skin'); add('armlet', s.arm_at(lathe([(.0680, .024), (.0780, .015), (.0780, -.015), (.0680, -.024)], 18), .80), 'dong', 'armL', mirror=True, dens=.9)
    s.bracer([(.0800, -.055), (.0775, -.085), (.0700, -.130), (.0610, -.185), (.0590, -s.L2 + .004)], 'vay', TR, cut=.026, tr=.0070, dens=1.15); ob = unit(A(.45, 0, -.89))
    for k, L in enumerate((.125, .090)): b = ob * .064 + A(0, -.085 - .070 * k, 0); add(f'cuaT{k}', s.fo(sweep(spline([b, b + ob * L * .5 + A(0, L * .30, 0), b + ob * L * .7 + A(0, L * .95, 0)], 6), SEC4, size=lambda t: (.0075 * (1 - t) + .001, .024 * (1 - t) ** .8 + .001), up=ob)), 'sung', 'foreL', mirror=True, dens=.9)
    add('quan', s.fo(lathe([(.0610, -.205), (.0680, -.212), (.0680, -.232), (.0590, -.240)], 16)), 'dai', s.WF, mirror=True, dens=.8)
    # ---------- Hông ----------
    yb = h + .045; s.belt('sash', yb + .045, .105, .016, 'dai', bul=.012, wob=.004); f = s.belt('belt', yb - .005, .060, .032, 'dong', TR, bul=.008, tr=.0066); zf = f(np.array([0.]), .038)[0]; kh = lathe([(.0001, .012), (.020, .014), (.028, .006), (.058, .005), (.064, .014), (.072, -.004), (.060, -.016)], 24); kh.uv = kh.V[:, [0, 2]] * .060 / .066; add('buckle', kh.at(rot((1, 0, 0), 88), zf + A(0, 0, .010)), 'medal', 'hips', dens=2.0); add('buckleG', flatmesh(octa(.017, .017, .012, zf + A(0, 0, .022))), 'than', 'hips', dens=1.2)
    s.pants('den', y0=s.ky - .17, puff=.034, base=.014, fold=.010, hem=TR)
    for nm, a, L, w0, w1, st_ in (('plF', 0, .66, .135, .190, 60), ('plB', 96, .72, .185, .300, 46), ('plC', 142, .84, .180, .320, 40), ('plD', 180, .88, .150, .300, 38)):  # vạt áo dài
        s.plate(nm, a, yb - .020, L, w0, w1, 'son', TR, out=.026, flare=.120, curve=.34, tip=lambda q: .050 * (1 - np.abs(q)) + .012 * np.sin(q * 9), stiff=st_, thick=.006, nu=12, nv=9, tr=.0066, dens=.85, r=.126)
    for nm, a in (('tzA', 46), ('tzB', 92), ('tzC', 138)): s.plate(nm, a, yb - .016, .34, .165, .195, 'vay', TR, out=.046, flare=.095, curve=.42, tip=lambda q: .045 * (1 - q * q), layers=2, stiff=105, thick=.012, nu=8, nv=5, tr=.0066, dens=1.05, r=.150)
    nt = s.ring(yb + .040)(np.array([np.radians(62)]), .034)[0]; add('nutd', ball((.030, .034, .024), 10, 7, nt), 'dai', 'hips', dens=.8)  # nút đai, hai dải lụa dài bay sau
    for k, (o, L) in enumerate(((0., .78), (.035, .62))):
        P = [nt, nt + A(.030 + o, -.10, .010), nt + A(.055 + o, -.34, -.015), nt + A(.070 + o * 2, -L, -.050)]; Q = spline(P, 12); wd = lambda u, v: Q[np.clip(np.rint(v * 12).astype(int), 0, 12)] + np.stack([(u - .5) * (.050 + .050 * v) * .35, 0 * u, (u - .5) * (.050 + .060 * v)], 1); n1 = ('path', ['hips', f'dlA{k}', f'dlB{k}'], [P[0], P[1], P[3]]); add(f'dai{k}', grid(3, 12, wd, scale=(.10, L)), 'son', n1, dens=.7); s.chain('hips', [f'dlA{k}', f'dlB{k}'], [P[0], P[1], P[3]], [26, 12], drag=3.6, grav=7)
    # ---------- Chân ----------
    s.greave('dong', TR, d=.020, flare=.014, up=.072, tr=.0076); add('knee', s.knee_at(flatmesh(octa(.062, .105, .050)), .058), 'vay', 'kneeL', mirror=True, dens=1.2); add('kneeG', s.knee_at(flatmesh(octa(.017, .032, .014)), .102), 'than', 'kneeL', mirror=True, dens=1.0)
    s.boot('leather', 'dong', curl=.050, wide=.006, capz=.060, ankle=TR)
    # ---------- Kiếm sắt nung: chuôi dài quấn lụa, chắn tay hai đầu cuộn xoáy kiểu dao găm Đông Sơn, lưỡi rộng bản một sống ----------
    aw = s.aw; aw('grip', lathe([(.0200, .235), (.0225, .15), (.0215, .04), (.0230, -.095)], 10), 'wrap', .9); s.rings('ring', (.235, .070, -.095), .0222, TR, h=.012, d=.009)
    aw('dom', lathe([(.0001, .330), (.030, .322), (.046, .300), (.040, .282), (.024, .262), (.022, .236)], 14), 'dong', 1.0); aw('domG', ball((.013, .008, .013), 8, 5, (0, .331, 0)), 'than', .8)
    for sd in (1, -1):  # chắn tay: xoáy ốc đôi
        a = np.linspace(0, 1, 30); r = .046 * (1 - .78 * a); th = np.pi * .5 - a * 4.2 * np.pi * .9; cx = A(sd * .088, -.128, 0); P = np.stack([cx[0] + sd * r * np.cos(th - 1.9), cx[1] - .002 + r * np.sin(th - 1.9) * 1.0, 0 * a], 1); P = np.vstack([A(0, -.118, 0), A(sd * .030, -.110, 0), P]); aw(f'chan{sd}', sweep(relax(P, 1), SEC4, size=lambda t: (.0190 * (1 - .55 * t), .0125 * (1 - .55 * t)), up=(0, 0, 1)), 'dong', 1.0)
    aw('chanG', flatmesh(octa(.030, .040, .030, (0, -.125, 0))), TR, 1.0); aw('chanN', flatmesh(octa(.013, .019, .034, (0, -.125, 0))), 'than', 1.0); aw('khau', flatmesh(lathe([(.030, -.140), (.040, -.165), (.040, -.205), (.030, -.225)], 8, 1.15, .62)), 'dong', 1.0)
    CV = lambda P, n=26: spline([A(*p, 0) for p in P], n); tw = [(0, 1), (.80, .80), (1, .08)]; pf = [(0, 1.0), (.16, 1.0), (.30, .80), (.62, .66), (.82, .42), (1, 0)]
    SR, SL = CV([(.0, -.205), (.0, -.45), (.0, -.80), (.0, -1.15), (.005, -1.38), (.019, -1.555)]), CV([(.0, -.205), (.0, -.45), (.0, -.80), (.0, -1.15), (.005, -1.38), (.019, -1.555)])
    ER, EL = CV([(.044, -.205), (.060, -.285), (.050, -.50), (.052, -.85), (.066, -1.18), (.064, -1.38), (.022, -1.56)]), CV([(-.044, -.205), (-.062, -.285), (-.050, -.50), (-.050, -.85), (-.058, -1.18), (-.044, -1.38), (.018, -1.56)])
    aw('luoiR', blade2(ER, SR, pf, .0190, 26, tw), 'sat', 1.35); aw('luoiL', blade2(EL, SL, pf, .0190, 26, tw), 'sat', 1.35)
    for k, yy in enumerate((-.262, -.318)): aw(f'ngR{k}', sweep(spline([A(.045, yy, 0), A(.084 - .014 * k, yy - .004, 0), A(.104 - .022 * k, yy + .052 - .010 * k, 0)], 6), SEC4, size=lambda t: (.007 * (1 - t) + .001, .017 * (1 - t) + .001), up=(0, 1, 0)), 'sat', .9); aw(f'ngL{k}', sweep(spline([A(-.045, yy, 0), A(-.084 + .014 * k, yy - .004, 0), A(-.104 + .022 * k, yy + .052 - .010 * k, 0)], 6), SEC4, size=lambda t: (.007 * (1 - t) + .001, .017 * (1 - t) + .001), up=(0, 1, 0)), 'sat', .9)  # ngạnh gốc lưỡi
    for q in s.out:  # dưới 24 nghìn đỉnh: viền chỉ và các vòng tròn bớt cạnh, mắt không nhận ra
        if not q.get('lod') and (q['n'] in ('giapT', 'bandT', 'daycT', 'greaveT', 'beltT', 'pantsT', 'kieng0', 'kieng1', 'kieng2', 'sash', 'chan1', 'chan-1', 'buckle', 'medal', 'plBT0', 'plCT0', 'plDT0', 'plFT0', 'boot') or q['n'][:4] in ('pau0', 'pauT')): q['lod'] = .62
        if q['n'] == 'head': q['lod'] = .74
    R = s.done(pal=dict(skin=((.50, .270, .170), (.66, .400, .270)), hair=((.006, .005, .006), (.050, .036, .034)), hairtip=(.10, .030, .020), hairshine=(.10, .070, .055), brow=(.010, .006, .006), iris=((.85, .16, .01), (1., .80, .25)), eyeglow=.85, gold=((.46, .200, .045), (.98, .60, .20)), leather=((.016, .010, .010), (.070, .040, .034)), wrap=((.100, .006, .008), (.380, .030, .024)), marks=None, shadow=(.26, .17, .20)))
    R['to'] = None; R['h'], R['sy'] = s.h, s.sy; R['rest'] = s.rest; R['O'] = s.O; R['sc'] = sc; R['to'] = Goi(to(R)); return R
class Goi:  # paint.run tra H['to'] như một bảng rồi mới gọi như một hàm; ở đây chỉ dùng cách gọi hàm
    def __init__(s, f): s.f = f
    def __contains__(s, k): return False
    def __call__(s, *a): return s.f(*a)
def gop(W):  # xương hàm, mày, mí chưa có ở lượt nướng này: dồn về xương đầu, mat.py gắn lại sau
    o = {}
    for k, v in W.items(): k = 'head' if k in ('jaw', 'browL', 'browR', 'lidL', 'lidR') else k; o[k] = o.get(k, 0) + v
    return o
