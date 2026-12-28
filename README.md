# 3 AMIGOS: FINAL BRAWL

A side-scrolling SNES *Final Fight*–style web beat-'em-up built with **TypeScript**, **Three.js**, **Vite**, and **Blender 5.3** — starring **P8**, **Mike**, and **Skip** with custom HD-2D comic art, overpowered 10-second Ultra transformations, custom *Mortal Kombat*–style voice yells, gritty boom-bap street music, timed Parries, and a Guard Meter.

---

## Gameplay Preview

> Watch the compressed gameplay clip: **[docs/gameplay.mp4](docs/gameplay.mp4)**

| Street Brawl | Action & Combat | Ultra Showcase |
| :---: | :---: | :---: |
| ![Gameplay 1](docs/screenshot_1.png) | ![Gameplay 2](docs/screenshot_2.png) | ![Gameplay 3](docs/screenshot_3.png) |

---

## Meet the 3 Amigos & Their 10-Second Ultras

Each Amigo tracks their own HP and **3-minute Ultra cooldown** (`10 seconds` invincible when activated — press **`T`** anytime for instant Ultra testing!).

| Fighter | Base Form | Ultra Transformation (10s Invincible) | Signature Yell |
| :--- | :---: | :---: | :--- |
| **P8** | <img src="public/assets/renders/amigo1_base.png" height="170" /> | <img src="public/assets/renders/amigo1_ultra.png" height="150" /> **MAN OF STEEL (Superman):** Dramatic speed boost, billowing cape, supersonic flying slam aura. | **"SUPER PATE!"** |
| **Mike** | <img src="public/assets/renders/amigo2_base.png" height="170" /> | <img src="public/assets/renders/amigo2_ultra.png" height="150" /> **CARIBBEAN STORM (Pirate + Giant Parrot):** Rides his giant flapping Scarlet Macaw Parrot flying invincible around the screen swinging a cutlass. | **"EDWAAAAAARDS!!!"** |
| **Skip** | <img src="public/assets/renders/amigo3_base.png" height="170" /> | <img src="public/assets/renders/amigo3_ultra.png" height="150" /> **SHADOW BATMAN (Black Batman Karate):** Matte-black armored Batsuit with flowing locs, blazing-fast invincible Karate combos & flying kicks. | **"BRRRROOOOWN!!!"** |

---

## Combat Mechanics & Features

- **3-Hit Punch Combo (`J` / `Z`):** Jab → Power Cross → Launching Uppercut.
- **2-Hit Kick Combo (`K` / `X`):** Front Snap Kick → Spinning Roundhouse Kick.
- **Flying Jump Kick (`Space` + `J`/`K`):** Classic *Final Fight* airborne extension kick.
- **Timed Perfect Parry + Super Counter Punch (`H` / `Shift`):**
  - Tap **`H` or `Shift`** within **240ms** of an enemy's strike to trigger **"PARRY!"** — zero damage, metallic chime, screen flash, and combat freezes for ~1.1s.
  - Press **`J` or `K`** during the freeze to unleash a **2.8× SUPER COUNTER PUNCH** that launches the attacker into nearby thugs!
- **Guard Meter:** Holding Block cuts damage by 80% while draining your Guard Meter—hitting `0%` triggers **GUARD BREAK!** until it recharges back to 30%.
- **Grab & Throw (`G`):** Clinch a street thug and hurl them across the street like a bowling ball.
- **Swap Amigos Anytime (`1` / `2` / `3` / `Tab`):** Tag between P8, Mike, and Skip mid-fight.
- **Classic Urban Street Stage:** Blender 5.3 cel-shaded twilight neon street backdrop, 4 wave-lock zones, breakable barrels/crates dropping Roast Chicken & Pizza, street thugs (**Axel Punk**, **Crusher Bigg**, **Slugger Vex**), and giant Stage Boss **Kingpin Bred**.
- **Audio:** Gritty overdriven street boom-bap/synth soundtrack (with a heavier Boss Theme in Zone 4) + custom mastered *Mortal Kombat*–style voice yells.

---

## Controls

| Action | Key(s) |
| :--- | :--- |
| **Move / Walk (2.5D Lanes)** | `WASD` or `Arrow Keys` |
| **3-Hit Punch Combo** | `J` or `Z` |
| **2-Hit Kick Combo** | `K` or `X` |
| **Jump / Flying Jump Kick** | `Space` (then `J`/`K` mid-air) |
| **Timed Parry / Hold Block** | `H` or `Shift` |
| **Grab & Throw Enemy** | `G` |
| **Activate 10s ULTRA** | `U` or `Enter` |
| **Swap Amigo** | `1`, `2`, `3`, or `Tab` |
| **Instant Test Ultra Reset** | `T` (or `[T] READY ULTRAS` HUD button) |

---

## Run Locally

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:5173/** in your browser.

### Build Static Web Bundle (for Vercel / Netlify / GitHub Pages)
```bash
npm run build
```
Outputs a lightweight static bundle to `dist/`.
