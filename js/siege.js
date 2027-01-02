// The action. Everything here is worked out from the clock alone: ask for any moment, forwards or backwards, and you get the same picture.
'use strict';
const ENGINE = {x:-80, z:25, axle:5.4, long:6.4, short:2.5, cycle:9, release:5.72, flight:2.35, sling:3.3};
const G9 = 9.81;
// ---------- rope-pulled stone thrower. Pullers stand on the city side under the short arm; the long arm starts down on the far side and swings up and over ----------
function placeEngine(E, tx, tz, start, targets){   // targets: where each shot lands; start = when the first cycle begins. Before and after, the machine rests
  E.aim = Math.atan2(tz - E.z, tx - E.x); E.T0 = start; const g = groundY(E.x, E.z), c = Math.cos(E.aim), q = Math.sin(E.aim); E.w = (f, y, s) => [E.x + c * f - q * s, g + y, E.z + q * f + c * s];   // forward, up, sideways -> world
  E.targets = targets; return E; }
const A_REST = -.74, A_END = 2.02;
function beamAngle(c){   // c = seconds into the cycle
  if (c < 5.05) return A_REST; if (c < 5.9) { const u = (c - 5.05) / .85; return lerp(A_REST, A_END, Math.pow(u, 2.1) * (1.55 - .55 * u)); }
  if (c < 7.1) { const u = (c - 5.9) / 1.2; return lerp(A_END, 1.35, smooth(u)) + Math.sin(u * 9) * .1 * (1 - u); }
  return c < 8.8 ? lerp(1.35, A_REST, smooth((c - 7.1) / 1.7)) : A_REST; }
function slingAngle(c){ const D = PI / 180; if (c < 5.05) return 171 * D; if (c < ENGINE.release) return lerp(171, 262, Math.pow((c - 5.05) / (ENGINE.release - 5.05), 1.5)) * D;
  if (c < 6.3) return lerp(262, 400, smooth((c - ENGINE.release) / (6.3 - ENGINE.release))) * D; if (c < 7.3) return lerp(400, 450, smooth(c - 6.3)) * D; return c < 8.8 ? lerp(450, 531, smooth((c - 7.3) / 1.5)) * D : 171 * D; }   // 0 = toward the city, 90 = straight down
function engineState(c){ const a = beamAngle(c), s = slingAngle(c), E = ENGINE, tip = [-Math.cos(a) * E.long, E.axle + Math.sin(a) * E.long], butt = [Math.cos(a) * E.short, E.axle - Math.sin(a) * E.short];
  const pouch = [tip[0] + Math.cos(s) * E.sling, Math.max(.35, tip[1] - Math.sin(s) * E.sling)]; return {a, tip, butt, pouch}; }
const shotsOf = (E, seed) => E.targets.map((p1, k) => { const r = rng(seed + k), q = engineState(ENGINE.release), p0 = E.w(q.pouch[0], q.pouch[1], 0), T = E.flight, t0 = E.T0 + k * E.cycle + E.release;
  return {t0, hit:t0 + T, p0, p1, v:[(p1[0] - p0[0]) / T, (p1[1] - p0[1] + .5 * G9 * T * T) / T, (p1[2] - p0[2]) / T], r}; });
placeEngine(ENGINE, wallX(BREACH_Z) - 1.5, BREACH_Z, S5 - 5, [.4, -2.9, 2.9].map((d, k) => { const z = BREACH_Z + d; return [wallX(z) + WALL.out - .3, [12.1, 11.6, 11.9][k], z]; }));
const aim = ENGINE.aim, eng = ENGINE.w;
const SHOTS = shotsOf(ENGINE, 500); ENGINE.shots = SHOTS;
// two more machines, slower and farther back. Their stones strike the bank just under the logs, so only the first one opens the wall
const bankHit = (x, z) => [x, groundY(x, z) + .25, z];
const ENGINE_N = placeEngine(Object.assign({}, ENGINE, {x:-93, z:-13, cycle:12, flight:2.6}), wallX(-32) - 4, -32, S5 - 1.5, [0, 2.6, -1.8, 1.1, -3].map((d, k) => bankHit(wallX(-32 + d) - 3.4 - (k % 3) * .7, -32 + d)));
const ENGINE_S = placeEngine(Object.assign({}, ENGINE, {x:-84, z:80, cycle:13.5, flight:2.55}), 3, 72, S5 + .5, [0, 1.8, -1.6, .7].map((d, k) => bankHit(3.2 + d * .5 - (k % 3) * .6, 72 + d)));
ENGINE.ready = S3 + 22; ENGINE_N.ready = S3 + 25; ENGINE_S.ready = S3 + 28; ENGINE_N.shots = shotsOf(ENGINE_N, 620); ENGINE_S.shots = shotsOf(ENGINE_S, 740);
const ENGINES = [ENGINE, ENGINE_N, ENGINE_S];
const cyc = (E, t) => { const u = t - E.T0; return u < 0 || u >= E.shots.length * E.cycle ? 0 : u % E.cycle; };
function stoneAt(E, t){   // the stone of the current cycle: in the pouch, in the air, then tumbling down the bank into the ditch
  const k = Math.floor((t - E.T0) / E.cycle), c = cyc(E, t), S = E.shots[k], eng = E.w;
  if (!S || c < 3.35) return null; if (c < ENGINE.release) { const s = engineState(c); return {p:eng(s.pouch[0], s.pouch[1] + .05, 0), spin:0}; }
  const u = c - ENGINE.release; if (u < E.flight) return {p:[S.p0[0] + S.v[0] * u, S.p0[1] + S.v[1] * u - .5 * G9 * u * u, S.p0[2] + S.v[2] * u], spin:u * 5, k, u}; return null; }
function fallenStone(S, w){   // w = seconds since it struck
  const vx = -3.4, vz = 1.1 * (hash2(S.p1[2], 2) - .5) * 2, u = Math.min(w, 4.2); const x = S.p1[0] + vx * u * (u < 1 ? 1 : .8 + .2 / u), z = S.p1[2] + vz * u, fy = S.p1[1] + .8 * u - .5 * G9 * u * u; return [x, Math.max(groundY(x, z) + .3, fy), z, u * 4]; }

function buildEngine(kit, E, seed){
  const eng = E.w, r = rng(seed || 8), c = () => r.pick([0x8f7350, 0x9a7d58, 0x86694a, 0xa18660]), b = (a, d, rad) => kit.beam(c(), eng(...a), eng(...d), rad, 'stick');
  for (const s of [-1.5, 1.5]) { b([-3.6, .22, s], [3.4, .22, s], .2); b([-2.7, .3, s], [0, E.axle + .25, s], .17); b([2.7, .3, s], [0, E.axle + .25, s], .17); b([-1.55, 2.5, s], [1.55, 2.5, s], .11); b([0, .3, s], [0, E.axle, s], .14); }
  for (const f of [-3.3, 0, 3.1]) b([f, .3, -1.8], [f, .3, 1.8], .17);
  b([-1.4, 2.55, -1.5], [-1.4, 2.55, 1.5], .1); b([1.4, 2.55, -1.5], [1.4, 2.55, 1.5], .1); b([-2.6, .4, -1.5], [-.15, 5, 1.4], .07); b([-2.6, .4, 1.5], [-.15, 5, -1.4], .07);
  b([0, E.axle, -1.9], [0, E.axle, 1.9], .13); b([-9.0, .1, -.45], [-3.4, .1, -.45], .1); b([-9.0, .1, .45], [-3.4, .1, .45], .1);   // axle and the trough the sling slides along
  for (let i = 0; i < 26; i++) { const p = eng(-8.6 + r.r(-1, 1), 0, 5.2 + r.r(-.9, .9)); kit.put('box', r.pick([0x8c8a86, 0x9a968e, 0x77767a]), p[0], groundY(p[0], p[2]) + .2 + (i % 4 === 0 ? .32 : 0), p[2], .5, .42, .46, r() * 3, r() * 3, r()); }   // the heap of stones
}

