// What hangs in the cold air: falling snow, breath, flames and the light around them. All of it follows the story clock.
'use strict';
const curve = K => t => { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const [a, u] = K[i], [b, v] = K[i + 1]; return lerp(u, v, sstep(a, b, t)); };
const snowAt = curve([[0, .28], [38, .35], [50, .95], [84, .7], [92, .16], [116, .3], [126, 1], [137, .95], [149, .3], [157, .12], [216, .16], [232, .4], [END, .6]]);   // how hard it snows: heaviest over the camp and on the last night

// ---------- snow: two boxes of flakes that wrap round the place you are looking at, and fall only over the table ----------
function makeSnow(scene, small){
  const N = small ? 3600 : 8000, layer = (size, flake) => { const g = new THREE.BufferGeometry(), r = rng(77 + size), p = new Float32Array(N * 3), s = new Float32Array(N * 2); for (let i = 0; i < N; i++) { p.set([r(), r(), r()], i * 3); s.set([r(), (i + .5) / N], i * 2); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 2));
    const m = new THREE.ShaderMaterial({transparent:true, depthWrite:false, uniforms:{t:{value:0}, amount:{value:0}, eye:{value:new THREE.Vector3()}, box:{value:new THREE.Vector3(size, size * .5, size)}, flake:{value:flake}, px:{value:800}, lit:{value:new THREE.Vector3(1, 1, 1)}},
      vertexShader:`attribute vec2 seed; uniform float t, amount, flake, px; uniform vec3 eye, box; varying float vA;
        void main(){ float v = .8 + seed.x * .7; vec3 q = position * box + vec3(sin(t * .7 + seed.x * 40.) * .5 + t * .35, -t * v * 1.5, cos(t * .6 + seed.x * 31.) * .5 - t * 1.05);
          vec3 lo = eye - box * .5; q = lo + mod(q - lo, box); vec3 e = abs(q - eye) / (box * .5); float edge = 1. - smoothstep(.72, 1., max(e.x, max(e.y, e.z)));
          float on = step(seed.y, amount) * step(${LAND.x0}., q.x) * step(q.x, ${LAND.x1}.) * step(${LAND.z0}., q.z) * step(q.z, ${LAND.z1}.) * (1. - smoothstep(55., 85., q.y));
          vec4 p = viewMatrix * vec4(q, 1.); float s = flake * (.6 + seed.x * .8) * px / max(1., -p.z); vA = edge * on * min(1., s / 1.6) * smoothstep(3., 9., -p.z); gl_PointSize = clamp(s, 1.6, 9.); gl_Position = on * edge > .01 ? projectionMatrix * p : vec4(2., 2., 2., 1.); }`,
      fragmentShader:`uniform vec3 lit; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(lit, vA * smoothstep(1., .25, d) * .85);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`}); const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; o.name = 'snow'; scene.add(o); return {o, u:m.uniforms, size}; };
  const L = [layer(84, .085), layer(300, .2)], buf = new THREE.Vector2(); let thin = 1;
  return {layers:L, thin(){ thin = .45; }, set(t, bright, stars){ L.forEach(l => { l.u.t.value = t; const k = clamp(.12 + bright * .95, 0, 1.05); l.u.lit.value.set(k * .92, k * .97, k * (stars > .5 ? 1.25 : 1.04)); }); this.a = snowAt(t) * thin; },
    look(renderer, camera, target, dist){ renderer.getDrawingBufferSize(buf); const px = buf.y / (2 * Math.tan(camera.fov * PI / 360)), far = sstep(75, 190, dist); L.forEach((l, i) => { const share = i ? far : 1 - far; l.u.amount.value = this.a * share; l.o.visible = this.a * share > .01; l.u.px.value = px;
      const e = l.u.eye.value.copy(target).sub(camera.position), drop = camera.position.y > 45 && e.y < 0 ? (camera.position.y - 45) / -e.y * dist : 0; e.setLength(Math.min(dist, Math.max(l.size * .46, drop))).add(camera.position); }); }};   // from high up, the flakes stay down near the model
}

