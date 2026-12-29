// Sound, made on the spot from noise and simple tones: no recordings. Off until the button is pressed.
'use strict';
// steady layers: how loud each one is at each moment of the story
const BEDS = {
  wind: curve([[0, .5], [46, .6], [56, .85], [88, .55], [122, .7], [150, .6], [156, .4], [S6, .45], [S6 + 112, .85], [END, 1]]),
  camp: curve([[0, 0], [S2 + 8, 0], [S2 + 16, .8], [S3, .6], [S4 + 4, 1], [S5 - 2, .9], [S5 + 6, .3], [S6, .25], [S6 + 12, 0], [END, 0]]),
  burn: curve([[0, 0], [S6, 0], [S6 + 10, 1], [S6 + 42, .7], [CHURCH.fire, .7], [CHURCH.fire + 10, 1], [END, .35]]),
  crowd: curve([[0, .35], [9, .5], [20, .15], [32, .2], [46, .3], [52, .4], [88, .45], [118, .35], [124, .15], [S5 - 1, .15], [S5 + 6, .6], [S5 + 26, .95], [S5 + 50, 1], [S6 + 12, 1], [S6 + 21, .4], [S6 + 26, 0], [S6 + 36, .1], [S6 + 48, .45], [S6 + 100, .4], [CHURCH.fire + 8, .15], [END, 0]]),
  hooves: curve([[0, .5], [10, .5], [11.5, 0], [21, 0], [22, .3], [33, .3], [35, .22], [44, .22], [46, 0], [S2 + 5.4, 0], [S2 + 6, 1], [S2 + 15, .9], [S2 + 19, 0], [S2 + 21, 0], [S2 + 22.5, .9], [S2 + 33, .8], [S2 + 35, 0], [END, 0]]),
};
const BED_AT = {camp:[-140, -40], hooves:t => t < 46 ? [-90, 0] : [-98, -70], crowd:t => t < 46 ? [-60, 0] : t < 154 ? [-80, 0] : t < S6 ? [0, 33] : [28, 6], burn:t => t < S6 + 42 ? [75, -40] : [189, -3]};
// single sounds: [second, what, x, z, loudness]
function soundList(){ const E = [], r = rng(4711); E.push([4.1, 'creak', -8, 0, .7], [6.6, 'creak', -8, 0, .6], [9.4, 'thud', -8, 0, 1], [9.75, 'thud', -8, 0, .5]);
  for (let t = 15.4; t < 19.8; t += r.r(.18, .5)) E.push([t, 'arrow', -40, r.r(-20, 20), r.r(.3, .7)]);
  for (let t = S3 + 2.5; t < S4 - 2; t += r.r(.16, .55)) E.push([t, 'knock', r.pick([-80, -76, -70, -68]), r.r(-30, 35), r.r(.3, .8)]);
  for (let t = S4 + 2.5; t < S4 + 29; t += r.r(.22, .7)) E.push([t, 'stake', r.r(-72, -60), r.r(-90, 90), r.r(.3, .8)]);
  for (let i = 0; i < 5; i++) E.push([S5 - 5 + i * 1.7, 'bell', 47, 37, .8 - i * .07]);
  for (const M of ENGINES) for (const S of M.shots) E.push([S.t0 - .75, 'creak', M.x, M.z, .8], [S.t0, 'fling', M.x, M.z, .9], [S.hit, 'crash', S.p1[0], S.p1[2], 1]);
  for (let t = S5 + 8; t < S5 + 26; t += r.r(.4, 1)) E.push([t, 'stake', -30, 35, r.r(.3, .6)]);
  for (let t = S5 + 4; t < S6 + 6; t += r.r(.3, 1.1)) E.push([t, 'arrow', -20, r.r(-50, 50), r.r(.15, .4)]);
  for (const q of TIMBER) if (q.put) E.push([q.put - .1, 'stake', q.to.x, q.to.z, q.r > .17 ? .6 : .35]);   // timber thrown down by the church
  // every blow of the battle that can be told apart: iron on iron, or on a wooden shield
  for (const G of [BREACH, GATE_N, GATE_S]) { const B = []; for (const a of G.A) for (const e of a.ev) if (e[1] !== 'parry' && e[1] !== 'reel') B.push([e[0] + .42, a, e[0]]); B.sort((p, q) => p[0] - q[0]); let last = -9; for (const [t, a, t0] of B) { if (t - last < .11) continue; last = t; const i = clamp((t0 - G.t0) / REC, 0, a.X.length - 1) | 0; E.push([t, r() < .55 ? 'clash' : 'knock', a.X[i], a.Z[i], r.r(.18, .5)]); } }
  return E.sort((a, b) => a[0] - b[0]); }
