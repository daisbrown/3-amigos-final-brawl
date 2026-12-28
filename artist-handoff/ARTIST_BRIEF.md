# Artist Brief — 3 Amigos: Final Brawl (2D Sprite Art Guide)

Hi! Thanks again for helping bring **3 Amigos: Final Brawl** to life. This guide is written in plain language—no coding knowledge needed.

We've organized everything into **two tiers** so you can start with the highest-impact **Key Poses** first (which we can also iterate/expand into in-between frames), and only draw the full 30–40 frame animation sets if you want to go further!

---

## 1. Simple Technical Specs (Please Keep Consistent!)

1. **File Format:** Transparent **PNG** (no background color, no floor, no drop shadow—our game draws the ground shadow automatically).
2. **Canvas Size & Framing:**
   - **Recommended canvas:** `1024 × 1024 px` (or `512 × 512 px`) per pose, OR a cleanly spaced sprite sheet grid where nothing overlaps.
   - **Feet Baseline:** Try to keep every standing/walking/punching pose's feet planted at roughly the **same bottom height** (e.g., ~80–100 px from the bottom edge) so the character doesn't bounce up and down when switching poses.
3. **Facing Direction:** Always draw characters **facing RIGHT (`->`)** in a classic 3/4 side-scroller angle (our game flips them automatically when moving left).
4. **Art Style:** Match the bold black ink outlines, heroic comic proportions, and vibrant cel-shading of the existing renders in `current-art/` (*Streets of Rage 4* / *Capcom Final Fight* feel).
5. **Likenesses:** Real face reference photos of P8, Mike, and Skip will be sent privately by email (kept out of the public GitHub repo for privacy).

---

## 2. Phase 1 — Priority Key Poses (The 3 Amigos + Their 3 Ultras)

If you draw **Tier 1 (Key Poses)** first, our game immediately looks 10× more fluid and we can iterate from your drawings to fill out 30–40 frames per fighter!

### Character 1: **P8** (`current-art/01-p8/`)
- **Look:** Short dark brown hair with gray streaks, rugged black leather biker jacket with silver studs over a white t-shirt, wrapped fighter fists, dark blue jeans, black buckle boots.
- **Already Done:** Idle, 4 walk poses, Jab, Uppercut, Front Kick, Flying Jump Kick, 1 Superman flying punch.
- **Tier 1 — Needed Key Poses:**
  1. `p8_block.png` — Defensive guard (both wrapped forearms raised shielding face/chest, knees bent).
  2. `p8_hurt.png` — Recoiling backward from a hit.
  3. `p8_ko.png` — Knocked down flat on his back.
  4. `p8_cross.png` — Heavy right-hand cross punch with torso twisted forward (distinct from his left jab).
- **Tier 1 — P8's Superman Ultra (`p8_ultra_superman.png`):**
  1. `superman_hover_idle.png` — Floating heroically upright with billowing red cape.
  2. `superman_fly_1.png` & `superman_fly_2.png` — Supersonic horizontal flight frames with red cape rippling in two different wave shapes.
  3. `superman_power_punch.png` — Driving both/one glowing fist forward in a supersonic slam.

---

### Character 2: **Mike** (`current-art/02-mike/`)
- **Look:** Short silver/white hair, trimmed white beard, round dark sunglasses, black graphic t-shirt with red/white hockey hurricane crest, dark jeans, white/red/black sneakers.
- **Already Done:** Idle, 4 walk poses, 1 Pirate Captain + Giant Parrot flight pose.
- **Tier 1 — Needed Key Poses (HIGHEST PRIORITY!):**
  1. `mike_jab.png` — Fast straight lead-hand jab punch to the right.
  2. `mike_cross.png` — Heavy twisting power cross punch.
  3. `mike_uppercut.png` — Rising uppercut punch launching upward.
  4. `mike_kick.png` — High front snap kick (leaning back on left leg, right sneaker extended straight right).
  5. `mike_jumpkick.png` — Classic *Final Fight* airborne flying kick (one leg extended right, back leg tucked).
  6. `mike_block.png` — Defensive guard stance (forearms up).
  7. `mike_hurt.png` — Hit recoil pose.
  8. `mike_ko.png` — Knocked down flat.
- **Tier 1 — Mike's Pirate + Giant Parrot Ultra (`mike_ultra_pirate_parrot.png`):**
  *(Weathered Pirates of the Caribbean tricorn hat with feather, red bandana, dark captain coat with gold trim, sunglasses, white beard, cutlass sword, riding on the back of a giant red/yellow/blue Scarlet Macaw Parrot!)*
  1. `parrot_wings_up.png` — Giant parrot wings raised high at top of wingbeat.
  2. `parrot_wings_mid.png` — Wings level gliding (similar to our existing pose).
  3. `parrot_wings_down.png` — Giant parrot wings swept downward at bottom of wingbeat.
  4. `parrot_cutlass_slash.png` — Parrot swooping forward while Mike slashes his gleaming cutlass sword downward/forward!

