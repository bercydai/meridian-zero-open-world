// Offline procedural Web Audio soundscape: biome wind drone, Sail-Rover hum, glider rush, footsteps & chimes.
export function createAudioEngine() {
  let ctx = null, muted = false, engO = null, engG = null, windF = null, windG = null, stepT = 0;
  function ensure() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engO = ctx.createOscillator(); engO.type = 'sawtooth'; engO.frequency.value = 62;
      const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 180;
      engG = ctx.createGain(); engG.gain.value = 1e-4;
      engO.connect(ef); ef.connect(engG); engG.connect(ctx.destination); engO.start();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      const ns = ctx.createBufferSource(); ns.buffer = buf; ns.loop = true;
      windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 420; windF.Q.value = 1.4;
      windG = ctx.createGain(); windG.gain.value = 0.018;
      ns.connect(windF); windF.connect(windG); windG.connect(ctx.destination); ns.start();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(f, dur, type = 'sine', vol = 0.09, endF = null) {
    const c = ensure(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (endF) o.frequency.exponentialRampToValueAtTime(endF, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const chord = (fs, dur = 0.65, vol = 0.075) => fs.forEach((f, i) => setTimeout(() => tone(f, dur, 'triangle', vol), i * 65));
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; if (engG) engG.gain.value = 1e-4; if (windG) windG.gain.value = muted ? 1e-4 : 0.018; return muted; },
    playJump: () => tone(190, 0.16, 'triangle', 0.07, 320),
    playPing: () => tone(620, 0.2, 'sine', 0.06, 880),
    playShard: () => chord([587.3, 880, 1174.6], 0.35, 0.065),
    playModeSwitch: (on) => tone(on ? 240 : 420, 0.22, 'sawtooth', 0.06, on ? 480 : 180),
    playOverdrive: () => chord([330, 493.9, 659.3, 987.8], 0.55, 0.07),
    playCalibration: () => chord([293.7, 440, 587.3, 740, 880], 0.9, 0.08),
    playVictory: () => chord([261.6, 329.6, 392, 523.3, 659.3, 784], 1.4, 0.085),
    update(st, dt) {
      if (muted || !ctx) return;
      const t = ctx.currentTime;
      if (windF) windF.frequency.setTargetAtTime(st.mode === 'glider' ? 920 : st.thermal.zone === 'sun' ? 320 : st.thermal.zone === 'night' ? 760 : 510, t, 0.2);
      if (windG) windG.gain.setTargetAtTime(st.mode === 'glider' ? 0.045 : 0.018, t, 0.2);
      if (st.mode === 'rover') {
        const s = Math.abs(st.rover.speed);
        engO.frequency.setTargetAtTime(64 + s * 2.2 + (st.rover.boosting ? 42 : 0), t, 0.08);
        engG.gain.setTargetAtTime(0.028 + Math.min(0.055, s * 0.0012), t, 0.08);
      } else {
        engG.gain.setTargetAtTime(1e-4, t, 0.12);
        if (st.mode === 'foot' && st.player.grounded && st.player.speed > 4 && (stepT -= dt) <= 0) {
          tone(st.thermal.zone === 'night' ? 180 : 125, 0.06, 'sine', 0.03, 70);
          stepT = st.player.speed > 18 ? 0.28 : 0.39;
        }
      }
    },
  };
}
