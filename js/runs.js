/* What makes every run different and worth coming back to: squad leaders, perks, roads, surprise levels, the daily run,
   missions and the collection. Lists and bookkeeping live here, the fighting itself is in game.js, the screens in menus.js. */

/* ---------- squad leaders: every run offers three at random ---------- */
/* i: picture in art/leaders.webp, m: what changes (see MODS), plus/minus: the words on the card, tint: colour of the man himself */
const LEADERS = {
  pyro: { i: 0, name: 'Pyro', plus: 'Starts every level with a flamethrower that reaches further', m: { gun: 4, reach: 1.3 }, tint: [2, .8, .4] },
  gambler: { i: 1, name: 'Gambler', plus: 'More “?” gates, and they rarely go wrong', m: { luck: 1 }, tint: [.6, 2, .7] },
  medic: { i: 2, name: 'Medic', plus: 'Zombies and bosses take 25% fewer dudes', m: { bite: .75 }, tint: [2, 2, 2] },
  sergeant: { i: 3, name: 'Drill Sergeant', plus: 'Blue gates and crates bring 30% more dudes', minus: '10% less damage', m: { gates: 1.3, dmg: .9 }, tint: [1.3, 1.1, .6] },
  bomber: { i: 4, name: 'Bomb Nut', plus: 'Throws a grenade every 4 seconds. All blasts are 25% wider', m: { nade: 1.3, boom: 1.25 }, tint: [2, 1.3, .3] },
  pilot: { i: 5, name: 'Pilot', plus: 'Every level starts with 5 seconds in the helicopter', m: { heli: 5 }, tint: [.7, 1.2, 2] },
  gunslinger: { i: 6, name: 'Gunslinger', plus: 'Pistols hit four times as hard and go through zombies', minus: 'Crates only hold better pistols', m: { solo: 1, pierce: 1 }, tint: [1.5, .9, .5] },
  undertaker: { i: 7, name: 'Undertaker', plus: 'Every 25th dead zombie joins your squad', minus: 'Blue gates bring 30% fewer dudes', m: { back: 1.8, gates: .7 }, tint: [.5, .5, .7] },
  tycoon: { i: 8, name: 'Tycoon', plus: '50% more coins', minus: '10% less damage', m: { coins: 1.5, dmg: .9 }, tint: [2.2, 1.6, .5] },
  sniper: { i: 9, name: 'Sniper', plus: 'Shots go through two more zombies and hit 15% harder', minus: '10% slower fire', m: { pierce: 2, dmg: 1.15, rate: .9 }, tint: [.6, 1.1, .4] },
  wolf: { i: 10, name: 'Lone Wolf', plus: 'With 25 dudes or fewer the squad does 80% more damage', m: { lone: .8 }, tint: [.9, .9, 1.1] },
  dj: { i: 11, name: 'DJ', plus: 'Kill streaks speed up your guns, by up to 40%', m: { dj: .4 }, tint: [1.7, .6, 2] },
  engineer: { i: 12, name: 'Engineer', plus: 'Brings a gun drone that gets better every few levels', m: { drone: 1 }, tint: [2, 1.6, .3] },
  locksmith: { i: 13, name: 'Locksmith', plus: 'Crates break in half the time and guns come one mark better', m: { crate: .5, mark: 1 }, tint: [.6, .6, .8] },
  ice: { i: 14, name: 'Ice Queen', plus: 'Zombies near the squad move 35% slower', m: { aura: .35 }, tint: [1, 1.7, 2.3] },
  berserker: { i: 15, name: 'Berserker', plus: 'Each dude you lose adds 1% damage for the level, up to 60%', m: { rageful: .6 }, tint: [2.2, .5, .4] },
  scout: { i: 16, name: 'Scout', plus: 'Finds twice as many power-ups', m: { scout: 1 }, tint: [1.6, .9, .5] },
  chef: { i: 17, name: 'Chef', plus: 'Power-ups last 60% longer', m: { power: 1.6 }, tint: [2, 1.9, 1.7] },
  knight: { i: 18, name: 'Knight', plus: 'Every level starts with a shield', m: { shield: 1.6 }, tint: [1.3, 1.5, 1.8] },
  electrician: { i: 19, name: 'Electrician', plus: 'Lightning strikes the horde every 2 seconds', m: { storm: 1.3 }, tint: [1.2, 1.2, 2.4] },
};