---

### Character 3: **Skip** (`current-art/03-skip/`)
- **Look:** Black man with shoulder-length brown/black dreadlocks (locs), trimmed salt-and-pepper beard, fitted navy sweater over a collared dress shirt with yellow patterned tie, dark trousers, laced black boots. Martial-arts / karate fighting style!
- **Already Done:** Idle, 4 walk poses, 1 mid-air Black Batman flying karate kick.
- **Tier 1 — Needed Base Key Poses (HIGHEST PRIORITY!):**
  1. `skip_jab.png` — Sharp karate knife-hand strike / straight punch right.
  2. `skip_cross.png` — Power karate palm strike / reverse punch.
  3. `skip_uppercut.png` — Rising karate uppercut / elbow strike.
  4. `skip_kick.png` — High karate front/roundhouse kick (right leg extended high to the right).
  5. `skip_jumpkick.png` — Airborne flying karate side-kick.
  6. `skip_block.png` — Tight karate forearm guard.
  7. `skip_hurt.png` — Hit recoil pose.
  8. `skip_ko.png` — Knocked down flat.
- **Tier 1 — Skip's Grounded Black Batman Ultra (HIGHEST PRIORITY!):**
  *(Same man—his exact lower face, beard, and dreadlocks flowing out the back of a matte-black pointed Bat-cowl with glowing white eyes, matte-black armored Batsuit, gold-outlined black Bat chest emblem, gold utility belt, finned gauntlets, scalloped black cape. **IMPORTANT:** Grounded on his feet—NOT floating!)*
  1. `batman_idle.png` — Standing grounded on the street in a sharp martial-arts Batsuit stance, cape draped behind.
  2. `batman_walk_1.png` & `batman_walk_2.png` — Grounded walking/striding forward in the Batsuit (cape flowing behind).
  3. `batman_jab.png` — Blazing karate knife-hand chop / punch in the Batsuit.
  4. `batman_uppercut.png` — Heavy Bat-gauntlet uppercut.
  5. `batman_kick.png` — Grounded high karate roundhouse kick (we already have `skip_ultra_black_batman.png` for his flying jump kick!).

---

## 3. Tier 2 — Full 30–40 Frame Animation Breakdown (For Silky-Smooth Final Fight Motion)

Once Tier 1 Key Poses look great, here is the exact **36-frame target** per grounded fighter to make movement look as smooth as *Streets of Rage 4* (either hand-drawn or iterated from your Tier 1 key poses):

| Animation | Frame Count | What Each Frame Shows |
| :--- | :---: | :--- |
| **Idle Stance** | 4 frames | Subtle breathing bounce, fists bobbing in guard |
| **Walk Cycle** | 8 frames | Left foot forward → pass → right foot forward → pass (full smooth loop, alternating legs & arms!) |
| **Jab (Punch 1)** | 4 frames | Anticipation → full arm extension → hold → recovery |
| **Cross (Punch 2)** | 4 frames | Hip windup → full power cross → follow-through → recovery |
| **Uppercut (Punch 3)** | 4 frames | Crouch → rising uppercut → peak reach → land |
| **Front / Roundhouse Kick** | 6 frames | Knee chamber → full high leg extension → spin/follow-through → plant foot |
| **Jump & Flying Jump Kick** | 3 frames | Jump crouch → airborne tuck → extended flying kick |
| **Block / Parry** | 1 frame | Solid defensive guard |
| **Hurt & Knockdown (KO)** | 2 frames | Staggered hit recoil → lying knocked out |
| **Total per Grounded Fighter** | **36 frames** | |

**Flying Ultras (P8 Superman & Mike Pirate+Parrot):** Only need **8–12 frames each** (6-frame flight/wingbeat loop + 4-frame attack/cutlass slash).

---

## 4. Optional Phase 2 — Street Bad Guys & Stage Boss (`current-art/04-enemies-phase2/`)

Only if you want to tackle enemies after the 3 Amigos are set! Each bad guy only needs **6–8 simple poses** (Walk 1, Walk 2, Punch, Kick, Hurt, Knockdown):
1. **Axel Punk** (`enemy_punk.png`) — Yellow spiky mohawk, shades, crimson vest, spiked wristbands.
2. **Crusher Bigg** (`enemy_bruiser.png`) — Huge muscular bruiser with wooden baseball bat.
3. **Kingpin Bred — Stage Boss** (`enemy_boss_kingpin.png`) — Towering crime boss in crimson pinstripe suit, aviator shades, gold chain.

---

## 5. How to Deliver Files
Drop finished transparent PNGs into a shared folder, email them back, or send a zip—any naming like `mike_kick.png` or `batman_idle.png` works great, and our code plugs them straight into the game!
