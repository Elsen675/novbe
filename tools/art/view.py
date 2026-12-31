"""Pəncərədən görünən liman: python3 tools/art/view.py [spp] → public/tex/view.webp"""
import random, sys; sys.path.insert(0, __import__('os').path.dirname(__file__))
from kit import *
random.seed(4); HAZE = (.66, .76, .82)
def shader(name, rgb, rough=.7, far=2600, bump=0):
    """Uzaqlaşdıqca havanın rənginə keçən material"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough
    c = nt.nodes.new('ShaderNodeCameraData'); d = nt.nodes.new('ShaderNodeMath'); d.operation = 'DIVIDE'; d.inputs[1].default_value = far; d.use_clamp = True; nt.links.new(c.outputs['View Distance'], d.inputs[0])
    p = nt.nodes.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = .7; nt.links.new(d.outputs[0], p.inputs[0]); s = nt.nodes.new('ShaderNodeMath'); s.operation = 'MULTIPLY'; s.inputs[1].default_value = .93; nt.links.new(p.outputs[0], s.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*HAZE, 1); e.inputs[1].default_value = .85; x = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(s.outputs[0], x.inputs[0]); nt.links.new(b.outputs[0], x.inputs[1]); nt.links.new(e.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], nt.nodes['Material Output'].inputs[0])
    if bump:
        co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.05, .16, 1); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = 8; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 2
        nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs[0]); nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    return m
meshes = {}
def box(m, x, y, z, w, d, h, rot=(0, 0, 0)):
    if m.name not in meshes: bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); me = bpy.data.meshes.new(m.name); bm.to_mesh(me); me.materials.append(m); meshes[m.name] = me
    o = bpy.data.objects.new('b', meshes[m.name]); o.location = (x, y, z); o.scale = (w, d, h); o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o)
def beam(m, a, b, t):
    a, b = Vector(a), Vector(b); o = b - a; box(m, *((a + b) / 2), t, t, o.length, o.to_track_quat('Z', 'Y').to_euler())
def crane(x, y, m, s=1, up=False):
    for i in (-1, 1):
        for j in (0, 22): box(m, x + i * 9 * s, y + j * s, 20 * s, 1.5 * s, 1.5 * s, 40 * s)
        beam(m, (x + i * 9 * s, y, 12 * s), (x + i * 9 * s, y + 22 * s, 34 * s), 1 * s); beam(m, (x + i * 3 * s, y + 24 * s, 41 * s), (x + i * 3 * s, y - 46 * s, (41 + (44 if up else 0)) * s), 1.6 * s)
        beam(m, (x + i * 3 * s, y + 4 * s, 62 * s), (x + i * 3 * s, y - 30 * s, (42 + (28 if up else 0)) * s), .5 * s); beam(m, (x + i * 7 * s, y + 2 * s, 40 * s), (x, y + 4 * s, 63 * s), 1.2 * s); beam(m, (x, y + 4 * s, 62 * s), (x, y + 24 * s, 42 * s), .8 * s)
    for z in (14, 40): box(m, x, y, z * s, 19 * s, 1.6 * s, 1.8 * s); box(m, x, y + 22 * s, z * s, 19 * s, 1.6 * s, 1.8 * s)
    box(white, x, y + 16 * s, 44 * s, 8 * s, 9 * s, 5 * s)
def stacks(x0, x1, y, rows, top):
    x = x0
    while x < x1:
        for r in range(rows):
            for k in range(random.randint(1, top)): box(random.choice(cols), x, y + r * 3.4, 3 + 1.3 + k * 2.6, 12, 2.4, 2.5)
        x += 12.6 if random.random() > .12 else 24
reset(); sc = cycles(int(sys.argv[1]) if len(sys.argv) > 1 else 96, 4)
cols = [shader(f'c{i}', lin(c), .6) for i, c in enumerate(('#a8492f', '#2f6076', '#c08a3a', '#5a6a70', '#c9c4b6', '#3f6b4e', '#7d2f2a', '#28465e'))]; white = shader('ağ', lin('#dfe2e0'), .5); red = shader('kran', lin('#b5482c'), .5); blue = shader('kran2', lin('#33617c'), .5); con = shader('beton', lin('#8d8c86'), .9); hull = shader('gövdə', lin('#22303a'), .5); hullr = shader('su xətti', lin('#7c2d24'), .6); ware = shader('anbar', lin('#b3b5ae'), .8); hill = shader('dağ', lin('#75806f'), 1, 5200); sea = shader('dəniz', (.012, .05, .065), .12, 3400, .5)
box(sea, 0, 5000, -.5, 20000, 11000, 1)
box(con, -190, 240, 1.4, 420, 120, 3); stacks(-385, 5, 222, 6, 5); [crane(-330 + i * 92, 192, red if i % 2 else blue, 1, i == 1) for i in range(4)]
for i in range(6): box(ware, -350 + i * 62, 285, 9, 56, 26, 14)
# yük gəmisi
box(hull, 190, 330, 9, 230, 32, 15); box(hullr, 190, 330, 1, 228, 31.5, 3); beam(hull, (300, 330, 9), (318, 330, 15), 15); box(white, 98, 330, 32, 16, 28, 32); box(white, 98, 330, 49, 20, 34, 3); box(red, 84, 330, 42, 7, 9, 13)
for x in range(118, 290, 13):
    for r in range(8):
        for k in range(random.randint(3, 6)): box(random.choice(cols), x, 318 + r * 3.2, 18 + k * 2.6, 12, 2.4, 2.5)
box(white, 455, 520, 3, 34, 9, 5); box(white, 449, 520, 8, 10, 7, 6); box(con, 620, 900, 1.5, 700, 60, 3); [box(random.choice(cols + [ware, ware]), 300 + i * 22, 900 + (i % 3) * 14, 8 + (i * 7 % 5) * 2, 18, 20, 12 + (i * 5 % 7) * 3) for i in range(30)]; [crane(520 + i * 90, 870, blue, 1) for i in range(3)]
for i in range(90): box(random.choice((ware, con, white)), -1500 + i * 34 + random.random() * 20, 1700 + random.random() * 260, 14, 20 + random.random() * 14, 20, 30 + random.random() ** 3 * 90)
for q, (y, h) in enumerate(((2500, 170), (3900, 420))):  # sahil təpələri
    n = 260; bm = bmesh.new(); a = []
    for i in range(n): x = -6000 + 12000 * i / n; t = x / 900 + q * 3; z = h * (.45 + .28 * math.sin(t) + .16 * math.sin(t * 2.7 + 1) + .07 * math.sin(t * 7.3) + .03 * math.sin(t * 19)); a.append([bm.verts.new((x, y - 700, -5)), bm.verts.new((x, y, max(5, z)))])
    for p, r in zip(a, a[1:]): bm.faces.new((p[0], r[0], r[1], p[1]))
    me = bpy.data.meshes.new('dağ'); bm.to_mesh(me); me.materials.append(hill); sc.collection.objects.link(bpy.data.objects.new('dağ', me))
s = bpy.data.lights.new('sun', 'SUN'); s.energy = 3.6; s.angle = .01; s.color = (1, .88, .72); o = bpy.data.objects.new('sun', s); o.rotation_euler = Vector((.55, .62, -.5)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
w = bpy.data.worlds.new('göy'); sc.world = w; w.use_nodes = True; nt = w.node_tree; g = nt.nodes.new('ShaderNodeValToRGB'); co = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(co.outputs['Generated'], sep.inputs[0])
nt.links.new(sep.outputs[2], g.inputs[0]); e = g.color_ramp.elements; e[0].position = 0; e[0].color = (.80, .80, .76, 1); e[1].position = .55; e[1].color = (.13, .30, .58, 1); k = e.new(.12); k.color = (.52, .68, .82, 1)
n = nt.nodes.new('ShaderNodeTexNoise'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2.2, 2.2, 11); nt.links.new(co.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs[0]); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .58
cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .5; cr.color_ramp.elements[1].position = .74; cr.color_ramp.elements[1].color = (.85, .85, .85, 1); nt.links.new(n.outputs[0], cr.inputs[0]); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; nt.links.new(cr.outputs[0], mx.inputs[0]); nt.links.new(g.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.95, .93, .9, 1); nt.links.new(mx.outputs[2], nt.nodes['Background'].inputs[0])
c = bpy.data.cameras.new('c'); c.angle = math.radians(92); c.clip_end = 20000; c.shift_y = -.006; o = bpy.data.objects.new('c', c); o.location = (0, -330, 24); o.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(o); sc.camera = o
r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = 4096, 768, 100; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .75; r.image_settings.file_format = 'WEBP'; r.image_settings.quality = 88; r.filepath = f'{ROOT}/public/tex/view.webp'; bpy.ops.render.render(write_still=True)
from PIL import Image, ImageEnhance as E
i = Image.open(r.filepath).convert('RGB'); E.Color(E.Contrast(i).enhance(1.5)).enhance(1.4).save(r.filepath, quality=86, method=6)
