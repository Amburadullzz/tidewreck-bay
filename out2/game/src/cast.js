// The cast: hold to charge, release to throw. Power picks the distance, the distance picks the
// depth, and the gear stretches both. The arc is drawn before the float is in the air.

import { LAYOUT, SIM, clamp, easeOut, lerp } from './config.js';
import { rodTip } from './boat.js';
import { addRipple } from './water.js';
import { reachFactor } from './state.js';

export function aimPoint(t) {
  const k = clamp(t, 0, 1);
  return {
    x: lerp(LAYOUT.castNear.x, LAYOUT.castFar.x, k),
    y: lerp(LAYOUT.castNear.y, LAYOUT.castFar.y, k),
  };
}

export function castT(power, state) {
  return clamp(power * 0.96 * reachFactor(state), 0.05, 1);
}

export function depthFor(t) {
  return 1.4 + clamp(t, 0, 1) * 9.6;
}

export function metersFor(t) {
  return 8 + clamp(t, 0, 1) * 30;
}

export function startCharge(state) {
  if (state.mode !== 'idle') return;
  state.mode = 'charging';
  state.cast.charging = true;
  state.cast.power = 0;
  state.cast.rise = true;
}

export function updateCharge(state, dt) {
  if (!state.cast.charging) return;
  const up = 1 / SIM.chargeUp;
  const down = 1 / SIM.chargeDown;
  state.cast.power += (state.cast.rise ? up : -down) * dt;
  if (state.cast.power >= 1) {
    state.cast.power = 1;
    state.cast.rise = false;
  } else if (state.cast.power <= 0.18) {
    state.cast.power = 0.18;
    state.cast.rise = true;
  }
}

export function releaseCast(state) {
  if (!state.cast.charging) return;
  const t = castT(state.cast.power, state);
  const landing = aimPoint(t);
  state.cast.charging = false;
  state.cast.t = t;
  state.cast.flight = 0;
  state.cast.landing = landing;
  state.cast.depth = depthFor(t);
  state.cast.from = { ...rodTip(state) };
  state.cast.duration = SIM.flightBase + SIM.flightPower * state.cast.power;
  state.mode = 'flying';
  state.bobber.inWater = false;
  state.stats.casts += 1;
}

// The float in flight: a parabola from the rod tip to the landing ring.
export function updateCast(state, dt) {
  if (state.mode !== 'flying') return;
  state.cast.flight = clamp(state.cast.flight + dt / state.cast.duration, 0, 1);
  const k = easeOut(state.cast.flight);
  const from = state.cast.from ?? rodTip(state);
  const to = state.cast.landing ?? aimPoint(state.cast.t);
  const arc = Math.sin(Math.PI * state.cast.flight) * (70 + state.cast.power * 90);
  state.bobber.x = lerp(from.x, to.x, k);
  state.bobber.y = lerp(from.y, to.y, k) - arc;
  state.bobber.inWater = true;
  if (state.cast.flight >= 1) {
    state.bobber.x = to.x;
    state.bobber.y = to.y;
    state.bobber.inWater = true;
    state.mode = 'waiting';
    state.bite.stage = 'wait';
    state.bite.timer = 0.9 + state.rng() * 2.2;
    state.bite.shadow = null;
    addRipple(to.x, to.y, 10, 1);
    addRipple(to.x, to.y, 4, 0.6);
  }
}

// The cast's own line art: a dotted trajectory while charging, the float's trail while flying.
export function drawCastArc(ctx, state) {
  const tip = rodTip(state);
  if (state.mode === 'charging') {
    const t = castT(state.cast.power, state);
    const land = aimPoint(t);
    const power = state.cast.power;

    // Trajectory: dotted parabola, brightest at the landing end.
    const from = { x: tip.x, y: tip.y };
    for (let i = 0; i <= 22; i += 1) {
      const k = i / 22;
      const x = lerp(from.x, land.x, k);
      const y = lerp(from.y, land.y, k) - Math.sin(Math.PI * k) * (70 + power * 90);
      const a = 0.16 + k * 0.5;
      ctx.fillStyle = `rgba(255, 240, 214, ${a})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.2 + k * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Landing ring with a dashed halo.
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -state.time * 22;
    ctx.strokeStyle = 'rgba(255, 226, 180, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(land.x, land.y, 30, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 245, 225, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(land.x, land.y, 13, 4.6, 0, 0, Math.PI * 2);
    ctx.stroke();

    drawDepthTag(ctx, land, depthFor(t), metersFor(t));
  }

  if (state.mode === 'flying' && state.bobber.inWater) {
    const x = state.bobber.x;
    const y = state.bobber.y;
    ctx.strokeStyle = 'rgba(250, 244, 230, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x + 2, y + 10);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDepthTag(ctx, land, depth, meters) {
  ctx.save();
  ctx.font = '600 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  const label = depth.toFixed(1) + ' M DEEP';
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(8, 12, 20, 0.6)';
  ctx.beginPath();
  ctx.roundRect(land.x - w / 2, land.y + 16, w, 20, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 236, 206, 0.9)';
  ctx.fillText(label, land.x, land.y + 30);

  // A plumb line under the ring: how far the lure sinks.
  ctx.strokeStyle = 'rgba(255, 236, 206, 0.22)';
  ctx.setLineDash([3, 5]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(land.x, land.y + 42);
  ctx.lineTo(land.x, land.y + 42 + depth * 5);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
