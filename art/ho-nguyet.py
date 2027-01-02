"""Trang phục Trăng Máu của Hố Đen: giáp đúc bằng đá mặt trăng trắng bạc, khe nứt rỉ ánh đỏ, trăng lưỡi liềm lớn dựng sau đầu và xoè trên vai, đại kiếm là một vành trăng ôm viên trăng máu.
Chạy: python bake.py ho-nguyet <thư mục ra>"""
from cu import *
from common import octa, flatmesh, blade2, dome
from ho import moon
from paint import C, ss, mix, vn, fbm, cells, level
x, y, z = 0, 1, 2
BAC = lambda k: mix(mix(C(.060, .058, .085), C(.330, .325, .390), ss(0., .5, k)), C(.80, .77, .80), ss(.45, 1., k))  # bóng trăng, bạc, sáng trăng
MAU = lambda k: mix(mix(C(.050, .002, .006), C(.56, .012, .018), ss(0., .5, k)), C(1., .30, .16), ss(.55, 1., k))

def ho_(p, w, seed, lo):  # hố va chạm: lòng hố, vành hố
    d, e, i, _ = cells(p + .2 * w * fbm(p / w * .9, 2)[:, None], w, seed); r = .16 + .30 * i; on = i > lo; return ss(r, r * .70, d) * on, np.exp(-((d - r * 1.06) / .050) ** 2) * on, e, i
