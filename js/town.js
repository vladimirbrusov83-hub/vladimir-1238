// The rest of the city: outer walls and gate towers, the white stone churches, the citadel, streets of houses, woods along the rivers.
'use strict';
const TOWERS = [];   // footprints of towers and gates
const BLOCKED = [];  // circles nobody may build in
const WALK = [];     // places to stand on the city walls: {k, x, y, z, face}
const FIRS = [];     // trunks, for keeping people out
const CLEARED = [[-74, -34, -120, -76], [-105, -92, -272, 0]];   // felled for the northern attack: x0, x1, z0, z1

// ---------- churches ----------
// A cross-domed church of any size. Sizes come from P. A. Rappoport's catalogue (1982). o: w across, d along (without apses), h to the springing of the gables, cuts across and along
function temple(scene, o){
  const g = new THREE.Group(); g.position.set(o.x, o.y, o.z); g.rotation.y = o.ry; scene.add(g); const mat = o.mat || MAT.stone;
  const hull = (w, d, h, cw, cd, y0) => {
    const gable = (W, cuts) => { const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, h); for (let i = cuts.length - 1; i > 0; i--) { const a = cuts[i] * W, b = cuts[i - 1] * W, r = (a - b) / 2; s.absarc((a + b) / 2, h, r, 0, PI, false); } s.closePath(); return s; };
    solid(g, alongX(ext(gable(w, cw), d)), mat, -d / 2, 0, 0); solid(g, ext(gable(d, cd), w), mat, 0, 0, -w / 2);
    const face = (W, cuts, px, pz, ry, door) => { const f = new THREE.Group(); f.position.set(px, 0, pz); f.rotation.y = ry; g.add(f); const n = cuts.length - 1, mid = (n - 1) / 2;
      cuts.forEach((c, i) => { const e = i === 0 ? 1 : i === n ? -1 : 0; block(f, MAT.trim, c * W + e * .3, y0, .13, .62, h - y0, .26).castShadow = false; block(f, MAT.trim, c * W + e * .3, y0, .3, .2, h - y0, .14).castShadow = false; });
      for (let i = 0; i < n; i++) { const a = cuts[i] * W, b = cuts[i + 1] * W, r = (b - a) / 2, cx = (a + b) / 2, k = Math.min(.42, r * .16), ring = new THREE.Shape(); ring.absarc(0, 0, r, 0, PI, false); ring.absarc(0, 0, r - k, PI, 0, true); solid(f, ext(ring, .28), MAT.trim, cx, h, 0).castShadow = false;
        const up = y0 > 1 ? y0 + (h - y0) * .32 : h * .60, wh = h - up + r * .42, ww = Math.min(1.0, r * .36);                              // tall narrow windows above the carved belt
        solid(f, ext(slit(ww * 1.9, wh + ww * .7), .1), MAT.trim, cx, up - ww * .3, 0).castShadow = false; solid(f, ext(slit(ww, wh), .13), MAT.dark, cx, up, 0).castShadow = false;
        if (y0 < 1 && o.belt) { const by = h * .46, m = Math.max(3, Math.round((b - a - .7) / .85)); for (let j = 0; j < m; j++) { const x = a + .35 + (j + .5) * (b - a - .7) / m; block(f, MAT.trim, x, by, .14, .16, 1.35, .2).castShadow = false; block(f, MAT.trim, x, by + 1.35, .12, (b - a - .7) / m * .8, .3, .24).castShadow = false; } block(f, MAT.trim, cx, by + 1.65, .1, b - a - .5, .2, .24).castShadow = false; }
        if (y0 < 1 && door && Math.abs(i - mid) < .6) { const q = Math.min(1.25, r * .5); [1.75, 1.4, 1].forEach((k, j) => solid(f, ext(slit(q * 2 * k, h * .27 * (1 + (k - 1) * .45)), .1 + .06 * (2 - j) * 0 + j * .05), j === 2 ? MAT.dark : j ? MAT.stone : MAT.trim, cx, 0, 0).castShadow = false); } } };
    face(w, cw, -d / 2, 0, -PI / 2, true); face(w, cw, d / 2, 0, PI / 2, false); face(d, cd, 0, w / 2, 0, true); face(d, cd, 0, -w / 2, PI, true);
  };
  const EVEN = [-.5, -.18, .18, .5], cw = o.cw || EVEN, cd = o.cd || EVEN; block(g, MAT.trim, 0, -1.2, 0, o.d + .9, 1.7, o.w + .9);
  hull(o.w, o.d, o.h, cw, cd, 0); if (o.core) hull(o.core.w, o.core.d, o.core.h, EVEN, o.core.cd, o.h);
  const aw = o.apseW || o.w; [[-.32, .165], [0, .19], [.32, .165]].forEach(([c, r]) => { const R = aw * r, H = o.h * .86; solid(g, new THREE.CylinderGeometry(R, R, H + 1, 22), mat, o.d / 2, H / 2 - .5, c * aw); solid(g, new THREE.CylinderGeometry(R + .14, R + .14, .3, 22), MAT.trim, o.d / 2, H - .1, c * aw); solid(g, new THREE.SphereGeometry(R, 20, 8, 0, TAU, 0, PI / 2).scale(1, .75, 1), MAT.trim, o.d / 2, H, c * aw);
    const win = solid(g, ext(slit(R * .22, H * .3), .1), MAT.dark, o.d / 2 + R - .04, H * .42, c * aw, PI / 2); win.castShadow = false; });
  o.domes.forEach(q => { block(g, MAT.trim, q.x, q.y - 1.2, q.z, q.R * 2.1, 1.35, q.R * 2.1); domeOn(g, q.x, q.y, q.z, q.R, q.H, q.mat); });
  return g;
}
function buildChurches(scene){
  const S = SITES, put = (k, x) => { const s = S[k]; s.y = lowest(s.x, s.z, s.w / 2, s.d / 2, s.ry) - .1; BLOCKED.push({x:s.x, z:s.z, r:s.clear}); if (k === 'dormition' && CATHEDRAL_MADE) return placeCathedral(scene); const g = temple(scene, Object.assign({}, s, x)); if (k === 'dormition') setApart(g); return g; };
  // Dormition: the church of 1158-60 with its gilded dome, wrapped in 1185-89 by lower aisles with four more domes (31.3 x 37.8 m)
  { const h = 12.4, wide = [-.5, -.29, -.1, .1, .29, .5], long = [-.5, -.3, -.1, .1, .3, .5], c = {w:17.6, d:21.5, h:16.6, cd:[-.5, -.17, .17, .5]}; const R = 2.2, z = 12.1, x = 11.6, y = h + 2.9;
    put('dormition', {h, cw:wide, cd:long, core:c, belt:true, apseW:26, domes:[{x:1.6, y:c.h + 3.5, z:0, R:3.55, H:6.0}].concat([[-x, -z], [-x, z], [x, -z], [x, z]].map(([a, b]) => ({x:a, y, z:b, R, H:4.4, mat:MAT.lead})))}); }
  // St Demetrius: 14.8 m wide, gables 17.26 m, dome 29.65 m; a low gallery on three sides with two stair towers toward the west
  { const g = put('demetrius', {h:14.3, belt:true, domes:[{x:.4, y:17.6, z:0, R:3.4, H:6.6}]}), s = S.demetrius, W = 3.1, gh = 5.2;
    [-1, 1].forEach(k => { block(g, MAT.stone, W * .3, -1, k * (s.w / 2 + W / 2), s.d - W * .6, gh + 1, W); block(g, MAT.trim, W * .3, gh, k * (s.w / 2 + W / 2), s.d - W * .6, .35, W + .3);
      block(g, MAT.stone, -s.d / 2 + 1.6, -1, k * (s.w / 2 + W / 2 + .2), 5.4, 11.6, W + .5); solid(g, new THREE.ConeGeometry(3.6, 2.6, 4).rotateY(PI / 4).scale(1, 1, .72), MAT.lead, -s.d / 2 + 1.6, 11.9, k * (s.w / 2 + W / 2 + .2));
      for (let i = 0; i < 3; i++) solid(g, ext(slit(.6, 2), .1), MAT.dark, 1.5 + i * 2.6 - 1.5, 1.6, k * (s.w / 2 + W) - (k < 0 ? .1 : 0)).castShadow = false; solid(g, ext(slit(.5, 2), .1), MAT.dark, -s.d / 2 + 1.6, 6.6, k * (s.w / 2 + W + .45) - (k < 0 ? .1 : 0)).castShadow = false; });
    block(g, MAT.stone, -s.d / 2 - W / 2, -1, 0, W, gh + 1, s.w + W * 2); block(g, MAT.trim, -s.d / 2 - W / 2, gh, 0, W + .3, .35, s.w + W * 2 + .3); solid(g, ext(slit(2.2, 3.6), .12), MAT.dark, -s.d / 2 - W - .02, 0, 0, -PI / 2).castShadow = false; }
  put('nativity', {h:12.6, belt:true, domes:[{x:.6, y:15.9, z:0, R:3.1, H:5.2, mat:MAT.lead}]});
  put('george', {h:10.6, domes:[{x:.4, y:13.6, z:0, R:2.7, H:4.4, mat:MAT.lead}]});
  put('saviour', {h:10.8, belt:true, domes:[{x:.4, y:13.6, z:0, R:2.6, H:4.6, mat:MAT.lead}]});
  put('convent', {h:11, mat:MAT.trim, domes:[{x:.4, y:14.1, z:0, R:2.8, H:4.4, mat:MAT.lead}]});
  put('market', {h:7.4, domes:[{x:.2, y:9.4, z:0, R:1.8, H:3.2, mat:MAT.lead}]});
}
const lowest = (x, z, a, b, ry) => { let y = 1e9; const c = Math.cos(ry), s = Math.sin(ry); for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) y = Math.min(y, groundY(x + u * b * c + v * a * s, z - u * b * s + v * a * c)); return y; };

