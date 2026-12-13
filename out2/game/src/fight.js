// The fight: a hooked fish runs, the reel closes the distance, and the line only holds while
// the tension sits in the band. Red snaps the line and costs the lure; slack loses the hook.

import { TUNING, VIEW, clamp, lerp } from './config.js';
import { addRipple, drawSplash } from './water.js';
import { addCatch, lineStrength, note } from './state.js';
import { fishLength, rollWeight, valueOf } from './fish.js';

export function beginFight(state, species) {
  const kg = rollWeight(state.rng, species);
  const value = valueOf(species, kg);
  const landing = state.cast.landing ?? { x: 900, y: 460 };
  state.fight = {
    species,
    kg,
    value,
    distance: 1,
    tension: TUNING.tensionStart,
    x: landing.x,
    y: landing.y + 58,
    surfaceY: landing.y,
    dir: -1,
    surgeIn: 1.6 + state.rng() * 1.4,
    slack: 0,
    strain: 0,
    reeled: 0,
    runs: 0,
    len: fishLength(species),
  };
  state.mode = 'fight';
  state.bite.stage = 'none';
  state.bite.shadow = null;
  addRipple(landing.x, landing.y, 18, 1);
  note(state, 'Fish on — hold to reel, let go to let it run');
}

export function updateFight(state, dt) {
  const fight = state.fight;
  if (!fight || state.mode !== 'fight') return;
  const sp = fight.species;
  const line = lineStrength(state);
  const reeling = state.input.down;

  if (reeling) {
    fight.tension += ((TUNING.reelRise + TUNING.reelRisePull * sp.pull) / line) * dt;
    const close = (TUNING.reelClose - TUNING.reelClosePull * sp.pull) * dt;
    fight.distance = clamp(fight.distance - close, 0, 1);
    fight.reeled += close;
  } else {
    fight.tension -= TUNING.cool * dt;
    fight.distance = clamp(fight.distance + (TUNING.runGain + TUNING.runGainPull * sp.pull) * dt, 0, 1);
  }
  fight.tension = clamp(fight.tension, 0, 1.2);

  // Surges: the fish makes a run of its own now and then, and the line screams.
  fight.surgeIn -= dt;
  if (fight.surgeIn <= 0) {
    fight.surgeIn = TUNING.surgeEvery[0] + state.rng() * (TUNING.surgeEvery[1] - TUNING.surgeEvery[0]);
    fight.runs += 1;
    fight.tension = clamp(fight.tension + 0.07 + sp.pull * 0.09, 0, 1.1);
    fight.distance = clamp(fight.distance + 0.03 + sp.pull * 0.04, 0, 1);
    addRipple(fight.x, fight.surfaceY, 12, 0.8);
  }

  // Slack: a line with nothing on it lets the hook fall out.
  if (fight.tension < TUNING.slackAt) {
    fight.slack += dt;
    if (fight.slack > TUNING.slackSeconds) {
      loseFish(state, 'slack');
      return;
    }
  } else {
    fight.slack = Math.max(0, fight.slack - dt * 2);
  }

  if (fight.tension >= TUNING.snapAt) {
    loseFish(state, 'snap');
    return;
  }

  // Where the fish sits: it comes in toward the boat as the distance closes, and the float
  // rides on the surface above it, so the line always ends at the fish.
  const k = 1 - fight.distance;
  const targetX = lerp(landingX(state), 470, k);
  fight.x = lerp(fight.x, targetX, Math.min(1, dt * 1.8));
  fight.surfaceY = lerp(landingY(state), 528, k);
  fight.y = fight.surfaceY + 48;
  state.bobber.x = fight.x;
  state.bobber.y = fight.surfaceY;
  state.bobber.inWater = true;
  state.bobber.dip = lerp(state.bobber.dip, 8 + fight.tension * 8, Math.min(1, dt * 6));

  if (fight.distance <= 0.02) {
    landFish(state);
  }
}

function landingX(state) {
  return state.cast.landing ? state.cast.landing.x : 900;
}

function landingY(state) {
  return state.cast.landing ? state.cast.landing.y : 460;
}

export function landFish(state) {
  const fight = state.fight;
  if (!fight) return;
  const entry = addCatch(state, { species: fight.species, kg: fight.kg, value: fight.value });
  state.card = {
    species: fight.species,
    kg: fight.kg,
    value: fight.value,
    record: state.stats.best === fight.kg,
    runs: fight.runs,
    at: state.time,
  };
  state.mode = 'landed';
  state.bobber.inWater = false;
  state.bite.stage = 'none';
  state.fight = null;
  addRipple(470, 512, 26, 1);
  note(state, fight.species.name + ' landed — ' + fight.kg.toFixed(2) + ' kg');
}

export function loseFish(state, reason) {
  const fight = state.fight;
  if (!fight) return;
  if (reason === 'snap') {
    state.stats.lost += 1;
    if (state.gear.lure > 0) {
      state.gear.lure = 0;
      note(state, 'The line snapped — the lure went with it');
    } else {
      note(state, 'The line snapped and the fish was gone');
    }
  } else {
    state.stats.lost += 1;
    note(state, 'Slack line — the hook pulled free');
  }
  addRipple(fight.x, fight.surfaceY, 20, 1);
  state.fight = null;
  state.bobber.inWater = false;
  state.bobber.plunge = 0;
  state.bite.stage = 'none';
  state.mode = 'idle';
}

// What the water does while a fish is on: spray at the line, bubbles where it thrashes, and a
// dark plume of mud when the strain gets close to the red.
export function drawFightWater(ctx, state) {
  const fight = state.fight;
  if (!fight) return;
  const tension = fight.tension;
  drawSplash(ctx, fight.x, fight.surfaceY, 0.3 + tension * 0.9, state.time);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i += 1) {
    const h = (state.time * (0.35 + tension * 0.5) + i * 0.17) % 1;
    const bx = fight.x + Math.sin(i * 2.4 + state.time * 1.6) * (10 + h * 26);
    const by = fight.y - h * 70;
    ctx.fillStyle = `rgba(190, 230, 250, ${(1 - h) * 0.25})`;
    ctx.beginPath();
    ctx.arc(bx, by, 1 + (1 - h) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (tension > 0.72) {
    const a = (tension - 0.72) / 0.28;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 120, 90, ${a * 0.5})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(fight.x, fight.surfaceY, 26 + a * 18, 8 + a * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  void VIEW;
}
