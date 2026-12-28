import * as THREE from 'three';
import { GAME_CONFIG } from '../config.ts';
import { CartoonPuppet2D } from '../rig/CartoonPuppet2D.ts';
import { AnimState } from '../rig/FightAnimations.ts';

export type EnemyTypeKey = 'punk' | 'bruiser' | 'bat' | 'boss';

interface EnemySpec {
  name: string;
  baseName: string;
  aspect: number;
  height: number;
  tint?: number;
  maxHp: number;
  speed: number;
  damage: number;
  scale: number;
  score: number;
  isBoss: boolean;
}

export const ENEMY_TYPES: Record<EnemyTypeKey, EnemySpec> = {
  punk: {
    name: 'AXEL PUNK',
    baseName: 'enemy_punk',
    aspect: 0.553,
    height: 2.85,
    maxHp: 65,
    speed: 3.3,
    damage: 8,
    scale: 1.0,
    score: 250,
    isBoss: false,
  },
  bruiser: {
    name: 'CRUSHER BIGG',
    baseName: 'enemy_bruiser',
    aspect: 0.703,
    height: 3.2,
    maxHp: 110,
    speed: 2.5,
    damage: 14,
    scale: 1.15,
    score: 450,
    isBoss: false,
  },
  bat: {
    name: 'SLUGGER VEX',
    baseName: 'enemy_bruiser',
    aspect: 0.703,
    height: 2.9,
    tint: 0xd8c8ff,
    maxHp: 82,
    speed: 3.7,
    damage: 12,
    scale: 1.04,
    score: 350,
    isBoss: false,
  },
  boss: {
    name: 'KINGPIN BRED',
    baseName: 'enemy_boss',
    aspect: 0.883,
    height: 3.65,
    maxHp: 380,
    speed: 3.6,
    damage: 18,
    scale: 1.32,
    score: 3500,
    isBoss: true,
  },
};

export class Enemy {
  public typeKey: EnemyTypeKey;
  public name: string;
  public maxHp: number;
  public hp: number;
  public speed: number;
  public damage: number;
  public score: number;
  public isBoss: boolean;
  public scale: number;

  public x: number;
  public y = 0;
  public z: number;
  public vx = 0;
  public vy = 0;
  public facing = -1;

  public state: 'idle' | 'walk' | 'windup' | 'attack' | 'hurt' | 'grabbed' | 'thrown' | 'dead' = 'idle';
  public attackMove: 'jab' | 'frontKick' | 'roundhouse' | 'uppercut' = 'jab';
  public stateTimer = 0;
  public attackDuration = 0.3;
  public attackCooldown = 0.6 + Math.random() * 0.7;
  public hitFlashTimer = 0;
  public deadTimer = 0;
  public removed = false;
  public didDamageThisSwing = false;

  public puppet: CartoonPuppet2D;
  public root: THREE.Group;
  private scene: THREE.Scene;
  private bossRing: THREE.Mesh | null = null;

  constructor(typeKey: EnemyTypeKey, x: number, z: number, scene: THREE.Scene) {
    const spec = ENEMY_TYPES[typeKey];
    this.typeKey = typeKey;
    this.name = spec.name;
    this.maxHp = spec.maxHp;
    this.hp = spec.maxHp;
    this.speed = spec.speed;
    this.damage = spec.damage;
    this.score = spec.score;
    this.isBoss = spec.isBoss;
    this.scale = spec.scale;

    this.x = x;
    this.z = z;
    this.scene = scene;

    // 5-part articulated HD-2D Cartoon Puppet for every bad guy & the Boss!
    this.puppet = new CartoonPuppet2D({
      baseName: spec.baseName,
      aspect: spec.aspect,
      height: spec.height,
      tint: spec.tint,
    });
    this.root = this.puppet.root;

    if (spec.isBoss) {
      this.bossRing = new THREE.Mesh(
        new THREE.RingGeometry(1.0, 1.35, 28),
        new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
      );
      this.bossRing.rotation.x = -Math.PI / 2;
      this.bossRing.position.y = 0.05;
      this.root.add(this.bossRing);
    }

    this.root.position.set(x, 0, z);
    scene.add(this.root);
  }

  public takeDamage(amount: number, knockbackDirX: number, launchUp = 0): boolean {
    if (this.state === 'dead') return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.14;
    this.vx = knockbackDirX * (this.isBoss ? 4.8 : 8.5);
    if (launchUp > 0) this.vy = launchUp;

    if (this.hp <= 0) {
      this.state = 'dead';
      this.deadTimer = 1.15;
      this.vy = Math.max(this.vy, 7.5);
      return true;
    } else {
      this.state = 'hurt';
      this.stateTimer = this.isBoss ? 0.22 : 0.38;
      return false;
    }
  }

  public getStrikePoint(): THREE.Vector3 {
    const isKick = this.attackMove === 'frontKick' || this.attackMove === 'roundhouse';
    return this.puppet.getStrikePoint(isKick);
  }

