// Sound that quiets with the night: a soft pad that never stops, a gentle
// chime each time a star falls asleep, and a low swell that breathes with the
// closing cue. Everything is synthesized with the Web Audio API — no files,
// no network. The context only starts after the player's first gesture.

export function createAudio() {
  return {
    ctx: null,
    master: null,
    padGain: null,
    breathGain: null,
    muted: false,
    dim: 0,
    padStarted: false,
  };
}

// Call from a user gesture (pointer or key). Safe to call more than once.
export function audioUnlock(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  let Ctx = null;
  if (typeof window !== 'undefined') {
    Ctx = window.AudioContext || window.webkitAudioContext;
  }
  if (!Ctx) return;
  try {
    audio.ctx = new Ctx();
  } catch {
    return;
  }
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = audio.muted ? 0 : 0.5;
  audio.master.connect(audio.ctx.destination);
  startPad(audio);
}

function startPad(audio) {
  if (audio.padStarted) return;
  audio.padStarted = true;
  const ctx = audio.ctx;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 700;
  audio.padGain = ctx.createGain();
  audio.padGain.gain.value = 0.05;
  filter.connect(audio.padGain);
  audio.padGain.connect(audio.master);
  // A quiet A-major wash: A2, E3, A3, each a soft sine.
  for (const freq of [110.0, 164.81, 220.0]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(filter);
    osc.start();
  }
  // The filter breathes slowly on its own, so the pad never sits still.
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 220;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();
  // A gain that follows the breathing cue, silent until the cue begins.
  audio.breathGain = ctx.createGain();
  audio.breathGain.gain.value = 0;
  audio.breathGain.connect(audio.master);
  const breathOsc = ctx.createOscillator();
  breathOsc.type = 'sine';
  breathOsc.frequency.value = 98.0;
  breathOsc.connect(audio.breathGain);
  breathOsc.start();
}

// A star's chime: one soft note, lower and quieter the deeper the night.
export function audioChime(audio, freq, dim) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  const t = ctx.currentTime;
  const vol = 0.22 * (1 - 0.55 * dim);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(t);
  osc.stop(t + 2.8);
  // A fifth above, barely there, so the note feels round.
  const fifth = ctx.createOscillator();
  fifth.type = 'sine';
  fifth.frequency.value = freq * 1.5;
  const fifthGain = ctx.createGain();
  fifthGain.gain.setValueAtTime(0, t);
  fifthGain.gain.linearRampToValueAtTime(vol * 0.3, t + 0.03);
  fifthGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  fifth.connect(fifthGain);
  fifthGain.connect(audio.master);
  fifth.start(t);
  fifth.stop(t + 2.0);
}

// The whole room quiets as the night deepens: the master gain falls with dim.
export function audioSetDim(audio, dim) {
  audio.dim = dim;
  if (!audio.ctx || !audio.master) return;
  const target = audio.muted ? 0 : 0.5 * (1 - 0.6 * dim);
  audio.master.gain.linearRampToValueAtTime(target, audio.ctx.currentTime + 1.5);
}

// The breathing swell follows the circle: 0 at the edge of a breath, up to a
// whisper at the middle of the inhale.
export function audioSetBreath(audio, amount) {
  if (!audio.ctx || !audio.breathGain) return;
  audio.breathGain.gain.linearRampToValueAtTime(
    audio.muted ? 0 : 0.06 * amount,
    audio.ctx.currentTime + 0.4,
  );
}

export function audioToggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.ctx && audio.master) {
    audio.master.gain.linearRampToValueAtTime(
      audio.muted ? 0 : 0.5 * (1 - 0.6 * audio.dim),
      audio.ctx.currentTime + 0.3,
    );
  }
  return audio.muted;
}
