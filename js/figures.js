// People: the gym's blocky square-headed build and joint poses, but drawn as instances. Each kind of person is ONE mesh; the joint
// poses are baked once into a small texture and the graphics card bends every copy from it, so hundreds cost a handful of draw calls.
'use strict';
const FS = .37;   // gym units are about a foot; this makes people 2.1 m tall, a little over life size so they read at tabletop scale
const KEYS = ['hy','zo','pitch','tor','twist','head','hdy','lsx','lsz','rsx','rsz','le','re','lhx','lhz','rhx','rhz','lk','rk','wx','wy','wz','vx','vy','vz'];   // w = right-hand item, v = left-hand item (angles relative to the figure)
const STAND = {hy:null, zo:0, pitch:0, tor:0, twist:0, head:0, hdy:0, lsx:0, lsz:.1, rsx:0, rsz:-.1, le:-.12, re:-.12, lhx:0, lhz:.05, rhx:0, rhz:-.05, lk:0, rk:0, wx:0, wy:0, wz:0, vx:0, vy:0, vz:0};
const arms = (sx, sz, e) => ({lsx:sx, rsx:sx, lsz:sz, rsz:-sz, le:e, re:e});
const mix = (a, b, u) => { const o = {}; for (const k of KEYS) { const p = a[k] === undefined ? STAND[k] : a[k], q = b[k] === undefined ? STAND[k] : b[k]; o[k] = p === null || q === null ? null : lerp(p, q, u); } return o; };
const keyed = fr => t => { let i = 0; while (i < fr.length - 2 && t > fr[i + 1][0]) i++; const [ta, a] = fr[i], [tb, b] = fr[i + 1]; return mix(a, b, smooth(clamp((t - ta) / (tb - ta || 1), 0, 1))); };
// legs decide the hip height, so the lower foot is always exactly on the ground
const HIP = 1.45, SHIN = 1.44;
const legDrop = (h, k) => { const a = HIP * Math.cos(h) + SHIN * Math.cos(h + k), foot = h + k; return a + Math.max(0, Math.sin(-foot) * .29, Math.sin(foot) * .49); };
const hipY = p => Math.max(legDrop(p.lhx, p.lk), legDrop(p.rhx, p.rk));
const gait = (A, K, lean, up) => t => { const a = TAU * t, leg = ph => ({h:-A * Math.sin(ph) - A * .12, k:K * Math.pow(Math.max(0, Math.cos(ph - .25)), 1.4) + .06}); const l = leg(a), q = leg(a + PI);
  return Object.assign({lhx:l.h, lk:l.k, rhx:q.h, rk:q.k, tor:lean, lsx:A * .8 * Math.sin(a), rsx:-A * .8 * Math.sin(a), le:-.35, re:-.35, twist:.08 * Math.sin(a)}, up ? up(a) : {}); };