// ---------- who is where. at(t, o) fills in position, facing and pose ----------
const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function pathLoop(pts){   // a closed route walked at an even pace
  const seg = []; let L = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); seg.push([L, d, p, q]); L += d; });
  return {L, at(s, o){ s = ((s % L) + L) % L; const g = seg.find(g => s <= g[0] + g[1]) || seg[seg.length - 1], u = (s - g[0]) / g[1]; o.x = lerp(g[2][0], g[3][0], u); o.z = lerp(g[2][1], g[3][1], u);
    const i = seg.indexOf(g), nx = seg[(i + 1) % seg.length], pv = seg[(i + seg.length - 1) % seg.length], y0 = yawTo(...g[2], ...g[3]), near = 1.1, turn = (a, b, k) => { let d = ((b - a + PI) % TAU + TAU) % TAU - PI; return a + d * k; };   // eased corners
    const left = g[1] * (1 - u), gone = g[1] * u; o.yaw = left < near ? turn(y0, yawTo(...nx[2], ...nx[3]), .5 * (1 - left / near)) : gone < near ? turn(yawTo(...pv[2], ...pv[3]), y0, .5 + .5 * gone / near) : y0; return s; }}; }
const roundRect = (x0, z0, x1, z1, k) => [[x0 + k, z0], [x1 - k, z0], [x1, z0 + k], [x1, z1 - k], [x1 - k, z1], [x0 + k, z1], [x0, z1 - k], [x0, z0 + k]];
const HAMMER_T = 1.5;
let TYN_JOBS = 0;
// Saturday: everyone works on the machine. That night: at the fence. Sunday: at the ropes
function crewDays(E, r, f, k, sunday, gy){ const row = k < 8 ? -1 : 1, i = k % 8, p = k < 16 ? E.w(-3.3 + i * .98, 0, row * (2.75 + (i % 2) * .35)) : k === 16 ? E.w(-8.2, 0, 2.6) : E.w(5.2, 0, 4.6), q = E.w(k < 16 ? -3.3 + i * .98 : 0, 0, 0), ph = r(), y = yawTo(p[0], p[2], q[0], q[2]), clip = k === 17 ? 'point' : k === 16 ? 'load' : i % 4 === 3 ? 'groom' : 'hammer', T = k === 16 ? 3.2 : HAMMER_T * r.r(.85, 1.2), acts = [act(S3 + .6, S4 - .8, (t, o) => { o.x = p[0]; o.z = p[2]; o.y = gy(p[0], p[2]); o.yaw = y; const u = t / T + ph; o.clip = clip; o.ph = clip === 'load' ? 1 - Math.abs((u % 1) * 2 - 1) : u; o.tool = clip === 'hammer'; })];
  const job = tynJob(TYN_JOBS++, r); if (job) acts.push(act(S4 + 1.4, S5 - 3, job)); acts.push(act(S5 - 1.2, k < 17 ? S6 + 24 : S6 + 26, sunday)); f.crew = {E, sunday}; return staged(f, acts, r() * .5); }
