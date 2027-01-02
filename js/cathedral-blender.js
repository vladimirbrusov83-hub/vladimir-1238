// The Dormition Cathedral made in Blender (blender/cathedral.py), unpacked from textures/cathedral-model.js. Add ?cathedral=old to the address to see the earlier one.
// It borrows the stone picture from the Golden Gate. If anything goes wrong here, buildChurches() draws the earlier cathedral instead.
'use strict';
let CATHEDRAL_MADE = null;
async function loadCathedral(gate){
  if (/[?&](cathedral|gate)=old\b/.test(location.search)) return;
  const small = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 500;
  await new Promise(done => { const s = document.createElement('script'); s.src = `textures/cathedral-model${small ? '-small' : ''}.js`; s.onload = s.onerror = done; document.head.appendChild(s); });
  await gate; const D = window.CATHEDRAL_MODEL; if (!D) { console.warn('Blender cathedral did not load'); return; } window.CATHEDRAL_MODEL = null;
  if (!GATE_MADE) return;
  try {
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, pic = async src => { const i = new Image(); i.src = src; await i.decode(); const t = new THREE.Texture(i); t.anisotropy = 8; t.needsUpdate = true; return t; };
    const [aoMap, aoIn] = await Promise.all([pic(D.ao), pic(D.aoi)]), like = (m, w) => winterMat({color:m.color.clone(), roughness:m.roughness, metalness:m.metalness}, w), paint = c => winterMat({color:c, roughness:.9, aoMap:aoIn, aoMapIntensity:1}, {});   // copies, so that slicing the church does not slice the rest of the city
    const mats = {stone:winterMat({color:0xd7d0c1, vertexColors:true, roughness:.88, map:GATE_MADE.map, normalMap:GATE_MADE.normalMap, normalScale:new THREE.Vector2(1.5, 1.5), aoMap, aoMapIntensity:.8}, {snow:.9, rock:true, weather:true}), trim:winterMat({color:0xd9d0be, vertexColors:true, roughness:.86, aoMap, aoMapIntensity:.8}, {snow:.9, rock:true, weather:true}),
      gold:like(MAT.gold, {snow:0}), lead:like(MAT.lead, {snow:.75}), dark:MAT.dark.clone(), inner:paint(0xcbb995), floor:paint(0x5d4a38), ochre:paint(0xb9853c), blue:paint(0x35507c), red:paint(0x8e3324), skin:paint(0xb98a66), halo:paint(0xd9a84a), pane:paint(0x53637c)};
    for (const k in mats) { if (mats[k].aoMap === aoIn) mats[k].name = 'room'; sliceable(mats[k], 'solid'); }
    const meshes = D.meshes.map(m => { const v = new Uint16Array(bytes(m.v)), ix = new Uint16Array(bytes(m.i)), n = m.n, g = new THREE.BufferGeometry(); let at = 0; for (let i = 1; i < ix.length; i++) ix[i] += ix[i - 1];   // each corner is stored as the step from the one before
      const put = (name, size, f, used = size) => { const a = new Float32Array(n * size); for (let k = 0; k < size; k++) for (let i = 0, o = (at + (used === 1 ? 0 : k)) * n; i < n; i++) a[i * size + k] = f(v[o + i], k); at += used; g.setAttribute(name, new THREE.BufferAttribute(a, size)); };
      put('position', 3, (q, k) => m.lo[k] + q / 65532 * m.size[k]); put('normal', 3, q => (q > 32767 ? q - 65536 : q) / 32640);
      if (m.has.includes('u')) put('uv', 2, (q, k) => m.uvlo[k] + q / 65532 * m.uvsize[k]); if (m.has.includes('a')) put('uv2', 2, q => q / 65528); if (m.has.includes('t')) put('color', 3, q => q / 39936, 1);
      g.setIndex(new THREE.BufferAttribute(ix, 1)); return {g, mat:mats[m.mat], name:m.mat, part:m.part}; });
    CATHEDRAL_MADE = {meshes, sides:D.sides, glow:D.glow, piers:D.piers, inside:[]};
  } catch (e) { console.warn('Blender cathedral skipped:', e.message); CATHEDRAL_MADE = null; }
}
function placeCathedral(scene){   // the slice is worked out from each point's place in the city, so the church is moved there point by point
  const S = SITES.dormition, M = new THREE.Matrix4().makeRotationY(S.ry).setPosition(S.x, S.y, S.z), T1 = new THREE.Matrix4();
  CATHEDRAL_MADE.meshes.forEach(({g, mat, name, part}) => (part === 'side' ? CATHEDRAL_MADE.sides : [[0, 0, 0]]).forEach(p => {
    const o = new THREE.Mesh(g.clone().applyMatrix4(T1.makeTranslation(...p).premultiply(M)), mat), room = part === 'inside'; o.receiveShadow = true; o.castShadow = name !== 'dark' && name !== 'trim' && !room; o.name = 'dormition-' + part + '-' + name; if (room) { o.visible = false; CATHEDRAL_MADE.inside.push(o); } scene.add(o); }));
  CATHEDRAL_MADE.meshes = null;
}
