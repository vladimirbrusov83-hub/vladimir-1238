// The rope-pulled stone thrower made in Blender (blender/engine.py), unpacked from textures/engine-model.js. Add ?engine=old to the address to see the earlier one.
// If anything goes wrong here, buildEngine() in siege.js draws the earlier machine instead.
'use strict';
let ENGINE_MADE = null;
async function loadEngine(){
  if (/[?&]engine=old\b/.test(location.search)) return;
  const small = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 500;
  await new Promise(done => { const s = document.createElement('script'); s.src = `textures/engine-model${small ? '-small' : ''}.js`; s.onload = s.onerror = done; document.head.appendChild(s); });
  const D = window.ENGINE_MODEL; if (!D) { console.warn('Blender stone thrower did not load'); return; } window.ENGINE_MODEL = null;
  try {
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
    const pic = async (src, colour, wrap) => { const i = new Image(); i.src = src; await i.decode(); const t = new THREE.Texture(i); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (colour) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true; return t; };
    const [map, normalMap, aoMap] = await Promise.all([pic(D.col, true, true), pic(D.nrm, false, true), pic(D.ao, false, false)]), ao = {vertexColors:true, aoMap, aoMapIntensity:.9};
    const mats = {wood:winterMat({color:0xa08763, roughness:.88, map, normalMap, normalScale:new THREE.Vector2(1.2, 1.2), ...ao}, {snow:.55}), plain:winterMat({color:0xffffff, roughness:.95, side:THREE.DoubleSide, ...ao}, {snow:.12}), rock:winterMat({color:0xffffff, roughness:.95, ...ao}, {snow:.8, rock:true})};
    const bare = {wood:winterMat({color:0xa08763, roughness:.88, map, normalMap, normalScale:new THREE.Vector2(1.2, 1.2), ...ao}, {}), plain:winterMat({color:0xffffff, roughness:.95, side:THREE.DoubleSide, ...ao}, {})};   // the arm and the pouch swing, so no snow settles on them
    const made = {frame:[], beam:[], pouch:[], heap:[], boulder:[]};
    D.meshes.forEach(m => { const v = new Uint16Array(bytes(m.v)), n = m.n, g = new THREE.BufferGeometry();
      const put = (name, k0, size, f) => { const a = new Float32Array(n * size); for (let k = 0; k < size; k++) for (let i = 0, o = (k0 + k) * n; i < n; i++) a[i * size + k] = f(v[o + i], k); g.setAttribute(name, new THREE.BufferAttribute(a, size)); };
      put('position', 0, 3, (q, k) => m.lo[k] + q / 65535 * m.size[k]); put('normal', 3, 3, q => (q > 32767 ? q - 65536 : q) / 32767); put('uv', 6, 2, (q, k) => m.uvlo[k] + q / 65535 * m.uvsize[k]); put('uv2', 8, 2, q => q / 65535); put('color', 10, 3, q => q / 40000);
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(m.i)), 1)); made[m.part].push({geo:g, mat:(m.part === 'beam' || m.part === 'pouch' ? bare : mats)[m.mat], steps:m.steps, name:'engine-' + m.part + '-' + m.mat}); });
    for (const k in made) if (!made[k].length) throw new Error('no ' + k);
    made.stone = paint(made.boulder[0].geo.clone(), () => 1); made.map = map; made.normalMap = normalMap; ENGINE_MADE = made;
  } catch (e) { console.warn('Blender stone thrower skipped:', e.message); ENGINE_MADE = null; }
}
function placeEngineModel(scene, E, n, prog){   // the frame goes up from the ground like the drawn one: its triangles are stored in building order, and a stage shows the first so many of them
  const g = new THREE.Group(), pieces = [], y0 = groundY(E.x, E.z), put = (to, p, moving) => { const o = new THREE.Mesh(p.geo.clone(), p.mat); o.castShadow = o.receiveShadow = true; o.name = p.name; if (moving) o.userData.moving = true; to.add(o); return o; };   // clone: each machine is built at its own pace
  g.name = 'engine-' + n; g.position.set(E.x, y0, E.z); g.rotation.y = -E.aim; scene.add(g);
  ENGINE_MADE.frame.forEach(p => pieces.push({o:put(g, p), steps:p.steps}));
  const h = E.w(-8.6, 0, 5.2), heap = new THREE.Group(); heap.position.set(-8.6, groundY(h[0], h[2]) - y0, 5.2); g.add(heap); ENGINE_MADE.heap.forEach(p => pieces.push({o:put(heap, p), steps:p.steps}));
  const arm = new THREE.Group(), pouch = new THREE.Group(); arm.position.y = E.axle; ENGINE_MADE.beam.forEach(p => put(arm, p, true)); ENGINE_MADE.pouch.forEach(p => put(pouch, p, true)); arm.visible = pouch.visible = false; g.add(arm, pouch);
  E.pose = (s, ready, full) => { arm.visible = pouch.visible = ready; if (!ready) return; arm.rotation.z = -s.a; pouch.position.set(s.pouch[0], s.pouch[1], 0); pouch.rotation.z = Math.atan2(s.pouch[0] - s.tip[0], s.tip[1] - s.pouch[1]); pouch.scale.z = full ? 1 : .5; };   // an empty pouch hangs half closed
  const st = {name:g.name, g, prog, u:-1, set(t){ const u = clamp(prog(t), 0, 1); if (u === st.u) return; st.u = u; g.visible = u > 0; pieces.forEach(({o, steps}) => { let c = 0; for (const [at, end] of steps) { if (at > u) break; c = end; } o.geometry.setDrawRange(0, c); o.visible = c > 0; }); }};
  STAGES.push(st);
}
