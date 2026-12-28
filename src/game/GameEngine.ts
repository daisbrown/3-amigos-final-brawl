import * as THREE from 'three';
import { FighterDef, GAME_CONFIG, ROSTER } from '../config.ts';
import { FighterModel } from '../fighters/FighterModel.ts';
import { StreetStage } from '../stage/StreetStage.ts';
import { Enemy, EnemyTypeKey } from '../entities/Enemy.ts';
import { EffectsManager } from '../vfx/EffectsManager.ts';
import { AnimState } from '../rig/FightAnimations.ts';
import { sound } from '../audio.ts';

interface WaveDef {
  triggerX: number;
  lockMinX: number;
  lockMaxX: number;
  isBossWave?: boolean;
  spawns: { type: EnemyTypeKey; x: number; z: number }[];
}

const WAVES: WaveDef[] = [
  {
    triggerX: 11,
    lockMinX: 3,
    lockMaxX: 19,
    spawns: [
      { type: 'punk', x: 20, z: -1.2 },
      { type: 'punk', x: 21.5, z: 1.4 },
      { type: 'punk', x: 2.5, z: 0.2 },
    ],
  },
  {
    triggerX: 33,
    lockMinX: 25,
    lockMaxX: 41,
    spawns: [
      { type: 'punk', x: 42, z: -1.5 },
      { type: 'bat', x: 43, z: 1.2 },
      { type: 'bruiser', x: 44, z: 0.0 },
      { type: 'punk', x: 24, z: 0.8 },
    ],
  },
  {
    triggerX: 57,
    lockMinX: 49,
    lockMaxX: 65,
    spawns: [
      { type: 'bat', x: 66, z: -1.8 },
      { type: 'bruiser', x: 67, z: 1.1 },
      { type: 'bat', x: 48, z: -0.5 },
      { type: 'punk', x: 66, z: 0.4 },
    ],
  },
  {
    triggerX: 81,
    lockMinX: 73,
    lockMaxX: 93,
    isBossWave: true,
    spawns: [
      { type: 'boss', x: 91, z: 0.0 },
      { type: 'punk', x: 92, z: -1.8 },
      { type: 'bat', x: 92, z: 1.6 },
    ],
  },
];

export interface HudCallbacks {
  onHudUpdate: (state: unknown) => void;
  onUltraFlash: (def: FighterDef) => void;
  onParryState: (mode: 'none' | 'parry' | 'counter') => void;
  onGoArrow: (show: boolean) => void;
  onToast: (msg: string) => void;
  onGameOver: (score: number) => void;
  onVictory: (score: number) => void;
}

interface FighterRuntime {
  def: FighterDef;
  model: FighterModel;
  hp: number;
  maxHp: number;
  ultraActiveTimer: number;
  ultraCooldownTimer: number;
}

export class GameEngine {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private ui: HudCallbacks;

  private stage: StreetStage;
  private vfx: EffectsManager;
  private fighterStates: FighterRuntime[];
  private enemies: Enemy[] = [];

  private player = {
    activeIndex: 0,
    x: 2,
    y: 0,
    z: 0,
    vy: 0,
    facing: 1,
    animState: 'idle' as AnimState,
    attackTimer: 0,
    attackDuration: 0.25,
    currentMove: 'jab' as AnimState,
    didHitThisAttack: false,
    punchChain: 0,
    kickChain: 0,
    comboChainReset: 0,
    blocking: false,
    guardMeter: 100,         // 0..100 Guard Meter (drains while holding block or absorbing hits)
    guardBroken: false,      // True after hitting 0 until recharged >= 30%
    parryGraceTimer: 0,      // Active for 0.24s on fresh tap of H/Shift (timed parry!)
    parryWindowTimer: 0,
    parryTarget: null as Enemy | null,
    grabbedEnemy: null as Enemy | null,
    invulnTimer: 0,
    ultraContactTick: 0,
  };

  private currentWaveIndex = 0;
  private waveActive = false;
  private cameraX = 2;
  private score = 0;
  private comboCount = 0;
  private comboResetTimer = 0;
  private lastHitEnemy: Enemy | null = null;

  private running = false;
  private gameOver = false;
  private victory = false;
  private keys = new Set<string>();
  private lastTime = 0;

