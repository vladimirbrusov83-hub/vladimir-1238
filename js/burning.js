// The end of the Dormition Cathedral. The Mongols who won the street follow the princes' men into the middle town, gather round the church,
// carry timber to its walls and set it alight. The church stays shut: nobody inside is shown. The times are in story.js (CHURCH).
'use strict';
// where the timber is piled: [u along the church, w across it, turned, who lights it and in what order]. The same numbers place logs, torches and flames
const PYRES = (() => { const N = -SITES.dormition.w / 2 - 1.75, S = -N, W = -SITES.dormition.d / 2 - 1.75; return [[0, N, 0, 0, 0], [5.8, N, 0, 0, 1], [11.5, N, 0, 0, 2], [-5.8, N, 0, 1, 0], [-11.5, N, 0, 1, 1], [W, -11, 1, 2, 0], [W, -5.5, 1, 2, 1], [W, 0, 1, 3, 0], [W, 5.5, 1, 3, 1], [W, 11, 1, 3, 2], [-9.5, S, 0, 4, 0], [-3, S, 0, 4, 1]].map(([u, w, side, man, k], i) => ({i, u, w, side, man, k, t:CHURCH.fire + k * 3.4 + man * .45, n:0})); })();
const STACKS = [{u:-1, w:-28.2, n:0}, {u:-7, w:27, n:0}];   // timber lying in the yard: north of the church, and south of it
const TIMBER = [];      // every log: {from, to, L, r, col, lift, drop, held(t) -> [x, y, z, yaw]}
const TORCH_MEN = [];   // {f, t0}
const TWINS = [];       // the same man without his spear: [with, without]
const churchYaw = (du, dw) => { const D = SITES.dormition, c = Math.cos(D.ry), s = Math.sin(D.ry); return Math.atan2(du * c + dw * s, -du * s + dw * c); };   // facing this way, in the church's own directions
const PAIR = 3;         // steps between two men under the same logs