const WALK_LEN = 4 * (HIP + SHIN) * Math.sin(.42) * FS, RUN_LEN = 4 * (HIP + SHIN) * Math.sin(.62) * FS;   // metres covered per cycle: feet do not slide
const SPEAR = {rsx:-.35, rsz:-.22, re:-1.25}, SHIELD = {lsx:-.35, lsz:.2, le:-1.2};
const br = (t, k) => k * Math.sin(TAU * t);
const DRAW = {lsx:-1.55, lsz:.12, le:-.05, rsx:-1.35, rsz:-.95, re:-2.35, twist:-.5, hdy:.45, lhx:-.22, lk:.08, rhx:.2, rk:.06};
const up = (p, a) => Object.assign({}, p, {lsx:p.lsx - a, rsx:p.rsx - a * .8, head:-a * .5, vx:-a});
const NOCK = {lsx:-.95, lsz:.1, le:-.5, rsx:-.85, rsz:.25, re:-1.35, twist:-.2, head:.2, lhx:-.12, rhx:.12, vx:.5};
const QUIV = {lsx:-.7, lsz:.12, le:-.5, rsx:.35, rsz:-.35, re:-1.2, twist:-.25, vx:.6};
const shoot = a => { const D = up(DRAW, a), rel = Object.assign({}, D, {re:-1.7, rsz:-1.25}); return keyed([[0, D], [.05, rel], [.16, Object.assign({}, D, {rsx:-.9, re:-1.2})], [.3, QUIV], [.42, QUIV], [.56, NOCK], [.68, NOCK], [.84, D], [1, D]]); };   // t = 0 is the moment of release
const CLIP = {
  stand:   t => Object.assign({tor:.02 + br(t, .015), head:br(t, .05), hdy:br(t, .3)}, arms(.05 + br(t, .02), .12, -.25)),
  spear:   t => Object.assign({tor:br(t, .02), hdy:br(t, .35), rhx:.06, lhx:-.1, lk:.06}, SPEAR, SHIELD, {lsx:-.35 + br(t, .03)}),
  sword:   t => Object.assign({tor:.06 + br(t, .02), hdy:br(t, .25), rsx:-.5, rsz:-.35, re:-1.3 + br(t, .06), wx:.25, lhx:-.25, lk:.2, rhx:.15, rk:.1}, SHIELD, {lsx:-.6}),
  guard:   t => Object.assign({tor:.12, lhx:-.6, lk:.75, rhx:.05, rk:.65, hdy:br(t, .3), head:-.1}, SPEAR, {lsx:-.9, lsz:.1, le:-1 + br(t, .04)}),
  walk:    gait(.42, .75, .05),
  run:     gait(.62, 1.3, .2, a => ({le:-1.3, re:-1.3})),
  haul:    gait(.42, .8, .34, () => ({rsx:-2.45, rsz:-.32, re:-1.1, lsx:-2.45, lsz:.32, le:-1.1, head:-.2})),                 // bundle across the shoulders
  basket:  gait(.62, 1.2, .1, () => ({lsx:-.75, rsx:-.75, lsz:.05, rsz:-.05, le:-1.05, re:-1.05})),
  toss:    keyed([[0, Object.assign({tor:.3}, arms(-2.45, .32, -1.1))], [.4, Object.assign({tor:.65}, arms(-1.4, .2, -.3))], [1, Object.assign({tor:.05}, arms(-.3, .15, -.3))]]),
  shootUp: shoot(.42), shootLow: shoot(.16), shootDown: shoot(-.3),
  drop:    keyed([[0, Object.assign({tor:.7, lhx:-.7, rhx:-.7, lk:.9, rk:.9}, arms(-.9, .12, -.3))], [.35, Object.assign({tor:-.12}, arms(-2.75, .2, -.5))], [.5, Object.assign({tor:-.15}, arms(-2.8, .2, -.6))], [.6, Object.assign({tor:.4}, arms(-1.2, .15, -.1))], [.8, Object.assign({tor:.3}, arms(-.6, .15, -.2))], [1, Object.assign({tor:.7, lhx:-.7, rhx:-.7, lk:.9, rk:.9}, arms(-.9, .12, -.3))]]),
  point:   t => Object.assign({rsx:-1.5 + br(t, .08), rsz:-.15, re:-.08, lsx:.15, lsz:.45, le:-1.5, hdy:br(t, .2), wx:1.45}, {lhx:-.1, rhx:.1}),
  carryBeam: t => Object.assign({tor:.06, hdy:br(t, .4)}, {rsx:-.15, rsz:-.18, re:-1.1, lsx:.05, lsz:.12, le:-.3}),
  // rope crew: 0 = reaching high, waiting; 1 = hauled down with the whole body
  pull:    keyed([[0, Object.assign({tor:-.14, head:-.45, lhx:-.1, rhx:.12}, arms(-2.75, .06, -.12))], [1, Object.assign({tor:.42, head:-.1, lhx:-1.05, rhx:-.75, lk:1.35, rk:1.25}, arms(-1.05, .06, -.55))]]),
  load:    keyed([[0, Object.assign({}, arms(-.3, .15, -.5))], [.35, Object.assign({tor:1.0, lhx:-.9, rhx:-.9, lk:1.2, rk:1.2}, arms(-1.1, .1, -.1))], [.65, Object.assign({tor:1.0, lhx:-.9, rhx:-.9, lk:1.2, rk:1.2}, arms(-1.2, .1, -.1))], [1, Object.assign({}, arms(-.1, .15, -.3))]]),
  signal:  keyed([[0, {rsx:-.3, re:-1.2, rsz:-.2}], [.4, {rsx:-2.9, re:-.1, rsz:-.2, head:-.2}], [.8, {rsx:-2.9, re:-.1, rsz:-.2, head:-.2}], [.9, {rsx:-1.1, re:-.1, rsz:-.1, tor:.15}], [1, {rsx:-.3, re:-1.2, rsz:-.2}]]),
};
// extra poses for the camp and the city
const SITTING = {hy:.42, lhx:-1.5, rhx:-1.5, lhz:.55, rhz:-.55, lk:1.35, rk:1.35, tor:.2};
Object.assign(CLIP, {
  warm: t => Object.assign({tor:.22, hdy:br(t, .3), head:.12, lhx:-.1, rhx:.08}, arms(-1.0 + br(t, .05), .1, -.55 + br(t, .06))),       // hands held out to the fire
  sit:  t => Object.assign({}, SITTING, {hdy:br(t, .4), head:.1}, arms(-.55, .1, -.95 + br(t, .06))),
  pray: t => Object.assign({tor:.1, head:.22 + br(t, .04), rsx:-.55, rsz:.28, re:-1.75, lsx:-.45, lsz:-.2, le:-1.6}),
  groom:t => Object.assign({tor:.12, rsx:-1.35 + .3 * Math.sin(TAU * t), rsz:-.1, re:-.5 - .3 * Math.sin(TAU * t), lsx:-.9, lsz:.1, le:-.5, lhx:-.12, rhx:.12}),
  lead: gait(.42, .75, .05, a => ({rsx:.3, rsz:-.3, re:-.4})),
  hammer: keyed([[0, {rsx:-2.5, re:-.7, rsz:-.1, tor:-.08, lsx:-.7, le:-.6, lhx:-.15, rhx:.12, wx:-.4}], [.35, {rsx:-1.0, re:-.15, rsz:-.05, tor:.28, lsx:-.75, le:-.6, lhx:-.3, lk:.25, rhx:.12, wx:1.2}], [.5, {rsx:-1.0, re:-.15, rsz:-.05, tor:.28, lsx:-.75, le:-.6, lhx:-.3, lk:.25, rhx:.12, wx:1.2}], [1, {rsx:-2.5, re:-.7, rsz:-.1, tor:-.08, lsx:-.7, le:-.6, lhx:-.15, rhx:.12, wx:-.4}]]),
  charge: gait(.62, 1.3, .24, a => Object.assign({}, SPEAR, SHIELD, {lsx:-.8, lsz:.12, le:-1.2, rsx:-.5, wx:.5})),
  climb: t => { const s = Math.sin(TAU * t), a = Math.max(0, s), b = Math.max(0, -s); return {tor:.36, head:-.45, lhx:-.35 - a * .95, lk:.45 + a * 1.1, rhx:-.35 - b * .95, rk:.45 + b * 1.1, lsx:-2.0 - b * .5, le:-.5, lsz:.15, rsx:-2.0 - a * .5, re:-.5, rsz:-.15, wx:.3}; },
});
// carrying timber and torches
const TORCH_ARM = {rsx:-1.25, rsz:-.25, re:-.75, wx:.25, lsx:-.4, lsz:.12, le:-.9};
Object.assign(CLIP, {
  lift: keyed([[0, Object.assign({}, arms(-.3, .15, -.5))], [.4, Object.assign({tor:1.0, lhx:-.9, rhx:-.9, lk:1.2, rk:1.2}, arms(-1.1, .1, -.1))], [.55, Object.assign({tor:1.0, lhx:-.9, rhx:-.9, lk:1.2, rk:1.2}, arms(-1.2, .1, -.1))], [1, Object.assign({tor:.34, head:-.2}, arms(-2.45, .32, -1.1))]]),
  shoulder: gait(.42, .8, .07, a => ({rsx:-2.5, rsz:-.42, re:-.75, lsx:.35 * Math.sin(a), lsz:.12, le:-.45, head:0})),   // one side of a long log
  liftone: keyed([[0, Object.assign({}, arms(-.3, .15, -.5))], [.4, Object.assign({tor:1.0, lhx:-.9, rhx:-.9, lk:1.2, rk:1.2}, arms(-1.1, .1, -.1))], [.55, Object.assign({tor:1.0, lhx:-.9, rhx:-.9, lk:1.2, rk:1.2}, arms(-1.2, .1, -.1))], [1, {tor:.07, rsx:-2.5, rsz:-.42, re:-.75, lsz:.12, le:-.45}]]),
  walkfast: gait(.46, .85, .08), torch: t => Object.assign({tor:.03, hdy:br(t, .3), lhx:-.08, rhx:.08}, TORCH_ARM), torchrun: gait(.6, 1.2, .16, () => TORCH_ARM),
  ignite: t => Object.assign({tor:.5 + br(t, .03), head:-.1, lhx:-.85, lk:.95, rhx:.35, rk:.25}, TORCH_ARM, {rsx:-1.15, re:-.15, wx:1.75}),
});
// fighting, falling, wounded
const READY = {tor:.16, lhx:-.6, lk:.75, rhx:.05, rk:.65, rsx:-.3, rsz:-.25, re:-1.3, wx:1.35, lsx:-.95, lsz:.1, le:-1.0}, READY_S = {tor:.12, lhx:-.5, lk:.6, rhx:.1, rk:.5, rsx:-1.0, rsz:-.3, re:-1.5, wx:-.1, lsx:-.9, lsz:.1, le:-1.0};
const DOWN_B = {hy:.4, pitch:-1.52, lsx:-.2, lsz:1.0, le:-.3, rsx:.1, rsz:-1.15, re:-.35, lhx:-.12, lhz:.2, lk:.25, rhx:.05, rhz:-.22, rk:.05, head:.1, hdy:.5, wx:1.57, wy:.5, vx:-1.5};
const DOWN_F = {hy:.42, pitch:1.5, lsx:-2.2, lsz:.5, le:-.5, rsx:-.5, rsz:-.8, re:-.6, lhx:.05, lhz:.22, lk:.1, rhx:-.15, rhz:-.15, rk:.4, head:-.1, hdy:.8, wx:1.57, wy:-.4, vx:1.5};
const HURT = {hy:.44, lhx:-1.5, lhz:.3, lk:.35, rhx:-1.55, rhz:-.25, rk:1.1, tor:-.1, head:.45, rsx:-.35, rsz:.3, re:-1.5, lsx:.5, lsz:.35, le:-.1, wx:1.57, wy:.7, vx:-1.4}, KNEEL = {hy:1.5, lhx:-1.45, lk:1.45, rhx:.02, rk:1.5, tor:.42, head:.4, rsx:-.7, rsz:-.1, re:-1.1, wx:-.1, lsx:-.35, lsz:-.25, le:-1.4, vx:.3};
Object.assign(CLIP, {
  ready:  t => Object.assign({}, READY, {hdy:br(t, .15), lk:.75 + br(t, .06), tor:.16 + br(t, .03)}), readyS: t => Object.assign({}, READY_S, {hdy:br(t, .15), lk:.6 + br(t, .06), wx:-.1 + br(t, .12)}),
  stab:   keyed([[0, READY], [.28, Object.assign({}, READY, {rsx:.35, re:-1.5, twist:-.3, tor:.05})], [.44, Object.assign({}, READY, {rsx:-1.3, re:-.12, wx:1.45, twist:.25, tor:.42, lhx:-.95, lk:.85, rhx:.5, rk:.12})], [.6, Object.assign({}, READY, {rsx:-1.25, re:-.15, wx:1.45, twist:.2, tor:.4, lhx:-.95, lk:.85, rhx:.5, rk:.12})], [1, READY]]),
  slash:  keyed([[0, READY_S], [.28, Object.assign({}, READY_S, {rsx:-2.75, re:-.9, wx:-.8, tor:-.12, twist:-.25})], [.44, Object.assign({}, READY_S, {rsx:-1.0, re:-.12, wx:1.75, tor:.46, twist:.25, lhx:-.9, lk:.85, rhx:.45, rk:.12})], [.6, Object.assign({}, READY_S, {rsx:-.8, re:-.12, wx:1.9, tor:.46, twist:.25, lhx:-.9, lk:.85, rhx:.45, rk:.12})], [1, READY_S]]),
  parry:  keyed([[0, READY], [.2, Object.assign({}, READY, {lsx:-1.6, le:-.75, lsz:.0, tor:-.05, wx:.7, rhx:.35, rk:.3})], [.6, Object.assign({}, READY, {lsx:-1.55, le:-.8, lsz:.0, tor:-.02, wx:.7, rhx:.35, rk:.3})], [1, READY]]),
  reel:   keyed([[0, READY], [.25, Object.assign({}, READY, {tor:-.35, head:-.3, twist:.4, lsx:-.2, lsz:.7, rsx:.2, rsz:-.7, wx:.5, rhx:.5, rk:.3})], [1, READY]]),
  dieB:   keyed([[0, READY], [.3, Object.assign({}, READY, {tor:-.4, head:-.3, lsx:-.6, lsz:.8, rsx:-.3, rsz:-.8, wx:.9, lhx:-.9, lk:1.4, rhx:-.4, rk:1.3})], [.72, DOWN_B], [1, DOWN_B]]),
  dieF:   keyed([[0, READY], [.35, Object.assign({}, KNEEL, {lhx:-.5, lk:1.9, rhx:-.2, rk:1.75, hy:1.4, tor:.7})], [.78, DOWN_F], [1, DOWN_F]]),
  sink:   keyed([[0, READY], [.45, KNEEL], [1, HURT]]), hurt: t => Object.assign({}, HURT, {head:.45 + br(t, .12), tor:-.1 + br(t, .05), hdy:br(t * 2, .12)}),
  toKnee: keyed([[0, READY], [1, KNEEL]]), kneel: t => Object.assign({}, KNEEL, {head:.4 + br(t, .1), tor:.42 + br(t, .06)}),
});
// ---------- horses ----------
// Same trick, other joints. Heights in the same units as people: withers about 1.33 m in life, drawn at the people's scale.
const HL = {hip:2.75, up:1.35, low:1.4, fz:1.38, bz:-1.42, sx:.42};
const horseLeg = (h, k) => HL.up * Math.cos(h) + HL.low * Math.cos(h + k) + .24 * Math.abs(Math.sin(h + k));
const HWALK_LEN = 4 * (HL.up + HL.low) * Math.sin(.36) * FS, HTROT_LEN = 4 * (HL.up + HL.low) * Math.sin(.5) * FS, HCANTER_LEN = 5 * (HL.up + HL.low) * Math.sin(.6) * FS;   // metres per cycle, so hooves do not slide
function horsePose(g, t){   // legs in the order front left, front right, hind left, hind right
  const still = [[0, 0], [0, 0], [.2, -.2], [.2, -.2]], legs = (A, K, ph) => ph.map((q, i) => { const a = TAU * (t + q), b = i > 1 ? .12 : 0; return [-A * Math.sin(a) + b, K * Math.pow(Math.max(0, Math.cos(a - .25)), 1.4) - b]; });
  let p; if (g === 'graze') p = {legs:[[-.24, 0], [.12, 0], [.2, -.2], [.05, -.1]], n:2.62 + br(t, .05), hd:-1.3 + br(t * 2, .06), tail:br(t, .1)};
  else if (g === 'walk') p = {legs:legs(.36, .75, [.25, .75, 0, .5]), n:.92 + .05 * Math.sin(TAU * 2 * t), hd:-.12, tail:.1 + br(t, .1)};
  else if (g === 'canter') { p = {legs:legs(.6, 1.2, [.62, .3, .3, 0]), n:.62 + .16 * Math.sin(TAU * t + 1), hd:.05, tail:.6}; p.air = .3 * Math.max(0, Math.sin(TAU * (t + .1))); }
  else if (g === 'trot') p = {legs:legs(.5, 1.15, [0, .5, .5, 0]), n:.72 + .03 * Math.sin(TAU * 2 * t), hd:.02, tail:.35};
  else p = {legs:still, n:.78 + br(t, .06), hd:.02 + br(t, .05), nod:br(t, .1), tail:br(t, .14)};
  p.dy = Math.max(...p.legs.map(q => horseLeg(...q))) - HL.hip + (p.air || 0); return p; }
