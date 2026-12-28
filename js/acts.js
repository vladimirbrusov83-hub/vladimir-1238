// The six scenes acted out: the filled ditch and the way over the wall, the fence built in the night, the marches, the flight along the street.
'use strict';
// ---------- the filled ditch and the crossing ----------
const LANES = [30.9, 33.6, 36.4, 39.2];                              // four files go over, between the posts of the walkway
const UPL0 = -5.2, UPL1 = -1.75, DNL1 = 1.55, DNL0 = 4.6;            // ladders, measured from the line of the wall
const filled = t => t < S4 + 14 ? 0 : t < S5 ? .2 * (t - S4 - 14) / (S5 - S4 - 14) : .2 + .8 * (t - S5) / 26;
function pileY(x, z){ const c = ditchX(z), a = c - 12.5, u = (x - a) / 25, g = groundY(x, z); if (u <= 0 || u >= 1) return g; const k = 1 - sstep(6.2, 9.8, Math.abs(z - BREACH_Z)); return Math.max(g, lerp(g, lerp(groundY(a, z), groundY(a + 25, z), u) - 1.1 * Math.sin(PI * u), k)); }
const bankY = (s, z) => snowY(wallX(z) + s, z);
class Route {   // a way walked by many, one after another: ask where someone is, w seconds after setting out
  constructor(nodes){   // {x, z, v: speed from here on, clip, y: optional height}
    const P = this.P = []; let T = 0, D = 0; for (let i = 0; i < nodes.length - 1; i++) { const a = nodes[i], b = nodes[i + 1], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / .5)); for (let k = 0; k < n; k++) { const u = k / n, x = lerp(a.x, b.x, u), z = lerp(a.z, b.z, u), live = a.y === undefined || b.y === undefined, y = live ? this.floor(x, z) : lerp(a.y, b.y, u); P.push({x, z, y, v:a.v, clip:a.clip, live}); } }
    const e = nodes[nodes.length - 1]; P.push({x:e.x, z:e.z, y:e.y === undefined ? this.floor(e.x, e.z) : e.y, v:1, clip:nodes[nodes.length - 2].clip, live:true});
    P.forEach((p, i) => { if (i) { const q = P[i - 1], d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); D += d; T += d / q.v; } p.T = T; p.D = D; }); this.T = T; this.D = D; }
  floor(x, z){ const g = x < 60 && Math.abs(z - BREACH_Z) < 9 && x > -40 && x < -8 ? pileY(x, z) : -1e9; return g > snowY(x, z) + .05 ? g + .02 : snowY(x, z); }
  find(w){ const P = this.P; let lo = 0, hi = P.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (P[m].T <= w) lo = m; else hi = m - 1; } return lo; }
  pos(w, o){ w = clamp(w, 0, this.T); const i = this.find(w), a = this.P[i], b = this.P[i + 1], u = clamp((w - a.T) / (b.T - a.T || 1), 0, 1); o.x = lerp(a.x, b.x, u); o.z = lerp(a.z, b.z, u); o.y = a.live ? this.floor(o.x, o.z) : lerp(a.y, b.y, u); o.s = lerp(a.D, b.D, u); o.c = a.clip; return o; }
  at(w, o){ const p = this.pos(w - .3, _ra), q = this.pos(w + .3, _rb), e = this.pos(w, _rc); o.x = e.x; o.y = e.y; o.z = e.z; o.yaw = Math.atan2(q.x - p.x, q.z - p.z); o.clip = e.c; o.ph = e.s / (e.c === 'climb' ? 1.5 : e.c === 'walk' ? WALK_LEN : RUN_LEN); return o; }
  timeAt(D){ for (const p of this.P) if (p.D >= D) return p.T; return this.T; } }
