"""Mebel və avadanlıq: bevel, real ölçü, ayrı material zonaları, UV0 (metrlə) və UV1 (AO atlası).
Nəticə: public/models/props.glb və public/tex/props_ao.webp"""
import math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from kit import *
P = math.pi
BLACK, DARK, GREY, LIGHT, WHITE, CHROME = '#25292b', '#3d4448', '#7d868a', '#c9cdcd', '#eceeec', '#d5d8da'
M = {}
def model(f): M[f.__name__] = f; return f

def desk(m, w, d, top, wood='oak', leg=DARK, modesty=True):
    t = .028
    m.box(w, t, d, (0, top - t / 2, 0), wood, '#ffffff', .003, grain=0)
    for s in (-1, 1):
        x = s * (w / 2 - .09)
        m.box(.06, .035, d - .12, (x, .0175, 0), 'coat', leg, .008); m.box(.055, top - .1, .07, (x, top / 2, 0), 'coat', leg, .01); m.box(.05, .03, d - .2, (x, top - t - .015, 0), 'coat', leg, .005)
        for z in (-1, 1): m.cyl(.018, .012, (x, .004, z * (d / 2 - .09)), 'plastic', BLACK, 10)
    m.box(w - .22, .05, .03, (0, top - t - .035, -d / 2 + .2), 'coat', leg, .004)
    if modesty: m.box(w - .3, .32, .014, (0, top - .24, -d / 2 + .13), 'coat', leg, .003)
    m.box(w * .6, .05, .12, (0, top - .1, -d / 2 + .24), 'coat', DARK, .004)  # kabel novu
    m.cyl(.032, .006, (w * .28, top + .001, -d / 2 + .08), 'plastic', DARK, 16)
@model
def desk_soc(m): desk(m, 2.7, .95, .768)
@model
def desk_side(m): desk(m, 1.8, .85, .768)

def squircle(x, z, k=.5):
    return x * math.sqrt(1 - k * z * z * .5 * z * z), z * math.sqrt(1 - k * x * x * .5 * x * x)
def chair(m, fab, head):
    seat = '#ffffff'
    def cushion(u, v):
        x, z = squircle((u - .5) * 2, (v - .5) * 2); w = .252 - .012 * z
        return (x * w * (1 - .06 * abs(z) ** 4), .49 + .02 * (1 - abs(x) ** 4) * (1 - abs(z) ** 4) - .03 * max(0, -z - .55) ** 1.3 + .012 * x * x, z * .235)
    m.surf(cushion, 14, 12, (0, 0, -.01), fab, seat, thick=-.065)
    m.box(.42, .025, .38, (0, .435, -.01), 'plastic', BLACK, .012)
    H = .62 if head else .56
    def back(u, v):
        x, q = squircle((u - .5) * 2, (v - .5) * 2, .45); v = q / 2 + .5; w = .235 * (1 - .2 * v ** 3); y = .60 + v * H
        return (x * w, y, .235 + .05 * x * x * -1 + .085 * v - .055 * math.sin(v * P * 1.15))
    m.surf(back, 12, 14, (0, 0, 0), 'mesh' if not head else fab, seat, thick=-.018 if not head else -.05)
    # arxa çərçivə
    edge = [back(0, i / 8) for i in range(8)] + [back(i / 6, 1) for i in range(6)] + [back(1, 1 - i / 8) for i in range(8)] + [back(1 - i / 6, 0) for i in range(6)]
    m.tube([(x, y, z + (.006 if not head else .02)) for x, y, z in edge], .012, 'plastic', BLACK, 7, True, 2)
    m.tube([(0, .43, .1), (0, .43, .27), (0, .56, .315), (0, .80, .27), (0, .92, .255)], lambda t: .026 - .008 * t, 'plastic', BLACK, 10)
    if not head: m.surf(lambda u, v: ((u - .5) * .36, .70 + v * .09, .222 + .03 * (1 - (2 * u - 1) ** 2)), 8, 3, (0, 0, 0), 'plastic', BLACK, thick=-.012)
    if head:
        m.surf(lambda u, v: ((u - .5) * .27, 1.255 + v * .14, .30 - .03 * (2 * u - 1) ** 2 - .015 * math.sin(v * P)), 8, 6, (0, 0, 0), fab, seat, thick=-.04)
        m.tube([(0, 1.15, .32), (0, 1.26, .335), (0, 1.32, .32)], .013, 'metal', DARK, 8)
    for s in (-1, 1):
        m.tube([(s * .17, .425, .03), (s * .27, .44, .03), (s * .295, .52, .03), (s * .29, .66, .03)], .014, 'plastic', BLACK, 8)
        m.box(.075, .025, .25, (s * .29, .675, .0), 'plastic', '#24282a', .012, seg=3)
    m.box(.17, .05, .2, (0, .405, .01), 'metal', DARK, .012)
    m.cyl(.026, .2, (0, .3, 0), 'metal', CHROME, 16); m.cyl(.034, .13, (0, .185, 0), 'plastic', BLACK, 16)
    m.cyl(.05, .05, (0, .1, 0), 'plastic', BLACK, 16)
    for i in range(5):
        a = i / 5 * 2 * P + .3; c, s = math.cos(a), math.sin(a)
        m.tube([(c * .03, .112, s * .03), (c * .16, .1, s * .16), (c * .285, .075, s * .285)], lambda t: .024 - .009 * t, 'plastic', BLACK, 8, False, 2)
        for o in (-.014, .014): m.cyl(.028, .018, (c * .29 - s * o, .028, s * .29 + c * o), 'plastic', '#101213', 14, (0, -a, 0) if False else (P / 2, P / 2 - a - P / 2, 0), b=.004)
        m.cyl(.008, .05, (c * .29, .06, s * .29), 'metal', GREY, 8)
