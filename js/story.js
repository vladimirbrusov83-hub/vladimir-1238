// The story clock: 0 to END seconds, six scenes. Who is on stage when, what has been built by then, and what light it stands in.
// Nothing here remembers anything: ask for any second and you get the same picture, forwards or backwards.
'use strict';
const S1 = 0, S2 = 46, S3 = 88, S4 = 122, S5 = 154, S6 = 240, END = 376;
const CHURCH = {go:S6 + 25.5, leave:S6 + 32, fire:S6 + 108};   // the attackers set out for the cathedral, the last defenders give up the street, the timber is lit
const SCENES = [
  {t:S1, name:'The army arrives', date:'Tuesday 2 February', view:'arrival'},
  {t:S2, name:'Camp, and the ride to Suzdal', date:'3 to 5 February', view:'ride'},
  {t:S3, name:'Stone throwers go up', date:'Saturday 6 February', view:'works'},
  {t:S4, name:'A fence around the city', date:'Saturday 6 February, night', view:'night'},
  {t:S5, name:'The assault', date:'Sunday 7 February, dawn', view:'breach'},
  {t:S6, name:'The New Town falls', date:'Sunday 7 February, before midday', view:'end'},
];
// what is happening, and why: [second, what, why]
const BEATS = [
  [0, 'The Mongol army comes up to the Golden Gate', 'The city of the grand prince shuts itself in.'],
  [10, 'They ask: is Grand Prince Yuri in the city?', 'He is away, gathering an army. His sons Vsevolod and Mstislav hold Vladimir.'],
  [15.5, 'Both sides loose arrows', 'The people of the city refuse to open, and shoot first.'],
  [20.5, '“Do not shoot”, the Mongols call', 'They have someone to show at the gate.'],
  [33, 'Their captive is Prince Vladimir, Yuri’s son', 'His brothers know him from the gate, and cannot help him.'],
  [S2, 'The army camps in sight of the Golden Gate', 'Its leaders have ridden all round the city first.'],
  [S2 + 7, 'Part of the army rides north to Suzdal', 'The rest stay to keep Vladimir shut in.'],
  [S2 + 16.5, 'The camp settles in for the siege', 'Night falls over the tents and fires.'],
  [S2 + 23, 'The riders come back', 'Suzdal has been taken and burned.'],
  [S3, 'Saturday: the siege works begin', 'From morning to evening they build shelters and stone throwers.'],
  [S3 + 13, 'The stone throwers are pulled by teams on ropes', 'The chronicle calls them “poroki”. They are set up to break the log wall.'],
  [S3 + 23, 'Shields and ladders stand ready at the ditch', 'They will cover the people who attack in the morning.'],
  [S4, 'In the night a fence goes up round the whole city', 'Now nobody can leave, and no help can come in.'],
  [S4 + 16, 'Torches burn along the fence until morning', 'The attack will come after the morning service.'],
  [S5, 'Sunday: after the morning service the attack begins', 'The stone throwers aim at the timber, beside the stone gate.'],
  [S5 + 11.5, 'The log wall gives way', 'Arrows fly at the walkway to keep the defenders down.'],
  [S5 + 21.5, 'Brushwood and timber fill the ditch', 'The chronicle calls it “primet”. It becomes the way across.'],
  [S5 + 30, 'They cross beside the gate, by the Church of the Saviour', 'The Golden Gate itself is not broken open.'],
  [S5 + 41, 'The defenders step into the gap', 'On top of the wall they fight hand to hand.'],
  [S5 + 53, 'Others attack from the Lybed and the Klyazma', 'At the Orinin Gate and the Volga Gate the defenders stand their ground.'],
  [S5 + 64, 'The fight comes down into the city', 'Townsmen and the princes’ men meet the attackers at the foot of the bank.'],
  [S5 + 71.5, '“They fought fiercely”', 'Rashid al-Din, historian of the Mongol khans, on “the city of Yuri the Great”, probably Vladimir.'],
  [S5 + 79, 'A wall of shields closes the way to the street', 'The same history says Möngke, grandson of Genghis Khan, fought in person.'],
  [S6 + 2, 'The princes fall back to the middle town', 'Their men hold the street so that others can get away.'],
  [S6 + 9.5, 'The people run to the Dormition Cathedral', 'It is the largest stone church in the city, behind two more walls.'],
  [S6 + 20.5, 'The bishop, the princess and many others shut themselves in', 'They pray inside. Here the north wall is cut away so you can see them.'],
  [S6 + 33.5, 'Before midday the New Town is taken', 'It is set on fire. The dead and wounded of both sides lie where they fell.'],
  [S6 + 42, 'The Mongols break into the middle town', 'They follow the princes’ men through the Trade Gate.'],
  [S6 + 67, 'They surround the Dormition Cathedral', 'Its doors are shut, with the bishop, the princess and many others inside.'],
  [S6 + 79, 'They drag timber to the church', 'The chronicle says it was piled around the walls and inside.'],
  [CHURCH.fire - .5, 'The Dormition Cathedral is set on fire', 'Timber is piled against its walls. Many who sheltered inside die.'],
  [S6 + 127, 'The Golden Gate still stands today', 'Its white stone walls were finished in 1164.'],
];
const beatAt = t => { let b = BEATS[0]; for (const q of BEATS) if (t >= q[0]) b = q; return b; };
const sceneAt = t => { let k = 0; SCENES.forEach((s, i) => { if (t >= s.t) k = i; }); return k; };

