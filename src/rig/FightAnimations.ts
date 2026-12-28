// Real Articulated 3D Skeletal Pose & Keyframe Animation Library
// All angles are in radians in the character's local rig space (facing +X right!)

export type AnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'jumpKick'
  | 'jab'
  | 'cross'
  | 'uppercut'
  | 'frontKick'
  | 'roundhouse'
  | 'karateCombo'
  | 'block'
  | 'grab'
  | 'throw'
  | 'hurt'
  | 'knockdown'
  | 'supermanFly'
  | 'parrotRide';

export interface RigPose {
  hipsY: number;
  hipsRotZ: number;
  torsoRotY: number;
  torsoRotZ: number;
  lShoulderZ: number;
  lShoulderX: number;
  lElbowZ: number;
  rShoulderZ: number;
  rShoulderX: number;
  rElbowZ: number;
  lHipZ: number;
  lKneeZ: number;
  rHipZ: number;
  rKneeZ: number;
}

const DEFAULT_POSE: RigPose = {
  hipsY: 0.96,
  hipsRotZ: 0,
  torsoRotY: 0,
  torsoRotZ: 0,
  lShoulderZ: 0.35,
  lShoulderX: 0.15,
  lElbowZ: 1.15,
  rShoulderZ: -0.15,
  rShoulderX: -0.15,
  rElbowZ: 1.35,
  lHipZ: 0.16,
  lKneeZ: -0.22,
  rHipZ: -0.16,
  rKneeZ: -0.22,
};

