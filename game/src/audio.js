// Synthesised rink sound: stone rumble, granite clack, brush swish,
// and a small chime when an end is scored. No audio files, no network.
let ctx = null;
let muted = false;
let rumble = null;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function toggleMute() { muted = !muted; if (muted) stopRumble(); return muted; }
export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function startRumble() {
  if (!ensureAudio() || muted || rumble) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(2); src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 240;
  const gain = ctx.createGain(); gain.gain.value = 0.0;
  gain.gain.linearRampToValueAtTime(0.10, ctx.currentTime + 0.25);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
  rumble = { src, gain };
}
export function stopRumble() {
  if (!rumble || !ctx) return;
  const { src, gain } = rumble; rumble = null;
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
  setTimeout(() => { try { src.stop(); } catch {} }, 400);
}

export function clack(power) {
  if (!ensureAudio() || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(); osc.type = 'triangle';
  osc.frequency.setValueAtTime(1150 + Math.min(700, power * 2), t);
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.09);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.min(0.30, 0.05 + power / 900), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.16);
}

export function swish() {
  if (!ensureAudio() || muted) return;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(0.18);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 2600; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.05, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export function chime(good) {
  if (!ensureAudio() || muted) return;
  const notes = good ? [523, 659, 784] : [392, 330, 262];
  notes.forEach((f, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = f;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.5);
  });
}
