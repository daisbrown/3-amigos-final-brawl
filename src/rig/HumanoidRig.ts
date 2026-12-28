import * as THREE from 'three';
import { AnimState, RigPose, evaluatePose, lerpPose } from './FightAnimations.ts';

const textureLoader = new THREE.TextureLoader();

// Shared 3-band cel-shading gradient map for crisp arcade toon look
function createToonGradient(): THREE.DataTexture {
  const data = new Uint8Array([85, 85, 85, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

const TOON_GRADIENT = createToonGradient();
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x0b0b12, side: THREE.BackSide });

export function toonMat(color: number): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color, gradientMap: TOON_GRADIENT });
}

function addOutlinedMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  outlineScale = 1.07
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  parent.add(mesh);

  const outline = new THREE.Mesh(geo, OUTLINE_MAT);
  outline.scale.setScalar(outlineScale);
  mesh.add(outline);
  return mesh;
}

// Create circularly feathered portrait texture so the face blends seamlessly onto the sculpted 3D head
function createOvalFaceTexture(url: string, skinHex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const skinColor = `#${skinHex.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    ctx.fillStyle = skinColor;
    ctx.fillRect(0, 0, 256, 256);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(128, 128, 108, 118, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, 14, 10, 228, 236);
    ctx.restore();
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}

export interface HumanoidAppearance {
  skinTone: number;
  hairColor: number;
  shirtColor: number;
  sleeveColor: number;
  pantsColor: number;
  bootColor: number;
  gloveColor: number;
  facePortraitUrl?: string;
  scale?: number;
  muscular?: number; // 1.0 normal, 1.25 heavy/boss
}

export class HumanoidRig {
  public root = new THREE.Group();
  public modelGroup = new THREE.Group();
  public shadow: THREE.Mesh;

  // Bone hierarchy (aligned so character faces +X right!)
  public hips = new THREE.Group();
  public torso = new THREE.Group();
  public head = new THREE.Group();

  public lShoulder = new THREE.Group();
  public lElbow = new THREE.Group();
  public lFist!: THREE.Mesh;

  public rShoulder = new THREE.Group();
  public rElbow = new THREE.Group();
  public rFist!: THREE.Mesh;

  public lHip = new THREE.Group();
  public lKnee = new THREE.Group();
  public lFoot!: THREE.Mesh;

  public rHip = new THREE.Group();
  public rKnee = new THREE.Group();
  public rFoot!: THREE.Mesh;

  // Swappable materials for Ultra transformations & hit flashes
  public shirtMat: THREE.MeshToonMaterial;
  public sleeveMat: THREE.MeshToonMaterial;
  public pantsMat: THREE.MeshToonMaterial;
  public bootMat: THREE.MeshToonMaterial;
  public gloveMat: THREE.MeshToonMaterial;
  public skinMat: THREE.MeshToonMaterial;
  public hairMat: THREE.MeshToonMaterial;

  private currentPose: RigPose;
  private animTime = 0;

  constructor(appearance: HumanoidAppearance) {
    const scale = appearance.scale ?? 1.0;
    const bulk = appearance.muscular ?? 1.0;

    this.root.add(this.modelGroup);
    this.modelGroup.scale.setScalar(scale);

    // Ground shadow
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.72 * scale, 22),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.48, depthWrite: false })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.03;
    this.root.add(this.shadow);

    this.skinMat = toonMat(appearance.skinTone);
    this.hairMat = toonMat(appearance.hairColor);
    this.shirtMat = toonMat(appearance.shirtColor);
    this.sleeveMat = toonMat(appearance.sleeveColor);
    this.pantsMat = toonMat(appearance.pantsColor);
    this.bootMat = toonMat(appearance.bootColor);
    this.gloveMat = toonMat(appearance.gloveColor);

    // HIPS / PELVIS
    this.hips.position.set(0, 0.96, 0);
    this.modelGroup.add(this.hips);
    addOutlinedMesh(this.hips, new THREE.CapsuleGeometry(0.22 * bulk, 0.14, 6, 12), this.pantsMat);

    // TORSO / CHEST (sculpted athletic V-taper)
    this.torso.position.set(0, 0.14, 0);
    this.hips.add(this.torso);

    const lowerTorso = addOutlinedMesh(
      this.torso,
      new THREE.CylinderGeometry(0.26 * bulk, 0.21 * bulk, 0.34, 12),
      this.shirtMat
    );
    lowerTorso.position.y = 0.18;

    const upperChest = addOutlinedMesh(
      this.torso,
      new THREE.CapsuleGeometry(0.27 * bulk, 0.28 * bulk, 8, 14),
      this.shirtMat
    );
    upperChest.scale.set(0.85, 1.0, 1.25); // Broad shoulders across Z (camera depth)
    upperChest.position.y = 0.48;

    // Belt
    const belt = addOutlinedMesh(
      this.torso,
      new THREE.CylinderGeometry(0.23 * bulk, 0.23 * bulk, 0.09, 12),
      toonMat(0x16161c)
    );
    belt.position.y = 0.04;

    // NECK & SCULPTED 3D HEAD
    const neck = addOutlinedMesh(this.torso, new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10), this.skinMat);
    neck.position.y = 0.74;

    this.head.position.set(0, 0.98, 0);
    this.torso.add(this.head);

    // Sculpted rounded ellipsoid head (NOT a flat cube!)
    const skull = addOutlinedMesh(this.head, new THREE.SphereGeometry(0.25, 16, 14), this.skinMat, 1.06);
    skull.scale.set(1.02, 1.14, 0.96);

    // Hair cap on back/top of skull
    const hairCap = addOutlinedMesh(
      this.head,
      new THREE.SphereGeometry(0.26, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      this.hairMat,
      1.05
    );
    hairCap.scale.set(1.03, 1.12, 0.98);
    hairCap.position.set(-0.02, 0.03, 0);

    // Contoured oval face curved neatly on the front (+X) & slightly toward camera (+Z)
    if (appearance.facePortraitUrl) {
      const faceTex = createOvalFaceTexture(appearance.facePortraitUrl, appearance.skinTone);
      const facePatch = new THREE.Mesh(
        new THREE.SphereGeometry(0.258, 16, 14, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.18, Math.PI * 0.64),
        new THREE.MeshBasicMaterial({ map: faceTex })
      );
      facePatch.scale.set(1.02, 1.14, 0.96);
      // Slight 3/4 turn toward camera (+Z) while facing +X so the player sees their face naturally
      facePatch.rotation.y = -Math.PI * 0.36;
      this.head.add(facePatch);
    } else {
      // Stylized sunglasses + stern brow for street enemies
      const shades = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.09, 0.38),
        new THREE.MeshStandardMaterial({ color: 0x0a0a10, metalness: 0.85, roughness: 0.15 })
      );
      shades.position.set(0.2, 0.04, 0);
      this.head.add(shades);
    }

    // ARMS (Left = back/-Z side, Right = front/+Z camera side)
    this.buildArm(this.lShoulder, this.lElbow, -0.36 * bulk, bulk, true);
    this.buildArm(this.rShoulder, this.rElbow, 0.36 * bulk, bulk, false);

    // LEGS (Left = -Z side, Right = +Z side)
    this.buildLeg(this.lHip, this.lKnee, -0.15 * bulk, bulk, true);
    this.buildLeg(this.rHip, this.rKnee, 0.15 * bulk, bulk, false);

    this.currentPose = evaluatePose('idle', 0, 0);
  }

  private buildArm(
    shoulder: THREE.Group,
    elbow: THREE.Group,
    zOffset: number,
    bulk: number,
    isLeft: boolean
  ) {
    shoulder.position.set(0, 0.62, zOffset);
    this.torso.add(shoulder);

    // Deltoid shoulder cap
    addOutlinedMesh(shoulder, new THREE.SphereGeometry(0.125 * bulk, 10, 10), this.sleeveMat);

    // Upper arm
    const upper = addOutlinedMesh(
      shoulder,
      new THREE.CapsuleGeometry(0.095 * bulk, 0.24, 6, 10),
      this.sleeveMat
    );
    upper.position.y = -0.18;

    // Elbow joint
    elbow.position.set(0, -0.36, 0);
    shoulder.add(elbow);

    // Forearm
    const fore = addOutlinedMesh(
      elbow,
      new THREE.CapsuleGeometry(0.085 * bulk, 0.22, 6, 10),
      this.skinMat
    );
    fore.position.y = -0.16;

    // Sculpted fighting fist
    const fist = addOutlinedMesh(
      elbow,
      new THREE.SphereGeometry(0.115 * bulk, 10, 10),
      this.gloveMat
    );
    fist.position.y = -0.34;
    if (isLeft) this.lFist = fist;
    else this.rFist = fist;
  }

  private buildLeg(
    hip: THREE.Group,
    knee: THREE.Group,
    zOffset: number,
    bulk: number,
    isLeft: boolean
  ) {
    hip.position.set(0, -0.06, zOffset);
    this.hips.add(hip);

    // Thigh
    const thigh = addOutlinedMesh(
      hip,
      new THREE.CapsuleGeometry(0.125 * bulk, 0.3, 6, 10),
      this.pantsMat
    );
    thigh.position.y = -0.22;

    // Knee joint
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    // Shin
    const shin = addOutlinedMesh(
      knee,
      new THREE.CapsuleGeometry(0.105 * bulk, 0.28, 6, 10),
      this.pantsMat
    );
    shin.position.y = -0.21;

    // Boot / Foot pointing +X forward!
    const foot = addOutlinedMesh(
      knee,
      new THREE.CapsuleGeometry(0.105 * bulk, 0.16, 6, 10),
      this.bootMat
    );
    foot.rotation.z = Math.PI / 2;
    foot.position.set(0.09, -0.42, 0);
    if (isLeft) this.lFoot = foot;
    else this.rFoot = foot;
  }

  public getRightFistWorldPos(): THREE.Vector3 {
    const v = new THREE.Vector3();
    this.rFist.getWorldPosition(v);
    return v;
  }

  public getRightFootWorldPos(): THREE.Vector3 {
    const v = new THREE.Vector3();
    this.rFoot.getWorldPosition(v);
    return v;
  }

  public applyAnimation(
    dt: number,
    state: AnimState,
    facing: number,
    progress: number,
    yHeight: number
  ) {
    this.animTime += dt;

    // Flip character cleanly to face +X (right) or -X (left) with slight 3/4 camera angle
    const targetRotY = facing >= 0 ? -0.22 : Math.PI + 0.22;
    // Shortest-angle yaw turn
    let diff = targetRotY - this.modelGroup.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.modelGroup.rotation.y += diff * Math.min(1, dt * 20);

    // Evaluate target skeletal pose & smoothly blend (snappy during attacks, fluid during walk)
    const target = evaluatePose(state, this.animTime, progress);
    const blend = Math.min(1, dt * (state === 'walk' || state === 'idle' ? 14 : 26));
    this.currentPose = lerpPose(this.currentPose, target, blend);
    const p = this.currentPose;

    this.hips.position.y = p.hipsY;
    this.hips.rotation.z = p.hipsRotZ;
    this.torso.rotation.y = p.torsoRotY;
    this.torso.rotation.z = p.torsoRotZ;

    this.lShoulder.rotation.z = p.lShoulderZ;
    this.lShoulder.rotation.x = p.lShoulderX;
    this.lElbow.rotation.z = p.lElbowZ;

    this.rShoulder.rotation.z = p.rShoulderZ;
    this.rShoulder.rotation.x = p.rShoulderX;
    this.rElbow.rotation.z = p.rElbowZ;

    this.lHip.rotation.z = p.lHipZ;
    this.lKnee.rotation.z = p.lKneeZ;
    this.rHip.rotation.z = p.rHipZ;
    this.rKnee.rotation.z = p.rKneeZ;

    // Shadow stays pinned on asphalt floor
    const s = Math.max(0.45, 1.0 - yHeight * 0.12);
    this.shadow.scale.set(s, s, 1);
    this.shadow.position.y = 0.03 - yHeight;
  }
}

export { textureLoader };
