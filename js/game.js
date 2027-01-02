/* The simulation: tuning, saved progress, levels, zombies, bosses and everything that shoots. No drawing in here. */

/* ---------- tuning: everything you'd want to tweak lives here ---------- */
/* seconds a level lasts, boss included: 35, then 2 more each level up to 55, 1 more up to 70, half a second more up to 80 */
const levelSec = L => L <= 11 ? 35 + 2 * (L - 1) : L <= 26 ? 55 + (L - 11) : Math.min(80, 70 + (L - 26) * .5);
const giant = L => L % 10 === 0, bossSec = L => (7.5 + Math.min(4, L * .14)) * (giant(L) ? 2.4 : 1), ARRIVE = 2.4;
const SPAWN = 78, SPEED = 7, RANGE = 42, MAXMEN = 80, SHOOTERS = 24, START_MEN = 5, LIVES = 3, WORLD = 3; // WORLD: levels per scenery
const GUNS = [ // sh: how many barrels actually fire (damage is shared out), mz: muzzle distance
  { name: 'Pistol', kind: 'bullet', dmg: 1, rate: 2.4, col: '#ffd98a', w: .16, len: 1.1, mz: .62, fl: .5 },
  { name: 'SMG', kind: 'bullet', dmg: .85, rate: 6, spread: .035, col: '#ffd070', w: .15, len: 1.2, mz: .85, fl: .55 },
  { name: 'Shotgun', kind: 'bullet', dmg: 1.05, rate: 1.9, n: 5, spread: .10, col: '#ffb060', w: .14, len: .8, mz: 1.2, fl: 1.05, sh: 20 },
  { name: 'Rifle', kind: 'bullet', dmg: 3.1, rate: 4, spread: .012, pierce: 1, col: '#ffe6a8', w: .19, len: 1.9, mz: 1.25, fl: .75 },
  { name: 'Flamethrower', kind: 'flame', dmg: 1.4, rate: 10, range: 19, col: '#ff8a2a', mz: 1.3, fl: 0 },
  { name: 'Minigun', kind: 'bullet', dmg: 1.7, rate: 11, spread: .04, col: '#ffb040', w: .17, len: 1.6, mz: 1.25, fl: .85 },
  { name: 'Rockets', kind: 'rocket', dmg: 11, rate: 1.6, splash: 2.5, col: '#ff7a30', mz: 1.3, fl: 1.1, sh: 9, sp: 30 },
  { name: 'Tesla', kind: 'chain', dmg: 7, rate: 2.7, chain: 5, col: '#a68bff', mz: 1.2, fl: .7, sh: 6 },
  { name: 'Plasma', kind: 'plasma', dmg: 5.6, rate: 5.5, spread: .015, pierce: 3, col: '#3dfff0', w: .42, len: 1.0, mz: 1.15, fl: .8 },
  { name: 'Railgun', kind: 'beam', dmg: 34, rate: 1.05, pierce: 99, col: '#ff5ab0', mz: 1.45, fl: 1.2, sh: 7 },
  // special guns: locked until level `from`. t is how strong a gun counts, for the ten above that is their place in this list
  { name: 'Sawblades', kind: 'saw', dmg: 17, rate: 2.35, pierce: 6, col: '#ffd76a', mz: 1.2, fl: .4, sh: 8, sp: 30, from: 15, t: 10 },
  { name: 'Gravity gun', kind: 'void', dmg: 72, rate: .8, col: '#b06bff', mz: 1.3, fl: 1, sh: 4, sp: 34, from: 25, t: 11 },
  { name: 'Sky laser', kind: 'sky', dmg: 40, rate: 1.8, splash: 1.8, col: '#ff6a4a', mz: 1.1, fl: .4, sh: 5, from: 35, t: 12 },
  { name: 'Frost cannon', kind: 'flame', ice: 1, dmg: 5.2, rate: 10, range: 23, col: '#8fe8ff', mz: 1.3, fl: 0, from: 16, t: 10.2 },
  { name: 'Boomerangs', kind: 'rang', dmg: 14, rate: 1.9, pierce: 99, col: '#ffb13d', mz: 1.1, fl: .3, sh: 8, sp: 37, from: 17, t: 10.4 },
  { name: 'Fireworks', kind: 'party', dmg: 17, rate: 1.7, splash: 2, col: '#ff6ad5', mz: 1.3, fl: 1, sh: 5, sp: 30, from: 18, t: 10.6 },
  { name: 'Bass cannon', kind: 'bass', dmg: 34, rate: 1.1, pierce: 99, col: '#ff3fd0', mz: 1.3, fl: .8, sh: 2, sp: 27, from: 19, t: 10.8 },
  { name: 'Bee gun', kind: 'bee', dmg: 14, rate: 3, pierce: 4, col: '#ffd21f', mz: 1.1, fl: .2, sh: 10, sp: 23, from: 21, t: 11 },
  { name: 'Disco laser', kind: 'disco', dmg: 13, rate: 3.4, pierce: 99, col: '#ffffff', mz: 1.2, fl: .5, sh: 6, from: 22, t: 11.3 },
  { name: 'Tornado gun', kind: 'twist', dmg: 64, rate: .8, col: '#bfe6ff', mz: 1.2, fl: .4, sh: 2, sp: 11, from: 23, t: 11.5 },
  { name: 'Mini nuke', kind: 'nuke', dmg: 130, rate: .5, splash: 4.6, col: '#ffe08a', mz: 1.3, fl: 1.4, sh: 1, sp: 26, from: 24, t: 11.7 },
  { name: 'Cure gun', kind: 'cure', dmg: 12, rate: 5.2, spread: .02, pierce: 3, col: '#5dff9a', w: .34, len: 1.1, mz: 1.15, fl: .7, from: 26, t: 12.2 }];
const SPECIAL = 10, tier = g => GUNS[g].t || g, unlocked = (g, L) => g < SPECIAL ? g <= 3 + L : GUNS[g].from <= L, newGun = L => GUNS.findIndex(g => g.from === L); // newGun: -1 if the level has none
const lateGuns = L => GUNS.map((_, i) => i).filter(i => i >= SPECIAL && unlocked(i, L));
// Levels that bring in a new kind of zombie next to a new gun. Both stay for the rest of the run.
const FRESH = {
  15: { gun: 10, zom: 'bloater', name: 'Bloater', tip: 'Pop him far away' },
  25: { gun: 11, zom: 'spitter', name: 'Spitter', tip: 'Dodge the acid' },
  35: { gun: 12, zom: 'screamer', name: 'Screamer', tip: 'She speeds up the horde' } };
const freshBy = L => Object.keys(FRESH).filter(k => k <= L).map(k => FRESH[k]);
const TYPES = { // hp multiplier, speed, size, dudes it costs you, coin drops
  walker: { hp: 1, sp: 1.8, s: 1, bite: 1, drop: .34 }, runner: { hp: .65, sp: 5, s: .98, bite: 1, drop: .45 },
  riot: { hp: 5, sp: 1.5, s: 1.08, bite: 2, drop: 2 }, brute: { hp: 13, sp: 1.25, s: 1.5, bite: 4, drop: 5 },
  bloater: { hp: 8, sp: 1.6, s: 1.14, bite: 4, drop: 4 }, spitter: { hp: 4, sp: 1.8, s: 1.08, bite: 2, drop: 3 }, screamer: { hp: 5, sp: 1.2, s: 1.12, bite: 2, drop: 4 } };
const hardness = L => 1.5 * Math.pow(1.36, Math.min(L, 10) - 1) * Math.pow(1.76, clamp(L - 10, 0, 10)) * Math.pow(1.17, Math.max(0, L - 20));
// Levels 11 to 20: zombies and bosses have 12% less health and the squad loses 12% fewer dudes to them.
const ease = L => L > 10 && L <= 20 ? .88 : 1;
// From level 28 zombies also outgrow the robot, drones and grenades (those follow hardness). From level 11 to 25 a bite starts to cost a big squad more dudes.
const late = L => Math.pow(1.08, Math.max(0, L - 27)), crowd = L => run.n * TOUGH.crowd * clamp((L - 10) / 15, 0, 1);
const zombieHp = (L, p) => { const q = p * Math.min(1, levelSec(L) / 75); return hardness(L) * ease(L) * late(L) * (1 + 3 * q + 9 * q * q); };
// What zombies get back for your perks, and for a squad that is far stronger than the level needs.
// perk, late: health per perk for the first ten and for each one after. speed: faster per perk, up to fast.
// need: firepower a squad should have, in end-of-level zombies a second. What it has on top of that, zombies answer with health, to the power `chase` (comes in from level 9 to 14).
// crowd: extra dudes a bite costs for every dude in the squad.
const TOUGH = { perk: 1.12, late: 1.24, speed: .014, fast: .6, chase: .64, need: 1.5, crowd: .009 };
const chase = L => Math.pow(Math.max(1, dps() / (zombieHp(L, 1) * run.m.hp * TOUGH.need)), TOUGH.chase * clamp((L - 8) / 6, 0, 1)), toughHp = (L, p) => zombieHp(L, p) * run.m.hp * chase(L);
const swarmSize = (L, p) => Math.round(Math.min(240, 84 + L * 6 + p * (26 + L * 2)));
const hordeSize = (L, p) => Math.min(66, Math.round(7 + L * 1.4 + p * (13 + L * 1.7)));
const BOSSES = [
  { id: 'goliath', name: 'Goliath', tip: 'Dodge the boulders', s: 2.35, col: '#9cff6a' },
  { id: 'surgeon', name: 'Dr. Rot', tip: 'Stay out of the acid', s: 2.7, col: '#a6ff2e' },
  { id: 'warden', name: 'The Warden', tip: 'Shoot when his shield is down', s: 2.55, col: '#6fc8ff' },
  { id: 'inferno', name: 'Inferno', tip: 'Run to a lane that is not marked', s: 2.55, col: '#ff8a2a' },
  { id: 'wrecker', name: 'The Wrecker', tip: 'Sidestep the charge, then hit him', s: 2.45, col: '#ffd23f' },
  { id: 'banshee', name: 'The Banshee', tip: 'Stand in the gap when she screams', s: 2.75, col: '#a8f0ff' },
  { id: 'timber', name: 'Timber', tip: 'The axes come back', s: 2.5, col: '#ffb070' },
  { id: 'general', name: 'General Decay', tip: 'Slip behind the shelling', s: 2.5, col: '#d8e07a' },
  { id: 'leaper', name: 'The Leaper', tip: 'Move when he jumps, shoot when he lands', s: 2.6, col: '#ff6a5a' },
  { id: 'payday', name: 'Mr. Payday', tip: 'His bombs leave coins behind', s: 2.45, col: '#ffd24a' }];
const ORDER = [0, 5, 2, 6, 4, 1, 7, 8, 3, 9], bossOf = L => ORDER[(L - 1 + Math.floor((L - 1) / 10)) % 10]; // shifts by one every ten levels, so each giant is someone new
const twinOf = L => ORDER[(ORDER.indexOf(bossOf(L)) + 3) % 10]; // the second boss on a double trouble level

const pct = (n, k) => `+${Math.round(n * k)}%`;
const SHOP = [
  { k: 'men', cat: 'squad', icon: 0, name: 'Recruits', text: n => `Start with ${START_MEN + n * 2} dudes`, cost: n => 30 * 1.26 ** n, max: 40 },
  { k: 'dmg', cat: 'squad', icon: 1, name: 'Firepower', text: n => `${pct(n, 15)} damage`, cost: n => 35 * 1.27 ** n, max: 50 },
  { k: 'rate', cat: 'squad', icon: 2, name: 'Trigger finger', text: n => `${pct(n, 8)} fire rate`, cost: n => 45 * 1.32 ** n, max: 25 },
  { k: 'crit', cat: 'squad', icon: 3, name: 'Headshots', text: n => `${n * 4}% chance of triple damage`, cost: n => 60 * 1.38 ** n, max: 12 },
  { k: 'armor', cat: 'squad', icon: 4, name: 'Body armour', text: n => `${n * 6}% of bites blocked`, cost: n => 55 * 1.4 ** n, max: 10 },
  { k: 'gun', cat: 'squad', icon: 5, name: 'Starting gun', text: n => GUNS[n].name, cost: n => 160 * 1.95 ** n, max: 8 },
  { k: 'x2', cat: 'loot', icon: 9, name: 'Double loot', text: n => n ? 'Every coin counts twice' : 'Every coin counts twice, forever', cost: () => 2500, max: 1, big: 1 },
  { k: 'magnet', cat: 'loot', icon: 6, name: 'Coin magnet', text: n => n ? `Pulls coins from ${(1.2 + n * .7).toFixed(1)} m` : 'Pulls coins to you', cost: n => 40 * 1.5 ** n, max: 8 },
  { k: 'gate', cat: 'loot', icon: 7, name: 'Gate bonus', text: n => `${pct(n, 10)} dudes from blue gates`, cost: n => 70 * 1.45 ** n, max: 10 },
  { k: 'luck', cat: 'loot', icon: 8, name: 'Weak crates', text: n => `Crates have ${n * 8}% less health`, cost: n => 50 * 1.45 ** n, max: 8 },
  { k: 'nade', cat: 'gear', icon: 10, name: 'Grenadier', text: n => n ? `A grenade every ${nadeEvery(n).toFixed(1)} s` : 'Lobs grenades at crowds', cost: n => 90 * 1.45 ** n, max: 10 },
  { k: 'drone', cat: 'gear', icon: 11, name: 'Gun drones', text: n => n ? `${Math.ceil(n / 3)} flying, level ${n}` : 'Flies along and shoots', cost: n => 130 * 1.42 ** n, max: 12 },
  { k: 'medic', cat: 'gear', icon: 12, name: 'Field medic', text: n => n ? `Revives a dude every ${medicEvery(n).toFixed(1)} s` : 'Brings dudes back', cost: n => 80 * 1.5 ** n, max: 8 },
  { k: 'strike', cat: 'gear', icon: 14, name: 'Air strike', text: n => `Hold up to ${strikeCap(n)}. You get one per level and keep what you save`, cost: n => 220 * 2.4 ** n, max: 3 },
  { k: 'life', cat: 'gear', icon: 13, name: 'Extra life', text: n => `${LIVES + n} tries per run`, cost: n => 600 * 3 ** n, max: 2 },
  { k: 'tank', cat: 'heavy', icon: 16, name: 'Battle Tank', text: n => n ? 'Rolls beside you on every level' : 'One shell, no more zombies. Kills anything it hits except bosses. Yours forever.', cost: () => 10000, max: 1, big: 1 },
  { k: 'robot', cat: 'heavy', icon: 15, name: 'Mega Death Robot', text: n => n ? 'Fights beside you on every level' : 'Five metres of twin miniguns, missiles and bad intentions. Yours forever.', cost: () => 20000, max: 1, big: 1 }];
const strikeCap = n => 3 + 2 * n;
const nadeEvery = n => Math.max(2.4, 8.5 - n * .6), medicEvery = n => Math.max(2.5, 11 - n * 1.05);
const cost = (s, n) => { const c = s.cost(n); return c < 100 ? Math.round(c / 5) * 5 : c < 1000 ? Math.round(c / 10) * 10 : Math.round(c / 50) * 50; };

