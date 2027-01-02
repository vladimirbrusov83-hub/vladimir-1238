# Builds everything wooden or felt that stands near the Golden Gate and in the camp, as separate pieces at real size, and packs them for the page:
# log wall, towers, bridge, wheeled shields, ladders, tents, carts, standards.
# Run from the project folder:  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P blender/timber.py
# Writes blender/timber.blend (to look at, not kept in git) and textures/timber-model.js. The wood picture comes from the stone thrower.
# Same measurements as js/works.js, tower() in js/town.js, mantlet() and ladder() in js/siege.js, js/camp.js. Coordinates: x, y up, z, 1 = 1 metre.
import bpy, bmesh, math, os, json, base64, random
import numpy as np
from mathutils import Vector
PI, TAU = math.pi, math.pi * 2
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TU, TV = 2.0, 1.0                      # the wood picture covers 2 m along the grain and 1 m across
rnd = random.Random(1238)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
V = Vector
verts, faces, uvs, info = [], [], [], []      # info: part, material, colour, order
PARTS, part, LOW = [], None, False
WOODS = [tuple(c / 255 * 1.28 for c in q) for q in ((0x6d, 0x51, 0x38), (0x7a, 0x5c, 0x40), (0x5e, 0x47, 0x33), (0x84, 0x68, 0x4a), (0x6a, 0x54, 0x44), (0x57, 0x43, 0x2f), (0x75, 0x60, 0x4c))]
PALE, DRY = [(1.05, .86, .62), (.94, .76, .54), (1.12, .93, .68)], [(.50, .39, .27), (.44, .34, .24), (.56, .45, .32)]
ROPE, LEATHER, BLACK, IRON = (.36, .26, .16), (.10, .055, .032), (.012, .010, .009), (.07, .07, .075)
RED, BLUE, OCHRE, CREAM, SOOT = (.36, .055, .035), (.07, .13, .24), (.62, .36, .10), (.72, .66, .54), (.045, .038, .034)
def begin(name, seed, low=False):
    global part, LOW
    part, LOW = name, low; PARTS.append(name); rnd.seed(seed)
def add(vs, fs, uv, mat, col, order=None):
    b = len(verts); verts.extend(vs); y = sum(v.y for v in vs) / len(vs); o = min(max(.04 + y / 6, .02), .93) if order is None else order
    for f, u in zip(fs, uv): faces.append(tuple(b + i for i in f)); uvs.append(u); info.append((part, mat, col, o))
def basis(d, up=V((0, 1, 0))):
    d = d.normalized(); u = up if abs(d.dot(up)) < .95 else V((1, 0, 0)); s = d.cross(u).normalized(); return d, s, s.cross(d).normalized()
def sweep(path, rings, mat, col, order=None, ends=2.0, closed=False):   # skin over a row of outlines; u runs along the piece
    m, n = len(rings[0]), len(rings); vs = [p for r in rings for p in r]; fs, uv = [], []; u0, v0 = rnd.random(), rnd.random(); L = [0]
    for i in range(1, n): L.append(L[-1] + (path[i] - path[i - 1]).length)
    per = [0]; mid = rings[n // 2]
    for j in range(m): per.append(per[-1] + (mid[(j + 1) % m] - mid[j]).length)
    for i in range(n - 1):
        for j in range(m): k = (j + 1) % m; fs.append((i * m + j, (i + 1) * m + j, (i + 1) * m + k, i * m + k)); uv.append([(u0 + L[a] / TU, v0 + per[b] / TV) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))])
    add(vs, fs, uv, mat, col, order)
    b = len(verts) - len(vs); y = sum(v.y for v in vs) / len(vs); o = min(max(.04 + y / 6, .02), .93) if order is None else order; c2 = tuple(c * ends for c in col)
    for i, sgn in ((0, 1), (n - 1, -1)):  # cut ends are paler
        c = sum(rings[i], V((0, 0, 0))) / m; idx = [b + i * m + j for j in range(m)]; faces.append(tuple(idx)); uvs.append([(u0 + (rings[i][j] - c).length * .2, v0 + j / m * .1) for j in range(m)]); info.append((part, mat, c2, o))
def timber(a, b, w, h=None, up=V((0, 1, 0)), bow=.012, seg=5, col=None, order=None):   # squared with an axe: eight sides, slightly uneven, slightly bent
    a, b = V(a), V(b); h = h or w; d, s, u = basis(b - a, up); L = (b - a).length; col = col or rnd.choice(WOODS); bs, bu = rnd.uniform(-bow, bow) * L / 3, rnd.uniform(-bow, bow) * L / 3; ch = rnd.uniform(.16, .26); path, rings = [], []
    ts = [0, .03 / L] + [(i + rnd.uniform(-.2, .2)) / seg for i in range(1, seg)] + [1 - .03 / L, 1]
    for t in ts:
        e = .86 if t in (0, 1) else 1; k = math.sin(t * PI); c = a + d * (L * t) + s * (bs * k) + u * (bu * k); hw, hh = w / 2 * e * rnd.uniform(.95, 1.04), h / 2 * e * rnd.uniform(.95, 1.04); q = min(hw, hh) * 2 * ch
        path.append(c); rings.append([c + s * (x + rnd.uniform(-.004, .004)) + u * (y + rnd.uniform(-.004, .004)) for x, y in ((hw, -hh + q), (hw, hh - q), (hw - q, hh), (-hw + q, hh), (-hw, hh - q), (-hw, -hh + q), (-hw + q, -hh), (hw - q, -hh))])
    sweep(path, rings, 'wood', col, order)
def pole(a, b, r0, r1, n=10, seg=8, bow=.01, col=None, order=None, mat='wood'):        # a round trunk with the bark off, thinner toward one end
    a, b = V(a), V(b); d, s, u = basis(b - a); L = (b - a).length; col = col or rnd.choice(WOODS); bs, bu = rnd.uniform(-bow, bow) * L / 3, rnd.uniform(-bow, bow) * L / 3; path, rings = [], []; wob = [rnd.uniform(.96, 1.04) for _ in range(n)]
    for t in [0, .02 / L] + [i / seg for i in range(1, seg)] + [1 - .02 / L, 1]:
        e = .85 if t in (0, 1) else 1; k = math.sin(t * PI); c = a + d * (L * t) + s * (bs * k) + u * (bu * k); r = (r0 + (r1 - r0) * t) * e; path.append(c); rings.append([c + (s * math.cos(j / n * TAU) + u * math.sin(j / n * TAU)) * r * wob[j] * rnd.uniform(.98, 1.02) for j in range(n)])
    sweep(path, rings, mat, col, order)
