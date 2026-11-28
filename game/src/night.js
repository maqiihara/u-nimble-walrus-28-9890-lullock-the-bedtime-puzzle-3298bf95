// The night itself: which phase the session is in, how many stars have fallen
// asleep, and how dark the room has grown. Nothing here is a score — the dim
// level is only the night deepening, and the narration says so in words.

export const TOTAL_STARS = 5;

// One slow breath: 4 seconds in, 6 seconds out. Three breaths close the night.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATHS_PER_NIGHT = 3;

export const NARRATION = [
  'Turn the ring, slowly. When the marker rests on a star, the star falls asleep.',
  'One star asleep. The room grows a little darker.',
  'Two stars asleep. The night deepens.',
  'Three stars asleep. Everything is quieter now.',
  'Four stars asleep. Almost there — one more star to settle.',
  'All five stars asleep. The room is dark now. Breathe with the circle.',
];

export function createNight() {
  return {
    phase: 'title', // 'title' | 'play' | 'breathing' | 'done'
    settled: 0,
    dim: 0, // 0 (bright opening) to 1 (dark end); eases toward settled / TOTAL_STARS
    breathIndex: 0,
    breathT: 0, // seconds into the current breath
    startedAt: 0,
  };
}

export function dimTarget(night) {
  return night.settled / TOTAL_STARS;
}

export function narration(night) {
  return NARRATION[Math.min(night.settled, NARRATION.length - 1)];
}

// Advance the breathing cue. Returns true when the last breath has finished.
export function breathStep(night, dt) {
  night.breathT += dt;
  const breathLength = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  if (night.breathT >= breathLength) {
    night.breathT -= breathLength;
    night.breathIndex += 1;
    if (night.breathIndex >= BREATHS_PER_NIGHT) {
      night.phase = 'done';
      return true;
    }
  }
  return false;
}

// 0..1 through the current breath, and whether it is the inhale or the exhale.
export function breathProgress(night) {
  if (night.breathT < BREATH_IN_SECONDS) {
    return { phase: 'in', t: night.breathT / BREATH_IN_SECONDS };
  }
  return { phase: 'out', t: (night.breathT - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS };
}