/* ---------- save ---------- */
const KEY = 'ad-game-1'; // same key as version 1, so old progress carries over
const save = { v: 2, best: 1, ...freshRun(), ...freshMeta(), music: .7, sfx: .8 };
function load(d) {
  if (!d || !d.up) { save.todo = [offerLead()]; return; } const old = d.v !== 2, up = { ...save.up };
  for (const s of SHOP) if (Number.isFinite(d.up[s.k])) up[s.k] = clamp(Math.floor(d.up[s.k]), 0, s.max);
  if (old) { up.gun = [0, 1, 2, 3, 5, 6, 8][d.up.gun | 0] || 0; if (d.mute) save.music = save.sfx = 0; }
  const num = (v, a, b, f) => Number.isFinite(v) ? clamp(v, a, b) : f;
  save.up = up; save.lvl = Math.floor(num(d.lvl, 1, 9999, 1)); save.best = Math.max(Math.floor(num(d.day && d.day.on && d.park ? d.park.lvl : d.lvl, 1, 9999, 1)), Math.floor(num(d.best, 1, 9999, 1))); /* levels of a daily run are no record */ save.coins = Math.floor(num(d.coins, 0, 1e12, 0));
  save.strikes = Math.floor(num(d.strikes, 0, strikeCap(up.strike), 1 + up.strike));
  loadRuns(d, num); save.lives = old ? maxLives() : Math.floor(num(d.lives, 1, maxLives(), LIVES)); if (!old) { save.music = num(d.music, 0, 1, .7); save.sfx = num(d.sfx, 0, 1, .8); }
  dropped();
}
/* leaders, perks, the daily run and everything collected. Saves from before these existed get a leader pick on their next level */
function loadRuns(d, num) {
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, count = (v, ok, max = 1e9) => Object.fromEntries(Object.entries(obj(v)).filter(([k, n]) => ok(k) && Number.isFinite(n) && n > 0).map(([k, n]) => [k, Math.min(max, n)]));
  const runOf = (o, r) => { r.lead = LEADERS[o.lead] ? o.lead : ''; r.perks = count(o.perks, k => PERKS[k]); for (const k in r.perks) r.perks[k] = Math.min(PERKS[k].max, Math.floor(r.perks[k])); r.road = o.road === 'curse' || o.road === 'safe' ? o.road : ''; r.odd = ODD[o.odd] ? o.odd : ''; r.from = num(o.from, 1, 99, 1); r.rec = num(o.rec, 1, 9999, save.best); r.peak = num(o.peak, 0, 1e9, 0); r.kills = num(o.kills, 0, 1e9, 0);
    r.todo = Array.isArray(o.todo) ? o.todo.filter(t => t && (t.k === 'road' || t.k === 'perk' && (t.o === null || Array.isArray(t.o) && t.o.every(p => PERKS[p])) || t.k === 'lead' && Array.isArray(t.o) && t.o.length && t.o.every(p => LEADERS[p]))) : []; };
  save.done = count(d.done, k => MISSIONS[k]); save.prog = count(d.prog, k => MISSIONS[k]); save.seen = count(d.seen, () => true); save.skin = SKINS[d.skin] && isOpen('skin', d.skin) ? d.skin : 'plain';
  const y = obj(d.day); save.day = { on: !!y.on, live: !!y.live, in: num(y.in, 0, 9999, 0), drops: num(y.drops, 0, 9, 0), date: String(y.date || ''), score: num(y.score, 0, 1e9, 0), last: String(y.last || ''), streak: num(y.streak, 0, 1e5, 0), top: num(y.top, 0, 1e9, 0), was: y.was && Number.isFinite(y.was.score) ? y.was : null };
  if (d.park && d.park.up) { const p = { ...freshRun() }; for (const s of SHOP) p.up[s.k] = clamp(Math.floor(num(d.park.up[s.k], 0, s.max, 0)), 0, s.max); p.lvl = Math.floor(num(d.park.lvl, 1, 9999, 1)); p.lives = Math.floor(num(d.park.lives, 1, 9, 1)); p.coins = Math.floor(num(d.park.coins, 0, 1e12, 0)); p.strikes = Math.floor(num(d.park.strikes, 0, 9, 1)); runOf(d.park, p); save.park = p; } else save.park = null;
  if (!save.park) save.day.on = save.day.live = false;
  runOf(d, save); if (!save.lead && !save.todo.some(t => t.k === 'lead')) save.todo.unshift(offerLead());
  reach('far', save.best);
}
const maxLives = () => save.day.on ? 1 : LIVES + save.up.life;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };

/* ---------- run state ---------- */
let run, men = [], zs = [], bul = [], things = [], coins = [], haz = [], thrown = [], dead = [], beams = [], wells = [], twists = [], boss = null, boss2 = null; // boss2: only on levels with two bosses
const foes = () => boss2 ? [boss, boss2] : boss ? [boss] : [], bossAt = x => boss2 && Math.abs(boss2.x - x) < Math.abs(boss.x - x) ? boss2 : boss;
let mode = 'load', demo = true, paused = false, shake = 0, hurt = 0, time = 0, aim = 0, slow = 0;
const keys = { l: 0, r: 0 }, buckets = [...Array(92)].map(() => []);
const G0 = () => GUNS[run.gun], snd = (k, x) => { if (!demo) Sound.play(k, x); };
const mult = () => run.m.dmg * (run.m.solo ? 4 : 1) * (run.m.lone && run.n <= 25 ? 1 + run.m.lone : 1) * (1 + Math.min(run.m.rageful, run.lost * .01)) * run.dmg * (1 + .15 * run.up.dmg) * (1 + .35 * run.mk) * (1 + run.up.crit * .08);
const rate = () => G0().rate * run.m.rate * (1 + Math.min(run.m.dj, run.combo * .008)) * run.rate * (1 + .08 * run.up.rate) * (run.rage > 0 ? 2 : 1);
const dps = () => run.n * G0().dmg * (G0().n || 1) * rate() * mult() / (run.rage > 0 ? 2 : 1);
const loot = () => (run.up.x2 ? 2 : 1) * run.m.coins;
const radius = () => .345 * Math.sqrt(Math.min(run.n, MAXMEN)) + .35;
const bossHp = L => { const T = bossSec(L); return ease(L) * Math.pow(dps() * T, .72) * Math.pow(expDps(L) * T, .28); };
const expDps = L => 800 * Math.pow(1.28, Math.min(L, 10) - 1) * Math.pow(1.42, Math.max(0, L - 10));

/* ---------- level script ---------- */
function level(L, m, odd) {
  const road = SPEED * (levelSec(L) - bossSec(L) - ARRIVE), n = Math.max(12, Math.round((road - 8) / 15) + 1), gap = (road - 8) / (n - 1), ev = [], tough = Math.max(0, L - 10); let muls = 0, gifts = 0;
  let gift = ['heli', ...shuffle(['rage', 'shield', 'gold', 'med', 'nuke', 'heli', 'rain', 'ice'])]; if (L !== 2) gift = shuffle(gift);
  for (let i = 0; i < n; i++) {
    const d = 26 + i * gap, p = i / (n - 1), s = rnd() < .5 ? -1 : 1, k = i % 8, on = (at, f) => ev.push({ d: at, f });
    if (i === n - 2) { on(d, z => horde(z, .8, p, 0, ROAD)); continue; } // nothing solid here: the road stops for the boss
    if (i === n - 1 || k === 7 && i < n - 3) { on(d, z => swarm(z, p, i === n - 1)); if (n - 1 - i > 3) on(d + 5, z => addBarrel(rnd(-3.4, 3.4), z)); continue; }
    if (k === 0 || k === 4) {
      const a = Math.round(4 + L * .4 + p * (6 + L * .5) + rnd(3)), r = rnd(), mul = i && muls < 1 + n / 16, bad = () => L > 4 && rnd() < .35 ? ['half', 2] : ['add', -Math.round(a * .7 + 2)];
      const extras = shuffle([['dmg', 25], ['rate', 25], ['gun', 1], ['shield', Math.round(10 + L * 1.5)], ['coins', Math.round(coinValue(L) * 14)], ...(L > 2 ? [['luck', a], ['trade', 60]] : [])]);
      let row; const w = rnd(); // about a quarter of all rows have three gates (never the first one), and now and then a single good one slides from side to side
      if (i === 0) row = [['add', a], ['add', L === 1 ? 2 : Math.round(a * .5)]];
      else if (w < .31) { row = [['add', a], extras[0], mul && r < .3 ? ['mul', 2] : r < .65 ? bad() : extras[1]]; }
      else if (w > .88 && L > 2) row = [mul && r < .5 ? ['mul', 2] : r < .8 ? ['add', Math.round(a * 1.8)] : ['gun', 2]];
      else row = [['add', a], mul && r < .36 ? ['mul', 2] : r < (tough ? .6 : .48) ? bad() : extras[0]];
      if (m.luck && i && row.length > 1 && rnd() < .7 && !row.some(q => q[0] === 'luck')) row[row.length - 1] = ['luck', a];
      if (row.some(q => q[0] === 'mul')) { muls++; if (tough && row[0][0] === 'add' && rnd() < .5) row[0][1] = Math.round(a * 1.6); }
      row = shuffle(row); on(d, z => gateRow(z, row)); if (i && k) on(d + 7, z => horde(z, tough ? .7 : .5, p, 0, ROAD));
    } else if (k === 2 || k === 6) {
      on(d, z => { gunChoice(z, L); if (i > 8) horde(z - 4, .45, p, 0, 4); });
      if (k === 6) { const g = gift[gifts++ % gift.length]; if (L > 1 && rnd() < .25) { const trio = shuffle([g, ...shuffle(gift.filter((q, j) => q !== g && gift.indexOf(q) === j)).slice(0, 2)]); on(d + gap * .62, z => { const row = trio.map((q, j) => addPickup(q, (j - 1) * 3.1, z)); row.forEach(q => q.row = row); }); }
        else on(d + gap * .62, z => addPickup(g, rnd(-3, 3), z)); }
      else if (m.scout) { const g = gift[gifts++ % gift.length]; on(d + gap * .62, z => addPickup(g, rnd(-3, 3), z)); }
    } else if (k === 5) on(d, z => { addCrate(s * 2.7, 'men', Math.round(5 + L * .6 + p * 9), z); horde(z, .7, p, -s * 2.5, 2.3); });
    else if (k === 3) on(d, z => { horde(z, .85, p, 0, ROAD); const x = rnd(-3, 3), w = rnd(-1, 1); for (let q = 0; q < 7; q++) addCoin(clamp(x + Math.sin(q * .6) * w * 2, -4.2, 4.2), .45, z + 7 - q * 1.1, coinValue(L), true); });
    else on(d, z => horde(z, k === 7 ? 1.4 : 1, p, 0, ROAD, k === 7));
  }
  if (odd === 'rush') for (let d = 20; d < road - 6; d += 9) ev.push({ d, f: z => { const x = rnd(-3.4, 3.4), w = rnd(-1, 1); for (let q = 0; q < 7; q++) addCoin(clamp(x + Math.sin(q * .6) * w * 2, -4.2, 4.2), .45, z - q * 1.1, coinValue(L), true); } });
  if (L > 1 && rnd() < GOLDEN) ev.push({ d: rnd(30, Math.max(40, road - 20)), f: goldenZombie });
  const len = road + SPAWN; ev.push({ d: len, f: z => spawnBoss(z) }); ev.sort((a, b) => a.d - b.d); ev.forEach((e, i) => e.i = i); return { ev, len };
}
const COIN = 2, GOLDEN = .3; // GOLDEN: chance that a level hides a golden zombie
const coinValue = L => COIN * (1 + (L - 1) * .1) * Math.pow(1.05, Math.max(0, L - 10));
function reset(L, isDemo) {
  clearRun(); demo = isDemo; const up = isDemo ? { ...save.up, men: 9, dmg: 3, rate: 3, gun: pick([3, 5, 6, 8]), nade: 0, medic: 3, armor: 5 } : save.up;
  const lead = isDemo ? '' : save.lead, odd = isDemo ? '' : save.odd, road = isDemo ? '' : save.road, m = modsFor(lead, isDemo ? {} : save.perks, road, odd), seed = isDemo ? null : daySeed('level', L), g0 = m.solo ? 0 : Math.max(up.gun, m.gun);
  World.mist(odd === 'fog');
  run = { L, n: 0, m, lead, odd, road, seed, gun: g0, mk: Math.max(0, Math.ceil((up.gun - g0) / 1.2)), lost: 0, pistol: 1, by: '', called: 0, toBack: 0, tHead: 2, tStorm: 1.5, tPocket: 2, tBoom: 0, spin: 0, up, dmg: 1, rate: 1, x: 0, dist: 0, fire: 0, who: 0, coins: 0, combo: 0, comboT: 0, kills: 0, ended: 0, win: false, rage: 0, shield: 0, strikes: isDemo ? 0 : save.strikes, rain: 0, ice: 0, tRain: 0, heli: 0, lift: 0, tNade: 3, tMedic: 5, tDrone: 0, peak: 0, bossT: 0, robot: up.robot ? { x: 3, z: 1.4, y: isDemo ? 0 : 26, t: 0, side: 1, land: isDemo, fire: 0, sal: 4, aim: 0, rec: 0 } : null, tank: up.tank ? { x: -3, z: 1.6, y: isDemo ? 0 : 30, t: 0, side: -1, land: isDemo, fire: 1, aim: 0, rec: 0 } : null, ...roll(seed, () => level(L, m, odd)) };
  aim = 0; hurt = shake = slow = 0; recruit(START_MEN + up.men * 2 + m.men, true); if (m.shield) run.shield = Math.round(m.shield * (7 + L * .8)); if (!demo) see('w-' + run.gun); if (m.heli) { run.heli = m.heli; snd('heli'); }
}
function clearRun() { for (const t of things) t.free && t.free(); things = []; men = []; zs = []; bul = []; coins = []; haz = []; thrown = []; dead = []; beams = []; wells = []; twists = []; boss = boss2 = null; FX.clear(); }

/* ---------- squad ---------- */
const aloft = () => run.lift > .9;
function recruit(n, quiet) { n = Math.max(0, Math.floor(n)); run.n += n; run.peak = Math.max(run.peak, run.n); if (!demo && !quiet) reach('crowd', run.n); while (men.length < Math.min(run.n, MAXMEN)) men.push({ x: clamp(run.x + rnd(-1, 1), -4.8, 4.8), z: rnd(1, 3), ph: rnd(1), pop: quiet ? 1 : 0, rec: 0, lx: 0 }); }
function lose(n, x, z, sure, by) {
  if (!sure) n *= ease(run.L) * run.m.bite;
  if (aloft()) return; // nothing on the road can reach a squad in the air
  if (run.shield > 0 && !sure) { run.shield -= Math.ceil(n); FX.p({ c: FX.C.ring, x: run.x, y: 1.2, z: .6, s: 2, s2: 5.5, l: .3, r: .3, g: .7, b: 1, a: .8 }); snd('clank'); if (run.shield <= 0) run.shield = 0; return; }
  if (!sure && run.up.armor) { let k = 0; for (let i = 0; i < Math.min(40, n); i++) if (rnd() < run.up.armor * .06) k++; n -= n > 40 ? n * run.up.armor * .06 : k; }
  n = Math.min(Math.ceil(n - 1e-6), run.n); if (n <= 0) return; run.by = by || (boss ? bossAt(x).B.id : 'spitter'); run.lost += n; if (boss && boss.arrived) run.bossLost = 1;
  if (n >= run.n && run.m.angel && !run.saved) { // everyone gone, once: ten of them think better of it
    run.saved = 1; if (run.n < 10) recruit(10 - run.n); else { run.n = 10; men.length = 10; } run.shield += 15; banner('Not today', 'Ten dudes come back', 'good', 2); snd('good'); shake = .6; FX.p({ c: FX.C.ring, m: 1, x: run.x, y: .1, z: .6, s: 2, s2: 16, l: .6, r: 1, g: .9, b: .5 }); for (const q of zs) if (!q.dead && Math.hypot(q.x - run.x, q.z) < 7) kill(q, 1.7, run.x); return; }
  run.n -= n;
  for (let k = Math.min(n, men.length, Math.max(0, men.length - run.n)); k > 0; k--) {
    let b = 0, bd = 1e9; men.forEach((m, i) => { const d = (m.x - x) ** 2 + (m.z - z) ** 2; if (d < bd) { bd = d; b = i; } }); const m = men.splice(b, 1)[0];
    corpse('dude', rnd() < .7 ? 'dieA' : 'dieB', m.x, m.z, Math.PI, 1, { l: 1.9, vx: rnd(-1.2, 1.2), vz: rnd(.3, 1.4), from: 'run', ph: m.ph }); FX.blood(m.x, 1.1, m.z, 4);
  }
  hurt = Math.min(1, hurt + .22 + n * .03); snd('ouch');
}