function horseMatrices(g, t){
  const p = horsePose(g, t), M = (x, y, z, rx, ry, rz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1)), T = (a, ...b) => a.clone().multiply(M(...b));
  const body = M(0, p.dy, 0), neck = T(body, 0, 4.0, 1.5, p.n, p.nod || 0), head = T(neck, 0, 2.05, 0, p.hd), tail = T(body, 0, 4.05, -2.0, .14 + Math.abs(p.tail) * .4, 0, p.tail), out = [body, neck, head, tail];
  [[1, HL.fz], [-1, HL.fz], [1, HL.bz], [-1, HL.bz]].forEach(([s, z], i) => { const u = T(body, s * HL.sx, HL.hip, z, p.legs[i][0]); out.push(u, T(u, 0, -HL.up, 0, p.legs[i][1])); }); out.push(body); return out;
}
const GAITS = ['stand', 'graze', 'walk', 'trot', 'canter'], HCLIP = {}; GAITS.forEach(g => { HCLIP['h_' + g] = t => horseMatrices(g, t); });
const SEAT = 4.72, RIDE = {zo:.05, lhx:-.95, rhx:-.95, lhz:.5, rhz:-.5, lk:1.0, rk:1.0};
const RIDER_ARMS = {spear:{rsx:-.3, rsz:-.28, re:-1.3, lsx:-.45, lsz:.05, le:-.85}, bow:{lsx:-.4, lsz:.3, le:-.75, vx:.75, rsx:-.5, rsz:-.02, re:-.8}, point:{rsx:-1.5, rsz:-.15, re:-.08, wx:1.45, lsx:-.45, lsz:.05, le:-.85}, bound:{rsx:-.55, rsz:.34, re:-.95, lsx:-.55, lsz:-.34, le:-.95, head:.3}};
for (const g of ['stand', 'walk', 'trot', 'canter']) for (const a in RIDER_ARMS) CLIP['r_' + g + '_' + a] = t => Object.assign({hy:SEAT + horsePose(g, t).dy, tor:.04 + (g === 'trot' ? .1 : g === 'canter' ? .22 : 0), hdy:br(t, g === 'stand' ? .35 : .08)}, RIDE, RIDER_ARMS[a]);
const FRAMES = 32, BONES = 13, CLIP_ROW = {}; Object.keys(CLIP).concat(Object.keys(HCLIP)).forEach((k, i) => { CLIP_ROW[k] = i * FRAMES; });
const LOOPED = new Set(['stand', 'spear', 'sword', 'guard', 'walk', 'run', 'haul', 'basket', 'shootUp', 'shootLow', 'shootDown', 'drop', 'point', 'carryBeam', 'warm', 'sit', 'pray', 'groom', 'lead', 'hammer', 'charge', 'climb', 'ready', 'readyS', 'hurt', 'kneel', 'shoulder', 'walkfast', 'torch', 'torchrun', 'ignite'].concat(Object.keys(CLIP).filter(k => k.startsWith('r_')), Object.keys(HCLIP)));
function boneMatrices(p0){   // same joint tree as the gym: body > torso > neck, shoulders > elbows > hands; body > hips > knees
  const p = Object.assign({}, STAND, p0); if (p.hy === null) p.hy = hipY(p);
  const M = (x, y, z, rx, ry, rz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1));
  const body = M(0, p.hy, p.zo, p.pitch), tor = body.clone().multiply(M(0, 0, 0, p.tor, p.twist)), T = (par, ...a) => par.clone().multiply(M(...a));
  const neck = T(tor, 0, 1.75, 0, p.head, p.hdy), Ls = T(tor, .81, 1.55, 0, p.lsx, 0, p.lsz), Le = T(Ls, 0, -.95, 0, p.le), Rs = T(tor, -.81, 1.55, 0, p.rsx, 0, p.rsz), Re = T(Rs, 0, -.95, 0, p.re);
  const Lh = T(body, .27, 0, 0, p.lhx, 0, p.lhz), Lk = T(Lh, 0, -1.45, 0, p.lk), Rh = T(body, -.27, 0, 0, p.rhx, 0, p.rhz), Rk = T(Rh, 0, -1.45, 0, p.rk);
  const hand = (el, x, y, z) => { const v = new THREE.Vector3(0, -.92, 0).applyMatrix4(el); return M(v.x, v.y, v.z, x, y, z); };   // held things hang from the hand but keep their own angle
  return [body, tor, neck, Ls, Le, Rs, Re, Lh, Lk, Rh, Rk, hand(Re, p.wx, p.wy, p.wz), hand(Le, p.vx, p.vy, p.vz)];
}
function poseTexture(){
  const names = Object.keys(CLIP).concat(Object.keys(HCLIP)), W = BONES * 3, H = names.length * FRAMES, a = new Float32Array(W * H * 4);
  names.forEach((n, c) => { for (let f = 0; f < FRAMES; f++) { const t = LOOPED.has(n) ? f / FRAMES : f / (FRAMES - 1), bm = HCLIP[n] ? HCLIP[n](t) : boneMatrices(CLIP[n](t));
    bm.forEach((m, b) => { const e = m.elements; for (let r = 0; r < 3; r++) a.set([e[r], e[r + 4], e[r + 8], e[r + 12]], ((c * FRAMES + f) * W + b * 3 + r) * 4); }); } });
  const t = new THREE.DataTexture(a, W, H, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; t.size = [W, H]; return t;
}
// ---------- bodies and gear: a list of blocks per kind, each tied to a joint and to a colour slot (coat, legs, headgear, shield, skin) or a fixed colour ----------
const B = {body:0, torso:1, neck:2, Ls:3, Le:4, Rs:5, Re:6, Lh:7, Lk:8, Rh:9, Rk:10, right:11, left:12,
  barrel:0, hneck:1, hhead:2, tail:3, FLu:4, FLl:5, FRu:6, FRl:7, HLu:8, HLl:9, HRu:10, HRl:11}, SLOT = {coat:0, legs:1, hat:2, shield:3, skin:4};
class Body {
  constructor(){ this.p = []; this.n = []; this.c = []; this.x = []; }
  geo(bone, g, m, col, metal){ g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, slot = typeof col === 'string' ? SLOT[col.split('*')[0]] : 9, k = typeof col === 'string' ? +(col.split('*')[1] || 1) : 1, c = new THREE.Color(); if (slot === 9) c.setHex(col); else c.setRGB(k, k, k);
    for (let i = 0; i < p.count; i++) { this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.c.push(c.r, c.g, c.b); this.x.push(B[bone], slot, metal || 0); } return this; }
  box(bone, w, h, d, x, y, z, col, metal, rx, ry, rz){ return this.geo(bone, new THREE.BoxGeometry(w, h, d), mtx(x, y, z, rx, ry, rz), col, metal); }
  cyl(bone, r0, r1, h, seg, x, y, z, col, metal, rx, ry, rz){ return this.geo(bone, new THREE.CylinderGeometry(r0, r1, h, seg), mtx(x, y, z, rx, ry, rz), col, metal); }
}
function person(o){   // the shared body
  const b = new Body(), coat = o.coat || 'coat', m = o.mail ? .55 : 0;
  b.box('body', 1.14, .5, .62, 0, .05, 0, coat, m); b.box('torso', 1.14, 1.6, .62, 0, .95, 0, coat, m); b.box('torso', 1.18, .2, .68, 0, .28, 0, o.belt || 0x3a2718);
  b.box('neck', 1.02, 1.02, 1.02, 0, .52, 0, 'skin');
  b.box('neck', .13, .13, .04, .22, .56, .51, 0x1c1512); b.box('neck', .13, .13, .04, -.22, .56, .51, 0x1c1512); b.box('neck', .2, .2, .12, 0, .4, .53, 'skin*.86');
  if (o.beard) b.box('neck', 1.06, .42, .5, 0, .1, .32, o.beard); if (o.tache) { b.box('neck', .5, .08, .06, 0, .27, .53, 0x1a1410); }
  for (const s of [['L', 1], ['R', -1]]) { const [S] = s;
    b.box(S + 's', .56, 1.05, .56, 0, -.42, 0, coat, m); b.box(S + 'e', .5, .72, .5, 0, -.3, 0, o.cuff || coat, o.cuff ? 0 : m); b.box(S + 'e', .4, .34, .4, 0, -.8, 0, o.mitt || 'skin');
    b.box(S + 'h', .56, 1.5, .58, 0, -.72, 0, 'legs'); b.box(S + 'k', .5, 1.0, .5, 0, -.42, 0, 'legs*.9'); b.box(S + 'k', .56, .7, .58, 0, -1.02, 0, o.boot || 0x3b2a1f); b.box(S + 'k', .56, .22, .78, 0, -1.33, .1, o.boot || 0x3b2a1f);
    const L = o.skirt || 0; if (L) b.box(S + 'h', .64, L, .74, 0, -L / 2 + .06, 0, coat, m); }   // the coat's skirt rides on the thighs, so walking legs never poke through
  return b;
}
const helm = (b, col, metal, tall) => { b.cyl('neck', .74, .8, .34, 8, 0, .92, 0, col, metal, 0, PI / 8); b.cyl('neck', .1, .74, tall, 8, 0, 1.09 + tall / 2, 0, col, metal, 0, PI / 8); b.cyl('neck', .035, .05, .34, 5, 0, 1.2 + tall, 0, col, metal); return b; };
const aventail = (b, col) => b.box('neck', 1.2, .62, .2, 0, .32, -.52, col, .6).box('neck', .2, .62, 1.0, .58, .32, -.06, col, .6).box('neck', .2, .62, 1.0, -.58, .32, -.06, col, .6);
const furHat = (b, top, fur) => { b.box('neck', 1.24, .36, 1.24, 0, .98, 0, fur); b.box('neck', 1.0, .36, 1.0, 0, 1.28, 0, top); return b; };
const spear = (b, L, tip) => b.cyl('right', .06, .06, L, 5, 0, L / 2 - 3.45, 0, 0x6b4d31).cyl('right', 0, .15, .75, 4, 0, L - 3.1, 0, tip || 0xb9bec6, .8);
const teardrop = b => { const s = new THREE.Shape(); s.moveTo(0, -2.1); s.quadraticCurveTo(-.95, -.4, -.9, .55); s.absarc(0, .55, .9, PI, 0, true); s.quadraticCurveTo(.95, -.4, 0, -2.1);
  b.geo('left', new THREE.ExtrudeGeometry(s, {depth:.14, bevelEnabled:false, curveSegments:5}), mtx(.1, .1, .28, 0, .12, 0), 'shield'); b.cyl('left', .24, .3, .16, 8, .13, .55, .48, 0xa9adb4, .8, PI / 2); return b.box('left', .14, 2.3, .06, .1, -.25, .44, 0xd9c89a, 0, 0, .12); };
const round = (b, R) => { b.cyl('left', R, R, .14, 12, .1, .1, .36, 'shield', 0, PI / 2); b.cyl('left', R * .62, R * .62, .17, 12, .1, .1, .37, 'shield*.62', 0, PI / 2); return b.cyl('left', .2, .3, .2, 8, .1, .1, .5, 0xb0a070, .8, PI / 2); };
const bow = (b, H, curl) => { const seg = 6, pts = []; for (let i = 0; i <= seg; i++) { const u = i / seg * 2 - 1; pts.push([u * H, .55 - .75 * u * u + (curl && Math.abs(u) > .9 ? .3 : 0)]); }
  for (let i = 0; i < seg; i++) { const [y0, z0] = pts[i], [y1, z1] = pts[i + 1]; b.box('left', .1, Math.hypot(y1 - y0, z1 - z0) + .05, .13, 0, (y0 + y1) / 2, (z0 + z1) / 2, curl ? 0x7c2f22 : 0x7a5533, 0, Math.atan2(z1 - z0, y1 - y0)); }
  return b.box('left', .03, H * 2, .03, 0, 0, pts[0][1], 0xd9cfb8); };
const quiver = b => b.box('torso', .42, 1.25, .4, -.62, .35, -.36, 0x5a3420, 0, .35).box('torso', .34, .3, .32, -.62, .95, -.14, 0xe5dcc8, 0, .35);
const KIND = {   // ----- defenders -----
  guard:  () => teardrop(spear(aventail(helm(person({mail:true, coat:0x7f858d, skirt:.95, beard:'hat', mitt:0x4a3626}), 0xb4bac2, .85, 1.0), 0x7d838b), 7.6)),
  sword:  () => { const b = round(aventail(helm(person({mail:true, coat:0x7f858d, skirt:.95, beard:'hat', mitt:0x4a3626}), 0xaab0b9, .85, .85), 0x7d838b), 1.15); return b.box('right', .13, 2.5, .05, 0, 1.55, 0, 0xc7ccd4, .9).box('right', .6, .11, .14, 0, .28, 0, 0xc09a45, .8).box('right', .12, .5, .12, 0, 0, 0, 0x3a2718); },
  prince: () => { const b = aventail(helm(person({mail:true, coat:0xa58a52, skirt:1.0, beard:'hat', belt:0x8a1f1f, mitt:0x5a2a20}), 0xe0ac45, .95, 1.05), 0x8e949c); b.box('torso', 1.5, 1.0, .16, 0, 1.2, -.44, 'shield').box('torso', 1.7, 2.3, .14, 0, -.2, -.62, 'shield', 0, .1).box('torso', 1.5, .2, .8, 0, 1.72, 0, 'shield*1.15');
    return b.box('right', .13, 2.4, .05, 0, 1.5, 0, 0xd6dae0, .9).box('right', .62, .12, .16, 0, .28, 0, 0xe0ac45, .9); },
  townBow:  () => quiver(bow(furHat(person({skirt:1.0, cuff:0xd8cdb6, beard:'hat', mitt:0x5a4632}), 'hat', 'hat*.75'), 2.0)),
  townSpear:() => spear(furHat(person({skirt:1.05, cuff:0xd8cdb6, beard:'hat', mitt:0x5a4632}), 'hat', 0xb9a98a), 7.0),
  townAxe:  () => furHat(person({skirt:1.0, cuff:0xd8cdb6, beard:'hat', mitt:0x5a4632}), 'hat', 'hat*.8').cyl('right', .07, .07, 3.0, 5, 0, .8, 0, 0x7a5a3a).box('right', .1, .55, .8, 0, 2.05, .3, 0xaeb4bc, .8),
  townHands:() => furHat(person({skirt:1.0, cuff:0xd8cdb6, beard:'hat', mitt:0x5a4632}), 'hat', 'hat*.8'),
  // ----- attackers -----
  bowman: () => quiver(bow(person({skirt:1.35, tache:true, belt:0xb08a3e, boot:0x2f2620, mitt:0x4b3a2c}).box('neck', 1.26, .4, 1.26, 0, .95, 0, 0x6e4c30).cyl('neck', .1, .56, .62, 6, 0, 1.44, 0, 'hat').box('neck', .22, .7, .34, .62, .45, -.1, 0x6e4c30).box('neck', .22, .7, .34, -.62, .45, -.1, 0x6e4c30), 1.65, true)),
  hauler: () => { const b = KIND.lancer('bare'); return b.cyl('torso', 1.05, 1.05, .14, 12, 0, .85, -.52, 'shield', 0, PI / 2).cyl('torso', .65, .65, .17, 12, 0, .85, -.54, 'shield*.62', 0, PI / 2); },   // his spear is left behind and the shield hangs on his back
  torchman: () => KIND.lancer(true).cyl('right', .07, .09, 2.6, 5, 0, .9, 0, 0x5b3b25).cyl('right', .2, .15, .55, 6, 0, 2.15, 0, 0x2a1a10),
  lancer: lord => { const b = person({skirt:1.3, tache:true, coat:'coat', belt:0x6e2018, boot:0x2f2620, mitt:0x4b3a2c}); for (let i = 0; i < 5; i++) b.box('torso', 1.24, .24, .74, 0, .42 + i * .3, 0, i % 2 ? 'hat' : 'hat*.72', .45);   // rows of small plates
    for (const S of ['L', 'R']) { b.box(S + 's', .7, .26, .72, 0, -.02, 0, 'hat*.72', .45).box(S + 's', .7, .26, .72, 0, -.34, 0, 'hat', .45).box(S + 'h', .7, .26, .8, 0, -.25, 0, 'hat*.72', .45).box(S + 'h', .7, .26, .8, 0, -.62, 0, 'hat', .45); }
    helm(aventail(b, 0x6a625a), 0x8f8d8a, .8, .7).box('neck', .16, .8, .16, 0, 2.45, 0, 0x7a1d18); if (lord === 'bare') return b; return round(lord === true ? b : spear(b, 8.2, 0xaab0b8), 1.05); },
  noyan: () => { const b = KIND.lancer(true); return b.box('torso', 1.5, 1.7, .16, 0, .6, -.5, 0x8a2320).box('right', .13, 2.4, .05, 0, 1.5, 0, 0xd6dae0, .9).box('right', .6, .12, .16, 0, .28, 0, 0xe0ac45, .9); },   // a commander in gilded plates, with a sword
  // a stocky steppe horse: big head, short legs, thick mane, winter coat. Slots: coat = body, hat = mane, tail and lower legs, shield = saddle cloth
  horse: saddle => { const b = new Body(); b.box('barrel', 1.32, 1.5, 3.3, 0, 3.5, 0, 'coat').box('barrel', 1.2, 1.42, .8, 0, 3.55, 1.75, 'coat').box('barrel', 1.38, 1.45, 1.1, 0, 3.6, -1.5, 'coat').box('barrel', 1.0, .3, 2.6, 0, 2.68, -.1, 'coat*.8');
    b.box('hneck', .62, 2.3, 1.05, 0, .95, .02, 'coat').box('hneck', .22, 2.35, .5, 0, 1.15, -.62, 'hat').box('hneck', .7, .5, .8, 0, .1, .1, 'coat');
    b.box('hhead', .62, .86, 1.15, 0, .05, .3, 'coat').box('hhead', .48, .6, .85, 0, -.06, 1.15, 'coat*.92').box('hhead', .5, .5, .16, 0, -.07, 1.6, 'coat*.55').box('hhead', .26, .34, .7, 0, .56, .1, 'hat'); for (const s of [-1, 1]) b.box('hhead', .14, .38, .12, s * .22, .62, -.12, 'coat').box('hhead', .06, .14, .16, s * .32, .18, .42, 0x120d0a);
    b.box('tail', .34, 2.1, .32, 0, -.95, 0, 'hat').box('tail', .24, .5, .24, 0, -2.1, 0, 'hat*.8');
    for (const k of ['FL', 'FR', 'HL', 'HR']) { const f = k[0] === 'F'; b.box(k + 'u', f ? .5 : .56, 1.55, f ? .62 : .9, 0, -.6, f ? 0 : .02, 'coat').box(k + 'l', .34, 1.1, .38, 0, -.55, 0, 'hat').box(k + 'l', .42, .34, .5, 0, -1.23, .03, 0x2a221d); }
    if (saddle) { b.box('barrel', 1.44, 1.0, 1.7, 0, 3.86, .05, 'shield').box('barrel', .95, .22, 1.25, 0, 4.44, .05, 0x4a2c1c).box('barrel', .8, .42, .16, 0, 4.66, .68, 0x6a3f24).box('barrel', .85, .36, .16, 0, 4.62, -.58, 0x6a3f24).box('barrel', 1.4, 1.52, .12, 0, 3.5, .55, 0x3a2518);
      b.box('hhead', .66, .1, .1, 0, .1, .85, 0x3a2518).box('hhead', .68, .9, .1, 0, .05, .02, 0x3a2518); for (const s of [-1, 1]) b.box('barrel', .06, 1.1, .1, s * .8, 3.0, .35, 0x3a2518); }
    return b; },
  pony: () => KIND.horse(false), saddled: () => KIND.horse(true),
  camper: () => person({skirt:1.35, tache:true, belt:0xb08a3e, boot:0x2f2620, mitt:0x4b3a2c}).box('neck', 1.26, .4, 1.26, 0, .95, 0, 0x6e4c30).cyl('neck', .1, .56, .62, 6, 0, 1.44, 0, 'hat').box('neck', .22, .7, .34, .62, .45, -.1, 0x6e4c30).box('neck', .22, .7, .34, -.62, .45, -.1, 0x6e4c30),
  woman:  () => person({skirt:1.5, boot:0x4a3524, belt:0x7a2a20, mitt:0x5a4632, cuff:0xb08a6a}).box('Lk', .62, .95, .74, 0, -.42, .02, 'coat').box('Rk', .62, .95, .74, 0, -.42, .02, 'coat').box('neck', 1.16, .34, 1.16, 0, 1.0, -.02, 'hat').box('neck', 1.18, .95, .24, 0, .48, -.52, 'hat').box('neck', .2, .95, .95, .56, .45, -.1, 'hat').box('neck', .2, .95, .95, -.56, .45, -.1, 'hat').box('torso', 1.3, .7, .82, 0, 1.45, 0, 'hat*.88'),   // kerchief tied over the shoulders
  priest: () => person({skirt:1.5, belt:0x2a2320, boot:0x241c17, beard:'hat'}).box('Lk', .62, .95, .74, 0, -.42, .02, 'coat').box('Rk', .62, .95, .74, 0, -.42, .02, 'coat').box('neck', 1.1, .5, 1.1, 0, 1.0, 0, 'shield').box('neck', 1.12, .7, .2, 0, .5, -.54, 'shield').box('torso', .34, 1.7, .08, 0, .75, .36, 0xc9a24a, .3).box('torso', .3, .3, .06, 0, 1.0, .42, 0xd8b45a, .8),
  captive: () => person({skirt:1.0, beard:'hat', belt:0x6a5a44}).box('neck', 1.1, .3, 1.1, 0, 1.0, -.02, 'hat').box('neck', 1.1, .8, .2, 0, .55, -.52, 'hat').box('Re', .56, .16, .56, 0, -.62, 0, 0xcbb994).box('Le', .56, .16, .56, 0, -.62, 0, 0xcbb994),   // bareheaded, wrists tied
  labour: () => person({skirt:.95, beard:'hat', mitt:0x4a3a2c}).box('neck', 1.14, .42, 1.14, 0, .98, 0, 'hat').box('neck', 1.14, .8, .2, 0, .5, -.55, 'hat*.85'),
  chief:  () => person({skirt:1.4, tache:true, belt:0xd0a040, boot:0x3a1a16, mitt:0x4b3a2c}).box('neck', 1.34, .46, 1.34, 0, .96, 0, 0x8a6a48).cyl('neck', .1, .55, .8, 6, 0, 1.56, 0, 'hat').box('torso', 1.3, .4, .8, 0, 1.68, 0, 0x8a6a48).cyl('right', .05, .05, 2.6, 5, 0, .9, 0, 0xc79a40, .6),
  standard:() => { const b = person({skirt:1.35, tache:true, belt:0xb08a3e, boot:0x2f2620, mitt:0x4b3a2c}).box('neck', 1.26, .4, 1.26, 0, .95, 0, 0x6e4c30).cyl('neck', .1, .56, .62, 6, 0, 1.44, 0, 'hat'); b.cyl('right', .08, .08, 13, 6, 0, 3.05, 0, 0x5b3b25).cyl('right', .5, .5, .1, 10, 0, 8.2, 0, 0xd0a040, .9);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.box('right', .16, 1.9, .16, Math.cos(a) * .4, 7.2, Math.sin(a) * .4, 0x231c18, 0, 0, a); } return b.cyl('right', 0, .14, .8, 4, 0, 9.9, 0, 0xd0a040, .9); },
};
const SKIN_E = [0xe8b795, 0xe0ac85, 0xd9a07c, 0xf0c3a2], SKIN_W = [0xcf9f74, 0xc08a5e, 0xb67f55, 0xd6a880];
const WEAR = {
  town:  {coat:[0xc9b48f, 0x9c8160, 0x7d6a56, 0x8a4a35, 0x5c6b74, 0xb09a78, 0x6f5a44, 0xa8906a], legs:[0x4b4238, 0x5a4a3a, 0x3f434a, 0x6a5b49], hat:[0x5a3a22, 0x7c5a38, 0x3d2c20, 0x8a7355, 0x6d2f25], shield:[0x9c2a22], skin:SKIN_E},
  druz:  {coat:[0x7f858d], legs:[0x4b2a24, 0x33405a, 0x4a4238], hat:[0x5a3a22, 0x7c5a38, 0x8a6a42, 0x3d2c20], shield:[0xb02a22, 0xb8322a, 0x9a231f, 0xc0862c], skin:SKIN_E},
  prince:{coat:[0xa58a52], legs:[0x4a2430], hat:[0x6a4426], shield:[0xb01e22, 0x23467e], skin:SKIN_E},
  mongol:{coat:[0x34557a, 0x7a3a28, 0x5a6238, 0x8a6a35, 0x3f3a4a, 0x2f5f60, 0x6a4a34], legs:[0x3a332c, 0x4a3b2e, 0x2e2f35], hat:[0x7a2a20, 0x34557a, 0x8a6a2e, 0x4a3a2c], shield:[0x7a3b22, 0x5b4a30, 0x3b2a24, 0x8a5a2a], skin:SKIN_W},
  lamel: {coat:[0x5a2f26, 0x3a4658, 0x4a4230], legs:[0x3a332c, 0x2e2f35], hat:[0x8a4a30, 0x6a5238, 0x5d5f66, 0x7c5f3c], shield:[0x8a2a20, 0x5b4a30, 0x2f3f55, 0x9a6a2a], skin:SKIN_W},
  labour:{coat:[0x7d6a56, 0x6f5a44, 0x8a7a66, 0x5f5348, 0x94805f], legs:[0x4b4238, 0x5a4a3a, 0x3c3a38], hat:[0x5a4a3a, 0x6d5a46, 0x46382c], shield:[0], skin:SKIN_E.concat(SKIN_W)},
};
Object.assign(WEAR, {
  horse:{coat:[0x64493a, 0x4e3a2e, 0x85705a, 0x352a24, 0x7d7a74, 0x94826a, 0x5a4538, 0xa59d8e], legs:[0], hat:[0x1f1713, 0x2c1f17, 0x3a2a1e, 0x4a3a2c], shield:[0x7a2a20, 0x34557a, 0x6a5a34, 0x4a3a2c, 0x8a5a2a], skin:[0]},
  women:{coat:[0x7a3a35, 0x44596a, 0x8a6a45, 0x5e6a4a, 0x9a8468, 0x6a4a5a], legs:[0x4b4238], hat:[0xd8cfc0, 0xc9b7a0, 0x9c3a30, 0xe2dccf, 0x8a6a52], shield:[0], skin:SKIN_E},
  clergy:{coat:[0x2f2a2c, 0x3a2f2c, 0x35303a], legs:[0x2a2624], hat:[0x8a8078, 0x5a4636, 0x3d2c20], shield:[0x241f20], skin:SKIN_E},
});
WEAR.noyan = {coat:[0x7a2420], legs:[0x3a2a26], hat:[0xc79a40], shield:[0xb08a3e], skin:[0xcf9f74]};
WEAR.captive = {coat:[0xd8cdb8], legs:[0x4a3a34], hat:[0x6a4426], shield:[0], skin:[0xf0d4c0]};
const WEAR_OF = {noyan:'noyan', captive:'captive', pony:'horse', saddled:'horse', camper:'mongol', woman:'women', priest:'clergy', guard:'druz', sword:'druz', prince:'prince', townBow:'town', townSpear:'town', townAxe:'town', townHands:'town', bowman:'mongol', lancer:'lamel', hauler:'lamel', torchman:'lamel', labour:'labour', chief:'mongol', standard:'mongol'};

