"""Gezeichnete Vorlagen für das Startbild: Adapter, Pflanzensensor und Edelweiß als Striche, die sich nacheinander zeichnen.
Jede Skizze ist ein SVG mit 320 x 240 Einheiten. Die Handschrift besteht aus eigenen Strichbuchstaben, es wird keine Schriftdatei gebraucht."""
import math, random

TINTE, ROT = '#1d2430', '#c4122f'
# Strichbuchstaben: Grundlinie y = 0, Kleinbuchstaben 5 hoch, Großbuchstaben 8 hoch. Je Zeichen: Breite, Striche
ABC = {
 'a': (4.6, [[(3.9, 4.2), (2.4, 5), (.7, 3.8), (.5, 1.6), (1.6, .1), (3.1, .8), (3.8, 2.8), (3.9, 4.8), (3.8, 1.2), (4.5, .1)]]),
 'b': (4.4, [[(.7, 8.2), (.6, 4), (.6, .3), (.8, 2.8), (2.2, 4.8), (3.8, 3.8), (3.7, 1.2), (2.2, 0), (.7, .8)]]),
 'c': (4, [[(3.6, 4.2), (2.3, 5), (.7, 3.8), (.5, 1.5), (1.8, .1), (3.7, .8)]]),
 'd': (4.6, [[(3.7, 4.0), (2.3, 4.8), (.7, 3.6), (.5, 1.4), (1.7, .1), (3.2, 1), (3.8, 3.5), (3.9, 8.2), (3.8, 1), (4.4, .1)]]),
 'e': (4, [[(.6, 2.6), (2.4, 2.8), (3.5, 3.6), (2.6, 4.9), (1, 4.3), (.5, 2.2), (1.4, .3), (2.7, .1), (3.8, 1)]]),
 'h': (4.5, [[(.7, 8.2), (.6, 4), (.6, 0)], [(.7, 3), (2, 4.8), (3.4, 4.2), (3.6, 2), (3.7, 0)]]),
 'i': (2, [[(.9, 4.8), (.8, 2), (1, .1)], [(1, 7), (1.1, 7.2)]]),
 'k': (4.2, [[(.7, 8.2), (.6, 4), (.6, 0)], [(3.4, 4.9), (1.9, 3.4), (.8, 2.4), (2.2, 1.4), (3.7, 0)]]),
 'l': (2, [[(.9, 8.2), (.8, 3), (.9, .6), (1.6, .1)]]),
 'm': (7, [[(.6, 4.8), (.6, 2), (.6, 0)], [(.7, 3.2), (1.8, 4.8), (3, 4.2), (3.2, 2), (3.2, 0)], [(3.3, 3.2), (4.5, 4.8), (5.7, 4.2), (5.9, 2), (6, 0)]]),
 'n': (4.6, [[(.6, 4.8), (.6, 2), (.6, 0)], [(.7, 3), (2, 4.8), (3.4, 4.2), (3.6, 2), (3.7, 0)]]),
 'o': (4.4, [[(2.3, 4.9), (.8, 3.9), (.5, 1.8), (1.8, .1), (3.4, .9), (3.8, 3), (2.9, 4.7), (1.9, 4.8)]]),
 'r': (3.4, [[(.7, 4.8), (.6, 2), (.6, 0)], [(.7, 2.8), (1.7, 4.5), (3.1, 4.7)]]),
 't': (3.4, [[(1.6, 7.4), (1.4, 3), (1.6, .5), (2.9, .3)], [(.2, 4.9), (1.6, 5), (3, 5.1)]]),
 'u': (4.6, [[(.6, 4.8), (.5, 2), (1.4, .2), (2.8, .7), (3.6, 2.6), (3.7, 4.8), (3.7, 1.4), (4.3, .1)]]),
 'E': (4.8, [[(4, 8), (.8, 7.9), (.7, 4), (.6, .1), (4.2, .2)], [(.8, 4.3), (3.4, 4.4)]]),
 '0': (5, [[(2.6, 8), (1, 6.6), (.6, 3.6), (1.6, .4), (3.2, .3), (4.3, 3), (4, 6.4), (2.9, 7.9), (2.2, 7.8)]]),
 '1': (3, [[(.5, 6.2), (1.9, 8), (1.8, 4), (1.7, 0)]]), '2': (4.8, [[(.7, 6.6), (2.1, 8), (3.9, 6.8), (3.2, 4), (.6, .2), (2.5, .3), (4.4, .2)]]),
 '4': (5, [[(3, 8), (1.6, 5), (.5, 2.6), (2.6, 2.5), (4.6, 2.6)], [(3.6, 4.6), (3.4, 2), (3.4, -.2)]]),
 '6': (4.8, [[(3.6, 7.8), (1.6, 5.6), (.6, 2.6), (1.6, .3), (3.4, .5), (4, 2.6), (2.8, 4.2), (.9, 3)]]), '3': (4.6, [[(.7, 7.2), (2.3, 8), (3.6, 6.4), (1.8, 4.4), (3.8, 3), (3, .5), (.5, .6)]]),
 '7': (4.6, [[(.5, 7.8), (2.4, 7.8), (4.2, 7.9), (2.8, 4), (1.8, 0)]]), '8': (4.8, [[(3.8, 6.9), (2.3, 8), (.9, 6.4), (2.4, 4.2), (3.9, 2), (2.3, .1), (.7, 1.8), (2.3, 4.2), (3.8, 6.6)]]),
 'Ø': (7.6, [[(3.6, 7.6), (1.4, 6.3), (.7, 3.6), (2, .9), (4.2, .5), (6, 2.6), (5.8, 5.8), (4.2, 7.5), (3.2, 7.6)], [(.6, -.4), (3.4, 4), (6.2, 8.4)]]), ',': (2, [[(1, .4), (.5, -1.4)]]), ' ': (3.4, []),
}