@model
def chair_task(m): chair(m, 'fabric', False)
@model
def chair_exec(m): chair(m, 'fabric', True)
@model
def monitor(m):  # ekran mərkəzi y=.375, önü +z
    m.box(.622, .372, .012, (0, .375, -.006), 'plastic', BLACK, .003)
    m.box(.616, .366, .006, (0, .375, .0005), 'plastic', '#0c0d0e', .002)
    m.quad(.598, .34, (0, .381, .0041), 'screen')
    def hump(u, v):
        x, y = (u - .5) * 2, (v - .5) * 2; return (x * .3, .375 + y * .175, -.012 - .038 * (1 - abs(x) ** 3) * (1 - abs(y) ** 3))
    m.surf(hump, 12, 10, (0, 0, 0), 'plastic', '#26292b')
    for i in range(9): m.box(.16, .003, .004, (0, .47 + i * .007, -.045), 'plastic', BLACK, .001, seg=1)
    m.box(.05, .31, .016, (0, .165, -.075), 'metal', LIGHT, .006, (-.04, 0, 0)); m.box(.09, .09, .03, (0, .33, -.062), 'plastic', DARK, .008)
    m.box(.25, .009, .19, (0, .0045, -.045), 'metal', LIGHT, .004, seg=3); m.cyl(.0025, .002, (.29, .198, .004), 'led', '#8fe0b0', 8, (P / 2, 0, 0))
    m.tube([(.03, .3, -.06), (.05, .16, -.1), (.02, .05, -.11), (.06, .004, -.2)], .003, 'plastic', BLACK, 6)
@model
def keyboard(m):
    m.box(.44, .014, .135, (0, .009, 0), 'plastic', '#2b2f31', .005, (.05, 0, 0))
    w = .0185
    for r in range(6):
        z = -.05 + r * .0195; n = 15; y = .0195 - (z) * .05
        if r == 5:
            x = -.205
            for k in (1.3, 1.1, 1.1, 6.2, 1.1, 1.1, 1.3): m.box(w * k - .002, .006, w - .003, (x + w * k / 2, y, z), 'plastic', '#3d4245', 0, (.05, 0, 0), 1); x += w * k + .0005
        else:
            for i in range(n): m.box(w - .003, .006, w * (.75 if r == 0 else 1) - .003, (-.196 + i * w, y, z), 'plastic', '#3d4245' if 0 < i < 14 else '#33383a', 0, (.05, 0, 0), 1)
        for i in range(4): m.box(w - .003, .006, w * (.75 if r == 0 else 1) - .003, (.126 + .02 + i * w, y, z), 'plastic', '#33383a', 0, (.05, 0, 0), 1)
    def mouse(u, v):
        a, b = u * 2 * P, v * P / 2; return (.031 * math.cos(a) * math.cos(b), .036 * math.sin(b) * (1 - .18 * math.sin(a)), .056 * math.sin(a) * math.cos(b))
    m.surf(mouse, 16, 6, (.33, .005, .01), 'plastic', '#2b2f31'); m.cyl(.007, .006, (.33, .038, -.018), 'plastic', GREY, 10, (0, 0, P / 2))
    m.box(.24, .004, .2, (.34, .0035, .01), 'fabric', '#5a6b73', .001, seg=1)
