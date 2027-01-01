/* Shared helpers, renderer and camera. Scripts share one global scope and load in the order index.html lists them. */
'use strict';
const T = window.THREE;
const $ = id => document.getElementById(id);
let dice = Math.random; // the daily run swaps in seeded dice while it lays out a level
const rnd = (a = 1, b) => b === undefined ? dice() * a : a + dice() * (b - a);
function withDice(seed, f) { // mulberry32, started from a hash of the seed text
  let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const was = dice;
  dice = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  try { return f(); } finally { dice = was; }
}
const shuffle = a => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = dice() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, pick = a => a[dice() * a.length | 0];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lin = c => new T.Color(c).convertSRGBToLinear();

const cv = $('c');
let R;
try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('loadmsg').textContent = 'This game needs WebGL 2, which is turned off in this browser.'; throw e; }
if (!R.capabilities.isWebGL2) { $('loadmsg').textContent = 'This game needs WebGL 2. Try a newer browser.'; throw new Error('webgl2'); }
R.outputEncoding = T.sRGBEncoding;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .5, 700);
const hemi = new T.HemisphereLight(0xffffff, 0x8898a8, .8), sun = new T.DirectionalLight(0xffffff, 1);
const flashLight = new T.PointLight(0xffb050, 0, 13, 1.6); // muzzle light that washes over the squad
scene.add(hemi, sun, sun.target, flashLight);
scene.fog = new T.Fog(0xffffff, 40, 170);

/* The squad sits near the bottom of the screen and the horizon near the top, on any aspect ratio */
const camBase = new T.Vector3(); let camPitch = 0, quality = 1;
function size() {
  const w = innerWidth, h = innerHeight, a = w / h, k = clamp((a - .55) / .8, 0, 1);
  const fov = mix(58, 44, k), half = Math.tan(fov * Math.PI / 360), D = clamp(5.15 / (half * a), mix(14, 14.5, k), 27);
  camPitch = mix(19, 14.5, k) * Math.PI / 180;
  const down = camPitch + Math.atan(mix(.46, .56, k) * half);
  camBase.set(0, .8 + D * Math.sin(down), 1 + D * Math.cos(down));
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * quality); R.setSize(w, h, false);
  cam.aspect = a; cam.fov = fov; cam.updateProjectionMatrix();
  cam.position.copy(camBase); cam.rotation.set(-camPitch, 0, 0); cam.updateMatrixWorld();
}
addEventListener('resize', size); size();
const V3 = new T.Vector3();
function screen(x, y, z) { V3.set(x, y, z).project(cam); return [(V3.x + 1) / 2 * innerWidth, (1 - V3.y) / 2 * innerHeight]; }

/* Instance helpers: write a matrix without allocating */
function put(m, i, x, y, z, s, ry = 0, sy = s, sz = s, rx = 0) {
  const c = Math.cos(ry), n = Math.sin(ry), e = m.instanceMatrix.array, o = i * 16, cx = Math.cos(rx), nx = Math.sin(rx);
  e[o] = c * s; e[o + 1] = 0; e[o + 2] = -n * s; e[o + 3] = 0;
  e[o + 4] = n * nx * sy; e[o + 5] = cx * sy; e[o + 6] = c * nx * sy; e[o + 7] = 0;
  e[o + 8] = n * cx * sz; e[o + 9] = -nx * sz; e[o + 10] = c * cx * sz; e[o + 11] = 0;
  e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1;
}
function tint(m, i, r, g, b) { const a = m.instanceColor.array; a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b; }
function flush(m, n) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (m.frm) m.frm.needsUpdate = true; }
function inst(geo, mat, max, parent = scene) {
  const m = new T.InstancedMesh(geo, mat, max); m.frustumCulled = false; m.max = max;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, new T.Color(1, 1, 1)); m.instanceColor.setUsage(T.DynamicDrawUsage); m.count = 0;
  parent.add(m); return m;
}

/* Loading with one progress figure across every file */
const loading = { total: 0, done: 0, tick() { const e = $('loadbar'); if (e) e.style.width = (this.total ? 100 * this.done / this.total : 0) + '%'; } };
const track = p => { loading.total++; loading.tick(); const f = () => { loading.done++; loading.tick(); }; p.then(f, f); return p; };
const texLoader = new T.TextureLoader();
const tex = (name, o = {}) => track(new Promise((ok, no) => texLoader.load(`art/${name}.webp`, t => {
  t.encoding = T.sRGBEncoding; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
  if (o.tile) t.wrapS = t.wrapT = T.RepeatWrapping;
  ok(t);
}, undefined, () => no(new Error('art/' + name)))));
