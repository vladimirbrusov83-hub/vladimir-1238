// The end of the Dormition Cathedral. The Mongols who won the street follow the princes' men into the middle town, gather round the church,
// carry timber to its walls and set it alight. The church stays shut: nobody inside is shown. The times are in story.js (CHURCH).
'use strict';
// where the timber is piled: [u along the church, w across it, turned, who lights it and in what order]. The same numbers place logs, torches and flames
// Nine pairs, and each has a stack of timber, a heap at the wall and a straight lane between them to itself, so nobody has to cross anybody.
// side: 0 the north wall, 1 the west front. a: place along that wall. man: who lights it.
const CARRY = [[1, 10.8, 3, 1.5], [1, 5.4, 3, 4.2], [1, 0, 3, 6.9], [1, -5.4, 2, 4.4], [1, -10.8, 2, 1.7], [0, -14.3, 1, 2.2], [0, -9.4, 1, 5], [0, -4.5, 0, 3.4], [0, .2, 0, .4]];
const atWall = (side, a, d) => side ? [-SITES.dormition.d / 2 - d, a] : [a, -SITES.dormition.w / 2 - d];   // d metres out from the wall
const PYRES = CARRY.map(([side, a, man, wait], i) => { const [u, w] = atWall(side, a, 1.75); return {i, u, w, side, a, man, t:CHURCH.fire + wait, n:0}; });
const STACKS = CARRY.map(([side, a]) => { const [u, w] = atWall(side, a + .8, 12.1); return {u, w, side, a:a + .8}; });
const TIMBER = [];      // every log: {from, to, L, r, col, lift, drop, held(t) -> [x, y, z, yaw]}
const TORCH_MEN = [];   // {f, t0}
const TWINS = [];       // the same man without his spear: [with, without]
const churchYaw = (du, dw) => { const D = SITES.dormition, c = Math.cos(D.ry), s = Math.sin(D.ry); return Math.atan2(du * c + dw * s, -du * s + dw * c); };   // facing this way, in the church's own directions
const HALF = 1.6, PAIR = 3.2;       // metres between two men under the same log

