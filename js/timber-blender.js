// Log wall, towers, bridge, shields, ladders, tents and carts made in Blender (blender/timber.py), unpacked from textures/timber-model.js. Add ?timber=old to the address to see the earlier ones.
// If anything goes wrong here, works.js, town.js, siege.js and camp.js draw the earlier shapes instead. The wood picture is the stone thrower's.
'use strict';
let TIMBER_MADE = null;   // name of a piece -> its meshes, one for each material
async function loadTimber(engineLoad){
  if (/[?&]timber=old\b/.test(location.search)) return;
  await new Promise(done => { const s = document.createElement('script'); s.src = 'textures/timber-model.js'; s.onload = s.onerror = done; document.head.appendChild(s); });
  const D = window.TIMBER_MODEL; if (!D) { console.warn('Blender woodwork did not load'); return; } window.TIMBER_MODEL = null;
  try {
    await engineLoad; if (!ENGINE_MADE) throw new Error('no wood picture'); const {map, normalMap} = ENGINE_MADE;
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, made = {};
    const mats = {wood:winterMat({color:0xa08763, roughness:.88, map, normalMap, normalScale:new THREE.Vector2(1.2, 1.2), vertexColors:true}, {snow:.7, calm:true}), plain:winterMat({color:0xffffff, roughness:.95, side:THREE.DoubleSide, vertexColors:true}, {snow:.1}), felt:winterMat({color:0xffffff, roughness:.96, side:THREE.DoubleSide, vertexColors:true}, {snow:.45}), snow:MAT.snow, gold:MAT.gold};
    D.meshes.forEach(m => { const v = new Uint16Array(bytes(m.v)), n = m.n, g = new THREE.BufferGeometry();
      const put = (name, k0, size, f) => { const a = new Float32Array(n * size); for (let k = 0; k < size; k++) for (let i = 0, o = (k0 + k) * n; i < n; i++) a[i * size + k] = f(v[o + i], k); g.setAttribute(name, new THREE.BufferAttribute(a, size)); };
      put('position', 0, 3, (q, k) => m.lo[k] + q / 65528 * m.size[k]); put('normal', 3, 3, q => (q > 32767 ? q - 65536 : q) / 32512);
      if (v.length > 6 * n) put('color', 6, 3, q => (q / 65024) ** 2 * 1.6); if (m.uvlo) put('uv', 9, 2, (q, k) => m.uvlo[k] + q / 65520 * m.uvsize[k]);
      const ix = new Uint16Array(bytes(m.i)); for (let i = 1; i < ix.length; i++) ix[i] += ix[i - 1]; g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere();
      (made[m.part] = made[m.part] || []).push({geo:g, mat:mats[m.mat], kind:m.mat, far:null}); });
    for (const k in made) if (made[k + '~far']) made[k].forEach(p => { const f = made[k + '~far'].find(q => q.kind === p.kind); p.far = f ? f.geo : null; });
    for (const k of ['bayA', 'bayB', 'bayC', 'bayOpen', 'bayHole', 'bayEnd', 'wallLog', 'tower', 'gate', 'leaves', 'leavesOpen', 'bridge', 'shieldPlank0', 'shieldPlank1', 'shieldPlank2', 'shieldBar', 'shieldProp', 'shieldWheel', 'ladder', 'tentA', 'tentB', 'tentChief', 'cart', 'chestCart', 'standard']) if (!made[k]) throw new Error('no ' + k);
    made.wallLog[0].geo.scale(1 / 5.8, 1 / .185, 1 / .185); TIMBER_MADE = made;   // stretched like the drawn log, which is 1 long and 1 thick
  } catch (e) { console.warn('Blender woodwork skipped:', e.message); TIMBER_MADE = null; }
}
const sharedGeo = (geo, sphere) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.boundingSphere = sphere; return g; };   // the same points in memory, with its own outline
function mergedGeo(list, pick){   // many placed pieces into one
  const P = list.map(pick), count = P.reduce((s, g) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry(), ix = new Uint32Array(P.reduce((s, g) => s + g.index.count, 0));
  for (const k in P[0].attributes) { const size = P[0].attributes[k].itemSize, a = new Float32Array(count * size); let o = 0; P.forEach((g, i) => { const q = g.attributes[k].clone(); if (k === 'position') q.applyMatrix4(list[i].m); if (k === 'normal') q.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(list[i].m)); a.set(q.array, o); o += q.array.length; }); out.setAttribute(k, new THREE.BufferAttribute(a, size)); }
  let o = 0, base = 0; P.forEach(g => { const a = g.index.array; for (let i = 0; i < a.length; i++) ix[o++] = a[i] + base; base += g.attributes.position.count; }); out.setIndex(new THREE.BufferAttribute(ix, 1)); return out; }
function buildParts(scene, parts, name){   // parts: [{name, m, c, ord}]
  const small = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 500, sorts = new Map(), steps = parts.some(p => p.ord !== parts[0].ord), cell = p => steps ? '' : Math.floor(p.m.elements[12] / 45) + '|' + Math.floor(p.m.elements[14] / 45);
  parts.forEach(p => TIMBER_MADE[p.name].forEach(M => { const joined = p.name.startsWith('bay'), key = (joined ? 'wall' : p.name) + '-' + M.kind + '|' + cell(p); let s = sorts.get(key); if (!s) sorts.set(key, s = {joined, M, name:p.name, list:[]}); s.list.push({m:p.m, c:p.c, ord:p.ord, M}); }));
  sorts.forEach((s, key) => { const label = 'kit-' + name + key.split('|')[0], {M, name:p0} = s; let im, near, far;
    if (s.joined) { near = mergedGeo(s.list, p => p.M.geo); near.computeBoundingSphere(); far = mergedGeo(s.list, p => p.M.far || p.M.geo); far.boundingSphere = near.boundingSphere; im = new THREE.Mesh(near, M.mat); im.castShadow = im.receiveShadow = true; im.name = label; scene.add(im); }
    else { const b = new Bucket(M.geo, M.mat), box = new THREE.Box3(), v = new THREE.Vector3(); s.list.forEach(p => { b.m.push(p.m); b.c.push(M.kind === 'felt' ? p.c : 0xffffff); b.ord.push(p.ord); box.expandByPoint(v.copy(M.geo.boundingSphere.center).applyMatrix4(p.m)); });
      const ball = box.getBoundingSphere(new THREE.Sphere()); ball.radius += M.geo.boundingSphere.radius * 1.15; near = b.geo = sharedGeo(M.geo, ball); far = M.far && sharedGeo(M.far, ball); im = b.build(scene, label); im.frustumCulled = true; if (p0.startsWith('tent') && M.kind === 'plain') im.castShadow = false; }   // the ropes lie on the felt: their own shadows only break them into dots
    if (far) FARLOGS.push({im, near, simple:far, far:false, at:s.joined && !small ? 120 : 75}); });
}