const FIG_VS = `
  attribute vec3 aux; attribute vec4 iAnim; varying float vVis; attribute vec3 iC0, iC1, iC2, iC3, iC4; uniform sampler2D poses; uniform vec2 poseSize;
  mat4 poseRow(float bone, float row){ float y = (row + .5) / poseSize.y, x = bone * 3. + .5;
    vec4 a = texture2D(poses, vec2(x / poseSize.x, y)), b = texture2D(poses, vec2((x + 1.) / poseSize.x, y)), c = texture2D(poses, vec2((x + 2.) / poseSize.x, y));
    return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); }
  mat4 figBone(){ vVis = iAnim.w; return poseRow(aux.x, iAnim.x) * (1. - iAnim.z) + poseRow(aux.x, iAnim.y) * iAnim.z; }\n`;
function figureMaterials(){
  const tex = poseTexture(), u = {poses:{value:tex}, poseSize:{value:new THREE.Vector2(...tex.size)}};
  const mat = new THREE.MeshStandardMaterial({roughness:.9, metalness:0}); mat.customProgramCacheKey = () => 'figure';
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vFC; varying float vMetal;\n' + FIG_VS + sh.vertexShader.replace('#include <beginnormal_vertex>', `mat4 fb = figBone(); vec3 objectNormal = mat3(fb) * normal; vMetal = aux.z;
      vFC = aux.y < .5 ? iC0 * color : aux.y < 1.5 ? iC1 * color : aux.y < 2.5 ? iC2 * color : aux.y < 3.5 ? iC3 * color : aux.y < 4.5 ? iC4 * color : color;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = (fb * vec4(position, 1.)).xyz;').replace('#include <common>', '#include <common>\nattribute vec3 color;');
    sh.fragmentShader = 'varying vec3 vFC; varying float vMetal;\n' + thin(sh.fragmentShader).replace('#include <color_fragment>', 'diffuseColor.rgb *= vFC;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMetal; roughnessFactor = mix(roughnessFactor, .38, vMetal);'); };
  function thin(s){ return 'varying float vVis;\n' + s.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vVis < .995 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= vVis) discard;'); }   // people fade by thinning out, dot by dot
  const depth = new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}); depth.customProgramCacheKey = () => 'figureDepth';
  depth.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.fragmentShader = thin(sh.fragmentShader); sh.vertexShader = FIG_VS + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (figBone() * vec4(position, 1.)).xyz;'); };
  return {mat, depth};
}
let _fig = null;   // pose texture and materials are made once and shared by every group of people
function share(b){   // corners used by two triangles are kept once, a third less work for every person drawn
  const seen = new Map(), o = {p:[], n:[], c:[], x:[], ix:[]}; for (let i = 0; i < b.p.length; i += 3) { const v = ['p', 'n', 'c', 'x'].map(k => b[k].slice(i, i + 3)), key = v.map(q => q.map(e => Math.round(e * 1e4)).join()).join(); let j = seen.get(key); if (j === undefined) { j = o.p.length / 3; seen.set(key, j); o.p.push(...v[0]); o.n.push(...v[1]); o.c.push(...v[2]); o.x.push(...v[3]); } o.ix.push(j); } return o; }
