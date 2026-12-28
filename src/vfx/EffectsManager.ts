import * as THREE from 'three';

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  gravity: number;
}

interface ShockRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  expandRate: number;
}

export class EffectsManager {
  private scene: THREE.Scene;
  private particles: Particle[] = [];
  private rings: ShockRing[] = [];
  private shakeTime = 0;
  private shakeIntensity = 0;
  public hitStopTimer = 0;

  private boxGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  private featherGeo = new THREE.BoxGeometry(0.24, 0.05, 0.1);

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  addShake(intensity: number, duration = 0.18) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  addHitStop(duration = 0.055) {
    this.hitStopTimer = Math.max(this.hitStopTimer, duration);
  }

  spawnHitBurst(x: number, y: number, z: number, colorHex: number | string = 0xffd166, count = 10, includeBlood = true) {
    for (let i = 0; i < count; i++) {
      const isBlood = includeBlood && i % 2 === 0;
      const mat = new THREE.MeshBasicMaterial({
        color: isBlood ? 0xcc0018 : colorHex,
      });
      const mesh = new THREE.Mesh(this.boxGeo, mat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(isBlood ? 0.8 + Math.random() * 0.7 : 0.6 + Math.random() * 0.9);
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 9,
        vy: 2.5 + Math.random() * 6,
        vz: (Math.random() - 0.5) * 5,
        life: 0.25 + Math.random() * 0.25,
        gravity: isBlood ? -22 : -10,
      });
    }
  }

  spawnWoodSplinters(x: number, y: number, z: number) {
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x8b5a2b : 0x5c3a1e });
      const mesh = new THREE.Mesh(this.featherGeo, mat);
      mesh.position.set(x, y + 0.5, z);
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 10,
        vy: 3 + Math.random() * 7,
        vz: (Math.random() - 0.5) * 6,
        life: 0.45 + Math.random() * 0.3,
        gravity: -24,
      });
    }
  }

  spawnParrotFeathers(x: number, y: number, z: number) {
    const colors = [0xe62229, 0xffd000, 0x1266f1];
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length] });
      const mesh = new THREE.Mesh(this.featherGeo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 6,
        vy: 1.5 + Math.random() * 3.5,
        vz: (Math.random() - 0.5) * 4,
        life: 0.55 + Math.random() * 0.3,
        gravity: -4,
      });
    }
  }

  spawnShockwaveRing(x: number, y: number, z: number, colorHex: number | string = 0x00b4ff) {
    const geo = new THREE.RingGeometry(0.3, 0.55, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    this.rings.push({ mesh, life: 0.38, maxLife: 0.38, expandRate: 11 });
  }

  update(dt: number) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 9;
      p.mesh.rotation.y += dt * 7;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        (r.mesh.material as THREE.Material).dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const s = 1 + (1 - r.life / r.maxLife) * r.expandRate;
      r.mesh.scale.set(s, s, 1);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = r.life / r.maxLife;
    }
  }

  getShakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * 2 * this.shakeIntensity,
      y: (Math.random() - 0.5) * 2 * this.shakeIntensity,
    };
  }
}
