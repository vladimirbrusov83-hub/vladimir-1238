# Builds the Golden Gate in Blender and packs it for the page.
# Run from the project folder:  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P blender/gate.py
# Writes blender/gate.blend (to look at, not kept in git), textures/gate-model.js and the lighter gate-model-small.js for phones.
# Same measurements as js/gate.js. Coordinates here are the page's: x east, y up, z south, 1 = 1 metre.
import bpy, bmesh, math, os, json, base64, random
import numpy as np
from mathutils import Vector
PI, TAU = math.pi, math.pi * 2
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TILE, COURSE, NT, NAO = 7.36, .46, 2048, 2048
X0, X1, HALF, A, DECK, H, SPRING = -12.5, 5.0, 7.1, 2.75, 16.75, 16.3, 11.25
CX, D = (X0 + X1) / 2, X1 - X0
rnd = random.Random(1164)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
B = lambda p: (p[0], -p[2], p[1])      # page -> Blender
parts = []                             # finished pieces: (object, material, uv mode)

# ---------- helpers ----------
def mesh(verts, faces):
    me = bpy.data.meshes.new('m'); me.from_pydata([B(v) for v in verts], [], faces); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('o', me); scene.collection.objects.link(o); return o
def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o
def cut(o, tools, op='DIFFERENCE'):
    for c in tools:
        m = o.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.solver = 'EXACT'; m.object = c; apply(o); bpy.data.objects.remove(c)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008)
    bmesh.ops.dissolve_limit(bm, angle_limit=.005, verts=bm.verts, edges=bm.edges); bm.to_mesh(o.data); bm.free(); return o
def done(o, mat, mode='box', bevel=.03, seg=1, tint=None, angle=40):
    if bevel:
        m = o.modifiers.new('bv', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(angle); m.use_clamp_overlap = True; m.miter_outer = 'MITER_ARC' if seg > 1 else 'MITER_SHARP'
    apply(o); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(50))
    w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 80; apply(o)
    parts.append((o, mat, mode, 1 if tint is None else tint)); return o
def world(f, p):                       # f = (x, y, z, ry): a wall's own frame, +z pointing out of the wall
    x, y, z, r = f; c, s = math.cos(r), math.sin(r); return (x + p[0] * c + p[2] * s, y + p[1], z - p[0] * s + p[2] * c)