def weich(p):
    """Catmull-Rom durch die Punkte, als kubische Bézierkurven"""
    if len(p) == 2: return f'M{p[0][0]:.1f} {p[0][1]:.1f}L{p[1][0]:.1f} {p[1][1]:.1f}'
    zu = p[0] == p[-1]; g = [p[-2] if zu else p[0], *p, p[1] if zu else p[-1]]; aus = f'M{p[0][0]:.1f} {p[0][1]:.1f}'
    for a, b, c, d in zip(g, g[1:], g[2:], g[3:]):
        aus += 'C' + ' '.join(f'{v:.1f}' for v in (b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]))
    return aus


class Blatt:
    def __init__(s, saat): s.w = random.Random(saat); s.teile = []
    def zug(s, p, f=TINTE, b=2.2, zittern=.45, fuell=None, dauer=None):
        """Strich durch Punkte, mit der Hand leicht zittrig"""
        l = sum(math.dist(a, c) for a, c in zip(p, p[1:])); q = [(x + s.w.uniform(-zittern, zittern), y + s.w.uniform(-zittern, zittern)) for x, y in p]
        if p[0] == p[-1]: q[-1] = q[0]
        s.teile.append((weich(q), f, b, dauer or max(.6, l ** .62), fuell))
    def linie(s, a, b, f=TINTE, w=2.2, n=3): s.zug([(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)], f, w, .35)
    def ellipse(s, x, y, rx, ry, von=0, bis=360, dreh=0, f=TINTE, b=2.2, fuell=None, n=None):
        n = n or max(5, int(abs(bis - von) / 30)); c, d = math.cos(math.radians(dreh)), math.sin(math.radians(dreh)); p = []
        for i in range(n + 1):
            a = math.radians(von + (bis - von) * i / n); u, v = rx * math.cos(a), ry * math.sin(a); p.append((x + u * c - v * d, y + u * d + v * c))
        if abs(bis - von) >= 360: p[-1] = p[0]
        s.zug(p, f, b, .3, fuell)
    def pfeil(s, p, f=ROT, b=1.8, k=7):
        s.zug(p, f, b, .2); s.spitze(p[-2], p[-1], f, b, k)
    def spitze(s, a, e, f=ROT, b=1.8, k=6):
        w = math.atan2(e[1] - a[1], e[0] - a[0]); s.zug([(e[0] + k * math.cos(w + 2.6), e[1] + k * math.sin(w + 2.6)), e, (e[0] + k * math.cos(w - 2.6), e[1] + k * math.sin(w - 2.6))], f, b, .1, dauer=1.4)
    def mass(s, a, b, hilf=None, f=ROT):
        """Maßlinie mit zwei Pfeilen und Hilfslinien"""
        for u, v in hilf or []: s.linie(u, v, f, 1.3, 2)
        s.linie(a, b, f, 1.6); s.spitze(b, a, f, 1.6, 5.5); s.spitze(a, b, f, 1.6, 5.5)
    def text(s, x, y, t, k=2.2, f=TINTE, b=1.9, dreh=0):
        c, d = math.cos(math.radians(dreh)), math.sin(math.radians(dreh)); u = 0
        for z in t:
            br, st = ABC[z]
            for p in st:
                q = [((u + px) * k, -py * k) for px, py in p]; s.zug([(x + a * c - e * d, y + a * d + e * c) for a, e in q], f, b, .12, dauer=.8 + .25 * len(p))
            u += br
    def svg(s, sekunden, raster=''):
        """Alle Striche laufen nacheinander ab und sind nach der angegebenen Zeit fertig"""
        ges = sum(t[3] for t in s.teile); z = 0; aus = ''
        for d, f, b, l, fuell in s.teile:
            aus += f'<path d="{d}" stroke="{f}" stroke-width="{b}" pathLength="1" style="--a:{z / ges * sekunden:.2f}s;--d:{l / ges * sekunden + .06:.2f}s"' + (f' fill="{fuell}"' if fuell else '') + '/>'; z += l
        return f'<svg viewBox="0 0 320 240" fill="none" stroke-linecap="round" stroke-linejoin="round">{raster}<g class="striche">{aus}</g></svg>'