function buildFigures(scene, list, opt){   // opt: {name, seed, sphere:[x, y, z, r]}: a group with a sphere is skipped when it is out of view
  opt = opt || {}; if (!_fig) _fig = figureMaterials(); const {mat, depth} = _fig;   // list: {kind, at(t, o)} -> at() fills o with x, y, z, yaw, clip, ph (0..1), and optionally clip2/ph2/mix
  const r = rng(opt.seed || 3271), sets = [], col = new THREE.Color();
  const by = {}; list.forEach(f => { (by[f.kind] = by[f.kind] || []).push(f); });
  for (const k in by) { const L = by[k], b = share(KIND[k]()), g = new THREE.BufferGeometry(), w = WEAR[WEAR_OF[k]];
    g.setIndex(b.ix); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(b.x, 3));
    ['coat', 'legs', 'hat', 'shield', 'skin'].forEach((s, i) => { const a = new Float32Array(L.length * 3); L.forEach((f, j) => { const pal = w[s], v = f[s] !== undefined ? f[s] : r.pick(pal); col.setHex(v).multiplyScalar(s === 'skin' ? .84 : r.r(.82, 1.14)); a.set([col.r, col.g, col.b], j * 3); }); g.setAttribute('iC' + i, new THREE.InstancedBufferAttribute(a, 3)); });
    const anim = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 4), 4); anim.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iAnim', anim);
    const im = new THREE.InstancedMesh(g, mat, L.length); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.customDepthMaterial = depth; im.frustumCulled = true; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); im.userData.moving = true; im.castShadow = im.receiveShadow = true; im.name = (opt.name || 'people') + '-' + k; scene.add(im);
    L.forEach(f => { f.size = f.size || r.r(.95, 1.06); }); sets.push({L, im, anim}); }
  const o = {};
  return {sets, list, count:list.length, update(t){
    for (const s of sets) { const M = s.im.instanceMatrix.array, A = s.anim.array; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      s.L.forEach((f, i) => { o.clip2 = null; o.vis = 1; o.tip = 0; f.at(t, o); const on = o.vis > .004, k = on ? FS * f.size : 0, c = Math.cos(o.yaw) * k, q = Math.sin(o.yaw) * k, j = i * 16, ct = Math.cos(o.tip), st = Math.sin(o.tip); if (on) { x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y); z0 = Math.min(z0, o.z); z1 = Math.max(z1, o.z); }
        M[j] = c; M[j + 1] = 0; M[j + 2] = -q; M[j + 3] = 0; M[j + 4] = q * st; M[j + 5] = k * ct; M[j + 6] = c * st; M[j + 7] = 0; M[j + 8] = q * ct; M[j + 9] = -k * st; M[j + 10] = c * ct; M[j + 11] = 0; M[j + 12] = o.x; M[j + 13] = o.y; M[j + 14] = o.z; M[j + 15] = 1;
        animRows(o, A, i * 4); A[i * 4 + 3] = o.vis; });
      s.im.visible = x1 >= x0; if (s.im.visible) { const b = s.im.geometry.boundingSphere; b.center.set((x0 + x1) / 2, (y0 + y1) / 2 + 1, (z0 + z1) / 2); b.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 5; }   // a group out of view, or off stage, costs nothing
      s.im.instanceMatrix.needsUpdate = true; s.anim.needsUpdate = true; } }};
}
function animRows(o, A, i){ const base = CLIP_ROW[o.clip];
  if (o.clip2) { A[i] = base + Math.round(clamp(o.ph, 0, 1) * (FRAMES - 1)); A[i + 1] = CLIP_ROW[o.clip2] + Math.round(clamp(o.ph2, 0, 1) * (FRAMES - 1)); A[i + 2] = o.mix; return; }
  if (LOOPED.has(o.clip)) { const f = (o.ph - Math.floor(o.ph)) * FRAMES, n = Math.floor(f) % FRAMES; A[i] = base + n; A[i + 1] = base + (n + 1) % FRAMES; A[i + 2] = f - Math.floor(f); }
  else { const f = clamp(o.ph, 0, 1) * (FRAMES - 1), n = Math.min(FRAMES - 2, Math.floor(f)); A[i] = base + n; A[i + 1] = base + n + 1; A[i + 2] = f - n; } }