def prism(f, shape, z0, z1, k=1):      # a flat outline pushed from depth z0 to z1
    n = len(shape); v = [world(f, (a, b, z0)) for a, b in shape] + [world(f, (a, b, z1)) for a, b in shape]
    return mesh(v, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
def arc(cx, cy, r, a0, a1, n): return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def slit(w, h, cx=0, y=0, n=8): return [(cx - w / 2, y), (cx + w / 2, y)] + arc(cx, y + h - w / 2, w / 2, 0, PI, n)
def hoop(wo, ho, wi, hi, cx=0, y=0, n=10): return [(cx + wi / 2, y), (cx + wo / 2, y)] + arc(cx, y + ho - wo / 2, wo / 2, 0, PI, n) + [(cx - wo / 2, y), (cx - wi / 2, y)] + arc(cx, y + hi - wi / 2, wi / 2, PI, 0, n)
def box(f, x0, x1, y0, y1, z0, z1): return prism(f, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1)
def stack(f, hx, hz, prof):            # square rings on top of each other: cornices, caps, plinths
    v, fc = [], []
    for o, y in prof: v += [world(f, (a * (hx + o), y, b * (hz + o))) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(len(prof) - 1): fc += [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for j in range(4)]
    return mesh(v, [(0, 1, 2, 3), tuple(len(v) - 4 + j for j in range(4))] + fc)
def lathe(x, y, z, prof, n):
    v, fc = [], []; m = len(prof)
    for r, h in prof: v += [(x + r * math.sin(i / n * TAU), y + h, z + r * math.cos(i / n * TAU)) for i in range(n)]
    for i in range(m - 1): fc += [(i * n + j, i * n + (j + 1) % n, i * n + n + (j + 1) % n, i * n + n + j) for j in range(n)]
    return mesh(v, [tuple(range(n)), tuple(range((m - 1) * n, m * n))] + fc)
W0 = (0, 0, 0, 0)
WEST, EAST = (X0, 0, 0, -PI / 2), (X1, 0, 0, PI / 2)
shade = lambda: rnd.uniform(.86, 1.04)
def voussoirs(f, a, spring, depth, n, proud, back, mat='stone'):      # the wedge stones of an arch, each one separate
    for i in range(n):
        t0, t1 = PI * i / n, PI * (i + 1) / n; d = depth + (.07 if i % 2 else 0); pr = proud + rnd.uniform(0, .015); q = .035
        ring = lambda k: arc(0, spring, a - .012 + k, t0 + k / a, t1 - k / a, 4) + arc(0, spring, a + d - k, t1 - k / (a + d), t0 + k / (a + d), 4)
        v, m = [world(f, (x_, y_, z_)) for k, z_ in ((0, -back), (0, pr - .012), (q, pr)) for x_, y_ in ring(k)], 10   # wide, shallow joints: deep narrow ones break into dots from afar
        done(mesh(v, [tuple(range(m))[::-1], tuple(range(2 * m, 3 * m))] + [(l * m + e, l * m + (e + 1) % m, l * m + m + (e + 1) % m, l * m + m + e) for l in (0, 1) for e in range(m)]), 'trim', bevel=0, tint=shade())
def window(f, body, w, h, y, cx=0, depth=.5, splay=.16):    # splayed opening with a dark back
    body.append(prism(f, slit(w + splay * 2, h + splay * 1.6, cx, y - splay * .6), -.13, .6)); body.append(prism(f, slit(w, h, cx, y), -depth, .5))
    done(prism(f, slit(w + .1, h + .1, cx, y - .05), -depth - .06, -depth + .05), 'dark', bevel=0)

# ---------- the stone block ----------
body = box(W0, X0, X1, -.6, 16.1, -HALF, HALF)
outline = lambda a, s: [(-a, -2), (a, -2)] + arc(0, s, a, 0, PI, 28)
tools, x = [prism((0, 0, 0, PI / 2), outline(A, SPRING), X0 - 1, X1 + 1)], X0
ribs = []
for i, t in enumerate([1.7, 1.3, 1.3, 1.3, 1.3, 3.6, 1.3, 1.3, 1.3, 1.3, 1.8]):
    if i % 2: tools.append(prism((0, 0, 0, PI / 2), outline(A + .42, SPRING), x, x + t))
    else: ribs.append((x, x + t))
    x += t
for s in (-1, 1):
    for i, h in enumerate([13.6] * 5 if s < 0 else [13.6, 12.4, 11.2, 10.2, 13.6]):
        c = X0 + 2.15 + i * 3.3; tools.append(prism(W0, [(c - 1, -2), (c + 1, -2)] + arc(c, h - 1, 1, 0, PI, 12), *((-HALF - 1, -HALF + .85) if s < 0 else (HALF - .85, HALF + 1))))
S_IN = (X0 + 7.2, 0, A + .42, PI)      # the south wall of the passage, seen from inside
tools.append(prism(S_IN, slit(1.15, 2.1, 0, 8.9), -.7, .5)); done(prism(S_IN, slit(1.25, 2.2, 0, 8.85), -.75, -.66), 'dark', bevel=0)
window((X0, 0, 5.1, -PI / 2), tools, .4, 1.2, 13.1)
cut(body, tools); done(body, 'stone', 'passage', .045, angle=35)
for f in (WEST, EAST): voussoirs(f, A, SPRING, .78, 19, .07, .35)
done(prism(S_IN, hoop(1.55, 2.32, 1.15, 2.1, 0, 8.9), -.1, .05), 'trim', bevel=.02)
for a, b in ribs:                       # moulded stones the arches spring from
    for s in (-1, 1): done(stack(((a + b) / 2, 0, s * (A + .1), 0), (b - a) / 2, .1, [(0, 10.93), (.035, 10.98), (.035, 11.04), (.1, 11.12), (.1, 11.24), (.08, 11.27)]), 'trim', bevel=.012, tint=shade())
done(stack((CX, 0, 0, 0), D / 2, HALF, [(-.3, 15.7), (-.01, 15.76), (.09, 15.92), (.09, 16.03), (.26, 16.25), (.28, 16.34), (-.3, 16.34)]), 'trim', 'box', .014)
done(stack((CX, 0, 0, 0), D / 2, HALF, [(.28, 16.3), (.28, DECK)]), 'stone', 'box', .02)
# the smaller arch the leaves close against
F = (X0 + 3.0, 0, 0, -PI / 2); d = -.85
sm = box(F, -A - .4, A + .4, -.6, 8.3, d, 0); cut(sm, [prism(F, outline(A - .45, 5.1), -2, 1)]); done(sm, 'stone', 'small', .035, angle=35)
voussoirs(F, A - .45, 5.1, .55, 15, .06, .3)
done(stack((X0 + 3.42, 0, 0, 0), .43, A, [(0, 8.1), (.05, 8.16), (.05, 8.24), (.1, 8.3), (.1, 8.42)]), 'trim', bevel=.012)
# battlements
def par(L, f):
    done(box(f, -L / 2, L / 2, -.02, .85, -.25, .25), 'stone', bevel=.03); n = round(L / 2.45); st = L / n
    for i in range(n + 1):
        w = .95 if i in (0, n) else 1.55; c = -L / 2 + i * st + (w / 2 if i == 0 else -w / 2 if i == n else 0); q = rnd.uniform(-.012, .012)
        done(box(f, c - w / 2, c + w / 2, .83, 1.92, -.25, .25), 'stone', bevel=.04)
        done(stack((*world(f, (c, 0, 0)), f[3]), w / 2, .25, [(-.02, 1.9), (.05, 1.9), (.065, 1.93), (.065, 1.985), (-.06, 2.05 + q)]), 'trim', bevel=.014, tint=shade())
par(HALF * 2 + .5, (X0 + .02, DECK, 0, PI / 2)); par(HALF * 2 + .5, (X1 - .02, DECK, 0, PI / 2)); par(D + .1, (CX, DECK, HALF, 0)); par(D + .1, (CX, DECK, -HALF, 0))

# ---------- the church on the deck ----------
cx, w, dd, h, R, DH = -1.7, 9.7, 8.4, 4.3, 2.15, 3.6; cuts = [-.5, -.19, .19, .5]
def gable(W, lo): return [(-W / 2, lo), (W / 2, lo)] + [p for i in (3, 2, 1) for p in arc((cuts[i] + cuts[i - 1]) / 2 * W, h, (cuts[i] - cuts[i - 1]) / 2 * W - .0005, 0, PI, 16)]
nave = prism((cx, DECK, 0, PI / 2), gable(w, -.05), -dd / 2, dd / 2); cut(nave, [prism((cx, DECK, 0, 0), gable(dd, -.06), -w / 2 + .001, w / 2 - .001)], 'UNION')
holes = []
def face(W, f, portal):
    for i, c in enumerate(cuts):
        p = c * W * (1 if i % 3 else .965); o = box(f, p - .25, p + .25, -.02, h - .24, -.1, .1); done(o, 'trim', bevel=.02)
        done(prism(f, arc(p, 0, .12, 0, TAU, 12)[:-1], 0, .01) if 0 else lathe(*world(f, (p, 0, .12)), [(.17, 0), (.17, .12), (.15, .17), (.115, .22), (.115, h - .46), (.14, h - .43), (.14, h - .38), (.12, h - .34), (.2, h - .22)], 14), 'trim', bevel=0)
        done(stack((*world(f, (p, 0, .06)), f[3]), .22, .16, [(0, h - .25), (.05, h - .2), (.05, h - .14), (.11, h - .06), (.11, h + .03)]), 'trim', bevel=.01)
    for i in range(3):
        a, b = cuts[i] * W, cuts[i + 1] * W; r, m = (b - a) / 2, (a + b) / 2; ring = lambda ro, ri: arc(m, h, ro, 0, PI, 22) + arc(m, h, ri, PI, 0, 22)
        done(prism(f, ring(r + .03, r - .15), -.1, .24), 'trim', bevel=.022); done(prism(f, ring(r - .13, r - .29), -.1, .13), 'trim', bevel=.02)
        mid = portal and i == 1; window(f, holes, .42, 1.3 if mid else 2.1, h * (.8 if mid else .52), m)
    if portal:
        holes.append(prism(f, slit(1.2, 2.3, 0, 0), -.5, .5)); done(prism(f, slit(1.3, 2.4, 0, -.02), -.56, -.46), 'dark', bevel=0)
        done(prism(f, hoop(2.1, 2.86, 1.66, 2.6, 0, 0), -.1, .2), 'trim', bevel=.025); done(prism(f, hoop(1.68, 2.62, 1.18, 2.29, 0, 0), -.3, .1), 'trim', bevel=.025)
face(w, (cx - dd / 2, DECK, 0, -PI / 2), True); face(dd, (cx, DECK, w / 2, 0), False); face(dd, (cx, DECK, -w / 2, PI), False)
cut(nave, holes); done(nave, 'stone', 'box', .025)
for c, k in ((-.31, .19), (0, .2), (.31, .19)):
    r, hh = w * k * .82, h * .86; ax, az = cx + dd / 2, c * w; g = []; window((ax + r, DECK, az, PI / 2), g, .32, 1.5, 1.5)
    ap = lathe(ax, DECK, az, [(r, -.05), (r, hh)], 40); cut(ap, g); done(ap, 'stone', ('round', ax, az, r), .02)
    done(lathe(ax, DECK + hh, az, [(r - .1, -.3), (r + .05, -.28), (r + .05, -.18), (r + .13, -.1), (r + .13, 0), (r + .02, .05)] + [(r * math.cos(q / 8 * PI / 2) + .004, .05 + r * math.sin(q / 8 * PI / 2)) for q in range(1, 9)], 40), 'trim', bevel=0)
top = DECK + h + w * .19; dx = cx + dd * .04; y = top + .2
done(stack((dx, 0, 0, 0), R * 1.0, R * 1.0, [(0, top - 1.2), (0, top + .02), (.1, top + .06), (.16, top + .14), (.16, top + .24), (.05, top + .3)]), 'trim', bevel=.015)
g = []
for i in range(8):
    a = i / 8 * TAU + PI / 8; f = (dx + math.sin(a) * (R - .02), y, math.cos(a) * (R - .02), a); window(f, g, R * .26, DH * .62, DH * .16, 0, .5, .13)
    done(prism(f, hoop(R * .56, DH * .78, R * .42, DH * .715, 0, DH * .1), -.14, .06), 'trim', bevel=.02)
drum = lathe(dx, y, 0, [(R, 0), (R, DH)], 64); cut(drum, g); done(drum, 'stone', ('round', dx, 0, R), .015)
n = 32
for i in range(n):                      # the carved belt: a row of corner-set stones over a row of small brackets
    a = i / n * TAU; f = (dx + math.sin(a) * (R + .03), y, math.cos(a) * (R + .03), a)
    done(box((f[0], f[1], f[2], a + PI / 4), -.1, .1, DH * .9, DH * .955, -.1, .1), 'trim', bevel=.012, tint=shade()); done(prism(f, [(-.055, DH * .775), (.055, DH * .775), (.085, DH * .815), (.085, DH * .865), (-.085, DH * .865), (-.055 - .03, DH * .815)], -.1, .07), 'trim', bevel=.012, tint=shade())
done(lathe(dx, y, 0, [(R - .1, DH * .865), (R + .1, DH * .865), (R + .1, DH * .895), (R - .1, DH * .9)], 64), 'trim', bevel=0)
done(lathe(dx, y, 0, [(R - .1, DH * .955), (R + .06, DH * .955), (R + .1, DH * .975), (R + .1, DH), (R * 1.09, DH + .08), (R * 1.1, DH + .12), (R * 1.1, DH + .21), (R * 1.06, DH + .25)], 64), 'trim', bevel=0)
# the helmet dome in separate gilded sheets, each a little uneven, with raised seams
prof = [(1.08, 0), (1.12, .1), (1.1, .3), (1.0, .56), (.82, .82), (.58, 1.03), (.34, 1.19), (.14, 1.33), (.05, 1.46), (.035, 1.62)]; y0 = y + DH + .22
def cat(u):                             # smooth curve through the dome's outline
    u = min(max(u, 0), len(prof) - 1.0001); i = int(u); t = u - i; P = [prof[min(max(i + k, 0), len(prof) - 1)] for k in (-1, 0, 1, 2)]
    return [.5 * (2 * P[1][q] + (P[2][q] - P[0][q]) * t + (2 * P[0][q] - 5 * P[1][q] + 4 * P[2][q] - P[3][q]) * t * t + (3 * P[1][q] - P[0][q] - 3 * P[2][q] + P[3][q]) * t ** 3) * R for q in (0, 1)]
v, fc = [], []; G, rows = 24, [0, .9, 1.9, 2.8, 3.6, 4.4, 5.2, 6.1, 7.0]; K = 4
for a in range(G):
    for q in range(len(rows) - 1):
        b0 = len(v); bulge = rnd.uniform(.0, .022); tl = rnd.uniform(-.008, .008); tv = rnd.uniform(-.008, .008)
        for i in range(K + 1):
            for j in range(K + 1):
                e, t = i / K, j / K; r, hh = cat(rows[q] + (rows[q + 1] - rows[q]) * t); th = (a + e) / G * TAU; m = 16 * e * (1 - e) * t * (1 - t); s = bulge * m + tl * (e - .5) + tv * (t - .5) + (.012 * (1 - t))
                v.append((dx + math.sin(th) * (r + s), y0 + hh, math.cos(th) * (r + s)))
        fc += [(b0 + i * (K + 1) + j, b0 + (i + 1) * (K + 1) + j, b0 + (i + 1) * (K + 1) + j + 1, b0 + i * (K + 1) + j + 1) for i in range(K) for j in range(K)]
me = bpy.data.meshes.new('sheets'); me.from_pydata([B(p) for p in v], [], fc); me.update(); o = bpy.data.objects.new('sheets', me); scene.collection.objects.link(o); me.shade_smooth(); parts.append((o, 'gold', 'box', 1))
for a in range(G):
    th = a / G * TAU; v, fc = [], []; N = 20
    for i in range(N + 1):
        r, hh = cat(7 * i / N); wd = .022
        for k, o_ in ((-wd, 0), (-wd * .5, .04), (wd * .5, .04), (wd, 0)): v.append((dx + math.sin(th) * (r + o_) + math.cos(th) * k, y0 + hh, math.cos(th) * (r + o_) - math.sin(th) * k))
    done(mesh(v, [(i * 4 + j, i * 4 + j + 1, i * 4 + 5 + j, i * 4 + 4 + j) for i in range(N) for j in range(3)]), 'gold', bevel=0)
done(lathe(dx, y0, 0, [(R * 1.0, -.04), (R * 1.1, -.04), (R * 1.12, 0), (R * 1.1, .05)], 48), 'gold', bevel=0)
done(lathe(dx, y0, 0, [(r, hh) for r, hh in [cat(6.9 + 2.0 * i / 8) for i in range(9)]], 20), 'gold', bevel=0)
cy = y0 + R * 1.6; k = R * .42
done(lathe(dx, cy, 0, [(R * .1 * math.sin(i / 10 * PI) + .001, -R * .1 * math.cos(i / 10 * PI)) for i in range(11)], 16), 'gold', bevel=0)
f = (dx, cy, 0, -PI / 2); flare = lambda L, a=.05, b=.1: [(-a, 0), (a, 0), (a, L - .16), (b, L - .03), (b, L), (-b, L), (-b, L - .03), (-a, L - .16)]
done(prism(f, flare(k * 2.4), -.045, .045), 'gold', bevel=.014)
for s in (-1, 1): done(prism(f, [(s * q, k * 1.46 + p) for p, q in flare(k * .75)], -.045, .045), 'gold', bevel=.014)
TOP = cy + k * 2.4

# ---------- the two leaves: oak under gilded copper, hung on their own hinges ----------
LX, LZ = X0 + 4.16, 2.69
def leaf(s):
    f0 = len(parts); px, name = -.20, 'leafS' if s > 0 else 'leafN'; Z = lambda z: s * (z - LZ); F = (0, 0, 0, -PI / 2)   # local: u = along z, v = up, depth = toward the field (-x)
    bx = lambda z0, z1, y0, y1, d0, d1: box(F, min(Z(z0), Z(z1)), max(Z(z0), Z(z1)), y0, y1, d0, d1)
    done(bx(.03, 2.69, .05, 7.8, 0, .22), 'copper', bevel=.015)
    for i in range(7):
        for j in range(2):
            z, yb = .74 + j * 1.24, .22 + i * 1.09; v, fc = [], []; N = 6; bulge = rnd.uniform(.012, .03); tx, ty = rnd.uniform(-.006, .006), rnd.uniform(-.006, .006)
            for a in range(N + 1):
                for b in range(N + 1):
                    e, t = a / N, b / N; m = (16 * e * (1 - e) * t * (1 - t)) ** .5; v.append(world(F, (Z(z - .54 + 1.08 * e), yb + .93 * t, .228 + bulge * m + tx * (e - .5) + ty * (t - .5))))
            o = mesh(v, [(a * (N + 1) + b, (a + 1) * (N + 1) + b, (a + 1) * (N + 1) + b + 1, a * (N + 1) + b + 1) for a in range(N) for b in range(N)])
            if o.data.polygons[0].normal.x > 0: o.data.flip_normals()
            o.data.shade_smooth(); parts.append((o, 'gold', 'box', 1))
            for zo, yo, rr in [(-.46, .08, .03), (0, .08, .03), (.46, .08, .03), (-.46, .465, .03), (.46, .465, .03), (-.46, .85, .03), (0, .85, .03), (.46, .85, .03), (0, .465, .13)]:
                q = world(F, (Z(z + zo), yb + yo, .225 + (bulge if rr > .1 else 0))); m_, n_ = (4, 14) if rr > .1 else (2, 7); v, fc = [], []
                for a in range(m_ + 1):
                    t = a / m_ * PI / 2; v += [(q[0] - rr * .8 * math.sin(t), q[1] + rr * math.cos(t) * math.cos(b / n_ * TAU) * 1.0001, q[2] + rr * math.cos(t) * math.sin(b / n_ * TAU)) for b in range(n_)] if a < m_ else [(q[0] - rr * .8, q[1], q[2])]
                fc = [(a * n_ + b, a * n_ + (b + 1) % n_, a * n_ + n_ + (b + 1) % n_, a * n_ + n_ + b) for a in range(m_ - 1) for b in range(n_)] + [((m_ - 1) * n_ + b, (m_ - 1) * n_ + (b + 1) % n_, m_ * n_) for b in range(n_)]
                o = mesh(v, fc)
                if sum(p.normal.x for p in o.data.polygons) > 0: o.data.flip_normals()
                o.data.shade_smooth(); parts.append((o, 'gold', 'box', 1))
    roll = lambda p0, p1, vert: prism((0, 0, 0, 0) if 0 else F, [(p0, p1[0]), (p0 + .1, p1[0]), (p0 + .1, p1[1]), (p0, p1[1])] if vert else [(p1[0], p0), (p1[1], p0), (p1[1], p0 + .1), (p1[0], p0 + .1)], .2, .285)   # raised strips covering the joints between sheets
    za, zb = sorted((Z(.06), Z(2.66)))
    for i in range(8): done(roll(.135 + i * 1.09 - (.03 if i == 0 else 0), (za, zb), False), 'copper', bevel=.03, seg=2)
    for z in (.11, 1.36, 2.61): done(roll(Z(z) - .05, (.08, 7.77), True), 'copper', bevel=.03, seg=2)
    done(bx(.15, .29, 3.5, 4.2, .2, .32), 'iron', bevel=.015)
    v, fc = [], []; c = world(F, (Z(.22), 3.72, .36))
    for a in range(18):
        for b in range(6): t, q = a / 18 * TAU, b / 6 * TAU; r = .15 + .022 * math.cos(q); v.append((c[0] + .022 * math.sin(q), c[1] + r * math.cos(t), c[2] + r * math.sin(t)))
    done(mesh(v, [(a * 6 + b, (a + 1) % 18 * 6 + b, (a + 1) % 18 * 6 + (b + 1) % 6, a * 6 + (b + 1) % 6) for a in range(18) for b in range(6)]), 'iron', bevel=0)
    got = parts[f0:]; del parts[f0:]; return name, got
leaves = [leaf(-1), leaf(1)]

# ---------- surface pictures ----------
def finish(group, name):                # first map: stone courses in metres
    for o, mat, mode, tint in group:
        me = o.data; uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='UVMap'); ca = me.attributes.new('tint', 'FLOAT', 'CORNER')
        for p in me.polygons:
            c, nn = p.center, p.normal; C, N_ = (c.x, c.z, -c.y), (nn.x, nn.z, -nn.y)
            sp = {'passage':SPRING, 'small':5.1}.get(mode) if isinstance(mode, str) else None
            vault = sp and C[1] > sp and abs(C[2]) < A + .5 and math.hypot(C[2], C[1] - sp) < A + .5 and abs(N_[0]) < .5 and (N_[1] < -.02 or abs(C[1] - sp) < .6) 
            for li in p.loop_indices:
                q = me.vertices[me.loops[li].vertex_index].co; P = (q.x, q.z, -q.y)
                if vault: t = math.atan2(P[1] - sp, abs(P[2])) if C[2] * P[2] >= 0 else PI / 2; uu, vv = P[0], sp + A * t
                elif isinstance(mode, tuple) and abs(N_[1]) < .7:
                    t0 = math.atan2(C[0] - mode[1], C[2] - mode[2]); t = math.atan2(P[0] - mode[1], P[2] - mode[2]); t += TAU * round((t0 - t) / TAU); uu, vv = t * mode[3], P[1]
                elif abs(N_[1]) > .75: uu, vv = P[0], P[2]
                elif abs(N_[0]) > abs(N_[2]): uu, vv = P[2], P[1]
                else: uu, vv = P[0], P[1]
                uv.data[li].uv = (uu / TILE, vv / TILE); ca.data[li].value = tint
        me.materials.clear(); m = bpy.data.materials.get(mat) or bpy.data.materials.new(mat); me.materials.append(m)
    for o in bpy.context.selected_objects: o.select_set(False)
    for o, *_ in group: o.select_set(True)
    bpy.context.view_layer.objects.active = group[0][0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o
stone = finish([p for p in parts if p[1] in ('stone', 'trim')], 'stone'); rest = [finish([p for p in parts if p[1] == k], k) for k in ('gold', 'dark')]
lv = [finish(g, n) for n, g in leaves]
for o in lv: o.location = B((LX, 0, LZ if o.name == 'leafS' else -LZ))

# the stone courses: 16 rows of blocks that repeat every 7.36 m, drawn as a height map (joints, worn edges, tool marks)
rs = np.random.RandomState(1158); px = TILE / NT; ky = np.fft.fftfreq(NT, px)[:, None]; kx = np.fft.rfftfreq(NT, px)[None]; kr = np.hypot(kx, ky)
def noise(lo, hi, p=1.):                # seamless, feature sizes between lo and hi metres
    f = np.fft.rfft2(rs.randn(NT, NT)); z = np.fft.irfft2(f * np.where((kr > 1 / hi) & (kr < 1 / lo), np.maximum(kr, .01) ** -p, 0), s=(NT, NT)); return z / z.std()
warpx, warpy, rough, pits, tool, stain = noise(.06, .6, 1.5), noise(.06, .6, 1.5), noise(.02, .5, 1.3), noise(.018, .06, .5), noise(.02, .09, .3), noise(.3, 4, 1.3)
yy, xx = np.mgrid[0:NT, 0:NT] * px + px / 2; xs, ys = (xx + warpx * .0035) % TILE, (yy + warpy * .0035) % TILE
ht, tint, warm, edge = (np.zeros((NT, NT)) for _ in range(4))
for r in range(16):
    while True:
        ws = []; 
        while sum(ws) < TILE - 1.3: ws.append(rs.uniform(.62, 1.25))
        ws.append(TILE - sum(ws))
        if ws[-1] > .55: break
    e = np.concatenate([[0], np.cumsum(ws)]); off = rs.uniform(0, TILE); inr = np.floor(ys / COURSE).astype(int) % 16 == r; u = (xs - off) % TILE; fy = ys % COURSE
    for b in range(len(ws)):
        m = inr & (u >= e[b]) & (u < e[b + 1]); du, dv = u[m] - e[b], fy[m]; q = np.minimum(np.minimum(du, ws[b] - du), np.minimum(dv, COURSE - dv)); edge[m] = q
        ht[m] = rs.uniform(-.006, .006) + (du - ws[b] / 2) * rs.uniform(-.022, .022) + (dv - COURSE / 2) * rs.uniform(-.05, .05); tint[m] = rs.uniform(.74, 1.06); warm[m] = rs.uniform(-1, 1)
wear = np.clip(.026 + .014 * rough, .008, .07); k = np.clip((edge - .004) / wear, 0, 1); k = 1 - (1 - k) ** 2
ht = ht * k - .02 * (1 - k) + rough * .002 * k + pits * .0004 + tool * .00035 * k
gx = (np.roll(ht, -1, 1) - np.roll(ht, 1, 1)) / (2 * px); gy = (np.roll(ht, -1, 0) - np.roll(ht, 1, 0)) / (2 * px); nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
nrm = np.stack([-gx * nz, -gy * nz, nz], -1) * .5 + .5
val = tint * (1 - .42 * (1 - k)) * (1 + .03 * rough) * (1 + .045 * stain); col = np.stack([val * (1 + .025 * warm), val * .985, val * (.95 - .045 * warm)], -1)
col = np.clip(col, 0, 1); print('tile average', col.mean((0, 1)))
srgb = np.where(col < .0031308, col * 12.92, 1.055 * np.maximum(col, 1e-6) ** (1 / 2.4) - .055)
def jpg(a, name, q, size):
    im = bpy.data.images.new(name, a.shape[1], a.shape[0], alpha=False, float_buffer=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([a, np.ones(a.shape[:2])]).astype(np.float32).ravel())
    if size != a.shape[0]: im.scale(size, size)
    return save(im, name, q)
def save(im, name, q):
    p = f'/tmp/_{name}.jpg' if 0 else os.path.join(bpy.app.tempdir, name + '.jpg'); im.filepath_raw = p; im.file_format = 'JPEG'; im.save(quality=q); return 'data:image/jpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
out = {'col':jpg(srgb, 'col', 82, 1024), 'nrm':jpg(nrm, 'nrm', 86, 1024)}; lite = {'col':jpg(srgb, 'col5', 78, 512), 'nrm':jpg(nrm, 'nrm5', 80, 512)}   # lite: for phones

# second map: soft corner shade (sky blocked by nearby stone). No sun in it, because the sun moves in the story.
for o in bpy.context.selected_objects: o.select_set(False)
stone.select_set(True); bpy.context.view_layer.objects.active = stone; uv2 = stone.data.uv_layers.new(name='shade'); stone.data.uv_layers.active = uv2
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0012, area_weight=0.); bpy.ops.object.mode_set(mode='OBJECT')
scene.render.engine = 'CYCLES'; scene.cycles.samples = 96; scene.cycles.use_denoising = False
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d_, 'use', True) for d_ in pr.devices]; scene.cycles.device = 'GPU'
except Exception as e: print('processor bake:', e)
scene.world = bpy.data.worlds.new('w'); scene.world.light_settings.distance = 2.2
im = bpy.data.images.new('ao', NAO, NAO, alpha=False); im.colorspace_settings.name = 'Non-Color'
for m in stone.data.materials: m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
for o in lv: o.hide_render = True
bpy.ops.object.bake(type='AO', margin=6); im.scale(1024, 1024); im.pack(); out['ao'] = save(im, 'ao', 82); lite['ao'] = save(im, 'ao5', 55)
for o in lv: o.hide_render = False

