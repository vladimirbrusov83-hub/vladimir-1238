// The guided tour (where the camera is at every second of the story) and the names shown when something is tapped.
'use strict';
// [from second, camera at the start, looking at, camera at the end, looking at]: the camera drifts from one to the other while the shot lasts
const TOUR = [
  [0, [64, 13, 6], [34, 1, 0], [50, 13, 5], [8, 5, 0]],                                  // the street behind the gate
  [8.5, [-74, 15, 27], [-10, 7, 0], [-64, 13, 22], [-9, 6, 0]],                              // the leaves are shut
  [13, [-146, 19, 28], [-88, -5, 0], [-134, 15, 24], [-80, -3, 0]],                          // the riders stop out of bowshot
  [20, [-126, 13, 23], [-84, -2, 0], [-86, 10, 20], [-55, -1.5, 0]],
  [33, [-99, 9.5, 27], [-40, 2.5, 0], [-92, 8, 23], [-36, 4.5, 0]],                          // the captive before the gate
  [S2, [-112, 22, -22], [-143, -3, -58], [-116, 17, -30], [-144, -2, -60]],
  [S2 + 7, [-66, 19, -30], [-101, -3, -74], [-68, 17, -50], [-100, -3, -98]],               // off to Suzdal
  [S2 + 16, [-128, 9, -36], [-146, 2.5, -62], [-134, 8, -34], [-147, 2.5, -62]],           // Batu's tent
  [S2 + 23, [-76, 14, -8], [-101, 0, -48], [-80, 11, -2], [-101, 1, -34]],
  [S3, [-112, 21, 62], [-68, 1, 12], [-104, 16, 54], [-72, 2, 20]],
  [S3 + 13, [-107, 13, 49], [-78, 0, 25], [-99, 12, 50], [-78, 0, 25]],
  [S3 + 23, [-90, 17, 52], [-42, 3, 8], [-78, 15, 50], [-38, 4, 10]],
  [S4, [-110, 24, -58], [-52, 2, -14], [-98, 14, -56], [-58, 1, -26]],
  [S4 + 16, [-140, 54, 84], [-20, 0, -8], [-118, 44, 76], [-18, 2, -6]],
  [S5 - 1, [-113, 13, 42], [-74, 0, 24], [-107, 12, 45], [-72, 1, 25]],                      // the crew pulls
  [S5 + 6, [-48, 19, 60], [-6, 8.5, 33], [-50, 20, 62], [-9, 7, 34]],                      // the wall gives way
  [S5 + 18, [-64, 18, 62], [-28, -1, 35], [-60, 17, 60], [-26, 0, 35]],                    // the ditch fills
  [S5 + 30, [-70, 20, 66], [-24, -4, 33], [-52, 18, 64], [-10, 5, 34]],
  [S5 + 41, [-27, 20.5, 53], [-3, 8.5, 29], [-25, 20, 52], [-2, 9, 30.5]],                      // hand to hand on the wall
  [S5 + 53, [-34, 13, -128], [-7, 0, -100], [-27, 11, -121], [-5, 0, -100]],                // at the Orinin Gate
  [S5 + 63, [31, 14, 17], [10, 3, 34], [29, 12, 20], [12, 1, 33]],                         // the fight at the foot of the bank
  [S5 + 78, [10.5, 14, -11], [15, 0, 14], [10, 12, -10], [15, 0, 11]],                       // the wall of shields
  [S6 + 3, [47, 13, 4], [24, 0, 0], [52, 14, 0], [28, 0, 0]],                             // the street
  [S6 + 9, [122, 38, -76], [166, 0, -44], [142, 32, -46], [179, 1, -20], 3],                  // the people run to the cathedral
  [S6 + 19, [146, 33, -36], [184, 1, -9], [159, 18, -22], [187, 1.5, -5]],                  // and shelter inside
  [S6 + 33, [-6, 48, 84], [60, 0, -16], [-30, 52, 98], [56, 0, -20]],
  [S6 + 41, [84, 20, -52], [101, -2, -22], [118, 21, -76], [134, -2, -46]],                  // the attackers follow through the Trade Gate
  [S6 + 55, [134, 24, -84], [150, -4, -52], [160, 28, -70], [179, -5, -33], 3],              // into the yard of the cathedral
  [S6 + 67, [148, 22, -10], [172, -5, -21], [150, 19, -12], [173, -6, -20], 3.5],            // timber from the stack to the walls
  [S6 + 84, [155, 19, -31], [173, -6, -14], [153, 21, -27], [172, -6, -11], 3],
  [S6 + 95, [158, 23, -17], [169, -5, 7], [156, 24, -18], [168.5, -5, 6], 3],                  // and round the west front
  [CHURCH.fire - 3, [153, 17, -20], [176, -6, -18], [149, 20, -25], [177, -5, -16], 3],      // the torches
  [CHURCH.fire + 8, [142, 31, -50], [179, -4, -12], [130, 42, -62], [183, -3, -8], 4],       // the cathedral burns
  [S6 + 124, [-120, 54, 104], [44, 0, -20], [-168, 66, 122], [30, 2, -14], 8.5],
];
const TURN = TOUR.map((s, i) => i ? clamp(Math.hypot(s[1][0] - TOUR[i - 1][3][0], s[1][2] - TOUR[i - 1][3][2]) / 30, 2.4, s[5] || 5) : 0);   // seconds to pass from the shot before
function tourAt(t, tall, calm, out, low){
  let i = 0; while (i < TOUR.length - 1 && t >= TOUR[i + 1][0]) i++; const at = (k, time, p, q) => { const s = TOUR[k], end = k < TOUR.length - 1 ? TOUR[k + 1][0] : END, u = calm ? .5 : clamp((time - s[0]) / (end - s[0]), 0, 1); for (let j = 0; j < 3; j++) { p[j] = lerp(s[1][j], s[3][j], u); q[j] = lerp(s[2][j], s[4][j], u); } };
  const p = [], q = []; at(i, t, p, q); const w = t - TOUR[i][0]; if (i && w < TURN[i] && !calm) { const a = [], b = [], k = smooth(w / TURN[i]); at(i - 1, t, a, b); const far = Math.hypot(a[0] - p[0], a[2] - p[2]); for (let j = 0; j < 3; j++) { p[j] = lerp(a[j], p[j], k); q[j] = lerp(b[j], q[j], k); } p[1] += Math.sin(k * PI) * Math.max(0, far - 45) * .16; }   // long moves rise a little, over roofs and walls
  const first = .5 * (1 - sstep(26, 36, t));   // the opening needs room for both the riders and the gate
  if (tall) { const s = 1.22 + first; p[0] = q[0] + (p[0] - q[0]) * s; p[1] = q[1] + (p[1] - q[1]) * s + 2; p[2] = q[2] + (p[2] - q[2]) * s; q[1] -= 2; }
  if (low) { const s = 1.36 + first, d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); for (let j = 0; j < 3; j++) p[j] = q[j] + (p[j] - q[j]) * s; p[1] += 1; q[1] += d * (.05 + first * .1); }   // a phone on its side: step back, the caption is at the top
  out.pos.set(...p); out.tgt.set(...q); return out; }

