# Actual Zombie Game

The zombie crowd runner from the fake mobile ads, as a real game. Slide the squad, run through gates to grow it, pick a gun crate, dodge the boss, spend coins on upgrades.

**Play from this folder:** the game loads model and sound files, so it needs a small web server. Run `python3 -m http.server` here and open http://localhost:8000. There is no build step.

**Controls:** drag on touch, move the mouse, or use the arrow keys or A/D. Space calls an air strike. P or Escape pauses.

## How it works

- A level is about 100 seconds of hordes, gates and gun crates, then a boss. Five bosses take turns: Goliath, Dr. Rot, The Warden, Inferno, The Wrecker.
- The background changes every five levels. There are ten, then they repeat.
- You get three tries per run. Dying loses the coins from that level only. Clearing five levels gives a try back. When the tries run out, you start again from any five-level checkpoint you have reached, with your banked coins and upgrades.
- Hordes get harder faster after level 10.

## Files

| File | What it holds |
| --- | --- |
| `js/game.js` | The rules. Guns, zombies, horde size, bosses and shop prices are in the tuning block at the top. |
| `js/draw.js` | Draws the crowd, bosses, bullets and coins. |
| `js/ui.js` | Menus, shop, heads-up display, controls, main loop. |
| `js/world.js` | The ten backgrounds. |
| `js/gear.js` | Guns, crates, gates, drone and robot models. |
| `js/fx.js`, `js/vat.js`, `js/audio.js`, `js/core.js` | Particles, animated characters, sound, shared helpers. |

`window.AdGame` gives test hooks, including an autopilot (`AdGame.pilot()`).

## Credits

- Characters are based on [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT licence, copyright 2020 Microsoft. See `models/LICENSE.txt`.
- three.js r128, MIT licence.
- Music, sound effects and background art were generated with ElevenLabs.