// ---------- walls ----------
function tower(kit, x, z, yaw, o){   // a square log tower. o.gate: the road runs through it along local x
  const s = o.s || 6.4, h = o.h || 9.5, r = rng(Math.round(x * 7 + z * 3) + 900), y = lowest(x, z, s / 2, s / 2, yaw) - .3, st = .44, rad = .235, G = o.gate ? 1.75 : 0, gh = 4.4; TOWERS.push({x, z, r:s * .72}); kit.at = mtx(x, y, z, 0, yaw, 0);
  if (TIMBER_MADE) { const tall = mtx(0, 0, 0, 0, 0, 0, 1, h / 10, 1); kit.part(G ? 'gate' : 'tower', G ? tall : mtx(0, h - 10, 0)); if (G) kit.part(o.open ? 'leavesOpen' : 'leaves', tall); kit.at = null; return; }   // made 10 m high; a lower tower stands deeper in the bank, a higher gate is stretched
  for (let i = 0; i * st < h; i++) { const yy = i * st + .2, half = G && yy < gh, c = () => r.pick(LOGS);
    for (const k of [-1, 1]) { kit.log(c(), 0, yy, k * s / 2, s + .7, rad, 0); if (half) for (const q of [-1, 1]) kit.log(c(), k * s / 2, yy + st / 2, q * (s / 4 + G / 2), s / 2 - G + .3, rad, PI / 2); else kit.log(c(), k * s / 2, yy + st / 2, 0, s + .7, rad, PI / 2); }
    if (half) for (const q of [-1, 1]) kit.log(c(), 0, yy, q * G, s, rad, 0); }
  if (G && o.open) for (const q of [-1, 1]) kit.put('box', 0x6b523a, -s / 2 - 1.1, gh / 2, q * (G + .1), G * 1.8, gh, .16);   // its leaves stand open: this is the way out for those who can get away
  else if (G) { kit.put('black', 0xffffff, .2, gh / 2, 0, .3, gh, G * 2); kit.put('box', 0x6b523a, -s / 2 + .5, gh / 2, 0, .2, gh, G * 1.9); }
  const o2 = s + 1.5; for (const k of [-1, 1]) { kit.put('box', 0x5e4733, 0, h + .55, k * o2 / 2, o2, 1.1, .16); kit.put('box', 0x5e4733, k * o2 / 2, h + .55, 0, .16, 1.1, o2); for (const q of [-1, 1]) kit.post(0x57432f, k * o2 / 2 * .96, h, q * o2 / 2 * .96, 2.7, .14); for (let i = -1; i < 2; i++) { kit.put('black', 0xffffff, k * (s / 2 + .22), h * .72, i * s * .3, .08, .5, .22); kit.put('black', 0xffffff, i * s * .3, h * .72, k * (s / 2 + .22), .22, .5, .08); } }
  kit.put('box', 0x57432f, 0, h + .05, 0, o2, .16, o2); kit.put('pyr', 0x5a4a3c, 0, h + 2.7 + 1.9, 0, o2 + 1, 3.8, o2 + 1); kit.at = null;
}
function buildCityWalls(kit){
  const r = rng(1158), at = (x, z) => groundY(x, z);
  for (const k in LINES) { const l = LINES[k]; if (l.front) continue; const P = l.pts, low = l.bank === 0;
    const runs = []; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], D = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / D, uz = (q[1] - p[1]) / D; let free = [[0, D]];   // the wall runs right up to the face of each gate
      for (const g of Object.values(GATES)) { const c = (g.x - p[0]) * ux + (g.z - p[1]) * uz, off = Math.abs((g.x - p[0]) * uz - (g.z - p[1]) * ux), R = g.stone ? 5.9 : 2.9; if (off < R) { const h = Math.sqrt(R * R - off * off); free = free.flatMap(([s, e]) => [[s, Math.min(e, c - h)], [Math.max(s, c + h), e]]).filter(([s, e]) => e - s > .3); } }
      free.forEach(([s, e]) => runs.push([[p[0] + ux * s, p[1] + uz * s], [p[0] + ux * e, p[1] + uz * e]])); }
    for (const [a, b] of runs) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 5.6)), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, yaw = Math.atan2(-ux, -uz);
      for (let j = 0; j < n; j++) { const c = (j + .5) / n * L, x = a[0] + ux * c, z = a[1] + uz * c, len = L / n;
        const e = [-1, 0, 1].map(q => at(x + ux * q * len / 2, z + uz * q * len / 2)), y0 = Math.min(...e) - .35, top = Math.max(...e) + (low ? 5.2 : 3.6), floor = top - 1.35; kit.at = mtx(x, 0, z, 0, yaw, 0);   // outside is local -x
        for (let y = y0 + .2, m = 0; y < top; y += .5, m++) { kit.log(r.pick(LOGS), -1.35, y, 0, len + .3, .27, PI / 2); if (y < floor) { kit.log(r.pick(LOGS), 1.2, y, 0, len + .3, .27, PI / 2); if (m % 2) kit.log(r.pick(LOGS), -.05, y + .25, -len / 2, 3.3, .22, 0); } }
        WALK.push({k, x, z, y:floor + .07, ox:-Math.cos(yaw), oz:Math.sin(yaw), ux, uz, len, face:Math.atan2(-Math.cos(yaw), Math.sin(yaw))}); kit.put('box', 0x6b523a, 0, floor, 0, 2.7, .14, len); for (const q of [-1, 1]) kit.post(0x57432f, 1.2, floor, q * len * .46, 2.8, .1), kit.post(0x57432f, -1.35, top, q * len * .46, 1.35, .1);
        const an = .48; for (const s of [-1, 1]) { kit.put('box', r.pick(LOGS), -.08 + s * .98, floor + 3.1, 0, 2.25, .12, len + .1, 0, 0, -s * an); kit.put('snow', 0xffffff, -.08 + s * .96, floor + 3.3, 0, 2.2, .4, len + .05, 0, 0, -s * an); }
        kit.at = null; } } }
  const yawOn = (k, x, z) => { const P = LINES[k].pts, o = {}; lineDist(x, z, P, o); const i = Math.min(P.length - 2, Math.floor(o.at)); return Math.atan2(-(P[i + 1][0] - P[i][0]), -(P[i + 1][1] - P[i][1])); };
  for (const k in GATES) { const g = GATES[k]; g.yaw = yawOn(g.line, g.x, g.z); if (!g.stone) tower(kit, g.x, g.z, g.yaw, {gate:true, open:k === 'trade', s:7.6, h:k === 'volga' ? 11 : 10}); }
  [[52, 111, 'south'], [84, 124, 'volga'], [170, 84, 'volga'], [176, 58, 'midSouth'], [222, 20, 'midSouth'], [304, -106, 'midEast'], [250, -178, 'midEast'], [122, -160, 'midNorth'], [32, -144, 'north'], [374, -154, 'eastSouth'], [330, -204, 'eastNorth'], [12, 79, 'south']].forEach(([x, z, k]) => tower(kit, x, z, yawOn(k, x, z), {s:6.2, h:k === 'volga' ? 10 : 8}));
}
function buildStoneworks(scene){
  // the Silver Gate at the eastern tip: white stone, plain; nothing of it survives
  { const g = GATES.silver, G = new THREE.Group(); G.position.set(g.x, groundY(g.x, g.z) - .2, g.z); G.rotation.y = g.yaw; scene.add(G); TOWERS.push({x:g.x, z:g.z, r:9});
    solid(G, alongX(ext(archShape(12.4, 11.5, 2.4, 5.6), 10)), MAT.stone, -5, 0, 0); block(G, MAT.trim, 0, 11.5, 0, 10.5, .35, 12.9); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) block(G, MAT.stone, s * 4.95, 11.8, -5.2 + i * 2.6, .5, 1.6, 1.5); for (let i = 1; i < 4; i++) block(G, MAT.stone, -4.95 + i * 2.48, 11.8, s * 6, 1.4, 1.6, .5); }
    block(G, MAT.dark, .5, 0, 0, .3, 7.6, 4.8); }
  // the citadel wall: 1 to 1.7 m thick, white stone, with its gate and the church of Joachim and Anna above it
  const H = 6.2, gx = 178, gz = -35; for (let i = 0; i < CITADEL.length - 1; i++) { const a = CITADEL[i], b = CITADEL[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 5), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let j = 0; j < n; j++) { const u = (j + .5) / n, x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u); BLOCKED.push({x, z, r:5}); if (Math.hypot(x - gx, z - gz) < 7) continue; const g = new THREE.Group(); g.position.set(x, groundY(x, z), z); g.rotation.y = ry; scene.add(g); block(g, MAT.stone, 0, -1.2, 0, L / n + .3, H + 1.2, 1.6); for (const q of [-.25, .25]) block(g, MAT.stone, q * L / n, H, .5, L / n * .3, 1.3, .5); } }
  { const G = new THREE.Group(); G.position.set(gx, groundY(gx, gz) - .2, gz); G.rotation.y = 24 * DEG; scene.add(G); solid(G, ext(archShape(12, 8.6, 2.2, 4.4), 12.5), MAT.stone, 0, 0, -6.25); block(G, MAT.trim, 0, 8.6, 0, 12.5, .35, 13); BLOCKED.push({x:gx, z:gz, r:12});
    church(G, {x:0, y:8.9, z:0, w:8, d:7.4, h:3.8, drum:1.7, drumH:2.9, mat:MAT.lead}); }
}

