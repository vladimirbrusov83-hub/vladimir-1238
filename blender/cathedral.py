# Builds the Dormition Cathedral in Blender and packs it for the page.
# Run from the project folder:  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P blender/cathedral.py
# Writes blender/cathedral.blend (to look at, not kept in git), textures/cathedral-model.js and the lighter cathedral-model-small.js for phones.
# Same measurements as buildChurches() in js/town.js. Coordinates: 0 = the middle of the floor plan at ground level, x toward the altar, y up, z to the right, 1 = 1 metre.
# The page slices the church open. Everything outside is a closed solid, the air inside is a second surface (part "inside"), so a slice shows solid stone walls.
# Nothing of the outside may reach into that air: walls are .7 m thick, and niches are shallower than that.
import bpy, bmesh, math, os, json, base64, random
import numpy as np
from mathutils import Vector
PI, TAU = math.pi, math.pi * 2
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TILE, NAO = 7.36, 2048                 # TILE: the stone picture comes from the gate
D, W, H, CD, CW, CH = 32.5, 31.3, 12.4, 21.5, 17.6, 16.6
WIDE, LONG, EVEN, CORE = [-.5, -.29, -.1, .1, .29, .5], [-.5, -.3, -.1, .1, .3, .5], [-.5, -.18, .18, .5], [-.5, -.17, .17, .5]
APSES = [(-8.32, 4.29), (0, 4.94), (8.32, 4.29)]; AH = H * .86
DOME, SIDE = (1.6, CH + 3.5, 0, 3.55, 6.0), (-11.6, H + 2.9, -12.1, 2.2, 4.4)
rnd = random.Random(1189)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
B = lambda p: (p[0], -p[2], p[1])      # page -> Blender
parts = []                             # finished pieces: (object, material, uv mode, tint)
glow = []                              # windows and doors, for the light of the fire: x, y, z, turn, width, height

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
def ring(x, y, z, prof, n, a0=0, a1=TAU):      # a closed outline carried round an axis, all the way or part of it. Leaves the middle open
    full = a1 - a0 > TAU - .01; m = len(prof); k = n if full else n + 1; v = [(x + r * math.sin(a0 + (a1 - a0) * i / n), y + h, z + r * math.cos(a0 + (a1 - a0) * i / n)) for i in range(k) for r, h in prof]
    return mesh(v, [(i * m + j, i * m + (j + 1) % m, (i + 1) % k * m + (j + 1) % m, (i + 1) % k * m + j) for i in range(n) for j in range(m)] + ([] if full else [tuple(range(m)), tuple(n * m + j for j in range(m))]))
def mould(f, cx, spring, prof, n, foot=None, tint=1):      # a moulding round an arch, with legs down to 'foot' if given. prof: (radius, how far it stands out). Sloping sides: square ones shrink to broken lines from afar
    at = ([(1, 0, foot)] if foot is not None else []) + [(math.cos(PI * i / n), math.sin(PI * i / n), spring) for i in range(n + 1)] + ([(-1, 0, foot)] if foot is not None else []); m = len(prof)
    v = [world(f, (cx + q * a, y + q * b, z)) for a, b, y in at for q, z in prof]
    done(mesh(v, [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(at) - 1) for j in range(m)] + [tuple(range(m)), tuple((len(at) - 1) * m + j for j in range(m))]), 'trim', bevel=0, tint=tint)
W0 = (0, 0, 0, 0)
shade = lambda: rnd.uniform(.86, 1.04)
def window(f, body, w, h, y, cx=0, depth=.5, splay=.16, lit=True):    # splayed opening with a dark back
    body.append(prism(f, slit(w + splay * 2, h + splay * 1.6, cx, y - splay * .6), -.13, .6)); body.append(prism(f, slit(w, h, cx, y), -depth, .5))
    done(prism(f, slit(w + .1, h + .1, cx, y - .05), -depth - .06, -depth + .05), 'dark', bevel=0)
    if lit: p = world(f, (cx, y, -depth + .09)); glow.append([*p, f[3], w, h])

