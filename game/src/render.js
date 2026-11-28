// Everything the eye sees: the night sky, the moon that sinks as the stars
// fall asleep, the slow ring, the stars, and the breathing circle that closes
// the session. The whole scene dims smoothly from a bright opening to a dark
// end — never a sudden jump in light.

import { mulberry32, range } from './random.js';
import { breathProgress, narration, TOTAL_STARS } from './night.js';
import { nearestStar } from './stars.js';

// A fixed field of background stars, the same every session.
const SKY_SEED = 20261129;
const BG_STARS = (() => {
  const rand = mulberry32(SKY_SEED);
  const out = [];
  for (let i = 0; i < 90; i++) {
    out.push({
      x: rand(),
      y: rand() * 0.85,
      r: range(rand, 0.6, 1.8),
      twinkle: rand() * Math.PI * 2,
      speed: range(rand, 0.3, 0.9),
    });
  }
  return out;
})();

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function mixColor(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

const SKY_TOP_BRIGHT = [35, 44, 82];
const SKY_TOP_DARK = [7, 9, 18];
const SKY_BOTTOM_BRIGHT = [15, 21, 48];
const SKY_BOTTOM_DARK = [4, 5, 12];
const TEXT_BRIGHT = [232, 228, 216];
const TEXT_DARK = [185, 180, 164];
const RING_BRIGHT = [138, 148, 184];
const RING_DARK = [70, 76, 104];

function css(rgb, alpha) {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
}

export function layout(w, h) {
  return {
    cx: w / 2,
    cy: h * 0.5,
    ringR: Math.min(w, h) * 0.24,
    moonX: w * 0.82,
    moonY: h * 0.15,
  };
}

export function draw(ctx, state, w, h, t) {
  const { night, ring, stars, audio } = state;
  const L = layout(w, h);
  const dim = night.dim;
  const bright = 1 - 0.55 * dim;

  drawSky(ctx, w, h, dim, t);
  drawMoon(ctx, L, dim, bright);
  drawDial(ctx, L, dim, bright);
  drawRing(ctx, L, ring, dim, bright, t);
  drawStars(ctx, L, stars, ring, dim, bright, t);
  drawHints(ctx, state, w, h, dim, bright, t);

  if (night.phase === 'title') drawTitle(ctx, w, h, dim, bright);
  if (night.phase === 'breathing') drawBreath(ctx, state, w, h, t, dim, bright);
  if (night.phase === 'done') drawDone(ctx, w, h, dim, bright);
}

function drawSky(ctx, w, h, dim, t) {
  const top = mixColor(SKY_TOP_BRIGHT, SKY_TOP_DARK, dim);
  const bottom = mixColor(SKY_BOTTOM_BRIGHT, SKY_BOTTOM_DARK, dim);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, css(top, 1));
  g.addColorStop(1, css(bottom, 1));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // The fixed stars, twinkling slowly, dimming with the room.
  for (const s of BG_STARS) {
    const a = (0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.twinkle))) * (1 - 0.45 * dim);
    ctx.fillStyle = `rgba(220,225,245,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMoon(ctx, L, dim, bright) {
  // The moon sinks and pales as the stars fall asleep.
  const y = L.moonY + dim * L.ringR * 0.9;
  const r = 34;
  const glow = ctx.createRadialGradient(L.moonX, y, r * 0.4, L.moonX, y, r * 2.6);
  glow.addColorStop(0, `rgba(240,232,205,${(0.22 * bright).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(240,232,205,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(L.moonX, y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css([238, 230, 200], 0.9 * bright);
  ctx.beginPath();
  ctx.arc(L.moonX, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Two soft craters, barely there.
  ctx.fillStyle = css([210, 200, 170], 0.5 * bright);
  ctx.beginPath();
  ctx.arc(L.moonX - 10, y - 6, 6, 0, Math.PI * 2);
  ctx.arc(L.moonX + 12, y + 10, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawDial(ctx, L, dim, bright) {
  // The dial face: a soft disc the ring turns on.
  const g = ctx.createRadialGradient(L.cx, L.cy, L.ringR * 0.2, L.cx, L.cy, L.ringR * 1.25);
  g.addColorStop(0, css([52, 60, 96], 0.55 * bright));
  g.addColorStop(1, 'rgba(52,60,96,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(L.cx, L.cy, L.ringR * 1.25, 0, Math.PI * 2);
  ctx.fill();
  // Sixty quiet ticks around the dial.
  ctx.strokeStyle = css(mixColor(RING_BRIGHT, RING_DARK, dim), 0.35 * bright);
  ctx.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r1 = L.ringR * 1.08;
    const r2 = L.ringR * (i % 5 === 0 ? 1.14 : 1.11);
    ctx.beginPath();
    ctx.moveTo(L.cx + Math.sin(a) * r1, L.cy - Math.cos(a) * r1);
    ctx.lineTo(L.cx + Math.sin(a) * r2, L.cy - Math.cos(a) * r2);
    ctx.stroke();
  }
}

function drawRing(ctx, L, ring, dim, bright, t) {
  const ringCol = mixColor(RING_BRIGHT, RING_DARK, dim);
  // The ring itself.
  ctx.strokeStyle = css(ringCol, 0.9 * bright);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(L.cx, L.cy, L.ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = css(ringCol, 0.35 * bright);
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(L.cx, L.cy, L.ringR, 0, Math.PI * 2);
  ctx.stroke();

  // Eight moon phases ride on the ring and turn with it.
  for (let i = 0; i < 8; i++) {
    const a = ring.angle + (i / 8) * Math.PI * 2;
    const x = L.cx + Math.sin(a) * L.ringR;
    const y = L.cy - Math.cos(a) * L.ringR;
    const lit = i <= 4 ? i / 4 : (8 - i) / 4; // new -> full -> new
    ctx.fillStyle = css([225, 220, 195], (0.25 + 0.65 * lit) * bright);
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    if (lit < 0.95) {
      ctx.fillStyle = css(mixColor(SKY_TOP_BRIGHT, SKY_TOP_DARK, dim), 0.85);
      ctx.beginPath();
      ctx.arc(x + 9 * (1 - lit), y, 9 * (1 - lit * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The marker: a warm glowing orb at the ring's angle — the thing to rest.
  const mx = L.cx + Math.sin(ring.angle) * L.ringR;
  const my = L.cy - Math.cos(ring.angle) * L.ringR;
  const pulse = 1 + 0.08 * Math.sin(t * 1.4);
  const glow = ctx.createRadialGradient(mx, my, 2, mx, my, 34 * pulse);
  glow.addColorStop(0, `rgba(242,234,216,${(0.85 * bright).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(242,234,216,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(mx, my, 34 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css([242, 234, 216], 0.95 * bright);
  ctx.beginPath();
  ctx.arc(mx, my, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawStars(ctx, L, stars, ring, dim, bright, t) {
  const near = nearestStar(stars, ring.angle);
  for (const star of stars) {
    const x = L.cx + Math.sin(star.angle) * L.ringR;
    const y = L.cy - Math.cos(star.angle) * L.ringR;
    const tw = 0.75 + 0.25 * Math.sin(t * 0.8 + star.twinkle);
    if (star.settled) {
      // Asleep: a warm gold glow, dim and still.
      const a = (0.35 + 0.45 * star.settleAnim) * bright;
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 40);
      glow.addColorStop(0, `rgba(232,201,122,${(0.6 * a).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(232,201,122,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 40, 0, Math.PI * 2);
      ctx.fill();
      drawSparkle(ctx, x, y, 13, `rgba(232,201,122,${a.toFixed(3)})`);
    } else {
      // Awake: a soft white-blue sparkle, twinkling gently.
      const isNear = near.star === star && near.diff < 0.35;
      const a = (0.55 * tw + (isNear ? 0.45 : 0)) * bright;
      if (isNear) {
        const glow = ctx.createRadialGradient(x, y, 2, x, y, 30);
        glow.addColorStop(0, `rgba(200,212,240,${(0.5 * bright).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(200,212,240,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 30, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSparkle(ctx, x, y, 11, `rgba(215,222,245,${a.toFixed(3)})`);
      // The stillness ring: while the marker rests here, a thin circle fills
      // to show the star is about to fall asleep.
      if (star.stillTime > 0) {
        ctx.strokeStyle = `rgba(232,201,122,${(0.8 * bright).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + (star.stillTime / 1.2) * Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

// A four-point sparkle: two thin crossed diamonds.
function drawSparkle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.22, y - r * 0.22);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + r * 0.22, y + r * 0.22);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.22, y + r * 0.22);
  ctx.lineTo(x - r, y);
  ctx.lineTo(x - r * 0.22, y - r * 0.22);
  ctx.closePath();
  ctx.fill();
}

function drawHints(ctx, state, w, h, dim, bright, t) {
  const { night, audio } = state;
  const textCol = css(mixColor(TEXT_BRIGHT, TEXT_DARK, dim), 0.85 * bright);
  ctx.fillStyle = textCol;
  ctx.textAlign = 'center';
  if (night.phase === 'play') {
    ctx.font = 'italic 21px Georgia, "Times New Roman", serif';
    ctx.fillText(narration(night), w / 2, h - 64, w - 120);
    ctx.font = '15px Georgia, "Times New Roman", serif';
    ctx.fillStyle = css(mixColor(TEXT_BRIGHT, TEXT_DARK, dim), 0.5 * bright);
    const sound = audio && audio.muted ? 'sound off · M to unmute' : 'drag the ring, or ← → · M for sound';
    ctx.fillText(sound, w / 2, h - 34);
  }
}

function drawTitle(ctx, w, h, dim, bright) {
  const textCol = mixColor(TEXT_BRIGHT, TEXT_DARK, dim);
  ctx.textAlign = 'center';
  ctx.fillStyle = css(textCol, 0.95 * bright);
  ctx.font = '64px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock', w / 2, h * 0.11);
  ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
  ctx.fillStyle = css(textCol, 0.75 * bright);
  ctx.fillText('a bedtime puzzle that dims you to sleep', w / 2, h * 0.11 + 38);
  ctx.font = '17px Georgia, "Times New Roman", serif';
  ctx.fillStyle = css(textCol, 0.6 * bright);
  ctx.fillText('turn the ring slowly · settle all five stars · then breathe', w / 2, h - 64);
  ctx.fillText('press any key, or drag, to begin', w / 2, h - 34);
}

const BREATH_WORDS = ['first breath', 'second breath', 'third breath'];

function drawBreath(ctx, state, w, h, t, dim, bright) {
  const { night } = state;
  const L = layout(w, h);
  const p = breathProgress(night);
  const eased = easeInOut(p.t);
  // The circle grows as you breathe in and shrinks as you breathe out.
  const r = p.phase === 'in' ? lerp(64, 150, eased) : lerp(150, 64, eased);
  const cx = L.cx;
  const cy = L.cy;
  const glow = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 1.8);
  glow.addColorStop(0, `rgba(232,201,122,${(0.16 * bright).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(232,201,122,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = css([232, 201, 122], 0.8 * bright);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const textCol = mixColor(TEXT_BRIGHT, TEXT_DARK, dim);
  ctx.textAlign = 'center';
  ctx.fillStyle = css(textCol, 0.95 * bright);
  ctx.font = 'italic 34px Georgia, "Times New Roman", serif';
  // The cue sits above the dial, clear of the ring and the stars.
  ctx.fillText(p.phase === 'in' ? 'breathe in…' : 'breathe out…', cx, h * 0.14);
  ctx.font = '17px Georgia, "Times New Roman", serif';
  ctx.fillStyle = css(textCol, 0.6 * bright);
  ctx.fillText(BREATH_WORDS[Math.min(night.breathIndex, BREATH_WORDS.length - 1)], cx, cy + L.ringR + 40);
}

function drawDone(ctx, w, h, dim, bright) {
  const L = layout(w, h);
  const textCol = mixColor(TEXT_BRIGHT, TEXT_DARK, dim);
  ctx.textAlign = 'center';
  ctx.fillStyle = css(textCol, 0.95 * bright);
  ctx.font = 'italic 46px Georgia, "Times New Roman", serif';
  ctx.fillText('Sleep well.', w / 2, L.cy);
  ctx.font = '17px Georgia, "Times New Roman", serif';
  ctx.fillStyle = css(textCol, 0.6 * bright);
  ctx.fillText('press R, or click, to begin again', w / 2, L.cy + 44);
}
