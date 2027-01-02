"""Từ các mảnh nặn ra: rút lưới, gắn xương, trải da, nướng bóng khe, tô, rồi xuất tệp cho game.
Chạy: python bake.py thuy <thư mục ra>"""
import sys, os, importlib, time, json, gzip, struct, numpy as np, bpy
from PIL import Image
from kit import *
import paint
T0 = time.time(); lap = lambda s: print(f'{time.time() - T0:6.1f}s {s}', flush=True)
hero, OUT = sys.argv[1], sys.argv[2]; SZ = int(os.environ.get('SZ', 2048)); FIN = int(os.environ.get("FIN", 1024)); os.makedirs(OUT, exist_ok=True)
H = importlib.import_module(hero).make(); P = H['pieces']; lap(f'{len(P)} mảnh')
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'
def obj(name, m, pid=0):
    me = bpy.data.meshes.new(name); me.from_pydata(m.V.tolist(), [], [list(f) for f in m.F]); me.update(); u = me.uv_layers.new(name='pat'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); u.data.foreach_set('uv', m.uv[vi].ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); return o
def only(*os_):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
def apply(o, kind, **k):
    md = o.modifiers.new('m', kind)
    for a, b in k.items(): setattr(md, a, b)
    only(o); bpy.ops.object.modifier_apply(modifier='m')
def read(o):
    me = o.data; V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); return V.reshape(-1, 3)

# ---------- Lưới gọn, và bản phản chiếu để che sáng ----------
objs, tris = [], 0
for i, p in enumerate(P):
    o = obj(p['n'], p['m'])
    if p.get('lod'):
        src = obj('src', p.get('src', p['m'])); apply(o, 'DECIMATE', ratio=p['lod'], use_collapse_triangulate=True)
        md = o.modifiers.new('n', 'DATA_TRANSFER'); md.object = src; md.use_loop_data = True; md.data_types_loops = {'CUSTOM_NORMAL'}; md.loop_mapping = 'POLYINTERP_NEAREST'; only(o); bpy.ops.object.modifier_apply(modifier='n'); bpy.data.objects.remove(src)
    else: only(o); bpy.ops.object.shade_smooth_by_angle(angle=np.radians(p.get('crease', 48)))
    n = sum(len(f.vertices) - 2 for f in o.data.polygons); tris += n * (2 if p['mirror'] else 1); objs.append(o)
lap(f'{tris} tam giác')

# ---------- Trải da ----------
smart = lambda p: p.get('uv', 'smart' if p['mat'] == 'stone' or p['n'] in ('tunic', 'abs', 'leg', 'knee', 'peak', 'gem', 'elbow', 'kneeG', 'pauG', 'bracerG', 'buckleG', 'head', 'scalp', 'band', 'mail', 'cuirass', 'pec', 'pants', 'greave', 'arm', 'hand', 'toecap', 'boot', 'bracer', 'robeT', 'cloud0', 'cloud1', 'canh', 'yem', 'ao', 'mask') else 'pat') == 'smart'
for p, o in zip(P, objs):
    a = o.data.uv_layers.new(name='atlas'); o.data.uv_layers.active = a; uv = np.empty(len(o.data.loops) * 2); o.data.uv_layers['pat'].data.foreach_get('uv', uv); a.data.foreach_set('uv', uv)
    if smart(p): only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(p.get('cut', 62)), island_margin=0.0); bpy.ops.object.mode_set(mode='OBJECT')
    # về cùng mật độ rồi nhân hệ số của từng mảnh
    me = o.data; a = me.uv_layers['atlas']; uv = np.empty(len(me.loops) * 2); a.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); V = read(o); As = Au = 0.0
    for f in me.polygons:
        v = V[list(f.vertices)]; t = uv[f.loop_start:f.loop_start + f.loop_total]
        for k in range(1, len(v) - 1): As += np.linalg.norm(np.cross(v[k] - v[0], v[k + 1] - v[0])) / 2; e1, e2 = t[k] - t[0], t[k + 1] - t[0]; Au += abs(e1[0] * e2[1] - e1[1] * e2[0]) / 2
    uv *= np.sqrt(As / max(Au, 1e-12)) * p['dens']; a.data.foreach_set('uv', uv.ravel()); at = me.attributes.new('pid', 'FLOAT', 'FACE'); at.data.foreach_set('value', [float(objs.index(o))] * len(me.polygons))