# ---------- walls and roofs: one solid ----------
def gable(w, cuts, lo, h): return [(-w / 2, lo), (w / 2, lo)] + [p for i in range(len(cuts) - 1, 0, -1) for p in arc((cuts[i] + cuts[i - 1]) / 2 * w, h, (cuts[i] - cuts[i - 1]) / 2 * w - .0005, 0, PI, 16)]
def hull(w, d, h, cw, cd, lo): o = prism((0, 0, 0, PI / 2), gable(w, cw, lo, h), -d / 2, d / 2); return cut(o, [prism(W0, gable(d, cd, lo - .01, h), -w / 2 + .001, w / 2 - .001)], 'UNION')
body = hull(W, D, H, WIDE, LONG, -.6)
cut(body, [hull(CW, CD, CH, EVEN, CORE, 3)] + [lathe(D / 2, 0, c, [(r, -.55), (r, AH)], 56) for c, r in APSES], 'UNION')
tools = []
WEST, EAST, SOUTH, NORTH = (-D / 2, 0, 0, -PI / 2), (D / 2, 0, 0, PI / 2), (0, 0, W / 2, 0), (0, 0, -W / 2, PI)
def column(f, x, y0, y1, r, z, n=10):    # base, shaft, capital
    if r < .1: done(lathe(*world(f, (x, 0, z)), [(r * 1.45, y0), (r, y0 + r * 1.7), (r * .96, y1 - r * 3.2), (r * 1.7, y1 - r * .9), (r * 1.7, y1)], 7), 'trim', bevel=0, tint=shade()); return
    done(lathe(*world(f, (x, 0, z)), [(r * 1.5, y0), (r * 1.5, y0 + r * .7), (r, y0 + r * 1.5), (r * .96, y1 - r * 3.2), (r * 1.25, y1 - r * 2.9), (r * 1.05, y1 - r * 2.3), (r * 1.7, y1 - r * .7), (r * 1.7, y1)], min(n, 9)), 'trim', bevel=0, tint=shade())
def belt(f, a, b, y):                    # the row of little columns and arches half way up the wall, on carved brackets, under a band of corner-set stones
    m = max(2, round((b - a) / .95)); s = (b - a) / m; top = y + 1.42
    for i in range(m + 1):
        x = a + i * s; column(f, x, y, top, .092, .13, 8)
        done(prism((*world(f, (x, 0, 0)), f[3] - PI / 2), [(-.08, y - .5), (.06, y - .46), (.13, y - .3), (.15, y - .16), (.25, y - .1), (.25, y), (-.08, y)], -.1, .1), 'trim', bevel=0, tint=shade())
    for i in range(m): c = a + (i + .5) * s; mould(f, c, top, [(s / 2 + .07, -.1), (s / 2 + .01, .16), (s / 2 - .07, .16), (s / 2 - .15, -.1)], 6, tint=shade())
    y1 = top + s / 2 + .04; n = round((b - a + .3) / .36); done(box(f, a - .15, b + .15, y1, y1 + .09, -.1, .13), 'trim', bevel=0)
    for i in range(n): p = world(f, (a - .15 + (i + .5) * (b - a + .3) / n, y1, .03)); done(box((*p, f[3] + PI / 4), -.11, .11, .09, .27, -.11, .11), 'trim', bevel=0, tint=shade())
    done(prism((*world(f, (0, 0, 0)), f[3] - PI / 2), [(-.1, y1 + .27), (.2, y1 + .27), (.2, y1 + .36), (-.1, y1 + .5)], *sorted((-a + .15, -b - .15))), 'trim', bevel=0)
def face(w, cuts, f, h, y0, lo, arcade=True, windows=None, door=False):
    n = len(cuts) - 1
    for i, c in enumerate(cuts):
        if f is EAST and 0 < i < n: continue   # the apses stand there. Elsewhere: flat pilasters with a round column on each, carved capitals
        p = c * w + (.32 if i == 0 else -.32 if i == n else 0); done(box(f, p - .32, p + .32, lo, h - .28, -.1, .13), 'trim', bevel=.025)
        column(f, p, max(lo, y0), h - .3, .17, .15, 12); done(stack((*world(f, (p, 0, .1)), f[3]), .3, .2, [(0, h - .32), (.06, h - .25), (.06, h - .17), (.14, h - .07), (.14, h + .05)]), 'trim', bevel=.014)
    for i in range(n):
        a, b = cuts[i] * w, cuts[i + 1] * w; r, m = (b - a) / 2, (a + b) / 2
        mould(f, m, h, [(r + .1, -.1), (r + .02, .27), (r - .05, .32), (r - .16, .29), (r - .24, .17), (r - .36, .17), (r - .44, .09), (r - .54, .07), (r - .62, -.1)], 15)
        if windows:
            y, hh, ww = windows; window(f, tools, ww, hh, y, m, splay=.22); mould(f, m, y + hh - ww / 2, [(ww / 2 + .58, -.1), (ww / 2 + .48, .07), (ww / 2 + .36, .09), (ww / 2 + .28, .02), (ww / 2 + .28, -.1)], 8, y - .18)
        if arcade: belt(f, a + (.78 if i == 0 else .46), b - (.78 if i == n - 1 else .46), 5.75)
        if door and i == n // 2:         # a stepped doorway: three arches one inside the other, each on its own pair of columns
            tools.append(prism(f, slit(3.5, 4.1, m, .5, 14), -.22, .5)); tools.append(prism(f, slit(2.9, 3.72, m, .5, 14), -.42, .5)); tools.append(prism(f, slit(2.3, 3.35, m, .5, 14), -.6, .5))
            done(prism(f, slit(2.4, 3.4, m, .48, 14), -.66, -.52), 'dark', bevel=0); glow.append([*world(f, (m, .5, -.5)), f[3], 2.3, 3.35])
            mould(f, m, 2.86, [(2.26, -.1), (2.14, .18), (2.0, .22), (1.88, .16), (1.82, .05), (1.76, .02), (1.76, -.1)], 16, .5)
            for wo, ho, z in ((3.5, 4.1, -.11), (2.9, 3.72, -.32)):
                sp = .5 + ho - wo / 2
                for s in (-1, 1): column(f, m + s * (wo / 2 - .13), .5, sp + .04, .115, z, 10)
                done(prism(f, arc(m, sp, wo / 2 + .02, 0, PI, 16) + arc(m, sp, wo / 2 - .24, PI, 0, 16), z - .09, z + .13), 'trim', bevel=.03)
            done(box(f, m - 2.3, m + 2.3, -.5, .25, .3, .95), 'trim', bevel=.03)