function engineCrew(E, r, add0){   // 16 on the ropes, one loader, one man giving the signal
  let n = 0; const add = (kind, at, x) => { const f = add0(kind, at, x); crewDays(E, r, f, n++, at, gy); return f; };
  const A = {side:'att'}, gy = E === ENGINE ? (x, z) => surfaceY(x, z) : snowY;
  for (let i = 0; i < 16; i++) { const row = Math.floor(i / 4), f = 4.15 + row * 1.12 + (i % 2) * .12, s = (i % 4 - 1.5) * 1.18, p = E.w(f, 0, s), lag = r.r(-.05, .05);            // rope crew
    const fig = add('labour', (t, o) => { const c = cyc(E, t) - lag; o.x = p[0]; o.z = p[2]; o.y = gy(o.x, o.z); o.yaw = -E.aim - PI / 2; const k = c < 4.4 ? 0 : c < 5.05 ? 0 : c < 5.75 ? Math.pow((c - 5.05) / .7, 1.4) : c < 6.6 ? 1 : c < 8.2 ? 1 - smooth((c - 6.6) / 1.6) : 0;
      const idle = c < 3.6 ? 1 : c < 4.5 ? 1 - smooth((c - 3.6) / .9) : c > 8.2 ? smooth(clamp((c - 8.2) / .8, 0, 1)) : 0; if (idle > 0) { o.clip = 'pull'; o.ph = 0; o.clip2 = 'stand'; o.ph2 = 0; o.mix = idle; } else { o.clip = 'pull'; o.ph = k; } o.pull = k; }, {side:'att', rope:{f, s, i, E}}); }
  { const near = E.w(-8.0, 0, 1.0), far = E.w(-8.2, 0, 3.1);                                                                                     // the loader steps in, sets the stone, steps clear
    add('labour', (t, o) => { const c = cyc(E, t); const go = c < 1 ? 0 : c < 2.3 ? (c - 1) / 1.3 : c < 3.9 ? 1 : c < 4.8 ? 1 - (c - 3.9) / .9 : 0; o.x = lerp(far[0], near[0], go); o.z = lerp(far[2], near[2], go); o.y = gy(o.x, o.z); const inw = yawTo(far[0], far[2], near[0], near[2]);
      o.yaw = c > 3.9 && c < 4.9 ? inw + PI : inw; if (c > 2.3 && c < 3.9) { o.clip = 'load'; o.ph = (c - 2.3) / 1.6; } else if (go > 0 && go < 1) { o.clip = 'walk'; o.ph = go * 2.35 / WALK_LEN; } else { o.clip = 'stand'; o.ph = t * .15; } }, A);
    const m = E.w(2.6, 0, 4.4); add('chief', (t, o) => { const c = cyc(E, t); o.x = m[0]; o.z = m[2]; o.y = gy(o.x, o.z); o.yaw = yawTo(m[0], m[2], ...(([a, , b]) => [a, b])(E.w(3, 0, 0))); if (c > 3.6 && c < 6.1) { o.clip = 'signal'; o.ph = (c - 3.6) / 2.5; } else { o.clip = 'stand'; o.ph = t * .15; } }, A); }
}
const QUICK = .66;   // arrows flew "without number": everyone shoots every 3 to 4 seconds
const ARCHERS = [];   // every archer, so arrows leave the right bow at the right moment. win: the stretches when they are shooting
const shooting = (A, t) => !!A.win && A.win.some(w => t >= w[0] && t < w[1]);
const bowman = (A, clip) => (t, o) => { o.x = A.x; o.y = A.y; o.z = A.z; o.yaw = A.yaw; if (shooting(A, t) || shooting(A, t - .5)) { o.clip = clip; o.ph = (t + A.off) / A.T; } else { o.clip = 'stand'; o.ph = t * .15 + A.off; } };
function peopleList(){
  const L = [], r = rng(207), add = (kind, at, x) => { const f = Object.assign({kind, at}, x); L.push(f); return f; };
  const still = (kind, x, y, z, yaw, clip, x2) => { const ph = r(), sp = r.r(.12, .2); return add(kind, (t, o) => { o.x = x; o.y = y; o.z = z; o.yaw = yaw + .1 * Math.sin(t * sp * 2 + ph * 9); o.clip = clip; o.ph = t * sp + ph; }, Object.assign({side:x2 && x2.side}, x2)); };
  const archer = (kind, x, y, z, tx, ty, tz, side) => { const T = r.r(4.2, 6.2) * QUICK, off = r() * T, clip = side === 'def' ? (y > 5 ? 'shootLow' : 'shootUp') : 'shootUp', yaw = yawTo(x, z, tx, tz); const A = {x, y, z, tx, ty, tz, T, off, yaw, side}; ARCHERS.push(A); return add(kind, bowman(A, clip), {side, A}); };
  // ===== DEFENDERS: 40 =====
  const D = {side:'def'}, dk = GATE.deck + .02, west = -PI / 2;
  still('prince', -10.6, dk, -1.05, west, 'sword', {side:'def', shield:0xb01e22}); still('prince', -10.5, dk, 1.15, west + .15, 'point', {side:'def', shield:0x23467e});        // Vsevolod and Mstislav
  still('guard', -9.0, dk, -2.5, west, 'spear', D); still('guard', -9.0, dk, 2.7, west, 'spear', D); still('sword', -8.4, dk, .1, west - .2, 'sword', D);
  [-5.6, -3.7].forEach(z => archer('townBow', -11.35, dk, z, -58, 1, z * 2.2 - 3, 'def')); [3.6, 5.6].forEach(z => archer('townBow', -11.35, dk, z, -58, 1, z * 2.2 + 3, 'def'));
  still('guard', -7.7, dk, 6.05, 0, 'spear', D); still('townSpear', -3.5, dk, 6.05, .1, 'spear', D); still('townAxe', -8.2, dk, -6.05, PI, 'stand', D);
  const lw = GATE.lower + .02; [-1.75, 0, 1.75].forEach((z, i) => i === 1 ? still('guard', -11.0, lw, z, west, 'spear', D) : archer('townBow', -11.0, lw, z, -60, 1, z * 5, 'def'));   // timber deck inside the arch: 15 so far
  const onWall = (z, off) => walkway(z, off);
  const post = (kind, z, clip) => { const p = onWall(z, -.72); still(kind, p.x, p.y, p.z, west - wallYaw(z) * 0 + r.r(-.15, .15), clip, D); }, bowPost = z => { const p = onWall(z, -.72); archer('townBow', p.x, p.y, p.z, -47 - r() * 8, 1, z + r.r(-9, 9), 'def'); };
  const dropPost = z => { const p = onWall(z, -.62), T = r.r(3.6, 4.6), off = r() * T; add('townHands', (t, o) => { o.x = p.x; o.y = p.y; o.z = p.z; o.yaw = west; o.clip = 'drop'; o.ph = (t + off) / T; }, {side:'def', drop:{T, off, p}}); };
  bowPost(-12); post('townSpear', -15.5, 'spear'); bowPost(-19.5); post('guard', -24, 'spear'); bowPost(-29); post('townAxe', -33.5, 'stand'); bowPost(-40); post('townSpear', -48, 'spear'); bowPost(-57);
  bowPost(11.5); post('guard', 15, 'spear'); bowPost(20.5); bowPost(24); dropPost(27.6); post('sword', 41.6, 'sword'); dropPost(43.6); bowPost(46.5); post('townSpear', 51.5, 'spear'); bowPost(58);   // 9 + 10 = 34
  // one runner each side carries stones along the walkway; four more go round by the street
  for (const [z0, z1, off] of [[-52, -11, 0], [50, 11, 9]]) { const len = Math.abs(z1 - z0), v = 2.7; add('townHands', (t, o) => { let s = ((t + off) * v) % (len * 2); const back = s > len; const z = back ? lerp(z1, z0, (s - len) / len) : lerp(z0, z1, s / len), p = onWall(z, .62); o.x = p.x; o.y = p.y; o.z = z;
      const dir = Math.sign(z1 - z0) * (back ? -1 : 1), e = Math.min(s % len, len - s % len), base = dir > 0 ? 0 : PI; o.yaw = base + (e < .5 ? (s % len < .5 ? 1 : -1) * (.5 - e) * PI : 0); o.clip = back ? 'run' : 'basket'; o.ph = s / RUN_LEN; o.basket = !back; }, {side:'def', carrier:true}); }
  { const R = pathLoop(roundRect(14.5, 8.2, 16.4, 40, 1)), n = 4; for (let i = 0; i < n; i++) add('townHands', (t, o) => { const s = t * 2.6 + i * R.L / n; R.at(s, o); o.y = surfaceY(o.x, o.z); o.clip = o.z > 0 && Math.cos(o.yaw) < 0 ? 'run' : 'basket'; o.ph = s / RUN_LEN; o.basket = o.clip === 'basket'; }, {side:'def', carrier:true}); }
  const nDef = L.length;
  // ===== ATTACKERS: 80 =====
  const A = {side:'att'}, gy = (x, z) => surfaceY(x, z);
  engineCrew(ENGINE, r, add);   // 18
  MANTLETS.forEach(m => { for (const s of [-.72, .72]) { const x = m.x - 1.5 - r() * .3, z = m.z + s; archer('bowman', x, gy(x, z), z, wallX(m.z) - 1, 13, m.z * .9 + r.r(-6, 6), 'att').builds = {m, front:s > 0}; } });                                                                  // 20 archers behind 10 wooden shields
  for (let i = 0; i < 24; i++) { const x = -73 - Math.floor(i / 8) * 2.3 + r.r(-.25, .25), z = -36 + (i % 8) * 2.25 + r.r(-.25, .25); still('lancer', x, gy(x, z), z, PI / 2 + r.r(-.1, .1), r() < .25 ? 'guard' : 'spear', A); }                             // armoured men waiting for the way to open
  { const R = pathLoop(PRIMET_PATH), n = 10; for (let i = 0; i < n; i++) add('labour', (t, o) => { const s0 = t * 1.25 + i * R.L / n, s = R.at(s0, o); o.y = gy(o.x, o.z); const full = s > R.L - 2 || s < PRIMET_DROP; o.full = full; o.toss = s >= PRIMET_DROP ? (s - PRIMET_DROP) / 1.25 : -1;
      if (o.toss >= 0 && o.toss < .8) { o.clip = 'haul'; o.ph = s0 / WALK_LEN; o.clip2 = 'walk'; o.ph2 = (s0 / WALK_LEN) % 1; o.mix = smooth(o.toss / .8); o.ph = o.ph % 1; } else { o.clip = full ? 'haul' : 'walk'; o.ph = s0 / WALK_LEN; } }, {side:'att', bundle:true}); }  // men filling the ditch
  LADDERS.forEach(l => { for (let i = 0; i < 3; i++) { const u = -2.6 + i * 2.6, x = l.x + Math.cos(l.a) * u + Math.sin(l.a) * .42, z = l.z - Math.sin(l.a) * u + Math.cos(l.a) * .42; still('lancer', x, gy(x, z), z, l.a + PI / 2, 'carryBeam', A); } });          // two ladders, three men each
  still('chief', -59.5, gy(-59.5, -14), -14, PI / 2, 'point', A); still('standard', -61.3, gy(-61.3, -16), -16, PI / 2, 'spear', A);                                                                 // 80
  storyOfTheGate(L, nDef, r);
  L.nDef = nDef; L.nAtt = L.length - nDef; return L;
}
const MANTLETS = [-41, -31, -22, -13.5, 13, 20.5, 45, 51, 56.5, 61.5].map((z, i) => ({x:Math.min(ditchX(z) - 14.5, -42), z, yaw:0, t0:S3 + (z < 0 ? 7 : 14) + (i * 3 % 5) * .5, T:z < 0 ? 12 : 10}));
// Each shield is put up by the two bowmen who will stand behind it: they bring the wood, and hammer it together piece by piece between t0 and t0 + T
const SHIELD_ON = [S3 + 4, S4 + 20], shieldOrd = (m, u) => (m.t0 + .9 + u * (m.T - 1.6) - SHIELD_ON[0]) / (SHIELD_ON[1] - SHIELD_ON[0]);
const byShield = (m, a, b) => { const c = Math.cos(m.yaw), s = Math.sin(m.yaw); return [m.x + a * c + b * s, m.z - a * s + b * c]; };   // a: toward the city, b: along the shield
function shieldWork(q){   // where one of the two stands, how he works, and the way round to his place behind it
  const {m, front} = q, [x, z] = byShield(m, front ? 1.1 : -1.1, front ? .45 : -.3), y = snowY(x, z), yaw = m.yaw + (front ? -PI / 2 : PI / 2), T = HAMMER_T * (front ? .93 : 1.1), h = hash2(m.x + m.z, front ? 1 : 2);
  return {fn:(t, o) => { o.x = x; o.z = z; o.y = y; o.yaw = yaw; o.clip = 'hammer'; o.ph = t / T + h; }, x, z, yaw, heap:byShield(m, front ? 1.5 : -2.5, front ? 2.3 : -1.9), come:front ? [byShield(m, -1.6, 3.1), byShield(m, .9, 3.1)] : [], back:front ? [byShield(m, 1.1, 3), byShield(m, -1.4, 3)] : []}; }