def to(mat, p, uv, name, near, edge, wear, grime, big, fine, one, z, h, em):
    me = z
    if mat in ('trang', 'bac'):  # đá mặt trăng: biển tối loang, hố va chạm hai cỡ, vài khe nứt rỉ đỏ
        T = mat == 'trang'; l1, v1, _, i1 = ho_(p, .075 if T else .060, 3, .45 if T else .62); l2, v2, _, _ = ho_(p, .026, 7, .50); bien = ss(.46, .62, fbm(p * 7 + 2, 3)); k = .66 + .26 * (big - .5) + .16 * (fine - .5) - .30 * bien - .20 * l1 + .30 * v1 - .12 * l2 + .16 * v2
        q = p + .012 * np.stack([fbm(p * 26, 2), fbm(p * 26 + 5, 2), fbm(p * 26 + 9, 2)], 1); e = cells(q, .085, 11)[1]; on = ss(.50, .62, fbm(p * 6 + 4, 2)); nut = ss(.030, .008, e) * on; ria = ss(.15, .0, e) * on
        c = BAC(np.clip(k, 0, 1)); ro = .40 + .20 * bien + .12 * fine; me = .42 * one; h += -.0050 * l1 + .0030 * v1 - .0018 * l2 + .0012 * v2 - .0028 * nut; c = c * (1 - .55 * grime)[:, None]; c = mix(c, C(.96, .93, .95), wear * .7); c = mix(c, MAU(.35), ria * .45); c = mix(c, MAU(.55 + .45 * vn(p * 45)), nut); em = .46 * nut + .03 * ria
    elif mat == 'vien':  # gờ bạc mài bóng
        c = BAC(.84 + .16 * big); ro = .22 + .12 * fine; me = .92 * one; c = mix(c, C(1., .98, .98), wear * .6)
    elif mat == 'huyet':  # gờ máu trăng
        k = np.clip(.45 + .5 * vn(p * 34) + .25 * (big - .5), 0, 1); c = MAU(k); em = .20 + .32 * k; ro = .25 * one; me = .2 * one
    elif mat == 'den':  # sơn đen, trăng khuyết bạc cẩn rải rác, sao li ti
        T = .052; a = uv / T; b = z
        for dx in (0, 1):
            g = a + .5 * dx; o = np.floor(g); q0 = g - o - .5; s_ = np.sin(o[:, 0] * 12.9 + o[:, 1] * 78.2 + dx * 3) * 43758.5; s_ = s_ - np.floor(s_); w = s_ * 6.28; r = np.hypot(q0[:, 0], q0[:, 1]); r2 = np.hypot(q0[:, 0] - .10 * np.cos(w), q0[:, 1] - .10 * np.sin(w)); b = np.maximum(b, ss(.25, .23, r) * ss(.185, .205, r2) * (s_ > .35))
        d, _, i, _ = cells(np.c_[uv * 1., z], .011, 5); sao = ss(.16, .08, d) * (i > .72); c = mix(C(.012, .008, .020), C(.055, .030, .060), big * .8 + .2 * fine); c = mix(c, BAC(.9), np.maximum(b, sao)); ro = .20 + .10 * fine; me = .85 * b; em = .10 * sao + .03 * b; h += .0011 * b; c = mix(c, C(.40, .30, .36), wear * .5)
    elif mat == 'luoitrang':  # lưỡi kiếm: vành trăng bạc, mép ngoài sáng lạnh, mép trong rỉ máu
        X, Y = p[:, 0] - 1.5, p[:, 1] - 1.0; Ys = [-1.88, -1.66, -1.38, -1.05, -.75, -.45, -.22]; eo = np.interp(Y, Ys, [-.02, .20, .34, .385, .33, .20, .05]); ei = np.interp(Y, Ys, [-.03, .030, .105, .145, .125, .045, -.03]); u = np.clip((X - ei) / np.maximum(eo - ei, .01), 0, 1)
        l1, v1, _, _ = ho_(p, .085, 3, .48); l2, v2, _, _ = ho_(p, .030, 7, .5); bien = ss(.46, .62, fbm(p * 7 + 9, 3)); k = .58 + .20 * (big - .5) - .30 * bien - .22 * l1 + .28 * v1 - .10 * l2 + .14 * v2 + .28 * ss(.55, .9, u); c = BAC(np.clip(k, 0, 1)); mai = ss(.80, .86, u); c = mix(c, C(.90, .90, .96), mai); mau = ss(.34, .0, u + .30 * (fbm(p * 16, 3) - .5)); c = mix(c, MAU(.30 + .6 * mau), ss(.10, .7, mau)); ro = mix(.36 + .2 * bien, .14 * one, mai); me = .5 + .4 * mai; em = .46 * ss(.35, 1., mau) + .10 * mai; h += -.0045 * l1 * (1 - mai) + .0028 * v1 * (1 - mai) - .0015 * l2 * (1 - mai)
    elif mat == 'matnguyet':  # cái đầu: trăng đang bị ăn, thân đỏ sẫm, còn một vành sáng bạc ở mép dưới, vết nứt toả từ một chỗ va
        q = (p - A(0, 1.930, .005)) / .185; d = q / np.linalg.norm(q, axis=1)[:, None]; l1, v1, _, _ = ho_(d, .62, 3, .40); l2, v2, _, _ = ho_(d, .24, 7, .45); bien = ss(.44, .62, fbm(d * 1.5 + 4, 3)); sang = d @ unit(A(.35, -.80, .30)); k = np.clip(.46 + .22 * (fbm(d * 7, 3) - .5) - .26 * bien - .16 * l1 + .24 * v1 - .10 * l2 + .14 * v2 + .28 * ss(-.5, .8, sang), 0, 1); c = MAU(k); em = .10 + .34 * k
        o = unit(A(-.30, .22, .92)); g = np.arccos(np.clip(d @ o, -1, 1)); X = unit(np.cross(A(0, 1, 0), o)); a = np.arctan2(d @ np.cross(o, X), d @ X); wob = .20 * (fbm(d * 5 + 2, 2) - .5) * 6 * np.minimum(g, 1); ray = np.abs(((a + wob) / (2 * np.pi) * 7 + .2) % 1 - .5) * 2 * np.pi / 7 * np.maximum(np.sin(g), .02); nut = ss(.045, .012, ray * (1 + .9 * g)) * ss(1.5, .9, g); nut = np.maximum(nut, ss(.030, .008, np.abs(g - .36 - .10 * vn(d * 6))) * ss(.25, .6, vn(d * 4 + 3))); ria = ss(.16, .0, ray) * ss(1.3, .6, g); c = mix(c, C(.03, .002, .004), ria * .55); em = em * (1 - .6 * ria); c = mix(c, C(1., .62, .36), nut); em = np.maximum(em, .55 * nut)
        bac = ss(.66, .84, sang + .05 * v1 - .05 * l1); c = mix(c, BAC(np.clip(.80 - .2 * l1 + .2 * v1 - .15 * l2, 0, 1)), bac); em = em * (1 - bac) + .42 * bac; ro = .6 * one; h += -.006 * l1 + .004 * v1 - .002 * l2 + .0015 * v2 - .005 * nut
    elif mat == 'nguyet':  # viên trăng máu
        l1, v1, _, _ = ho_(p, .050, 3, .35); f = fbm(p * 22, 3); k = np.clip(.30 + .75 * f - .22 * l1 + .28 * v1, 0, 1); c = MAU(k); em = .16 + .34 * k; ro = .5 * one; h += -.003 * l1 + .002 * v1
    else: return None
    return c, ro, me, em, h

