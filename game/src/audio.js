// Procedural Web Audio arcade sound synthesizer (zero external audio files).

export function createAudio() {
  let ctx = null;
  let muted = false;
  let lastGrazeTime = 0;
  let lastShotTime = 0;

  function unlock() {
    if (muted) return;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function playTone({ type = 'triangle', freqStart = 440, freqEnd = 220, duration = 0.08, gain = 0.09, delay = 0 }) {
    if (muted || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function playNoise({ duration = 0.14, gain = 0.12, filterFreq = 900 }) {
    if (muted || !ctx || ctx.state !== 'running') return;
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 1.8);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start();
  }

  function playShot() {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastShotTime < 0.065) return;
    lastShotTime = now;
    playTone({ type: 'square', freqStart: 780, freqEnd: 290, duration: 0.055, gain: 0.035 });
  }

  function playGraze(multiplier) {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastGrazeTime < 0.045) return;
    lastGrazeTime = now;
    const base = 520 + Math.min(16, multiplier) * 48;
    playTone({ type: 'sine', freqStart: base, freqEnd: base * 1.35, duration: 0.06, gain: 0.05 });
  }

  function playLance() {
    playTone({ type: 'sawtooth', freqStart: 240, freqEnd: 980, duration: 0.16, gain: 0.09 });
    playTone({ type: 'triangle', freqStart: 880, freqEnd: 1320, duration: 0.14, gain: 0.07, delay: 0.04 });
    playNoise({ duration: 0.16, gain: 0.08, filterFreq: 1800 });
  }

  function playShatter(count) {
    const pitch = 660 + Math.min(12, count) * 55;
    playTone({ type: 'triangle', freqStart: pitch, freqEnd: pitch * 1.5, duration: 0.09, gain: 0.07 });
    playTone({ type: 'sine', freqStart: pitch * 1.25, freqEnd: pitch * 1.9, duration: 0.11, gain: 0.05, delay: 0.03 });
  }

  function playShard() {
    playTone({ type: 'sine', freqStart: 960, freqEnd: 1420, duration: 0.045, gain: 0.035 });
  }

  function playEnemyKill(isBoss = false) {
    if (isBoss) {
      playNoise({ duration: 0.45, gain: 0.18, filterFreq: 420 });
      playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 55, duration: 0.45, gain: 0.14 });
      playTone({ type: 'triangle', freqStart: 520, freqEnd: 1040, duration: 0.3, gain: 0.09, delay: 0.18 });
      return;
    }
    playNoise({ duration: 0.13, gain: 0.09, filterFreq: 720 });
    playTone({ type: 'square', freqStart: 320, freqEnd: 95, duration: 0.11, gain: 0.06 });
  }

  function playPlayerHit() {
    playNoise({ duration: 0.28, gain: 0.16, filterFreq: 350 });
    playTone({ type: 'sawtooth', freqStart: 190, freqEnd: 48, duration: 0.28, gain: 0.12 });
  }

  function playWaveClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone({ type: 'triangle', freqStart: freq, freqEnd: freq * 1.02, duration: 0.14, gain: 0.06, delay: idx * 0.06 });
    });
  }

  function playBossWarning() {
    for (let i = 0; i < 3; i++) {
      playTone({ type: 'sawtooth', freqStart: 280, freqEnd: 190, duration: 0.16, gain: 0.08, delay: i * 0.22 });
    }
  }

  return {
    unlock,
    toggleMute,
    isMuted,
    playShot,
    playGraze,
    playLance,
    playShatter,
    playShard,
    playEnemyKill,
    playPlayerHit,
    playWaveClear,
    playBossWarning,
  };
}