karo = '<path class="raster" d="' + ''.join(f'M{x} 0V240' for x in range(16, 320, 16)) + ''.join(f'M0 {y}H320' for y in range(16, 240, 16)) + '" stroke="#dfe3e6" stroke-width="1"/>'
punkte = '<path class="raster" d="' + ''.join(f'M{x} {y}h.01' for x in range(16, 320, 16) for y in range(16, 240, 16)) + '" stroke="#c9ccd1" stroke-width="1.6"/>'


def adapter():
    b = Blatt(5)
    b.ellipse(96, 116, 15, 56, 0, 360, -4, fuell='#e9e9e6'); b.ellipse(97, 116, 11, 47, 0, 360, -4, b=1.5, fuell='#d4d5d3')
    b.zug([(92, 60), (112, 59), (140, 57), (152, 56)]); b.zug([(152, 56), (154, 50), (162, 48), (168, 51), (171, 57)]); b.zug([(171, 57), (184, 65), (197, 71), (206, 73), (232, 72), (246, 71)])
    b.zug([(100, 172), (120, 171), (146, 168), (158, 167)]); b.zug([(158, 167), (163, 172), (171, 172), (176, 168), (177, 161)]); b.zug([(177, 161), (190, 151), (201, 146), (212, 144), (238, 143), (252, 142)])
    b.ellipse(249, 106.5, 10, 35.5, -92, 88, -3)
    b.mass((64, 60), (67, 172), [((60, 60), (84, 60)), ((62, 173), (90, 172))]); b.text(6, 124, 'Ø100', 2.35, ROT, 2)
    b.mass((276, 71), (278, 141), [((256, 70), (282, 70)), ((260, 142), (284, 141))]); b.text(262, 60, 'Ø70', 2.35, ROT, 2)
    b.mass((101, 200), (251, 192), [((100, 178), (101, 206)), ((251, 150), (251, 198))]); b.text(142, 226, '140 mm', 2.35, ROT, 2, -3)
    return b.svg(1.05, karo)


