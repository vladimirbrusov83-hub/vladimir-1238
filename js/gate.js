// The Golden Gate as finished in 1164, after N. N. Voronin (1961) and the 1779 survey he published: two parallel stone walls, one tall
// round arch about 14 m high, a timber fighting deck across the passage, an open deck with broad battlements, a small one-domed church set back to the east.
// Left out on purpose: the round corner towers and the side buildings (after 1795).
'use strict';
const GATE_LEAVES = [], gateAt = t => (1 - sstep(4, 9.5, t)) * 1.5;   // the leaves swing shut as the army comes into sight, and stay shut
const setGate = t => { const a = gateAt(t); GATE_LEAVES.forEach(l => { l.g.rotation.y = l.s * a; }); };
function archShape(w, h, a, s){   // a wall w wide and h high with a round-headed opening, half-width a, springing at height s
  const p = new THREE.Shape(); p.moveTo(-w / 2, 0); p.lineTo(-a, 0); p.lineTo(-a, s); p.absarc(0, s, a, PI, 0, true); p.lineTo(a, 0); p.lineTo(w / 2, 0); p.lineTo(w / 2, h); p.lineTo(-w / 2, h); p.closePath(); return p; }
const ext = (shape, d) => new THREE.ExtrudeGeometry(shape, {depth:d, bevelEnabled:false, curveSegments:14});
const alongX = g => g.rotateY(PI / 2);   // drawing faces west/east: shape x -> -z, depth -> +x
function solid(scene, geo, mat, x, y, z, ry){ const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry || 0; m.castShadow = m.receiveShadow = true; scene.add(m); return m; }
const block = (scene, mat, x, y, z, w, h, d) => solid(scene, new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
const slit = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, PI, false); s.closePath(); return s; };

