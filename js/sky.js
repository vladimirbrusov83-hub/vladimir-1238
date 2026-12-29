// Dawn light: sky, the light things reflect, the low sun, torches and soft puffs.
'use strict';
// 7 February 1238 (old calendar): the sun came up in the ESE. By the time the assault followed the morning service it stood low in the south-east.
const SUN_DIR = (() => { const az = 141 * PI / 180, el = 17 * PI / 180; return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]; })();
const GLOW_DIR = (() => { const az = 100 * PI / 180; return [Math.sin(az), 0, -Math.cos(az)]; })();
// the sky's colours are set by the clock (story.js): [away from the glow, toward it] half way up and at the horizon
const skyU = () => ({glowDir:{value:new THREE.Vector3(...GLOW_DIR)}, zen:{value:new THREE.Vector3()}, mid0:{value:new THREE.Vector3()}, mid1:{value:new THREE.Vector3()}, low0:{value:new THREE.Vector3()}, low1:{value:new THREE.Vector3()}, stars:{value:0}});
const setSky = (u, l) => { u.glowDir.value.set(...l.glow); u.zen.value.set(...l.zen); u.mid0.value.set(...l.mid[0]); u.mid1.value.set(...l.mid[1]); u.low0.value.set(...l.low[0]); u.low1.value.set(...l.low[1]); u.stars.value = l.stars; };
const SKY_GLSL = `uniform vec3 glowDir, zen, mid0, mid1, low0, low1; uniform float stars; vec3 dawn(vec3 d){ float h = d.y + .2, g = pow(max(dot(normalize(vec3(d.x + 1e-4, 0., d.z)), glowDir), 0.), 2.6);
    vec3 mid = mix(mid0, mid1, g), low = mix(low0, low1, g);
    vec3 c = mix(low, mid, smoothstep(-.02, .17, h)); c = mix(c, zen, smoothstep(.10, .62, h)); return c; }`;
