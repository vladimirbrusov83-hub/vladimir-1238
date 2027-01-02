// The Mongol camp west of the city, north of the road. Tent form, white felt, the collar that serves as a chimney, doors to the south and
// carts drawn up either side follow William of Rubruck (1253). How this camp was laid out is not recorded.
'use strict';
const BATU = {x:-146, z:-64, R:5.4};
const CAMP = {tents:[], carts:[], fires:[], lines:[], stacks:[]};   // footprints, also used to keep people out
(() => { const r = rng(1237);
  CAMP.tents.push(Object.assign({chief:true}, BATU));
  for (const x of [-169, -120, -109]) for (let i = 0; i < 6; i++) { const z = -87 + i * 13.2 + (x === -120 ? 5 : 0); if (z < -16) CAMP.tents.push({x:x + r.r(-.9, .9), z:z + r.r(-1, 1), R:r.r(2.5, 3.1)}); }
  [[-159, -88], [-146, -84], [-133, -89], [-134, -50], [-134, -36], [-158, -48], [-159, -33], [-133, -20], [-160, -19]].forEach(([x, z]) => CAMP.tents.push({x, z, R:r.r(2.5, 3.1)}));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) CAMP.carts.push({x:BATU.x + s * 8.6, z:BATU.z - 6 + i * 4.3, ry:r.r(-.06, .06), big:true});
  [[-126.5, -74, .3], [-126.5, -60, -.2], [-164, -26, 1.2], [-115, -36, .1], [-115, -62, .2], [-127, -29, 1.4], [-157, -77, .1]].forEach(([x, z, ry]) => CAMP.carts.push({x, z, ry}));
  [[-156, -41], [-127, -80], [-164, -54], [-140, -29], [-154, -26], [-114.5, -49], [-114.5, -25], [-126.8, -44], [-139.5, -78]].forEach(([x, z]) => CAMP.fires.push({x, z, s:1.7}));
  for (const z of [57, 66, 75]) CAMP.lines.push({x0:-170, x1:-122, z});
  CAMP.stacks.push({x:-103, z:-30, ry:.1}, {x:-103, z:-40, ry:-.1}, {x:-168.5, z:-12, ry:1.5});
})();
const FELT = winterMat({color:0xffffff, vertexColors:true, roughness:.96}, {snow:.45});
function yurtGeo(){   // radius 1, wall height .62, crown at 1.12: felt over a round lattice, bound with ropes, a collar for the smoke
  const p = [], n = [], c = [], add = (g, k) => { g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); c.push(...k); } };
  const cyl = (a, b, h, y, s) => new THREE.CylinderGeometry(a, b, h, s || 18, 1, true).translate(0, y, 0), rope = [.34, .27, .2], band = [.42, .13, .1];
  add(cyl(1, 1.02, .66, .3), [1, 1, 1]); add(cyl(.62, 1.05, .28, .74), [.96, .95, .92]); add(cyl(.24, .62, .2, .98), [.9, .88, .84]); add(cyl(.2, .22, .14, 1.13, 12), band); add(new THREE.CircleGeometry(.2, 12).rotateX(-PI / 2).translate(0, 1.12, 0), [.03, .025, .02]);
  for (const y of [.2, .46]) add(cyl(1.03, 1.03, .025, y), rope); add(cyl(1.055, 1.055, .05, .6), band); for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(.02, .02, .5).rotateX(.58).translate(0, .89, .62).rotateY(i / 9 * TAU + .35), rope);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
