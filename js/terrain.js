// The ground. groundY(x, z) is the single truth for heights: the snow mesh, houses, engines and feet all use it.
'use strict';
const LAND = {x0:-104, x1:60, z0:-66, z1:66, base:-12.5};
const GATE = {x0:-12.5, x1:5, half:7.1, pass:2.75, deck:16.75, lower:8.9};   // block 17.5 m deep, 14.2 m wide, passage 5.5 m (Voronin figs. 40, 44, 45)
const RAMP = {h:9, half:12, crest:2.7};
const DITCH = {half:11, depth:8};
// the rampart line bends gently east away from the gate (more so to the south, where the Kozlov rampart turns)
const wallX = z => z > 7 ? 5 * Math.pow((z - 7) / 59, 2) : z < -7 ? 1.6 * Math.pow((-z - 7) / 59, 2) : 0;
const ditchX = z => -25.3 + wallX(z) - 13 * (1 - sstep(9, 27, Math.abs(z)));   // swings out at the gate, leaving a forecourt about 15 m deep
function groundY(x, z){
  const az = Math.abs(z), rx = x - wallX(z);
  // natural ground: nearly flat plateau, softly drifted
  const road = sstep(3, 9, az);
  let y = (fbm(x * .05 + 9, z * .05 + 4) - .5) * 1.5 * (.25 + .75 * road) + (fbm(x * .31, z * .31) - .5) * .32 * road;
  y *= sstep(12, 18, Math.abs(rx)) * .9 + .1;
  // rampart
  const a = Math.abs(rx); let r = a < RAMP.crest ? RAMP.h : a < RAMP.half ? RAMP.h * Math.pow(1 - (a - RAMP.crest) / (RAMP.half - RAMP.crest), 1.12) : 0;
  if (r > 0) { r += (fbm(x * .22 + 40, z * .22) - .5) * .55 * sstep(2.8, 5, a) * sstep(12, 9, a);
    const cut = az <= 4.9 && x < GATE.x1 + 1.5 ? 0 : x > GATE.x1 - 3 ? Math.max(0, az - 4) * .95 + (1 - sstep(GATE.x1 - 2.6, GATE.x1 + 1.2, x)) * 12 : az > 4.9 ? 99 : 0;   // the bank slopes down to the inner end of the passage; the step at the passage hides inside the gate's walls
    y += Math.min(r, cut); }
  // ditch
  const d = Math.abs(x - ditchX(z)); if (d < DITCH.half + 1.5) { const k = d < 3 ? 1 : 1 - sstep(3, DITCH.half + 1.5, d) * .15 - .85 * clamp((d - 3) / (DITCH.half - 2), 0, 1); y -= DITCH.depth * Math.max(0, k); }
  return y;
}
const BRIDGE = {x0:-52, x1:-25.5, y:.42, half:2.6};
const onBridge = (x, z) => x > BRIDGE.x0 && x < BRIDGE.x1 && Math.abs(z) < BRIDGE.half + .5;
const surfaceY = (x, z) => onBridge(x, z) ? BRIDGE.y : groundY(x, z);

function fadeMap(){ const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 60, 128, 128, 127); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); }
function buildTerrain(scene, treads){
  const nx = 250, nz = 200, W = LAND.x1 - LAND.x0, D = LAND.z1 - LAND.z0;
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array(pos.length), idx = [];
  const cSnow = new THREE.Color(0xd0d8e4), cBlue = new THREE.Color(0xb2c2d8), cEarth = new THREE.Color(0x6a5a4c), cPath = new THREE.Color(0x9a8d80), cIce = new THREE.Color(0x9db4c6), c = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = (j * (nx + 1) + i) * 3, x = LAND.x0 + W * i / nx, z = LAND.z0 + D * j / nz, y = groundY(x, z);
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
    const s = Math.hypot(groundY(x + .7, z) - groundY(x - .7, z), groundY(x, z + .7) - groundY(x, z - .7)) / 1.4;
    c.copy(cSnow).lerp(cBlue, fbm(x * .12, z * .12) * .5);
    c.lerp(cEarth, sstep(.72, 1.25, s + (fbm(x * .6, z * .6) - .5) * .7) * .34);                    // steep banks show some earth
    const dx = Math.abs(x - ditchX(z)); if (dx < 3.6) c.lerp(cIce, .55 * sstep(3.6, 2.2, dx) * (.5 + fbm(x * .5, z * .3)));   // the wet ditch bottom is frozen
    let t = 0; for (const p of treads) t = Math.max(t, p(x, z)); c.lerp(cPath, clamp(t, 0, 1) * (.45 + .5 * fbm(x * .9, z * .9)));
    col.set([c.r, c.g, c.b], k); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; if ((i + j) % 2) idx.push(a, d, b, b, d, e); else idx.push(a, d, e, a, e, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, winterMat({vertexColors:true, roughness:.88}, {ground:true})); m.receiveShadow = true; m.castShadow = true; m.name = 'ground'; scene.add(m);

  // the model's case: walnut sides cut to the shape of the land, on a moulded base, like a museum piece
  const wood = new THREE.MeshStandardMaterial({color:0x38241a, roughness:.5, envMapIntensity:.6});
  wood.customProgramCacheKey = () => 'walnut';
  wood.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vWP;\n' + NOISE_GLSL + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float l = vWP.x + vWP.z; float g = vn(vec2(l * .05, vWP.y * 2.6 + vn(vec2(l * .09, 1.)) * 5.)) * .6 + vn(vec2(l * .5, vWP.y * 15.)) * .4; diffuseColor.rgb *= .5 + .95 * g; }`); };
  const strip = (pts, nrm) => { const p = [], n = [], ix = []; pts.forEach(([x, z], i) => { p.push(x, groundY(x, z) + .02, z, x, LAND.base, z); n.push(...nrm, ...nrm); if (i) { const a = i * 2 - 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setIndex(ix);
    const o = new THREE.Mesh(q, wood); o.receiveShadow = true; scene.add(o); };
  const range = (n, f) => Array.from({length:n + 1}, (_, i) => f(i / n)); wood.side = THREE.DoubleSide;
  strip(range(nx, u => [LAND.x0 + W * u, LAND.z1]), [0, 0, 1]); strip(range(nx, u => [LAND.x1 - W * u, LAND.z0]), [0, 0, -1]);
  strip(range(nz, u => [LAND.x0, LAND.z0 + D * u]), [-1, 0, 0]); strip(range(nz, u => [LAND.x1, LAND.z1 - D * u]), [1, 0, 0]);
  const mould = (w, h, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(W + w * 2, h, D + w * 2), wood); o.position.set((LAND.x0 + LAND.x1) / 2, y, 0); o.receiveShadow = o.castShadow = true; scene.add(o); };
  mould(1.1, 1.3, LAND.base + .1); mould(2.4, 1.4, LAND.base - 1.2); mould(3.4, .7, LAND.base - 2.2);
  const table = new THREE.Mesh(new THREE.CircleGeometry(210, 64).rotateX(-PI / 2), new THREE.MeshStandardMaterial({color:0x1a1310, roughness:.7, envMapIntensity:.25, transparent:true, fog:false, alphaMap:fadeMap()})); table.position.y = LAND.base - 2.6; table.receiveShadow = true; scene.add(table);
  return m;
}
