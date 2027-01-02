// The Golden Gate made in Blender (blender/gate.py), unpacked from textures/gate-model.js. Add ?gate=old to the address to see the earlier one.
// If anything goes wrong here, buildGate() draws the earlier gate instead.
'use strict';
let GATE_MADE = null;
async function loadGate(){
  if (/[?&]gate=old\b/.test(location.search)) return;
  const small = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 500;
  await new Promise(done => { const s = document.createElement('script'); s.src = `textures/gate-model${small ? '-small' : ''}.js`; s.onload = s.onerror = done; document.head.appendChild(s); });
  const D = window.GATE_MODEL; if (!D) { console.warn('Blender gate did not load'); return; } window.GATE_MODEL = null;
  try {
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
    const pic = async (src, colour, wrap) => { const i = new Image(); i.src = src; await i.decode(); const t = new THREE.Texture(i); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (colour) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true; return t; };
    const [map, normalMap, aoMap] = await Promise.all([pic(D.col, true, true), pic(D.nrm, false, true), pic(D.ao, false, false)]);
    const mats = {stone:winterMat({color:0xd7d0c1, vertexColors:true, roughness:.88, map, normalMap, normalScale:new THREE.Vector2(1.5, 1.5), aoMap, aoMapIntensity:.8}, {snow:.9, rock:true, weather:true}),
      trim:winterMat({color:0xd9d0be, vertexColors:true, roughness:.86, aoMap, aoMapIntensity:.8}, {snow:.9, rock:true, weather:true}), gold:MAT.gold, copper:MAT.copper, dark:MAT.dark, iron:MAT.iron};
    const meshes = D.meshes.map(m => { const v = new Uint16Array(bytes(m.v)), n = m.n, g = new THREE.BufferGeometry(), col = k => v.subarray(k * n, k * n + n);
      const put = (name, k0, size, f) => { const a = new Float32Array(n * size); for (let k = 0; k < size; k++) { const c = col(k0 + k); for (let i = 0; i < n; i++) a[i * size + k] = f(c[i], k); } g.setAttribute(name, new THREE.BufferAttribute(a, size)); };
      put('position', 0, 3, (q, k) => m.lo[k] + q / 65535 * m.size[k]); put('normal', 3, 3, q => (q > 32767 ? q - 65536 : q) / 32767);
      if (m.part === 'stone') { put('uv', 6, 2, q => q / 65535 * 8 - 4); put('uv2', 8, 2, q => q / 65535); const a = new Float32Array(n * 3), c = col(10); for (let i = 0; i < n * 3; i++) a[i] = c[i / 3 | 0] / 40000; g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
      g.setIndex(new THREE.BufferAttribute(new (m.wide ? Uint32Array : Uint16Array)(bytes(m.i)), 1));
      const o = new THREE.Mesh(g, mats[m.mat]); o.receiveShadow = true; o.castShadow = m.mat !== 'dark'; o.name = 'gate-' + m.part + '-' + m.mat; return {o, part:m.part}; });
    GATE_MADE = {top:D.top, meshes, map, normalMap};
  } catch (e) { console.warn('Blender gate skipped:', e.message); GATE_MADE = null; }
}
function placeGate(scene){
  GATE.top = GATE_MADE.top;
  const leaf = s => { const L = new THREE.Group(); L.position.set(GATE.x0 + 4.16, 0, s * 2.69); GATE_LEAVES.push({g:L, s}); scene.add(L); return L; }, leaves = {leafN:leaf(-1), leafS:leaf(1)};
  GATE_MADE.meshes.forEach(({o, part}) => { if (leaves[part]) { o.userData.moving = true; leaves[part].add(o); } else scene.add(o); });
}
