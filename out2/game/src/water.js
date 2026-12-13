// The bay itself: a gradient sky that follows the clock, a sun or moon with its glint on the
// water, layered wave crests, the reflection under the light, and the rings a bite leaves.

import { PHASES, SPOTS, VIEW, clamp, hash01, lerp } from './config.js';

const ripples = [];

export function addRipple(x, y, radius, strength = 1) {
  ripples.push({ x, y, r: radius, life: 0, span: 1.5 + radius * 0.02, strength });
  if (ripples.length > 40) ripples.shift();
}

export function updateRipples(dt) {
  for (let i = ripples.length - 1; i >= 0; i -= 1) {
    const ring = ripples[i];
    ring.life += dt;
    ring.r += dt * (16 + ring.r * 0.6);
    if (ring.life > ring.span) ripples.splice(i, 1);
  }
}

export function clearRipples() {
  ripples.length = 0;
}

export function rippleCount() {
  return ripples.length;
}

const STARS = Array.from({ length: 110 }, (_, i) => ({
  x: hash01(i * 3.7) * VIEW.w,
  y: hash01(i * 9.1 + 4) * (VIEW.horizon - 20),
  r: 0.5 + hash01(i * 5.3 + 2) * 1.2,
  tw: hash01(i * 1.9 + 7) * 6.28,
}));