face(W, WIDE, WEST, H, .5, .4, windows=(8.35, 4.0, .72), door=True); face(D, LONG, SOUTH, H, .5, .4, windows=(8.35, 4.0, .72), door=True); face(D, LONG, NORTH, H, .5, .4, windows=(8.35, 4.0, .72), door=True)
face(W, WIDE, EAST, H, .5, .4, arcade=False)
for w, cuts, f in ((CW, EVEN, (-CD / 2, 0, 0, -PI / 2)), (CW, EVEN, (CD / 2, 0, 0, PI / 2)), (CD, CORE, (0, 0, CW / 2, 0)), (CD, CORE, (0, 0, -CW / 2, PI))): face(w, cuts, f, CH, H - .2, H - .2, arcade=False, windows=(16.1, 2.5, .6))
# the foot of the walls, and the eaves of the three apses
done(stack(W0, D / 2, W / 2, [(.45, -1.2), (.45, .1), (.4, .2), (.3, .26), (.3, .36), (.2, .5)]), 'trim', bevel=.03)
def near(x, z, me): return any(math.hypot(x - D / 2, z - c) < r + .12 for c, r in APSES if c != me) or x < D / 2 + .25
for c, R in APSES:
    done(lathe(D / 2, 0, c, [(R + .4, -1.2), (R + .4, .1), (R + .33, .2), (R + .22, .26), (R + .22, .36), (R + .12, .5)], 48), 'trim', bevel=0)
    done(ring(D / 2, AH, c, [(R - .2, -.34), (R + .06, -.34), (R + .06, -.24), (R + .2, -.1), (R + .2, .04), (R + .05, .1), (R - .2, .1)], 40, -.06, PI + .06), 'trim', bevel=0)
    dome = [(R * math.cos(q / 9 * PI / 2) + .004, .06 + .78 * R * math.sin(q / 9 * PI / 2)) for q in range(10)]; N = 40; v = [(D / 2 - .02 + q * math.sin(PI * i / N), AH + y, c + q * math.cos(PI * i / N)) for i in range(N + 1) for q, y in dome]; o = mesh(v, [(i * 10 + j, i * 10 + j + 1, i * 10 + 11 + j, i * 10 + 10 + j) for i in range(N) for j in range(9)])
    if sum(p.normal.z for p in o.data.polygons) < 0: o.data.flip_normals()
    done(o, 'lead', bevel=0)             # a skin without a back, so the slice shows stone behind it
    fr = lambda deg: (lambda a: (D / 2 + math.sin(a) * R, 0, c + math.cos(a) * R, a))(PI / 2 + math.radians(deg))
    for deg in (0, -48, 48):
        f = fr(deg)
        if not near(f[0], f[2], c): window(f, tools, .62, 3.4, 4.2, splay=.2); mould(f, 0, 7.29, [(.78, -.2), (.68, .06), (.6, .08), (.54, .02), (.54, -.2)], 8, 4.02)
    for deg in (-80, -64, -32, -16, 16, 32, 64, 80):
        f = fr(deg)
        if not near(f[0], f[2], c): column(f, 0, .5, AH - 1.16, .11, .05, 8)
    for i in range(20):                  # hanging arches under the eaves
        f = fr(-76 + i * 8); q = R * math.radians(8)
        if near(f[0], f[2], c): continue
        done(prism(f, arc(0, AH - 1.1, q / 2 + .05, 0, PI, 5) + arc(0, AH - 1.1, q / 2 - .09, PI, 0, 5), -.1, .13), 'trim', bevel=0, tint=shade())
        g = fr(-80 + i * 8)
        if (i * 8 - 80) not in (-80, -64, -32, -16, 16, 32, 64, 80): done(prism(g, [(-.05, AH - 1.42), (.05, AH - 1.42), (.1, AH - 1.24), (.1, AH - 1.08), (-.1, AH - 1.08), (-.1, AH - 1.24)], -.1, .14), 'trim', bevel=0, tint=shade())
