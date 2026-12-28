import './style.css';
import { ROSTER, GAME_CONFIG, FighterDef } from './config.ts';
import { GameEngine } from './game/GameEngine.ts';
import { sound } from './audio.ts';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const selectScreen = document.getElementById('select-screen')!;
const rosterGrid = document.getElementById('roster-grid')!;
const startBtn = document.getElementById('start-btn')!;
const hudEl = document.getElementById('hud')!;

const activePortrait = document.getElementById('active-portrait') as HTMLImageElement;
const activeName = document.getElementById('active-name')!;
const activeHpFill = document.getElementById('active-hp-fill')!;
const activeHpText = document.getElementById('active-hp-text')!;
const ultraBarFill = document.getElementById('ultra-bar-fill')!;
const ultraStatusText = document.getElementById('ultra-status-text')!;
const guardBarFill = document.getElementById('guard-bar-fill')!;
const guardStatusText = document.getElementById('guard-status-text')!;
const benchSlots = document.getElementById('bench-slots')!;

const scoreVal = document.getElementById('score-val')!;
const waveVal = document.getElementById('wave-val')!;
const comboBadge = document.getElementById('combo-badge')!;

const enemyHud = document.getElementById('enemy-hud')!;
const enemyName = document.getElementById('enemy-name')!;
const enemyHpFill = document.getElementById('enemy-hp-fill')!;

const bossHud = document.getElementById('boss-hud')!;
const bossName = document.getElementById('boss-name')!;
const bossHpFill = document.getElementById('boss-hp-fill')!;

const goArrow = document.getElementById('go-arrow')!;
const parryOverlay = document.getElementById('parry-overlay')!;
const parryTitle = document.getElementById('parry-title')!;
const parryPrompt = document.getElementById('parry-prompt')!;
const ultraOverlay = document.getElementById('ultra-flash-overlay')!;
const ultraBannerPortrait = document.getElementById('ultra-banner-portrait') as HTMLImageElement;
const ultraBannerTitle = document.getElementById('ultra-banner-title')!;
const ultraBannerSub = document.getElementById('ultra-banner-sub')!;

const toastEl = document.getElementById('toast')!;
const endModal = document.getElementById('end-modal')!;
const endTitle = document.getElementById('end-title')!;
const endScore = document.getElementById('end-score')!;
const replayBtn = document.getElementById('replay-btn')!;

const testUltraBtn = document.getElementById('test-ultra-btn')!;
const muteBtn = document.getElementById('mute-btn')!;

let selectedIndex = 0;
let toastTimer: number | undefined;

function formatClock(sec: number) {
  const s = Math.ceil(sec);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

function showToast(msg: string) {
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('visible'), 2500);
}

function renderSelectCards() {
  rosterGrid.innerHTML = '';
  ROSTER.forEach((f, idx) => {
    const card = document.createElement('button');
    card.className = `fighter-card ${idx === selectedIndex ? 'selected' : ''}`;
    card.style.setProperty('--accent', f.accentColor);
    card.innerHTML = `
      <div class="card-slot">PRESS ${f.slot}</div>
      <div class="card-art-stage">
        <img class="card-render-base" src="${f.baseSprite}" alt="${f.name}" />
        <img class="card-render-ultra" src="${f.ultraSprite}" alt="${f.ultraName}" />
      </div>
      <h2 class="card-name">${f.name}</h2>
      <div class="card-ultra-tag">ULTRA: ${f.ultraName}</div>
      <p class="card-desc">${f.ultraDesc}</p>
      <div class="card-stats">
        <span>HP ${f.stats.maxHp}</span>
        <span>PWR ${f.stats.power}</span>
        <span>SPD ${f.stats.speed}</span>
      </div>
    `;
    card.addEventListener('click', () => {
      selectedIndex = idx;
      renderSelectCards();
    });
    rosterGrid.appendChild(card);
  });
}

renderSelectCards();

