// Shared tools: seeded randomness, colours, snow-aware materials, and buckets that draw many copies in one go.
// Axes: +x = EAST (the town), -x = WEST (the attackers), +z = SOUTH (Klyazma), -z = NORTH (Lybed). 1 unit = 1 metre.
'use strict';
const PI = Math.PI, TAU = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t), sstep = (a, b, v) => smooth(clamp((v - a) / (b - a), 0, 1));
// all randomness is seeded and used only while building, so every visit and every moment in time looks the same
function rng(seed){ let s = seed >>> 0; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (a, b) => a + f() * (b - a); f.pick = a => a[Math.floor(f() * a.length)]; return f; }
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise2(x, y){ const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v); }
const fbm = (x, y) => noise2(x, y) * .55 + noise2(x * 2.1 + 7, y * 2.1) * .3 + noise2(x * 4.3, y * 4.3 + 3) * .15;

if (typeof window !== 'undefined' && window.THREE) {   // colours are picked as screen values, light is worked out in linear light (same trick as the gym)
  const sh = THREE.Color.prototype.setHex; THREE.Color.prototype.setHex = function(h){ return sh.call(this, h).convertSRGBToLinear(); }; }

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function mtx(x, y, z, rx, ry, rz, sx, sy, sz){ _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
  return new THREE.Matrix4().compose(_p, _q, _s); }

