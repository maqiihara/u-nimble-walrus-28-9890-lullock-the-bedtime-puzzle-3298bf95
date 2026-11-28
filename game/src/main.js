// Lullock: one slow night. The loop runs the ring, the stars, the dimming
// and the breathing cue; the phases are title -> play -> breathing -> done,
// and R (or a click, once done) begins a fresh night.

import { attachInput } from './input.js';
import { createRing, ringStep, ringNudge, ringDragStart, ringDragMove, ringDragEnd } from './ring.js';
import { createStars, starsStep } from './stars.js';
import { createNight, dimTarget, breathStep, TOTAL_STARS } from './night.js';
import { createAudio, audioUnlock, audioChime, audioSetDim, audioSetBreath, audioToggleMute } from './audio.js';
import { draw } from './render.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const state = {
  night: createNight(),
  ring: createRing(),
  stars: createStars(),
  audio: createAudio(),
  time: 0,
  lastStatus: '',
};

function resetNight() {
  state.night = createNight();
  state.night.phase = 'play';
  state.stars = createStars();
  state.ring.angle = 0;
  state.ring.velocity = 0;
  state.lastStatus = '';
  updateStatus();
}

function startNight() {
  if (state.night.phase === 'title') {
    state.night.phase = 'play';
    state.night.startedAt = state.time;
    updateStatus();
  } else if (state.night.phase === 'done') {
    resetNight();
  }
}

function updateStatus() {
  const { night } = state;
  let text = '';
  if (night.phase === 'title') {
    text = 'Lullock. A bedtime puzzle. Drag the ring, or press any key, to begin.';
  } else if (night.phase === 'play') {
    text = `Lullock. ${night.settled} of ${TOTAL_STARS} stars asleep. Turn the ring slowly.`;
  } else if (night.phase === 'breathing') {
    text = 'Lullock. All stars asleep. Breathe with the circle.';
  } else {
    text = 'Lullock. Sleep well. Press R to begin again.';
  }
  if (text !== state.lastStatus) {
    state.lastStatus = text;
    statusEl.textContent = text;
  }
}

attachInput(canvas, {
  onGesture() {
    audioUnlock(state.audio);
    startNight();
  },
  onDragStart(pointerAngle) {
    ringDragStart(state.ring, pointerAngle);
  },
  onDragMove(pointerAngle) {
    if (!state.ring.dragging) return;
    ringDragMove(state.ring, pointerAngle);
  },
  onDragEnd() {
    ringDragEnd(state.ring);
  },
  onNudge(direction) {
    startNight();
    ringNudge(state.ring, direction);
  },
  onStart() {
    startNight();
  },
  onRestart() {
    if (state.night.phase === 'done') resetNight();
  },
  onToggleMute() {
    const muted = audioToggleMute(state.audio);
    state.lastStatus = '';
    statusEl.textContent = muted ? 'Lullock. Sound off.' : 'Lullock. Sound on.';
    updateStatus();
  },
});

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// A review state from the page's own query string (?shot=start|play|dim|breath).
applyShotPreset(state, new URLSearchParams(window.location.search).get('shot'));
updateStatus();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  const { night, ring, stars, audio } = state;

  if (night.phase === 'title') {
    ringStep(ring, dt, true);
  } else {
    ringStep(ring, dt, false);
  }

  if (night.phase === 'play') {
    starsStep(stars, ring, dt, (star) => {
      night.settled += 1;
      audioChime(audio, star.note, night.dim);
      audioSetDim(audio, dimTarget(night));
      updateStatus();
      if (night.settled >= TOTAL_STARS) {
        night.phase = 'breathing';
        night.breathIndex = 0;
        night.breathT = 0;
        updateStatus();
      }
    });
    // The night eases toward the darkness its settled stars have earned.
    night.dim += (dimTarget(night) - night.dim) * Math.min(1, dt * 0.8);
  }

  if (night.phase === 'breathing') {
    const finished = breathStep(night, dt);
    // The swell follows the circle: fullest at the middle of the inhale.
    const t = night.breathT;
    const inPart = t < 4 ? t / 4 : 1 - (t - 4) / 6;
    audioSetBreath(audio, Math.max(0, Math.min(1, inPart)));
    if (finished) {
      audioSetBreath(audio, 0);
      updateStatus();
    }
  }

  const w = window.innerWidth;
  const h = window.innerHeight;
  draw(ctx, state, w, h, state.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
