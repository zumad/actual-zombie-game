/* Twenty environments, one for every three levels, then they loop. Each has a wide painted backdrop, tiled ground,
   cut-out scenery that scrolls past, road edges, light, fog and something drifting in the air. */
const ROAD = 5;
const ENV = [
  { name: 'Sunset Bay', hz: .395, road: 'asphalt', side: null, water: 1, lanes: 1, fog: '#ae6348', near: 45, far: 185, sun: ['#ffc08a', 1.15, 3, 7, 4], sky: ['#ffd3b0', '#7a4a4a', .95], rt: '#ffe2cf', p: 2, pt: '#ffc6a4', h: [1.7, 6.2, 1.5, 1.9], edge: 'rail', air: 'ash', rim: '#ff9a50', deck: 9.6 },
  { name: 'Dead Downtown', hz: .31, road: 'asphalt', side: 'rubble', lanes: 1, fog: '#434d57', near: 34, far: 150, sun: ['#cfdcf0', .9, -4, 8, 5], sky: ['#bccbdc', '#4a443e', .95], rt: '#cfd6de', st: '#8b929b', p: 2, pt: '#a9b4c2', h: [1.7, 6.5, 2.0, 2.0], edge: 'jersey', air: 'ash', rim: '#8fb0d8' },
  { name: 'Red Mesa', hz: .325, road: 'asphalt', side: 'sand', lanes: 1, fog: '#c0977c', near: 60, far: 230, sun: ['#fff0d2', 1.45, -5, 9, 3], sky: ['#dcecff', '#a8683a', .85], rt: '#fff0dc', st: '#f2cdb0', p: 3, pt: '#fff4e4', h: [4.6, 2.2, 2.7, 1.9], edge: 'rail', air: 'dust', rim: '#ffd9a0' },
  { name: 'Frostbite Pass', hz: .27, road: 'asphalt', side: 'snow', lanes: 1, fog: '#a9b7c9', near: 45, far: 190, sun: ['#ffffff', 1.05, 5, 9, 4], sky: ['#e2eeff', '#a7b6cc', 1.0], rt: '#dfe9f5', st: '#e3ebf6', p: 4, pt: '#f0f5ff', h: [7.5, 2.0, 2.2, 5.2], edge: 'snow', air: 'snow', rim: '#cfe4ff' },
  { name: 'Neon District', hz: .35, road: 'neon', side: 'neon', fog: '#4a3568', near: 38, far: 160, sun: ['#c79aff', .75, -4, 8, 5], sky: ['#8fa4ff', '#5a2050', .85], rt: '#b9b4d8', st: '#7d78a0', glow: .55, p: 5, pt: '#ffffff', h: [6.5, 1.7, 2.7, 2.4], edge: 'neon', air: 'rain', rim: '#ff4fc0' },
  { name: 'Lost Temple', hz: .30, road: 'stone', side: 'jungle', fog: '#77796a', near: 32, far: 140, sun: ['#ffeec0', 1.15, 3, 9, 4], sky: ['#dfeccf', '#56623c', .9], rt: '#d8d6bd', st: '#c6cba8', p: 6, pt: '#eef0d8', h: [8.5, 5.0, 3.8, 2.6], edge: 'stone', air: 'motes', rim: '#e8f0a0' },
  { name: 'Toxic Refinery', hz: .335, road: 'asphalt', side: 'toxic', lanes: 1, fog: '#66731f', near: 34, far: 150, sun: ['#eaff9a', .95, -3, 8, 5], sky: ['#cfe07a', '#4c5220', .9], rt: '#dbe2a8', st: '#b6bd86', glow: .22, p: 7, pt: '#eef2b8', h: [9, 4.6, 1.9, 1.9], edge: 'pipe', air: 'spores', rim: '#c8ff3c' },
  { name: 'Graveyard Shift', hz: .31, road: 'stone', side: 'grave', fog: '#2b3a4e', near: 28, far: 130, sun: ['#c4d8ff', 1.25, 3, 9, 5], sky: ['#a9c0ec', '#3c4356', 1.15], rt: '#8a97ad', st: '#66758c', p: 8, pt: '#b9c9e8', h: [6.5, 4.8, 1.8, 3.6], edge: 'fence', air: 'mist', rim: '#9cc4ff' },
  { name: 'Hellmouth', hz: .40, road: 'asphalt', side: 'lava', fog: '#64291b', near: 34, far: 150, sun: ['#ffb27a', .95, 4, 7, 5], sky: ['#ff9a6a', '#7a2410', .9], rt: '#b98a78', st: '#ffb090', glow: .7, p: 9, pt: '#ffffff', h: [6.5, 5.2, 1.7, 3.0], edge: 'lava', air: 'embers', rim: '#ff6a20' },
  { name: 'Mars Colony', hz: .57, road: 'steel', side: 'mars', fog: '#a86f45', near: 45, far: 190, sun: ['#ffe0b8', 1.2, -4, 8, 4], sky: ['#ffd7a8', '#7a3a1c', .85], rt: '#d8b49a', st: '#e8b896', p: 10, pt: '#ffe6cc', h: [8, 2.2, 2.4, 3.6], edge: 'colony', air: 'dust', rim: '#ffb070' },
  { name: 'Carnival of Rot', hz: .325, road: 'asphalt', side: 'fair', fog: '#4b3247', near: 34, far: 150, sun: ['#ffc0d0', 1.0, 4, 8, 4], sky: ['#d8b4ea', '#5a4446', 1.15], rt: '#dcc0cc', st: '#ccb0ba', p: 11, pt: '#e8c8dc', h: [6.5, 3.4, 1.6, 2.7], edge: 'fence', et: '#ffb0c0', air: 'bulbs', rim: '#ff8ac8' },
  { name: 'Sakura Shrine', hz: .25, road: 'stone', side: 'sakura', fog: '#c9a3b2', near: 42, far: 180, sun: ['#fff0e6', 1.25, -4, 9, 4], sky: ['#ffe0ea', '#6f7a52', .95], rt: '#ecdfda', st: '#e8dcd8', p: 12, pt: '#fff2f4', h: [7.5, 6, 2.2, 2.8], edge: 'wood', et: '#ff5a48', air: 'petals', rim: '#ffd0e0' },
  { name: 'Harvest Moon', hz: .325, road: 'asphalt', side: 'farm', lanes: 1, fog: '#573420', near: 32, far: 140, sun: ['#ffb870', 1.15, 3, 8, 3], sky: ['#8fb0b0', '#4a3018', .95], rt: '#c2a890', st: '#c8a888', p: 13, pt: '#e8c8a8', h: [8, 3, 1.6, 3.2], edge: 'wood', air: 'leaves', rim: '#ffa850' },
  { name: 'Dead Harbor', hz: .35, road: 'asphalt', side: 'asphalt', lanes: 1, fog: '#7f8991', near: 38, far: 165, sun: ['#e6f0ff', 1.0, 3, 9, 4], sky: ['#cfdae6', '#4c5258', .95], rt: '#c2ccd6', st: '#a8b2bc', p: 14, pt: '#d2dae2', h: [8, 11, 2.8, 1.9], edge: 'jersey', air: 'rain', rim: '#bcd8f0' },
  { name: 'Crystal Caverns', hz: .35, road: 'stone', side: 'crystal', fog: '#2a4a70', near: 32, far: 145, sun: ['#a8dcff', 1.05, -3, 9, 5], sky: ['#8fc0ff', '#2a2450', 1.0], rt: '#8a9cc0', st: '#a8b4dc', glow: .8, p: 15, pt: '#ffffff', h: [7, 8, 2.2, 2.0], edge: 'crystal', air: 'glints', rim: '#6ac8ff' },
  { name: 'Moon Base', hz: .40, road: 'steel', side: 'moon', fog: '#66676b', near: 50, far: 260, sun: ['#ffffff', 1.5, -5, 8, 3], sky: ['#aab6d0', '#4c4c52', .7], rt: '#c0c2c8', st: '#c8c8cc', p: 16, pt: '#f0f0f4', h: [6.5, 6.5, 2.2, 2.1], edge: 'colony', et: '#e4ecff', air: 'moondust', rim: '#9cc0ff' },
  { name: 'Valley of Kings', hz: .315, road: 'stone', side: 'sand', fog: '#bd7a3c', near: 45, far: 190, sun: ['#ffd08a', 1.35, 3, 7, 3], sky: ['#ffd9a0', '#8a5426', .9], rt: '#f0c894', st:'#98a8a6', p: 17, pt: '#ffe6c0', h: [9, 7.5, 4, 3.6], edge: 'stone', et: '#ffcf8a', air: 'dust', rim: '#ffb850' },
  { name: 'Fungal Forest', hz: .335, road: 'stone', side: 'moss', fog: '#1d5f62', near: 30, far: 135, sun: ['#9affea', .95, 3, 9, 5], sky: ['#70e0d0', '#1c3a34', .95], rt: '#7fb0a4', st: '#a0c8bc', glow: .75, p: 18, pt: '#e8fffa', h: [10, 5.5, 2.1, 3.4], edge: 'stone', et: '#6fc0b0', air: 'fireflies', rim: '#3dffe0' },
  { name: 'Castle Siege', hz: .325, road: 'stone', side: 'grave', fog: '#6a6a60', near: 36, far: 160, sun: ['#ffeec0', 1.1, 3, 8, 3], sky: ['#c4d8d8', '#4a4c38', .95], rt: '#c8c2ae', st: '#a8b088', p: 19, pt: '#dcdccc', h: [10, 4.5, 2.2, 2.2], edge: 'wood', et: '#c8b8a0', air: 'embers', rim: '#ffe0a0' },
  { name: 'Outrun Paradise', hz: .36, road: 'grid', side: 'grid', fog: '#8e1a92', near: 40, far: 170, sun: ['#ff9ad8', .95, 0, 7, -5], sky: ['#8a70ff', '#5a1060', .95], rt: '#8a80b0', st: '#a890d8', rg: .35, glow: .8, p: 20, pt: '#ffffff', h: [8, 6, 1.6, 4.5], edge: 'neon', air: 'stars', rim: '#ff4fd0' },
];
/* tight crop of each of the four cut-outs on a prop sheet: left, bottom, right, top */
const CROP = { 2: [[.025, .031, 1, .672], [0, 0, .91, .969], [.041, .109, .998, .881], [.031, .09, .971, 1]], 3: [[.287, .014, .73, .975], [0, .078, .984, .711], [.043, .107, 1, .879], [0, .055, .979, .975]], 4: [[.195, 0, .857, .979], [.002, .037, .967, .613], [.092, .115, .98, .85], [.066, .07, .93, .891]], 5: [[.371, .006, .734, .971], [.01, .09, .963, .631], [.25, .055, .756, .969], [.02, .182, .986, .873]], 6: [[.086, 0, .99, .986], [.248, 0, .777, .965], [.102, .018, .91, 1], [.02, .031, .963, 1]], 7: [[.289, .012, .746, .988], [.111, .006, .893, .912], [.057, .064, .982, .922], [.035, .062, .967, .893]], 8: [[.09, .014, .959, .99], [.15, .018, .867, .977], [.043, .092, 1, .871], [.29, .01, .727, .955]], 9: [[.201, .008, .84, .99], [.119, .01, .916, .98], [.045, .117, .99, .777], [.117, .047, .92, .988]], 10: [[.266, 0, .75, .982], [.006, .008, .961, .844], [.055, .088, .977, .8], [.055, .068, .953, .998]], 11: [[.01, .061, 1.039, .98], [.039, .027, .895, .984], [.111, .098, .979, .992], [.15, .033, .895, .986]], 12: [[.021, .059, 1.033, .979], [.033, .104, .941, .879], [.268, .059, .723, .994], [.033, .072, .939, .998]], 13: [[.055, .068, 1.039, .969], [.039, .016, .941, .973], [.057, .141, 1.039, .859], [.039, .043, .961, 1.016]], 14: [[.182, -.021, .863, .979], [.33, -.039, .668, .969], [.039, .061, .941, .939], [.096, .127, .963, .799]], 15: [[.197, -.02, .863, .984], [.271, -.025, .797, .98], [.086, .1, .965, .879], [.055, .121, .945, .875]], 16: [[.061, .016, .967, .969], [.178, .006, .822, .969], [.051, .076, .965, .85], [.086, .107, .945, .904]], 17: [[.357, .014, .658, .982], [.121, .016, .82, .98], [.121, .035, .893, .959], [.275, .035, .686, .979]], 18: [[.098, .002, .906, .98], [.248, .004, .766, .977], [.035, .18, 1.0, .842], [.234, .02, .834, .982]], 19: [[.041, .029, .963, .971], [.084, .027, .936, .941], [.021, .127, .99, .809], [.059, .072, .951, .904]], 20: [[.158, .035, .844, .99], [.051, .09, .941, .852], [.043, .219, .957, .781], [.184, .049, .824, .988]] };