/* ---------- perks: pick one of three after every boss, they stack until the run ends ---------- */
const PERKS = {
  bounce: { i: 0, name: 'Bouncing bullets', text: n => `One hit in ${[0, 4, 3, 2][n]} jumps to another zombie`, max: 3, m: { bounce: 1 } },
  explode: { i: 1, name: 'Dead zombies explode', text: n => `${n * 12}% of dead zombies blow up`, max: 3, m: { explode: 1 } },
  freeze: { i: 2, name: 'Ice rounds', text: n => `Hits slow zombies by ${n * 15}%`, max: 3, m: { freeze: 1 } },
  head: { i: 3, name: 'Headhunter', text: n => `Picks off the biggest zombie every ${(3 / n).toFixed(1)} s`, max: 3, m: { head: 1 } },
  back: { i: 4, name: 'Fresh recruits', text: n => `A dude joins for every ${Math.round(45 / n)} dead zombies`, max: 3, m: { back: 1 } },
  powder: { i: 5, name: 'More gunpowder', text: n => `+${n * 12}% damage`, max: 5, m: { dmgUp: .12 } },
  coffee: { i: 6, name: 'Strong coffee', text: n => `+${n * 10}% fire rate`, max: 5, m: { rateUp: .1 } },
  skin: { i: 7, name: 'Thick skin', text: n => `${n * 8}% fewer dudes lost`, max: 4, m: { skin: .08 } },
  bubble: { i: 8, name: 'Bubble wrap', text: n => `Start each level and boss fight with ${['', 'a small', 'a good', 'a huge'][n]} shield`, max: 3, m: { shield: 1, bubble: 1 } },
  more: { i: 9, name: 'Reinforcements', text: n => `+${n * 5} dudes at the start of every level`, max: 5, m: { men: 5 } },
  nade: { i: 10, name: 'Pocket grenades', text: n => `A free grenade every ${(5 / n).toFixed(1)} s`, max: 3, m: { nade: 1 } },
  storm: { i: 11, name: 'Storm cloud', text: n => `Lightning every ${(2.6 / n).toFixed(1)} s`, max: 3, m: { storm: 1 } },
  blades: { i: 12, name: 'Ring of blades', text: n => `${n + 1} sawblades circle the squad`, max: 3, m: { blades: 1 } },
  burn: { i: 13, name: 'Hot lead', text: n => `Hits burn zombies for ${n * 10}% of their health a second`, max: 3, m: { burn: 1 } },
  greedy: { i: 14, name: 'Piggy bank', text: n => `+${n * 20}% coins`, max: 3, m: { coinsUp: .2 } },
  angel: { i: 15, name: 'Not today', text: () => 'Once per level, 10 dudes come back when everyone is gone', max: 1, m: { angel: 1 } },
};
/* owning both perks of a pair switches on something extra */
const COMBOS = {
  chain: { a: 'burn', b: 'explode', name: 'Chain reaction', text: 'Half of all burning zombies explode' },
  shatter: { a: 'freeze', b: 'bounce', name: 'Shatter', text: 'Slowed zombies burst into ice shards' },
  super: { a: 'storm', b: 'freeze', name: 'Superconductor', text: 'Lightning hits four zombies and slows them' },
  wheel: { a: 'blades', b: 'burn', name: 'Wheel of fire', text: 'Bigger blades that set zombies on fire' },
  bouncy: { a: 'nade', b: 'bounce', name: 'Bouncy castle', text: 'Free grenades bounce on and blow up twice more' },
  bounty: { a: 'head', b: 'greedy', name: 'Bounty hunter', text: 'Headhunter kills drop a pile of coins' },
};
const comboOf = (p, own) => Object.keys(COMBOS).filter(k => { const c = COMBOS[k]; return c.a === p && own[c.b] || c.b === p && own[c.a]; });
const combosOn = own => Object.keys(COMBOS).filter(k => own[COMBOS[k].a] && own[COMBOS[k].b]);