// the stops he makes: fetch the wood (if there is a place to fetch it), build, then the part he already had
function shieldStops(f, last, pick){ const q = f.builds, w = q.work = shieldWork(q); q.m.men = (q.m.men || []).concat(f); const build = stop(q.m.t0, q.m.t0 + q.m.T, w.fn, {via:w.come, v:2.6});
  return [...(pick ? [pick] : []), build, Object.assign(last, {a:q.m.t0 + q.m.T + 1, via:w.back, v:1.5})]; }
function shieldLoad(f){   // on the way to the shield the wood is on his shoulder
  const i = f.acts.findIndex(a => a.fn === f.builds.work.fn), a = f.acts[i - 1]; f.builds.from = f.acts[i].a; if (!a || !a.go) return; f.load = true; const walk = a.fn; a.fn = (t, o) => { walk(t, o); if (o.clip !== 'walk') o.ph *= RUN_LEN / WALK_LEN; o.clip = 'haul'; }; }
const PRIMET_PATH = (() => { const z = BREACH_Z, edge = ditchX(z) - 12.6; return [[-66, z + 2.2], [edge - 1.2, z + 2.2], [edge, z + 1], [edge, z - 1], [edge - 1.2, z - 2.2], [-66, z - 2.2], [-67.2, z - 1], [-67.2, z + 1]]; })();
const PRIMET_DROP = (PRIMET_PATH[1][0] + 66) + 1.75;   // where along the route the bundle is thrown in
const LADDERS = [{x:-62, z:9.5, a:.12}, {x:-62.5, z:-3.5, a:-.08}];
function mantlet(kit, x, z, yaw, r, m){   // a wheeled wooden shield; its face looks along local +x
  const o = u => { if (m) ORD = shieldOrd(m, u); };   // wheels and props first, then the crossbars, then the planks one by one
  if (TIMBER_MADE) { kit.at = mtx(x, groundY(x, z), z, 0, yaw, 0); for (let i = 0; i < 8; i++) { r.pick(LOGS); const y = 1.18 + r.r(-.08, .08); o(.3 + i * .1); kit.part('shieldPlank' + i * 2 % 3, mtx(.1, y, -1.42 + i * .405, 0, 0, .16)); } for (const y of [.55, 1.75]) o(y < 1 ? .15 : .22), kit.part('shieldBar', mtx(-.03 - (y - 1.2) * .16, y, 0, 0, 0, .16));
    for (const s of [-1, 1]) { o(s < 0 ? 0 : .08); kit.part('shieldProp', mtx(0, 0, s)); kit.part('shieldWheel', mtx(-.05, .37, s * 1.72, 0, s > 0 ? 0 : PI, s)); } kit.at = null; return; }
  kit.at = mtx(x, groundY(x, z), z, 0, yaw, 0); for (let i = 0; i < 8; i++) o(.3 + i * .1), kit.put('box', r.pick(LOGS), .1, 1.18 + r.r(-.08, .08), -1.42 + i * .405, .1, 2.2, .39, 0, 0, .16); for (const y of [.55, 1.75]) o(y < 1 ? .15 : .22), kit.log(0x57432f, -.02 - (y - 1.2) * .16, y, 0, 3.2, .07, PI / 2);
  for (const s of [-1, 1]) { o(s < 0 ? 0 : .08); kit.beam(0x6d5138, [0, 1.9, s], [-1.15, .12, s], .06); kit.put('log', 0x57432f, -.05, .36, s * 1.72, .12, .36, .36, 0, PI / 2, 0); } kit.at = null; }
function ladder(kit, l){ kit.at = mtx(l.x, groundY(l.x, l.z) + .92, l.z, 0, l.a, 0); if (TIMBER_MADE) { kit.part('ladder'); kit.at = null; return; } for (const s of [-1, 1]) kit.log(0x9a7d58, 0, 0, s * .27, 8.4, .06, 0); for (let i = 0; i < 17; i++) kit.log(0x84684a, -3.9 + i * .49, 0, 0, .6, .04, PI / 2); kit.at = null; }
function buildSiegeProps(scene){
  const r = rng(41); let kit;
  staging(scene, 'shelters', ramp(...SHIELD_ON), k => { kit = k; MANTLETS.forEach(m => mantlet(kit, m.x, m.z, r.r(-.1, .1), r, m)); });
  staging(scene, 'ladders', t => t >= S3 + 14 && t < S5 + 25 ? 1 : 0, k => LADDERS.forEach(l => ladder(k, l)));
  // brushwood and raw timber already in the ditch, piled toward the far bank ("primet"), and the stack it is fetched from
  const bundle = (x, y, z, ry, rx, s) => { kit.at = mtx(x, y, z, rx, ry, r.r(-.2, .2)); for (let i = 0; i < 6; i++) kit.put(r() < .3 ? 'log' : 'stick', r.pick([0x6a5238, 0x7d6544, 0x5b4a35, 0x5a4a3c]), r.r(-.2, .2), Math.sin(i) * .17 * s, Math.cos(i) * .17 * s, r.r(1.6, 2.4) * s, .065 * s, .065 * s, 0, r.r(-.12, .12), r.r(-.1, .1)); kit.at = null; };
  staging(scene, 'stack', ramp(S3 + 4, S3 + 26), k => { kit = k; for (let i = 0; i < 60; i++) { ORD = i / 60; const lv = Math.floor(i / 14); bundle(-70.6 + r.r(-1.4, 1.4) * (1 - lv * .17), groundY(-70.6, BREACH_Z) + .25 + lv * .5, BREACH_Z + r.r(-4, 4) * (1 - lv * .18), r.r(-.3, .3), 0, 1.1); } });
  // the filled ditch ("primet"): bundles from the bottom up, then raw timber laid over the top for the men to cross on
  staging(scene, 'primet', filled, k => { kit = k; for (let i = 0; i < 640; i++) { const u = r(), w = r() + r() - 1, z = BREACH_Z + w * 9.5, x = ditchX(z) - 12 + u * 25, g = groundY(x, z), top = pileY(x, z) - .22; if (top < g + .1) continue; const v = Math.pow(r(), .55); ORD = clamp(.04 + v * .72 + r.r(-.05, .05) + u * .12, .02, .9); bundle(x, g + (top - g) * v, z, r() * PI, r.r(-.2, .2), r.r(.95, 1.35)); }
    for (let i = 0; i < 52; i++) for (const zl of LANES) { const x = ditchX(zl) - 12.6 + i * .5; ORD = .8 + i / 52 * .19; kit.log(r.pick(LOGS), x, pileY(x, zl) - .1, zl + r.r(-.15, .15), 2.5, .13, PI / 2 + r.r(-.08, .08)); } }, null, true);
  // ladders: up the last of the bank to the gap, and down the far side
  staging(scene, 'way-over', ramp(S5 + 27, S5 + 33), k => LANES.forEach((z, i) => { for (const [a, b] of [[UPL0, UPL1], [DNL0, DNL1]]) { const X = wallX(z), p = [X + a, bankY(a, z), z], q = [X + b, WALL.floor + .12, z]; ORD = a === UPL0 ? .1 + i * .1 : .6 + i * .1; if (TIMBER_MADE) { const dx = q[0] - p[0], dy = q[1] + (a === UPL0 ? .8 : .5) - p[1], L = Math.hypot(dx, dy), e = Math.atan2(dy, dx); k.part('ladder', mtx(p[0] + dx / L * (L - 4.2), p[1] + dy / L * (L - 4.2), z, 0, 0, e)); continue; } for (const s of [-.33, .33]) k.beam(0x9a7d58, [p[0], p[1], z + s], [q[0], q[1] + (a === UPL0 ? .8 : .5), z + s], .06); for (let j = 1; j < 11; j++) { const u = j / 11; k.beam(0x84684a, [lerp(p[0], q[0], u), lerp(p[1], q[1], u), z - .33], [lerp(p[0], q[0], u), lerp(p[1], q[1], u), z + .33], .04); } } }));
  staging(scene, 'stuck-arrows', ramp(S5 - 4, S5 + 50), k => { kit = k; for (let i = 0; i < 46; i++) { ORD = r(); const m = r.pick(MANTLETS), x = m.x + .2, z = m.z + r.r(-1.3, 1.3), y = groundY(x, z) + r.r(.5, 2.1); kit.beam(0xcbb994, [x, y, z], [x + .5, y + .34, z + r.r(-.1, .1)], .018, 'box'); }
  for (let i = 0; i < 70; i++) { const z = (r() < .5 ? -1 : 1) * r.r(9, 62), y = r.r(9.4, 12.6); if (Math.abs(z - BREACH_Z) < 9) continue; ORD = r(); const x = wallX(z) + WALL.out - .17; kit.beam(0xcbb994, [x, y, z], [x - .55, y + r.r(-.05, .2), z + r.r(-.12, .12)], .018, 'box'); } });   // arrows stuck in the timber
}