/* ---------- zombies ---------- */
function horde(z, k, p, cx, hw, heavy) {
  const L = run.L, n = Math.round(hordeSize(L, p) * k * run.m.horde), hp = toughHp(L, p);
  for (let i = 0; i < n && zs.length < 420; i++) { const r = rnd(), t = r < Math.min(.26, .03 + L * .018) ? 'runner' : L > 3 && r > 1 - Math.min(.16, L * .009) ? 'riot' : 'walker'; zAdd(t, clamp(cx + rnd(-hw, hw), -4.6, 4.6), z - 1 - rnd(3 + n * .15), hp); }
  const br = L < 2 && p < .7 ? 0 : heavy ? 1 + Math.floor(p * (1 + L * .16) + rnd(.6)) : rnd() < p * .4 ? 1 : 0; for (let i = 0; i < Math.min(br, 5); i++) zAdd('brute', clamp(cx + rnd(-hw, hw) * .7, -4, 4), z - 3 - rnd(5), hp);
  specials(z, cx, hw, hp);
  if (rnd() < .5) snd('horde');
}
/* Bloaters, spitters and screamers mix into the hordes. The level that introduces one has it in the first horde and in most others */
function specials(z, cx, hw, hp) {
  for (const k in FRESH) {
    const d = run.L - k, t = FRESH[k].zom; if (d < 0) break; let n = (rnd() < (d ? .3 : run.shown ? .55 : 1) ? 1 : 0) + (rnd() < Math.min(.25, d * .02) ? 1 : 0); if (!d) run.shown = 1;
    while (n-- > 0) zAdd(t, clamp(cx + rnd(-hw, hw) * .85, -4.2, 4.2), z - (t === 'screamer' ? 5 + rnd(4) : 1 + rnd(4)), hp);
  }
}
/* the real thing: a solid wall of zombies as wide as the road */
function swarm(z, p, last) {
  const L = run.L, n = Math.round(swarmSize(L, p) * run.m.horde), hp = toughHp(L, p) * SWARM; let i = 0;
  for (let row = 0; i < n && zs.length < 420; row++) for (let c = 0; c < 10 && i < n; c++, i++) {
    const r = rnd(), t = row < 2 && r < .5 ? 'runner' : L > 3 && r > .985 - Math.min(.05, L * .003) ? 'riot' : 'walker';
    zAdd(t, clamp(-4.5 + c + rnd(-.4, .4) + (row % 2 ? .25 : -.25), -4.7, 4.7), z - 1 - row * .84 - rnd(.5), hp); const q = zs[zs.length - 1]; q.sp = (rnd(2.1, 2.6) + (t === 'runner' ? .8 : 0)) * (run.odd === 'tiny' ? 1.5 : 1) * run.m.pace; q.pack = 1;
  }
  const br = Math.min(5, (L > 1 ? 1 : 0) + Math.floor(p * (1 + L * .12))); for (let k = 0; k < br; k++) { zAdd('brute', rnd(-3.6, 3.6), z - 3 - rnd(n * .07), hp * 1.6); zs[zs.length - 1].sp = 2.2; }
  specials(z - 2, 0, 4, hp * 2);
  run.rumble = 5; banner(last ? 'The final horde' : 'The horde is coming', `${n + br} zombies`, 'bad', 2.4); snd('horde'); snd('roar');
}
const SWARM = .3;
/* a golden one: rare, tough, worth a pile of coins and a place in the collection */
function goldenZombie(z) {
  const L = run.L, late1 = freshBy(L).map(f => f.zom), t = pick(['walker', 'runner', ...(L > 3 ? ['riot', 'brute'] : []), ...late1]); zAdd(t, rnd(-3.6, 3.6), z, toughHp(L, .5) * (t === 'brute' ? 1.5 : 5)); const q = zs[zs.length - 1]; if (q) { q.gold = 1; q.s *= 1.15; }
}
function zAdd(t, x, z, hp, rise) { const y = TYPES[t], w = run.odd === 'tiny'; if (w) hp *= .5; zs.push({ t, m: t === 'walker' ? 'walker' + (1 + (rnd(4) | 0)) : t, x, z, hp: hp * y.hp, max: hp * y.hp, sp: y.sp * rnd(.8, 1.25) * (w ? 1.9 : 1) * run.m.pace, s: y.s * rnd(.95, 1.09) * (w ? .6 : 1), ph: rnd(1), fl: 0, k: 0, kick: 0, kx: 0, ry: 0, rise: rise ? 1 : 0, w: rnd(-1, 1) }); }
/* a body on its way down: plays a falling clip from the pose it died in, sliding a little */
function corpse(id, c, x, z, ry, s, o) { dead.push({ id, c, x, z, ry: ry || 0, s, y: 0, at: 0, l: 2.3, vx: 0, vz: 0, spin: 0, from: 'walk', ph: 0, slow: 1, ...o }); }
function kill(z, f = 1, x0 = z.x) {
  z.dead = 1; run.kills++; run.combo++; run.comboT = 1.6; const T0 = TYPES[z.t], M = run.m; if (!demo) see(z.t);
  if (z.cure > time && !run.ended) run.toBack += CURE;
  if (z.gold) goldenDown(z); if ((M.back || z.cure > time) && (run.toBack += M.back) >= 45 && !run.ended) { run.toBack -= 45; recruit(1); if (!run.popBack || time > run.popBack) { run.popBack = time + .5; pop('+1', run.x, 2.4, 0, 'good'); } }
  if (dead.length < 70) corpse(z.m, f > 1 ? 'dieC' : rnd() < .62 ? 'dieA' : 'dieB', z.x, z.z, z.ry, z.s, { vx: (z.x - x0) * 4 * f + rnd(-1, 1), vz: f > 1 ? -rnd(.5, 3) * f : -rnd(0, 1.2), from: z.k > .5 ? 'grab' : 'walk', ph: z.ph, l: f > 1 ? 2.7 : 2.3, spin: rnd(-1, 1) * (f > 1 ? 4 : 1.5) });
  FX.blood(z.x, 1.1 * z.s, z.z, z.t === 'brute' ? 10 : z.z > -36 ? 4 : 2, z.s); if (rnd() < .6) FX.decal(FX.C.blood, z.x + rnd(-.3, .3), z.z, rnd(.8, 1.5) * z.s, .13, .005, .005, .8); if (z.t === 'bloater') burst(z);
  if ((M.explode || M.shatter) && !run.calm) deathPerks(z);
  let d = T0.drop * (z.pack ? .3 : 1); while (d > 0) { if (rnd() < d) addCoin(z.x, .8, z.z, coinValue(run.L)); d--; } snd('hit');
}
const CURE = 2; // recruits count to 45, so the cure gun turns about one in 22 zombies into a dude
function goldenDown(z) {
  for (let i = 0; i < 18; i++) addCoin(z.x + rnd(-.6, .6), 1, z.z, coinValue(run.L) * 2); FX.sparks(z.x, 1.4, z.z, 20, 1, .85, .3, 8); FX.p({ c: FX.C.ring, m: 1, x: z.x, y: .1, z: z.z, s: 1, s2: 9, l: .5, r: 1, g: .8, b: .2 }); pop('Golden ' + KINDS[z.t], z.x, 2.6, Math.min(-2, z.z), 'gold'); snd('coin', 8); snd('good'); if (!demo) { see('g-' + z.t); gain('gold'); }
}
/* perks that go off when a zombie dies: explosions (at most 14 a second, or a full horde would go up at once) and ice shards */
function deathPerks(z) {
  const M = run.m; if (time < run.tBoom) return; const hot = M.chain && z.burn > 0;
  if (M.explode && rnd() < Math.max(M.explode * .12, hot ? .5 : 0)) { run.tBoom = time + .07; const s0 = shake; explode(z.x, z.z, 2.1, z.max * .7, .62); shake = Math.max(s0, .06); }
  else if (M.shatter && z.chill > 0 && rnd() < .35) { run.tBoom = time + .05; for (let i = 0; i < 3 && bul.length < 560; i++) bul.push({ x: z.x, z: z.z, y: 1.2, fall: 0, vx: (i - 1) * 9 + rnd(-3, 3), sp: 32, d: z.max * .4, p: 0, g: 3, seen: [z], gr: 0, ice: 1 }); for (let i = 0; i < 6; i++) FX.p({ c: FX.C.glow, x: z.x, y: 1.2, z: z.z, vx: rnd(-5, 5), vy: rnd(0, 5), vz: rnd(-5, 3), gy: -10, s: .35, s2: .05, l: .4, r: .5, g: .9, b: 1 }); }
}
/* perks that work on a bullet's way in: slow, burn, and jump on to a zombie further up the road */
function gunHit(z, d, f, x0) {
  const M = run.m; if (M.hit && !z.dead) {
    if (M.freeze) z.chill = 1.2; if (M.burn) z.burn = 2;
    if (M.bounce && bul.length < 520 && rnd() < [0, .25, .34, .5][M.bounce]) { let n = null, nd = 50; for (let i = 0; i < 14; i++) { const q = pick(zs); if (q.dead || q === z || q.z > z.z + 1) continue; const e = (q.x - z.x) ** 2 + (q.z - z.z) ** 2; if (e < nd) { nd = e; n = q; } } if (n) { const t = Math.max(.05, (z.z - n.z) / 46); bul.push({ x: z.x, z: z.z, y: 1.2, fall: 0, vx: clamp((n.x - z.x) / t, -60, 60), sp: 46, d: d * .8, p: 0, g: 3, seen: [z], gr: 0, hop: 1 }); } } }
  hitZ(z, d, f, x0);
}
/* a bloater goes off: it tears up the zombies around it, and the squad too if it got close */
function burst(z) {
  explode(z.x, z.z, 2.9, z.max * .45, 1.1); FX.decal(FX.C.blood, z.x, z.z, 4.6, .16, .42, .02, .9);
  for (let i = 0; i < 14; i++) FX.p({ c: FX.C.glow, x: z.x, y: 1.2, z: z.z, vx: rnd(-6, 6), vy: rnd(1, 7), vz: rnd(-6, 6), gy: -12, s: rnd(.3, .8), s2: .1, l: rnd(.4, .8), r: .5, g: 1, b: .08 });
  if (!run.ended && !run.calm && Math.hypot(z.x - run.x, z.z - .6) < radius() + 2.4) lose(bite(2, .035), z.x, z.z, false, 'bloater');
}
/* spitters stop out of reach, spit twice where you stand, then charge */
function spitterStep(z, dt, cold) {
  if (z.stop === undefined) { z.stop = -rnd(14, 21); z.cd = rnd(.5, 1.2); z.left = 2; } if (z.z < z.stop || z.left < 1 || run.ended) return false;
  z.cd -= dt * cold; if (z.cd < 0 && time > (run.spitT || 0) && !aloft() && cold === 1) {
    const x = clamp(run.x + rnd(-.9, .9), -4.2, 4.2); z.cd = 2.4; if (--z.left < 1) z.sp = 4.5; run.spitT = time + .55; hazard({ k: 'ring', x, r: 1.15, d: 1.2, c: 'acid' });
    thrown.push({ k: 'flask', x, z: .6, fx: z.x, fz: z.z + .4, y0: 1.8, t: 0, T: 1.2, h: 3.4, own: 0, r: 1.15, bite: bite(1, .018), pool: rnd() < .25 }); }
  return true;
}
/* a scream drives every zombie around her into a sprint */
function screamerStep(z, dt, cold) {
  if (z.z < -52 || z.z > -2 || run.ended || cold < 1) return; z.cd = (z.cd === undefined ? .5 : z.cd) - dt; if (z.cd > 0) return; z.cd = 4;
  for (const q of zs) if (!q.dead && q !== z && (q.x - z.x) ** 2 + (q.z - z.z) ** 2 < 80) q.rush = 1.5;
  snd('scream', .3); for (let i = 0; i < 3; i++) FX.p({ c: FX.C.ring, m: i ? 0 : 1, x: z.x, y: i ? 1.7 : .1, z: z.z, s: .6 + i * .3, s2: i ? 5 : 17, l: .5 + i * .12, r: 1, g: .12, b: .3 });
}
function hitZ(z, d, f, x0) {
  if (run.up.crit && rnd() < run.up.crit * .04) { d *= 1.6; if (rnd() < .3) FX.sparks(z.x, 1.6 * z.s, z.z, 2, 1, .95, .4, 4); } // the average is already in mult()
  z.hp -= d; z.fl = .08; z.kick = 1; z.kx = z.x < x0 ? 1 : -1; if (z.t !== 'brute') z.z -= .05; if (z.hp <= 0 && !z.dead) kill(z, f, x0);
}
function explode(x, z, r, d, s = 1, own = true, sure = false) { // sure: kills any zombie it touches
  if (own) { r *= run.m.boom; s *= run.m.boom; } FX.boom(x, .5, z, s); shake = Math.max(shake, .16 * s); snd('boom', clamp(.22 * s, .15, .7));
  if (own) { for (const q of zs) if (!q.dead && (q.x - x) ** 2 + (q.z - z) ** 2 < r * r) sure ? kill(q, 1.8, x) : hitZ(q, d, 1.5, x); for (const b of foes()) if (Math.hypot(b.x - x, b.z - z) < r + 1.3) hitBoss(d * .7, x, b); }
}

