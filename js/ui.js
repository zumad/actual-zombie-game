/* Heads-up display, menus, shop, controls and the main loop. */
const setText = (e, s) => { if (e._t !== s) { e._t = s; e.textContent = s; } }, fmt = n => Math.floor(n).toLocaleString('en-US');
const html = (e, s) => { if (e._h !== s) { e._h = s; e.innerHTML = s; } };
const icon = i => i > 15 ? `<i class="ic two" style="--x:${i % 2};--y:${(i - 16) / 2 | 0}"></i>` : `<i class="ic" style="--x:${i % 4};--y:${i / 4 | 0}"></i>`; // the second sheet is 2 by 2

/* ---------- floating words ---------- */
const pops = [];
function pop(s, x, y, z, cls) { if (demo) return; if (pops.length > 9) pops.shift().e.remove(); const e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = s; $('pops').append(e); const n = pops.filter(p => time - p.t < .35).length; pops.push({ e, x, y: y + n * .75, z, t: time, w: e.offsetWidth }); }
function banner(a, b, cls, d = 2) { if (demo) return; const e = $('banner'); e.className = ''; e.children[0].textContent = a; e.children[0].className = cls || ''; e.children[1].textContent = b || ''; e.style.setProperty('--d', d + 's'); void e.offsetWidth; e.className = 'on'; }
function wipe() { pops.splice(0).forEach(p => p.e.remove()); $('banner').className = ''; $('hint').hidden = true; }

/* ---------- heads-up display ---------- */
const heartRow = (n, max, gone) => Array.from({ length: max }, (_, i) => `<i class="${i < n ? '' : i === n && gone ? 'off gone' : 'off'}"></i>`).join('');
function hearts(e, gone) { html(e, heartRow(save.lives, maxLives(), gone)); e.setAttribute('aria-label', `${save.lives} of ${maxLives()} tries left`); }
let gunWas = '';
function hud() {
  for (let i = pops.length; i--;) { const p = pops[i], a = time - p.t; if (a > 1.25) { p.e.remove(); pops.splice(i, 1); continue; } const [x, y] = screen(p.x, p.y + a * 1.5, p.z); p.e.style.transform = `translate(${clamp(x - p.w / 2, 6, innerWidth - p.w - 6)}px,${Math.max(70, y)}px) scale(${a < .12 ? .5 + a * 5 : 1.1 - Math.min(.1, (a - .12))})`; p.e.style.opacity = a > .85 ? (1.25 - a) * 2.5 : 1; }
  const on = mode === 'play'; $('hud').hidden = !on; $('num').hidden = !on || run.n < 1; $('hurt').style.opacity = on ? hurt * .8 : 0; if (!on) return;
  const [nx, ny] = screen(run.x, 2.25 + run.lift, radius() * -.3); setText($('num'), fmt(run.n)); $('num').style.transform = `translate(${nx}px,${ny}px) translate(-50%,-100%)`;
  setText($('hCoins'), fmt(run.coins)); hearts($('hearts')); const p = $('prog'), c = boss ? 'boss' + (boss.guard ? ' guard' : '') : ''; if (p.className !== c) p.className = c;
  setText($('pName'), boss ? (boss.big ? 'Giant ' + boss.B.name.replace('The ', '') : boss.B.name) : 'Level ' + run.L); setText($('pSub'), boss ? boss.guard ? 'Shielded' : boss.stun > 0 ? 'Stunned' : '' : World.name);
  const k = boss ? Math.max(0, boss.hp / boss.max) : run.ended ? 1 : Math.min(1, run.dist / (run.len - SPAWN)); $('fill').style.transform = `scaleX(${k})`; $('ghost').style.transform = `scaleX(${boss ? k : 1})`;
  const g = gunName(); if (g !== gunWas) { gunWas = g; $('gun').classList.remove('new'); void $('gun').offsetWidth; $('gun').classList.add('new'); setText($('gName'), g); html($('gPips'), GUNS.slice(0, 10 + freshBy(run.L).length).map((_, i) => `<i class="${i <= run.gun ? 'on' : ''}"></i>`).join('')); }
  html($('chips'), (run.heli > 0 ? `<span class="h">In the air ${Math.ceil(run.heli)}</span>` : '') + (run.ice > 0 ? `<span class="h">Freeze ${Math.ceil(run.ice)}</span>` : '') + (run.rain > 0 ? `<span>Grenades ${Math.ceil(run.rain)}</span>` : '') + (run.rage > 0 ? `<span>Rage ${Math.ceil(run.rage)}</span>` : '') + (run.shield > 0 ? `<span class="s">Shield ${Math.ceil(run.shield)}</span>` : ''));
  setText($('sN'), String(run.strikes)); const no = run.strikes < 1 || !!run.ended; if ($('bStrike').disabled !== no) $('bStrike').disabled = no;
  if (!$('hint').hidden && run.dist > (run.L > 1 ? 45 : 26)) $('hint').hidden = true;
}

