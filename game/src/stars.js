// The five sleeping stars, fixed around the dial. A star falls asleep only
// when the ring's marker rests on it while the ring is nearly still — the
// player settles it by waiting, never by rushing. Each star answers with its
// own soft note, lower and quieter as the night deepens.

export const STAR_ANGLES = [-2.6, -1.5, -0.4, 0.7, 1.8];
export const STAR_NOTES = [523.25, 493.88, 440.0, 392.0, 349.23];
const ALIGN_TOLERANCE = 0.1; // radians: how close the marker must sit
const STILL_VELOCITY = 0.03; // radians per second: how still the ring must be
const STILL_SECONDS = 1.2; // how long the marker must rest before the star settles
const SETTLE_ANIM_SECONDS = 1.5;

export function createStars() {
  return STAR_ANGLES.map((angle, i) => ({
    angle,
    note: STAR_NOTES[i],
    settled: false,
    settleAnim: 0, // 0..1, eases up after the star falls asleep
    stillTime: 0,
    twinkle: i * 1.7,
  }));
}

// Advance the stars. onSettle(star, index) fires once per star, when it falls asleep.
export function starsStep(stars, ring, dt, onSettle) {
  for (let i = 0; i < stars.length; i++) {
    const star = stars[i];
    if (star.settled) {
      if (star.settleAnim < 1) {
        star.settleAnim = Math.min(1, star.settleAnim + dt / SETTLE_ANIM_SECONDS);
      }
      continue;
    }
    const aligned = Math.abs(angleDiff(ring.angle, star.angle)) < ALIGN_TOLERANCE;
    const still = Math.abs(ring.velocity) < STILL_VELOCITY;
    if (aligned && still) {
      star.stillTime += dt;
      if (star.stillTime >= STILL_SECONDS) {
        star.settled = true;
        star.settleAnim = 0;
        onSettle(star, i);
      }
    } else {
      star.stillTime = 0;
    }
  }
}

// The star the marker is nearest to, for the soft glow that says "here".
export function nearestStar(stars, ringAngle) {
  let best = null;
  let bestDiff = Infinity;
  for (const star of stars) {
    if (star.settled) continue;
    const d = Math.abs(angleDiff(ringAngle, star.angle));
    if (d < bestDiff) {
      bestDiff = d;
      best = star;
    }
  }
  return { star: best, diff: bestDiff };
}

function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
