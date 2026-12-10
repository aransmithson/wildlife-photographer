// Procedural Web Audio API Woodland Soundscape + Authentic DSLR Camera SFX
export class ForestAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.lowWindFilter = null;
    this.lowWindGain = null;
    this.leafFilter = null;
    this.leafGain = null;
    this.rainCanopyFilter = null;
    this.rainCanopyGain = null;
    this.rainDropFilter = null;
    this.rainDropGain = null;
    this.streamLowFilter = null;
    this.streamLowGain = null;
    this.streamBabbleFilter = null;
    this.streamBabbleGain = null;
    this.birdBus = null;
    this.reverbSend = null;

    this.enabled = false;
    this.muted = false;
    this.suspendedByLifecycle = false;
    this.volume = 0.72;
    this.windStrength = 1.0;
    this.sunElevation = 36;
    this.isNight = false;
    this.rainIntensity = 0;
    this.streamProximity = 0;

    this.birdTimer = null;
    this.gustPhase = Math.random() * 100;
    this.windUpdateAccum = 0;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(ctx.destination);

    const convolver = ctx.createConvolver();
    convolver.buffer = this._createWoodlandImpulse(ctx, 1.4, 2.8);
    const reverbWet = ctx.createGain();
    reverbWet.gain.value = 0.32;
    convolver.connect(reverbWet);
    reverbWet.connect(this.masterGain);
    this.reverbSend = convolver;

    this.birdBus = ctx.createGain();
    this.birdBus.gain.value = 0.85;
    this.birdBus.connect(this.masterGain);
    this.birdBus.connect(this.reverbSend);

    this._setupWind(ctx);
    this._setupRain(ctx);
    this._setupStream(ctx);

    this.enabled = true;
    this._applyMasterGain(0.9);
    this._scheduleNextBird(700);
  }

  async ensureRunning() {
    this.suspendedByLifecycle = false;
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore browser autoplay block until gesture
      }
    }
    if (this.ctx && this.ctx.state === 'running' && !this.muted) {
      this._applyMasterGain(0.6);
      if (!this.birdTimer) this._scheduleNextBird(900);
    }
  }

  toggleMute() {
    if (!this.ctx) {
      this.init();
      this.muted = false;
      this.ensureRunning();
      return true;
    }
    this.muted = !this.muted;
    if (!this.muted) {
      this.ensureRunning();
    } else {
      this._applyMasterGain(0.2);
      if (this.birdTimer) {
        clearTimeout(this.birdTimer);
        this.birdTimer = null;
      }
    }
    return !this.muted;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && !this.muted) this._applyMasterGain(0.15);
  }

  // Authentic two-stage DSLR Mechanical Shutter Clack OR Whisper-Quiet Electronic Shutter
  playShutterClick(silent = false) {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (silent) {
      // Soft electronic mirrorless micro-beep
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1750, now);
      osc.frequency.exponentialRampToValueAtTime(1250, now + 0.045);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.045, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.06);
      return;
    }

    // Stage 1: Mirror flip + first curtain snap
    const makeSnap = (offset, freq, gainPeak, dur) => {
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.value = gainPeak;
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now + offset);
    };

    makeSnap(0.0, 2200, 0.34, 0.045);
    makeSnap(0.055, 1650, 0.24, 0.055);

    // Subtle metallic body thump
    const thump = ctx.createOscillator();
    const thumpEnv = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(210, now);
    thump.frequency.exponentialRampToValueAtTime(78, now + 0.05);
    thumpEnv.gain.setValueAtTime(0.0001, now);
    thumpEnv.gain.exponentialRampToValueAtTime(0.18, now + 0.005);
    thumpEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    thump.connect(thumpEnv);
    thumpEnv.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.06);
  }

  // Crisp camera autofocus lock confirmation ("beep-beep!")
  playAutofocusLock(foundAnimal = false) {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const freqs = foundAnimal ? [2200, 2640] : [1850];
    freqs.forEach((f, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.05, start + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.048);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.055);
    });
  }

  // Subtle knurled brass camera dial tick
  playDialTick() {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.018);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.048, now + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  // Warm paper flip when opening Scrapbook
  playScrapbookFlip() {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 0.14;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI) * 0.38;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1200, now);
    bp.frequency.exponentialRampToValueAtTime(2100, now + dur);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.value = 0.14;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  // Acoustic photo rating chime (richer chord for 4-5 star prints!)
  playRatingChime(stars = 3, isNewSpecies = false) {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.06;
    const notes =
      stars >= 5 || isNewSpecies
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : stars >= 4
          ? [523.25, 659.25, 783.99, 1046.5]
          : stars >= 3
            ? [440, 554.37, 659.25]
            : [392, 440];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.068, start + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);
      osc.connect(env);
      env.connect(this.masterGain);
      if (this.reverbSend) env.connect(this.reverbSend);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }

  playWildlifeStartle(kind, distance = 10) {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const atten = Math.max(0.18, Math.min(1, 1 - distance / 24));

    if (kind === 'robin' || kind === 'kingfisher' || kind === 'heron' || kind === 'owl') {
      for (let i = 0; i < 4; i++) {
        const start = now + i * 0.08;
        const dur = 0.07;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.sin((j / d.length) * Math.PI) * 0.5;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = kind === 'heron' || kind === 'owl' ? 520 + i * 60 : 880 + i * 95;
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.value = 0.16 * atten;
        src.connect(bp);
        bp.connect(g);
        g.connect(this.masterGain);
        src.start(start);
      }
    } else if (kind === 'squirrel') {
      for (let i = 0; i < 4; i++) {
        const start = now + i * 0.072;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1520 + (i % 2) * 260, start);
        osc.frequency.exponentialRampToValueAtTime(920, start + 0.05);
        env.gain.setValueAtTime(0.0001, start);
        env.gain.exponentialRampToValueAtTime(0.06 * atten, start + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, start + 0.052);
        osc.connect(env);
        env.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.06);
      }
    } else {
      const dur = kind === 'stag' || kind === 'doe' ? 0.34 : 0.24;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        d[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * 0.45;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = kind === 'otter' ? 720 : 1150;
      bp.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.value = 0.16 * atten;
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    }
  }

  setEnvironment({ windStrength, sunElevation, isNight, rainIntensity, streamProximity }) {
    if (windStrength !== undefined) this.windStrength = windStrength;
    if (sunElevation !== undefined) this.sunElevation = sunElevation;
    if (isNight !== undefined) this.isNight = isNight;
    if (rainIntensity !== undefined) this.rainIntensity = rainIntensity;
    if (streamProximity !== undefined) this.streamProximity = streamProximity;
  }

  update(dt) {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.suspendedByLifecycle) return;
    this.gustPhase += dt;
    this.windUpdateAccum += dt;
    if (this.windUpdateAccum < 0.1) return;
    this.windUpdateAccum = 0;

    const w = this.windStrength;
    const slowSwell = 0.5 + 0.5 * Math.sin(this.gustPhase * 0.27) * Math.cos(this.gustPhase * 0.13 + 1.1);
    const leafRipple = 0.5 + 0.5 * Math.sin(this.gustPhase * 0.63 + 2.4) * Math.sin(this.gustPhase * 0.31);
    const now = this.ctx.currentTime;
    const windFactor = Math.min(1.8, Math.pow(w, 0.85));

    this.lowWindFilter.frequency.setTargetAtTime(155 + slowSwell * 165 * Math.max(0.35, windFactor), now, 0.25);
    this.lowWindGain.gain.setTargetAtTime((0.045 + slowSwell * 0.085) * windFactor, now, 0.25);
    this.leafFilter.frequency.setTargetAtTime(1050 + leafRipple * 1450 * Math.max(0.3, windFactor), now, 0.22);
    this.leafGain.gain.setTargetAtTime((0.018 + leafRipple * 0.055 * (0.4 + 0.6 * slowSwell)) * windFactor, now, 0.22);

    if (this.rainCanopyGain && this.rainDropGain) {
      const r = Math.max(0, Math.min(1, this.rainIntensity));
      this.rainCanopyFilter.frequency.setTargetAtTime(920 + r * 520, now, 0.25);
      this.rainCanopyGain.gain.setTargetAtTime(r * 0.22, now, 0.25);
      this.rainDropFilter.frequency.setTargetAtTime(3400 + r * 1400, now, 0.25);
      this.rainDropGain.gain.setTargetAtTime(r * r * 0.11, now, 0.25);
    }

    if (this.streamLowGain && this.streamBabbleGain) {
      const sp = Math.max(0, Math.min(1, this.streamProximity));
      const babble = 0.5 + 0.5 * Math.sin(this.gustPhase * 2.9 + Math.sin(this.gustPhase * 1.1) * 1.4);
      this.streamLowFilter.frequency.setTargetAtTime(420 + babble * 190, now, 0.18);
      this.streamLowGain.gain.setTargetAtTime(sp * sp * 0.19, now, 0.22);
      this.streamBabbleFilter.frequency.setTargetAtTime(1650 + babble * 980, now, 0.14);
      this.streamBabbleGain.gain.setTargetAtTime(sp * sp * (0.065 + babble * 0.06), now, 0.16);
    }
  }

  _applyMasterGain(fadeSec = 0.3) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.muted ? 0.0001 : Math.max(0.0001, this.volume * 0.9);
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, fadeSec * 0.35);
  }

  _createPinkNoiseBuffer(ctx, durationSec) {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  _createWoodlandImpulse(ctx, durationSec, decay) {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const white = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
        lp = lp * 0.68 + white * 0.32;
        data[i] = lp;
      }
    }
    return buffer;
  }

  _setupWind(ctx) {
    const noiseBuffer = this._createPinkNoiseBuffer(ctx, 6.0);
    const lowSrc = ctx.createBufferSource();
    lowSrc.buffer = noiseBuffer;
    lowSrc.loop = true;
    this.lowWindFilter = ctx.createBiquadFilter();
    this.lowWindFilter.type = 'bandpass';
    this.lowWindFilter.frequency.value = 220;
    this.lowWindGain = ctx.createGain();
    this.lowWindGain.gain.value = 0.08;
    lowSrc.connect(this.lowWindFilter).connect(this.lowWindGain).connect(this.masterGain);
    lowSrc.start();

    const leafSrc = ctx.createBufferSource();
    leafSrc.buffer = noiseBuffer;
    leafSrc.loop = true;
    this.leafFilter = ctx.createBiquadFilter();
    this.leafFilter.type = 'bandpass';
    this.leafFilter.frequency.value = 1650;
    this.leafGain = ctx.createGain();
    this.leafGain.gain.value = 0.04;
    leafSrc.connect(this.leafFilter).connect(this.leafGain).connect(this.masterGain);
    leafSrc.start(0, 1.5);
  }

  _setupRain(ctx) {
    const rainNoise = this._createPinkNoiseBuffer(ctx, 5.0);
    const canopySrc = ctx.createBufferSource();
    canopySrc.buffer = rainNoise;
    canopySrc.loop = true;
    this.rainCanopyFilter = ctx.createBiquadFilter();
    this.rainCanopyFilter.type = 'bandpass';
    this.rainCanopyFilter.frequency.value = 1150;
    this.rainCanopyGain = ctx.createGain();
    this.rainCanopyGain.gain.value = 0.0001;
    canopySrc.connect(this.rainCanopyFilter).connect(this.rainCanopyGain).connect(this.masterGain);
    canopySrc.start();

    const dropSrc = ctx.createBufferSource();
    dropSrc.buffer = rainNoise;
    dropSrc.loop = true;
    this.rainDropFilter = ctx.createBiquadFilter();
    this.rainDropFilter.type = 'highpass';
    this.rainDropFilter.frequency.value = 3800;
    this.rainDropGain = ctx.createGain();
    this.rainDropGain.gain.value = 0.0001;
    dropSrc.connect(this.rainDropFilter).connect(this.rainDropGain).connect(this.masterGain);
    dropSrc.start(0, 2.2);
  }

  _setupStream(ctx) {
    const brookNoise = this._createPinkNoiseBuffer(ctx, 5.0);
    const lowSrc = ctx.createBufferSource();
    lowSrc.buffer = brookNoise;
    lowSrc.loop = true;
    this.streamLowFilter = ctx.createBiquadFilter();
    this.streamLowFilter.type = 'bandpass';
    this.streamLowFilter.frequency.value = 480;
    this.streamLowGain = ctx.createGain();
    this.streamLowGain.gain.value = 0.0001;
    lowSrc.connect(this.streamLowFilter).connect(this.streamLowGain).connect(this.masterGain);
    lowSrc.start();

    const babbleSrc = ctx.createBufferSource();
    babbleSrc.buffer = brookNoise;
    babbleSrc.loop = true;
    this.streamBabbleFilter = ctx.createBiquadFilter();
    this.streamBabbleFilter.type = 'bandpass';
    this.streamBabbleFilter.frequency.value = 2100;
    this.streamBabbleGain = ctx.createGain();
    this.streamBabbleGain.gain.value = 0.0001;
    babbleSrc.connect(this.streamBabbleFilter).connect(this.streamBabbleGain).connect(this.masterGain);
    babbleSrc.start(0, 2.5);
  }

  _scheduleNextBird(delayMs) {
    if (this.birdTimer) clearTimeout(this.birdTimer);
    this.birdTimer = setTimeout(() => {
      this.birdTimer = null;
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      if (this.isNight) this._playOwlHoot();
      else this._playBirdPhrase();
      const nextMs = this.isNight ? 3200 + Math.random() * 4800 : 1800 + Math.random() * 3800;
      this._scheduleNextBird(nextMs);
    }, delayMs);
  }

  _playOwlHoot() {
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.02;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() - 0.5) * 1.4;
    pan.connect(this.birdBus);
    [
      [0, 0.34, 415, 365],
      [0.52, 0.14, 380, 395],
      [0.76, 0.44, 405, 330],
    ].forEach(([off, dur, f0, f1]) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, now + off);
      osc.frequency.exponentialRampToValueAtTime(f1, now + off + dur);
      env.gain.setValueAtTime(0.0001, now + off);
      env.gain.exponentialRampToValueAtTime(0.042, now + off + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, now + off + dur);
      osc.connect(env).connect(pan);
      osc.start(now + off);
      osc.stop(now + off + dur + 0.04);
    });
  }

  _playBirdPhrase() {
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.02;
    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() - 0.5) * 1.5;
    pan.connect(this.birdBus);
    const base = 2400 + Math.random() * 1400;
    const notes = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < notes; i++) {
      const start = now + i * 0.11;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      const f = base + (Math.random() - 0.4) * 650;
      osc.frequency.setValueAtTime(f, start);
      osc.frequency.exponentialRampToValueAtTime(f * (0.85 + Math.random() * 0.35), start + 0.085);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.032, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
      osc.connect(env).connect(pan);
      osc.start(start);
      osc.stop(start + 0.1);
    }
  }
}
