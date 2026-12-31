"""Materialları iki zolağa yığır (GPU-da bir sampler2DArray): surf_c = rəng, surf_n = normal.xy + kələ-kötürlük.
Sıra src/office/pbr.ts-dəki LAYERS ilə eyni olmalıdır."""
import os
from PIL import Image
T = os.path.join(os.environ.get('ART_WORK', '/tmp/novbe-art'), 'tex'); OUT = os.path.join(os.path.dirname(__file__), '../../public/tex')
LAYERS = ['paint', 'carpet', 'ceiling', 'stone', 'raised', 'oak', 'walnut', 'parquet', 'fabric', 'plastic', 'metal', 'leather']
N = 1024
c, m = Image.new('RGB', (N, N * len(LAYERS))), Image.new('RGB', (N, N * len(LAYERS)))
for i, k in enumerate(LAYERS):
    g = lambda s, mode: Image.open(f'{T}/{k}_{s}.webp').convert(mode).resize((N, N), Image.LANCZOS)
    c.paste(g('c', 'RGB'), (0, i * N)); r, gg, _ = g('n', 'RGB').split(); m.paste(Image.merge('RGB', (r, gg, g('r', 'L'))), (0, i * N))
c.save(f'{OUT}/surf_c.webp', quality=82, method=6); m.save(f'{OUT}/surf_n.webp', quality=84, method=6)
Image.open(f'{T}/macro.webp').save(f'{OUT}/macro.webp', quality=88)
