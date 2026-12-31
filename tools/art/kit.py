"""Blender köməkçiləri. Bütün ölçülər three.js oxlarında (x sağ, y yuxarı, z oyunçuya), metrlə."""
import math, os
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector, Euler
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
WORK = os.environ.get('ART_WORK', '/tmp/novbe-art'); os.makedirs(WORK, exist_ok=True)
Y2Z = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def lin(h):
    h = h.lstrip('#'); v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
_m = {}
def mat(kind):
    m = bpy.data.materials.get(kind)
    return m or bpy.data.materials.new(kind)

class Model:
    """Hissələri bir obyektə yığır. kind = material zonası, c = rəng (təpə rəngi)."""
    def __init__(s, name): s.name, s.bm, s.kinds = name, bmesh.new(), []; s.col = s.bm.loops.layers.float_color.new('Col'); s.uv = s.bm.loops.layers.uv.new('UVMap')
    def _add(s, bm, kind, c, p, rot, grain=None, smooth=True):
        if kind not in s.kinds: s.kinds.append(kind)
        k = s.kinds.index(kind); rgb = lin(c) + [1]
        lo = [min(v.co[i] for v in bm.verts) for i in range(3)]; hi = [max(v.co[i] for v in bm.verts) for i in range(3)]
        size = [hi[i] - lo[i] for i in range(3)]; g = grain if grain is not None else size.index(max(size))
        off = (hash((round(p[0], 3), round(p[1], 3), round(p[2], 3), kind)) % 97) / 97
        M = Matrix.Translation(p) @ Euler(rot, 'YXZ').to_matrix().to_4x4()
        bm.normal_update(); vm = {}
        for v in bm.verts: vm[v] = s.bm.verts.new(M @ v.co)
        uvs = bm.loops.layers.uv.active
        for f in bm.faces:
            try: nf = s.bm.faces.new([vm[v] for v in f.verts])
            except ValueError: continue
            nf.material_index = k; nf.smooth = smooth
            n = [abs(x) for x in f.normal]; a = n.index(max(n)); ax = [i for i in range(3) if i != a]
            if g in ax and ax[0] != g: ax.reverse()
            for l, nl in zip(f.loops, nf.loops):
                nl[s.col] = rgb
                nl[s.uv].uv = l[uvs].uv if uvs else (l.vert.co[ax[0]] + off, l.vert.co[ax[1]] + off * 1.7)
        bm.free(); return s
    def box(s, w, h, d, p, kind, c, r=0.004, rot=(0, 0, 0), seg=2, grain=None, taper=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            t = taper if (taper and v.co.y > 0) else 1
            v.co = (v.co.x * w * t, v.co.y * h, v.co.z * d * t)
        r = min(r, min(w, h, d) * 0.49)
        if r > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=0.5, affect='EDGES')
        return s._add(bm, kind, c, p, rot, grain)
    def lathe(s, prof, p, kind, c, n=20, rot=(0, 0, 0), sx=1, sz=1):
        bm = bmesh.new(); rings = []
        for r, y in prof: rings.append([bm.verts.new((0, y, 0))] if r < 1e-6 else [bm.verts.new((r * math.cos(a) * sx, y, r * math.sin(a) * sz)) for a in (i / n * 2 * math.pi for i in range(n))])
        for A, B in zip(rings, rings[1:]):
            for i in range(n):
                j = (i + 1) % n; q = [A[i % len(A)], B[i % len(B)], B[j % len(B)], A[j % len(A)]]; u = []
                for v in q:
                    if v not in u: u.append(v)
                if len(u) > 2: bm.faces.new(u)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return s._add(bm, kind, c, p, rot)
    def cyl(s, r, h, p, kind, c, n=16, rot=(0, 0, 0), r2=None, b=0.002):
        q = r if r2 is None else r2; b = min(b, h * .4, r * .4, q * .4)
        return s.lathe([(0, -h / 2), (r - b, -h / 2), (r, -h / 2 + b), (q, h / 2 - b), (q - b, h / 2), (0, h / 2)], p, kind, c, n, rot)
    def ball(s, r, p, kind, c, n=16, sy=1, sx=1, sz=1, rot=(0, 0, 0)):
        k = max(5, n // 2); return s.lathe([(r * math.sin(i / k * math.pi) if 0 < i < k else 0, -r * sy * math.cos(i / k * math.pi)) for i in range(k + 1)], p, kind, c, n, rot, sx, sz)
    def tube(s, pts, r, kind, c, n=8, close=False, smooth_pts=4):
        P = [Vector(q) for q in pts]
        if smooth_pts > 1 and len(P) > 2:  # Catmull-Rom
            Q = []; L = len(P); rng = range(L if close else L - 1)
            for i in rng:
                a, b, c1, d = (P[(i + k) % L] if close else P[max(0, min(L - 1, i + k))] for k in (-1, 0, 1, 2))
                for j in range(smooth_pts):
                    t = j / smooth_pts; Q.append(0.5 * ((2 * b) + (c1 - a) * t + (2 * a - 5 * b + 4 * c1 - d) * t * t + (3 * b - a - 3 * c1 + d) * t ** 3))
            if not close: Q.append(P[-1])
            P = Q
        bm = bmesh.new(); rings = []; up = Vector((0, 1, 0)); L = len(P); prev = None
        for i, q in enumerate(P):
            t = (P[(i + 1) % L] - P[i - 1]) if (close or 0 < i < L - 1) else (P[min(i + 1, L - 1)] - P[max(i - 1, 0)]); t.normalize()
            a = prev - t * prev.dot(t) if prev else t.orthogonal()
            if a.length < 1e-4: a = t.orthogonal()
            a.normalize(); prev = a; b = t.cross(a)
            rr = r(i / max(1, L - 1)) if callable(r) else r
            rings.append([bm.verts.new(q + (a * math.cos(k / n * 2 * math.pi) + b * math.sin(k / n * 2 * math.pi)) * rr) for k in range(n)])
        for i in range(L if close else L - 1):
            A, B = rings[i], rings[(i + 1) % L]
            for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
        if not close:
            for e in (rings[0], rings[-1]): bm.faces.new(e)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return s._add(bm, kind, c, (0, 0, 0), (0, 0, 0))
    def surf(s, fn, nu, nv, p, kind, c, rot=(0, 0, 0), thick=0.0):
        """Əyri səth: fn(u,v) → nöqtə; thick verilsə, qalınlıq alır"""
        bm = bmesh.new(); G = [[bm.verts.new(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
        for i in range(nu):
            for j in range(nv): bm.faces.new((G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]))
        if thick:
            bm.normal_update(); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thick); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            e = [x for x in bm.edges if len(x.link_faces) == 2 and x.calc_face_angle(0) > 1.0]
            if e: bmesh.ops.bevel(bm, geom=e, offset=thick * .4, segments=2, profile=.5, affect='EDGES')
        return s._add(bm, kind, c, p, rot)
    def quad(s, w, h, p, kind, c='#ffffff', rot=(0, 0, 0)):
        """Önü +z olan düz səth, UV 0..1 (ekran, şəkil)"""
        bm = bmesh.new(); u = bm.loops.layers.uv.new()
        v = [bm.verts.new((x * w / 2, y * h / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f = bm.faces.new(v)
        for l, t in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[u].uv = t
        return s._add(bm, kind, c, p, rot)
    def done(s):
        me = bpy.data.meshes.new(s.name); s.bm.to_mesh(me); s.bm.free()
        for k in s.kinds: me.materials.append(mat(k))
        me.transform(Y2Z); ob = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(ob)
        bpy.context.view_layer.objects.active = ob; ob.select_set(True)
        me.set_sharp_from_angle(angle=math.radians(38))
        w = ob.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
        bpy.ops.object.modifier_apply(modifier='n'); ob.select_set(False)
        return ob
def cycles(samples, bounces=4):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    sc.cycles.max_bounces = bounces; sc.cycles.diffuse_bounces = bounces; sc.cycles.use_adaptive_sampling = False; sc.render.threads_mode = 'AUTO'; sc.cycles.sampling_pattern = 'TABULATED_SOBOL'
    return sc