@model
def phone(m):
    m.box(.19, .035, .21, (.0, .03, 0), 'plastic', '#24282a', .012, (.18, 0, 0), 3)
    m.box(.09, .003, .055, (.04, .058, -.06), 'glow', '#8fb8b4', .001, (.18, 0, 0))
    for r in range(5):
        for k in range(4 if r else 3): m.box(.016, .006, .011, (.012 + k * .021, .0525 - r * .0033, -.018 + r * .018), 'plastic', '#4b5256' if k < 3 else '#6d767a', .002, (.18, 0, 0), 1)
    m.tube([(-.062, .078, -.085), (-.062, .083, -.05), (-.062, .072, .04), (-.062, .062, .08)], lambda t: .019 + .008 * abs(2 * t - 1) ** 3, 'plastic', '#1a1d1f', 10)
    m.tube([(-.07, .05, .09), (-.12, .012, .11), (-.15, .008, .02), (-.13, .008, -.09), (-.06, .02, -.1)], .0035, 'plastic', BLACK, 6)
@model
def mug(m):
    m.lathe([(0, .0), (.032, 0), (.036, .004), (.04, .092), (.0385, .096), (.0365, .094), (.034, .012), (0, .01)], (0, 0, 0), 'ceramic', '#ffffff', 28)
    m.cyl(.036, .002, (0, .078, 0), 'coffee', '#2b170d', 24, b=.0001)
    m.tube([(.038, .078, 0), (.062, .08, 0), (.07, .055, 0), (.058, .026, 0), (.036, .022, 0)], .0055, 'ceramic', '#ffffff', 10)
@model
def binder(m):  # təlimat qovluğu, masada uzanmış
    m.box(.29, .003, .32, (0, .0025, 0), 'plastic', '#c2542c', .001); m.box(.28, .034, .3, (.004, .021, 0), 'paper', '#f4f0e4', .002, seg=1)
    m.box(.29, .003, .32, (0, .0415, 0), 'plastic', '#c2542c', .001); m.box(.004, .042, .32, (-.146, .022, 0), 'plastic', '#c2542c', .001)
    m.quad(.17, .09, (.02, .0434, -.04), 'label', '#ffffff', (-P / 2, 0, 0))
    for i in range(5): m.box(.014, .004, .026, (.148, .03 - i * .005, -.11 + i * .055), 'paper', ['#e0b04a', '#6fa3a0', '#d98a6a', '#8aa86f', '#c9c2b4'][i], .0005, seg=1)
@model
def papers(m):
    for i in range(5): m.box(.21, .0016, .297, (.004 * math.sin(i * 9), .001 + i * .0018, .004 * math.cos(i * 7)), 'paper', '#f7f5ee' if i % 2 else '#efece2', 0, (0, .05 * math.sin(i * 5), 0))
    for r in range(13): m.box(.15 - .05 * ((r * 7) % 4 == 0), .0003, .0035, (-.004, .0104, -.105 + r * .017), 'paper', '#8b8f92', 0, (0, .05 * math.sin(20), 0))
    m.tube([(.05, .0135, -.02), (.12, .0135, .1)], .0042, 'plastic', '#1f4e79', 8, smooth_pts=1)
@model
def notebook(m):
    m.box(.15, .012, .21, (0, .006, 0), 'leather', '#2d3a40', .003); m.box(.146, .009, .204, (.003, .0063, .001), 'paper', '#f4f0e4', .001); m.box(.006, .0126, .211, (.058, .0062, 0), 'fabric', '#b8482f', .0005)
    m.tube([(-.05, .0165, .09), (-.02, .0165, -.05)], .004, 'metal', CHROME, 8, smooth_pts=1)