// ---------- moving bits that are not people: beam, ropes, stone, knocked-out logs, splinters, arrows, bundles ----------
class Movers {
  constructor(scene, geo, mat, n, name){ this.im = new THREE.InstancedMesh(geo, mat, n); this.n = n; const c = new THREE.Color(1, 1, 1); for (let i = 0; i < n; i++) this.im.setColorAt(i, c); this.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.im.frustumCulled = false; this.im.castShadow = this.im.receiveShadow = true; this.im.name = name; this.im.userData.moving = true; scene.add(this.im); this.k = 0; }
  color(i, hex){ this.im.setColorAt(i, new THREE.Color().setHex(hex)); return this; }
  begin(){ this.k = 0; } put(m){ if (this.k < this.n) this.im.setMatrixAt(this.k++, m); else this.over = true; }
  bar(a, b, r){ _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _v.length() || 1e-6; _v.divideScalar(L); _q.setFromUnitVectors(_X, _v); _p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); _s.set(L, r, r); this.put(_m.compose(_p, _q, _s)); }
  end(){ this.im.count = this.k; this.im.instanceMatrix.needsUpdate = true; }
}
const _v = new THREE.Vector3(), _X = new THREE.Vector3(1, 0, 0), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const _h0 = new THREE.Vector3(), _h1 = new THREE.Vector3(), HAND_AT = [];
function handPoint(p, o, f, y){   // a point held in the right hand of a man who is hammering: f forward, y up along the handle
  if (!HAND_AT.length) for (let i = 0; i < 16; i++) HAND_AT.push(boneMatrices(CLIP.hammer(i / 16))[11]); const n = (o.ph - Math.floor(o.ph)) * 16, i = Math.floor(n) % 16; _h0.set(0, y, f).applyMatrix4(HAND_AT[i]); _h1.set(0, y, f).applyMatrix4(HAND_AT[(i + 1) % 16]); _h0.lerp(_h1, n - Math.floor(n)); const k = FS * (p.size || 1), c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.x + (_h0.x * c + _h0.z * s) * k, o.y + _h0.y * k, o.z + (-_h0.x * s + _h0.z * c) * k]; }
// ---------- arrows ----------
const ARROW_FLY = 1.75;
const ARROW_LAGS = [0, .42];   // each figure stands for more than one archer: a second arrow follows the first
function arrowShot(A, i, n, m){ n += m * 977;   // the n-th arrow of archer i: where it leaves the bow, how fast, and where it ends. Some of the attackers' arrows fall short, into the bank
  const h = hash2(i, n), j = hash2(n, i + 4), fl = ARROW_FLY, short = A.side === 'att' && hash2(i * 1.7 + 3, n * 2.3) < .5, p0 = [A.x + Math.sin(A.yaw) * .75, A.y + 1.72, A.z + Math.cos(A.yaw) * .75]; let tx = A.tx + (h - .5) * 7, tz = A.tz + (j - .5) * 9;
  if (short) { const D = Math.hypot(A.tx - A.x, A.tz - A.z), b = 2.5 + h * 9; tx -= (A.tx - A.x) / D * b; tz -= (A.tz - A.z) / D * b; }
  const ground = short || (A.hy === undefined && A.side !== 'att'), ty = ground ? groundY(tx, tz) : A.hy !== undefined ? A.hy + h * 2 : 11.2 + h * 2.4; return {p0, v:[(tx - p0[0]) / fl, (ty - p0[1] + .5 * G9 * fl * fl) / fl, (tz - p0[2]) / fl], end:[tx, ty, tz], ground}; }