function rgba(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function palette(state) {
  return PHASES[state.phase] ?? PHASES.day;
}

// The sun rides from the pier end at dawn to the far marker at dusk; the moon takes the
// night shift on the same arc, so the glint always sits over the water.
export function lightPos(state) {
  const m = state.clock;
  if (state.phase === 'night') {
    const p = clamp(((m - 1200 + 1440) % 1440) / 540, 0, 1);
    return { x: lerp(1090, 210, p), y: 250 - Math.sin(p * Math.PI) * 168, p, night: true };
  }
  const p = clamp((m - 300) / 900, 0, 1);
  return { x: lerp(190, 1096, p), y: 252 - Math.sin(p * Math.PI) * 176, p, night: false };
}

function drawStars(ctx, state, phase) {
  if (phase.star <= 0) return;
  for (let i = 0; i < STARS.length; i += 1) {
    const s = STARS[i];
    const tw = 0.55 + 0.45 * Math.sin(state.time * 1.7 + s.tw);
    ctx.fillStyle = `rgba(233, 240, 255, ${phase.star * tw * 0.85})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawClouds(ctx, state, phase) {
  const drift = state.time * 3.2;
  const banks = [
    { y: 74, x: 210, w: 260, h: 15, a: 0.1 },
    { y: 118, x: 700, w: 340, h: 19, a: 0.08 },
    { y: 62, x: 980, w: 220, h: 12, a: 0.07 },
    { y: 168, x: 430, w: 300, h: 14, a: 0.05 },
  ];
  for (let i = 0; i < banks.length; i += 1) {
    const b = banks[i];
    const x = ((b.x + drift * (0.4 + i * 0.15)) % (VIEW.w + 400)) - 200;
    const g = ctx.createLinearGradient(x, b.y - b.h, x, b.y + b.h);
    g.addColorStop(0, rgba(phase.glint, b.a * 0.9));
    g.addColorStop(0.55, rgba(phase.sun, b.a));
    g.addColorStop(1, rgba(phase.glint, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, b.y, b.w * 0.5, b.h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLight(ctx, state, phase) {
  const light = lightPos(state);
  const glowR = light.night ? 120 : 210;
  const glow = ctx.createRadialGradient(light.x, light.y, 4, light.x, light.y, glowR);
  glow.addColorStop(0, rgba(phase.sun, light.night ? 0.5 : 0.75));
  glow.addColorStop(0.28, rgba(phase.glow, light.night ? 0.2 : 0.34));
  glow.addColorStop(1, rgba(phase.glow, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(light.x - glowR, light.y - glowR, glowR * 2, glowR * 2);

  ctx.beginPath();
  ctx.arc(light.x, light.y, light.night ? 20 : 25, 0, Math.PI * 2);
  ctx.fillStyle = phase.sun;
  ctx.fill();

  if (light.night) {
    ctx.fillStyle = rgba(phase.sky[0], 0.55);
    ctx.beginPath();
    ctx.arc(light.x - 6, light.y - 5, 4, 0, Math.PI * 2);
    ctx.arc(light.x + 7, light.y + 4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255, 255, 240, 0.5)';
    ctx.beginPath();
    ctx.arc(light.x - 5, light.y - 6, 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSky(ctx, state) {
  const phase = palette(state);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.horizon);
  g.addColorStop(0, phase.sky[0]);
  g.addColorStop(0.46, phase.sky[1]);
  g.addColorStop(0.78, phase.sky[2]);
  g.addColorStop(1, phase.sky[3]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.horizon);

  drawStars(ctx, state, phase);
  drawLight(ctx, state, phase);
  drawClouds(ctx, state, phase);

  const haze = ctx.createLinearGradient(0, VIEW.horizon - 70, 0, VIEW.horizon);
  haze.addColorStop(0, 'rgba(0, 0, 0, 0)');
  haze.addColorStop(1, phase.haze);
  ctx.fillStyle = haze;
  ctx.fillRect(0, VIEW.horizon - 70, VIEW.w, 70);
}

function drawWaveRows(ctx, state, phase) {
  const rows = 22;
  const top = VIEW.horizon;
  const bottom = VIEW.h - 4;
  for (let i = 0; i < rows; i += 1) {
    const t = i / (rows - 1);
    const y = top + Math.pow(t, 1.72) * (bottom - top);
    const amp = 0.7 + t * 6.5;
    const len = 74 + t * 250;
    const speed = 0.22 + t * 0.5;
    const alpha = 0.05 + (1 - t) * 0.2;
    const line = new Path2D();
    for (let x = -30; x <= VIEW.w + 30; x += 14) {
      const yy = y
        + Math.sin(x / len + state.time * speed + i * 0.9) * amp
        + Math.sin(x / (len * 0.37) - state.time * 0.7 + i * 2.1) * amp * 0.35;
      if (x === -30) line.moveTo(x, yy);
      else line.lineTo(x, yy);
    }
    ctx.lineWidth = 0.7 + t * 1.7;
    ctx.strokeStyle = rgba(phase.glint, alpha);
    ctx.stroke(line);
    ctx.lineWidth = 0.6 + t * 1.1;
    ctx.strokeStyle = `rgba(4, 8, 16, ${0.05 + t * 0.1})`;
    ctx.save();
    ctx.translate(0, 1.6 + t * 2.4);
    ctx.stroke(line);
    ctx.restore();
  }
}

function drawGlint(ctx, state, phase) {
  const light = lightPos(state);
  const rows = 24;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < rows; i += 1) {
    const t = i / (rows - 1);
    const y = VIEW.horizon + 3 + Math.pow(t, 1.55) * (VIEW.h - VIEW.horizon - 14);
    const spread = 26 + t * 230;
    const count = 3 + Math.round(t * 5);
    for (let k = 0; k < count; k += 1) {
      const seed = i * 13.7 + k * 4.3;
      const flick = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 2.4 + seed));
      const w = (5 + hash01(seed) * 54) * (0.35 + t);
      const cx = light.x + (hash01(seed + 3.3) - 0.5) * spread * 2;
      const a = (0.36 - t * 0.2) * flick;
      if (a <= 0.01) continue;
      ctx.fillStyle = rgba(phase.glint, a);
      ctx.beginPath();
      ctx.ellipse(cx, y, w * 0.5, 1 + t * 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  const column = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.h);
  column.addColorStop(0, rgba(phase.glint, 0.22));
  column.addColorStop(0.5, rgba(phase.glint, 0.06));
  column.addColorStop(1, rgba(phase.glint, 0));
  ctx.fillStyle = column;
  ctx.beginPath();
  ctx.moveTo(light.x - 34, VIEW.horizon);
  ctx.lineTo(light.x + 34, VIEW.horizon);
  ctx.lineTo(light.x + 190, VIEW.h);
  ctx.lineTo(light.x - 190, VIEW.h);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, state) {
  const phase = palette(state);
  const g = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.h);
  g.addColorStop(0, phase.water[0]);
  g.addColorStop(0.34, phase.water[1]);
  g.addColorStop(1, phase.water[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.horizon, VIEW.w, VIEW.h - VIEW.horizon);

  // The horizon's own light, the reflected sky squeezed into a thin band.
  const rim = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.horizon + 46);
  rim.addColorStop(0, rgba(phase.glint, 0.45));
  rim.addColorStop(0.35, rgba(phase.glint, 0.1));
  rim.addColorStop(1, rgba(phase.glint, 0));
  ctx.fillStyle = rim;
  ctx.fillRect(0, VIEW.horizon, VIEW.w, 46);

  drawWaveRows(ctx, state, phase);
  drawGlint(ctx, state, phase);

  const spot = SPOTS[state.spot] ?? SPOTS[0];
  ctx.fillStyle = spot.wash;
  ctx.fillRect(0, VIEW.horizon, VIEW.w, VIEW.h - VIEW.horizon);

  const floor = ctx.createLinearGradient(0, VIEW.h - 150, 0, VIEW.h);
  floor.addColorStop(0, 'rgba(2, 4, 9, 0)');
  floor.addColorStop(1, 'rgba(2, 4, 9, 0.55)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, VIEW.h - 150, VIEW.w, 150);
}

export function drawRipples(ctx, state) {
  const phase = palette(state);
  for (let i = 0; i < ripples.length; i += 1) {
    const ring = ripples[i];
    const k = clamp(ring.life / ring.span, 0, 1);
    const a = (1 - k) * (1 - k) * 0.7 * ring.strength;
    if (a <= 0.01) continue;
    ctx.strokeStyle = rgba(phase.glint, a);
    ctx.lineWidth = 1.1 + (1 - k) * 1.4;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.r, ring.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(6, 10, 20, ${a * 0.5})`;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y + 1.5, ring.r * 0.94, ring.r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// A small chop of white water where something breaks the surface.
export function drawSplash(ctx, x, y, amount, time) {
  if (amount <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i += 1) {
    const h = hash01(i * 7.7 + Math.floor(time * 9));
    const dx = (h - 0.5) * 54 * amount;
    const dy = -Math.abs(Math.sin(h * 9 + time * 5)) * 26 * amount - 3;
    ctx.fillStyle = `rgba(240, 248, 255, ${0.5 * amount * (1 - h * 0.5)})`;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 1.4 + h * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