cut(body, tools + [lathe(DOME[0], 0, 0, [(2.86, 11.9), (2.86, 21)], 40)])
bm = bmesh.new(); bm.from_mesh(body.data)          # the roof is open under the big dome: take out the plug and the skin it leaves
bmesh.ops.delete(bm, geom=[q for q in bm.faces if all(math.hypot(v.co.x - DOME[0], v.co.y) < 2.88 and 11.8 < v.co.z < 21.1 for v in q.verts)], context='FACES'); bm.to_mesh(body.data); bm.free()
done(body, 'stone', 'body', 0)

# ---------- drums and domes ----------
prof = [(1.08, 0), (1.12, .1), (1.1, .3), (1.0, .56), (.82, .82), (.58, 1.03), (.34, 1.19), (.14, 1.33), (.05, 1.46), (.035, 1.62)]   # a warrior's helmet, never an onion
def cat(u, R):                           # smooth curve through the dome's outline
    u = min(max(u, 0), len(prof) - 1.0001); i = int(u); t = u - i; P = [prof[min(max(i + k, 0), len(prof) - 1)] for k in (-1, 0, 1, 2)]
    return [.5 * (2 * P[1][q] + (P[2][q] - P[0][q]) * t + (2 * P[0][q] - 5 * P[1][q] + 4 * P[2][q] - P[3][q]) * t * t + (3 * P[1][q] - P[0][q] - 3 * P[2][q] + P[3][q]) * t ** 3) * R for q in (0, 1)]