  constructor(canvas: HTMLCanvasElement, uiCallbacks: HudCallbacks) {
    this.ui = uiCallbacks;

    // Preload custom rendered Ultra voice yells!
    sound.preloadVoices(ROSTER.map((r) => r.ultraVoice));

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x11131f);
    this.scene.fog = new THREE.Fog(0x11131f, 24, 58);

    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 120);
    this.camera.position.set(2, 5.2, 10.8);
    this.camera.lookAt(2, 1.5, -0.5);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const hemi = new THREE.HemisphereLight(0xa3b8ff, 0x2c2030, 1.2);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff1d6, 1.5);
    dirLight.position.set(14, 24, 14);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(dirLight);

    this.stage = new StreetStage(this.scene);
    this.vfx = new EffectsManager(this.scene);

    this.fighterStates = ROSTER.map((def) => {
      const model = new FighterModel(def);
      model.root.visible = false;
      this.scene.add(model.root);
      return {
        def,
        model,
        hp: def.stats.maxHp,
        maxHp: def.stats.maxHp,
        ultraActiveTimer: 0,
        ultraCooldownTimer: GAME_CONFIG.STARTING_ULTRA_READY ? 0 : GAME_CONFIG.ULTRA_COOLDOWN,
      };
    });

    this.bindEvents();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  private bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (!this.running || this.gameOver || this.victory) return;

      const isNewPress = !this.keys.has(code);
      this.keys.add(code);
      if (!isNewPress) return;

      if (code === 'KeyJ' || code === 'KeyZ') this.triggerPunch();
      if (code === 'KeyK' || code === 'KeyX') this.triggerKick();
      if (code === 'KeyG') this.triggerGrabOrThrow();
      if (code === 'KeyH' || code === 'ShiftLeft' || code === 'ShiftRight') {
        // Fresh tap opens the timed 240ms Perfect Parry window (only if guard isn't broken!)
        if (!this.player.guardBroken) {
          this.player.parryGraceTimer = 0.24;
        }
      }
      if (code === 'Space' || code === 'KeyL' || code === 'KeyC') this.triggerJump();
      if (code === 'KeyU' || code === 'Enter') this.triggerUltra();

      if (code === 'Digit1') this.swapFighter(0);
      if (code === 'Digit2') this.swapFighter(1);
      if (code === 'Digit3') this.swapFighter(2);
      if (code === 'Tab') {
        e.preventDefault();
        this.swapFighter((this.player.activeIndex + 1) % 3);
      }
      if (code === 'KeyT') this.readyAllUltras();
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  public startGame(startingIndex = 0) {
    sound.ensureContext();
    sound.setBossMusic(false);
    sound.startBGM();

    this.enemies.forEach((en) => this.scene.remove(en.root));
    this.enemies = [];
    this.stage.resetProps();

    this.fighterStates.forEach((fs) => {
      fs.hp = fs.maxHp;
      fs.ultraActiveTimer = 0;
      fs.ultraCooldownTimer = GAME_CONFIG.STARTING_ULTRA_READY ? 0 : GAME_CONFIG.ULTRA_COOLDOWN;
      fs.model.setUltraMode(false);
      fs.model.root.visible = false;
    });

    this.player.activeIndex = startingIndex;
    this.player.x = 2;
    this.player.y = 0;
    this.player.z = 0;
    this.player.vy = 0;
    this.player.facing = 1;
    this.player.animState = 'idle';
    this.player.attackTimer = 0;
    this.player.guardMeter = 100;
    this.player.guardBroken = false;
    this.player.parryGraceTimer = 0;
    this.player.parryWindowTimer = 0;
    this.player.parryTarget = null;
    this.player.grabbedEnemy = null;
    this.player.invulnTimer = 0;
    this.ui.onParryState('none');

    this.getActiveFighter().model.root.visible = true;
    this.getActiveFighter().model.root.position.set(this.player.x, 0, this.player.z);

    this.currentWaveIndex = 0;
    this.waveActive = false;
    this.cameraX = 2;
    this.score = 0;
    this.comboCount = 0;
    this.comboResetTimer = 0;
    this.lastHitEnemy = null;
    this.gameOver = false;
    this.victory = false;
    this.running = true;

    this.ui.onGoArrow(true);
    this.pushHudState();
  }

  private getActiveFighter(): FighterRuntime {
    return this.fighterStates[this.player.activeIndex];
  }

  public swapFighter(newIndex: number) {
    if (newIndex === this.player.activeIndex) return;
    if (this.fighterStates[newIndex].hp <= 0) return;

    this.releaseGrab();
    const prev = this.getActiveFighter();
    prev.model.root.visible = false;

    this.player.activeIndex = newIndex;
    const next = this.getActiveFighter();
    next.model.root.visible = true;
    next.model.root.position.set(this.player.x, this.player.y, this.player.z);
    this.vfx.spawnShockwaveRing(this.player.x, 0.1, this.player.z, next.def.accentColor);
    sound.swap();
    // Play their signature rendered voice yell when swapping in!
    sound.playVoice(next.def.ultraVoice);
    this.ui.onToast(`${next.def.name}: "${next.def.ultraYellText}"`);
    this.pushHudState();
  }

  public readyAllUltras() {
    this.fighterStates.forEach((fs) => {
      fs.ultraCooldownTimer = 0;
    });
    sound.pickup();
    this.ui.onToast('TEST MODE: ALL 3 ULTRAS READY! PRESS [U] OR [ENTER]');
    this.pushHudState();
  }

  private releaseGrab() {
    if (this.player.grabbedEnemy) {
      if (this.player.grabbedEnemy.state === 'grabbed') {
        this.player.grabbedEnemy.state = 'idle';
      }
      this.player.grabbedEnemy = null;
    }
  }

  private triggerJump() {
    this.releaseGrab();
    const active = this.getActiveFighter();
    if (active.ultraActiveTimer > 0 && active.def.ultraType === 'pirate') {
      this.player.vy = 6.5;
      sound.jump();
      this.vfx.spawnParrotFeathers(this.player.x, this.player.y + 1.0, this.player.z);
      return;
    }

    if (this.player.y <= 0.01 && this.player.animState !== 'hurt') {
      this.player.vy = GAME_CONFIG.JUMP_VELOCITY;
      this.player.animState = 'jump';
      sound.jump();
    }
  }

  private executeSuperCounter() {
    const active = this.getActiveFighter();
    const target = this.player.parryTarget;
    this.player.parryWindowTimer = 0;
    this.player.parryTarget = null;
    this.ui.onParryState('counter');
    setTimeout(() => this.ui.onParryState('none'), 650);

    this.startMove('uppercut', 0.36);
    this.player.didHitThisAttack = true; // We resolve the massive super counter hit immediately!
    this.player.invulnTimer = 0.65;

    const superDmg = Math.round(active.def.stats.power * 2.8);
    if (target && !target.removed && target.state !== 'dead') {
      const dir = target.x >= this.player.x ? 1 : -1;
      this.player.facing = dir;
      const killed = target.takeDamage(superDmg, dir, 10.5);
      target.vx = dir * 16.5;
      target.state = killed ? 'dead' : 'thrown';
      this.lastHitEnemy = target;
      this.score += killed ? target.score + 400 : 400;
      this.comboCount += 2;
      this.comboResetTimer = 2.6;
      this.vfx.spawnHitBurst(target.x, 1.45, target.z, 0x00f5d4, 18, true);
      this.vfx.spawnShockwaveRing(target.x, 0.2, target.z, 0xffd166);
    }

    sound.superCounter();
    this.vfx.addHitStop(0.14);
    this.vfx.addShake(0.45, 0.3);
  }

  private triggerPunch() {
    if (this.player.animState === 'hurt') return;

    // During Parry pause window, pressing Punch unleashes SUPER COUNTER PUNCH!
    if (this.player.parryWindowTimer > 0) {
      this.executeSuperCounter();
      return;
    }

    // If holding a grabbed enemy, knee/throw them!
    if (this.player.grabbedEnemy) {
      this.executeThrow();
      return;
    }

    const active = this.getActiveFighter();
    const isBatmanUltra = active.ultraActiveTimer > 0 && active.def.ultraType === 'batman';

    // Airborne Flying Jump Kick!
    if (this.player.y > 0.25 && active.def.ultraType !== 'pirate') {
      this.startMove('jumpKick', 0.36);
      sound.whiff();
      return;
    }

    if (this.player.attackTimer > 0.06 && !isBatmanUltra) return;

    if (isBatmanUltra) {
      this.startMove('karateCombo', 0.22);
      sound.karateChop();
      return;
    }

    // 3-Hit Final Fight Punch Combo: Jab -> Cross -> Uppercut Launcher!
    const moves: AnimState[] = ['jab', 'cross', 'uppercut'];
    const move = moves[this.player.punchChain % 3];
    this.player.punchChain = (this.player.punchChain + 1) % 3;
    this.player.comboChainReset = 0.75;

    const dur = (move === 'uppercut' ? 0.34 : 0.22) / active.def.stats.attackSpeed;
    this.startMove(move, dur);
    sound.whiff();
  }

  private triggerKick() {
    if (this.player.animState === 'hurt') return;
    if (this.player.parryWindowTimer > 0) {
      this.executeSuperCounter();
      return;
    }
    if (this.player.grabbedEnemy) {
      this.executeThrow();
      return;
    }

    const active = this.getActiveFighter();
    const isBatmanUltra = active.ultraActiveTimer > 0 && active.def.ultraType === 'batman';

    if (this.player.y > 0.25 && active.def.ultraType !== 'pirate') {
      this.startMove('jumpKick', 0.36);
      sound.whiff();
      return;
    }

    if (this.player.attackTimer > 0.06 && !isBatmanUltra) return;

    if (isBatmanUltra) {
      this.startMove('karateCombo', 0.22);
      sound.karateChop();
      return;
    }

    // 2-Hit Kick Combo: Front Snap Kick -> Spinning Roundhouse Kick!
    const move: AnimState = this.player.kickChain % 2 === 0 ? 'frontKick' : 'roundhouse';
    this.player.kickChain = (this.player.kickChain + 1) % 2;
    this.player.comboChainReset = 0.8;

    const dur = (move === 'roundhouse' ? 0.36 : 0.27) / active.def.stats.attackSpeed;
    this.startMove(move, dur);
    sound.whiff();
  }

  private triggerGrabOrThrow() {
    if (this.player.animState === 'hurt' || this.player.y > 0.1) return;

    if (this.player.grabbedEnemy) {
      this.executeThrow();
      return;
    }

    // Find closest enemy within grab range (cannot grab giant Boss)
    const target = this.enemies.find(
      (e) =>
        !e.isBoss &&
        !e.removed &&
        e.state !== 'dead' &&
        e.state !== 'thrown' &&
        Math.abs(e.x - this.player.x) < 1.85 &&
        Math.abs(e.z - this.player.z) < 0.95
    );

    if (target) {
      this.player.grabbedEnemy = target;
      target.state = 'grabbed';
      this.player.facing = target.x >= this.player.x ? 1 : -1;
      sound.grab();
      this.ui.onToast('GRABBED! PRESS [G], [J], OR [K] TO HURL!');
    }
  }

  private executeThrow() {
    const en = this.player.grabbedEnemy;
    if (!en) return;
    this.player.grabbedEnemy = null;

    this.startMove('throw', 0.32);
    en.state = 'thrown';
    en.vx = this.player.facing * 15.5;
    en.vy = 8.2;
    en.takeDamage(22, this.player.facing, 8.2);
    en.state = 'thrown';
    this.lastHitEnemy = en;
    this.score += 180;
    this.comboCount++;
    this.comboResetTimer = 2.4;

    sound.heavyHit();
    this.vfx.addShake(0.26, 0.18);
    this.vfx.spawnHitBurst(en.x, 1.3, en.z, 0xffbe0b, 12, true);
  }

  private startMove(move: AnimState, duration: number) {
    this.player.currentMove = move;
    this.player.animState = move;
    this.player.attackDuration = duration;
    this.player.attackTimer = duration;
    this.player.didHitThisAttack = false;
  }

  private triggerUltra() {
    const active = this.getActiveFighter();
    if (active.ultraActiveTimer > 0) return;
    if (active.ultraCooldownTimer > 0) {
      this.ui.onToast(`ULTRA RECHARGING (${Math.ceil(active.ultraCooldownTimer)}s) — PRESS [T] TO TEST NOW`);
      return;
    }

    this.releaseGrab();
    active.ultraActiveTimer = GAME_CONFIG.ULTRA_DURATION;
    active.ultraCooldownTimer = GAME_CONFIG.ULTRA_COOLDOWN;
    active.model.setUltraMode(true);

    // Street Fighter Ultra Freeze + Flash + Rendered Voice Yell!
    this.vfx.addHitStop(0.42);
    this.vfx.addShake(0.45, 0.45);
    this.vfx.spawnShockwaveRing(this.player.x, 0.2, this.player.z, active.def.ultraColor);
    sound.ultraActivate(active.def.ultraType, active.def.ultraVoice);

    if (active.def.ultraType === 'pirate') {
      this.player.y = 1.65;
      this.vfx.spawnParrotFeathers(this.player.x, 1.8, this.player.z);
    }

    this.ui.onUltraFlash(active.def);
    this.pushHudState();
  }

  private resolveAttackHits(damageMult = 1.0, customRangeX?: number, customRangeZ?: number, launchUp = 0) {
    const active = this.getActiveFighter();
    const move = this.player.currentMove;
    const isKick = move === 'frontKick' || move === 'roundhouse' || move === 'jumpKick' || move === 'karateCombo';
    const isHeavy = move === 'uppercut' || move === 'roundhouse' || move === 'jumpKick' || active.ultraActiveTimer > 0;

    const rangeX = customRangeX ?? (isKick ? 2.45 : 2.15) * (active.ultraActiveTimer > 0 ? 1.3 : 1.0);
    const rangeZ = customRangeZ ?? (active.ultraActiveTimer > 0 ? 1.6 : 1.2);
    const baseDmg = active.def.stats.power * (isHeavy ? 1.45 : isKick ? 1.2 : 1.0) * damageMult;
    const finalDmg = Math.round(active.ultraActiveTimer > 0 ? baseDmg * 2.0 : baseDmg);

    // Exact 3D fist/foot contact point from skeleton!
    const contactPt = active.model.getStrikePoint(isKick);
    let landedAny = false;

    this.enemies.forEach((en) => {
      if (en.state === 'dead' || en.removed) return;
      const dx = en.x - this.player.x;
      const dz = Math.abs(en.z - this.player.z);
      const inFront = active.ultraActiveTimer > 0 || move === 'roundhouse' || dx * this.player.facing >= -0.4;

      if (inFront && Math.abs(dx) <= rangeX && dz <= rangeZ) {
        const knockDir = dx >= 0 ? 1 : -1;
        const launch = launchUp || (isHeavy ? 8.2 : 0);
        const killed = en.takeDamage(finalDmg, knockDir, launch);
        this.lastHitEnemy = en;
        landedAny = true;

        this.comboCount++;
        this.comboResetTimer = 2.4;
        this.score += killed ? en.score : 60;

        const sparkColor =
          active.ultraActiveTimer > 0 ? active.def.ultraColor : isKick ? 0xff9f1c : 0xffd166;
        // Spawn sparks + blood right at the fist/foot contact point!
        this.vfx.spawnHitBurst(
          (contactPt.x + en.x) * 0.5,
          Math.max(0.8, contactPt.y),
          (contactPt.z + en.z) * 0.5,
          sparkColor,
          isHeavy ? 14 : 9,
          true
        );
        if (killed) {
          this.vfx.spawnShockwaveRing(en.x, 0.15, en.z, 0xe63946);
        }
      }
    });

    this.stage.props.forEach((prop) => {
      if (prop.broken) return;
      if (Math.abs(prop.x - this.player.x) <= rangeX && Math.abs(prop.z - this.player.z) <= rangeZ + 0.3) {
        prop.hp -= finalDmg;
        landedAny = true;
        if (prop.hp <= 0) {
          prop.broken = true;
          prop.mesh.visible = false;
          sound.barrelBreak();
          this.vfx.spawnWoodSplinters(prop.x, 0, prop.z);
          this.stage.spawnPickup(prop.x, prop.z, prop.drop);
        }
      }
    });

    if (landedAny) {
      if (isHeavy) {
        sound.heavyHit();
        this.vfx.addShake(0.24, 0.15);
        this.vfx.addHitStop(0.05);
      } else if (isKick) {
        sound.kick();
        this.vfx.addShake(0.14, 0.1);
        this.vfx.addHitStop(0.035);
      } else {
        sound.punch();
        this.vfx.addShake(0.1, 0.08);
      }
    }
  }

  private onPlayerHit(damage: number, knockDir: number, hitPos: THREE.Vector3, attacker?: Enemy) {
    const active = this.getActiveFighter();
    if (active.ultraActiveTimer > 0 || this.player.invulnTimer > 0 || this.player.parryWindowTimer > 0) return;

    this.releaseGrab();

    // Timed PERFECT PARRY: only triggers if H/Shift was freshly tapped within 240ms of impact!
    if (this.player.blocking && this.player.parryGraceTimer > 0) {
      this.player.parryGraceTimer = 0;
      this.player.parryWindowTimer = 1.15;
      this.player.parryTarget = attacker ?? null;
      this.player.invulnTimer = 0.5;
      if (attacker) {
        attacker.state = 'hurt';
        attacker.stateTimer = 1.1;
      }
      sound.parry();
      this.vfx.addShake(0.18, 0.12);
      this.vfx.spawnHitBurst(hitPos.x, hitPos.y, hitPos.z, 0x00f5d4, 14, false);
      this.vfx.spawnShockwaveRing(hitPos.x, 0.25, hitPos.z, 0x00f5d4);
      this.ui.onParryState('parry');
      this.pushHudState();
      return;
    }

    // Holding Block (past parry window): regular guard — cuts damage 80% & drains Guard Meter!
    if (this.player.blocking) {
      const chip = Math.max(1, Math.round(damage * 0.2));
      active.hp = Math.max(1, active.hp - chip);
      this.player.guardMeter = Math.max(0, this.player.guardMeter - 22);
      this.player.x += knockDir * 0.35;
      this.player.invulnTimer = 0.25;
      sound.blockHit();
      this.vfx.spawnHitBurst(hitPos.x, hitPos.y, hitPos.z, 0x94a3b8, 6, false);

      if (this.player.guardMeter <= 0) {
        this.player.guardBroken = true;
        this.player.blocking = false;
        this.player.animState = 'hurt';
        this.player.invulnTimer = 0.45;
        sound.barrelBreak();
        this.vfx.addShake(0.28, 0.2);
        this.ui.onToast('GUARD BREAK! RECHARGING...');
      }
      this.pushHudState();
      return;
    }

    active.hp = Math.max(0, active.hp - damage);
    this.player.invulnTimer = 0.55;
    this.player.animState = 'hurt';
    this.player.attackTimer = 0;
    this.player.x += knockDir * 0.65;
    this.comboCount = 0;

    sound.hurt();
    this.vfx.addShake(0.24, 0.18);
    this.vfx.spawnHitBurst(hitPos.x, hitPos.y, hitPos.z, 0xff4d6d, 9, true);

    if (active.hp <= 0) {
      const nextAlive = this.fighterStates.findIndex((fs) => fs.hp > 0);
      if (nextAlive !== -1) {
        this.ui.onToast(`${active.def.name} KO! TAGGING IN ${this.fighterStates[nextAlive].def.name}!`);
        this.swapFighter(nextAlive);
      } else {
        this.gameOver = true;
        this.running = false;
        sound.stopBGM();
        this.ui.onGameOver(this.score);
      }
    }
    this.pushHudState();
  }

  private updateWaveLogic() {
    if (this.currentWaveIndex >= WAVES.length) return;
    const wave = WAVES[this.currentWaveIndex];

    if (!this.waveActive && this.player.x >= wave.triggerX) {
      this.waveActive = true;
      this.ui.onGoArrow(false);

      wave.spawns.forEach((sp) => {
        this.enemies.push(new Enemy(sp.type, sp.x, sp.z, this.scene));
      });

      if (wave.isBossWave) {
        this.ui.onToast('WARNING: BIG BAD GUY — KINGPIN BRED!');
        sound.setBossMusic(true);
      }
    }

    if (this.waveActive) {
      const alive = this.enemies.some((e) => !e.removed && e.state !== 'dead');
      if (!alive) {
        this.waveActive = false;
        this.currentWaveIndex++;
        if (this.currentWaveIndex >= WAVES.length) {
          this.victory = true;
          this.running = false;
          sound.stopBGM();
          this.ui.onVictory(this.score);
        } else {
          this.ui.onGoArrow(true);
          sound.goArrow();
        }
      }
    }
  }

  private update(dt: number) {
    if (this.vfx.hitStopTimer > 0) {
      this.vfx.hitStopTimer -= dt;
      this.vfx.update(dt * 0.2);
      return;
    }

    // Parry time-pause window: freezes combat so you can press [J] or [K] for SUPER COUNTER PUNCH!
    if (this.player.parryWindowTimer > 0) {
      this.player.parryWindowTimer = Math.max(0, this.player.parryWindowTimer - dt);
      this.vfx.update(dt * 0.15);
      if (this.player.parryWindowTimer === 0) {
        this.player.parryTarget = null;
        this.ui.onParryState('none');
      }
      return;
    }

    // Update Ultra timers & cooldowns
    this.fighterStates.forEach((fs) => {
      if (fs.ultraActiveTimer > 0) {
        fs.ultraActiveTimer = Math.max(0, fs.ultraActiveTimer - dt);
        if (fs.ultraActiveTimer === 0) fs.model.setUltraMode(false);
      } else if (fs.ultraCooldownTimer > 0) {
        fs.ultraCooldownTimer = Math.max(0, fs.ultraCooldownTimer - dt);
      }
    });

    const active = this.getActiveFighter();
    const ultraType = active.ultraActiveTimer > 0 ? active.def.ultraType : null;

    if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;
    if (this.player.parryGraceTimer > 0) {
      this.player.parryGraceTimer = Math.max(0, this.player.parryGraceTimer - dt);
    }
    if (this.player.comboChainReset > 0) {
      this.player.comboChainReset -= dt;
      if (this.player.comboChainReset <= 0) {
        this.player.punchChain = 0;
        this.player.kickChain = 0;
      }
    }
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboCount = 0;
    }

    // Hold Shift or H to Block (drains Guard Meter; cannot hold forever!)
    const wantsBlock =
      (this.keys.has('KeyH') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      this.player.attackTimer <= 0 &&
      this.player.y <= 0.05 &&
      !this.player.grabbedEnemy &&
      ultraType === null;

    this.player.blocking = wantsBlock && !this.player.guardBroken && this.player.guardMeter > 0;

    if (this.player.blocking) {
      this.player.guardMeter = Math.max(0, this.player.guardMeter - 34 * dt);
      if (this.player.guardMeter <= 0) {
        this.player.guardBroken = true;
        this.player.blocking = false;
        this.player.animState = 'hurt';
        sound.barrelBreak();
        this.ui.onToast('GUARD BREAK! RECHARGING...');
      }
    } else {
      this.player.guardMeter = Math.min(100, this.player.guardMeter + 26 * dt);
      if (this.player.guardBroken && this.player.guardMeter >= 30) {
        this.player.guardBroken = false;
      }
    }

    // Movement
    let moveX = 0;
    let moveZ = 0;
    if (!this.player.blocking) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
    }
    if (moveX !== 0) this.player.facing = moveX > 0 ? 1 : -1;

    let speed = active.def.stats.speed;
    if (ultraType === 'superman') speed *= 2.35;
    else if (ultraType === 'pirate') speed *= 1.85;
    else if (ultraType === 'batman') speed *= 1.45;
    else if (this.player.grabbedEnemy) speed *= 0.4;

    const canMove = this.player.animState !== 'hurt' && (this.player.attackTimer <= 0 || ultraType !== null || this.player.y > 0.05);
    let moveSpeedRatio = 0;

    if (canMove && (moveX !== 0 || moveZ !== 0)) {
      const len = Math.hypot(moveX, moveZ);
      this.player.x += (moveX / len) * speed * dt;
      this.player.z += (moveZ / len) * (speed * 0.72) * dt;
      moveSpeedRatio = 1;
    }

    // Clamp bounds
    this.player.z = Math.max(GAME_CONFIG.LANE_Z_MIN, Math.min(GAME_CONFIG.LANE_Z_MAX, this.player.z));
    let minX = 0;
    let maxX = GAME_CONFIG.STAGE_LENGTH;
    if (this.waveActive && this.currentWaveIndex < WAVES.length) {
      minX = WAVES[this.currentWaveIndex].lockMinX;
      maxX = WAVES[this.currentWaveIndex].lockMaxX;
    }
    this.player.x = Math.max(minX, Math.min(maxX, this.player.x));

    // Keep grabbed enemy pinned in front of fighter's hands
    if (this.player.grabbedEnemy) {
      this.player.grabbedEnemy.x = this.player.x + this.player.facing * 1.1;
      this.player.grabbedEnemy.z = this.player.z;
      this.player.grabbedEnemy.facing = -this.player.facing;
    }

    // Vertical physics
    if (ultraType === 'pirate') {
      const targetHoverY = 1.6 + Math.sin(performance.now() * 0.007) * 0.35;
      this.player.y += (targetHoverY - this.player.y) * Math.min(1, dt * 6);
      this.player.vy = 0;
    } else if (ultraType === 'superman' && moveSpeedRatio > 0) {
      this.player.y += (0.55 - this.player.y) * Math.min(1, dt * 10);
      this.player.vy = 0;
    } else if (this.player.y > 0 || this.player.vy > 0) {
      this.player.vy += GAME_CONFIG.GRAVITY * dt;
      this.player.y += this.player.vy * dt;
      if (this.player.y <= 0) {
        this.player.y = 0;
        this.player.vy = 0;
        if (this.player.animState === 'jump' || this.player.animState === 'jumpKick') {
          this.player.animState = 'idle';
        }
      }
    }

    // Attack progress & hit check
    if (this.player.attackTimer > 0) {
      this.player.attackTimer -= dt;
      const prog = 1 - Math.max(0, this.player.attackTimer / this.player.attackDuration);
      if (!this.player.didHitThisAttack && prog >= 0.38) {
        this.player.didHitThisAttack = true;
        this.resolveAttackHits();
      }
      if (this.player.attackTimer <= 0) {
        this.player.animState = this.player.y > 0.05 ? 'jump' : 'idle';
      }
    } else if (this.player.animState === 'hurt') {
      if (this.player.invulnTimer < 0.3) this.player.animState = 'idle';
    } else if (this.player.grabbedEnemy) {
      this.player.animState = 'grab';
    } else if (this.player.blocking) {
      this.player.animState = 'block';
    } else if (this.player.y > 0.08 && ultraType !== 'pirate') {
      this.player.animState = 'jump';
    } else {
      this.player.animState = moveSpeedRatio > 0 ? (ultraType ? 'run' : 'walk') : 'idle';
    }

    // Superman & Pirate Parrot invincible contact plowing!
    if (ultraType === 'superman' || ultraType === 'pirate') {
      this.player.ultraContactTick -= dt;
      if (this.player.ultraContactTick <= 0) {
        this.player.ultraContactTick = 0.22;
        if (ultraType === 'pirate') {
          this.vfx.spawnParrotFeathers(this.player.x, this.player.y + 0.8, this.player.z);
        } else if (moveSpeedRatio > 0) {
          this.vfx.spawnShockwaveRing(this.player.x, 0.25, this.player.z, 0x00b4ff);
        }
        this.resolveAttackHits(0.95, 2.4, 1.55, 8.5);
      }
    }

    // Food pickups
    this.stage.pickups.forEach((pk) => {
      if (pk.collected) return;
      if (Math.hypot(pk.x - this.player.x, pk.z - this.player.z) < 1.25) {
        pk.collected = true;
        pk.mesh.visible = false;
        active.hp = Math.min(active.maxHp, active.hp + pk.heal);
        this.score += pk.score;
        sound.pickup();
        this.ui.onToast(`+${pk.heal} HP! (${pk.type.toUpperCase()})`);
      }
    });

    // Animate active 3D skeleton!
    const attackProg =
      this.player.attackTimer > 0
        ? 1 - Math.max(0, this.player.attackTimer / this.player.attackDuration)
        : 0;
    active.model.root.position.set(this.player.x, this.player.y, this.player.z);
    active.model.animate(dt, this.player.animState, this.player.facing, moveSpeedRatio, attackProg, this.player.y);

    // Waves & Enemies
    this.updateWaveLogic();
    this.enemies.forEach((en) => {
      en.update(
        dt,
        this.player,
        this.enemies,
        (dmg, dir, hitPos) => this.onPlayerHit(dmg, dir, hitPos, en),
        (victim, dir) => {
          victim.takeDamage(18, dir, 6.5);
          sound.heavyHit();
          this.vfx.spawnHitBurst(victim.x, 1.2, victim.z, 0xffbe0b, 10, true);
        }
      );
    });
    this.enemies = this.enemies.filter((en) => !en.removed);

    this.stage.update(dt);
    this.vfx.update(dt);

    // Camera tracking
    let targetCamX = this.player.x + 1.5;
    if (this.waveActive && this.currentWaveIndex < WAVES.length) {
      const w = WAVES[this.currentWaveIndex];
      targetCamX = (w.lockMinX + w.lockMaxX) / 2;
    }
    targetCamX = Math.max(2, Math.min(GAME_CONFIG.STAGE_LENGTH - 6, targetCamX));
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 5);

    const shake = this.vfx.getShakeOffset();
    const ultraZoom = active.ultraActiveTimer > 9.3 ? -1.4 : 0;
    this.camera.position.set(this.cameraX + shake.x, 5.2 + shake.y, 10.8 + ultraZoom);
    this.camera.lookAt(this.cameraX, 1.5, -0.5);

    this.pushHudState();
  }

  private pushHudState() {
    const active = this.getActiveFighter();
    const boss = this.enemies.find((e) => e.isBoss && e.state !== 'dead');
    this.ui.onHudUpdate({
      activeIndex: this.player.activeIndex,
      fighters: this.fighterStates.map((fs) => ({
        id: fs.def.id,
        name: fs.def.name,
        portrait: fs.def.portrait,
        hp: fs.hp,
        maxHp: fs.maxHp,
        ultraActive: fs.ultraActiveTimer,
        ultraCooldown: fs.ultraCooldownTimer,
        ultraName: fs.def.ultraName,
        accentColor: fs.def.accentColor,
      })),
      score: this.score,
      combo: this.comboCount,
      wave: Math.min(this.currentWaveIndex + 1, WAVES.length),
      totalWaves: WAVES.length,
      targetEnemy:
        this.lastHitEnemy && !this.lastHitEnemy.removed
          ? {
              name: this.lastHitEnemy.name,
              hp: this.lastHitEnemy.hp,
              maxHp: this.lastHitEnemy.maxHp,
              isBoss: this.lastHitEnemy.isBoss,
            }
          : null,
      boss: boss ? { name: boss.name, hp: boss.hp, maxHp: boss.maxHp } : null,
      activeUltraType: active.ultraActiveTimer > 0 ? active.def.ultraType : null,
      guardMeter: this.player.guardMeter,
      guardBroken: this.player.guardBroken,
    });
  }

  private animate(now: number) {
    requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000 || 0.016);
    this.lastTime = now;

    if (this.running) {
      this.update(dt);
    } else {
      this.camera.position.x = 6 + Math.sin(now * 0.0003) * 3;
      this.camera.lookAt(this.camera.position.x, 1.8, -2);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
