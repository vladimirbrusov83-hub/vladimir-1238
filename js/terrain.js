// The ground. groundY(x, z) is the single truth for heights: the snow mesh, houses, engines and feet all use it.
'use strict';
const RAMP = {h:9, half:12, crest:2.7};
const DITCH = {half:11, depth:8};
const ditchX = z => -25.3 + wallX(z) - 13 * (1 - sstep(9, 27, Math.abs(z)));   // swings out at the gate, leaving a forecourt about 15 m deep
const spline = (pts, n) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); return c.getPoints(n).map(v => [v.x, v.z]); };
KLYAZMA.line = spline(KLYAZMA.pts, 26); LYBED.line = spline(LYBED.pts, 40);
const OUTER = LINES.south.pts.slice(0, -1).concat(LINES.west.pts, LINES.north.pts.slice(1));                     // one unbroken line round the New Town
const EDGE = PLATEAU.concat([PLATEAU[0]]);
const boxOf = (pts, m) => { const b = [1e9, -1e9, 1e9, -1e9]; pts.forEach(p => { b[0] = Math.min(b[0], p[0] - m); b[1] = Math.max(b[1], p[0] + m); b[2] = Math.min(b[2], p[1] - m); b[3] = Math.max(b[3], p[1] + m); }); return b; };
const inBox = (x, z, b) => x > b[0] && x < b[1] && z > b[2] && z < b[3];
const BANKS = ['midWest', 'midSouth', 'midNorth', 'midEast', 'eastNorth', 'eastSouth'].map(k => { const l = LINES[k]; return {k, pts:l.pts, h:l.bank, half:l.bank + 4, ditch:l.ditch, n:l.pts.length - 1, box:boxOf(l.pts, 26)}; });
const GAPS = Object.values(GATES).filter(g => g.line !== 'volga').map(g => { const o = {}; lineDist(g.x, g.z, LINES[g.line].pts, o); const P = LINES[g.line].pts, i = Math.min(P.length - 2, Math.floor(o.at)), L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return {x:g.x, z:g.z, reach:g === GATES.orinin ? 46 : g === GATES.copper ? 20 : 30, tx:(P[i + 1][0] - P[i][0]) / L, tz:(P[i + 1][1] - P[i][1]) / L}; });
const PADS = Object.values(SITES).map(s => ({x:s.x, z:s.z, r:s.clear * .8}));
const lybedY = x => lerp(LYBED.y0, LYBED.y1, clamp((x + 60) / 440, 0, 1));
const _o = {};
function gapAt(x, z){ let g = 1; for (const q of GAPS) { const dx = x - q.x, dz = z - q.z, R = Math.hypot(dx, dz); if (R < q.reach) { const t = Math.abs(dx * q.tx + dz * q.tz); g = Math.min(g, Math.max(sstep(3.4, 9, t), sstep(q.reach - 7, q.reach, R))); } } return g; }
const bankShape = (a, h, half) => a < RAMP.crest ? h : a < half ? h * Math.pow(1 - (a - RAMP.crest) / (half - RAMP.crest), 1.12) : 0;
function groundY(x, z){
  const az = Math.abs(z), front = az <= 60, near = front && x < 60; let rx = x - wallX(clamp(z, -72, 72)), s = rx;
  if (!front) { let d = x > 0 ? 99 : -99; if (x < 170 && x > -90) { d = lineDist(x, z, OUTER, _o); if (_o.side > 0) d = -d; } s = lerp(rx, d, sstep(60, 72, az)); }
  // natural ground: nearly flat plateau, softly drifted
  const road = sstep(3, 9, az);
  let y = (fbm(x * .05 + 9, z * .05 + 4) - .5) * 1.5 * (.25 + .75 * road) + (fbm(x * .31, z * .31) - .5) * .32 * road;
  y *= sstep(12, 18, Math.abs(s)) * .9 + .1; if (x > 20) for (const p of PADS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 8) y *= sstep(p.r, p.r + 8, d); }
  // beyond the edge of the high ground the land falls to the rivers
  let fall = 0;
  if (!near && !inside(x, z, PLATEAU)) { const d = lineDist(x, z, EDGE), south = sstep(-30, 30, z - (x < 0 ? 0 : x * -.5)); fall = sstep(0, lerp(26, 40, south), d); y = lerp(y, lerp(lybedY(x) + 1.3, -23.2, south) + y * .4, fall);
    const g = fall * (1 - fall) * 4; if (g > .01) y += g * ((1 - Math.abs(fbm(x * .045 + 3, z * .03 + 8) * 2 - 1)) * -5.5 + 4 + (fbm(x * .16, z * .16) - .5) * 2.2); }   // gullies and shoulders on the bluff
  const gap = near && x > -90 && az < 55 ? 1 : gapAt(x, z);
  // the outer rampart
  const a = Math.abs(s), hb = front ? RAMP.h : lerp(RAMP.h, 7, sstep(66, 84, az)); let r = az < 175 ? bankShape(a, hb, RAMP.half) : 0;
  if (r > 0) { r += (fbm(x * .22 + 40, z * .22) - .5) * .55 * sstep(2.8, 5, a) * sstep(12, 9, a);
    const cut = az > 40 ? 99 : az <= 4.9 && x < GATE.x1 + 1.5 ? 0 : x > GATE.x1 - 3 ? Math.max(0, az - 4) * .95 + (1 - sstep(GATE.x1 - 2.6, GATE.x1 + 1.2, x)) * 12 : az > 4.9 ? 99 : 0;   // the bank slopes down to the inner end of the passage; the step at the passage hides inside the gate's walls
    r = Math.min(r, cut); if (!front) r *= gap * (z > 0 ? sstep(54, 44, x) : sstep(124, 118, x)); }
  // the older ramparts of the middle town and the eastern part, some with their own ditch
  if (x > 100) { let dig = 0; for (const b of BANKS) if (inBox(x, z, b.box)) { const d = lineDist(x, z, b.pts, _o), v = bankShape(d, b.h, b.half) * gap; if (v > r) r = v;
      if (b.ditch && _o.side > 0) { const e = Math.min(_o.at, b.n - _o.at), q = Math.abs(d - 16); if (q < 7) dig = Math.max(dig, b.ditch * (1 - sstep(1.5, 7, q)) * gap * sstep(.03, .3, e)); } } y -= dig * (1 - fall); }
  y += r;
  // the great ditch in front of the west wall; it opens into the ravines north and south
  const ds = front ? Math.abs(x - ditchX(z)) : lerp(Math.abs(x - ditchX(clamp(z, -72, 72))), Math.abs(-s - 25.3), sstep(60, 72, az));
  if (ds < DITCH.half + 1.5 && az < 130 && x < 40) { const k = ds < 3 ? 1 : 1 - sstep(3, DITCH.half + 1.5, ds) * .15 - .85 * clamp((ds - 3) / (DITCH.half - 2), 0, 1); y -= DITCH.depth * Math.max(0, k) * (front ? 1 : (1 - fall) * gap * sstep(129, 106, az) * sstep(40, 20, x)); }
  // frozen rivers
  if (!near) { if (z < -110 || x > 395) { const d = lineDist(x, z, LYBED.line, _o), Y = lybedY(x); if (d < 60) { if (_o.side > 0 && x < 430) y += sstep(18, 60, d) * 9; y = lerp(Y, y, sstep(LYBED.half, LYBED.half + 14, d)); } else if (_o.side > 0 && x < 430) y += 9; }
    if (z > -60 && x > 20) { const d = lineDist(x, z, KLYAZMA.line); if (d < 45) y = lerp(KLYAZMA.y, y, sstep(KLYAZMA.half, KLYAZMA.half + 14, d)); } }
  return y;
}
const iceAt = (x, z) => { let k = 0; if (z < -110 || x > 395) k = sstep(LYBED.half + 1.5, LYBED.half - .5, lineDist(x, z, LYBED.line)); if (z > -60 && x > 20) k = Math.max(k, sstep(KLYAZMA.half + 2, KLYAZMA.half - 1, lineDist(x, z, KLYAZMA.line))); return k; };
const BRIDGE = {x0:-52, x1:-23.6, y:.3, half:2.6};
const onBridge = (x, z) => x > BRIDGE.x0 && x < BRIDGE.x1 && Math.abs(z) < BRIDGE.half + .5;
const surfaceY = (x, z) => onBridge(x, z) ? BRIDGE.y : groundY(x, z);

