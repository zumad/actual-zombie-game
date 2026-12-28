# Bake tools

You do not need these to play or edit the game. They are the scripts that made the files in `models/` and `art/`, kept for reference.

## Characters and how they move

Each character is a mesh with 27 bones, and the bones of every move are stored 30 to 40 times a second. The game blends between the stored poses, and from one move into the next.

1. `extract.py` reads the Microsoft Rocketbox avatars and animations into a cache. It needs Blender's `bpy` module. `extract.py anim` reads the motion, `extract.py mesh <names>` reads the characters, and `--paint` also redraws their textures.
2. `b_dude.py`, `b_zom.py` and `b_boss.py` hold the looks: clothes, wounds and gear. `bake.py` has the helpers they share.
3. `moves.py` holds the moves: how each zombie walks and grabs, and the key poses of each boss. This is the file to edit for a different walk or attack.
4. `rig.py` is the skeleton: arms and legs that reach for a point, feet that stay put on the road, springs for weight, and the export to `models/*.json`.
5. `ragdoll.py` simulates the falling bodies.
6. `bake_all.sh [names]` writes the models, all of them in about 40 seconds. Set `ROCKETBOX` to a copy of the avatar library and `PY` to a Python with numpy, Pillow and `bpy`.

The names of the moves are the same in `js/game.js`: `walk`, `grab`, `dieA` (knocked back), `dieB` (crumples), `dieC` (thrown by a blast) for zombies; `walk`, `idle`, `run`, `stun`, `atk`, `die` for bosses; `run`, `aim`, `dieA`, `dieB` for the squad. Each file also says how far one walk cycle travels, so the feet match the speed on the road.

## Pictures

`art.py` crops and converts the generated art. `cut.py` centres the shop icons.
