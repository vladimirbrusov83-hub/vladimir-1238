// Puts the model together, runs the clock, the camera and the buttons.
'use strict';
(function(){
const msg = document.getElementById('msg'), $ = id => document.getElementById(id);
if (!window.THREE || !THREE.OrbitControls) { delete msg.dataset.t; msg.textContent = T('Could not load the 3D library. Check your connection and reload.'); return; }
const VIEWS = {
  hero: {name:'The Golden Gate', wide:{pos:[-123, 37, 75], tgt:[-32, 4, 9]}, tall:{pos:[-131, 46, 47], tgt:[-24, 7, 7]}},
  engine: {name:'Stone thrower', wide:{pos:[-99, 12, 46], tgt:[-70, 5.5, 25]}, tall:{pos:[-107, 17, 52], tgt:[-72, 6, 26]}},
  wall: {name:'Log wall and ditch', wide:{pos:[-45, 21, 58], tgt:[-6, 9, 31]}, tall:{pos:[-52, 24, 64], tgt:[-6, 9, 30]}},
  gate: {name:'Gate close up', wide:{pos:[-43, 17, 21], tgt:[-8, 13.5, 0]}, tall:{pos:[-55, 20, 24], tgt:[-8, 14, 0]}},
  town: {name:'Behind the wall', wide:{pos:[62, 30, -40], tgt:[14, 6, 4]}, tall:{pos:[72, 38, -46], tgt:[14, 7, 4]}},
  city: {name:'The whole city', wide:{pos:[-135, 215, 335], tgt:[158, -25, -28]}, tall:{pos:[-235, 400, 520], tgt:[132, -25, -20]}},
  cathedrals: {name:'The cathedrals', wide:{pos:[128, 38, 92], tgt:[206, 8, -22]}, tall:{pos:[112, 52, 116], tgt:[206, 8, -22]}},
  arrival: {name:'The arrival', wide:{pos:[-170, 36, 64], tgt:[-66, 1, 3]}, tall:{pos:[-168, 46, 40], tgt:[-62, 2, 0]}, hide:true},
  ride: {name:'The ride to Suzdal', wide:{pos:[-52, 36, 34], tgt:[-124, -2, -44]}, tall:{pos:[-50, 50, 34], tgt:[-118, 0, -42]}, hide:true},
  works: {name:'Building the machines', wide:{pos:[-117, 25, 63], tgt:[-66, 1, 8]}, tall:{pos:[-122, 36, 56], tgt:[-68, 1, 14]}, hide:true},
  night: {name:'The fence at night', wide:{pos:[-122, 42, 70], tgt:[-42, 2, -4]}, tall:{pos:[-136, 58, 62], tgt:[-44, 2, 2]}, hide:true},
  breach: {name:'The breach', wide:{pos:[-58, 32, 68], tgt:[-6, 4, 30]}, tall:{pos:[-66, 40, 78], tgt:[-6, 5, 30]}},
  inner: {name:'Inside the breach', wide:{pos:[33, 16, 17], tgt:[10, 3, 34]}, tall:{pos:[37, 22, 15], tgt:[11, 3, 33]}},
  street: {name:'The street fight', wide:{pos:[56, 16, 3], tgt:[22, 0, 0]}, tall:{pos:[66, 24, -1], tgt:[24, 0, 0]}},
  end: {name:'The end', wide:{pos:[-150, 62, 112], tgt:[36, 0, -18]}, tall:{pos:[-190, 105, 130], tgt:[30, 0, -14]}, hide:true},
  camp: {name:'The camp', wide:{pos:[-104, 27, 4], tgt:[-146, 1, -52]}, tall:{pos:[-98, 38, 14], tgt:[-144, 1, -50]}},
  over: {name:'Camp to city', wide:{pos:[-206, 40, 18], tgt:[-80, 0, -10]}, tall:{pos:[-214, 50, 10], tgt:[-90, 0, -12]}},
  north: {name:'Orinin Gate attack', wide:{pos:[-78, 19, -133], tgt:[-26, 0, -98]}, tall:{pos:[-92, 32, -138], tgt:[-28, 0, -99]}},
  volga: {name:'Volga Gate attack', wide:{pos:[88, 0, 192], tgt:[134, -20, 138]}, tall:{pos:[88, 10, 206], tgt:[133, -20, 138]}},
  river: {name:'From the Klyazma', wide:{pos:[92, 2, 214], tgt:[190, 2, 14]}, tall:{pos:[84, 14, 250], tgt:[186, 0, 20]}},
};
function init(){
  const stage = $('stage'), Q = location.search, renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'}), touch = matchMedia('(pointer: coarse)').matches, small = touch || Math.min(innerWidth, innerHeight) < 500, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75); renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.physicallyCorrectLights = false; stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x5d6480, 125, 900); loadPhotos(renderer, small); const envs = {day:makeEnv(renderer, LIGHTS.day), dawn:makeEnv(renderer, LIGHTS.dawn), night:makeEnv(renderer, LIGHTS.moon)}; scene.environment = envs.dawn; const sky = makeSky(scene); const L = makeLights(scene, small);
  // ground worn by feet and sledges: the road, the town street, the engine, the fetching path
  const line = (z0, w, xa, xb) => (x, z) => x > xa && x < xb ? sstep(w, w * .4, Math.abs(z - z0)) : 0, spot = (cx, cz, R) => (x, z) => sstep(R, R * .35, Math.hypot(x - cx, z - cz));
  const lane = (x, z) => x > 12.6 && x < 18 && Math.abs(z) < 60 ? .75 : 0;
  buildTerrain(scene, [line(0, 3.4, -176, 57), lane, (x, z) => { if (x < 56 && Math.abs(z) < 40) return 0; let v = 0; for (const s of STREETS) { const d = lineDist(x, z, s.pts); v = Math.max(v, sstep(s.w + 1.2, s.w * .5, d)); } return v * .9; }], [line(BREACH_Z, 4.2, -72, -36), spot(ENGINE.x, ENGINE.z, 10), spot(-76, -28, 13), ...MANTLETS.map(m => spot(m.x - 1.5, m.z, 3)), ...CAMP.fires.map(f => spot(f.x, f.z, 4.5)), ...CAMP.lines.map(l => (x, z) => x > l.x0 - 2 && x < l.x1 + 2 ? sstep(4.5, 2, Math.abs(z - l.z)) * .8 : 0), spot(BATU.x, BATU.z + 11, 9), spot(ENGINE_N.x, ENGINE_N.z, 10), spot(ENGINE_S.x, ENGINE_S.z, 10), (x, z) => { const d = Math.max(Math.abs(x + 105.5) - 6, Math.abs(z - 47) - 41); return x < -95 && z > 2 ? sstep(2.6, .8, Math.abs(d)) * .8 : 0; }, spot(-141, 23, 14), spot(-141, 41, 14), spot(-59, -101, 9), spot(118, 155, 9), line(-10, 2.4, -160, -108)]);
  const kit = new Kit(); buildGate(scene, kit); buildWall(kit, scene); buildBridge(kit); SMOKES = buildTown(kit); buildTrees(kit, scene); buildSiegeProps(scene);
  buildChurches(scene); const kits = {newTown:new Kit(true), middle:new Kit(true), east:new Kit(true), walls:new Kit(true), woods:new Kit(true)}; buildCityWalls(kits.walls); buildStoneworks(scene); const made = buildCityHouses(kits, SMOKES); buildSpur(kits.walls, SMOKES); const firs = buildWoods(kits.woods); const smokesAt = SMOKES.length;
  for (const k in kits) kits[k].build(scene, k + '-'); mergeStatic(scene);
  [[ENGINE, 'main', 8], [ENGINE_N, 'north', 9], [ENGINE_S, 'south', 10]].forEach(([E, n, seed], i) => { const g0 = groundY(E.x, E.z); staging(scene, 'engine-' + n, ramp(S3 + 1.5 + i * 3, S3 + 21 + i * 3), k => buildEngine(k, E, seed), (x, y, z) => Math.hypot(x - E.w(-8.6, 0, 5.2)[0], z - E.w(-8.6, 0, 5.2)[2]) < 1.6 ? .97 : clamp(.04 + (y - g0) / 6, .02, 1)); });
  buildCamp(scene, SMOKES); buildSideProps(scene); buildTyn(scene); planFires(made); const glow = burnCathedral(scene); const torches = makeTorches(scene, kit, CAMP.fires); kit.build(scene, 'front-');
  L.city.shadow.autoUpdate = false;
  const first = peopleList(), sets = [buildFigures(scene, first)], groups = crowdGroups(); fightItOut(first, first.nDef, groups); if (small) lighter(groups); groups.forEach(g => sets.push(buildFigures(scene, g.list, g))); const list = first.concat(...groups.map(g => g.list)), people = {count:list.length, sets, update(t){ for (const s of sets) s.update(t); }}, action = buildAction(scene, list), camera = new THREE.PerspectiveCamera(34, 1, 1.5, 2600), breathing = {on:true}, puffs = makePuffs(scene, breathOf(sets, camera.position, breathing)), _lit = breathing.lit = puffs.lit, snow = makeSnow(scene, small), fires = makeFires(scene);
  // the city's own shadows are drawn only when the sun has moved or something has been built, and never include people
  const bakeTo = new THREE.WebGLRenderTarget(4, 4), bakeCam = new THREE.PerspectiveCamera(30, 1, 1, 10), movers = []; bakeCam.position.set(0, 900, 0); bakeCam.updateMatrixWorld(); scene.traverse(o => { if (o.userData.moving) movers.push(o); }); let baked = '', bakes = 0;
  function bake(){ movers.forEach(m => { m.castShadow = false; }); L.sun.shadow.autoUpdate = false; L.city.shadow.needsUpdate = true; const rt = renderer.getRenderTarget(); renderer.setRenderTarget(bakeTo); renderer.render(scene, bakeCam); renderer.setRenderTarget(rt); L.sun.shadow.autoUpdate = true; movers.forEach(m => { m.castShadow = true; }); bakes++; }
  const mats = new Map(); scene.traverse(o => { const m = o.material; if (m && m.envMapIntensity !== undefined && !mats.has(m)) mats.set(m, m.envMapIntensity); });
  let lightDir = '';
  function light(t){ const l = lightAt(t); if (l.key !== lightDir) { L.turn(l.dir); lightDir = l.key; } L.sun.intensity = l.sun; L.sun.color.copy(l.sunC); L.city.color.copy(l.sunC); L.hemi.intensity = l.hemi; L.hemi.color.copy(l.sky); L.hemi.groundColor.copy(l.gnd); L.fill.intensity = l.fill; scene.fog.color.copy(l.fog); const hazy = snowAt(t); l.stars *= 1 - .75 * hazy; setSky(sky.material.uniforms, l);
    const e = envs[l.envKind]; if (scene.environment !== e) scene.environment = e; const k = l.envKind === 'night' ? l.env * 5 : l.env; mats.forEach((b, m) => { m.envMapIntensity = b * k; }); const g = clamp(.10 + l.env * .9, 0, 1); puffs.lit.set(g, g * (l.stars > .5 ? 1.05 : 1), g * (l.stars > .5 ? 1.25 : 1)); return l; }

  let look = null;
  try { look = makeLook(renderer, scene, camera, small); if (/[?&]plain\b/.test(Q)) look.set(false); } catch (e) { console.warn('film look off:', e.message); look = null; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputEncoding = THREE.sRGBEncoding; }
  const controls = new THREE.OrbitControls(camera, renderer.domElement); Object.assign(controls, {enableDamping:true, dampingFactor:.08, screenSpacePanning:false, minDistance:9, maxDistance:1600, maxPolarAngle:1.5, autoRotateSpeed:.4});
  const tall = () => innerWidth < innerHeight, V = k => { const v = VIEWS[k][tall() ? 'tall' : 'wide']; return {pos:new THREE.Vector3(...v.pos), tgt:new THREE.Vector3(...v.tgt)}; };
  camera.position.copy(V('hero').pos); controls.target.copy(V('hero').tgt); controls.update();
  let fly = null, spin = false, speed = 1, playing = !calm, clock = calm ? S5 + 34 : 0;
  { const m = Q.match(/[?&]t=([\d.]+)/); if (m) clock = +m[1]; const v = Q.match(/[?&]view=(\w+)/); if (v && VIEWS[v[1]]) { camera.position.copy(V(v[1]).pos); controls.target.copy(V(v[1]).tgt); } }
  let guided = true, tour = false; const cam = {pos:new THREE.Vector3(), tgt:new THREE.Vector3()}; const goTo = v => { if (calm) { camera.position.copy(v.pos); controls.target.copy(v.tgt); } else fly = {v, u:0, p0:camera.position.clone(), t0:controls.target.clone()}; };
  function fit(){ const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 53 : 34; camera.updateProjectionMatrix(); if (look) look.setSize(); }
  fit(); addEventListener('resize', fit);
  // buttons
  const bPlay = $('bPlay'), bRot = $('bRot'), bSpeed = $('bSpeed'), where = $('where'), chips = $('chips'), burger = $('burger'); const setPlay = v => { playing = v; bPlay.textContent = T(v ? 'Pause' : clock >= END ? 'Replay' : 'Play'); }; setPlay(playing);
  bPlay.onclick = () => { if (!playing && clock >= END) { set(0); if (guided) goTo(V(SCENES[0].view)); } setPlay(!playing); }; bRot.onclick = () => { setTour(false); spin = !spin; controls.autoRotate = spin; bRot.setAttribute('aria-pressed', spin); }; const speedText = () => { bSpeed.innerHTML = `<span>${T('Speed')} </span>${speed}×`; bSpeed.setAttribute('aria-label', `${T('Speed')} ${speed}×`); }; bSpeed.onclick = () => { speed = speed === 4 ? 1 : speed * 2; speedText(); };
  const bTour = $('bTour'); function setTour(v){ if (v === tour) return; tour = v; bTour.setAttribute('aria-pressed', v); if (v) { fly = null; $('hint').classList.add('gone'); spin = false; controls.autoRotate = false; bRot.setAttribute('aria-pressed', false); guided = true; setWhere(null); from = {p:camera.position.clone(), q:controls.target.clone(), u:calm ? 1 : 0}; if (clock >= END) set(0); if (!playing) setPlay(true); dirty = true; } } let from = null; bTour.onclick = () => setTour(!tour);
  const sound = soundButton($('bSound'), camera);
  const setWhere = k => { chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k)); };
  $('bTop').onclick = () => { setTour(false); setWhere(null); guided = false; const h = tall() ? 1520 : 850, x = (LAND.x0 + LAND.x1) / 2, z = (LAND.z0 + LAND.z1) / 2; goTo({pos:new THREE.Vector3(x, h, z + 1.5), tgt:new THREE.Vector3(x, 0, z)}); };   // north up, attackers on the left
  const menuText = () => { const now = chips.querySelector('[aria-pressed=true]'), k = now && now.dataset.v; chips.innerHTML = Object.entries(VIEWS).filter(([, v]) => !v.hide).map(([k, v]) => `<button data-v="${k}">${T(v.name)}</button>`).join('') + `<p class="about">${T('Dates follow the Laurentian Chronicle. Other sources differ on the day the city fell: Friday 5, Sunday 7 or Monday 8 February. The figures are representative; the real numbers are not known.')} ${T('Tap any place to move the camera there and see its name.')}</p>`; setWhere(k); }; menuText();
  const menu = open => { chips.hidden = !open; burger.setAttribute('aria-expanded', open); }; burger.onclick = () => menu(chips.hidden); addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  document.addEventListener('pointerdown', e => { if (!chips.hidden && !chips.contains(e.target) && !burger.contains(e.target)) menu(false); });
  chips.onclick = e => { const b = e.target.closest('button'); if (b) { setTour(false); guided = false; setWhere(b.dataset.v); goTo(V(b.dataset.v)); menu(false); } };
  // a drag, a pinch or the wheel takes the camera; a tap sends it to the spot and shows the name
  const el = renderer.domElement, tag = $('tag'), down = new Map(); let moved = false, named = null, namedAt = 0, nameOff = 0; const take = () => { fly = null; guided = false; setTour(false); $('hint').classList.add('gone'); }, nameAt = makeNamer(sets, camera, () => el.clientHeight);
  el.addEventListener('pointerdown', e => { if (!down.size) moved = false; down.set(e.pointerId, [e.clientX, e.clientY]); if (down.size > 1) { moved = true; take(); } });
  addEventListener('pointermove', e => { const q = down.get(e.pointerId); if (q && !moved && Math.hypot(e.clientX - q[0], e.clientY - q[1]) > 6) { moved = true; take(); } });
  addEventListener('pointercancel', e => down.delete(e.pointerId)); addEventListener('pointerup', e => { if (!down.delete(e.pointerId) || moved || e.button > 0) return; const r = el.getBoundingClientRect(); namedAt = clock; named = nameAt((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2, clock); nameOff = performance.now() + 6000; if (nameAt.spot) { const v = nameAt.stand(nameAt.spot, clock, tall() ? 1.15 : 1); take(); setWhere(null); goTo(v); } tag.hidden = !named; if (named) { tag.textContent = T(named.name); $('hint').classList.add('gone'); placeTag(); } });
  const tp = new THREE.Vector3(); function placeTag(){ if (!named) return; if (performance.now() > nameOff || Math.abs(clock - namedAt) > 19 || dragging) { named = null; tag.hidden = true; return; } if (named.M) { named.x = named.M[named.j + 12]; named.y = named.M[named.j + 13] + named.up + 1.2; named.z = named.M[named.j + 14]; } tp.set(named.x, named.y, named.z).project(camera); const w = tag.offsetWidth / 2 + 8, x = clamp((tp.x + 1) / 2 * innerWidth, w, innerWidth - w), y = clamp((1 - tp.y) / 2 * innerHeight - 14, 110, innerHeight - 190); tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; }
  el.addEventListener('wheel', take, {passive:true}); setTimeout(() => $('hint').classList.add('gone'), 8000);
  // quality steps down by itself when frames are slow
  let slow = 0, level = 0; const STEPS = [() => { snow.thin(); breathing.on = false; }, () => look && look.ao(false), () => { ratio = Math.min(ratio, 1); renderer.setPixelRatio(ratio); fit(); }, () => { L.sun.shadow.mapSize.set(1024, 512); if (L.sun.shadow.map) { L.sun.shadow.map.dispose(); L.sun.shadow.map = null; } }, () => look && look.set(false)];
  const fixed = /[?&]fixed\b/.test(Q);   // for measuring: keep full quality
  // the time bar: six scenes, drag to any moment
  const bar = $('time'), marks = $('marks'), dateEl = $('date'), beatEl = $('beat'), whyEl = $('why'); bar.max = END; marks.innerHTML = SCENES.map((s, i) => `<button data-s="${i}" style="left:${(s.t / END * 100).toFixed(2)}%">${i + 1}</button>`).join(''); const tabs = [...marks.children]; let sceneNow = -1, dragging = false, beatNow = null;
  const sceneText = () => { const s = SCENES[sceneNow]; dateEl.textContent = T(s.date); bar.setAttribute('aria-valuetext', T(s.name) + ', ' + T(s.date)); };
  relabel.push(() => { setPlay(playing); speedText(); menuText(); tabs.forEach((q, i) => { const s = SCENES[i]; q.setAttribute('aria-label', `${T('Scene')} ${i + 1}: ${T(s.name)}, ${T(s.date)}`); q.title = T(s.name); }); if (sceneNow >= 0) { sceneText(); beatNow = null; show(); } if (named) tag.textContent = T(named.name); });
  function show(){ const k = sceneAt(clock), b = beatAt(clock); if (!dragging) bar.value = clock; bar.style.setProperty('--p', (clock / END * 100).toFixed(2) + '%'); if (b !== beatNow) { beatNow = b; beatEl.textContent = T(b[1]); whyEl.textContent = T(b[2]); }
    if (k !== sceneNow) { if (sceneNow >= 0 && playing && guided && !tour && !dragging && k === sceneNow + 1) goTo(V(SCENES[k].view)); sceneNow = k; sceneText(); tabs.forEach((q, i) => q.setAttribute('aria-pressed', i === k)); } }
  bar.addEventListener('input', () => { dragging = true; set(+bar.value); dirty = true; if (!playing) setPlay(false); }); bar.addEventListener('change', () => { dragging = false; });
  marks.onclick = e => { const b = e.target.closest('button'); if (!b) return; nameOff = 0; const s = SCENES[+b.dataset.s]; guided = true; set(s.t + (s.t ? .9 : 0)); dirty = true; setWhere(null); if (!tour) goTo(V(s.view)); if (!calm && !playing) setPlay(true); };
  function set(t){ clock = clamp(t, 0, END); TROD.value = trodAt(clock); setGate(clock); STAGES.forEach(s => s.set(clock)); const l = light(clock), key = l.key + '|' + STAGES.map(s => Math.floor(s.u * 4)).join(); if (key !== baked) { baked = key; bake(); }
    people.update(clock); action.update(clock); glow(clock); const dark = clamp(1 - l.sun * 1.1, 0, 1) * clamp((l.zen[2] < .05 ? 1 : l.stars * 4), 0, 1); torches.update(clock, dark); fires.update(clock, dark); snow.set(clock, clamp(.10 + l.env * .9, 0, 1), l.stars); puffs.update(clock); show(); }
  function draw(dt){ const p = camera.position, q = controls.target, dist = p.distanceTo(q); L.follow(q, dist); scene.fog.near = 125 + Math.max(0, dist - 135); scene.fog.far = scene.fog.near + 600; snow.look(renderer, camera, q, dist); if (look) look.render(dt); else renderer.render(scene, camera); }
  let last = performance.now(), dirty = true, lost = false;
  function frame(){ requestAnimationFrame(frame); const now = performance.now(), raw = (now - last) / 1000, dt = Math.min(.1, raw); last = now; if (document.hidden || window.__hold || lost) return; sound.tick(clock, playing);
    if (raw < .5) { slow = raw > .026 ? slow + raw : Math.max(0, slow - raw * .7); if (!fixed && slow > 2.5 && level < STEPS.length) { STEPS[level++](); slow = 0; } }
    if (playing) { set(clock + dt * speed); if (clock >= END) setPlay(false); } else if (dirty) set(clock); dirty = false;
    if (tour) { tourAt(clock, tall(), calm, cam, innerHeight <= 480 && innerWidth > innerHeight); if (from && from.u < 1) { from.u = Math.min(1, from.u + dt / 1.8); const k = smooth(from.u); cam.pos.lerpVectors(from.p, cam.pos, k); cam.tgt.lerpVectors(from.q, cam.tgt, k); } camera.position.copy(cam.pos); controls.target.copy(cam.tgt); }
    if (fly) { fly.u = Math.min(1, fly.u + dt / (fly.v.T || 1.6)); const k = smooth(fly.u); camera.position.lerpVectors(fly.p0, fly.v.pos, k); camera.position.y += Math.sin(k * PI) * (fly.v.lift || 0); controls.target.lerpVectors(fly.t0, fly.v.tgt, k); if (fly.u >= 1) fly = null; }
    controls.update(); const p = camera.position, g = p.x > LAND.x0 && p.x < LAND.x1 && p.z > LAND.z0 && p.z < LAND.z1 ? groundY(p.x, p.z) + 1.2 : LAND.base + 1; if (p.y < g) p.y = g; placeTag(); draw(dt); }
  if (!/[?&]view=/.test(Q)) { const v = V(calm ? 'breach' : 'arrival'); camera.position.copy(v.pos); controls.target.copy(v.tgt); controls.update(); } setWhere(null); set(clock); draw(0); delete msg.dataset.t; relabel.forEach(f => f()); msg.remove();
  // phones may take the graphics away while the page is in the background: draw everything again when they give it back
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; document.body.appendChild(msg); msg.textContent = T('The 3D view stopped. Reload the page to start again.'); }); renderer.domElement.addEventListener('webglcontextrestored', () => { const q = new URLSearchParams(location.search); q.set('t', clock.toFixed(1)); q.set('lang', LANG); location.search = q; }); frame();
  window.__v = {snow, fires, puffs, sound, sets, nameAt, tour:() => tour, bakes:() => bakes, bake, torches, first, groups, action, made, firs, renderer, scene, camera, controls, people, list, look, L, set, draw, VIEWS, level:() => level, clock:() => clock, info:() => renderer.info};
}
try { init(); } catch (e) { console.error(e); delete msg.dataset.t; msg.textContent = T('3D view could not start on this device: ') + e.message; }
})();