// ---------- flames on the burning roofs, and a soft light round every fire ----------
function makeFires(scene){
  const Q = [], r = rng(909); // x, y, z, size | kind (0 light, 1 flame, 2 spark), seed, strength, turned with the slope
  TORCHES.forEach((p, i) => { const S = r(); if (!p[6]) { const big = p[3] > 0; Q.push({p, x:p[0], y:p[1] + (big ? .7 : .35), z:p[2], s:big ? 6.2 : 3.1, k:0, seed:S, a:big ? .5 : .42}); return; }
    if (p[3] < 1) { Q.push({p, x:p[0], y:p[1] + 1, z:p[2], s:15, k:0, seed:S, a:.42}); return; }   // beyond the middle wall: only a glow under the smoke
    Q.push({p, x:p[0], y:p[1] + 1.5, z:p[2], s:14, k:0, seed:S, a:.62}); for (let j = 0; j < 9; j++) { const a = r() * TAU, d = Math.sqrt(r()) * 2.3, s = r.r(1.5, 2.9) * (1 - d * .13) * p[7]; Q.push({p, x:p[0] + Math.cos(a) * d, y:p[1] - .5 + s * .6, z:p[2] + Math.sin(a) * d, s, k:1, seed:r(), a:1, wait:j * .5}); }
    for (let j = 0; j < 9; j++) Q.push({p, x:p[0] + r.r(-1.5, 1.5), y:p[1], z:p[2] + r.r(-1.5, 1.5), s:.16, k:2, seed:r(), a:1}); });
  TORCH_MEN.forEach((m, i) => { const p = [0, 0, 0, 0, m.t0, 1e9]; Q.push({p, m, x:0, y:-60, z:0, s:3.4, k:0, seed:r(), a:.5}, {p, m, x:0, y:-60, z:0, s:.8, k:1, seed:r(), a:1}); });   // torches carried in the hand
  const N = Q.length, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; const A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); B.setUsage(THREE.DynamicDrawUsage);
  A.setUsage(THREE.DynamicDrawUsage); Q.forEach((f, i) => { A.array.set([f.x, f.y, f.z, f.s], i * 4); B.array.set([f.k, f.seed, 0], i * 3); }); g.setAttribute('iP', A); g.setAttribute('iK', B);
  const m = new THREE.ShaderMaterial({transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor, uniforms:{t:{value:0}, dark:{value:0}},
    vertexShader:`attribute vec4 iP; attribute vec3 iK; uniform float t; varying vec2 vU; varying vec3 vK; varying float vL; void main(){ vU = uv; vK = iK; vec3 c = iP.xyz; vL = 1.; float s = iP.w;
        if (iK.x > 1.5) { float u = fract(t * (.16 + iK.y * .12) + iK.y * 9.); vL = (1. - u) * smoothstep(0., .1, u); c += vec3(sin(u * 9. + iK.y * 30.) * .8 + u * 2., u * 13., -u * u * 9.); }
        vec4 p = viewMatrix * vec4(c, 1.); vec2 q = position.xy; if (iK.x > .5 && iK.x < 1.5) { vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); vec2 U = normalize(up.xy + vec2(0., 1e-4)); q = vec2(U.y, -U.x) * position.x * .8 + U * position.y * 1.5; if (iP.w < 1.) p.xyz *= 1. - .5 / length(p.xyz); else p.z += 2.4; } else if (iK.x < .5) { if (abs(iP.w - 3.4) < .01) p.xyz *= 1. - 1.2 / length(p.xyz); else p.z += 1.2; }
        p.xy += q * s; gl_Position = iK.z > .003 ? projectionMatrix * p : vec4(2., 2., 2., 1.); }`,
    fragmentShader:`varying vec2 vU; varying vec3 vK; varying float vL; uniform float t, dark; ${NOISE_GLSL} void main(){ vec2 p = vU - .5; vec3 c; float solid = 0.;
        if (vK.x < .5) { float d = length(p) * 2., f = .9 + .1 * sin(t * 9. + vK.y * 40.) * sin(t * 5.3 + vK.y * 17.); c = vec3(1., .36, .09) * pow(max(0., 1. - d), 2.4) * f * mix(.22, 1.15, dark); }
        else if (vK.x < 1.5) { float h = vU.y, n = vn(vec2(p.x * 5. + vK.y * 60., h * 3.6 - t * 2.6)) * .6 + vn(vec2(p.x * 11. + vK.y * 90., h * 7. - t * 4.4)) * .4, w = mix(.42, .03, pow(h, .8)) * smoothstep(0., .14, h); float x = abs(p.x + (n - .5) * .34 * h); float k = smoothstep(w, w * .25, x) * smoothstep(1., .55, h + (n - .3) * .5); c = mix(vec3(2.6, .5, .05), vec3(4.2, 2.1, .55), smoothstep(.5, 1., k) * (1. - h)) * k; solid = k * .9; }
        else c = vec3(4., 1.5, .3) * smoothstep(1., .2, length(p) * 2.) * vL;
        gl_FragColor = vec4(c * vK.z, solid * vK.z); }`});   // flames cover what is behind them, light only adds to it
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; o.name = 'fires'; scene.add(o);
  return {o, update(t, dark){ m.uniforms.t.value = t; m.uniforms.dark.value = dark; let moved = false; Q.forEach((f, i) => { if (f.m && t >= f.p[4]) { const q = torchFlame(f.m, t); if (q) { A.array.set([q[0], q[1] + (f.k ? .3 : .1), q[2]], i * 4); moved = true; } } B.array[i * 3 + 2] = t < f.p[4] || t > f.p[5] ? 0 : f.a * (f.p[6] ? sstep(0, 5, t - f.p[4] - (f.wait || 0)) : Math.min(1, t - f.p[4])); }); B.needsUpdate = true; if (moved) A.needsUpdate = true; }};
}