function makeSound(ac, out){   // ac: a live or an offline audio context
  const R = ac.sampleRate, r = rng(31), buf = (s, fn) => { const b = ac.createBuffer(1, Math.floor(s * R), R); fn(b.getChannelData(0)); return b; }, level = (d, peak) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= peak / m; };
  const loopEnds = (d, n) => { for (let i = 0; i < n; i++) { const k = i / n, j = d.length - n + i; d[j] = d[j] * (1 - k) + d[i] * k * .0 ; d[i] *= k; } };
  const noise = buf(3, d => { for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; });
  const thuds = (secs, gap, len, f) => buf(secs, d => { for (let t = 0; t < secs - len - .02; t += r.r(gap * .5, gap * 1.5)) { const a = r.r(.35, 1), s = Math.floor(t * R), n = Math.floor(len * R), w = f * r.r(.8, 1.25) * TAU / R; let lp = 0; for (let i = 0; i < n; i++) { const e = Math.exp(-i / n * 6); lp += ((r() * 2 - 1) - lp) * .12; d[s + i] += a * e * (Math.sin(w * i * (1 - i / n * .3)) * .7 + lp * 1.1); } } level(d, .8); });
  const crackle = buf(5, d => { let b = 0; for (let i = 0; i < d.length; i++) { b += ((r() * 2 - 1) - b) * .03; d[i] = b * .5; } for (let k = 0; k < 90; k++) { const s = Math.floor(r() * (d.length - 900)), a = Math.pow(r(), 2.2), n = 60 + Math.floor(r() * 500); for (let i = 0; i < n; i++) d[s + i] += a * (r() * 2 - 1) * Math.exp(-i / n * 6); } loopEnds(d, 900); level(d, .8); });
  const voices = buf(9, d => { for (let v = 0; v < 26; v++) { const f = r.r(95, 210), F1 = r.r(380, 680), F2 = r.r(900, 1500); let ph = r(), t = r() * .5, y1 = 0, y2 = 0, z1 = 0, z2 = 0, env = 0, goal = 0, next = 0, pitch = 1; const q = .985, a1 = 2 * q * Math.cos(TAU * F1 / R), a2 = 2 * q * Math.cos(TAU * F2 / R); for (let i = 0; i < d.length; i++) { if (i >= next) { goal = goal > 0 && r() < .55 ? 0 : r() < .75 ? r.r(.3, 1) : 0; pitch = r.r(.88, 1.15); next = i + r.r(.07, .3) * R; } env += (goal - env) * .0012; ph += f * pitch / R; if (ph > 1) ph -= 1; const x = (ph < .12 ? 1 : -.13) * env, y = x + a1 * y1 - q * q * y2; y2 = y1; y1 = y; const z = x + a2 * z1 - q * q * z2; z2 = z1; z1 = z; d[i] += y + z * .4; } } loopEnds(d, 2000); level(d, .7); });   // two dozen people talking far off: no words
  const filt = (type, f, q) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q || .7; return n; }, gain = v => { const n = ac.createGain(); n.gain.value = v; return n; }, chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[n.length - 1]; };
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; const master = gain(0); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -7; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .12; lim.knee.value = 3; chain(master, comp, gain(1.9), lim, gain(.8), out); const beds = {};
  const loop = (k, b, vol, ...f) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const g = gain(0); chain(s, ...f, g, master); s.start(); beds[k] = {g, vol}; };
  loop('wind', noise, .16, filt('lowpass', 420), filt('highpass', 90)); const gust = filt('bandpass', 520, 3.5); { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = .83; const g = gain(0); chain(s, gust, g, master); s.start(); beds.gust = {g, vol:.11}; }
  loop('camp', crackle, .20); loop('burn', crackle, .5, filt('lowpass', 2600)); loop('crowd', voices, .34, filt('lowpass', 1500)); loop('hooves', thuds(6, .035, .09, 78), .55, filt('lowpass', 700));
  const place = (x, z, cam) => { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, cam.y, dz); return {g:1 / (1 + Math.pow(d / 95, 1.6)), pan:clamp((dx * cam.rx + dz * cam.rz) / Math.max(20, d), -1, 1) * .7, d}; };
  const hit = (when, src, f, peak, len, P, rate) => { const s = ac.createBufferSource(); s.buffer = src; s.loop = true; if (rate) s.playbackRate.value = rate; const g = gain(0); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak * P.g, when + .004); g.gain.exponentialRampToValueAtTime(.0002, when + len); tail(chain(s, f, g), P); s.start(when, r() * 2); s.stop(when + len + .05); };
  const tone = (when, f0, f1, peak, len, P, type) => { const s = ac.createOscillator(); s.type = type || 'sine'; s.frequency.setValueAtTime(f0, when); s.frequency.exponentialRampToValueAtTime(f1, when + len); const g = gain(0); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak * P.g, when + .006); g.gain.exponentialRampToValueAtTime(.0002, when + len); tail(chain(s, filt('lowpass', 2400), g), P); s.start(when); s.stop(when + len + .05); };
  const tail = (n, P) => { if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = P.pan; n = chain(n, p); } n.connect(master); };
  const KINDS = {
    thud:(w, v, P) => { tone(w, 95, 42, v * 1.1, .5, P); hit(w, noise, filt('lowpass', 420), v * .7, .22, P); },
    creak:(w, v, P) => { for (let i = 0; i < 9; i++) hit(w + i * .055 + r() * .03, noise, filt('bandpass', 520 + i * 28 + r() * 60, 14), v * 1.1, .07, P); },
    arrow:(w, v, P) => hit(w, noise, filt('bandpass', 2300 + r() * 900, 5), v * .55, .22, P),
    knock:(w, v, P) => { tone(w, 520 + r() * 260, 260, v * .5, .06, P, 'triangle'); hit(w, noise, filt('bandpass', 1300, 2), v * .55, .05, P); },
    stake:(w, v, P) => { tone(w, 210 + r() * 60, 95, v * .8, .13, P, 'triangle'); hit(w, noise, filt('lowpass', 800), v * .4, .07, P); },
    clash:(w, v, P) => { const f = 1500 + r() * 1700; tone(w, f, f * .97, v * .2, .16, P, 'triangle'); tone(w, f * 1.53, f * 1.5, v * .1, .1, P); hit(w, noise, filt('bandpass', 2600, 3), v * .4, .04, P); },
    bell:(w, v, P) => [[1, 1, 3.4], [2.02, .5, 2.2], [2.76, .4, 1.6], [4.1, .2, .9], [.5, .5, 3.8]].forEach(([k, a, l]) => tone(w, 294 * k, 293 * k, v * a * .32, l, P)),
    fling:(w, v, P) => { hit(w, noise, filt('bandpass', 420, 1.5), v * 1.2, .55, P); tone(w, 120, 60, v * .7, .25, P); },
    crash:(w, v, P) => { tone(w, 130, 38, v * 1.5, .7, P); hit(w, noise, filt('lowpass', 1500), v * 1.5, .5, P); for (let i = 0; i < 7; i++) hit(w + .05 + r() * .5, noise, filt('bandpass', 700 + r() * 1500, 5), v * .6 * r(), .09, P); },
  };
  const list = soundList(); let on = false;
  return {list, beds, master, play(kind, x, z, v, cam, when){ KINDS[kind](when, v, place(x, z, cam)); },
    layers(t, cam, when){ for (const k in BEDS) { const at = typeof BED_AT[k] === 'function' ? BED_AT[k](t) : BED_AT[k], P = at ? place(at[0], at[1], cam) : {g:1}; beds[k].g.gain.setTargetAtTime(BEDS[k](t) * beds[k].vol * (at ? .25 + P.g * 1.1 : 1), when, .25); } const w = BEDS.wind(t); beds.gust.g.gain.setTargetAtTime(beds.gust.vol * w * (.45 + .55 * Math.sin(t * .37) * Math.sin(t * .23 + 1)), when, .5); gust.frequency.setTargetAtTime(480 + 170 * Math.sin(t * .31), when, .6); },
    open(v, when){ if (v !== on) { on = v; master.gain.cancelScheduledValues(when); master.gain.setTargetAtTime(v ? 1 : 0, when, v ? .35 : .1); } }, isOpen:() => on};
}
function soundButton(btn, camera){   // the live side: nothing is created before the first press
  let ac = null, S = null, on = false, was = 0; const cam = () => { const e = camera.matrixWorld.elements; return {x:camera.position.x, y:camera.position.y, z:camera.position.z, rx:e[0], rz:e[2]}; };
  const label = () => { btn.setAttribute('aria-pressed', on); const s = T(on ? 'Turn sound off' : 'Turn sound on'); btn.setAttribute('aria-label', s); btn.title = s; }; label(); relabel.push(label);
  btn.onclick = () => { on = !on; if (on && !ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) { on = false; btn.hidden = true; return; } ac = new C(); S = makeSound(ac, ac.destination); } if (on) ac.resume(); label(); };
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { S.open(false, ac.currentTime); ac.suspend(); } else if (on) ac.resume(); });
  return {state:() => ({made:!!ac, state:ac && ac.state, open:!!S && S.isOpen(), on}), graph:() => S && {ac, S}, tick(t, playing){ const dt = t - was, prev = was; was = t; if (!ac) return; const now = ac.currentTime; S.open(on && playing, now); if (!on || !playing) return; const c = cam(); S.layers(t, c, now); if (dt > 0 && dt < .6) for (const e of S.list) if (e[0] > prev && e[0] <= t) S.play(e[1], e[2], e[3], e[4], c, now + .01); }};
}
