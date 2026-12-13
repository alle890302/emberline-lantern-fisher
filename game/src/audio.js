// Tiny WebAudio blips, synthesised in code — no audio assets, no network.
// The context is created lazily on the first user gesture, as browsers require.

let context = null;

function ensureContext() {
  if (context) return context;
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    context = null;
  }
  return context;
}

/** One enveloped oscillator note. */
function note(freqFrom, freqTo, seconds, type, gainPeak, delay = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

/** A short filtered noise burst, for splashes and the line snap. */
function noiseBurst(seconds, filterFreq, gainPeak) {
  const ctx = ensureContext();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = gainPeak;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

const SOUNDS = {
  cast: () => note(900, 320, 0.28, 'sine', 0.05),
  plip: () => { note(620, 210, 0.16, 'sine', 0.09); noiseBurst(0.12, 1400, 0.05); },
  bite: () => { note(1180, 1180, 0.09, 'square', 0.045); note(1180, 1180, 0.09, 'square', 0.045, 0.13); },
  reel: () => note(1900, 1500, 0.03, 'square', 0.016),
  snap: () => { noiseBurst(0.2, 2600, 0.12); note(1400, 180, 0.25, 'sawtooth', 0.05); },
  catch: () => {
    note(659, 659, 0.14, 'triangle', 0.09);
    note(880, 880, 0.14, 'triangle', 0.09, 0.11);
    note(1318, 1318, 0.3, 'triangle', 0.1, 0.22);
    noiseBurst(0.25, 900, 0.06);
  },
  coin: () => { note(1568, 1568, 0.08, 'square', 0.04); note(2093, 2093, 0.18, 'square', 0.04, 0.07); },
};

/** Play a named sound; silently does nothing before the first gesture. */
export function playSound(name) {
  if (!context) return; // only unlockAudio (a real gesture) creates the context
  if (context.state === 'suspended') context.resume();
  const sound = SOUNDS[name];
  if (sound) sound();
}

/** Called from pointer/key handlers so the first cast already has sound. */
export function unlockAudio() {
  ensureContext();
  if (context && context.state === 'suspended') context.resume();
}
