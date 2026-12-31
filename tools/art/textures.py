"""Təkrarlanan PBR teksturalar: rəng (boz çalar və ya rəngli), normal, roughness.
Səs-küy dövri (FFT) qurulur, ona görə kənarlar birləşir. İşə salma: python3 tools/art/textures.py"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.environ.get('ART_WORK', '/tmp/novbe-art'), 'tex'); os.makedirs(OUT, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)

def noise(n, beta=1.0, lo=1, hi=1e9, ax=1.0, ay=1.0):
    """Dövri səs-küy, spektr 1/f^beta; ax, ay: istiqamət üzrə dartılma"""
    fy, fx = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n, indexing='ij')
    f = np.hypot(fx * ax, fy * ay); f[0, 0] = 1
    a = np.where((f >= lo) & (f <= hi), f ** -beta, 0); a[0, 0] = 0
    z = np.fft.ifft2(a * np.exp(2j * np.pi * rng.random((n, n)))).real
    return z / (z.std() + 1e-9)
def blur(z, r):
    n = z.shape[0]; f = np.fft.fftfreq(n)
    fy, fx = np.meshgrid(f, f, indexing='ij')
    return np.fft.ifft2(np.fft.fft2(z) * np.exp(-2 * (np.pi * r) ** 2 * (fx ** 2 + fy ** 2))).real
def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    v = np.stack([-dx, dy, np.ones_like(h)], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True)
    return v * 0.5 + 0.5
def save(name, col, h, k, rough, small=None):
    if col.ndim == 2: col = np.repeat(col[..., None], 3, -1)
    def w(a, suf, q, s=None):
        im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
        if s: im = im.resize((s, s), Image.LANCZOS)
        im.save(f'{OUT}/{name}_{suf}.webp', quality=q, method=6)
    w(col, 'c', 86, small); w(normal(h, k), 'n', 88, small); w(np.repeat(rough[..., None], 3, -1), 'r', 80, (small or h.shape[0]) // 2)
def grid(n, cells, width):
    c = np.arange(n); s = n / cells; d = np.minimum(c % s, s - c % s)
    a = np.clip(1 - d / width, 0, 1); return np.maximum(a[None, :], a[:, None])
def cells(n, k, lo, hi):
    v = rng.uniform(lo, hi, (k, k)); return np.kron(v, np.ones((n // k, n // k)))

def carpet(n=1024):  # 1 m = 2x2 xalça plitəsi
    tuft = blur(noise(n, 0, 90, 400), 1.0); tuft /= tuft.std()
    rib = np.zeros((n, n)); y, x = np.mgrid[0:n, 0:n]
    a, b = np.sin(x * 2 * np.pi * 96 / n), np.sin(y * 2 * np.pi * 96 / n)
    half = n // 2; mask = ((x // half + y // half) % 2).astype(float)
    rib = a * mask + b * (1 - mask)
    seam = grid(n, 2, 3.0)
    h = tuft * 0.55 + rib * 0.6 - seam * 2.2
    fleck = noise(n, 0, 60, 300)
    col = 0.80 + 0.055 * tuft + 0.05 * rib + 0.03 * noise(n, 1.4, 2, 40) + cells(n, 2, -0.02, 0.02) - seam * 0.16
    rgb = np.stack([col, col, col], -1); hot = (fleck > 2.0)[..., None]
    rgb = np.where(hot, rgb * np.array([1.18, 1.1, 0.98]), rgb); rgb = np.where((fleck < -2.1)[..., None], rgb * 0.72, rgb)
    save('carpet', rgb, h, 0.55, 0.94 + 0.03 * tuft)
def paint(n=512):  # 1 m
    h = blur(noise(n, 0.4, 30, 200), 1.2); h /= h.std()
    save('paint', 0.97 + 0.012 * noise(n, 1.5, 1, 30), h, 0.10, 0.72 + 0.05 * noise(n, 1.2, 1, 60))
def ceiling(n=1024):  # 1.2 m = 2x2 plitə
    s = grid(n, 2, 11); lip = grid(n, 2, 17)
    pits = noise(n, 0.3, 50, 260); worm = noise(n, 0.6, 20, 120, 1, 3)
    p = np.clip((pits - 1.35) * 1.4, 0, 1) + np.clip((np.abs(worm) < 0.035) * (noise(n, 1, 2, 30) > 0.4) * 0.9, 0, 1)
    p = blur(np.clip(p, 0, 1), 0.8) * (lip <= 0)
    h = -p * 2.2 + (s > 0) * 2.4 - ((lip > 0) & (s <= 0)) * 2.6
    col = 0.95 - p * 0.33 + 0.012 * noise(n, 1.5, 1, 20) * (s <= 0) - ((lip > 0) & (s <= 0)) * 0.3 + (s > 0) * 0.02
    save('ceiling', col, blur(h, 0.7), 0.8, np.where(s > 0, 0.45, 0.95))
def stone(n=1024):  # 1.6 m = 2x2 keramoqranit
    g = grid(n, 2, 4.0); y, x = np.mgrid[0:n, 0:n]
    vein = np.zeros((n, n))
    for i in range(4):  # plitənin öz naxışı
        m = noise(n, 1.7, 1, 90, 1, 1.6); vein += np.exp(-np.abs(m) * 9) * (cells(n, 2, 0, 1) > 0.4)
    speck = noise(n, 0.2, 60, 400)
    col = 0.86 + cells(n, 2, -0.03, 0.03) + 0.022 * noise(n, 1.4, 2, 60) - 0.045 * vein + 0.02 * speck
    rgb = np.stack([col, col * 0.985, col * 0.96], -1) * (1 - g[..., None] * 0.42)
    save('stone', rgb, -g * 2.5 + 0.05 * noise(n, 1.2, 4, 80), 0.5, np.clip(0.33 + 0.05 * noise(n, 1.3, 1, 60) + g * 0.5, 0, 1))
def grain(n, seed_scale=1.0):
    """Taxta naxışı: lif x boyunca"""
    ring = noise(n, 1.7, 1, 40, 5.5, 1); warp = noise(n, 1.8, 1, 24, 3, 1)
    line = np.sin((ring * 1.3 + warp * 0.5) * 6.0)
    fibre = noise(n, 0.5, 20, 500, 26, 1); pore = np.clip(noise(n, 0.25, 40, 500, 18, 1) - 1.5, 0, 1.5)
    return line, fibre, pore
def wood(name, a, b, n=1024):  # 1 m, bütöv lövhə
    line, fibre, pore = grain(n)
    t = np.clip(0.5 + 0.17 * line + 0.13 * fibre + 0.12 * noise(n, 1.8, 1, 8, 3, 1), 0, 1)[..., None]
    rgb = (np.array(a) * (1 - t) + np.array(b) * t) * (1 - 0.32 * pore[..., None])
    save(name, rgb, fibre * 0.25 - pore * 1.5, 0.35, np.clip(0.46 + 0.05 * fibre + 0.14 * pore, 0, 1))
def parquet(n=1024):  # 1.6 m, 8 cərgə taxta
    line, fibre, pore = grain(n); rows = 8; h = n // rows
    col = np.zeros((n, n, 3)); gap = np.zeros((n, n)); a, b = np.array([.60, .42, .27]), np.array([.80, .62, .43])
    yy, xx = np.mgrid[0:n, 0:n]
    for r in range(rows):
        off = int(rng.integers(0, n)); cut = [off, (off + n // 2) % n]
        for k in range(2):
            m = (yy // h == r) & (((xx - cut[k]) % n) < n // 2)
            sx, sy = rng.integers(0, n, 2); tone = rng.uniform(-0.16, 0.16)
            L, F, Pz = (np.roll(np.roll(z, sx, 1), sy, 0) for z in (line, fibre, pore))
            t = np.clip(0.5 + tone + 0.15 * L + 0.12 * F, 0, 1)[..., None]
            col = np.where(m[..., None], (a * (1 - t) + b * t) * (1 - 0.3 * Pz[..., None]), col)
        d = np.minimum(np.abs((xx - cut[0]) % n), np.abs((xx - cut[1]) % n)); gap = np.maximum(gap, (yy // h == r) * np.clip(1 - d / 2.0, 0, 1))
    e = np.minimum(yy % h, h - yy % h); gap = np.maximum(gap, np.clip(1 - e / 2.2, 0, 1))
    save('parquet', col * (1 - 0.6 * gap[..., None]), -gap * 2 + fibre * 0.12, 0.5, np.clip(0.42 + 0.05 * fibre + gap * 0.3, 0, 1))
def raised(n=1024):  # 1.2 m = 2x2 panel, ikisi deşikli
    g = grid(n, 2, 4); im = Image.new('L', (n * 2, n * 2), 0); d = ImageDraw.Draw(im); q = n  # 2x ölçüdə
    for (ox, oy) in ((0, 0), (1, 1)):
        for i in range(22):
            for j in range(22):
                cx, cy = ox * q + 62 + i * 42.7, oy * q + 62 + j * 42.7; d.ellipse((cx - 11, cy - 11, cx + 11, cy + 11), fill=255)
    hole = np.asarray(im.resize((n, n), Image.LANCZOS)) / 255
    col = 0.80 + 0.02 * noise(n, 1.4, 1, 40) + 0.03 * np.clip(noise(n, 0.2, 60, 400), -2, 2) + cells(n, 2, -.015, .015)
    col = col * (1 - hole * 0.86) * (1 - g * 0.6)
    save('raised', np.stack([col * .985, col, col], -1), -hole * 3 - g * 2.5, 0.5, np.clip(0.42 + 0.06 * noise(n, 1.3, 1, 50) + hole * .4, 0, 1))
def fabric(n=512):  # 0.25 m
    y, x = np.mgrid[0:n, 0:n]; k = 2 * np.pi * 32 / n
    chk = (np.sin(x * k) * np.sin(y * k)); wv = np.where(chk > 0, np.abs(np.sin(x * k)), np.abs(np.sin(y * k)))
    fz = noise(n, 0.2, 60, 250)
    save('fabric', 0.80 + 0.12 * wv + 0.05 * fz + 0.008 * noise(n, 1.4, 1, 20), wv * 1.6 + 0.25 * fz, 0.7, 0.9 + 0.03 * fz)
def plastic(n=512):  # 0.25 m
    h = blur(noise(n, 0, 60, 220), 1.0); h /= h.std()
    save('plastic', 0.97 + 0.008 * h, h, 0.12, 0.5 + 0.05 * noise(n, 1.2, 1, 40))
def metal(n=512):  # 0.5 m, fırça x boyunca
    s = noise(n, 0.3, 4, 250, 40, 1)
    save('metal', 0.93 + 0.03 * s, s, 0.05, np.clip(0.36 + 0.06 * s + 0.04 * noise(n, 1.3, 1, 30), 0, 1))
def leather(n=512):  # 0.25 m
    z = np.abs(noise(n, 0.7, 18, 70)); z = np.minimum(z, 0.7); f = noise(n, .4, 60, 250)
    save('leather', 0.86 + 0.14 * z + 0.02 * f, blur(z, 1) * 3 + 0.1 * f, 0.7, np.clip(0.55 - 0.14 * z, 0, 1))
def macro(n=256):
    z = 0.5 + 0.17 * noise(n, 1.6, 1, 14)
    Image.fromarray((np.clip(z, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/macro.webp', quality=85)

if __name__ == '__main__':
    carpet(); paint(); ceiling(); stone(); wood('oak', (.62, .45, .30), (.83, .67, .49)); wood('walnut', (.27, .165, .105), (.47, .31, .205))
    parquet(); raised(); fabric(); plastic(); metal(); leather(); macro()