const engine = new GameEngine(canvas, {
  onHudUpdate(rawState) {
    const state = rawState as {
      activeIndex: number;
      fighters: {
        name: string;
        portrait: string;
        hp: number;
        maxHp: number;
        ultraActive: number;
        ultraCooldown: number;
      }[];
      score: number;
      combo: number;
      wave: number;
      totalWaves: number;
      targetEnemy: { name: string; hp: number; maxHp: number; isBoss: boolean } | null;
      boss: { name: string; hp: number; maxHp: number } | null;
      guardMeter: number;
      guardBroken: boolean;
    };

    const active = state.fighters[state.activeIndex];
    activePortrait.src = active.portrait;
    activeName.textContent = active.name;

    const hpPct = Math.max(0, (active.hp / active.maxHp) * 100);
    activeHpFill.style.width = `${hpPct}%`;
    activeHpText.textContent = `${Math.ceil(active.hp)} / ${active.maxHp}`;

    if (active.ultraActive > 0) {
      const pct = (active.ultraActive / GAME_CONFIG.ULTRA_DURATION) * 100;
      ultraBarFill.style.width = `${pct}%`;
      ultraBarFill.className = 'ultra-bar-fill active-ultra';
      ultraStatusText.textContent = `ULTRA ACTIVE! ${active.ultraActive.toFixed(1)}s`;
    } else if (active.ultraCooldown <= 0) {
      ultraBarFill.style.width = '100%';
      ultraBarFill.className = 'ultra-bar-fill ready';
      ultraStatusText.textContent = 'ULTRA READY! [U / ENTER]';
    } else {
      const pct = ((GAME_CONFIG.ULTRA_COOLDOWN - active.ultraCooldown) / GAME_CONFIG.ULTRA_COOLDOWN) * 100;
      ultraBarFill.style.width = `${pct}%`;
      ultraBarFill.className = 'ultra-bar-fill charging';
      ultraStatusText.textContent = `COOLDOWN ${formatClock(active.ultraCooldown)}`;
    }

    // Guard Meter bar
    guardBarFill.style.width = `${Math.max(0, state.guardMeter)}%`;
    guardBarFill.className = state.guardBroken
      ? 'guard-bar-fill broken'
      : state.guardMeter < 30
        ? 'guard-bar-fill low'
        : 'guard-bar-fill';
    guardStatusText.textContent = state.guardBroken
      ? 'GUARD BROKEN!'
      : `GUARD ${Math.round(state.guardMeter)}%`;

    benchSlots.innerHTML = state.fighters
      .map((f, i) => {
        const isCurrent = i === state.activeIndex;
        const isReady = f.ultraCooldown <= 0 && f.ultraActive <= 0;
        const isKo = f.hp <= 0;
        return `
          <button class="bench-btn ${isCurrent ? 'current' : ''} ${isKo ? 'ko' : ''}" data-slot="${i}">
            <img src="${f.portrait}" alt="${f.name}" />
            <div class="bench-meta">
              <span>[${i + 1}] ${f.name}</span>
              <div class="bench-hp"><div style="width:${(f.hp / f.maxHp) * 100}%"></div></div>
              ${isReady ? '<em class="mini-ready">ULTRA!</em>' : ''}
            </div>
          </button>
        `;
      })
      .join('');

    benchSlots.querySelectorAll('.bench-btn').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => engine.swapFighter(Number((btn as HTMLElement).dataset.slot));
    });

    scoreVal.textContent = state.score.toString().padStart(6, '0');
    waveVal.textContent = `ZONE ${state.wave}/${state.totalWaves}`;

    if (state.combo >= 2) {
      comboBadge.textContent = `${state.combo} HITS!`;
      comboBadge.classList.add('visible');
    } else {
      comboBadge.classList.remove('visible');
    }

    if (state.targetEnemy && !state.targetEnemy.isBoss) {
      enemyHud.classList.add('visible');
      enemyName.textContent = state.targetEnemy.name;
      enemyHpFill.style.width = `${Math.max(0, (state.targetEnemy.hp / state.targetEnemy.maxHp) * 100)}%`;
    } else {
      enemyHud.classList.remove('visible');
    }

    if (state.boss) {
      bossHud.classList.add('visible');
      bossName.textContent = `BOSS: ${state.boss.name}`;
      bossHpFill.style.width = `${Math.max(0, (state.boss.hp / state.boss.maxHp) * 100)}%`;
    } else {
      bossHud.classList.remove('visible');
    }
  },

  onUltraFlash(def: FighterDef) {
    ultraOverlay.style.setProperty('--flash-color', def.ultraFlashColor);
    ultraOverlay.style.setProperty('--ultra-accent', def.ultraColor);
    ultraBannerPortrait.src = def.ultraSprite;
    ultraBannerTitle.textContent = def.ultraCallout;
    ultraBannerSub.textContent = `${def.name} — 10 SECONDS INVINCIBLE!`;

    ultraOverlay.classList.remove('active');
    void ultraOverlay.offsetWidth;
    ultraOverlay.classList.add('active');
    setTimeout(() => ultraOverlay.classList.remove('active'), 1150);
  },

  onParryState(mode) {
    parryOverlay.classList.remove('parry', 'counter');
    if (mode === 'parry') {
      parryTitle.textContent = 'PARRY!';
      parryPrompt.textContent = 'PRESS [J] OR [K] — SUPER COUNTER PUNCH!';
      parryOverlay.classList.add('parry');
    } else if (mode === 'counter') {
      parryTitle.textContent = 'SUPER COUNTER!';
      parryPrompt.textContent = '+400 PTS — CRUSHING BLOW!';
      parryOverlay.classList.add('counter');
    }
  },

  onGoArrow(show: boolean) {
    goArrow.classList.toggle('visible', show);
  },

  onToast(msg: string) {
    showToast(msg);
  },

  onGameOver(finalScore: number) {
    endTitle.textContent = 'GAME OVER';
    endTitle.className = 'end-title defeat';
    endScore.textContent = `FINAL SCORE: ${finalScore}`;
    endModal.classList.add('visible');
  },

  onVictory(finalScore: number) {
    endTitle.textContent = 'STAGE CLEAR! P8, MIKE & SKIP WIN!';
    endTitle.className = 'end-title victory';
    endScore.textContent = `FINAL SCORE: ${finalScore}`;
    endModal.classList.add('visible');
  },
});

startBtn.addEventListener('click', () => {
  selectScreen.classList.add('hidden');
  hudEl.classList.remove('hidden');
  endModal.classList.remove('visible');
  engine.startGame(selectedIndex);
});

replayBtn.addEventListener('click', () => {
  endModal.classList.remove('visible');
  selectScreen.classList.remove('hidden');
  hudEl.classList.add('hidden');
});

testUltraBtn.addEventListener('click', () => engine.readyAllUltras());

muteBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  muteBtn.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
});
