# Builds the rope-pulled stone thrower in Blender and packs it for the page.
# Run from the project folder:  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P blender/engine.py
# Writes blender/engine.blend (to look at, not kept in git), textures/engine-model.js and the lighter engine-model-small.js for phones.
# Same measurements as js/siege.js. Coordinates: x toward the city, y up, z to the right, 1 = 1 metre, 0 = under the axle.
import bpy, bmesh, math, os, json, base64, random
import numpy as np
from mathutils import Vector
PI, TAU = math.pi, math.pi * 2
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AXLE, LONG, SHORT, NT, NAO = 5.4, 6.4, 2.5, 1024, 2048
TU, TV = 2.0, 1.0                      # the wood picture covers 2 m along the grain and 1 m across
rnd = random.Random(1238)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
V = Vector
verts, faces, uvs, info = [], [], [], []      # info: part, material, colour, order
PARTS = ['frame', 'beam', 'pouch', 'heap', 'boulder']; SHIFT = {'frame':V((0, 0, 0)), 'beam':V((0, 0, 14)), 'pouch':V((0, 0, 20)), 'heap':V((0, 0, 26)), 'boulder':V((0, 0, 32))}   # kept apart while the shade is worked out
part = 'frame'
WOODS = [(1.0, .95, .88), (1.1, 1.04, .94), (.88, .82, .74), (1.16, 1.06, .92), (.96, .93, .9)]
ROPE, LEATHER, STONES = (.34, .225, .125), (.10, .052, .03), [(.24, .235, .22), (.30, .29, .265), (.19, .19, .195), (.27, .25, .225)]
def add(vs, fs, uv, mat, col, order=None):
    b = len(verts); verts.extend(vs); y = sum(v.y for v in vs) / len(vs); o = min(max(.04 + y / 6, .02), .93) if order is None else order
    for f, u in zip(fs, uv): faces.append(tuple(b + i for i in f)); uvs.append(u); info.append((part, mat, col, o))
def basis(d, up=V((0, 1, 0))):
    d = d.normalized(); u = up if abs(d.dot(up)) < .95 else V((1, 0, 0)); s = d.cross(u).normalized(); return d, s, s.cross(d).normalized()
def sweep(path, rings, mat, col, order=None, ends=1.25, closed=False):   # skin over a row of outlines; u runs along the piece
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
def rock(c, r, seed, mat='rock', sub=1, col=None, order=.97, unit=False):   # a boulder knocked roughly round
    q = np.random.RandomState(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub + 1, radius=1); cuts = [(V(q.randn(3)).normalized(), q.uniform(.78, .95)) for _ in range(11)]; sc = V((1, 1, 1)) if unit else V((q.uniform(.95, 1.2), q.uniform(.8, .95), q.uniform(.9, 1.1)))
    rot = bmesh; P = []
    for v in bm.verts:
        p = v.co.copy()
        for n_, h in cuts:
            e = p.dot(n_) - h
            if e > 0: p -= n_ * e * .9
        p *= 1 + q.uniform(-.03, .03); P.append(V((p.x * sc.x, p.y * sc.y, p.z * sc.z)) * r + V(c))
    add(P, [tuple(v.index for v in f.verts) for f in bm.faces], [[(0, 0)] * 3 for _ in bm.faces], mat, col or STONES[q.randint(4)], order); bm.free()

