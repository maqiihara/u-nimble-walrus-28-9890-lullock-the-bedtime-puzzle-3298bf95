// Keyboard and mouse, and nothing else. Drag the ring to turn it; the arrow
// keys nudge it; any key starts the night from the title; M quiets the sound;
// R begins again after the breathing cue.

export function attachInput(canvas, handlers) {
  const rect = () => canvas.getBoundingClientRect();

  function pointerAngle(event) {
    const r = rect();
    const x = event.clientX - (r.left + r.width / 2);
    const y = event.clientY - (r.top + r.height / 2);
    // 0 is the top of the dial, positive clockwise.
    return Math.atan2(x, -y);
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    handlers.onGesture();
    handlers.onDragStart(pointerAngle(event));
  });

  canvas.addEventListener('pointermove', (event) => {
    handlers.onDragMove(pointerAngle(event));
  });

  canvas.addEventListener('pointerup', () => {
    handlers.onDragEnd();
  });

  canvas.addEventListener('pointercancel', () => {
    handlers.onDragEnd();
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handlers.onGesture();
    if (event.key === 'ArrowLeft') {
      handlers.onNudge(-1);
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      handlers.onNudge(1);
      event.preventDefault();
    } else if (event.key === 'm' || event.key === 'M') {
      handlers.onToggleMute();
    } else if (event.key === 'r' || event.key === 'R') {
      handlers.onRestart();
    } else if (event.key === ' ' || event.key === 'Enter') {
      handlers.onStart();
      event.preventDefault();
    }
  });
}