@model
def headset(m):
    m.tube([(-.085, .055, 0), (-.092, .13, .01), (-.055, .195, .02), (0, .212, .022), (.055, .195, .02), (.092, .13, .01), (.085, .055, 0)], .008, 'plastic', BLACK, 8)
    m.tube([(-.05, .189, .018), (0, .203, .02), (.05, .189, .018)], .014, 'leather', DARK, 8)
    for s in (-1, 1): m.cyl(.036, .02, (s * .087, .05, 0), 'plastic', DARK, 18, (0, 0, P / 2), b=.006); m.cyl(.034, .018, (s * .07, .05, 0), 'leather', '#232628', 18, (0, 0, P / 2), b=.007)
    m.tube([(-.09, .03, 0), (-.095, .024, .05), (-.06, .024, .1)], .0035, 'plastic', BLACK, 6); m.ball(.009, (-.058, .024, .104), 'fabric', BLACK, 10)
    m.lathe([(0, 0), (.055, 0), (.06, .004), (.055, .01), (.012, .014), (.009, .03), (.009, .195), (0, .2)], (0, -.0, .02), 'metal', DARK, 20) if False else None
@model
def cabinet(m):
    m.box(.5, 1.08, .7, (0, .56, 0), 'coat', '#d8dbd9', .006); m.box(.46, .03, .66, (0, .015, 0), 'coat', DARK, .003)
    for i in range(3): m.box(.012, .335, .672, (.252, .215 + i * .347, 0), 'coat', '#e3e5e3', .004); m.box(.022, .014, .16, (.266, .33 + i * .347, 0), 'metal', GREY, .004); m.box(.003, .035, .07, (.259, .29 + i * .347, .2), 'paper', '#f4f0e4', .0005)
    m.cyl(.009, .006, (.259, 1.06, -.27), 'metal', CHROME, 12, (0, 0, P / 2))
@model
def binders(m):  # şkafın üstündə qovluqlar, arxası +x
    z = -.29
    for i, c in enumerate(['#c2542c', '#2f6474', '#2f6474', '#e0b04a', '#4b5b62', '#c2542c', '#2f6474']):
        w = .075 if i % 3 else .055; tilt = .13 if i == 6 else 0
        m.box(.28, .315, w - .003, (0, .158 + tilt * .05, z + w / 2 + tilt * .2), 'plastic', c, .004, (-tilt, 0, 0)); m.box(.001, .11, w * .66, (.1408, .205, z + w / 2 + tilt * .22), 'paper', '#f4f0e4', 0, (-tilt, 0, 0)); m.cyl(.011, .002, (.141, .06, z + w / 2 + tilt * .05), 'metal', GREY, 12, (0, 0, P / 2)); z += w
@model
def whiteboard(m):  # 2 x 1 m, önü +z
    m.box(2, 1, .012, (0, 0, .006), 'plastic', '#d8dad8', .001); m.quad(1.96, .96, (0, 0, .0126), 'board')
    for s in (-1, 1): m.box(2.03, .028, .022, (0, s * .5, .011), 'metal', LIGHT, .004); m.box(.028, 1.03, .022, (s * 1.0, 0, .011), 'metal', LIGHT, .004)
    m.box(.5, .012, .07, (0, -.505, .045), 'metal', LIGHT, .003)
    for i, c in enumerate(['#b3372a', '#2f6474', '#2f7a4f', BLACK]): m.cyl(.008, .12, (-.16 + i * .1, -.49, .05), 'plastic', c, 10, (0, 0, P / 2))
    m.box(.11, .03, .045, (.2, -.485, .045), 'fabric', '#3c4a52', .006)
@model
def clock(m):
    m.lathe([(0, 0), (.16, 0), (.168, .006), (.168, .03), (.16, .036), (.152, .03), (.15, .016), (0, .016)], (0, 0, 0), 'plastic', DARK, 40, (P / 2, 0, 0)); m.cyl(.15, .002, (0, 0, .018), 'paper', '#f6f4ee', 40, (P / 2, 0, 0), b=.0002)
    for i in range(12):
        a = i / 12 * 2 * P; m.box(.005 if i % 3 else .008, .018 if i % 3 else .028, .001, (.13 * math.sin(a), .13 * math.cos(a), .0195), 'plastic', BLACK, 0, (0, 0, -a))
    m.box(.009, .085, .002, (-.022, .032, .021), 'plastic', BLACK, 0, (0, 0, .6)); m.box(.006, .12, .002, (.03, -.05, .023), 'plastic', BLACK, 0, (0, 0, .6 + P)) ; m.cyl(.007, .006, (0, 0, .022), 'plastic', '#b3372a', 12, (P / 2, 0, 0))