def sensor():
    b = Blatt(9)
    for p in ([(196, 130), (186, 92), (181, 58), (184, 30), (194, 62), (201, 96), (204, 128)], [(206, 126), (206, 80), (212, 38), (219, 12), (226, 44), (227, 84), (225, 112)], [(228, 112), (232, 74), (243, 42), (254, 24), (255, 58), (248, 92), (243, 114)], [(246, 122), (256, 94), (270, 70), (284, 58), (280, 88), (270, 112), (260, 130)]): b.zug(p, fuell='#fff')
    b.ellipse(229, 138, 64, 9, 0, 360, fuell='#fff'); b.linie((165, 138), (167, 160)); b.linie((293, 138), (291, 160)); b.ellipse(229, 160, 62, 8.5, 0, 180); b.linie((172, 164), (185, 224)); b.linie((286, 164), (273, 224)); b.ellipse(229, 224, 44, 7, 0, 180)
    r = [(204, 84), (208, 78), (216, 76), (246, 76), (254, 78), (258, 85), (258, 142), (254, 149), (246, 151), (216, 151), (208, 149), (204, 142), (204, 84)]; b.zug(r, fuell='#fff', b=2.6)
    b.zug([(231, 92), (223, 107), (218, 118), (222, 129), (231, 133), (240, 129), (244, 118), (239, 107), (231, 92)], ROT, 2.4, .2, fuell='#fbe3e0')
    for w in (-150, -115, -80, -45, -10, 170): b.linie((231 + 20 * math.cos(math.radians(w)), 116 + 23 * math.sin(math.radians(w))), (231 + 26.5 * math.cos(math.radians(w)), 116 + 31 * math.sin(math.radians(w))), ROT, 1.7, 2)
    b.text(16, 74, 'leuchtet bei', 2.5, ROT, 2.1, -3); b.text(20, 102, 'trockener', 2.5, ROT, 2.1, -3); b.text(24, 130, 'Erde', 2.5, ROT, 2.1, -3)
    b.pfeil([(76, 124), (112, 140), (160, 136), (210, 122)])
    return b.svg(1.15, punkte)


def edelweiss():
    b = Blatt(3); mx, my, k = 146, 118, 62
    for i in range(8):
        l, w, br = (1.22 if i % 2 else .98), i / 8 * 2 * math.pi - .3, .21; p = []
        for t, v in ((0, .35), (.18, .8), (.45, 1), (.75, .72), (1, 0), (.75, -.72), (.45, -1), (.18, -.8), (0, -.35)):
            r, q = .34 + l * t * .92, br * v; p.append((mx + k * (r * math.cos(w) - q * math.sin(w)), my + k * (r * math.sin(w) + q * math.cos(w))))
        b.zug(p, b=2.4, zittern=.6); b.zug([(mx + k * r * math.cos(w), my + k * r * math.sin(w)) for r in (.52, .34 + l * .5)], b=1.3)
    for i in range(6): b.ellipse(mx + 13 * math.cos(i * 1.047), my + 13 * math.sin(i * 1.047), 6.2, 6.2, 0, 360, i * 40, n=6)
    b.ellipse(mx, my, 6.2, 6.2, 0, 360, n=6)
    b.mass((258, 30), (258, 206), [((190, 30), (264, 30)), ((184, 206), (264, 206))]); b.text(268, 126, '4 cm', 2.2, ROT, 2)
    return b.svg(1.05, punkte)


def bruchmasse():
    """Rote Maße über dem Foto des gebrochenen Deckels"""
    b = Blatt(2); b.mass((49, 202), (281, 202), [((49, 174), (49, 208)), ((281, 190), (281, 208))]); b.text(144, 226, '76 mm', 2.35, ROT, 2.1)
    b.mass((24, 84), (27, 168), [((20, 84), (42, 83)), ((22, 169), (46, 168))]); b.text(12, 74, '39', 2.35, ROT, 2.1)
    return b.svg(.75)


ABC['9'] = (4.6, [[(3.7, 6.6), (2.2, 8), (.7, 6.4), (1.2, 4.4), (2.9, 4.4), (3.7, 6.4), (3.6, 3), (2.8, 0)]])
SKIZZEN = {'adapter': adapter, 'sensor': sensor, 'edelweiss': edelweiss, 'bruch': bruchmasse}
if __name__ == '__main__':
    import sys
    open(sys.argv[1], 'w').write('<body style="background:#cbb;display:grid;grid-template-columns:repeat(2,640px);gap:16px">' + ''.join(f'<div style="background:#fbfaf6">{f()}</div>' for f in SKIZZEN.values()))
