// Timber works: the log wall with its covered walkway, the bridge, the first houses, trees.
'use strict';
const WALL = {base:8.7, floor:11.6, parapet:12.8, eave:14.15, ridge:15.25, out:-1.5, inn:1.35};
const BREACH_Z = 35;   // south of the gate, toward the Church of the Saviour, where the chronicle puts the crossing
const wallYaw = z => -Math.atan((wallX(z + .5) - wallX(z - .5)));      // turns a wall section to follow the rampart line
const walkway = (z, off) => ({x:wallX(z) + (off || 0), y:WALL.floor + .06, z});
const LOOSE = [];   // logs near the aiming point that the stones can knock out: {m0, x, y, z, yaw, len, r, c, order}

function buildWall(kit, scene){
  const r = rng(1238), L = 5.55;
  for (const side of [-1, 1]) for (let i = 0; i < 11; i++) {
    const z0 = side * (GATE.half + .15 + i * L), z1 = z0 + side * L, zc = (z0 + z1) / 2; if (Math.abs(z1) > 68.5) continue;
    const len = Math.min(Math.abs(z1), 66) - Math.abs(z0), zm = z0 + side * len / 2, X = wallX(zm), yaw = wallYaw(zm), target = side > 0 && Math.abs(zc - BREACH_Z) < L * .8;
    const old = TIMBER_MADE ? new Kit() : kit; old.at = mtx(X, 0, zm, 0, yaw, 0); const at = old.at.clone(), along = PI / 2;
    const rad = .185, step = .345, dy = r.r(-.06, .06);
    let n = 0; for (let y = WALL.base; y < WALL.parapet - .1; y += step, n++) { const c = r.pick(LOGS), jx = r.r(-.03, .03);
      if (target && y > 9.9) { LOOSE.push({at, x:WALL.out + jx, y:y + dy, len:len + .25, r:rad, c, z:zm, k:r()}); }
      else old.log(c, WALL.out + jx, y + dy, 0, len + .25, rad, along);
      if (y < WALL.floor - .2) old.log(r.pick(LOGS), WALL.inn + jx, y + dy, 0, len + .25, rad, along);
      if (n % 2 && y < WALL.floor) for (const e of [-len / 2 + .1, len / 2 - .1]) old.log(r.pick(LOGS), -.08, y + dy + .17, e, 3.5, rad * .95, 0); }   // cross-logs tie the two faces into a crib
    old.put('box', 0x6b523a, -.05, WALL.floor - .05, 0, 2.9, .12, len);                                    // walkway floor
    for (const e of [-len / 2 + .12, 0, len / 2 - .12]) { old.post(r.pick(LOGS), WALL.out, WALL.parapet - .2, e, WALL.eave - WALL.parapet + .35, .1); old.post(r.pick(LOGS), WALL.inn, WALL.floor, e, WALL.eave - WALL.floor + .1, .1); }
    if (!target) old.log(0x5a4531, WALL.inn, WALL.floor + .95, 0, len, .07, along);                                    // hand rail on the town side
    const open = i % 4 === 2 && !target;                                                                  // some bays stand unroofed, so you can see who is up there
    old.log(0x5a4531, WALL.out, WALL.eave, 0, len + .2, .12, along); old.log(0x5a4531, WALL.inn, WALL.eave, 0, len + .2, .12, along);
    if (!open) { const half = (WALL.inn - WALL.out) / 2 + .55, mid = (WALL.inn + WALL.out) / 2, rise = WALL.ridge - WALL.eave, sl = Math.hypot(half, rise), an = Math.atan2(rise, half);
      for (const s of [-1, 1]) { const px = mid + s * half / 2, py = WALL.eave + rise / 2 + .02;
        const nb = 9; for (let b = 0; b < nb; b++) old.put('box', r.pick(LOGS), px + s * r.r(0, .1), py, -len / 2 + (b + .5) * len / nb, sl + .1, .09, len / nb - .03, 0, 0, -s * an);
        old.put('snow', 0xffffff, px, py + .22, r.r(-.05, .05), sl * r.r(.9, 1), .36, len * r.r(.95, 1.02), 0, 0, -s * an); }
      old.log(0x5a4531, mid, WALL.ridge + .06, 0, len + .1, .1, along); }
    old.at = null; if (TIMBER_MADE) { kit.at = at; kit.part(target ? 'bayHole' : i === 10 ? 'bayEnd' : open ? 'bayOpen' : ['bayA', 'bayB', 'bayC'][i % 3]); kit.at = null; }   // the drawn one is still worked out, unseen, because the loose logs come from it
  }
  // steps up the inner bank and ladders to the walkway
  for (const z of [-17, 17.5, 47, -45]) { const X = wallX(z); for (let i = 0; i < 24; i++) { const x = X + 12.2 - i * .42, y = Math.max(groundY(x, z), .2 + i * .378); kit.put('box', LOGS[i % 7], x, y + .02, z, .42, .2, 1.7); }
    kit.beam(0x6d5138, [X + 3.1, 8.9, z - .45], [X + 1.5, 12.5, z - .45], .07); kit.beam(0x6d5138, [X + 3.1, 8.9, z + .45], [X + 1.5, 12.5, z + .45], .07);
    for (let i = 0; i < 8; i++) kit.log(0x84684a, X + 3.0 - i * .19, 9.3 + i * .42, z, .9, .05, PI / 2); }
}
function buildBridge(kit){
  if (TIMBER_MADE) { kit.part('bridge'); return; }
  const r = rng(77), {x0, x1, half} = BRIDGE, y = BRIDGE.y;
  for (let x = x0 + .2; x < x1; x += .36) kit.log(r.pick(LOGS), x, y - .17 + r.r(-.02, .02), r.r(-.08, .08), half * 2 + .6, .17, PI / 2);
  for (const z of [-half + .5, 0, half - .5]) kit.beam(0x57432f, [x0, y - .5, z], [x1, y - .5, z], .2);
  for (let x = x0 + 3; x < x1 - 1; x += 3.6) { for (const z of [-half + .2, half - .2]) { const g = groundY(x, z); if (g < y - 1) { kit.post(r.pick(LOGS), x, g - .4, z, y - g, .19);
      kit.beam(0x5e4733, [x, g + .3, z], [x + 3.4, y - .7, z], .1); } }
    const g = groundY(x, 0); if (g < y - 1.5) { kit.beam(0x5e4733, [x, g + .3, -half + .2], [x, y - .7, half - .2], .1); kit.log(0x57432f, x, y - .72, 0, half * 2 + .4, .18, PI / 2); } }
  for (const s of [-1, 1]) { for (let x = x0 + .6; x < x1; x += 2.6) kit.post(0x5e4733, x, y, s * half, 1.05, .09); kit.beam(0x6d5138, [x0 + .4, y + 1.0, s * half], [x1 - .4, y + 1.0, s * half], .085); kit.beam(0x6d5138, [x0 + .4, y + .55, s * half], [x1 - .4, y + .55, s * half], .06); }
}
const HOUSES = [];   // footprints, for keeping people out
function house(kit, o, r){   // a log cabin: notched corners, steep plank roof under deep snow, smoke hole in the gable
  const {x, z, ry, w, d, rows} = o, y = Math.min(groundY(x - w / 2, z), groundY(x + w / 2, z), groundY(x, z - d / 2), groundY(x, z + d / 2)) - .1; HOUSES.push(Object.assign({y}, o));
  kit.at = mtx(x, y, z, 0, ry, 0); const rad = .165, st = .305, tone = r.pick([0, 1, 2, 3, 4, 5]), lc = () => r() < .6 ? LOGS[tone] : r.pick(LOGS), top = rows * st, rise = d * r.r(.52, .64), hd = d / 2;
  for (let i = 0; i < rows; i++) { const yy = .15 + i * st; for (const s of [-1, 1]) { kit.log(lc(), r.r(-.04, .04), yy, s * (hd - .1), w + .55, rad, 0); kit.log(lc(), s * (w / 2 - .1), yy + st / 2, r.r(-.04, .04), d + .55, rad, PI / 2); } }
  const gr = Math.floor(rise / st); for (let i = 0; i < gr; i++) { const L = d * (1 - (i + .4) / (rise / st)); if (L > .4) for (const s of [-1, 1]) kit.log(lc(), s * (w / 2 - .1), top + .15 + i * st, 0, L, rad, PI / 2); }
  const eave = .55, sl = Math.hypot(hd + eave, rise * (hd + eave) / hd), an = Math.atan2(rise, hd), oh = w + 1.1;
  for (const s of [-1, 1]) { const mz = s * (hd + eave) / 2, my = top + rise - Math.sin(an) * sl / 2 + .22; const n = Math.round(oh / .55);
    for (let b = 0; b < n; b++) kit.put('box', r() < .5 ? 0x6b5a49 : 0x5a4a3c, -oh / 2 + (b + .5) * oh / n, my, mz + s * r.r(0, .12), oh / n - .04, .08, sl, s * an, 0, 0);
    kit.put('snow', 0xffffff, r.r(-.08, .08), my + .3, mz - s * .05, oh * r.r(.95, 1.01), r.r(.42, .62), sl * r.r(.9, .98), s * an, 0, 0); }
  kit.log(0x5a4531, 0, top + rise + .24, 0, oh + .3, .13, 0);
  kit.put('black', 0xffffff, w / 2 + .02, .95, d * .12, .12, 1.7, .95); kit.put('dry', 0x7d6242, w / 2 + .1, .95, d * .12 - .55, .1, 1.8, .12); kit.put('dry', 0x7d6242, w / 2 + .1, .95, d * .12 + .55, .1, 1.8, .12);
  kit.put('black', 0xffffff, w / 2 + .05, top + rise * .55, 0, .1, .32, .5); kit.put('black', 0xffffff, -w / 2 - .05, top + rise * .55, 0, .1, .32, .5);     // smoke leaves here: no chimneys
  for (const s of [-1, 1]) kit.put('black', 0xffffff, w * .18 * s, rows * st * .62, hd + .04, .6, .24, .1), kit.put('black', 0xffffff, w * .18 * s, rows * st * .62, -hd - .04, .6, .24, .1);
  kit.at = null; o.smoke = [x + Math.cos(ry) * (w / 2 + .1), y + top + rise * .6, z - Math.sin(ry) * (w / 2 + .1)];
}
function buildTown(kit){
  const r = rng(6746), smokes = [];
  // the first rows behind the wall, either side of the street that runs in from the gate
  const plots = [[22, -9, .1, 6.5, 5.2, 9], [24, -20, -.12, 7.5, 5.5, 10], [21, -31, .25, 5.6, 4.6, 8], [25, -42, .05, 7, 5.4, 9], [23, -54, -.2, 6.2, 5, 9], [22.5, 10, -.08, 7.2, 5.4, 10], [24, 21.5, .2, 6, 5, 8], [28, 32, -.15, 7.4, 5.6, 10], [26, 43, .1, 6.2, 4.8, 9], [28, 55, .28, 6.6, 5.2, 9],
    [35, -11, 1.65, 7.4, 5.8, 11], [37, -24, 1.45, 6.2, 5, 9], [36, -36, .15, 7, 5.6, 10], [38, -49, 1.7, 6, 5, 8], [36, 12, 1.5, 6.8, 5.4, 10], [39, 24, .1, 7.2, 5.6, 9], [40.5, 38, 1.62, 6, 5, 9], [41, 51, -.1, 7, 5.4, 10],
    [49, -9.5, .1, 6.6, 5.4, 10], [50, -20, -.12, 7.4, 5.4, 9], [49, -32, 1.5, 6.4, 5, 9], [51, -45, .2, 7, 5.6, 10], [50, 11, .06, 7.2, 5.6, 11], [52, 23, 1.6, 6, 5, 8], [53, 35, -.2, 6.4, 5.2, 9], [53, 48, .1, 6.6, 5.2, 9], [50, -57, .3, 6.2, 5, 9]];
  const clash = (x, z) => ['saviour', 'george'].some(k => Math.hypot(SITES[k].x - x, SITES[k].z - z) < SITES[k].clear + 1.5);
  plots.forEach(([x, z, ry, w, d, rows], i) => { if (clash(x, z)) return; const o = {x, z, ry:ry + r.r(-.08, .08), w, d, rows}; house(kit, o, r); if (i % 2 === 0) smokes.push(o.smoke);
    if (r() < .55) { const s = {x:x + r.r(-1, 1), z:z + d / 2 + 2.6, ry:o.ry + r.r(-.2, .2), w:r.r(2.6, 3.4), d:r.r(2.2, 2.7), rows:5}; if (!clash(s.x, s.z) && Math.abs(s.z) > 6 && s.z < 62 && !HOUSES.some(h => Math.hypot(h.x - s.x, h.z - s.z) < (h.w + s.w) / 2 + .8 && h.x !== x)) house(kit, s, r); } });
  // fences, woodpiles, haystacks, a well with its sweep, a sledge
  const fence = (ax, az, bx, bz) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / .34), ry = -Math.atan2(bz - az, bx - ax); for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = lerp(ax, bx, u), z = lerp(az, bz, u); if (r() < .05) continue; kit.put('box', r.pick(LOGS), x, groundY(x, z) + .7, z, .27, 1.55 + r.r(-.14, .14), .08, r.r(-.05, .05), ry, r.r(-.04, .04)); } };
  [[18.5, -14.5, 30, -14.5], [30, -14.5, 30, -26], [18.5, -36, 31, -36.5], [31, -36.5, 31, -48], [18.5, 15.5, 31, 16], [31, 16, 31, 26], [21, 37.5, 35, 38], [43.5, -15, 57, -15], [44, -38.5, 57, -39]].forEach(f => fence(...f));
  const pile = (x, z, ry, n) => { kit.at = mtx(x, groundY(x, z), z, 0, ry, 0); for (let j = 0; j < 4; j++) for (let i = 0; i < n - j; i++) kit.log(r.pick(LOGS), r.r(-.08, .08), .15 + j * .25, (i - (n - j) / 2) * .3, 1.5, .145, 0); kit.put('snow', 0xffffff, 0, 1.22, -.1, 1.5, .22, (n - 3) * .3); kit.at = null; };
  pile(18.8, -25.5, .1, 9); pile(29.5, 7, 1.5, 8); pile(20.5, 27, .2, 9); pile(44, -27, 1.4, 8); 
  const hay = (x, z, s) => { kit.put('cone', 0xa98f55, x, groundY(x, z) + s * .9, z, s, s * 1.9, s, 0, r() * 6, 0); };
  hay(30.8, -30.5, 1.5); hay(19.3, 49.5, 1.4); hay(43.5, -52.5, 1.5);
  { const x = 30, z = -4.6; kit.at = mtx(x, groundY(x, z), z); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { kit.log(LOGS[i], 0, .14 + i * .24, s * .62, 1.6, .13, 0); kit.log(LOGS[i + 1], s * .62, .26 + i * .24, 0, 1.6, .13, PI / 2); }
    kit.put('black', 0xffffff, 0, .95, 0, 1, .05, 1); kit.post(0x5e4733, 2.6, 0, 0, 3.1, .12); kit.beam(0x6d5138, [5.2, 1.7, 0], [-.1, 4.5, 0], .08); kit.beam(0x3a3128, [0, 4.4, 0], [0, 1.4, 0], .025); kit.at = null; }
  { const x = 17.6, z = 7.8; kit.at = mtx(x, groundY(x, z) + .1, z, 0, .35, 0); for (const s of [-1, 1]) { kit.beam(0x6d5138, [-1.4, .1, s * .45], [1.2, .1, s * .45], .06); kit.beam(0x6d5138, [1.2, .1, s * .45], [1.8, .6, s * .4], .06); } for (let i = 0; i < 6; i++) kit.put('box', LOGS[i], -1.1 + i * .4, .3, 0, .34, .06, 1.1); for (let i = 0; i < 5; i++) kit.log(LOGS[i], -.1, .45 + (i > 2 ? .24 : 0), -.3 + (i % 3) * .3, 2, .13, 0); kit.at = null; }
  return smokes;
}
function buildTrees(front, scene){
  const r = rng(99), spots = [];
  const none = new Kit(), fir = (x, z, h) => { const kit = x > -105 && x < -92 && z < 0 ? none : front;   // nothing grows on the road north, where the riders go
     const y = groundY(x, z) - .1; kit.post(0x4c3a2b, x, y, z, h * .3, h * .025); for (let i = 0; i < 4; i++) { const u = i / 4, s = h * .2 * (1 - u * .72); kit.put('cone', [0x2f4436, 0x35503d, 0x2b3f35][i % 3], x, y + h * (.26 + u * .56), z, s, h * .36, s, r.r(-.03, .03), r() * 6, r.r(-.03, .03)); } };
  for (let i = 0; i < 400 && spots.length < 34; i++) { const x = r.r(-102, -44), z = (r() < .72 ? -1 : 1) * r.r(47, 64); if (z > 0 && (x > -84 || x < -97) || x > ditchX(z) - 17 || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 3)) continue; spots.push([x, z]); if (!(x > -105 && x < -92 && z < 0)) FIRS.push([x, z]); fir(x, z, r.r(5.5, 10.5)); }
  staging(scene, 'stumps', t => t < S2 + 12 ? 0 : 1, kit => { for (let i = 0; i < 24; i++) { const x = r.r(-98, -52), z = (r() < .5 ? -1 : 1) * r.r(36, 48); if (x > ditchX(z) - 14 || z > 0 && x > -80) continue; kit.post(0x84684a, x, groundY(x, z) - .2, z, .7, r.r(.16, .3)); } });   // felled for the siege works
}
