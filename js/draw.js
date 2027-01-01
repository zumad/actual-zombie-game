/* Turns the state from game.js into pictures: crowds, guns, road objects, effects, camera and the heads-up display. */
const CR = {}, WALK = ['walker1', 'walker2', 'walker3', 'walker4', 'runner', 'riot', 'brute'];
/* [first frame, frames, seconds, metres per loop] of a clip, once its model is loaded */
const clipOf = (id, c) => CR[id] && CR[id].m.h.clips[c];
const bossCrowd = {};
const loadBoss = id => bossCrowd[id] || (bossCrowd[id] = track(VAT.load(id)).then(m => { const c = VAT.crowd(m, 2, { glow: 3 }); scene.add(c); CR[id] = c; return c; }).catch(e => { delete bossCrowd[id]; throw e; }));
const loadCrowd = async (id, hi, lo, glow, rim) => { const m = await track(VAT.load(id)), l = await track(VAT.load(id + '_lo', m)); CR[id] = VAT.crowd(m, hi, { glow, rim }); CR[id + '_lo'] = VAT.crowd(l, lo, { glow, rim }); scene.add(CR[id], CR[id + '_lo']); };
/* zombies that only show up on later levels are fetched when the run gets there */
const lateCrowd = {};
const loadLate = L => Promise.all(freshBy(L).map(f => lateCrowd[f.zom] || (lateCrowd[f.zom] = loadCrowd(f.zom, 14, 40, 3).catch(e => { delete lateCrowd[f.zom]; throw e; }))));
async function loadCore() {
  const steel = tex('steel', { tile: 1 }), icons = tex('icons'), icons2 = tex('icons2');
  await Promise.all([loadCrowd('dude', 34, 80, 0, .05), ...WALK.map(k => loadCrowd(k, 60, 130, 3))]);
  gearMat.map = await steel; gearMat.needsUpdate = true; Things.icons = await icons; Things.icons2 = await icons2;
}

const sawM = inst(Gear.blade, gearMat, 70), gunM = Gear.gun.map(g => inst(g, gearMat, MAXMEN)), coinM = inst(Gear.coin, gearMat, 170), rockM = inst(Gear.rock, gearMat, 16), missM = inst(Gear.missile, gearMat, 40), droneM = inst(Gear.drone.body, gearMat, 4), rotorM = inst(Gear.drone.rotor, gearMat, 16), heliM = inst(Gear.heli.body, gearMat, 2), bladeM = inst(Gear.heli.rotor, gearMat, 2), deckM = inst(Gear.heli.deck, gearMat, 1), axeM = inst(Gear.axe, gearMat, 8);