// ---------- who is on stage. A figure has a list of acts: from a to b it does fn(t, o). It fades in and out at the ends, or drops like a toy soldier ----------
const offStage = o => { o.vis = 0; o.tip = 0; o.x = 0; o.y = -60; o.z = 0; o.yaw = 0; o.clip = 'stand'; o.ph = 0; o.clip2 = null; o.basket = o.full = false; o.toss = -1; o.pull = 0; };
const FALL = 1.7;
const turnBy = (a, b, u) => a + (((b - a + PI * 3) % TAU + TAU) % TAU - PI) * u;
function staged(f, list, late){   // late: seconds this one lags behind the others, so a group never blinks as one
  const j = late || 0; f.acts = list; f.at = (t, o) => { for (const a of list) { const p = a.a > 0 && a.in !== 0 ? a.a + j : a.a, q = a.b >= END ? 1e9 : a.out !== 0 ? a.b + j : a.b; if (t < p || t >= q) continue;
      o.clip2 = null; o.tip = 0; o.basket = o.full = false; o.toss = -1; let v = 1; if (a.in !== 0 && a.a > 0) v = (t - p) / (a.in || .8);
      if (a.fall && t > q - FALL) { const u = (t - q + FALL) / FALL; a.fn(q - FALL, o); o.tip = -1.5 * Math.pow(Math.min(1, u / .4), 2); o.y += .12 * Math.min(1, u / .4); v = 1 - sstep(.62, 1, u); }
      else { a.fn(t, o); if (a.in === 0 && a.a > 0 && t - p < .55) { if (a.from === undefined) { const b = list[list.indexOf(a) - 1], q = {}; if (b && b.b === a.a) b.fn(b.b, q); a.from = b && b.b === a.a ? q.yaw : null; } if (a.from !== null) o.yaw = turnBy(a.from, o.yaw, sstep(0, .55, t - p)); }   // nobody snaps round when one act follows another
        if (a.out !== 0) v = Math.min(v, (q - t) / (a.out || .8)); }
      o.vis = clamp(v, 0, 1); return; } offStage(o); }; return f; }
const act = (a, b, fn, x) => Object.assign({a, b, fn}, x);

// ---------- what has been built. Pieces carry an order between 0 and 1; showing a stage at u draws the pieces that come before u ----------
let ORD = 0; const STAGES = [];
function staging(scene, name, prog, fill, byHeight, lo){ const g = new THREE.Group(), kit = new Kit(lo); g.name = name; ORD = 0; fill(kit, g); ORD = 0;
  if (byHeight) for (const k in kit.b) kit.b[k].m.forEach((m, i) => { const e = m.elements; kit.b[k].ord[i] = byHeight(e[12], e[13], e[14]); });
  kit.build(g, name + '-'); scene.add(g); const s = {name, g, prog, u:-1, set(t){ const u = clamp(prog(t), 0, 1); if (u === s.u) return; s.u = u; g.visible = u > 0; g.children.forEach(im => { const o = im.userData.ord; if (!o) return; let lo = 0, hi = o.length; while (lo < hi) { const m = (lo + hi) >> 1; if (o[m] <= u) lo = m + 1; else hi = m; } im.count = lo; im.visible = lo > 0; }); }};
  STAGES.push(s); return s; }
const ramp = (a, b) => t => (t - a) / (b - a);