def drum(x, y, z, R, DH, metal, nw, foot, hollow, G):
    HO = R - .65; lid = lambda p: [(HO, p[0][1])] + p + [(HO, p[-1][1])]; seg = 64 if hollow else 40
    o = stack((x, 0, z, 0), R * 1.05, R * 1.05, [(0, foot), (0, y - .1), (.1, y - .05), (.16, y + .04), (.16, y + .14), (.03, y + .22)])
    if hollow: cut(o, [lathe(x, 0, z, [(HO, foot - 1), (HO, y + 1)], 48)])
    done(o, 'trim', bevel=.015); g = []
    for i in range(nw):
        a = i / nw * TAU + PI / nw; f = (x + math.sin(a) * (R - .02), y, z + math.cos(a) * (R - .02), a); window(f, g, R * (.17 if hollow else .22), DH * .56, DH * .17, 0, .45, .11, lit=False)
        done(prism(f, hoop(R * (.35 if hollow else .48), DH * .68, R * (.27 if hollow else .38), DH * .64, 0, DH * .13), -.14, .05), 'trim', bevel=0)
        a = i / nw * TAU; f = (x + math.sin(a) * R, y, z + math.cos(a) * R, a); column(f, 0, .16, DH * .78, R * .034, .03, 8)
    o = ring(x, y, z, [(HO, 0), (R, 0), (R, DH), (HO, DH)], seg); cut(o, g); done(o, 'stone', ('round', x, z, R), .0)
    n = nw * 3
    for i in range(n):                   # the carved belt: little arches, then corner-set stones
        a = (i + .5) / n * TAU; f = (x + math.sin(a) * R, y, z + math.cos(a) * R, a); q = R * TAU / n / 2; done(prism(f, arc(0, DH * .78, q + .03, 0, PI, 5) + arc(0, DH * .78, q - .09, PI, 0, 5), -.1, .1), 'trim', bevel=0, tint=shade())
        if i % 3 != 2: f = (lambda b: (x + math.sin(b) * R, y, z + math.cos(b) * R, b))((i + 1) / n * TAU); done(prism(f, [(-.05, DH * .71), (.05, DH * .71), (.085, DH * .75), (.085, DH * .785), (-.085, DH * .785), (-.085, DH * .75)], -.1, .1), 'trim', bevel=0, tint=shade())
        done(box((f[0], f[1], f[2], a + PI / 4) if 0 else (x + math.sin(a) * (R + .02), y, z + math.cos(a) * (R + .02), a + PI / 4), -.1, .1, DH * .9, DH * .95, -.1, .1), 'trim', bevel=0, tint=shade())
    done(ring(x, y, z, lid([(R + .09, DH * .865), (R + .09, DH * .9)]), seg), 'trim', bevel=0); done(ring(x, y, z, lid([(R + .06, DH * .95), (R + .12, DH * .975), (R + .12, DH), (R * 1.07 + .06, DH + .09), (R * 1.07 + .06, DH + .22), (R * 1.04, DH + .25)]), seg), 'trim', bevel=0)
    y0 = y + DH + .22; outer = [cat(8.4 * i / 22, R) for i in range(23)]; shell = [(HO, -.02)] + [(max(.003, r - (.03 if metal == 'gold' else 0)), h) for r, h in outer] + [(.003, HO + .1)] + [(HO * math.cos(t * PI / 16), .1 + HO * math.sin(t * PI / 16)) for t in range(7, 0, -1)]
    done(ring(x, y0, z, shell, seg), metal, bevel=0)
    v, fc, K = [], [], 3; rows = [0, .9, 1.9, 2.8, 3.6, 4.4, 5.2, 6.1, 7.0]
    if metal == 'gold':                  # separate gilded sheets, each a little uneven
        for a in range(G):
            for q in range(len(rows) - 1):
                b0 = len(v); bulge, tl, tv = rnd.uniform(0, .028), rnd.uniform(-.01, .01), rnd.uniform(-.01, .01)
                for i in range(K + 1):
                    for j in range(K + 1):
                        e, t = i / K, j / K; r, hh = cat(rows[q] + (rows[q + 1] - rows[q]) * t, R); th = (a + e) / G * TAU; s = bulge * 16 * e * (1 - e) * t * (1 - t) + tl * (e - .5) + tv * (t - .5) + .012 * (1 - t); v.append((x + math.sin(th) * (r + s), y0 + hh, z + math.cos(th) * (r + s)))
                fc += [(b0 + i * (K + 1) + j, b0 + (i + 1) * (K + 1) + j, b0 + (i + 1) * (K + 1) + j + 1, b0 + i * (K + 1) + j + 1) for i in range(K) for j in range(K)]
        me = bpy.data.meshes.new('sheets'); me.from_pydata([B(p) for p in v], [], fc); me.update(); o = bpy.data.objects.new('sheets', me); scene.collection.objects.link(o); me.shade_smooth(); parts.append((o, 'gold', 'box', 1))
    for a in range(G):                   # raised seams
        th = a / G * TAU; v = []; N = 16
        for i in range(N + 1):
            r, hh = cat(7 * i / N, R)
            for k, o_ in ((-.03, -.01), (-.015, .045), (.015, .045), (.03, -.01)): v.append((x + math.sin(th) * (r + o_) + math.cos(th) * k, y0 + hh, z + math.cos(th) * (r + o_) - math.sin(th) * k))
        done(mesh(v, [(i * 4 + j, i * 4 + j + 1, i * 4 + 5 + j, i * 4 + 4 + j) for i in range(N) for j in range(3)]), metal, bevel=0)
    cy = y0 + R * 1.6; k = R * .42; done(lathe(x, cy, z, [(R * .1 * math.sin(i / 8 * PI) + .001, -R * .1 * math.cos(i / 8 * PI)) for i in range(9)], 14), 'gold', bevel=0)
    f = (x, cy, z, -PI / 2); flare = lambda L, a=.055, b=.11: [(-a, 0), (a, 0), (a, L - .16), (b, L - .03), (b, L), (-b, L), (-b, L - .03), (-a, L - .16)]
    done(prism(f, flare(k * 2.4), -.05, .05), 'gold', bevel=.014)
    for s in (-1, 1): done(prism(f, [(s * q, k * 1.46 + p) for p, q in flare(k * .75)], -.05, .05), 'gold', bevel=.014)
    return cy + k * 2.4
TOP = drum(*DOME, 'gold', 12, 16.4, True, 28)
first = len(parts); drum(*SIDE, 'lead', 8, 12.2, False, 16); side = parts[first:]; del parts[first:]     # made once, stands on all four corners
outside = parts; parts = []

