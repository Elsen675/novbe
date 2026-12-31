"""Modelləri yan-yana render edir: python3 tools/art/preview.py çıxış.png ad,ad,..."""
import sys, os, math; sys.path.insert(0, os.path.dirname(__file__))
from models import *
import models_office
out, names = sys.argv[1], sys.argv[2].split(',')
reset(); obs = build(names)
def shade(m, tex=True):
    kind = m.name; m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    c = nt.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; nt.links.new(c.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = {'metal': .35, 'ceramic': .2, 'plastic': .45, 'screen': .15}.get(kind, .8); b.inputs['Metallic'].default_value = 1 if kind == 'metal' else 0
[shade(m) for m in bpy.data.materials]
cols = math.ceil(math.sqrt(len(names) * 1.6)); sc = cycles(40, 3)
for i, n in enumerate(names):
    o = obs[n]; s = 1 / max(o.dimensions); o.scale = (s,) * 3; ctr = sum((Vector(b) for b in o.bound_box), Vector()) / 8 * s
    r = Matrix.Rotation(.5, 4, 'Z'); o.rotation_euler = (0, 0, .5); o.location = Vector(((i % cols) * 1.25, 0, -(i // cols) * 1.15)) - r @ ctr
rows = math.ceil(len(names) / cols)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(cols * 1.25, rows * 1.15 * 1.6)
c = Vector(((cols - 1) * .625, 0, -(rows - 1) * .575)); d = Vector((0, -1, .42)).normalized(); cam.location = c + d * 8; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); l.data.energy = 3; l.data.angle = .2; l.rotation_euler = (.7, .4, 0); sc.collection.objects.link(l)
w = bpy.data.worlds.new('w2'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.8, .85, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
sc.cycles.use_denoising = True; sc.render.resolution_x = 1920; sc.render.resolution_y = 1200; sc.view_settings.view_transform = 'Standard'; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
