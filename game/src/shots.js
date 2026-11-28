// Review states for screenshots: ?shot=start|play|dim|breath jumps the night
// to that moment, so each screenshot is a real render of the app's own code
// in a browser, never edited or composited. Nothing here is reachable from
// normal play — it only reads the page's own query string.

export function applyShotPreset(state, shot) {
  const { night, ring, stars } = state;
  if (!shot) return;
  if (shot === 'start') {
    night.phase = 'title';
    night.settled = 0;
    night.dim = 0;
    return;
  }
  if (shot === 'play') {
    night.phase = 'play';
    settleFirst(stars, night, 2);
    night.dim = 0.4;
    ring.angle = -0.9; // between two stars, so nothing extra settles while waiting
    ring.velocity = 0;
    return;
  }
  if (shot === 'dim') {
    night.phase = 'play';
    settleFirst(stars, night, 4);
    night.dim = 0.8;
    ring.angle = 1.2; // between the last two stars, so the night stays mid-play
    ring.velocity = 0;
    return;
  }
  if (shot === 'breath') {
    night.phase = 'breathing';
    settleFirst(stars, night, 5);
    night.dim = 1;
    night.breathIndex = 0;
    night.breathT = 2; // halfway through the first inhale
  }
}

function settleFirst(stars, night, count) {
  for (let i = 0; i < stars.length && i < count; i++) {
    stars[i].settled = true;
    stars[i].settleAnim = 1;
    stars[i].stillTime = 0;
  }
  night.settled = count;
}
