// The film look, carried over from the gym diorama (github.com/vladimirbrusov83-hub/thegym) and retuned for metres and snow:
// corner shadows (ambient occlusion), glow, colour grade, edge smoothing.
function makeLook(renderer, scene, camera, small){
  const gl2 = renderer.capabilities.isWebGL2, ftype = gl2 ? THREE.HalfFloatType : THREE.UnsignedByteType, L = THREE.LinearFilter;
  const target = (o) => new THREE.WebGLRenderTarget(1, 1, Object.assign({type:ftype, minFilter:L, magFilter:L, format:THREE.RGBAFormat, depthBuffer:false}, o));
  const main = target({depthBuffer:true}); main.depthTexture = new THREE.DepthTexture(1, 1); main.depthTexture.type = THREE.UnsignedIntType;
  const aoA = target({type:THREE.UnsignedByteType}), aoB = target({type:THREE.UnsignedByteType});
  const b4a = target(), b4b = target(), b8a = target(), b8b = target(), ldr = target({type:THREE.UnsignedByteType});
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false; qScene.add(quad);
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const shader = (fs, u) => new THREE.ShaderMaterial({vertexShader:VS, fragmentShader:'varying vec2 vUv;\n' + fs, uniforms:u, depthTest:false, depthWrite:false});
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qScene, qCam); };
  const V2 = () => ({value:new THREE.Vector2()});
  const LOOK = {exposure:1.0, ao:.94, aoRadius:1.5, aoWide:8, knee:.3, bloom:.22, threshold:1.5, sat:1.12, contrast:.26, vignette:.34};

  // corner shadows: for each pixel, how much of the half-sphere above the surface is blocked by nearby geometry (depth only, so
  // see-through walls that stop writing depth don't count)
  const aoM = shader(`
    uniform sampler2D tDepth; uniform mat4 proj, invProj; uniform vec2 texel; uniform float radius, wide;
    vec3 vpos(vec2 uv){ vec4 p = invProj * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2. - 1., 1.); return p.xyz / p.w; }
    void main(){
      vec2 at = (floor(vUv / texel - .25) + .5) * texel;   // this pass is half size, so its pixels fall between four depth pixels: always take the same one, or flat ground stripes
      if (texture2D(tDepth, at).x >= 1.) { gl_FragColor = vec4(1.); return; }
      vec3 P = vpos(at);
      vec3 px = vpos(at + vec2(texel.x, 0.)) - P, nx = P - vpos(at - vec2(texel.x, 0.));
      vec3 py = vpos(at + vec2(0., texel.y)) - P, ny = P - vpos(at - vec2(0., texel.y));
      vec3 N = normalize(cross(abs(px.z) < abs(nx.z) ? px : nx, abs(py.z) < abs(ny.z) ? py : ny));
      float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
      vec3 T = normalize(cross(N, abs(N.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), B = cross(N, T);
      float occ = 0., occW = 0., bias = .02 - P.z * .0015;
      for (int i = 0; i < NEAR + WIDE; i++) {   // first the creases (radius), then the broad shade under eaves, along walls and between houses (wide)
        bool big = i >= NEAR; float R = big ? wide : radius, fi = float(big ? i - NEAR : i), u = (fi + .5) / float(big ? WIDE : NEAR), a = n * 6.2831853 + fi * 2.3999632;
        vec3 dir = T * cos(a) * sqrt(u) + B * sin(a) * sqrt(u) + N * sqrt(1. - u);
        vec3 S = P + dir * R * mix(.12, 1., fract(fi * .618 + n));
        vec4 c = proj * vec4(S, 1.); vec2 suv = c.xy / c.w * .5 + .5;
        if (suv.x < 0. || suv.x > 1. || suv.y < 0. || suv.y > 1.) continue;
        float sz = vpos(suv).z;
        float o = step(S.z + bias * (big ? 3. : 1.), sz) * smoothstep(0., 1., R / abs(P.z - sz)); if (big) occW += o; else occ += o;
      }
      gl_FragColor = vec4(vec3((1. - occ / float(NEAR)) * pow(1. - .9 * occW / float(WIDE), 1.9)), 1.);
    }`, {tDepth:{value:main.depthTexture}, proj:{value:new THREE.Matrix4()}, invProj:{value:new THREE.Matrix4()}, texel:V2(), radius:{value:LOOK.aoRadius}, wide:{value:LOOK.aoWide}}); aoM.defines = small ? {NEAR:8, WIDE:6} : {NEAR:12, WIDE:12};
  // soften the noisy result without bleeding across edges (a person in front of a wall keeps a clean outline)
  const blurAoM = shader(`
    uniform sampler2D tAO, tDepth; uniform vec2 texel; uniform float near, far;
    float lz(vec2 uv){ float d = texture2D(tDepth, uv).x; return near * far / (far - d * (far - near)); }
    void main(){
      float z0 = lz(vUv), s = 0., w = 0.;
      for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { vec2 o = vec2(float(i), float(j)) * texel;
        float k = exp(-abs(lz(vUv + o) - z0) / (.04 * z0)); s += texture2D(tAO, vUv + o).r * k; w += k; }
      gl_FragColor = vec4(vec3(s / w), 1.);
    }`, {tAO:{value:aoA.texture}, tDepth:{value:main.depthTexture}, texel:V2(), near:{value:camera.near}, far:{value:camera.far}});
  // glow: keep only what is brighter than white, blur it twice at two sizes
  const brightM = shader(`
    uniform sampler2D tIn; uniform vec2 texel; uniform float th;
    void main(){ vec3 c = .25 * (texture2D(tIn, vUv + texel * vec2(-1., -1.)).rgb + texture2D(tIn, vUv + texel * vec2(1., -1.)).rgb
      + texture2D(tIn, vUv + texel * vec2(-1., 1.)).rgb + texture2D(tIn, vUv + texel).rgb);
      float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + .6, l), 1.); }`, {tIn:{value:null}, texel:V2(), th:{value:LOOK.threshold}});
  const blurM = shader(`
    uniform sampler2D tIn; uniform vec2 dir;
    void main(){ vec3 c = texture2D(tIn, vUv).rgb * .227027;
      c += (texture2D(tIn, vUv + dir * 1.384615).rgb + texture2D(tIn, vUv - dir * 1.384615).rgb) * .316216;
      c += (texture2D(tIn, vUv + dir * 3.230769).rgb + texture2D(tIn, vUv - dir * 3.230769).rgb) * .070270;
      gl_FragColor = vec4(c, 1.); }`, {tIn:{value:null}, dir:V2()});
  // the grade: corner shadows in, glow added, filmic tone curve, a touch more colour, cool shadows / warm highlights, soft vignette
  const gradeM = shader(`
    uniform sampler2D tColor, tAO, tB4, tB8; uniform float exposure, aoAmt, bloom, sat, contrast, vig, aspect, knee;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    void main(){
      vec3 c = texture2D(tColor, vUv).rgb;
      float b = max(c.r, max(c.g, c.b)); c *= mix(1., texture2D(tAO, vUv).r, aoAmt * mix(1., .62, smoothstep(.5, 1.5, b)));   // direct sun reaches into corners, so they darken less there
      b = max(c.r, max(c.g, c.b)); if (b > knee) c *= (knee + (b - knee) / (1. + (b - knee) * 1.15)) / b;   // sunlit snow keeps its relief instead of burning out to white
      c += (texture2D(tB4, vUv).rgb + texture2D(tB8, vUv).rgb) * bloom;
      c = aces(c * exposure * 1.6);
      float l = dot(c, vec3(.2126, .7152, .0722));
      c = max(mix(vec3(l), c, sat), 0.);
      c *= mix(vec3(.93, .985, 1.09), vec3(1.05, 1., .94), smoothstep(.03, .6, l));
      c = toSRGB(clamp(c, 0., 1.));
      c = mix(c, c * c * (3. - 2. * c), contrast);
      vec2 d = (vUv - .5) * vec2(aspect, 1.); c *= 1. - vig * smoothstep(.2, 1.1, dot(d, d) * 1.6);
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
      gl_FragColor = vec4(c, 1.);
    }`, {tColor:{value:main.texture}, tAO:{value:aoB.texture}, tB4:{value:b4b.texture}, tB8:{value:b8b.texture}, exposure:{value:LOOK.exposure}, knee:{value:LOOK.knee},
      aoAmt:{value:LOOK.ao}, bloom:{value:LOOK.bloom}, sat:{value:LOOK.sat}, contrast:{value:LOOK.contrast}, vig:{value:LOOK.vignette}, aspect:{value:1}});
  // smoothing of jagged edges (FXAA), straight to the screen
  const fxaaM = shader(`
    uniform sampler2D tIn; uniform vec2 texel;
    void main(){
      vec3 W = vec3(.299, .587, .114), M = texture2D(tIn, vUv).rgb;
      float a = dot(texture2D(tIn, vUv + texel * vec2(-1., -1.)).rgb, W), b = dot(texture2D(tIn, vUv + texel * vec2(1., -1.)).rgb, W);
      float c = dot(texture2D(tIn, vUv + texel * vec2(-1., 1.)).rgb, W), d = dot(texture2D(tIn, vUv + texel).rgb, W), m = dot(M, W);
      float lo = min(m, min(min(a, b), min(c, d))), hi = max(m, max(max(a, b), max(c, d)));
      vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d));
      float red = max((a + b + c + d) * .03125, 1. / 128.), rcp = 1. / (min(abs(dir.x), abs(dir.y)) + red);
      dir = clamp(dir * rcp, -8., 8.) * texel;
      vec3 A = .5 * (texture2D(tIn, vUv - dir / 6.).rgb + texture2D(tIn, vUv + dir / 6.).rgb);
      vec3 Bc = A * .5 + .25 * (texture2D(tIn, vUv - dir * .5).rgb + texture2D(tIn, vUv + dir * .5).rgb);
      float lb = dot(Bc, W); gl_FragColor = vec4(lb < lo || lb > hi ? A : Bc, 1.);
    }`, {tIn:{value:ldr.texture}, texel:V2()});

  // compile every effect now: a shader this device can't run throws here and the page falls back to the plain render
  [aoM, blurAoM, brightM, blurM, gradeM, fxaaM].forEach(m => { quad.material = m; renderer.compile(qScene, qCam);
    const mp = renderer.properties.get(m), pr = mp.currentProgram || mp.program; if (!pr || (pr.diagnostics && !pr.diagnostics.runnable)) throw new Error('effect shader failed'); });
  let on = true, aoOn = true, W = 1, H = 1;
  const size = new THREE.Vector2();
  function setSize(){
    renderer.getDrawingBufferSize(size); W = size.x; H = size.y;
    const w2 = Math.max(1, W >> 1), h2 = Math.max(1, H >> 1), w4 = Math.max(1, W >> 2), h4 = Math.max(1, H >> 2), w8 = Math.max(1, W >> 3), h8 = Math.max(1, H >> 3);
    main.setSize(W, H); ldr.setSize(W, H); aoA.setSize(w2, h2); aoB.setSize(w2, h2); b4a.setSize(w4, h4); b4b.setSize(w4, h4); b8a.setSize(w8, h8); b8b.setSize(w8, h8);
    aoM.uniforms.texel.value.set(1 / W, 1 / H); blurAoM.uniforms.texel.value.set(1 / w2, 1 / h2);
    fxaaM.uniforms.texel.value.set(1 / W, 1 / H); gradeM.uniforms.aspect.value = W / H;
  }
  function plain(){   // no post effects: let three do the tone curve and colour conversion itself
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = LOOK.exposure; renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setRenderTarget(null); renderer.render(scene, camera);
    renderer.outputEncoding = THREE.LinearEncoding; renderer.toneMapping = THREE.NoToneMapping;
  }
  function render(dt){
    if (!on) return plain();
    renderer.setRenderTarget(main); renderer.render(scene, camera);
    if (aoOn) {
      aoM.uniforms.proj.value.copy(camera.projectionMatrix); aoM.uniforms.invProj.value.copy(camera.projectionMatrixInverse);
      run(aoM, aoA); run(blurAoM, aoB);
    }
    brightM.uniforms.tIn.value = main.texture; brightM.uniforms.texel.value.set(1.5 / W, 1.5 / H); run(brightM, b4a);
    blurM.uniforms.tIn.value = b4a.texture; blurM.uniforms.dir.value.set(4 / W, 0); run(blurM, b4b);
    blurM.uniforms.tIn.value = b4b.texture; blurM.uniforms.dir.value.set(0, 4 / H); run(blurM, b4a);
    blurM.uniforms.tIn.value = b4a.texture; blurM.uniforms.dir.value.set(8 / W, 0); run(blurM, b8a);
    blurM.uniforms.tIn.value = b8a.texture; blurM.uniforms.dir.value.set(0, 8 / H); run(blurM, b8b);
    gradeM.uniforms.tB4.value = b4a.texture;
    run(gradeM, ldr); run(fxaaM, null);
  }
  return {render, setSize, LOOK, u:gradeM.uniforms, set:v => { on = v; }, get on(){ return on; }, aoLight:() => { aoM.defines = {NEAR:6, WIDE:5}; aoM.needsUpdate = true; }, ao:v => { aoOn = v; gradeM.uniforms.aoAmt.value = v ? LOOK.ao : 0; }};
}