function wheelGeo(){   // radius 1, turning on the z axis: rim, eight spokes, hub
  const p = [], n = [], add = g => { g = g.index ? g.toNonIndexed() : g; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); }; add(new THREE.TorusGeometry(.9, .1, 4, 16)); for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(1.75, .11, .1).rotateZ(i * PI / 4)); add(new THREE.CylinderGeometry(.2, .2, .4, 8).rotateX(PI / 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return paint(g, () => 1); }
const campFrom = u => S2 + 2 + u * 20;   // when the piece at place u in the building order goes up
function buildCamp(scene, smokes){ return staging(scene, 'camp', ramp(S2 + 2, S2 + 22), (kit, root) => fillCamp(kit, root, smokes), null, true); }
function fillCamp(kit, root, smokes){
  const r = rng(1236), felt = new Bucket(yurtGeo(), FELT), wheels = new Bucket(wheelGeo(), MAT.woodDry), M = TIMBER_MADE, real = kit, unseen = M ? new Kit(true) : kit;   // with the Blender pieces the drawn ones are still worked out, unseen, so the dice fall the same
  kit = unseen;
  CAMP.tents.forEach((T, i) => { ORD = .03 + i / CAMP.tents.length * .82; const y = Math.min(...[0, 1, 2, 3].map(k => snowY(T.x + Math.cos(k * PI / 2) * T.R, T.z + Math.sin(k * PI / 2) * T.R))) - .12, h = T.chief ? 5.2 : 3.0; T.y = y; T.top = y + h * 1.18;
    const turn = T.chief ? 0 : r.r(-.1, .1), tint = T.chief ? 0xc9bfac : r.pick([0xb3a792, 0xa59a84, 0xbab09c, 0x9a8e78, 0x5e544a, 0xaca08a]); felt.add(mtx(T.x, y, T.z, 0, turn, 0, T.R, h, T.R), tint); if (M) real.part(T.chief ? 'tentChief' : i % 2 ? 'tentA' : 'tentB', mtx(T.x, y, T.z, 0, turn, 0, T.chief ? 1 : T.R / 2.8, 1, T.chief ? 1 : T.R / 2.8), tint);
    const w = T.chief ? 2.0 : 1.15, dh = T.chief ? 2.9 : 1.75, z = T.z + T.R * 1.0; kit.put('box', T.chief ? 0x8a2a20 : r.pick([0x8a3a24, 0x6d4a30, 0x35566a]), T.x, y + dh / 2 + .1, z, w, dh, .22); for (const s of [-1, 1]) kit.put('box', 0x4a3626, T.x + s * (w / 2 + .08), y + dh / 2 + .15, z + .03, .16, dh + .15, .3); kit.put('box', 0x4a3626, T.x, y + dh + .2, z + .03, w + .4, .16, .34);
    for (let k = 0; k < 9; k++) { const a = -PI / 2 + (k - 4) * .5; kit.put('snow', 0xffffff, T.x + Math.cos(a) * T.R * 1.05, y + .3, T.z + Math.sin(a) * T.R * 1.05, 1.1, .5, T.R * .62, 0, -a, 0); }   // snow banked against the back
    if (i % 2 === 0) smokes.push([T.x, T.top, T.z, campFrom(ORD) + 3]); });
  { ORD = .1; const T = CAMP.tents[0]; for (const s of [-1, 1]) for (const [dx, dz, L] of [[3.4, 3.6, 7.5], [5.2, 6.5, 6.4]]) { const x = T.x + s * dx, z = T.z + T.R + dz, y = snowY(x, z); if (M) real.part('standard', mtx(x, y + L - 7.5, z, 0, dx * s, 0)); kit.post(0x5b3b25, x, y, z, L, .09); kit.post(0xd0a040, x, y + L - 1.0, z, .1, .42); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; kit.beam(0x231c18, [x + Math.cos(a) * .32, y + L - 1.0, z + Math.sin(a) * .32], [x + Math.cos(a) * .5, y + L - 2.6, z + Math.sin(a) * .5], .06); } kit.put('cone', 0xd0a040, x, y + L + .3, z, .12, .7, .12); } }   // standards of horse hair
  if (!M) felt.build(root, 'felt-tents');
  CAMP.carts.forEach((q, i) => { ORD = .08 + i / CAMP.carts.length * .4; const y = snowY(q.x, q.z); kit.at = mtx(q.x, y, q.z, 0, q.ry, 0); const lw = 1.0;   // two-wheeled; the tall ones carry felt-covered chests
    for (const s of [-1, 1]) { wheels.add(mtx(0, .74, s * lw, 0, 0, r() * 1.5, .74, .74, .74).premultiply(kit.at), 0x57442f); kit.beam(0x6d5138, [-1.4, .95, s * .62], [2.9, q.big ? .45 : .3, s * .5], .07); }
    kit.log(0x57432f, 0, .72, 0, lw * 2.2, .08, PI / 2); kit.put('box', 0x6b523a, -.1, 1.02, 0, 2.7, .1, 1.5);
    if (q.big) { kit.put('box', 0x3a322c, -.1, 1.6, 0, 2.3, 1.05, 1.3); kit.put('box', 0x8a2a20, -.1, 1.72, 0, 2.34, .16, 1.34); kit.put('snow', 0xffffff, -.1, 2.3, 0, 2.35, .4, 1.35); } else { for (let i = 0; i < 5; i++) kit.put('box', r.pick([0x8a7a5a, 0x6d5a46, 0x9a8a6a]), -.9 + i * .42, 1.35, r.r(-.2, .2), .5, .6, 1.0, 0, r.r(-.2, .2), 0); }
    if (M) { real.at = kit.at; real.part(q.big ? 'chestCart' : 'cart'); real.at = null; } kit.at = null; });
  if (!M) wheels.build(root, 'wheels'); kit = real;
  CAMP.fires.forEach((f, i) => { ORD = f.ord = .3 + i * .03; const y = snowY(f.x, f.z); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; kit.beam(0x3a2a20, [f.x + Math.cos(a) * .75, y + .06, f.z + Math.sin(a) * .75], [f.x, y + .5, f.z], .09); }
    kit.put('cone', 0x1c1713, f.x, y + .02, f.z, 1.1, .16, 1.1); if (hash2(f.x, f.z) < .6) { for (const s of [-1, 1]) kit.beam(0x4a3626, [f.x + s * 1.1, y, f.z], [f.x + s * 1.0, y + 1.7, f.z], .05); kit.log(0x4a3626, f.x, y + 1.65, f.z, 2.4, .045, 0); kit.put('log', 0x2a2422, f.x, y + 1.05, f.z, .42, .34, .34, 0, 0, PI / 2); kit.beam(0x2a2422, [f.x, y + 1.65, f.z], [f.x, y + 1.2, f.z], .02); } });   // a kettle on some
  ORD = .4; CAMP.lines.forEach(l => { for (let x = l.x0; x <= l.x1 + .1; x += 8) kit.post(0x5e4733, x, snowY(x, l.z) - .3, l.z, 1.75, .1); for (let x = l.x0; x < l.x1 - .1; x += 8) kit.beam(0x8a7a5a, [x, snowY(x, l.z) + 1.3, l.z], [x + 8, snowY(x + 8, l.z) + 1.3, l.z], .035); });
  ORD = .9; CAMP.stacks.forEach(q => { kit.at = mtx(q.x, snowY(q.x, q.z), q.z, 0, q.ry, 0); for (let j = 0; j < 4; j++) for (let i = 0; i < 8 - j; i++) kit.log(r.pick(LOGS), r.r(-.2, .2), .2 + j * .36, (i - (8 - j) / 2) * .42, 5, .2, 0); kit.put('snow', 0xffffff, 0, 1.7, -.2, 4.8, .3, 2); kit.at = null; });
  ORD = 0;
}