/* every number a leader, perk, road or surprise can change. game.js reads them from run.m */
function modsFor(lead, perks, road, odd) {
  const m = { gun: 0, reach: 1, luck: 0, bite: 1, gates: 1, dmg: 1, rate: 1, nade: 0, boom: 1, heli: 0, solo: 0, pace: 1, pierce: 0, back: 0, coins: 1, lone: 0, dj: 0, drone: 0, crate: 1, mark: 0, aura: 0, rageful: 0, scout: 0, power: 1, shield: 0, storm: 0, bubble: 0, men: 0, bounce: 0, explode: 0, freeze: 0, head: 0, blades: 0, burn: 0, angel: 0, hp: 1, horde: 1, hit: 0 };
  if (LEADERS[lead]) for (const [k, v] of Object.entries(LEADERS[lead].m)) m[k] = v;
  let n = 0; const s = { dmgUp: 0, rateUp: 0, skin: 0, coinsUp: 0 };
  for (const p in perks) { const c = perks[p]; if (!PERKS[p] || !c) continue; n += c; for (const [k, v] of Object.entries(PERKS[p].m)) k in s ? s[k] += v * c : m[k] += v * c; }
  m.dmg *= 1 + s.dmgUp; m.rate *= 1 + s.rateUp; m.bite *= 1 - s.skin; m.coins *= 1 + s.coinsUp;
  m.hp *= Math.pow(TOUGH.perk, Math.min(n, 10)) * Math.pow(TOUGH.late, Math.max(0, n - 10)); m.pace = 1 + Math.min(TOUGH.fast, n * TOUGH.speed); // zombies get tougher and faster with every perk, or a long run could never end
  for (const c of combosOn(perks || {})) m[c] = 1;
  if (road === 'curse') { m.hp *= 1.2; m.horde *= 1.25; m.coins *= 2; }
  if (odd === 'fog') m.coins *= 1.5;
  if (odd === 'tiny') m.horde *= 1.25;
  if (odd === 'rush') m.horde *= .45;
  m.hit = m.bounce || m.freeze || m.burn ? 1 : 0;
  return m;
}

/* ---------- surprise levels ---------- */
const ODD = {
  fog: { name: 'Thick fog', text: 'They come out of nowhere. 50% more coins' },
  tiny: { name: 'Small and angry', text: 'Tiny zombies, twice the speed' },
  rush: { name: 'Coin rush', text: 'Few zombies, coins everywhere' },
  twins: { name: 'Double trouble', text: 'Two bosses wait at the end' },
};
const ODD_FROM = 4, ODD_CHANCE = .28;
function rollOdd(L, last) { // never twice in a row, never on a giant level or one that introduces a zombie
  if (L < ODD_FROM || giant(L) || FRESH[L] || last) return ''; if (rnd() > ODD_CHANCE) return '';
  return pick(Object.keys(ODD));
}

/* ---------- missions: unlock variety, never power that lasts ---------- */
const MISSIONS = {
  pistol: { text: 'Beat Goliath with only a pistol', n: 1, lead: 'gunslinger' },
  dead: { text: 'Take down 5,000 zombies', n: 5000, lead: 'undertaker' },
  rich: { text: 'Hold 2,500 coins at once', n: 2500, lead: 'tycoon' },
  giant: { text: 'Beat a giant boss without calling an air strike', n: 1, lead: 'electrician' },
  combo: { text: 'Own two perks that combine', n: 1, perk: 'storm' },
  clean: { text: 'Beat a boss without losing a dude in the fight', n: 1, perk: 'blades' },
  curse: { text: 'Clear 3 levels on cursed roads', n: 3, perk: 'angel' },
  twins: { text: 'Beat two bosses in one level', n: 1, perk: 'head' },
  gold: { text: 'Take down 3 golden zombies', n: 3, skin: 'gold' },
  daily: { text: 'Finish 3 daily runs', n: 3, skin: 'neon' },
  luck: { text: 'Walk through 15 “?” gates', n: 15, skin: 'lucky' },
  crowd: { text: 'Lead 200 dudes at once', n: 200, skin: 'night' },
  far: { text: 'Reach level 20', n: 20, skin: 'frost' },
  book: { text: 'Fill half of the collection', n: 23, skin: 'toxic' },
};
const SKINS = { plain: { name: 'Army', t: [1, 1, 1] }, gold: { name: 'Solid gold', t: [2.3, 1.6, .45] }, neon: { name: 'Neon', t: [2.1, .6, 1.9] }, lucky: { name: 'Lucky red', t: [2.3, .6, .5] }, night: { name: 'Night shift', t: [.42, .46, .7] }, frost: { name: 'Frost', t: [1, 1.6, 2.4] }, toxic: { name: 'Toxic', t: [.9, 2.1, .5] } };
const lockOf = (kind, k) => Object.keys(MISSIONS).find(q => MISSIONS[q][kind] === k), isOpen = (kind, k) => { const q = lockOf(kind, k); return !q || !!save.done[q]; };
const prize = q => q.lead ? 'New leader: ' + LEADERS[q.lead].name : q.perk ? 'New perk: ' + PERKS[q.perk].name : 'New squad colour: ' + SKINS[q.skin].name;
/* news: what the result screen still has to tell */
const news = { done: [], found: [] };
function reach(k, v) { const q = MISSIONS[k]; if (save.done[k]) return; save.prog[k] = Math.max(save.prog[k] || 0, Math.min(v, q.n)); if (v >= q.n) { save.done[k] = 1; news.done.push(k); if (mode === 'play') { pop('Mission done', run.x, 3.4, 0, 'gold'); Sound.play('win'); } } }
const gain = (k, v = 1) => reach(k, (save.prog[k] || 0) + v);

