# 3 Amigos: Final Brawl — Blender 5.3 Toon Sprite-Sheet Pipeline

This project includes a headless **Blender 5.3 cel-shaded 2D sprite renderer** (`scripts/blender_render_sprites.py`) that turns any Mixamo `.fbx` / `.glb` fighter into **36 crisp, transparent, comic-outlined 2D frames** with zero AI quota limits.

## 1. Drop Mixamo Clips Into `assets_3d/<fighter>/`
Download your fighter from **Mixamo.com** (with skin) in these clips and name them:
- `idle.fbx` (4 frames)
- `walk.fbx` (8 frames)
- `jab.fbx` (4 frames)
- `cross.fbx` (4 frames)
- `uppercut.fbx` (4 frames)
- `kick.fbx` (4 frames)
- `roundhouse.fbx` (4 frames)
- `jumpkick.fbx` (2 frames)
- `block.fbx` (1 frame)
- `hurt.fbx` (1 frame)
- `ko.fbx` (2 frames)

## 2. Batch-Render All Frames in One Command
```bash
blender --background --python scripts/blender_render_sprites.py -- \
  --input assets_3d/p8 \
  --output public/assets/sprites/p8 \
  --size 512
```
Repeat for `mike`, `skip`, `skip_batman`, `p8_superman`, `mike_pirate`, and enemies (`punk`, `bruiser`, `boss`).

## 3. Auto-Loads Straight Into the Game
The renderer writes `public/assets/sprites/<fighter>/manifest.json` with all frame lists, which plugs directly into `FIGHTER_POSES` in `src/fighters/FighterModel.ts`.
