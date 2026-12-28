// Puts the model together, runs the clock, the camera and the buttons.
'use strict';
(function(){
const msg = document.getElementById('msg'), $ = id => document.getElementById(id);
if (!window.THREE || !THREE.OrbitControls) { msg.textContent = 'Could not load the 3D library. Check your connection and reload.'; return; }
const VIEWS = {
  hero: {name:'The Golden Gate', wide:{pos:[-123, 37, 75], tgt:[-32, 4, 9]}, tall:{pos:[-131, 46, 47], tgt:[-24, 7, 7]}},
  engine: {name:'Stone thrower', wide:{pos:[-99, 12, 46], tgt:[-70, 5.5, 25]}, tall:{pos:[-107, 17, 52], tgt:[-72, 6, 26]}},
  wall: {name:'Log wall and ditch', wide:{pos:[-45, 21, 58], tgt:[-6, 9, 31]}, tall:{pos:[-52, 24, 64], tgt:[-6, 9, 30]}},
  gate: {name:'Gate close up', wide:{pos:[-43, 17, 21], tgt:[-8, 13.5, 0]}, tall:{pos:[-55, 20, 24], tgt:[-8, 14, 0]}},
  town: {name:'Behind the wall', wide:{pos:[62, 30, -40], tgt:[14, 6, 4]}, tall:{pos:[72, 38, -46], tgt:[14, 7, 4]}},
  city: {name:'The whole city', wide:{pos:[-135, 215, 335], tgt:[158, -25, -28]}, tall:{pos:[-235, 400, 520], tgt:[132, -25, -20]}},
  cathedrals: {name:'The cathedrals', wide:{pos:[128, 38, 92], tgt:[206, 8, -22]}, tall:{pos:[112, 52, 116], tgt:[206, 8, -22]}},
  camp: {name:'The camp', wide:{pos:[-104, 27, 4], tgt:[-146, 1, -52]}, tall:{pos:[-98, 38, 14], tgt:[-144, 1, -50]}},
  over: {name:'Camp to city', wide:{pos:[-206, 40, 18], tgt:[-80, 0, -10]}, tall:{pos:[-214, 50, 10], tgt:[-90, 0, -12]}},
  north: {name:'Orinin Gate attack', wide:{pos:[-78, 19, -133], tgt:[-26, 0, -98]}, tall:{pos:[-92, 32, -138], tgt:[-28, 0, -99]}},
  volga: {name:'Volga Gate attack', wide:{pos:[88, 0, 192], tgt:[134, -20, 138]}, tall:{pos:[88, 10, 206], tgt:[133, -20, 138]}},
  river: {name:'From the Klyazma', wide:{pos:[92, 2, 214], tgt:[190, 2, 14]}, tall:{pos:[84, 14, 250], tgt:[186, 0, 20]}},
};
function init(){
  const stage = $('stage'), Q = location.search, renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'}), touch = matchMedia('(pointer: coarse)').matches, small = touch || Math.min(innerWidth, innerHeight) < 500, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75); renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.physicallyCorrectLights = false; stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x5d6480, 125, 900); scene.environment = makeEnv(renderer); makeSky(scene); const L = makeLights(scene, small);
  // ground worn by feet and sledges: the road, the town street, the engine, the fetching path
  const line = (z0, w, xa, xb) => (x, z) => x > xa && x < xb ? sstep(w, w * .4, Math.abs(z - z0)) : 0, spot = (cx, cz, R) => (x, z) => sstep(R, R * .35, Math.hypot(x - cx, z - cz));
  buildTerrain(scene, [line(0, 3.4, -176, 57), (x, z) => { if (x < 56 && Math.abs(z) < 40) return 0; let v = 0; for (const s of STREETS) { const d = lineDist(x, z, s.pts); v = Math.max(v, sstep(s.w + 1.2, s.w * .5, d)); } return v * .9; }, line(BREACH_Z, 4.2, -72, -36), spot(ENGINE.x, ENGINE.z, 10), (x, z) => x > 12.6 && x < 18 && Math.abs(z) < 60 ? .75 : 0, spot(-76, -28, 13), ...MANTLETS.map(m => spot(m.x - 1.5, m.z, 3)), ...CAMP.fires.map(f => spot(f.x, f.z, 4.5)), ...CAMP.lines.map(l => (x, z) => x > l.x0 - 2 && x < l.x1 + 2 ? sstep(4.5, 2, Math.abs(z - l.z)) * .8 : 0), spot(BATU.x, BATU.z + 11, 9), spot(ENGINE_N.x, ENGINE_N.z, 10), spot(ENGINE_S.x, ENGINE_S.z, 10), (x, z) => { const d = Math.max(Math.abs(x + 105.5) - 6, Math.abs(z - 47) - 41); return x < -95 && z > 2 ? sstep(2.6, .8, Math.abs(d)) * .8 : 0; }, spot(-141, 23, 14), spot(-141, 41, 14), spot(-59, -101, 9), spot(118, 155, 9), line(-10, 2.4, -160, -108)]);
  const kit = new Kit(); buildGate(scene, kit); buildWall(kit, scene); buildBridge(kit); SMOKES = buildTown(kit); buildTrees(kit); buildEngine(kit, ENGINE); buildSiegeProps(kit); const torches = makeTorches(scene, kit, CAMP.fires); kit.build(scene, 'front-');
  buildChurches(scene); const kits = {newTown:new Kit(true), middle:new Kit(true), east:new Kit(true), walls:new Kit(true), woods:new Kit(true)}; buildCityWalls(kits.walls); buildStoneworks(scene); const made = buildCityHouses(kits, SMOKES); buildSpur(kits.walls, SMOKES); const firs = buildWoods(kits.woods);
  for (const k in kits) kits[k].build(scene, k + '-'); mergeStatic(scene);
  for (const [E, n] of [[ENGINE_N, 'north'], [ENGINE_S, 'south']]) { const g = new THREE.Group(), k = new Kit(); g.name = 'engine-' + n; buildEngine(k, E, n === 'north' ? 9 : 10); k.build(g, 'engine-' + n + '-'); scene.add(g); } buildCamp(scene, SMOKES); buildSideProps(scene);
  { L.sun.castShadow = true; renderer.setRenderTarget(new THREE.WebGLRenderTarget(4, 4)); renderer.render(scene, new THREE.PerspectiveCamera(30, 1, 1, 10)); renderer.setRenderTarget(null); L.city.shadow.autoUpdate = false; }   // the city's own shadows are drawn once, before anything that moves is added
  const first = peopleList(), sets = [buildFigures(scene, first)], groups = crowdGroups(); groups.forEach(g => sets.push(buildFigures(scene, g.list, g))); const list = first.concat(...groups.map(g => g.list)), people = {count:list.length, sets, update(t){ for (const s of sets) s.update(t); }}, action = buildAction(scene, list), puffs = makePuffs(scene);

  const camera = new THREE.PerspectiveCamera(34, 1, 1.5, 2600); let look = null;
  try { look = makeLook(renderer, scene, camera); if (/[?&]plain\b/.test(Q)) look.set(false); } catch (e) { console.warn('film look off:', e.message); look = null; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputEncoding = THREE.sRGBEncoding; }
  const controls = new THREE.OrbitControls(camera, renderer.domElement); Object.assign(controls, {enableDamping:true, dampingFactor:.08, screenSpacePanning:false, minDistance:9, maxDistance:1600, maxPolarAngle:1.5, autoRotateSpeed:.4});
  const tall = () => innerWidth < innerHeight, V = k => { const v = VIEWS[k][tall() ? 'tall' : 'wide']; return {pos:new THREE.Vector3(...v.pos), tgt:new THREE.Vector3(...v.tgt)}; };
  camera.position.copy(V('hero').pos); controls.target.copy(V('hero').tgt); controls.update();
  let fly = null, spin = false, speed = 1, playing = !calm, clock = 12;
  { const m = Q.match(/[?&]t=([\d.]+)/); if (m) clock = +m[1]; const v = Q.match(/[?&]view=(\w+)/); if (v && VIEWS[v[1]]) { camera.position.copy(V(v[1]).pos); controls.target.copy(V(v[1]).tgt); } }
  const goTo = v => { if (calm) { camera.position.copy(v.pos); controls.target.copy(v.tgt); } else fly = {v, u:0, p0:camera.position.clone(), t0:controls.target.clone()}; };
  function fit(){ const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 53 : 34; camera.updateProjectionMatrix(); if (look) look.setSize(); }
  fit(); addEventListener('resize', fit);
  // buttons
  const bPlay = $('bPlay'), bRot = $('bRot'), bSpeed = $('bSpeed'), where = $('where'), chips = $('chips'), burger = $('burger'); const setPlay = v => { playing = v; bPlay.textContent = v ? 'Pause' : 'Play'; }; setPlay(playing);
  bPlay.onclick = () => setPlay(!playing); bRot.onclick = () => { spin = !spin; controls.autoRotate = spin; bRot.setAttribute('aria-pressed', spin); }; bSpeed.onclick = () => { speed = speed === 4 ? 1 : speed * 2; bSpeed.textContent = 'Speed ' + speed + '×'; };
  const setWhere = k => { chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k)); };
  $('bTop').onclick = () => { setWhere(null); const h = tall() ? 1520 : 850, x = (LAND.x0 + LAND.x1) / 2, z = (LAND.z0 + LAND.z1) / 2; goTo({pos:new THREE.Vector3(x, h, z + 1.5), tgt:new THREE.Vector3(x, 0, z)}); };   // north up, attackers on the left
  chips.innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}">${v.name}</button>`).join(''); setWhere('hero');
  const menu = open => { chips.hidden = !open; burger.setAttribute('aria-expanded', open); }; burger.onclick = () => menu(chips.hidden); addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  document.addEventListener('pointerdown', e => { if (!chips.hidden && !chips.contains(e.target) && !burger.contains(e.target)) menu(false); });
  chips.onclick = e => { const b = e.target.closest('button'); if (b) { setWhere(b.dataset.v); goTo(V(b.dataset.v)); menu(false); } };
  renderer.domElement.addEventListener('pointerdown', () => { fly = null; $('hint').classList.add('gone'); }); renderer.domElement.addEventListener('wheel', () => { fly = null; }, {passive:true}); setTimeout(() => $('hint').classList.add('gone'), 8000);
  // quality steps down by itself when frames are slow
  let slow = 0, level = 0; const STEPS = [() => look && look.ao(false), () => { ratio = Math.min(ratio, 1); renderer.setPixelRatio(ratio); fit(); }, () => { L.sun.shadow.mapSize.set(1024, 512); if (L.sun.shadow.map) { L.sun.shadow.map.dispose(); L.sun.shadow.map = null; } }, () => look && look.set(false)];
  const fixed = /[?&]fixed\b/.test(Q);   // for measuring: keep full quality
  function set(t){ clock = ((t % LOOP) + LOOP) % LOOP; people.update(clock); action.update(clock); torches.update(clock); puffs.update(clock); const f = clamp(Math.min(clock, LOOP - clock) / .9, 0, 1).toFixed(2); if (stage.style.opacity !== f) stage.style.opacity = f; }   // dips to dark where the stretch repeats
  function draw(dt){ const p = camera.position, q = controls.target, dist = p.distanceTo(q); L.follow(q, dist); scene.fog.near = 125 + Math.max(0, dist - 135); scene.fog.far = scene.fog.near + 600; if (look) look.render(dt); else renderer.render(scene, camera); }
  let last = performance.now(), dirty = true;
  function frame(){ requestAnimationFrame(frame); const now = performance.now(), raw = (now - last) / 1000, dt = Math.min(.1, raw); last = now; if (document.hidden || window.__hold) return;
    if (raw < .5) { slow = raw > .026 ? slow + raw : Math.max(0, slow - raw * .7); if (!fixed && slow > 2.5 && level < STEPS.length) { STEPS[level++](); slow = 0; } }
    if (playing) set(clock + dt * speed); else if (dirty) set(clock); dirty = false;
    if (fly) { fly.u = Math.min(1, fly.u + dt / 1.6); const k = smooth(fly.u); camera.position.lerpVectors(fly.p0, fly.v.pos, k); controls.target.lerpVectors(fly.t0, fly.v.tgt, k); if (fly.u >= 1) fly = null; }
    controls.update(); const p = camera.position, g = p.x > LAND.x0 && p.x < LAND.x1 && p.z > LAND.z0 && p.z < LAND.z1 ? groundY(p.x, p.z) + 1.2 : LAND.base + 1; if (p.y < g) p.y = g; draw(dt); }
  set(clock); draw(0); msg.remove(); frame();
  window.__v = {first, groups, action, made, firs, renderer, scene, camera, controls, people, list, look, L, set, draw, VIEWS, level:() => level, clock:() => clock, info:() => renderer.info};
}
try { init(); } catch (e) { console.error(e); msg.textContent = '3D view could not start on this device: ' + e.message; }
})();