function arrowGeo(){   // along x, point forward, 1 long; across, 1 = the thickness of the shaft. Dark shaft, iron point, pale feathers
  const P = [], N = [], C = [], tri = (a, b, c, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; P.push(...a, ...b, ...c); const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; for (let i = 0; i < 3; i++) { N.push(n[0] / l, n[1] / l, n[2] / l); C.push(...col); } };
  const ring = (x, r, i, k) => [x, Math.cos(i / k * TAU) * r, Math.sin(i / k * TAU) * r], tube = (x0, r0, x1, r1, k, col) => { for (let i = 0; i < k; i++) { const a = ring(x0, r0, i, k), b = ring(x1, r1, i, k), c = ring(x1, r1, i + 1, k), d = ring(x0, r0, i + 1, k); tri(a, c, b, col); tri(a, d, c, col); } };
  tube(-.5, 1, .42, 1, 4, [.075, .042, .022]); tube(.40, 2.1, .5, 0, 4, [.05, .055, .065]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, q = (x, r) => [x, Math.cos(a) * r, Math.sin(a) * r], col = i ? [.30, .26, .21] : [.34, .09, .05], f = [q(-.49, .8), q(-.27, .8), q(-.33, 2.5), q(-.49, 2.5)]; for (const [u, v, w] of [[0, 1, 2], [0, 2, 3], [2, 1, 0], [3, 2, 0]]) tri(f[u], f[v], f[w], col); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }
const neverThinner = (m, thick, most, long) => { m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float far_ = -(modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).z; float w_ = clamp(far_ * ${(.00062 / thick).toFixed(5)}, 1., ${most.toFixed(1)}); transformed.yz *= w_; transformed.x *= ${long ? 'min(1.7, .6 + .4 * w_)' : '1.'}; }   // from far away an arrow keeps about the width of a pixel or two instead of vanishing`); }; m.customProgramCacheKey = () => 'arrow' + thick + '|' + most + long; return m; };
function makeArrows(scene){
  const R = .024, LONG = 1.45, mat = neverThinner(new THREE.MeshStandardMaterial({vertexColors:true, roughness:.9}), R, 6, true), geo = arrowGeo(), fly = new Movers(scene, geo, mat, ARCHERS.length * 2, 'arrows'); fly.im.castShadow = false;
  const trail = new Movers(scene, new THREE.BoxGeometry(1, 2, 2), neverThinner(new THREE.MeshBasicMaterial({color:0x2a2018, transparent:true, opacity:.34, depthWrite:false}), .016, 6, false), ARCHERS.length * 6, 'arrow-trails'); trail.im.castShadow = trail.im.receiveShadow = false;
  let stuck = null; const along = (S, u) => [S.p0[0] + S.v[0] * u, S.p0[1] + S.v[1] * u - .5 * G9 * u * u, S.p0[2] + S.v[2] * u];
  function plant(){   // every arrow that comes down in the snow stays there: worked out once, in the order they land. Those of the first day are gone when the camp goes up
    const all = []; ARCHERS.forEach((A, i) => (A.win || []).forEach(([a, b]) => { for (let n = Math.ceil((a + A.off) / A.T); n * A.T - A.off < b; n++) ARROW_LAGS.forEach((lag, m) => { const S = arrowShot(A, i, n, m); if (S.ground && hash2(n + .3 + m * 31, i) < .38) all.push({S, t:n * A.T - A.off + lag + ARROW_FLY, k:hash2(i + .5, n + m * 31)}); }); })); all.sort((a, b) => a.t - b.t);
    stuck = [all.filter(q => q.t < S2), all.filter(q => q.t >= S2)].map((list, d) => { const M = new Movers(scene, geo, mat, Math.max(1, list.length), 'arrows-in-snow-' + d); M.im.castShadow = false; M.im.instanceMatrix.setUsage(THREE.StaticDrawUsage); M.begin(); list.forEach(({S, k}) => { const e = S.end, vx = S.v[0], vz = S.v[2], vy = Math.min(-6, S.v[1] - G9 * ARROW_FLY) * (.8 + k), l = Math.hypot(vx, vy, vz), q = LONG / l; M.bar([e[0] - vx * q * .8, e[1] - vy * q * .8, e[2] - vz * q * .8], [e[0] + vx * q * .2, e[1] + vy * q * .2, e[2] + vz * q * .2], R); }); M.end(); return {M, ts:list.map(q => q.t), until:d ? 1e9 : S2}; }); }
  return {fly, get stuck(){ return stuck; }, update(t){ if (!stuck) plant();
    fly.begin(); trail.begin(); ARCHERS.forEach((A, i) => ARROW_LAGS.forEach((lag, m) => { const tt = t - lag + A.off, n = Math.floor(tt / A.T), u = tt - n * A.T; if (u > ARROW_FLY || !shooting(A, t - lag - u)) return;   // leaves the bow when the archer lets go
      const S = arrowShot(A, i, n, m), a = along(S, u), vy = S.v[1] - G9 * u, q = LONG / 2 / Math.hypot(S.v[0], vy, S.v[2]); fly.bar([a[0] - S.v[0] * q, a[1] - vy * q, a[2] - S.v[2] * q], [a[0] + S.v[0] * q, a[1] + vy * q, a[2] + S.v[2] * q], R);
      for (let k = 0; k < 3; k++) { const u1 = u - .02, u0 = u1 - [.10, .17, .25][k]; if (u0 > 0) trail.bar(along(S, u0), along(S, u1), .016); } })); fly.end(); trail.end();
    for (const {M, ts, until} of stuck) { let lo = 0, hi = ts.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ts[m] <= t) lo = m + 1; else hi = m; } M.im.count = lo; M.im.visible = lo > 0 && t < until; } }};
}
function buildAction(scene, people){
  const wood = new Movers(scene, SHAPE.log, MAT.woodDry, 9, 'engine-beam'); for (let i = 0; i < 9; i++) wood.color(i, i % 3 < 2 ? 0xa98c62 : 0x8a6c48);
  const rope = new Movers(scene, ENGINE_MADE ? paint(new THREE.CylinderGeometry(.68, .68, 1, 6, 1, true).rotateZ(PI / 2), () => 1) : SHAPE.box, MAT.woodDry, 108, 'ropes'); for (let i = 0; i < 108; i++) rope.color(i, 0xd6c49a);
  const stoneG = ENGINE_MADE ? ENGINE_MADE.stone : paint(new THREE.IcosahedronGeometry(1, 0), () => 1), stones = new Movers(scene, stoneG, new THREE.MeshStandardMaterial({color:ENGINE_MADE ? 0x7d7a74 : 0x9a968e, roughness:.95}), 48, 'stones');
  const loose = new Movers(scene, TIMBER_MADE ? TIMBER_MADE.wallLog[0].geo : SHAPE.log, TIMBER_MADE ? TIMBER_MADE.wallLog[0].mat : MAT.wood, LOOSE.length, 'loose-logs'); LOOSE.forEach((l, i) => { loose.color(i, l.c); if (TIMBER_MADE) loose.im.setColorAt(i, new THREE.Color().setHex(l.c).convertLinearToSRGB()); });   // the Blender logs beside them have lighter tints under a darker picture
  const chips = new Movers(scene, SHAPE.box, MAT.woodDry, 90, 'splinters'); for (let i = 0; i < 90; i++) chips.color(i, [0xc7a878, 0x8a6c48, 0xa88a5c][i % 3]);
  const arrows = makeArrows(scene);
  const packs = new Movers(scene, SHAPE.log, MAT.woodDry, 560, 'bundles'); for (let i = 0; i < 560; i++) packs.color(i, [0x6a5238, 0x7d6544, 0x5b4a35, 0x55603f][i % 4]);
  const baskets = new Movers(scene, SHAPE.box, MAT.woodDry, 80, 'baskets'); for (let i = 0; i < 80; i++) baskets.color(i, i % 2 ? 0x9a968e : 0xa8854f);
  const sled = new Movers(scene, SHAPE.log, MAT.woodDry, 48, 'sledges'); for (let i = 0; i < 48; i++) sled.color(i, i % 12 < 6 ? 0x6d5138 : [0x8a6c48, 0x7a5c40, 0x9a7d58][i % 3]);
  const mallets = new Movers(scene, SHAPE.log, MAT.woodDry, 80, 'mallets'); for (let i = 0; i < 80; i++) mallets.color(i, i % 2 ? 0x5b4a35 : 0x9a7d58);
  const builders = people.filter(p => p.builds && p.builds.work), loads = people.filter(p => p.load), sledges = people.filter(p => p.sledge), crew = people.filter(p => p.rope), carriers = people.filter(p => p.bundle), runners = people.filter(p => p.carrier), droppers = people.filter(p => p.drop);
  // each loose log gets the first shot that lands near it
  LOOSE.forEach((l, i) => { const p = new THREE.Vector3(l.x, l.y, 0).applyMatrix4(l.at); l.p = p; l.q = new THREE.Quaternion().setFromRotationMatrix(l.at); l.hit = null; l.i = i;
    for (let k = 0; k < SHOTS.length; k++) { const S = SHOTS[k]; if (p.y > 11.35 ? k === Math.floor(l.k * 2.99) : Math.abs(S.p1[1] - p.y) < .5 && Math.abs(S.p1[2] - p.z) < 3.2 && l.k < .5) { l.hit = S.hit; break; } } });
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), o = {}, base = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PI / 2), spin = new THREE.Vector3(0, 0, 1);
  return {puffsAt, movers:{wood, rope, stones, loose, chips, arrows:arrows.fly, packs, baskets, sled}, update(t){
    wood.begin(); rope.begin(); stones.begin();
    ENGINES.forEach(E => { const st = stoneAt(E, t), full = !!st && cyc(E, t) < ENGINE.release; if (E.pose) E.pose(engineState(cyc(E, t)), t >= E.ready, full); if (t < E.ready) return; const eng = E.w, s = engineState(cyc(E, t)); if (!E.pose) { wood.bar(eng(s.butt[0], s.butt[1], 0), eng(s.tip[0], s.tip[1], 0), .16); { const m0 = [Math.cos(s.a) * -1.8, E.axle + Math.sin(s.a) * 1.8]; wood.bar(eng(s.butt[0], s.butt[1], 0), eng(m0[0], m0[1], 0), .23); } wood.bar(eng(s.butt[0], s.butt[1], -1.9), eng(s.butt[0], s.butt[1], 1.9), .11); }
    for (const d of [-.12, .12]) rope.bar(eng(s.tip[0], s.tip[1], d * .4), eng(s.pouch[0], s.pouch[1], d * (E.pose ? full ? 3 : 1.5 : 1.6)), .045); if (!E.pose) rope.bar(eng(s.pouch[0] - .3, s.pouch[1] - .1, 0), eng(s.pouch[0] + .3, s.pouch[1] - .1, 0), .3);
    if (t >= S5 - 1) crew.forEach(p => { if (p.rope.E !== E) return; o.clip2 = null; p.at(t, o); const spot = eng(p.rope.f, 0, p.rope.s); if (o.vis < .5 || o.down || Math.hypot(o.x - spot[0], o.z - spot[2]) > .3) return; const k = o.clip2 ? 0 : o.pull, R = p.rope, h = lerp(2.42, .98, k), f = R.f - lerp(.24, .6, k); const top = eng(s.butt[0], s.butt[1], R.s * .42), hand = eng(f, h, R.s); rope.bar(top, hand, .042); const tail = eng(R.f - .45, .06, R.s + .22); if (h > .3) rope.bar(hand, tail, .035); });
    // the stone, and those that already fell
    if (st) { const k = full && E.pose ? .8 : 1; stones.put(_m.compose(_p.set(...st.p), _q.setFromAxisAngle(spin, st.spin), _s.set(.36 * k, .33 * k, .35 * k))); }   // a little smaller while it sits in the leather, so it does not poke through
    E.shots.forEach(S => { const w = t - S.hit; if (w > 0) { const f = fallenStone(S, w); stones.put(_m.compose(_p.set(f[0], f[1], f[2]), _q.setFromAxisAngle(spin, f[3]), _s.set(.4, .36, .38))); } }); }); wood.end(); rope.end();
    droppers.forEach(p => { p.at(t, o); if (!o.dropping || o.vis < .9) return; const D = p.drop, u = ((t + D.off) / D.T) % 1, w = (u - .56) * D.T; let f, y; if (w < 0) { const k = smooth(clamp(u / .35, 0, 1)), q = smooth(clamp((u - .5) / .06, 0, 1)); f = lerp(lerp(.8, .3, k), .85, q); y = D.p.y + lerp(lerp(.75, 2.3, k), 1.95, q); }   // heaved up from the walkway, then over the breastwork and down the bank
      else { const v = Math.min(w, 1.35); f = .85 + 3.6 * v; y = Math.max(groundY(D.p.x - f, D.p.z) + .15, D.p.y + 1.95 + .6 * v - .5 * G9 * v * v); } const sc = .23 * (u > .93 ? (1 - u) / .07 : u < .04 ? u / .04 : 1); if (sc > .002) stones.put(_m.compose(_p.set(D.p.x - f, y, D.p.z), _q.setFromAxisAngle(spin, w > 0 ? Math.min(w, 1.35) * 4 : 0), _s.set(sc, sc, sc))); }); stones.end();
    // wall logs: in place until struck, then they tumble down the outer bank and stay there
    loose.begin(); LOOSE.forEach(l => { const w = l.hit === null ? -1 : t - l.hit; if (w <= 0) { qa.copy(l.q).multiply(base); loose.put(_m.compose(l.p, qa, _s.set(l.len, l.r, l.r))); return; }
      const u = Math.min(w, 1.5 + l.k), vx = -2.2 - l.k * 3.4, x = l.p.x + vx * u, z = l.p.z + (l.k - .4) * 2 * u, y = Math.max(groundY(x, z) + .16, l.p.y + 1.6 * u - .5 * G9 * u * u); const e = groundY(x - 1, z) - groundY(x + 1, z);
      qa.copy(l.q).multiply(qb.setFromEuler(_e.set(0, (l.k - .45) * 2.6 * u, 0))).multiply(base); const sh = .3 + hash2(l.i, 4) * .5; loose.put(_m.compose(_p.set(x, y, z), qa, _s.set(l.len * sh, l.r, l.r))); }); loose.end();
    // splinters
    chips.begin(); for (const S of SHOTS) { const w = t - S.hit; if (w > 0 && w < 6) for (let i = 0; i < 40; i++) { const a = hash2(i, S.p1[2]), b = hash2(i * 3.1, S.p1[1]), d = hash2(i * 7.7, 5), u = Math.min(w, 2.2);
        const x = S.p1[0] - (1 + a * 7) * u, z = S.p1[2] + (b - .5) * 9 * u, g = groundY(x, z) + .05, y = S.p1[1] + (2 + d * 6) * u - .5 * G9 * u * u, sc = w > 5 ? 6 - w : 1; const air = y > g ? 1 : 0; _q.setFromEuler(_e.set(a * 9 + u * 9 * air, b * 9 + u * 7 * air, 0)); chips.put(_m.compose(_p.set(x, Math.max(y, g), z), _q, _s.set((.25 + d * .6) * sc, .07 * sc, .1 * sc))); } } chips.end();
    // arrows: leave the bow when the archer lets go
    arrows.update(t);
    // bundles on shoulders, and the one just thrown
    packs.begin(); carriers.forEach(p => { p.at(t, o); if (o.vis < .5) return; const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw); let y = o.y + 1.95, x = o.x + fx * .3, z = o.z + fz * .3, show = o.full, tip = 0, yaw = o.yaw; if (!show && o.toss >= 0 && o.toss < 1.1) { const u = o.toss; show = true;  x = o.x + .3 + u * 3.4; z = BREACH_Z + 1.2; y = o.y + 1.95 + 1.2 * u - 5 * u * u; tip = u * 2; yaw = PI / 2; }
      if (show) for (let i = 0; i < 5; i++) { _q.setFromEuler(_e.set(tip, yaw, 0, 'YXZ')); const a = i / 5 * TAU; _p.set(x, y + Math.sin(a) * .15, z); _p.x += Math.cos(yaw) * 0 + Math.sin(yaw) * Math.cos(a) * .16; _p.z += Math.cos(yaw) * Math.cos(a) * .16; packs.put(_m.compose(_p, _q, _s.set(1.75, .085, .085))); } });
    loads.forEach(p => { p.at(t, o); if (o.vis < .5 || o.clip !== 'haul') return; for (let i = 0; i < 5; i++) { _q.setFromEuler(_e.set(0, o.yaw, 0, 'YXZ')); const a = i / 5 * TAU; _p.set(o.x + Math.sin(o.yaw) * (.3 + Math.cos(a) * .16), o.y + 1.95 + Math.sin(a) * .15, o.z + Math.cos(o.yaw) * (.3 + Math.cos(a) * .16)); packs.put(_m.compose(_p, _q, _s.set(1.75, .085, .085))); } });
    // the wood for the shields: put down beside the builder, and used up as the shield grows. He works with a wooden mallet
    mallets.begin(); builders.forEach(p => { const q = p.builds, m = q.m, w = q.work, u = t - q.from, tool = () => { p.at(t, o); if (o.clip !== 'hammer' || o.vis < .5) return; const a = handPoint(p, o, 0, -.35), b = handPoint(p, o, 0, 1.5), c = handPoint(p, o, -.42, 1.5), d = handPoint(p, o, .42, 1.5); mallets.bar(a, b, .035); mallets.bar(c, d, .11); };
      if (q.log && t > S2 + 12 && t < q.log.to) { const l = q.log, y = snowY(l.x, l.z) + .17, c = Math.cos(l.yaw) * .95, s = Math.sin(l.yaw) * .95; packs.bar([l.x - c, y, l.z + s], [l.x + c, y, l.z - s], .2); tool(); return; }   // the log he is cutting up
      if (u < 0 || t > m.t0 + m.T) return; const k = smooth(clamp(u / .7, 0, 1)), left = Math.ceil(5 * (1 - clamp((t - m.t0 - .9) / (m.T - 2), 0, 1))), [hx, hz] = w.heap, g = snowY(hx, hz);
      for (let i = 0; i < left; i++) { const a = i / 5 * TAU, fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), e = .3 + Math.cos(a) * .16; _q.setFromEuler(_e.set(0, w.yaw, 0, 'YXZ')); _p.set(lerp(w.x + fx * e, hx + fx * (i % 3 - 1) * .2, k), lerp(snowY(w.x, w.z) + 1.95 + Math.sin(a) * .15, g + .1 + Math.floor(i / 3) * .16, k), lerp(w.z + fz * e, hz + fz * (i % 3 - 1) * .2, k)); packs.put(_m.compose(_p, _q, _s.set(1.75, .085, .085))); }
      tool(); }); mallets.end(); packs.end();
    // horse-drawn sledges of timber: two runners, two shafts to the horse, crosspieces and the load
    sled.begin(); sledges.forEach(p => { p.at(t, o); if (o.vis < .5 || t < p.sledFrom) return; const q = p.sledge(t), c = Math.cos(q.yaw), n = Math.sin(q.yaw), W = (f, y, s) => { const x = q.x + n * f + c * s, z = q.z + c * f - n * s; return [x, snowY(x, z) + y, z]; }; p.at(t, o); const hx = (f, y, s) => [o.x + Math.sin(o.yaw) * f + Math.cos(o.yaw) * s, o.y + y, o.z + Math.cos(o.yaw) * f - Math.sin(o.yaw) * s];
      for (const s of [-.5, .5]) { sled.bar(W(-1.5, .1, s), W(1.5, .1, s), .07); sled.bar(W(1.45, .3, s), hx(.3, 1.05, s * 1.05), .045); } for (const f of [-1, 1]) sled.bar(W(f, .3, -.55), W(f, .3, .55), .06); for (let i = 0; i < 6; i++) sled.bar(W(-1.7 + (i % 2) * .15, .48 + (i > 3 ? .3 : 0), -.42 + (i > 3 ? i - 3.7 : i) * .28), W(1.4 + (i % 3) * .1, .48 + (i > 3 ? .3 : 0), -.42 + (i > 3 ? i - 3.7 : i) * .28), .14); }); sled.end();
    baskets.begin(); runners.forEach(p => { p.at(t, o); if (!o.basket || o.vis < .5) return; const x = o.x + Math.sin(o.yaw) * .52, z = o.z + Math.cos(o.yaw) * .52; _q.setFromAxisAngle(_v.set(0, 1, 0), o.yaw); baskets.put(_m.compose(_p.set(x, o.y + 1.12, z), _q, _s.set(.62, .34, .42))); baskets.put(_m.compose(_p.set(x, o.y + 1.3, z), _q, _s.set(.5, .16, .32))); });
    baskets.end();
  }};
}
// ---------- soft puffs: snow dust where the stone lands, smoke from the houses and torches. Each is a pure function of time ----------
let SMOKES = [], TORCHES = [];
function bigSmoke(p, i, t, out){   // a burning roof: a tall column leaning north on the wind
  const age = t - p[4], k = Math.min(1, age / 9); for (let j = 0; j < 24; j++) { const u = (t * .085 + j / 24 + i * .37) % 1; if (u * 11.8 > age) continue; const h = u * p[6]; out.push(p[0] + 1.2 * Math.sin(i * 3 + u * 6) + u * 3, p[1] + h, p[2] - u * u * p[6] * .75, 1.7 + u * p[6] * .26, .045 + u * .10, .04 + u * .10, .042 + u * .115, .95 * k * Math.min(1, u * 9) * Math.pow(1 - u, 1.1)); } }
