"""Otaq qabığı (divar, döşəmə, tavan, çərçivələr) + Cycles ilə işıq.
python3 tools/art/rooms.py shell            → public/models/shell.glb (UV0 metrlə, UV1 lightmap)
python3 tools/art/rooms.py bake <otaq> [spp] → public/light/<otaq>.exr (irradiance) və <otaq>_env.exr (əks olunma)
python3 tools/art/rooms.py probe [spp]       → public/light/probe.exr (əşya hündürlüyündə işıq planı)"""
import json, sys; sys.path.insert(0, __import__('os').path.dirname(__file__))
from kit import *
L = json.load(open(f'{WORK}/layout.json')); W, D, H = L['W'], L['D'], L['H']
SIZE = {'open': 2048}; T = .14
PAINT = {'open': '#e9e6de', 'corridor': '#ebe7de', 'soc': '#d3d8d5', 'server': '#d5dcdf', 'ceo': '#e4dccd', 'reception': '#ebe6db'}
FLOOR = {'open': ('carpet', '#a9b4b6'), 'soc': ('carpet', '#a7b1b4'), 'corridor': ('stone', '#ffffff'), 'reception': ('stone', '#ffffff'), 'server': ('raised', '#e8eded'), 'ceo': ('parquet', '#ffffff')}
ACCENT = {('soc', 'x+'): '#7d929a', ('open', 'x+'): '#b9cbc6', ('open', 'x-'): '#e0d0b4', ('reception', 'x-'): '#e0d0b4'}
def room_at(x, z):
    for r in L['ROOMS']:
        if r['x0'] <= x < r['x1'] and r['z0'] <= z < r['z1']: return r['id']
AX = {'x': 0, 'y': 1, 'z': 2}
# Masa üstü də lightmap alır: monitorun, klaviaturanın, fincanın yumşaq kölgəsi orada görünür
TOPS = {'desk_soc': (2.694, .944, .768, 'oak'), 'desk_side': (1.794, .844, .768, 'oak'), 'desk_office': (1.594, .794, .755, 'oak'), 'desk_boss': (2.18, .98, .78, 'walnut'), 'table_low': (.88, .48, .4, 'oak')}
# Xalçalar: iç-içə düzbucaqlılar (en, dərinlik, hündürlük, material, rəng)
RUGS = {'rug': [(3.9, 3.0, .008, 'fabric', '#5a727d'), (3.5, 2.6, .0105, 'fabric', '#cbbb9b'), (3.3, 2.4, .013, 'fabric', '#6f8994')], 'mat_entry': [(1.4, 2.2, .01, 'carpet', '#5a666b')]}
def bounds(b): return [(b['x'] - b['w'] / 2, b['x'] + b['w'] / 2), (b['y'] - b['h'] / 2, b['y'] + b['h'] / 2), (b['z'] - b['d'] / 2, b['z'] + b['d'] / 2)]