// ---------- houses ----------
function cabin(kit, o, r){   // the simpler house used away from the Golden Gate: same build, fewer and fatter logs
  const {x, z, ry, w, d} = o, st = .42, rad = .225, n = o.rows, y = lowest(x, z, d / 2, w / 2, ry) - .15, top = n * st + .1, rise = d * r.r(.5, .64), hd = d / 2, tone = r.pick(LOGS), lc = () => r() < .6 ? tone : r.pick(LOGS); HOUSES.push(Object.assign({y}, o)); kit.at = mtx(x, y, z, 0, ry, 0);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { kit.log(lc(), 0, .2 + i * st, s * (hd - .1), w + .6, rad, 0); kit.log(lc(), s * (w / 2 - .1), .2 + i * st + st / 2, 0, d + .6, rad, PI / 2); }
  for (let i = 0; i * st < rise - .3; i++) { const L = d * (1 - (i + .5) * st / rise); for (const s of [-1, 1]) kit.log(lc(), s * (w / 2 - .1), top + .3 + i * st, 0, L, rad, PI / 2); }
  const sl = Math.hypot(hd + .55, rise * (hd + .55) / hd), an = Math.atan2(rise, hd), oh = w + 1.1; for (const s of [-1, 1]) { const mz = s * (hd + .55) / 2, my = top + rise - Math.sin(an) * sl / 2 + .22; kit.put('box', 0x5a4a3c, 0, my, mz, oh, .12, sl, s * an, 0, 0); kit.put('snow', 0xffffff, 0, my + .3, mz - s * .05, oh, .5, sl * .97, s * an, 0, 0); }
  kit.put('black', 0xffffff, w / 2 + .06, .95, d * .1, .1, 1.7, .95); kit.put('black', 0xffffff, w / 2 + .1, top + rise * .55, 0, .1, .34, .5); kit.put('black', 0xffffff, -w / 2 - .1, top + rise * .55, 0, .1, .34, .5); for (const s of [-1, 1]) kit.put('black', 0xffffff, w * .2 * s, top * .62, hd + .1, .6, .26, .1), kit.put('black', 0xffffff, w * .2 * s, top * .62, -hd - .1, .6, .26, .1);
  kit.at = null; o.smoke = [x + Math.cos(ry) * (w / 2 + .1), y + top + rise * .6, z - Math.sin(ry) * (w / 2 + .1)]; return y;
}
function chapel(kit, x, z, ry, r){   // one of the city's many wooden churches: tall log box, steep roof, small cupola, altar to the east
  const o = {x, z, ry, w:8, d:6, rows:12}; const y = cabin(kit, o, r), top = 12 * .42, ridge = y + top + 6 * .58; BLOCKED.push({x, z, r:9}); kit.at = mtx(x, y, z, 0, ry, 0); for (let i = 0; i < 9; i++) { kit.log(LOGS[i % 7], w2(5.6), .2 + i * .42, 0, 3.6, .22, PI / 2); for (const s of [-1, 1]) kit.log(LOGS[(i + 2) % 7], 4.8, .2 + i * .42, s * 1.8, 1.8, .22, 0); } kit.put('snow', 0xffffff, 4.8, 4.25, 0, 2.2, .6, 4.2);
  const t = ridge - y; kit.put('box', 0x6d5138, 0, t + .4, 0, 1.5, 2, 1.5); kit.put('pyr', 0x57432f, 0, t + 2.3, 0, 2, 2.2, 2); kit.post(0x57432f, 0, t + 3.1, 0, 1.7, .07); kit.log(0x57432f, 0, t + 4.3, 0, .9, .07, PI / 2); kit.at = null;
}
const w2 = v => v;
const nearStreet = (x, z) => { let best = {d:1e9}; STREETS.forEach(s => { for (let i = 0; i < s.pts.length - 1; i++) { const q = segDist(x, z, s.pts[i], s.pts[i + 1]); if (q.d - s.w < best.d) best = {d:q.d - s.w, a:-Math.atan2(s.pts[i + 1][1] - s.pts[i][1], s.pts[i + 1][0] - s.pts[i][0])}; } }); return best; };
function buildCityHouses(kits, smokes){
  const r = rng(1185), wallsNear = (x, z) => { let d = 1e9; for (const k in LINES) { const l = LINES[k], q = lineDist(x, z, l.pts, _o); d = Math.min(d, q - (l.ditch && !l.front && _o.side > 0 ? 23 : l.bank ? l.bank + 5 : 5)); } return d; };
  const slope = (x, z) => Math.hypot(groundY(x + 4, z) - groundY(x - 4, z), groundY(x, z + 4) - groundY(x, z - 4)) / 8;
  const free = (x, z, R, gap) => x > 60 + R || z < -66 - R || z > 66 + R ? wallsNear(x, z) > R && nearStreet(x, z).d > R + .3 && slope(x, z) < (z > 40 ? .28 : .2) && !BLOCKED.some(b => Math.hypot(b.x - x, b.z - z) < b.r + R) && !TOWERS.some(b => Math.hypot(b.x - x, b.z - z) < b.r + R + 1) && !HOUSES.some(h => Math.hypot(h.x - x, h.z - z) < R + Math.max(h.w, h.d) * .56 + gap) : false;
  // the prince's and the bishop's courts: large timber halls inside the citadel
  [[205, -34, 30, 13, 7, 13], [231, -21, 60, 10, 6, 12], [216, -19, 60, 10, 6, 11]].forEach(([x, z, a, w, d, rows]) => { const o = {x, z, ry:a * DEG, w, d, rows}; cabin(kits.middle, o, r); smokes.push(o.smoke); });
  [[92, -70, 'newTown'], [150, 96, 'newTown'], [168, -128, 'middle'], [246, -146, 'middle'], [322, -172, 'east'], [380, -196, 'east']].forEach(([x, z, k]) => { if (k !== 'newTown' || slope(x, z) < .25) chapel(kits[k], x, z, 20 * DEG, r); });
  const want = {newTown:58, middle:34, east:30}, made = {};
  for (const k in want) { const poly = TOWNS[k], b = boxOf(poly, 0); let n = 0; for (let i = 0; i < 9000 && n < want[k]; i++) { const x = r.r(b[0], b[1]), z = r.r(b[2], b[3]); if (!inside(x, z, poly)) continue; const w = r.r(5.6, 7.8), d = r.r(4.6, 5.8), R = Math.max(w, d) * .56; const s = nearStreet(x, z); if (s.d > 26 && r() < .6 && i < 5000 || !free(x, z, R, 1.5)) continue;
      const o = {x, z, ry:s.a + (r() < .55 ? 0 : PI / 2) + r.r(-.14, .14), w, d, rows:r.pick([6, 7, 7, 8])}; cabin(kits[k], o, r); if (n % 4 === 0) smokes.push(o.smoke); n++;
      if (r() < .5) { const e = o.ry, q = r() < .5 ? 1 : -1, px = x + Math.sin(e) * q * (d / 2 + 2.6), pz = z + Math.cos(e) * q * (d / 2 + 2.6), L = r.r(5, 8); if (nearStreet(px, pz).d > 3 && wallsNear(px, pz) > 3 && !HOUSES.some(h => h !== o && h.x !== x && Math.hypot(h.x - px, h.z - pz) < 6) && !BLOCKED.some(b => Math.hypot(b.x - px, b.z - pz) < b.r + 3)) kits[k].put('box', r.pick(LOGS), px, groundY(px, pz) + .65, pz, L, 1.5, .1, 0, e, 0); } } made[k] = n; }
  return made;
}
// the wooden Ascension monastery on its spur outside the walls, south-west
function buildSpur(kit, smokes){ const r = rng(1218); chapel(kit, -12, 158, 25 * DEG, r); [[-24, 150, .3], [-20, 168, 1.4], [-2, 168, .2]].forEach(([x, z, ry]) => { const o = {x, z, ry, w:6, d:4.8, rows:6}; cabin(kit, o, r); smokes.push(o.smoke); }); }