/* labels and road objects */
const Things = (() => {
  const FONT = '"Russo One",Impact,"Arial Black",sans-serif', COL = { good: '#2aa7ff', bad: '#ff3b30', perk: '#b45cff', safe: '#17c98f', gold: '#e8a512', luck: '#ff3fa8', risk: '#ff7a1a' }, uT = { value: 0 };
  function label(w, h) {
    const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const t = new T.CanvasTexture(c); t.minFilter = T.LinearFilter; t.generateMipmaps = false;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); m.renderOrder = 6; let was = '';
    m.set = (...lines) => { const k = lines.join('|'); if (k === was) return; was = k; const x = c.getContext('2d'); x.clearRect(0, 0, 256, c.height); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const n = lines.length;
      lines.forEach((s, i) => { let f = c.height / n * (n > 1 ? .86 : .78); x.font = `${f}px ${FONT}`; const mw = x.measureText(s).width; if (mw > 236) { f *= 236 / mw; x.font = `${f}px ${FONT}`; } x.lineWidth = f * .2; x.strokeStyle = 'rgba(14,6,28,.9)'; const y = c.height * (i + .5) / n + f * .05; x.strokeText(s, 128, y); x.fillStyle = '#fff'; x.fillText(s, 128, y); }); t.needsUpdate = true; };
    m.kill = () => { t.dispose(); m.geometry.dispose(); m.material.dispose(); }; return m;
  }
  const paneG = new T.PlaneGeometry(4.5, 2.95);
  const paneMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: new T.Color() }, t: uT, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform vec3 c;uniform float t,k;void main(){vec2 e=min(u,1.-u)*vec2(4.5,2.95);float edge=exp(-min(e.x,e.y)*5.5),scan=.5+.5*sin(u.y*46.+t*5.),sweep=smoothstep(.0,.14,fract(u.y-t*.45))*smoothstep(.3,.14,fract(u.y-t*.45));
    float a=.34+edge*.6+scan*.07+sweep*.16;gl_FragColor=vec4(c*(.75+edge*1.3+sweep*.5),a*k);}` });
  let snow = null; // the freeze icon is drawn here, the others come from the icon sheets
  function flake() {
    if (snow) return snow; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); x.lineCap = 'round';
    for (const [w, col] of [[17, '#0b3a66'], [9, '#c9f3ff']]) { x.lineWidth = w; x.strokeStyle = col; x.beginPath(); for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.moveTo(0, 0); x.lineTo(0, -50); for (const s of [-1, 1]) { x.moveTo(0, -28); x.lineTo(s * 15, -41); } } x.stroke(); }
    return snow = new T.CanvasTexture(c);
  }
  const mesh = (g, p) => { const m = new T.Mesh(g, gearMat); p.add(m); return m; }, wrap = (o, own = []) => ({ o, free: () => { scene.remove(o); own.forEach(x => x.kill ? x.kill() : x.dispose()); } });
  const api = {
    icons: null, icons2: null, uT, label,
    gate(g) { const o = new T.Group(), pm = paneMat(), pane = new T.Mesh(paneG, pm), w = g.hw / 2.5, lab = label(3.9 * w, 1.95 * Math.max(.8, w)); pane.position.y = 1.5; pane.scale.x = w; pane.renderOrder = 3; lab.position.set(0, 1.55, .12); mesh(Gear.gateFrame, o).scale.x = w; o.add(pane, lab); o.position.set(g.x, 0, g.z); scene.add(o); Object.assign(g, wrap(o, [pm, lab]), { lab, pm }); api.gateText(g); },
    gateText(g) {
      const v = g.v, [col, ...lines] = { add: [v < 0 ? 'bad' : 'good', (v >= 0 ? '+' : '−') + Math.abs(Math.floor(v))], mul: ['good', '×' + v], half: ['bad', '÷2'], dmg: ['perk', 'Damage', `+${v}%`], rate: ['perk', 'Fire rate', `+${v}%`], gun: ['perk', 'Gun level', '+' + v], shield: ['safe', 'Shield', '+' + v], coins: ['gold', 'Coins', '+' + short(v)], luck: ['luck', '?'], trade: ['risk', 'Damage', `+${v}%`, '−20% dudes'] }[g.kind];
      g.lab.set(...lines); g.pm.uniforms.c.value.set(COL[col]);
    },
    crate(c) { const o = new T.Group(), gun = c.what === 'gun', lab = label(2.2, .85), top = label(3.1, .8), own = [lab, top]; mesh(gun ? Gear.crate : Gear.cage, o); lab.position.set(0, gun ? .72 : .55, 1.0); top.position.set(0, gun ? 3.1 : 2.75, .2); top.set(gun ? gunName(...c.v) : '+' + c.v + ' dudes'); if (gun) { c.spin = mesh(Gear.gun[c.v[0]], o); c.spin.scale.setScalar(1.7); c.spin.position.y = 2.15; } o.add(lab, top); o.position.set(c.x, 0, c.z); scene.add(o); Object.assign(c, wrap(o, own), { lab }); },
    barrel(b) { const o = new T.Group(); mesh(Gear.barrel, o); o.position.set(b.x, 0, b.z); scene.add(o); Object.assign(b, wrap(o)); },
    pickup(b) { const o = new T.Group(), k = { rage: 1, shield: 4, gold: 9, rain: 10, med: 12, nuke: 14, heli: 17, ice: -1 }[b.kind], big = k > 15, N = big ? 2 : 4, j = big ? k - 16 : k, g = new T.PlaneGeometry(1.7, 1.7), u = g.attributes.uv, x = j % N / N, y = 1 - (j / N | 0) / N, w = 1 / N; u.setXY(0, x, y); u.setXY(1, x + w, y); u.setXY(2, x, y - w); u.setXY(3, x + w, y - w); if (k < 0) [[0, 1], [1, 1], [0, 0], [1, 0]].forEach((q, i) => u.setXY(i, ...q)); const m = new T.MeshBasicMaterial({ map: k < 0 ? flake() : big ? api.icons2 : api.icons, transparent: true, depthWrite: false, fog: false }), s = new T.Mesh(g, m); s.renderOrder = 6; s.position.y = 1.5; const lab = label(2.7, .62); lab.set({ rage: 'Rage', shield: 'Shield', gold: 'Jackpot', rain: 'Grenades', med: 'Medic', nuke: 'Air strike', heli: 'Heli', ice: 'Freeze' }[b.kind]); lab.position.y = 2.8; o.add(s, lab); b.spr = s; b.lab = lab; o.position.set(b.x, 0, b.z); scene.add(o); Object.assign(b, wrap(o, [g, m, lab])); }
  }; return api;
})();

/* the robot is a small skeleton of rigid parts */
const Bot = (() => {
  const r = Gear.robot, root = new T.Group(), add = (g, p, x, y, z) => { const m = new T.Mesh(g, gearMat); m.position.set(x, y, z); p.add(m); return m; };
  const hips = add(r.hips, root, 0, 2.3, 0), torso = add(r.torso, hips, 0, .2, 0), head = add(r.head, torso, 0, 1.85, -.1), S = [-1, 1];
  const arm = S.map(s => add(r.arm, torso, s * 1.45, 1.75, 0)), gat = arm.map(a => add(r.gat, a, 0, -1.05, -1.1)), leg = S.map(s => add(r.thigh, hips, s * .6, -.1, 0)), shin = leg.map(l => add(r.shin, l, 0, -1.02, 0)); root.visible = false; scene.add(root); let spin = 0;
  return { draw(b) {
    root.visible = !!b; if (!b) return; const mv = clamp((boss || run.ended ? 0 : 1) + Math.abs(b.vx || 0) * .12, 0, 1), p = b.t * 4.6, k = .42 * mv; root.position.set(b.x, b.y, b.z); root.rotation.set(0, clamp(-(b.vx || 0) * .04, -.3, .3), 0);
    leg.forEach((l, i) => { const a = Math.sin(p + i * Math.PI); l.rotation.x = .3 + a * k; shin[i].rotation.x = -.62 - Math.max(0, Math.cos(p + i * Math.PI)) * .7 * mv; }); hips.position.y = 2.28 + Math.abs(Math.sin(p)) * .1 * mv; torso.rotation.y = clamp(b.aim || 0, -.9, .9) * .8; head.rotation.y = clamp(b.aim || 0, -.9, .9) * .4; arm.forEach((a, i) => { a.rotation.x = .02 + (b.gun === S[i] ? b.rec * .06 : 0); }); spin += b.rec > 0 ? .7 : .05; gat.forEach((g, i) => g.rotation.z = spin * S[i]);
    if (b.y < .1) FX.ground.push(FX.C.shadow, b.x, .02, b.z, 4.6, 4, 0, 0, 0, 0, .8); else FX.ground.push(FX.C.mark, b.x, .03, b.z, 5, 5, time, 1, .2, .1, .8);
  } };
})();

const Tank = (() => {
  const root = new T.Group(), hull = new T.Mesh(Gear.tank.hull, gearMat), top = new T.Mesh(Gear.tank.turret, gearMat); top.position.y = 1.12; root.add(hull, top); root.visible = false; scene.add(root);
  return { draw(k) {
    root.visible = !!k; if (!k) return; root.position.set(k.x, k.y + (k.land && !boss && !run.ended ? Math.sin(k.t * 31) * .012 : 0), k.z); root.rotation.set(k.rec * .035, clamp(-(k.vx || 0) * .07, -.4, .4), 0); top.rotation.y = k.aim - root.rotation.y; top.position.z = k.rec * .16;
    if (k.y < .1) { FX.ground.push(FX.C.shadow, k.x, .02, k.z, 4.2, 5.2, 0, 0, 0, 0, .85); if (!boss && !run.ended && Math.random() < .25) FX.smoke(k.x + rnd(-1, 1), .15, k.z + 1.9, .5, .5, .4, .25); } else FX.ground.push(FX.C.mark, k.x, .03, k.z, 5, 5, time, .3, 1, .5, .8);
  } };
})();

const short = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.ceil(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(Math.ceil(n));
const ICY = lin('#8fe8ff'), HOP = lin('#ffb347'); let lift = 0, camX = 0;
function draw() {
  FX.begin(); Things.uT.value = time; const A = FX.add, N = FX.norm, G = FX.ground, C = FX.C; World.draw(); FX.draw(); const n = {}; for (const k in CR) n[k] = 0;
  const actor = (id, x, y, z, s, ry, clip, ph, f, rx, once, clip2, ph2, once2, k) => { const c = CR[id]; if (!c) return; const i = n[id]; if (i >= c.max) return; n[id]++; put(c, i, x, y, z, s, ry, s, s, rx || 0); tint(c, i, f, f, f); VAT.frame(c, i, clip, ph, once, clip2, ph2, once2, k, z < -40); return i; };
  /* squad */
  const still = (boss && boss.arrived || run.ended) && Math.abs(run.vx || 0) < .8, gm = gunM[run.gun], glow = run.rage > 0 ? 1.5 + Math.sin(time * 18) * .3 : 1; let gi = 0; run.halt = clamp((run.halt || 0) + (still ? .09 : -.09), 0, 1);
  const skin = SKINS[demo ? 'plain' : save.skin].t, boss1 = LEADERS[run.lead];
  men.forEach((m, i) => {
    const s = (m.pop < 1 ? .3 + m.pop * (1.9 - m.pop * 1.2) : 1) * (i || !boss1 ? 1 : 1.3), y = run.lift + (run.win && run.ended ? Math.abs(Math.sin((m.ph + i * .13) * 5)) * .45 : 0), ry = clamp(-m.lx * .07, -.5, .5), lean = -m.rec * .05;
    const id = i < 34 ? 'dude' : 'dude_lo', at = actor(id, m.x, y, m.z, s, Math.PI + ry, run.halt === 1 ? 'aim' : 'run', run.halt === 1 ? m.ph * .25 : m.ph, glow, 0, false, 'aim', m.ph * .25, false, run.halt === 1 ? 0 : run.halt); if (at !== undefined) { const c = !i && boss1 ? boss1.tint : skin; tint(CR[id], at, glow * c[0], glow * c[1], glow * c[2]); } if (!i && boss1) { const c = boss1.tint; A.push(C.ring, m.x, .05 + run.lift, m.z, 2.1, 1.9, 0, c[0] * .5, c[1] * .5, c[2] * .5, .8, 1); } if (gi < MAXMEN) { put(gm, gi, m.x + (.10 * Math.cos(ry) - .30 * Math.sin(ry)) * s, y + 1.22 * s, m.z - (.30 * Math.cos(ry) + .1 * Math.sin(ry)) * s + m.rec * .09, s, ry, s, s, m.rec * .07); tint(gm, gi++, glow, glow, glow); }
    if (run.lift < .3) G.push(C.shadow, m.x, .016, m.z + .12, 1.05, .9, 0, 0, 0, 0, .75);
  }); gunM.forEach(g => flush(g, g === gm ? gi : 0));
  flashLight.intensity = calm ? 0 : (run.light || 0) * 1.7; if (run.gc && run.gc[run.gun]) flashLight.color.copy(run.gc[run.gun]); flashLight.position.set(run.x, 2.2, -2.2 - Math.sqrt(men.length) * .3);
  if (run.light > 0) { const q = flashLight.color; A.push(C.glow, run.x, .03, -3.6 - radius(), 9, 8, 0, q.r, q.g, q.b, .16 * run.light, 1); }
  /* helicopters on both sides, holding the deck the squad stands on */
  { const up = run.lift, on = up > .02, R0 = radius() + .55, k = Math.min(1, up / 3.2), hy = up + 2.5 + (1 - k) * 15; if (on) {
    put(deckM, 0, run.x, up - .02, .6, R0, 0, 1, R0); tint(deckM, 0, 1, 1, 1); G.push(C.shadow, run.x, .02, .6, R0 * 2.6, R0 * 2.4, 0, 0, 0, 0, .8 * k);
    [-1, 1].forEach((q, i) => { const hx = run.x + q * (R0 + 1.35), yy = hy + Math.sin(time * 2.3 + i * 2) * .12, zz = .3; put(heliM, i, hx, yy, zz, .95, -q * .12 + clamp(-(run.vx || 0) * .02, -.2, .2), .95, .95, -.08); tint(heliM, i, 1, 1, 1); put(bladeM, i, hx, yy + .98, zz, .95, time * 34 * q); tint(bladeM, i, 1, 1, 1); A.push(C.ring, hx, yy + 1.0, zz, 4.4, 1.7, 0, .6, .75, .9, .16); G.push(C.shadow, hx, .02, zz, 3.4, 4, 0, 0, 0, 0, .45 * k);
      for (const e of [-1, 1]) N.push(C.streak, hx - q * .4, yy - .5, zz + e * .5, 1, .05, 0, .05, .05, .06, 1, 2, run.x + q * R0 * .8 - hx + q * .4, up - yy + .5, .6 + e * R0 * .55 - zz - e * .5); if (Math.random() < .3 * k) FX.smoke(hx + rnd(-1.5, 1.5), .2, rnd(-2, 3), .7, .6, .5, .22); });
  } flush(deckM, on ? 1 : 0); flush(heliM, on ? 2 : 0); flush(bladeM, on ? 2 : 0); }
  if (run.shield > 0) { const R0 = radius() * 2 + 1.5; A.push(C.ring, run.x, .05 + run.lift, .6, R0, R0, 0, .25, .65, 1, .7, 1); A.push(C.ring, run.x, 1.1 + run.lift, .6, R0 * 1.05, 3.6, 0, .25, .65, 1, .28); }
  /* zombies, near ones in full detail */
  const far = World.foggy ? -30 : -52; for (const z of zs) { const near = z.z > -27, id = near && n[z.m] < CR[z.m].max ? z.m : z.m + '_lo', f = z.fl > 0 ? 2.8 : 1, r = Math.max(0, z.rise); { const g = z.k > .99, h = z.kick * z.kick * (z.t === 'brute' || z.t === 'bloater' ? .1 : .2); const at = actor(id, z.x, -1.7 * r, z.z, z.s, z.ry + h * z.kx, g ? 'grab' : 'walk', z.ph, f, -h, false, 'grab', z.ph, false, g ? 0 : z.k * z.k * (3 - 2 * z.k)); if (at !== undefined) { if (z.gold) tint(CR[id], at, 2.6 * f, 1.75 * f, .35 * f); else if (z.chill > 0) tint(CR[id], at, .55 * f, 1.05 * f, 1.9 * f); } }
    if (z.gold && z.z > far) { A.push(C.glow, z.x, 1.1, z.z + .3, 3, 3.4, 0, 1, .7, .12, .4 + .12 * Math.sin(time * 6)); A.push(C.star, z.x + Math.sin(time * 3) * .5, 1.4 + Math.cos(time * 4) * .6, z.z + .5, .7, .7, time * 2, 1, .95, .6, .9); } if (run.ice > 0 && z.z > -45) A.push(C.glow, z.x, 1, z.z + .3, 1.7, 2.6, 0, .3, .7, 1, .4 * Math.min(1, run.ice)); if (z.z > far && r < .3) G.push(C.shadow, z.x, .016, z.z + .1, 1.15 * z.s, .95 * z.s, 0, 0, 0, 0, .7); if (r > 0) G.push(C.scorch, z.x, .02, z.z, 1.7, 1.7, z.ph, .03, .025, .02, .8);
    if (z.rush > 0 && z.z > -45) A.push(C.glow, z.x, .05, z.z, 1.9, 1.7, 0, 1, .06, .14, .55 * Math.min(1, z.rush), 1); if (z.t === 'bloater' && z.z > -45) A.push(C.glow, z.x, 1.2, z.z + .4, 2.3, 2.3, 0, .35, .9, .05, .2 + .1 * Math.sin(time * 7 + z.x));
    if (z.t !== 'walker' && z.t !== 'runner' && z.hp < z.max && z.z > Math.max(far, -40)) { const w = 1.1 * z.s; N.push(C.streak, z.x - w / 2, 2.15 * z.s, z.z, w, .17, 0, .02, .02, .03, .8, 2, w, 0, 0); A.push(C.streak, z.x - w / 2, 2.15 * z.s, z.z + .02, w, .13, 0, 1, .15, .1, 1, 2, w * z.hp / z.max, 0, 0); } }
  for (const d of dead) { const lo = d.id + '_lo', id = CR[lo] && (d.id === 'dude' || d.z < -27 || n[d.id] >= CR[d.id].max - 5) ? lo : d.id, q = clipOf(d.id, d.c), sink = d.l < .5 ? (.5 - d.l) * .9 * d.s : 0, k = Math.max(0, 1 - d.at / .14); if (!q) continue;
    actor(id, d.x, d.y - sink, d.z, d.s, d.ry, d.c, d.at / (q[2] * d.slow), .8, 0, true, d.from, d.ph, !!d.once, k * k * (3 - 2 * k)); }
  for (const b of foes()) { const f = b.fl > 0 ? 1.7 : b.guard ? .85 : 1; actor(b.B.id, b.x, b.y, b.z, b.s, b.ry || 0, b.an ? b.an.c : 'run', b.an ? b.an.t : 0, f, 0, !!b.an && b.an.c === 'atk', b.was && b.was.c, b.was && b.was.t, !!b.was && b.was.c === 'atk', b.was ? b.mix * b.mix * (3 - 2 * b.mix) : 0); G.push(C.shadow, b.x, .02, b.z + .2, b.s * 1.7, b.s * 1.3, 0, 0, 0, 0, .85 - Math.min(.5, b.y * .08)); const u = b.s / 2.55;
    if (b.guard) { A.push(C.ring, b.x, 2.3 * u, b.z + 1.6 * u, 5.4 * u, 6 * u, time * .4, .3, .7, 1, .55 + Math.sin(time * 7) * .15); A.push(C.glow, b.x, 2.3 * u, b.z + 1.5 * u, 6 * u, 6 * u, 0, .15, .45, 1, .28); }
    if (b.stun > 0) for (let i = 0; i < 4; i++) { const a = time * 5 + i * 1.57; A.push(C.star, b.x + Math.cos(a) * 1.1 * u, b.y + b.s * 1.95, b.z + Math.sin(a) * .6, .6 * u, .6 * u, a, 1, .9, .3, .9); }
    if (b.k === 3 && b.atk > .3 && b.lanes) for (const x of b.lanes) A.push(C.streak, b.x - .5, b.s * 1.1, b.z + 1.6, 1, 1.6, 0, 1, .45, .1, .8, 2, x - b.x + .5, -b.s * 1.1, 13); }
  for (const k in CR) flush(CR[k], n[k]);
  /* danger areas */
  let ax = 0; for (const h of haz) { const k = Math.min(1, h.t / Math.max(.01, h.d)), bl = .6 + .4 * Math.sin(time * 16);
    if (h.k === 'wave') { if (h.t < h.d - 1.05) continue; // a wall of sound with one gap, and the gap is lit green
      for (let i = 0; i < 8; i++) G.push(C.lane, h.x, .03, 2 - i * h.w * 2, h.w * 2, h.w * 2, Math.PI, .1, 1, .45, .75); if (h.t > h.d) { for (let x = -4.7; x < 4.8; x += .72) if (Math.abs(x - h.x) > h.w) { const j = Math.sin(time * 40 + x * 5) * .2; A.push(C.ring, x, 1.2 + j, h.z, 2.1, 3, 0, .35, .85, 1, .75); A.push(C.glow, x, .06, h.z, 1.8, 2.6, 0, .3, .8, 1, .8, 1); } } else for (const q of [-1, 1]) { const e = q < 0 ? -5 : 5, a = h.x + q * h.w, w = Math.abs(e - a); if (w > .3) G.push(C.shadow, (a + e) / 2, .03, -5, w * 1.2, 22, 0, .9, .05, .05, .4 * bl); } }
    if (h.k === 'axe') { const on = h.t > h.d; for (let i = 0; i < 6; i++) G.push(C.lane, h.x, .03, 2 - i * h.w * 2, h.w * 2, h.w * 2, Math.PI, 1, on ? .3 : .1, .05, (on ? .55 : .35 + k * .5) * bl); if (on && ax < 8) { put(axeM, ax, h.x, 1.25, h.z, 1.5, 0, 1.5, 1.5, -time * 17); tint(axeM, ax++, 1, 1, 1); A.push(C.ring, h.x, 1.25, h.z, 2.7, 2.7, 0, 1, .55, .25, .3); G.push(C.shadow, h.x, .02, h.z, 1.6, 1.8, 0, 0, 0, 0, .8); } }
    if (h.k === 'ring') { const c = h.c === 'acid' ? [.5, 1, .1] : h.c === 'gold' ? [1, .72, .08] : [1, .12, .06]; G.push(C.mark, h.x, .035, .6, h.r * 2.1, h.r * 2.1, time * 1.4, ...c, .95 * bl); A.push(C.glow, h.x, .04, .6, h.r * 2.4 * k, h.r * 2.4 * k, 0, ...c, .6, 1); }
    if (h.k === 'lane') { const on = h.t > h.d, c = on ? [1, .4, .05] : [1, .1, .05]; for (let i = 0; i < 6; i++) G.push(C.lane, h.x, .03, 2 - i * h.w * 2 - 0 + (time * 5 % (h.w * .43)) * 0, h.w * 2, h.w * 2, Math.PI, ...c, (on ? .9 : .35 + k * .5) * bl); }
    if (h.k === 'pool') { const a = Math.min(1, h.t * 5, (h.life - h.t) * 2); G.push(C.blood, h.x, .04, h.z, h.r * 2.7, h.r * 2.5, h.x * 9, .16, .42, .02, .95 * a); A.push(C.glow, h.x, .05, h.z, h.r * 3.2, h.r * 3, 0, .35, 1, .05, .45 * a * (.8 + .2 * Math.sin(time * 6)), 1); } }
  flush(axeM, ax); let rk = 0, mi = 0; for (const r of thrown) { if (r.t < 0) continue; const k = r.t / r.T, P = arc(r, k), Q = arc(r, k + .04); if (r.k === 'rock' || r.k === 'nade' || r.k === 'gold') { const s = r.k === 'rock' ? .85 : r.k === 'gold' ? .5 : .17, au = r.k === 'gold'; if (au) A.push(C.glow, ...P, 2.2, 2.2, 0, 1, .7, .15, .8); if (rk < 16) { put(rockM, rk, ...P, s, r.t * 6, s, s, r.t * 7); au ? tint(rockM, rk++, 6, 3.6, .7) : tint(rockM, rk++, 1, 1, 1); } G.push(C.shadow, P[0], .02, P[2], s * 3, s * 2.6, 0, 0, 0, 0, .6); } else if (r.k === 'flask') { A.push(C.glow, ...P, 1.5, 1.5, 0, .5, 1, .1, 1); A.push(C.star, ...P, .8, .8, time * 9, .8, 1, .4, 1); } else if (mi < 40) { const dx = Q[0] - P[0], dy = Q[1] - P[1], dz = Q[2] - P[2], s = r.k === 'bomb' ? 2.3 : 1.2; put(missM, mi, ...P, s, Math.atan2(-dx, -dz), s, s, Math.atan2(dy, Math.hypot(dx, dz))); tint(missM, mi++, 1, 1, 1); A.push(C.glow, ...P, .9 * s, .9 * s, 0, 1, .5, .15, .8); } } flush(rockM, rk); flush(missM, mi);
  /* bullets and beams */
  let sw = 0; if (run.m.blades && !run.ended && run.lift < .9) { const nb = run.m.blades + 1, R0 = radius() + 1.2, s = run.m.wheel ? 1.9 : 1.35; for (let i = 0; i < nb; i++) { const [x, z] = bladeAt(i, nb, R0); put(sawM, sw, x, .75, z, s, time * 30); tint(sawM, sw++, 3, run.m.wheel ? 1.4 : 2.5, run.m.wheel ? .5 : 1.8); A.push(C.glow, x, .75, z, 1.7 * s, 1.4 * s, 0, 1, run.m.wheel ? .35 : .7, .1, .5); G.push(C.shadow, x, .02, z, s, s * .8, 0, 0, 0, 0, .6); } }
  for (const w of wells) { const a = Math.min(1, w.l * 3), s = 2.5 + Math.sin(w.ph) * .15; A.push(C.glow, w.x, 1, w.z - .1, s * 2.3, s * 2.3, 0, .45, .12, 1, .6 * a); N.push(C.glow, w.x, 1, w.z, s * .95, s * .95, 0, .01, 0, .03, a); N.push(C.glow, w.x, 1, w.z, s * .8, s * .8, 0, .01, 0, .03, a); A.push(C.ring, w.x, 1, w.z + .05, s * 1.25, s * 1.25, w.ph, .75, .4, 1, .9 * a); A.push(C.ring, w.x, .06, w.z, s * 2.1, s * 2.1, -w.ph, .5, .2, 1, .7 * a, 1); }
  for (const b of bul) { const g = GUNS[b.g]; if (g.kind === 'saw') { if (sw < 70) { put(sawM, sw, b.x, b.y - .1, b.z, 1.15, time * 30 + b.z); tint(sawM, sw++, 3, 2.5, 1.5); } A.push(C.glow, b.x, b.y - .1, b.z, 1.5, 1.2, 0, 1, .62, .15, .55); A.push(C.streak, b.x, b.y - .1, b.z + 1.3, 1, .5, 0, 1, .75, .3, .9, 2, -b.vx * .02, 0, -1.3); continue; } if (g.kind === 'void') { A.push(C.glow, b.x, b.y, b.z, 1.8, 1.8, 0, .55, .2, 1, .9); N.push(C.glow, b.x, b.y, b.z + .02, .8, .8, 0, .01, 0, .03, 1); A.push(C.ring, b.x, b.y, b.z + .04, .85, .85, time * 9, .8, .5, 1, .9); continue; } const q = b.ice ? ICY : b.hop ? HOP : run.gc && run.gc[b.g] || (run.gc = run.gc || {}, run.gc[b.g] = lin(g.col)); if (g.kind === 'rocket') { A.push(C.glow, b.x, b.y, b.z, 1, 1, 0, 1, .5, .15, .9); continue; } const L0 = g.len; A.push(C.streak, b.x - b.vx * .02, b.y, b.z + L0, 1, g.w * 2.1, 0, q.r, q.g, q.b, .95, 2, b.vx / b.sp * L0, 0, -L0); A.push(C.streak, b.x, b.y, b.z + L0 * .6, 1, g.w * .8, 0, 1, 1, .95, 1, 2, 0, 0, -L0 * .6); if (g.kind === 'plasma') A.push(C.glow, b.x, b.y, b.z, 1.1, 1.1, 0, .1, 1, .9, .75); }
  flush(sawM, sw); { let r = 0; for (const b of bul) if (GUNS[b.g].kind === 'rocket' && mi + r < 40) { put(missM, mi + r, b.x, b.y, b.z, 1, 0); tint(missM, mi + r++, 1, 1, 1); } if (r) flush(missM, mi + r); }
  for (const b of beams) { const k = b.l / b.L, dx = b.x2 - b.x, dy = b.y2 - b.y, dz = b.z2 - b.z; if (b.k === 'sky') { A.push(C.streak, b.x, 24, b.z, 1, 1.1 * k + .1, 0, 1, .22, .12, .75 * k, 2, 0, -24, 0); A.push(C.streak, b.x, 24, b.z, 1, .3 * k + .06, 0, 1, .9, .8, k, 2, 0, -24, 0); A.push(C.glow, b.x, .06, b.z, 3.6, 3.2, 0, 1, .35, .15, .9 * k, 1); A.push(C.glow, b.x, .5, b.z, 1.8, 1.8, 0, 1, .7, .5, .8 * k); } else if (b.k === 'shot') A.push(C.streak, b.x, b.y, b.z, 1, .2, 0, 1, .75, .35, k, 2, dx, dy, dz); else if (b.k === 'bolt') { A.push(C.bolt, b.x, b.y, b.z, 1, rnd(.9, 1.7) * (rnd() < .5 ? 1 : -1), 0, .62, .45, 1, k, 2, dx, dy, dz); A.push(C.bolt, b.x, b.y, b.z, 1, .5, 0, 1, 1, 1, k, 2, dx, dy, dz); } else { A.push(C.streak, b.x, b.y, b.z, 1, .9 * k, 0, 1, .16, .5, .7 * k, 2, dx, dy, dz); A.push(C.streak, b.x, b.y, b.z, 1, .22, 0, 1, .85, 1, k, 2, dx, dy, dz); } }
  /* coins */
  let ci = 0; for (const c of coins) { if (ci >= 170) break; put(coinM, ci, c.x, c.y + (c.set ? Math.sin(c.t) * .08 : 0), c.z, .95, c.t); tint(coinM, ci++, 1, 1, 1); if (c.z > -45) { G.push(C.shadow, c.x, .018, c.z, .7, .5, 0, 0, 0, 0, .5); if (Math.sin(c.t * 1.3 + c.x * 7) > .93) A.push(C.star, c.x + .1, c.y + .15, c.z + .1, .55, .55, c.t, 1, .95, .7, .9); } } flush(coinM, ci);
  /* road objects */
  for (const t of things) { const o = t.o; o.position.z = t.z; if (t.slide) o.position.x = t.x; const s = 1 + Math.max(0, t.flash) * .7; o.scale.set(s, s, 1); if (t.spin) t.spin.rotation.y = time * 1.7; if (t.t === 'crate') { t.lab.set(short(t.hp)); const c = t.what === 'gun' ? [1, .7, .2] : [.2, .75, 1]; A.push(C.glow, t.x, .04, t.z, 5, 4, 0, ...c, .3, 1); A.push(C.streak, t.x, .1, t.z, 1, 2.6, 0, ...c, .22, 2, 0, 6, 0); }
    if (t.t === 'gate') t.pm.uniforms.k.value = t.fade ? Math.max(0, t.fade) : 1; if (t.fade && t.lab) t.lab.material.opacity = Math.max(0, t.fade); if (t.t === 'barrel') G.push(C.shadow, t.x, .02, t.z, 1.5, 1.2, 0, 0, 0, 0, .8); if (t.t === 'pickup') { if (t.fade) t.spr.material.opacity = Math.max(0, t.fade); t.spr.position.y = 1.5 + Math.sin(time * 3) * .14; A.push(C.glow, t.x, 1.5, t.z - .2, 3.4, 3.4, 0, 1, .75, .3, .5); A.push(C.ring, t.x, .05, t.z, 2.4 + Math.sin(time * 5) * .3, 2.4, 0, 1, .8, .3, .9, 1); A.push(C.streak, t.x, .1, t.z, 1, 1.6, 0, 1, .8, .4, .4, 2, 0, 7, 0); } }
  /* drones and robot */
  let di = 0, ro = 0; if (drones() && !(run.ended && !run.win)) for (let i = 0; i < droneCount(); i++) { const P = dronePos(i); put(droneM, di, P.x, P.y, P.z, 1.25, 0, 1.25, 1.25, -.1); tint(droneM, di++, 1, 1, 1); for (const a of [-1, 1]) for (const b of [-1, 1]) { put(rotorM, ro, P.x + a * .9, P.y + .1, P.z + b * .48, 1, time * 40 * a); tint(rotorM, ro++, 1, 1, 1); } G.push(C.shadow, P.x, .02, P.z, 1.3, 1, 0, 0, 0, 0, .4); } flush(droneM, di); flush(rotorM, ro);
  Bot.draw(run.robot); Tank.draw(run.tank); FX.end();
  const k = calm ? 0 : shake * shake * .5; lift += ((mode === 'menu' ? 1 : 0) - lift) * .06; camX += (run.x * .16 - camX) * .12;
  cam.position.set(camBase.x + camX + rnd(-k, k), camBase.y + rnd(-k, k) - lift * camBase.y * .42, camBase.z - lift * 3.5); cam.rotation.set(-camPitch + lift * .13, 0, calm ? 0 : -(run.vx || 0) * .0012); cam.updateMatrixWorld();
  R.render(scene, cam); hud();
}
