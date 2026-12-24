/* Sprites and particles: muzzle flashes, tracers, fire, smoke, blood, beams, decals and shadows.
   Two instanced draws a frame (one additive, one blended), all cells drawn from a small procedural atlas. */
const FX = (() => {
  const S = 128, COLS = 4, CELLS = { glow: 0, star: 1, streak: 2, smoke: 3, ring: 4, blood: 5, fire: 6, bolt: 7, shadow: 8, scorch: 9, lane: 10, mark: 11 };
  const c = document.createElement('canvas'); c.width = S * COLS; c.height = S * 3; const x = c.getContext('2d');
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const cell = (k, f) => { x.save(); x.translate((k % COLS) * S + S / 2, (k / COLS | 0) * S + S / 2); x.beginPath(); x.rect(-S / 2, -S / 2, S, S); x.clip(); f(); x.restore(); };
  const rad = (cx, cy, R0, stops) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, R0); for (const [o, a] of stops) g.addColorStop(o, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(cx - R0, cy - R0, R0 * 2, R0 * 2); };
  cell(0, () => rad(0, 0, 62, [[0, 1], [.18, .75], [.45, .22], [.75, .05], [1, 0]]));
  cell(1, () => { rad(0, 0, 40, [[0, 1], [.35, .9], [1, 0]]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r() * .5, L = 34 + r() * 28, w = 6 + r() * 6; x.save(); x.rotate(a); const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.quadraticCurveTo(L * .4, -w * .4, L, 0); x.quadraticCurveTo(L * .4, w * .4, 0, w); x.fill(); x.restore(); } });
  cell(2, () => { const d = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = i / S, v = Math.abs(j / S - .5) * 2, a = Math.pow(Math.max(0, 1 - v), 2.2) * Math.min(1, u * 1.6) * Math.min(1, (1 - u) * 9), q = (j * S + i) * 4; d.data[q] = d.data[q + 1] = d.data[q + 2] = 255; d.data[q + 3] = 255 * a; } x.putImageData(d, 2 * S, 0); });
  cell(3, () => { for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = r() * 30; rad(Math.cos(a) * q, Math.sin(a) * q, 14 + r() * 18, [[0, .2], [.6, .1], [1, 0]]); } });
  cell(4, () => rad(0, 0, 62, [[0, 0], [.66, 0], [.84, .9], [.9, 1], [1, 0]]));
  cell(5, () => { x.fillStyle = '#fff'; for (let i = 0; i < 34; i++) { const a = r() * 6.28, q = Math.pow(r(), 1.5) * 52, s = (1 - q / 62) * 17 * (.4 + r()); x.globalAlpha = .75; x.beginPath(); x.ellipse(Math.cos(a) * q, Math.sin(a) * q, s * (1 + r()), s, a, 0, 7); x.fill(); } x.globalAlpha = 1; });
  cell(6, () => { for (let i = 0; i < 20; i++) { const a = r() * 6.28, q = r() * 26; rad(Math.cos(a) * q, Math.sin(a) * q, 12 + r() * 20, [[0, .5], [.5, .22], [1, 0]]); } });
  cell(7, () => { for (const [w, a] of [[16, .18], [7, .45], [2.6, 1]]) { x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); let sd = 3; for (let i = 0; i <= 12; i++) { sd = sd * 16807 % 2147483647; const y = i === 0 || i === 12 ? 0 : ((sd % 100) / 100 - .5) * 46; x.lineTo(-64 + i * 10.7, y); } x.stroke(); } });
  cell(8, () => rad(0, 0, 60, [[0, .9], [.4, .62], [.75, .2], [1, 0]]));
  cell(9, () => { for (let i = 0; i < 40; i++) { const a = r() * 6.28, q = Math.pow(r(), .8) * 44; rad(Math.cos(a) * q, Math.sin(a) * q, 8 + r() * 14, [[0, .3], [1, 0]]); } });
  cell(10, () => { x.fillStyle = 'rgba(255,255,255,.34)'; x.fillRect(-60, -60, 120, 120); x.fillStyle = '#fff'; x.fillRect(-60, -60, 6, 120); x.fillRect(54, -60, 6, 120); for (let i = -2; i < 3; i++) { x.beginPath(); const y = i * 26; x.moveTo(-26, y - 9); x.lineTo(0, y + 9); x.lineTo(26, y - 9); x.lineTo(26, y - 1); x.lineTo(0, y + 17); x.lineTo(-26, y - 1); x.fill(); } });
  cell(11, () => { rad(0, 0, 60, [[0, .28], [.8, .42], [.86, 1], [.95, 1], [1, 0]]); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillRect(20, -4, 24, 8); } });
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;

  const F = 16;
  function sys(max, additive, order) {
    const buf = new T.InstancedInterleavedBuffer(new Float32Array(max * F), F, 1); buf.setUsage(T.DynamicDrawUsage);
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, -.5, 0, 1, -.5, 0, 1, .5, 0, 0, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    [['iPos', 3, 0], ['iDir', 3, 3], ['iSize', 2, 6], ['iMisc', 3, 8], ['iCol', 4, 11]].forEach(([n, s, o]) => g.setAttribute(n, new T.InterleavedBufferAttribute(buf, s, o)));
    const m = new T.ShaderMaterial({ uniforms: { map: { value: t } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: additive ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: `attribute vec3 iPos,iDir,iMisc;attribute vec2 iSize;attribute vec4 iCol;varying vec2 vU;varying vec4 vC;
      void main(){vC=iCol;float cell=iMisc.y,mode=iMisc.z;vec2 q=vec2(position.x-.5,position.y);vec4 mv;
      vU=(vec2(mod(cell,4.),2.-floor(cell/4.))+vec2(position.x,position.y+.5)*.98+.01)/vec2(4.,3.);
      if(mode<.5){mv=viewMatrix*vec4(iPos,1.);float s=sin(iMisc.x),c=cos(iMisc.x);q*=iSize;mv.xy+=vec2(q.x*c-q.y*s,q.x*s+q.y*c);}
      else if(mode<1.5){float s=sin(iMisc.x),c=cos(iMisc.x);q*=iSize;mv=viewMatrix*vec4(iPos+vec3(q.x*c-q.y*s,0.,-(q.x*s+q.y*c)),1.);}
      else{vec3 a=(viewMatrix*vec4(iPos,1.)).xyz,b=(viewMatrix*vec4(iPos+iDir,1.)).xyz,d=b-a;vec3 w=normalize(cross(d,a)+1e-5)*iSize.y;mv=vec4(mix(a,b,position.x)+w*position.y,1.);}
      gl_Position=projectionMatrix*mv;}`,
      fragmentShader: 'uniform sampler2D map;varying vec2 vU;varying vec4 vC;void main(){float a=texture2D(map,vU).a*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,a);}' });
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; scene.add(o); const A = buf.array; let n = 0;
    return {
      begin() { n = 0; }, end() { g.instanceCount = n; o.visible = n > 0; buf.updateRange.count = n * F; buf.needsUpdate = true; },
      push(cell, px, py, pz, w, h, rot, cr, cg, cb, ca, mode = 0, dx = 0, dy = 0, dz = 0) { if (n >= max) return; const i = n++ * F; A[i] = px; A[i + 1] = py; A[i + 2] = pz; A[i + 3] = dx; A[i + 4] = dy; A[i + 5] = dz; A[i + 6] = w; A[i + 7] = h; A[i + 8] = rot; A[i + 9] = cell; A[i + 10] = mode; A[i + 11] = cr; A[i + 12] = cg; A[i + 13] = cb; A[i + 14] = ca; }
    };
  }
  const ground = sys(900, false, 1), norm = sys(700, false, 4), add = sys(1500, true, 5);

  /* particles: plain objects, moved in step(), written to the sprite buffers in draw() */
  let ps = [], decals = [];
  const MAX = 950;
  function p(o) { if (ps.length >= MAX * quality) return; o.L = o.l; ps.push(Object.assign({ c: 0, add: 1, vx: 0, vy: 0, vz: 0, gy: 0, drag: 0, s: .5, s2: undefined, rot: rnd(6.28), vr: 0, r: 1, g: 1, b: 1, a: 1, stretch: 0 }, o)); }
  function decal(c, x, z, s, r, g, b, a, l = 14, rot = rnd(6.28)) { if (decals.length > 170) decals.shift(); decals.push({ c, x, z, s, r, g, b, a, l, rot, y: .02 + rnd(.02) }); }
  const C = CELLS;
  const api = {
    C, ground, norm, add, p, decal,
    clear() { ps = []; decals = []; },
    flash(x, y, z, s, r, g, b) { p({ c: C.star, x, y, z, s, s2: s * .5, l: .055, r, g, b, a: 1 }); p({ c: C.glow, x, y, z, s: s * 2.2, l: .07, r, g: g * .8, b: b * .7, a: .55 }); },
    sparks(x, y, z, n, r = 1, g = .75, b = .3, v = 6) { for (let i = 0; i < n; i++) p({ c: C.streak, x, y, z, vx: rnd(-v, v), vy: rnd(1, v), vz: rnd(-v * .3, v), gy: -14, s: .07, stretch: .05, l: rnd(.18, .4), r, g, b }); },
    blood(x, y, z, n, k = 1) { for (let i = 0; i < n; i++) p({ c: i % 3 ? C.blood : C.smoke, add: 0, x: x + rnd(-.15, .15), y, z, vx: rnd(-1.6, 1.6) * k, vy: rnd(.4, 3) * k, vz: rnd(-3.5, .8) * k, gy: -9, s: rnd(.12, .3) * k, s2: rnd(.4, .8) * k, l: rnd(.25, .5), r: .22, g: .004, b: .004, a: .85, vr: rnd(-4, 4) }); },
    smoke(x, y, z, s, l = .9, k = .25, a = .4) { p({ c: C.smoke, add: 0, x, y, z, vx: rnd(-.5, .5), vy: rnd(.6, 1.6), vz: rnd(-.4, .4), s, s2: s * 2.4, l, r: k, g: k, b: k, a, vr: rnd(-1, 1) }); },
    boom(x, y, z, s) {
      p({ c: C.glow, x, y: y + .4, z, s: s * 5, s2: s * 3, l: .16, r: 1, g: .72, b: .4 }); p({ c: C.star, x, y: y + .4, z, s: s * 2.6, s2: s * 4, l: .1, r: 1, g: .9, b: .7 });
      p({ c: C.ring, m: 1, x, y: .08, z, s: s * .6, s2: s * 4.4, l: .32, r: 1, g: .6, b: .3, a: .7 });
      for (let i = 0; i < 7; i++) { const a = rnd(6.28), v = rnd(.6, 2.4) * s; p({ c: C.fire, x: x + rnd(-.3, .3) * s, y: y + rnd(.6) * s, z: z + rnd(-.3, .3) * s, vx: Math.cos(a) * v, vy: rnd(.6, 2.6) * s, vz: Math.sin(a) * v, drag: 3, s: s * rnd(.5, .9), s2: s * rnd(1.2, 1.9), l: rnd(.25, .5), r: 1, g: rnd(.32, .55), b: .08, a: .95, vr: rnd(-3, 3) }); }
      for (let i = 0; i < 5; i++) p({ c: C.smoke, add: 0, x: x + rnd(-.5, .5) * s, y: y + rnd(.3, 1) * s, z: z + rnd(-.5, .5) * s, vx: rnd(-.7, .7), vy: rnd(.8, 2), vz: rnd(-.7, .7), s: s * .7, s2: s * 2.2, l: rnd(.6, 1.1), r: .09, g: .08, b: .08, a: .5, vr: rnd(-1, 1) });
      api.sparks(x, y + .3, z, 7, 1, .7, .3, 5 + s * 3); decal(C.scorch, x, z, s * 2.4, .02, .018, .016, .75);
    },
    step(dt, scroll) {
      for (const q of ps) { q.l -= dt; if (q.follow) continue; const d = q.drag ? Math.exp(-q.drag * dt) : 1; q.vx *= d; q.vz *= d; q.vy = q.vy * d + q.gy * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt + scroll; q.rot += q.vr * dt; if (q.y < .03 && q.gy) { q.y = .03; q.vy *= -.3; q.vx *= .6; q.vz *= .6; } }
      ps = ps.filter(q => q.l > 0);
      for (const d of decals) { d.z += scroll; d.l -= dt; } decals = decals.filter(d => d.z < 16 && d.l > 0);
    },
    draw() {
      for (const d of decals) ground.push(d.c, d.x, d.y, d.z, d.s, d.s, d.rot, d.r, d.g, d.b, d.a * Math.min(1, d.l));
      for (const q of ps) { const k = q.l / q.L, s = q.s2 === undefined ? q.s : mix(q.s2, q.s, k), a = q.a * Math.min(1, k * 2.2), S = q.add ? add : norm; if (q.stretch) S.push(q.c, q.x, q.y, q.z, s, s, 0, q.r, q.g, q.b, a, 2, q.vx * q.stretch, q.vy * q.stretch, q.vz * q.stretch); else (q.m ? (q.add ? add : ground) : S).push(q.c, q.x, q.y, q.z, s, s, q.rot, q.r, q.g, q.b, a, q.m || 0); }
    },
    begin() { ground.begin(); norm.begin(); add.begin(); }, end() { ground.end(); norm.end(); add.end(); }, get n() { return ps.length; }
  };
  /* ground decals use mode 1 */
  const gp = ground.push; ground.push = (c, x, y, z, w, h, rot, r, g, b, a) => gp(c, x, y, z, w, h, rot, r, g, b, a, 1);
  return api;
})();