# ---------- the air inside: aisles round the old church, its own walls with arches, the dome over the middle ----------
IX, IZ, F0 = D / 2 - .7, W / 2 - .7, .508; NX, NZ = CD / 2 - .7, CW / 2 - .7
air = box(W0, -IX, IX, F0, 8.6, -IZ, IZ); more = []
q = (CW / 2 + IZ) / 2; r = (IZ - CW / 2) / 2 - .001; p = (CD / 2 + IX) / 2; r2 = (IX - CD / 2) / 2 - .001
for s in (-1, 1): more.append(prism((0, 0, 0, PI / 2), [(s * -q - r, 8), (s * -q + r, 8)] + arc(s * -q, 8.6, r, 0, PI, 16), -IX + .002, IX - .002)); more.append(prism(W0, [(s * p - r2, 8), (s * p + r2, 8)] + arc(s * p, 8.6, r2, 0, PI, 16), -IZ + .003, IZ - .003))
for c, R in APSES: more.append(lathe(D / 2, 0, c, [(R - .7, F0 + .003), (R - .7, 8.2)] + [((R - .7) * math.cos(i / 6 * PI / 2) + .004, 8.2 + .5 * (R - .7) * math.sin(i / 6 * PI / 2)) for i in range(1, 7)], 32))
cut(air, more, 'UNION')
def wall(f, L, cuts, spring, gap):       # one wall of the old church, cut by wide arches
    o = box(f, -L / 2, L / 2, 0, 13, -.7, 0); cut(o, [prism(f, [(a, -1), (b, -1)] + arc((a + b) / 2, spring, (b - a) / 2, 0, PI, 16), -2, 1) for a, b in [(cuts[i] * L + gap, cuts[i + 1] * L - gap) for i in range(3)]]); return o
cut(air, [wall((0, 0, CW / 2, 0), CD, CORE, 5.0, .8), wall((0, 0, -CW / 2, PI), CD, CORE, 5.0, .8), wall((-CD / 2, 0, 0, -PI / 2), CW - 1.41, EVEN, 5.0, .5), wall((CD / 2, 0, 0, PI / 2), CW - 1.41, EVEN, 5.0, .5)])
nave = box(W0, -NX, NX, 8.4, 11.9, -NZ, NZ)
cut(nave, [prism((0, 0, 0, PI / 2), [(-3.8, 11), (3.8, 11)] + arc(0, 11.9, 3.8, 0, PI, 20), -NX + .002, NX - .002), prism((1.6, 0, 0, 0), [(-3.6, 11), (3.6, 11)] + arc(0, 11.9, 3.6, 0, PI, 20), -NZ + .002, NZ - .002),
  lathe(DOME[0], 0, 0, [(2.84, 13), (2.84, DOME[1] + DOME[4] + .3)] + [(2.84 * math.cos(i / 8 * PI / 2) + .004, DOME[1] + DOME[4] + .3 + 2.84 * math.sin(i / 8 * PI / 2)) for i in range(1, 9)], 40)], 'UNION')
cut(air, [nave], 'UNION')
PIERS = [(-1.7, 4.5), (4.75, 4.5), (-1.7, -4.5), (4.75, -4.5)]
cut(air, [box((x, 0, z, 0), -.5, .5, 0, 12.1, -.5, .5) for x, z in PIERS])
done(air, 'inner', bevel=0); air.data.flip_normals()
done(box(W0, -IX + .01, IX - .01, F0 - .1, F0 + .004, -IZ + .01, IZ - .01), 'floor', bevel=0)
# wall paintings, only hinted at: red bands, blue grounds, standing figures with haloes
def saint(f, x, y, h=2.6, w=1.0):
    done(prism(f, slit(w, h, x, y), -.02, .02), 'ochre', bevel=0); done(prism(f, slit(w - .16, h - .16, x, y + .08), -.02, .03), 'blue', bevel=0)
    k = h / 2.6; robe = rnd.choice(['red', 'ochre', 'inner']); done(prism(f, [(x - .27 * k, y + .12), (x + .27 * k, y + .12), (x + .24 * k, y + 1.45 * k), (x + .1 * k, y + 1.62 * k), (x - .1 * k, y + 1.62 * k), (x - .24 * k, y + 1.45 * k)], -.02, .04), robe, bevel=0)
    done(prism(f, arc(x, y + 1.84 * k, .25 * k, 0, TAU, 14)[:-1], -.02, .04), 'halo', bevel=0); done(prism(f, arc(x, y + 1.82 * k, .13 * k, 0, TAU, 10)[:-1], -.02, .05), 'skin', bevel=0)
