/* Hard-surface models built in code: guns, crates, gates, coins, the drone and the mega death robot.
   Every part goes through build(), which merges bevelled shapes into one geometry with vertex colours,
   planar texture coordinates for the worn-steel texture, and a glow value for lit parts. */
const gearMat = new T.MeshStandardMaterial({ vertexColors: true, metalness: .3, roughness: .46, envMapIntensity: 1.5 });
const glowPatch = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow;varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=aGlow;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor*vGlow;');
};
gearMat.onBeforeCompile = glowPatch;

const Gear = (() => {
  const bevelCache = {};
  /* a box with chamfered edges, so corners catch the light like real machined parts */
  function bevel(w, h, d, b = Math.min(w, h, d) * .14) {
    const key = [w, h, d, b].map(v => v.toFixed(4)).join(); if (bevelCache[key]) return bevelCache[key];
    const H = [w / 2, h / 2, d / 2], P = [], v = (s, ax) => s.map((q, i) => q * (H[i] - (i === ax ? 0 : b)));
    const tri = (a, c, e) => {
      const n = new T.Vector3(...c).sub(new T.Vector3(...a)).cross(new T.Vector3(...e).sub(new T.Vector3(...a)));
      if (n.dot(new T.Vector3(a[0] + c[0] + e[0], a[1] + c[1] + e[1], a[2] + c[2] + e[2])) < 0) P.push(...a, ...e, ...c); else P.push(...a, ...c, ...e);
    }, quad = (a, c, e, f) => { tri(a, c, e); tri(a, e, f); };
    const S = [-1, 1];
    for (let ax = 0; ax < 3; ax++) for (const s of S) { const q = (i, j) => { const o = [0, 0, 0]; o[ax] = s; o[(ax + 1) % 3] = i; o[(ax + 2) % 3] = j; return v(o, ax); }; quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)); }
    for (let ax = 0; ax < 3; ax++) for (const s of S) for (const t of S) { const u = (ax + 1) % 3, w2 = (ax + 2) % 3, o = z => { const a = [0, 0, 0]; a[ax] = z; a[u] = s; a[w2] = t; return a; }; quad(v(o(-1), u), v(o(1), u), v(o(1), w2), v(o(-1), w2)); }
    for (const x of S) for (const y of S) for (const z of S) tri(v([x, y, z], 0), v([x, y, z], 1), v([x, y, z], 2));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return bevelCache[key] = g;
  }
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler();
  function build(parts, uvk = 1.2) {
    const p = [], n = [], c = [], u = [], gl = [];
    for (const q of parts) {
      let g = q.g.index ? q.g.toNonIndexed() : q.g.clone();
      m4.compose(new T.Vector3(...(q.p || [0, 0, 0])), q4.setFromEuler(e3.set(...(q.r || [0, 0, 0]))), new T.Vector3(...(q.s || [1, 1, 1]))); g.applyMatrix4(m4);
      const P = g.attributes.position, N = g.attributes.normal, k = lin(q.c || '#888');
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = N.getX(i), b = N.getY(i), d = N.getZ(i), A = Math.abs(a), B = Math.abs(b), D = Math.abs(d);
        p.push(x, y, z); n.push(a, b, d); c.push(k.r, k.g, k.b); gl.push(q.e || 0);
        if (A > B && A > D) u.push(z * uvk, y * uvk); else if (B > D) u.push(x * uvk, z * uvk); else u.push(x * uvk, y * uvk);
      }
    }
    const G = new T.BufferGeometry();
    for (const [k, a, z] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['uv', u, 2], ['aGlow', gl, 1]]) G.setAttribute(k, new T.Float32BufferAttribute(a, z));
    return G;
  }
  const Q = Math.PI / 2;
  const box = (w, h, d, x, y, z, c, r, e) => ({ g: bevel(w, h, d), p: [x, y, z], c, r, e });
  const rod = (r1, r2, len, x, y, z, c, e, seg = 10) => ({ g: new T.CylinderGeometry(r2, r1, len, seg), p: [x, y, z], r: [-Q, 0, 0], c, e });       // along -z, r1 at the back
  const post = (r1, r2, len, x, y, z, c, e, seg = 10, r) => ({ g: new T.CylinderGeometry(r1, r2, len, seg), p: [x, y, z], c, e, r });                    // upright
  const ring = (r, t, x, y, z, c, e, rot) => ({ g: new T.TorusGeometry(r, t, 6, 14), p: [x, y, z], c, e, r: rot });
  const ball = (r, x, y, z, c, e, s) => ({ g: new T.SphereGeometry(r, 12, 9), p: [x, y, z], c, e, s });
  const K = '#23272e', G2 = '#3b424c', L = '#7d8894', W = '#6b3f1e', OD = '#4b5536', TAN = '#9b8259';

  /* guns, barrel along -z, right hand at the origin */
  const GUN = [
    /* pistol */ [box(.055, .08, .34, 0, .07, -.10, L), box(.05, .05, .30, 0, .02, -.09, K), box(.05, .17, .08, 0, -.07, .03, K, [.2, 0, 0]), rod(.016, .016, .06, 0, .075, -.29, K)],
    /* smg */ [box(.075, .12, .42, 0, .05, -.12, G2), box(.05, .26, .08, 0, -.12, -.16, K, [-.12, 0, 0]), box(.05, .16, .07, 0, -.08, .04, K, [.25, 0, 0]), rod(.03, .03, .22, 0, .06, -.42, K), box(.03, .05, .24, 0, .07, .2, K), box(.05, .14, .03, 0, .04, .32, K), box(.03, .05, .06, 0, .14, -.05, L)],
    /* shotgun */ [rod(.03, .03, .78, 0, .09, -.5, G2), rod(.026, .026, .62, 0, .03, -.44, K), box(.085, .09, .24, 0, .03, -.42, W), box(.075, .13, .3, 0, .05, -.04, L), box(.06, .12, .34, 0, -.02, .25, W, [.16, 0, 0]), rod(.036, .036, .05, 0, .09, -.87, L)],
    /* rifle */ [box(.075, .13, .36, 0, .06, -.06, OD), box(.07, .09, .36, 0, .07, -.40, TAN), rod(.02, .02, .30, 0, .08, -.70, K), rod(.034, .03, .10, 0, .08, -.87, K), box(.05, .25, .09, 0, -.12, -.17, K, [-.25, 0, 0]), box(.05, .16, .07, 0, -.08, .05, K, [.25, 0, 0]), box(.055, .13, .26, 0, .03, .26, OD), rod(.036, .036, .24, 0, .19, -.10, K), rod(.03, .03, .01, 0, .19, .025, '#7fd8ff', 1.4), box(.03, .06, .1, 0, .14, -.1, K)],
    /* flamethrower */ [box(.11, .13, .5, 0, .05, -.12, G2), rod(.036, .036, .5, 0, .07, -.58, L), rod(.05, .075, .14, 0, .07, -.86, K), rod(.05, .05, .01, 0, .07, -.935, '#ff9a2e', 3), rod(.075, .075, .36, 0, -.09, -.28, '#a32414'), rod(.05, .075, .05, 0, -.09, -.48, '#a32414'), box(.05, .16, .07, 0, -.08, .06, K, [.25, 0, 0]), ring(.05, .012, 0, .16, .02, L, 0, [0, Q, 0])],
    /* minigun */ [...[0, 1, 2, 3, 4, 5].map(i => rod(.021, .021, .72, Math.cos(i * Math.PI / 3) * .062, .04 + Math.sin(i * Math.PI / 3) * .062, -.62, L, 0, 7)), rod(.10, .10, .05, 0, .04, -.46, K), rod(.10, .10, .05, 0, .04, -.90, K), rod(.115, .115, .32, 0, .04, -.12, '#c58a1c'), rod(.09, .115, .06, 0, .04, .07, K), box(.05, .07, .30, 0, .20, -.1, K), rod(.12, .12, .16, .19, -.06, -.06, OD), box(.05, .16, .07, 0, -.1, .04, K, [.25, 0, 0])],
    /* rockets */ [rod(.095, .095, 1.15, 0, .14, -.20, OD, 0, 14), rod(.13, .105, .10, 0, .14, .40, K, 0, 14), rod(.105, .12, .08, 0, .14, -.78, K, 0, 14), rod(.075, .001, .22, 0, .14, -.92, '#c3301c', .15, 12), box(.05, .16, .07, 0, -.05, 0, K, [.2, 0, 0]), box(.05, .15, .06, 0, -.05, -.34, K), box(.07, .11, .15, -.13, .2, -.18, K), rod(.03, .03, .01, -.13, .2, -.26, '#ff5a3c', 2)],
    /* tesla */ [box(.12, .13, .46, 0, .05, -.05, G2), rod(.03, .03, .56, 0, .07, -.52, L), ...[0, 1, 2, 3].map(i => ring(.085 - i * .008, .017, 0, .07, -.34 - i * .12, '#8d6bff', 2.2)), ball(.062, 0, .07, -.84, '#c9b8ff', 3), box(.05, .16, .07, 0, -.08, .06, K, [.25, 0, 0]), box(.07, .15, .16, 0, -.08, -.12, '#4a3a8c'), box(.02, .03, .3, .065, .08, -.05, '#8d6bff', 0, 2.4)],
    /* plasma */ [box(.12, .16, .50, 0, .05, -.10, '#c9d3da'), box(.09, .10, .40, 0, .07, -.50, K), rod(.05, .06, .16, 0, .07, -.76, '#c9d3da'), rod(.044, .044, .01, 0, .07, -.845, '#38fff0', 3), box(.13, .03, .34, 0, .07, -.14, '#38fff0', 0, 2.2), ball(.07, 0, .17, -.02, '#38fff0', 1.8), box(.05, .16, .07, 0, -.08, .06, K, [.25, 0, 0]), box(.06, .13, .22, 0, .03, .26, K)],
    /* railgun */ [box(.035, .13, 1.05, -.055, .07, -.62, G2), box(.035, .13, 1.05, .055, .07, -.62, G2), box(.055, .05, .98, 0, .07, -.6, '#ff4fa3', 0, 2.6), box(.15, .18, .42, 0, .05, 0, K), box(.17, .05, .10, 0, .14, -.36, L), box(.17, .05, .10, 0, .14, -.80, L), box(.06, .14, .24, 0, .02, .3, K), box(.05, .16, .07, 0, -.09, .07, K, [.25, 0, 0]), box(.05, .07, .2, 0, .19, -.05, G2)],
  ];
  const gun = GUN.map(p => build(p.map(q => ({ ...q })), 3));

  const HZ = '#d99a1b', STEEL = '#8a94a0', DK = '#2c3139', RED = '#a3201a', EYE = '#ff2a1a';
  const crate = build([box(2, 1.45, 1.6, 0, .75, 0, '#5b6a4a'), ...[-1, 1].flatMap(s => [box(.18, 1.6, .18, s * .96, .8, .76, DK), box(.18, 1.6, .18, s * .96, .8, -.76, DK), box(2.08, .16, .16, 0, s > 0 ? 1.5 : .1, .76, DK), box(.16, .16, 1.7, s * .96, 1.5, 0, DK)]), box(1.5, .07, .05, 0, 1.18, .80, '#ffb62e', 0, 2.2), box(.3, .2, .08, 0, 1.38, .82, STEEL)], .5);
  const cage = build([box(2.2, .16, 1.8, 0, .08, 0, DK), box(2.2, .16, 1.8, 0, 2.1, 0, DK), ...[-1, 1].flatMap(s => [0, 1, 2, 3, 4].map(i => post(.035, .035, 1.9, -1 + i * .5, 1.1, s * .82, STEEL, 0, 6))), ...[-1, 1].map(s => box(.12, 2.1, .12, s * 1.04, 1.08, .84, HZ)), box(1.7, .06, .05, 0, 2.1, .92, '#38d3ff', 0, 2.4)], .5);
  const barrel = build([post(.42, .42, 1.15, 0, .58, 0, '#a51f16', 0, 16), ...[.04, .4, .78, 1.13].map(y => ({ g: new T.TorusGeometry(.42, .03, 5, 18), p: [0, y, 0], r: [Q, 0, 0], c: '#5c120c' })), post(.428, .428, .17, 0, .59, 0, '#ffb01f', .6, 16)], .6);
  const gateFrame = build([-1, 1].flatMap(s => [box(.26, 3.1, .34, s * 2.32, 1.55, 0, DK), box(.09, 2.5, .05, s * 2.32, 1.5, .19, '#ffffff', 0, 1.8), box(.5, .3, .6, s * 2.32, .12, 0, STEEL)]).concat([box(4.9, .26, .32, 0, 3.05, 0, DK), box(4.1, .08, .05, 0, 3.05, .18, '#ffffff', 0, 1.8)]), .5);
  const coin = build([{ g: new T.CylinderGeometry(.3, .3, .07, 18), r: [Q, 0, 0], c: '#ffc233', e: .35 }, { g: new T.TorusGeometry(.29, .045, 6, 18), c: '#ffd873', e: .3 }, { g: new T.CylinderGeometry(.13, .13, .11, 5), r: [Q, 0, 0], c: '#fff0b0', e: .45 }], 1);
  const rockG = new T.IcosahedronGeometry(1, 2); { const P = rockG.attributes.position; for (let i = 0; i < P.count; i++) { V3.fromBufferAttribute(P, i); const k = .82 + .24 * Math.sin(V3.x * 5.1 + V3.y * 3.3) * Math.cos(V3.z * 4.3 + V3.x * 2); P.setXYZ(i, V3.x * k, V3.y * k, V3.z * k); } rockG.computeVertexNormals(); }
  const rock = build([{ g: rockG, c: '#6d655c' }], .6);
  const missile = build([rod(.07, .07, .42, 0, 0, 0, '#cfd6db'), rod(.07, .001, .18, 0, 0, -.3, RED), ...[0, 1, 2, 3].map(i => ({ g: bevel(.02, .16, .14), p: [Math.sin(i * Q) * .1, Math.cos(i * Q) * .1, .18], r: [0, 0, -i * Q], c: DK }))], 2);
  const shell = build([rod(.5, .5, 1, 0, 0, 0, '#e0a93a', .2, 6)], 1);

  /* drone */
  const drone = { body: build([box(.5, .16, .7, 0, 0, 0, G2), box(.3, .1, .4, 0, .11, 0, DK), box(.09, .06, .05, 0, .02, -.36, EYE, 0, 3), ...[-1, 1].flatMap(s => [box(.6, .05, .07, s * .45, .04, -.3, DK, [0, s * .3, 0]), box(.6, .05, .07, s * .45, .04, .3, DK, [0, -s * .3, 0]), rod(.03, .03, .4, s * .13, -.12, -.3, L)])], 1.5), rotor: build([box(.62, .015, .05, 0, 0, 0, '#aab4be'), post(.04, .05, .08, 0, -.03, 0, DK)], 1) };

  /* the mega death robot, five metres of it. Each group turns around its own origin. */
  const robot = (() => {
    const joint = (r, w, x, y, z) => ({ g: new T.CylinderGeometry(r, r, w, 14), p: [x, y, z], r: [0, 0, Q], c: DK });
    return {
      hips: build([box(1.25, .42, .8, 0, 0, 0, DK), box(.5, .62, .9, 0, -.1, 0, STEEL), box(.3, .3, .1, 0, -.1, -.47, HZ), joint(.27, 1.75, 0, -.08, 0)], .6),
      torso: build([
        box(1.0, .5, .75, 0, .3, 0, DK), box(2.0, 1.15, 1.2, 0, 1.05, 0, STEEL), box(1.5, .8, .35, 0, 1.1, -.62, '#59616c'), box(1.7, .16, .1, 0, 1.55, -.72, HZ),
        { g: new T.CylinderGeometry(.27, .27, .12, 20), p: [0, 1.08, -.82], r: [Q, 0, 0], c: '#ff5a2a', e: 2.6 }, ring(.32, .06, 0, 1.08, -.84, DK), ...[-1, 1].flatMap(s => [box(.12, .5, .08, s * .55, 1.1, -.82, EYE, 0, 1.6),
          box(.95, .7, 1.05, s * 1.35, 1.6, 0, RED, [0, 0, -s * .16]), box(.8, .1, 1.12, s * 1.38, 1.97, 0, HZ, [0, 0, -s * .16]), box(.78, .62, .95, s * .85, 2.15, .28, DK), ...[0, 1, 2, 3].map(i => rod(.1, .1, .06, s * .85 + (i % 2 ? .18 : -.18), 2.15 + (i > 1 ? .14 : -.14), -.21, '#ff8a3a', .9)),
          post(.12, .15, .9, s * .55, 2.0, .62, DK, 0, 10, [.25, 0, 0]), post(.1, .1, .03, s * .55, 2.46, .73, '#ff7a2a', 2, 10, [.25, 0, 0])]), box(1.5, .9, .5, 0, 1.15, .72, DK), box(1.1, .1, .06, 0, 1.35, .98, '#ff5a2a', 0, 1.5), box(1.1, .1, .06, 0, 1.05, .98, '#ff5a2a', 0, 1.5)], .5),
      head: build([box(.62, .5, .66, 0, .28, 0, STEEL), box(.7, .16, .72, 0, .47, 0, DK), box(.5, .1, .06, 0, .33, -.35, EYE, 0, 3.4), box(.42, .2, .16, 0, .08, -.30, DK), ...[-1, 1].flatMap(s => [box(.06, .16, .05, s * .1, .08, -.39, STEEL), box(.12, .34, .34, s * .37, .28, .02, RED), post(.02, .03, .6, s * .36, .72, .1, DK, 0, 6, [.2, 0, -s * .25])])], .8),
      arm: build([joint(.3, .5, 0, 0, 0), box(.5, .85, .56, 0, -.5, 0, STEEL), joint(.24, .6, 0, -1.0, 0), box(.58, .56, 1.0, 0, -1.05, -.4, RED), box(.62, .12, .7, 0, -.76, -.4, HZ), rod(.3, .3, .3, 0, -1.05, -.98, DK, 0, 14), box(.3, .3, .5, 0, -1.3, -.1, OD)], .6),
      gat: build([...[0, 1, 2, 3, 4, 5].map(i => rod(.05, .05, 1.15, Math.cos(i * Math.PI / 3) * .16, Math.sin(i * Math.PI / 3) * .16, -.55, L, 0, 8)), rod(.23, .23, .09, 0, 0, -.35, DK, 0, 14), rod(.23, .23, .09, 0, 0, -1.02, DK, 0, 14)], 1),
      thigh: build([joint(.3, .42, 0, 0, 0), box(.5, .95, .6, 0, -.5, 0, STEEL), box(.54, .4, .12, 0, -.45, -.32, RED), joint(.26, .56, 0, -1.02, 0)], .6),
      shin: build([box(.44, .95, .5, 0, -.5, .04, DK), box(.56, .8, .2, 0, -.46, -.26, STEEL), box(.4, .1, .06, 0, -.2, -.38, HZ), box(.72, .28, 1.15, 0, -1.08, -.12, STEEL), ...[-1, 1].map(s => box(.24, .2, .36, s * .2, -1.12, -.78, DK))], .6),
    };
  })();

  /* road edge pieces, one every four metres */
  const edge = {
    rail: build([box(.16, 1.05, .16, 0, .5, 0, STEEL), box(.09, .2, 4, 0, .86, 0, '#b9c2ca'), box(.12, .07, 4, 0, .95, 0, '#d6dde2'), box(.07, .1, 4, 0, .45, 0, STEEL)], .5),
    jersey: build([box(.62, .34, 3.7, 0, .15, 0, '#a5a29a'), box(.4, .5, 3.68, 0, .5, 0, '#b5b2aa'), box(.26, .34, 3.66, 0, .86, 0, '#bfbcb4'), box(.43, .12, 1.4, 0, .62, 0, '#d8a024')], .4),
    pipe: build([rod(.2, .2, 4, 0, .42, 0, '#7c5a3a', 0, 12), rod(.12, .12, 4, .05, .85, 0, '#8d9160', 0, 10), rod(.26, .26, .14, 0, .42, 0, DK, 0, 12), box(.16, .8, .16, 0, .35, 1.2, DK)], .5),
    fence: build([...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => [box(.05, 1.35, .05, 0, .7, -1.75 + i * .5, '#262a33'), { g: new T.ConeGeometry(.06, .2, 5), p: [0, 1.45, -1.75 + i * .5], c: '#262a33' }]), box(.06, .06, 4, 0, .3, 0, '#262a33'), box(.06, .06, 4, 0, 1.15, 0, '#262a33'), box(.34, 1.6, .34, 0, .75, 2, '#6a6f7a'), box(.44, .14, .44, 0, 1.6, 2, '#7d828e')], .4),
    stone: build([box(.7, .8, 1.7, 0, .3, -.9, '#8a8a72', [0, .05, .04]), box(.75, 1.0, 1.5, 0, .36, .9, '#7d7f66', [0, -.07, -.03]), box(.6, .5, 1.1, 0, .9, -.5, '#94937a', [.02, .1, 0])], .5),
    lava: build([[0, .4, -1.2, .75], [.1, .3, 0, .6], [-.05, .45, 1.2, .85]].map(([x, y, z, s]) => ({ g: rockG, p: [x, y, z], s: [s * .7, s, s], r: [z, x * 9, y * 5], c: '#3a3230' })).concat([box(.2, .05, 3.8, .2, .04, 0, '#ff5a14', 0, 2.2)]), .6),
    neon: build([box(.2, 1.1, .2, 0, .5, 0, DK), box(.07, .07, 4, 0, .95, 0, '#ff2ea6', 0, 3), box(.07, .07, 4, 0, .45, 0, '#22d8ff', 0, 3), box(.26, .1, 4, 0, .05, 0, DK)], .5),
    colony: build([box(.4, .5, 3.6, 0, .24, 0, '#cfc6ba'), box(.42, .1, 3.62, 0, .4, 0, '#c2571d'), box(.12, 1.3, .12, 0, .8, 1.9, DK), box(.2, .12, .2, 0, 1.45, 1.9, '#ffcf8a', 0, 2.6)], .5),
    snow: build([box(.14, 1.2, .14, 0, .6, 0, '#e0531f'), box(.15, .22, .15, 0, .95, 0, '#ffffff'), { g: rockG, p: [.1, 0, 1.2], s: [.8, .55, 1.5], c: '#eef4fb' }, { g: rockG, p: [.15, 0, -1.1], s: [.9, .7, 1.4], c: '#eef4fb' }], .5),
  };
  return { build, box, rod, post, ball, ring, gun, crate, cage, barrel, gateFrame, coin, rock, missile, shell, drone, robot, edge, bevel };
})();
