/* Screens around a run: picking leaders, perks and roads, the result, the daily run, missions, the collection and the share card. */
const perkIc = k => { const i = PERKS[k].i; return `<i class="ic pk" style="--x:${i % 4};--y:${i / 4 | 0}"></i>`; }, leadIc = k => { const i = LEADERS[k].i; return `<i class="face" style="--x:${i % 5};--y:${i / 5 | 0}"></i>`; };
const bookIc = (i, cls) => `<i class="bk ${cls}" style="--x:${i % 6};--y:${i / 6 | 0}"></i>`;
const plural = (n, a, b = a + 's') => `${fmt(n)} ${n === 1 ? a : b}`;
const GAME_URL = 'zumad.github.io/actual-zombie-game';

/* ---------- pick a leader, a perk or a road ---------- */
let shownAt = 0; const settled = () => performance.now() - shownAt > 350; // a double tap on the button before must not pick a card
function chooser() {
  const t = nextTodo(); if (!t) return; shownAt = performance.now(); let head, sub, cards, top = '';
  if (t.k === 'lead') {
    head = 'Pick your leader'; sub = 'For this whole run. The next run brings three others.';
    if (canFast() && save.lvl === save.from) top = `<div class="seg" role="group" aria-label="Where to start">${[1, FAST].map(l => `<button data-from="${l}" aria-pressed="${save.from === l}">Start at level ${l}</button>`).join('')}</div>${save.from > 1 ? '<p class="say">You get the upgrades a squad usually has by then, and three perks.</p>' : ''}`;
    cards = t.o.map(k => { const q = LEADERS[k]; return `<button class="pick" data-v="${k}">${leadIc(k)}<span><b>${q.name}</b><span>${q.plus}</span>${q.minus ? `<span class="neg">${q.minus}</span>` : ''}</span></button>`; });
  } else if (t.k === 'perk') {
    const left = save.todo.filter(q => q.k === 'perk').length; head = 'Pick a perk'; sub = left > 1 ? `${left} picks left` : 'It lasts until this run ends.';
    cards = t.o.map(k => { const q = PERKS[k], n = save.perks[k] || 0, c = comboOf(k, save.perks).filter(c => !combosOn(save.perks).includes(c)); return `<button class="pick${c.length ? ' pair' : ''}" data-v="${k}">${perkIc(k)}<span><b>${q.name}${n ? ` <i class="lv">${n + 1} of ${q.max}</i>` : ''}</b><span>${q.text(n + 1)}</span>${c.map(c => `<span class="combo">${COMBOS[c].name}: ${COMBOS[c].text}</span>`).join('')}</span></button>`; });
  } else {
    head = 'Choose your road'; sub = `Three levels through ${World.ENV[envOf(save.lvl)].name}`;
    cards = [`<button class="pick" data-v="safe">${icon(0)}<span><b>Safe road</b><span>The usual hordes, the usual coins</span></span></button>`, `<button class="pick curse" data-v="curse">${perkIc('explode')}<span><b>Cursed road</b><span>Every coin counts double</span><span class="neg">25% more zombies, and 20% tougher</span></span></button>`];
  }
  html($('pickTop'), `<h2>${head}</h2><p class="say">${sub}</p>${top}`); const c = $('pickCards'); c._h = null; html(c, cards.join(''));
}
$('choose').onclick = e => {
  const b = e.target.closest('button'); if (!b || !settled()) return;
  if (b.dataset.from) { setStart(+b.dataset.from); store(); chooser(); } else if (b.dataset.v) { const n = combosOn(save.perks).length; choose(b.dataset.v); Sound.wake(); Sound.play(combosOn(save.perks).length > n ? 'win' : 'buy'); play(); }
};

/* ---------- what you carry: leader and perks in one row ---------- */
const mineRow = (names) => { const p = Object.keys(save.perks); return save.lead || p.length ? `<div class="mine">${save.lead ? leadIc(save.lead) : ''}${p.map(k => `<span title="${PERKS[k].name}">${perkIc(k)}${save.perks[k] > 1 ? `<b>${save.perks[k]}</b>` : ''}</span>`).join('')}</div>${names ? `<p class="say">${[save.lead && LEADERS[save.lead].name, ...combosOn(save.perks).map(c => COMBOS[c].name)].filter(Boolean).join(', ')}</p>` : ''}` : ''; };

