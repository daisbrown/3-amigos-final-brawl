import * as THREE from 'three';
import { FighterDef, UltraType } from '../config.ts';
import { CartoonPuppet2D, PoseManifest } from '../rig/CartoonPuppet2D.ts';
import { AnimState } from '../rig/FightAnimations.ts';

const loader = new THREE.TextureLoader();

function loadCrisp(url: string): THREE.Texture {
  const tex = loader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const FIGHTER_POSES: Record<string, PoseManifest> = {
  amigo1: {
    walk: [
      './assets/sprites/p8_walk_walk0.png',
      './assets/sprites/p8_walk_walk1.png',
      './assets/sprites/p8_walk_walk2.png',
      './assets/sprites/p8_walk_walk3.png',
    ],
    jab: './assets/sprites/p8_fight_jab.png',
    uppercut: './assets/sprites/p8_fight_uppercut.png',
    kick: './assets/sprites/p8_fight_kick.png',
    jumpKick: './assets/sprites/p8_fight_jumpkick.png',
  },
  amigo2: {
    walk: [
      './assets/sprites/mike_walk_walk0.png',
      './assets/sprites/mike_walk_walk1.png',
      './assets/sprites/mike_walk_walk2.png',
      './assets/sprites/mike_walk_walk3.png',
    ],
  },
  amigo3: {
    walk: [
      './assets/sprites/skip_walk_walk0.png',
      './assets/sprites/skip_walk_walk1.png',
      './assets/sprites/skip_walk_walk2.png',
      './assets/sprites/skip_walk_walk3.png',
    ],
  },
};

const BASE_ASPECTS: Record<string, number> = {
  amigo1: 0.599,
  amigo2: 0.599,
  amigo3: 0.611,
};

const ULTRA_DIMS: Record<string, { aspect: number; height: number }> = {
  amigo1: { aspect: 1.601, height: 2.85 },
  amigo2: { aspect: 1.603, height: 3.35 },
  amigo3: { aspect: 1.369, height: 3.05 },
};

interface UltraRig {
  mesh: THREE.SkinnedMesh;
  rootBone: THREE.Bone;
  bones: THREE.Bone[]; // [root, partA, partB, partC]
  restPos: THREE.Vector3[];
}

/**
 * Builds a custom 2D weighted SkinnedMesh for each Ultra render so:
 * - Superman: billowing red cape + punching right arm + trailing flying legs!
 * - Captain Mike + Parrot: flapping upper & lower parrot wings + swinging cutlass arm + bobbing tail!
 * - Black Batman: snapping karate kicking leg + punching arm + billowing scalloped Bat-cape!
 */
function buildUltraSkinnedMesh(ultraType: UltraType, url: string, W: number, H: number): UltraRig {
  const geo = new THREE.PlaneGeometry(W, H, 28, 24);
  geo.translate(0, H * 0.5, 0);

  const pos = geo.attributes.position;
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];

  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / W + 0.5;
    const v = pos.getY(i) / H;

    let w1 = 0;
    let w2 = 0;
    let w3 = 0;

    if (ultraType === 'superman') {
      // Bone 1: Billowing red cape (left side u < 0.44, v > 0.36)
      w1 = (1 - smoothstep(0.32, 0.48, u)) * smoothstep(0.32, 0.48, v);
      // Bone 2: Extended punching right arm & glowing fist (u > 0.64, v > 0.46)
      w2 = smoothstep(0.60, 0.72, u) * smoothstep(0.42, 0.54, v);
      // Bone 3: Trailing flying legs & red boots (u < 0.50, v < 0.46)
      w3 = (1 - smoothstep(0.40, 0.54, u)) * (1 - smoothstep(0.36, 0.50, v));
    } else if (ultraType === 'pirate') {
      // Bone 1: Parrot's huge upper-left wing (u < 0.46, v > 0.38)
      w1 = (1 - smoothstep(0.34, 0.48, u)) * smoothstep(0.34, 0.48, v);
      // Bone 2: Parrot's lower-right wing (u > 0.54, v < 0.50)
      w2 = smoothstep(0.52, 0.64, u) * (1 - smoothstep(0.40, 0.54, v));
      // Bone 3: Captain Mike's cutlass sword arm (u > 0.62, v > 0.54)
      w3 = smoothstep(0.60, 0.72, u) * smoothstep(0.52, 0.64, v);
    } else {
      // Black Batman Karate Master:
      // Bone 1: Flying karate kicking right leg (u > 0.50, v < 0.56)
      w1 = smoothstep(0.48, 0.60, u) * (1 - smoothstep(0.48, 0.62, v));
      // Bone 2: Billowing scalloped Bat-cape (left side u < 0.34 OR upper-right wing u > 0.58 & v > 0.60)
      const leftCape = (1 - smoothstep(0.22, 0.36, u)) * (1 - smoothstep(0.68, 0.80, v));
      const rightCape = smoothstep(0.56, 0.68, u) * smoothstep(0.58, 0.72, v);
      w2 = Math.min(1, leftCape + rightCape);
      // Bone 3: Left punching karate arm & fist (u in [0.14..0.38], v in [0.54..0.76])
      w3 = smoothstep(0.10, 0.20, u) * (1 - smoothstep(0.32, 0.42, u)) * smoothstep(0.52, 0.62, v) * (1 - smoothstep(0.74, 0.82, v));
    }

    const w0 = Math.max(0.001, 1 - Math.min(1, w1 + w2 + w3));
    const sum = w0 + w1 + w2 + w3;
    skinIndices.push(0, 1, 2, 3);
    skinWeights.push(w0 / sum, w1 / sum, w2 / sum, w3 / sum);
  }

  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  const rootBone = new THREE.Bone();
  rootBone.position.set(0, H * 0.5, 0);

  const b1 = new THREE.Bone();
  const b2 = new THREE.Bone();
  const b3 = new THREE.Bone();

  if (ultraType === 'superman') {
    b1.position.set(-W * 0.14, H * 0.18, 0);  // Cape shoulder attach
    b2.position.set(W * 0.14, H * 0.14, 0);   // Punching arm shoulder
    b3.position.set(-W * 0.08, -H * 0.12, 0); // Hips/legs
  } else if (ultraType === 'pirate') {
    b1.position.set(-W * 0.06, H * 0.06, 0);  // Upper wing root
    b2.position.set(W * 0.08, -H * 0.08, 0);  // Lower wing root
    b3.position.set(W * 0.12, H * 0.18, 0);   // Captain Mike's sword shoulder
  } else {
    b1.position.set(W * 0.04, -H * 0.06, 0);  // Batman kicking hip
    b2.position.set(-W * 0.12, H * 0.16, 0);  // Bat-cape shoulders
    b3.position.set(-W * 0.16, H * 0.14, 0);  // Karate guard arm
  }

  rootBone.add(b1, b2, b3);
  const bones = [rootBone, b1, b2, b3];
  const restPos = bones.map((b) => b.position.clone());
  const skeleton = new THREE.Skeleton(bones);

  const mat = new THREE.MeshBasicMaterial({
    map: loadCrisp(url),
    transparent: true,
    alphaTest: 0.06,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.add(rootBone);
  mesh.bind(skeleton);

  return { mesh, rootBone, bones, restPos };
}

export class FighterModel {
  public def: FighterDef;
  public root = new THREE.Group();

  private puppet: CartoonPuppet2D;
  private ultraPivot = new THREE.Group();
  private ultraRig: UltraRig;
  private auraRing: THREE.Mesh;
  private ultraLight: THREE.PointLight;

  private ultraActive = false;
  private time = 0;

  constructor(def: FighterDef) {
    this.def = def;

    this.puppet = new CartoonPuppet2D({
      baseName: `${def.id}_base`,
      aspect: BASE_ASPECTS[def.id] ?? 0.6,
      height: 2.95,
      poses: FIGHTER_POSES[def.id],
    });
    this.root.add(this.puppet.root);

    // Fully articulated 2D SkinnedMesh for each Ultra form!
    const uDims = ULTRA_DIMS[def.id] ?? { aspect: 1.5, height: 2.95 };
    const uW = uDims.height * uDims.aspect;
    this.ultraRig = buildUltraSkinnedMesh(def.ultraType, def.ultraSprite, uW, uDims.height);
    this.ultraPivot.add(this.ultraRig.mesh);
    this.ultraPivot.visible = false;
    this.root.add(this.ultraPivot);

    // Subtle glowing ground energy ring during Ultra
    this.auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 32),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(def.ultraColor),
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.auraRing.rotation.x = -Math.PI / 2;
    this.auraRing.position.y = 0.06;
    this.auraRing.visible = false;
    this.root.add(this.auraRing);

    this.ultraLight = new THREE.PointLight(new THREE.Color(def.ultraColor), 2.6, 9);
    this.ultraLight.position.set(0, 1.6, 0.9);
    this.ultraLight.visible = false;
    this.root.add(this.ultraLight);
  }

  public setUltraMode(active: boolean) {
    this.ultraActive = active;
    // Black Batman stays grounded in his 6-bone 2D skeleton when standing/walking,
    // and snaps into the full amigo3_ultra flying karate kick when striking!
    if (this.def.ultraType === 'batman') {
      this.puppet.setVisible(true);
      this.ultraPivot.visible = false;
    } else {
      this.puppet.setVisible(!active);
      this.ultraPivot.visible = active;
    }
    this.auraRing.visible = active;
    this.ultraLight.visible = active;
  }

  public getStrikePoint(isKick: boolean): THREE.Vector3 {
    if (this.ultraActive) {
      const v = new THREE.Vector3();
      this.root.getWorldPosition(v);
      v.x += this.ultraPivot.scale.x * 1.15;
      v.y += 1.4;
      return v;
    }
    return this.puppet.getStrikePoint(isKick);
  }

  public animate(dt: number, state: AnimState, facing: number, moveSpeedRatio: number, progress: number, yHeight: number) {
    this.time += dt;

    if (this.auraRing.visible) {
      this.auraRing.position.y = 0.06 - yHeight;
      this.auraRing.rotation.z += dt * 5;
      const p = 1 + Math.sin(this.time * 14) * 0.1;
      this.auraRing.scale.set(p, p, 1);
    }

    if (this.ultraActive) {
      const dir = facing >= 0 ? 1 : -1;
      this.puppet.shadow.position.y = 0.03 - yHeight;
      this.ultraPivot.scale.x = dir;

      const [rootB, b1, b2, b3] = this.ultraRig.bones;
      const [r0, r1, r2, r3] = this.ultraRig.restPos;
      const isStriking =
        state === 'jab' ||
        state === 'cross' ||
        state === 'uppercut' ||
        state === 'frontKick' ||
        state === 'roundhouse' ||
        state === 'karateCombo';
      const strike = isStriking ? Math.sin(progress * Math.PI) : 0;

      if (this.def.ultraType === 'superman') {
        // Superman: billowing red cape + thrusting punching fist + flying legs!
        rootB.position.set(strike * 0.3, r0.y + 0.2 + Math.sin(this.time * 10) * 0.09, 0);
        rootB.rotation.z = -moveSpeedRatio * 0.12;
        b1.rotation.z = Math.sin(this.time * 16) * 0.22 - moveSpeedRatio * 0.18; // Billowing cape!
        b2.position.set(r2.x + strike * 0.36 + Math.sin(this.time * 8) * 0.04, r2.y, 0); // Punching arm!
        b2.rotation.z = strike * 0.14;
        b3.rotation.z = Math.sin(this.time * 9) * 0.14; // Flying boots!
      } else if (this.def.ultraType === 'pirate') {
        // Captain Mike & Giant Parrot: REAL flapping wings + swinging cutlass!
        const flap = Math.sin(this.time * 13);
        rootB.position.set(0, r0.y + Math.sin(this.time * 13 - 0.6) * 0.16, 0);
        rootB.rotation.z = -moveSpeedRatio * 0.1 + Math.sin(this.time * 7) * 0.04;
        b1.rotation.z = flap * 0.42;            // Upper wing flaps up & down!
        b2.rotation.z = -flap * 0.38;           // Lower wing flaps in sync!
        b3.rotation.z = Math.sin(this.time * 11) * 0.28 + strike * 0.55; // Cutlass slash!
        b3.position.set(r3.x + strike * 0.25, r3.y, 0);
      } else {
        // Black Batman Karate Master: grounded on the street (walks/stands on his 6-bone 2D skeleton),
        // and snaps into his full Black Batman flying karate kick render whenever attacking or jumping!
        const showFlyingKick = isStriking || yHeight > 0.15;
        this.puppet.setVisible(!showFlyingKick);
        this.ultraPivot.visible = showFlyingKick;

        if (showFlyingKick) {
          rootB.position.set(strike * 0.4, r0.y + strike * 0.16, 0);
          rootB.rotation.z = strike * 0.1;
          b1.rotation.z = strike * 0.42;
          b1.position.set(r1.x + strike * 0.3, r1.y + strike * 0.12, 0);
          b2.rotation.z = Math.sin(this.time * 14) * 0.16;
          b3.rotation.z = -strike * 0.3;
        } else {
          // Grounded dark Batsuit tint + 6-bone 2D skeleton walk/idle
          this.puppet.setTint(0x6e7385);
          this.puppet.animate(dt, state, facing, progress, yHeight);
        }
      }
      return;
    }

    if (state === 'hurt') {
      this.puppet.setTint(0xff7788);
    } else {
      this.puppet.resetTint();
    }

    this.puppet.animate(dt, state, facing, progress, yHeight);
  }
}
