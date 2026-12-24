// Procedural offline Web Audio soundscape: biome wind drone, hover-rover engine hum, footsteps, and harmonic chimes.

export function createAudioEngine() {
  let ctx = null;
  let muted = false;
  let engineOsc = null;
  let engineGain = null;
  let windFilter = null;
  let windGain = null;
  let footstepTimer = 0;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      ctx = new Ctor();

      // Continuous hover-rover magnetic hum.
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;
      const engFilter = ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 180;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0001;
      engineOsc.connect(engFilter);
      engFilter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();

      // Subtle filtered wind noise shifting timbre between Sunward desert and Nightward glacier.
      const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 420;
      windFilter.Q.value = 1.4;
      windGain = ctx.createGain();
      windGain.gain.value = 0.018;
      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      noise.start();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function playTone(freq, dur, type = 'sine', gainVal = 0.1, endFreq = null) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playChord(freqs, dur = 0.65, gainVal = 0.08) {
    freqs.forEach((f, idx) => {
      setTimeout(() => playTone(f, dur, 'triangle', gainVal), idx * 65);
    });
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0.0001;
      if (windGain) windGain.gain.value = muted ? 0.0001 : 0.018;
      return muted;
    },
    isMuted() {
      return muted;
    },
    playJump() {
      playTone(190, 0.16, 'triangle', 0.07, 320);
    },
    playPing() {
      playTone(620, 0.22, 'sine', 0.06, 880);
    },
    playShard() {
      playChord([587.3, 880, 1174.6], 0.35, 0.065);
    },
    playModeSwitch(enteringRover) {
      playTone(enteringRover ? 240 : 420, 0.24, 'sawtooth', 0.06, enteringRover ? 480 : 180);
    },
    playOverdrive() {
      playChord([330, 493.9, 659.3, 987.8], 0.55, 0.075);
    },
    playCalibration() {
      playChord([293.7, 440, 587.3, 740, 880], 0.9, 0.085);
    },
    playVictory() {
      playChord([261.6, 329.6, 392.0, 523.3, 659.3, 784.0], 1.4, 0.09);
    },
    update(state, dt) {
      if (muted || !ctx) return;
      const now = ctx.currentTime;
      const zoneFreq = state.thermal.zone === 'sun' ? 320 : state.thermal.zone === 'night' ? 760 : 510;
      if (windFilter) windFilter.frequency.setTargetAtTime(zoneFreq, now, 0.2);

      if (state.mode === 'rover') {
        const spd = Math.abs(state.rover.speed);
        const targetFreq = 64 + spd * 2.2 + (state.rover.boosting ? 42 : 0);
        const targetGain = 0.028 + Math.min(0.055, spd * 0.0012);
        engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
        engineGain.gain.setTargetAtTime(targetGain, now, 0.08);
      } else {
        engineGain.gain.setTargetAtTime(0.0001, now, 0.12);
        if (state.player.grounded && state.player.speed > 4) {
          footstepTimer -= dt;
          if (footstepTimer <= 0) {
            playTone(state.thermal.zone === 'night' ? 180 : 125, 0.06, 'sine', 0.032, 70);
            footstepTimer = state.player.speed > 18 ? 0.28 : 0.39;
          }
        }
      }
    },
  };
}