function fadeMap(){ const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 60, 128, 128, 127); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); }
let GRID = null;
const cell = (a, v) => { let lo = 0, hi = a.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= v) lo = m; else hi = m - 1; } return lo; };
function snowY(x, z){   // height of the snow exactly as drawn (the mesh is coarser than groundY away from the Golden Gate), so feet and hooves touch it
  const {xs, zs, H} = GRID, i = cell(xs, x), j = cell(zs, z), u = (x - xs[i]) / (xs[i + 1] - xs[i]), v = (z - zs[j]) / (zs[j + 1] - zs[j]), a = H(i, j), b = H(i + 1, j), d = H(i, j + 1), e = H(i + 1, j + 1);
  if ((i + j) % 2) return u + v < 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v); return v > u ? a + (d - a) * v + (e - d) * u : a + (b - a) * u + (e - b) * v; }
function buildTerrain(scene, treads, later){   // later: ground worn only once the besiegers are at work
  const steps = (a, b, st) => { const n = Math.max(1, Math.round((b - a) / st)); return Array.from({length:n}, (_, i) => a + (b - a) * i / n); };   // fine near the Golden Gate, coarser elsewhere
  const xs = steps(LAND.x0, -104, 1.9).concat(steps(-104, 60, .656), steps(60, LAND.x1, 1.9), [LAND.x1]), zs = steps(LAND.z0, -66, 1.9).concat(steps(-66, 66, .66), steps(66, LAND.z1, 1.9), [LAND.z1]);
  const nx = xs.length - 1, nz = zs.length - 1, W = LAND.x1 - LAND.x0, D = LAND.z1 - LAND.z0;
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array(pos.length), ice = new Float32Array(pos.length / 3), trod = new Float32Array(ice.length), idx = [];
  const cSnow = new THREE.Color(0xd0d8e4), cBlue = new THREE.Color(0xb2c2d8), cEarth = new THREE.Color(0x6a5a4c), cPath = new THREE.Color(0x9a8d80), cIce = new THREE.Color(0x9db4c6), cRiver = new THREE.Color(0x7f9bb0), c = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) pos[(j * (nx + 1) + i) * 3 + 1] = groundY(xs[i], zs[j]);
  const H = (i, j) => pos[(clamp(j, 0, nz) * (nx + 1) + clamp(i, 0, nx)) * 3 + 1];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const n = j * (nx + 1) + i, k = n * 3, x = xs[i], z = zs[j]; pos[k] = x; pos[k + 2] = z;
    const i0 = Math.max(0, i - 1), i1 = Math.min(nx, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nz, j + 1), s = Math.hypot((H(i1, j) - H(i0, j)) / (xs[i1] - xs[i0]), (H(i, j1) - H(i, j0)) / (zs[j1] - zs[j0]));
    c.copy(cSnow).lerp(cBlue, fbm(x * .12, z * .12) * .5);
    c.lerp(cEarth, sstep(.72, 1.25, s + (fbm(x * .6, z * .6) - .5) * .7) * .34);                    // steep banks show some earth
    const dx = Math.abs(x - ditchX(z)); if (dx < 3.6 && Math.abs(z) < 66) c.lerp(cIce, .55 * sstep(3.6, 2.2, dx) * (.5 + fbm(x * .5, z * .3)));   // the wet ditch bottom is frozen
    let t = 0; for (const p of treads) t = Math.max(t, p(x, z)); c.lerp(cPath, clamp(t, 0, 1) * (.45 + .5 * fbm(x * .9, z * .9)));
    { let q = 0; for (const p of later) q = Math.max(q, p(x, z)); trod[n] = Math.max(0, clamp(q, 0, 1) - clamp(t, 0, 1)) * (.45 + .5 * fbm(x * .9, z * .9)); }
    ice[n] = iceAt(x, z); if (ice[n] > 0) c.lerp(cRiver, ice[n] * .85);
    col.set([c.r, c.g, c.b], k); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; if ((i + j) % 2) idx.push(a, d, b, b, d, e); else idx.push(a, d, e, a, e, b); }
  GRID = {xs, zs, H};
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('ice', new THREE.BufferAttribute(ice, 1)); g.setAttribute('trod', new THREE.BufferAttribute(trod, 1)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, winterMat({vertexColors:true, roughness:.88}, {ground:true, ice:true, trod:true})); m.name = 'ground';
  // drawn as tiles that share the same points, so the parts out of view cost nothing
  const T = 110; for (let j0 = 0; j0 < nz; j0 += T) for (let i0 = 0; i0 < nx; i0 += T) { const ix = [], q = new THREE.BufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3(); for (let j = j0; j < Math.min(nz, j0 + T); j++) for (let i = i0; i < Math.min(nx, i0 + T); i++) { const k = (j * nx + i) * 6; for (let n = 0; n < 6; n++) { ix.push(idx[k + n]); v.fromArray(pos, idx[k + n] * 3); box.expandByPoint(v); } }
    for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(new THREE.Uint32BufferAttribute(ix, 1)); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(q, m.material); o.receiveShadow = o.castShadow = true; o.name = 'ground'; o.renderOrder = 1; scene.add(o); }   // after the walls and houses: its costly surface is then worked out only where it shows

  // the model's case: walnut sides cut to the shape of the land, on a moulded base, like a museum piece
  const wood = new THREE.MeshStandardMaterial({color:0x38241a, roughness:.5, envMapIntensity:.6});
  wood.customProgramCacheKey = () => 'walnut';
  wood.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vWP;\n' + NOISE_GLSL + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float l = vWP.x + vWP.z; float g = vn(vec2(l * .05, vWP.y * 2.6 + vn(vec2(l * .09, 1.)) * 5.)) * .6 + vn(vec2(l * .5, vWP.y * 15.)) * .4; diffuseColor.rgb *= .5 + .95 * g; }`); };
  const strip = (pts, nrm) => { const p = [], n = [], ix = []; pts.forEach(([x, z], i) => { p.push(x, groundY(x, z) + .02, z, x, LAND.base, z); n.push(...nrm, ...nrm); if (i) { const a = i * 2 - 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setIndex(ix);
    const o = new THREE.Mesh(q, wood); o.receiveShadow = true; scene.add(o); };
  wood.side = THREE.DoubleSide;
  strip(xs.map(x => [x, LAND.z1]), [0, 0, 1]); strip(rev(xs).map(x => [x, LAND.z0]), [0, 0, -1]); strip(zs.map(z => [LAND.x0, z]), [-1, 0, 0]); strip(rev(zs).map(z => [LAND.x1, z]), [1, 0, 0]);
  const mould = (w, h, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(W + w * 2, h, D + w * 2), wood); o.position.set((LAND.x0 + LAND.x1) / 2, y, (LAND.z0 + LAND.z1) / 2); o.receiveShadow = o.castShadow = true; scene.add(o); };
  mould(2.2, 2.6, LAND.base + .2); mould(4.8, 2.8, LAND.base - 2.4); mould(6.8, 1.4, LAND.base - 4.4);
  const table = new THREE.Mesh(new THREE.CircleGeometry(760, 64).rotateX(-PI / 2), new THREE.MeshStandardMaterial({color:0x1a1310, roughness:.7, envMapIntensity:.25, transparent:true, fog:false, alphaMap:fadeMap()})); table.position.set(150, LAND.base - 5.2, -30); table.receiveShadow = true; scene.add(table);
  return m;
}
