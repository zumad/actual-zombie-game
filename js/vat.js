/* Vertex-animation models: every frame of every clip is baked into a float texture, so hundreds of
   realistic, animated characters draw in one call each. Files come from tools/bake.py. */
const VAT = (() => {
  const W = 1024;
  /* model files are base64 lines in a JSON array, so any web host serves them as plain text */
  function unpack(lines) { const parts = lines.map(atob), out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) for (let i = 0; i < p.length; i++) out[o++] = p.charCodeAt(i); return out.buffer; }
  async function load(name, shared) { // shared: reuse another model's texture (the low-detail versions do)
    const [buf, map] = await Promise.all([
      fetch(`models/${name}.json`).then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r.json(); }).then(unpack),
      shared || new Promise((ok, no) => new T.TextureLoader().load(`models/${name}.webp`, ok, undefined, () => no(new Error(name + '.webp'))))]);
    const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    let p = 4 + n; const ix = new Uint16Array(buf, p, h.t * 3); p += h.t * 6; if (p % 4) p += 2;
    const uv = new Uint16Array(buf, p, h.v * 2); p += h.v * 4;
    const rows = Math.ceil(h.v / W), tex = new Float32Array(W * rows * h.frames * 4), src = new DataView(buf, p);
    const s = h.lo.map((l, i) => (h.hi[i] - l) / 65535);
    for (let f = 0, q = 0; f < h.frames; f++) for (let v = 0; v < h.v; v++, q += 8) {
      const d = (f * rows * W + v) * 4;
      for (let k = 0; k < 3; k++) tex[d + k] = h.lo[k] + s[k] * src.getUint16(q + k * 2, true);
      tex[d + 3] = src.getUint8(q + 6) * 256 + src.getUint8(q + 7);
    }
    const dt = new T.DataTexture(tex, W, rows * h.frames, T.RGBAFormat, T.FloatType);
    dt.minFilter = dt.magFilter = T.NearestFilter; dt.needsUpdate = true;
    map.encoding = T.sRGBEncoding; map.anisotropy = 4;
    const g = new T.BufferGeometry(), id = new Float32Array(h.v); for (let i = 0; i < h.v; i++) id[i] = i;
    g.setIndex(new T.BufferAttribute(ix, 1));
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(h.v * 3), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(h.v * 3), 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2, true));
    g.setAttribute('vid', new T.BufferAttribute(id, 1));
    return { name, h, g, dt, rows, map };
  }
  /* material: Lambert plus frame blending, a rim light and a glow for the flat colour swatches (eyes, lights) */
  const rim = { value: new T.Color(.5, .6, .8) };
  function material(m, o = {}) {
    const mat = new T.MeshLambertMaterial({ map: m.map, side: T.FrontSide });
    mat.onBeforeCompile = s => {
      s.uniforms.vat = { value: m.dt }; s.uniforms.rim = rim; s.uniforms.rimK = { value: o.rim === undefined ? .22 : o.rim }; s.uniforms.glow = { value: o.glow === undefined ? 2.5 : o.glow };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform highp sampler2D vat; attribute float vid; attribute vec3 frm; varying float vRim;
        vec4 vfetch(float f){int i=int(vid);return texelFetch(vat,ivec2(i%${W},int(f)*${m.rows}+i/${W}),0);}
        vec3 oct(float a){vec2 e=vec2(floor(a/256.),mod(a,256.))/255.*2.-1.;vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}`)
        .replace('#include <beginnormal_vertex>', `vec4 va=vfetch(frm.x),vb=vfetch(frm.y);vec3 objectNormal=normalize(mix(oct(va.w),oct(vb.w),frm.z));`)
        .replace('#include <begin_vertex>', `vec3 transformed=mix(va.xyz,vb.xyz,frm.z);`)
        .replace('#include <project_vertex>', `#include <project_vertex>
        vRim=pow(1.-clamp(dot(normalize(transformedNormal),normalize(-mvPosition.xyz)),0.,1.),2.5);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 rim;uniform float glow,rimK;varying float vRim;`)
        .replace('vec3 outgoingLight = ', `if(vUv.x>.9766&&vUv.y<.047)totalEmissiveRadiance+=diffuseColor.rgb*glow;
        totalEmissiveRadiance+=rim*vRim*rimK;vec3 outgoingLight = `);
    };
    mat.customProgramCacheKey = () => 'vat' + m.rows;
    return mat;
  }
  function crowd(m, max, o) {
    const g = m.g.clone(), f = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); f.setUsage(T.DynamicDrawUsage); g.setAttribute('frm', f);
    const i = new T.InstancedMesh(g, material(m, o), max); i.frustumCulled = false; i.setColorAt(0, new T.Color(1, 1, 1));
    i.instanceMatrix.setUsage(T.DynamicDrawUsage); i.instanceColor.setUsage(T.DynamicDrawUsage); i.frm = f; i.max = max; i.m = m; i.count = 0; return i;
  }
  /* write the clip position t (0..1, wraps) of instance i */
  function frame(c, i, clip, t, once) {
    const [a, n] = c.m.h.clips[clip], x = once ? Math.min(.9999, t) * (n - 1) : (t - Math.floor(t)) * n, k = Math.floor(x), d = c.frm.array, o = i * 3;
    d[o] = a + k; d[o + 1] = a + (once ? Math.min(n - 1, k + 1) : (k + 1) % n); d[o + 2] = x - k;
  }
  return { load, crowd, frame, rim };
})();