function stormTheChurch(first, groups){
  const r = rng(1238238), o = {}, G = n => groups.find(g => g.name === n).list, pos = (f, t) => { offStage(o); f.at(t, o); return {x:o.x, y:o.y, z:o.z, yaw:o.yaw, vis:o.vis, down:o.down}; }, cut = (f, t) => { while (f.acts.length && f.acts[f.acts.length - 1].a >= t) f.acts.pop(); Object.assign(f.acts[f.acts.length - 1], {b:t, out:0}); };
  const go = (R, a, b, clip, len, fwd) => act(a, b, (t, q) => { const d = easeWalk(t - a, b - a) * R.L, p = R.at(d, 0, .8); q.x = p.x; q.z = p.z; q.y = floorY(p.x, p.z); q.yaw = p.yaw; q.clip = clip; q.ph = d / len + (fwd || 0); }, {in:0, out:0});
  const run = (f, pts, a, v, clip) => { const R = wayRound(pts), b = a + R.L / v + .35; f.acts.push(go(R, a, b, clip || (spearKinds.has(f.kind) ? 'charge' : 'run'), RUN_LEN, hash2(R.L, a))); return b; }, rest = (f, a, x, z, yaw, clip) => f.acts.push(act(a, END, standAt(x, z, yaw, clip), {in:0, out:0}));

  // ----- the defenders who got away do not stop: through the middle town to the Ivan Gate -----
  const east = trail(STREETS[0].pts), sOf = x => { let s = 0; while (east.pos(s)[0] < x) s += .5; return s; }, S1 = sOf(280); let k = 0;
  const leave = (f, t) => { const p = pos(f, t), s = S1 - Math.floor(k / 2) * 1.9, side = k % 2 ? 1.2 : -1.2, e = east.at(s, side, 1), W = [[p.x, p.z]]; k++; for (const g of [[136.3, -48.8], [147.7, -51.2], [160, -58.5]]) if (g[0] > p.x + 2) { if (g[0] < 137) W.push(...STREETS[0].pts.filter(q => q[0] > p.x + 2 && q[0] < 130).map(q => [q[0], q[1] + side * .7])); W.push([g[0], g[1] + side * .5]); } for (let q = sOf(Math.max(p.x, 172) + 3); q < s - 1; q += 6) { const a = east.at(q, side, 1); W.push([a.x, a.z]); } W.push([e.x, e.z]);
    cut(f, t); const b = run(f, W, t, 4.1); f.acts[f.acts.length - 1].go = true; rest(f, b, e.x, e.z, e.yaw + PI, f.kind === 'sword' || f.kind === 'townAxe' || f.kind === 'prince' ? 'sword' : 'spear'); };
  const fled = BREACH.A.filter(a => a.side === 'def' && a.up && !a.deck).map(a => a.f).concat(first.slice(0, 5)).map(f => [f, pos(f, CHURCH.leave)]).filter(q => q[1].x > 40).sort((a, b) => b[1].x - a[1].x); fled.forEach(([f]) => leave(f, CHURCH.leave));
  G('battle').filter(f => !f.fighter).forEach((f, i) => leave(f, CHURCH.leave + 11 + i * .12));
  // the last watchmen on the walls above the way are shot down as the attackers come through
  { const hows = ['dieB', 'dieF', 'sink']; let n = 0; G('walls').forEach(f => { const p = pos(f, CHURCH.go); if (p.down || p.x < 95 || p.x > 215 || p.z < -95 || p.z > 45) return; struck(f, clamp(CHURCH.go + 17 + (p.x - 95) * .27, 0, CHURCH.fire - 30) + r.r(0, 3), hows[n++ % 3], p.yaw + PI / 2); }); }

  // ----- the men who go in: those standing furthest along the street -----
  const T0 = CHURCH.go, V = 4.5, hd = SITES.dormition.d / 2, hw = SITES.dormition.w / 2, L = [], spears = [], C = (...q) => q.map(p => inChurch(p[0], p[1]));
  const men = BREACH.A.filter(a => a.side === 'att' && a.up && a.f.kind === 'lancer').map(a => ({f:a.f, p:pos(a.f, T0)})).filter(m => m.p.x > 26 && Math.abs(m.p.z) < 6).sort((a, b) => b.p.x - a.p.x).slice(0, 30);
  const round = pts => { for (let n = 0; n < 3; n++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (i) o.push([lerp(a[0], b[0], .25), lerp(a[1], b[1], .25)]); if (i < pts.length - 2) o.push([lerp(a[0], b[0], .75), lerp(a[1], b[1], .75)]); } o.push(pts[pts.length - 1]); pts = o; } return trail(pts); };
  const put = (m, a, b, p, clip, ph) => m.g.acts.push(act(a, b, (t, o) => { const q = p(t); o.x = q.x; o.z = q.z; o.y = floorY(q.x, q.z); o.yaw = q.yaw; o.clip = clip; o.ph = ph(t); }, {in:0, out:0}));
  const wait = (m, a, b, q, yaw, clip) => { if (b > a + .001) m.g.acts.push(act(a, b, standAt(q[0], q[1], yaw, clip), {in:0, out:0})); };
  const walk = (m, a, R, v, clip, len) => { const b = a + R.L / v + .35, h = hash2(R.L, a); put(m, a, b, t => R.at(easeWalk(t - a, b - a) * R.L, 0, .8), clip, t => easeWalk(t - a, b - a) * R.L / len + h); return b; };

  // ----- the way in, two abreast: along the street, through the Trade Gate, past the houses, through the gate of the citadel -----
  const gt = GATES.trade, g = k => [gt.x + Math.cos(gt.yaw) * k, gt.z - Math.sin(gt.yaw) * k], out = g(5)[0] > gt.x ? 1 : -1;
  const street = [[24, 0], [56, 0], [98, -22], [126, -41.6], g(-6.5 * out), g(-2 * out), g(2 * out), g(5.5 * out), [153, -48.5], [157.5, -43.6], [167, -44.2], [172.6, -44], [175.4, -40.9], [180.6, -29.1]];
  const LEAD = 10.7, REAR = LEAD + PAIR, OFF = 2.75, spot = (p, d) => atWall(p.side, p.a + OFF, d);   // where the two men stand beside their stack
  const north = [[8.4, -23.6], [4, -22.3]], west = [...north, [-13, -22.3], [-19.2, -19.6], [-22.4, -15.5]];
  const file = [{to:[...west, [-22.4, 12], [-21.8, 17.5]], torch:3}, ...PYRES.slice(0, 5).map(p => ({to:[...west.slice(0, p.i === 4 ? -1 : 5), ...(p.i === 4 ? [[-22, -14]] : []), spot(p, 6.4), spot(p, REAR)], p})), {to:[...north, [-13, -22.3], [-18.6, -20.2], [-21.8, -17.2]], torch:2}, ...[0, 1, 2, 3].map(k => ({to:[...north, [-13, -22.3], [-18, -23.6], [-29, -25.6]], back:k * 2})), {to:[...north, [-13, -22.3], [-17.6, -21.6]], torch:1},
    ...PYRES.slice(5).map(p => ({to:p.i === 8 ? [[8.4, -23.6], spot(p, 7.4), spot(p, REAR)] : [...north, spot(p, 6.6), spot(p, REAR)], p})), {to:[[9.4, -23.3], [13, -21.6], [18, -21]], torch:0}];
  const units = [], torch = [], front = men[0].p.x - 24, HEAD = 2; let n = 0, gap = 0;
  file.forEach((F, row) => { const isTorch = F.torch !== undefined, two = men.slice(n, n += isTorch ? 1 : 2); if (!two.length) return; two.sort((a, b) => a.p.z - b.p.z); const R = round([...street, ...C(...F.to)]), back = row * HEAD + gap; if (F.p) gap += F.p.side ? 1.7 : 1.8;
    two.forEach((m, j) => { const f = m.f, side = isTorch ? 0 : j ? .6 : -.6, s0 = m.p.x - 24, lat = m.p.z, D = R.L - (F.back || 0) - (F.p && j ? PAIR : 0), h = hash2(row, j), raw = t => front - back + V * (t - T0);
      const S = t => { let s = Math.max(s0, raw(t)); if (F.p && j) s = Math.max(s0, s - 2.5 * sstep(R.L - 17, R.L - 9, s)); return s < D - 2 ? s : D - 2 * Math.exp((D - 2 - s) / 2); };
      const where = t => { const s = S(t); return R.at(s, lerp(lat, side * (F.p ? 1 - sstep(R.L - 10.5, R.L - 6.5, s) : 1), sstep(0, 9, s - s0)), .8); };
      const t1 = T0 + Math.max(0, (s0 - front + back) / V), t2 = T0 + (R.L + 6 - front + back) / V; cut(f, T0); const e = where(t2); m.home = [e.x, e.z]; m.yaw = e.yaw;
      const twin = {kind:isTorch ? 'torchman' : 'hauler', side:'att', at:null}; staged(twin, []); TWINS.push([f, twin]); L.push(twin); m.g = isTorch ? twin : {acts:f.acts};
      wait(m, T0, t1, [m.p.x, m.p.z], m.p.yaw, isTorch ? 'torch' : 'spear'); put(m, t1, t2 - 1.2, where, isTorch ? 'torchrun' : 'charge', t => S(t) / RUN_LEN + h);
      if (F.back !== undefined) { put(m, t2 - 1.2, END, where, 'spear', t => t * .15); return; }   // these keep their spears and stand guard
      m.free = t2; put(m, t2 - 1.2, t2, where, isTorch ? 'torch' : 'spear', t => t * .15);
      if (isTorch) { m.who = F.torch; torch.push(m); TORCH_MEN.push({f:twin, t0:T0}); } else { m.g = twin; const q = inChurch(...atWall(F.p.side, F.p.a + OFF + 1.15, j ? LEAD : REAR)); spears.push({t:t2, x:q[0], z:q[1], yaw:m.yaw, f}); } });
    if (F.p) units.push({p:F.p, men:two, row}); });

  // ----- the men with torches wait, then light one heap after another -----
  torch.forEach(m => { const i = m.who, by = p => atWall(p.side, p.a, 3.9), face = i > 1 ? churchYaw(1, 0) : churchYaw(0, 1); let t = m.free, here = ofChurch(...m.home);
    PYRES.filter(p => p.man === i).sort((a, b) => a.t - b.t).forEach((p, k) => { const q = by(p), R = trail(C(here, q)), go1 = Math.max(t, p.t - .9 - R.L / 2.8 - .35); wait(m, t, go1, inChurch(...here), face, k ? 'ignite' : 'torch'); const b = walk(m, go1, R, 2.8, 'torchrun', RUN_LEN); wait(m, b, p.t + .5, inChurch(...q), face, 'ignite'); t = p.t + .5; here = q; });
    const back = atWall(i > 1 ? 1 : 0, here[i > 1 ? 1 : 0] + .4, 5.4), b = walk(m, t, trail(C(here, back)), 1.6, 'torchrun', RUN_LEN); wait(m, b, END, inChurch(...back), face, 'torch'); });

  // ----- carrying: always two men under one log, there and back along their own lane -----
  const deliveries = [], SPEED = 2.7, EMPTY = 3.4, LIFT = 1.2, DROP = 1.05;
  units.forEach(U => { const p = U.p, face = p.side ? churchYaw(1, 0) : churchYaw(0, 1), W = d => inChurch(...atWall(p.side, p.a + OFF, d)), K = (a, d) => inChurch(...atWall(p.side, p.a + a, d)), R = round([W(REAR), W(LEAD), W(6.2), K(1.9, 3.6), K(-HALF, 3.4)]), dist = R.L - PAIR, T = dist / SPEED + .35, last = [R.L, dist].map(s => R.at(s, 0, .8));
    const hands = [U.men[1], U.men[0]];   // [the man in front, the man behind]
    const ret = [trail([[last[0].x, last[0].z], K(1.2, 4.6), W(6.4), W(LEAD)]), trail([[last[1].x, last[1].z], W(6), W(REAR)])]; let t = Math.max(...U.men.map(m => m.free)) + .3 + hash2(U.row, 3) * .5;
   
    for (let trip = 0; trip < 4; trip++) { const up = t + LIFT, t1 = up + T, t2 = t1 + DROP; if (t2 > p.t - 3.4) break; const t0 = t, ends = [];
      hands.forEach((m, i) => { const s0 = i ? 0 : PAIR, spotAt = R.at(s0, 0, .8), h = hash2(U.row, i), lag = i ? 0 : .55; wait(m, m.free, t0, W(i ? REAR : LEAD), face, 'stand'); put(m, t0, up, () => ({x:spotAt.x, z:spotAt.z, yaw:face}), 'liftone', q => (q - t0) / LIFT); put(m, up, t1, q => R.at(s0 + easeWalk(q - up, T) * dist, 0, .8), 'shoulder', q => easeWalk(q - up, T) * dist / WALK_LEN + h);
        put(m, t1, t2 + lag, () => ({x:last[i].x, z:last[i].z, yaw:face}), 'toss', q => clamp((q - t1) / .8, 0, 1)); m.free = walk(m, t2 + lag, ret[i], EMPTY, 'run', RUN_LEN); ends.push(m.free); });
      deliveries.push({p, R, T, dist, t0, up, t1}); t = Math.max(...ends) + .25; }
    // when it burns they step forward and watch
    hands.forEach((m, i) => { const go1 = Math.max(m.free, p.t + 1.2 + i * .9), q = i ? K(OFF, 7) : K(.2, 7.4), R2 = trail([W(i ? REAR : LEAD), W(8.4), q]); wait(m, m.free, go1, W(i ? REAR : LEAD), face, 'stand'); const b = walk(m, go1, R2, 1.7, 'walkfast', RUN_LEN); wait(m, b, END, q, face, 'stand'); }); });

  // ----- the logs: the stack goes down from the top, the heaps grow from the ground -----
  const slotIn = (S, n) => { const row = Math.floor(n / 4), e = inChurch(...atWall(S.side, S.a + (n % 4 - 1.5) * .46 + (row % 2) * .2, 12.1 + r.r(-.12, .12))); return {x:e[0], z:e[1], y:floorY(...e) + .22 + row * .4, yaw:(S.side ? churchYaw(0, 1) : churchYaw(1, 0)) + r.r(-.03, .03), tip:0}; };
  const slotAt = P => { const n = P.n++, row = Math.floor(n / 3), across = .95 - (n % 3) * .72 - row * .1, al = r.r(-.7, .7), e = P.side ? inChurch(P.u - across + .4, P.w + al) : inChurch(P.u + al, P.w + Math.sign(P.w) * (across - .4)); return {x:e[0], z:e[1], y:floorY(...e) + .22 + row * .42, yaw:(P.side ? churchYaw(1, 0) : churchYaw(0, 1)) + r.r(-.14, .14), tip:r.r(-.04, .04)}; };
  STACKS.forEach((S, i) => { const D = deliveries.filter(d => d.p.i === i).reverse(); let n = 0; for (; n < 5;) { const q = slotIn(S, n++); TIMBER.push({from:q, to:q, L:r.r(4.4, 4.7), r:.22, col:r.pick(LOGS), lift:1e9}); } D.forEach(d => { d.from = slotIn(S, n++); }); });
  deliveries.sort((a, b) => a.t1 - b.t1).forEach(q => { const {up, t1} = q; TIMBER.push({from:q.from, to:slotAt(q.p), L:r.r(4.4, 4.7), r:r.r(.21, .25), col:r.pick(LOGS), lift:up - .8, up, drop:t1 + .2, put:t1 + .95, held(t){ const s = easeWalk(t - up, q.T) * q.dist, A = q.R.at(s + PAIR, 0, .8), B = q.R.at(s, 0, .8), yaw = Math.atan2(A.x - B.x, A.z - B.z), ya = floorY(A.x, A.z), yb = floorY(B.x, B.z), k = -.47; return {x:(A.x + B.x) / 2 + Math.cos(yaw) * k, z:(A.z + B.z) / 2 - Math.sin(yaw) * k, y:(ya + yb) / 2 + 1.98, yaw:yaw - PI / 2, tip:Math.atan2(ya - yb, PAIR)}; }}); });
  SPEARS.push(...spears);
  return {name:'burners', seed:12381, list:L}; }
