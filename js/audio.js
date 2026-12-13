class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.noiseBuffer = null;
    this.volumes = { master: 0.72, music: 0.38, sfx: 0.65 };
    this.scene = "none";
    this.pendingScene = "menu";
    this.musicTimer = null;
    this.nextNoteTime = 0;
    this.step = 0;
    this.activePad = null;
    this.throttle = new Map();
    this.enabled = true;
    this.sceneStartedAt = 0;
  }

  async init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") await this.ctx.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      this.enabled = false;
      return;
    }
    this.ctx = new AudioContextClass();
    this.master = this.ctx.createGain();
    this.compressor = this.ctx.createDynamicsCompressor();
    this.musicBus = this.ctx.createGain();
    this.sfxBus = this.ctx.createGain();

    this.compressor.threshold.value = -20;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 3.5;
    this.compressor.attack.value = 0.006;
    this.compressor.release.value = 0.24;

    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    this.master.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);
    this.applyVolumes();
    this.noiseBuffer = this.makeNoiseBuffer();
    if (this.pendingScene) this.setScene(this.pendingScene, true);
  }

  makeNoiseBuffer() {
    const length = Math.floor(this.ctx.sampleRate * 1.2);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let index = 0; index < length; index += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.82 + white * 0.18;
      data[index] = last;
    }
    return buffer;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.volumes.master, now, 0.08);
    this.musicBus.gain.setTargetAtTime(this.volumes.music, now, 0.08);
    this.sfxBus.gain.setTargetAtTime(this.volumes.sfx, now, 0.06);
  }

  setVolumes({ master, music, sfx }) {
    if (typeof master === "number") this.volumes.master = master;
    if (typeof music === "number") this.volumes.music = music;
    if (typeof sfx === "number") this.volumes.sfx = sfx;
    this.applyVolumes();
  }

  makeTone({
    freq,
    endFreq,
    duration = 0.2,
    type = "sine",
    gain = 0.12,
    attack = 0.004,
    release = 0.12,
    when = 0,
    bus = "sfx",
    detune = 0,
    filter,
  }) {
    if (!this.ctx) return;
    const now = Math.max(this.ctx.currentTime, when || this.ctx.currentTime);
    const oscillator = this.ctx.createOscillator();
    const envelope = this.ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(20, freq), now);
    if (endFreq) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    oscillator.detune.value = detune;
    const destination = bus === "music" ? this.musicBus : this.sfxBus;
    if (filter) {
      const filterNode = this.ctx.createBiquadFilter();
      filterNode.type = filter.type || "lowpass";
      filterNode.frequency.value = filter.frequency || 1600;
      filterNode.Q.value = filter.q || 0.5;
      oscillator.connect(filterNode);
      filterNode.connect(envelope);
    } else {
      oscillator.connect(envelope);
    }
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(gain, now + attack);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain * 0.55), now + Math.max(attack, duration - release));
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    envelope.connect(destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  }

  makeNoise({
    duration = 0.15,
    gain = 0.1,
    when = 0,
    type = "lowpass",
    frequency = 1200,
    endFrequency,
    q = 0.5,
    bus = "sfx",
  }) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = Math.max(this.ctx.currentTime, when || this.ctx.currentTime);
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const envelope = this.ctx.createGain();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, now);
    if (endFrequency) filter.frequency.exponentialRampToValueAtTime(Math.max(30, endFrequency), now + duration);
    filter.Q.value = q;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(gain, now + Math.min(0.012, duration * 0.2));
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(bus === "music" ? this.musicBus : this.sfxBus);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  canPlay(name, minInterval = 0) {
    if (!this.ctx || !this.enabled) return false;
    const now = performance.now();
    const last = this.throttle.get(name) || 0;
    if (now - last < minInterval) return false;
    this.throttle.set(name, now);
    return true;
  }

  play(name, options = {}) {
    if (!this.ctx || !this.enabled) return;
    const pitch = options.pitch || 1;
    const volume = options.volume ?? 1;
    const now = this.ctx.currentTime;
    const tone = (config) => this.makeTone({ ...config, freq: (config.freq || 440) * pitch, endFreq: config.endFreq ? config.endFreq * pitch : undefined, gain: (config.gain || 0.1) * volume });
    const noise = (config) => this.makeNoise({ ...config, gain: (config.gain || 0.08) * volume });

    switch (name) {
      case "ui_hover":
        if (!this.canPlay("ui_hover", 45)) return;
        tone({ freq: 660, endFreq: 520, duration: 0.035, type: "square", gain: 0.025 });
        break;
      case "ui_click":
        if (!this.canPlay("ui_click", 40)) return;
        tone({ freq: 540, endFreq: 330, duration: 0.055, type: "square", gain: 0.045 });
        tone({ freq: 880, endFreq: 660, duration: 0.035, type: "triangle", gain: 0.035 });
        break;
      case "select":
        tone({ freq: 300, endFreq: 460, duration: 0.08, type: "triangle", gain: 0.055 });
        tone({ freq: 600, duration: 0.07, type: "sine", gain: 0.025, when: now + 0.025 });
        break;
      case "modal_open":
        noise({ duration: 0.16, gain: 0.035, type: "highpass", frequency: 280, endFrequency: 900 });
        tone({ freq: 110, endFreq: 82, duration: 0.2, type: "sine", gain: 0.08 });
        break;
      case "modal_close":
        noise({ duration: 0.1, gain: 0.025, type: "lowpass", frequency: 900, endFrequency: 300 });
        break;
      case "error":
        tone({ freq: 190, endFreq: 140, duration: 0.13, type: "square", gain: 0.05 });
        tone({ freq: 160, endFreq: 110, duration: 0.17, type: "sawtooth", gain: 0.025, when: now + 0.04 });
        break;
      case "lever":
        noise({ duration: 0.11, gain: 0.08, type: "bandpass", frequency: 580, endFrequency: 200, q: 0.7 });
        tone({ freq: 115, endFreq: 58, duration: 0.18, type: "square", gain: 0.12 });
        tone({ freq: 280, endFreq: 95, duration: 0.12, type: "sawtooth", gain: 0.035, when: now + 0.06 });
        break;
      case "reel_tick":
        if (!this.canPlay("reel_tick", 24)) return;
        tone({ freq: 1100 + Math.random() * 450, duration: 0.018, type: "square", gain: 0.012 });
        break;
      case "reel_stop":
        tone({ freq: 128, endFreq: 66, duration: 0.09, type: "sine", gain: 0.11 });
        tone({ freq: 880, duration: 0.025, type: "square", gain: 0.025 });
        noise({ duration: 0.045, gain: 0.025, type: "lowpass", frequency: 2000 });
        break;
      case "win":
        [392, 493.88, 587.33, 783.99].forEach((freq, index) => {
          tone({ freq, duration: 0.24 - index * 0.02, type: index < 2 ? "triangle" : "sine", gain: 0.075, when: now + index * 0.055 });
        });
        break;
      case "win_big":
        [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((freq, index) => {
          tone({ freq, duration: 0.35, type: "triangle", gain: 0.075, when: now + index * 0.045 });
        });
        noise({ duration: 0.35, gain: 0.025, type: "highpass", frequency: 2200 });
        break;
      case "jackpot":
        [261.63, 329.63, 392, 523.25, 783.99, 1046.5].forEach((freq, index) => {
          tone({ freq, duration: 0.55, type: "triangle", gain: 0.1, when: now + index * 0.08 });
          tone({ freq: freq * 2, duration: 0.2, type: "sine", gain: 0.028, when: now + index * 0.08 + 0.01 });
        });
        [0, 0.18, 0.34, 0.47, 0.7].forEach((offset, index) => {
          tone({ freq: 1400 + index * 92, duration: 0.08, type: "square", gain: 0.018, when: now + offset });
        });
        break;
      case "summon":
        noise({ duration: 0.3, gain: 0.06, type: "bandpass", frequency: 480, endFrequency: 1800, q: 0.5 });
        tone({ freq: 196, endFreq: 392, duration: 0.24, type: "sine", gain: 0.07 });
        tone({ freq: 587.33, duration: 0.22, type: "triangle", gain: 0.045, when: now + 0.08 });
        break;
      case "unit_merge":
        [330, 440, 660].forEach((freq, index) => {
          tone({ freq, duration: 0.2, type: "triangle", gain: 0.065, when: now + index * 0.05 });
        });
        break;
      case "unit_evolve":
        [220, 329.63, 440, 659.25, 880].forEach((freq, index) => {
          tone({ freq, duration: 0.38, type: "triangle", gain: 0.075, when: now + index * 0.07 });
        });
        noise({ duration: 0.55, gain: 0.035, type: "highpass", frequency: 1500, endFrequency: 3300 });
        break;
      case "gold":
        tone({ freq: 1046.5, duration: 0.065, type: "square", gain: 0.025 });
        tone({ freq: 1568, duration: 0.08, type: "sine", gain: 0.04, when: now + 0.035 });
        break;
      case "wave_start":
        tone({ freq: 82, endFreq: 49, duration: 0.7, type: "sawtooth", gain: 0.1, filter: { type: "lowpass", frequency: 500 } });
        tone({ freq: 164.81, duration: 0.6, type: "triangle", gain: 0.06, when: now + 0.1 });
        noise({ duration: 0.55, gain: 0.05, type: "lowpass", frequency: 260, endFrequency: 80 });
        break;
      case "boss_start":
        tone({ freq: 55, endFreq: 32, duration: 1.1, type: "sawtooth", gain: 0.14, filter: { type: "lowpass", frequency: 360 } });
        noise({ duration: 0.8, gain: 0.08, type: "lowpass", frequency: 180, endFrequency: 55 });
        [110, 103.83, 98].forEach((freq, index) => {
          tone({ freq, duration: 1.2, type: "triangle", gain: 0.055, when: now + 0.1 + index * 0.25 });
        });
        break;
      case "wave_clear":
        [293.66, 369.99, 440, 587.33].forEach((freq, index) => {
          tone({ freq, duration: 0.4, type: "triangle", gain: 0.07, when: now + index * 0.08 });
        });
        break;
      case "victory":
        [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
          tone({ freq, duration: 0.8, type: "triangle", gain: 0.08, when: now + index * 0.12 });
        });
        break;
      case "defeat":
        [196, 174.61, 146.83, 110, 73.42].forEach((freq, index) => {
          tone({ freq, endFreq: freq * 0.92, duration: 0.9, type: "triangle", gain: 0.075, when: now + index * 0.16 });
        });
        break;
      case "hit":
        if (!this.canPlay("hit", 28)) return;
        noise({ duration: 0.075, gain: 0.045, type: "bandpass", frequency: 1250, endFrequency: 360, q: 0.8 });
        tone({ freq: 115, endFreq: 70, duration: 0.07, type: "square", gain: 0.035 });
        break;
      case "arrow":
        if (!this.canPlay("arrow", 35)) return;
        noise({ duration: 0.1, gain: 0.026, type: "highpass", frequency: 2200, endFrequency: 900 });
        break;
      case "magic":
        if (!this.canPlay("magic", 40)) return;
        tone({ freq: 740, endFreq: 1020, duration: 0.15, type: "sine", gain: 0.035 });
        tone({ freq: 1480, endFreq: 740, duration: 0.12, type: "triangle", gain: 0.02 });
        break;
      case "enemy_hit":
        if (!this.canPlay("enemy_hit", 34)) return;
        noise({ duration: 0.055, gain: 0.04, type: "bandpass", frequency: 840, endFrequency: 410, q: 1.2 });
        break;
      case "enemy_die":
        if (!this.canPlay("enemy_die", 45)) return;
        noise({ duration: 0.26, gain: 0.06, type: "lowpass", frequency: 1000, endFrequency: 160 });
        tone({ freq: 160, endFreq: 48, duration: 0.22, type: "sawtooth", gain: 0.035 });
        break;
      case "core_hit":
        tone({ freq: 88, endFreq: 38, duration: 0.42, type: "square", gain: 0.14, filter: { type: "lowpass", frequency: 300 } });
        noise({ duration: 0.3, gain: 0.085, type: "lowpass", frequency: 340, endFrequency: 90 });
        break;
      case "death":
        noise({ duration: 0.2, gain: 0.045, type: "lowpass", frequency: 640, endFrequency: 200 });
        tone({ freq: 146, endFreq: 82, duration: 0.25, type: "triangle", gain: 0.04 });
        break;
      case "heal":
        [392, 523.25, 659.25].forEach((freq, index) => {
          tone({ freq, duration: 0.28, type: "sine", gain: 0.04, when: now + index * 0.06 });
        });
        break;
      case "achievement":
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
          tone({ freq, duration: 0.5, type: "triangle", gain: 0.055, when: now + index * 0.08 });
        });
        break;
      case "orb":
        noise({ duration: 0.28, gain: 0.035, type: "bandpass", frequency: 1300, endFrequency: 430, q: 1.8 });
        tone({ freq: 555, endFreq: 277, duration: 0.2, type: "sine", gain: 0.025 });
        break;
      default:
        tone({ freq: 440, duration: 0.05, type: "sine", gain: 0.02 });
    }
  }

  setScene(scene, force = false) {
    this.pendingScene = scene;
    if (!this.ctx) return;
    if (!force && scene === this.scene) return;
    this.scene = scene;
    this.step = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.08;
    this.sceneStartedAt = this.ctx.currentTime;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (scene === "none") return;
    this.musicTimer = setInterval(() => this.scheduleMusic(), 100);
    this.scheduleMusic();
  }

  getSceneData() {
    switch (this.scene) {
      case "menu":
        return {
          bpm: 62,
          root: 73.42,
          chords: [
            [146.83, 174.61, 220],
            [130.81, 164.81, 196],
            [116.54, 146.83, 174.61],
            [110, 138.59, 164.81],
          ],
          melody: [293.66, 349.23, 440, 349.23, 293.66, 261.63, 220, 261.63],
          pattern: [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
          bassPattern: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
          drums: false,
          padGain: 0.035,
          melodyGain: 0.018,
        };
      case "prep":
        return {
          bpm: 76,
          root: 82.41,
          chords: [
            [164.81, 196, 246.94],
            [146.83, 185, 220],
            [130.81, 164.81, 196],
            [123.47, 146.83, 185],
          ],
          melody: [329.63, 392, 493.88, 392, 329.63, 293.66, 246.94, 293.66],
          pattern: [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1],
          bassPattern: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
          drums: false,
          padGain: 0.045,
          melodyGain: 0.02,
        };
      case "battle":
        return {
          bpm: 112,
          root: 73.42,
          chords: [
            [146.83, 174.61, 220],
            [146.83, 174.61, 220],
            [130.81, 164.81, 196],
            [110, 138.59, 164.81],
          ],
          melody: [293.66, 440, 349.23, 523.25, 293.66, 392, 261.63, 440, 293.66, 440, 349.23, 523.25, 261.63, 392, 220, 329.63],
          pattern: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0],
          bassPattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1],
          drums: true,
          padGain: 0.028,
          melodyGain: 0.022,
        };
      case "boss":
        return {
          bpm: 134,
          root: 55,
          chords: [
            [110, 130.81, 164.81],
            [103.83, 123.47, 155.56],
            [98, 116.54, 146.83],
            [92.5, 110, 138.59],
          ],
          melody: [220, 261.63, 311.13, 220, 207.65, 246.94, 293.66, 207.65, 196, 233.08, 277.18, 196, 185, 220, 261.63, 311.13],
          pattern: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1],
          bassPattern: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1],
          drums: true,
          intense: true,
          padGain: 0.035,
          melodyGain: 0.025,
        };
      default:
        return null;
    }
  }

  scheduleMusic() {
    if (!this.ctx || !this.scene || this.scene === "none") return;
    const data = this.getSceneData();
    if (!data) return;
    const secondsPerStep = 60 / data.bpm / 4;
    const horizon = this.ctx.currentTime + 0.32;
    while (this.nextNoteTime < horizon) {
      const step = this.step % 16;
      const bar = Math.floor(this.step / 16) % 4;
      const when = this.nextNoteTime;

      if (step === 0) {
        const chord = data.chords[bar];
        chord.forEach((freq, index) => {
          this.makeTone({
            freq,
            duration: secondsPerStep * 15,
            type: index === 0 ? "triangle" : "sine",
            gain: data.padGain * (index === 0 ? 1 : 0.68),
            attack: 0.42,
            release: 0.8,
            when,
            bus: "music",
            detune: index * 3 - 3,
            filter: { type: "lowpass", frequency: 900, q: 0.4 },
          });
        });
      }

      if (data.bassPattern[step]) {
        const root = data.chords[bar][0] / 2;
        this.makeTone({
          freq: root,
          endFreq: root * 0.97,
          duration: data.drums ? secondsPerStep * 1.8 : secondsPerStep * 3,
          type: "triangle",
          gain: data.drums ? 0.065 : 0.045,
          attack: 0.012,
          release: 0.18,
          when,
          bus: "music",
          filter: { type: "lowpass", frequency: 260, q: 0.7 },
        });
      }

      if (data.pattern[step]) {
        const note = data.melody[(this.step + bar * 3) % data.melody.length];
        this.makeTone({
          freq: note,
          duration: data.drums ? secondsPerStep * 1.2 : secondsPerStep * 2.5,
          type: data.drums ? "triangle" : "sine",
          gain: data.melodyGain,
          attack: 0.008,
          release: 0.24,
          when,
          bus: "music",
          filter: { type: "lowpass", frequency: data.intense ? 2200 : 1500, q: 0.5 },
        });
        if (data.intense && step % 4 === 0) {
          this.makeTone({
            freq: note * 2.01,
            duration: secondsPerStep * 0.85,
            type: "square",
            gain: 0.006,
            when,
            bus: "music",
          });
        }
      }

      if (data.drums) {
        if (step === 0 || step === 8 || (data.intense && step === 11)) {
          this.makeTone({
            freq: data.intense ? 72 : 64,
            endFreq: 38,
            duration: 0.18,
            type: "sine",
            gain: 0.085,
            when,
            bus: "music",
          });
          this.makeNoise({ duration: 0.09, gain: 0.026, when, type: "lowpass", frequency: 180, bus: "music" });
        }
        if (step === 4 || step === 12) {
          this.makeNoise({ duration: 0.13, gain: 0.032, when, type: "bandpass", frequency: 1400, q: 0.7, bus: "music" });
          this.makeTone({ freq: 186, endFreq: 120, duration: 0.08, type: "triangle", gain: 0.025, when, bus: "music" });
        }
        if (data.intense && (step === 2 || step === 6 || step === 10 || step === 14)) {
          this.makeNoise({ duration: 0.035, gain: 0.012, when, type: "highpass", frequency: 5200, bus: "music" });
        }
      }

      this.nextNoteTime += secondsPerStep;
      this.step += 1;
    }
  }

  fadeOutMusic() {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(0.0001, now, 0.2);
    setTimeout(() => {
      if (!this.ctx) return;
      this.musicBus.gain.setTargetAtTime(this.volumes.music, this.ctx.currentTime, 0.3);
    }, 420);
  }
}

export const audio = new AudioEngine();