# ---------- the frame ----------
S = 1.5
for s in (-S, S):
    o = math.copysign(1, s)
    timber((-3.75, .2, s), (3.55, .2, s), .36, .34, seg=7, bow=.008)                                     # ground beams
    timber((-2.75, .28, s), (.14, AXLE + .3, s - o * .02), .30, .27, seg=6); timber((2.75, .28, s), (-.14, AXLE + .3, s + o * .02), .30, .27, seg=6)   # legs, crossing at the top
    timber((0, .3, s + o * .0), (0, AXLE - .17, s), .27, .25, up=V((1, 0, 0)))                            # the post under the axle
    timber((-1.95, 2.55, s + o * .2), (1.95, 2.55, s + o * .2), .2, .17)                                  # rail half way up, on the outside
    timber((-.42, AXLE - .24, s), (.42, AXLE - .24, s), .30, .16, seg=2, bow=0, order=.93)                # the block the axle turns on, and its two cheeks
    for q in (-.27, .27): timber((q, AXLE - .2, s), (q * .8, AXLE + .24, s), .13, .2, up=V((0, 0, 1)), seg=2, bow=0, order=.94)
    for x in (-1, 1):
        lx = 2.75 - 2.89 * (2.55 - .28) / (AXLE + .02); lash((x * lx, 2.55, s + o * .1), (1, 0, 0), .26, .13, 4)     # legs to rail
        lash((x * 2.62, .46, s), (x * -2.89, AXLE, 0), .19, .17, 3)                                       # foot of each leg
        for q in (-.1, .1): pole((x * 2.45 + q, .17, s - .26), (x * 2.45 + q, .17, s + .26), .028, .028, 6, 2, 0, (1.2, 1.1, .95))     # pegs
    lash((0, AXLE + .12 - .55, s), (0, 1, 0), .33, .2, 4, up=V((0, 0, 1)))                               # top of the legs to the post
    lash((0, 2.55, s + o * .1), (1, 0, 0), .24, .12, 3)
    for x in (-3.5, 3.3): pole((x, -.35, s + o * .27), (x - .05, .72, s + o * .31), .055, .045, 7, 3, .01)     # stakes that stop it sliding
for f, r in ((-3.3, .2), (0, .2), (3.1, .2)): timber((f, .42, -1.95), (f, .42, 1.95), .24, .2)           # sleepers
for f in (-3.3, 3.1):
    for s in (-S, S): lash((f, .32, s), (1, 0, 0), .2, .24, 3)
for x in (-1.5, 1.5): timber((x, 2.72, -1.95), (x, 2.72, 1.95), .17, .17)                                 # ties across
for x in (-1.5, 1.5):
    for s in (-S, S): lash((x, 2.66, s + math.copysign(.15, s)), (0, 0, 1), .12, .17, 3, up=V((0, 1, 0)))
timber((-2.52, .55, -1.42), (-1.66, 2.5, 1.42), .13, .12); timber((-2.42, .55, 1.42), (-1.56, 2.5, -1.42), .13, .12); lash((-2.04, 1.52, 0), (0, 0, 1), .13, .1, 3)     # crossed braces at the back, clear of the arm
pole((0, AXLE, -2.05), (0, AXLE, 2.05), .135, .135, 12, 6, 0, (.62, .55, .47), .95)                      # the axle, dark with grease
for s in (-1.93, 1.93): pole((0, AXLE - .24, s), (0, AXLE + .24, s), .03, .03, 6, 2, 0, None, .95)
for s in (-.54, .54): timber((-9.05, .12, s), (-3.35, .12, s), .17, .17, seg=6)                           # the trough the sling slides along
for f in (-8.7, -6.9, -5.1, -3.55): timber((f, .03, -.72), (f, .03, .72), .16, .12, seg=2)
for i, s in enumerate((-.27, 0, .27)): timber((-8.9 + .1 * i, .06, s), (-3.5, .06, s), .285, .05, seg=4, bow=.004)
# a spare coil of rope on the back sleeper
rope([(-3.0 + (.27 + .012 * (i % 5)) * math.cos(i / 12 * TAU), .09 + i / 12 * .05, .95 + (.27 + .012 * (i % 5)) * math.sin(i / 12 * TAU)) for i in range(49)], .03, 5, .9)

# ---------- the arm: three poles bound together, drawn as it lies level, thick end toward the city, 0 = axle ----------
part = 'beam'
pole((SHORT + .12, 0, 0), (-LONG, 0, 0), .15, .072, 12, 12, .004, WOODS[1]); pole((SHORT + .05, .03, -.19), (-4.1, .01, -.115), .105, .06, 9, 8, .004, WOODS[0]); pole((SHORT - .02, .03, .19), (-3.2, .01, .13), .105, .065, 9, 8, .004, WOODS[2])
timber((-.28, -.15, 0), (.28, -.15, 0), .44, .09, seg=2, bow=0)                                          # wear plate over the axle
for x, a, b in ((1.95, .32, .17), (1.15, .32, .17), (.36, .32, .2), (-.36, .31, .2), (-1.15, .29, .15), (-2.0, .26, .135), (-2.85, .23, .12), (-3.6, .175, .105)): lash((x, 0, 0), (1, 0, 0), a * .97, b * .95, 4 if abs(x) > .5 else 5, .021, p=2.3)
timber((SHORT, 0, -1.12), (SHORT, 0, 1.12), .17, .17, seg=4, bow=.004)                                   # crosspiece for the pulling ropes
for s in (-.13, .13): lash((SHORT, 0, s), (.35 * (1 if s > 0 else -1), 0, 1), .2, .15, 3)
for i in range(4):
    q = (i - 1.5) * 1.18 * .42; lash((SHORT, 0, q), (0, 0, 1), .09, .09, 4, .024, m=10)
