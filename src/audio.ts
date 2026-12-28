// Gritty Street Beat-'Em-Up Synth Soundtrack + Rendered Voice Yell Player
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmInterval: number | null = null;
  private bgmStep = 0;
  private bossMode = false;
  private voiceCache: Map<string, HTMLAudioElement> = new Map();

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  preloadVoices(urls: string[]) {
    urls.forEach((url) => {
      if (!this.voiceCache.has(url)) {
        const audio = new Audio(url);
        audio.preload = 'auto';
        this.voiceCache.set(url, audio);
      }
    });
  }

  playVoice(url: string) {
    if (this.muted) return;
    try {
      const audio = new Audio(url);
      audio.volume = 1.0;
      audio.play().catch(() => {});
    } catch {
      // ignore autoplay blocks
    }
  }

  setBossMusic(isBoss: boolean) {
    if (this.bossMode === isBoss) return;
    this.bossMode = isBoss;
    if (this.bgmInterval !== null) {
      this.stopBGM();
      this.startBGM();
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBGM();
    } else {
      this.startBGM();
    }
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.14,
    filterHz = 2800
  ) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, now);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  private playNoise(duration: number, volume = 0.18, highpass = 300) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  punch() {
    this.playTone(175, 58, 0.09, 'triangle', 0.24);
    this.playNoise(0.07, 0.18, 380);
  }

  kick() {
    this.playTone(135, 42, 0.14, 'sawtooth', 0.25, 1600);
    this.playNoise(0.11, 0.22, 260);
  }

  heavyHit() {
    this.playTone(120, 32, 0.19, 'sawtooth', 0.28, 1200);
    this.playNoise(0.16, 0.28, 200);
  }

  blockHit() {
    this.playTone(620, 380, 0.08, 'square', 0.16, 2200);
    this.playNoise(0.05, 0.12, 1800);
  }

  parry() {
    // Crisp Street Fighter III metallic ring + chime!
    this.playTone(980, 1480, 0.12, 'triangle', 0.25, 4500);
    setTimeout(() => this.playTone(1480, 1960, 0.22, 'sine', 0.22, 5000), 55);
    this.playNoise(0.06, 0.14, 2400);
  }

  superCounter() {
    // Massive earth-shaking super counter punch impact!
    this.playTone(140, 26, 0.34, 'sawtooth', 0.34, 1400);
    this.playNoise(0.24, 0.32, 180);
    setTimeout(() => this.playTone(440, 880, 0.18, 'square', 0.18, 2800), 60);
  }

  grab() {
    this.playTone(220, 140, 0.1, 'triangle', 0.18);
  }

  karateChop() {
    this.playTone(540, 150, 0.09, 'sawtooth', 0.18);
    this.playNoise(0.08, 0.22, 950);
  }

  whiff() {
    this.playNoise(0.07, 0.09, 1300);
  }

  jump() {
    this.playTone(175, 410, 0.12, 'square', 0.1, 1800);
  }

  hurt() {
    this.playTone(210, 75, 0.15, 'sawtooth', 0.19);
  }

  barrelBreak() {
    this.playNoise(0.19, 0.25, 160);
    this.playTone(130, 52, 0.16, 'square', 0.18);
  }

  pickup() {
    this.playTone(523, 659, 0.08, 'square', 0.14);
    setTimeout(() => this.playTone(659, 880, 0.12, 'square', 0.14), 70);
  }

  swap() {
    this.playTone(320, 640, 0.1, 'triangle', 0.14);
  }

  goArrow() {
    this.playTone(440, 440, 0.09, 'square', 0.12);
    setTimeout(() => this.playTone(660, 660, 0.14, 'square', 0.14), 100);
  }

  ultraActivate(type: string, voiceUrl?: string) {
    // Street Fighter style bass drop + flash chime + rendered voice yell!
    this.playTone(95, 28, 0.45, 'sawtooth', 0.28, 900);
    this.playNoise(0.25, 0.22, 320);

    if (voiceUrl) {
      setTimeout(() => this.playVoice(voiceUrl), 90);
    }

    if (type === 'superman') {
      setTimeout(() => this.playTone(392, 392, 0.14, 'sawtooth', 0.12), 260);
      setTimeout(() => this.playTone(523, 523, 0.22, 'sawtooth', 0.14), 400);
    } else if (type === 'pirate') {
      setTimeout(() => this.playTone(920, 1450, 0.11, 'sawtooth', 0.14), 220);
      setTimeout(() => this.playTone(1350, 680, 0.16, 'sawtooth', 0.14), 340);
    } else if (type === 'batman') {
      setTimeout(() => this.playTone(146, 110, 0.3, 'sawtooth', 0.18, 900), 220);
    }
  }

  private makeDistortionCurve(amount = 38): Float32Array {
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  private playGrittyRiffNote(freq: number, duration: number, volume = 0.1) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const shaper = this.ctx.createWaveShaper();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 0.5, now); // Sub-octave growl!

    shaper.curve = this.makeDistortionCurve(45);
    shaper.oversample = '2x';

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(shaper);
    osc2.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration);
    osc2.stop(now + duration);
  }

  // Heavy Gritty Street Beat-'Em-Up Groove (overdriven street riff + boom-bap breakbeat)
  startBGM() {
    if (this.muted || this.bgmInterval !== null) return;
    this.ensureContext();

    // Exact gritty syncopated riff: "dun... dun-dun-dun, dun-dun da-dun da-dun..."
    const streetRiff = [
      82.4, 0, 0, 82.4, 82.4, 98.0, 0, 92.5,
      82.4, 73.4, 82.4, 0, 61.7, 73.4, 0, 0,
      82.4, 0, 0, 82.4, 82.4, 110.0, 0, 98.0,
      92.5, 82.4, 73.4, 0, 65.4, 73.4, 82.4, 0,
    ];

    const bossRiff = [
      73.4, 0, 73.4, 73.4, 87.3, 0, 82.4, 73.4,
      65.4, 73.4, 98.0, 0, 92.5, 87.3, 82.4, 73.4,
      73.4, 0, 73.4, 73.4, 110.0, 0, 103.8, 98.0,
      87.3, 82.4, 73.4, 65.4, 55.0, 65.4, 73.4, 0,
    ];

    const stepMs = this.bossMode ? 115 : 138;

    this.bgmInterval = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.bgmStep % 32;
      const barStep = idx % 16;

      // Slamming gritty 808/boom-bap kick
      if (barStep === 0 || barStep === 3 || barStep === 8 || barStep === 10 || (this.bossMode && barStep === 14)) {
        this.playTone(105, 28, 0.14, 'sine', 0.2, 260);
        this.playNoise(0.03, 0.06, 600); // kick beater snap
      }

      // Hard street snare + gritty crunch on 4 and 12
      if (barStep === 4 || barStep === 12) {
        this.playNoise(0.13, 0.13, 750);
        this.playTone(210, 85, 0.08, 'triangle', 0.11, 1400);
      }

      // Crisp urban hi-hat stutter roll ("tss-t-t-t-t-tss") on steps 12-15!
      if (barStep >= 12 || barStep % 2 === 0) {
        const isRoll = barStep >= 12;
        this.playNoise(isRoll ? 0.045 : 0.03, isRoll ? 0.055 : 0.03, 4600);
      }

      // Overdriven gritty street bass/guitar riff
      const note = (this.bossMode ? bossRiff : streetRiff)[idx];
      if (note > 0) {
        const isLong = barStep === 0;
        this.playGrittyRiffNote(note, isLong ? 0.28 : 0.13, 0.095);
      }

      // Dark urban brass/power-chord stab on bar downbeats
      if (idx === 0 || idx === 16) {
        this.playTone(164.8, 164.8, 0.24, 'sawtooth', 0.045, 950);
        this.playTone(246.9, 246.9, 0.24, 'sawtooth', 0.038, 950);
      }

      this.bgmStep++;
    }, stepMs);
  }

  stopBGM() {
    if (this.bgmInterval !== null) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }
}

export const sound = new SoundEngine();