const NOISE_GLSL = `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
`;
// Photographed surfaces. Each picture holds two slopes and a brightness relative to its own average, so it adds real grain without changing the
// colours chosen here. Until they arrive (or if they never do) a flat 1x1 stand-in is used.
const PHOTOS = {ready:false, n:0}; ['snow', 'wood', 'stone', 'ice'].forEach(k => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; PHOTOS[k] = {value:t}; });
function loadPhotos(renderer, small){
  const s = document.createElement('script'), N = small ? 512 : 1024; s.src = `textures/photo-${N}.js`; s.onerror = () => console.warn('surface photos did not load');
  s.onload = async () => { try { for (const k in window.PHOTO) { const i = new Image(); i.src = window.PHOTO[k]; await i.decode(); const c = document.createElement('canvas'); c.width = N; c.height = N * 3; const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(i, 0, 0);
      const d = x.getImageData(0, 0, N, N * 3).data, a = new Uint8Array(N * N * 4), n = N * N * 4; for (let j = 0; j < n; j += 4) { a[j] = d[j]; a[j + 1] = d[j + n]; a[j + 2] = d[j + 2 * n]; a[j + 3] = 255; }
      const t = new THREE.DataTexture(a, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(small ? 2 : 8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; renderer.initTexture(t); PHOTOS[k].value = t; PHOTOS.n++;
      await new Promise(r => setTimeout(r, 30)); } delete window.PHOTO; PHOTOS.ready = true; } catch (e) { console.warn('surface photos skipped:', e.message); } };
  document.head.appendChild(s);
}
const PHOTO_GLSL = `
  vec3 ph(sampler2D s, vec2 uv){ vec3 p = texture2D(s, uv).xyz; return vec3(p.xy * 2. - 1.004, p.z * 2.); }   // slope along u, slope along v, brightness (1 = average)
`;
// a normal three.js material that also knows about winter: snow settles on whatever faces up; stone gets courses of blocks; wood gets grain
const WINTER = [];
function winterMat(o, w){
  const m = new THREE.MeshStandardMaterial(Object.assign({roughness:.9, metalness:0}, o));
  w = Object.assign({snow:0, ashlar:false, grain:false, ground:false, ice:false, trod:false, rock:false, weather:false}, w); w.rock = w.rock || w.ashlar; const uses = {snow:w.ground, wood:w.grain, stone:w.rock || w.ground, ice:w.ice}, names = Object.keys(uses).filter(k => uses[k]);
  WINTER.push(m); m.customProgramCacheKey = () => 'winter' + (LITE.on ? 'L' : '') + JSON.stringify(w);
  m.onBeforeCompile = sh => { if (w.trod) sh.uniforms.trodK = TROD; names.forEach(k => { sh.uniforms['ph_' + k] = PHOTOS[k]; });
    sh.vertexShader = 'varying vec3 vWP; varying vec3 vLP; varying float vSeed;\n' + (w.ice ? 'attribute float ice; varying float vIce;\n' : '') + (w.trod ? 'attribute float trod; varying float vTrod;\n' : '') + (w.grain ? 'varying vec3 vGr, vAl, vAc;\n' : '') + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp_ = vec4(transformed, 1.); vLP = position; vSeed = 0.; ${w.ice ? 'vIce = ice;' : ''} ${w.trod ? 'vTrod = trod;' : ''}
      #ifdef USE_INSTANCING
        wp_ = instanceMatrix * wp_; vSeed = fract(dot(instanceMatrix[3].xyz, vec3(1.37, 2.11, .73)));
        vLP *= vec3(length(instanceMatrix[0].xyz), 1., 1.);
      #endif
      ${w.grain ? `{ vec3 ax = vec3(1., 0., 0.), ay = vec3(0., 1., 0.), az = vec3(0., 0., 1.), k = vec3(1.);   // the grain follows the longest side of each piece
        #ifdef USE_INSTANCING
          k = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); ax = instanceMatrix[0].xyz / k.x; ay = instanceMatrix[1].xyz / k.y; az = instanceMatrix[2].xyz / k.z;
        #endif
        vec3 q = position * k; if (k.y > k.x && k.y >= k.z) { q = q.yxz; vAl = ay; vAc = ax + az; } else if (k.z > k.x) { q = q.zxy; vAl = az; vAc = ax + ay; } else { vAl = ax; vAc = ay + az; } vGr = q; }` : ''}
      vWP = (modelMatrix * wp_).xyz;`);
    sh.fragmentShader = (LITE.on ? '#define LITE\n' : '') + 'varying vec3 vWP; varying vec3 vLP; varying float vSeed;\n' + (w.ice ? 'varying float vIce;\n' : '') + (w.trod ? 'varying float vTrod; uniform float trodK;\n' : '') + (w.grain ? 'varying vec3 vGr, vAl, vAc;\n' : '') + names.map(k => `uniform sampler2D ph_${k};\n`).join('') + NOISE_GLSL + PHOTO_GLSL + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 wn = inverseTransformDirection(normal, viewMatrix), dn = vec3(0.);   // dn: lean of the surface taken from the photos, added last so snow still settles by the real shape
      ${w.grain || w.calm ? `{ float k = smoothstep(150., 450., length(vViewPosition)) * .85; normal = normalize((viewMatrix * vec4(mix(wn, vec3(wn.x, .1, wn.z) + 1e-4, k), 0.)).xyz); }` : ''}   // far away, a stack of round logs shades like a flat wall instead of flickering
      ${w.grain ? `
        { float g = vn(vec2(vLP.x * 1.1 + vSeed * 60., (vLP.y * 5. + vLP.z * 7.) * 1.6)) ; diffuseColor.rgb *= .74 + .5 * g;
        bool end = abs(dot(wn, vAl)) > .8; vec2 uv = end ? vGr.yz * 1.3 : vec2((vGr.y + vGr.z) * 1.5, vGr.x * .6); vec3 p = ph(ph_wood, uv + vec2(vSeed * 37., vSeed * 91.));
        diffuseColor.rgb *= mix(1., p.z, .95); if (!end) { vec3 ac = normalize(vAc - wn * dot(vAc, wn) + 1e-4); dn = (ac * p.x + vAl * p.y) * 1.1; } }` : ''}
      ${w.ashlar ? `{ vec3 a = abs(wn); vec2 u = a.y > .75 ? vWP.xz : (a.x > a.z ? vWP.zy : vWP.xy);
        float rh = .46, r = floor(u.y / rh), bw = .8 + .35 * h21(vec2(r, 3.)), cx = u.x / bw + h21(vec2(r, 9.)) * 7., c = floor(cx);
        vec2 f = vec2(fract(cx) * bw, fract(u.y / rh) * rh); vec2 d = min(f, vec2(bw, rh) - f); float aa = max(length(fwidth(u)), .001);
        float joint = 1. - smoothstep(.006, .016 + aa, min(d.x, d.y)); joint *= clamp(.045 / aa, 0., 1.);
        float tint = h21(vec2(r * 1.7, c * 3.1)); diffuseColor.rgb *= mix(vec3(.84, .82, .79), vec3(1.05, 1.03, .98), tint) * (1. - .34 * joint);
        diffuseColor.rgb *= .86 + .22 * vn(u * vec2(.35, .16)); diffuseColor.rgb *= mix(vec3(.80, .79, .78), vec3(1.), smoothstep(-.5, 3.5, vWP.y + 2. * vn(u * .8))); }` : ''}
      ${w.weather ? `{ vec3 a = abs(wn); vec2 u = a.y > .75 ? vWP.xz : (a.x > a.z ? vWP.zy : vWP.xy);   // streaks and a darker foot, as on the drawn stone
        diffuseColor.rgb *= .86 + .22 * vn(u * vec2(.35, .16)); diffuseColor.rgb *= mix(vec3(.80, .79, .78), vec3(1.), smoothstep(-.5, 3.5, vWP.y + 2. * vn(u * .8))); }` : ''}
      ${w.rock ? `{ vec3 a = abs(wn); int f = a.y > .75 ? 0 : (a.x > a.z ? 1 : 2); vec2 u = f == 0 ? vWP.xz : (f == 1 ? vWP.zy : vWP.xy); vec3 p = ph(ph_stone, u * .37), b = ph(ph_stone, u.yx * .083 + .4);
        diffuseColor.rgb *= mix(1., p.z, .5) * mix(1., b.z, .4); vec2 l = p.xy * .8 + b.yx * .35; dn = f == 0 ? vec3(l.x, 0., l.y) : (f == 1 ? vec3(0., l.y, l.x) : vec3(l.x, l.y, 0.)); }` : ''}
      ${w.trod ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.323, .266, .216), vTrod * trodK);' : ''}
      ${w.ground ? `{ vec2 g = vWP.xz; float mud = smoothstep(-.03, .10, diffuseColor.r - diffuseColor.b);   // worn earth is warmer than snow
        vec2 gr = vec2(g.x * .87 - g.y * .5, g.x * .5 + g.y * .87); vec3 a = ph(ph_snow, gr / 31.);
        #ifdef LITE
        vec3 b = vec3(0., 0., 1.), e = vec3(0., 0., 1.);
        #else
        vec3 b = ph(ph_snow, g / 4.3 + .37), e = ph(ph_stone, gr / 3.7);
        #endif
        vec2 l = vec2(a.x * .87 + a.y * .5, a.y * .87 - a.x * .5) * (1.1 + 2.4 * smoothstep(.2, .8, vn(g * .037 + 5.))) + b.xy;   // rough in places, smooth in others, so the photo never reads as a repeat
        dn = vec3(l.x, 0., l.y) * (1. - .6 * mud);
        dn += vec3(e.x * .87 + e.y * .5, 0., e.y * .87 - e.x * .5) * mud * 1.2; diffuseColor.rgb *= mix(.86 * (.1 + .9 * a.z * a.z * b.z), .1 + .85 * e.z * e.z, mud);
        #ifndef LITE
        vec2 q = g * vec2(.22, .5) + 11.; dn += vec3(vn(q) - vn(q + vec2(.12, 0.)), 0., vn(q) - vn(q + vec2(0., .2))) * .37; diffuseColor.rgb *= .9 + .14 * vn(q * .6);   // wind-packed drifts
        #endif
        float gl = step(.9965, h21(floor(g * 14.))) * clamp(1. - length(fwidth(g)) * 9., 0., 1.); roughnessFactor = mix(roughnessFactor, .18, gl); }` : ''}
      ${w.ice ? `if (vIce > .01) { float dr = vn(vWP.xz * vec2(.045, .07)) * .6 + vn(vWP.xz * vec2(.16, .22) + 7.) * .3 + vn(vWP.xz * .7) * .1, bare = smoothstep(.34, .48, dr) * vIce;   // wind has swept parts of the river bare
        vec3 i1 = ph(ph_ice, vWP.xz / 27.), i2 = ph(ph_ice, vWP.zx / 7.3); vec3 deep = mix(vec3(.075, .135, .18), vec3(.42, .52, .6), clamp(i1.z * .3 + i2.z * .16 - .2, 0., 1.)); dn = mix(dn, vec3(i1.x, 0., i1.y) * .5, bare); diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(.40, .49, .60), vIce * .85), deep, bare); roughnessFactor = mix(roughnessFactor, .2, bare); }` : ''}
      ${w.snow ? `{ float n = vn(vWP.xz * 1.9 + vWP.y) * .6 + vn(vWP.xz * 6.3 + vWP.y * 3.) * .4;
        float s = smoothstep(.52, .74, wn.y + (n - .5) * .5) * ${w.snow.toFixed(2)};
        s = mix(s, ${(.42 * w.snow).toFixed(3)} * smoothstep(-.3, .5, wn.y + .3), smoothstep(.22, .8, fwidth(wn.y)));   // logs thinner than a pixel get an even dusting, not sparkle
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60, .66, .75), s); roughnessFactor = mix(roughnessFactor, .85, s); metalnessFactor *= 1. - s; dn *= 1. - .8 * s; }` : ''}
      normal = normalize(normal + (viewMatrix * vec4(dn, 0.)).xyz);`);
  };
  return m;
}
const MAT = {
  wood:  winterMat({color:0xffffff, vertexColors:true, roughness:.92}, {snow:.95, grain:true}),
  woodDry: winterMat({color:0xffffff, vertexColors:true, roughness:.9}, {grain:true}),
  stone: winterMat({color:0xd7d0c1, roughness:.86}, {snow:.9, ashlar:true}),
  trim:  winterMat({color:0xdfd6c4, roughness:.84}, {snow:.9, rock:true}),
  dark:  new THREE.MeshStandardMaterial({color:0x14110f, roughness:1}),
  gold:  winterMat({color:0xe2a63a, roughness:.27, metalness:1}, {snow:0}),
  copper:winterMat({color:0xdc9636, roughness:.34, metalness:.9, emissive:0x7a4410, emissiveIntensity:.32}, {snow:0}),
  lead:  winterMat({color:0x8d959e, roughness:.5, metalness:.45}, {snow:.75}),
  iron:  new THREE.MeshStandardMaterial({color:0x4b4d52, roughness:.5, metalness:.8}),
  snow:  winterMat({color:0xc6d0de, roughness:.85}, {ground:true}),
};