function makeSky(scene){
  const m = new THREE.ShaderMaterial({side:THREE.BackSide, depthWrite:false, uniforms:skyU(),
    vertexShader:'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader:`varying vec3 vD; ${NOISE_GLSL} ${SKY_GLSL}
      void main(){ vec3 d = normalize(vD); vec3 c = dawn(d); float a = atan(d.z, d.x); float cl = vn(vec2(a * 3.5, d.y * 30.)) * .6 + vn(vec2(a * 9., d.y * 60.)) * .4;
        { float b = atan(-d.z, -d.x), c2 = vn(vec2(b * 3.5 + 40., d.y * 30.)) * .6 + vn(vec2(b * 9. + 90., d.y * 60.)) * .4; cl = mix(cl, c2, smoothstep(2.2, 2.9, abs(a))); }   // no seam in the west, where the angle wraps round
        c *= 1. + .55 * smoothstep(.5, .85, cl) * smoothstep(-.2, -.1, d.y) * smoothstep(.36, .05, d.y);
        if (stars > .01 && d.y > -.2) { vec2 sp = vec2(a * 46. * sqrt(max(.05, 1. - d.y * d.y)), d.y * 60.); vec2 id = floor(sp), f = fract(sp) - .5; float h = h21(id), k = h21(id + 7.3); vec2 q = f - (vec2(h, k) - .5) * .7;
          c += vec3(.75, .85, 1.) * stars * step(.86, h) * smoothstep(.085, .0, length(q)) * (.25 + 1.4 * k * k) * smoothstep(-.12, .15, d.y) * (1. - smoothstep(.45, .75, cl) * .9); }
        vec3 room = vec3(.0075, .0095, .0155); c = mix(room, c * .78, smoothstep(-.40, -.17, d.y)); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`});
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), m); o.frustumCulled = false; o.renderOrder = -10; o.name = 'sky'; scene.add(o); return o;
}
function makeEnv(renderer, light){   // what gold and snow "see": the dawn sky above, a field of blue-white snow below
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  const g = new THREE.SphereGeometry(50, 32, 20), m = new THREE.ShaderMaterial({side:THREE.BackSide, uniforms:skyU(), vertexShader:'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader:`varying vec3 vD; ${SKY_GLSL} void main(){ vec3 d = normalize(vD); vec3 c = dawn(d) * vec3(1.35, 1.5, 1.6); c = mix(vec3(.10, .125, .18), c, smoothstep(-.06, .04, d.y)); float s = max(dot(d, normalize(vec3(${light.dir.map(v => v.toFixed(4)).join(',')}))), 0.); c += vec3(9., 5.4, 2.6) * ${light.sun > 1 ? '1.' : '.04'} * pow(s, 90.); gl_FragColor = vec4(c, 1.);
      #include <encodings_fragment>
    }`});
  setSky(m.uniforms, light); s.add(new THREE.Mesh(g, m)); const t = pm.fromScene(s, .02).texture; pm.dispose(); g.dispose(); m.dispose(); return t;
}
// Two shadow maps for the one sun: a sharp one that follows what you are looking at, and one for the whole city that is drawn once.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= all\( bvec2\( directLight\.visible, receiveShadow \) \) \? getShadow\( directionalShadowMap\[ i \][^;]*;/, m => `#if UNROLLED_LOOP_INDEX == 0
		{ vec3 q = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w; vec2 e = min(q.xy, 1. - q.xy); float inn = q.z < 1. ? smoothstep(.0, .03, min(e.x, e.y)) : 0.;
		#if NUM_DIR_LIGHT_SHADOWS > 1
		float sh = 1.; if (receiveShadow) { float a_ = inn > 0. ? getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.;
		float b_ = inn < 1. ? getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ) : 1.; sh = mix(b_, a_, inn); } directLight.color *= sh;
		#endif
		}
		#endif`);
// dull surfaces (snow, timber, stone, cloth) reflect the sky so blurred that it equals the light they already receive from it, so it is not worked out a second time
THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace(/radiance \+= getLightProbeIndirectRadiance\( geometry\.viewDir, geometry\.normal, ([^;]*);/, (m, rest) => `#ifdef ENVMAP_TYPE_CUBE_UV
		if ( material.specularRoughness > .78 ) radiance += iblIrradiance * RECIPROCAL_PI; else
	#endif
	${m}`);
function makeLights(scene, small){
  const D = new THREE.Vector3(...SUN_DIR), mk = (w, h, size, bias, nb) => { const l = new THREE.DirectionalLight(0xffbe8a, 0); l.castShadow = true; Object.assign(l.shadow.camera, {left:-w, right:w, top:h, bottom:-h, near:20, far:900}); l.shadow.mapSize.set(...size); l.shadow.bias = bias; l.shadow.normalBias = nb; scene.add(l, l.target); return l; };
  const sun = mk(104, 50, small ? [2048, 1024] : [4096, 2048], -.0005, .07), city = mk(400, 170, small ? [2048, 1024] : [4096, 2048], -.0012, .3); sun.intensity = 2.1; sun.shadow.camera.far = 620;
  city.target.position.set(151, -18, -29); city.position.copy(city.target.position).addScaledVector(D, 450);
  const hemi = new THREE.HemisphereLight(0x8fb4ec, 0x8a94a8, .27), fill = new THREE.DirectionalLight(0xc2cfe6, .34); fill.position.set(-90, 55, 25);   // cool light off the open sky and snow, so the white stone still reads in shade
  scene.add(hemi, fill); const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), D).normalize(), up = new THREE.Vector3().crossVectors(D, right), c = new THREE.Vector3(); let size = 0;
  function follow(p, dist){ const w = dist < 34 ? 30 : dist < 55 ? 52 : dist < 300 ? 104 : 150; if (w !== size) { size = w; Object.assign(sun.shadow.camera, {left:-w, right:w, top:w * .5, bottom:-w * .5}); sun.shadow.normalBias = .03 + .04 * Math.min(1, w / 104); sun.shadow.camera.updateProjectionMatrix(); }
    const tx = 2 * w / sun.shadow.mapSize.x, a = Math.round(p.dot(right) / tx) * tx, b = Math.round(p.dot(up) / tx) * tx; c.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(D, p.dot(D)); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(D, 300); }   // moves in whole shadow pixels, so edges don't crawl
  follow(new THREE.Vector3(-20, 0, 0), 100); 
  const turn = dir => { D.set(...dir); right.crossVectors(new THREE.Vector3(0, 1, 0), D).normalize(); up.crossVectors(D, right); city.position.copy(city.target.position).addScaledVector(D, 450); };   // the sun (or moon) stands somewhere else
  return {sun, city, hemi, fill, follow, turn};
}
const BURNING = [];   // roofs of the New Town set alight on the last morning, and smoke beyond: [x, y, z, flame size, from, height of the smoke]
function makeTorches(scene, kit, fires){   // on the gate deck, in the passage, along the walkway and among the besiegers
  const w = GATE.x0 + 2.2, list = [[w, GATE.deck + 1.9, -4.7], [w, GATE.deck + 1.9, 4.7], [GATE.x0 + 1.3, GATE.lower + 2.2, -2.45], [GATE.x0 + 1.3, GATE.lower + 2.2, 2.45]];
  for (const z of [-26.5, -44, 18, 48.5]) list.push([wallX(z) + WALL.inn - .2, WALL.floor + 1.95, z]); [[-66.5, 17], [-73.5, 40.5], [-67, -17], [-57, 5], [-61, 47]].forEach(([x, z]) => list.push([x, groundY(x, z) + 2.3, z]));
  list.forEach((p, i) => { p.push(0, i < 8 ? 0 : S3 + 20 + (i - 8) * .5, 1e9); }); const posts = (kit, from, to) => list.slice(from, to).forEach(([x, y, z], j) => { const i = from + j, h = i < 8 ? 1.7 : 2.3; kit.post(0x4a3626, x, y - h, z, h, .05); kit.post(0x2a211b, x, y - .15, z, .3, .1); }); posts(kit, 0, 8); staging(scene, 'torch-posts', t => t < S3 + 19 ? 0 : 1, k => posts(k, 8, 13));
  (fires || []).forEach(f => list.push([f.x, snowY(f.x, f.z) + .35, f.z, f.s || 1.6, f.t || campFrom(f.ord) + 1.5, 1e9]));   // camp fires: bigger flames, no post
  TYN.fires.forEach(([x, z], i) => list.push([x, snowY(x, z) + 2.3, z, 0, S4 + 3 + (i % 9) * .7, S5 + 5 + (i % 7) * .5]));   // torches where the fence is being built
  BURNING.forEach(b => list.push([b[0], b[1], b[2], b[3], b[4], 1e9, b[5], b[6] || 1]));
  TORCHES = list; const g = new THREE.OctahedronGeometry(.2, 1).scale(1, 2.1, 1), m = new THREE.MeshBasicMaterial({color:0xffffff}); m.color.setRGB(9, 3.6, .75); const im = new THREE.InstancedMesh(g, m, list.length); im.frustumCulled = false; im.name = 'flames'; scene.add(im);
  const lamps = [[-10.3, 11.4, 0, 1.5, 15], [-9.6, 19.6, 0, 1.1, 12], [-66.5, 2.9, 17, 1.3, 13]].map(([x, y, z, k, d]) => { const l = new THREE.PointLight(0xff8a3c, k, d, 2); l.position.set(x, y, z); l.k = k; scene.add(l); return l; });
  // a pool of light on the snow under each flame, seen only when it is dark
  const pool = new THREE.RingGeometry(.001, 1, 24, 7).rotateX(-PI / 2); paint(pool, (x, y, z) => Math.pow(Math.max(0, 1 - Math.hypot(x, z)), 2.2)); const pm = new THREE.MeshBasicMaterial({color:0xff7a2a, vertexColors:true, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-8}), pools = new THREE.InstancedMesh(pool, pm, list.length); pools.frustumCulled = false; pools.name = 'light-pools'; pools.renderOrder = 2; scene.add(pools);
  const flatAt = list.map(p => { if (p[0] > -13 && p[0] < 14 && Math.abs(p[2]) < 60 || p[6]) return null; const e = 1.6, nx = snowY(p[0] - e, p[2]) - snowY(p[0] + e, p[2]), nz = snowY(p[0], p[2] - e) - snowY(p[0], p[2] + e), n = new THREE.Vector3(nx, 2 * e, nz).normalize(), R = p[3] ? 6.5 : 5.2; return new THREE.Matrix4().compose(new THREE.Vector3(p[0], snowY(p[0], p[2]), p[2]).addScaledVector(n, .22), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), new THREE.Vector3(R, 1, R)); }), gone = new THREE.Matrix4().makeScale(0, 0, 0);
  const mm = new THREE.Matrix4(); return {lamps, update(t, dark){ pm.opacity = .42 * dark; pools.visible = dark > .02; list.forEach((p, i) => { if (t < p[4] || t > p[5] || p[6]) { im.setMatrixAt(i, gone); pools.setMatrixAt(i, gone); return; } pools.setMatrixAt(i, flatAt[i] || gone); const f = 1 + .16 * Math.sin(t * 11 + i * 2.1) + .1 * Math.sin(t * 23 + i); mm.makeScale(p[3] || 1, f * (p[3] || 1), p[3] || 1).setPosition(p[0] + .03 * Math.sin(t * 9 + i), p[1] + .22 * f * (p[3] || 1), p[2]); im.setMatrixAt(i, mm); }); im.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true; lamps.forEach((l, i) => { l.intensity = (i === 2 && t < list[8][4] ? 0 : 1 + dark * .8) * l.k * (1 + .1 * Math.sin(t * 9 + i) + .07 * Math.sin(t * 17 + i * 3)); }); }};
}
function makePuffs(scene, breath){
  const N = 1900, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
  const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', a); g.setAttribute('iC', b);
  const m = new THREE.ShaderMaterial({transparent:true, depthWrite:false, uniforms:{lit:{value:new THREE.Vector3(1, 1, 1)}}, vertexShader:`attribute vec4 iP, iC; varying vec4 vC; varying vec2 vU; varying float vS; void main(){ vC = iC; vU = uv - .5; vS = fract(iP.w * 7.3 + iP.x); vec4 p = viewMatrix * vec4(iP.xyz, 1.); p.xy += position.xy * iP.w * 2.; gl_Position = projectionMatrix * p; }`,
    fragmentShader:`varying vec4 vC; varying vec2 vU; varying float vS; uniform vec3 lit; ${NOISE_GLSL} void main(){ float d = length(vU) * 2.; float n = vn(vU * 5. + vS * 40.); float k = smoothstep(1., .15, d + (n - .5) * .55); gl_FragColor = vec4(vC.rgb * lit * .62, vC.a * k);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`}); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.name = 'puffs'; scene.add(o); const out = [];
  return {lit:m.uniforms.lit.value, update(t){ out.length = 0; puffsAt(t, out); if (breath) breath(t, out); const n = Math.min(N, out.length / 8); for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) { a.array[i * 4 + j] = out[i * 8 + j]; b.array[i * 4 + j] = out[i * 8 + 4 + j]; } } g.instanceCount = n; a.needsUpdate = b.needsUpdate = true; }};
}
