# Not another fake zombie mobile ad game

The zombie crowd runner from the fake mobile ads, as a real game. Slide the squad, run through gates to grow it, pick a gun crate, dodge the boss, spend coins on upgrades.

**Play it:** https://zumad.github.io/actual-zombie-game/

**Play from this folder:** the game loads model and sound files, so it needs a small web server. Run `python3 -m http.server` here and open http://localhost:8000. There is no build step.

**Controls:** drag on touch, move the mouse, or use the arrow keys or A/D. Space calls an air strike. P or Escape pauses.

## How it works

- Level 1 lasts 35 seconds, boss included. Each level adds 2 seconds up to 55, then 1 second up to 70, then half a second up to 80, where it stays (level 46 and up). That is `levelSec` in `js/game.js`.
- Hordes fill the whole road, 90 or so zombies on level 1 and up to 240 later.
- Ten bosses take turns: Goliath, Dr. Rot, The Warden, Inferno, The Wrecker, The Banshee, Timber, General Decay, The Leaper, Mr. Payday. Every tenth level has a giant one with more health and more coins.
- The scenery changes every three levels. There are twenty (60 levels), then they repeat.
- A gun crate always gives you the gun written on it, never the one you already hold, and always at a mark that makes you stronger. Some gun crates come alone. If you break one of two crates, the other stays and can still be taken.
- Air strikes carry over between levels. Clearing a level adds one, up to the limit you can carry.
- The helicopter power-up lifts the squad out of reach for 10 seconds.
- The tank (10,000 coins) kills any ordinary zombie with one shell. The robot (20,000 coins) follows the squad and shoots.
- You get three tries per run. Dying loses the coins from that level only. Finishing a scenery (three levels) gives a try back. When the tries run out, the run is over and the next one starts from zero: level 1, no coins, no upgrades, tank or robot. Your best level, missions, unlocks and collection are kept. None of those make the next run stronger.
- Levels 15, 25 and 35 each bring a new gun and a new zombie, announced the first time you meet them (`FRESH` in `js/game.js`). Bloaters (15) explode and take nearby zombies with them, or your dudes if they get close. Spitters (25) keep their distance and spit acid. Screamers (35) make the zombies around them sprint. The guns are Sawblades that bounce from zombie to zombie, a Gravity gun that drags them into a pile, and a Sky laser that strikes from orbit.
- Nine more guns arrive in between, each on its own level (`from` in `GUNS`): Frost cannon (16) slows what it hits, Boomerangs (17) cut on the way out and back, Fireworks (18) burst into sparks, the Bass cannon (19) shoves zombies back, Bee gun (21) bees look for their own targets, the Disco laser (22) sweeps the road, the Tornado gun (23) carries zombies off, the Mini nuke (24) is one huge blast, and the Cure gun (26) turns about one in 22 zombies it kills into a dude.
- The first gun stop of a level holds the new gun if the level has one. From level 15 on every other level starts with a choice of two of these special guns.
- Gates come in rows of two, in rows of three about a quarter of the time, and sometimes as a single one that slides across the road. They change your dudes (+, −, ×2, ÷2), damage, fire rate, gun level, shield or coins. "?" is a gamble, and orange trades dudes for damage.
- Power-ups: rage, shield, jackpot, medic, air strike, helicopter, grenade rain and freeze. About a quarter of the time you pick one of three.
- From level 28 zombies outgrow the robot, drones and grenades, so a strong run can still end (`late` in `js/game.js`).
- **Leaders:** every run offers three of the twenty squad leaders at random (`LEADERS` in `js/runs.js`). Four have to be unlocked first.
- **Perks:** every beaten boss gives a pick of three perks that stack until the run ends. Six pairs switch on something extra (`COMBOS`). Zombies answer every perk: 12% more health for each of the first ten, 24% for each one after, and 1.4% more speed each. From level 9 on they also get tougher when your squad has far more firepower than the level needs, and from level 11 a bite costs a big squad more dudes. All of it is in `TOUGH` in `js/game.js`. Without it a long run could not be lost.
- **Roads:** every three levels you take the safe road or the cursed one: 25% more zombies, 20% tougher, double coins.
- **Surprise levels:** from level 4, about a quarter of the levels have thick fog, tiny fast zombies, a coin rush or two bosses. Never two in a row, never on a giant level.
- **Fast start:** once you have reached level 10 a new run can start there, with the upgrades in `KIT` and three perk picks.
- **Daily run:** one life and one attempt a day, from level 6 with fixed gear. The date seeds the dice, so leaders, perk offers, gates and hordes are the same for everyone. It runs next to the normal run and never touches it. Closing the page during a level is forgiven once, the second time ends the run. Scores and streaks stay on the device, there is no online leaderboard.
- **Missions and collection:** fourteen missions unlock leaders, perks and squad colours. The collection has 46 entries, seven of them golden zombies. About three in ten levels hide one.
- Hordes get harder faster after level 10. Levels 11 to 20 are softened by 12% (`ease` in `js/game.js`).

## Files

| File | What it holds |
| --- | --- |
| `js/game.js` | The rules. Guns, zombies, horde size, bosses and shop prices are in the tuning block at the top. |
| `js/runs.js` | Leaders, perks, surprise levels, missions, collection and the daily run: the lists and the bookkeeping. |
| `js/menus.js` | Screens around a run: choices, result, daily run, missions, collection, share card. |
| `js/draw.js` | Draws the crowd, bosses, bullets and coins. |
| `js/ui.js` | Menus, shop, heads-up display, controls, main loop. |
| `js/world.js` | The twenty sceneries. |
| `js/gear.js` | Guns, crates, gates, drone, robot, tank and helicopter models. |
| `js/fx.js`, `js/vat.js`, `js/audio.js`, `js/core.js` | Particles, skinned characters and their moves, sound, shared helpers. |

`window.AdGame` gives test hooks, including an autopilot (`AdGame.pilot()`).

## Credits

- Characters are based on [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT licence, copyright 2020 Microsoft. See `models/LICENSE.txt`.
- three.js r128, MIT licence.
- Music, sound effects and background art were generated with ElevenLabs.