# ---------- pack for the page ----------
def pack(o):
    me = o.data; me.calc_loop_triangles(); nl = len(me.loops); g = lambda c, a, n, t=np.float32: (lambda z: (c.foreach_get(a, z), z)[1])(np.empty(len(c) * n, t)).reshape(-1, n)
    co, vi, no = g(me.vertices, 'co', 3), g(me.loops, 'vertex_index', 1, np.int32)[:, 0], g(me.corner_normals, 'vector', 3); tri = g(me.loop_triangles, 'loops', 3, np.int32); mi = g(me.loop_triangles, 'material_index', 1, np.int32)[:, 0]
    P = co[vi]; P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); N_ = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1); st = o.name == 'stone'; uv = [g(l.data, 'uv', 2) for l in me.uv_layers] if st else []; tn = g(me.attributes['tint'].data, 'value', 1)
    res = []
    for k, m in enumerate(me.materials):
        T_ = tri[mi == k]
        if not len(T_): continue
        lo, hi = P.min(0), P.max(0); c = [np.round((P - lo) / (hi - lo) * 65535).astype(np.uint16), np.round(np.clip(N_, -1, 1) * 32767).astype(np.int16).view(np.uint16)]
        if st: c += [np.round((uv[0] + 4) / 8 * 65535).astype(np.uint16), np.round(np.clip(uv[1], 0, 1) * 65535).astype(np.uint16), np.round(tn * 40000).astype(np.uint16)]
        rows_, inv = np.unique(np.concatenate(c, 1)[T_.ravel()], axis=0, return_inverse=True); ix = inv.ravel().astype(np.uint32 if len(rows_) > 65535 else np.uint16)
        res.append({'part':o.name, 'mat':m.name, 'n':len(rows_), 'tris':len(T_), 'lo':lo.tolist(), 'size':(hi - lo).tolist(), 'wide':ix.dtype == np.uint32, 'v':base64.b64encode(rows_.T.astype('<u2').tobytes()).decode(), 'i':base64.b64encode(ix.tobytes()).decode()})
    return res
out['top'] = TOP; out['tile'] = TILE; out['meshes'] = [m for o in [stone] + rest + lv for m in pack(o)]
for m in out['meshes']: print(m['part'], m['mat'], 'points', m['n'], 'triangles', m['tris'])
print('triangles in all', sum(m['tris'] for m in out['meshes']))
p = os.path.join(ROOT, 'textures', 'gate-model.js'); open(p, 'w').write('// made by blender/gate.py, do not edit by hand\nwindow.GATE_MODEL = ' + json.dumps(out) + ';\n'); print('file MB', os.path.getsize(p) / 1e6, {k: len(v) // 1000 for k, v in out.items() if isinstance(v, str)})
p = os.path.join(ROOT, 'textures', 'gate-model-small.js'); open(p, 'w').write('// made by blender/gate.py, do not edit by hand\nwindow.GATE_MODEL = ' + json.dumps({**out, **lite}) + ';\n'); print('file small MB', os.path.getsize(p) / 1e6)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'blender', 'gate.blend'), compress=True)