@model
def lamp_wide(m):  # asma tavan paneli, 1.4 x .35, tavana y=0 ilə bərkiyir
    lampanel(m, 1.4, .35)
    
@model
def lamp_long(m): lampanel(m, 1.8, .35)
@model
def lamp_slim(m): lampanel(m, 1.6, .2)
def lampanel(m, w, d):
    m.quad(w - .05, d - .05, (0, -.006, 0), 'lamp', '#ffffff', (P / 2, 0, 0))
    for s in (-1, 1): m.box(w, .014, .028, (0, -.004, s * (d / 2 - .014)), 'coat', WHITE, .004); m.box(.028, .014, d - .056, (s * (w / 2 - .014), -.004, 0), 'coat', WHITE, .004)
    for i in range(1, int(w / .35)): m.box(.006, .01, d - .05, (-w / 2 + i * .35, -.004, 0), 'coat', WHITE, .002, seg=1)
@model
def vent(m):  # kondisioner barmaqlığı .58
    for s in (-1, 1): m.box(.58, .012, .04, (0, -.005, s * .27), 'coat', WHITE, .004); m.box(.04, .012, .5, (s * .27, -.005, 0), 'coat', WHITE, .004)
    m.box(.5, .002, .5, (0, .0, 0), 'plastic', '#17191a', 0)
    for i in range(4):
        q = .23 - i * .052
        for s in (-1, 1): m.box(2 * q + .03, .003, .035, (0, -.006, s * q), 'coat', WHITE, .001, (s * .6, 0, 0), 1); m.box(.035, .003, 2 * q - .05, (s * q, -.006, 0), 'coat', WHITE, .001, (0, 0, -s * .6), 1)
@model
def smoke(m): m.lathe([(0, -.045), (.03, -.045), (.036, -.04), (.04, -.03), (.055, -.018), (.056, 0), (0, 0)], (0, 0, 0), 'plastic', WHITE, 24); m.cyl(.003, .003, (.03, -.043, 0), 'led', '#e0503a', 8)
@model
def outlet(m):
    m.box(.155, .085, .012, (0, 0, .006), 'plastic', WHITE, .005)
    for s in (-1, 1): m.lathe([(.024, .012), (.021, .012), (.02, .004), (0, .004)], (s * .037, 0, .0), 'plastic', '#dfe1df', 20, (P / 2, 0, 0)); [m.cyl(.0028, .002, (s * .037 + k * .0095, 0, .0055), 'plastic', BLACK, 8, (P / 2, 0, 0)) for k in (-1, 1)]
@model
def bin(m):
    m.lathe([(0, .004), (.105, .004), (.108, 0), (.135, .3), (.14, .305), (.136, .309), (.13, .3), (.104, .012), (0, .012)], (0, 0, 0), 'plastic', '#3c4448', 28)
    for i in range(5): m.ball(.045, (.05 * math.cos(i * 2.1), .06 + .035 * i, .05 * math.sin(i * 2.1)), 'paper', '#eeeae0', 7, .8)