function puffsAt(t, out){   // out.push(x, y, z, size, r, g, b, alpha)
  for (const E of ENGINES) { const q9 = E === ENGINE ? 16 : 9;
    for (const q of E.shots) { const w = t - q.hit; if (w > 0 && w < 3.4) for (let i = 0; i < q9; i++) { const a = hash2(i, q.hit), b = hash2(i * 2.3, q.hit), u = 1 - Math.exp(-w * 1.7); out.push(q.p1[0] - (1 + a * 4.6) * u, q.p1[1] + (b * 3.4 - .8) * u - w * .28, q.p1[2] + (hash2(i * 5.1, 2) - .5) * 9 * u, .7 + 2.6 * u, .86, .9, .97, .5 * Math.pow(1 - w / 3.4, 1.4)); }
      const v = t - q.t0; if (v > 0 && v < 1.6) for (let i = 0; i < 6; i++) { const p = E.w(-3 - i * .9, .3 + v * .5, (hash2(i, 8) - .5) * 1.6); out.push(p[0], p[1], p[2], .6 + v, .86, .9, .97, .28 * (1 - v / 1.6)); } } }
  SMOKES.forEach((p, i) => { if (p[3] && t < p[3]) return; const J = p[0] > 60 || Math.abs(p[2]) > 66 ? 5 : 7; for (let j = 0; j < J; j++) { const L = 9, u = ((t / L + j / J + i * .37) % 1), h = u * 8.5; out.push(p[0] + .5 * Math.sin(i * 3 + u * 5) - u * u * 1.5, p[1] + h, p[2] - u * u * 6.5, .5 + u * 2.3, .56, .55, .58, .3 * Math.min(1, u * 7) * Math.pow(1 - u, 1.2)); } });
  TORCHES.forEach((p, i) => { if (t < p[4] || t > p[5]) return; if (p[6]) { bigSmoke(p, i, t, out); return; } if (p[3]) { for (let j = 0; j < 6; j++) { const u = ((t * .16 + j / 6 + i * .29) % 1); out.push(p[0] + .3 * Math.sin(u * 6 + i), p[1] + .5 + u * 6, p[2] - u * u * 4, .35 + u * 1.5, .4, .38, .39, .3 * (1 - u) * Math.min(1, u * 6)); } return; } for (let j = 0; j < 4; j++) { const u = ((t * .5 + j / 4 + i * .29) % 1); out.push(p[0] + .1 * Math.sin(u * 7 + i), p[1] + .35 + u * 2.2, p[2] - u * .7, .16 + u * .6, .25, .23, .23, .3 * (1 - u) * Math.min(1, u * 6)); } });
}