def lash(c, axis, ra, rb, n=4, r=.026, up=V((0, 1, 0)), order=None, m=14, skew=0, p=3.2):       # n turns of rope round a joint. ra, rb: half sizes of what it goes round, sideways and up
    c = V(c); d, s, u = basis(V(axis), up); rows = n * 4 + 1; vs, fs, uv = [], [], []
    for i in range(rows):
        x = (i / 4 - n / 2) * r * 1.9; lift = r * (.55 + 1.1 * abs(math.sin(i / 4 * PI))) if 0 < i < rows - 1 else -.01
        for j in range(m):
            t = (j + .5) / m * TAU; cx, cy = math.cos(t), math.sin(t); q = (abs(cx) ** p + abs(cy) ** p) ** (-1 / p); vs.append(c + d * (x + skew * cx) + s * (cx * q * ra + cx * lift) + u * (cy * q * rb + cy * lift))
    for i in range(rows - 1):
        for j in range(m): k = (j + 1) % m; fs.append((i * m + j, (i + 1) * m + j, (i + 1) * m + k, i * m + k)); uv.append([(0, 0)] * 4)
    y = c.y; f = rnd.uniform(.85, 1.1); col = tuple(q * f for q in ROPE); add(vs, fs, uv, 'plain', col, min(max(.07 + y / 6, .02), .95) if order is None else order)
def rope(pts, r, n=5, order=None, col=ROPE):
    pts = [V(p) for p in pts]; rings = []
    for i, p in enumerate(pts): d, s, u = basis(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)], V((.3, .9, .2))); rings.append([p + (s * math.cos(j / n * TAU) + u * math.sin(j / n * TAU)) * r for j in range(n)])
    sweep(pts, rings, 'plain', col, order, 1)

def log(a, b, r0, r1=None, n=8, seg=2, col=None, bow=.012):
    if LOW: n, seg = 4, 1
    pole(a, b, r0, r1 or r0, n, seg, bow, col)
def beam(a, b, w, h=None, col=None, up=V((0, 1, 0)), seg=1):
    if LOW: board(a, b, w, h or w, up, col)
    else: timber(a, b, w, h, up, .008, seg, col or rnd.choice(WOODS))
