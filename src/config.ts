export type UltraType = 'superman' | 'pirate' | 'batman';

export interface FighterDef {
  id: string;
  slot: number;
  name: string;
  fullName: string;
  portrait: string;
  baseSprite: string;
  ultraSprite: string;
  ultraVoice: string;
  ultraYellText: string;
  accentColor: string;
  secondaryColor: string;
  skinTone: number;
  hairColor: number;
  ultraName: string;
  ultraCallout: string;
  ultraDesc: string;
  ultraColor: string;
  ultraFlashColor: string;
  stats: {
    maxHp: number;
    speed: number;
    power: number;
    attackSpeed: number;
  };
  ultraType: UltraType;
}

export const GAME_CONFIG = {
  LANE_Z_MIN: -3.2,
  LANE_Z_MAX: 2.6,
  STAGE_LENGTH: 96,
  GRAVITY: -32,
  JUMP_VELOCITY: 12.6,
  ULTRA_DURATION: 10.0,        // 10 seconds active
  ULTRA_COOLDOWN: 180.0,       // 3 minutes (180s) cooldown
  STARTING_ULTRA_READY: false, // Starts on 3-min cooldown; press T or button for instant test
};

export const ROSTER: FighterDef[] = [
  {
    id: 'amigo1',
    slot: 1,
    name: 'P8',
    fullName: 'Amigo 1 — P8',
    portrait: './assets/fighters/amigo1.png',
    baseSprite: './assets/renders/amigo1_base.png',
    ultraSprite: './assets/renders/amigo1_ultra.png',
    ultraVoice: './assets/audio/ultra_p8.mp3?v=3',
    ultraYellText: 'SUPER PATE!',
    accentColor: '#e63946',
    secondaryColor: '#1d3557',
    skinTone: 0xdba17f,
    hairColor: 0x3b2f2a,
    ultraName: 'MAN OF STEEL',
    ultraCallout: 'SUPER PATE!',
    ultraDesc: 'Yells "SUPER PATE!" and transforms into Superman for 10s — blazing speed, invincible, supersonic slam!',
    ultraColor: '#00a8ff',
    ultraFlashColor: '#ff2a2a',
    stats: {
      maxHp: 135,
      speed: 6.5,
      power: 16,
      attackSpeed: 1.0,
    },
    ultraType: 'superman',
  },
  {
    id: 'amigo2',
    slot: 2,
    name: 'MIKE',
    fullName: 'Amigo 2 — Mike',
    portrait: './assets/fighters/amigo2.png',
    baseSprite: './assets/renders/amigo2_base.png',
    ultraSprite: './assets/renders/amigo2_ultra.png',
    ultraVoice: './assets/audio/ultra_mike.mp3?v=3',
    ultraYellText: 'EDWAAAAAARDS!!!',
    accentColor: '#ff9f1c',
    secondaryColor: '#2ec4b6',
    skinTone: 0xe0b193,
    hairColor: 0xdce0e5,
    ultraName: 'CARIBBEAN STORM',
    ultraCallout: 'EDWAAAAAARDS!!!',
    ultraDesc: 'Yells "EDWARDS!!!" and rides his giant Scarlet Macaw Parrot as a Pirate Captain for 10s — flies invincible!',
    ultraColor: '#ffd166',
    ultraFlashColor: '#06d6a0',
    stats: {
      maxHp: 125,
      speed: 6.9,
      power: 14,
      attackSpeed: 1.1,
    },
    ultraType: 'pirate',
  },
  {
    id: 'amigo3',
    slot: 3,
    name: 'SKIP',
    fullName: 'Amigo 3 — Skip',
    portrait: './assets/fighters/amigo3.png',
    baseSprite: './assets/renders/amigo3_base.png',
    ultraSprite: './assets/renders/amigo3_ultra.png',
    ultraVoice: './assets/audio/ultra_skip.mp3?v=3',
    ultraYellText: 'B-B-B-B-BROWN!!!',
    accentColor: '#f4c430',
    secondaryColor: '#111118',
    skinTone: 0x8b5a3c,
    hairColor: 0x261a12,
    ultraName: 'SHADOW BATMAN',
    ultraCallout: 'B-B-B-B-BROWN!!!',
    ultraDesc: 'Yells "BBBB-BROWN!!!" and turns into Black Batman for 10s — invincible master of blazing Karate kicks & chops!',
    ultraColor: '#f4c430',
    ultraFlashColor: '#1b1b2f',
    stats: {
      maxHp: 130,
      speed: 7.2,
      power: 15,
      attackSpeed: 1.25,
    },
    ultraType: 'batman',
  },
];
