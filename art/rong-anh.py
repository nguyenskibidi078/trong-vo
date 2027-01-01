"""Ảnh phẳng của rồng Long Vương, dựng từ chính con rồng trong rong.py: rong-dai (rồng thẳng nhìn nghiêng, bơi trong áo choàng và thanh máu),
rong-tron (rồng cuộn tròn chầu ngọc, in trên sân, nút chiêu và khung tên). Chạy: python rong-anh.py <thư mục ra>"""
import sys, math, numpy as np, bpy, view
from kit import *
import rong, luoi
from PIL import Image
DIR = OUT = sys.argv[1]; SP = 48  # thư mục có sẵn rong.bin và ba ảnh vừa nướng
def uon(V, P, W, side=None, up=None):  # uốn rồng thẳng theo đường P (mõm trước, đuôi sau), cùng phép tính với shader trong src/view/rong.js
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; d = -V[:, 2]; H = rong.DAU * W; s = np.where(d < rong.DAU, d * W, H + (d - rong.DAU) / rong.THAN * (L[-1] - H)); T = np.gradient(P, axis=0) / np.gradient(L)[:, None]
    f = lambda Q: np.stack([np.interp(s, L, Q[:, i]) for i in range(3)], 1); c, t = f(P), unit(-f(T)); c = c + np.where(s < 0, -s, 0)[:, None] * t
    if side is not None: R = unit(np.array(side) - t * (t @ np.array(side))[:, None]); U = np.cross(t, R)
    else: U = unit(np.array(up) - t * (t @ np.array(up))[:, None]); R = np.cross(U, t)
    return c + (R * V[:, [0]] + U * V[:, [1]]) * W
def dung(size, ortho, fn, name, extra=None, gold=False):
    s = view.reset(); s.cycles.samples = SP; s.render.film_transparent = True; view.lights(); M_ = {}
    D = luoi.doc(f'{DIR}/rong.bin'); m = bpy.data.materials.new('r'); m.use_nodes = True; nt = m.node_tree; B = nt.nodes['Principled BSDF']; L = nt.links.new; I = {}
    for k in ('mau', 'noi', 'chat'): t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{DIR}/rong-{k}.webp'); t.image.colorspace_settings.name = 'sRGB' if k == 'mau' else 'Non-Color'; I[k] = t
    c = I['mau'].outputs[0]; q = nt.nodes.new('ShaderNodeSeparateColor'); L(I['noi'].outputs[0], q.inputs[0]); g = nt.nodes.new('ShaderNodeSeparateColor'); L(I['chat'].outputs[0], g.inputs[0])
    if gold: w = nt.nodes.new('ShaderNodeRGBToBW'); L(c, w.inputs[0]); r_ = nt.nodes.new('ShaderNodeValToRGB'); L(w.outputs[0], r_.inputs[0]); E_ = r_.color_ramp.elements; E_[0].position = .02; E_[0].color = (.10, .030, .004, 1); E_[1].position = .55; E_[1].color = (1, .86, .46, 1); e = E_.new(.18); e.color = (.80, .38, .065, 1); c = r_.outputs[0]
    L(c, B.inputs['Base Color']); B.inputs['Roughness'].default_value = .34; B.inputs['Metallic'].default_value = .8 if gold else .35; L(c, B.inputs['Emission Color']); mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'; L(q.outputs[2], mu.inputs[0]); mu.inputs[1].default_value = .3 if gold else 1.5; mu.inputs[2].default_value = .25 if gold else .12; L(mu.outputs[0], B.inputs['Emission Strength'])
    o = view.mesh('rong', fn(D['V']), D['I'], m); u = o.data.uv_layers.new(name='u'); u.data.foreach_set('uv', np.c_[D['T'][:, 0], 1 - D['T'][:, 1]][D['I'].ravel()].ravel()); M_['longngoc'] = view.flat('n', (.85, 1, 1)); b_ = M_['longngoc'].node_tree.nodes['Principled BSDF']; b_.inputs['Emission Color'].default_value = (.8, 1, 1, 1); b_.inputs['Emission Strength'].default_value = .9
    if extra: extra(M_)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = ortho; o = bpy.data.objects.new('c', cam); s.collection.objects.link(o); s.camera = o; o.location = (0, 0, 10); s.render.resolution_x, s.render.resolution_y = size; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
    im = Image.open(f'{OUT}/{name}.png').convert('RGBA'); im.save(f'{OUT}/{name}.webp', quality=82, method=6, alpha_quality=80, exact=True)
# nhìn nghiêng: mõm quay sang phải, lưng ở trên
dung((1024, 256), 4.75, lambda V: np.stack([V[:, 2] + 2.02, V[:, 1] - .03, V[:, 0]], 1), 'rong-dai')
# cuộn tròn: mõm quay vào tâm chầu viên ngọc
a = np.linspace(0, 1, 90); th = math.radians(100) - a * math.radians(395); R = np.interp(a, [0, .07, .16, .30, 1], [.44, .62, .80, .86, .90]) ; P = np.stack([np.cos(th) * R, np.sin(th) * R, np.interp(a, [0, .2, 1], [.22, .16, -.12])], 1)
P = np.r_[[P[0] + (P[0] - P[6]) * .0], P[1:]]
def ngoc(M_): b = ball((.20, .20, .20), 28, 18, (0, 0, .1)); view.mesh('chau', b.V, b.F, M_['longngoc'])
def rad(V):
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; W = .92; d = -V[:, 2]; H = rong.DAU * W; s = np.where(d < rong.DAU, d * W, H + (d - rong.DAU) / rong.THAN * (L[-1] - H)); T = np.gradient(P, axis=0) / np.gradient(L)[:, None]; f = lambda Q: np.stack([np.interp(s, L, Q[:, i]) for i in range(3)], 1); c, t = f(P), unit(-f(T)); c = c + np.where(s < 0, -s, 0)[:, None] * t; U0 = unit(c * A(1, 1, 0)) + A(0, 0, .55); U = unit(U0 - t * (t * U0).sum(1)[:, None]); R_ = np.cross(U, t); return c + (R_ * V[:, [0]] + U * V[:, [1]]) * W
dung((512, 512), 2.55, rad, 'rong-tron', ngoc, gold=True)
