// Synthesised sound only — no audio files. Everything is a short WebAudio
// oscillator/noise burst, created on the first user gesture so the browser
// allows it. A soft two-note pad hums underneath play; M toggles mute.
export function createAudio() {
  let ctx = null;
  let master = null;
  let pad = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    shoot() { tone(920, 0.09, 'square', 0.10, 320); },
    enemyPop() { tone(300, 0.14, 'triangle', 0.16, 70); noise(0.08, 0.10, 900); },
    hurt() { tone(160, 0.3, 'sawtooth', 0.20, 55); noise(0.18, 0.14, 500); },
    pearl() { tone(1180, 0.12, 'sine', 0.14); setTimeout(() => tone(1760, 0.18, 'sine', 0.12), 70); },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 90));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sawtooth', 0.12), i * 170));
    },
    startPad() {
      if (!ensure() || pad) return;
      pad = [];
      [110, 164.8, 220].forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        gain.gain.value = 0.025;
        osc.connect(gain);
        gain.connect(master);
        osc.start();
        pad.push({ osc, gain });
      });
    },
    stopPad() {
      if (!pad) return;
      for (const { osc, gain } of pad) {
        try { gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4); osc.stop(ctx.currentTime + 0.5); } catch { /* already stopped */ }
      }
      pad = null;
    },
  };
}
