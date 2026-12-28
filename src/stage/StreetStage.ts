import * as THREE from 'three';
import { GAME_CONFIG } from '../config.ts';

function makeNeonSignTexture(text: string, bgColor: string, textColor: string, borderColor: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.font = '900 68px Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = textColor;
  ctx.shadowBlur = 18;
  ctx.fillStyle = textColor;
  ctx.fillText(text, 256, 84);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#24262e';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 3500; i++) {
    const shade = 26 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},${shade},${shade + 4})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  ctx.fillStyle = '#e0a92b';
  ctx.fillRect(40, 248, 170, 16);
  ctx.fillRect(290, 248, 170, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface BreakableProp {
  x: number;
  z: number;
  hp: number;
  broken: boolean;
  drop: 'chicken' | 'pizza';
  mesh: THREE.Group;
}

export interface FoodPickup {
  x: number;
  z: number;
  type: 'chicken' | 'pizza';
  heal: number;
  score: number;
  collected: boolean;
  mesh: THREE.Group;
  age: number;
}

export class StreetStage {
  public group = new THREE.Group();
  public props: BreakableProp[] = [];
  public pickups: FoodPickup[] = [];

  constructor(scene: THREE.Scene) {
    this.buildStreetGeometry();
    this.buildBackgroundCity();
    this.buildBreakableProps();
    scene.add(this.group);
  }

  private buildStreetGeometry() {
    const len = GAME_CONFIG.STAGE_LENGTH + 30;
    const roadMat = new THREE.MeshStandardMaterial({
      map: makeAsphaltTexture(),
      roughness: 0.88,
      metalness: 0.08,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(len, 9.5), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(GAME_CONFIG.STAGE_LENGTH / 2, 0, 0.2);
    road.receiveShadow = true;
    this.group.add(road);

    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.26, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x5c606b, roughness: 0.9 })
    );
    sidewalk.position.set(GAME_CONFIG.STAGE_LENGTH / 2, 0.13, -5.2);
    sidewalk.receiveShadow = true;
    this.group.add(sidewalk);

    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.28, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x7c818d, roughness: 0.85 })
    );
    curb.position.set(GAME_CONFIG.STAGE_LENGTH / 2, 0.14, -3.35);
    this.group.add(curb);
  }

  private buildBackgroundCity() {
    const buildingPalette = [0x3d2429, 0x262c3f, 0x3a2f28, 0x23333b, 0x352538];
    const windowLitMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
    const windowDarkMat = new THREE.MeshStandardMaterial({ color: 0x12151f, roughness: 0.2 });

    const neonSigns = [
      { x: 4, text: '3 AMIGOS BAR', bg: '#16081a', fg: '#ff4d6d', border: '#ffd166' },
      { x: 18, text: 'HARD ROCK', bg: '#1b0d0a', fg: '#ffb703', border: '#fb5607' },
      { x: 35, text: 'METRO ARCADE', bg: '#081826', fg: '#00f5d4', border: '#00bbf9' },
      { x: 54, text: 'SUBWAY LINE 9', bg: '#0d1b2a', fg: '#e0fbfc', border: '#e63946' },
      { x: 74, text: 'PIER 13 DOCKS', bg: '#14141f', fg: '#ffbe0b', border: '#8338ec' },
      { x: 90, text: 'BOSS ARENA', bg: '#22060a', fg: '#ff2a2a', border: '#ffd700' },
    ];

    // Blender 5.3 cel-shaded twilight neon street panorama backdrop!
    const bgTex = new THREE.TextureLoader().load('./assets/stage/street_bg.png');
    bgTex.colorSpace = THREE.SRGBColorSpace;
    bgTex.wrapS = THREE.RepeatWrapping;
    bgTex.repeat.set(3.5, 1);
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(GAME_CONFIG.STAGE_LENGTH + 44, 15.5),
      new THREE.MeshBasicMaterial({ map: bgTex })
    );
    backdrop.position.set(GAME_CONFIG.STAGE_LENGTH / 2, 7.6, -7.8);
    this.group.add(backdrop);

    neonSigns.forEach((s) => {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 1.45),
        new THREE.MeshBasicMaterial({ map: makeNeonSignTexture(s.text, s.bg, s.fg, s.border) })
      );
      sign.position.set(s.x, 4.6, -6.55);
      this.group.add(sign);
    });

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b303a, metalness: 0.6, roughness: 0.4 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffebb3 });
    const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xc1121f, roughness: 0.4 });

    for (let x = 0; x <= GAME_CONFIG.STAGE_LENGTH; x += 14) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.4, 8), poleMat);
      pole.position.set(x, 2.7, -3.7);
      this.group.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.2), poleMat);
      arm.position.set(x, 5.3, -3.2);
      this.group.add(arm);

      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bulbMat);
      lamp.position.set(x, 5.15, -2.7);
      this.group.add(lamp);

      const light = new THREE.PointLight(0xffd28a, 1.6, 15);
      light.position.set(x, 4.9, -2.4);
      this.group.add(light);

      const hydrant = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.72, 8), hydrantMat);
      hydrant.position.set(x + 7, 0.56, -3.7);
      this.group.add(hydrant);
    }

    this.buildParkedCar(24, -4.6);
    this.buildParkedCar(64, -4.6);
  }

  private buildParkedCar(x: number, z: number) {
    const car = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x8d1b22, metalness: 0.4, roughness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2639, metalness: 0.8, roughness: 0.15 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.8, 1.85), bodyMat);
    chassis.position.y = 0.65;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 1.65), glassMat);
    cabin.position.set(-0.2, 1.32, 0);
    car.add(chassis, cabin);

    [[-1.3, 0.95], [1.3, 0.95], [-1.3, -0.95], [1.3, -0.95]].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 12), wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.36, wz);
      car.add(wheel);
    });

    car.position.set(x, 0.2, z);
    this.group.add(car);
  }

  private buildBreakableProps() {
    const locations: { x: number; z: number; type: 'barrel' | 'crate'; drop: 'pizza' | 'chicken' }[] = [
      { x: 11, z: -2.2, type: 'barrel', drop: 'pizza' },
      { x: 28, z: 1.5, type: 'crate', drop: 'chicken' },
      { x: 46, z: -2.0, type: 'barrel', drop: 'pizza' },
      { x: 62, z: 1.4, type: 'crate', drop: 'chicken' },
      { x: 78, z: -2.1, type: 'barrel', drop: 'chicken' },
    ];

    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x7f4f24, roughness: 0.85 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x343a40, metalness: 0.7, roughness: 0.4 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.9 });

    locations.forEach((loc) => {
      const meshGroup = new THREE.Group();
      if (loc.type === 'barrel') {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.15, 12), barrelMat);
        cyl.position.y = 0.58;
        cyl.castShadow = true;
        const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 12), bandMat);
        band1.position.y = 0.25;
        const band2 = band1.clone();
        band2.position.y = 0.92;
        meshGroup.add(cyl, band1, band2);
      } else {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), crateMat);
        box.position.y = 0.5;
        box.castShadow = true;
        meshGroup.add(box);
      }
      meshGroup.position.set(loc.x, 0, loc.z);
      this.group.add(meshGroup);

      this.props.push({ x: loc.x, z: loc.z, hp: 20, broken: false, drop: loc.drop, mesh: meshGroup });
    });
  }

  public spawnPickup(x: number, z: number, type: 'chicken' | 'pizza') {
    const group = new THREE.Group();
    if (type === 'chicken') {
      const meat = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xc86d28, roughness: 0.5 })
      );
      meat.scale.set(1.3, 0.85, 0.9);
      const bone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.35, 6),
        new THREE.MeshStandardMaterial({ color: 0xf8f9fa })
      );
      bone.rotation.z = Math.PI / 2;
      bone.position.x = 0.35;
      group.add(meat, bone);
    } else {
      const pizza = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 0.08, 3),
        new THREE.MeshStandardMaterial({ color: 0xf4a261, emissive: 0x331100 })
      );
      pizza.rotation.x = Math.PI / 2;
      group.add(pizza);
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.52, 16),
      new THREE.MeshBasicMaterial({ color: 0x38ff8c, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.22;
    group.add(ring);

    group.position.set(x, 0.4, z);
    this.group.add(group);

    this.pickups.push({
      x,
      z,
      type,
      heal: type === 'chicken' ? 45 : 25,
      score: 500,
      collected: false,
      mesh: group,
      age: 0,
    });
  }

  public update(dt: number) {
    this.pickups.forEach((p) => {
      if (p.collected) return;
      p.age += dt;
      p.mesh.rotation.y += dt * 2.5;
      p.mesh.position.y = 0.42 + Math.sin(p.age * 5) * 0.1;
    });
  }

  public resetProps() {
    this.props.forEach((p) => {
      p.hp = 20;
      p.broken = false;
      p.mesh.visible = true;
    });
    this.pickups.forEach((pk) => this.group.remove(pk.mesh));
    this.pickups = [];
  }
}
