"""Nước tung toé: từng hạt bay theo đường ném thật, Blender bọc chúng thành màng nước liền rồi vẽ ra tờ khung hình.
python tung.py <tên> <thư mục ra> [cỡ ô] [chỉ vẽ khung a,b,c]"""
import sys, time, math, os
import numpy as np, bpy
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def wave(th, seed, octs):  # nhiễu tuần hoàn quanh vòng, trung bình 0
    r = np.random.default_rng(seed); s = np.zeros_like(th)
    for n, a in octs: s += a * np.sin(n * th + r.uniform(0, 6.28) + .8 * np.sin((n // 2 + 1) * th + r.uniform(0, 6.28)))
    return s
def noise3(p, seed):  # nhiễu mượt bằng tổng sóng, đủ để màng nước rách thành sợi
    r = np.random.default_rng(seed); s = np.zeros(p.shape)
    for f, a in ((1.3, 1), (2.7, .6), (5.1, .35)):
        for _ in range(3): k = r.normal(size=3); k *= f / np.linalg.norm(k) * 2; s += a * r.normal(size=3) * np.sin(p @ k + r.uniform(0, 6.28))[:, None]
    return s
class Jet:
    """Hạt: chỗ sinh, vận tốc, lúc sinh, bán kính, sức cản, độ trắng bọt"""
    def __init__(s): s.C = [[] for _ in range(6)]
    def add(s, p, v, t, r, d, b): [c.append(np.broadcast_to(x, len(p)) if i > 1 else x) for i, (c, x) in enumerate(zip(s.C, (p, v, t, r, d, b)))]
    def done(s): s.P, s.V, s.T, s.R, s.D, s.B = map(np.concatenate, s.C); return s
    def at(s, t, g):
        a = t - s.T; on = a > 0; a = a[on]; k = s.D[on]; e = (1 - np.exp(-k * a)) / k
        p = s.P[on] + s.V[on] * e[:, None]; p[:, 2] -= g * (a - e) / k; r = s.R[on] * (1 - .35 * S(.3, 1.2, a) * (g > 0)); keep = p[:, 2] > (-.02 if g else -9); return p[keep], r[keep], np.clip(s.B[on] + .35 * S(.25, .9, a) * (g > 0), 0, 1)[keep]
def polar(th, r, z=0): return np.stack([np.cos(th) * r, np.sin(th) * r, np.broadcast_to(z, np.shape(th)) * 1.], 1)
OCT = [(7, .16), (11, .15), (19, .17), (29, .12)]
def sheet(J, rng, n, seed, up, out, r0, grow, t0, dur, rad, drag, tall=1., wild=.55, oct=OCT, cen=(0, 0), fade=.8, white=0.):
    """Một màng nước hình vành: hạt sinh sớm bay cao nhất, tạo mép răng cưa; vận tốc trơn nên màng liền, chỉ rách ở ngọn"""
    th = rng.uniform(0, 2 * np.pi, n); q = rng.uniform(0, 1, n) ** 1.1; f = wave(th, seed, oct); tip = np.maximum(f, 0) ** 1.5; d = polar(th, 1); u = up * (1 + .36 * f + .9 * tip * tall) * (1 - fade * q); o = out * (1 + .25 * f + .4 * tip) * (1 - .35 * q); v = d * o[:, None]; v[:, 2] = u
    v += noise3(np.c_[d[:, :2] * 3.2, q * 3.4 + seed], seed + 2) * (.03 * up * (1 + wild * 4 * (1 - q)))[:, None]; streak = .5 + .5 * np.sin(th * 37 + 3 * wave(th, seed + 9, OCT) * 6 + q * 2); b = S(.42, .0, q) * .9 + .34 * streak * S(1., .1, q) + white
    p = polar(th, r0 + grow * q * dur); p[:, 0] += cen[0]; p[:, 1] += cen[1]; J.add(p, v, t0 + q * dur, rad, drag, b)
def drops(J, rng, n, seed, up, out, r0, t0, dur, drag, big=.05):
    th = rng.uniform(0, 2 * np.pi, n); f = wave(th, seed, OCT); s = rng.uniform(.5, 1.3, n) * (1 + .5 * np.maximum(f, 0)); v = polar(th, out * s * rng.uniform(.6, 1.25, n)); v[:, 2] = up * s; J.add(polar(th, r0), v, t0 + rng.uniform(0, dur, n), rng.uniform(.3 * big, big, n), drag, .95)

def vanh(rng):  # vương miện nước: vành toé ra quanh cú đập, chân vành lan dần, rồi nước dội lên giữa vành
    J = Jet(); sheet(J, rng, 120000, 3, 7.2, 4.0, .45, 3.1, 0, .34, .043, .55); drops(J, rng, 7000, 3, 8.6, 4.6, .6, 0, .12, .5)
    sheet(J, rng, 42000, 14, 9.5, .85, .30, .2, .15, .30, .046, .5, tall=.8, wild=.7, oct=[(4, .2), (6, .2), (9, .2)], fade=.85); drops(J, rng, 1500, 5, 10.5, 1.1, .2, .16, .15, .5); return J.done(), dict(g=18, T=.98, wide=8.0, tall=4.8, pitch=15)
def cot(rng):  # cột nước phụt lên theo con cá voi: ba màng lồng nhau, màng trong cao nhất, chân toé ngang
    J = Jet(); sheet(J, rng, 90000, 11, 13.2, 1.1, .55, .5, 0, .42, .046, .7, tall=.75, wild=.5, oct=[(4, .16), (6, .17), (9, .17), (15, .12)]); sheet(J, rng, 90000, 23, 10.2, 2.3, .70, .8, .02, .38, .044, .7, tall=.9, wild=.5, oct=[(5, .17), (8, .17), (13, .17), (21, .12)])
    sheet(J, rng, 70000, 31, 5.4, 4.6, .8, 1.6, .03, .32, .042, .6, tall=1.); drops(J, rng, 6500, 11, 12.5, 2.4, .5, 0, .28, .6, .052); return J.done(), dict(g=17, T=1.1, wide=6.4, tall=7.2, pitch=10)
def toe(rng):  # nước xé về trước (hướng +x): cá kiếm trúng đòn, mũi cá mập
    J = Jet()
    for i, (el, sp, wide) in enumerate(((.25, 8.6, .95), (.62, 8.8, .75), (1.0, 7.4, .85))):
        n = 34000; a = rng.uniform(-1, 1, n) * wide; q = rng.uniform(0, 1, n) ** 1.1; f = wave(a * 3.1, 31 + i, [(3, .17), (5, .19), (8, .19), (13, .12)]); u = sp * (1 + .30 * f + .8 * np.maximum(f, 0) ** 1.5) * (1 - .75 * q) * (1 - .3 * np.abs(a / wide) ** 2); e = el + .12 * f
        v = np.stack([np.cos(a) * np.cos(e), np.sin(a) * np.cos(e), np.sin(e)], 1) * u[:, None]; v += noise3(np.c_[a * 5, np.full(n, i * 2.), q * 3], 7 + i) * (.18 + .7 * (1 - q))[:, None]; streak = .5 + .5 * np.sin(a * 41 + 2 * f * 6 + q * 2); J.add(np.stack([.5 * q * np.cos(a), a * .3, .1 + .1 * i + 0 * a], 1), v, q * .17, .036, 1.0, S(.45, .0, q) * .9 + .34 * streak * S(1., .1, q))
    n = 2400; a = rng.normal(0, .6, n); el = np.abs(rng.normal(.55, .42, n)); s = rng.uniform(4, 12, n); J.add(np.zeros((n, 3)), np.stack([np.cos(a) * np.cos(el), np.sin(a) * np.cos(el), np.sin(el)], 1) * s[:, None], rng.uniform(0, .1, n), rng.uniform(.014, .042, n), 1.0, .95)
    return J.done(), dict(g=13, T=.62, wide=5.0, tall=3.6, pitch=8, shift=1.7)
def vai(rng):  # dải nước của nhát chém, nhìn thẳng từ trên: mép trước dày và sủi bọt, đuôi rách thành sợi dài. Hai đầu nối khít nhau
    J = Jet(); L = 8.; n = 1100000; x = rng.uniform(-.6, L + .6, n); y = rng.uniform(0, 1, n); th = x / L * 2 * np.pi; c = np.stack([np.cos(th), np.sin(th)], 1)
    def per(fx, fy, seed, o=3): return sum(noise3(np.c_[c * fx * k, y * fy * k + seed], seed + k)[:, 0] / k for k in range(1, o + 1)) * .5
    w = per(1.0, 1.6, 60, 2); y2 = y + .035 * w; edge = .91 + .035 * w; s = per(.55, 13., 3, 2) + .7 * per(.9, 30., 40, 2); keep = (s * .75 + 3.0 * (y2 - .35) > .0) & (y < edge); lip = np.exp(-((y - edge + .045) / .045) ** 2)
    z = .08 * w + .11 * s * S(1., .5, y) + .11 * lip; r = .017 + .026 * lip * (1 + .5 * per(5., 1., 80)) + .012 * y; b = np.clip(lip * .95 + S(.7, 1.5, s) * .85 * S(.98, .4, y) + .35 * S(1.0, 1.7, per(3., 40., 90)) + .5 * S(.35, .05, y), 0, 1)
    P = np.stack([x, y * 2 - 1, z], 1)[keep]; J.add(P, np.zeros_like(P), -1, r[keep], 1., b[keep])
    m = 1500; x = rng.uniform(0, L, m); yy = np.where(rng.uniform(0, 1, m) < .55, .92 + np.abs(rng.normal(0, .035, m)), rng.uniform(.05, .5, m)); P = np.stack([x, yy * 2 - 1, rng.normal(.1, .06, m)], 1); J.add(P, np.zeros_like(P), -1, rng.uniform(.010, .030, m), 1., .95); return J.done(), dict(g=0, T=.1, wide=8., tall=2., top=True, n=1, shift=4., vox=.013)
KIND = dict(vanh=vanh, cot=cot, toe=toe, vai=vai)

def tree(voxel):  # nút hình học: đám hạt thành khối nước liền, làm mượt
    t = bpy.data.node_groups.new('nuoc', 'GeometryNodeTree'); t.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); t.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N = t.nodes; L = t.links.new
    i, o = N.new('NodeGroupInput'), N.new('NodeGroupOutput'); m = N.new('GeometryNodeMeshToPoints'); a = N.new('GeometryNodeInputNamedAttribute'); a.data_type = 'FLOAT'; a.inputs['Name'].default_value = 'r'
    v = N.new('GeometryNodePointsToVolume'); v.inputs['Resolution Mode'].default_value = 'Size'; v.inputs['Voxel Size'].default_value = voxel; v.inputs['Density'].default_value = 1; w = N.new('GeometryNodeVolumeToMesh'); w.inputs['Threshold'].default_value = .12
    b = N.new('GeometryNodeBlurAttribute'); b.data_type = 'FLOAT_VECTOR'; b.inputs['Iterations'].default_value = 2; p = N.new('GeometryNodeInputPosition'); s = N.new('GeometryNodeSetPosition'); h = N.new('GeometryNodeSetShadeSmooth'); k = N.new('GeometryNodeSetMaterial'); k.inputs['Material'].default_value = bpy.data.materials['nuoc']
    L(i.outputs[0], m.inputs['Mesh']); L(a.outputs['Attribute'], m.inputs['Radius']); L(m.outputs[0], v.inputs['Points']); L(a.outputs['Attribute'], v.inputs['Radius']); L(v.outputs[0], w.inputs['Volume']); L(w.outputs[0], s.inputs['Geometry']); L(p.outputs[0], b.inputs['Value']); L(b.outputs[0], s.inputs['Position']); L(s.outputs[0], h.inputs[0]); q = N.new('GeometryNodeInputNamedAttribute'); q.data_type = 'FLOAT'; q.inputs['Name'].default_value = 'b'; near = N.new('GeometryNodeSampleNearest'); near.domain = 'POINT'; take = N.new('GeometryNodeSampleIndex'); take.data_type = 'FLOAT'; take.domain = 'POINT'; put = N.new('GeometryNodeStoreNamedAttribute'); put.data_type = 'FLOAT'; put.domain = 'POINT'; put.inputs['Name'].default_value = 'bot'
    L(m.outputs[0], near.inputs['Geometry']); L(m.outputs[0], take.inputs['Geometry']); L(q.outputs['Attribute'], take.inputs['Value']); L(near.outputs[0], take.inputs['Index']); bb = N.new('GeometryNodeBlurAttribute'); bb.data_type = 'FLOAT'; bb.inputs['Iterations'].default_value = 3; L(take.outputs[0], bb.inputs['Value']); L(h.outputs[0], put.inputs['Geometry']); L(bb.outputs[0], put.inputs['Value']); L(put.outputs[0], k.inputs['Geometry']); L(k.outputs[0], o.inputs[0]); return t
def stuff():  # vật liệu chỉ ghi số liệu: đỏ, lục là hướng mặt nhìn từ máy quay; lam là độ mỏng, chỗ mỏng thì trắng bọt
    m = bpy.data.materials.new('nuoc'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links.new; N.clear(); g = N.new('ShaderNodeNewGeometry'); t = N.new('ShaderNodeVectorTransform'); t.vector_type = 'NORMAL'; t.convert_from = 'WORLD'; t.convert_to = 'CAMERA'
    s = N.new('ShaderNodeSeparateXYZ'); c = N.new('ShaderNodeCombineXYZ'); e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial'); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'bot'
    L(g.outputs['Normal'], t.inputs[0]); L(t.outputs[0], s.inputs[0])
    for i in (0, 1): q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = q.inputs[2].default_value = .5; L(s.outputs[i], q.inputs[0]); L(q.outputs[0], c.inputs[i])
    L(at.outputs['Fac'], c.inputs[2]); L(c.outputs[0], e.inputs['Color']); L(e.outputs[0], o.inputs[0]); return m
def main():
    name, out = sys.argv[1:3]; cell = int(sys.argv[3]) if len(sys.argv) > 3 else 256; pick = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else None; n = 32
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('CPU', 4))
    J, o = KIND[name](np.random.default_rng(7)); n = o.get('n', n); stuff(); asp = o['wide'] / o['tall']; w, h = (cell, round(cell / asp)) if asp > 1 else (round(cell * asp), cell); w, h = w // 4 * 4, h // 4 * 4; sc.render.resolution_x, sc.render.resolution_y = w, h
    me = bpy.data.meshes.new('hat'); ob = bpy.data.objects.new('hat', me); sc.collection.objects.link(ob); md = ob.modifiers.new('n', 'NODES'); md.node_group = tree(o.get('vox', .034))
    cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = max(o['wide'], o['tall']); ca = bpy.data.objects.new('c', cd); sc.collection.objects.link(ca); sc.camera = ca; a = math.radians(o.get('pitch', 0)); mid = np.array([o.get('shift', 0), 0, o['tall'] / 2 - .35]); ca.location = mid + np.array([0, -20 * math.cos(a), 20 * math.sin(a)]); ca.rotation_euler = (math.pi / 2 - a, 0, 0)
    if o.get('top'): ca.location = (o['shift'], 0, 20); ca.rotation_euler = (0, 0, 0)
    sheet = {}; t0 = time.time()
    for k in range(n):
        if pick and k not in pick: continue
        p, r, b = J.at((k + .7) / n * o['T'], o['g']); me.clear_geometry(); me.vertices.add(len(p)); me.vertices.foreach_set('co', p.astype('f').ravel())
        for nm, x in (('r', r), ('b', b)): (me.attributes.get(nm) or me.attributes.new(nm, 'FLOAT', 'POINT')).data.foreach_set('value', x.astype('f'))
        me.update()
        sc.render.filepath = f'{out}/{name}-{k:02d}.exr'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath); px = np.empty(w * h * 4, 'f'); im.pixels.foreach_get(px); bpy.data.images.remove(im); os.remove(sc.render.filepath); sheet[k] = px.reshape(h, w, 4)[::-1]
    np.savez_compressed(f'{out}/{name}.npz', frames=np.stack([sheet[k] for k in sorted(sheet)]).astype('f2'), wide=o['wide'], tall=o['tall'], T=o['T']); print(name, (w, h), len(sheet), 'khung', round(time.time() - t0, 1), 's')
if __name__ == '__main__': main()