/* ---------- screens ---------- */
const SCREENS = ['home', 'shop', 'result', 'settings']; let back = 'home';
function show(id) { SCREENS.forEach(s => $(s).hidden = s !== id); document.querySelectorAll('.coins').forEach(e => setText(e, fmt(save.coins))); document.querySelectorAll('.screen .bar .hearts').forEach(e => hearts(e)); if (id === 'home') home(); if (id === 'shop') shop(); }
const canBuy = s => save.up[s.k] < s.max && save.coins >= cost(s, save.up[s.k]);
// a line about the next level that brings something new, from four levels before it
const freshAt = L => { const k = Object.keys(FRESH).find(k => k >= L && k - L < 5), f = FRESH[k]; return !f ? '' : +k === L ? `New zombie: ${f.name}. New gun: ${GUNS[f.gun].name}.` : `A new gun and a new zombie are waiting on level ${k}.`; };
function home() {
  const L = save.lvl, w = envOf(L), a = Math.floor((L - 1) / WORLD) * WORLD + 1, n = SHOP.filter(canBuy).length, big = giant(L);
  html($('world'), `<div class="row"><b>${World.ENV[w].name}</b><span>${big ? 'Giant boss' : 'Boss'}: ${BOSSES[bossOf(L)].name}</span></div><div class="steps">${[0, 1, 2].map(i => `<i class="${a + i < L ? 'done' : a + i === L ? 'now' : ''}${giant(a + i) ? ' giant' : ''}">${giant(a + i) ? icon(18) : ''}${a + i}</i>`).join('')}</div>${big ? `<p>Giant boss on this level. ${save.strikes ? `You have saved ${save.strikes} air ${save.strikes === 1 ? 'strike' : 'strikes'} for it.` : 'No air strikes saved.'}</p>` : ''}${freshAt(L) ? `<p>${freshAt(L)}</p>` : ''}`);
  setText($('bPlay'), 'Play level ' + L); setText($('afford'), n ? String(n) : '');
}
const TABS = [['squad', 'Squad'], ['loot', 'Loot'], ['gear', 'Gear'], ['heavy', 'Heavy']]; let tab = 'squad';
function shop(hit) {
  html($('tabs'), TABS.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}" class="${SHOP.some(s => s.cat === k && canBuy(s)) ? 'can' : ''}">${n}</button>`).join(''));
  const price = s => { const n = save.up[s.k], c = cost(s, n); return n >= s.max ? `<div class="owned">${s.max > 1 ? 'Maxed' : 'Owned'}</div>` : `<button class="buy" data-k="${s.k}" aria-label="Buy ${s.name} for ${c} coins" ${save.coins < c ? 'disabled' : ''}><i class="coin"></i>${fmt(c)}</button>`; };
  html($('cards'), SHOP.filter(s => s.cat === tab).map(s => {
    const n = save.up[s.k], full = n >= s.max;
    if (tab === 'heavy') return `<div class="robot">${icon(s.icon)}<h3>${s.name}</h3><p>${s.text(n)}</p>${full ? '' : `<div class="meter"><i style="width:${Math.min(100, 100 * save.coins / cost(s, 0))}%"></i></div>`}${price(s)}</div>`;
    return `<div class="card" id="k-${s.k}">${icon(s.icon)}<div><h3>${s.name}${s.max > 1 && n ? `<span class="lv">Level ${n}</span>` : ''}</h3>${/(^|\D)0%/.test(s.text(n)) ? '' : `<p>${s.text(n)}</p>`}${!full && s.max > 1 ? `<p class="nx">Next: ${s.text(n + 1)}</p>` : ''}</div>${price(s)}</div>`;
  }).join(''));
  document.querySelectorAll('.coins').forEach(e => setText(e, fmt(save.coins))); setText($('bNext'), 'Play level ' + save.lvl);
  if (hit && $('k-' + hit)) $('k-' + hit).classList.add('hit');
}
function buy(k) {
  const s = SHOP.find(q => q.k === k), n = save.up[k], c = cost(s, n); if (n >= s.max || save.coins < c) return false; save.coins -= c; save.up[k]++; if (k === 'life') save.lives++; if (k === 'strike') save.strikes = Math.min(strikeCap(save.up.strike), save.strikes + 2); store(); Sound.wake(); Sound.play('buy'); if (k === 'robot') Sound.play('robot'); if (k === 'tank') Sound.play('tank');
  const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k; shop(k); if (f) { const b = document.querySelector(`[data-k="${f}"]`); b && b.focus({ preventScroll: true }); } return true;
}
$('tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; tab = b.dataset.t; shop(); $('cards').scrollTop = 0; $('tabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
$('cards').onclick = e => { const b = e.target.closest('[data-k]'); b && buy(b.dataset.k); };

/* ---------- a level from start to finish ---------- */
let busy = false;
const prepare = L => Promise.all([World.load(envOf(L)), loadBoss(BOSSES[bossOf(L)].id), loadLate(L)]).then(([p]) => p);
async function play() {
  if (busy) return; busy = true; Sound.wake(); const L = save.lvl, bs = [$('bPlay'), $('bNext')], t = setTimeout(() => bs.forEach(b => setText(b, 'Loading')), 150);
  try { World.use(envOf(L), await prepare(L)); } catch (e) { clearTimeout(t); busy = false; bs.forEach(b => setText(b, 'Could not load, tap to retry')); return; }
  clearTimeout(t); busy = false; wipe(); show(null); paused = false; mode = 'play'; gunWas = ''; reset(L, false); Sound.duck = 1; document.activeElement && document.activeElement.blur();
  banner('Level ' + L, World.name, (L - 1) % WORLD ? '' : 'gold', 2.2); if (L < 3 || giant(L) && run.strikes) { $('hint').textContent = giant(L) ? 'Save your air strikes for the giant' : L === 2 ? 'Air strikes you do not use carry over. Save them for hard levels.' : matchMedia('(pointer:coarse)').matches ? 'Drag to move the squad' : 'Move with the mouse or arrow keys'; $('hint').hidden = false; }
  prepare(L + 1).catch(() => { });
}
// A run that is over takes everything earned in it along. Only the best level stays, as a record to beat.
function newRun() { for (const k in save.up) save.up[k] = 0; Object.assign(save, { lvl: 1, coins: 0, lives: LIVES, strikes: 1 }); store(); }
function finish() {
  const { win, L, kills } = run, got = Math.round(run.coins), box = $('resBox'), wide = win && L % WORLD === 0; mode = 'menu'; wipe(); Sound.landed(); let over = false, bonus = false;
  if (win) { save.coins += got; save.lvl = L + 1; save.best = Math.max(save.best, save.lvl); save.strikes = Math.min(strikeCap(save.up.strike), save.strikes + 1); if (wide && save.lives < maxLives()) { save.lives++; bonus = true; } }
  else { save.lives--; if (save.lives < 1) { over = true; newRun(); } }
  store(); box.parentNode.dataset.win = win; box.className = 'panel ' + (win ? 'win' : 'lost');
  const line = win ? wide ? `${World.name} is behind you. Next stop: ${World.ENV[envOf(L + 1)].name}.` : `${giant(L) ? 'The giant' : BOSSES[bossOf(L)].name} is down.${giant(L + 1) ? ' A giant boss is waiting on the next level.' : ''}${FRESH[L + 1] ? ' The next level brings a new gun and a new zombie.' : ''}` : over ? 'That was your last try. The next run starts from zero: level 1, no coins, no upgrades.' : `${got ? `You lose the ${fmt(got)} coins from this level. ` : ''}${save.lives === 1 ? 'Last try: lose it and you start over from level 1 without your coins and upgrades.' : save.lives + ' tries left.'}`;
  box.innerHTML = `<h2>${win ? `Level ${L} cleared` : over ? 'Run over' : 'Overrun'}</h2><p class="say">${line}</p>` + (over ? '' : `<div class="hearts" role="img" aria-label="${save.lives} tries left">${heartRow(save.lives, maxLives(), !win)}</div>`) +
    `<div class="tally">${over ? `<span>Level reached</span><b>${L}</b><span>Your best</span><b>Level ${save.best}</b>` : ''}<span>Zombies down</span><b>${fmt(kills)}</b><span>Biggest squad</span><b>${fmt(run.peak)}</b>${win ? `<span class="tot">Coins${run.up.x2 ? ' (doubled)' : ''}</span><b class="tot"><i class="coin"></i>+${fmt(got)}</b>` : ''}${bonus ? '<span>World bonus</span><b>+1 try</b>' : ''}<span>Air strikes ready</span><b>${save.strikes} of ${strikeCap(save.up.strike)}</b></div>${win && L < 10 || win && giant(L + 1) ? '<p class="say">Air strikes you do not use carry over. Save them for the giants on levels 10, 20, 30 and up.</p>' : ''}` +
    `<button class="big" id="rGo">${win ? 'Next level' : over ? 'New run' : 'Try again'}</button>${over ? '' : `<button class="alt" id="rShop">Upgrades${SHOP.filter(canBuy).length ? ` <span id="afford" style="background:var(--cyan)">${SHOP.filter(canBuy).length}</span>` : ''}</button>`}`;
  $('rGo').onclick = play; if (!over) $('rShop').onclick = () => { back = 'home'; show('shop'); };
  show('result'); prepare(save.lvl).then(p => { if (mode === 'menu' && !busy) { World.use(envOf(save.lvl), p); reset(save.lvl, true); } }).catch(() => { }); demo = true;
}
function settings() { $('vMusic').value = save.music; $('vSfx').value = save.sfx; const p = mode === 'play'; setText($('setT'), p ? 'Paused' : 'Settings'); setText($('bResume'), p ? 'Keep going' : 'Done'); $('bQuit').hidden = !p; setText($('bQuit'), save.lives > 1 ? 'Give up level (uses a try)' : 'Give up (ends your run)'); $('bWipe').hidden = p; setText($('bWipe'), 'Start over from zero'); show('settings'); }
function pause() { if (mode !== 'play' || paused || run.ended) return; paused = true; Sound.landed(); Sound.duck = .4; settings(); }
function resume() { if (mode === 'play') { paused = false; Sound.duck = 1; show(null); } else show('home'); }
$('bPlay').onclick = $('bNext').onclick = play; $('bShop').onclick = () => show('shop'); $('bBack').onclick = () => show('home'); $('bPause').onclick = pause; $('bResume').onclick = resume; document.querySelector('.bSet').onclick = settings;
$('bQuit').onclick = () => { paused = false; Sound.duck = 1; run.win = false; run.ended = 9; finish(); };
$('bWipe').onclick = () => { if ($('bWipe').textContent !== 'Tap again to erase everything') return setText($('bWipe'), 'Tap again to erase everything'); save.best = 1; newRun(); prepare(1).then(p => { World.use(0, p); reset(1, true); show('home'); }); };
$('vMusic').oninput = e => { save.music = +e.target.value; Sound.wake(); Sound.vol(); store(); }; $('vSfx').oninput = e => { save.sfx = +e.target.value; Sound.wake(); Sound.vol(); store(); }; $('vSfx').onchange = () => Sound.play('shot', 3);
$('bStrike').onclick = () => { airstrike(); $('bStrike').blur(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); Sound.hold(document.hidden); });