/* ---------- collection ---------- */
const KINDS = { walker: 'Walker', runner: 'Runner', riot: 'Riot Cop', brute: 'Brute', bloater: 'Bloater', spitter: 'Spitter', screamer: 'Screamer' };
const BOOK = () => [...Object.keys(KINDS).map(k => ({ id: k, kind: 'zom', name: KINDS[k] })), ...Object.keys(KINDS).map(k => ({ id: 'g-' + k, kind: 'gold', name: 'Golden ' + KINDS[k] })), ...BOSSES.map(b => ({ id: 'b-' + b.id, kind: 'boss', name: b.name })), ...GUNS.map((g, i) => ({ id: 'w-' + i, kind: 'gun', name: g.name }))];
const bookName = id => BOOK().find(b => b.id === id).name, bookCount = () => BOOK().filter(b => save.seen[b.id]).length;
function see(id, n = 1) { if (demo) return; if (!save.seen[id]) { news.found.push(id); save.seen[id] = 0; reach('book', bookCount() + 1); } save.seen[id] += n; }

/* ---------- runs: what belongs to one run, so that the daily run can sit next to the normal one ---------- */
const RUN_KEYS = ['lvl', 'lives', 'strikes', 'coins', 'up', 'lead', 'perks', 'road', 'odd', 'todo', 'from', 'rec', 'peak', 'kills'];
const FAST = 10, DAILY_FROM = 6;
/* upgrades a typical squad owns by then, measured with the test bot */
const KIT = { 6: { men: 6, dmg: 5, rate: 4, crit: 2, armor: 2, magnet: 3, gate: 2, luck: 2, nade: 1, medic: 1 }, 10: { men: 9, dmg: 7, rate: 6, crit: 4, armor: 4, gun: 1, magnet: 4, gate: 3, luck: 4, nade: 2, drone: 2, medic: 3 } };
const freshRun = () => ({ lvl: 1, lives: LIVES, strikes: 1, coins: 0, up: Object.fromEntries(SHOP.map(s => [s.k, 0])), lead: '', perks: {}, road: '', odd: '', todo: [], from: 1, rec: 1, peak: 0, kills: 0 });
const freshMeta = () => ({ done: {}, prog: {}, seen: {}, skin: 'plain', day: { on: false, in: 0, drops: 0, date: '', score: 0, last: '', streak: 0, top: 0, was: null }, park: null });
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayBefore = s => { const [y, m, d] = s.split('-').map(Number); return today(new Date(y, m - 1, d - 1, 12)); };
const daySeed = (...a) => save.day.on ? [save.day.date, ...a].join('/') : null;
const roll = (seed, f) => seed ? withDice(seed, f) : f(); // the daily run rolls the same dice for everyone
const offerLead = () => ({ k: 'lead', o: roll(daySeed('lead'), () => shuffle(Object.keys(LEADERS).filter(k => save.day.on || isOpen('lead', k))).slice(0, 3)) });
function offerPerk(i) {
  return roll(daySeed('perk', save.lvl, i), () => {
    const all = shuffle(Object.keys(PERKS).filter(k => (save.day.on || isOpen('perk', k)) && (save.perks[k] || 0) < PERKS[k].max)), o = all.slice(0, 3);
    if (rnd() < .4) { const c = all.slice(3).find(k => !save.perks[k] && comboOf(k, save.perks).length); if (c) o[2] = c; } // now and then the missing half of a pair
    return { k: 'perk', o: shuffle(o) };
  });
}
/* a new normal run. from: 1, or FAST once level 10 has been reached */
function startRun(from = 1) {
  Object.assign(save, freshRun()); save.rec = save.best; save.todo = [offerLead()]; setStart(from); store();
}
function setStart(from) { // can still be changed while the leader is being picked
  const quick = from > 1; save.from = save.lvl = from; for (const k in save.up) save.up[k] = quick && KIT[from][k] || 0; save.strikes = quick ? 3 : 1; save.perks = {}; save.todo = save.todo.filter(t => t.k === 'lead'); if (quick) { for (let i = 0; i < 3; i++) save.todo.push({ k: 'perk', o: null }); save.todo.push({ k: 'road' }); }
}
const canFast = () => save.best >= FAST && !save.day.on;
/* the thing to decide before the next level can start */
function nextTodo() { while (save.todo.length) { const t = save.todo[0]; if (t.k === 'perk' && !t.o) { t.o = offerPerk(save.todo.length).o; store(); } if (t.k === 'perk' && !t.o.length) { save.todo.shift(); continue; } return t; } return null; }
function choose(v) {
  const t = save.todo.shift(); if (t.k === 'lead') save.lead = v; if (t.k === 'road') save.road = v;
  if (t.k === 'perk') { const n = combosOn(save.perks).length; save.perks[v] = (save.perks[v] || 0) + 1; if (combosOn(save.perks).length > n) gain('combo'); }
  store();
}
/* after a won level: what comes next */
function planNext(L) { save.todo = save.todo.filter(t => t.k === 'lead'); save.todo.push({ k: 'perk', o: null }); if ((L - 1) % WORLD === 0) { save.road = ''; save.todo.push({ k: 'road' }); } save.odd = roll(daySeed('odd', L), () => rollOdd(L, save.odd)); }

