"""Qalan otaqların modelləri. models.py bunu özü yükləyir."""
import random
from models import *
from models import model, desk, squircle

WOOL, NAVY, SAND, BRICK, TEAL = '#8fa3a4', '#2f4a55', '#cbb99a', '#b8583a', '#3f7f8f'
def cushion(m, w, h, d, p, kind, c, puff=.03, rot=(0, 0, 0)):
    """Yumşaq yastıq: qabarıq üz, yuvarlaq kənar, tikiş haşiyəsi"""
    def f(sgn):
        def g(u, v):
            x, z = squircle(2 * u - 1, 2 * v - 1, .35); b = (1 - abs(x) ** 5) * (1 - abs(z) ** 5)
            e = max(0, 1 - max(abs(2 * u - 1), abs(2 * v - 1)) ** 7) ** .45  # kənarda alt və üst birləşir
            return (x * w / 2, sgn * e * (h / 2 - .02 + puff * b ** .6 * (1 if sgn > 0 else .5)), z * d / 2)
        return g
    n = 18; top, bot = f(1), f(-1)
    m.surf(lambda u, v: top(1 - u, v), n, n, p, kind, c, rot); m.surf(bot, n, n, p, kind, c, rot)
    ring = [(2 * i / n, 0) for i in range(n // 2 + 1)]
    E = [(i / n, 0) for i in range(n)] + [(1, i / n) for i in range(n)] + [(1 - i / n, 1) for i in range(n)] + [(0, 1 - i / n) for i in range(n)]
    def side(u, v):
        e = E[int(round(u * 4 * n)) % (4 * n)]; a, b = bot(*e), top(*e); k = 1 + .025 * math.sin(v * P); return (a[0] * k, a[1] + (b[1] - a[1]) * v, a[2] * k)
    m.surf(side, 4 * n, 4, p, kind, c, rot)
@model
def desk_office(m):
    desk(m, 1.6, .8, .755, leg='#c9cecd', modesty=False)
    m.box(.38, .54, .52, (-.5, .32, -.02), 'coat', '#dfe2e0', .006); m.cyl(.02, .03, (-.64, .035, .18), 'plastic', BLACK, 12, (0, 0, P / 2)); m.cyl(.02, .03, (-.36, .035, .18), 'plastic', BLACK, 12, (0, 0, P / 2)); m.cyl(.02, .03, (-.64, .035, -.2), 'plastic', BLACK, 12, (0, 0, P / 2)); m.cyl(.02, .03, (-.36, .035, -.2), 'plastic', BLACK, 12, (0, 0, P / 2))
    for y, h in ((.17, .23), (.36, .14), (.51, .14)): m.box(.366, h, .014, (-.5, y, .245), 'coat', '#eceeec', .004); m.box(.13, .012, .016, (-.5, y + h / 2 - .035, .258), 'metal', GREY, .003)
    m.box(.17, .4, .38, (.52, .225, -.14), 'coat', '#2c3134', .008); m.box(.155, .385, .008, (.52, .225, .052), 'plastic', '#1f2325', .003); m.cyl(.008, .004, (.52, .385, .057), 'led', '#8fd0e0', 12, (P / 2, 0, 0)); m.box(.13, .006, .003, (.52, .33, .057), 'plastic', '#0e1011', .001, seg=1)
    for i in range(7): m.box(.11, .005, .003, (.52, .1 + i * .014, .057), 'plastic', '#0e1011', 0)
    m.tube([(.5, .3, -.33), (.42, .5, -.36), (.2, .66, -.3)], .004, 'plastic', BLACK, 5); m.tube([(.55, .3, -.33), (.6, .1, -.4), (.5, .004, -.42)], .004, 'plastic', BLACK, 5)
@model
def divider(m):  # masa cərgəsinin arasındakı keçə panel, 4.9 m
    for i in (-1, 0, 1): m.box(1.62, .42, .034, (i * 1.64, .965, 0), 'fabric', '#ffffff', .012, seg=3)
    m.box(4.93, .02, .044, (0, .76, 0), 'metal', LIGHT, .004)
    for i in (-1.5, -.5, .5, 1.5): m.box(.03, .44, .044, (i * 1.64, .965, 0), 'metal', LIGHT, .005)
@model
def notes(m):  # yapışqan vərəqlər, önü +z
    for i, (x, y, c, r) in enumerate([(-.09, .02, '#f0d26a', .05), (.0, .035, '#f0a98f', -.04), (.09, .0, '#a9d3c0', .03), (-.04, -.07, '#a9cfe0', -.06)]):
        m.surf(lambda u, v: ((u - .5) * .074, (v - .5) * .074, .001 + .008 * (1 - v) ** 2), 2, 4, (x, y, 0), 'paper', c, (0, 0, r)); [m.box(.05 - k * .012, .003, .0006, (x - .004, y + .015 - k * .014, .0025 + .001 * k), 'plastic', '#6b6f70', 0, (0, 0, r)) for k in range(2)]
@model
def frame(m):
    m.box(.16, .21, .014, (0, .108, 0), 'walnut', '#ffffff', .003, (-.2, 0, 0)); m.box(.125, .175, .002, (0, .1095, .0078), 'paper', '#d7e2de', 0, (-.2, 0, 0)); m.ball(.022, (0, .125, .006), 'paper', '#c79a7c', 12, 1.15, sz=.12); m.surf(lambda u, v: ((u - .5) * .085 * (1 - .4 * v), .035 + v * .07, .0265 - .014 * v), 4, 3, (0, 0, 0), 'paper', '#3f6f7c'); m.box(.03, .12, .004, (0, .06, -.045), 'walnut', '#ffffff', .001, (.35, 0, 0))
@model
def pens(m):
    m.lathe([(0, 0), (.036, 0), (.038, .003), (.038, .1), (.035, .1), (.034, .006), (0, .006)], (0, 0, 0), 'coat', '#4b565b', 20)
    for i, c in enumerate(['#1f4e79', '#b3372a', '#25292b', '#d8a94f', '#2f7a4f']): a = i * 1.3; m.tube([(.012 * math.cos(a), .01, .012 * math.sin(a)), (.03 * math.cos(a), .15 + .01 * (i % 3), .03 * math.sin(a))], .0038, 'plastic', c, 7, smooth_pts=1)
@model
def tray(m):
    for k in range(2):
        y = k * .07; m.box(.25, .004, .33, (0, y + .004, 0), 'plastic', '#4b565b', .001); [m.box(.004, .05, .33, (s * .123, y + .027, 0), 'plastic', '#4b565b', .001) for s in (-1, 1)]; m.box(.25, .05, .004, (0, y + .027, -.163), 'plastic', '#4b565b', .001)
        for i in range(3 + k): m.box(.21, .004, .297, (.003 * i, y + .009 + i * .0045, .004 * (i % 2)), 'paper', '#f4f1e8', 0, (0, .02 * (i % 3 - 1), 0))
@model
def bottle(m): m.lathe([(0, 0), (.031, 0), (.034, .006), (.034, .15), (.022, .185), (.02, .19), (.0, .19)], (0, 0, 0), 'metal', '#ffffff', 22); m.cyl(.022, .03, (0, .203, 0), 'plastic', BLACK, 18, b=.004)
@model
def bag(m):  # stulun yanında çanta
    cushion(m, .36, .3, .13, (0, .165, 0), 'leather', '#6a4632', .0); m.box(.35, .13, .012, (0, .235, .066), 'leather', '#5a3a29', .005, (.05, 0, 0)); m.box(.03, .05, .006, (0, .18, .074), 'metal', '#c9a45c', .002)
    m.tube([(-.09, .3, 0), (-.08, .4, 0), (.08, .4, 0), (.09, .3, 0)], .008, 'leather', '#4a2f21', 8)
@model
def jacket(m):  # stulun arxasına asılmış pencək (chair_task ilə eyni yer)
    def s(u, v):
        a = u * 2 * P; w = .26 + .03 * math.sin(v * P) - .05 * (1 - v) ** 3; d = .055 + .02 * v; y = 1.17 - v * .62
        return (w * math.copysign(abs(math.cos(a)) ** .6, math.cos(a)) * (1 + .012 * math.sin(v * 9 + u * 30)), y - .05 * abs(math.cos(a)) ** 3 * (1 - v), .255 + .07 * (1 - v) + d * math.sin(a) + .006 * math.sin(u * 44 + v * 3) * v)
    m.surf(s, 40, 12, (0, 0, 0), 'fabric', '#ffffff')
    m.surf(lambda u, v: (.21 * (2 * u - 1), 1.17 - .05 * abs(2 * u - 1) ** 3 + .004, .255 + .07 + (v - .5) * .11), 10, 3, (0, 0, 0), 'fabric', '#ffffff')
    for q in (-1, 1): m.tube([(q * .23, 1.1, .32), (q * .285, .95, .33), (q * .29, .72, .31), (q * .27, .56, .3)], lambda t: .045 - .008 * t, 'fabric', '#ffffff', 10)
@model
def laptop(m):
    m.box(.33, .014, .23, (0, .009, 0), 'metal', '#b9bec0', .006, seg=3); m.box(.29, .002, .11, (0, .0165, -.035), 'plastic', '#2b2f31', .001); m.box(.1, .001, .06, (0, .0165, .07), 'metal', '#a4aaac', .0005, seg=1)
    for r in range(5):
        for i in range(13): m.box(.018, .003, .017, (-.132 + i * .022, .018, -.078 + r * .021), 'plastic', '#454b4e', 0)
    m.box(.33, .225, .008, (0, .122, -.15), 'metal', '#b9bec0', .004, (-.3, 0, 0)); m.box(.32, .215, .002, (0, .1235, -.1452), 'plastic', '#101213', .001, (-.3, 0, 0)); m.quad(.3, .19, (0, .1245, -.1438), 'screen', '#ffffff', (-.3, 0, 0))

def rack(m, panels):
    rnd = random.Random(len(panels) * 7); BL = '#2a3033'
    for s in (-1, 1): m.box(.028, 2.06, .9, (s * .436, 1.05, -.02), 'coat', '#525c61', .006); m.box(.05, 2.06, .05, (s * .415, 1.05, .465), 'coat', '#5d686d', .006)
    m.box(.9, .035, .94, (0, 2.082, 0), 'coat', '#525c61', .008); m.box(.9, .06, .94, (0, .03, 0), 'coat', '#22272a', .008); m.box(.84, 2.0, .012, (0, 1.05, -.45), 'coat', BL, .002)
    for s in (-1, 1):
        for i in range(24): m.box(.008, .012, .003, (s * .413, .13 + i * .08, .491), 'plastic', '#0f1112', 0)
    U = .0445; y = .085; W_ = .776
    while y < 2.03:
        hit = next((c for c in panels if c - .175 < y + U / 2 < c + .175), None)
        if hit is not None:  # cihazın özü: ad və işıqlar burada
            h = .33; m.box(W_, h, .03, (0, hit, .474), 'coat', '#87929a', .005); m.box(.36, .13, .004, (.17, hit - .1, .4895), 'plastic', '#14181a', .002)
            for k in range(6): m.box(.05, .1, .006, (-.36 + k * .056, hit - .1, .4905), 'plastic', '#2e3639', .003); m.box(.034, .008, .003, (-.36 + k * .056, hit - .065, .4945), 'metal', GREY, .001, seg=1)
            for s in (-1, 1): m.tube([(s * .375, hit - .1, .488), (s * .375, hit - .08, .515), (s * .375, hit + .08, .515), (s * .375, hit + .1, .488)], .006, 'metal', '#aeb5b8', 7, smooth_pts=2)
            y = hit + .176; continue
        room = min([c - .175 for c in panels if c - .175 > y] + [2.04]) - y; k = rnd.choice(['1u', '2u', 'patch', 'blank', '2u', '1u']); n = 2 if k == '2u' else 1
        if room < U * .9: y += max(room, .005); continue
        if n * U > room: n = 1; k = '1u'
        h = n * U - .003; c = (0, y + n * U / 2)
        if k == 'blank':
            m.box(W_, h, .01, (0, c[1], .46), 'coat', '#59636a', .001, seg=1); [m.box(.03, .004, .003, (-.33 + i * .044, c[1] + (j - .5) * .014, .466), 'plastic', '#0f1112', 0) for i in range(16) for j in range(2)]
        elif k == 'patch':
            m.box(W_, h, .02, (0, c[1], .47), 'coat', '#1d2123', .002)
            for i in range(20):
                x = -.34 + i * .0358; m.box(.014, .012, .003, (x, c[1], .481), 'plastic', '#050606', 0)
                if rnd.random() < .6: col = rnd.choice(['#3f8fb0', '#3f8fb0', '#d8a94f', '#c25a34', '#dfe3e2']); e = 1 if i > 9 else -1; m.tube([(x, c[1], .482), (x, c[1] - .012, .52), (x + e * .1, c[1] - .035 - rnd.random() * .03, .535), (e * .4, c[1] - .02, .5)], .003, 'plastic', col, 5, smooth_pts=3)
        else:
            m.box(W_, h, .03, (0, c[1], .474), 'coat', rnd.choice(['#8b959a', '#a0a9ac', '#6f7a80']), .003)
            if n == 2: [m.box(.046, .07, .004, (-.33 + i * .052, c[1], .491), 'plastic', '#23292c', .002) or m.box(.034, .006, .002, (-.33 + i * .052, c[1] + .024, .494), 'metal', GREY, 0) for i in range(12)]
            else: [m.box(.02, .006, .003, (-.28 + i * .028, c[1] + (j - .5) * .014, .49), 'plastic', '#0f1112', 0) for i in range(17) for j in range(2)]
            m.cyl(.004, .003, (.355, c[1], .49), 'led', '#7fd6a8', 8, (P / 2, 0, 0))
        y += n * U
@model
def rack2(m): rack(m, [1.59, .79])
@model
def rack1(m): rack(m, [1.34])
@model
def cabletray(m):  # tavan altında tor nov, 6.8 m
    for s in (-1, 1): m.box(6.8, .05, .006, (0, 0, s * .17), 'metal', '#b9c0c2', .002)
    for i in range(35): m.box(.012, .005, .34, (-3.35 + i * .197, -.022, 0), 'metal', '#b9c0c2', .001, seg=1)
    for i, c in enumerate(['#3f8fb0', '#d8a94f', '#3f8fb0', '#c25a34', '#dfe3e2', '#3f8fb0']): m.tube([(-3.4 + k * .85, -.005 + .006 * math.sin(k * 2 + i), -.11 + i * .043 + .008 * math.sin(k * 1.7 + i * 2)) for k in range(9)], .013, 'plastic', c, 7, smooth_pts=3)
    for x in (-2.7, -1.4, -.1, 1.2, 2.7):
        m.cyl(.004, .42, (x, .2, .17), 'metal', CHROME, 6); m.cyl(.004, .42, (x, .2, -.17), 'metal', CHROME, 6)
        for i, c in enumerate(['#3f8fb0', '#d8a94f', '#c25a34']): m.tube([(x + i * .03, 0, 0), (x + i * .03, -.12, .02), (x + .01 + i * .025, -.36, .02)], .009, 'plastic', c, 6)
@model
def crac(m):  # dəqiq kondisioner, 1.1 x 2 x .5, önü +z
    m.box(1.1, 1.96, .48, (0, 1.01, 0), 'coat', '#dfe3e2', .012); m.box(1.06, .04, .44, (0, .02, 0), 'coat', DARK, .004)
    for s in (-1, 1):
        m.box(.525, 1.86, .012, (s * .267, 1.02, .242), 'coat', '#e9ecea', .005); m.box(.44, .62, .006, (s * .267, 1.42, .248), 'plastic', '#5b666b', .002)
        for i in range(17): m.box(.44, .02, .012, (s * .267, 1.13 + i * .036, .252), 'coat', '#cdd3d2', .003, (.5, 0, 0), 1)
        m.box(.012, .14, .02, (s * .04, .95, .255), 'metal', GREY, .004)
    m.box(.2, .12, .008, (.267, .82, .25), 'plastic', BLACK, .003); m.box(.12, .055, .002, (.25, .835, .2545), 'glow', '#7fc7d8', 0); m.cyl(.006, .003, (.335, .835, .2545), 'led', '#7fd6a8', 10, (P / 2, 0, 0))
@model
def extinguisher(m):
    m.lathe([(0, .02), (.06, .02), (.068, .03), (.07, .06), (.07, .38), (.055, .44), (.022, .465), (.02, .49), (0, .49)], (0, 0, 0), 'ceramic', '#b32a20', 24); m.box(.03, .05, .1, (0, .51, .015), 'metal', DARK, .006); m.box(.02, .012, .14, (0, .55, .03), 'plastic', BLACK, .004, (-.2, 0, 0)); m.tube([(.02, .5, .02), (.09, .46, .03), (.095, .25, .02), (.08, .12, .02)], .009, 'plastic', BLACK, 8); m.box(.09, .13, .002, (0, .25, .0705), 'paper', '#f4f1e8', 0); m.box(.12, .02, .03, (0, .4, -.07), 'metal', GREY, .003)
@model
def desk_boss(m):
    m.box(2.2, .045, 1.0, (0, .7575, 0), 'walnut', '#ffffff', .008, grain=0, seg=3)
    for s in (-1, 1): m.box(.05, .735, .88, (s * 1.0, .3675, 0), 'walnut', '#ffffff', .004, grain=1); m.box(.42, .6, .72, (s * .75, .4, .04), 'walnut', '#d9d2cc', .004, grain=0); [m.box(.4, .18, .016, (s * .75, .2 + i * .195, .408), 'walnut', '#ffffff', .003, grain=0) or m.box(.14, .012, .018, (s * .75, .26 + i * .195, .42), 'metal', '#b89b62', .003) for i in range(3)]
    m.box(1.96, .58, .025, (0, .43, -.36), 'walnut', '#ffffff', .003, grain=0); m.box(.62, .006, .38, (0, .783, .16), 'leather', '#3a2a22', .002)
@model
def bookshelf(m):  # 2.4 x 2.1 x .42, önü +z
    rnd = random.Random(3); m.box(2.4, 2.1, .02, (0, 1.05, -.2), 'walnut', '#b8b0a8', .001, grain=1)
    for x in (-1.185, 0, 1.185): m.box(.03, 2.1, .42, (x, 1.05, 0), 'walnut', '#ffffff', .003, grain=1)
    for k in range(6): m.box(2.4, .03, .42, (0, .03 + k * .407, 0), 'walnut', '#ffffff', .003, grain=0)
    cols = ['#7d3f32', '#2f4a55', '#b98d45', '#56735f', '#d9d2c2', '#54466a', '#8b8f92', '#2b2f33', '#a65a3a']
    for k in range(5):
        for h in (0, 1):
            x = -1.16 + h * 1.185; end = x + .5 + ((k * 3 + h * 5) % 4) * .16; y = .046 + k * .407
            while x < end:
                w, hh, dd = rnd.uniform(.02, .048), rnd.uniform(.21, .32), rnd.uniform(.15, .21); c = rnd.choice(cols); lean = .16 if x + w * 2.4 > end else 0
                m.box(w, hh, dd, (x + w / 2 + lean * hh / 2, y + hh / 2, .01 + (dd - .2) / 2), 'paper', c, .003, (0, 0, -lean), 1); m.box(w * .7, .012, .001, (x + w / 2 + lean * hh * .8, y + hh * .8, .011 + dd - .1), 'metal', '#c9a45c', 0, (0, 0, -lean)) if rnd.random() < .6 else 0; x += w + .001
            left = -1.16 + (h + 1) * 1.185 - .03 - end
            if left > .22:
                q = (k + h) % 4; cx = end + left / 2 + .04
                if q == 0: m.lathe([(0, 0), (.04, 0), (.065, .05), (.05, .13), (.022, .17), (.03, .2), (.025, .2), (.018, .17), (0, .17)], (cx, y, 0), 'ceramic', rnd.choice(['#c56b4a', '#5c8f94', '#e4ddd0']), 24)
                elif q == 1: [m.box(.2, .03, .15, (cx, y + .016 + i * .031, 0), 'paper', cols[(i * 4 + k) % 9], .003, (0, .1 * i, 0), 1) for i in range(4)]
                elif q == 2: m.box(.17, .22, .015, (cx, y + .11, -.02), 'metal', '#b89b62', .003, (-.15, 0, 0)); m.box(.14, .19, .002, (cx, y + .112, -.011), 'paper', '#dfe6e2', 0, (-.15, 0, 0))
                else: m.ball(.075, (cx, y + .11, 0), 'ceramic', '#4f8389', 24); m.cyl(.045, .02, (cx, y + .01, 0), 'walnut', '#ffffff', 20); m.tube([(cx + .09 * math.cos(a), y + .11 + .09 * math.sin(a), 0) for a in (i / 10 * P - P / 2 for i in range(11))], .004, 'metal', '#b89b62', 6, smooth_pts=1)
@model
def slats(m):  # taxta reyka divarı, eni 6.8, hündürlüyü 2.9, önü +z
    m.box(6.84, 2.88, .012, (0, 1.45, .006), 'fabric', '#2b2622', 0)
    for i in range(68): m.box(.055, 2.88, .03, (-3.35 + i * .1, 1.45, .027), 'oak', '#d8b48e', .002, seg=1, grain=1)
@model
def armchair(m):
    cushion(m, .6, .17, .6, (0, .36, .02), 'leather', '#ffffff', .035); m.box(.66, .12, .62, (0, .25, 0), 'leather', '#ffffff', .03, seg=3)
    cushion(m, .6, .15, .5, (0, .64, -.27), 'leather', '#ffffff', .03, (P / 2 - .2, 0, 0))
    for s in (-1, 1): m.box(.1, .36, .68, (s * .36, .4, -.01), 'leather', '#ffffff', .045, seg=4)
    m.box(.8, .5, .12, (0, .56, -.36), 'leather', '#ffffff', .05, (-.17, 0, 0), 4)
    for sx in (-1, 1):
        for sz in (-1, 1): m.tube([(sx * .3, .2, sz * .25), (sx * .34, 0, sz * .29)], lambda t: .017 - .006 * t, 'walnut', '#ffffff', 10, smooth_pts=1)
@model
def sofa(m):
    m.box(1.8, .16, .76, (0, .25, 0), 'fabric', '#ffffff', .03, seg=3)
    for i in (-1, 1): cushion(m, .75, .17, .62, (i * .38, .4, .06), 'fabric', '#ffffff', .035); cushion(m, .74, .16, .46, (i * .38, .66, -.24), 'fabric', '#ffffff', .035, (P / 2 - .22, 0, 0))
    for s in (-1, 1): m.box(.14, .44, .84, (s * .83, .39, 0), 'fabric', '#ffffff', .055, seg=4)
    m.box(1.8, .56, .16, (0, .52, -.36), 'fabric', '#ffffff', .06, (-.1, 0, 0), 4)
    for sx in (-1, 1):
        for sz in (-1, 1): m.cyl(.02, .18, (sx * .78, .09, sz * .32), 'metal', DARK, 12)
    cushion(m, .4, .13, .4, (-.55, .66, .0), 'fabric', '#c98f5c', .05, (1.15, .5, 0))
@model
def table_low(m):
    m.box(.9, .03, .5, (0, .385, 0), 'oak', '#ffffff', .008, seg=3, grain=0); m.box(.7, .012, .36, (0, .14, 0), 'coat', DARK, .004)
    for sx in (-1, 1):
        for sz in (-1, 1): m.box(.025, .37, .025, (sx * .39, .185, sz * .2), 'coat', DARK, .004)
@model
def magazines(m):
    for i, c in enumerate(['#2f6474', '#d8a94f', '#c56b4a']): m.box(.21, .006, .28, (.01 * i, .004 + i * .007, 0), 'paper', c, .001, (0, .25 * (i - 1), 0), 1)
    m.box(.12, .001, .03, (.02, .0215, -.07), 'paper', '#ffffff', 0, (0, .25, 0))
@model
def reception(m):  # önü -z (gələnə), 3 m
    m.box(2.8, 1.0, .06, (0, .56, -.27), 'coat', '#2f4a55', .006); m.box(3.0, .045, .42, (0, 1.115, -.17), 'oak', '#ffffff', .008, grain=0, seg=3); m.box(2.7, .06, .5, (0, .03, 0), 'coat', '#22272a', .004)
    for s in (-1, 1): m.box(.06, 1.05, .6, (s * 1.4, .565, 0), 'coat', '#2f4a55', .006)
    m.box(2.8, .03, .5, (0, .75, .06), 'oak', '#ffffff', .004, grain=0)
    for i in range(27): m.box(.05, .84, .025, (-1.3 + i * .1, .58, -.312), 'oak', '#ffffff', .004, seg=1, grain=1)
    m.box(2.8, .012, .012, (0, 1.083, -.32), 'lamp', '#ffdca6', 0)
@model
def printer(m):  # ofis MFU
    m.box(.62, .62, .6, (0, .34, 0), 'coat', '#dfe2e0', .012); m.box(.64, .26, .6, (0, .79, 0), 'coat', '#e9ecea', .016); m.box(.64, .07, .56, (0, 1.0, -.01), 'plastic', '#3d4549', .014, seg=3); m.box(.5, .12, .3, (-.04, .79, .17), 'plastic', '#1c2022', .004); m.box(.46, .012, .3, (-.04, .735, .2), 'plastic', '#3d4549', .004); m.box(.21, .006, .29, (-.06, .745, .2), 'paper', '#f7f5ee', 0)
    for i in range(3): m.box(.58, .17, .012, (0, .14 + i * .185, .304), 'coat', '#e9ecea', .005); m.box(.2, .02, .012, (0, .19 + i * .185, .312), 'plastic', '#50595e', .003)
    m.box(.24, .012, .15, (.17, 1.0, .33), 'plastic', '#22272a', .005, (.5, 0, 0)); m.box(.2, .002, .11, (.17, 1.0075, .333), 'glow', '#9fd0d4', 0, (.5, 0, 0))
    for sx in (-1, 1):
        for sz in (-1, 1): m.cyl(.025, .03, (sx * .27, .02, sz * .25), 'plastic', BLACK, 12, (0, 0, P / 2))
@model
def cooler(m):
    m.box(.32, .98, .32, (0, .49, 0), 'plastic', '#eceeed', .025, seg=4); m.box(.24, .26, .02, (0, .78, .153), 'plastic', '#4b565b', .008); m.box(.22, .02, .1, (0, .655, .19), 'plastic', '#4b565b', .005)
    for s, c in ((-1, '#3f7fb0'), (1, '#b3372a')): m.cyl(.012, .05, (s * .05, .84, .185), 'plastic', '#dfe3e2', 12); m.box(.03, .012, .04, (s * .05, .875, .19), 'plastic', c, .004)
    m.lathe([(0, 0), (.05, 0), (.052, .05), (.125, .09), (.132, .12), (.132, .2), (.127, .21), (.132, .22), (.132, .3), (.127, .31), (.132, .32), (.128, .38), (.1, .4), (0, .4)], (0, .97, 0), 'ceramic', '#a9cfdf', 28)
    for i in range(6): m.cyl(.034, .07, (.2, .7 + i * .012, 0), 'paper', '#f7f5ee', 14, r2=.036)
@model
def credenza(m):  # 3.4 x .83 x .36, önü -z
    m.box(3.4, .72, .36, (0, .43, 0), 'coat', '#e3e5e3', .005); m.box(3.46, .03, .4, (0, .806, 0), 'oak', '#ffffff', .004, grain=0); m.box(3.3, .07, .32, (0, .035, 0), 'coat', DARK, .003)
    for i in range(4): m.box(.835, .69, .018, (-1.27 + i * .846, .43, -.187), 'coat', ['#a7bcb8', '#eceeec', '#a7bcb8', '#d9c09a'][i], .005); m.box(.012, .13, .018, (-1.27 + i * .846 + (.35 if i % 2 == 0 else -.35), .55, -.2), 'metal', GREY, .004)
@model
def bench(m):
    m.box(1.7, .05, .4, (0, .445, 0), 'oak', '#ffffff', .01, grain=0, seg=3)
    for s in (-1, 1): m.tube([(s * .65, .42, -.15), (s * .65, .02, -.15), (s * .65, .02, .15), (s * .65, .42, .15)], .014, 'coat', DARK, 8, smooth_pts=1)
@model
def entry(m):  # giriş qapısı 2.3 x 2.36, önü +z
    for x in (-1.12, 0, 1.12): m.box(.07, 2.32, .08, (x, 1.16, 0), 'metal', '#5b666b', .006)
    m.box(2.31, .08, .08, (0, 2.34, 0), 'metal', '#5b666b', .006); m.box(2.2, .05, .06, (0, .03, 0), 'metal', '#5b666b', .004)
    for s in (-1, 1): m.box(1.05, 2.24, .01, (s * .56, 1.18, 0), 'glow', '#a9c6cd', 0); m.tube([(s * .1, .8, .04), (s * .1, .82, .09), (s * .1, 1.38, .09), (s * .1, 1.4, .04)], .013, 'metal', CHROME, 10, smooth_pts=2)
    m.box(2.2, .035, .012, (0, 1.15, .007), 'paper', '#dfe8ea', 0)
@model
def reader(m): m.box(.085, .14, .022, (0, 0, .011), 'plastic', '#1d2123', .01, seg=3); m.box(.04, .006, .003, (0, .045, .023), 'led', '#7fd6a8', .001); m.box(.045, .03, .002, (0, -.01, .0225), 'plastic', '#50595e', .003)
@model
def door_leaf(m):  # server otağının qapısı 1.42 x 2.16, mərkəzdən
    m.box(1.42, 2.16, .05, (0, 0, 0), 'coat', '#7d8c92', .006)
    for s in (-1, 1):
        m.box(.34, .7, .004, (.38, .42, s * .026), 'glow', '#5c7f88', .001); m.box(.4, .76, .006, (.38, .42, s * .024), 'metal', '#4b565b', .003); m.box(1.36, .24, .003, (0, -.92, s * .026), 'metal', '#a4acae', .001); m.tube([(-.58, -.18, s * .03), (-.58, -.16, s * .075), (-.58, .22, s * .075), (-.58, .24, s * .03)], .012, 'metal', CHROME, 10, smooth_pts=2)
@model
def door_wood(m): m.box(1.38, 2.14, .042, (0, 1.07, 0), 'walnut', '#ffffff', .004, grain=1); [m.box(.12, .02, .018, (.56, 1.05, s * .05), 'metal', CHROME, .006, seg=3) or m.cyl(.024, .012, (.6, 1.05, s * .026), 'metal', CHROME, 18, (P / 2, 0, 0)) for s in (-1, 1)]
@model
def picture(m):  # vahid ölçü 1 x 1 yox: 1.2 x .8, önü +z
    for s in (-1, 1): m.box(1.26, .03, .03, (0, s * .415, .015), 'oak', '#ffffff', .003, grain=0); m.box(.03, .86, .03, (s * .615, 0, .015), 'oak', '#ffffff', .003, grain=1)
    m.box(1.2, .8, .008, (0, 0, .006), 'paper', '#f4f1e8', 0); m.quad(1.2, .8, (0, 0, .011), 'art')
@model
def exit(m): m.box(.4, .17, .05, (0, -.1, 0), 'plastic', '#eceeec', .008); [m.box(.36, .13, .002, (0, -.1, s * .026), 'glow', '#4fae7c', 0) or m.box(.12, .02, .001, (.06, -.1, s * .0275), 'paper', '#ffffff', 0) or m.box(.03, .07, .001, (-.08, -.1, s * .0275), 'paper', '#ffffff', 0, (0, 0, .3)) for s in (-1, 1)]; m.cyl(.008, .03, (0, -.01, 0), 'metal', GREY, 8)
@model
def coats(m):  # paltar asılqanı
    m.cyl(.2, .02, (0, .01, 0), 'coat', DARK, 28); m.cyl(.016, 1.7, (0, .86, 0), 'coat', DARK, 12)
    for i in range(6): a = i / 6 * 2 * P; m.tube([(0, 1.6, 0), (.1 * math.cos(a), 1.6, .1 * math.sin(a)), (.15 * math.cos(a), 1.67, .15 * math.sin(a))], .008, 'coat', DARK, 7)
    for i, c in enumerate(['#4a5a63', '#8a6a4c']):
        a = i * 2.6 + .4; cx, cz = .13 * math.cos(a), .13 * math.sin(a)
        m.surf(lambda u, v: (cx + (.05 + .1 * v ** .6 + .012 * math.sin(u * 38) * v) * math.cos(u * 2 * P), 1.6 - v * .95, cz + (.04 + .07 * v ** .6 + .012 * math.cos(u * 38) * v) * math.sin(u * 2 * P)), 32, 10, (0, 0, 0), 'fabric', c)
BIG |= {'desk_office', 'divider', 'rack2', 'rack1', 'desk_boss', 'bookshelf', 'armchair', 'sofa', 'reception', 'printer', 'crac', 'jacket', 'credenza'}