// ---------- names. A line from the eye is walked forward until it meets a building, a person or the ground ----------
const PEOPLE = {noyan:'Möngke, grandson of Genghis Khan', prince:'Princes Vsevolod and Mstislav', captive:'Prince Vladimir, held captive', hauler:'Armoured Mongol warriors', torchman:'Armoured Mongol warriors', standard:'Mongol standard bearer', guard:'Warriors of the princes', sword:'Warriors of the princes', townBow:'Town archers', townSpear:'Townsmen under arms', townAxe:'Townsmen under arms', townHands:'Townspeople', woman:'Townspeople', priest:'Clergy', labour:'Labourers of the besiegers', camper:'People of the camp', pony:'Spare horses'};
const NEAR = {'The Golden Gate':46, 'The breach in the log wall':34, 'The log wall':34, 'The earth rampart':38, 'The ditch':40, 'The filled ditch':36, 'The Klyazma, frozen':60, 'The Lybed, frozen':50, 'Log houses':32, 'Tent of Batu Khan':32};   // how close the camera comes when one of these is tapped; churches 60, people 22
function makeNamer(sets, camera, height){
  const V = []; const add = (name, x, z, r, y0, y1, a, b) => V.push({name, x, z, r, y0, y1, a:a || 0, b:b || 1e9});
  const tops = {saviour:22, george:22, dormition:34, demetrius:29, nativity:24, convent:22, market:17}; for (const k in SITES) { const s = SITES[k]; add(s.name, s.x, s.z, Math.max(s.w, s.d) * .56, groundY(s.x, s.z), groundY(s.x, s.z) + tops[k]); } for (const k in GATES) { const q = GATES[k]; add(q.name, q.x, q.z, 4.6, groundY(q.x, q.z) - 1, groundY(q.x, q.z) + 13); }
  CAMP.tents.forEach(T => add(T.chief ? 'Tent of Batu Khan' : 'Felt tents of the Mongol camp', T.x, T.z, T.R, snowY(T.x, T.z), T.top || snowY(T.x, T.z) + 4, S2 + 3)); CAMP.carts.forEach(q => add('Carts', q.x, q.z, 1.7, snowY(q.x, q.z), snowY(q.x, q.z) + 1.9, S2 + 6)); ENGINES.forEach(E => add('Stone thrower, pulled by ropes', E.x, E.z, 3.4, groundY(E.x, E.z), groundY(E.x, E.z) + 8, S3 + 6));
  HOUSES.forEach(h => { const y = h.y; add('Log houses', h.x, h.z, Math.max(h.w, h.d) * .52, y, y + (h.rows || 8) * .42 + 2.4); }); MANTLETS.forEach(m => add('Wooden shields on the move', m.x, m.z, 1.5, groundY(m.x, m.z), groundY(m.x, m.z) + 2.4, m.t0 + 4)); SHIELDS2.forEach(m => add('Wooden shields on the move', m.x, m.z, 1.5, snowY(m.x, m.z), snowY(m.x, m.z) + 2.4, m.t0 + 4));
  const cells = new Map(), key = (x, z) => Math.floor(x / 16) * 1000 + Math.floor(z / 16); V.forEach(v => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(v.x + i * 16, v.z + j * 16); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(v); } });
  const wallLines = Object.values(LINES);
  function place(x, y, z, t){   // what stands or lies at this point; null = open air
    if (x > GATE.x0 - .3 && x < GATE.x1 + .3 && Math.abs(z) < GATE.half + .3 && y < GATE.top) return Math.abs(z) < GATE.pass && y < 9 && y > groundY(x, z) + .2 && x < GATE.x0 + 3 ? null : 'The Golden Gate';
    for (const v of cells.get(key(x, z)) || []) if (t >= v.a && t < v.b && y < v.y1 && y > v.y0 - 1 && (x - v.x) ** 2 + (z - v.z) ** 2 < v.r * v.r) return v.name;
    if (y < 16 && Math.abs(z) < FRONT && Math.abs(z) > 7 && x > wallX(z) + WALL.out && x < wallX(z) + WALL.inn && y < WALL.ridge) return t > S5 + 8 && z > 26 && z < 43 ? 'The breach in the log wall' : 'The log wall';
    const g = groundY(x, z); for (const L of wallLines) if (!L.front && y < g + 6 && y > g - .5 && lineDist(x, z, L.pts) < 1.6) return 'The log wall';
    if (Math.abs(z) < 3 && onBridge(x, 0) && y < snowY(x, 0) + 1 && y > snowY(x, 0) - 4) return 'The bridge'; if (y > g + 2.8) return null;
    if (t > S4 + 6 && TYN.L && x < -40 && y < g + 2.6) { if (TYN.near === undefined) TYN.near = tynLine(); if (lineDist(x, z, TYN.near) < .5 && !tynOpen(x, z)) return 'The fence of the last night'; }
    if (y > g + .05) return null;
    if (lineDist(x, z, KLYAZMA.pts) < KLYAZMA.half) return 'The Klyazma, frozen'; if (lineDist(x, z, LYBED.pts) < LYBED.half + 1) return 'The Lybed, frozen';
    if (Math.abs(z) < FRONT) { const c = ditchX(z), w = wallX(z); if (Math.abs(x - c) < 13 && g < -.7) return t > S5 + 9 && Math.abs(z - 35) < 9 ? 'The filled ditch' : 'The ditch'; if (Math.abs(x - w) < 13 && g > 1) return 'The earth rampart'; }
    for (const L of wallLines) if (lineDist(x, z, L.pts) < 10 && L.bank) return 'The earth rampart'; for (const [k, n] of [['newTown', 'The New Town'], ['middle', 'The middle town'], ['east', 'The Vetchany town']]) if (inside(x, z, TOWNS[k])) return n; return x < -100 && t > S2 + 8 ? 'The Mongol camp' : ''; }
  const d = new THREE.Vector3(), o = new THREE.Vector3(), p = new THREE.Vector3();
  const find = (nx, ny, t) => { find.spot = null; o.copy(camera.position); d.set(nx, ny, .5).unproject(camera).sub(o).normalize(); let hit = null, far = 900;
    for (let s = 2; s < 900; s += .35 + s * .0012) { p.copy(d).multiplyScalar(s).add(o); if (p.y > 45 && d.y >= 0) break; if (p.x < LAND.x0 || p.x > LAND.x1 || p.z < LAND.z0 || p.z > LAND.z1) { if (p.y < LAND.base) break; continue; } if (p.y > 45) continue; const n = place(p.x, p.y, p.z, t); if (n !== null) { find.spot = {x:p.x, y:p.y, z:p.z, near:NEAR[n] || (Object.values(SITES).some(q => q.name === n) ? 60 : 30)}; hit = n ? {name:n, x:p.x, y:p.y + .6, z:p.z} : null; far = s; break; } }
    const px = 2 * Math.tan(camera.fov * PI / 360) / height(); let best = 1e9; for (const S of sets) for (const q of S.sets) { if (!q.im.visible) continue; const M = q.im.instanceMatrix.array, A = q.anim.array; for (let i = 0; i < q.L.length; i++) { if (A[i * 4 + 3] < .5) continue; const f = q.L[i], j = i * 16, up = f.rider ? 2.3 : f.horse ? 1.1 : 1.15, dx = M[j + 12] - o.x, dy = M[j + 13] + up - o.y, dz = M[j + 14] - o.z, s = dx * d.x + dy * d.y + dz * d.z; if (s < 2 || s > far + 2.5) continue; const off = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - s * s)), tol = Math.max(f.horse ? 1.1 : .75, 11 * px * s); if (off > tol) continue; const score = off / tol + s * .002; if (score < best) { best = score; const n = f.kind === 'chief' ? (Math.hypot(M[j + 12] - BATU.x, M[j + 14] - BATU.z) < 22 ? 'Batu Khan' : 'A Mongol commander') : f.kind === 'bowman' ? (f.rider ? 'Mongol horse archers' : 'Mongol archers') : f.kind === 'lancer' ? (f.rider ? 'Armoured Mongol riders' : 'Armoured Mongol warriors') : f.kind === 'saddled' ? 'Mongol riders' : PEOPLE[f.kind]; find.spot = {x:M[j + 12], y:M[j + 13] + up, z:M[j + 14], near:22}; if (n) hit = {name:n, x:M[j + 12], y:M[j + 13] + up + 1.2, z:M[j + 14], M, j, up}; } } }
    return hit; };
  // where to stand to look at the spot that was tapped: from the same side if possible, closer than before, with nothing in between
  const clear = (a, b, from, t) => { const L = a.distanceTo(b), n = Math.ceil(L / .8); for (let i = 0; i <= n; i++) { const s = L * i / n; if (s < from) continue; p.lerpVectors(a, b, i / n); if (p.x < LAND.x0 || p.x > LAND.x1 || p.z < LAND.z0 || p.z > LAND.z1 || p.y > 45) continue; if (p.y < groundY(p.x, p.z) + 1 || place(p.x, p.y, p.z, t) !== null) return false; } return true; };
  find.stand = (q, t, wide) => { const c = camera.position, tgt = new THREE.Vector3(q.x, q.y, q.z), dx = c.x - q.x, dz = c.z - q.z, flat = Math.hypot(dx, dz), d0 = c.distanceTo(tgt), side = flat > 2 ? Math.atan2(dx, dz) : 0, el = clamp(Math.atan2(c.y - q.y, flat), .32, .75), D = clamp(d0 * .5, q.near, q.near * 2.2) * wide, pos = new THREE.Vector3(); let best = null;
    search: for (const e of [el, .6, .85, 1.1]) for (const a of [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, PI]) { pos.set(q.x + Math.sin(side + a) * Math.cos(e) * D, q.y + Math.sin(e) * D, q.z + Math.cos(side + a) * Math.cos(e) * D); if (clear(tgt, pos, 2, t)) { best = pos; break search; } }
    if (!best) best = pos.set(q.x, q.y + D, q.z + 2); let lift = 0; const span = c.distanceTo(best), a = c.clone(), b = new THREE.Vector3(), base = Math.min(12, span * .06);   // rise over whatever stands on the way
    for (lift = base; lift < 70; lift += 8) { let ok = true; a.copy(c); for (let i = 1; i <= 16 && ok; i++) { const u = i / 16; b.lerpVectors(c, best, u); b.y += Math.sin(u * PI) * lift; ok = clear(a, b, i === 1 ? 2 : 0, t); a.copy(b); } if (ok) break; }
    return {pos:best, tgt, lift, T:clamp(span / 55, 1.3, 3.2)}; };
  return find;
}
