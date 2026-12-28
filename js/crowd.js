// Everyone beyond the approved first scene, in groups by place: the city's defenders and townspeople, the camp, the horsemen, and the attacks
// from the Lybed and Klyazma sides. Each group is drawn separately, so the ones out of view cost nothing. As in siege.js, every position comes from the clock.
'use strict';
function trail(pts, closed){   // a route measured in metres; at(s) gives the place and the way you face, smoothed over a couple of metres
  if (closed) pts = pts.concat([pts[0]]); const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const L = acc[acc.length - 1];
  const pos = s => { s = closed ? ((s % L) + L) % L : clamp(s, 0, L); let lo = 0, hi = acc.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (acc[m] <= s) lo = m; else hi = m - 1; } const u = (s - acc[lo]) / (acc[lo + 1] - acc[lo] || 1); return [lerp(pts[lo][0], pts[lo + 1][0], u), lerp(pts[lo][1], pts[lo + 1][1], u)]; };
  return {L, pos, at(s, side, reach){ const a = pos(s - reach), b = pos(s + reach), p = pos(s), dx = b[0] - a[0], dz = b[1] - a[1], q = Math.hypot(dx, dz) || 1; return {x:p[0] - dz / q * side, z:p[1] + dx / q * side, yaw:Math.atan2(dx, dz)}; }}; }   // side > 0: to the right of the way you face
function lane(pts, w){   // there and back along a street, keeping right, turning round at the ends
  const out = [], back = [], N = pts.length; for (let i = 0; i < N; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; out.push([pts[i][0] + nx * w, pts[i][1] + nz * w]); back.unshift([pts[i][0] - nx * w, pts[i][1] - nz * w]); }
  const cap = (p, q) => { const cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2, a0 = Math.atan2(p[1] - cz, p[0] - cx); return [1, 2, 3, 4, 5].map(i => [cx + Math.cos(a0 - i * PI / 6) * w, cz + Math.sin(a0 - i * PI / 6) * w]); };
  return trail(out.concat(cap(out[N - 1], back[0]), back, cap(back[N - 1], out[0])), true); }
const ringRect = (x0, z0, x1, z1, R) => { const o = []; [[x1 - R, z0 + R, -PI / 2], [x1 - R, z1 - R, 0], [x0 + R, z1 - R, PI / 2], [x0 + R, z0 + R, PI]].forEach(([cx, cz, a]) => { for (let i = 0; i <= 6; i++) o.push([cx + Math.cos(a + i * PI / 12) * R, cz + Math.sin(a + i * PI / 12) * R]); }); return o; };
const SHIELDS2 = [];    // more wooden shields: {x, z, yaw}
const LADDERS2 = [];
const NORTH = {x:1.6, z:-97}, SOUTH = {x:136, z:126};   // what the two side attacks are aimed at
[-114, -107, -91.5, -85, -79].forEach(z => SHIELDS2.push({x:-37.5, z, yaw:0}));
[106, 113.5, 121, 146, 153.5].forEach(x => SHIELDS2.push({x, z:145, yaw:PI / 2}));
LADDERS2.push({x:-47, z:-99.5, a:.04}, {x:-47, z:-103, a:-.05}, {x:133, z:149.5, a:PI / 2 + .04}, {x:137.5, z:149.5, a:PI / 2 - .04});