/* ---------- controls: drag on touch, follow the cursor with a mouse, arrows or A/D, space for the air strike ---------- */
let drag = null; const perPx = () => 2 / (screen(1, 0, .6)[0] - screen(-1, 0, .6)[0]);
cv.addEventListener('pointerdown', e => { Sound.wake(); if (e.pointerType !== 'mouse') { drag = { id: e.pointerId, x: e.clientX, a: aim }; try { cv.setPointerCapture(e.pointerId); } catch (_) { } } });
addEventListener('pointermove', e => {
  if (mode !== 'play' || paused) return;
  if (e.pointerType === 'mouse') aim = clamp((e.clientX - innerWidth / 2) * perPx() + camX, -4.4, 4.4);
  else if (drag && drag.id === e.pointerId) { const n = drag.a + (e.clientX - drag.x) * perPx() * 1.35; aim = clamp(n, -4.4, 4.4); if (n !== aim) { drag.a = aim; drag.x = e.clientX; } }
});
const up = e => { if (drag && drag.id === e.pointerId) drag = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
const side = k => k === 'arrowleft' || k === 'a' ? 'l' : k === 'arrowright' || k === 'd' ? 'r' : '';
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (mode !== 'play' || e.ctrlKey || e.metaKey) return; if (k === 'p' || k === 'escape') paused ? resume() : pause(); else if (paused) return; else if (side(k)) keys[side(k)] = 1; else if (k === ' ') { if (!e.repeat) airstrike(); } else return; e.preventDefault(); });
addEventListener('keyup', e => { const s = side(e.key.toLowerCase()); if (s) keys[s] = 0; }); addEventListener('blur', () => { keys.l = keys.r = 0; });