const wild2 = (x, z) => fbm(x * .06 + 31, z * .06);
function buildWoods(kit){
  const r = rng(4242), spots = [], fir = (x, z, h) => { const y = groundY(x, z) - .2; kit.post(0x4c3a2b, x, y, z, h * .3, h * .026); for (let i = 0; i < 3; i++) { const u = i / 3, s = h * .2 * (1 - u * .7); kit.put('cone', [0x2f4436, 0x35503d, 0x2b3f35][i], x, y + h * (.3 + u * .55), z, s, h * .44, s, 0, r() * 6, 0); } };
  for (let i = 0; i < 9000 && spots.length < 420; i++) { const x = r.r(LAND.x0 + 3, LAND.x1 - 3), z = r.r(LAND.z0 + 3, LAND.z1 - 3), dk = lineDist(x, z, KLYAZMA.line, _o), far = _o.side < 0; if (dk < 27) continue; const dl = lineDist(x, z, LYBED.line, _o), north = _o.side > 0 && x < 450; if (dl < 13) continue;
    const wild = fbm(x * .022 + 5, z * .022 + 9); let ok = north && dl > 14 ? wild > .42 : (x > 20 && far && z > -60) ? wild > .46 : x < -108 ? (z < -95 || z > 84) && wild > .47 : x < -40 && z < -66 && z > -172 && wild > .44; if (x > 440) ok = ok || wild > .55 && dk > 40; if (!ok || x > -112 && x < 10 && Math.abs(z) < 68 || inside(x, z, TOWNS.newTown) || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 4)) continue;
    if (Math.abs(z) < 90 && x < -108 && x > -140) continue; spots.push([x, z]); if (CLEARED.some(c => inBox(x, z, c))) { r(); r(); r(); r(); continue; } FIRS.push([x, z]); fir(x, z, r.r(6, 11.5)); }
  for (let i = 0, n = 0; i < 6000 && n < 210; i++) { const x = r.r(-60, LAND.x1 - 6), z = r.r(LAND.z0 + 5, LAND.z1 - 5); if (inside(x, z, PLATEAU) || Math.abs(z) < 72 && x < 40 || nearStreet(x, z).d < 4 || wild2(x, z) < .5) continue; const s = Math.hypot(groundY(x + 3, z) - groundY(x - 3, z), groundY(x, z + 3) - groundY(x, z - 3)) / 6; if (s < .22 || lineDist(x, z, LINES.volga.pts) < 12) continue; n++;
    FIRS.push([x, z]); if (r() < .55) { fir(x, z, r.r(2.2, 5.5)); continue; }
    const y = groundY(x, z) - .1, m = 8 + Math.floor(r() * 5), hh = r.r(1.3, 2.6); for (let j = 0; j < m; j++) { const a = j / m * TAU + r(), h = hh * r.r(.6, 1.1), q = r.r(.2, .75), mid = [x + Math.cos(a) * h * q * .4, y + h * .5, z + Math.sin(a) * h * q * .4]; kit.beam(0x5a4838, [x, y, z], mid, .035); kit.beam(0x4c3a2b, mid, [x + Math.cos(a + .3) * h * q, y + h, z + Math.sin(a + .3) * h * q], .022); } kit.put('snow', 0xffffff, x, y + .15, z, 1.7, .5, 1.5, 0, r() * 3, 0); }   // young firs and bare thickets on the steep banks
  return spots.length;
}
