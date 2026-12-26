// Procedural Web Audio API SFX with musical rising-pitch combo chimes

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export class SoundEngine {
  constructor(muted = false) {
    this.ctx = null;
    this.muted = muted;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  ready() {
    return !this.muted && this.ctx && this.ctx.state === 'running';
  }

  _noiseBuffer(duration = 0.14) {
    const sampleRate = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sampleRate * duration));
    const buf = this.ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    return buf;
  }

  playFlip(weightScale = 1.0) {
    this.unlock();
    if (!this.ready()) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.11);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = 900 / Math.max(0.7, weightScale);
    filter.frequency.setValueAtTime(baseFreq * 1.4, now);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.09);
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  playSlice(combo = 1, kind = 'fruit') {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const note = PENTATONIC[Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1))];

    // Crisp metallic cut snap
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(kind === 'crystal' ? 0.14 : 0.09);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(kind === 'wood' ? 600 : 1800, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.16, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'crystal' ? 0.13 : 0.08));
    noise.connect(hp).connect(ng).connect(this.ctx.destination);
    noise.start(now);

    // Rising musical pitch chime
    const osc = this.ctx.createOscillator();
    osc.type = kind === 'crystal' ? 'triangle' : kind === 'shield' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(note * (kind === 'crystal' ? 1.5 : 1), now);
    osc.frequency.exponentialRampToValueAtTime(note * (kind === 'crystal' ? 2.0 : 1.12), now + 0.12);

    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.001, now);
    og.gain.linearRampToValueAtTime(kind === 'shield' ? 0.09 : 0.17, now + 0.01);
    og.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'crystal' ? 0.24 : 0.17));

    osc.connect(og).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playBounce() {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.12);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.15, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playStick() {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.075);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 500;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(lp).connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playDeath() {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.24);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(0.2);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    noise.connect(ng).connect(this.ctx.destination);
    noise.start(now);
  }

  playGravityFlip() {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playTowerClear(mult = 2) {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    if (mult < 0) {
      // Cheeky descending trap horn
      [280, 210, 155].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + idx * 0.08);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.12, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.16);
        osc.connect(g).connect(this.ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.18);
      });
      return;
    }

    const chord = mult >= 50
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : mult >= 10
        ? [440, 554.37, 659.25, 880]
        : [392, 493.88, 587.33];

    chord.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === chord.length - 1 ? 'triangle' : 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  playCoin() {
    if (!this.ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1174.66, now + 0.05);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }
}