function crowdGroups(){
  const G = [], group = (name, seed, sphere, fill) => { const L = [], r = rng(seed); fill(L, r); G.push({name, seed, sphere, list:L}); };
  const tools = (L, r, side) => { const T = {
    add(kind, at, x){ const f = Object.assign({kind, at, side}, x); L.push(f); return f; },
    still(kind, x, z, yaw, clip, x2){ const y = x2 && x2.y !== undefined ? x2.y : snowY(x, z), ph = r(), sp = r.r(.12, .2); return T.add(kind, (t, o) => { o.x = x; o.y = y; o.z = z; o.yaw = yaw + .08 * Math.sin(t * sp * 2 + ph * 9); o.clip = clip; o.ph = t * sp + ph; }, x2); },
    archer(kind, x, y, z, tx, tz, hy, x2){ const S = r.r(4.2, 6.4), off = r() * S, yaw = yawTo(x, z, tx, tz); ARCHERS.push({x, y, z, tx, tz, hy, T:S, off, yaw, side}); const clip = side === 'def' ? 'shootLow' : 'shootUp'; return T.add(kind, (t, o) => { o.x = x; o.y = y; o.z = z; o.yaw = yaw; o.clip = clip; o.ph = (t + off) / S; }, x2); },
    ride(kind, arm, where, x2){   // a horse and the person on it share one place, one size and one step
      const size = r.r(.96, 1.05), ph = r(); const set = (pre, post) => (t, o) => { const p = where(t); o.x = p.x; o.z = p.z; o.y = snowY(p.x, p.z); o.yaw = p.yaw; o.clip = pre + p.gait + post; o.ph = (p.s === undefined ? t * .16 : p.s / (p.gait === 'trot' ? HTROT_LEN : HWALK_LEN) / size) + ph; };
      T.add('saddled', set('h_', ''), Object.assign({size, horse:true}, x2)); return T.add(kind, set('r_', '_' + arm), {size, rider:true}); },
    block(kind, x, z, yaw, cols, rows, dx, dz, clips){ const c = Math.cos(yaw), s = Math.sin(yaw); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const u = (i - (cols - 1) / 2) * dx + r.r(-.2, .2), v = -j * dz + r.r(-.2, .2); T.still(typeof kind === 'string' ? kind : r.pick(kind), x + c * u + s * v, z - s * u + c * v, yaw + r.r(-.08, .08), r.pick(clips)); } },
    team(l){ for (let i = 0; i < 3; i++) { const u = -2.6 + i * 2.6; T.still('lancer', l.x + Math.cos(l.a) * u + Math.sin(l.a) * .42, l.z - Math.sin(l.a) * u + Math.cos(l.a) * .42, l.a + PI / 2, 'carryBeam'); } },
  }; return T; };
  const E = PI / 2, W = -PI / 2, N = PI, S = 0;

  // ================= THE CITY: about 150, with the 40 already on the western wall =================
  group('walls', 301, [200, -4, -50, 300], (L, r) => { const T = tools(L, r, 'def'), G2 = [GATES.orinin, GATES.copper, GATES.volga]; let n = 0;
    WALK.forEach((w, i) => { if (TOWERS.some(q => Math.hypot(q.x - w.x, q.z - w.z) < q.r + 1.6)) return; const near = Math.min(...G2.map(g => Math.hypot(g.x - w.x, g.z - w.z))), outer = !w.k.startsWith('mid'); if (near < 34 ? false : outer ? i % 4 : i % 9) return;
      const x = w.x + w.ox * .45 + w.ux * r.r(-1.2, 1.2), z = w.z + w.oz * .45 + w.uz * r.r(-1.2, 1.2); n++;
      if (near < 34 && outer && n % 2) { const far = r.r(24, 40); T.archer('townBow', x, w.y, z, x + w.ox * far, z + w.oz * far, undefined, {wall:true}); } else T.still(['guard', 'townSpear', 'townAxe', 'townSpear'][n % 4], x, z, w.face + r.r(-.2, .2), n % 4 === 2 ? 'stand' : 'spear', {y:w.y, wall:true}); });
  });
  const s1 = STREETS[0].pts;
  group('newtown', 302, [85, 0, -10, 150], (L, r) => { const T = tools(L, r, 'def');
    for (let i = 0; i < 9; i++) for (const s of [-1.15, 1.15]) T.still(i % 3 ? 'guard' : 'sword', 26 + i * 2.1 + r.r(-.15, .15), s + r.r(-.15, .15), W + r.r(-.08, .08), i % 3 ? 'spear' : 'sword');          // the princes' own men, held back behind the gate
    { const R = trail([[49, 0], [56, 0], [98, -22]]); for (let i = 0; i < 6; i++) { const p = R.at(3 + Math.floor(i / 2) * 5, i % 2 ? 1.25 : -1.25, 1); T.ride('guard', 'spear', () => ({x:p.x, z:p.z, yaw:p.yaw + PI, gait:'stand'}), {coat:[0x64493a, 0x4e3a2e, 0x85705a][i % 3]}); } }
    const walkers = (pts, n, v) => { const R = lane(pts, 1.15); for (let i = 0; i < n; i++) { const kind = r() < .5 ? 'woman' : r() < .75 ? 'townHands' : 'townAxe', s0 = (i + r.r(-.25, .25)) * R.L / n, load = kind !== 'townAxe' && r() < .45; T.add(kind, (t, o) => { const s = s0 + t * v, p = R.at(s, 0, .5); o.x = p.x; o.z = p.z; o.y = snowY(p.x, p.z); o.yaw = p.yaw; o.clip = load ? 'basket' : 'walk'; o.ph = s / (load ? RUN_LEN : WALK_LEN); o.basket = load; }, {carrier:load}); } };
    walkers([[74, -9.5], [98, -22], [115, -33]], 12, 1.35); walkers([[105, -103], [104.6, -90], [105.6, -62]], 7, 1.3); walkers([[113, -12], [115, 12], [116, 36]], 8, 1.3); walkers([[132, 92], [135, 110]], 4, 1.2); walkers([[43.3, -9], [43.3, -30]], 5, 1.3); walkers([[36, -66], [26, -80], [19, -88]], 5, 1.3); });
  group('middle', 303, [270, 0, -110, 175], (L, r) => { const T = tools(L, r, 'def');
    const walkers = (pts, n, v) => { const R = lane(pts, 1.1); for (let i = 0; i < n; i++) { const kind = r() < .55 ? 'woman' : 'townHands', s0 = (i + r.r(-.25, .25)) * R.L / n; T.add(kind, (t, o) => { const s = s0 + t * v, p = R.at(s, 0, .5); o.x = p.x; o.z = p.z; o.y = snowY(p.x, p.z); o.yaw = p.yaw; o.clip = 'walk'; o.ph = s / WALK_LEN; }); } };
    walkers([[154, -57], [190, -80]], 6, 1.25); walkers([[212, -92], [245, -108], [276, -121]], 7, 1.25); walkers([[206.5, -98], [207.5, -112], [206, -132], [200, -152]], 5, 1.25); walkers([[312, -142], [350, -168], [402, -196]], 10, 1.3);
    // people gathered on the open ground at the north-west corner of the Dormition after the morning service
    const D = SITES.dormition, c = Math.cos(D.ry), q = Math.sin(D.ry), free = (x, z) => { const dx = x - D.x, dz = z - D.z, e = .8; return !(Math.abs(dx * c - dz * q) < D.d / 2 + 1.2 && Math.abs(dx * q + dz * c) < D.w / 2 + 1.2) && Math.hypot(x - 178, z + 35) > 10.5 && lineDist(x, z, CITADEL) > 2 && lineDist(x, z, LINES.midWest.pts) > 11 && Math.max(Math.abs(snowY(x + e, z) - snowY(x - e, z)), Math.abs(snowY(x, z + e) - snowY(x, z - e))) < .4; };
    for (let i = 0, n = 0; i < 120 && n < 18; i++) { const a = i * 2.4, R = Math.sqrt(i) * 1.05, x = 168 + Math.cos(a) * R, z = -12 + Math.sin(a) * R; if (!free(x, z)) continue; T.still(n < 4 ? 'priest' : n % 2 ? 'woman' : 'townHands', x, z, yawTo(x, z, 189, -3), 'pray'); n++; } });

  // ================= THE ATTACKERS =================
  group('west', 311, [-78, 0, 18, 100], (L, r) => { const T = tools(L, r, 'att'); engineCrew(ENGINE_N, r, T.add); engineCrew(ENGINE_S, r, T.add);
    T.block('lancer', -58.5, 57.5, E, 6, 5, 2.0, 2.3, ['spear', 'spear', 'guard']);                                                            // waiting to go over at the breach
    T.block('lancer', -81.5, -31, E, 5, 4, 2.2, 2.3, ['spear', 'spear', 'guard']);
    [[-81, 5.2], [-81, 8.3], [-81, 11.4], [-85.5, 6.7], [-85.5, 9.9]].forEach(([x, z], i) => T.ride(['chief', 'standard', 'lancer', 'bowman', 'lancer'][i], ['point', 'spear', 'spear', 'bow', 'spear'][i], () => ({x, z, yaw:E, gait:'stand'})));   // a commander and escort
    { const R = lane([[-150, 0], [-91, 0]], 2.6); for (let i = 0; i < 3; i++) { const s0 = i * R.L / 3; T.ride('bowman', 'bow', t => { const s = s0 + t * 3.0, p = R.at(s, 0, 1.2); p.gait = 'trot'; p.s = s; return p; }); } }                  // messengers on the road
    { const R = trail(ringRect(-111.5, 6, -99.5, 88, 5.5), true), v = 1.45; for (let i = 0; i < 3; i++) { const s0 = i * R.L / 3, size = 1; T.add('pony', (t, o) => { const s = s0 + t * v, p = R.at(s, 0, 1.2); o.x = p.x; o.z = p.z; o.y = snowY(p.x, p.z); o.yaw = p.yaw; o.clip = 'h_walk'; o.ph = s / HWALK_LEN; }, {horse:true, size, sledge:t => R.at(s0 + t * v - 4.1, 0, 1.2)});
        T.add('labour', (t, o) => { const s = s0 + t * v + 1.9, p = R.at(s, 1.0, .8); o.x = p.x; o.z = p.z; o.y = snowY(p.x, p.z); o.yaw = p.yaw; o.clip = 'lead'; o.ph = s / WALK_LEN; }); } } });
  group('camp', 312, [-142, 0, -46, 62], (L, r) => { const T = tools(L, r, 'att'), B = CAMP.tents[0];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) T.still('lancer', B.x + s * 2.0, B.z + B.R + 2.2 + i * 2.2, -s * E * .0 + S, 'spear'); T.still('chief', B.x, B.z + B.R + 11.5, S, 'stand');                                     // the guard at Batu's door
    CAMP.fires.forEach((f, i) => { const n = 4 + i % 2, a0 = r() * TAU; for (let j = 0; j < n; j++) { const a = a0 + j / n * TAU + r.r(-.12, .12), sit = r() < .55, R = sit ? 2.0 : 2.25, x = f.x + Math.cos(a) * R, z = f.z + Math.sin(a) * R; T.still(r() < .8 ? 'camper' : 'labour', x, z, yawTo(x, z, f.x, f.z), sit ? 'sit' : 'warm', {fire:true}); } });
    const round = (pts, n, v, closed) => { const R = closed ? trail(pts, true) : lane(pts, 1.1); for (let i = 0; i < n; i++) { const load = i % 2 === 0, s0 = (i + r.r(-.2, .2)) * R.L / n; T.add(load ? 'labour' : 'camper', (t, o) => { const s = s0 + t * v, p = R.at(s, 0, .5); o.x = p.x; o.z = p.z; o.y = snowY(p.x, p.z); o.yaw = p.yaw; o.clip = load ? 'haul' : 'walk'; o.ph = s / WALK_LEN; }, {load}); } };
    round([[-149.4, -37], [-149.4, -14]], 5, 1.25); round([[-157, -10], [-110, -9.5]], 7, 1.25); round([[-164, -78], [-164, -61]], 3, 1.2);
    T.still('camper', -161, -26, E, 'groom'); T.still('labour', -117.6, -36, E, 'groom'); });
  group('horsemen', 313, [-147, 0, 44, 55], (L, r) => { const T = tools(L, r, 'att');
    for (const z0 of [17, 34.5]) for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = -131 - j * 5.2 + r.r(-.3, .3), z = z0 + i * 2.35 + r.r(-.15, .15), yaw = E + r.r(-.06, .06), bow = z0 > 30; T.ride(bow ? 'bowman' : 'lancer', bow ? 'bow' : 'spear', () => ({x, z, yaw, gait:'stand'})); }     // two bodies of riders, light and heavy
    CAMP.lines.forEach((l, k) => { for (let i = 0; i < 14; i++) { const x = l.x0 + 2.2 + i * 3.3 + r.r(-.3, .3), up = i % 2, z = l.z + (up ? 2.1 : -2.1), yaw = (up ? N : S) + r.r(-.12, .12), clip = r() < .5 ? 'h_graze' : 'h_stand', ph = r(), y = snowY(x, z), sp = r.r(.08, .14); T.add(r() < .4 ? 'saddled' : 'pony', (t, o) => { o.x = x; o.y = y; o.z = z; o.yaw = yaw; o.clip = clip; o.ph = t * sp + ph; }, {horse:true});
        if ((i + k) % 5 === 0) { const gx = x + 1.62; T.still('camper', gx, z, W, 'groom'); } } }); });
  const party = (T, g, list) => list.forEach(m => { const c = Math.cos(m.yaw), s = Math.sin(m.yaw); for (const q of [-.72, .72]) { const x = m.x - 1.6 * c + q * s, z = m.z + 1.6 * s + q * c; T.archer('bowman', x, snowY(x, z), z, g.x + (m.yaw ? (m.x - g.x) * .8 : 0), g.z + (m.yaw ? 0 : (m.z - g.z) * .8), m.yaw ? -15.5 : 9.5); } });
  group('north', 314, [-52, 0, -98, 30], (L, r) => { const T = tools(L, r, 'att'); party(T, NORTH, SHIELDS2.slice(0, 5)); LADDERS2.slice(0, 2).forEach(T.team); T.block('lancer', -55, -101, E, 7, 4, 2.1, 2.3, ['spear', 'spear', 'guard']); T.still('chief', -52, -112, E, 'point'); T.still('standard', -53.6, -114, E, 'spear'); });
  group('lybed', 315, [10, -17, -190, 195], (L, r) => { const T = tools(L, r, 'att'), R = trail(LYBED.line.filter(p => p[0] > -175 && p[0] < 150));                             // riders come down the frozen Lybed
    const at0 = 66; for (let j = 0; j < 12; j++) for (const s of [-1.35, 1.35]) { const s0 = at0 - 4 - j * 4.4 + r.r(-.3, .3); T.ride(j % 3 ? 'bowman' : 'lancer', j % 3 ? 'bow' : 'spear', t => { const d = s0 + t * 1.6, p = R.at(d, s, 1.2); p.gait = 'walk'; p.s = d; return p; }); }
    for (let i = 0; i < 16; i++) { const p = R.at(263 + (i % 8) * 2.6 + r.r(-.3, .3), i < 8 ? -2.6 : .4, 1); T.archer('bowman', p.x, snowY(p.x, p.z), p.z, GATES.copper.x - 6 + (i % 8) * 2.6, -153, 10); } });
  group('volga', 316, [128, -22, 150, 42], (L, r) => { const T = tools(L, r, 'att'); party(T, SOUTH, SHIELDS2.slice(5)); LADDERS2.slice(2).forEach(T.team); T.block('lancer', 118, 152, N, 8, 3, 2.1, 2.3, ['spear', 'spear', 'guard']); T.still('chief', 128, 153, N, 'point'); T.still('standard', 129.8, 154.6, N, 'spear'); });
  group('klyazma', 317, [190, -26, 160, 130], (L, r) => { const T = tools(L, r, 'att'), R = trail(KLYAZMA.line.filter(p => p[0] > 88 && p[0] < 440)); for (let j = 0; j < 11; j++) for (const s of [-1.4, 1.4]) { const s0 = 52 - j * 4.4 + r.r(-.3, .3); T.ride(j % 4 ? 'bowman' : 'lancer', j % 4 ? 'bow' : 'spear', t => { const d = s0 + t * 1.6, p = R.at(d, s, 1.2); p.gait = 'walk'; p.s = d; return p; }); } });
  return G;
}
function buildSideProps(parent){ const g = new THREE.Group(), kit = new Kit(true), r = rng(1239); g.name = 'side-attacks'; parent.add(g); SHIELDS2.forEach(m => mantlet(kit, m.x, m.z, m.yaw, r)); LADDERS2.forEach(l => ladder(kit, l)); kit.build(g, 'side-'); return g; }
