/**
 * Offline procedural Web Audio API sound engine for Cloudburst Mail.
 * Synthesizes piston engine hum, airframe wind rush, pentatonic ZzFX-style ring chimes,
 * mail drop whistle, refueling chime, touchdown chord, splash/crash burst, and stall tone.
 */

export class FlightAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.muted = false;
    this.ready = false;
    this.lastWarnTime = 0;
  }

  unlock() {
    if (this.ready) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.42;
      master.connect(ctx.destination);

      // Piston biplane engine drone
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 240;

      const engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;

      const engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;
      engineOsc.connect(engineFilter);

      const engineSub = ctx.createOscillator();
      engineSub.type = 'triangle';
      engineSub.frequency.value = 31;
      engineSub.connect(engineFilter);

      engineFilter.connect(engineGain);
      engineGain.connect(master);
      engineOsc.start();
      engineSub.start();

      // Filtered white noise for airframe wind rush
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = buf;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 520;
      windFilter.Q.value = 0.9;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.0;

      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSrc.start();

      this.ctx = ctx;
      this.master = master;
      this.engineOsc = engineOsc;
      this.engineSub = engineSub;
      this.engineFilter = engineFilter;
      this.engineGain = engineGain;
      this.windGain = windGain;
      this.windFilter = windFilter;
      this.ready = true;
    } catch {
      this.ready = false;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.05);
    }
  }

  updateContinuous(state, activePlay) {
    if (!this.ready || !this.ctx) return;
    const t = this.ctx.currentTime;
    if (!activePlay || state.ended || state.paused) {
      this.engineGain.gain.setTargetAtTime(0.0, t, 0.14);
      this.windGain.gain.setTargetAtTime(0.0, t, 0.14);
      return;
    }
    const baseHz = 48 + state.throttle * 66 + (state.boosting ? 24 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseHz, t, 0.08);
    this.engineSub.frequency.setTargetAtTime(baseHz * 0.5, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(160 + state.throttle * 280, t, 0.1);
    this.engineGain.gain.setTargetAtTime(0.08 + state.throttle * 0.08, t, 0.1);

    const speedRatio = Math.min(1.4, state.speed / 70);
    this.windFilter.frequency.setTargetAtTime(320 + speedRatio * 980, t, 0.09);
    this.windGain.gain.setTargetAtTime(0.03 + speedRatio * 0.11, t, 0.1);

    if ((state.stallWarning || state.lowAltWarning) && t - this.lastWarnTime > 0.65) {
      this.lastWarnTime = t;
      this.playTone(state.lowAltWarning ? 820 : 540, 0.11, 'square', 0.08);
    }
  }

  playTone(freq, dur, type = 'sine', gainVal = 0.18, slideTo = null) {
    if (!this.ready || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playRing(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const root = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    this.playTone(root, 0.24, 'triangle', 0.22);
    setTimeout(() => this.playTone(root * 1.25, 0.30, 'sine', 0.18), 55);
    setTimeout(() => this.playTone(root * 1.5, 0.38, 'sine', 0.16), 110);
  }

  playDrop() {
    this.playTone(680, 0.32, 'sine', 0.14, 240);
  }

  playDropHit() {
    this.playTone(587.33, 0.18, 'triangle', 0.22);
    setTimeout(() => this.playTone(880, 0.36, 'sine', 0.20), 70);
  }

  playRefuel() {
    this.playTone(440, 0.14, 'sine', 0.12, 660);
  }

  playSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => setTimeout(() => this.playTone(n, 0.45, 'triangle', 0.20), idx * 90));
  }

  playDamage() {
    this.playTone(170, 0.25, 'sawtooth', 0.24, 65);
  }

  playSpark() {
    this.playTone(460, 0.14, 'sawtooth', 0.20, 120);
    setTimeout(() => this.playTone(980, 0.09, 'square', 0.12, 320), 35);
  }

  playSplash() {
    if (!this.ready || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.42);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(920, t);
    f.frequency.exponentialRampToValueAtTime(280, t + 0.40);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  playArchFanfare() {
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((n, idx) => setTimeout(() => this.playTone(n, 0.34, 'triangle', 0.22), idx * 70));
  }

  playClick() {
    this.playTone(720, 0.06, 'sine', 0.12);
  }
}