def band(f, a, b, y, h=.16): done(box(f, a, b, y, y + h, -.02, .025), 'red', bevel=0)
S_N, S_G, W_G, W_N = (0, 0, NZ, PI), (0, 0, IZ, PI), (-IX, 0, 0, PI / 2), (-NX, 0, 0, PI / 2)
for f, L, xs in ((S_N, NX, (-9.3, -3.65, 3.65, 9.3)),): [saint(f, x, 2.3, 2.7, 1.1) for x in xs]; band(f, -L, L, 8.5); band(f, -L, L, 11.6); [saint(f, x, 8.85, 2.5) for x in (-8.6, -6.6, -4.6, -2.6, -.6, 1.4, 3.4, 5.4, 7.4)]
for i in range(5):
    for f, cuts, L in ((S_G, LONG, D), (W_G, WIDE, W)):
        m = (cuts[i] + cuts[i + 1]) / 2 * L
        if abs(m) < 15 - 1 and not (i == 2): saint(f, m - .8, 2.3, 2.8, 1.15); saint(f, m + .8, 2.3, 2.8, 1.15)
        done(prism(f, slit(.8, 2.4, m, 6.1), -.02, .03), 'pane', bevel=0)
for f, L in ((S_G, IX), (W_G, IZ)): band(f, -L, L, 1.9); band(f, -L, L, 5.4)
for x, z in PIERS:
    for f in ((x, 0, z - .5, PI), (x - .5, 0, z, -PI / 2)): saint(f, 0, 2.2, 2.3, .8); band(f, -.5, .5, 1.8); band(f, -.5, .5, 8.4)
inside = parts

# ---------- surface pictures ----------
def finish(group, name, mark=0):         # first map: stone courses in metres
    for o, mat, mode, tint in group:
        me = o.data; uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='UVMap'); ca = me.attributes.new('tint', 'FLOAT', 'CORNER'); cm = me.attributes.new('side', 'FLOAT', 'FACE')
        for p in me.polygons:
            c, nn = p.center, p.normal; C, N_ = (c.x, c.z, -c.y), (nn.x, nn.z, -nn.y); cm.data[p.index].value = mark if not isinstance(mark, dict) else mark[id(o)]; md = mode
            if md == 'body' and C[0] > D / 2 + .02 and abs(N_[1]) < .7:
                for cz, R in APSES:
                    if abs(math.hypot(C[0] - D / 2, C[2] - cz) - R) < .12: md = ('round', D / 2, cz, R)
            for li in p.loop_indices:
                q = me.vertices[me.loops[li].vertex_index].co; P = (q.x, q.z, -q.y)
                if isinstance(md, tuple) and abs(N_[1]) < .7: t0 = math.atan2(C[0] - md[1], C[2] - md[2]); t = math.atan2(P[0] - md[1], P[2] - md[2]); t += TAU * round((t0 - t) / TAU); uu, vv = t * md[3], P[1]
                elif abs(N_[1]) > .75: uu, vv = P[0], P[2]
                elif abs(N_[0]) > abs(N_[2]): uu, vv = P[2], P[1]
                else: uu, vv = P[0], P[1]
                uv.data[li].uv = (uu / TILE, vv / TILE); ca.data[li].value = tint
        me.materials.clear(); me.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat))
    for o in bpy.context.selected_objects: o.select_set(False)
    for o, *_ in group: o.select_set(True)
    bpy.context.view_layer.objects.active = group[0][0]
    if len(group) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; return o
LIT = ('stone', 'trim'); marks = {**{id(p[0]): 0 for p in outside}, **{id(p[0]): 1 for p in side}}
stone = finish([p for p in outside + side if p[1] in LIT], 'stone', marks); metal = finish([p for p in outside + side if p[1] not in LIT], 'metal', marks); room = finish(inside, 'inside')
scene.render.engine = 'CYCLES'; scene.cycles.samples = 64; scene.cycles.use_denoising = False
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d_, 'use', True) for d_ in pr.devices]; scene.cycles.device = 'GPU'
except Exception as e: print('processor bake:', e)
scene.world = bpy.data.worlds.new('w')
def save(im, name, q):
    p = os.path.join(bpy.app.tempdir, name + '.jpg'); im.filepath_raw = p; im.file_format = 'JPEG'; im.save(quality=q); return 'data:image/jpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
out, lite = {}, {}
def bake(o, others, key, dist, size, small):   # second map: soft corner shade. No sun in it, because the sun moves in the story
    for x in bpy.context.selected_objects: x.select_set(False)
    for x in others: x.hide_render = True
    o.hide_render = False; o.select_set(True); bpy.context.view_layer.objects.active = o; o.data.uv_layers.active = o.data.uv_layers.new(name='shade')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0008, area_weight=0.); bpy.ops.object.mode_set(mode='OBJECT')
    scene.world.light_settings.distance = dist; im = bpy.data.images.new(key, NAO, NAO, alpha=False); im.colorspace_settings.name = 'Non-Color'
    for m in o.data.materials: m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
    bpy.ops.object.bake(type='AO', margin=6); im.scale(size, size); im.pack(); out[key] = save(im, key, 72); im.scale(small, small); lite[key] = save(im, key + 's', 68)