/* ---------- main loop: lowers the resolution when frames run slow ---------- */
let prev = 0, slowT = 0, frames = 0, spent = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - prev) / 1000 || 0, dt = Math.min(.05, raw); prev = t; if (window.HOLD) return;
  if (!paused) { if (dt > .02) { step(dt / 2); step(dt / 2); } else step(dt); } draw(); Sound.tick();
  if (raw < .2) { frames++; spent += raw; } if (spent > 1.5) { const ms = 1000 * spent / frames; frames = spent = 0; if (ms > 25 && quality > .5) { quality = Math.max(.5, quality - .15); size(); } else if (ms < 17.3 && quality < 1 && ++slowT > 8) { slowT = 0; quality = Math.min(1, quality + .1); size(); } else if (ms > 19) slowT = -20; }
}
async function start(d) {
  load(d); $('loadmsg').textContent = 'Loading zombies'; const L = save.lvl, fonts = document.fonts ? Promise.all(['20px "Russo One"', '500 16px "Chakra Petch"', '700 16px "Chakra Petch"'].map(f => document.fonts.load(f))).catch(() => { }) : 0;
  try { const [p] = await Promise.all([prepare(L), loadCore(), Promise.race([fonts, new Promise(r => setTimeout(r, 2500))])]); World.use(envOf(L), p); }
  catch (e) { $('loadmsg').innerHTML = 'Some game files did not load. <button class="alt">Try again</button>'; $('loadmsg').querySelector('button').onclick = () => start(d); console.warn(e); return; }
  mode = 'menu'; reset(L, true); for (let i = 0; i < 200; i++) step(1 / 40); show('home'); draw(); $('load').classList.add('off'); setTimeout(() => $('load').hidden = true, 450); requestAnimationFrame(frame); window.READY = true;
}
let kept = null; try { kept = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => save);
if (hot && hot.ready) hot.ready(d => start(d || kept)); else start(hot && hot.data || kept);
window.AdGame = { step, draw, reset, pilot, save, buy, SHOP, cost, prepare, get run() { return run; }, get zs() { return zs; }, get boss() { return boss; }, steer: x => aim = x, setMode: m => mode = m, setDemo: d => demo = d, finish };