def board(a, b, w, t, up=V((0, 1, 0)), col=None, mat='wood', twist=0):     # a split plank: six sides. w across, t thick along 'up'
    a, b = V(a), V(b); d, s, u = basis(b - a, V(up)); L = (b - a).length; col = col or rnd.choice(WOODS); q = twist * rnd.uniform(-1, 1); vs = []
    for p, k in ((a, -1), (b, 1)): vs += [p + s * (x * w / 2) + u * (y * t / 2 + k * q * x) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    u0, v0 = rnd.random(), rnd.random(); l, v = L / TU, w / TV; e = .05
    add(vs, [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (0, 1, 2, 3), (7, 6, 5, 4)], [[(u0, v0), (u0 + l, v0), (u0 + l, v0 + v), (u0, v0 + v)], [(u0, v0), (u0 + l, v0), (u0 + l, v0 + e), (u0, v0 + e)], [(u0, v0 + .3), (u0 + l, v0 + .3), (u0 + l, v0 + v + .3), (u0, v0 + v + .3)], [(u0, v0), (u0 + l, v0), (u0 + l, v0 + e), (u0, v0 + e)], [(u0, v0), (u0 + v, v0), (u0 + v, v0 + e), (u0, v0 + e)], [(u0, v0), (u0 + v, v0), (u0 + v, v0 + e), (u0, v0 + e)]], mat, col)
def flat(vs, fs, mat, col): add([V(v) for v in vs], fs, [[(0, 0)] * len(f) for f in fs], mat, col)
def spin(prof, n, mat, col, c=(0, 0, 0), a0=0, a1=TAU, wob=None):        # an outline (radius, height) turned round the upright axis
    full = a1 - a0 > TAU - .01; k = n if full else n + 1; m = len(prof); vs = []
    for i in range(k):
        a = a0 + (a1 - a0) * i / n
        for j, (r, y) in enumerate(prof): dr, dy = wob(a, j, r, y) if wob else (0, 0); vs.append((c[0] + (r + dr) * math.sin(a), c[1] + y + dy, c[2] + (r + dr) * math.cos(a)))
    flat(vs, [(i * m + j, (i + 1) % k * m + j, (i + 1) % k * m + j + 1, i * m + j + 1) for i in range(n) for j in range(m - 1)], mat, col)
def sheet(f, nu, nv, mat='snow', col=(1, 1, 1), flip=False):             # a surface from f(u, v), u and v from 0 to 1
    vs = [f(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]; w = nv + 1; fs = [(i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1) for i in range(nu) for j in range(nv)]
    flat(vs, [q[::-1] for q in fs] if flip else fs, mat, col)
def bumps(seed, k=5):                                                    # soft lumps from -1 to 1
    q = random.Random(seed); W = [(q.uniform(.5, 2.6), q.uniform(.5, 2.6), q.uniform(0, 9), q.uniform(.5, 1)) for _ in range(k)]; s = sum(w[3] for w in W) * .7
    return lambda x, y: sum(d * math.sin(a * x + c) * math.cos(b * y + c * 1.7) for a, b, c, d in W) / s

# ---------- a length of the log wall, 5.55 m. x out of the city is minus, heights are true heights, z runs along the wall ----------
BASE, FLOOR, PARA, EAVE, RIDGE, OUT, INN, LEN = 8.7, 11.6, 12.8, 14.15, 15.25, -1.5, 1.35, 5.55
def bay(name, seed, L=LEN, roof=True, hole=False, low=False):
    begin(name, seed, low); y, n = BASE, 0; h = L / 2; tone = random.Random(seed + 500); tones = [tone.choice(WOODS) for _ in range(99)]; roofs = [tone.choice(WOODS) for _ in range(99)]     # the near and the far shape take the same tints
    while y < PARA - .1:
        t = .012 if n % 2 else -.012
        if not (hole and y > 9.9): log((OUT + rnd.uniform(-.025, .025), y, -h - .13), (OUT + rnd.uniform(-.025, .025), y, h + .13), .188 + t, .188 - t, col=tones[n])
        if y < FLOOR - .2 and not low: log((INN, y, -h - .1), (INN, y, h + .1), .185, n=6, seg=1, col=tones[n + 30])
        if n % 2 and y < FLOOR:
            for e in (-h, h - .2):       # logs laid across tie the two faces together. Their ends stick out, cut with an axe
                log((OUT - .43 - rnd.uniform(0, .16), y + .172, e + .1), (1.72, y + .172, e + .1), .178, .17, seg=1, col=rnd.choice(WOODS))
        y += .345; n += 1
    if low: board((-.05, FLOOR - .05, -h), (-.05, FLOOR - .05, h), 2.9, .1)
    else:
        for i in range(8): x = OUT + .22 + i * .385; board((x, FLOOR - .035 + rnd.uniform(-.012, .012), -h), (x, FLOOR - .035, h), .36, .08)
    for e in (-h + .12, 0, h - .12):
        beam((OUT, FLOOR - .1 if hole else PARA - .32, e), (OUT, EAVE + .04, e), .19, .17); beam((INN, FLOOR - .1, e), (INN, EAVE + .04, e), .19, .17)
        if not hole and not low: beam((OUT + .02, EAVE - .5, e), (OUT + .02, EAVE - .03, e + (.42 if e <= 0 else -.42)), .1, .09); beam((INN, EAVE - .55, e), (INN, EAVE - .03, e + (.46 if e <= 0 else -.46)), .1, .09)
    if not hole: log((INN, FLOOR + .95, -h), (INN, FLOOR + .95, h), .065, n=6, seg=1)
    for x in (OUT, INN): log((x, EAVE, -h - .1), (x, EAVE, h + .1), .125, n=7)
    for e in (-h + .12, 0, h - .12): beam((OUT - .25, EAVE + .17, e), (INN + .25, EAVE + .17, e), .15, .14)
    if not roof:
        if not low: sheet(lambda u, v: (OUT - .1 + .2 * v, EAVE + .11 + .10 * math.sin(v * PI), -h + L * u), 8, 3)
        return
    mid, rise, half = (OUT + INN) / 2, RIDGE - EAVE, (INN - OUT) / 2 + .55; B = bumps(seed + 5); C = bumps(seed + 9); nb = 13
    for s in (-1, 1):
        if not low:
            for e in (-h + .12, 0, h - .12): beam((mid, RIDGE - .07, e), (mid + s * (half - .12), EAVE - .01, e), .11, .1)
        for i in range(3 if low else nb):
            k = 3 if low else nb; z = -h + (i + .5) * L / k; o = 0 if low else rnd.uniform(-.06, .2); q = 1 + o / half; board((mid + s * .02, RIDGE + .05, z), (mid + s * half * q, RIDGE + .05 - rise * q, z), L / k - (0 if low else .02), .05, col=rnd.choice(WOODS), twist=.012)
    if not low: log((mid, RIDGE + .1, -h - .12), (mid, RIDGE + .1, h + .12), .1, n=7)
    def snow(u, v):                      # one blanket over both slopes: thick in the middle, slipping off the edges here and there
        s = (v - .5) * 2; z = (u - .5) * 2; a = abs(s); edge = .99 + .07 * C(z * h, s * 3); x = mid + s * half * edge; y = RIDGE + .07 - rise * (math.sqrt(a * a * edge * edge + .012) - .0)
        t = (.25 + .10 * B(x * 1.1, z * h)) * (1 - a ** 7 * .75) * (1 - abs(z) ** 12 * .7) + .03
        if a > .6: t -= max(0, C(z * h * 1.3 + 4, s * 2) - .35) * .9 * (a - .6) / .4
        return (x, y + (t if 0 < u < 1 and 0 < v < 1 else -.03), z * (h + .02))
    sheet(snow, 5 if low else 14, 6 if low else 14)
for lo in (False, True):
    q = '~far' if lo else ''; bay('bayA' + q, 1, low=lo); bay('bayB' + q, 2, low=lo); bay('bayC' + q, 3, low=lo); bay('bayOpen' + q, 4, roof=False, low=lo); bay('bayHole' + q, 5, hole=True, low=lo); bay('bayEnd' + q, 6, L=3.25, roof=False, low=lo)
begin('wallLog', 11); log((-2.9, 0, 0), (2.9, 0, 0), .188, .18, col=(1.28, 1.28, 1.28), seg=3)

# ---------- towers. x = 0, z = 0 in the middle, y = 0 at the foot ----------
def tower(name, seed, s, h, G=0, low=False):
    begin(name, seed, low); st, r, gh = .44, .235, 4.4; H = s / 2; i = 0; n = 7
    while i * st < h:
        yy = i * st + .2; g = G and yy < gh; e = lambda: H + .38 + rnd.uniform(0, .17)
        for k in (-1, 1):
            log((-e(), yy, k * H), (e(), yy, k * H), r, r * .94, n, 1)
            if g:
                for q in (-1, 1): log((k * H, yy + st / 2, q * (G + .12)), (k * H, yy + st / 2, q * e()), r, r * .94, n, 1)
            else: log((k * H, yy + st / 2, -e()), (k * H, yy + st / 2, e()), r, r * .94, n, 1)
        if g and not low:
            for q in (-1, 1): log((-H, yy, q * (G + .2)), (H, yy, q * (G + .2)), r, r, 6, 1)
        i += 1
    o = s / 2 + .75
    if G and not low:
        for k in (-1, 1):
            for q in (-1, 1): beam((k * (H + .12), 0, q * (G + .08)), (k * (H + .12), gh, q * (G + .08)), .34, .3)
            beam((k * (H + .14), gh + .1, -G - .7), (k * (H + .14), gh + .1, G + .7), .42, .36)
    for k in (-1, 1):                    # the fighting platform hangs over the walls on the ends of its own beams
        for i in range(0 if low else 5): t = (i - 2) * s * .235; log((k * H * .6, h - .1, t), (k * (o + .12), h - .1, t), .13, n=6, seg=1); log((t, h - .32, k * H * .6), (t, h - .32, k * (o + .12)), .13, n=6, seg=1)
        if low: board((-o, h + .55, k * o), (o, h + .55, k * o), .14, 1.1); board((k * o, h + .55, -o), (k * o, h + .55, o), .14, 1.1)
        else:
            m = round(2 * o / .33)
            for i in range(m):
                t = -o + (i + .5) * 2 * o / m; top = h + 1.08 + rnd.uniform(-.07, .09); lo_ = h - .25 - rnd.uniform(0, .16)
                board((t, lo_, k * o), (t, top, k * o), 2 * o / m - .025, .07, (0, 0, 1)); board((k * o, lo_, t), (k * o, top, t), 2 * o / m - .025, .07, (1, 0, 0))
            for y in (.2, .86): beam((-o, h + y, k * (o - .09)), (o, h + y, k * (o - .09)), .13, .11); beam((k * (o - .09), h + y, -o), (k * (o - .09), h + y, o), .13, .11)
        for q in (-1, 1): beam((k * o * .96, h - .1, q * o * .96), (k * o * .96, h + 2.8, q * o * .96), .26, .26)
        if not low:
            beam((k * o * .96, h, 0), (k * o * .96, h + 2.8, 0), .2); beam((0, h, k * o * .96), (0, h + 2.8, k * o * .96), .2)
            for t in (-1, 0, 1):         # arrow slits in squared frames
                for a, b, up in (((k * (H + .16), h * .72 - .3, t * s * .3), (k * (H + .16), h * .72 + .3, t * s * .3), (1, 0, 0)), ((t * s * .3, h * .72 - .3, k * (H + .16)), (t * s * .3, h * .72 + .3, k * (H + .16)), (0, 0, 1))): board(a, b, .5, .2, up); q = V(up) * k * .07; board(V(a) + q + V((0, .07, 0)), V(b) + q - V((0, .07, 0)), .2, .12, up, BLACK, 'plain')
        log((-o - .1, h + 2.78, k * o * .96), (o + .1, h + 2.78, k * o * .96), .14, n=6, seg=1); log((k * o * .96, h + 2.78, -o - .1), (k * o * .96, h + 2.78, o + .1), .14, n=6, seg=1)
    board((-o, h + .03, 0), (o, h + .03, 0), 2 * o, .12)
    R, y0, hh = o + .5, h + 2.72, 3.8; rows = 1 if low else 7
    for d in range(4):                   # four slopes of overlapping split boards
        c, sn = math.cos(d * PI / 2), math.sin(d * PI / 2); W = lambda a, y, b: V((a * c + b * sn, y, b * c - a * sn))
        for j in range(rows):
            t0, t1 = j / rows, min(1, (j + 1.15) / rows); m = 1 if low else max(1, round((rows - j) * 2 * R / rows / .62))
            for i in range(m):
                e0, e1 = -1 + 2 * i / m, -1 + 2 * (i + 1) / m; z = rnd.uniform(-.05, .05) if not low else 0; w0, w1 = R * (1 - t0) + z * .5, R * (1 - t1); th = .07; f = .012
                p = [W(e0 * w0 + f, y0 + hh * t0 + th - z, w0 + .05), W(e1 * w0 - f, y0 + hh * t0 + th - z, w0 + .05), W(e1 * w1, y0 + hh * t1 + .02, w1), W(e0 * w1, y0 + hh * t1 + .02, w1)]; lo4 = [q - V((0, .09, 0)) for q in p]
                u0, v0 = rnd.random(), rnd.random(); L = math.hypot(R, hh) / rows / TU; add(p + lo4, [(0, 1, 2, 3), (4, 5, 1, 0), (5, 6, 2, 1), (7, 4, 0, 3)], [[(u0, v0), (u0, v0 + .6), (u0 + L, v0 + .6), (u0 + L, v0)]] * 4, 'wood', rnd.choice(WOODS))
    B, C = bumps(seed + 3), bumps(seed + 8); N = 16 if low else 48; M = 3 if low else 9
    def snow(u, v):
        a = u * TAU + PI / 4; k = 1 / max(abs(math.sin(a)), abs(math.cos(a))); x, z = math.sin(a) * k, math.cos(a) * k; ragged = .03 + .11 * max(0, C(x * 3, z * 3) + .25); t = ragged + (1 - ragged) * v; w = R * (1 - t); q = (.2 + .1 * B(x * 2.4 + v, z * 2.4)) * min(1, v * 6 + .12) * (1 - .45 * v)
        return (x * w * 1.01, y0 + hh * t + .04 + (q if v > 0 else -.03), z * w * 1.01)
    sheet(snow, N, M); 
    if not low: log((0, y0 + hh - .3, 0), (0, y0 + hh + .95, 0), .13, .05, 7, 1); flat([(0, y0 + hh + 1.25, 0), (.14, y0 + hh + 1.0, 0), (0, y0 + hh + 1.0, .14), (-.14, y0 + hh + 1.0, 0), (0, y0 + hh + 1.0, -.14), (0, y0 + hh + .78, 0)], [(0, 2, 1), (0, 3, 2), (0, 4, 3), (0, 1, 4), (5, 1, 2), (5, 2, 3), (5, 3, 4), (5, 4, 1)], 'plain', WOODS[1])
for lo in (False, True): q = '~far' if lo else ''; tower('tower' + q, 21, 6.2, 10, 0, lo); tower('gate' + q, 22, 7.6, 10, 1.75, lo)
def leaf(name, x, z, along, wide, high, out):        # a door leaf of upright planks with iron straps
    begin(name, 31) if name else None; n = round(wide / .33); P = lambda t, y, d=0: V((x + t, y, z + d)) if along else V((x + d, y, z + t)); up = (0, 0, 1) if along else (1, 0, 0)
    for i in range(n): t = -wide / 2 + (i + .5) * wide / n; board(P(t, .08), P(t, high - .06), wide / n - .015, .12, up)
    for y in (.5, high * .5, high - .5): board(P(-wide / 2, y, out * .08), P(wide / 2, y, out * .08), .12, .04, (0, 1, 0) if 0 else up, IRON, 'plain')
begin('leaves', 30); leaf(None, -3.3, 0, False, 3.34, 4.4, -1); board((-2.9, 2.2, -1.75), (-2.9, 2.2, 1.75), 4.4, .1, (1, 0, 0), BLACK, 'plain')
begin('leavesOpen', 31); [leaf(None, -4.9, q * 1.85, True, 1.75 * 1.8, 4.4, -q) for q in (-1, 1)]

# ---------- the bridge, where it stands: x from -52 to -23.6, deck at .3 ----------
begin('bridge', 41); X0, X1, HALF, Y = -52, -23.6, 2.6, .3; x = X0 + .2
while x < X1: e = rnd.uniform(-.1, .1); log((x, Y - .17, -HALF - .3 + e), (x + rnd.uniform(-.02, .02), Y - .17, HALF + .3 + e), .172, .165, 8, 1); x += .345
for z in (-HALF + .5, 0, HALF - .5): log((X0, Y - .5, z), (X1, Y - .5, z), .2, .19, 8, 6)
POSTS = [(-49, -1.14), (-45.4, -4.52), (-41.8, -7.73), (-38.2, -8.12), (-34.6, -7.55), (-31, -4.29), (-27.4, -.94)]      # x, and the ground there, measured in the page
for i, (x, g_) in enumerate(POSTS):
    for s in (-1, 1):
        z = s * (HALF - .2); log((x, g_ - 1.1, z + s * .25), (x, Y - .62, z), .21, .18, 8, 2)
        if i < 6 and POSTS[i + 1][1] < -3: n = POSTS[i + 1]; log((x, max(g_, n[1]) + .4, z + s * .18), (n[0], Y - .95, z + s * .05), .11, .1, 7, 1)
        if g_ < -3: lash((x, Y - .95, z + s * .06), (0, 1, 0), .24, .24, 4, .03, V((0, 0, 1)), m=10)
    log((x, Y - .74, -HALF - .35), (x, Y - .74, HALF + .35), .2, .19, 8, 1)
    if g_ < -1.5: log((x + .2, g_ + .4, -HALF + .1), (x + .2, Y - 1.1, HALF - .2), .1, .09, 7, 1); log((x - .2, g_ + .4, HALF - .1), (x - .2, Y - 1.1, -HALF + .2), .1, .09, 7, 1)
    if g_ < -6: log((x, g_ * .52, -HALF - .2), (x, g_ * .52, HALF + .2), .14, .13, 7, 1)
for s in (-1, 1):
    x = X0 + .6; z = s * HALF
    while x < X1: beam((x, Y - .2, z), (x, Y + 1.12, z), .17, .16); beam((x, Y + .62, z + s * .03), (x, Y - .05, z + s * .55), .08, .07); x += 2.6
    log((X0 + .3, Y + 1.0, z), (X1 - .3, Y + 1.0, z), .085, .08, 7, 7, bow=.03); log((X0 + .3, Y + .55, z - s * .1), (X1 - .3, Y + .55, z - s * .1), .06, .06, 6, 5, bow=.03)
    B = bumps(44 + s)
    def drift(u, v, s=s, B=B): x = X0 + .1 + (X1 - X0 - .2) * u; w = .62 + .3 * B(x * .9, 1); return (x, Y - .04 + (.17 + .06 * B(x * 1.7, 3)) * math.sin(v * PI) ** .7, s * (HALF + .24 - w * v))      # snow swept to the sides
    sheet(drift, 60, 4, flip=s > 0)

# ---------- wheeled shields, in the pieces they are put up from. They face along +x ----------
for k in range(3):
    begin('shieldPlank%d' % k, 51 + k); board((0, -1.1 - rnd.uniform(0, .05), 0), (0, 1.08 + rnd.uniform(-.03, .07), 0), .385, .085, (1, 0, 0), rnd.choice(WOODS), twist=.012)
    for y in (-.6, .62): spin([(.0, .03), (.03, .012), (.035, 0)], 6, 'plain', IRON, (.045, y, 0))
begin('shieldBar', 55); log((0, 0, -1.68), (0, 0, 1.68), .078, .07, 8, 2, DRY[0]); [lash((.03, 0, z), (0, 0, 1), .14, .1, 3, .02, m=8) for z in (-1.0, 1.0)]
begin('shieldProp', 56); log((0, 1.95, 0), (-1.2, .1, 0), .07, .065, 8, 2, DRY[1]); lash((-.04, 1.84, 0), (-.55, -.84, 0), .09, .1, 3, .018, m=8)
def wheel(c, R, w, spokes, solid=False, turn=0):       # axle along z
    c = V(c)
    if solid:                            # three planks pegged together and cut round
        for i, (a, b) in enumerate(((-1, -.36), (-.34, .34), (.36, 1))):
            o = [(math.cos(t), math.sin(t)) for t in [math.asin(a) + (math.asin(b) - math.asin(a)) * j / 6 for j in range(7)]]; p = [(x * R, y * R) for x, y in o] + [(-x * R, y * R) for x, y in o[::-1]]; ct, st = math.cos(turn), math.sin(turn); n = len(p); f = [V((x * ct - y * st, x * st + y * ct, 0)) for x, y in p]; u0 = rnd.random()
            add([c + q + V((0, 0, -w / 2)) for q in f] + [c + q + V((0, 0, w / 2)) for q in f], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)], [[(u0 + x / TU, i * .3 + y / TV) for x, y in p[::-1]], [(u0 + x / TU, i * .3 + y / TV) for x, y in p]] + [[(u0, 0), (u0 + .1, 0), (u0 + .1, .08), (u0, .08)]] * n, 'wood', rnd.choice(WOODS))
        beam(c + V((-R * .55, R * .12, w * .62)), c + V((R * .55, R * .12, w * .62)), .07, .05)
    else:
        m = 20; prof = [(R - .095, -w / 2), (R, -w / 2), (R, w / 2), (R - .095, w / 2)]; col = rnd.choice(DRY); vs = []; fs = []; uv = []
        for i in range(m + 1):
            a = i / m * TAU; vs += [c + V((math.cos(a) * r, math.sin(a) * r, z)) for r, z in prof]
        for i in range(m):
            for j in range(4): k = (j + 1) % 4; fs.append((i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + k, i * 4 + k)); uv.append([(i * .1, j * .1), (i * .1 + .1, j * .1), (i * .1 + .1, j * .1 + .09), (i * .1, j * .1 + .09)])
        add(vs, fs, uv, 'wood', col)
        for i in range(spokes): a = turn + i / spokes * TAU; d = V((math.cos(a), math.sin(a), 0)); board(c + d * .08, c + d * (R - .05), .07, .05, (0, 0, 1), rnd.choice(DRY))
    log(c - V((0, 0, w * 1.6)), c + V((0, 0, w * 1.6)), .12 if not solid else .07, .1 if not solid else .07, 8, 1, DRY[0])