bake(stone, [metal, room], 'ao', 2.4, 1536, 768); bake(room, [stone, metal], 'aoi', 4, 512, 512)

# ---------- pack for the page ----------
def get(c, a, n, t=np.float32): z = np.empty(len(c) * n, t); c.foreach_get(a, z); return z.reshape(-1, n)
b64 = lambda a: base64.b64encode(a.tobytes()).decode(); out['meshes'] = []; total = 0
fine = lambda a, bits: (np.round(a * (2 ** bits - 1)).astype(np.uint32) << (16 - bits)).astype(np.uint16)   # drop digits nobody can see, so the file packs smaller
for o in (stone, metal, room):
    me = o.data; me.calc_loop_triangles(); co, vi, no = get(me.vertices, 'co', 3), get(me.loops, 'vertex_index', 1, np.int32)[:, 0], get(me.corner_normals, 'vector', 3); tri, tp, mi = get(me.loop_triangles, 'loops', 3, np.int32), get(me.loop_triangles, 'polygon_index', 1, np.int32)[:, 0], get(me.loop_triangles, 'material_index', 1, np.int32)[:, 0]
    P, N_ = co[vi][:, [0, 2, 1]] * [1, 1, -1], no[:, [0, 2, 1]] * [1, 1, -1]; uv = [get(l.data, 'uv', 2) for l in me.uv_layers]; tn, sd = get(me.attributes['tint'].data, 'value', 1), get(me.attributes['side'].data, 'value', 1)[:, 0][tp]
    for s in (0, 1):
        for k, m in enumerate(me.materials):
          whole = tri[(mi == k) & (sd == s)]
          for T_ in (np.array_split(whole, 1 + len(whole) // 50000) if len(whole) else []):   # pieces small enough for short corner numbers
            T_ = T_.ravel()
            p = P[T_] - (np.array([SIDE[0], SIDE[1], SIDE[2]]) if s else 0); lo, hi = p.min(0), p.max(0); d = {'part':'side' if s else 'inside' if o is room else 'body', 'mat':m.name, 'has':''}
            c = [fine((p - lo) / (hi - lo), 14), (np.round(np.clip(N_[T_], -1, 1) * (511 if o is metal else 127)) * (64 if o is metal else 256)).astype(np.int16).view(np.uint16)]
            if m.name == 'stone': u = uv[0][T_]; ul, uh = u.min(0), u.max(0); c.append(fine((u - ul) / (uh - ul), 14)); d.update(has='u', uvlo=ul.tolist(), uvsize=(uh - ul).tolist())
            if o is not metal: c.append(fine(np.clip(uv[1][T_], 0, 1), 13)); d['has'] += 'a'
            if o is stone: c.append((np.round(tn[T_] * 156) * 256).astype(np.uint16)); d['has'] += 't'
            rows, one, inv = np.unique(np.concatenate(c, 1), axis=0, return_index=True, return_inverse=True); o_ = np.argsort(one); rows = rows[o_]; back = np.empty(len(o_), int); back[o_] = np.arange(len(o_)); ix = back[inv.ravel()]; assert len(rows) < 65536
            ix = np.diff(ix, prepend=0).astype(np.int64).astype(np.uint16); total += len(T_) // 3
            d.update(n=len(rows), lo=lo.tolist(), size=(hi - lo).tolist(), v=b64(rows.T.astype('<u2')), i=b64(ix)); out['meshes'].append(d); print(d['part'], m.name, 'points', len(rows), 'triangles', len(T_) // 3)
x, y, z = SIDE[:3]; out.update(top=TOP, sides=[[a * x, y, b * z] for a in (1, -1) for b in (1, -1)], glow=[[round(q, 3) for q in g] for g in glow], piers=PIERS); print('triangles in all', total, 'top', TOP, 'glow', len(glow))
for name, d in (('cathedral-model', out), ('cathedral-model-small', {**out, **lite})):
    p = os.path.join(ROOT, 'textures', name + '.js'); open(p, 'w').write('// made by blender/cathedral.py, do not edit by hand\nwindow.CATHEDRAL_MODEL = ' + json.dumps(d) + ';\n'); print(name, 'MB', os.path.getsize(p) / 1e6)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'blender', 'cathedral.blend'), compress=True)