// weak machines: one photo sample instead of three on the ground, and no drifts
const LITE = {on:false}, setLite = () => { LITE.on = true; WINTER.forEach(m => { m.needsUpdate = true; }); };

// ---------- shapes that get copied ----------
const paint = (g, fn) => { const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); c.set(typeof v === 'number' ? [v, v, v] : v, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const SHAPE = {
  log: paint(new THREE.CylinderGeometry(1, 1, 1, 7).rotateZ(PI / 2), (x, y, z, nx) => Math.abs(nx) > .9 ? [2.3, 1.95, 1.5] : 1),   // lies along x, length 1, radius 1; cut ends are paler
  box: paint(new THREE.BoxGeometry(1, 1, 1), () => 1),
  cone: paint(new THREE.ConeGeometry(1, 1, 7), (x, y) => .75 + .5 * (y + .5)),
};
const snowcap = (nx, nz) => { const g = new THREE.BoxGeometry(1, 1, 1, nx, 1, nz), p = g.attributes.position;   // a soft pillow of snow, flat underneath
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ex = 1 - Math.pow(Math.abs(x) * 2, 6), ez = 1 - Math.pow(Math.abs(z) * 2, 5);
    if (y > 0) p.setXYZ(i, x * .985, -.5 + (.25 + .75 * Math.sqrt(Math.max(0, ex * ez))) * (.82 + .3 * noise2(x * 5 + 3, z * 4 + 9)), z * .985);
    else p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return g; };
SHAPE.snowcap = snowcap(9, 5); SHAPE.snowLo = snowcap(4, 3);
SHAPE.logLo = paint(new THREE.CylinderGeometry(1, 1, 1, 5).rotateZ(PI / 2), (x, y, z, nx) => Math.abs(nx) > .9 ? [2.3, 1.95, 1.5] : 1);     // lighter shapes for the parts of the city you only see from afar
SHAPE.logFar = paint(new THREE.CylinderGeometry(1, 1, 1, 4, 1, true).rotateZ(PI / 2), () => 1);   // four sides and no ends: for logs too far away to tell
SHAPE.pyr = paint(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(PI / 4), () => 1);

class Bucket {   // many copies of one shape, one draw call
  constructor(geo, mat, o){ this.geo = geo; this.mat = mat; this.o = o || {}; this.m = []; this.c = []; this.ord = []; }
  add(m, c){ this.ord.push(typeof ORD === 'undefined' ? 0 : ORD); this.m.push(m); this.c.push(c === undefined ? 0xffffff : c); return this.m.length - 1; }
  build(scene, name){ if (!this.m.length) return null; const im = new THREE.InstancedMesh(this.geo, this.mat, this.m.length), col = new THREE.Color();
    if (this.ord.some(v => v !== this.ord[0])) { const q = this.ord.map((v, i) => i).sort((a, b) => this.ord[a] - this.ord[b] || a - b); this.m = q.map(i => this.m[i]); this.c = q.map(i => this.c[i]); this.ord = q.map(i => this.ord[i]); } im.userData.ord = this.ord;   // kept in building order
    this.m.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, col.setHex(this.c[i])); });
    im.frustumCulled = false; im.castShadow = this.o.cast !== false; im.receiveShadow = true; im.name = name || ''; scene.add(im); this.mesh = im; return im; }
}
const FARLOGS = [];   // log piles that switch to the simple shape when far from the camera
function logDetail(eye, scale){ for (const o of FARLOGS) { const s = o.near.boundingSphere, far = !!eye && eye.distanceTo(s.center) - s.radius > (o.at || 120) * scale; if (far !== o.far) { o.far = far; o.im.geometry = far ? o.simple : o.near; } } }
class Kit {   // logs, planks, snow caps and cones for everything wooden in the model
  constructor(lo){ this.lo = lo; this.b = {log:new Bucket(lo ? SHAPE.logLo : SHAPE.log, MAT.wood), box:new Bucket(SHAPE.box, MAT.wood), snow:new Bucket(lo ? SHAPE.snowLo : SHAPE.snowcap, MAT.snow), pyr:new Bucket(SHAPE.pyr, MAT.wood), cone:new Bucket(SHAPE.cone, MAT.wood),
    dry:new Bucket(SHAPE.box, MAT.woodDry), stick:new Bucket(SHAPE.log, MAT.woodDry), black:new Bucket(SHAPE.box, MAT.dark, {cast:false})}; this.at = null; this.parts = []; }
  put(kind, c, x, y, z, sx, sy, sz, rx, ry, rz){ const m = mtx(x, y, z, rx, ry, rz, sx, sy, sz); if (this.at) m.premultiply(this.at); return this.b[kind].add(m, c); }
  log(c, x, y, z, len, r, ry, rz){ return this.put('log', c, x, y, z, len, r, r, 0, ry, rz); }
  post(c, x, y, z, h, r){ return this.put('log', c, x, y + h / 2, z, h, r, r, 0, 0, PI / 2); }   // stands on y
  beam(c, a, b, r, kind){ const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); d.divideScalar(L);
    const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d), new THREE.Vector3(L, r, r));
    if (this.at) m.premultiply(this.at); return this.b[kind || 'log'].add(m, c); }
  part(name, m, c){ m = m ? m.clone() : new THREE.Matrix4(); if (this.at) m.premultiply(this.at); this.parts.push({name, m, c:c === undefined ? 0xffffff : c, ord:typeof ORD === 'undefined' ? 0 : ORD}); }   // a piece made in Blender, at its real size
  build(scene, name){ if (this.parts.length) buildParts(scene, this.parts, name || ''); for (const k in this.b) { const all = this.b[k]; if (!all.m.length) continue; const cells = new Map();   // cut into squares of the map, each its own copy, so whatever is out of view (or out of the sun's sharp shadow) is skipped
      if (all.m.length < 700) cells.set('', all); else all.m.forEach((m, i) => { const q = Math.floor(m.elements[12] / 170) + '|' + Math.floor(m.elements[14] / 170); let b = cells.get(q); if (!b) cells.set(q, b = new Bucket(all.geo, all.mat, all.o)); b.m.push(m); b.c.push(all.c[i]); b.ord.push(all.ord[i]); });
      cells.forEach(b => { b.geo = all.geo.clone(); const box = new THREE.Box3(), v = new THREE.Vector3(); b.m.forEach(m => box.expandByPoint(v.setFromMatrixPosition(m))); b.geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); b.geo.boundingSphere.radius += 9;
        const im = b.build(scene, 'kit-' + (name || '') + k); im.frustumCulled = true; if (k === 'log') { const simple = SHAPE.logFar.clone(); simple.boundingSphere = b.geo.boundingSphere; FARLOGS.push({im, near:b.geo, simple, far:false}); } }); } }
}
const LOGS = [0x6d5138, 0x7a5c40, 0x5e4733, 0x84684a, 0x6a5444, 0x57432f, 0x75604c];

// after building: fold all the separate stone, gold and trim pieces into one mesh per material, so the gate costs a few draw calls instead of hundreds
function mergeStatic(scene){
  const by = new Map(), gone = []; scene.updateMatrixWorld(true);
  scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.moving || !Object.values(MAT).includes(o.material)) return; const k = o.material.uuid + (o.castShadow ? 1 : 0); if (!by.has(k)) by.set(k, {mat:o.material, cast:o.castShadow, p:[], n:[]});
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), b = by.get(k); b.p.push(g.attributes.position.array); b.n.push(g.attributes.normal.array); gone.push(o); });
  gone.forEach(o => { o.parent.remove(o); o.geometry.dispose(); }); const cat = L => { const a = new Float32Array(L.reduce((s, x) => s + x.length, 0)); let i = 0; L.forEach(x => { a.set(x, i); i += x.length; }); return a; };
  by.forEach((b, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(cat(b.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(cat(b.n), 3)); const m = new THREE.Mesh(g, b.mat); m.castShadow = b.cast; m.receiveShadow = true; m.name = 'static'; scene.add(m); });
}
