// The HUD: spot, clock, money, the day's worth, the cast meter and the tension band — all of
// it pinned to the edges so the water stays clear.

import { PHASES, SPOTS, TUNING, VIEW, clamp, money } from './config.js';
import { clockText, dayWorth, lureOf, noticeText, rodOf } from './state.js';

const INK = 'rgba(246, 240, 228, 0.94)';
const DIM = 'rgba(246, 240, 228, 0.5)';
const FAINT = 'rgba(246, 240, 228, 0.26)';

function font(size, weight = 600) {
  return `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
}

function panel(ctx, x, y, w, h, alpha = 0.42) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, `rgba(8, 12, 20, ${alpha})`);
  g.addColorStop(1, `rgba(8, 12, 20, ${alpha * 0.55})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(246, 240, 228, 0.1)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawSpotPanel(ctx, state) {
  const spot = SPOTS[state.spot] ?? SPOTS[0];
  const x = 26;
  const y = 22;
  panel(ctx, x, y, 292, 92, 0.44);
  ctx.textAlign = 'left';
  ctx.fillStyle = spot.accent;
  ctx.font = font(17, 800);
  ctx.fillText(spot.name, x + 16, y + 30);
  ctx.fillStyle = DIM;
  ctx.font = font(11, 600);
  ctx.fillText(spot.tag.toUpperCase(), x + 16, y + 48);
  ctx.fillStyle = INK;
  ctx.font = font(13, 700);
  const phase = PHASES[state.phase] ?? PHASES.day;
  ctx.fillText(`${phase.label}  ·  ${clockText(state.clock)}`, x + 16, y + 72);
  ctx.fillStyle = FAINT;
  ctx.font = font(11, 600);
  ctx.fillText(`DAY ${state.day}`, x + 200, y + 72);
}

function drawMoneyPanel(ctx, state) {
  const w = 236;
  const x = VIEW.w - w - 26;
  const y = 22;
  panel(ctx, x, y, w, 92, 0.44);
  ctx.textAlign = 'right';
  ctx.fillStyle = DIM;
  ctx.font = font(10, 700);
  ctx.fillText('IN THE TIN', x + w - 16, y + 24);
  ctx.fillStyle = INK;
  ctx.font = font(28, 800);
  ctx.fillText(money(state.money), x + w - 16, y + 52);
  ctx.fillStyle = 'rgba(160, 226, 190, 0.85)';
  ctx.font = font(12, 700);
  ctx.fillText(`TODAY  ${money(dayWorth(state))}`, x + w - 16, y + 72);
  ctx.fillStyle = FAINT;
  ctx.font = font(10, 600);
  ctx.fillText(`${state.catches.length} FISH  ·  ${state.gear.bait} BAIT`, x + w - 16, y + 86);
}

function drawGearStrip(ctx, state) {
  const x = 26;
  const y = 124;
  ctx.textAlign = 'left';
  ctx.font = font(10, 700);
  ctx.fillStyle = DIM;
  ctx.fillText(rodOf(state).name.toUpperCase(), x, y + 12);
  ctx.fillText(lureOf(state).name.toUpperCase(), x, y + 28);
}

export function drawPowerMeter(ctx, state) {
  if (state.mode !== 'charging') return;
  const x = 42;
  const y = 330;
  const w = 16;
  const h = 210;
  const power = state.cast.power;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 20, 0.55)';
  ctx.beginPath();
  ctx.roundRect(x - 6, y - 14, w + 12, h + 28, 10);
  ctx.fill();

  // The track, then the charge: green through amber into a red top.
  const track = ctx.createLinearGradient(0, y + h, 0, y);
  track.addColorStop(0, 'rgba(120, 220, 170, 0.85)');
  track.addColorStop(0.62, 'rgba(240, 210, 120, 0.9)');
  track.addColorStop(1, 'rgba(240, 120, 90, 0.95)');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();

  const filled = h * power;
  ctx.fillStyle = track;
  ctx.beginPath();
  ctx.roundRect(x, y + h - filled, w, filled, 6);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.stroke();

  // Marker and readout.
  const my = y + h - filled;
  ctx.strokeStyle = 'rgba(255, 250, 235, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 7, my);
  ctx.lineTo(x + w + 7, my);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(11, 800);
  ctx.fillText(`${Math.round(power * 100)}%`, x + w + 14, my + 4);
  ctx.fillStyle = DIM;
  ctx.font = font(9, 700);
  ctx.fillText('CAST', x - 2, y - 20);
  ctx.restore();
}

