// Offline procedural Web Audio soundscape: biome wind, Sail-Rover hum, glider rush, footsteps & chimes.
export function createAudioEngine() {
  let ctx = null, mut = false, eO = null, eG = null, wF = null, wG = null, sT = 0;
  function ens() {
    if (mut) return null;
    if (!ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      eO = ctx.createOscillator(); eO.type = 'sawtooth'; eO.frequency.value = 62;
      const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 180;
      eG = ctx.createGain(); eG.gain.value = 1e-4; eO.connect(ef); ef.connect(eG); eG.connect(ctx.destination); eO.start();
      const bf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), ch = bf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      const ns = ctx.createBufferSource(); ns.buffer = bf; ns.loop = true;
      wF = ctx.createBiquadFilter(); wF.type = 'bandpass'; wF.frequency.value = 420; wF.Q.value = 1.4;
      wG = ctx.createGain(); wG.gain.value = 0.018; ns.connect(wF); wF.connect(wG); wG.connect(ctx.destination); ns.start();
    }
    if (ctx?.state === 'suspended') ctx.resume().catch(() => {}); return ctx;
  }
  function tn(f, d, tp = 'sine', v = 0.09, ef = null) {
    const c = ens(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = tp; o.frequency.setValueAtTime(f, t);
    if (ef) o.frequency.exponentialRampToValueAtTime(ef, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(1e-4, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
  }
  const ch = (fs, d = 0.65, v = 0.075) => fs.forEach((f, i) => setTimeout(() => tn(f, d, 'triangle', v), i * 65));
  return {
    unlock: ens, toggleMute() { mut = !mut; if (eG) eG.gain.value = 1e-4; if (wG) wG.gain.value = mut ? 1e-4 : 0.018; return mut; },
    playJump: () => tn(190, 0.16, 'triangle', 0.07, 320), playPing: () => tn(620, 0.2, 'sine', 0.06, 880),
    playShard: () => ch([587.3, 880, 1174.6], 0.35, 0.065), playModeSwitch: (on) => tn(on ? 240 : 420, 0.22, 'sawtooth', 0.06, on ? 480 : 180),
    playOverdrive: () => ch([330, 493.9, 659.3, 987.8], 0.55, 0.07), playCalibration: () => ch([293.7, 440, 587.3, 740, 880], 0.9, 0.08), playVictory: () => ch([261.6, 329.6, 392, 523.3, 659.3, 784], 1.4, 0.085),
    update(st, dt) {
      if (mut || !ctx) return; const t = ctx.currentTime;
      wF?.frequency.setTargetAtTime(st.mode === 'glider' ? 920 : st.thermal.zone === 'sun' ? 320 : st.thermal.zone === 'night' ? 760 : 510, t, 0.2);
      wG?.gain.setTargetAtTime(st.mode === 'glider' ? 0.045 : 0.018, t, 0.2);
      if (st.mode === 'rover') { const s = Math.abs(st.rover.speed); eO.frequency.setTargetAtTime(64 + s * 2.2 + (st.rover.boosting ? 42 : 0), t, 0.08); eG.gain.setTargetAtTime(0.028 + Math.min(0.055, s * 0.0012), t, 0.08); }
      else { eG.gain.setTargetAtTime(1e-4, t, 0.12); if (st.mode === 'foot' && st.player.grounded && st.player.speed > 4 && (sT -= dt) <= 0) { tn(st.thermal.zone === 'night' ? 180 : 125, 0.06, 'sine', 0.03, 70); sT = st.player.speed > 18 ? 0.28 : 0.39; } }
    },
  };
}