def make():
    s = Cu('ho'); add, cu = s.add, s.cu; O = A(1.5, 1.0, 0); a1 = A(.29, 1.53, 0)
    # ---------- Thân trời sao, giáp đá trăng ----------
    for n, i in (('bodyN', 0), ('leg', 14), ('arm', 56), ('tabard', 9)): cu(n, i, 'night', .3, smart=False)
    cu('cuirass', 15, 'bac', 1.15, (0, 0)); cu('cuirassT', [13, 55], 'huyet', .7, smart=False); cu('pec', 31, 'trang', 1.25); cu('pecT', 29, 'vien', .8, smart=False); cu('collar', 6, 'den', 1.0, (0, 0), .14); cu('collarT', 5, 'vien', .8, smart=False); cu('rib', [23, 19, 24], 'bac', .8)
    for k, i in enumerate((11, 4, 7, 32, 44)): cu(f'spike{k}', i, 'bac', .8)
    cu('belt', 1, 'den', .9, (0, 0), .2); cu('beltT', [2, 3], 'vien', .7, smart=False); cu('buckle', 10, 'bac', 1.0); cu('buckleG', 12, 'huyet', 1.0); cu('tabardT', 8, 'huyet', .55, smart=False)
    for n, p, t, g in (('plA', 18, 20, 40), ('plB', 47, 49, 54), ('plC', 21, 22, 43)): cu(n, p, 'bac', 1.05, (0, 0), .22); cu(n + 'T', t, 'huyet', .6, smart=False); cu(n + 'G', g, 'huyet', .7)
    # trăng máu giữa ngực, nằm trong một vành trăng ngửa
    m0 = A(0, 1.400, .205); add('tim', ball((.050, .050, .024), 16, 9, m0), 'nguyet', 'chest', dens=1.5, uv='smart')
    m, ed = moon(.112, .66, .046, .018, 20); add('timT', m.at(rot((1, 0, 0), -6), m0 + A(0, .006, .004)), 'vien', 'chest', dens=1.1)
    # ---------- Đầu là trăng máu, vành trăng lớn dựng phía sau ----------
    add('daunguyet', ball((.185, .185, .185), 30, 18, A(0, 1.930, .005)), 'matnguyet', 'head', dens=1.3, crease=180, uv='smart')
    H0 = A(0, 1.955, -.175); m, ed = moon(.470, .66, .165, .034, 34, ((-1, 0), (-.55, .8), (0, 1), (.55, .8), (1, 0), (.55, -.8), (0, -1), (-.55, -.8))); add('halo', m.at(None, H0), 'trang', 'head', dens=1.35, crease=40)
    T = np.linspace(-(np.pi - .66), np.pi - .66, 35); th = lambda t: .165 * (1 - (2 * t - 1) ** 2) ** .75 + .002; inn = np.array([A(np.sin(a) * (.470 - th(i / 34) - .004), -np.cos(a) * (.470 - th(i / 34) - .004), 0) for i, a in enumerate(T)])
    add('haloT', sweep(inn + H0, ngon(6, 1), size=lambda t: (.0098 * (1 - (2 * t - 1) ** 2) ** .4 + .001,) * 2, up=(0, 0, 1)), 'huyet', 'head', dens=.8); add('haloV', sweep(ed + H0, ngon(6, 1), size=lambda t: (.0080 * (1 - (2 * t - 1) ** 2) ** .4 + .001,) * 2, up=(0, 0, 1)), 'vien', 'head', dens=.8)
    for k, a in enumerate((-1.50, -1.02, -.52, 0, .52, 1.02, 1.50)):  # bảy gai bạc toả ra dưới vành
        d = A(np.sin(a), -np.cos(a), 0); L = .085 + .050 * (k % 2 == 1); add(f'tia{k}', sweep([H0 + d * .462, H0 + d * (.462 + L * .5), H0 + d * (.462 + L)], ngon(4, 1), size=lambda t: (.016 * (1 - t) + .0006, .010 * (1 - t) + .0006), up=(0, 0, 1)), 'vien', 'head', dens=.8, crease=30)
    for k, e in enumerate((-1, 1)):  # giọt trăng treo ở hai mũi
        q = H0 + A(e * np.sin(np.pi - .66) * .465, -np.cos(np.pi - .66) * .465, 0); add(f'giotd{k}', sweep([q, q + A(e * .004, -.045, 0), q + A(e * .002, -.085, 0)], ngon(4, 1), size=lambda t: (.0028, .0028), up=(0, 0, 1)), 'vien', 'head', dens=.5); add(f'giot{k}', flatmesh(octa(.017, .036, .017, q + A(e * .002, -.116, 0))), 'huyet', 'head', dens=.9)
    # ---------- Vai: ba vành trăng xoè như cánh ----------
    cu('pau0', 50, 'trang', 1.15); cu('pau1', 45, 'bac', 1.0); cu('pauT', [46, 48, 51], 'huyet', .7, smart=False); s.used |= {28, 25, 53, 52}
    for k, (R, th_, dp, tilt, yaw, o) in enumerate(((.285, .125, .040, 30, 6, A(.000, .050, -.040)), (.215, .098, .032, 54, -16, A(.025, .010, .020)), (.150, .070, .026, 78, -40, A(.030, -.040, .070)))):
        Rr = rot((0, 0, 1), -tilt) @ rot((0, 1, 0), yaw); c = a1 + o + Rr @ A(0, R, 0); n = 20 - 3 * k; an = lambda t: -.95 + t * (np.pi - .62 + .95); tk = lambda t, a=th_: a * np.interp(t, [0, .10, .32, .60, .85, 1], [.05, .52, 1., .84, .40, .01]); P = np.array([A(np.sin(an(t)) * (R - tk(t) / 2), -np.cos(an(t)) * (R - tk(t) / 2), 0) for t in np.linspace(0, 1, n + 1)]); U = np.array([Rr @ A(np.sin(an(t)), -np.cos(an(t)), 0) for t in np.linspace(0, 1, n + 1)]); D = np.array([A(np.sin(an(t)) * (R + .002), -np.cos(an(t)) * (R + .002), 0) for t in np.linspace(0, 1, n + 1)])
        add(f'moon{k}', sweep(P @ Rr.T + c, ((-1, 0), (-.5, .8), (.5, .8), (1, 0), (.5, -.8), (-.5, -.8)), size=lambda t, d=dp: (d * np.interp(t, [0, .3, 1], [.4, 1., .12]), tk(t) / 2), up=U), 'trang' if k < 2 else 'bac', 'pauL', mirror=True, dens=1.2, crease=40); add(f'moonT{k}', sweep(D @ Rr.T + c, ngon(5, 1), size=lambda t, k=k: ((.0085 - .0012 * k) * np.interp(t, [0, .1, .8, 1], [.2, 1, .8, .1]),) * 2, up=Rr @ A(0, 0, 1)), 'huyet' if k == 1 else 'vien', 'pauL', mirror=True, dens=.7)
    # ---------- Tay, chân ----------
    cu('bracer', 58, 'bac', 1.1, smart=False); cu('bracerT', [59, 65], 'huyet', .7, smart=False); cu('ringF', 61, 'vien', .7, smart=False); cu('armlet', 57, 'den', .8, smart=False); cu('hand', 63, 'den', .9); cu('handP', [67, 68], 'bac', .9); cu('claw', [69, 70, 71, 72, 62], 'vien', .8, smart=False); cu('fspk', [60, 64, 66], 'bac', .8)
    cu('greave', 27, 'bac', 1.1, (.13, -.01), .06); cu('greaveT', [26, 35], 'huyet', .6, smart=False); cu('cuisse', 16, 'den', .9, (.12, 0), .09); cu('cuisseT', 17, 'vien', .6, smart=False); cu('knee', 30, 'trang', 1.2); cu('kneeG', 39, 'huyet', .9); cu('shinR', 41, 'vien', .7); cu('boot', 38, 'den', .8); cu('sab', [33, 34, 37], 'bac', .8); cu('spur', [42, 36], 'bac', .7)
    m, ed = moon(.105, .80, .040, .016, 14); add('goi', m.at(rot((1, 0, 0), -12), A(.128, .575, .118)), 'vien', 'kneeL', mirror=True, dens=.9)
    # ---------- Đại kiếm Vành Trăng ----------
    cu('grip', 85, 'wrap', .9, smart=False); cu('ring', [80, 81, 82], 'vien', .7, smart=False); cu('pommel', 79, 'bac', .9); cu('pommelG', 78, 'huyet', .7); s.used |= {77, 75, 74, 88, 73, 76, 89, 90, 83, 84, 86, 87}
    P = lambda Q, n=30: spline([O + A(*q, 0) for q in Q], n); E = P([(.05, -.22), (.20, -.45), (.33, -.75), (.385, -1.05), (.34, -1.38), (.20, -1.66), (-.02, -1.88)]); S_ = P([(-.03, -.22), (.045, -.45), (.125, -.75), (.145, -1.05), (.105, -1.38), (.030, -1.66), (-.03, -1.875)])
    add('blade', blade2(E, S_, [(0, 0), (.10, .30), (.30, .85), (.62, 1.), (.90, .70), (1, .25)], .040, 30, [(0, 1), (.75, .85), (1, .10)]), 'luoitrang', 'hold', dens=1.3, crease=30)
    add('bladeT', sweep(S_, ngon(6, 1), size=lambda t: (.0100 * np.sin(np.pi * min(1, .10 + .90 * t)) ** .5 + .001,) * 2, up=(0, 0, 1)), 'huyet', 'hold', dens=.8)
    B0 = O + A(-.045, -1.02, 0); add('ngoc', ball((.125, .125, .125), 22, 13, B0), 'nguyet', 'hold', dens=1.4, uv='smart')
    for k, (Y0, Y1, sg) in enumerate(((-.72, -.885, 1), (-1.34, -1.155, -1))):  # hai vuốt giữ viên trăng
        add(f'vuot{k}', sweep(spline([O + A(.118, Y0, 0), O + A(.020, Y0 + .020 * sg, 0), O + A(-.085, Y0 - .020 * sg, 0), O + A(-.125, Y1 + .010 * sg, 0)], 8), ngon(5, 1), size=lambda t: (.024 * (1 - t) ** .6 + .001, .018 * (1 - t) ** .6 + .001), up=(0, 0, 1)), 'vien', 'hold', dens=.9)
    m, ed = moon(.235, .86, .092, .034, 24, ((-1, 0), (-.5, .8), (.5, .8), (1, 0), (.5, -.8), (-.5, -.8))); Rg = rot((0, 0, 1), 180); add('guard', m.at(Rg, O + A(0, -.100, 0)), 'trang', 'hold', dens=1.15, crease=40); add('guardT', sweep(ed @ Rg.T + O + A(0, -.100, 0), ngon(5, 1), size=lambda t: (.0080 * (1 - (2 * t - 1) ** 2) ** .4 + .0008,) * 2, up=(0, 0, 1)), 'vien', 'hold', dens=.7)
    add('hoc', lathe([(.030, -.060), (.042, -.090), (.036, -.130), (.056, -.175), (.048, -.235), (.020, -.300), (.001, -.330)], 12, 1, .62).at(None, O), 'bac', 'hold', dens=1.0)
    for e in (-1, 1): add(f'mat{e}', ball((.034, .034, .016), 12, 7, O + A(0, -.180, e * .030)), 'nguyet', 'hold', dens=1.1, uv='smart')
    print('chưa dùng:', s.con()); return s.ve(s.rest['head'][0] + A(.03, .1, .1), dict(aomin=.36, gold=((.52, .25, .055), (.98, .62, .22)), wrap=((.050, .004, .010), (.24, .020, .035)), marks=None), to=to)