begin('shieldWheel', 57); wheel((0, 0, 0), .37, .1, 0, True, .4)

# ---------- ladders, 8.4 m, lying along x ----------
begin('ladder', 61)
for s in (-1, 1): log((-4.2, 0, s * .29), (4.2, 0, s * .26), .068, .052, 7, 3, PALE[0], .02)
for i in range(17):
    x = -3.9 + i * .49; log((x, .01, -.37), (x + rnd.uniform(-.03, .03), .01, .36), .037, .034, 6, 1, rnd.choice(PALE), 0)
    if i % 2 == 0: [lash((x, .005, s * .278), (0, 0, 1), .055, .075, 2, .015, m=7) for s in (-1, 1)]

# ---------- felt tents. The door looks along +z ----------
TIE = (.50, .43, .33)                  # pale hair rope: dark thin lines on white felt break into dots from afar
def patch(f, pts, mat, col, lift=.02):   # a flat shape sewn on a surface given by f(u, v)
    vs = [f(u, v, lift) for u, v in pts]; n = len(vs); c = [sum(p[k] for p in vs) / n for k in range(3)]; flat(vs + [c], [(i, (i + 1) % n, n) for i in range(n)], mat, col)
def tent(name, seed, R, wall, crown, rc, dw, dh, chief):
    begin(name, seed); B = bumps(seed); n = 48 if chief else 32; ribs = n / 2; dang = math.asin((dw / 2 + .12) / R)
    W = [(R * 1.03, 0), (R * 1.005, .25), (R, wall * .5), (R * 1.012, wall * .8), (R, wall)]; k = [.97, 1, .99, .96, .93]
    wob = lambda a, j, r, y: (.014 * R * B(a * 2.2, y * 1.6) * (.4 if j == 4 else 1), 0)
    for q in range(4): c = k[q]; spin(W[q:q + 2], n, 'felt', (c, c * .985, c * .95), wob=lambda a, j, r, y, q=q: wob(a, j + q, r, y))
    P = [(R * 1.045, wall - .2), (R * 1.035, wall - .02), (R * .84, wall + (crown - wall) * .30), (R * .6, wall + (crown - wall) * .60), (R * .38, wall + (crown - wall) * .84), (rc, crown)]   # the roof felts hang over the wall, and sag between the poles
    def sag(a, j, r, y): e = .5 + .5 * math.cos(a * ribs); return (.0 if j else .012 * B(a * 5, 1)), ((-.016 * R * (1 - e) if 1 < j < 5 else 0) + (.06 * B(a * 3, 4) if j == 0 else 0))
    for q in range(5): c = (.99, .98, .95, .88, .72)[q]; spin(P[q:q + 2], n, 'felt', (c, c * .98, c * .94), wob=lambda a, j, r, y, q=q: sag(a, j + q, r, y))
    at = lambda u, v, l=0: (lambda i, f: (lambda r, y: (math.sin(u) * (r + l), y + l * 1.1, math.cos(u) * (r + l)))(P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f))(min(4, int(v)), v - min(4, int(v)))
    wl = lambda u, y, l=0: (math.sin(u) * (R * 1.012 + l), y, math.cos(u) * (R * 1.012 + l))
    for y in ((.3, .52, .74) if chief else (.34, .68)):     # ropes round the wall, leaving the doorway free
        rope([wl(dang + (TAU - 2 * dang) * i / n, wall * y + .012 * math.sin(i * 2.1), .025) for i in range(0, n + 1, 1 if chief else 2)], .034 if chief else .026, 4, None, TIE)
    m = 16 if chief else 10
    for i in range(m):                   # ropes over the roof, crossing each other, tied to the ropes of the wall
        a = (i + .5) / m * TAU; d = TAU / m * .8
        for s in (-1, 1):
            if chief or s > 0 or i % 2: rope([at(a + s * d * (1 - v / 5) - s * d * .5, v, .035) for v in (4.7, 3.5, 2, 1, .05)] + ([wl(a + s * d * .5, wall * .7, .03)] if abs((a + s * d * .5 + PI) % TAU - PI) > dang + .05 else []), .032 if chief else .025, 4, None, TIE)
    spin([(rc + .02, crown - .05), (rc + .05, crown + .1), (rc - .01, crown + (.55 if chief else .34)), (rc - .07, crown + (.55 if chief else .34)), (rc - .09, crown - .1)], 20, 'plain', RED if chief else SOOT)    # the collar that serves as a chimney
    spin([(.001, crown + .02), (rc - .04, crown + .02)][::-1], 16, 'plain', BLACK)
    for i in range(3): a = i * PI / 3 + .2; rope([(math.cos(a) * rc * .95, crown + .2, math.sin(a) * rc * .95), (0, crown + .34, 0), (-math.cos(a) * rc * .95, crown + .2, -math.sin(a) * rc * .95)], .022, 4, None, DRY[1])
    if chief:                            # sewn patterns, as Rubruck describes round the collar and the door
        for i in range(24): a = (i + .5) / 24 * TAU; w = PI / 24; patch(at, [(a - w * .8, 4.25), (a, 3.9), (a + w * .8, 4.25), (a, 4.7)], 'plain', (RED, BLUE)[i % 2], .03)
        spin([(R * 1.06, wall - .26), (R * 1.055, wall - .08)], n, 'plain', RED); N = 40
        for i in range(N):
            a = (i + .5) / N * TAU; w = PI / N
            if abs((a + PI) % TAU - PI) > dang + .03: patch(wl, [(a - w * .8, wall * .87), (a, wall * .815), (a + w * .8, wall * .87), (a, wall * .925)][::1], 'plain', (OCHRE, BLUE)[i % 2], .045)
    else: spin([(R * 1.055, wall - .13), (R * 1.05, wall - .05)], n, 'plain', rnd.choice([RED, BLUE, (.16, .10, .06)]))
    z = R * 1.0; col = RED if chief else (.25, .085, .045)
    for s in (-1, 1): beam((s * (dw / 2 + .08), 0, z + .03), (s * (dw / 2 + .08), dh + .16, z + .0), .17, .26, DRY[0])
    beam((-dw / 2 - .3, dh + .2, z), (dw / 2 + .3, dh + .2, z), .18, .3, DRY[0]); beam((-dw / 2, .09, z + .04), (dw / 2, .09, z + .04), .16, .24, DRY[1])
    sheet(lambda u, v: ((u - .5) * dw, .16 + (dh + .02) * v, z + .09 + .03 * math.sin(u * 9) * (1 - v)), 8, 5, 'plain', col)    # a quilted felt curtain
    for i in range(3 if chief else 2):
        for j in range(4 if chief else 3): cx, cy, q = ((i + .5) / (3 if chief else 2) - .5) * dw * .9, .16 + (j + .5) / (4 if chief else 3) * dh, .2 if chief else .15; flat([(cx - q, cy, z + .135), (cx, cy - q * 1.25, z + .135), (cx + q, cy, z + .135), (cx, cy + q * 1.25, z + .135)], [(0, 1, 2, 3)], 'plain', OCHRE if (i + j) % 2 else CREAM)
    for s in (-1, 1): flat([(s * dw * .5, .18, z + .13), (s * dw * .44, .18, z + .13), (s * dw * .44, dh + .1, z + .13), (s * dw * .5, dh + .1, z + .13)], [(0, 1, 2, 3)], 'plain', OCHRE)
    def berm(u, v): a = dang + .28 + (TAU - 2 * dang - .56) * u; e = min(1, u * 9, (1 - u) * 9); h = (.42 + .16 * B(a * 2, 7)) * e; return (math.sin(a) * (R * .99 + v * 1.25 * e + .02), .1 + h * (1 - v) ** 1.6 * 1.25 - .28 * v, math.cos(a) * (R * .99 + v * 1.25 * e + .02))      # snow banked against the foot
    sheet(berm, n, 4, flip=True)