const _ra = {}, _rb = {}, _rc = {};
let WAYS = null;
function ways(){   // made once, after the ground exists
  if (WAYS) return WAYS; const run = (x, z, v) => ({x, z, v:v || 2.5, clip:'charge'});
  const over = (z, before, after) => { const X = wallX(z), c = ditchX(z); return new Route([...before, run(-43, z, 2.7), run(c - 12.5, z, 2.3), {x:c + 12.5, z, v:1.6, clip:'climb'}, {x:X + UPL0, z, y:bankY(UPL0, z), v:1.6, clip:'climb'}, {x:X + UPL1, z, y:WALL.floor + .07, v:1.6, clip:'charge'}, {x:X + DNL1, z, y:WALL.floor + .07, v:1.6, clip:'walk'}, {x:X + DNL0, z, y:bankY(DNL0, z), v:2.2, clip:'charge'}, ...after]); };
  const north = [run(-61.5, 13, 2.7), run(-48.5, 23, 2.7)], south = [run(-50, 41, 2.7)], st = STREETS[0].pts.slice(1, 4), side = s => st.map(([x, z], i) => { const a = st[Math.max(0, i - 1)], b = st[Math.min(st.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return run(x - (b[1] - a[1]) / L * s, z + (b[0] - a[0]) / L * s); });
  WAYS = [over(LANES[0], north, [run(13, LANES[0]), run(14.1, 29.4), run(14.1, 1), run(16.4, -1.3), ...side(-1.3)]), over(LANES[1], north, [run(14.4, LANES[1]), run(15.75, 32), run(15.75, 3.4), run(17.8, 1.3), ...side(1.3)]),
    over(LANES[2], south, [run(14.8, LANES[2]), run(16.4, 38.2), run(16.4, 64)]), over(LANES[3], south, [run(13, LANES[3]), run(14.4, 40.8), run(14.4, 64)])];
  WAYS.street = trail([[5, 0], [56, 0], [98, -22], [133.5, -44.6]]); return WAYS; }
// men waiting in a block: the nearest goes first, straight to where the way begins, so nobody walks through anybody
function crossing(men, pair, t0, gap){   // men: [{f, x, z, wait}]; pair: which two of the four ways they share
  const W = ways(), P = W[pair[0]].P[0]; men.forEach(m => { m.d = Math.hypot(m.x - P.x, m.z - P.z); }); men.sort((a, b) => a.d - b.d); const v = 2.7, stopN = [0, 0];
  men.forEach((m, i) => { const k = i % 2, R = W[pair[k]], arrive = Math.max(t0, S5 + 18 + men[0].d / v) + i * gap, go = arrive - m.d / v, yaw = Math.atan2(P.x - m.x, P.z - m.z), n = stopN[k]++, total = END - 13 - arrive, lead = Math.min(R.T, END - 16 - Math.max(t0, S5 + 18 + men[0].d / v)), stop = pair[0] === 0 ? R.timeAt(R.P[R.find(lead)].D - n * 2.3) : R.timeAt(R.D - 1 - n * 1.55);
    const march = (t, o) => { if (t < arrive) { const u = t - go; o.x = m.x + Math.sin(yaw) * v * u; o.z = m.z + Math.cos(yaw) * v * u; o.y = snowY(o.x, o.z); o.yaw = yaw; if (arrive - t < .3) { const q = {}; R.at(0, q); o.yaw = turnBy(yaw, q.yaw, sstep(0, 1, 1 - (arrive - t) / .3)); } o.clip = 'charge'; o.ph = v * u / RUN_LEN; return; } const w = Math.min(t - arrive, stop); R.at(w, o); if (t - arrive > stop) { o.clip = 'guard'; o.ph = t * .15; } };
    const falls = i % 9 === 4 ? arrive + (pair[0] ? 5 : 15) + (i % 3) * 1.4 : 0; m.f.acts.push(act(S5 - 1.4, go, m.wait, {out:0}), act(go, falls || END - 14 + (i % 7) * .5, march, {in:0, out:1.6, fall:!!falls})); }); }

// ---------- the fence of the last night: sharpened stakes all round the city, open where Sunday's attack will pass ----------
const TYN = {pts:null, jobs:[], fires:[]};
const TYN_OPEN = [[-65.4, 1, 13], [-65.4, 35, 8]];                    // x, z, half width: at the road, and in front of the crossing
function tynLine(){ if (TYN.pts) return TYN.pts; const off = (line, d, sgn) => line.map((p, i) => { const a = line[Math.max(0, i - 2)], b = line[Math.min(line.length - 1, i + 2)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * d * sgn, p[1] + (b[0] - a[0]) / L * d * sgn]; });
  const north = off(LYBED.line, 14, 1).filter((p, i) => LYBED.line[i][0] > -28 && !(LYBED.line[i][0] > 440 && LYBED.line[i][1] > -40)), south = off(KLYAZMA.line, 25, -1).filter((p, i) => KLYAZMA.line[i][0] > 92 && KLYAZMA.line[i][0] < 432).reverse();
  TYN.pts = [[-71.5, 92], [-71.5, 50], [-65.4, 43], [-65.4, -118], [-58, -148], [-44, -172], ...north, ...south, [66, 196], [34, 206], [2, 203], [-24, 194], [-46, 176], [-58, 146], [-68, 112], [-71.5, 92]]; return TYN.pts; }
const tynOpen = (x, z) => TYN_OPEN.some(g => Math.abs(x - g[0]) < 6 && Math.abs(z - g[1]) < g[2]);
const stakeGeo = () => { const p = [], n = [], add = g => { g = g.toNonIndexed(); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); }; add(new THREE.CylinderGeometry(1, 1.05, .84, 5, 1, true).translate(0, .42, 0)); add(new THREE.ConeGeometry(1, .16, 5, 1, true).translate(0, .92, 0)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return paint(g, (x, y) => y > .84 ? 1.9 : 1); };
function planTyn(){   // where every gang of builders stands
  const L = trail(tynLine()), gang = 3.1; TYN.L = L; for (let s = 0, k = 0; s < L.L - 1; s += gang, k++) { const p = L.at(s + gang / 2, 1.15, .6), c = L.pos(s + gang / 2), inn = [c[0] - p.x, c[1] - p.z]; if (c[0] > -60 || c[1] > 90 || c[1] < -104 || tynOpen(c[0], c[1])) continue;
    const out = p.x < c[0] ? 1 : -1, q = L.at(s + gang / 2, 1.15 * out, .6); if (FIRS.some(f => Math.hypot(f[0] - q.x, f[1] - q.z) < 1.5) || [[-66.5, 17], [-67, -17]].some(f => Math.hypot(f[0] - q.x, f[1] - q.z) < .8)) continue; TYN.jobs.push({x:q.x, z:q.z, yaw:Math.atan2(c[0] - q.x, c[1] - q.z)}); }
  for (let s = 12; s < L.L; s += 42) { const p = L.at(s, 0, .6), c = L.pos(s), near = c[0] < -60; if (tynOpen(c[0], c[1])) continue; const q = L.at(s, near ? -1.4 : 1.4, .6); if (!FIRS.some(f => Math.hypot(f[0] - q.x, f[1] - q.z) < 1.4) && !TYN.jobs.some(j => Math.hypot(j.x - q.x, j.z - q.z) < .9)) TYN.fires.push([q.x, q.z]); } }
function tynJob(n, r){ if (!TYN.jobs.length) planTyn(); const J = TYN.jobs[(n * 7) % TYN.jobs.length]; if (n >= TYN.jobs.length || TYN.jobs.length % 7 === 0) return n < TYN.jobs.length ? standing(TYN.jobs[n], r) : null; return standing(J, r); }
const standing = (J, r) => { const T = HAMMER_T * r.r(.85, 1.2), ph = r(), y = snowY(J.x, J.z); return (t, o) => { o.x = J.x; o.z = J.z; o.y = y; o.yaw = J.yaw; o.clip = 'hammer'; o.ph = t / T + ph; }; };
function buildTyn(scene){ if (!TYN.L) planTyn(); const L = TYN.L;
  staging(scene, 'fence', ramp(S4 + 2, S4 + 29), (kit, g) => { const b = new Bucket(stakeGeo(), MAT.wood), r = rng(1240), gang = 3.1; for (let s = 0; s < L.L; s += .4) { const p = L.pos(s); if (tynOpen(p[0], p[1]) || FIRS.some(f => Math.abs(f[0] - p[0]) < .5 && Math.abs(f[1] - p[1]) < .5) || p[0] > LAND.x1 - 2 || p[1] > LAND.z1 - 2) continue; ORD = clamp((s % gang) / gang * .92 + r() * .08, .01, 1); const h = r.r(2.5, 2.95), R = r.r(.15, .2); b.add(mtx(p[0], snowY(p[0], p[1]) - .35, p[1], r.r(-.04, .04), r() * 6, r.r(-.04, .04), R, h, R), r.pick(LOGS)); } b.build(g, 'stakes');
    ORD = .05; TYN.fires.forEach(([x, z]) => kit.post(0x4a3626, x, snowY(x, z), z, 2.2, .05)); }, null, true); }

// ---------- the approved first scene's 120 people, given a part in every scene ----------
const WAITING = [];   // the armoured men who go over the wall
const S1_FOOT = [];   // places in the ranks of foot soldiers on the first day
function footPlace(){ const k = S1_FOOT.length, row = Math.floor(k / 26), i = k % 26, z = (i % 2 ? 1 : -1) * (9 + Math.floor(i / 2) * 2.85), x = -124 - row * 3.1; S1_FOOT.push([x, z]); const h = hash2(k, 3), v = 1.5, dist = 34; return (t, o) => { const s = Math.min(dist, v * t); o.x = x - dist + s; o.z = z + (h - .5) * .5; o.y = snowY(o.x, o.z); o.yaw = PI / 2; if (s < dist) { o.clip = 'walk'; o.ph = s / WALK_LEN + h; } else { o.clip = 'spear'; o.ph = t * .15 + h; } }; }
const fleeing = (s0, side, t0, v, clip) => { const S = ways().street; return (t, o) => { const s = s0 + (t - t0) * v, p = S.at(s, side, 1); o.x = p.x; o.z = p.z; o.y = snowY(p.x, p.z); o.yaw = p.yaw; o.clip = clip || 'run'; o.ph = s / RUN_LEN; }; };
const fleeEnd = (s0, t0, v) => t0 + (ways().street.L - s0) / v;
function storyOfTheGate(L, nDef, r){
  const o = {}, where = f => { offStage(o); f.at(0, o); return {x:o.x, z:o.z}; }, twice = [[11.5, 19.5]]; let bow = 0;
  L.forEach((f, i) => { const base = f.at, late = r() * .5; if (f.acts) return;
    if (i < 5) { const t0 = S5 + 45 + [0, 0, 1.2, 1.2, 2.4][i], side = [-.75, .75, -.8, .8, 0][i]; staged(f, [act(0, S5 + 39.5 + i * .3, base), act(t0, fleeEnd(0, t0, 2.7), fleeing(0, side, t0, 2.7))]); }           // the princes and their guards leave the gate for the middle town
    else if (i < nDef) { const p = where(f), gap = Math.abs(p.z - BREACH_Z); let end = p.x < -6 ? S5 + 54 + (i % 5) * .9 : S5 + 50 + gap / 5; const falls = p.x > -6 && gap < 9.8; if (falls) end = S5 + 45.5 + (i % 3) * .8;
      if (f.A) f.A.win = twice.concat([[S5 + 1, end - 2]]);
      if (f.drop) { const still = (t, q) => { base(t, q); q.dropping = t > S5 + 1; if (!q.dropping) { q.clip = 'stand'; q.ph = t * .15; } }; staged(f, [act(0, end, still, {fall:falls})]); }
      else if (f.carrier) staged(f, i < 36 ? [act(S5 - 2, S5 + 30, base)] : [act(S3 + 1, S4 - .5, base), act(S5 - 2, S5 + 42, base)], late);
      else staged(f, [act(0, end, base, {fall:falls})]); }
    else if (f.A) { const A = f.A, k = bow++, z = (k % 2 ? 1 : -1) * (12 + Math.floor(k / 2) * 3.1), B = Object.assign({}, A, {x:-104, z, y:snowY(-104, z), tx:-14, ty:undefined, tz:z * .35, hy:12, yaw:yawTo(-104, z, -14, z * .35), win:[[13, 19.5]]}); ARCHERS.push(B); A.win = [[S5 + 1, S6 + 16]]; const shoot = bowman(B, 'shootUp');
      staged(f, [act(0, 44.6, (t, q) => { if (t < 12) { q.x = -122 + 1.5 * t; q.z = z; q.y = snowY(q.x, z); q.yaw = PI / 2; q.clip = 'walk'; q.ph = 1.5 * t / WALK_LEN; } else shoot(t, q); }), act(S5 - 1.6, S6 + 22, base)], late); }
    else if (f.bundle) staged(f, [act(S5 - 1.6, S5 + 24, base)], late);
    else if (f.kind === 'lancer' && i < nDef + 78) { f.wait = base; staged(f, [act(0, 44.6, footPlace())], late); }
    else if (f.kind === 'lancer') staged(f, [act(S5 - 1.6, S5 + 25, base)]);                                                    // the two ladder teams
    else if (f.kind === 'standard') { const p = walkway(24, -.5); staged(f, [act(S3 + 1, S6 + 2, base), act(S6 + 7, END - 7, (t, q) => { q.x = p.x; q.y = p.y; q.z = p.z; q.yaw = -PI / 2; q.clip = 'spear'; q.ph = t * .15; })]); }   // a Mongol standard on the wall beside the gate
    else staged(f, [act(S3 + 1, S6 + 24, base)], late); });
  WAITING.length = 0; L.forEach(f => { if (f.wait) { f.wait(S5, o); WAITING.push({f, x:o.x, z:o.z, wait:f.wait}); } }); }
// what burns on the last morning: roofs in the New Town, well away from the gate, then two columns beyond the middle town's wall
function planFires(made){ const near = HOUSES.filter(h => h.w > 5 && (h.x > 34 && h.x < 128) && Math.abs(h.z) < 120 && Math.hypot(h.x - 47, h.z - 37) > 20), pick = [[42, -84], [74, -12], [70, -70], [88, -112], [98, 30], [84, 60], [56, -92], [112, -84]], used = new Set();
  pick.forEach(([x, z], i) => { const h = near.filter(q => !used.has(q)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (!h) return; used.add(h); BURNING.push([h.x, h.y + (h.rows || 8) * .42 + h.d * .57 * .7, h.z, 5.5, S6 + 1 + i * 1.3, 34 + (i % 3) * 6]); });
  [[182, -58, 44], [214, -24, 50]].forEach(([x, z, H], i) => BURNING.push([x, snowY(x, z) + 6, z, .01, S6 + 21 + i * 2, H])); }