cop = []
for o in objs: c = o.copy(); c.data = o.data.copy(); S.collection.objects.link(c); cop.append(c)
only(*cop); bpy.ops.object.join(); J = bpy.context.active_object; J.name = 'atlas'
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, rotate_method='ANY', scale=True, margin_method='FRACTION', margin=0.0022, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
uv = np.empty(len(J.data.loops) * 2); J.data.uv_layers['atlas'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); used = 0.0
for f in J.data.polygons:
    t = uv[f.loop_start:f.loop_start + f.loop_total]
    for k in range(1, len(t) - 1): e1, e2 = t[k] - t[0], t[k + 1] - t[0]; used += abs(e1[0] * e2[1] - e1[1] * e2[0]) / 2
lap(f'trải da, dùng {used:.0%} tấm, uv {uv.min():.2f}..{uv.max():.2f}')
for o in objs: bpy.data.objects.remove(o)
for i, p in enumerate(P):  # vật che sáng: chỉ cần bản bên phải của các mảnh đối xứng
    if p['mirror']: obj('R', p['m'].mirror())

# ---------- Nướng: vị trí, hoa văn, pháp tuyến, bóng khe ----------
mt = bpy.data.materials.new('b'); mt.use_nodes = True; nt = mt.node_tree; N = nt.nodes; N.clear(); L = nt.links.new
J.data.materials.clear(); J.data.materials.append(mt); J.data.polygons.foreach_set('material_index', [0] * len(J.data.polygons))
out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); L(em.outputs[0], out.inputs[0]); img = N.new('ShaderNodeTexImage'); N.active = img
geo = N.new('ShaderNodeNewGeometry'); add = N.new('ShaderNodeVectorMath'); add.inputs[1].default_value = (4, 4, 4); pat = N.new('ShaderNodeUVMap'); pat.uv_map = 'pat'; pid = N.new('ShaderNodeAttribute'); pid.attribute_name = 'pid'; com = N.new('ShaderNodeCombineXYZ'); sep = N.new('ShaderNodeSeparateXYZ'); L(pat.outputs[0], sep.inputs[0]); L(sep.outputs[0], com.inputs[0]); L(sep.outputs[1], com.inputs[1]); L(pid.outputs['Fac'], com.inputs[2])
ao1 = N.new('ShaderNodeAmbientOcclusion'); ao1.inputs['Distance'].default_value = 0.30; ao1.samples = 6; ao2 = N.new('ShaderNodeAmbientOcclusion'); ao2.inputs['Distance'].default_value = 0.035; ao2.samples = 6
bv = N.new('ShaderNodeBevel'); bv.inputs['Radius'].default_value = 0.007; bv.samples = 6; dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; L(bv.outputs[0], dot.inputs[0]); L(geo.outputs['Normal'], dot.inputs[1]); c2 = N.new('ShaderNodeCombineXYZ'); L(ao1.outputs['AO'], c2.inputs[0]); L(ao2.outputs['AO'], c2.inputs[1]); L(dot.outputs['Value'], c2.inputs[2])
J.data.uv_layers.active = J.data.uv_layers['atlas']; J.data.uv_layers['atlas'].active_render = True
S.view_settings.view_transform = 'Raw' if 'Raw' in [v.name for v in S.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
def bake(src, samples, name, size=SZ, offset=True):
    im = bpy.data.images.new(name, size, size, alpha=True, float_buffer=True, is_data=True); img.image = im; S.cycles.samples = samples
    for l in list(em.inputs[0].links): nt.links.remove(l)
    if offset:
        for l in list(add.inputs[0].links): nt.links.remove(l)
        L(src, add.inputs[0]); src = add.outputs[0]
    L(src, em.inputs[0]); only(J); bpy.ops.object.bake(type='EMIT', margin=0, use_clear=True); a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(size, size, 4)
pos = bake(geo.outputs['Position'], 1, 'pos'); cov = pos[..., 3] > 0.5; pos = pos[..., :3] - 4; pt = bake(com.outputs[0], 1, 'pat')[..., :3] - 4; nrm = bake(geo.outputs['Normal'], 1, 'nrm')[..., :3] - 4; lap('nướng vị trí')
occ = bake(c2.outputs[0], int(os.environ.get('AO', 10)), 'occ', SZ // 2, False)[..., :3]; lap('nướng bóng khe')

# ---------- Tô ----------
cs = cov.reshape(SZ // 2, 2, SZ // 2, 2).any((1, 3)); occ = paint.fill(occ.copy(), occ.sum(-1) > 0.01, 6)[0]
occ = np.stack([np.asarray(Image.fromarray(occ[..., i]).resize((SZ, SZ), Image.BILINEAR)) for i in range(3)], -1)
np.savez(f'/tmp/{hero}-bake.npz', pos=pos.astype(np.float32), pt=pt.astype(np.float32), nrm=nrm.astype(np.float16), occ=occ.astype(np.float16), cov=cov)
rgb, nor, orm = paint.run(P, H, pos, pt, nrm, occ, cov); lap('tô')
kb = paint.save(rgb, nor, orm, cov, OUT, hero, q3=H.get('q3', (84, 82, 80))); lap(f'ảnh {[round(k / 1024) for k in kb]} KB')

# ---------- Gắn xương ----------
names = H['names'] + list(H['extra']); ix = {n: i for i, n in enumerate(names)}
from scipy.spatial import cKDTree
sk = H['skin']; tree = cKDTree(sk.V); nb = len(H['names'])
def weights(p, V):
    W = np.zeros((len(V), len(names))); w = p['w']
    if w == 'body':
        d, k = tree.query(V, 6); q = 1 / (d + 0.004) ** 2; q /= q.sum(1, keepdims=True); W[:, :nb] = (sk.W[k] * q[..., None]).sum(1)
    elif callable(w):
        for b, k in w(V).items(): W[:, ix[b]] += k
    elif isinstance(w, str): W[:, ix[w if w in ix else w + 'L']] = 1
    elif w[0] == 'mix':
        for b, k in w[1].items(): W[:, ix[b]] = k
    elif w[0] == 'chain':  # theo độ cao: qua mỗi mốc thì chuyển dần sang xương sau
        b, y = [q if q in ix else q + 'L' for q in w[1]], w[2]; W[:, ix[b[0]]] = 1
        for i in range(1, len(b)): k = ss(y[i - 1], (y[i - 1] + y[i]) / 2 if i < len(y) else y[-1] - 0.1, V[:, 1]); W *= (1 - k)[:, None]; W[:, ix[b[i]]] += k
    elif w[0] == 'path':  # theo đường xương: tính quãng đường dọc theo các khúc rồi chuyển dần ở mỗi khớp
        b, Q = [q if q in ix else q + 'L' for q in w[1]], np.array(w[2]); best = np.full(len(V), 1e9); f = np.zeros(len(V))
        for i in range(len(Q) - 1): d = Q[i + 1] - Q[i]; t = (V - Q[i]) @ d / (d @ d); tc = np.clip(t, 0, 1); r = np.linalg.norm(V - Q[i] - tc[:, None] * d, axis=1); k = r < best; best[k] = r[k]; f[k] = i + (t[k] if i == 0 else tc[k])
        W[:, ix[b[0]]] = 1
        for i in range(1, len(b)): k = ss(i - 1.22, i - 0.72, f); W *= (1 - k)[:, None]; W[:, ix[b[i]]] += k
    elif w[0] == 'chain0': a, b, e, f = w[1:]; k = ss(0.35, 0.95, (V - e) @ (f - e) / ((f - e) @ (f - e))); W[:, ix[a]] = 1 - k; W[:, ix[b]] = k
    elif w[0] == 'foot': k = ss(0.105, 0.150, V[:, 2]); W[:, ix['footL']] = 1 - k; W[:, ix['toeL']] = k
    return W
me = J.data; me.calc_loop_triangles(); nl = len(me.loops); vi = np.empty(nl, int); me.loops.foreach_get('vertex_index', vi); V = read(J)[vi]; Nn = np.empty(nl * 3); me.corner_normals.foreach_get('vector', Nn); Nn = Nn.reshape(-1, 3); uv = np.empty(nl * 2); me.uv_layers['atlas'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
fp = np.empty(len(me.polygons)); me.attributes['pid'].data.foreach_get('value', fp); lp = np.empty(nl, int)
for f in me.polygons: lp[f.loop_start:f.loop_start + f.loop_total] = int(round(fp[f.index]))
tri = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', tri); tri = tri.reshape(-1, 3); mir = np.array([p['mirror'] for p in P])
W = np.zeros((nl, len(names)))
for i, p in enumerate(P): s_ = lp == i; W[s_] = weights(p, V[s_])
o4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o4, 1); w4 /= w4.sum(1, keepdims=True); wq = np.floor(w4 * 255 + 0.5).astype(int); wq[:, 0] += 255 - wq.sum(1)
lo, hi = V.min(0), V.max(0); q = np.round((V - lo) / (hi - lo) * 65535).astype(int)
def octa(n): n = n / np.abs(n).sum(1, keepdims=True); a = n[:, :2].copy(); b = n[:, 2] < 0; a[b] = (1 - np.abs(n[b][:, 1::-1])) * np.where(n[b][:, :2] >= 0, 1, -1); return np.clip(np.round(a * 127), -127, 127).astype(int)
rec = np.concatenate([q, octa(Nn), np.round(np.clip(uv, 0, 1) * 65535).astype(int), o4, wq, mir[lp][:, None].astype(int)], 1)
uq, inv = np.unique(rec, axis=0, return_inverse=True); inv = inv.ravel(); t = inv[tri]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
# mảnh đối xứng xếp trước, đánh số lại theo thứ tự gặp cho dễ nén
mt_ = uq[t[:, 0], -1] == 1; t = np.concatenate([t[mt_], t[~mt_]]); order, seen = [], {}
for k in t.ravel():
    if k not in seen: seen[k] = len(order); order.append(k)
t = np.array([seen[k] for k in t.ravel()]).reshape(-1, 3); uq = uq[order]; nv, nt_, mv = len(uq), len(t), int((uq[:, -1] == 1).sum()); mtc = int(mt_.sum()); assert (uq[:mv, -1] == 1).all()
def delta(a, bits): d = np.diff(a, axis=0, prepend=0) & ((1 << bits) - 1); return d
def planes(a, bits):  # tách byte cao, byte thấp theo từng cột thì nén tốt hơn
    a = delta(a.astype(np.int64), bits); return b''.join(((a[:, c] >> s_) & 255).astype(np.uint8).tobytes() for c in range(a.shape[1]) for s_ in range(0, bits, 8))
raw = planes(uq[:, :3], 16) + planes(uq[:, 3:5], 8) + planes(uq[:, 5:7], 16) + uq[:, 7:11].astype(np.uint8).T.tobytes() + uq[:, 11:15].astype(np.uint8).T.tobytes() + planes(t.reshape(-1, 1), 16)
rest = {n: [np.round(H['rest'][n][0], 4).tolist(), np.round(H['rest'][n][1], 4).tolist()] for n in H['names']}
head = json.dumps(dict(v=nv, t=nt_, mv=mv, mt=mtc, lo=np.round(lo, 5).tolist(), hi=np.round(hi, 5).tolist(), bones=names, rest=rest, extra={k: [np.round(a, 4).tolist(), np.round(b, 4).tolist()] for k, (a, b) in H['extra'].items()}, palm={k: np.round(v, 4).tolist() for k, v in H['palm'].items()}, **({'chains': H['chains']} if H.get('chains') else {})), separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
blob = gzip.compress(struct.pack('<I', len(head)) + head + raw, 9); open(f'{OUT}/{hero}.bin', 'wb').write(blob)
lap(f'{nv} đỉnh ({mv} đối xứng), {nt_ + mtc} tam giác, lưới {len(blob) / 1024:.0f} KB, tổng {(len(blob) + sum(kb)) / 1024:.0f} KB')