export function evaluatePose(state: AnimState, t: number, progress: number): RigPose {
  const p: RigPose = { ...DEFAULT_POSE };

  switch (state) {
    case 'idle': {
      const bounce = Math.sin(t * 6.5);
      p.hipsY = 0.94 + bounce * 0.035;
      p.torsoRotY = 0.25 + bounce * 0.05;
      p.lShoulderZ = 0.45 + bounce * 0.08;
      p.lElbowZ = 1.25;
      p.rShoulderZ = 0.2 - bounce * 0.08;
      p.rElbowZ = 1.45;
      p.lHipZ = 0.22;
      p.lKneeZ = -0.35;
      p.rHipZ = -0.24;
      p.rKneeZ = -0.3;
      break;
    }

    case 'walk':
    case 'run': {
      const freq = state === 'run' ? 14.5 : 10.0;
      const amp = state === 'run' ? 0.95 : 0.68;
      const s = Math.sin(t * freq);
      const c = Math.cos(t * freq);

      // Authentic human walk/run stride: hips bob twice per stride, knees flex on recovery!
      p.hipsY = 0.95 + Math.abs(c) * (state === 'run' ? 0.11 : 0.06);
      p.torsoRotZ = state === 'run' ? -0.24 : -0.09;
      p.torsoRotY = s * 0.18;

      p.lHipZ = s * amp;
      p.lKneeZ = -Math.max(0.08, -c * (state === 'run' ? 1.35 : 0.95));

      p.rHipZ = -s * amp;
      p.rKneeZ = -Math.max(0.08, c * (state === 'run' ? 1.35 : 0.95));

      // Counter-swinging arms with bent fighting elbows
      p.lShoulderZ = -s * amp * 0.8 + 0.15;
      p.lElbowZ = 1.05 + Math.max(0, -s) * 0.4;
      p.rShoulderZ = s * amp * 0.8 + 0.15;
      p.rElbowZ = 1.05 + Math.max(0, s) * 0.4;
      break;
    }

    case 'jump': {
      p.hipsY = 1.02;
      p.torsoRotZ = -0.14;
      p.lHipZ = 0.85;
      p.lKneeZ = -1.35;
      p.rHipZ = 0.25;
      p.rKneeZ = -0.85;
      p.lShoulderZ = 0.85;
      p.lElbowZ = 0.9;
      p.rShoulderZ = -0.4;
      p.rElbowZ = 1.1;
      break;
    }

    case 'jumpKick': {
      // Iconic SNES Final Fight flying kick! Front leg fully extended, back leg tucked!
      p.hipsY = 1.0;
      p.torsoRotZ = 0.35;
      p.torsoRotY = -0.35;
      p.rHipZ = 1.48;
      p.rKneeZ = -0.05; // Straight extended kick!
      p.lHipZ = 0.55;
      p.lKneeZ = -1.55; // Tucked knee
      p.lShoulderZ = -0.6;
      p.lElbowZ = 0.8;
      p.rShoulderZ = 0.5;
      p.rElbowZ = 0.9;
      break;
    }

    case 'jab': {
      const k = Math.sin(progress * Math.PI);
      p.hipsY = 0.93;
      p.torsoRotY = -k * 0.55;
      p.torsoRotZ = -k * 0.14;
      p.lShoulderZ = 0.4 + k * 1.25;
      p.lElbowZ = 1.25 * (1 - k); // Snaps fully straight!
      p.rShoulderZ = -0.25;
      p.rElbowZ = 1.5;
      p.lHipZ = 0.35;
      p.lKneeZ = -0.4;
      p.rHipZ = -0.35;
      p.rKneeZ = -0.25;
      break;
    }

    case 'cross': {
      const k = Math.sin(progress * Math.PI);
      p.hipsY = 0.91;
      p.torsoRotY = k * 0.85;
      p.torsoRotZ = -k * 0.22;
      p.rShoulderZ = 0.2 + k * 1.45;
      p.rElbowZ = 1.4 * (1 - k); // Full power right cross!
      p.lShoulderZ = -0.45 * k + 0.2;
      p.lElbowZ = 1.45;
      p.lHipZ = 0.45;
      p.lKneeZ = -0.5;
      p.rHipZ = -0.45;
      p.rKneeZ = -0.2;
      break;
    }

    case 'uppercut': {
      const k = Math.sin(progress * Math.PI);
      p.hipsY = 0.84 + k * 0.24;
      p.torsoRotY = k * 0.9;
      p.torsoRotZ = 0.22 * k;
      p.rShoulderZ = -0.3 + k * 2.55; // Skyward uppercut!
      p.rElbowZ = 0.85;
      p.lShoulderZ = -0.5;
      p.lElbowZ = 1.3;
      p.lHipZ = 0.4;
      p.lKneeZ = -0.55 * (1 - k);
      p.rHipZ = -0.3;
      p.rKneeZ = -0.35 * (1 - k);
      break;
    }

    case 'frontKick': {
      // Chamber knee then snap foot straight forward!
      const k = Math.sin(progress * Math.PI);
      p.hipsY = 0.96;
      p.torsoRotZ = k * 0.32;
      p.rHipZ = k * 1.65;
      p.rKneeZ = progress < 0.3 ? -1.4 : -0.08 * (1 - k); // Snaps straight at apex!
      p.lHipZ = -0.15;
      p.lKneeZ = -0.18;
      p.lShoulderZ = 0.4;
      p.lElbowZ = 1.2;
      p.rShoulderZ = -0.55 * k;
      p.rElbowZ = 1.1;
      break;
    }

    case 'roundhouse': {
      // Spinning high roundhouse kick!
      const k = Math.sin(progress * Math.PI);
      p.hipsY = 0.98;
      p.torsoRotY = progress * Math.PI * 2;
      p.torsoRotZ = k * 0.42;
      p.rHipZ = k * 1.85;
      p.rKneeZ = -0.05;
      p.lHipZ = -0.12;
      p.lKneeZ = -0.15;
      p.lShoulderZ = 0.7;
      p.rShoulderZ = -0.7;
      p.lElbowZ = 0.8;
      p.rElbowZ = 0.8;
      break;
    }

    case 'karateCombo': {
      // Black Batman blazing-fast tornado karate spin kick + knife-hand chops!
      const k = Math.sin(progress * Math.PI);
      p.hipsY = 1.05 + k * 0.22;
      p.torsoRotY = progress * Math.PI * 2;
      p.torsoRotZ = k * 0.38;
      p.rHipZ = k * 1.9;
      p.rKneeZ = -0.05;
      p.lHipZ = 0.5;
      p.lKneeZ = -1.2;
      p.lShoulderZ = 1.4 * k;
      p.lElbowZ = 0.15;
      p.rShoulderZ = 1.55 * k;
      p.rElbowZ = 0.15;
      break;
    }

    case 'block': {
      p.hipsY = 0.86;
      p.torsoRotZ = 0.12;
      p.lShoulderZ = 1.05;
      p.lShoulderX = -0.35;
      p.lElbowZ = 1.65;
      p.rShoulderZ = 1.1;
      p.rShoulderX = 0.35;
      p.rElbowZ = 1.65;
      p.lHipZ = 0.35;
      p.lKneeZ = -0.6;
      p.rHipZ = -0.3;
      p.rKneeZ = -0.45;
      break;
    }

    case 'grab': {
      p.hipsY = 0.92;
      p.torsoRotZ = -0.12;
      p.lShoulderZ = 1.35;
      p.lElbowZ = 0.45;
      p.rShoulderZ = 1.35;
      p.rElbowZ = 0.45;
      break;
    }

    case 'throw': {
      const k = Math.sin(progress * Math.PI);
      p.hipsY = 0.88;
      p.torsoRotZ = 0.35 - k * 0.7;
      p.lShoulderZ = 2.1 - k * 1.4;
      p.rShoulderZ = 2.1 - k * 1.4;
      p.lElbowZ = 0.25;
      p.rElbowZ = 0.25;
      break;
    }

    case 'hurt': {
      p.hipsY = 0.92;
      p.torsoRotZ = 0.36;
      p.lShoulderZ = -0.65;
      p.rShoulderZ = -0.55;
      p.lElbowZ = 0.6;
      p.rElbowZ = 0.6;
      p.lHipZ = 0.2;
      p.lKneeZ = -0.4;
      break;
    }

    case 'knockdown': {
      p.hipsY = 0.28;
      p.hipsRotZ = Math.PI / 2;
      p.lShoulderZ = 0.5;
      p.rShoulderZ = -0.4;
      p.lHipZ = 0.2;
      p.rHipZ = -0.15;
      break;
    }

    case 'supermanFly': {
      // Classic horizontal supersonic Superman flight!
      p.hipsY = 1.25 + Math.sin(t * 14) * 0.08;
      p.hipsRotZ = -1.25; // Horizontal aerodynamic flight!
      p.rShoulderZ = 2.85; // Right fist thrust straight ahead!
      p.rElbowZ = 0.05;
      p.lShoulderZ = 0.35;
      p.lElbowZ = 1.1;
      p.lHipZ = -0.15;
      p.lKneeZ = -0.12;
      p.rHipZ = -0.25;
      p.rKneeZ = -0.25;
      break;
    }

    case 'parrotRide': {
      // Captain Mike riding heroically on his giant Parrot swinging cutlass!
      p.hipsY = 1.45 + Math.sin(t * 10) * 0.08;
      p.torsoRotZ = -0.15;
      p.lHipZ = 0.75;
      p.lKneeZ = -1.1;
      p.rHipZ = 0.65;
      p.rKneeZ = -1.0;
      p.rShoulderZ = 1.35 + Math.sin(t * 16) * 0.75; // Cutlass slash!
      p.rElbowZ = 0.2;
      p.lShoulderZ = 0.8;
      p.lElbowZ = 0.9;
      break;
    }
  }

  return p;
}

export function lerpPose(a: RigPose, b: RigPose, alpha: number): RigPose {
  const out: Partial<RigPose> = {};
  (Object.keys(a) as (keyof RigPose)[]).forEach((k) => {
    out[k] = a[k] + (b[k] - a[k]) * alpha;
  });
  return out as RigPose;
}