export function drawTensionBar(ctx, state) {
  const fight = state.fight;
  if (!fight) return;
  const w = 340;
  const h = 18;
  const x = VIEW.w * 0.5 - w * 0.5;
  const y = 604;

  ctx.save();
  panel(ctx, x - 26, y - 44, w + 52, 92, 0.5);
  ctx.textAlign = 'center';
  ctx.font = font(10, 800);
  ctx.fillStyle = DIM;
  ctx.fillText('LINE TENSION', x + w * 0.5, y - 24);

  // The track.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();

  // Green band: the safe window. Amber above it, red at the top.
  const band = (a, b, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x + w * a, y, w * (b - a), h, 3);
    ctx.fill();
  };
  band(0, TUNING.green[0], 'rgba(120, 160, 190, 0.16)');
  band(TUNING.green[0], TUNING.green[1], 'rgba(110, 220, 150, 0.55)');
  band(TUNING.green[1], TUNING.redFrom, 'rgba(235, 200, 110, 0.45)');
  band(TUNING.redFrom, 1, 'rgba(232, 90, 70, 0.6)');

  // The needle.
  const t = clamp(fight.tension, 0, 1);
  const nx = x + w * t;
  ctx.fillStyle = t > TUNING.redFrom ? '#ff6a52' : t > TUNING.green[1] ? '#f4d98a' : '#8ff0bb';
  ctx.beginPath();
  ctx.roundRect(nx - 3, y - 5, 6, h + 10, 3);
  ctx.fill();
  ctx.shadowColor = t > TUNING.redFrom ? 'rgba(255, 90, 60, 0.8)' : 'rgba(160, 255, 200, 0.5)';
  ctx.shadowBlur = 14;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = INK;
  ctx.font = font(11, 700);
  ctx.fillText(`${Math.round(t * 100)}%`, x + w * 0.5, y + h + 18);
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.font = font(10, 700);
  ctx.fillText(`${Math.round(fight.distance * 30 + 8)} M OUT`, x, y - 24);
  ctx.textAlign = 'right';
  ctx.fillText(fight.species.name.toUpperCase(), x + w, y - 24);
  ctx.restore();
}

export function spotRects() {
  const w = 232;
  const h = 42;
  const gap = 12;
  const total = w * 3 + gap * 2;
  const x0 = VIEW.w * 0.5 - total * 0.5;
  const y = 636;
  return SPOTS.map((spot, i) => ({ id: 'spot' + i, x: x0 + i * (w + gap), y, w, h, spot }));
}

export function drawSpotButtons(ctx, state) {
  if (state.mode === 'fight') return;
  const rects = spotRects();
  for (let i = 0; i < rects.length; i += 1) {
    const r = rects[i];
    const active = state.spot === i;
    const hover = state.ui.hover === r.id;
    ctx.save();
    ctx.fillStyle = active ? 'rgba(12, 18, 28, 0.72)' : 'rgba(8, 12, 20, 0.42)';
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.strokeStyle = active ? r.spot.accent : hover ? 'rgba(246, 240, 228, 0.3)' : 'rgba(246, 240, 228, 0.12)';
    ctx.lineWidth = active ? 1.6 : 1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = active ? r.spot.accent : DIM;
    ctx.font = font(11, 800);
    ctx.fillText(String(i + 1), r.x + 12, r.y + 26);
    ctx.fillStyle = active ? INK : DIM;
    ctx.font = font(11, 700);
    ctx.fillText(r.spot.name, r.x + 26, r.y + 26);
    if (active) {
      ctx.fillStyle = r.spot.accent;
      ctx.beginPath();
      ctx.arc(r.x + r.w - 14, r.y + 21, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    state.ui.rects.push({ id: r.id, x: r.x, y: r.y, w: r.w, h: r.h, kind: 'spot', value: i });
  }
}

export function drawNotice(ctx, state) {
  const text = noticeText(state);
  if (!text) return;
  const left = state.notice.until - state.time;
  const a = clamp(left / 0.6, 0, 1) * clamp((2.6 - left) / 0.25, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = font(14, 700);
  const w = ctx.measureText(text).width + 34;
  ctx.fillStyle = 'rgba(8, 12, 20, 0.6)';
  ctx.beginPath();
  ctx.roundRect(VIEW.w * 0.5 - w * 0.5, 552, w, 32, 16);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 238, 206, 0.95)';
  ctx.fillText(text, VIEW.w * 0.5, 573);
  ctx.restore();
}

export function drawHud(ctx, state) {
  state.ui.rects = [];
  drawSpotPanel(ctx, state);
  drawMoneyPanel(ctx, state);
  drawGearStrip(ctx, state);
  drawPowerMeter(ctx, state);
  drawSpotButtons(ctx, state);
  drawTensionBar(ctx, state);
  drawNotice(ctx, state);
}
