# Codex Handoff Prompt — 3 Amigos: Final Brawl Sprite & 3D Asset Pack

Project root: `/Users/georgebrown/projects/Blood/3 Amigos`

## Context
This is a Vite + TypeScript + Three.js SNES *Final Fight*–style side-scrolling beat-'em-up featuring 3 playable friends (**P8**, **Mike**, **Skip**), their 3 Ultra forms, and 3 street enemy archetypes (**Axel Punk**, **Crusher Bigg**, **Boss Kingpin Bred**).

Existing HD-2D cel-shaded cartoon character references (Streets of Rage 4 / Capcom Final Fight ink-outline style) are already saved in:
`/Users/georgebrown/projects/Blood/3 Amigos/public/assets/renders/`
- `amigo1_base.png` (P8 — black leather biker jacket, white tee, blue jeans, boots)
- `amigo1_ultra.png` (P8 — Superman Ultra)
- `amigo2_base.png` (Mike — white hair/beard, dark sunglasses, black Hurricanes crest tee, jeans, sneakers)
- `amigo2_ultra.png` (Mike — Pirates of the Caribbean Captain riding a giant Scarlet Macaw Parrot)
- `amigo3_base.png` (Skip — shoulder-length locs, beard, navy sweater, yellow tie, dark trousers, boots)
- `amigo3_ultra.png` (Skip — Black Batman Karate Master)
- `enemy_punk.png` (Axel Punk)
- `enemy_bruiser.png` (Crusher Bigg with bat)
- `enemy_boss.png` (Stage Boss Kingpin Bred)

P8 already has sliced walk + fight frames in `/Users/georgebrown/projects/Blood/3 Amigos/public/assets/sprites/` (`p8_walk_walk0..3.png`, `p8_fight_jab.png`, `p8_fight_uppercut.png`, `p8_fight_kick.png`, `p8_fight_jumpkick.png`).

## Goal
Generate the missing fluid multi-frame 2D cartoon sprite sheets (matching the exact Streets of Rage 4 / Final Fight cel-shaded ink-outline art style and likenesses of the reference PNGs above, facing RIGHT, on transparent PNGs or solid `#00FF00` chroma-key green) OR place Mixamo-rigged 3D `.fbx`/`.glb` models into `assets_3d/<character>/` so `scripts/blender_render_sprites.py` can batch-render them in Blender 5.3.

### Needed Assets (Save final transparent PNG frames to `public/assets/sprites/`)
1. **Mike (`amigo2_base.png` likeness):**
   - `mike_fight_jab.png`, `mike_fight_uppercut.png`, `mike_fight_kick.png`, `mike_fight_jumpkick.png`
   - Plus 6–8 frame smooth walk cycle (`mike_walk_0..7.png`), `mike_block.png`, `mike_hurt.png`
2. **Skip (`amigo3_base.png` likeness):**
   - `skip_fight_jab.png`, `skip_fight_uppercut.png`, `skip_fight_kick.png`, `skip_fight_jumpkick.png`
   - Plus 6–8 frame smooth walk cycle (`skip_walk_0..7.png`), `skip_block.png`, `skip_hurt.png`
3. **Skip — Grounded Black Batman Ultra (`amigo3_ultra.png` suit + locs, standing/walking grounded like `amigo3_base.png`):**
   - `batman_idle.png`, `batman_walk_0..5.png`, `batman_jab.png`, `batman_uppercut.png`, `batman_kick.png`, `batman_jumpkick.png`
4. **P8 — Superman Ultra (`amigo1_ultra.png` likeness):**
   - 8–12 frames of supersonic flight with billowing cape + power punch (`superman_fly_0..5.png`, `superman_punch_0..3.png`)
5. **Mike — Pirate + Giant Parrot Ultra (`amigo2_ultra.png` likeness):**
   - 8–12 frames of giant Scarlet Macaw Parrot wingbeat cycle (wings up, mid, down) + Captain Mike cutlass swing (`parrot_fly_0..5.png`, `parrot_slash_0..3.png`)
6. **Bad Guys (`enemy_punk.png`, `enemy_bruiser.png`, `enemy_boss.png`):**
   - For each: 4–6 walk frames + `jab`, `kick`, `hurt`, `ko` frames (matching exact cel-shaded cartoon style)

## Wiring Into the Game
- Do NOT break existing combat mechanics (Parry + Super Counter Punch, Guard Meter, 10s Ultras, 3-min cooldown, custom voice yells, gritty street music, Blender street backdrop).
- Wire any new frames into `FIGHTER_POSES` in `src/fighters/FighterModel.ts` and `src/entities/Enemy.ts` (all rendered via `src/rig/CartoonPuppet2D.ts` with true aspect-ratio preservation).
- Verify with `npm run build` after wiring.
