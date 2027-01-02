/* Music: one looping synthwave track, overlapped by a bar at the seam. Effects: short recorded samples plus a few synthesised blips. */
const Sound = (() => {
  let ac, noise, fxBus, muBus, tracks, on = 0, live = false, duck = 1; const buf = {}, last = {};
  const FILES = ['pistol', 'rifle', 'shotgun', 'plasma', 'boom', 'hit', 'coin', 'horde', 'roar', 'robot', 'jet', 'cock', 'heli', 'tank', 'scream'], BAR = 2.5, GUN = .7; // GUN: volume of all gunshots. The compressor gives some back, so .7 is heard as about 25% quieter than 1
  const vol = () => { if (!ac) return; const t = ac.currentTime; fxBus.gain.setTargetAtTime(save.sfx * .9, t, .05); muBus.gain.setTargetAtTime(save.music * .55 * duck, t, .25); };
  function wake() {
    if (!ac) try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); fxBus = ac.createGain(); muBus = ac.createGain(); const c = ac.createDynamicsCompressor(); fxBus.connect(c); c.connect(ac.destination); muBus.connect(ac.destination); fxBus.gain.value = muBus.gain.value = 0;
      const b = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd(-1, 1); noise = b;
      FILES.forEach(f => fetch(`sfx/${f}.mp3`).then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => ac.decodeAudioData(a, ok, no))).then(b => buf[f] = b).catch(() => { }));
      tracks = [0, 1].map(() => { const e = new Audio(); e.crossOrigin = 'anonymous'; /* a sandboxed page counts as another site, and would play silence without this */ e.preload = 'auto'; e.src = 'sfx/music.mp3'; const g = ac.createGain(); g.gain.value = 0; ac.createMediaElementSource(e).connect(g); g.connect(muBus); return { e, g }; });
    } catch (e) { ac = null; return; }
    if (ac.state === 'suspended') ac.resume().catch(() => { });
    vol(); if (!live && !document.hidden) { live = true; start(0); }
  }
  function start(i) { on = i; const t = tracks[i], o = tracks[1 - i], n = ac.currentTime; try { t.e.currentTime = 0; } catch (e) { } const p = t.e.play(); p && p.catch(() => { live = false; }); t.g.gain.setTargetAtTime(1, n, .25); o.g.gain.setTargetAtTime(0, n, .7); }
  function tick() { if (!live) return; const e = tracks[on].e; if (e.duration && e.currentTime > e.duration - BAR) start(1 - on); }
  function hold(h) { if (!ac) return; if (h) { tracks.forEach(t => t.e.pause()); } else if (live) { const p = tracks[on].e.play(); p && p.catch(() => { }); } }
  function sample(f, v, rate = 1, gap = .05) { if (!buf[f]) return false; const t = ac.currentTime; if (t - (last[f] || -9) < gap) return true; last[f] = t; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[f]; if (f === 'heli') heli = s; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(fxBus); s.start(t); return true; }
  const env = (v, d, at) => { const g = ac.createGain(); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.001, at + d); g.connect(fxBus); return g; };
  const hiss = (f, v, d, q = 1, at = ac.currentTime) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(env(v, d, at)); s.start(at, rnd(.3), d); };
  const tone = (a, b, v, d, ty = 'triangle', at = ac.currentTime) => { const o = ac.createOscillator(); o.type = ty; o.frequency.setValueAtTime(a, at); o.frequency.exponentialRampToValueAtTime(b, at + d); o.connect(env(v, d, at)); o.start(at); o.stop(at + d); };
  let quiet = false, heli = null;
  /* shots of the special guns that came last, by their place in GUNS */
  function late(x, r, gate) {
    const G = GUN; switch (x) {
      case 13: if (gate(.12)) { hiss(6400 + rnd(900), .07 * G, .2, 1.5); tone(2600 * r, 3100, .012 * G, .12, 'sine'); } break;
      case 14: if (gate(.1)) { hiss(900 * r, .2 * G, .16, 3); tone(420 * r, 760, .05 * G, .14, 'triangle'); } break;
      case 15: if (gate(.13)) { tone(700 * r, 2300, .05 * G, .22, 'sine'); hiss(2600, .1 * G, .14, 1); } break;
      case 16: if (gate(.16)) { tone(95 * r, 38, .42 * G, .34, 'sine'); tone(190 * r, 60, .08 * G, .2, 'square'); } break;
      case 17: if (gate(.11)) { tone(215 * r, 250 * r, .05 * G, .2, 'sawtooth'); tone(228 * r, 205 * r, .04 * G, .2, 'sawtooth'); } break;
      case 18: if (gate(.1)) { const n = [523, 622, 784, 932, 1047][Math.random() * 5 | 0]; tone(n * 2, n, .05 * G, .12, 'square'); } break;
      case 19: if (gate(.2)) hiss(420 * r, .3 * G, .45, .8); break;
      case 20: if (gate(.2)) { tone(240 * r, 70, .26 * G, .25, 'triangle'); hiss(700, .14 * G, .2, 1); } break;
      case 21: if (gate(.08)) { tone(900 * r, 1500, .045 * G, .09, 'sine'); hiss(3600, .05 * G, .06, 3); } break;
    }
  }
  function play(k, x) {
    if (!ac || !save.sfx || quiet || ac.state !== 'running') return; const t = ac.currentTime, r = rnd(.92, 1.08);
    const gate = g => { if (t - (last['_' + k] || -9) < g) return false; last['_' + k] = t; return true; };
    switch (k) {
      case 'shot': { const [f, v, q, g] = [['pistol', .34, 1, .07], ['pistol', .26, 1.25, .065], ['shotgun', .4, 1.1, .11], ['rifle', .42, 1, .07], null, ['rifle', .32, 1.3, .05], ['shotgun', .34, .7, .14], ['plasma', .26, 1.5, .1], ['plasma', .3, 1.05, .08], ['plasma', .5, .6, .2]][x] || []; if (x === 4) { if (gate(.12)) hiss(520 + rnd(200), .16 * GUN, .2, .5); } else if (x === 10) { if (gate(.09)) { hiss(5200, .13 * GUN, .09, 5); tone(2300 * r, 1500, .028 * GUN, .13, 'sawtooth'); } } else if (x === 11) { if (gate(.16)) { tone(170 * r, 42, .24 * GUN, .34, 'sine'); hiss(300, .1 * GUN, .25, 1); } } else if (x === 12) { if (gate(.1)) { sample('plasma', .3 * GUN, .5 * r, .1); tone(1300 * r, 120, .05 * GUN, .2, 'sawtooth'); } } else if (x > 12) late(x, r, gate); else sample(f, v * GUN, q * r, g); break; }
      case 'hit': sample('hit', .22, r, .06); break;
      case 'boom': sample('boom', x || .5, r, .1); break;
      case 'coin': sample('coin', .3, 1 + Math.min(.5, (x || 0) * .04), .045); break;
      case 'horde': case 'roar': case 'robot': case 'jet': case 'cock': case 'heli': case 'tank': case 'scream': sample(k, { heli: .6, tank: .5, scream: x || .6, horde: .5, roar: .8, robot: .8, jet: .6, cock: .8 }[k], k === 'cock' || k === 'heli' ? 1 : r, .3); break;
      case 'ding': if (gate(.07)) tone(700 + rnd(80), 980, .05, .06); break;
      case 'clank': if (gate(.07)) { hiss(3200, .12, .05, 4); tone(1900, 1300, .05, .06, 'square'); } break;
      case 'good': [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .11, .14, 'triangle', t + i * .055)); break;
      case 'bad': tone(300, 80, .16, .3, 'sawtooth'); break;
      case 'ouch': if (gate(.1)) tone(420, 130, .08, .12, 'sawtooth'); break;
      case 'warn': if (gate(.2)) { tone(880, 880, .08, .09, 'square'); tone(880, 880, .08, .09, 'square', t + .14); } break;
      case 'buy': sample('coin', .45, .9); tone(660, 660, .1, .08); tone(990, 990, .1, .16, 'triangle', t + .07); break;
      case 'win': [523, 523, 523, 698, 880, 1047].forEach((f, i) => tone(f, f, .13, .24, 'triangle', t + i * .11)); break;
      case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, f * .95, .14, .32, 'triangle', t + i * .17)); break;
      case 'zap': if (gate(.09)) { hiss(4200, .14, .08, 2); tone(1800, 240, .05, .1, 'sawtooth'); } break;
    }
  }
  return { wake, play, landed() { try { heli && heli.stop(); } catch (e) { } heli = null; }, vol, tick, hold, set quiet(q) { quiet = q; }, set duck(d) { duck = d; vol(); }, get state() { return ac ? { ac: ac.state, live, at: tracks[on].e.currentTime, n: Object.keys(buf).length } : null; } };
})();
