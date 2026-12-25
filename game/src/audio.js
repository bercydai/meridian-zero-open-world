// Offline procedural Web Audio soundscape: biome wind drone, Sail-Rover hum, glider rush, footsteps & chimes.
export function createAudioEngine() {
  let ctx = null, muted = false, engOsc = null, engGain = null, windFilter = null, windGain = null, stepT = 0;

  function ensure() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engOsc = ctx.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 62;
      const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 180;
      engGain = ctx.createGain(); engGain.gain.value = 0.0001;
      engOsc.connect(ef); ef.connect(engGain); engGain.connect(ctx.destination); engOsc.start();

      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      const ns = ctx.createBufferSource(); ns.buffer = buf; ns.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 420; windFilter.Q.value = 1.4;
      windGain = ctx.createGain(); windGain.gain.value = 0.018;
      ns.connect(windFilter); windFilter.connect(windGain); windGain.connect(ctx.destination); ns.start();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(f, dur, type = 'sine', vol = 0.09, endF = null) {
    const c = ensure(); if (!c) return;
    const now = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, now);
    if (endF) o.frequency.exponentialRampToValueAtTime(endF, now + dur);
    g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(c.destination); o.start(now); o.stop(now + dur + 0.02);
  }
  const chord = (fs, dur = 0.65, vol = 0.075) => fs.forEach((f, i) => setTimeout(() => tone(f, dur, 'triangle', vol), i * 65));

  return {
    unlock: () => ensure(),
    toggleMute() { muted = !muted; if (engGain) engGain.gain.value = 0.0001; if (windGain) windGain.gain.value = muted ? 0.0001 : 0.018; return muted; },
    playJump: () => tone(190, 0.16, 'triangle', 0.07, 320),
    playPing: () => tone(620, 0.2, 'sine', 0.06, 880),
    playShard: () => chord([587.3, 880, 1174.6], 0.35, 0.065),
    playModeSwitch: (on) => tone(on ? 240 : 420, 0.22, 'sawtooth', 0.06, on ? 480 : 180),
    playOverdrive: () => chord([330, 493.9, 659.3, 987.8], 0.55, 0.07),
    playCalibration: () => chord([293.7, 440, 587.3, 740, 880], 0.9, 0.08),
    playVictory: () => chord([261.6, 329.6, 392, 523.3, 659.3, 784], 1.4, 0.085),
    update(state, dt) {
      if (muted || !ctx) return;
      const now = ctx.currentTime;
      if (windFilter) windFilter.frequency.setTargetAtTime(state.mode === 'glider' ? 920 : state.thermal.zone === 'sun' ? 320 : state.thermal.zone === 'night' ? 760 : 510, now, 0.2);
      if (windGain) windGain.gain.setTargetAtTime(state.mode === 'glider' ? 0.045 : 0.018, now, 0.2);
      if (state.mode === 'rover') {
        const s = Math.abs(state.rover.speed);
        engOsc.frequency.setTargetAtTime(64 + s * 2.2 + (state.rover.boosting ? 42 : 0), now, 0.08);
        engGain.gain.setTargetAtTime(0.028 + Math.min(0.055, s * 0.0012), now, 0.08);
      } else {
        engGain.gain.setTargetAtTime(0.0001, now, 0.12);
        if (state.mode === 'foot' && state.player.grounded && state.player.speed > 4) {
          stepT -= dt;
          if (stepT <= 0) { tone(state.thermal.zone === 'night' ? 180 : 125, 0.06, 'sine', 0.03, 70); stepT = state.player.speed > 18 ? 0.28 : 0.39; }
        }
      }
    },
  };
}
