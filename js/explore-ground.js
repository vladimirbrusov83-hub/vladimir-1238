// "Explore": what is drawn on the snow for the tactics: shaded areas, bands and arrows. Nothing here exists until a tactics view is open.
'use strict';
function makeExploreGround(scene){
  const INK = {pale:0xfff3d6, blue:0x2466d6, red:0xcc3a22}, EDGE = {pale:0x5a4a2a, blue:0x0a1c40, red:0x3d0d06}, GROW = .75, drawn = [], growing = [];
  const reveal = (m, n, k) => [m, ...m.children].forEach(q => q.geometry.setDrawRange(0, k >= 1 ? Infinity : Math.floor(n * k / 24) * 24));
  // s: {area:[4 corners]} or {line:[points], width} or {arrow:[points], width}, color, dash. old: from an earlier step, fainter. from: when it begins to run over the ground
  function draw(s, old, from){
    const edge = Math.max(.4, (s.width || 0) * .13), P = [], R = [], A = [], SKIP = new Set(); let I = [];
    const quads = (n, m) => { for (let i = 0; i < n; i++) for (let j = 0, a = i * (m + 1); j < m; j++, a++) I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); };
    if (s.area) { const [a, b, c, d] = s.area, N = 64; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const at = k => lerp(lerp(a[k], b[k], i / N), lerp(d[k], c[k], i / N), j / N), x = at(0), z = at(1); P.push(x, snowY(x, z) + .5, z); A.push(1, 1, 1, i % N && j % N ? old ? .06 : .3 : 1); } quads(N, N); }
    else {
      const pts = (s.line || s.arrow).map(p => new THREE.Vector3(p[0], 0, p[1])), bent = s.arrow && pts.length > 2, way = bent ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : new THREE.CurvePath(), w = s.width / 2; if (!bent) pts.slice(1).forEach((p, i) => way.add(new THREE.LineCurve3(pts[i], p)));
      const len = way.getLength(), at = u => bent ? way.getPointAt(clamp(u, 0, 1)) : way.getPoint(clamp(u, 0, 1)), head = s.arrow ? Math.min(s.width * 2.1, len * .45) : 0, step = Math.max(1, len / 900), n = Math.ceil((len - head) / step), rows = [], gap = Math.max(4, Math.round(7 / step));
      for (let i = 0; i <= n; i++) { rows.push([(len - head) * i / n, s.arrow ? w * lerp(.5, 1, i / n) : w]); if (s.dash && i < n - 1 && i % (gap * 2) >= gap) SKIP.add(i); }
      if (head) for (let i = 0; i <= 6; i++) rows.push([len - head + head * i / 6, w * 2.6 * (1 - i / 6)]);
      rows.forEach(([d, r], i) => { const last = i === rows.length - 1, rim = r + (head && i > n ? edge * 1.6 : edge), d2 = (last || i === n + 1 ? last ? edge * 1.8 : -edge : i ? 0 : -edge), p = at(d / len), t = at((d + 1.5) / len).sub(at((d - 1.5) / len)).normalize();
        for (let j = -2; j <= 2; j++) { let x = p.x - t.z * r * j / 2, z = p.z + t.x * r * j / 2; P.push(x, snowY(x, z) + .7, z); x = p.x + t.x * d2 - t.z * rim * j / 2; z = p.z + t.z * d2 + t.x * rim * j / 2; R.push(x, snowY(x, z) + .55, z); } });
      quads(rows.length - 1, 4); if (SKIP.size) I = I.filter((_, k) => !SKIP.has(Math.floor(k / 24))); }
    const geo = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(I); return g; }, mat = (color, opacity, x) => new THREE.MeshBasicMaterial(Object.assign({color, opacity, transparent:true, side:THREE.DoubleSide, depthWrite:false, fog:false}, x));
    const k = (s.color === 'pale' ? .8 : .94) * (old ? .4 : 1), m = new THREE.Mesh(geo(P, s.area && A), mat(INK[s.color], k, {vertexColors:!!s.area})); m.name = 'explore'; m.renderOrder = 5 + drawn.length;
    const under = new THREE.Mesh(m.geometry, mat(INK[s.color], k * .45, {vertexColors:!!s.area, depthFunc:THREE.GreaterDepth})); under.renderOrder = 200 + drawn.length; m.add(under);   // behind walls, houses and trees it shines through, fainter
    if (R.length && !old) { const e = new THREE.Mesh(geo(R), mat(EDGE[s.color], .8)); e.renderOrder = 4; m.add(e); }
    scene.add(m); drawn.push(m); if (from !== undefined && !s.area) { growing.push({m, from, n:I.length}); reveal(m, I.length, 0); } }
  function grow(now){ if (!growing.length) return false; for (const q of growing) reveal(q.m, q.n, clamp((now - q.from) / 1000 / GROW, 0, 1) ** .8); for (let i = growing.length; i--;) if (now >= growing[i].from + GROW * 1000) growing.splice(i, 1); return true; }   // true while something still runs over the ground
  function wipe(){ growing.length = 0; drawn.splice(0).forEach(m => { scene.remove(m); [m, ...m.children].forEach(q => { q.geometry.dispose(); q.material.dispose(); }); }); }
  return {draw, grow, wipe, drawn}; }