tent('tentA', 71, 2.8, 1.75, 3.2, .52, 1.15, 1.62, False); tent('tentB', 72, 2.8, 1.85, 3.35, .56, 1.15, 1.7, False); tent('tentChief', 73, 5.4, 3.15, 5.75, 1.0, 2.0, 2.75, True)

# ---------- carts: shafts forward along +x ----------
def cart(name, seed, big):
    begin(name, seed)
    for s in (-1, 1): wheel((0, .74, s * 1.0), .74, .09, 10, False, rnd.uniform(0, 1)); log((-1.45, .97, s * .62), (2.95, .42 if big else .3, s * .5), .075, .05, 8, 4, DRY[1], .02)
    log((0, .74, -1.12), (0, .74, 1.12), .085, .08, 8, 1, DRY[1])
    for i in range(8): x = -1.35 + i * .36; board((x, 1.05, -.76), (x, 1.05, .76), .32, .05, col=rnd.choice(DRY))
    for x in (-1.45, 1.25): beam((x, 1.02, -.8), (x, 1.02, .8), .1)
    if big:                              # a wicker chest under black greased felt, rounded on top, with sewn bands (Rubruck)
        o = [(-.66, 1.08), (-.68, 1.75), (-.60, 2.02), (-.36, 2.2), (0, 2.27), (.36, 2.2), (.60, 2.02), (.68, 1.75), (.66, 1.08)]; X = [-1.28, -1.24, -.65, 0, .62, 1.06, 1.1]; B = bumps(seed); m = len(o)
        vs = [(x, y + (.02 * B(x * 3, z * 3) if 0 < i < 6 else -.05), z * (1 if 0 < i < 6 else .94)) for i, x in enumerate(X) for z, y in o]
        flat(vs, [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(6) for j in range(m - 1)] + [tuple(range(m)), tuple(6 * m + j for j in range(m))[::-1]], 'plain', (.055, .048, .044))
        band = lambda s, y0, y1, c, l: flat([(-1.25, y0, s * l), (1.07, y0, s * l), (1.07, y1, s * l), (-1.25, y1, s * l)], [(0, 1, 2, 3)], 'plain', c)
        for s in (-1, 1):
            band(s, 1.62, 1.72, RED, .715); band(s, 1.2, 1.28, RED, .70)
            for i in range(6): x = -1.05 + i * .38; flat([(x - .15, 1.45, s * .715), (x, 1.31, s * .715), (x + .15, 1.45, s * .715), (x, 1.59, s * .715)], [(0, 1, 2, 3)], 'plain', (OCHRE, CREAM)[i % 2])
        for x in (-.8, .6): rope([(x, y + .03 if 0 < j < 8 else y, z * 1.07) for j, (z, y) in enumerate(o)], .024, 5)
        sheet(lambda u, v: (-1.22 + 2.26 * u, 2.27 - 1.05 * abs(v - .5) ** 2 * 1.2 + (.19 + .05 * B(u * 5, v * 4)) * max(0, math.sin(u * PI) * math.sin(v * PI)) ** .35 - .03, (v - .5) * 1.02), 9, 7, flip=True)
    else:
        for i, (x, z, y, c) in enumerate([(-.95, -.3, 1.36, 0), (-.95, .33, 1.34, 1), (-.3, -.32, 1.37, 2), (-.3, .3, 1.35, 0), (.35, -.28, 1.35, 1), (.35, .34, 1.36, 2), (.95, 0, 1.32, 0), (-.6, 0, 1.8, 1), (.05, .05, 1.8, 2)]):    # sacks and rolled felt
            col = [(.42, .34, .23), (.33, .27, .2), (.5, .45, .36)][c]; L = .3
            if c == 2: pole((x, y, z - .32), (x, y, z + .32), .24, .24, 9, 2, .0, col, None, 'plain')
            else: spin([(.001, -.27), (.2, -.27), (.3, -.12), (.29, .08), (.17, .25), (.06, .3), (.1, .4), (.001, .38)], 9, 'plain', col, (x, y, z), wob=lambda a, j, r, y_, i=i: (.03 * math.sin(a * 2 + i) if r > .1 else 0, 0))
        for s in (-1, 1):
            log((-1.4, 1.5, s * .74), (1.2, 1.5, s * .74), .035, .035, 6, 1, DRY[0])
            for x in (-1.35, -.5, .35, 1.15): log((x, 1.02, s * .74), (x, 1.56, s * .74), .035, .03, 6, 1, DRY[0])
