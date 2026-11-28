// The slow ring: one dial the player turns, never fast. Dragging follows the
// pointer exactly; the arrow keys nudge it; released, it rests where it is —
// a bedtime puzzle should never keep spinning after the hand leaves it, and
// a star only settles on a still ring. The ring turns at a gentle pace by
// construction: its speed is capped low.

export const MAX_VELOCITY = 0.35; // radians per second: deliberately slow
export const IDLE_DRIFT = 0.05; // the ring turns by itself, barely, on the title
const DAMPING = 1.4; // how fast the ring loses speed when untouched

export function createRing() {
  return {
    angle: 0, // world angle of the ring's marker, radians
    velocity: 0,
    dragging: false,
    lastPointerAngle: 0,
    lastMoveTime: 0,
  };
}

// Shortest signed distance between two angles, in (-PI, PI].
export function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function ringStep(ring, dt, drifting) {
  if (drifting) {
    ring.angle += IDLE_DRIFT * dt;
    ring.velocity = IDLE_DRIFT;
    return;
  }
  // While dragging, the pointer sets the angle — the step must not add the
  // velocity a second time.
  if (ring.dragging) return;
  ring.velocity *= Math.exp(-DAMPING * dt);
  if (Math.abs(ring.velocity) < 0.002) ring.velocity = 0;
  ring.angle += ring.velocity * dt;
}

export function ringNudge(ring, direction) {
  ring.velocity += direction * 0.22;
  if (ring.velocity > MAX_VELOCITY) ring.velocity = MAX_VELOCITY;
  if (ring.velocity < -MAX_VELOCITY) ring.velocity = -MAX_VELOCITY;
}

export function ringDragStart(ring, pointerAngle) {
  ring.dragging = true;
  ring.lastPointerAngle = pointerAngle;
  ring.lastMoveTime = performance.now();
  ring.velocity = 0;
}

// While dragging, the ring follows the pointer. The velocity it keeps is
// capped, so a quick flick can never fling the ring around the dial.
export function ringDragMove(ring, pointerAngle) {
  if (!ring.dragging) return;
  const now = performance.now();
  const dt = Math.max(0.001, (now - ring.lastMoveTime) / 1000);
  ring.angle = pointerAngle;
  ring.velocity = Math.max(
    -MAX_VELOCITY,
    Math.min(MAX_VELOCITY, angleDiff(pointerAngle, ring.lastPointerAngle) / dt),
  );
  ring.lastPointerAngle = pointerAngle;
  ring.lastMoveTime = now;
}

// Letting go stops the ring where it is. The star only settles on a still
// ring, so a release must be a rest, not a flick.
export function ringDragEnd(ring) {
  ring.dragging = false;
  ring.velocity = 0;
}