function stormTheChurch(first, groups){
  const r = rng(1238238), o = {}, G = n => groups.find(g => g.name === n).list, pos = (f, t) => { offStage(o); f.at(t, o); return {x:o.x, y:o.y, z:o.z, yaw:o.yaw, vis:o.vis, down:o.down}; }, cut = (f, t) => { while (f.acts.length && f.acts[f.acts.length - 1].a >= t) f.acts.pop(); Object.assign(f.acts[f.acts.length - 1], {b:t, out:0}); };
  const go = (R, a, b, clip, len, fwd) => act(a, b, (t, q) => { const d = easeWalk(t - a, b - a) * R.L, p = R.at(d, 0, .8); q.x = p.x; q.z = p.z; q.y = floorY(p.x, p.z); q.yaw = p.yaw; q.clip = clip; q.ph = d / len + (fwd || 0); }, {in:0, out:0});
  const run = (f, pts, a, v, clip) => { const R = wayRound(pts), b = a + R.L / v + .35; f.acts.push(go(R, a, b, clip || (spearKinds.has(f.kind) ? 'charge' : 'run'), RUN_LEN, hash2(R.L, a))); return b; }, rest = (f, a, x, z, yaw, clip) => f.acts.push(act(a, END, standAt(x, z, yaw, clip), {in:0, out:0}));

  // ----- the defenders who got away do not stop: through the middle town to the Ivan Gate -----
  const east = trail(STREETS[0].pts), sOf = x => { let s = 0; while (east.pos(s)[0] < x) s += .5; return s; }, S1 = sOf(280); let k = 0;
  const leave = (f, t) => { const p = pos(f, t), s = S1 - Math.floor(k / 2) * 1.9, side = k % 2 ? 1.2 : -1.2, e = east.at(s, side, 1), W = [[p.x, p.z]]; k++; for (const g of [[136.3, -48.8], [147.7, -51.2], [160, -58.5]]) if (g[0] > p.x + 2) { if (g[0] < 137) W.push(...STREETS[0].pts.filter(q => q[0] > p.x + 2 && q[0] < 130).map(q => [q[0], q[1] + side * .7])); W.push([g[0], g[1] + side * .5]); } for (let q = sOf(Math.max(p.x, 172) + 3); q < s - 1; q += 6) { const a = east.at(q, side, 1); W.push([a.x, a.z]); } W.push([e.x, e.z]);
    cut(f, t); const b = run(f, W, t, 4.1); rest(f, b, e.x, e.z, e.yaw + PI, f.kind === 'sword' || f.kind === 'townAxe' || f.kind === 'prince' ? 'sword' : 'spear'); };
  const fled = BREACH.A.filter(a => a.side === 'def' && a.up && !a.deck).map(a => a.f).concat(first.slice(0, 5)).map(f => [f, pos(f, CHURCH.leave)]).filter(q => q[1].x > 40).sort((a, b) => b[1].x - a[1].x); fled.forEach(([f]) => leave(f, CHURCH.leave));
  G('battle').filter(f => !f.fighter).forEach((f, i) => leave(f, CHURCH.leave + 11 + i * .12));
  // the last watchmen on the walls above the way are shot down as the attackers come through
  { const hows = ['dieB', 'dieF', 'sink']; let n = 0; G('walls').forEach(f => { const p = pos(f, CHURCH.go); if (p.down || p.x < 95 || p.x > 215 || p.z < -95 || p.z > 45) return; struck(f, clamp(CHURCH.go + 17 + (p.x - 95) * .27, 0, CHURCH.fire - 30) + r.r(0, 3), hows[n++ % 3], p.yaw + PI / 2); }); }

  // ----- the men who go in: those standing furthest along the street -----
  const men = BREACH.A.filter(a => a.side === 'att' && a.up && a.f.kind === 'lancer').map(a => ({f:a.f, p:pos(a.f, CHURCH.go)})).filter(m => m.p.x > 20 && Math.abs(m.p.z) < 6).sort((a, b) => b.p.x - a.p.x).slice(0, 31);
  const torch = [2, 6, 11, 17, 4].map(i => men[i]), work = men.filter(m => !torch.includes(m)), L = [];
  const wayIn = (m, j) => [[m.p.x, m.p.z], ...wayToChurch(m.p.x, m.p.z, false, j).slice(0, -2)], jit = () => [r.r(-1, 1), r.r(-1, 1)];
  const twin = (m, kind, t) => { const f = {kind, side:'att', at:null}; staged(f, []); TWINS.push([m.f, f]); L.push(f); m.g = f; return f; };
  const V = 4.1, C = (...q) => q.map(p => inChurch(p[0], p[1])), hd = SITES.dormition.d / 2, hw = SITES.dormition.w / 2, NW = [-hd - 4.4, -hw - 4.4], SW = [-hd - 4.4, hw + 4.4];
  const around = (a, b) => { const s = p => p[1] > hw ? 2 : p[0] < -hd ? 1 : 0, i = s(a), j = s(b), W = []; if (i === j) return W; const k = r.r(0, 1.7), c = [[NW[0] - k, NW[1] - k * .6], [SW[0] - k, SW[1] + k * .6]].slice(Math.min(i, j), Math.max(i, j)); if (i > j) c.reverse(); const gap = [-6.3 + k, -hw - 6.3 - k * .5]; if (a[1] < -24.5) c.unshift(gap); if (b[1] < -24.5) c.push(gap); return c; };   // corners between two places, by the west end

  // spears are left standing in the snow by the citadel wall; from then on it is the twin who acts
  const plots = []; for (let i = 0; i < 32; i++) plots.push([-7.8 - (i % 8) * .95, -27.6 + Math.floor(i / 8) * 1.05]); plots.sort((a, b) => a[0] - b[0]);
  const spears = []; work.forEach((m, i) => { const q = plots[i], e = inChurch(...q), f = m.f; const off = CHURCH.go + i * .2; m.p = pos(f, off); cut(f, off); const b = run(f, [...wayIn(m, jit()), ...C([5, -23.6], [-5, -23.4]), e], off, V * r.r(.985, 1.02)); m.free = b + .55; f.acts.push(act(b, m.free, standAt(e[0], e[1], churchYaw(-1, 0), 'spear'), {in:0, out:0})); m.at = q; m.yaw = churchYaw(-1, 0); spears.push({t:m.free, x:e[0], z:e[1], yaw:m.yaw, f}); twin(m, 'hauler'); });
  // torches are lit at the burning houses, before they set out
  torch.forEach((m, i) => { cut(m.f, CHURCH.go); const f = twin(m, 'torchman'), P = PYRES.filter(p => p.man === i).sort((a, b) => a.k - b.k), by = p => p.side ? [p.u - 2.1, p.w] : [p.u, p.w + Math.sign(p.w) * 2.1], wait = i === 4 ? [-15, hw + 8] : i > 1 ? [-hd - 7, i === 2 ? -11 : 2.5] : [i ? -17 : 15.5, -hw - 6], face = i === 4 ? churchYaw(0, -1) : i > 1 ? churchYaw(1, 0) : churchYaw(0, 1);
    let t = run(f, [...wayIn(m, jit()), ...C([6, -22.5], ...around([6, -22.5], wait), wait)], CHURCH.go, V, 'torchrun'), here = wait; const w0 = C(wait)[0]; const stand = (a, b, p, yaw, clip) => { const e = inChurch(...p); f.acts.push(act(a, b, standAt(e[0], e[1], yaw, clip), {in:0, out:0})); };
    P.forEach((p, n) => { const q = by(p), D = Math.hypot(q[0] - here[0], q[1] - here[1]), leaveAt = Math.max(t, p.t - .9 - D / 2.6 - .35); stand(t, leaveAt, here, n ? face : face, n ? 'ignite' : 'torch'); const b = run(f, C(here, q), leaveAt, 2.6, 'torchrun'); stand(b, p.t + .5, q, face, 'ignite'); t = p.t + .5; here = q; });
    const back = i === 4 ? [2, hw + 9.5] : i > 1 ? [-hd - 7.2, i === 2 ? -9 : 13] : [i ? -14 : 14, -hw - 9.5], b = run(f, C(here, back), t, 2.4, 'torchrun'); stand(b, END, back, face, 'torch'); TORCH_MEN.push({f, t0:CHURCH.go}); });

  // ----- carrying: always two men together, a long log on each shoulder -----
  const units = []; for (let i = 0; i < work.length;) { const pair = i + 1 < work.length; units.push(work.slice(i, i + (pair ? 2 : 1))); i += pair ? 2 : 1; }
  const slotIn = (S, L1, big) => { const n = S.n++, lay = n % 7, row = Math.floor(n / 7), e = inChurch(S.u + r.r(-.35, .35) + (big ? 0 : (n % 2 ? 1 : -1) * .9), S.w - 1.3 + lay * .42 + (row % 2) * .2); return {x:e[0], z:e[1], y:floorY(...e) + .2 + row * .36, yaw:churchYaw(0, 1) + r.r(-.05, .05), tip:0}; };
  const slotAt = (P, big) => { const n = P.n++, row = Math.floor(n / 4), c = n % 4, across = 1.15 - c * .72 - row * .08, lean = !big && n % 3 === 2, al = r.r(-.8, .8) + (big ? 0 : (n % 2 ? 1.15 : -1.15)), e = P.side ? inChurch(P.u - across + .5, P.w + al) : inChurch(P.u + al, P.w + Math.sign(P.w) * (across - .5)); return {x:e[0], z:e[1], y:floorY(...e) + .2 + row * .37, yaw:P.side ? churchYaw(1, 0) + r.r(-.14, .14) : churchYaw(0, 1) + r.r(-.14, .14), tip:lean ? r.r(.1, .2) : r.r(-.04, .04)}; };
  const goals = [PYRES.filter(p => p.i < 10), PYRES.filter(p => p.i >= 10)], order = [0, 9, 3, 8, 1, 7, 4, 6, 2, 5]; let north = 0, south = 0, crowd = 0;
  const heaps = down => (down ? goals[1] : order.map(i => PYRES[i])).slice().sort((a, b) => a.load - b.load); PYRES.forEach(p => { p.load = 0; });
  units.forEach((U, ui) => { const pair = U.length === 2, down = ui % 5 === 1, S = STACKS[down ? 1 : 0], far = down ? 1 : -1, ds = U.map(m => ({m, at:m.at, t:m.free}));
    const lane0 = S.u + (pair ? (ui % 2 ? 1.75 : -1.75) : -4.2 + (ui * 5 % 9) * 1.05), w0 = S.w - far * (pair ? 2.3 + (Math.floor(ui / 2) % 2) * .95 : 2.1); let trip = 0; const myTurn = down ? 0 : CHURCH.fire - 28.6 + (ui - Math.floor((ui + 3) / 5)) * 1.15;   // pairs come to the stack in turn, so there is room between them
    const first = q => down ? q : q.filter(p => !!p.side === !(ui % 2)).concat(q.filter(p => !!p.side !== !(ui % 2)));   // every other pair goes round to the west front
    for (let list = first(heaps(down)); list.length;) { const P = list.shift(), dir = P.side ? -1 : Math.sign(P.u - S.u) || 1, spots = pair ? [[S.u + dir * PAIR / 2, w0], [S.u - dir * PAIR / 2, w0]] : [[lane0, w0]], speed = trip ? 2.9 : down ? 4.1 : 3.1;
      // to the stack
      const come = ds.map((d, i) => { const W = C(d.at, ...around(d.at, spots[i]), spots[i]), R = trail(W); const a = trip ? d.t : Math.max(d.t, myTurn - R.L / speed - .35); return {R, a, b:a + R.L / speed + .35}; }), t0 = Math.max(...come.map(c => c.b)) + (trip ? r.r(0, .8) : 0), up = t0 + 1.5;
      const off = P.w > 0 ? 1 : -1, sideU = P.u - 1.9, end = P.side ? (pair ? [sideU, P.w + PAIR / 2] : [sideU, P.w + r.r(-1, 1)]) : pair ? [P.u + dir * PAIR / 2, P.w + off * 1.9] : [P.u + r.r(-1.2, 1.2), P.w + off * 1.9];
      const last = pair ? P.side ? [[sideU - .3, P.w - PAIR / 2 - 1.2]] : [[P.u - dir * (PAIR / 2 + 1.4), P.w + off * 2.6]] : [], from = pair ? [spots[1], spots[0]] : [spots[0]], turn = around(spots[0], end), W = C(...from, ...(pair && !P.side ? [[spots[0][0] + dir * .8, w0 - far * .1]] : []), ...turn, ...last, end), R = trail(W), dist = R.L - (pair ? PAIR : 0), t1 = up + dist / 2.25 + .35, put = t1 + (pair ? .8 : .85);
      if (put > CHURCH.fire - 1.6 + P.k * 2) continue; P.load += pair ? 3 : 2; trip++; list = heaps(down);
      ds.forEach((d, i) => { const f = d.m.g, c = come[i], a = c.a, s0 = pair && !i ? PAIR : 0, h = hash2(ui, i + trip), start = inChurch(...spots[i]); if (a > d.t) { const e = inChurch(...d.at); f.acts.push(act(d.t, a, standAt(e[0], e[1], d.m.yaw, 'stand'), {in:0, out:0})); } f.acts.push(go(c.R, a, c.b, 'run', RUN_LEN, h));
        const to = pair ? R.at(s0, 0, .8).yaw : churchYaw(0, far); f.acts.push(act(c.b, up, (t, q) => { const p = pair ? R.at(s0, 0, .8) : null; q.x = p ? p.x : start[0]; q.z = p ? p.z : start[1]; q.y = floorY(q.x, q.z); q.yaw = to; if (t < t0) { q.clip = 'stand'; q.ph = t * .15; } else { q.clip = 'lift'; q.ph = (t - t0) / (up - t0); } }, {in:0, out:0}));
        f.acts.push(act(up, t1, (t, q) => { const s = easeWalk(t - up, t1 - up) * dist, p = R.at(s0 + s, 0, .8); q.x = p.x; q.z = p.z; q.y = floorY(p.x, p.z); q.yaw = p.yaw; q.clip = 'haul'; q.ph = s / WALK_LEN + h; }, {in:0, out:0}));
        const e = R.at(s0 + dist, 0, .8), toward = pair ? e.yaw : P.side ? churchYaw(1, 0) : churchYaw(0, -off); f.acts.push(act(t1, put + .5, (t, q) => { q.x = e.x; q.z = e.z; q.y = floorY(e.x, e.z); q.yaw = toward; q.clip = 'toss'; q.ph = clamp((t - t1) / (put - t1), 0, 1); }, {in:0, out:0})); d.t = put + .5; const q = ofChurch(e.x, e.z); d.at = q; });
      // the logs themselves
      const num = pair ? 2 : 4; for (let j = 0; j < num; j++) { const big = pair, len = big ? r.r(4.3, 4.9) : r.r(2.2, 2.7); TIMBER.push({from:slotIn(S, len, big), to:slotAt(P, big), L:len, r:big ? r.r(.19, .23) : r.r(.11, .15), col:r.pick(LOGS), lift:up - .75, up, drop:t1 + .12, put:put + .25,
        held:big ? t => { const s = easeWalk(t - up, t1 - up) * dist, a = R.at(s + PAIR, 0, .8), b = R.at(s, 0, .8), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, yaw = Math.atan2(a.x - b.x, a.z - b.z), k = (j ? -1 : 1) * .42, ya = floorY(a.x, a.z), yb = floorY(b.x, b.z); return {x:x + Math.cos(yaw) * k, z:z - Math.sin(yaw) * k, y:(ya + yb) / 2 + 1.86, yaw:yaw - PI / 2, tip:Math.atan2(ya - yb, PAIR)}; }
          : t => { const s = easeWalk(t - up, t1 - up) * dist, p = R.at(s, 0, .8), c = [-.17, .17, -.08, .1][j]; return {x:p.x + Math.sin(p.yaw) * (.26 + c), z:p.z + Math.cos(p.yaw) * (.26 + c), y:floorY(p.x, p.z) + 1.93 + (j > 1 ? .22 : 0), yaw:p.yaw, tip:0}; }}); } }
    // then everyone steps back and stands round the church
    ds.forEach((d, i) => { let g; if (down) { g = [-14 + south * 3.1, hw + 8.2 + (south % 2) * 1.5]; south++; } else if (crowd % 4 === 3) { const n = Math.floor(crowd / 4); g = [-hd - 6.2 - (n % 2) * 1.3, -12 + n * 4.1]; crowd++; } else { const n = crowd - Math.floor(crowd / 4); g = [15.5 - (n % 11) * 3 + r.r(-.4, .4), -hw - 7.6 - Math.floor(n / 11) * 2.1 - (n % 2) * .9]; crowd++; }
      const go1 = d.t + r.r(.1, .9), e = inChurch(...d.at), last = d.m.g.acts, hold = last.length ? last[last.length - 1] : null, q = {}; if (hold) hold.fn(d.t - .001, q); d.m.g.acts.push(act(d.t, go1, standAt(e[0], e[1], hold ? q.yaw : d.m.yaw, 'stand'), {in:0, out:0})); const W = C(d.at, ...around(d.at, g), g), b = run(d.m.g, W, go1, 2.3, 'walkfast'); const p = inChurch(...g), yaw = g[1] > hw ? churchYaw(-g[0] * .02, -1) : g[0] < -hd ? churchYaw(1, 0) : churchYaw(-g[0] * .02, 1); rest(d.m.g, b, p[0], p[1], yaw, 'stand'); }); });
  // stacks keep a few logs that nobody took
  STACKS.forEach(S => { for (let i = 0; i < 9; i++) { const q = slotIn({u:S.u, w:S.w, n:i}, 4, true); TIMBER.push({from:q, to:q, L:r.r(4, 4.8), r:.2, col:r.pick(LOGS), lift:1e9}); } });
  TIMBER.forEach(q => { if (q.lift < 1e9) q.from.y += .72; });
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