pole((-LONG + .12, 0, 0), (-LONG - .17, .05, 0), .035, .02, 7, 2, 0, (.2, .2, .22)); lash((-LONG + .1, 0, 0), (1, 0, 0), .07, .07, 4, .018, m=10)     # the pin the sling slips off
# ---------- the leather pouch: open toward +y, where the ropes go ----------
part = 'pouch'; N, M = 12, 6; vs, fs = [], []
for th in (0, -.022):
    for i in range(N + 1):
        t = (i / N - .5) * 2; a = t * PI * .56
        for j in range(M + 1):
            e = (j / M - .5) * 2; w = .25 * (1 - .55 * abs(t) ** 2.2); k = .37 + th - .05 * e * e; vs.append(V((e * w, -math.cos(a) * k + .02, math.sin(a) * k)))
W = M + 1; B = (N + 1) * W
for l in (0, 1): fs += [(l * B + i * W + j, l * B + (i + 1) * W + j, l * B + (i + 1) * W + j + 1, l * B + i * W + j + 1) for i in range(N) for j in range(M)]
fs += [(i * W + e, (i + 1) * W + e, B + (i + 1) * W + e, B + i * W + e) for i in range(N) for e in (0, M)] + [(i * W + j, i * W + j + 1, B + i * W + j + 1, B + i * W + j) for i in (0, N) for j in range(M)]
add(vs, fs, [[(0, 0)] * 4 for _ in fs], 'plain', LEATHER)
for s in (-1, 1): lash((0, .1, s * .36), (0, 1, 0), .05, .05, 3, .02, m=8, up=V((0, 0, 1)))
# ---------- the heap, and one stone by itself ----------
part = 'heap'; k = 0
for ring, n_, y in ((.98, 9, .17), (.45, 5, .2), (.68, 5, .53), (.2, 3, .6), (0, 1, .9)):
    for i in range(n_): a = (i + rnd.uniform(-.12, .12)) / n_ * TAU + ring * 3; rock((ring * math.cos(a), y + rnd.uniform(-.03, .03), ring * .92 * math.sin(a)), rnd.uniform(.25, .31), 40 + k); k += 1
part = 'boulder'; rock((0, 0, 0), 1, 7, sub=1, unit=True, col=(.3, .3, .3))

# ---------- into one Blender mesh ----------
MATS = ['wood', 'plain', 'rock']
me = bpy.data.meshes.new('engine'); P = [None] * len(verts)
for f, i in zip(faces, info):
    for v in f: q = verts[v] + SHIFT[i[0]]; P[v] = (q.x, -q.z, q.y)
me.from_pydata(P, [], faces)
for m in MATS: me.materials.append(bpy.data.materials.new(m))
uv = me.uv_layers.new(name='grain'); uv.data.foreach_set('uv', [c for u in uvs for q in u for c in q])
me.polygons.foreach_set('material_index', [MATS.index(i[1]) for i in info])
A = {n: me.attributes.new(n, t, 'FACE') for n, t in (('part', 'INT'), ('ord', 'FLOAT'), ('cr', 'FLOAT'), ('cg', 'FLOAT'), ('cb', 'FLOAT'))}
A['part'].data.foreach_set('value', [PARTS.index(i[0]) for i in info]); A['ord'].data.foreach_set('value', [i[3] for i in info]); [A[n].data.foreach_set('value', [i[2][k] for i in info]) for k, n in enumerate(('cr', 'cg', 'cb'))]
me.update(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
ob = bpy.data.objects.new('engine', me); scene.collection.objects.link(ob); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(48))
bpy.context.view_layer.objects.active = ob; ob.select_set(True); w = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60; bpy.ops.object.modifier_apply(modifier='wn'); me = ob.data

