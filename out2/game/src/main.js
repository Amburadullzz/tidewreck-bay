// Tidewreck Bay: boot, screens and the fixed-step loop. The canvas is always 1280x720 and is
// letterboxed into the window; the simulation runs at 60 steps a second whatever the display does.

import { PHASES, SIM, SPOTS, VIEW, money } from './config.js';
import { advanceClock, clockText, createState, dayWorth, note, phaseNow, resetDay } from './state.js';
import { drawBiteCue, drawFishShadow, drawHookedFish, updateWaiting } from './fish.js';
import { drawBobber, drawBoat, drawLine, drawPier, drawRod } from './boat.js';
import { drawCastArc, updateCast, updateCharge } from './cast.js';
import { drawFightWater, updateFight } from './fight.js';
import { drawCatchCard, drawLedger } from './log.js';
import { drawHud } from './hud.js';
import { attachInput } from './input.js';
import { applyShot, shotMode } from './shots.js';
import { addRipple, clearRipples, drawRipples, drawSky, drawWater, updateRipples } from './water.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const hintEl = document.getElementById('hint');
const statusEl = document.getElementById('status');
const state = createState();
const shot = shotMode();

window.__shotReady = false;
window.__shotError = null;
window.addEventListener('error', (event) => {
  window.__shotError = String(event.message || event.error || 'error');
});

const actions = {
  start() {
    state.screen = 'play';
    state.paused = false;
    state.overlay = null;
    state.mode = 'idle';
    state.clock = 17 * 60 + 6;
    phaseNow(state);
    note(state, 'Hold the mouse to charge a cast, then let go');
  },
  togglePause() {
    state.paused = !state.paused;
  },
  resume() {
    state.paused = false;
  },
  restartDay() {
    state.paused = false;
    state.overlay = null;
    resetDay(state);
  },
};

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  const w = Math.max(320, Math.round(VIEW.w * scale));
  const h = Math.max(180, Math.round(VIEW.h * scale));
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  if (shot) paint();
}

// ---- the run ----

function step(dt) {
  state.time += dt;
  updateRipples(dt);
  if (state.screen !== 'play' || state.paused || state.overlay) return;

  advanceClock(state, dt);

  if (state.mode === 'charging') updateCharge(state, dt);
  else if (state.mode === 'flying') updateCast(state, dt);
  else if (state.mode === 'waiting' || state.mode === 'bite') updateWaiting(state, dt);
  else if (state.mode === 'fight') updateFight(state, dt);

  // The bay keeps moving: a stray ring here and there, a slow swell on the float.
  if (state.rng() < dt * 0.55) {
    const x = 420 + state.rng() * 820;
    const y = 360 + state.rng() * 300;
    addRipple(x, y, 4 + state.rng() * 6, 0.35);
  }
}

// ---- drawing ----

function drawScene() {
  const phase = PHASES[state.phase] ?? PHASES.day;
  ctx.fillStyle = phase.water[2];
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawSky(ctx, state);
  drawWater(ctx, state);
  drawRipples(ctx, state);
  drawPier(ctx, state);
  drawBoat(ctx, state);
  drawFishShadow(ctx, state);
  drawHookedFish(ctx, state);
  const tip = drawRod(ctx, state);
  drawLine(ctx, state, tip);
  drawBobber(ctx, state);
  drawCastArc(ctx, state);
  drawFightWater(ctx, state);
  drawBiteCue(ctx, state);
}

