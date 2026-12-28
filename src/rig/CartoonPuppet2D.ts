import * as THREE from 'three';
import { AnimState } from './FightAnimations.ts';

const loader = new THREE.TextureLoader();
const texCache = new Map<string, THREE.Texture>();

function loadTex(url: string): THREE.Texture {
  if (!texCache.has(url)) {
    const t = loader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    texCache.set(url, t);
  }
  return texCache.get(url)!;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Clean pose-swap manifest (inspired by 2D-Fighting-Game's ASSET_MANIFEST)
// Any character with drawn walk/attack PNGs uses them cleanly; missing slots seamlessly fall back to the 6-bone 2D skeleton!
export interface PoseManifest {
  walk?: string[];
  jab?: string;
  uppercut?: string;
  kick?: string;
  jumpKick?: string;
}

export interface PuppetSpec {
  baseName: string; // e.g. 'amigo1_base', 'enemy_punk'
  aspect: number;
  height: number;
  tint?: number;
  poses?: PoseManifest;
}

/**
 * Hybrid 2D Skeletal Framework + Pose-Swap Renderer:
 * - Keeps the exact HD-2D cartoon sprites intact (zero breaking changes, zero ugly 3D models).
 * - Uses real drawn walk & fight frames from `poses` wherever available (exact Final Fight crispness).
 * - Drives limbs, punches, kicks, head, and fabric smoothly with a 6-bone 2D SkinnedMesh underneath.
 */
export class CartoonPuppet2D {
  public root = new THREE.Group();
  public flipGroup = new THREE.Group();
  public shadow: THREE.Mesh;

  private skinnedMesh: THREE.SkinnedMesh;
  private mat: THREE.MeshBasicMaterial;

  // Textures: base idle + optional drawn walk/attack poses
  private baseTex: THREE.Texture;
  private walkTextures: THREE.Texture[] = [];
  private poseTextures: Partial<Record<'jab' | 'uppercut' | 'kick' | 'jumpKick', THREE.Texture>> = {};

  // 6-Bone 2D Skeleton
  private rootBone: THREE.Bone;
  private headBone: THREE.Bone;
  private armBone: THREE.Bone;
  private backLegBone: THREE.Bone;
  private frontLegBone: THREE.Bone;
  private backArmBone: THREE.Bone;

  private baseTint: number;
  private baseAspect: number;
  private height: number;
  private width: number;
  private animTime = 0;

  private rootRestY: number;
  private armRestX: number;
  private armRestY: number;
  private backArmRestX: number;
  private frontLegRestY: number;

  constructor(spec: PuppetSpec) {
    this.height = spec.height;
    this.baseAspect = spec.aspect;
    this.width = spec.height * spec.aspect;
    this.baseTint = spec.tint ?? 0xffffff;

    this.root.add(this.flipGroup);

    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(this.width * 0.48, 22),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.46, depthWrite: false })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.03;
    this.root.add(this.shadow);

    // Load base sprite + any drawn walk/fight manifest poses
    this.baseTex = loadTex(`./assets/renders/${spec.baseName}.png`);
    if (spec.poses?.walk) {
      this.walkTextures = spec.poses.walk.map((u) => loadTex(u));
    }
    if (spec.poses?.jab) this.poseTextures.jab = loadTex(spec.poses.jab);
    if (spec.poses?.uppercut) this.poseTextures.uppercut = loadTex(spec.poses.uppercut);
    if (spec.poses?.kick) this.poseTextures.kick = loadTex(spec.poses.kick);
    if (spec.poses?.jumpKick) this.poseTextures.jumpKick = loadTex(spec.poses.jumpKick);

    const W = this.width;
    const H = this.height;

    const geo = new THREE.PlaneGeometry(W, H, 24, 32);
    geo.translate(0, H * 0.5, 0);

    const pos = geo.attributes.position;
    const skinIndices: number[] = [];
    const skinWeights: number[] = [];

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const u = vx / W + 0.5;
      const v = vy / H;

      const headCol = smoothstep(0.24, 0.34, u) * (1 - smoothstep(0.65, 0.74, u));
      const wHead = smoothstep(0.76, 0.84, v) * headCol;
      const wArm = smoothstep(0.64, 0.75, u) * smoothstep(0.50, 0.58, v) * (1 - smoothstep(0.90, 0.97, v));
      const wBackArm = (1 - smoothstep(0.24, 0.35, u)) * smoothstep(0.54, 0.62, v) * (1 - smoothstep(0.84, 0.91, v));
      const legZone = 1 - smoothstep(0.42, 0.54, v);
      const wFrontLeg = legZone * smoothstep(0.45, 0.55, u);
      const wBackLeg = legZone * (1 - smoothstep(0.45, 0.55, u));

      const limbSum = wHead + wArm + wBackArm + wFrontLeg + wBackLeg;
      const wTorso = Math.max(0.001, 1 - Math.min(1, limbSum));

      const pairs: [number, number][] = [
        [0, wTorso],
        [1, wHead],
        [2, wArm],
        [3, wBackLeg],
        [4, wFrontLeg],
        [5, wBackArm],
      ];
      pairs.sort((a, b) => b[1] - a[1]);
      const top4 = pairs.slice(0, 4);
      const sum = top4.reduce((acc, p) => acc + p[1], 0) || 1;

      skinIndices.push(top4[0][0], top4[1][0], top4[2][0], top4[3][0]);
      skinWeights.push(top4[0][1] / sum, top4[1][1] / sum, top4[2][1] / sum, top4[3][1] / sum);
    }

    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

    this.rootRestY = H * 0.52;
    this.rootBone = new THREE.Bone();
    this.rootBone.position.set(0, this.rootRestY, 0);

    this.headBone = new THREE.Bone();
    this.headBone.position.set(0, H * 0.27, 0);
    this.rootBone.add(this.headBone);

    this.armRestX = W * 0.2;
    this.armRestY = H * 0.16;
    this.armBone = new THREE.Bone();
    this.armBone.position.set(this.armRestX, this.armRestY, 0);
    this.rootBone.add(this.armBone);

    this.backLegBone = new THREE.Bone();
    this.backLegBone.position.set(-W * 0.12, -H * 0.04, 0);
    this.rootBone.add(this.backLegBone);

    this.frontLegRestY = -H * 0.04;
    this.frontLegBone = new THREE.Bone();
    this.frontLegBone.position.set(W * 0.12, this.frontLegRestY, 0);
    this.rootBone.add(this.frontLegBone);

    this.backArmRestX = -W * 0.24;
    this.backArmBone = new THREE.Bone();
    this.backArmBone.position.set(this.backArmRestX, H * 0.16, 0);
    this.rootBone.add(this.backArmBone);

    const skeleton = new THREE.Skeleton([
      this.rootBone,
      this.headBone,
      this.armBone,
      this.backLegBone,
      this.frontLegBone,
      this.backArmBone,
    ]);

    this.mat = new THREE.MeshBasicMaterial({
      map: this.baseTex,
      color: this.baseTint,
      transparent: true,
      alphaTest: 0.06,
      side: THREE.DoubleSide,
    });

    this.skinnedMesh = new THREE.SkinnedMesh(geo, this.mat);
    this.skinnedMesh.add(this.rootBone);
    this.skinnedMesh.bind(skeleton);
    this.flipGroup.add(this.skinnedMesh);
  }

  public setTint(hex: number) {
    this.mat.color.setHex(hex);
  }

  public resetTint() {
    this.mat.color.setHex(this.baseTint);
  }

  public setVisible(visible: boolean) {
    this.skinnedMesh.visible = visible;
  }

  public getStrikePoint(isKick: boolean): THREE.Vector3 {
    const v = new THREE.Vector3();
    (isKick ? this.frontLegBone : this.armBone).getWorldPosition(v);
    v.x += this.flipGroup.scale.x * 0.75;
    return v;
  }

  public animate(dt: number, state: AnimState, facing: number, progress: number, yHeight: number) {
    this.animTime += dt;
    const dir = facing >= 0 ? 1 : -1;
    this.flipGroup.scale.x = dir;

    const s = Math.max(0.45, 1 - yHeight * 0.12);
    this.shadow.scale.set(s, s, 1);
    this.shadow.position.y = 0.03 - yHeight;

    // Pick drawn pose texture if available in manifest, otherwise base sprite + skeletal articulation
    let targetTex = this.baseTex;
    let usingDrawnPose = false;

    if ((state === 'walk' || state === 'run') && this.walkTextures.length > 0) {
      const fps = state === 'run' ? 11 : 7.5;
      const frameIdx = Math.floor(this.animTime * fps) % this.walkTextures.length;
      targetTex = this.walkTextures[frameIdx];
      usingDrawnPose = true;
    } else if (state === 'jab' && this.poseTextures.jab) {
      targetTex = this.poseTextures.jab;
      usingDrawnPose = true;
    } else if ((state === 'cross' || state === 'uppercut') && this.poseTextures.uppercut) {
      targetTex = this.poseTextures.uppercut;
      usingDrawnPose = true;
    } else if ((state === 'frontKick' || state === 'roundhouse') && this.poseTextures.kick) {
      targetTex = this.poseTextures.kick;
      usingDrawnPose = true;
    } else if (state === 'jumpKick' && this.poseTextures.jumpKick) {
      targetTex = this.poseTextures.jumpKick;
      usingDrawnPose = true;
    }

    if (this.mat.map !== targetTex) {
      this.mat.map = targetTex;
      this.mat.needsUpdate = true;
    }

    // Preserve exact true aspect ratio of every drawn pose (no horizontal squishing on punches/jump-kicks!)
    const img = targetTex.image as { width?: number; height?: number } | undefined;
    if (img && img.width && img.height) {
      const texAspect = img.width / img.height;
      this.skinnedMesh.scale.x = texAspect / this.baseAspect;
    } else {
      this.skinnedMesh.scale.x = 1;
    }

    let bodyX = 0;
    let bodyY = 0;
    let bodyRot = 0;
    let headRot = 0;
    let armRot = 0;
    let armX = 0;
    let armY = 0;
    let backArmRot = 0;
    let backArmX = 0;
    let backLegRot = 0;
    let frontLegRot = 0;
    let frontLegY = 0;

    switch (state) {
      case 'idle': {
        const b = Math.sin(this.animTime * 5.6);
        bodyY = b * 0.035;
        headRot = b * 0.035;
        armY = b * 0.05;
        backArmRot = -b * 0.06;
        break;
      }

      case 'walk':
      case 'run': {
        const freq = state === 'run' ? 14.5 : 10.5;
        const swing = Math.sin(this.animTime * freq);
        // When using drawn walk frames, keep skeletal leg deformation subtle so the drawn stride stays crisp!
        const amp = usingDrawnPose ? 0.14 : state === 'run' ? 0.5 : 0.36;
        frontLegRot = swing * amp;
        backLegRot = -swing * amp;
        armRot = -swing * (usingDrawnPose ? 0.08 : 0.22);
        backArmRot = swing * (usingDrawnPose ? 0.08 : 0.24);
        bodyY = Math.abs(Math.cos(this.animTime * freq)) * (state === 'run' ? 0.11 : 0.065);
        bodyRot = state === 'run' ? -0.07 : -0.035;
        break;
      }

      case 'jump': {
        bodyY = 0.05;
        frontLegRot = 0.45;
        backLegRot = -0.32;
        armY = 0.12;
        armRot = 0.22;
        break;
      }

      case 'jumpKick': {
        bodyX = 0.25;
        if (!usingDrawnPose) {
          bodyRot = 0.22;
          frontLegRot = 1.25;
          frontLegY = 0.12;
          backLegRot = -0.4;
          armRot = -0.22;
        }
        break;
      }

      case 'jab': {
        const k = Math.sin(progress * Math.PI);
        bodyX = k * 0.28;
        if (!usingDrawnPose) {
          bodyRot = -k * 0.08;
          armX = k * 0.38;
          armY = k * 0.06;
          armRot = -k * 0.14;
          backArmX = -k * 0.08;
          frontLegRot = k * 0.14;
        }
        break;
      }

      case 'cross':
      case 'uppercut': {
        const k = Math.sin(progress * Math.PI);
        bodyX = k * 0.38;
        bodyY = state === 'uppercut' ? k * 0.18 : 0;
        if (!usingDrawnPose) {
          bodyRot = state === 'uppercut' ? k * 0.1 : -k * 0.14;
          armX = k * (state === 'uppercut' ? 0.32 : 0.48);
          armY = state === 'uppercut' ? k * 0.42 : k * 0.08;
          armRot = state === 'uppercut' ? k * 0.36 : -k * 0.18;
          backArmX = -k * 0.1;
          frontLegRot = k * 0.2;
          backLegRot = -k * 0.2;
        }
        break;
      }

      case 'frontKick':
      case 'roundhouse':
      case 'karateCombo': {
        const k = Math.sin(progress * Math.PI);
        bodyX = k * 0.32;
        if (!usingDrawnPose) {
          bodyRot = k * 0.24;
          frontLegRot = k * 1.32;
          frontLegY = k * 0.14;
          backLegRot = -k * 0.12;
          armRot = -k * 0.2;
          headRot = -k * 0.08;
        }
        break;
      }

      case 'block': {
        bodyY = -0.07;
        bodyRot = 0.06;
        armX = -0.1;
        armY = 0.16;
        armRot = 0.28;
        frontLegRot = 0.14;
        backLegRot = -0.14;
        break;
      }

      case 'grab': {
        armX = 0.26;
        armRot = -0.12;
        bodyRot = -0.07;
        break;
      }

      case 'throw': {
        const k = Math.sin(progress * Math.PI);
        bodyRot = 0.18 - k * 0.38;
        armY = 0.25 - k * 0.35;
        armX = k * 0.28;
        break;
      }

      case 'hurt': {
        bodyX = -0.2;
        bodyRot = 0.22;
        headRot = 0.18;
        armRot = -0.25;
        break;
      }

      case 'knockdown': {
        bodyY = -this.height * 0.22;
        bodyRot = Math.PI / 2;
        frontLegRot = 0.18;
        backLegRot = -0.18;
        break;
      }
    }

    this.rootBone.position.set(bodyX, this.rootRestY + bodyY, 0);
    this.rootBone.rotation.z = bodyRot;
    this.headBone.rotation.z = headRot;
    this.armBone.rotation.z = armRot;
    this.armBone.position.set(this.armRestX + armX, this.armRestY + armY, 0);
    this.backArmBone.rotation.z = backArmRot;
    this.backArmBone.position.x = this.backArmRestX + backArmX;
    this.backLegBone.rotation.z = backLegRot;
    this.frontLegBone.rotation.z = frontLegRot;
    this.frontLegBone.position.y = this.frontLegRestY + frontLegY;
  }
}