  public update(
    dt: number,
    player: { x: number; y: number; z: number },
    allEnemies: Enemy[],
    onPlayerHit: (damage: number, dir: number, hitPos: THREE.Vector3) => void,
    onBowlingHit: (victim: Enemy, dir: number) => void
  ) {
    if (this.removed) return;

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
      this.puppet.setTint(0xff5555);
    } else if (this.state === 'windup') {
      this.puppet.setTint(0xfff0aa);
    } else {
      this.puppet.resetTint();
    }

    if (this.state === 'grabbed') {
      this.puppet.animate(dt, 'hurt', this.facing, 0.5, this.y);
      this.root.position.set(this.x, this.y, this.z);
      return;
    }

    if (this.y > 0 || this.vy > 0) {
      this.vy += GAME_CONFIG.GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        if (this.state === 'thrown') {
          this.state = this.hp <= 0 ? 'dead' : 'hurt';
          this.stateTimer = 0.45;
        }
      }
    }

    this.x += this.vx * dt;
    this.vx *= Math.pow(this.state === 'thrown' ? 0.22 : 0.025, dt);

    if (this.state === 'thrown' && Math.abs(this.vx) > 3.5) {
      allEnemies.forEach((other) => {
        if (other === this || other.state === 'dead' || other.state === 'hurt' || other.removed) return;
        if (Math.abs(other.x - this.x) < 1.2 && Math.abs(other.z - this.z) < 0.9) {
          onBowlingHit(other, Math.sign(this.vx) || 1);
        }
      });
    }

    if (this.state === 'dead') {
      this.deadTimer -= dt;
      this.puppet.animate(dt, 'knockdown', this.facing, 1, this.y);
      if (this.deadTimer < 0.6) {
        this.root.visible = Math.floor(this.deadTimer * 22) % 2 === 0;
      }
      if (this.deadTimer <= 0) {
        this.scene.remove(this.root);
        this.removed = true;
      }
      this.root.position.set(this.x, this.y, this.z);
      return;
    }

    if (this.state === 'hurt' || this.state === 'thrown') {
      this.stateTimer -= dt;
      this.puppet.animate(dt, this.state === 'thrown' ? 'knockdown' : 'hurt', this.facing, 0.5, this.y);
      if (this.state === 'hurt' && this.stateTimer <= 0 && this.y === 0) {
        this.state = 'idle';
      }
      this.root.position.set(this.x, this.y, this.z);
      return;
    }

    const dx = player.x - this.x;
    const dz = player.z - this.z;
    const distX = Math.abs(dx);
    const distZ = Math.abs(dz);
    this.facing = dx >= 0 ? 1 : -1;

    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    const attackRangeX = 1.75 * this.scale;
    const attackRangeZ = 0.85;
    let anim: AnimState = 'idle';
    let animProgress = 0;

    if (this.state === 'windup') {
      this.stateTimer -= dt;
      anim = 'block';
      if (this.stateTimer <= 0) {
        this.state = 'attack';
        this.attackDuration = this.attackMove === 'roundhouse' ? 0.38 : 0.28;
        this.stateTimer = this.attackDuration;
        this.didDamageThisSwing = false;
      }
    } else if (this.state === 'attack') {
      this.stateTimer -= dt;
      anim = this.attackMove;
      animProgress = 1 - Math.max(0, this.stateTimer / this.attackDuration);
      if (!this.didDamageThisSwing && animProgress >= 0.42) {
        this.didDamageThisSwing = true;
        if (distX < attackRangeX + 0.4 && distZ < attackRangeZ + 0.25 && player.y < 1.25) {
          const bonus = this.attackMove === 'roundhouse' || this.attackMove === 'uppercut' ? 1.35 : 1.0;
          onPlayerHit(Math.round(this.damage * bonus), this.facing, this.getStrikePoint());
        }
      }
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.attackCooldown = this.isBoss ? 0.7 : 0.95 + Math.random() * 0.65;
      }
    } else {
      const desiredX = player.x - this.facing * (1.45 * this.scale);
      const moveX = desiredX - this.x;
      const moveZ = player.z - this.z;
      const mag = Math.hypot(moveX, moveZ);

      if (distX < attackRangeX && distZ < attackRangeZ && this.attackCooldown <= 0) {
        this.state = 'windup';
        const roll = Math.random();
        if (this.isBoss) {
          this.attackMove = roll < 0.35 ? 'roundhouse' : roll < 0.7 ? 'uppercut' : 'frontKick';
        } else {
          this.attackMove = roll < 0.5 ? 'jab' : 'frontKick';
        }
        this.stateTimer = this.isBoss ? 0.26 : 0.34;
      } else if (mag > 0.22) {
        this.state = 'walk';
        this.x += (moveX / mag) * this.speed * dt;
        this.z += (moveZ / mag) * (this.speed * 0.75) * dt;
        this.z = Math.max(GAME_CONFIG.LANE_Z_MIN, Math.min(GAME_CONFIG.LANE_Z_MAX, this.z));
        anim = 'walk';
      } else {
        this.state = 'idle';
        anim = 'idle';
      }
    }

    this.puppet.animate(dt, anim, this.facing, animProgress, this.y);
    this.root.position.set(this.x, this.y, this.z);
    if (this.bossRing) this.bossRing.position.y = 0.05 - this.y;
  }
}