// ---------- the light ----------
const az = (a, e) => { a *= PI / 180; e *= PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
const DAWN_SUN = az(141, 17), flat = a => { const v = az(a, 0); v[1] = 0; return v; };
const LIGHTS = {   // dir: the way to the sun or moon; zen/mid/low: sky overhead, half way and at the horizon, [away from the glow, toward it]
  dawn:  {dir:DAWN_SUN, glow:flat(100), sun:2.1, sunC:0xffbe8a, hemi:.27, sky:0x8fb4ec, gnd:0x8a94a8, fill:.34, fog:0x5d6480, zen:[.018, .040, .095], mid:[[.050, .085, .17], [.40, .235, .215]], low:[[.085, .115, .19], [1.25, .56, .22]], env:1, stars:0},
  day:   {dir:az(222, 21), glow:flat(222), sun:1.3, sunC:0xffdcb4, hemi:.24, sky:0xa9c4ea, gnd:0x9aa2b0, fill:.2, fog:0x8d9cb2, zen:[.045, .10, .21], mid:[[.13, .20, .31], [.24, .29, .35]], low:[[.30, .36, .44], [.55, .52, .47]], env:.7, stars:0},
  cloud: {dir:az(196, 20), glow:flat(196), sun:1.05, sunC:0xfff0dc, hemi:.3, sky:0xb4c8e4, gnd:0x9ca4b2, fill:.24, fog:0x8f9bad, zen:[.075, .12, .20], mid:[[.17, .22, .30], [.26, .29, .33]], low:[[.32, .36, .42], [.48, .47, .45]], env:.72, stars:0},
  morn:  {dir:az(150, 16), glow:flat(140), sun:1.6, sunC:0xffd9ae, hemi:.27, sky:0xa0bfea, gnd:0x959fb0, fill:.3, fog:0x8290a8, zen:[.035, .075, .165], mid:[[.10, .16, .27], [.30, .28, .29]], low:[[.22, .28, .37], [.80, .58, .40]], env:.8, stars:0},
  dusk:  {dir:az(236, 8), glow:flat(240), sun:1.25, sunC:0xff9a5c, hemi:.24, sky:0x7c96cc, gnd:0x7a7f98, fill:.16, fog:0x565a78, zen:[.016, .030, .075], mid:[[.045, .07, .14], [.34, .19, .18]], low:[[.075, .095, .16], [.95, .40, .17]], env:.55, stars:.15},
  dark:  {dir:az(118, 24), glow:flat(118), sun:0, sunC:0xa9c4ff, hemi:.15, sky:0x5f7cc0, gnd:0x3c4868, fill:.05, fog:0x10172a, zen:[.0022, .0045, .013], mid:[[.005, .010, .025], [.008, .014, .032]], low:[[.010, .017, .036], [.017, .025, .046]], env:.10, stars:1},
  moon:  {dir:az(118, 24), glow:flat(118), sun:.62, sunC:0xa9c4ff, hemi:.18, sky:0x6684c8, gnd:0x3c4868, fill:.06, fog:0x141d34, zen:[.003, .006, .017], mid:[[.007, .013, .031], [.016, .025, .050]], low:[[.013, .021, .044], [.036, .048, .078]], env:.13, stars:.8},
  late:  {dir:DAWN_SUN, glow:flat(120), sun:1.75, sunC:0xffd2a4, hemi:.3, sky:0x9ab6e2, gnd:0x8f98a8, fill:.32, fog:0x7a8093, zen:[.030, .058, .120], mid:[[.09, .125, .20], [.34, .27, .255]], low:[[.17, .195, .25], [.86, .56, .36]], env:.95, stars:0},
};
const LIGHT_KEYS = [[0, 'day'], [43.5, 'day'], [45.4, 'dark'], [46.4, 'dark'], [48.4, 'cloud'], [S2 + 17.5, 'cloud'], [S2 + 19.3, 'dark'], [S2 + 20.5, 'dark'], [S2 + 22.3, 'cloud'], [S3 - 2, 'cloud'], [S3 - .4, 'dark'], [S3 + .4, 'dark'], [S3 + 2.4, 'morn'], [S3 + 19, 'morn'], [S3 + 27, 'dusk'], [S4 - 3, 'dusk'], [S4 + 2, 'dark'], [S4 + 10, 'dark'], [S4 + 17, 'moon'], [S5 - 3, 'moon'], [S5 + 2.5, 'dawn'], [S6 - 4, 'dawn'], [S6 + 10, 'late'], [END, 'late']];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function lightAt(t){ let i = 0; while (i < LIGHT_KEYS.length - 2 && t >= LIGHT_KEYS[i + 1][0]) i++; const [ta, ka] = LIGHT_KEYS[i], [tb, kb] = LIGHT_KEYS[i + 1], A = LIGHTS[ka], B = LIGHTS[kb], w = ka === kb ? 0 : smooth(clamp((t - ta) / (tb - ta), 0, 1)), near = w < .5 ? A : B, turn = A.dir.join() !== B.dir.join();
  const v = (a, b) => a.map((q, k) => lerp(q, b[k], w)), col = k => _c1.setHex(A[k]).lerp(_c2.setHex(B[k]), w).clone();
  return {key:near.dir.join(), dir:near.dir, glow:near.glow, sun:lerp(A.sun, B.sun, w) * (turn ? Math.abs(2 * w - 1) : 1), sunC:col('sunC'), hemi:lerp(A.hemi, B.hemi, w), sky:col('sky'), gnd:col('gnd'), fill:lerp(A.fill, B.fill, w), fog:col('fog'), zen:v(A.zen, B.zen), mid:[v(A.mid[0], B.mid[0]), v(A.mid[1], B.mid[1])], low:[v(A.low[0], B.low[0]), v(A.low[1], B.low[1])], env:lerp(A.env, B.env, w), stars:lerp(A.stars, B.stars, w), envKind:near === LIGHTS.day || near === LIGHTS.cloud || near === LIGHTS.morn ? 'day' : near === LIGHTS.dark || near === LIGHTS.moon ? 'night' : 'dawn'}; }
const TROD = {value:1};   // how far the besiegers have worn the snow
const trodAt = t => sstep(S2 + 8, S3 + 16, t);