def rects():
    """Görünən bütün düzbucaqlılar: hər biri bir otağa aid"""
    out = []; walls = [dict(b, kind='paint', wall=1) for b in L['WALLS']]; ws = {json.dumps({k: b[k] for k in 'xyzwhd'}) for b in L['WALLS']}
    trim = [dict(b, kind='walnut' if b.get('m') == 'wood' and b['c'] in ('#7d5638',) else 'oak' if b.get('m') == 'wood' else 'metal' if b['c'] in ('#3a474d', '#2b373c', '#4b585e') else 'paint') for b in L['TRIM']]
    solid = [bounds(b) for b in walls]
    for b in walls + trim:
        B = bounds(b)
        for a in range(3):
            for s in (0, 1):
                pos = B[a][s]; n = [0, 0, 0]; n[a] = 1 if s else -1; u, v = [(2, 1), (0, 2), (0, 1)][a]
                if a == 1 and s == 0 and pos < .02: continue
                cu, cv = {B[u][0], B[u][1]}, {B[v][0], B[v][1]}
                for ax, cset in ((u, cu), (v, cv)):
                    for r in L['ROOMS']:
                        for q in ((r['x0'], r['x1']) if ax == 0 else (r['z0'], r['z1']) if ax == 2 else ()):
                            if B[ax][0] < q < B[ax][1]: cset.add(q)
                o = pos + n[a] * .004
                for q in solid:
                    if q[a][0] < o < q[a][1] and all(q[i][0] < B[i][1] and q[i][1] > B[i][0] for i in (u, v)):
                        for ax, cset in ((u, cu), (v, cv)): cset.update(e for e in q[ax] if B[ax][0] < e < B[ax][1])
                cu, cv = sorted(cu), sorted(cv)
                for u0, u1 in zip(cu, cu[1:]):
                    for v0, v1 in zip(cv, cv[1:]):
                        if u1 - u0 < 1e-4 or v1 - v0 < 1e-4: continue
                        c = [0, 0, 0]; c[a] = o; c[u] = (u0 + u1) / 2; c[v] = (v0 + v1) / 2
                        if c[1] > H or any(all(q[i][0] < c[i] < q[i][1] for i in range(3)) for q in solid): continue
                        p = list(c); p[a] += n[a] * .03; room = room_at(p[0], p[2])
                        if not room: continue
                        col = b['c']
                        if b.get('wall'):
                            col = PAINT[room]
                            if a == 0: col = ACCENT.get((room, 'x+' if s else 'x-'), col) if abs(pos) < .2 or abs(pos - W) < .2 else col
                            if b['c'] == '#4e626b': col = '#74858b'
                        out.append(dict(a=a, n=n, pos=pos, u=u, v=v, r=(u0, u1, v0, v1), kind=b['kind'], c=col, room=room))
    for p in L['PROPS']:
        for w, d, y, k, c in RUGS.get(p['m'], []): out.append(dict(a=1, n=[0, 1, 0], pos=y, u=0, v=2, r=(p['x'] - w / 2, p['x'] + w / 2, p['z'] - d / 2, p['z'] + d / 2), kind=k, c=c, room=p['room']))
        if p['m'] in TOPS:
            w, d, y, k = TOPS[p['m']]; s = abs(math.sin(p.get('ry', 0))) > .5; w, d = (d, w) if s else (w, d)
            out.append(dict(a=1, n=[0, 1, 0], pos=p['y'] + y + .002, u=0, v=2, r=(p['x'] - w / 2, p['x'] + w / 2, p['z'] - d / 2, p['z'] + d / 2), kind=k, c=p.get('top', '#ffffff'), room=p['room']))
    for r in L['ROOMS']:
        k, c = FLOOR[r['id']]
        out.append(dict(a=1, n=[0, 1, 0], pos=0, u=0, v=2, r=(r['x0'], r['x1'], r['z0'], r['z1']), kind=k, c=c, room=r['id']))
        out.append(dict(a=1, n=[0, -1, 0], pos=H, u=0, v=2, r=(r['x0'], r['x1'], r['z0'], r['z1']), kind='ceiling', c='#ffffff', room=r['id']))
    return out