cart('cart', 81, False); cart('chestCart', 82, True)
begin('standard', 91); TOP = 7.5; log((0, -1.1, 0), (0, TOP, 0), .1, .07, 8, 4, (.42, .24, .14), .01)     # horse hair hung round a gilded ring
spin([(.08, TOP - 1.12), (.38, TOP - 1.1), (.44, TOP - .98), (.38, TOP - .86), (.1, TOP - .7)], 16, 'gold', (1, 1, 1)); spin([(.08, TOP - .1), (.15, TOP), (.07, TOP + .12), (.1, TOP + .24), (.03, TOP + .4), (.11, TOP + .55), (.004, TOP + 1.0)], 10, 'gold', (1, 1, 1))
for i in range(22): a = i / 22 * TAU; q = rnd.uniform(.86, 1.14); L = rnd.uniform(1.5, 1.95); pole((math.cos(a) * .33, TOP - 1.08, math.sin(a) * .33), (math.cos(a + .1) * .43 * q, TOP - 1.05 - L, math.sin(a + .1) * .43 * q), .065, .02, 5, 2, .06, (.045, .034, .028), None, 'plain')

# ---------- into one Blender mesh, a row of pieces 30 m apart ----------
MATS = ['wood', 'plain', 'felt', 'snow', 'gold']; SH = {p: V(((i % 8) * 60, 0, (i // 8) * 60)) for i, p in enumerate(PARTS)}
me = bpy.data.meshes.new('timber'); P = [None] * len(verts)
for f, i in zip(faces, info):
    for v in f: q = V(verts[v]) + SH[i[0]]; P[v] = (q.x, -q.z, q.y)
me.from_pydata(P, [], faces); [me.materials.append(bpy.data.materials.new(m)) for m in MATS]
uv = me.uv_layers.new(name='grain'); uv.data.foreach_set('uv', [c for u in uvs for q in u for c in q]); me.polygons.foreach_set('material_index', [MATS.index(i[1]) for i in info])
A = {n: me.attributes.new(n, t, 'FACE') for n, t in (('part', 'INT'), ('cr', 'FLOAT'), ('cg', 'FLOAT'), ('cb', 'FLOAT'))}
A['part'].data.foreach_set('value', [PARTS.index(i[0]) for i in info]); [A[n].data.foreach_set('value', [i[2][k] for i in info]) for k, n in enumerate(('cr', 'cg', 'cb'))]
me.update(); OPEN = {'snow', 'felt'}; bm = bmesh.new(); bm.from_mesh(me); seen = set(); bm.faces.ensure_lookup_table(); closed = []
for f in bm.faces:                       # closed pieces get their outside found for them; open sheets are turned to face up or outward below
    if f.index in seen: continue
    todo, isl = [f], []; seen.add(f.index)
    while todo:
        q = todo.pop(); isl.append(q)
        for e in q.edges:
            for w in e.link_faces:
                if w.index not in seen: seen.add(w.index); todo.append(w)
    if all(len(e.link_faces) == 2 for q in isl for e in q.edges): closed.append(isl)
bmesh.ops.recalc_face_normals(bm, faces=[f for i in closed for f in i]); inside = 0
for isl in closed:                       # a piece turned inside out has a negative volume
    o = isl[0].verts[0].co; vol = sum((q.verts[0].co - o).dot((q.verts[j].co - o).cross(q.verts[j + 1].co - o)) for q in isl for j in range(1, len(q.verts) - 1))
    if vol < 0: inside += 1; [q.normal_flip() for q in isl]
print('pieces', len(closed), 'were inside out', inside); closed = [f for i in closed for f in i]; shut = {f.index for f in closed}; ix = {p: SH[p] for p in PARTS}; lay = bm.faces.layers.int['part']
for f in bm.faces:
    if f.index in shut: continue
    f.normal_update(); c = f.calc_center_median(); n = f.normal; s = SH[PARTS[f[lay]]]; x, z = c.x - s.x, -c.y - s.z; out = n.x * x - n.y * z
    m = MATS[f.material_index]
    if m == 'snow' and n.z < 0 or m in ('felt', 'gold') and out + n.z * .7 < 0 or m == 'plain' and ((n.z < 0) if abs(n.z) > .9 else PARTS[f[lay]].startswith(('tent', 'shield')) and out + n.z * .7 < 0 or 'Cart' in PARTS[f[lay]] and -n.y * z < 0 and abs(n.y) > .5): f.normal_flip()
bm.to_mesh(me); bm.free()
ob = bpy.data.objects.new('timber', me); scene.collection.objects.link(ob); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(48)); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
# soft corner shade, kept in the points themselves. No sun in it, because the sun moves in the story
ca = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ca; scene.render.engine = 'CYCLES'; scene.cycles.samples = 48; scene.cycles.use_denoising = False
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d_, 'use', True) for d_ in pr.devices]; scene.cycles.device = 'GPU'
except Exception as e: print('processor bake:', e)
scene.world = bpy.data.worlds.new('w'); scene.world.light_settings.distance = .9; scene.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')

# ---------- pack for the page ----------
def get(c, a, n, t=np.float32): z = np.empty(len(c) * n, t); c.foreach_get(a, z); return z.reshape(-1, n)
b64 = lambda a: base64.b64encode(a.tobytes()).decode(); fine = lambda a, bits: (np.round(a * (2 ** bits - 1)).astype(np.uint32) << (16 - bits)).astype(np.uint16)
me.calc_loop_triangles(); co, vi, no = get(me.vertices, 'co', 3), get(me.loops, 'vertex_index', 1, np.int32)[:, 0], get(me.corner_normals, 'vector', 3); tri, tp = get(me.loop_triangles, 'loops', 3, np.int32), get(me.loop_triangles, 'polygon_index', 1, np.int32)[:, 0]
at = {n: get(me.attributes[n].data, 'value', 1, np.int32 if n == 'part' else np.float32)[:, 0] for n in ('part', 'cr', 'cg', 'cb')}; mi = get(me.polygons, 'material_index', 1, np.int32)[:, 0]; few = [i for i, p in enumerate(PARTS) if p.startswith(('shield', 'ladder', 'bridge', 'tower', 'gate', 'leaves', 'standard'))]; mi[np.isin(at['part'], few) & (mi == 1)] = 0; U = get(me.uv_layers['grain'].data, 'uv', 2); ao = get(me.color_attributes['ao'].data, 'color', 4)[:, 0]
print('shade from', ao.min(), 'to', ao.max(), 'average', ao.mean()); pos, nor = co[vi][:, [0, 2, 1]] * [1, 1, -1], no[:, [0, 2, 1]] * [1, 1, -1]; lp = np.repeat(np.arange(len(me.polygons)), get(me.polygons, 'loop_total', 1, np.int32)[:, 0])
rgb = np.clip(np.stack([at['cr'], at['cg'], at['cb']], 1)[lp] * (.3 + .7 * np.clip(ao[vi], 0, 1) ** 1.1)[:, None], 0, 1.6); out = {'meshes':[]}; count = {}
for pi, pn in enumerate(PARTS):
    for k, mn in enumerate(MATS):
        T_ = tri[(at['part'][tp] == pi) & (mi[tp] == k)].ravel()
        if not len(T_): continue
        p = pos[T_] - np.array(SH[pn])[None]; lo, hi = p.min(0), p.max(0) + 1e-6; c = [fine((p - lo) / (hi - lo), 13), (np.round(np.clip(nor[T_], -1, 1) * 127) * 256).astype(np.int16).view(np.uint16)]; d = {'part':pn, 'mat':mn}
        if mn in ('wood', 'plain', 'felt'): c.append((np.round(np.sqrt(rgb[T_] / 1.6) * 127) * 512).astype(np.uint16))
        if mn == 'wood': u = U[T_] % 64; ul, uh = u.min(0), u.max(0) + 1e-6; c.append(fine((u - ul) / (uh - ul), 12)); d.update(uvlo=ul.tolist(), uvsize=(uh - ul).tolist())
        rows, one, inv = np.unique(np.concatenate(c, 1), axis=0, return_index=True, return_inverse=True); o_ = np.argsort(one); rows = rows[o_]; back = np.empty(len(o_), int); back[o_] = np.arange(len(o_)); ix = back[inv.ravel()]; assert len(rows) < 65536
        d.update(n=len(rows), lo=lo.tolist(), size=(hi - lo).tolist(), v=b64(rows.T.astype('<u2')), i=b64(np.diff(ix, prepend=0).astype(np.int64).astype(np.uint16))); out['meshes'].append(d); count[pn] = count.get(pn, 0) + len(T_) // 3
print(count, 'all', sum(count.values())); p = os.path.join(ROOT, 'textures', 'timber-model.js'); open(p, 'w').write('// made by blender/timber.py, do not edit by hand\nwindow.TIMBER_MODEL = ' + json.dumps(out) + ';\n'); print('MB', os.path.getsize(p) / 1e6)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'blender', 'timber.blend'), compress=True)