function drawTitle() {
  const scrim = ctx.createRadialGradient(VIEW.w * 0.5, 340, 120, VIEW.w * 0.5, 340, 720);
  scrim.addColorStop(0, 'rgba(4, 7, 12, 0.72)');
  scrim.addColorStop(1, 'rgba(4, 7, 12, 0.32)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  ctx.textAlign = 'center';
  ctx.save();
  ctx.letterSpacing = '10px';
  ctx.font = '800 68px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255, 236, 202, 0.96)';
  ctx.fillText('TIDEWRECK BAY', VIEW.w * 0.5, 268);
  ctx.restore();

  ctx.font = '600 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(246, 240, 228, 0.55)';
  ctx.save();
  ctx.letterSpacing = '4px';
  ctx.fillText('CAST  ·  HOOK  ·  FIGHT  ·  WEIGH', VIEW.w * 0.5, 300);
  ctx.restore();

  ctx.strokeStyle = 'rgba(240, 207, 138, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(VIEW.w * 0.5 - 190, 322);
  ctx.lineTo(VIEW.w * 0.5 + 190, 322);
  ctx.stroke();

  const lines = [
    'HOLD THE LEFT MOUSE TO CHARGE A CAST, RELEASE TO THROW',
    'CLICK WHEN THE FLOAT PLUNGES — TOO EARLY AND THE FISH SPOOKS',
    'HOLD TO REEL AND KEEP THE LINE IN THE GREEN BAND',
    '1 2 3 PICK A SPOT   ·   B CHANDLERY   ·   L LEDGER   ·   ESC PAUSE',
  ];
  ctx.font = '600 12px "Trebuchet MS", "Segoe UI", sans-serif';
  for (let i = 0; i < lines.length; i += 1) {
    ctx.fillStyle = i === 0 ? 'rgba(246, 240, 228, 0.8)' : 'rgba(246, 240, 228, 0.5)';
    ctx.fillText(lines[i], VIEW.w * 0.5, 360 + i * 24);
  }

  const pulse = 0.6 + 0.4 * Math.sin(state.time * 3.4);
  ctx.fillStyle = `rgba(255, 226, 160, ${0.55 + pulse * 0.4})`;
  ctx.font = '800 14px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO START', VIEW.w * 0.5, 486);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(246, 240, 228, 0.3)';
  ctx.font = '600 10px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('AN ORIGINAL 2D FISHING GAME', 34, VIEW.h - 26);
  ctx.textAlign = 'right';
  ctx.fillText(`${SPOTS.length} SPOTS  ·  ${Object.keys(PHASES).length} TIMES OF DAY`, VIEW.w - 34, VIEW.h - 26);
  ctx.textAlign = 'left';
}

function drawPause() {
  ctx.fillStyle = 'rgba(4, 7, 12, 0.7)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.font = '800 34px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255, 236, 202, 0.95)';
  ctx.fillText('PAUSED', VIEW.w * 0.5, 300);
  ctx.font = '600 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(246, 240, 228, 0.55)';
  ctx.fillText('ESC TO RESUME   ·   R TO START A NEW DAY', VIEW.w * 0.5, 332);
  ctx.fillStyle = 'rgba(246, 240, 228, 0.35)';
  ctx.fillText(`${clockText(state.clock)}  ·  DAY ${state.day}  ·  ${money(state.money)} IN THE TIN  ·  ${money(dayWorth(state))} TODAY`, VIEW.w * 0.5, 362);
  ctx.textAlign = 'left';
}

function render() {
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
  drawScene();
  if (state.screen === 'play') {
    drawHud(ctx, state);
    if (state.overlay === 'ledger') drawLedger(ctx, state);
    if (state.card) drawCatchCard(ctx, state);
    if (state.paused) drawPause();
  } else {
    drawTitle();
  }
}

function paint() {
  try {
    render();
    window.__shotReady = true;
  } catch (error) {
    window.__shotError = String(error && error.message ? error.message : error);
    throw error;
  }
}

// ---- the hint line and the loop ----

const HINTS = {
  title: 'click to start',
  idle: 'hold to cast',
  charging: 'release to cast',
  flying: 'wait for the water',
  waiting: 'wait for the bite',
  bite: 'click now',
  fight: 'hold to reel  ·  release to let it run',
  landed: 'click to cast again',
};

let lastHint = '';
function syncHint() {
  let key = state.mode;
  if (state.screen === 'title') key = 'title';
  else if (state.overlay) key = 'idle';
  else if (state.paused) key = 'title';
  const text = state.overlay ? 'b or l closes the ledger' : HINTS[key] ?? 'hold to cast';
  if (text !== lastHint) {
    lastHint = text;
    hintEl.textContent = text;
  }
  const hot = state.mode === 'bite';
  if (hot !== hintEl.classList.contains('hot')) hintEl.classList.toggle('hot', hot);
}

let acc = 0;
let last = 0;
function frame(now) {
  if (!last) last = now;
  const dt = Math.min(0.12, (now - last) / 1000);
  last = now;
  acc += dt;
  let guard = 0;
  while (acc >= SIM.step && guard < 8) {
    step(SIM.step);
    acc -= SIM.step;
    guard += 1;
  }
  if (guard >= 8) acc = 0;
  render();
  syncHint();
  requestAnimationFrame(frame);
}

function boot() {
  if (shot) {
    clearRipples();
    applyShot(state, shot);
    state.time = 21.5;
    resize();
    paint();
    return;
  }
  resize();
  attachInput(canvas, state, actions);
  render();
  requestAnimationFrame(frame);
  window.addEventListener('resize', resize);
  statusEl.textContent = 'Tidewreck Bay, ready. Click to start.';
}

boot();