const World = (() => {
  const LEN = 420, Z0 = 24, uTime = { value: 0 };
  let cur = -1, sc = 0, pack = null, items = [];
  const packs = {};
  const load = i => packs[i] || (packs[i] = (async () => {
    const e = ENV[i], names = [['bg', 'bg' + (i + 1)], ['road', e.road, 1], ['side', e.side, 1], ['props', 'p' + e.p]].filter(n => n[1]);
    const t = await Promise.all(names.map(n => tex(n[1], { tile: n[2] }))), o = { i }; names.forEach((n, k) => o[n[0]] = t[k]); return o;
  })().catch(e => { delete packs[i]; throw e; }));

  /* ground material: hides tiling by mixing the texture with a stretched copy of itself, and can glow (neon, lava) */
  function groundMat() {
    const m = new T.MeshLambertMaterial({ map: new T.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1, T.RGBAFormat) }), g = { value: 0 }; m.userData.glow = g;
    m.onBeforeCompile = s => { s.uniforms.uGlow = g; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <map_fragment>', `vec4 tA=mapTexelToLinear(texture2D(map,vUv)),tB=mapTexelToLinear(texture2D(map,vUv.yx*.137+.31));
      diffuseColor.rgb*=tA.rgb*(.62+.85*dot(tB.rgb,vec3(.6,.9,.6)));vec3 gl=tA.rgb*tA.rgb*uGlow*4.;totalEmissiveRadiance+=gl;`); };
    return m;
  }
  const plane = (w, y, m, k) => { const g = new T.PlaneGeometry(w, LEN); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, m); o.position.set(0, y, Z0 - LEN / 2); o.userData.k = k; g.attributes.uv.array.forEach((v, i, a) => a[i] = i % 2 ? v * LEN / k : (v - .5) * w / k); scene.add(o); return o; };
  const roadMat = groundMat(), sideMat = groundMat();
  const road = plane(ROAD * 2 + 1.8, 0, roadMat, 5.9), deck = plane(19.4, -.012, roadMat, 5.9), side = plane(520, -.07, sideMat, 9);

  /* painted lane lines, worn */
  const lc = document.createElement('canvas'); lc.width = 512; lc.height = 512; { const x = lc.getContext('2d'); x.fillStyle = 'rgba(232,226,208,.75)'; x.fillRect(251, 40, 10, 230); x.fillStyle = 'rgba(226,170,48,.8)'; x.fillRect(12, 0, 9, 512); x.fillRect(491, 0, 9, 512); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(0,0,0,${rnd(.2, .9)})`; x.fillRect(rnd(512), rnd(512), rnd(1, 9), rnd(1, 7)); } }
  const lt = new T.CanvasTexture(lc); lt.encoding = T.sRGBEncoding; lt.wrapS = lt.wrapT = T.RepeatWrapping; lt.anisotropy = 8;
  const lanes = plane(ROAD * 2 + 1, .006, new T.MeshLambertMaterial({ map: lt, transparent: true, depthWrite: false }), 11); lanes.geometry.attributes.uv.array.forEach((v, i, a) => { if (!(i % 2)) a[i] = v + .5; }); lanes.renderOrder = 0;

  /* sea under the bridge */
  const seaU = { t: uTime, sc: { value: 0 }, fogC: { value: new T.Color() }, a: { value: lin('#33202c') }, b: { value: lin('#ff9a4a') } };
  const sea = new T.Mesh(new T.PlaneGeometry(900, 520).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: seaU, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;uniform float t,sc;uniform vec3 fogC,a,b;
    float h(vec2 p){return sin(p.x*.9+t*1.1)*.5+sin(p.y*1.3-t*.8+p.x*.4)*.5+sin(p.x*2.3-p.y*1.9+t*1.7)*.3+sin(p.y*4.1+p.x*3.3-t*2.3)*.18;}
    void main(){vec2 p=vec2(w.x,w.z-sc);float e=.12,d=length(w-cameraPosition),lod=clamp(1.-d/160.,.12,1.);vec3 n=normalize(vec3((h(p)-h(p+vec2(e,0.)))/e*.24*lod,1.,(h(p)-h(p+vec2(0.,e)))/e*.24*lod));
    vec3 v=normalize(w-cameraPosition),r=reflect(v,n);float f=pow(1.-max(dot(-v,n),0.),3.);float s=pow(max(0.,1.-abs(r.x)*2.1),6.)*smoothstep(-.05,.3,.36-abs(r.y-.12))*1.5;
    vec3 c=mix(a,fogC*1.05,f*.85)+b*s*(.35+f);c=mix(c,fogC,smoothstep(70.,260.,d));gl_FragColor=linearToOutputTexel(vec4(c,1.));}` }));
  sea.position.set(0, -7, -200); scene.add(sea);

  const bgMat = new T.MeshBasicMaterial({ fog: false, depthWrite: false, toneMapped: false }), bg = new T.Mesh(new T.PlaneGeometry(1, 1), bgMat); bg.renderOrder = -10; bg.frustumCulled = false; scene.add(bg);

  /* haze that melts the painted horizon into the fogged ground */
  const haze = new T.Mesh(new T.PlaneGeometry(1400, 52), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color() } }, vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;uniform vec3 c;void main(){float a=v<.42?1.:1.-(v-.42)/.58;gl_FragColor=vec4(c,a*a*(3.-2.*a));}' }));
  haze.position.set(0, 9, -375); haze.renderOrder = -9; haze.frustumCulled = false; scene.add(haze);

  /* bridge towers for the bay */
  const G = Gear, tower = new T.InstancedMesh(G.build([...[-1, 1].flatMap(s => [G.box(1.1, 34, 1.4, s * 10.6, 8, 0, '#a5402c'), G.box(1.4, 1.2, 1.8, s * 10.6, 13, 0, '#8a3323'), ...Array.from({ length: 10 }, (_, k) => k).flatMap(k => [-1, 1].map(q => { const y0 = 1.2 + 21 * (1 - k / 10) ** 2, y1 = 1.2 + 21 * (1 - (k + 1) / 10) ** 2; return { g: new T.CylinderGeometry(.13, .13, Math.hypot(4, y0 - y1), 6), p: [s * 10.4, (y0 + y1) / 2, q * (k + .5) * 4], r: [Math.atan2(q * 4, y1 - y0), 0, 0], c: '#8a3323' }; })), ...Array.from({ length: 9 }, (_, k) => k + 1).flatMap(k => [-1, 1].map(q => { const y = 1.2 + 21 * (1 - k / 10) ** 2; return { g: new T.CylinderGeometry(.035, .035, y, 4), p: [s * 10.4, y / 2, q * k * 4], c: '#d8c0b0' }; }))]), G.box(22, 1.6, 1.1, 0, 20, 0, '#a5402c'), G.box(22, 1.1, .9, 0, 24.4, 0, '#a5402c')], .3), gearMat, 4); tower.frustumCulled = false; scene.add(tower);
  const deckSide = new T.InstancedMesh(G.build([G.box(.8, 1.6, 420, 0, -.9, -186, '#8f8a86')], .2), gearMat, 2); [-1, 1].forEach((s, i) => { put(deckSide, i, s * 9.9, 0, 0, 1); }); deckSide.frustumCulled = false; scene.add(deckSide);

  /* road edges */
  const edges = {}; for (const k in G.edge) { edges[k] = inst(G.edge[k], gearMat, 84); edges[k].visible = false; }
  /* scenery cut-outs */
  const propMat = [0, 1, 2, 3].map(() => new T.MeshBasicMaterial({ alphaTest: .42, side: T.DoubleSide })), props = propMat.map(m => { const q = inst(new T.PlaneGeometry(1, 1).translate(0, .5, 0), m, 40); return q; });
  /* air */
  const AIR = { ash: [120, .10, '#d8d0c8', .5, -.5, 1.2, 0], dust: [110, .13, '#ffe0b8', .4, .1, 4.5, 0], snow: [240, .15, '#ffffff', .9, -2.6, 1.6, 0], rain: [230, .05, '#b0b8ff', .5, -26, 1, 0], motes: [110, .12, '#f4ffa0', .8, .25, .7, 1], spores: [130, .15, '#c8ff40', .75, .7, 1, 1], mist: [26, 9, '#a8c0e8', .07, .02, 1.2, 0], embers: [200, .13, '#ff8a30', 1, 2.2, 1.6, 1],
    petals: [170, .16, '#ffb8d0', .95, -1.1, 3, 0], leaves: [120, .17, '#c8702a', .95, -1.3, 3.4, 0], bulbs: [90, .15, '#ffd070', .8, .2, .8, 1], glints: [130, .13, '#7adfff', .9, .3, .5, 1], moondust: [80, .08, '#e0e4f0', .4, .1, .6, 0], fireflies: [150, .16, '#50ffd8', .95, .35, 1.6, 1], stars: [120, .12, '#ff8ae0', .9, .5, .5, 1] };
  let air = [], foggy = false;

  const col = new T.Color();
  function newItem(z) {
    const e = ENV[cur], s = rnd() < .5 ? -1 : 1, k = Math.random() * 4 | 0, big = e.h[k] > 4;
    if (e.water) return { k: k === 1 ? 1 : k, x: s * (k === 1 ? 9 : rnd(7.4, 8.3)), z, h: e.h[k] * rnd(.85, 1), f: k === 1 ? -s : pick([-1, 1]) };
    return { k, x: s * (big ? rnd(9.5, 46) : rnd() < .55 ? rnd(7.6, 13) : rnd(12, 34)), z, h: e.h[k] * rnd(.75, 1.25), f: pick([-1, 1]) };
  }
  function use(i, P) {
    if (cur === i) return; cur = i; pack = P; const e = ENV[i];
    roadMat.map = P.road; roadMat.color.copy(lin(e.rt)); roadMat.userData.glow.value = e.rg || (e.road === 'neon' ? .5 : 0); roadMat.needsUpdate = true;
    side.visible = !!P.side; if (P.side) { sideMat.map = P.side; sideMat.color.copy(lin(e.st)); sideMat.userData.glow.value = e.glow || 0; sideMat.needsUpdate = true; }
    sea.visible = tower.visible = deck.visible = deckSide.visible = !!e.water; lanes.visible = !!e.lanes;
    scene.fog.color.set(e.fog); /* r128 mixes fog in after the sRGB step */ scene.fog.near = e.near; scene.fog.far = e.far; seaU.fogC.value.copy(lin(e.fog)); R.setClearColor(scene.fog.color, 1); haze.material.uniforms.c.value.copy(scene.fog.color); haze.position.y = e.water ? 1 : 9;
    sun.color.copy(lin(e.sun[0])); sun.intensity = e.sun[1]; sun.position.set(e.sun[2], e.sun[3], e.sun[4]); hemi.color.copy(lin(e.sky[0])); hemi.groundColor.copy(lin(e.sky[1])); hemi.intensity = e.sky[2]; VAT.rim.value.copy(lin(e.rim));
    bgMat.map = P.bg; bgMat.needsUpdate = true; fit();
    if (scene.environment) scene.environment.dispose(); const pm = new T.PMREMGenerator(R), et = P.bg.clone(); et.mapping = T.EquirectangularReflectionMapping; et.needsUpdate = true; scene.environment = pm.fromEquirectangular(et).texture; pm.dispose(); et.dispose();
    for (const k in edges) edges[k].visible = false; edges[e.edge].visible = true;
    CROP[e.p].forEach((c, k) => { const g = props[k].geometry, u = g.attributes.uv, a = (c[2] - c[0]) / (c[3] - c[1]), ox = k % 2 * .5, oy = k < 2 ? .5 : 0, X = v => ox + v * .5, Y = v => oy + v * .5; u.setXY(0, X(c[0]), Y(c[3])); u.setXY(1, X(c[2]), Y(c[3])); u.setXY(2, X(c[0]), Y(c[1])); u.setXY(3, X(c[2]), Y(c[1])); u.needsUpdate = true; props[k].userData.a = a; propMat[k].map = P.props; propMat[k].color.copy(lin(e.pt)); propMat[k].needsUpdate = true; });
    items = []; const n = e.water ? 22 : 62; for (let q = 0; q < n; q++) items.push(newItem(12 - (q + rnd()) * (e.water ? 7 : 2.6)));
    const A = AIR[e.air]; air = Array.from({ length: A[0] }, () => ({ x: rnd(-26, 26), y: rnd(0, 17), z: rnd(-62, 14), p: rnd(6.28), s: rnd(.6, 1.4) }));
    for (const k in packs) if (+k !== i && +k !== (i + 1) % ENV.length) { const d = packs[k]; delete packs[k]; d.then(o => { for (const n of ['bg', 'road', 'side', 'props']) o[n] && o[n] !== P[n] && o[n].dispose(); }, () => { }); }
  }
  /* thick fog: hides the painted horizon and anything further than about 30 metres */
  function mist(on) { const e = ENV[cur]; if (!e) return; foggy = on; const d = camBase.length(); scene.fog.near = on ? d : e.near; scene.fog.far = on ? d + 30 : e.far; bg.visible = !on; }
  function fit() { if (cur < 0) return; const e = ENV[cur], D = 420, a = innerWidth / innerHeight, need = 2 * D * Math.tan(cam.fov * Math.PI / 360) * a * 1.12, top = D * Math.tan(cam.fov * Math.PI / 360 - camPitch) * 1.25 + 4, H = Math.max(need / 3, top / (1 - e.hz)); bg.scale.set(H * 3, H, 1); bg.position.set(0, camBase.y + H * (.5 - e.hz), camBase.z - D); }
  addEventListener('resize', () => { fit(); mist(foggy); });
  function step(d, dt) { sc += d; uTime.value += dt; for (const p of items) p.z += d; }
  function draw() {
    const e = ENV[cur], hw = e.water ? 9.3 : ROAD + 1.15, E = edges[e.edge]; if (!e) return; const q0 = lin(e.et || '#ffffff');
    for (const m of [road, side, deck, lanes]) { const k = m.userData.k; m.position.z = Z0 - LEN / 2 + sc % k; }
    seaU.sc.value = sc;
    for (let i = 0; i < 42; i++) for (const s of [0, 1]) { put(E, i * 2 + s, s ? hw : -hw, 0, 14 - i * 4 + sc % 4, 1, s ? 0 : Math.PI); tint(E, i * 2 + s, q0.r, q0.g, q0.b); } flush(E, 84);
    if (e.water) { for (let i = 0; i < 4; i++) put(tower, i, 0, 0, 40 - i * 80 + sc % 80, 1); tower.instanceMatrix.needsUpdate = true; }
    const n = [0, 0, 0, 0]; for (let i = 0; i < items.length; i++) { let p = items[i]; if (p.z > 15) p = items[i] = newItem(p.z - (e.water ? 154 : 161)); if (n[p.k] >= 40) continue; const w = p.h * props[p.k].userData.a, ry = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) * .8; put(props[p.k], n[p.k], p.x, -.06 * p.h, p.z, w * p.f, ry, p.h, 1); tint(props[p.k], n[p.k]++, 1, 1, 1); if (p.z > -70) FX.ground.push(FX.C.shadow, p.x, .01 - (e.water ? 0 : .05), p.z + .1, w * 1.25, w * .55, 0, 0, 0, 0, .55); }
    props.forEach((m, k) => flush(m, n[k]));
    const A = AIR[e.air], q = lin(A[2]), t = uTime.value, S = A[6] ? FX.add : FX.norm, N = air.length * quality;
    for (let i = 0; i < N; i++) { const a = air[i]; a.y += A[4] * .016 * a.s; a.x += Math.sin(t * .9 + a.p) * .012 * A[5]; const z = ((a.z + sc * .9 + 62) % 76 + 76) % 76 - 62; if (a.y < 0) a.y += 17; if (a.y > 17) a.y -= 17; if (a.x > 26) a.x -= 52;
      if (e.air === 'rain') S.push(FX.C.streak, a.x, a.y, z, .1, .035, 0, q.r, q.g, q.b, .4, 2, .05, -1.1, 0); else if (e.air === 'mist') S.push(FX.C.smoke, a.x, 1 + a.y * .1, z, A[1] * a.s, A[1] * .5 * a.s, 0, q.r, q.g, q.b, A[3]); else S.push(FX.C.glow, a.x, a.y, z, A[1] * a.s * 1.6, A[1] * a.s * 1.6, 0, q.r, q.g, q.b, A[3] * (A[6] ? .5 + .5 * Math.sin(t * 3 + a.p * 9) : 1)); }
  }
  return { load, use, step, draw, fit, mist, ENV, get foggy() { return foggy; }, get cur() { return cur; }, get name() { return ENV[cur].name; } };
})();
const envOf = L => Math.floor((L - 1) / WORLD) % ENV.length;