/* ---------- result ---------- */
let card = null; // what the share card shows
const newsLines = () => { const a = news.done.map(k => `<p class="news">${icon(9)}<span><b>Mission done</b>${MISSIONS[k].text}. ${prize(MISSIONS[k])}</span></p>`); if (news.found.length) a.push(`<p class="news found"><span><b>New in your collection</b>${`${news.found.slice(0, 5).map(bookName).join(', ')}${news.found.length > 5 ? ` and ${news.found.length - 5} more` : ''}`}</span></p>`); news.done.length = news.found.length = 0; return a.join(''); };
function snap() { // the last moment of the run, for the share card
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), k = Math.max(1080 / cv.width, 1350 / cv.height);
  R.render(scene, cam); x.drawImage(cv, (1080 - cv.width * k) / 2, (1350 - cv.height * k) * .6, cv.width * k, cv.height * k); return c;
}
function finish() {
  const { win, L, kills } = run, got = Math.round(run.coins), box = $('resBox'), day = save.day.on, wide = win && L % WORLD === 0, fo = foes(), hp = fo.length ? Math.max(1, Math.ceil(100 * fo.reduce((a, b) => a + b.hp, 0) / fo.reduce((a, b) => a + b.max, 0))) : 0, way = Math.floor(100 * Math.min(1, run.dist / (run.len - SPAWN)));
  const rec = save.rec, lead = save.lead, by = run.by, last = win || window.NOSNAP ? null : snap(); let over = false, bonus = false, best = false, daily = null;
  mode = 'menu'; wipe(); Sound.landed(); save.peak = Math.max(save.peak, run.peak); save.kills += kills; gain('dead', kills); save.day.in = 0; const peak = save.peak, all = save.kills; if (day) save.day.score += dayScore(win, kills);
  if (win) { save.coins += got; reach('rich', save.coins); if (run.road === 'curse') gain('curse'); save.lvl = L + 1; if (!day) { save.best = Math.max(save.best, save.lvl); reach('far', save.best); } save.strikes = Math.min(strikeCap(save.up.strike), save.strikes + 1); if (wide && save.lives < maxLives()) { save.lives++; bonus = true; } planNext(L + 1); }
  else { save.lives--; if (save.lives < 1) { over = true; if (day) { best = endDaily(L); daily = { ...save.day }; } else startRun(); } }
  store(); box.parentNode.dataset.win = win; box.className = 'panel ' + (win ? 'win' : 'lost'); shownAt = performance.now();
  const names = fo.map(b => b.B.name).join(' and '), cause = win ? '' : pick(CAUSES[by] || CAUSES.walker), close = !win && hp && hp <= 15, off = rec - L;
  if (!win) card = { L, peak: over ? peak : run.peak, kills: over ? all : kills, cause, lead, shot: last, daily };
  let head, say, extra = '';
  if (win) { head = `Level ${L} cleared`; const bs = BOSSES[bossOf(L)].name; say = wide ? `${World.name} is behind you. Next stop: ${World.ENV[envOf(L + 1)].name}.` : `${giant(L) ? 'The giant' : run.odd === 'twins' ? 'Both bosses' : bs} ${run.odd === 'twins' ? 'are' : 'is'} down.${giant(L + 1) ? ' A giant boss is waiting on the next level.' : ''}${FRESH[L + 1] ? ' The next level brings a new gun and a new zombie.' : newGun(L + 1) > 0 ? ' The next level brings a new gun.' : ''}`; }
  else {
    head = close ? 'So close!' : day ? 'Daily run over' : over ? 'Run over' : 'Overrun';
    const record = day ? '' : off > 0 ? `${plural(off, 'level')} from your record` : over ? L > rec ? `New record: level ${L}` : 'You matched your record' : 'This is your record level';
    if (by !== 'quit') extra = `<div class="near"><b>${hp ? `${names} had ${hp}% health left` : `You made it ${way}% of the way to ${BOSSES[bossOf(L)].name}`}</b><div class="meter ${hp ? 'hp' : ''}"><i style="width:${hp || way}%"></i></div>${record ? `<b class="rec">${record}</b>` : ''}</div>`;
    say = `${cause}. ${over ? day ? `The next daily run opens tomorrow.` : 'The next run starts fresh, with a new leader.' : save.lives === 1 ? 'This is your last try before the run ends.' : `${save.lives} tries left.${got ? ` The ${fmt(got)} coins from this level are gone.` : ''}`}`;
  }
  const n = SHOP.filter(canBuy).length, st = daily ? `<span class="tot">Score${best ? ' (your best)' : ''}</span><b class="tot">${fmt(daily.score)}</b><span>Streak</span><b>${plural(daily.streak, 'day')}</b><span>Best score</span><b>${fmt(daily.top)}</b>` : '';
  box.innerHTML = `<h2>${head}</h2>${extra}<p class="say">${say}</p>` + (over || day ? '' : `<div class="hearts" role="img" aria-label="${save.lives} tries left">${heartRow(save.lives, maxLives(), !win)}</div>`) + newsLines() +
    `<div class="tally">${st}${over ? `<span>Level reached</span><b>${L}</b>` : ''}<span>Zombies down${over ? ' this run' : ''}</span><b>${fmt(over ? all : kills)}</b><span>Biggest squad</span><b>${fmt(over ? peak : run.peak)}</b>${win ? `<span class="tot">Coins${run.up.x2 || run.m.coins > 1 ? ' (with bonus)' : ''}</span><b class="tot"><i class="coin"></i>+${fmt(got)}</b>` : ''}${day && win ? `<span>Daily score so far</span><b>${fmt(save.day.score)}</b>` : ''}${bonus ? '<span>World bonus</span><b>+1 try</b>' : ''}${over ? '' : `<span>Air strikes ready</span><b>${save.strikes} of ${strikeCap(save.up.strike)}</b>`}</div>` +
    `<div class="acts"><button class="big" id="rGo">${win ? 'Next level' : over ? day ? 'Done' : 'New run' : 'Try again'}</button><div class="two">${over ? '' : `<button class="alt" id="rShop">Upgrades${n ? ` <span class="num">${n}</span>` : ''}</button>`}${win ? '' : '<button class="alt" id="rShare">Share</button>'}</div></div>`;
  $('rGo').onclick = () => { if (!settled()) return; over && day ? show('home') : play(); }; if (!over) $('rShop').onclick = () => { back = 'home'; show('shop'); }; if (!win) $('rShare').onclick = () => share('result');
  box.scrollTop = 0; show('result'); prepare(save.lvl).then(p => { if (mode === 'menu' && !busy) { World.use(envOf(save.lvl), p); reset(save.lvl, true); } }).catch(() => { }); demo = true;
}
addEventListener('keydown', e => { if (mode === 'menu' && !$('result').hidden && (e.key === 'Enter' || e.key === ' ') && !e.repeat && !(e.target.closest && e.target.closest('button')) && $('rGo')) { e.preventDefault(); $('rGo').click(); } });