# ---------- hewn wood: long grain, drying cracks, the flat bites of an axe. Repeats without a seam ----------
rs = np.random.RandomState(3); px, py = TU / NT, TV / NT; kx, ky = np.fft.rfftfreq(NT, px)[None], np.fft.fftfreq(NT, py)[:, None]
def noise(lu, lv, p):                  # lu, lv: size of a feature along and across the grain, in metres
    k = np.hypot(kx * lu, ky * lv); z = np.fft.irfft2(np.fft.rfft2(rs.randn(NT, NT)) * np.where(k > 0, 1 / (1 + k ** p), 0), s=(NT, NT)); return (z - z.mean()) / z.std()
yy, xx = np.mgrid[0:NT, 0:NT]; fine, broad, blot, bend = noise(.5, .006, 2.2), noise(1.2, .04, 2.5), noise(.3, .15, 2.5), noise(.7, .25, 3)
lines = .5 + .5 * np.sin((yy * py * TAU * 26) + bend * 2.6 + broad * 1.1)                               # year rings seen from the side
crack = np.clip((noise(.55, .010, 2.4) - 2.0) / .9, 0, 1) ** .7
bites = np.zeros((NT, NT)); best = np.full((NT, NT), 9.)
for _ in range(210):                   # each bite is a shallow scoop
    cx, cy = rs.rand() * TU, rs.rand() * TV; dx = (xx * px - cx + TU / 2) % TU - TU / 2; dy = (yy * py - cy + TV / 2) % TV - TV / 2; d = (dx / rs.uniform(.07, .13)) ** 2 + (dy / rs.uniform(.05, .09)) ** 2; m = d < best; best[m] = d[m]; bites[m] = (dx[m] * rs.uniform(-.03, .05))
ht = fine * .00035 + lines * .0009 + np.minimum(best, 1.5) * .0011 + bites - crack * .007
gx = (np.roll(ht, -1, 1) - np.roll(ht, 1, 1)) / (2 * px); gy = (np.roll(ht, -1, 0) - np.roll(ht, 1, 0)) / (2 * py); gx, gy = np.clip(gx, -.9, .9), np.clip(gy, -.9, .9); nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); nrm = np.stack([-gx * nz, -gy * nz, nz], -1) * .5 + .5
val = np.clip((.80 + .055 * fine + .13 * (lines - .5) + .05 * blot + .035 * broad) * (1 - .72 * crack), .05, 1); col = np.stack([val, val * (.985 - .04 * (1 - lines)), val * (.95 - .09 * (1 - lines))], -1); print('wood average', col.mean((0, 1)))
srgb = np.where(col < .0031308, col * 12.92, 1.055 * np.maximum(col, 1e-6) ** (1 / 2.4) - .055)
def save(im, name, q):
    p = os.path.join(bpy.app.tempdir, name + '.jpg'); im.filepath_raw = p; im.file_format = 'JPEG'; im.save(quality=q); return 'data:image/jpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def jpg(a, name, q, size):
    im = bpy.data.images.new(name, NT, NT, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([a, np.ones((NT, NT))]).astype(np.float32).ravel())
    if size != NT: im.scale(size, size)
    return save(im, name, q)
out = {'col':jpg(srgb, 'col', 80, 1024), 'nrm':jpg(nrm, 'nrm', 84, 1024)}; lite = {'col':jpg(srgb, 'col5', 76, 512), 'nrm':jpg(nrm, 'nrm5', 80, 512)}

# ---------- soft corner shade, with no sun in it ----------
uv2 = me.uv_layers.new(name='shade'); me.uv_layers.active = uv2
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0015); bpy.ops.object.mode_set(mode='OBJECT')
for n in ('frame', 'heap'):            # the snow they stand on
    g = bpy.data.meshes.new('snow'); z = -SHIFT[n].z; e = 2.5 if n == 'heap' else 4.5; x = (-10, 5) if n == 'frame' else (-3, 3); g.from_pydata([(x[0], z - e, 0), (x[1], z - e, 0), (x[1], z + e, 0), (x[0], z + e, 0)], [], [(0, 1, 2, 3)]); scene.collection.objects.link(bpy.data.objects.new('snow', g))
