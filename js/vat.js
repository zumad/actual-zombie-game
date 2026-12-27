/* Skinned crowds: each model carries its mesh, 27 bones and every pose of every move. The poses sit in a small float
   texture and the graphics card bends the mesh, so hundreds of characters draw in one call each and moves can blend
   into each other. Files come from tools/bake_all.py. */
const VAT = (() => {
  /* model files are base64 lines in a JSON array, so any web host serves them as plain text */
  function unpack(lines) { const parts = lines.map(atob), out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) for (let i = 0; i < p.length; i++) out[o++] = p.charCodeAt(i); return out.buffer; }
  /* poses: a turn (quaternion) and an offset per bone become three texels, the rows of its matrix */
  function poses(h, src) {
    const B = h.bones, W = B * 3, tex = new Float32Array(W * h.frames * 4), s = h.tlo.map((l, i) => (h.thi[i] - l) / 65535);
    for (let i = 0, p = 0, d = 0; i < h.frames * B; i++, p += 14, d += 12) {
      const k = h.sc[i % B], x = src.getInt16(p, true) / 32767, y = src.getInt16(p + 2, true) / 32767, z = src.getInt16(p + 4, true) / 32767, w = src.getInt16(p + 6, true) / 32767;
      tex[d] = k * (1 - 2 * (y * y + z * z)); tex[d + 1] = k * 2 * (x * y - z * w); tex[d + 2] = k * 2 * (x * z + y * w);
      tex[d + 4] = k * 2 * (x * y + z * w); tex[d + 5] = k * (1 - 2 * (x * x + z * z)); tex[d + 6] = k * 2 * (y * z - x * w);
      tex[d + 8] = k * 2 * (x * z - y * w); tex[d + 9] = k * 2 * (y * z + x * w); tex[d + 10] = k * (1 - 2 * (x * x + y * y));
      for (let q = 0; q < 3; q++) tex[d + 3 + q * 4] = h.tlo[q] + s[q] * src.getUint16(p + 8 + q * 2, true);
    }
    const dt = new T.DataTexture(tex, W, h.frames, T.RGBAFormat, T.FloatType); dt.minFilter = dt.magFilter = T.NearestFilter; dt.needsUpdate = true; return dt;
  }
  async function load(name, big) { // big: the full-detail sibling, whose texture and moves the low-detail mesh uses
    const [buf, map] = await Promise.all([
      fetch(`models/${name}.json`).then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r.json(); }).then(unpack),
      big ? big.map : new Promise((ok, no) => new T.TextureLoader().load(`models/${name}.webp`, ok, undefined, () => no(new Error(name + '.webp'))))]);
    const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    let p = 4 + n; const ix = new Uint16Array(buf, p, h.t * 3); p += h.t * 6; if (p % 4) p += 2;
    const uv = new Uint16Array(buf, p, h.v * 2); p += h.v * 4;
    const src = new DataView(buf), s = h.lo.map((l, i) => (h.hi[i] - l) / 65535), pos = new Float32Array(h.v * 3), nor = new Float32Array(h.v * 3), bi = new Uint8Array(h.v * 4), bw = new Uint8Array(h.v * 4);
    for (let v = 0; v < h.v; v++, p += 16) {
      for (let k = 0; k < 3; k++) pos[v * 3 + k] = h.lo[k] + s[k] * src.getUint16(p + k * 2, true);
      let x = src.getUint8(p + 6) / 127.5 - 1, y = src.getUint8(p + 7) / 127.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const q = x; x = (1 - Math.abs(y)) * (q >= 0 ? 1 : -1); y = (1 - Math.abs(q)) * (y >= 0 ? 1 : -1); }
      const l = Math.hypot(x, y, z) || 1; nor[v * 3] = x / l; nor[v * 3 + 1] = y / l; nor[v * 3 + 2] = z / l;
      for (let k = 0; k < 4; k++) { bi[v * 4 + k] = src.getUint8(p + 8 + k); bw[v * 4 + k] = src.getUint8(p + 12 + k); }
      if (big) { /* the far mesh follows its two strongest bones only, which halves the work */ const o = v * 4, q = [0, 1, 2, 3].sort((a, b) => bw[o + b] - bw[o + a]), i = q.map(k => bi[o + k]), a = bw[o + q[0]], w = Math.round(255 * a / (a + bw[o + q[1]])); bi.set([i[0], i[1], 0, 0], o); bw.set([w, 255 - w, 0, 0], o); }
    }
    map.encoding = T.sRGBEncoding; map.anisotropy = 4; if (big) { h.clips = big.h.clips; h.bones = big.h.bones; }
    const g = new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(ix, 1));
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2, true));
    g.setAttribute('bi', new T.BufferAttribute(bi, 4)); g.setAttribute('bw', new T.BufferAttribute(bw, 4, true));
    return { name, h, g, bones: big ? 2 : 4, dt: big ? big.dt : poses(h, new DataView(buf, p)), map };
  }
  /* material: Lambert plus bone skinning, a rim light and a glow for the flat colour swatches (eyes, lights) */
  const rim = { value: new T.Color(.5, .6, .8) };
  function material(m, o = {}) {
    const mat = new T.MeshLambertMaterial({ map: m.map, side: T.FrontSide });
    mat.onBeforeCompile = s => {
      s.uniforms.vat = { value: m.dt }; s.uniforms.rim = rim; s.uniforms.rimK = { value: o.rim === undefined ? .22 : o.rim }; s.uniforms.glow = { value: o.glow === undefined ? 2.5 : o.glow };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform highp sampler2D vat; attribute vec4 bi, bw, frm; varying float vRim;
        mat3x4 bone(int r){mat3x4 m=mat3x4(0.);for(int k=0;k<${m.bones};k++){float w=bw[k];if(w>0.){int c=int(bi[k]+.5)*3;m[0]+=w*texelFetch(vat,ivec2(c,r),0);m[1]+=w*texelFetch(vat,ivec2(c+1,r),0);m[2]+=w*texelFetch(vat,ivec2(c+2,r),0);}}return m;}`)
        .replace('#include <beginnormal_vertex>', `mat3x4 sk=bone(int(frm.x));if(frm.z>0.)sk=sk*(1.-frm.z)+bone(int(frm.y))*frm.z;
        float mx=fract(frm.w);if(mx>0.)sk=sk*(1.-mx)+bone(int(frm.w))*mx;vec3 objectNormal=normalize(normal*mat3(sk[0].xyz,sk[1].xyz,sk[2].xyz));`)
        .replace('#include <begin_vertex>', `vec3 transformed=vec4(position,1.)*sk;`)
        .replace('#include <project_vertex>', `#include <project_vertex>
        vRim=pow(1.-clamp(dot(normalize(transformedNormal),normalize(-mvPosition.xyz)),0.,1.),2.5);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 rim;uniform float glow,rimK;varying float vRim;`)
        .replace('vec3 outgoingLight = ', `if(vUv.x>.9766&&vUv.y<.047)totalEmissiveRadiance+=diffuseColor.rgb*glow;
        totalEmissiveRadiance+=rim*vRim*rimK;vec3 outgoingLight = `);
    };
    mat.customProgramCacheKey = () => 'vat' + m.bones;
    return mat;
  }
  function crowd(m, max, o) {
    const g = m.g.clone(), f = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); f.setUsage(T.DynamicDrawUsage); g.setAttribute('frm', f);
    const i = new T.InstancedMesh(g, material(m, o), max); i.frustumCulled = false; i.setColorAt(0, new T.Color(1, 1, 1));
    i.instanceMatrix.setUsage(T.DynamicDrawUsage); i.instanceColor.setUsage(T.DynamicDrawUsage); i.frm = f; i.max = max; i.m = m; i.count = 0; return i;
  }
  /* write the pose of instance i: position t (0..1) of a clip; once = play it one time instead of looping.
     clip2, t2, k: blend that share of another pose in, which is how one move flows into the next */
  const at = (m, clip, t, once) => { const [a, n] = m.h.clips[clip] || m.h.clips.walk; return a + (once ? clamp(t, 0, 1) * (n - 1) : (t - Math.floor(t)) * n % n); };
  function frame(c, i, clip, t, once, clip2, t2, once2, k = 0, far) {
    const [a, n] = c.m.h.clips[clip] || c.m.h.clips.walk, x = at(c.m, clip, t, once), f = Math.floor(x), d = c.frm.array, o = i * 4;
    d[o] = f; d[o + 1] = f + 1 < a + n ? f + 1 : once ? f : a; d[o + 2] = far ? 0 : x - f;
    d[o + 3] = k > .004 ? Math.floor(at(c.m, clip2, t2, once2)) + Math.min(.996, k) : 0;
  }
  return { load, crowd, frame, rim };
})();
