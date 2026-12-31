"""Microsoft Rocketbox (MIT) → oyun. Xam FBX/TGA repoda deyil: ART_SRC qovluğundan oxunur, onu tools/art/get.sh endirir.
python3 people.py avatar <ad> …   → public/people/<ad>.glb + <ad>_c.webp (bədən|baş|saç atlası) + <ad>_n.webp (normal.xy + kələ-kötürlük)
python3 people.py anim            → public/people/anim.json + anim.bin (dövrə salınmış, 15 kadr/s)"""
import sys, os, json, struct, glob, math
sys.path.insert(0, os.path.dirname(__file__))
from kit import *
from PIL import Image
SRC = os.environ.get('ART_SRC', '/opt/art/src'); OUT = f'{ROOT}/public/people'; os.makedirs(OUT, exist_ok=True)
CELL = 1024
def tex(d, part, kind):
    f = glob.glob(f'{d}/*_{part}_{kind}.tga'); return Image.open(f[0]) if f else None
def avatar(name):
    reset(); d = f'{SRC}/p/{name}'; bpy.ops.wm.fbx_import(filepath=f'{d}/{name}.fbx'); sc = bpy.context.scene
    me = next(o for o in sc.objects if o.type == 'MESH'); arm = next(o for o in sc.objects if o.type == 'ARMATURE'); [bpy.data.objects.remove(o) for o in list(sc.objects) if o not in (me, arm)]
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    arm.animation_data_clear(); bpy.context.view_layer.update()
    parts = [('opacity' if 'opac' in m.name.lower() or 'hair' in m.name.lower() else 'head' if 'head' in m.name.lower() else 'body') for m in me.data.materials]
    op = 'opacity' in parts; H_ = CELL * 3 // 2 if op else CELL; cells = {'body': (0, 0, CELL), 'head': (CELL, 0, CELL), 'opacity': (0, CELL, CELL // 2)}
    c = Image.new('RGBA', (2 * CELL, H_), (90, 70, 60, 255)); n = Image.new('RGB', (2 * CELL, H_), (128, 128, 150))
    for p in set(parts):
        x, y, s = cells[p]; i = tex(d, p, 'color')
        i = i.convert('RGBA').resize((s, s), Image.LANCZOS)
        if p != 'opacity': i.putalpha(255)
        c.paste(i, (x, y)); nm = tex(d, p, 'normal'); sp = tex(d, p, 'specular')
        if nm:
            r, g, _ = nm.convert('RGB').resize((s, s), Image.LANCZOS).split(); q = np.asarray(sp.convert('L').resize((s, s), Image.LANCZOS), np.float32) / 255 if sp else np.zeros((s, s))
            n.paste(Image.merge('RGB', (r, g, Image.fromarray((np.clip(.82 - .55 * q, .3, 1) * 255).astype(np.uint8)))), (x, y))
    if op: x, y, s = cells['opacity']; z = n.crop((x, y, x + s, y + s)).split(); n.paste(Image.merge('RGB', (z[0], z[1], Image.new('L', (s, s), 255))), (x, y))  # saç tellərində parıltı söndürülür
    c.save(f'{OUT}/{name}_c.webp', quality=84, method=6, exact=True); n.resize((CELL, H_ // 2), Image.LANCZOS).save(f'{OUT}/{name}_n.webp', quality=84, method=6)
    m = me.data; uv = m.uv_layers[0].data
    for poly in m.polygons:
        x, y, s = cells[parts[poly.material_index]]
        for l in poly.loop_indices:
            u, v = uv[l].uv; u, v = u % 1.0 if not 0 <= u <= 1 else u, v % 1.0 if not 0 <= v <= 1 else v; uv[l].uv = ((x + u * s) / (2 * CELL), 1 - (y + (1 - v) * s) / H_)
        poly.material_index = 0
    while len(m.materials) > 1: m.materials.pop()
    for a in list(m.color_attributes): m.color_attributes.remove(a)
    me.name = 'body'; lod = me.copy(); lod.data = me.data.copy(); lod.name = 'lod'; sc.collection.objects.link(lod); dm = lod.modifiers.new('d', 'DECIMATE'); dm.ratio = .28; bpy.context.view_layer.objects.active = lod
    while lod.modifiers[0].name != 'd': bpy.ops.object.modifier_move_up(modifier='d')
    bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.select_all(action='SELECT'); f = f'{WORK}/{name}_raw.glb'
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_animations=False, export_image_format='NONE', export_materials='NONE', export_yup=True, export_influence_nb=4)
    print(name, parts, len(me.data.polygons), len(lod.data.polygons))
# ad: (fayl, başlanğıc saniyə, uzunluq)
CLIPS = {'type1': ('sit_table_idle_neutral_01', 2, 12), 'type2': ('sit_table_idle_neutral_02', 2, 12), 'relax': ('sit_table_idle_relaxed_01', 2, 12), 'look': ('sit_table_idle_look_around', .5, 0), 'chair': ('sit_chair_idle_neutral_01', 2, 12), 'stand': ('idle_neutral_01', .5, 8), 'nervous': ('idle_nervous_01', 1, 10), 'talk': ('gestic_talk_neutral_01', .5, 9)}
FPS = 15
def read_glb(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[20 + n + 8:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; return np.frombuffer(bin_, np.float32, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    return j, acc
def anim():
    index = {'fps': FPS, 'clips': {}}; blob = bytearray()
    for g in 'mf':
        for key, (file, t0, T) in CLIPS.items():
            reset(); bpy.ops.wm.fbx_import(filepath=f'{SRC}/anim/{g}_{file}.fbx'); sc = bpy.context.scene; sc.render.fps = 30
            arm = next(o for o in sc.objects if o.type == 'ARMATURE'); [bpy.data.objects.remove(o) for o in list(sc.objects) if o is not arm]
            a, b = arm.animation_data.action.frame_range; T_ = min(T or 99, (b - a) / 30 - t0 - .8); s0 = int(a + t0 * 30); sc.frame_start, sc.frame_end = s0, s0 + int((T_ + .7) * 30); sc.frame_step = 1
            f = f'{WORK}/clip.glb'; bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_animations=True, export_frame_range=True, export_frame_step=2, export_force_sampling=True, export_animation_mode='ACTIVE_ACTIONS', export_optimize_animation_size=False, export_yup=True)
            j, acc = read_glb(f); an = j['animations'][0]; N = int(T_ * FPS); B = 9; rot, pos = {}, None
            if key == 'type1': print([(j['nodes'][c['target']['node']]['name'], c['target']['path']) for c in an['channels']][-3:], [n for n in j['nodes'] if n['name'] == 'Bip01'])
            for c in an['channels']:
                nm = j['nodes'][c['target']['node']]['name']
                if nm.endswith('Nub') or 'Footsteps' in nm: continue
                v = acc(an['samplers'][c['sampler']]['output'])
                if c['target']['path'] == 'rotation' and nm.startswith('Bip01'): rot[nm] = v
                if c['target']['path'] == 'translation' and nm == 'Bip01': pos = v
            names = []; start = len(blob)
            def loop(v, q):
                if len(v) < N + B: v = np.concatenate([v, np.repeat(v[-1:], N + B - len(v), 0)])
                o = v[:N].copy()
                for i in range(B):
                    k = (i + 1) / (B + 1); e = v[N + i]; e = -e if q and (e * o[i]).sum() < 0 else e; o[i] = e * (1 - k) + o[i] * k
                return o / np.linalg.norm(o, axis=1, keepdims=True) if q else o
            for nm, v in rot.items():
                q = loop(v, True); still = np.abs(q - q[0]).max() < .004; names.append([nm.replace(' ', '_'), 1 if still else N]); blob += (np.clip(q[:1] if still else q, -1, 1) * 32767).astype('<i2').tobytes()
            blob_pos = loop(pos, False); index['clips'][f'{g}_{key}'] = {'n': N, 'at': start, 'bones': names, 'pos': [round(float(x), 3) for x in blob_pos.ravel()]}
            print(g, key, N, len(names), sum(1 for n in names if n[1] > 1), blob_pos.mean(0), (len(blob) - start) // 1024, 'KB')
    json.dump(index, open(f'{OUT}/anim.json', 'w'), separators=(',', ':')); open(f'{OUT}/anim.bin', 'wb').write(blob); print('anim', len(blob) // 1024, 'KB')
if __name__ == '__main__':
    if sys.argv[1] == 'anim': anim()
    else: [avatar(n) for n in sys.argv[2:]]