@model
def plant(m):
    m.lathe([(0, .0), (.14, 0), (.15, .008), (.195, .38), (.2, .4), (.193, .408), (.18, .4), (.175, .36), (0, .355)], (0, 0, 0), 'ceramic', '#dcd6ca', 32)
    m.lathe([(0, .362), (.1, .366), (.178, .357)], (0, 0, 0), 'soil', '#3a2a1f', 20)
    n = 26
    for i in range(n):
        a = i * 2.39996; k = i / n; L = .62 + .5 * (1 - k) * (.7 + .3 * math.sin(i * 7)); lean = .1 + .62 * k + .08 * math.sin(i * 3); w = .036 + .012 * math.sin(i * 5); ca, sa = math.cos(a), math.sin(a)
        def leaf(u, v, L=L, lean=lean, w=w, ca=ca, sa=sa):
            s = (u - .5) * 2; r = lean * (v ** 1.6) * L + .035; y = .36 + L * v * (1 - .42 * lean * v * v); ww = w * (math.sin(P * min(1, .12 + .88 * v ** .75)) ** .7 if v < 1 else 0.02) + .001
            return (ca * r - sa * s * ww, y + abs(s) * ww * .45, sa * r + ca * s * ww)
        m.surf(leaf, 2, 9, (0, 0, 0), 'leaf', ['#5f8f52', '#4c7a45', '#6f9c5c', '#416b3d'][i % 4])
@model
def wallscreen(m):  # divar xəritəsinin çərçivəsi, önü +x; şəkil 3.6 x 1.9
    m.box(.045, 1.96, 3.68, (0, 0, 0), 'plastic', '#101314', .006)
    for z in (-1.2, 0, 1.2): m.box(.03, .3, .3, (-.03, 0, z), 'metal', DARK, .004)
    m.box(.004, .012, .1, (.022, -.965, 0), 'led', '#7fd0e6', .001)
@model
def acoustic(m):  # divar paneli 1.1 x 1.1, önü +z
    for i in range(2):
        for j in range(2): m.box(.545, .545, .035, ((i - .5) * .555, (j - .5) * .555, .0175), 'fabric', '#ffffff', .012, seg=3)
@model
def cablebox(m):
    m.box(.3, .045, .06, (0, .0225, 0), 'plastic', WHITE, .008)
    for i in range(5): m.box(.03, .003, .03, (-.11 + i * .055, .046, 0), 'plastic', BLACK, .002, seg=1)
    for i in range(3): m.tube([(-.05 + i * .055, .06, 0), (-.05 + i * .05, .13, .01), (-.02 + i * .04, .3, -.06 - i * .02), (.05 * i, .62, -.12)], .0035, 'plastic', BLACK, 6)
@model
def lampdesk(m):
    m.lathe([(0, 0), (.085, 0), (.09, .004), (.086, .016), (.02, .02), (.012, .03), (0, .03)], (0, 0, 0), 'metal', DARK, 28)
    m.tube([(0, .02, 0), (.0, .2, 0), (.0, .37, 0)], .007, 'metal', DARK, 8, smooth_pts=1); m.ball(.014, (0, .37, 0), 'metal', GREY, 12)
    m.tube([(0, .37, 0), (-.12, .47, 0), (-.2, .45, 0)], .006, 'metal', DARK, 8)
    m.lathe([(.018, .05), (.024, .045), (.075, -.035), (.071, -.035), (.02, .04)], (-.215, .425, 0), 'metal', '#c98f3c', 28, (0, 0, -.25)); m.ball(.024, (-.215, .41, 0), 'lamp', '#ffe2b0', 12)

BIG = {'desk_soc', 'desk_side', 'chair_task', 'chair_exec', 'plant', 'cabinet'}
FLOOR = lambda n: n.startswith(('desk', 'chair', 'cabinet', 'plant', 'bin', 'rack', 'sofa', 'arm', 'shelf', 'printer', 'cooler', 'table', 'pc', 'reception', 'bench', 'credenza', 'crac', 'coats', 'bag', 'jacket', 'ext', 'desk'))

def build(only=None):
    obs = {}
    for n, f in M.items():
        if only and n not in only: continue
        m = Model(n); f(m); obs[n] = m.done()
    return obs
def unwrap(obs, size=2048):
    """UV1: hər modelə atlasda öz xanası"""
    cells = []; x = y = row = 0
    for n in sorted(obs, key=lambda n: (n not in BIG, n)):
        s = 512 if n in BIG else 256
        if x + s > size: x, y, row = 0, y + row, 0
        cells.append((n, x, y, s)); x += s; row = max(row, s)
        assert y + s <= 2 * size, 'AO atlası doldu'
    for n, x, y, s in cells:
        ob = obs[n]; me = ob.data; me.uv_layers.new(name='UV1'); me.uv_layers.active = me.uv_layers['UV1']
        bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.006, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); ob.select_set(False)
        uv = np.empty(len(me.loops) * 2, np.float32); L = me.uv_layers['UV1'].data; L.foreach_get('uv', uv); uv = uv.reshape(-1, 2); lo, hi = uv.min(0), uv.max(0)
        uv = (uv - lo) / (hi - lo).max() * (s - 6) / s + 3 / s; L.foreach_set('uv', uv.astype(np.float32).ravel())
    return cells