/* ---------- daily run ---------- */
function dailyPanel() {
  const d = save.day, done = !d.live && d.date === today() && d.was, s = streakNow(), box = $('resBox'); box.parentNode.dataset.win = true; box.className = 'panel win';
  box.innerHTML = `<h2>${done ? 'Done for today' : 'Daily run'}</h2><p class="say">${done ? 'The next one opens tomorrow.' : `Today’s gates, hordes and leaders are the same for everyone. You start at level ${DAILY_FROM} with the same gear, have one life, and get one attempt.`}</p>${done ? '' : '<p class="say">One point for every zombie, 250 for every level. Your normal run waits for you.</p>'}
    <div class="tally">${done ? `<span class="tot">Score</span><b class="tot">${fmt(d.was.score)}</b><span>Level reached</span><b>${d.was.L}</b>` : ''}<span>Streak</span><b>${plural(s, 'day')}</b><span>Best score</span><b>${fmt(d.top)}</b></div><button class="big" id="dGo">${done ? 'Back' : d.live ? 'Keep going' : 'Start'}</button>${done ? '<button class="alt" id="dShare">Share</button>' : '<button class="alt" id="dBack">Not now</button>'}`;
  $('dGo').onclick = () => { if (done) return show('home'); enterDaily(); backdrop(); play(); };
  if (done) $('dShare').onclick = () => { if (!card || !card.daily) card = { L: d.was.L, peak: 0, kills: 0, cause: '', lead: '', shot: null, daily: { ...d, score: d.was.score } }; share('result'); }; else $('dBack').onclick = () => show('home');
  show('result');
}
const backdrop = () => prepare(save.lvl).then(p => { if (mode === 'menu' && !busy) { World.use(envOf(save.lvl), p); reset(save.lvl, true); } }).catch(() => { });
$('bDaily').onclick = () => { if (save.day.on) { swapRun(); backdrop(); show('home'); } else dailyPanel(); };