function domeOn(scene, x, y, z, R, H, gold){   // drum with slit windows and a carved belt, helmet dome, cross
  solid(scene, new THREE.CylinderGeometry(R, R, H, 24), MAT.trim, x, y + H / 2, z);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8, g = ext(slit(R * .26, H * .62), .08); const o = solid(scene, g, MAT.dark, x + Math.sin(a) * (R - .03), y + H * .16, z + Math.cos(a) * (R - .03), a); o.castShadow = false;
    const f = ext(slit(R * .42, H * .72), .06); solid(scene, f, MAT.trim, x + Math.sin(a) * (R - .05), y + H * .11, z + Math.cos(a) * (R - .05), a); }
  const n = 24, tooth = (w, h, d, px, py, pz, ry) => solid(scene, new THREE.BoxGeometry(w, h, d), MAT.trim, px, py, pz, ry);
  for (let i = 0; i < n; i++) { const a = i / n * TAU; tooth(.22, .2, .22, x + Math.sin(a) * (R + .05), y + H * .93, z + Math.cos(a) * (R + .05), a + PI / 4); tooth(.1, .34, .12, x + Math.sin(a) * (R + .04), y + H * .82, z + Math.cos(a) * (R + .04), a); }
  solid(scene, new THREE.CylinderGeometry(R * 1.1, R * 1.04, .28, 24), MAT.trim, x, y + H + .1, z);
  const prof = [[1.08, 0], [1.12, .1], [1.1, .3], [1.0, .56], [.82, .82], [.58, 1.03], [.34, 1.19], [.14, 1.33], [.05, 1.46], [.035, 1.62]].map(([r, h]) => new THREE.Vector2(r * R, h * R));   // a warrior's helmet, never an onion
  solid(scene, new THREE.LatheGeometry(prof, 28), gold || MAT.gold, x, y + H + .22, z);
  const cy = y + H + .22 + R * 1.6, k = R * .42; solid(scene, new THREE.SphereGeometry(R * .09, 10, 8), MAT.gold, x, cy, z);
  block(scene, MAT.gold, x, cy, z, .1, k * 2.4, .12); block(scene, MAT.gold, x, cy + k * 1.4, z, .1, .12, k * 1.5);
  return cy + k * 2.4;
}
// a small cross-domed church, apses to the east. w = north-south width, d = east-west depth
function church(scene, o){
  const {x, y, z, w, d, h} = o, cuts = [-.5, -.19, .19, .5];
  const gable = (W, H) => { const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H);
    for (let i = 3; i > 0; i--) { const a = cuts[i] * W, b = cuts[i - 1] * W, r = (a - b) / 2; s.absarc((a + b) / 2, H, r, 0, PI, false); } s.closePath(); return s; };   // three rounded gables (zakomary)
  solid(scene, alongX(ext(gable(w, h), d)), MAT.stone, x - d / 2, y, z); solid(scene, ext(gable(d, h), w), MAT.stone, x, y, z - w / 2);
  const face = (W, px, pz, ry, portal) => { const g = new THREE.Group(); g.position.set(px, y, pz); g.rotation.y = ry; scene.add(g);
    cuts.forEach((c, i) => { const p = block(g, MAT.trim, c * W * (i % 3 ? 1 : .965), 0, .09, .5, h, .2); p.castShadow = false; });
    for (let i = 0; i < 3; i++) { const a = cuts[i] * W, b = cuts[i + 1] * W, r = (b - a) / 2;
      const ring = new THREE.Shape(); ring.absarc(0, 0, r, 0, PI, false); ring.absarc(0, 0, r - .22, PI, 0, true); solid(g, ext(ring, .22), MAT.trim, (a + b) / 2, h, 0);
      const wd = solid(g, ext(slit(.42, portal && i === 1 ? 1.3 : 2.1), .1), MAT.dark, (a + b) / 2, h * (portal && i === 1 ? .8 : .52), -.02); wd.castShadow = false; } 
    return g; };
  const west = face(w, x - d / 2, z, -PI / 2, true); face(d, x, z + w / 2, 0); face(d, x, z - w / 2, PI);
  solid(west, ext(slit(1.2, 2.3), .14), MAT.dark, 0, 0, .02);
  [[-.31, .19], [0, .2], [.31, .19]].forEach(([c, r]) => { const R = w * r * .82, H = h * .86; solid(scene, new THREE.CylinderGeometry(R, R, H, 18), MAT.stone, x + d / 2, y + H / 2, z + c * w);
    solid(scene, new THREE.SphereGeometry(R, 18, 8, 0, TAU, 0, PI / 2), MAT.trim, x + d / 2, y + H, z + c * w); });
  const R = o.drum, top = y + h + w * .19; block(scene, MAT.trim, x + d * .04, top - .5, z, R * 2.15, .75, R * 2.15);
  return domeOn(scene, x + d * .04, top + .2, z, R, o.drumH, o.mat);
}
function buildGate(scene, kit){
  const G = GATE, a = G.pass, r = rng(1164);
  if (GATE_MADE) placeGate(scene); else oldGate(scene);
  // the timber fighting deck across the passage: beams in sockets, planks, a breast-high log front
  for (let i = 0; i < 6; i++) kit.log(r.pick(LOGS), G.x0 + .9 + i * 1.75, G.lower - .28, 0, a * 2 + .6, .2, PI / 2);
  for (let i = 0; i < 12; i++) kit.put('box', r.pick(LOGS), G.x0 + 4.8, G.lower - .05, -a + .23 + i * .46, 9.4, .1, .43);
  for (let i = 0; i < 4; i++) kit.log(r.pick(LOGS), G.x0 + .5, G.lower + .16 + i * .3, 0, a * 2 + .1, .165, PI / 2);
}
function oldGate(scene){   // drawn from simple shapes; the fallback, and ?gate=old
  const G = GATE, W = G.half * 2, H = 16.3, skin = .85, core = W - skin * 2, a = G.pass, spring = 11.25, r = rng(1164);
  // the passage: ribs and recesses, following the 1:1 rhythm of the surveyed plan
  let x = G.x0; [1.7, 1.3, 1.3, 1.3, 1.3, 3.6, 1.3, 1.3, 1.3, 1.3, 1.8].forEach((t, i) => { const rib = i % 2 === 0;
    solid(scene, alongX(ext(rib ? archShape(core, H, a, spring) : archShape(core, H, a + .42, spring), t)), MAT.stone, x, 0, 0);
    if (rib) [-1, 1].forEach(s => { block(scene, MAT.trim, x + t / 2, spring - .28, s * (a + .02), t + .16, .3, .34); });
    x += t; });
  // outer sides: tall round-headed niches that keyed the stone into the earth banks
  [-1, 1].forEach(s => { const p = new THREE.Shape(), L = 17.5; p.moveTo(-L / 2, 0); const hs = s < 0 ? [13.6, 13.6, 13.6, 13.6, 13.6] : [13.6, 12.4, 11.2, 10.2, 13.6];   // the south side is broken up by the inner stair
    hs.forEach((h, i) => { const c = -L / 2 + 2.15 + i * 3.3, q = 1; p.lineTo(c - q, 0); p.lineTo(c - q, h - q); p.absarc(c, h - q, q, PI, 0, true); p.lineTo(c + q, 0); });
    p.lineTo(L / 2, 0); p.lineTo(L / 2, H); p.lineTo(-L / 2, H); p.closePath();
    solid(scene, ext(p, skin), MAT.stone, (G.x0 + G.x1) / 2, 0, s > 0 ? G.half - skin : -G.half); });
  // cornice, deck, battlements with broad merlons
  const cx = (G.x0 + G.x1) / 2, D = G.x1 - G.x0;
  block(scene, MAT.trim, cx, H - .35, 0, D + .3, .3, W + .3); block(scene, MAT.stone, cx, H, 0, D + .5, G.deck - H, W + .5);
  const par = (L, px, pz, ry) => { const g = new THREE.Group(); g.position.set(px, G.deck, pz); g.rotation.y = ry; scene.add(g); block(g, MAT.stone, 0, 0, 0, L, .85, .5);
    const n = Math.round(L / 2.45), step = L / n; for (let i = 0; i <= n; i++) { const e = i === 0 || i === n, w = e ? .95 : 1.55; block(g, MAT.stone, -L / 2 + i * step + (i === 0 ? w / 2 : i === n ? -w / 2 : 0), .85, 0, w, 1.05, .5); block(g, MAT.trim, -L / 2 + i * step + (i === 0 ? w / 2 : i === n ? -w / 2 : 0), 1.9, 0, w + .1, .12, .62); } };
  par(W + .5, G.x0 + .02, 0, PI / 2); par(W + .5, G.x1 - .02, 0, PI / 2); par(D + .1, cx, G.half, 0); par(D + .1, cx, -G.half, 0);
  // the Church of the Deposition of the Robe, pushed east so the field side of the deck is wider
  G.top = church(scene, {x:-1.7, y:G.deck, z:0, w:9.7, d:8.4, h:4.3, drum:2.15, drumH:3.6});
  // the smaller arch the gate leaves close against, and the leaves themselves: oak under sheets of gilded copper
  const sm = archShape(a * 2 + .8, 8.3, a - .45, 5.1); solid(scene, alongX(ext(sm, .85)), MAT.stone, G.x0 + 3.0, 0, 0); block(scene, MAT.trim, G.x0 + 3.42, 8.2, 0, 1.0, .22, a * 2 + .5);
  [-1, 1].forEach(s => { const L = new THREE.Group(), hz = s * 2.69, X = G.x0 + 4.16; GATE_LEAVES.push({g:L, s}); const at = (x, z) => [x - X, s * z - hz];   // each leaf hangs on its hinge
    const add = (mat, x, y, z, w, h, d) => { const q = at(x, z); block(L, mat, q[0], y, q[1], w, h, d); }; add(MAT.copper, G.x0 + 4.05, .05, 1.36, .22, 7.75, 2.66);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { add(MAT.gold, G.x0 + 3.92, .22 + i * 1.09, .74 + j * 1.24, .08, .93, 1.08); const q = at(G.x0 + 3.88, .74 + j * 1.24); solid(L, new THREE.SphereGeometry(.13, 8, 6), MAT.gold, q[0], .69 + i * 1.09, q[1]); }
    add(MAT.iron, G.x0 + 3.86, 3.6, .16, .1, .5, .12); mergeStatic(L); L.traverse(o => { o.userData.moving = o.isMesh; }); L.position.set(X, 0, hz); scene.add(L); });
  const door = solid(scene, ext(slit(1.15, 2.1), .06), MAT.dark, G.x0 + 7.2, G.lower, a + .38, PI); door.castShadow = false;   // from the stair inside the south wall
  const win = solid(scene, ext(slit(.4, 1.2), .06), MAT.dark, G.x0 - .02, 13.1, 5.1, -PI / 2); win.castShadow = false;       // a small window lighting that stair (likely, not certain)
}
