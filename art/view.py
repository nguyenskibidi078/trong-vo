"""Xem nhanh bằng Cycles: view(objs, tệp ra, góc quay...)"""
import bpy, math, numpy as np
from mathutils import Vector, Matrix
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Standard'; return s
def mesh(name, V, F, mat=None, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(map(float, v)) for v in V], [], [list(map(int, f)) for f in F]); m.update()
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    if mat: m.materials.append(mat)
    return o
def flat(name, c, rough=0.6, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
def lights():
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.32, 0.36, 0.42, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.8
    for d, e, c, a in (((-0.5, 0.75, 0.6), 3.4, (1, .93, .82), .15), ((0.8, 0.35, -0.7), 2.2, (.55, .75, 1), .2)):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = c; l.angle = a; o = bpy.data.objects.new('s', l); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector(d).to_track_quat('Z', 'Y'); bpy.context.scene.collection.objects.link(o)
def shot(path, yaw=0.4, at=(0, 1.0, 0), dist=4.2, fov=30, h=0.15, size=(560, 860)):
    s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = size
    if not s.camera: c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o
    o = s.camera; o.data.angle = math.radians(fov); at = Vector(at); p = at + Vector((math.sin(yaw) * dist, h * dist, math.cos(yaw) * dist)); f = (p - at).normalized(); r = Vector((0, 1, 0)).cross(f).normalized(); u = f.cross(r)
    o.matrix_world = Matrix(((r.x, u.x, f.x, p.x), (r.y, u.y, f.y, p.y), (r.z, u.z, f.z, p.z), (0, 0, 0, 1))); s.render.filepath = path; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
def join(paths, out):
    from PIL import Image
    im = [Image.open(p).convert('RGB') for p in paths]; W = sum(i.width for i in im); o = Image.new('RGB', (W, max(i.height for i in im))); x = 0
    for i in im: o.paste(i, (x, 0)); x += i.width
    o.save(out)
