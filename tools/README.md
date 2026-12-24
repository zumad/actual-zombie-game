# Bake tools

You do not need these to play or edit the game. They are the scripts that made the files in `models/` and `art/`, kept for reference.

- `bake.py` reads Microsoft Rocketbox avatars and animations, simplifies them, and writes one `.bin` (mesh plus an animation table) and one `.webp` texture per model.
- `b_dude.py`, `b_zom.py <names>`, `b_boss.py <names>` bake the soldiers, zombies and bosses. A name ending in `_lo` makes the low-detail version.
- `pack.py` turns each `.bin` into the `.json` the game loads.
- `art.py` crops and converts the generated art. `cut.py` centres the shop icons.

They expect the source avatars and raw images under `/tmp`, as listed at the top of each file, and need Python with numpy and Pillow.