def bake_ao(obs, cells, size=2048, samples=32):
    """Hər model öz xanasında bişir, sonra atlasa yığılır və UV1 xanaya köçürülür"""
    sc = cycles(samples); sc.render.bake.margin = 3; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .6; out = np.ones((2 * size, size), np.float32)
    nodes = []
    for m in bpy.data.materials: m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = t; nodes.append(t)
    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, -.001)); fl = bpy.context.object; [setattr(o, 'hide_render', True) for o in obs.values()]
    for n, x, y, s in cells:
        img = bpy.data.images.new('ao', s, s, float_buffer=True); img.generated_color = (1, 1, 1, 1); [setattr(t, 'image', img) for t in nodes]; o = obs[n]
        o.hide_render = False; fl.hide_render = not FLOOR(n); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO'); o.hide_render = True; a = np.empty(s * s * 4, np.float32); img.pixels.foreach_get(a); out[y:y + s, x:x + s] = a.reshape(s, s, 4)[..., 0]
        L = o.data.uv_layers['UV1'].data; uv = np.empty(len(L) * 2, np.float32); L.foreach_get('uv', uv); uv = uv.reshape(-1, 2) * s + [x, y]; uv /= [size, 2 * size]; L.foreach_set('uv', uv.astype(np.float32).ravel())
    bpy.data.objects.remove(fl); return out[::-1]
XL = {'chair_task': .08, 'desk_office': .135, 'phone': .09, 'monitor': .17}
def lods(obs, ratio=.24):
    """Uzaqdan görünən yüngül nüsxə: <ad>_lo"""
    for n, o in list(obs.items()):
        if sum(len(p.vertices) - 2 for p in o.data.polygons) < 500: continue
        c = o.copy(); c.data = o.data.copy(); c.name = n + '_lo'; bpy.context.scene.collection.objects.link(c); c.hide_render = False; bpy.context.view_layer.objects.active = c
        d = c.modifiers.new('d', 'DECIMATE'); d.ratio = .4 if n in ('monitor', 'phone', 'desk_office') else ratio; bpy.ops.object.modifier_apply(modifier='d'); obs[c.name] = c
        if n in XL:  # "Aşağı" rejim üçün: açıq ofisdə 36 dəfə təkrarlananlar
            c = o.copy(); c.data = o.data.copy(); c.name = n + '_xl'; bpy.context.scene.collection.objects.link(c); bpy.context.view_layer.objects.active = c; d = c.modifiers.new('d', 'DECIMATE'); d.ratio = XL[n]; bpy.ops.object.modifier_apply(modifier='d'); obs[c.name] = c
def export(obs, path):
    for o in obs.values(): o.hide_render = False
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs.values()]
    for m in bpy.data.materials:
        for n in list(m.node_tree.nodes):
            if n.type == 'TEX_IMAGE': m.node_tree.nodes.remove(n)
    for o in obs.values(): o.data.color_attributes.active_color_index = 0; o.data.uv_layers.active = o.data.uv_layers['UVMap']
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False, export_tangents=False, export_animations=False, export_yup=True, export_image_format='NONE')
def save_blend(obs):
    bpy.ops.wm.save_as_mainfile(filepath=f'{WORK}/props.blend')
if __name__ == '__main__':
    import models; import models_office; M.clear(); M.update(models.M); BIG |= models.BIG
    from PIL import Image, ImageFilter
    import time; t0 = time.time(); reset(); obs = build(); print('quruldu', time.time() - t0); cells = unwrap(obs); print('açıldı', time.time() - t0)
    print('üçbucaq:', {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in obs.items()})
    a = bake_ao(obs, cells); print('AO', time.time() - t0); im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)); im.save(f'{ROOT}/public/tex/props_ao.webp', quality=86)
    save_blend(obs); lods(obs)
    export(obs, f'{WORK}/props_raw.glb')