scene.render.engine = 'CYCLES'; scene.cycles.samples = 96; scene.cycles.use_denoising = False
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d_, 'use', True) for d_ in pr.devices]; scene.cycles.device = 'GPU'
except Exception as e: print('processor bake:', e)
scene.world = bpy.data.worlds.new('w'); scene.world.light_settings.distance = 1.0
im = bpy.data.images.new('ao', NAO, NAO, alpha=False); im.colorspace_settings.name = 'Non-Color'
for m in me.materials: m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
bpy.ops.object.bake(type='AO', margin=6); im.scale(1024, 1024); im.pack(); out['ao'] = save(im, 'ao', 76); im.scale(512, 512); lite['ao'] = save(im, 'ao5', 72)

# ---------- pack for the page: one piece per part and material, in building order ----------
def get(c, a, n, t=np.float32): z = np.empty(len(c) * n, t); c.foreach_get(a, z); return z.reshape(-1, n)
me = ob.data; me.calc_loop_triangles(); co, vi, no = get(me.vertices, 'co', 3), get(me.loops, 'vertex_index', 1, np.int32)[:, 0], get(me.corner_normals, 'vector', 3); tri, tp = get(me.loop_triangles, 'loops', 3, np.int32), get(me.loop_triangles, 'polygon_index', 1, np.int32)[:, 0]
at = {n: get(me.attributes[n].data, 'value', 1, np.int32 if n == 'part' else np.float32)[:, 0] for n in ('part', 'ord', 'cr', 'cg', 'cb')}; mi = get(me.polygons, 'material_index', 1, np.int32)[:, 0]; U1, U2 = get(me.uv_layers['grain'].data, 'uv', 2), get(me.uv_layers['shade'].data, 'uv', 2)
pos = co[vi][:, [0, 2, 1]] * [1, 1, -1]; nor = no[:, [0, 2, 1]] * [1, 1, -1]; lp = np.repeat(np.arange(len(me.polygons)), get(me.polygons, 'loop_total', 1, np.int32)[:, 0]); rgb = np.stack([at['cr'], at['cg'], at['cb']], 1)[lp]
b64 = lambda a: base64.b64encode(a.tobytes()).decode(); out['meshes'] = []; total = 0
for pi, pn in enumerate(PARTS):
    for k, mn in enumerate(MATS):
        t = np.where((at['part'][tp] == pi) & (mi[tp] == k))[0]
        if not len(t): continue
        t = t[np.argsort(at['ord'][tp[t]], kind='stable')]; od = at['ord'][tp[t]]; T_ = tri[t].ravel(); p = pos[T_] - np.array(SHIFT[pn])[None]; lo, hi = p.min(0), p.max(0); u = U1[T_]; ul, uh = u.min(0), u.max(0) + 1e-6
        c = np.concatenate([np.round((p - lo) / (hi - lo) * 65535).astype(np.uint16), np.round(np.clip(nor[T_], -1, 1) * 32767).astype(np.int16).view(np.uint16), np.round((u - ul) / (uh - ul) * 65535).astype(np.uint16), np.round(np.clip(U2[T_], 0, 1) * 65535).astype(np.uint16), np.round(rgb[T_] * 40000).astype(np.uint16)], 1)
        rows, inv = np.unique(c, axis=0, return_inverse=True); ix = inv.ravel().astype(np.uint16); assert len(rows) < 65536
        steps = [[round(float(o), 3), int(np.searchsorted(od, o, 'right')) * 3] for o in np.unique(np.round(od, 3) + .0005)]
        out['meshes'].append({'part':pn, 'mat':mn, 'n':len(rows), 'lo':lo.tolist(), 'size':(hi - lo).tolist(), 'uvlo':ul.tolist(), 'uvsize':(uh - ul).tolist(), 'steps':steps, 'v':b64(rows.T.astype('<u2')), 'i':b64(ix)}); total += len(t); print(pn, mn, 'points', len(rows), 'triangles', len(t))
print('triangles in all', total)
for name, d in (('engine-model', out), ('engine-model-small', {**out, **lite})):
    p = os.path.join(ROOT, 'textures', name + '.js'); open(p, 'w').write('// made by blender/engine.py, do not edit by hand\nwindow.ENGINE_MODEL = ' + json.dumps(d) + ';\n'); print(name, 'MB', os.path.getsize(p) / 1e6)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'blender', 'engine.blend'), compress=True)