/* ---------- missions, collection, colours ---------- */
const BTABS = [['goals', 'Missions'], ['zom', 'Zombies'], ['boss', 'Bosses'], ['gun', 'Guns'], ['skin', 'Colours']]; let btab = 'goals';
function book() {
  html($('btabs'), BTABS.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === btab}">${n}</button>`).join('')); const all = BOOK(); let s = '';
  setText($('bookT'), btab === 'goals' ? 'Missions' : btab === 'skin' ? 'Squad colours' : 'Collection'); setText($('bookN'), btab === 'goals' ? `${Object.keys(save.done).length} of ${Object.keys(MISSIONS).length}` : btab === 'skin' ? '' : `${bookCount()} of ${all.length}`);
  if (btab === 'goals') s = Object.keys(MISSIONS).sort((a, b) => !!save.done[a] - !!save.done[b]).map(k => { const q = MISSIONS[k], n = Math.min(q.n, save.prog[k] || 0), d = save.done[k]; return `<div class="goal${d ? ' done' : ''}">${q.lead ? leadIc(q.lead) : q.perk ? perkIc(q.perk) : `<i class="dot" style="--c:${rgb(SKINS[q.skin].t)}"></i>`}<div><h3>${q.text}</h3><p>${prize(q)}</p>${d || q.n < 2 ? '' : `<div class="meter"><i style="width:${100 * n / q.n}%"></i></div>`}</div><b>${d ? 'Done' : q.n > 1 ? `${fmt(n)} / ${fmt(q.n)}` : ''}</b></div>`; }).join('');
  else if (btab === 'skin') s = '<div class="grid">' + Object.keys(SKINS).map(k => { const q = lockOf('skin', k), ok = isOpen('skin', k); return `<button class="cell${save.skin === k ? ' on' : ''}" data-skin="${k}" ${ok ? '' : 'disabled'}><i class="dot" style="--c:${rgb(SKINS[k].t)}"></i><b>${SKINS[k].name}</b><span>${ok ? save.skin === k ? 'Wearing it' : 'Tap to wear' : MISSIONS[q].text}</span></button>`; }).join('') + '</div>';
  else s = `<div class="grid">${all.filter(b => b.kind === btab || btab === 'zom' && b.kind === 'gold').map(b => { const kind = b.kind, n = save.seen[b.id] || 0, i = all.filter(q => q.kind !== 'gold').findIndex(q => q.id === b.id.replace('g-', '')); return `<div class="cell${n ? '' : ' no'}">${bookIc(i, kind)}<b>${n ? b.name : '???'}</b><span>${!n ? kind === 'gold' ? 'Golden, very rare' : 'Not met yet' : kind === 'gun' ? 'Found' : kind === 'boss' ? `Beaten ${n === 1 ? 'once' : fmt(n) + ' times'}` : `${fmt(n)} down`}</span></div>`; }).join('')}</div>`;
  const c = $('bookList'); html(c, s);
}
const rgb = t => `rgb(${t.map(v => Math.round(Math.min(1, v * .42) * 255)).join()})`;
$('btabs').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; btab = b.dataset.t; book(); $('bookList').scrollTop = 0; $('btabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
$('bookList').onclick = e => { const b = e.target.closest('[data-skin]'); if (!b || b.disabled) return; save.skin = b.dataset.skin; store(); Sound.wake(); Sound.play('buy'); book(); };
$('bGoals').onclick = () => { btab = 'goals'; show('book'); }; $('bBook').onclick = () => { btab = 'zom'; show('book'); }; $('bookBack').onclick = $('pickBack').onclick = () => show('home');

/* ---------- share card ---------- */
let shareUrl = '', shareBlob = null, shareFrom = 'result'; const faces = new Image(); faces.src = 'art/leaders.webp';
const shareText = c => `${c.daily ? `Daily run ${c.daily.date}: ${fmt(c.daily.score)} points, level ${c.L}.` : `I got to level ${c.L} with ${plural(c.peak, 'dude')}.`}${c.cause ? ` Cause of death: ${c.cause.toLowerCase()}.` : ''} Beat my run: https://${GAME_URL}/`;
function drawCard(c) {
  const k = document.createElement('canvas'); k.width = 1080; k.height = 1350; const x = k.getContext('2d'), F = (s, f = '"Russo One",Impact,sans-serif') => x.font = `${s}px ${f}`;
  if (c.shot) x.drawImage(c.shot, 0, 0); else { const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#4a1658'); g.addColorStop(1, '#130a2a'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350); }
  let g = x.createLinearGradient(0, 0, 0, 1350); [[0, .92], [.3, .5], [.46, .15], [.58, .55], [.72, .95], [1, 1]].forEach(([o, a]) => g.addColorStop(o, `rgba(19,10,42,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
  const fit = (s, size, w = 960) => { F(size); while (x.measureText(s).width > w && size > 20) F(size -= 2); return size; }, text = (s, y, size, col, w) => { fit(s, size, w); x.fillStyle = col; x.shadowColor = '#130a2a'; x.shadowBlur = 24; x.fillText(s, 540, y); x.shadowBlur = 0; };
  x.textAlign = 'center'; text('NOT ANOTHER FAKE ZOMBIE MOBILE AD GAME', 96, 38, '#2de2e6'); text(c.daily ? `DAILY RUN ${c.daily.date}` : 'I GOT TO', 176, 48, '#f6efff'); text(c.daily ? `${fmt(c.daily.score)} POINTS` : `LEVEL ${c.L}`, 330, 168, '#ffc23d');
  if (c.lead && faces.complete && faces.naturalWidth) { const q = LEADERS[c.lead].i, s = faces.naturalWidth / 5; x.save(); x.beginPath(); x.arc(540, 800, 112, 0, 7); x.fillStyle = '#ff2e88'; x.fill(); x.beginPath(); x.arc(540, 800, 104, 0, 7); x.clip(); x.drawImage(faces, q % 5 * s, (q / 5 | 0) * s, s, s, 436, 696, 208, 208); x.restore(); }
  const st = [[c.daily ? `LEVEL ${c.L}` : '', ''], [fmt(c.peak), 'biggest squad'], [fmt(c.kills), 'zombies down']].filter(q => q[1] && c.peak);
  st.forEach(([a, b], i) => { const X = 540 + (i - (st.length - 1) / 2) * 440; x.fillStyle = '#fff'; F(76); x.fillText(a, X, 990); x.fillStyle = '#bfb0e2'; F(30); x.fillText(b, X, 1034); });
  if (c.cause) { text('CAUSE OF DEATH', 1100, 28, '#ff8a94'); text(c.cause, 1152, 46, '#fff'); }
  x.fillStyle = '#ff2e88'; x.fillRect(0, 1196, 1080, 154); text('BEAT MY RUN', 1268, 68, '#fff'); text(GAME_URL, 1322, 32, '#ffe3ef'); return k;
}
async function share(from) {
  if (!card) return; shareFrom = from; const k = drawCard(card); shareBlob = await new Promise(r => k.toBlob(r, 'image/jpeg', .9)); if (shareUrl) URL.revokeObjectURL(shareUrl); shareUrl = URL.createObjectURL(shareBlob);
  $('cardImg').src = shareUrl; $('cardImg').alt = shareText(card); const f = new File([shareBlob], 'beat-my-run.jpg', { type: 'image/jpeg' }); let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { }
  setText($('sGo'), can ? 'Share' : 'Save picture'); setText($('sCopy'), 'Copy text and link');
  $('sGo').onclick = () => { if (can) navigator.share({ files: [f], text: shareText(card) }).catch(() => { }); else { const a = document.createElement('a'); a.href = shareUrl; a.download = 'beat-my-run.jpg'; document.body.append(a); a.click(); a.remove(); } };
  show('share');
}
$('sCopy').onclick = () => { const no = () => setText($('sCopy'), 'Could not copy'); try { navigator.clipboard.writeText(shareText(card)).then(() => setText($('sCopy'), 'Copied'), no); } catch (e) { no(); } };
$('sBack').onclick = () => show(shareFrom);