/* ---------- road objects ---------- */
// The lowest mark at which gun g beats the one you hold, so that a crate can always swap your gun without making you weaker.
const nextMark = g => Math.max(0, Math.ceil((tier(run.gun) + run.mk * 1.2 + .6 - tier(g)) / 1.2 - 1e-6), tier(g) > tier(run.gun) ? run.mk - 1 : 0) + run.m.mark;
// Guns to offer: up to three steps up or down, never a pistol or the one you hold.
const gunOffers = (L, not = -1) => { if (run.m.solo) return [0]; const T0 = tier(run.gun); return GUNS.map((_, g) => g).filter(g => g && g !== run.gun && g !== not && Math.abs(tier(g) - T0) <= 3 && (tier(g) < T0 && g < SPECIAL || unlocked(g, L))); };
function gunChoice(z, L) {
  if (run.m.solo) { addCrate(pick([-1, 1]) * rnd(1.4, 3), 'gun', [0, run.mk + 1 + (rnd() < .3 ? 1 : 0)], z); return; }
  if (L >= GUNS[SPECIAL].from && !run.fresh) { // the first stop of a late level holds special guns: the new one on its own, or a choice of two
    run.fresh = 1; const n = newGun(L); if (n > 0) { addCrate(pick([-1.5, 1.5]), 'gun', [n, nextMark(n)], z).fresh = 1; return; }
    const [g, h] = shuffle(lateGuns(L).filter(g => g !== run.gun)), l = addCrate(h ? -2.7 : pick([-1.5, 1.5]), 'gun', [g, nextMark(g)], z); if (h) { const r = addCrate(2.7, 'gun', [h, nextMark(h)], z); l.pair = r; r.pair = l; } return; }
  const all = gunOffers(L), up = all.filter(g => run.gun >= SPECIAL ? g >= SPECIAL : g > run.gun), a = pick(up.length ? up : all), b = pick(up.length > 1 && rnd() < .6 ? up.filter(g => g !== a) : all.filter(g => g !== a)), crate = (x, g) => addCrate(x, 'gun', [g, nextMark(g)], z);
  if (rnd() < .45) { // just one crate, now and then with something else on the other side
    const x = pick([-1, 1]) * rnd(1.6, 3), r = rnd(); crate(x, (rnd() < .75) === (tier(a) > tier(b)) ? a : b);
    if (r < .3) addCrate(x > 0 ? -2.9 : 2.9, 'men', Math.round(4 + L * .5), z); else if (r < .5) addBarrel(x > 0 ? -2.6 : 2.6, z - 1.5); return;
  }
  const flip = rnd() < .5, l = crate(-2.7, flip ? b : a), r = crate(2.7, flip ? a : b); l.pair = r; r.pair = l;
}
// After a gun change, crates still on the road must again offer another gun that is worth taking.
function restock() {
  for (const c of things) if (c.t === 'crate' && c.what === 'gun' && !c.dead) {
    if (run.m.solo) { if (c.v[1] <= run.mk) { c.v = [0, run.mk + 1]; c.free(); Things.crate(c); } continue; }
    const g = c.v[0] === run.gun ? pick(gunOffers(run.L, c.pair && !c.pair.dead ? c.pair.v[0] : -1)) : c.v[0], m = Math.max(g === c.v[0] ? c.v[1] : 0, nextMark(g));
    if (g !== c.v[0] || m !== c.v[1]) { c.v = [g, m]; c.free(); Things.crate(c); }
  }
}
// row: a list of [kind, value]. Two or three gates fill the road, a single one slides from side to side.
function gateRow(z, row) {
  const n = row.length, hw = n > 1 ? ROAD / n : 1.9, gates = row.map(([kind, v], i) => { const g = { t: 'gate', kind, v, z, r: rnd(), x: n > 1 ? hw * (2 * i + 1) - ROAD : 0, hw, slide: n > 1 ? 0 : rnd(1, 7), flash: 0 }; Things.gate(g); things.push(g); return g; });
  gates.forEach(g => g.row = gates);
}
const gateHit = g => { const x = run.x + 1e-6, d = Math.abs(x - g.x); return g.slide ? d < g.hw + .5 : g.row.every(q => Math.abs(x - q.x) >= d); };
function addCrate(x, what, v, z) { const hp = Math.max(6, dps() * run.m.crate * (what === 'gun' ? 1.0 : 1.35) * (1 + Math.max(0, run.L - 10) * .05) * (1 - .08 * run.up.luck)), c = { t: 'crate', x, hw: 1.05, what, v, hp, max: hp, z, flash: 0 }; Things.crate(c); things.push(c); return c; }
function addBarrel(x, z) { const b = { t: 'barrel', x, hw: .55, hp: 1, z, flash: 0 }; Things.barrel(b); things.push(b); }
function addPickup(kind, x, z) { const b = { t: 'pickup', kind, x, hw: 0, z, flash: 0 }; Things.pickup(b); things.push(b); return b; }
function addCoin(x, y, z, v, set) { if (coins.length > 150) { run.coins += v * loot(); return; } coins.push({ x, y, z, v, vx: set ? 0 : rnd(-1.6, 1.6), vy: set ? 0 : rnd(3, 5.5), vz: set ? 0 : rnd(-1, 1), t: rnd(6), set }); }
function useGate(g) {
  for (const q of g.row) if (q !== g) q.fade = 1; let k = g.kind;
  if (k === 'luck') { const r = run.m.luck && g.r > .86 && g.r < .96 ? .1 : g.r; if (!demo) gain('luck'); [k, g.v] = r < .3 ? ['mul', 2] : r < .55 ? ['add', g.v * 2] : r < .72 ? ['gun', 2] : r < .86 ? ['coins', Math.round(coinValue(run.L) * 30)] : ['add', -Math.round(run.n * .25)]; }
  if (k === 'add') { let v = Math.floor(g.v); if (v < 0 && aloft()) return; if (v >= 0) { v = Math.round(v * (1 + .1 * run.up.gate) * run.m.gates); recruit(v); pop('+' + v, run.x, 2.4, 0, 'good'); snd('good'); } else { lose(-v, run.x, 0, true, 'maths'); pop('−' + -v, run.x, 2.4, 0, 'bad'); snd('bad'); } }
  else if (k === 'mul') { const v = Math.round(run.n * (g.v - 1) * (1 + .1 * run.up.gate)); recruit(v); pop('×' + g.v, run.x, 2.4, 0, 'good'); snd('good'); }
  else if (k === 'half') { if (aloft()) return; lose(Math.floor(run.n / 2), run.x, 0, true, 'maths'); pop('÷2', run.x, 2.4, 0, 'bad'); snd('bad'); }
  else if (k === 'gun') { run.mk += g.v; restock(); pop(gunName(), run.x, 2.4, 0, 'perk'); snd('cock'); snd('good'); }
  else if (k === 'shield') { run.shield += g.v; pop('Shield +' + g.v, run.x, 2.4, 0, 'good'); snd('good'); }
  else if (k === 'coins') { run.coins += g.v * loot(); pop('+' + short(g.v * loot()) + ' coins', run.x, 2.4, 0, 'gold'); snd('coin'); snd('good'); }
  else if (k === 'trade') { if (!aloft()) lose(Math.floor(run.n * .2), run.x, 0, true, 'maths'); run.dmg *= 1 + g.v / 100; pop('Damage up', run.x, 2.4, 0, 'perk'); snd('good'); }
  else { run[k] *= 1 + g.v / 100; pop((k === 'rate' ? 'Fire rate' : 'Damage') + ' up', run.x, 2.4, 0, 'perk'); snd('good'); }
  for (let i = 0; i < 14; i++) FX.p({ c: FX.C.glow, x: run.x + rnd(-2, 2), y: rnd(.2, 2.4), z: rnd(-1, 1), vy: rnd(1, 4), s: rnd(.1, .3), l: rnd(.3, .7), r: k === 'add' && g.v < 0 ? 1 : .3, g: k === 'add' && g.v < 0 ? .2 : .7, b: k === 'add' && g.v < 0 ? .1 : 1 });
}
function hitThing(t, d, x, z, w = 1) {
  if (t.t === 'gate') { if (t.kind === 'add') { const o = Math.floor(t.v); t.v = Math.min(36 + run.L * 4, t.v + w); if (Math.floor(t.v) !== o) { Things.gateText(t); t.flash = .09; snd('ding'); } } }
  else if (t.t === 'barrel') { t.dead = 1; explode(t.x, t.z, 4.4, zombieHp(run.L, 1) * 3 + d * 4, 1.7); }
  else if (t.t === 'crate') { t.hp -= d; t.flash = .07; if (rnd() < .4) FX.sparks(x, 1, z, 1, 1, .8, .4, 4); snd('clank'); if (t.hp <= 0 && !t.dead) openCrate(t); }
}
function openCrate(c) {
  c.dead = 1; FX.sparks(c.x, 1, c.z, 16, 1, .8, .35, 8); FX.p({ c: FX.C.ring, m: 1, x: c.x, y: .1, z: c.z, s: 1, s2: 6, l: .4, r: 1, g: .8, b: .3 }); FX.smoke(c.x, .8, c.z, 1.4); shake = Math.max(shake, .14);
  if (c.what === 'gun') { // you always get the gun that is written on the crate
    [run.gun, run.mk] = c.v; if (run.gun) run.pistol = 0; if (!demo) see('w-' + run.gun); restock(); run.fire = 0; pop(gunName(), c.x, 2.6, Math.min(c.z, -2), 'gold'); snd('cock'); snd('good'); }
  else { const v = Math.round(c.v * run.m.gates); recruit(v); pop('+' + v, c.x, 2.6, Math.min(c.z, -2), 'good'); snd('good'); }
}
const gunName = (g = run.gun, m = run.mk) => GUNS[g].name + (m ? ' Mk ' + (['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][m] || m + 1) : '');
function usePickup(p) {
  const W = run.m.power; p.dead = 1; snd('good'); FX.p({ c: FX.C.ring, m: 1, x: p.x, y: .1, z: p.z, s: 1, s2: 7, l: .45, r: 1, g: .8, b: .4 });
  if (p.kind === 'rage') { run.rage = 7 * W; pop('Rage! Double fire', p.x, 2.6, 0, 'bad'); }
  if (p.kind === 'shield') { run.shield = Math.max(run.shield, (12 + Math.round(run.n * .25)) * W); pop('Shield up', p.x, 2.6, 0, 'good'); }
  if (p.kind === 'gold') { for (let i = 0; i < 16; i++) addCoin(p.x + rnd(-1, 1), 1, p.z + rnd(-1, 1), coinValue(run.L)); pop('Jackpot', p.x, 2.6, 0, 'gold'); }
  if (p.kind === 'med') { const v = 6 + Math.round(run.n * .15); recruit(v); pop('+' + v, p.x, 2.6, 0, 'good'); }
  if (p.kind === 'nuke') { const full = run.strikes >= strikeCap(run.up.strike); if (!full) run.strikes++; keepStrikes(); pop(full ? 'Air strikes full' : '+1 air strike', p.x, 2.6, 0, 'gold'); }
  if (p.row) for (const q of p.row) if (q !== p && !q.dead) q.fade = 1;
  if (p.kind === 'rain') { run.rain = 6 * W; pop('Grenade rain', p.x, 2.6, 0, 'gold'); }
  if (p.kind === 'ice') { run.ice = 6 * W; pop('Frozen solid', p.x, 2.6, 0, 'good'); for (const z of zs) if (z.z > -45) FX.p({ c: FX.C.glow, x: z.x, y: 1.2, z: z.z, s: 1.2, s2: .2, l: .6, r: .5, g: .85, b: 1 }); }
  if (p.kind === 'heli') { run.heli = 10 * W; snd('heli'); banner('Heli support', 'Nothing can reach you', 'good', 2.4); }
}

const keepStrikes = () => { if (!demo) { save.strikes = run.strikes; store(); } };

/* ---------- extras: air strike, grenades, drones, robot ---------- */
function airstrike() { if (!run || run.ended || run.strikes < 1 || mode !== 'play' && !demo) return false; run.strikes--; run.called = 1; keepStrikes(); snd('jet'); banner('Air strike', '', 'gold'); for (let i = 0; i < 9; i++) thrown.push({ k: 'bomb', x: rnd(-3.6, 3.6), z: -6 - i * 4.6, fx: 0, fz: -6 - i * 4.6 + 9, t: -.5 - i * .07, T: .55, h: 0 }); return true; }
function densest(maxZ = -5, minZ = -34) { let b = null, bs = 0; for (let i = 0; i < 10 && zs.length; i++) { const c = pick(zs); if (c.dead || c.z > maxZ || c.z < minZ) continue; let s = 0; for (const q of zs) if (Math.abs(q.x - c.x) < 2.4 && Math.abs(q.z - c.z) < 2.4) s += q.t === 'brute' ? 4 : 1; if (s > bs) { bs = s; b = c; } } return b || (boss && boss.z > minZ ? boss : null); }
const target = (x, z, R0 = 34) => { let b = null, bd = R0 * R0; for (const q of zs) { if (q.dead) continue; const d = (q.x - x) ** 2 * 1.4 + (q.z - z) ** 2; if (d < bd && q.z < z + 1) { bd = d; b = q; } } return b || (boss && boss.z > -40 ? boss : null); };
function hurtAny(q, d, x) { if (q.B) hitBoss(d, x, q); else if (!q.dead) hitZ(q, d, 1.2, x); }
function robotStep(r, dt, v) {
  const d = Math.max(dps() * .55, hardness(run.L) * 26); r.t += dt;
  if (!r.land) { r.y -= (18 + (26 - r.y)) * dt; if (r.y <= 0) { r.y = 0; r.land = true; shake = .9; snd('robot'); FX.boom(r.x, .2, r.z, 1.6); FX.decal(FX.C.scorch, r.x, r.z, 6, .02, .02, .02, .9); banner('Mega Death Robot', 'online', 'bad'); } return; }
  if (run.x > 1.3) r.side = -1; else if (run.x < -1.3) r.side = 1; const tx = clamp(run.x + r.side * (radius() + 1.7), -4.5, 4.5), ox = r.x; r.x += clamp(tx - r.x, -1, 1) * Math.min(1, dt * 3) * Math.max(1, Math.abs(tx - r.x)); r.z += (.3 - r.z) * dt; r.vx = (r.x - ox) / dt;
  const q = target(r.x, r.z, 40); if (q) r.aim += (Math.atan2(r.x - q.x, r.z - q.z) - r.aim) * Math.min(1, dt * 8);
  r.fire -= dt; r.rec = Math.max(0, r.rec - dt * 6); if (q && r.fire <= 0 && !run.ended) { r.fire = .07; r.rec = 1; r.gun = -(r.gun || 1); const a = r.aim, gx = r.x + Math.cos(a) * r.gun * 1.45 - Math.sin(a) * 1.9, gz = r.z - Math.sin(a) * r.gun * 1.45 - Math.cos(a) * 1.9; beams.push({ k: 'shot', x: gx, y: 3.15, z: gz, x2: q.x + rnd(-.3, .3), y2: 1.1, z2: q.z, l: .06, L: .06 }); FX.flash(gx, 3.15, gz, 1.5, 1, .7, .3); hurtAny(q, d * .07, r.x); if (rnd() < .5) FX.sparks(q.x, 1, q.z, 2); snd('shot', 5); }
  r.sal -= dt; if (r.sal < 0 && !run.ended) { const c = densest(-6, -46); if (c) { r.sal = 4.2; for (let i = 0; i < 6; i++) thrown.push({ k: 'missile', x: clamp(c.x + rnd(-2.4, 2.4), -4.6, 4.6), z: c.z + rnd(-2.5, 2.5) + v * .8, fx: r.x + (i % 2 ? .8 : -.8), fz: r.z, y0: 4.6, t: -i * .08, T: .75, h: 5, d: d * .55 }); } else r.sal = .4; }
  for (const z of zs) if (!z.dead && (z.x - r.x) ** 2 + (z.z - r.z + .6) ** 2 < 2.4) { hitZ(z, d * .6, 1.6, r.x); }
}

/* the tank flips to the free side of the road; next to the robot it takes the other side, or rolls behind when there is no room */
function tankStep(k, dt, v) {
  k.t += dt; if (!k.land) { k.y -= (20 + (30 - k.y)) * dt; if (k.y <= 0) { k.y = 0; k.land = true; shake = .8; FX.boom(k.x, .2, k.z, 1.4); FX.smoke(k.x, .5, k.z, 2.4); snd('boom', .6); } return; }
  const R0 = radius(), b = run.robot; let back = false; if (b) { k.side = -b.side; back = Math.abs(run.x + k.side * (R0 + 1.5)) > 5; } else if (run.x > 1.3) k.side = -1; else if (run.x < -1.3) k.side = 1;
  const tx = back ? clamp(run.x + k.side * .8, -3.6, 3.6) : clamp(run.x + k.side * (R0 + 1.6), -4.3, 4.3), tz = back ? R0 + 2.7 : .9, ox = k.x; k.x += clamp(tx - k.x, -1, 1) * Math.min(1, dt * 3) * Math.max(1, Math.abs(tx - k.x)); k.z += (tz - k.z) * Math.min(1, dt * 3); k.vx = (k.x - ox) / dt; k.back = back;
  const c = densest(-5, -44); if (c) k.aim += (Math.atan2(k.x - c.x, k.z - c.z) - k.aim) * Math.min(1, dt * 9); k.fire -= dt; k.rec = Math.max(0, k.rec - dt * 2.6);
  if (c && k.fire <= 0 && !run.ended) { k.fire = 1.5; k.rec = 1; const mx = k.x - Math.sin(k.aim) * 3.2, mz = k.z - Math.cos(k.aim) * 3.2, D = Math.hypot(c.x - k.x, c.z - k.z), T0 = D / 62; thrown.push({ k: 'shell', x: c.x, z: c === boss ? c.z + 1 : Math.min(-2, c.z + (v + c.sp) * T0), fx: mx, fz: mz, y0: 1.75, t: 0, T: T0, h: .5, d: dps() * .9 + hardness(run.L) * 20 }); FX.flash(mx, 1.75, mz, 3, 1, .75, .35); for (let i = 0; i < 4; i++) FX.smoke(mx + rnd(-.4, .4), 1.6, mz - rnd(1), .7, .6, .5, .4); shake = Math.max(shake, .2); snd('tank'); }
  for (const z of zs) if (!z.dead && Math.abs(z.x - k.x) < 1.5 && Math.abs(z.z - k.z) < 2.2) kill(z, 1.2, k.x);
}

/* ---------- bosses ---------- */
function spawnBoss(z) {
  const cyc = Math.floor((run.L - 1) / 10), big = giant(run.L), two = run.odd === 'twins', all = bossHp(run.L) * (two ? .62 : 1); const make = k => { const B = BOSSES[k], hp = all * (k === 2 ? .7 : 1); return { k, B, cyc, x: 0, z: Math.max(z, -70), hp, max: hp, big, y: 0, s: B.s * (big ? 2.25 : 1 + Math.min(.25, cyc * .05)), ph: 0, fl: 0, cd: 2.4, n: 0, atk: 0, act: null, add: 4.5, guard: 0, t: 0, mv: 1, stun: 0, home: big ? -22 : -15.5 }; };
  boss = make(bossOf(run.L)); if (two) { boss2 = make(twinOf(run.L)); boss.duo = boss2.duo = 1; boss.off = boss.x = -2.3; boss2.off = boss2.x = 2.3; boss2.cd = 4; } const B = boss.B;
  if (run.m.bubble) run.shield += Math.round(run.m.bubble * (6 + run.n * .05));
  for (const t of things) if (t.z < -1 && !t.dead) t.fade = 1;
  run.bossT = 0; banner(two ? 'Double trouble' : big ? 'Giant ' + B.name.replace('The ', '') : B.name, two ? B.name + ' and ' + boss2.B.name : B.tip, 'bad', 3); snd('roar'); shake = big ? 1 : .5;
}
function hazard(o) { haz.push({ t: 0, hit: 0, ...o }); snd('warn'); }
const LANE = [-3.75, -1.25, 1.25, 3.75], bite = (a, b) => (a + run.n * b) * (run.L <= 10 ? .8 : 1 + Math.min(.5, (run.L - 10) * .04)) * (giant(run.L) ? 1.15 : 1);
function bossStep(b, dt) {
  b.t += dt; b.fl -= dt; run.bossT += dt; const L = run.L, rageK = (run.bossT > 40 ? .6 : 1) * Math.max(.62, 1 - b.cyc * .08) * (b.big ? .9 : 1) * (b.duo ? 1.5 : 1), arrive = b.z < b.home - .1 && b.act !== 'back' && !b.arrived;
  if (arrive) { b.z = Math.min(b.home, b.z + (b.big ? 21 : 24) * dt); b.ph += dt * (b.big ? 1.4 : 2.2); b.mv = 1; return; } if (!b.arrived) { b.arrived = 1; shake = b.big ? 1 : .4; if (b.big) { FX.boom(b.x, .2, b.z + 2, 2.4); snd('boom', .7); } }
  if (b.atk > 0) { b.atk += dt / b.dur; if (!b.fired && b.atk >= .62) { b.fired = 1; b.go(); } if (b.atk >= 1) b.atk = 0; }
  if (b.stun > 0) b.stun -= dt;
  if (b.act === 'charge') { b.w -= dt; if (b.w > 0) { b.mv = 0; } else { b.z += 26 * dt; b.ph += dt * 4; b.mv = 1; if (rnd() < .6) FX.smoke(b.x + rnd(-1, 1), .3, b.z, .9, .5, .4, .4); if (b.z > (b.big ? -4 : -1.2)) { b.act = 'slam'; b.w = 1.5; b.stun = 1.5; swing(b, .5, () => { FX.boom(b.x, .2, b.z + 1.4, 1.5); shake = .8; snd('boom', .6); if (Math.abs(b.x - run.x) < 1.5 + radius() * .45) lose(bite(3, .16), run.x, 0); }); } } return; }
  if (b.act === 'slam') { b.w -= dt; b.mv = 0; if (b.w < 0) b.act = 'back'; return; }
  if (b.act === 'leap') { // crouch while the marker follows you, jump, land, get stuck for a moment
    b.w += dt; const M = b.mark, lz = b.big ? -4.5 : -1.8; b.mv = 0; if (b.w < .75 && M) M.x = clamp(M.x + clamp(run.x - M.x, -1, 1) * dt * 9, -4.2, 4.2);
    if (b.w > .55 && b.w < 1.3) { const k = (b.w - .55) / .75; b.y = Math.sin(k * Math.PI) * (b.big ? 8 : 6); if (!b.from) b.from = [b.x, b.z]; b.x = mix(b.from[0], M.x, k); b.z = mix(b.from[1], lz, k); }
    if (b.w >= 1.3 && !b.hit) { b.hit = 1; b.y = 0; b.z = lz; b.stun = 1.5; FX.boom(b.x, .2, b.z + 1, 1.8); shake = .8; snd('boom', .65); if (Math.abs(b.x - run.x) < 1.6 + radius() * .4) lose(bite(3, .15), run.x, 0); if (b.cyc) adds(4 + L * .3, .5); }
    if (b.w > 2.6) { b.y = Math.sin(Math.min(1, (b.w - 2.6) / .6) * Math.PI) * 3; b.z = mix(lz, b.home, Math.min(1, (b.w - 2.6) / .6)); if (b.w > 3.2) { b.act = b.from = null; b.hit = b.y = 0; } } return; }
  if (b.act === 'back') { b.z -= 9 * dt; b.ph -= dt * 1.4; b.mv = 1; if (b.z < b.home) { b.act = null; b.z = b.home; } return; }
  const tx = clamp(run.x + (b.off || 0), -4.6, 4.6), dx = clamp(tx - b.x, -1, 1) * dt * (b.k === 4 ? 1.8 : 1.1); if (!b.atk) { b.x += dx; b.mv = Math.abs(tx - b.x) > .2 ? 1 : .35; b.ph += dt * (.35 + b.mv * .4); }
  b.add -= dt; if (b.add < 0) { b.add = 6.5 * rageK; adds(3 + L * .35, .25); }
  if (b.k === 2) { b.gt = (b.gt || 0) + dt; const g = b.gt % 8.4 < 4; if (g && !b.guard) { banner('Shield up', '', 'good', .8); adds(5 + L * .5, .7); } b.guard = g ? 1 : 0; }
  b.cd -= dt; if (b.cd > 0 || run.ended) return; b.n++;
  const ring = (x, o = {}) => hazard({ k: 'ring', x: clamp(x, -4.3, 4.3), r: 1.75, d: 1.35, ...o });
  if (b.k === 0) { b.cd = 2.7 * rageK; const xs = b.n % 3 === 0 ? LANE.filter((_, i) => i !== (b.gap = Math.random() * 4 | 0)) : b.cyc ? [run.x, run.x + pick([-3, 3])] : [run.x];
    swing(b, 1, () => { snd('roar'); xs.forEach(x => { ring(x, { r: xs.length > 2 ? 1.25 : 1.75, d: 1.15 }); thrown.push({ k: 'rock', x: clamp(x, -4.3, 4.3), z: .6, fx: b.x, fz: b.z + 1, y0: 5, t: 0, T: 1.15, h: 5, r: xs.length > 2 ? 1.25 : 1.75, own: 0, bite: bite(2, xs.length > 2 ? .10 : .13) }); }); }); }
  if (b.k === 1) { b.cd = 3 * rageK; const n = 1 + (b.n % 2) + Math.min(1, b.cyc); swing(b, .9, () => { for (let i = 0; i < n; i++) { const x = clamp(i ? run.x + pick([-1, 1]) * rnd(2.6, 4) : run.x, -4.2, 4.2); ring(x, { r: 1.5, d: 1.2, c: 'acid' }); thrown.push({ k: 'flask', x, z: .6, fx: b.x, fz: b.z + 1, y0: 4, t: 0, T: 1.2, h: 4, own: 0, r: 1.5, bite: bite(1, .05), pool: 1 }); } }); if (b.n % 3 === 2) adds(5 + L * .4, .1); }
  if (b.k === 2) { if (b.guard) { b.cd = .5; b.n--; return; } b.cd = 3 * rageK; const x = clamp(run.x, -4, 4); hazard({ k: 'lane', x, w: 1.5, d: 1.1, life: .25, bite: bite(2, .12) }); swing(b, 1.2, () => { shake = .4; for (let i = 0; i < 6; i++) FX.boom(x, .1, -12 + i * 2.4, .7); snd('boom', .5); }); }
  if (b.k === 3) { b.cd = 3.6 * rageK; const n = b.cyc ? 3 : 2, me = LANE.reduce((a, x, i) => Math.abs(x - run.x) < Math.abs(LANE[a] - run.x) ? i : a, 0), o = [0, 1, 2, 3].filter(i => i !== me).sort(() => rnd() - .5), pickd = [me, ...o.slice(0, n - 1)]; pickd.forEach(i => hazard({ k: 'lane', x: LANE[i], w: 1.2, d: 1.35, life: 1.5, fire: 1, bite: bite(1, .045) })); swing(b, 1.9, () => { snd('boom', .4); }); b.lanes = pickd.map(i => LANE[i]); }
  if (b.k === 4) { b.cd = 3.2 * rageK; b.x = clamp(b.x, -4, 4); b.act = 'charge'; b.w = b.big ? 1.15 : 1.05; b.x = mix(b.x, clamp(run.x, -4, 4), .9); hazard({ k: 'lane', x: b.x, w: 1.6, d: 1.05, life: 0, bite: 0 }); snd('roar'); }
  if (b.k === 5) { b.cd = 3.1 * rageK; const scream = (wait, x) => hazard({ k: 'wave', x, w: 1.75, d: wait, z0: b.z + 1.5, life: (1.6 - b.z) / 17, bite: bite(2, .11) }), g = clamp(run.x + pick([-1, 1]) * rnd(2.4, 5), -3.6, 3.6); swing(b, 1.7, () => { snd('scream'); shake = .4; }); scream(1.05, g); if (b.cyc && b.n % 2 === 0) scream(1.95, clamp(g + (g > 0 ? -1 : 1) * rnd(2.4, 4), -3.6, 3.6)); if (b.n % 3 === 2) adds(5 + L * .4, .8); }
  if (b.k === 6) { b.cd = 3.5 * rageK; const me = LANE.reduce((a, x, i) => Math.abs(x - run.x) < Math.abs(LANE[a] - run.x) ? i : a, 0), one = [me, (me + pick([1, 2, 3])) % 4], axe = (i, wait) => hazard({ k: 'axe', x: LANE[i], w: 1.15, d: wait, life: 1.5, z0: b.z + 1, z: b.z, bite: bite(1, .085) }); one.forEach(i => axe(i, 1)); if (b.n % (b.cyc ? 1 : 2) === 0) [0, 1, 2, 3].filter(i => !one.includes(i)).slice(0, b.cyc ? 2 : 1).forEach(i => axe(i, 2.5)); swing(b, 1.5, () => { snd('jet'); }); }
  if (b.k === 7) { b.cd = 3.7 * rageK; const s = run.x > 0 ? 1 : -1, step = b.cyc ? .24 : .3; swing(b, 1.4, () => { snd('boom', .4); }); for (let i = 0; i < 6; i++) { const x = s * (4.3 - i * 1.75), d = 1.2 + i * step; hazard({ k: 'ring', x, r: 1.15, d }); thrown.push({ k: 'bomb', x, z: .6, fx: b.x, fz: b.z, y0: 7, t: -Math.max(0, d - 1.1), T: Math.min(d, 1.1), h: 9, r: 1.15, own: 0, bite: bite(1, .08) }); } if (b.n % 2 === 0) adds(3 + L * .25, 0, 'riot'); }
  if (b.k === 8) { b.cd = 1.5 * rageK; b.act = 'leap'; b.w = 0; b.hit = 0; b.from = null; ring(run.x, { r: 1.7, d: 1.3 }); b.mark = haz[haz.length - 1]; swing(b, 1.9, () => { }); snd('roar'); }
  if (b.k === 9) { b.cd = 2.9 * rageK; const xs = [run.x, ...[-3.6, -1.2, 1.2, 3.6].filter(x => Math.abs(x - run.x) > 2).sort(() => rnd() - .5).slice(0, 1 + (b.n % 2) + Math.min(1, b.cyc))]; swing(b, 1, () => { xs.forEach((x, i) => { const d = 1.05 + i * .12; ring(x, { r: 1.35, d, c: 'gold' }); thrown.push({ k: 'gold', x: clamp(x, -4.3, 4.3), z: .6, fx: b.x, fz: b.z + 1, y0: 4, t: 0, T: d, h: 6, r: 1.35, own: 0, bite: bite(1, .10) }); }); }); if (b.n % 3 === 2) adds(3 + L * .25, 0, 'riot'); }
}
/* loops per second that keep the planted foot still on the road. A clip never runs faster than 2.6 times its natural speed */
function stepRate(id, clip, speed, s) { const c = clipOf(id, clip); return c ? clamp(speed / (c[3] * s), -2.6 / c[2], 2.6 / c[2]) : speed * .5; }
/* picks the boss move that fits what it is doing, and blends from the last one */
function bossMove(b, dt, dx) {
  const id = b.B.id, a = b.an || (b.an = { c: 'run', t: 0 }); let c = 'idle', t = null, d = dt / 3, fade = .22; b.vx = (b.vx || 0) + (dx / Math.max(dt, .001) - (b.vx || 0)) * Math.min(1, dt * 10);
  if (!b.arrived) { c = 'run'; d = stepRate(id, c, b.big ? 21 : 24, b.s) * dt; }
  else if (b.act === 'charge') { if (b.w > 0) { c = 'atk'; const k = clamp(1 - b.w / 1.05, 0, 1); t = .5 * k * (2 - k); } else { c = 'run'; d = stepRate(id, c, 26, b.s) * dt; fade = .15; } }
  else if (b.act === 'back') { c = 'run'; d = stepRate(id, c, -9, b.s) * dt; }
  else if (b.act === 'leap') { const w = b.w; if (w < .55) { c = 'atk'; t = w / .55 * .29; } else if (w < 1.3) { c = 'atk'; t = .29 + (w - .55) / .75 * .38; } else if (w < 2.1) { c = 'atk'; t = .69 + (w - 1.3) / .8 * .31; } else if (w < 2.6) { c = 'stun'; d = dt / 1.5; } else { c = 'atk'; t = .29 + (w - 2.6) / .6 * .38; fade = .15; } }
  else if (b.atk > 0) { c = 'atk'; t = b.act === 'slam' ? b.atk < .62 ? .5 + b.atk / .62 * .12 : b.atk : b.atk; fade = b.act === 'slam' ? .1 : .16; }
  else if (b.stun > 0) { c = 'stun'; d = dt / 1.5; }
  else if (Math.abs(b.vx) > (a.c === 'walk' ? .12 : .3)) { c = 'walk'; const q = clipOf(id, c); d = q ? dx / (q[3] * b.s) : 0; }
  if (c !== a.c) { b.was = { c: a.c, t: a.t }; b.mix = 1; b.fade = fade; b.an = { c, t: t === null ? 0 : t }; } else if (t === null) a.t += d; else a.t = t;
  b.mix = Math.max(0, (b.mix || 0) - dt / (b.fade || .2)); b.ry = (b.ry || 0) + (clamp((run.x - b.x) * .06, -.4, .4) - (b.ry || 0)) * Math.min(1, dt * 6);
}
function swing(b, dur, go) { b.atk = .001; b.dur = dur; b.fired = 0; b.go = go; }
function adds(n, runners, kind) { const hp = toughHp(run.L, .7); for (let i = 0; i < n && zs.length < 260; i++) zAdd(kind || (rnd() < runners ? 'runner' : 'walker'), rnd(-4.5, 4.5), rnd() < .5 && boss ? boss.z - rnd(1, 9) : rnd(-32, -20), hp, true); }
function hitBoss(d, x = 0, b = boss) {
  if (!b || b.hp <= 0) return; if (b.guard) { d *= .1; if (rnd() < .3) { FX.sparks(x, rnd(1, 3.4), b.z + 1.6, 2, .5, .8, 1, 5); snd('clank'); } } else { b.fl = .05; if (rnd() < .35) FX.blood(clamp(x, b.x - 1, b.x + 1), rnd(.6, 1.6) * b.s, b.z + .8, 1, b.big ? 2.4 : 1.4); }
  if (b.stun > 0) d *= 1.6; b.hp -= d; if (b.hp <= 0) bossDie(b);
}
function bossDie(b = boss) {
  const first = !!boss2; if (!demo) see('b-' + b.B.id);
  if (first) { boss = b === boss ? boss2 : boss; boss2 = null; boss.duo = 0; boss.off = 0; shake = .8; banner(b.B.name + ' is down', 'One more', 'good', 1.6); for (let i = 0; i < 4; i++) FX.boom(b.x + rnd(-1.5, 1.5), rnd(.5, 3), b.z + rnd(-1, 1), rnd(1, 1.6)); corpse(b.B.id, 'die', b.x, b.z, b.ry || 0, b.s, { l: 4, y: b.y, from: b.an ? b.an.c : 'idle', ph: b.an ? b.an.t : 0, once: !!b.an && b.an.c === 'atk', slow: 1.15 }); for (let i = 0; i < 24; i++) addCoin(b.x + rnd(-1.5, 1.5), rnd(1, 3), b.z + rnd(-1, 1), coinValue(run.L) * 1.4); snd('boom', .8); snd('roar'); return; }
  if (!demo) { if (!run.bossLost) gain('clean'); if (run.odd === 'twins') gain('twins'); if (b.big && !run.called) gain('giant'); if (b.k === 0 && run.pistol && !run.gun) gain('pistol'); }
  boss = null; haz = []; thrown = thrown.filter(t => t.own !== 0); shake = 1.2; slow = .9; for (let i = 0; i < 6; i++) FX.boom(b.x + rnd(-1.5, 1.5), rnd(.5, 3), b.z + rnd(-1, 1), rnd(1, 1.8)); FX.decal(FX.C.blood, b.x, b.z, 8, .13, .005, .005, .9, 30);
  if (b.big) for (let i = 0; i < 8; i++) FX.boom(b.x + rnd(-3, 3), rnd(1, 8), b.z + rnd(-2, 2), rnd(1.6, 2.6)); corpse(b.B.id, 'die', b.x, b.z, b.ry || 0, b.s, { l: 6, y: b.y, from: b.an ? b.an.c : 'idle', ph: b.an ? b.an.t : 0, once: !!b.an && b.an.c === 'atk', slow: b.big ? 1.5 : 1.15 }); for (let i = 0; i < (b.big ? 90 : 34); i++) addCoin(b.x + rnd(-1.5, 1.5) * (b.big ? 2 : 1), rnd(1, 3), b.z + rnd(-1, 1), coinValue(run.L) * (b.big ? 3 : 1.4)); run.calm = 1; for (const z of zs) if (!z.dead) kill(z, 1.3); snd('boom', .8); snd('roar'); end(true);
}
function end(win) { if (run.ended) return; run.ended = .001; run.win = win; run.rage = 0; snd(win ? 'win' : 'lose'); }

/* ---------- autopilot: plays behind the title screen and in the balance tests ---------- */
function pilot() {
  const Rq = radius(), wv = haz.filter(h => h.k === 'wave' && h.t < h.d + h.life).sort((a, b) => a.d - a.t - b.d + b.t)[0]; if (wv) return wv.x;
  for (const h of haz) { if (h.t > h.d + (h.life || 0)) continue; const w = (h.k === 'ring' ? h.r : h.w) + Rq * .3 + .5; if (Math.abs(h.x - run.x) < w) { const all = haz.filter(q => q.t < q.d + (q.life || 0)), free = [-4.2, -3, -1.9, -.6, 0, .6, 1.9, 3, 4.2].filter(x => all.every(q => Math.abs(q.x - x) > (q.k === 'ring' ? q.r : q.w) + .55)).sort((a, b) => Math.abs(a - run.x) - Math.abs(b - run.x)); if (free.length) return free[0]; } }
  const val = g => ({ add: g.v + 9, mul: run.n + 9, half: -run.n / 2, gun: run.n * .3 * g.v + 9, shield: g.v * .6 + 5, coins: 8, luck: run.n * .3 + 9, trade: run.n * .15 + 5 })[g.kind] ?? run.n * g.v / 100 + 9; let best = null, want = null;
  for (const t of things) if (t.t === 'gate' && !t.dead && t.z > -30 && t.z < 1 && (!best || t.z > best.z + 1 || Math.abs(t.z - best.z) < 1 && val(t) > val(best))) best = t;
  let zx = 0, zw = 0; for (const z of zs) if (z.z > -20 && z.z < 0) { const w = 1 / (4 - z.z) * (z.t === 'brute' ? 3 : 1); zx += z.x * w; zw += w; }
  if (zw > .9 && !(best && best.z > -9)) want = zx / zw; if (want === null && best) want = best.x;
  if (want === null) { const c = things.find(t => t.t === 'crate' && !t.dead && t.z > -38 && t.z < -1.5 && !(t.pair && !t.pair.dead && t.pair.what === 'gun' && t.what === 'gun' && score(t.pair) > score(t))); if (c) want = c.x; }
  for (const t of things) if (t.t === 'crate' && !t.dead && t.z > -5 && Math.abs(t.x - run.x) < 1.6 + Rq * .6) want = t.pair && !t.pair.dead ? 0 : t.x > 0 ? -2 : 2;
  if (want === null) { const p = things.find(t => t.t === 'pickup' && t.z > -25) || coins.find(c => c.z > -14 && c.z < 0); if (p) want = p.x; } return want === null ? boss ? boss.x : 0 : want;
}
const score = c => tier(c.v[0]) + c.v[1] * 1.2;

/* ---------- shooting ---------- */
/* the gravity gun leaves wells on the road that drag zombies together and grind them down */
/* a sawblade jumps from the zombie it just cut to the next one ahead */
function ricochet(b, z) { let n = null, nd = 40; for (const q of zs) { if (q.dead || q === z || q.z > z.z + .5 || q.z < z.z - 6 || b.seen.includes(q)) continue; const d = (q.x - z.x) ** 2 + (q.z - z.z) ** 2; if (d < nd) { nd = d; n = q; } } if (n) b.vx = clamp((n.x - b.x) / Math.max(.6, b.z - n.z) * b.sp, -26, 26); FX.sparks(b.x, 1.1, b.z, 1, 1, .85, .5, 5); }
const WIDE = { saw: .34, rang: .42, bee: .3 }; // how far past its middle a projectile reaches sideways
function openWell(x, z, d) { const w = wells.find(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 7) || (wells.length < 6 ? (wells.push({ x, z, d: 0, l: 0, tick: 0, ph: rnd(6) }), wells[wells.length - 1]) : wells[wells.length - 1]); w.d += d; w.l = .9; }
function wellStep(w, dt, sc) {
  w.l -= dt; w.z += sc; w.ph += dt * 7; w.tick -= dt; const hit = w.tick < 0, k = hit ? w.d * .22 : 0; if (hit) { w.tick = .1; w.d -= k; } if (w.l <= 0 || w.z > -1) w.dead = 1;
  for (const z of zs) { if (z.dead || z.rise > 0) continue; const dx = w.x - z.x, dz = w.z - z.z, D = dx * dx + dz * dz; if (D > 16) continue; const p = Math.min(1, dt * (TYPES[z.t].hp > 4 ? 2 : 5)); z.x += dx * p; z.z += dz * p; if (hit && D < 7) hitZ(z, k, 1, w.x); }
  if (hit) for (const b of foes()) if (Math.hypot(b.x - w.x, b.z - w.z) < 3.4) hitBoss(k, w.x, b);
  if (rnd() < .7) { const a = rnd(6.28), r = rnd(1.4, 2.6); FX.p({ c: FX.C.glow, x: w.x + Math.cos(a) * r, y: rnd(.3, 2), z: w.z + Math.sin(a) * r, vx: -Math.cos(a) * r * 3, vz: -Math.sin(a) * r * 3, s: rnd(.15, .4), s2: .05, l: .3, r: .7, g: .35, b: 1 }); }
}
/* the special guns that need more than a straight bullet */
const HUES = [[1, .2, .5], [1, .75, .15], [.3, 1, .45], [.2, .8, 1], [.7, .35, 1]]; let waveId = 0;
/* extra fields a projectile starts with */
function launch(g, x, i) {
  if (g.kind === 'rang') return { vx: rnd(-5, 5), x0: x }; if (g.kind === 'party') return { hue: pick(HUES) }; if (g.kind === 'bass') return { id: ++waveId, vx: 0, w: 1.3, x: clamp(x, run.x - .8, run.x + .8) };
  if (g.kind === 'bee') { const t = things.find(t => !t.dead && !t.fade && (t.t === 'crate' || t.t === 'barrel') && t.z < 0 && t.z > -26 && Math.abs(t.x - x) < t.hw); return { life: 2.4, ph: rnd(6), vx: rnd(-9, 9), aim: t && rnd() < .7 ? t : null }; }
}
/* a ray that sweeps over the road and goes through everything up to the first crate or gate */
function discoRay(g, d, gr, x, y, z) {
  const i = run.ray = ((run.ray || 0) + 1) % HUES.length, k = Math.sin(time * 2.6 + i * 1.257) * .24; let end = -38, stop = null; const at = q => x + k * (z - q);
  for (const t of things) if (!t.dead && !t.fade && t.t !== 'pickup' && t.z < z && t.z > end && Math.abs(at(t.z) - t.x) < t.hw) { end = t.z; stop = t; }
  for (const b of foes()) if (b.z > end && b.z < z && Math.abs(at(b.z) - b.x) < Math.max(1.5, b.s * .6)) { end = b.z; stop = null; hitBoss(d * 1.5, at(b.z), b); }
  for (const q of zs) if (!q.dead && q.z < z && q.z > end && Math.abs(at(q.z) - q.x) < .42 * q.s + .2) gunHit(q, d, 1.2, at(q.z));
  if (stop) hitThing(stop, d * 1.6, at(end), end, gr * 1.6); FX.p({ c: FX.C.star, x: at(end), y: 1.1, z: end, s: 1.1, s2: .3, l: .12, r: HUES[i][0], g: HUES[i][1], b: HUES[i][2] }); beams.push({ k: 'ray', x, y, z, x2: at(end), y2: 1.1, z2: end, l: .3, L: .3, c: HUES[i] });
}
/* a tornado walks up the road, keeps the zombies it catches and stays with a boss */
function addTwist(x, z, d, gr) { if (twists.length < 4) twists.push({ x, z, d, gr, l: 3, tick: 0, ph: rnd(6), sw: rnd(6), x0: x }); else twists[twists.length - 1].d += d; }
function twistStep(w, dt, sc) {
  w.l -= dt; w.ph += dt * 9; w.sw += dt * 2.2; const o = foes().find(b => Math.hypot(b.x - w.x, b.z - w.z) < 2.6); if (o) w.x += clamp(o.x - w.x, -1, 1) * dt * 4; else { w.z += sc - (11 + SPEED) * dt; w.x += Math.cos(w.sw) * 2.6 * dt; }
  if (w.l <= 0 || w.z < -40) w.dead = 1; const hit = (w.tick -= dt) < 0, k = w.d * .065; if (hit) w.tick = .1;
  for (const z of zs) { if (z.dead || z.rise > 0) continue; const dx = w.x - z.x, dz = w.z - z.z, D = dx * dx + dz * dz; if (D > 5) continue; const heavy = TYPES[z.t].hp > 4 ? .35 : 1; z.z -= 11 * heavy * dt; z.x += (dx * 3 + Math.cos(w.ph + z.ph * 6) * 5) * heavy * dt; z.ry += dt * 9 * heavy; if (hit) hitZ(z, k, 1.6, w.x); }
  if (hit) { if (o) hitBoss(k * 1.3, w.x, o); for (const t of things) if (!t.dead && !t.fade && t.t !== 'pickup' && Math.abs(t.z - w.z) < 2 && Math.abs(t.x - w.x) < t.hw + .6) { hitThing(t, w.d * .5, w.x, t.z, w.gr * .5); if (t.t === 'crate' && !t.dead) { w.z = t.z + .6; w.l += .05; } } }
  if (rnd() < .5) FX.smoke(w.x + rnd(-1, 1), .2, w.z, .5, .6, .5, .3);
}
/* a bee picks the nearest zombie it has not stung yet and turns towards it */
function beeStep(b, dt) {
  b.life -= dt; b.ph += dt * 30; if (b.life < 0) { b.dead = 1; return; } let q = b.aim; if (q && (q.dead || q.fade || b.seen && b.seen.includes(q))) q = b.aim = null;
  if (!q) { let bd = 1e9; for (let i = 0; i < 9 && zs.length; i++) { const c = zs[Math.random() * zs.length | 0]; if (c.dead || c.rise > 0 || c.z > 0 || b.seen && b.seen.includes(c)) continue; const D = (c.x - b.x) ** 2 * 2 + (c.z - b.z) ** 2; if (D < bd && D < 700) { bd = D; q = c; } } if (!q && boss) q = bossAt(b.x); b.aim = q; }
  if (q) { const dx = q.x - b.x, dz = q.z - b.z, D = Math.hypot(dx, dz) + .01, k = Math.min(1, dt * 9); b.vx += (dx / D * 24 - b.vx) * k; b.sp += (-dz / D * 24 - b.sp) * k; }
}
/* a wall of sound: hits everything in its width once and shoves it back up the road */
function bassStep(b, dt) {
  const z0 = b.z; b.z -= b.sp * dt; b.w = Math.min(3.4, b.w + dt * 2.2); if (b.z < -RANGE) { b.dead = 1; return; }
  for (const z of zs) if (!z.dead && z.wv !== b.id && z.rise <= 0 && z.z < z0 + .5 && z.z > b.z - .5 && Math.abs(z.x - b.x) < b.w) { z.wv = b.id; gunHit(z, b.d * .36, 1.5, b.x); if (!z.dead) z.z -= TYPES[z.t].hp > 4 ? .3 : .8; }
  for (const t of things) if (!t.dead && !t.fade && t.t !== 'pickup' && t.wv !== b.id && t.z < z0 + .5 && t.z > b.z - .5 && Math.abs(t.x - b.x) < t.hw + .4) { t.wv = b.id; hitThing(t, b.d, t.x, t.z, b.gr); }
  for (const o of foes()) if (o.wv !== b.id && o.z > b.z - 1 && o.z < z0 + 1 && Math.abs(o.x - b.x) < b.w + o.s * .4) { o.wv = b.id; hitBoss(b.d, o.x, o); }
}
/* a firework bursts into coloured sparks that hit whatever they meet */
function partyBurst(x, z, d, c) {
  for (let i = 0; i < 7 && bul.length < 600; i++) { const a = i / 7 * 6.283 + rnd(.8); bul.push({ x, z, y: 1.2, fall: 0, vx: Math.cos(a) * 17, sp: Math.sin(a) * 15 + 5, d: d * .3, p: 1, g: 15, seen: null, gr: 0, spark: 1, life: .3, hue: c }); }
  for (let i = 0; i < 16 * quality; i++) { const a = rnd(6.28), v = rnd(4, 9), h = rnd() < .3 ? [1, 1, .8] : c; FX.p({ c: FX.C.streak, x, y: 1.6, z, vx: Math.cos(a) * v, vy: rnd(2, 9), vz: Math.sin(a) * v, gy: -11, s: .12, stretch: .07, l: rnd(.4, .8), r: h[0], g: h[1], b: h[2] }); } FX.p({ c: FX.C.star, x, y: 1.6, z, s: 3, s2: 5, l: .14, r: c[0], g: c[1], b: c[2] });
}
/* the mini nuke: one huge blast and a mushroom cloud */
function nukeBlast(x, z, d) {
  explode(x, z, GUNS[20].splash, d, 1.9); FX.p({ c: FX.C.glow, x, y: 1.5, z, s: 15, s2: 9, l: .28, r: 1, g: .9, b: .6 }); FX.p({ c: FX.C.ring, m: 1, x, y: .1, z, s: 2, s2: 16, l: .5, r: 1, g: .8, b: .45 });
  for (let i = 0; i < 9; i++) FX.p({ c: FX.C.fire, x: x + rnd(-.4, .4), y: .5 + i * .45, z, vy: 4.5, drag: 1.6, s: .9, s2: 1.7, l: rnd(.5, .9), r: 1, g: .5, b: .12, a: .8 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; FX.p({ c: i % 2 ? FX.C.fire : FX.C.smoke, add: i % 2, x: x + Math.cos(a) * .8, y: 4, z: z + Math.sin(a) * .5, vx: Math.cos(a) * 2, vy: 2.6, vz: Math.sin(a), drag: 1.3, s: 1.3, s2: 2.7, l: rnd(.7, 1.1), r: i % 2 ? 1 : .2, g: i % 2 ? .42 : .15, b: i % 2 ? .1 : .13, a: .75 }); }
}
function shoot(dt) {
  const g = G0(), sh = Math.min(run.n, g.sh || SHOOTERS); if (!sh) return; const d = g.dmg * mult() * run.n / sh, gr = (2 + run.L * .15) / (sh * rate() * (g.n || 1));
  if (g.kind === 'flame') {
    run.fire += dt; const Rq = radius(); for (let i = 0; i < Math.min(5, 1 + sh / 6) * (g.ice ? 1.4 : 1) * quality; i++) { const m = men[Math.random() * Math.min(men.length, 26) | 0]; if (!m) break; m.rec = .4; if (g.ice) { FX.p({ c: rnd() < .35 ? FX.C.star : FX.C.glow, x: m.x + .1, y: 1.25 + run.lift, z: m.z - 1.4, vx: rnd(-1.9, 1.9), vy: rnd(-.7, .9) - run.lift * 2, vz: -rnd(30, 40) * run.m.reach, drag: 1.1, s: .3, s2: rnd(1.4, 2.4), l: rnd(.4, .64), r: .3, g: .72, b: 1, a: .5, vr: rnd(-4, 4) }); continue; } FX.p({ c: FX.C.fire, x: m.x + .1, y: 1.25 + run.lift, z: m.z - 1.4, vx: rnd(-1.6, 1.6), vy: rnd(-.6, 1) - run.lift * 2, vz: -rnd(26, 34) * run.m.reach, drag: 1.1, s: .3, s2: rnd(1.6, 2.6), l: rnd(.4, .62), r: 1, g: rnd(.3, .55), b: .07, a: .5, vr: rnd(-3, 3) }); }
    while (run.fire > .1) { run.fire -= .1; snd('shot', run.gun); const tot = run.n * g.dmg * rate() * mult() * .1, reach = g.range * run.m.reach; let first = -reach, hitT = null; for (const t of things) if (!t.dead && t.t !== 'pickup' && t.z < 0 && t.z > first && Math.abs(t.x - run.x) < t.hw + Rq * .6) { first = t.z; hitT = t; } if (hitT) hitThing(hitT, tot, hitT.x, hitT.z, .3 + run.L * .03); const near = zs.filter(z => !z.dead && z.z > first - (hitT && hitT.t === 'gate' ? 0 : 6) && z.z > -reach && z.z < 1 && Math.abs(z.x - run.x) < Rq + .5 - z.z * .13), k = tot / (1 + near.length * .16); for (const z of near) { if (g.ice) z.frost = z.chill = 1.6; gunHit(z, k, 1, run.x); } const bs = foes().filter(b => b.z > -reach && Math.abs(b.x - run.x) < Rq + 3); for (const b of bs) hitBoss(tot / bs.length, b.x, b); }
    return;
  }
  run.fire += sh * rate() * dt; let guard = 0;
  while (run.fire >= 1 && guard++ < 60) {
    run.fire--; const m = men[(run.who += 7) % Math.min(men.length, 50)]; if (!m) break; m.rec = 1; const mx = m.x + .1, mz = m.z - .3 - g.mz, my = 1.28 + run.lift, c = run.gc || (run.gc = {}); const q = c[run.gun] || (c[run.gun] = lin(g.col));
    if (g.fl && rnd() < .8 * quality) FX.flash(mx, my, mz - .1, g.fl * rnd(.7, 1.2), q.r, q.g, q.b); run.light = 1;
    if (g.kind === 'bullet' && run.gun !== 2 ? rnd() < .5 : rnd() < .3) FX.p({ c: FX.C.streak, x: mx, y: my, z: m.z - .4, vx: rnd(1.5, 3), vy: rnd(2, 3.5), vz: rnd(.5, 2), gy: -12, s: .06, stretch: .035, l: .5, r: 1, g: .62, b: .2, a: .9 });
    if (g.kind === 'chain') { let from = { x: mx, y: my, z: mz }, cur = null, seen = [], bd = 1e9; const t0 = things.find(t => !t.dead && t.t !== 'pickup' && t.z < 0 && t.z > -24 && Math.abs(t.x - mx) < t.hw);
      for (const z of zs) if (!z.dead && z.z < 0 && z.z > -30 && Math.abs(z.x - mx) < 3) { const D = -z.z + Math.abs(z.x - mx) * 2; if (D < bd) { bd = D; cur = z; } } snd('shot', run.gun);
      if (t0 && (!cur || t0.z > cur.z)) { beams.push({ k: 'bolt', x: mx, y: my, z: mz, x2: t0.x + rnd(-.6, .6), y2: 1, z2: t0.z, l: .1, L: .1 }); hitThing(t0, d, t0.x, t0.z, gr); continue; }
      if (!cur && boss) { const b = bossAt(mx); beams.push({ k: 'bolt', x: mx, y: my, z: mz, x2: b.x + rnd(-.6, .6), y2: rnd(1.5, 3.5), z2: b.z + 1, l: .1, L: .1 }); hitBoss(d * 1.1, b.x, b); continue; }
      if (!cur) { beams.push({ k: 'bolt', x: mx, y: my, z: mz, x2: mx + rnd(-1.5, 1.5), y2: rnd(.2, 2), z2: mz - rnd(5, 9), l: .08, L: .08 }); continue; }
      let D = d; for (let k = 0; k < g.chain && cur; k++) { beams.push({ k: 'bolt', x: from.x, y: from.y, z: from.z, x2: cur.x, y2: 1.1, z2: cur.z, l: .12, L: .12 }); FX.p({ c: FX.C.glow, x: cur.x, y: 1.1, z: cur.z, s: 1.3, l: .1, r: .6, g: .4, b: 1 }); gunHit(cur, D, 1, from.x); D *= .85; seen.push(cur); from = { x: cur.x, y: 1.1, z: cur.z }; let nb = null, nd = 14; for (const z of zs) { if (z.dead || seen.includes(z)) continue; const e = (z.x - from.x) ** 2 + (z.z - from.z) ** 2; if (e < nd) { nd = e; nb = z; } } cur = nb; } continue; }
    if (g.kind === 'sky') { // a beam from orbit on whatever is ahead of the squad
      snd('shot', run.gun); const t0 = things.find(t => !t.dead && !t.fade && t.t !== 'pickup' && t.z < 0 && t.z > -26 && Math.abs(t.x - mx) < t.hw); let cur = null;
      for (let i = 0; i < 12 && zs.length; i++) { const z = pick(zs); if (!z.dead && z.rise <= 0 && z.z < -1 && z.z > -36 && Math.abs(z.x - run.x) < 3 && (!cur || z.z > cur.z)) cur = z; }
      const o = t0 && (!cur || t0.z > cur.z) ? t0 : boss && (!cur || rnd() < .6) ? bossAt(mx) : cur, x = o ? o.x + (o === cur ? 0 : rnd(-.6, .6)) : mx + rnd(-1.5, 1.5), z1 = o ? o.z + (o === cur ? 0 : .6) : -rnd(12, 26);
      beams.push({ k: 'sky', x, y: 0, z: z1, x2: x, y2: 0, z2: z1, l: .26, L: .26 }); FX.sparks(x, .4, z1, 2, 1, .6, .35, 5); if (rnd() < .3) FX.decal(FX.C.scorch, x, z1, 1.8, .03, .02, .02, .8);
      if (o === t0 && o) hitThing(t0, d, x, t0.z, gr); else if (o && o.B) hitBoss(d, x, o); else if (o) for (const z of zs) if (!z.dead && (z.x - x) ** 2 + (z.z - z1) ** 2 < g.splash ** 2) gunHit(z, d, 1.4, x); continue; }
    if (g.kind === 'beam') { let zEnd = -RANGE - 4; let stop = null; for (const t of things) if (!t.dead && t.t !== 'pickup' && t.z < mz && t.z > zEnd && Math.abs(t.x - mx) < t.hw) { zEnd = t.z; stop = t; } for (const z of zs) if (!z.dead && z.z < mz && z.z > zEnd && Math.abs(z.x - mx) < .42 * z.s + .22) gunHit(z, d, 1.4, mx); for (const b of foes()) if (b.z > zEnd && Math.abs(b.x - mx) < Math.max(1.25, b.s * .5)) { zEnd = Math.max(zEnd, b.z); hitBoss(d, mx, b); } if (stop) hitThing(stop, d, mx, stop.z, gr); beams.push({ k: 'rail', x: mx, y: my, z: mz, x2: mx, y2: 1.2, z2: zEnd, l: .22, L: .22 }); snd('shot', run.gun); shake = Math.max(shake, .05); continue; }
    if (g.kind === 'disco') { discoRay(g, d, gr, mx, my, mz); snd('shot', run.gun); continue; }
    if (g.kind === 'twist') { addTwist(mx, mz - 1, d, gr); snd('shot', run.gun); continue; }
    for (let i = 0; i < (g.n || 1) && bul.length < 640; i++) { const a = g.n ? (i - (g.n - 1) / 2) * g.spread * .5 + rnd(-.03, .03) : rnd(-1, 1) * (g.spread || 0); bul.push({ x: mx, z: mz, y: my, fall: run.lift * 2.4, vx: a * 46, sp: g.sp || 46, d, p: (g.pierce || 0) + (g.splash || g.kind === 'void' ? 0 : run.m.pierce), g: run.gun, seen: null, gr, ...launch(g, mx, i) }); } snd('shot', run.gun);
  }
}

/* ---------- helpers that come from leaders and perks ---------- */
const drones = () => run.up.drone + (run.m.drone ? 2 + Math.floor(run.L / 4) : 0), droneCount = () => Math.min(4, Math.ceil(run.up.drone / 3) + (run.m.drone ? 1 : 0));
const helpHp = p => zombieHp(run.L, p) / late(run.L); // like the other helpers, these fall behind from level 28
const bladeAt = (i, n, R0) => { const a = run.spin + i / n * 6.283; return [run.x + Math.cos(a) * R0, .6 + Math.sin(a) * R0]; };
function perkStep(dt, v, Rq) {
  const M = run.m;
  if (M.nade && (run.tPocket -= dt) < 0) { const c = densest(); if (c) { run.tPocket = 5 / M.nade; thrown.push({ k: 'nade', x: c.x, z: Math.min(-3, c.z + (c.B ? 1 : v * .6)), fx: run.x, fz: 0, y0: 1.4, t: 0, T: .75, h: 4, d: helpHp(.6) * 4 + dps() * .12, hops: M.bouncy ? 2 : 0 }); } else run.tPocket = .3; }
  if (M.head && (run.tHead -= dt) < 0) { let c = null; for (const z of zs) if (!z.dead && z.z > -44 && z.z < -1 && (!c || z.hp > c.hp)) c = z; c = c || (boss && boss.arrived ? boss : null); if (c) {
    run.tHead = 3 / M.head; const y = (c.B ? 1.7 : 1.6) * c.s; beams.push({ k: 'rail', x: run.x, y: 1.6 + run.lift, z: -.6, x2: c.x, y2: y, z2: c.z, l: .25, L: .25 }); FX.sparks(c.x, y, c.z, 6, 1, .3, .3, 6); snd('shot', 9); if (c.B) hitBoss(dps() * .5, c.x, c); else { if (M.bounty) for (let i = 0; i < 6; i++) addCoin(c.x, 1, c.z, coinValue(run.L)); kill(c, 1.5, run.x); } } else run.tHead = .3; }
  if (M.storm && (run.tStorm -= dt) < 0) { const near = zs.filter(z => !z.dead && z.z > -38 && z.z < -1); if (near.length || boss && boss.arrived) { run.tStorm = 2.6 / M.storm;
    for (let i = 0; i < (M.super ? 4 : 1); i++) { const c = near.length ? pick(near) : bossAt(run.x); beams.push({ k: 'bolt', x: c.x + rnd(-2, 2), y: 16, z: c.z - 2, x2: c.x, y2: .4, z2: c.z, l: .2, L: .2 }); FX.p({ c: FX.C.glow, x: c.x, y: .6, z: c.z, s: 5, s2: 2, l: .18, r: .6, g: .5, b: 1 }); FX.decal(FX.C.scorch, c.x, c.z, 2.4, .03, .02, .05, .8); if (c.B) hitBoss(dps() * .4, c.x, c); else for (const z of near) if (!z.dead && (z.x - c.x) ** 2 + (z.z - c.z) ** 2 < 4) { if (M.super) z.chill = 2.5; hitZ(z, helpHp(.7) * 6 + dps() * .1, 1.5, c.x); } if (!near.length) break; } snd('zap'); shake = Math.max(shake, .12); } else run.tStorm = .3; }
  if (M.blades && !aloft()) { const n = M.blades + 1, R0 = Rq + 1.2, w = M.wheel ? 1.25 : .85; run.spin += dt * 4.2; for (let i = 0; i < n; i++) { const [x, z] = bladeAt(i, n, R0); for (const q of zs) if (!q.dead && q.z > -9 && (q.cut || 0) < time && (q.x - x) ** 2 + (q.z - z) ** 2 < w * w) { q.cut = time + .25; if (M.wheel) q.burn = 2; hitZ(q, helpHp(.6) * 2.4 + dps() * .05, 1.2, run.x); } } }
}

/* ---------- one step ---------- */
function step(dt) {
  time += dt; const g = G0(), stop = !!boss || run.ended, v = stop ? 0 : SPEED; if (slow > 0) { slow -= dt; dt *= .45; }
  if (run.ended) run.ended += dt; else { run.dist += v * dt; while (run.ev.length && run.ev[0].d - run.dist < SPAWN) { const e = run.ev.shift(); roll(run.seed && run.seed + '/' + e.i, () => e.f(-(e.d - run.dist))); } }
  const sc = v * dt; World.step(sc, dt);
  if (demo) aim = pilot(); else if (keys.l || keys.r) aim = clamp(run.x + (keys.r - keys.l) * 2, -4.4, 4.4);
  const ox = run.x; run.x += clamp((clamp(aim, -4.4, 4.4) - run.x) * Math.min(1, dt * 14), -15 * dt, 15 * dt); run.vx = (run.x - ox) / dt; run.rage = Math.max(0, run.rage - dt); run.light = Math.max(0, (run.light || 0) - dt * 14); if ((run.comboT -= dt) < 0) run.combo = 0;
  /* formation: a sunflower spiral, squeezed at the edges of the road */
  const sp = men.length > 45 ? .345 : mix(.45, .345, men.length / 45); let lo = -4.9, hi = 4.9; for (const [k, w] of [[run.robot, 1.25], [run.tank, 1.45]]) if (k && k.land && !k.back) { if (k.side < 0) lo = Math.max(lo, k.x + w); else hi = Math.min(hi, k.x - w); }
  const R1 = sp * Math.sqrt(men.length + .3), q = clamp((hi - lo) / 2 / Math.max(.1, R1), .55, 1), mid = clamp(run.x, Math.min(lo + R1 * q, (lo + hi) / 2), Math.max(hi - R1 * q, (lo + hi) / 2)); // between the machines the circle becomes an oval
  men.forEach((m, i) => { const a = i * 2.39996, r = sp * Math.sqrt(i + .3), tx = clamp((q < 1 ? mid : run.x) + Math.cos(a) * r * q, lo, hi), tz = Math.sin(a) * r / Math.max(.75, q) + .6, k = Math.min(1, dt * 9), px = m.x; m.x += (tx - m.x) * k; m.z += (tz - m.z) * k; m.lx += ((m.x - px) / dt - m.lx) * Math.min(1, dt * 10); m.ph += dt * 1.5; m.pop = Math.min(1, m.pop + dt * 5); m.rec = Math.max(0, m.rec - dt * 11); });
  const Rq = radius(); if (!run.ended && run.dist > 1) shoot(dt);
  /* helpers you bought */
  if (!run.ended) {
    if (run.up.medic && (run.tMedic -= dt) < 0) { run.tMedic = medicEvery(run.up.medic); if (run.n < run.peak) { recruit(1); pop('+1', run.x, 2.4, 0, 'good'); } }
    if (run.up.nade && (run.tNade -= dt) < 0) { const c = densest(); if (c) { run.tNade = nadeEvery(run.up.nade); thrown.push({ k: 'nade', x: c.x, z: Math.min(-3, c.z + (c === boss ? 1 : v * .6)), fx: run.x, fz: 0, y0: 1.4, t: 0, T: .75, h: 4, d: zombieHp(run.L, .6) / late(run.L) * (2 + run.up.nade * .7) }); } else run.tNade = .3; }
    if (run.ice > 0) run.ice = Math.max(0, run.ice - dt);
    if (run.rain > 0) { run.rain = Math.max(0, run.rain - dt); if ((run.tRain -= dt) < 0) { run.tRain = .28; const c = pick(zs.filter(z => !z.dead && z.z > -34 && z.z < -4)) || boss; if (c) thrown.push({ k: 'nade', x: c.x, z: Math.min(-3, c.z + (c === boss ? 1 : v * .6)), fx: run.x + rnd(-1, 1), fz: 0, y0: 1.4, t: 0, T: .7, h: 4.5, d: zombieHp(run.L, .6) * 5 }); } }
    perkStep(dt, v, Rq);
    if (drones() && (run.tDrone -= dt) < 0) { run.tDrone = .16; const n = droneCount(), i = run.dk = ((run.dk || 0) + 1) % n, P = dronePos(i), q = target(P.x, P.z, 32); if (q) { beams.push({ k: 'shot', x: P.x, y: P.y - .15, z: P.z - .5, x2: q.x, y2: 1.2, z2: q.z, l: .05, L: .05 }); FX.flash(P.x, P.y - .15, P.z - .6, .5, 1, .7, .4); hurtAny(q, (hardness(run.L) * (1.2 + drones() * .7) + dps() * .012 * drones()) * .16, P.x); } }
  }
  if (run.robot) robotStep(run.robot, dt, v); if (run.tank) tankStep(run.tank, dt, v);
  /* the helicopters: up for ten seconds, then down again with a bang that clears the landing spot */
  if (run.rumble > 0) { run.rumble -= dt; if (!run.ended) shake = Math.max(shake, .16); }
  const was = aloft(); if (run.heli > 0) { run.heli = Math.max(0, run.heli - dt); run.lift += (3.3 - run.lift) * Math.min(1, dt * 4); } else if (run.lift > 0) run.lift = Math.max(0, run.lift - dt * 5);
  if (was && !aloft()) { for (const z of zs) if (!z.dead && Math.hypot(z.x - run.x, z.z) < Rq + 4.5) kill(z, 1.7, run.x); FX.p({ c: FX.C.ring, m: 1, x: run.x, y: .1, z: 0, s: 2, s2: 15, l: .45, r: .5, g: .85, b: 1 }); for (let i = 0; i < 10; i++) FX.smoke(run.x + rnd(-3, 3), .3, rnd(-3, 2), 1.4, .8, .5, .4); shake = .7; snd('boom', .6); }
  /* zombies */
  for (const b of buckets) b.length = 0;
  for (const z of zs) {
    if (z.dead) continue; if (z.rise > 0) { z.rise -= dt * 1.4; z.ph += dt * .5; z.k = 1; continue; } const near = z.z > -16; let cold = run.ice > 0 ? .12 : 1; if (z.chill > 0) { z.chill -= dt; cold *= 1 - Math.max(.15, run.m.freeze * .15); } if (z.frost > 0) { z.frost -= dt; cold *= TYPES[z.t].hp > 4 ? .75 : .5; } if (run.m.aura && z.z > -13) cold *= 1 - run.m.aura;
    if (z.burn > 0) { z.burn -= dt; z.hp -= z.max * .1 * Math.max(1, run.m.burn) * dt; if (rnd() < .1) FX.p({ c: FX.C.fire, x: z.x + rnd(-.3, .3), y: rnd(.5, 1.7) * z.s, z: z.z + .2, vy: 1.6, s: .35, s2: .8, l: .3, r: 1, g: .45, b: .08, a: .8 }); if (z.hp <= 0) { kill(z, 1, z.x); continue; } }
    let sp = z.sp, hold = false; if (z.rush > 0) { z.rush -= dt; sp = sp * 1.3 + 1.7; }
    const f = FRESH[run.L]; if (f && z.t === f.zom && !run.met && z.z > -46 && time > (run.said || 0)) { run.met = 1; run.said = time + 3; banner(f.name, 'New zombie. ' + f.tip, 'bad', 3.4); }
    if (z.t === 'spitter') hold = spitterStep(z, dt, cold); else if (z.t === 'screamer') screamerStep(z, dt, cold);
    z.z += hold ? 0 : (v + sp * cold * (run.ended && !run.win ? .4 : 1)) * dt; z.ph += stepRate(z.m, 'walk', hold ? -v : sp * cold * (run.ended && !run.win ? .4 : 1), z.s) * dt; z.fl -= dt; z.kick = Math.max(0, z.kick - dt * 6);
    z.k = clamp(z.k + (z.z > -10 && !hold || z.rush > 0 ? 4 : -2.5) * dt * cold, 0, 1); z.ry += ((near ? clamp((run.x - z.x) * .12, -.6, .6) : z.w * .12) - z.ry) * Math.min(1, dt * 5); if (near && !hold && !aloft()) z.x += clamp(run.x + z.w * Rq * .7 - z.x, -1, 1) * dt * cold * (1.2 + z.sp * .35);
    const dx = z.x - run.x, dz = z.z - .6; if (!run.ended && !aloft() && dx * dx + dz * dz < (Rq + .25 * z.s) ** 2) { lose(TYPES[z.t].bite * (1 + Math.max(0, run.L - 10) * .06 + crowd(run.L)), z.x, z.z, false, z.t); if (z.t === 'brute') shake = Math.max(shake, .35); z.dead = 1; if (z.t === 'bloater') burst(z); FX.blood(z.x, 1, z.z, 5); corpse(z.m, 'dieA', z.x, z.z, z.ry, z.s, { vx: rnd(-1.5, 1.5), vz: -3, from: 'grab', ph: z.ph, l: 1.7, spin: rnd(-1.5, 1.5) }); continue; }
    if (z.z > 10) { z.dead = 1; continue; } const i = Math.floor(-z.z) + 2; if (i >= 0 && i < 92) buckets[i].push(z);
  }
  for (const b of foes()) { const x = b.x; bossStep(b, dt); bossMove(b, dt, b.x - x); }
  /* marked danger areas */
  for (const h of haz) { h.t += dt; const on = h.t > h.d;
    if (h.k === 'wave' && on) { const z1 = h.z || h.z0; h.z = h.z0 + (h.t - h.d) * 17; if (z1 < .6 && h.z >= .6 && !run.ended && Math.abs(run.x - h.x) > h.w * .85) { lose(h.bite, run.x, .6); shake = .5; } }
    if (h.k === 'axe' && on) { h.z = h.z0 + (3.5 - h.z0) * Math.sin(Math.min(1, (h.t - h.d) / h.life) * Math.PI); if ((h.tick = (h.tick || 0) - dt) < 0 && h.z > -1.2 && Math.abs(h.x - run.x) < h.w + Rq * .25 && !run.ended) { h.tick = .5; lose(h.bite, h.x, .6); } }
    if (h.k === 'lane' && on && h.t < h.d + h.life) { if (h.fire) for (let i = 0; i < 3; i++) FX.p({ c: FX.C.fire, x: h.x + rnd(-1, 1), y: .2, z: rnd(-15, 3), vy: rnd(2, 5), s: .8, s2: rnd(1.4, 2.4), l: rnd(.25, .5), r: 1, g: rnd(.3, .5), b: .06, a: .8 }); if ((h.tick = (h.tick || 0) - dt) < 0 && Math.abs(h.x - run.x) < h.w + Rq * .25 && !run.ended) { h.tick = .5; lose(h.bite, run.x + rnd(-1, 1), .6); } }
    if (h.k === 'pool') { h.z += sc; if (rnd() < .2) FX.p({ c: FX.C.glow, x: h.x + rnd(-1, 1), y: .1, z: h.z + rnd(-1, 1), vy: rnd(.6, 1.6), s: rnd(.1, .25), l: .7, r: .6, g: 1, b: .1 }); if ((h.tick = (h.tick || 0) - dt) < 0 && Math.abs(h.x - run.x) < h.r + Rq * .2 && !run.ended) { h.tick = .65; lose(h.bite, h.x, .6); } }
    if (h.t > h.d + (h.life || 0)) h.dead = 1; }
  /* anything lobbed through the air */
  for (const r of thrown) { r.t += dt; if (r.t < 0) continue; const k = r.t / r.T; if ((r.k === 'missile' || r.k === 'bomb') && rnd() < .7) { const P = arc(r, k); FX.smoke(P[0], P[1], P[2], .3, .5, .5, .4); } if (r.k === 'flask' && rnd() < .5) { const P = arc(r, k); FX.p({ c: FX.C.glow, x: P[0], y: P[1], z: P[2], s: .5, l: .3, r: .6, g: 1, b: .1 }); } if (k < 1) continue; r.dead = 1;
    if (r.own === 0) { if (r.k !== 'flask') { FX.boom(r.x, .2, r.z, r.k === 'rock' ? 1 : .8); shake = Math.max(shake, r.k === 'rock' ? .45 : .28); snd('boom', .5); if (r.k === 'gold') for (let i = 0; i < 4; i++) addCoin(r.x, 1, r.z - 1, coinValue(run.L)); } else { FX.p({ c: FX.C.ring, m: 1, x: r.x, y: .1, z: r.z, s: .5, s2: 4, l: .3, r: .6, g: 1, b: .1 }); snd('hit'); } if (Math.abs(r.x - run.x) < r.r + Rq * .3 && !run.ended) lose(r.bite, r.x, .6); if (r.pool) haz.push({ k: 'pool', x: r.x, z: r.z, r: 1.35, t: 0, d: 0, life: 3, bite: bite(1, .024) }); }
    else if (r.k === 'shell') explode(r.x, r.z, 2.9, r.d, 1.5, true, true);
    else if (r.k === 'bomb') { explode(r.x, r.z, 4.6, zombieHp(run.L, 1) * 9 + dps() * .2, 2); for (const b of foes()) { const g0 = b.guard; b.guard = 0; hitBoss(b.max * .018, b.x, b); b.guard = g0; } } else { explode(r.x, r.z, r.k === 'nade' ? 2.9 : 2.1, r.d, r.k === 'nade' ? 1.1 : .85); if (r.hops) thrown.push({ ...r, dead: 0, fx: r.x, fz: r.z, x: clamp(r.x + rnd(-1.6, 1.6), -4.4, 4.4), z: r.z - rnd(3, 4.5), y0: .3, t: 0, T: .45, h: 2.4, hops: r.hops - 1 }); } }
  /* gates, crates, barrels, pickups */
  for (const t of things) { if (t.dead) continue; t.z += sc; t.flash -= dt; if (t.fresh && t.z > -48 && time > (run.said || 0)) { t.fresh = 0; run.said = time + 3; banner(GUNS[t.v[0]].name, 'New gun. Break the crate to get it', 'gold', 3); } if (t.fade) { t.fade -= dt * 4; if (t.fade <= 0) t.dead = 1; continue; }
    if (t.t === 'gate') { if (t.z > -.2) { if (!run.ended && gateHit(t)) { t.dead = 1; useGate(t); } else t.fade = 1; } else if (t.slide) { t.slide += dt * 1.1; t.x = Math.sin(t.slide) * 3; } }
    else if (t.t === 'pickup') { if (t.z > -Rq && Math.abs(t.x - run.x) < Rq + 1 && t.z < Rq + 1.5 && (!t.row || t.row.every(q => Math.abs(q.x - run.x) >= Math.abs(t.x - run.x)))) usePickup(t); else if (t.z > 8) t.dead = 1; }
    else if (t.z > -.6 - Rq * .5 && t.z < 2 && !run.ended && !aloft() && Math.abs(t.x - run.x) < t.hw + Rq * .45) { t.dead = 1; if (t.t === 'crate') { lose(1 + run.n * (run.L <= 10 ? .06 : .14), t.x, 0, true, 'crate'); pop('Crash', t.x, 2.4, 0, 'bad'); } else lose(2, t.x, 0, false, 'barrel'); FX.boom(t.x, .5, t.z, 1); snd('boom', .5); shake = .4; } else if (t.z > 9) t.dead = 1; }
  /* bullets */
  for (const w of wells) wellStep(w, dt, sc); for (const w of twists) twistStep(w, dt, sc);
  for (const b of bul) { const z0 = b.z, G = GUNS[b.g]; if (G.kind === 'bass') { bassStep(b, dt); continue; } if (G.kind === 'bee') beeStep(b, dt); if (b.spark && (b.life -= dt) < 0) b.dead = 1; if (b.dead) continue;
    if (G.kind === 'rang') { b.sp -= 27 * dt; if (b.sp < 0) { if (!b.back) { b.back = 1; b.seen = null; } b.vx += (clamp((run.x - b.x) * 3, -14, 14) - b.vx) * Math.min(1, dt * 6); if (b.z > 0) { b.dead = 1; continue; } } }
    b.z -= b.sp * dt; b.x += b.vx * dt; if (b.y > 1.2) b.y -= b.fall * dt; if (G.kind === 'saw' && Math.abs(b.x) > 4.8 && b.x * b.vx > 0) { b.vx *= -1; FX.sparks(b.x, 1, b.z, 2, 1, .8, .4, 5); } if (b.z < -RANGE || Math.abs(b.x) > 7.5) { b.dead = 1; continue; } if (G.kind === 'rocket' && rnd() < .8) { FX.smoke(b.x, b.y, b.z + .5, .22, .45, .55, .45); FX.p({ c: FX.C.fire, x: b.x, y: b.y, z: b.z + .4, s: .45, s2: .1, l: .1, r: 1, g: .5, b: .1 }); }
    for (const t of things) { if (t.dead || b.dead || t.fade || t.t === 'pickup' || t.z > z0 + .8 || t.z < b.z - .5 || b.spark || b.back || b.aim && b.aim !== t || Math.abs(b.x - t.x) > t.hw) continue; b.dead = 1; if (G.kind === 'void') openWell(b.x, t.z + .5, b.d * .4); if (G.kind === 'nuke' && t.t !== 'gate') nukeBlast(b.x, t.z + .8, b.d * .5); else if (G.splash && t.t !== 'gate') { explode(b.x, t.z + .8, G.splash, b.d * .5, .8); if (G.kind === 'party') partyBurst(b.x, t.z + .8, b.d, b.hue); } hitThing(t, b.d, b.x, t.z + .8, b.gr); }
    if (b.dead) continue; const zA = Math.max(z0, b.z), zB = Math.min(z0, b.z), i0 = Math.max(0, Math.floor(-zA) + 1), i1 = Math.min(91, Math.floor(-zB) + 3);
    out: for (let i = i0; i <= i1; i++) for (const z of buckets[i]) { if (z.dead || b.seen && b.seen.includes(z)) continue; if (Math.abs(z.x - b.x) < .36 * z.s + (WIDE[G.kind] || .1) && z.z < zA + .5 && z.z > zB - .5) { if (G.kind === 'nuke') { nukeBlast(z.x, z.z, b.d); b.dead = 1; } else if (G.splash && !b.spark) { if (G.kind === 'party') partyBurst(z.x, z.z, b.d, b.hue); if (run.m.hit) gunHit(z, b.d * .05, 1, b.x); explode(z.x, z.z, G.splash, b.d, .9); b.dead = 1; } else if (G.kind === 'void') { gunHit(z, b.d * .5, 1, b.x); openWell(z.x, z.z, b.d * .8); } else { if (G.kind === 'cure') z.cure = time + .5; (b.hop || b.ice || b.spark ? hitZ : gunHit)(z, b.d, 1, b.x); if (!z.dead && rnd() < .3) FX.blood(z.x, 1.2 * z.s, z.z + .2, 1, .7); if (b.g === 8 || G.kind === 'cure') FX.p({ c: FX.C.glow, x: z.x, y: 1.2, z: z.z, s: 1, l: .12, r: .1, g: 1, b: b.g === 8 ? .9 : .4 }); } if (b.p-- > 0) { (b.seen = b.seen || []).push(z); if (G.kind === 'saw') ricochet(b, z); if (G.kind === 'bee') b.aim = null; } else { b.dead = 1; break out; } } }
    if (!b.dead && boss) for (const o of foes()) { if (b.dead || b.back || b.z >= o.z + 1.2 || z0 <= o.z - 2 || Math.abs(b.x - o.x) >= o.s * .5) continue; if (G.kind === 'rang') { b.back = 1; b.sp = -6; } else b.dead = 1; if (G.kind === 'nuke') nukeBlast(b.x, o.z + 1.2, b.d * .4); else if (G.splash && !b.spark) { explode(b.x, o.z + 1.2, 1.4, b.d * .4, .8); if (G.kind === 'party') partyBurst(b.x, o.z + 1.4, b.d, b.hue); } else if (rnd() < .3) FX.sparks(b.x, rnd(1, 3), o.z + 1.2, 1); if (G.kind === 'void') openWell(b.x, o.z + 1.2, b.d * .5); hitBoss(b.d * (G.kind === 'void' ? .5 : G.kind === 'rang' ? 1.7 : 1), b.x, o); } }
  /* coins */
  const mag = Rq + 1.2 + .7 * run.up.magnet; for (const c of coins) { c.t += dt * 5; if (!c.set) { c.vy -= 16 * dt; c.y += c.vy * dt; c.x = clamp(c.x + c.vx * dt, -4.8, 4.8); c.z += c.vz * dt; if (c.y < .4) { c.y = .4; c.vy *= -.4; c.vx *= .7; c.vz *= .7; } } c.z += sc; const dx = run.x - c.x, dz = .3 - c.z, d = Math.hypot(dx, dz); if (d < mag || c.home || (run.ended && run.win)) { if (run.ended && !c.home) { if (run.ended < .8) continue; } c.home = 1; const k = Math.min(1, (run.ended ? 26 : 17) * dt / Math.max(.01, d)); c.x += dx * k; c.z += dz * k; c.y += (1 + run.lift - c.y) * Math.min(1, dt * 8); if (d < .8) { c.dead = 1; run.coins += c.v * loot(); run.cc = time - (run.ct || 0) < .5 ? (run.cc || 0) + 1 : 0; run.ct = time; snd('coin', run.cc); } } else if (c.z > 9) c.dead = 1; }
  /* bodies */
  for (const d of dead) { d.l -= dt; d.z += sc; d.at += dt; d.y = Math.max(0, d.y - 12 * dt); const f = Math.exp(-dt * (d.at < .5 ? 1.5 : 6)); d.x += d.vx * dt; d.z += d.vz * dt; d.ry += d.spin * dt; d.vx *= f; d.vz *= f; d.spin *= f; }
  for (const b of beams) b.l -= dt; FX.step(dt, sc);
  for (const t of things) if (t.dead) t.free && t.free();
  const live = o => !o.dead; things = things.filter(live); zs = zs.filter(live); bul = bul.filter(live); wells = wells.filter(live); twists = twists.filter(live); haz = haz.filter(live); thrown = thrown.filter(live); coins = coins.filter(live); dead = dead.filter(d => d.l > 0 && d.z < 14); beams = beams.filter(b => b.l > 0);
  if (run.n <= 0 && !run.ended) end(false); hurt = Math.max(0, hurt - dt * 2); shake = Math.max(0, shake - dt * 1.9);
  if (run.ended > (run.win ? 3.1 : 1.3)) { if (demo) reset(save.lvl, true); else finish(); }
}
const arc = (r, k) => [r.fx + (r.x - r.fx) * k, (r.y0 || (r.k === 'bomb' ? 22 : 1)) * (1 - k) + Math.sin(k * Math.PI) * r.h + .2, r.fz + (r.z - r.fz) * k];
const dronePos = i => ({ x: run.x + [-1, 1, -1.6, 1.6][i] * (1.5 + Math.sin(time * 1.3 + i) * .2), y: 3.3 + run.lift * .8 + Math.sin(time * 2.1 + i * 2) * .16 + (i > 1 ? .5 : 0), z: 1.4 + (i > 1 ? 1.2 : 0) + Math.cos(time * 1.7 + i) * .15 });