const SPEARS = [];
function sameMen(sets){   // the man without a spear wears the same coat and has the same height as the man with one
  const find = f => { for (const S of sets) for (const s of S.sets) { const i = s.L.indexOf(f); if (i >= 0) return {g:s.im.geometry, i}; } }; TWINS.forEach(([a, b]) => { const p = find(a), q = find(b); b.size = a.size; for (let k = 0; k < 5; k++) { const A = p.g.attributes['iC' + k], B = q.g.attributes['iC' + k]; B.array.set(A.array.subarray(p.i * 3, p.i * 3 + 3), q.i * 3); B.needsUpdate = true; } }); }
function buildTimber(scene){   // every log is always somewhere: in the stack, on a shoulder, or on the heap by the wall
  const logs = new Movers(scene, SHAPE.log, MAT.woodDry, TIMBER.length, 'timber'); TIMBER.forEach((q, i) => logs.color(i, q.col)); const poles = new Movers(scene, SHAPE.log, MAT.woodDry, SPEARS.length * 2, 'left-spears'); for (let i = 0; i < SPEARS.length * 2; i++) poles.color(i, i % 2 ? 0xaab0b8 : 0x6b4d31);
  const at = {}, mixed = (a, b, u, hop) => { at.x = lerp(a.x, b.x, u); at.z = lerp(a.z, b.z, u); at.y = lerp(a.y, b.y, u) + hop * 4 * u * (1 - u); let d = ((b.yaw - a.yaw) % PI + PI) % PI; if (d > PI / 2) d -= PI; at.yaw = a.yaw + d * u; at.tip = lerp(a.tip, b.tip, u); return at; };
  return {logs, update(t){ logs.begin(); for (const q of TIMBER) { const p = t < q.lift ? q.from : t < q.up ? mixed(q.from, q.held(q.up), smooth((t - q.lift) / (q.up - q.lift)), .1) : t < q.drop ? q.held(t) : t < q.put ? mixed(q.held(q.drop), q.to, Math.pow((t - q.drop) / (q.put - q.drop), 1.3), .12) : q.to;
      _q.setFromEuler(_e.set(0, p.yaw, p.tip, 'YXZ')); logs.put(_m.compose(_p.set(p.x, p.y, p.z), _q, _s.set(q.L, q.r, q.r))); } logs.end();
    poles.begin(); for (const s of SPEARS) { if (t < s.t) continue; const k = FS * (s.f.size || 1), H = HAND_SPEAR, c = Math.cos(s.yaw), n = Math.sin(s.yaw), x = s.x + (H.x * c + H.z * n) * k, z = s.z + (-H.x * n + H.z * c) * k, y = floorY(s.x, s.z) + H.y * k, d = 4.75; poles.bar([x, y - 3.45 * k, z], [x, y + 4.75 * k, z], .06 * k); poles.bar([x, y + 4.7 * k, z], [x, y + 5.4 * k, z], .11 * k); } poles.end(); }}; }
const HAND_SPEAR = (() => { const e = boneMatrices(CLIP.spear(0))[11].elements; return {x:e[12], y:e[13], z:e[14]}; })();
const _torch = {}, TORCH_TIP = {};
function torchFlame(m, t){   // where the burning end of his torch is now
  const o = _torch; offStage(o); m.f.at(t, o); if (o.vis < .5) return null; const n = Math.floor((o.ph - Math.floor(o.ph)) * 16), key = o.clip + n, H = TORCH_TIP[key] || (TORCH_TIP[key] = new THREE.Vector3(0, 2.35, 0).applyMatrix4(boneMatrices(CLIP[o.clip](n / 16))[11])), k = FS * (m.f.size || 1), c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.x + (H.x * c + H.z * s) * k, o.y + H.y * k, o.z + (-H.x * s + H.z * c) * k]; }