def pack(R, size):
    """MaxRects: ən böyük sıxlıq tapılır, adalar arası boşluq var"""
    PAD = 6
    def attempt(d):
        items = sorted(((max(5, math.ceil((r['r'][1] - r['r'][0]) * d)), max(5, math.ceil((r['r'][3] - r['r'][2]) * d)), i) for i, r in enumerate(R)), key=lambda t: -max(t[0], t[1])); pl = {}
        free = [(PAD // 2, PAD // 2, size - PAD, size - PAD)]
        for w, h, i in items:
            best = None
            for (fx, fy, fw, fh) in free:
                for rot in (0, 1):
                    a, b = (h, w) if rot else (w, h)
                    if a + PAD <= fw and b + PAD <= fh:
                        sc = (min(fw - a, fh - b), max(fw - a, fh - b))
                        if best is None or sc < best[0]: best = (sc, fx, fy, a, b, rot)
            if not best: return None
            _, x, y, a, b, rot = best; pl[i] = (x + PAD // 2, y + PAD // 2, a, b, rot); X, Y = x + a + PAD, y + b + PAD; nf = []
            for (fx, fy, fw, fh) in free:
                if x >= fx + fw or X <= fx or y >= fy + fh or Y <= fy: nf.append((fx, fy, fw, fh)); continue
                if x > fx: nf.append((fx, fy, x - fx, fh))
                if X < fx + fw: nf.append((X, fy, fx + fw - X, fh))
                if y > fy: nf.append((fx, fy, fw, y - fy))
                if Y < fy + fh: nf.append((fx, Y, fw, fy + fh - Y))
            nf = sorted({f for f in nf if f[2] > PAD and f[3] > PAD}, key=lambda f: -f[2] * f[3])[:220]; free = []
            for f in nf:
                if not any(g[0] <= f[0] and g[1] <= f[1] and g[0] + g[2] >= f[0] + f[2] and g[1] + g[3] >= f[1] + f[3] for g in free): free.append(f)
        return pl
    lo, hi = 1, 200
    for _ in range(10):
        m = (lo + hi) / 2; lo, hi = (m, hi) if attempt(m) else (lo, m)
    return attempt(lo), lo
ISL = {}
def thin(v, raw, size, room):
    """Nazik zolaqlarda (çərçivə, süpürgəlik) küysüzləşdirmə işləmir: eninə ortalanır, uzununa yumşaldılır"""
    v = v.reshape(size, size, 4); raw = raw.reshape(size, size, 4)
    for x, y, a, b in ISL[room]:
        if min(a, b) > 14: continue
        t = b <= a; q = raw[y:y + b, x:x + a, :3]; ln = np.median(q, 0) if t else np.median(q, 1); L_ = len(ln); r = min(12, max(1, L_ // 3)); pad = np.concatenate([np.repeat(ln[:1], r, 0), ln, np.repeat(ln[-1:], r, 0)]); pad = np.minimum(pad, np.median(pad, 0) * 6 + .02); k = np.ones(2 * r + 1) / (2 * r + 1); s = np.stack([np.convolve(pad[:, c], k, 'valid') for c in range(3)], 1)
        x0, x1, y0, y1 = max(0, x - 3), x + a + 3, max(0, y - 3), y + b + 3; g = s[np.clip(np.arange(x0, x1) - x, 0, a - 1)][None] if t else s[np.clip(np.arange(y0, y1) - y, 0, b - 1)][:, None]
        v[y0:y1, x0:x1, :3] = g
    return v.ravel()
def blur(a, r):
    """Kvadrat orta (integral şəkil)"""
    p = np.pad(a, [(r + 1, r), (r + 1, r)] + [(0, 0)] * (a.ndim - 2), 'edge').astype(np.float64)
    c = p.cumsum(0).cumsum(1); k = 2 * r + 1; return ((c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k])[:a.shape[0], :a.shape[1]] / k / k).astype(np.float32)
def guided(q, r=4, eps=.07):
    """Zəif küyü silir, kölgənin kənarını saxlayır"""
    if min(q.shape[:2]) < 3 * r: return q
    g = q.mean(-1); m = blur(g, r); var = np.maximum(blur(g * g, r) - m * m, 0); e = (eps * m) ** 2 + 1e-9; k = var / (var + e); out = np.empty_like(q)
    for c in range(3):
        mc = blur(q[..., c], r); a = (blur(g * q[..., c], r) - m * mc) / (var + e); out[..., c] = blur(a, r) * g + blur(mc - a * m, r)
    return np.maximum(out, 0)
def fill(v, size, room, n=10, grow=6, smooth=False):
    """Hər ada ayrıca təmizlənir: kənar piksel və divarın içində qalan qara piksellər qonşu işıqla əvəz olunur, sonra ada boşluğa doğru uzadılır"""
    v = v.reshape(size, size, 4)[..., :3]; out = np.zeros_like(v); own = np.zeros((size, size), bool)
    for x, y, a, b in ISL[room]:
        q = v[y:y + b, x:x + a].copy(); lum = q.sum(-1); ok = lum > 1e-3
        if min(a, b) > 10: ok[0] = ok[-1] = False; ok[:, 0] = ok[:, -1] = False
        if min(a, b) > 14: ok &= lum > .22 * blur(lum * ok, 6) / np.maximum(blur(ok.astype(np.float32), 6), .02)
        g = np.where(ok[..., None], q, 0); w = ok.astype(np.float32); g = np.pad(g, ((grow, grow), (grow, grow), (0, 0))); w = np.pad(w, grow)
        for _ in range(n + grow):
            s, c = np.zeros_like(g), np.zeros_like(w)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if dy or dx: s += np.roll(g * w[..., None], (dy, dx), (0, 1)); c += np.roll(w, (dy, dx), (0, 1))
            new = (w == 0) & (c > 0); g[new] = s[new] / c[new][:, None]; w[new] = 1
        if smooth: g = guided(guided(g))
        X0, Y0 = max(0, x - grow), max(0, y - grow); X1, Y1 = min(size, x + a + grow), min(size, y + b + grow); s = g[Y0 - y + grow:Y1 - y + grow, X0 - x + grow:X1 - x + grow]
        core = np.zeros((Y1 - Y0, X1 - X0), bool); core[y - Y0:y - Y0 + b, x - X0:x - X0 + a] = True
        m = core | ~own[Y0:Y1, X0:X1]; out[Y0:Y1, X0:X1][m] = s[m]; own[y:y + b, x:x + a] = True
    return np.dstack([out, np.ones((size, size), np.float32)]).ravel()
def shell():
    R = rects(); obs = {}
    for r in L['ROOMS']:
        rs = [x for x in R if x['room'] == r['id']]; size = SIZE.get(r['id'], 1024); pl, dens = pack(rs, size)
        bm = bmesh.new(); u0, u1 = bm.loops.layers.uv.new('UVMap'), bm.loops.layers.uv.new('UV1'); col = bm.loops.layers.float_color.new('Col'); kinds = []
        for i, q in enumerate(rs):
            if q['kind'] not in kinds: kinds.append(q['kind'])
            x, y, a, b, rot = pl[i]; a0, a1, b0, b1 = q['r']; rgb = lin(q['c']) + [1]; pts = [(a0, b0), (a1, b0), (a1, b1), (a0, b1)]
            vs = []
            for (s, t) in pts: p = [0, 0, 0]; p[q['a']] = q['pos']; p[q['u']] = s; p[q['v']] = t; vs.append(p)
            e1, e2 = Vector(vs[1]) - Vector(vs[0]), Vector(vs[3]) - Vector(vs[0])
            order = [0, 1, 2, 3] if e1.cross(e2).dot(Vector(q['n'])) > 0 else [3, 2, 1, 0]
            f = bm.faces.new([bm.verts.new(vs[k]) for k in order]); f.material_index = kinds.index(q['kind']); f.smooth = False
            for l, k in zip(f.loops, order):
                s, t = (pts[k][0] - a0) / (a1 - a0), (pts[k][1] - b0) / (b1 - b0); p = vs[k]
                if rot: s, t = t, s
                l[u1].uv = ((x + .5 + s * (a - 1)) / size, (y + .5 + t * (b - 1)) / size); l[col] = rgb
                U, V = p[q['u']], p[q['v']]
                if q['kind'] in ('oak', 'walnut', 'metal') and (b1 - b0) > (a1 - a0): U, V = V, U
                l[u0].uv = (U, V if q['a'] != 1 else -V)
        me = bpy.data.meshes.new('shell_' + r['id']); bm.to_mesh(me); bm.free(); me.transform(Y2Z)
        for k in kinds: me.materials.append(mat(k))
        ob = bpy.data.objects.new('shell_' + r['id'], me); bpy.context.scene.collection.objects.link(ob); obs[r['id']] = ob; ISL[r['id']] = [pl[i][:4] for i in range(len(rs))]
        print(r['id'], len(rs), 'düzbucaqlı', round(dens), 'texel/m')
    return obs

AVG = {'carpet': .60, 'stone': .68, 'ceiling': .85, 'raised': .55, 'paint': .94, 'fabric': .6, 'plastic': .93, 'metal': .7, 'leather': .75, 'coat': .93}
WOODS = {'oak': (.47, .29, .155), 'walnut': (.115, .05, .022), 'parquet': (.42, .22, .10)}
LAMP = {'open': 34, 'corridor': 30, 'soc': 52, 'server': 40, 'ceo': 60, 'reception': 34}; WARM, COOL = (1, .92, .81), (.80, .91, 1)
def emit(m, rgb, k):
    nt = m.node_tree; b = nt.nodes.new('ShaderNodeEmission'); b.inputs[0].default_value = (*rgb, 1); b.inputs[1].default_value = k; nt.links.new(b.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs['Surface'])
def shade():
    for m in bpy.data.materials:
        m.use_nodes = True; nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if m.name == 'lamp': emit(m, WARM, 0); m.node_tree.nodes['Emission'].inputs[1].default_value = 6; continue
        if m.name == 'screen': emit(m, (.62, .8, .9), 1.6); continue
        if m.name in ('glow', 'led'): emit(m, (.5, .8, .8), .8); continue
        c = nt.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1
        w = WOODS.get(m.name); g = AVG.get(m.name, .9); mul.inputs[7].default_value = (*(w or (g, g, g)), 1); nt.links.new(c.outputs[0], mul.inputs[6]); out = mul.outputs[2]
        oi = nt.nodes.new('ShaderNodeObjectInfo'); m2 = nt.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs[0].default_value = 1; nt.links.new(out, m2.inputs[6]); nt.links.new(oi.outputs['Color'], m2.inputs[7])
        nt.links.new(m2.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = {'metal': .4, 'stone': .3, 'ceramic': .25, 'plastic': .5, 'parquet': .4, 'oak': .45, 'walnut': .4}.get(m.name, .85); b.inputs['Metallic'].default_value = .0
def area(name, x, y, z, w, d, watt, rgb, rot):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = w, d; l.energy = watt; l.color = rgb; o = bpy.data.objects.new(name, l); o.location = (x, -z, y); o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o); return o
NEAR = {'server': ['server'], 'ceo': ['ceo'], 'soc': ['soc', 'corridor'], 'reception': ['reception', 'corridor'], 'corridor': ['corridor', 'open', 'soc', 'reception'], 'open': ['open', 'corridor']}
def only(room):
    """Bu otağa çatmayan lampalar silinir: nümunələr boşa getmir, küy azalır"""
    for o in list(bpy.context.scene.objects):
        if o.type != 'LIGHT': continue
        n = o.name.split('.')[0]; x, z = o.location.x, -o.location.y
        if (n in ('lamp', 'up') and room_at(x, z) not in NEAR[room]) or (n in ('sky', 'sun') and room not in ('open', 'corridor')) or (n == 'wallmap' and room != 'soc'): bpy.data.objects.remove(o)
def scene():
    with bpy.data.libraries.load(f'{WORK}/props.blend') as (a, b): b.objects = a.objects
    src = {o.name: o for o in b.objects if o}; sh = shell(); sc = bpy.context.scene
    for p in L['PROPS']:
        s = src.get(p['m'])
        if not s and p['m'] in RUGS: continue
        if not s: print('MODEL YOXDUR', p['m']); continue
        o = bpy.data.objects.new('p_' + p['m'], s.data); o.location = (p['x'], -p['z'], p['y']); o.rotation_euler = (0, 0, p.get('ry', 0)); k = p.get('s', 1); o.scale = (k, k, k); o.color = (*lin(p.get('c', '#ffffff')), 1); sc.collection.objects.link(o)
    shade()
    for l in L['LAMPS']:
        r = room_at(l['x'], l['z']); area('lamp', l['x'], H - .025, l['z'], l['w'], l['d'], LAMP[r] * l['w'] * l['d'] / .49, COOL if r == 'server' else WARM, (0, 0, 0)).visible_camera = False
    for r in L['ROOMS']:  # otaqdan tavana qayıdan işıq: mebel çox açıq olmadığı üçün tavan qaralmasın
        w, d = r['x1'] - r['x0'], r['z1'] - r['z0']; e = sum(LAMP[r['id']] * l['w'] * l['d'] / .49 for l in L['LAMPS'] if room_at(l['x'], l['z']) == r['id'])
        area('up', r['x0'] + w / 2, 1.3, r['z0'] + d / 2, w - .4, d - .4, e * .22, COOL if r['id'] == 'server' else WARM, (math.pi, 0, 0)).visible_camera = False
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 9; sun.angle = .012; sun.color = (1, .83, .62); o = bpy.data.objects.new('sun', sun); d = Vector((13, 22, -15)).normalized(); o.rotation_euler = Vector((d.x, -d.y, d.z)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    for i in range(10): area('sky', 1.6 + i * 3.2, 1.65, -.25, 3.0, 1.65, 95, (.72, .86, 1), (math.pi / 2, 0, 0)).visible_camera = False  # pəncərədən səma, +z-ə baxır
    area('wallmap', .14, 1.7, 17.5, 3.5, 1.85, 9, (.5, .8, .86), (math.pi / 2, 0, -math.pi / 2)).visible_camera = False
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); me = bpy.data.meshes.new('roof'); bm.to_mesh(me); r = bpy.data.objects.new('roof', me); r.scale = (W + 1, D + 1, .2); r.location = (W / 2, -D / 2, H + .12); sc.collection.objects.link(r)
    bm = bmesh.new()  # divarların içi dolu olsun: döşəmənin divar altındakı hissəsinə işıq düşməsin
    for q in map(bounds, L['WALLS']):
        g = bmesh.ops.create_cube(bm, size=1)['verts']
        for v in g: v.co = Vector([(q[i][0] + q[i][1]) / 2 + v.co[i] * (q[i][1] - q[i][0] - .012) for i in range(3)])
    me = bpy.data.meshes.new('core'); bm.to_mesh(me); me.transform(Y2Z); sc.collection.objects.link(bpy.data.objects.new('core', me))
    w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.66, .82, 1, 1); bg.inputs[1].default_value = 1.4
    return sh
def denoise(img):
    """Kompozitorun OIDN düyünü ilə"""
    sc = bpy.context.scene; t = bpy.data.node_groups.new('dn', 'CompositorNodeTree'); t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    a = t.nodes.new('CompositorNodeImage'); a.image = img; d = t.nodes.new('CompositorNodeDenoise'); o = t.nodes.new('NodeGroupOutput'); t.links.new(a.outputs[0], d.inputs[0]); t.links.new(d.outputs[0], o.inputs[0])
    sc.render.compositor_device = 'CPU'; sc.compositing_node_group = t; keep = (sc.render.resolution_x, sc.render.resolution_y, sc.cycles.samples, sc.camera); sc.render.resolution_x, sc.render.resolution_y = img.size; sc.render.resolution_percentage = 100; sc.cycles.samples = 1; sc.cycles.use_denoising = False
    hid = [o for o in sc.objects if not o.hide_render]; [setattr(o, 'hide_render', True) for o in hid]
    if not sc.camera: c = bpy.data.objects.new('dc', bpy.data.cameras.new('dc')); sc.collection.objects.link(c); sc.camera = c
    f = f'{WORK}/dn.exr'; s = sc.render.image_settings; s.file_format = 'OPEN_EXR'; s.color_depth = '32'; s.exr_codec = 'ZIP'; sc.render.filepath = f; sc.render.use_compositing = True; bpy.ops.render.render(write_still=True)
    sc.compositing_node_group = None; [setattr(o, 'hide_render', False) for o in hid]; sc.render.resolution_x, sc.render.resolution_y, sc.cycles.samples, sc.camera = keep
    r = bpy.data.images.load(f, check_existing=False); v = np.empty(r.size[0] * r.size[1] * 4, np.float32); r.pixels.foreach_get(v); bpy.data.images.remove(r); return v
def write(v, w, h, path):
    """Yarım dəqiqlikli EXR (HDR itmir, fayl kiçikdir)"""
    i = bpy.data.images.new('o', w, h, float_buffer=True, alpha=False); i.pixels.foreach_set(v); i.update(); sc = bpy.context.scene; s = sc.render.image_settings
    s.file_format = 'OPEN_EXR'; s.color_mode = 'RGB'; s.color_depth = '16'; s.exr_codec = 'DWAA'; sc.view_settings.view_transform = 'Raw'; i.save_render(path, scene=sc); bpy.data.images.remove(i); print(path, os.path.getsize(path) // 1024, 'KB')
def bake_to(ob, uv, w, h, spp, bounces=6, direct=True, indirect=True):
    sc = cycles(spp, bounces); img = bpy.data.images.new('lm', w, h, float_buffer=True); img.colorspace_settings.name = 'Non-Color' if 'Non-Color' in [c.name for c in bpy.types.ColorManagedInputColorspaceSettings.bl_rna.properties['name'].enum_items] else img.colorspace_settings.name
    for m in ob.data.materials: t = m.node_tree.nodes.get('BK') or m.node_tree.nodes.new('ShaderNodeTexImage'); t.name = 'BK'; t.image = img; m.node_tree.nodes.active = t
    ob.data.uv_layers.active = ob.data.uv_layers[uv]; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    b = sc.render.bake; b.use_pass_direct, b.use_pass_indirect = direct, indirect; b.use_pass_color = False; b.margin = 4; b.margin_type = 'EXTEND'; bpy.ops.object.bake(type='DIFFUSE'); return img
ENV = {'open': (16, 1.5, 6), 'corridor': (12.5, 1.5, 13.25), 'soc': (5.2, 1.45, 17.2), 'server': (14, 1.5, 16.3), 'ceo': (21.5, 1.6, 16.6), 'reception': (28, 1.5, 15.6)}
def env(room, spp):
    # Panoramada lampa və səma öz həqiqi parlaqlığı ilə görünməlidir: əşyaların yan üzünü də onlar işıqlandırır
    for o in bpy.context.scene.objects:
        if o.type == 'LIGHT' and o.name.split('.')[0] in ('lamp', 'sky'): o.hide_render = True
    bpy.data.materials['lamp'].node_tree.nodes['Emission'].inputs[1].default_value = LAMP[room] / .49 / math.pi; bpy.data.worlds['sky'].node_tree.nodes['Background'].inputs[1].default_value = 4
    sc = cycles(spp, 6); c = bpy.data.cameras.new('e'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; o = bpy.data.objects.new('e', c); x, y, z = ENV[room]; o.location = (x, -z, y); o.rotation_euler = (math.pi / 2, 0, -math.pi / 2); sc.collection.objects.link(o); sc.camera = o
    sc.render.resolution_x, sc.render.resolution_y = 512, 256; sc.cycles.use_denoising = True; sc.cycles.sample_clamp_indirect = 20; f = f'{WORK}/env.exr'; s = sc.render.image_settings; s.file_format = 'OPEN_EXR'; s.color_depth = '32'; s.exr_codec = 'ZIP'; sc.view_settings.view_transform = 'Raw'; sc.render.filepath = f; bpy.ops.render.render(write_still=True)
    r = bpy.data.images.load(f, check_existing=False); v = np.empty(512 * 256 * 4, np.float32); r.pixels.foreach_get(v); write(v, 512, 256, f'{ROOT}/public/light/{room}_env.exr')
if __name__ == '__main__':
    import time; cmd = sys.argv[1]; t0 = time.time(); reset()
    if cmd == 'shell':
        sh = shell(); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in sh.values()]
        for o in sh.values(): o.data.uv_layers.active = o.data.uv_layers['UVMap']
        bpy.ops.export_scene.gltf(filepath=f'{WORK}/shell_raw.glb', export_format='GLB', use_selection=True, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False, export_animations=False, export_image_format='NONE')
    elif cmd == 'bake':
        room = sys.argv[2]; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 96; sh = scene(); only(room); s = SIZE.get(room, 1024); img = bake_to(sh[room], 'UV1', s, s, spp); raw = np.empty(s * s * 4, np.float32); img.pixels.foreach_get(raw); raw = fill(raw, s, room); img.pixels.foreach_set(raw); img.update(); v = thin(denoise(img), raw, s, room); print('orta işıq', v.reshape(-1, 4)[:, :3].mean()); np.save(f'{WORK}/{room}_lm.npy', v.astype(np.float16)); write(fill(v, s, room, smooth=True), s, s, f'{ROOT}/public/light/{room}.exr')
    elif cmd == 'env':
        scene(); only(sys.argv[2]); env(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 128)
    elif cmd == 'probe':
        sh = scene(); w, h = 256, 164; me = bpy.data.meshes.new('probe'); me.from_pydata([(0, 0, 0), (W, 0, 0), (W, -D, 0), (0, -D, 0)], [], [(3, 2, 1, 0)]); me.materials.append(mat('probe')); me.materials[0].use_nodes = True
        uv = me.uv_layers.new(name='UV1'); [setattr(uv.data[l], 'uv', (me.vertices[me.loops[l].vertex_index].co.x / W, -me.vertices[me.loops[l].vertex_index].co.y / D)) for l in range(4)]
        o = bpy.data.objects.new('probe', me); o.location = (0, 0, 1.05); bpy.context.scene.collection.objects.link(o)
        for k in ('camera', 'diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(o, 'visible_' + k, False)
        n = int(sys.argv[2]) if len(sys.argv) > 2 else 128  # günəşin birbaşa işığı oyunda real vaxtda hesablanır, burada yalnız sıçrayan işığı qalır
        bounce = denoise(bake_to(o, 'UV1', w, h, n, direct=False)); bpy.data.objects['sun'].hide_render = True; write(bounce + denoise(bake_to(o, 'UV1', w, h, n, indirect=False)), w, h, f'{ROOT}/public/light/probe.exr')
    print(cmd, *sys.argv[2:], round(time.time() - t0), 's')
