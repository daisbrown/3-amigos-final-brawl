# Mike's Setup Guide & OpenCode Prompt (RTX 3060 Local LLM)

Welcome to **3 AMIGOS: FINAL BRAWL**! Here is everything you need to fork the repo, run the game locally, and code on it with **OpenCode + a local LLM on your NVIDIA RTX 3060** (100% free, zero API keys or token limits).

---

## 1. Apps to Install

1. **Git:** https://git-scm.com/downloads
2. **Node.js (LTS):** https://nodejs.org
3. **Ollama (Local LLM Engine for RTX 3060):** https://ollama.com/download
4. **OpenCode (AI Coding Agent):** https://opencode.ai
   - Quick install via terminal:
     ```bash
     npm install -g opencode-ai
     ```
5. **3D & Sprite Creation Tools (Optional — for rendering new 2D sprite frames or 3D models on your RTX 3060):**
   - **Blender (Free, 5.x recommended):** https://www.blender.org/download/ — works directly with our cel-shaded sprite batch renderer (`scripts/blender_render_sprites.py`) and street backdrop renderer (`scripts/blender_render_stage.py`).
   - **Blender MCP (Connects AI agents directly to Blender):** https://github.com/ahujasid/blender-mcp
   - **Image-to-3D (turn our 2D PNGs in `public/assets/renders/` into real textured `.glb` meshes):** https://www.meshy.ai or https://www.tripo3d.ai
   - **Mixamo (Free humanoid auto-rigging + Walk/Punch/Kick/Karate animations):** https://www.mixamo.com
   - **Bloodshot (Code-first 2D motion graphics, GPU shaders, MetalRT 3D & BS.1770-4 audio studio in Blood):** https://github.com/anomalyco/bloodshot (`brew install anomalyco/tap/bloodshot`)
   - **ComfyUI (Local 2D Sprite Sheet Generator on RTX 3060 12GB):** https://github.com/comfyanonymous/ComfyUI (with SDXL / Illustrious cel-shaded comic checkpoints)

---

## 2. Pull the Best Local Coding Model for Your RTX 3060

Open a terminal and run **one** of these commands depending on your 3060's VRAM:

- **RTX 3060 12GB (Recommended — best TypeScript/Three.js coding quality):**
  ```bash
  ollama pull qwen2.5-coder:14b
  ```
- **RTX 3060 8GB (or if you want faster replies + bigger context):**
  ```bash
  ollama pull qwen2.5-coder:7b
  ```

Verify Ollama is running:
```bash
ollama list
```

In **OpenCode**, connect to Ollama's local OpenAI-compatible endpoint:
- **Base URL:** `http://localhost:11434/v1`
- **Model:** `qwen2.5-coder:14b` *(or `qwen2.5-coder:7b`)*

---

## 3. Fork, Clone & Run the Game

1. Click **Fork** on GitHub: https://github.com/daisbrown/3-amigos-final-brawl
2. Clone your fork and start the dev server:
   ```bash
   git clone https://github.com/<YOUR_GITHUB_USERNAME>/3-amigos-final-brawl.git
   cd 3-amigos-final-brawl
   npm install
   npm run dev
   ```
3. Open **http://127.0.0.1:5173/** in your browser.
   - Press **`T`** in-game to instantly refill all 3 Ultras, **`U`** / **`Enter`** to transform, and **`1`/`2`/`3`** to swap between **P8**, **Mike**, and **Skip**!

---

## 4. Exact Prompt to Copy-Paste Into OpenCode

Start OpenCode inside the `3-amigos-final-brawl` folder and paste this prompt:

```text
You are helping build "3 AMIGOS: FINAL BRAWL", a SNES Final Fight-style 2.5D side-scrolling web beat-'em-up built with TypeScript, Three.js, and Vite.

First, read these files to understand the project before making any edits:
- README.md
- src/config.ts (roster stats for P8, Mike, Skip, Ultra timers, voice paths)
- src/game/GameEngine.ts (combat loop, 3-hit punch combo, 2-hit kick combo, jump kick, timed 240ms Parry + Super Counter Punch, Guard Meter, Grab & Throw, waves, Boss)
- src/fighters/FighterModel.ts (HD-2D cartoon fighters + 3 Ultra transformations: P8 Superman, Mike Pirate+Parrot, Skip Black Batman)
- src/rig/CartoonPuppet2D.ts (true-aspect pose-swapping manifest + 6-bone 2D SkinnedMesh)
- src/entities/Enemy.ts (Axel Punk, Crusher Bigg, Slugger Vex, Stage Boss Kingpin Bred)
- src/stage/StreetStage.ts (Blender 5.3 cel-shaded street backdrop, breakable barrels/crates, food pickups)
- src/audio.ts (gritty boom-bap street music, Boss music, and custom mastered voice yells in public/assets/audio/)

Rules:
1. Keep our existing HD-2D cartoon art style and do NOT break existing mechanics (Parry + Super Counter Punch, Guard Meter, 10s Ultras with 3-min cooldown, [T] test shortcut, voice yells, gritty music).
2. Always run `npm run build` after edits to verify TypeScript compiles cleanly with zero errors.
3. Keep changes clean and modular so we can merge via Pull Request back into main.

Once you have read the codebase, confirm you understand the structure and ask me which feature we should work on first (for example: local 2-player co-op on one keyboard, new stages/enemies, weapon pickups, or wiring in newly generated 2D sprite frames into FIGHTER_POSES).
```
