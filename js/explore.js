// "Explore": the button, the list, the card, the tactics step by step and the camera for them. Content: explore-data.js. Drawings on the snow: explore-ground.js.
'use strict';
function makeExplore(o){   // o: what main.js lends: scene, camera, clock(), playing(), seek(t), setPlay(v), goTo(view), state(), restore(s, back), view(k), redraw(), menu(open), calm
  const $ = id => document.getElementById(id), btn = $('bExplore'), list = $('xlist'), card = $('xcard'), pins = $('xpins'), ground = makeExploreGround(o.scene), names = [], v = new THREE.Vector3();
  let on = false, open = null, step = 0, before = null, held = 0, run = null;
  const make = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (to) to.append(e); return e; }, sheet = () => innerWidth <= 640 && innerHeight > innerWidth;
  const KEY = [['red', 'Mongols'], ['blue', 'City'], ['pale', 'Ground'], ['dash', 'Falls back']];

  function layout(){ list.hidden = !on || !!open; card.hidden = !open; btn.setAttribute('aria-pressed', on); document.body.classList.toggle('xopen', !!open); const over = sheet() && on; for (const k of ['.bar', '.clock']) document.querySelector(k).inert = over; }   // on a phone list and card lie over the controls
  function closer(to, label, fn){ const x = make('button', 'xclose', '×', to); x.setAttribute('aria-label', T(label)); x.onclick = fn; return x; }
  function fillList(){ list.textContent = ''; const head = make('div', 'xhead', '', list); make('h2', '', T('Explore'), head); closer(head, 'Close the list', () => { turnOn(false); btn.focus({preventScroll:true}); });
    let was = ''; for (const e of EXPLORE) { if (e.group !== was) { was = e.group; make('h3', '', T(was), list); } const b = make('button', 'xitem', '', list); b.dataset.id = e.id; if (e.face) { const im = make('img', '', '', b); im.src = e.face; im.alt = ''; } else make('span', 'xicon', '➜', b).setAttribute('aria-hidden', true); const w = make('span', '', '', b); make('b', '', T(e.name), w); make('span', '', T(e.line), w); b.onclick = () => show(e); } }

  // ---------- the card ----------
  function fillCard(){ const e = open; card.textContent = ''; card.scrollTop = 0; closer(card, 'Close and go back to the story', () => hide(true)); const h = make('h2', '', T(e.name), card); h.id = 'xtitle'; h.tabIndex = -1; if (e.role) make('p', 'xrole', T(e.role), card);
    if (e.steps) { make('p', 'xsay', '', card).setAttribute('aria-live', 'polite'); const row = make('div', 'xsteps', '', card), back = make('button', 'xback', T('Back'), row); make('span', 'xcount', '', row); const next = make('button', 'xnext', T('Next step'), row); back.onclick = () => turnTo(step - 1); next.onclick = () => turnTo(step + 1);
      const key = make('p', 'xkey', '', card); KEY.filter(([c]) => e.steps.some(s => s.draw.some(d => c === 'dash' ? d.dash : d.color === c))).forEach(([c, w]) => { const k = make('span', '', '', key); make('i', c, '', k); k.append(T(w)); }); }
    for (const p of e.pics || []) { const f = make('figure', '', '', card), im = make('img', '', '', f); im.src = p.file; im.alt = T(p.alt); im.width = p.w; im.height = p.h; make('figcaption', '', T(p.when), f); }
    for (const t of e.text || []) make('p', '', T(t), card); if (e.note) make('p', 'xnote', T(e.note), card);
    const s = make('p', 'xsource', T('Sources') + ': ', card); e.sources.forEach((q, i) => { if (i) s.append(' · '); link(s, T(q[0]), q[1]); });
    for (const p of e.pics || []) { const c = make('p', 'xsource', T('Picture') + ', ' + T(p.when) + ': ', card); link(c, p.by === 'LOC' ? T('S. M. Prokudin-Gorskii, Library of Congress') : p.by, p.page); c.append(', '); if (p.terms) link(c, p.licence, p.terms); else c.append(T(p.licence)); c.append('. ' + T(p.cut ? 'Cropped and made smaller.' : 'Made smaller.')); }
    const foot = make('div', 'xfoot', '', card), n = EXPLORE.length, i = EXPLORE.indexOf(e); [['‹', -1, 'Previous'], [T('All'), 0], ['›', 1, 'Next']].forEach(([w, d, l]) => { const b = make('button', '', w, foot), to = EXPLORE[(i + d + n) % n]; if (l) b.setAttribute('aria-label', T(l) + ': ' + T(to.name)); b.onclick = () => { if (d) show(to); else { hide(true); const q = list.querySelector(`[data-id=${e.id}]`); if (q) q.focus({preventScroll:true}); } }; });
    return h; }
  function link(to, text, url){ const a = make('a', '', text, to); a.href = url; a.target = '_blank'; a.rel = 'noopener'; }

  // ---------- tactics ----------
  function sayStep(){ const s = open.steps[step], n = open.steps.length; card.querySelector('.xsay').textContent = T(s.say); card.querySelector('.xcount').textContent = `${step + 1} / ${n}`; card.querySelector('.xback').setAttribute('aria-disabled', step === 0); card.querySelector('.xnext').setAttribute('aria-disabled', step === n - 1);
    names.splice(0).forEach(k => k.el.remove()); for (const [x, z, word, color, up] of s.names) names.push({x, z, up:up || 2, el:make('span', 'xname ' + color, T(word), pins)}); }
  function turnTo(n, first){ n = clamp(n, 0, open.steps.length - 1); if (n === step && !first) return; const was = first ? null : open.steps[step], s = open.steps[n], now = performance.now(), on = was && n === step + 1 && !o.calm && sceneAt(was.when) === sceneAt(s.when); step = n;
    run = on ? {a:was.when, b:s.when, from:now} : null; seek(on ? was.when : s.when);   // within one scene the battle moves on to the next step; between scenes, and going back, it jumps
    ground.wipe(); open.steps.forEach((k, i) => { if (i > n || i < n && !k.stays) return; k.draw.forEach((d, j) => ground.draw(d, i < n, i === n && !o.calm ? now + 150 + j * 220 : undefined)); }); sayStep(); o.redraw(); if (!first) aim(); }
  const seek = t => { o.seek(t); held = o.clock(); };

  // ---------- camera: as near as everything that matters still fits in what the card leaves free ----------
  function aim(){ const e = open, cam = e.camera; let at = e.fit || e.steps.flatMap(s => s.names.map(q => [q[0], q[1], snowY(q[0], q[1]) + (q[4] || 2)]).concat(s.draw.flatMap(d => d.area || d.line || d.arrow))); const q = card.getBoundingClientRect(), low = sheet(), W = innerWidth, H = innerHeight, short = H < 480;
    const l = 24, r = low ? W - 24 : q.left - 20, t = short ? 62 : 84, b = low ? q.top - 16 : H - (short ? 66 : 130), P = at.map(([x, z, y]) => new THREE.Vector3(x, (y === undefined ? snowY(x, z) : y), z)), a = cam.turn * PI / 180, up = (innerWidth < innerHeight ? cam.tall : cam.up) || cam.up, look = new THREE.Vector3(Math.sin(a), -up, -Math.cos(a)).normalize(), right = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), top = right.clone().cross(look), k = Math.tan((W < H ? 53 : 34) * PI / 360), asp = W / H;
    const sx = x => (2 * x / W - 1) * k * asp, sy = y => (1 - 2 * y / H) * k, span = (ax, s0, s1) => { const lo = Math.max(...P.map(p => p.dot(ax) - s1 * p.dot(look))), hi = Math.min(...P.map(p => p.dot(ax) - s0 * p.dot(look))); return {depth:(hi - lo) / (s1 - s0), at:u => (lo + s1 * u + hi + s0 * u) / 2}; };
    const X = span(right, sx(l), sx(r)), Y = span(top, sy(b), sy(t)), u = Math.min(X.depth, Y.depth), pos = right.multiplyScalar(X.at(u)).add(top.multiplyScalar(Y.at(u))).add(look.clone().multiplyScalar(u)), mid = P.reduce((s, p) => s + p.y, 0) / P.length; o.goTo({pos:pos.clone(), tgt:look.clone().multiplyScalar((mid - pos.y) / look.y).add(pos)}); }

  // ---------- opening and closing ----------
  function show(e){ before = before || o.state(); if (!on) turnOn(true); o.setPlay(false); run = null; ground.wipe(); names.splice(0).forEach(k => k.el.remove()); open = e; step = 0; const h = fillCard(); layout(); if (e.steps) turnTo(0, true); else seek(e.at); aim(); o.redraw(); h.focus({preventScroll:true}); }
  function hide(back){ if (!open) return; const was = before; open = before = run = null; ground.wipe(); names.splice(0).forEach(k => k.el.remove()); card.textContent = ''; layout(); o.redraw(); if (back) o.restore(was); }   // back: the story goes on from where it was left. Not so when the viewer has already moved it on
  function turnOn(want){ if (!want) hide(true); on = want; if (on) { o.menu(false); fillList(); } layout(); }
  btn.hidden = false; btn.onclick = () => turnOn(!on); addEventListener('resize', () => { layout(); if (open) aim(); }); addEventListener('keydown', e => { if (e.key === 'Escape') open ? hide(true) : on && turnOn(false); });
  relabel.push(() => { btn.textContent = T('Explore'); list.setAttribute('aria-label', T('Explore')); if (on) fillList(); if (open) { fillCard(); if (open.steps) sayStep(); } });

  function tick(){ if (!open) return; const now = performance.now();   // once a frame, after the camera
    if (o.playing() || Math.abs(o.clock() - held) > .01) { hide(false); if (sheet()) turnOn(false); return; }
    if (run) { const u = clamp((now - run.from) / 1500, 0, 1), {a, b} = run; if (u >= 1) run = null; seek(lerp(a, b, u * u * (3 - 2 * u))); }
    if (ground.grow(now)) o.redraw(); if (!names.length) return;
    const taken = [card, $('bExplore'), $('bSound'), $('bLang'), document.querySelector('.top'), ...(sheet() ? [] : ['.clock', '.bar'].map(k => document.querySelector(k)))].map(e => e.getBoundingClientRect());
    for (const n of names) { v.set(n.x, snowY(n.x, n.z) + n.up, n.z).project(o.camera); const w = n.el.offsetWidth, h = n.el.offsetHeight, X = (v.x + 1) / 2 * innerWidth - w / 2, Y = (1 - v.y) / 2 * innerHeight - h / 2, free = ([x, y]) => v.z < 1 && x > 4 && y > 4 && x + w < innerWidth - 4 && y + h < innerHeight - 4 && !taken.some(r => x + w > r.left && x < r.right && y + h > r.top && y < r.bottom);
      const tries = [[0, -h / 2 - 16], [0, 0], [0, -h], [0, h], [-w / 2, 0], [w / 2, 0], [-w / 2, h], [w / 2, h], [0, -2 * h], [0, 2 * h]].map(([a, b]) => [X + a, Y + b]), put = tries.find(free), [x, y] = put || [X, Y]; n.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; n.el.classList.toggle('stem', put === tries[0]); n.el.style.visibility = put ? 'visible' : 'hidden'; if (put) taken.push({left:x, right:x + w, top:y, bottom:y + h}); } }
  return {tick, show, hide, turnOn, open:() => open, step:() => step, turnTo, drawn:ground.drawn, names}; }