/* ---------- daily run ---------- */
const dailyOpen = () => !!save.day.live || save.day.date !== today(), streakNow = () => [today(), dayBefore(today())].includes(save.day.last) ? save.day.streak : 0;
function swapRun() { const mine = {}; for (const k of RUN_KEYS) mine[k] = save[k]; Object.assign(save, save.park); save.park = mine; save.day.on = !save.day.on; store(); }
function enterDaily() {
  if (save.day.on) return; if (save.day.live) return swapRun(); // one is under way
  const mine = {}; for (const k of RUN_KEYS) mine[k] = save[k]; save.park = mine; Object.assign(save.day, { on: true, live: true, date: today(), score: 0, in: 0, drops: 0 });
  Object.assign(save, freshRun()); save.lives = 1; save.rec = save.best; for (const k in KIT[DAILY_FROM]) save.up[k] = KIT[DAILY_FROM][k]; save.from = save.lvl = DAILY_FROM; save.strikes = 2;
  save.todo = [offerLead(), { k: 'perk', o: null }, { k: 'perk', o: null }]; store();
}
const dayScore = (won, kills) => kills + (won ? 250 : 0);
/* the page went away in the middle of a daily level. Phones drop background tabs, so the first time is forgiven; the second time ends the run,
   or reloading would be a free retry */
function dropped() {
  const d = save.day; if (!d.on || !d.in) return; const L = d.in; d.in = 0; if (d.drops++) endDaily(L); store();
}
/* the one attempt is over: score it and go back to the normal run */
function endDaily(L) {
  const d = save.day; d.streak = d.last === dayBefore(d.date) ? d.streak + 1 : d.last === d.date ? d.streak : 1; d.last = d.date; const best = d.score > d.top; d.top = Math.max(d.top, d.score); d.live = false; d.was = { date: d.date, score: d.score, L };
  Object.assign(save, save.park); save.park = null; d.on = false; gain('daily'); return best;
}

/* ---------- what got you ---------- */
const CAUSES = {
  walker: ['Hugged to death by walkers', 'Outwalked by a walker', 'Bitten while reloading'], runner: ['Lost a footrace to a runner', 'Forgot that zombies can run'], riot: ['Arrested by a dead cop', 'Flattened by a riot shield'], brute: ['Sat on by a brute', 'Told a brute to calm down'],
  bloater: ['Stood next to a bloater', 'Popped the wrong balloon'], spitter: ['Took an acid shower', 'Spat on, fatally'], screamer: ['Screamed at until it was over'],
  crate: ['Walked face first into a crate', 'Lost a fight with a box'], barrel: ['Kicked a barrel marked “do not kick”'], maths: ['Picked the red gate', 'Failed basic maths'], quit: ['Gave up and went home'],
  goliath: ['Caught a boulder with the face'], surgeon: ['Did not survive Dr. Rot’s check-up'], warden: ['Sentenced by The Warden'], inferno: ['Served well done by Inferno'], wrecker: ['Parked in front of The Wrecker'], banshee: ['Front row at The Banshee’s concert'], timber: ['Forgot that axes come back'], general: ['Outranked by General Decay'], leaper: ['Used as a landing pad by The Leaper'], payday: ['Blown up by Mr. Payday’s bonus'],
};