// ---------- breath: only for people and horses near the camera ----------
const LAID = new Set();   // the poses of people lying or sitting on the ground
function breathOf(sets, cam, room){ ['dieB', 'dieF', 'sink', 'hurt', 'toKnee', 'kneel'].forEach(k => LAID.add(CLIP_ROW[k] / FRAMES)); return (t, out) => { if (!room.on) return; const R = 58, near = [], G = 1.15 / Math.max(.3, room.lit ? room.lit.x : 1);   // the moon still catches it at night
   for (const S of sets) for (const s of S.sets) { if (!s.im.visible) continue; const M = s.im.instanceMatrix.array, A = s.anim.array; for (let i = 0; i < s.L.length; i++) { if (A[i * 4 + 3] < .9 || M[i * 16 + 5] < .3 || LAID.has(Math.floor(A[i * 4] / FRAMES))) continue; const j = i * 16, dx = M[j + 12] - cam.x, dy = M[j + 13] - cam.y, dz = M[j + 14] - cam.z, d = dx * dx + dy * dy + dz * dz; if (d < R * R) near.push([d, s.L[i], M[j + 12], M[j + 13], M[j + 14], Math.atan2(-M[j + 2], M[j]), i]); } }
  near.sort((a, b) => a[0] - b[0]); near.length = Math.min(near.length, 90); near.forEach(([d, f, x, y, z, yaw, i]) => { const h = hash2(i, x * .0 + (f.size || 1) * 31), T = f.horse ? 4.1 : 3.1, w = ((t / T + h) % 1) * T, s = Math.sin(yaw), c = Math.cos(yaw), F = f.horse ? 1.55 : f.rider ? .5 : .36, H = f.horse ? 1.62 : f.rider ? 2.72 : 1.86, fade = 1 - Math.sqrt(d) / R; if (w > 1.7) return;
    for (let k = 0; k < 3; k++) { const v = w - k * .2; if (v <= 0) continue; const u = v / 1.7; out.push(x + s * (F + u * .55), y + H * (f.size || 1) + u * .22, z + c * (F + u * .55) - u * u * .35, (.1 + u * (f.horse ? .5 : .36)), .93 * G, .97 * G, 1.05 * G, .85 * fade * Math.min(1, u * 9) * Math.pow(1 - u, 1.2)); } }); }; }
