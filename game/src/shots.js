// Deterministic screenshot poses. ?shot=cover|cast|log fills the run with a fixed frame and
// paints it once, so a headless capture gets a real render without waiting for a frame.

import { SPECIES_BY_ID, lerp, mulberry32 } from './config.js';
import { aimPoint, depthFor } from './cast.js';
import { fishLength, valueOf } from './fish.js';
import { phaseNow } from './state.js';
import { addRipple, clearRipples } from './water.js';

export function shotMode() {
  const query = new URLSearchParams(window.location.search);
  const mode = query.get('shot');
  return mode === 'cover' || mode === 'cast' || mode === 'log' ? mode : null;
}

function seedCatches(state, rows) {
  state.catches = rows.map(([id, kg, clock]) => {
    const species = SPECIES_BY_ID.get(id);
    return {
      species,
      name: species.name,
      kg,
      value: valueOf(species, kg),
      clock,
      day: 1,
      spot: species.spot,
    };
  });
}

function poseFight(state, id, kg, distance, tension) {
  const species = SPECIES_BY_ID.get(id);
  const t = 0.72;
  const landing = aimPoint(t);
  state.cast.t = t;
  state.cast.landing = landing;
  state.cast.depth = depthFor(t);
  state.cast.power = 0.78;
  const k = 1 - distance;
  const x = lerp(landing.x, 470, k);
  const surfaceY = lerp(landing.y, 528, k);
  state.fight = {
    species,
    kg,
    value: valueOf(species, kg),
    distance,
    tension,
    x,
    y: surfaceY + 48,
    surfaceY,
    dir: -1,
    surgeIn: 1.2,
    slack: 0,
    strain: 0,
    reeled: 0,
    runs: 4,
    len: fishLength(species),
  };
  state.bobber.x = x;
  state.bobber.y = surfaceY;
  state.bobber.inWater = true;
  state.bobber.plunge = 0.8;
  state.mode = 'fight';
  state.input.down = true;
  addRipple(x, surfaceY, 16, 0.9);
  addRipple(x - 40, surfaceY + 6, 8, 0.5);
}

export function applyShot(state, mode) {
  clearRipples();
  state.rng = mulberry32(9182736);
  state.screen = 'play';
  state.paused = false;
  state.overlay = null;
  state.card = null;
  state.day = 1;
  state.stats = { casts: 9, landed: 4, lost: 1, best: 9.4 };

  if (mode === 'cover') {
    state.spot = 2;
    state.clock = 18 * 60 + 44;
    phaseNow(state);
    state.money = 268.4;
    state.gear = { rod: 2, lure: 1, bait: 4 };
    seedCatches(state, [
      ['grouper', 9.4, 17 * 60 + 12],
      ['tuna', 7.8, 16 * 60 + 40],
      ['halibut', 5.2, 17 * 60 + 58],
    ]);
    poseFight(state, 'grouper', 9.4, 0.44, 0.9);
    state.notice.text = '';
    state.notice.until = 0;
  }

  if (mode === 'cast') {
    state.spot = 2;
    state.clock = 15 * 60 + 20;
    phaseNow(state);
    state.money = 186.4;
    state.gear = { rod: 1, lure: 1, bait: 5 };
    seedCatches(state, [
      ['marlin', 11.2, 11 * 60 + 20],
      ['snapper', 2.6, 12 * 60 + 5],
      ['bream', 1.4, 10 * 60 + 48],
      ['sprat', 0.42, 9 * 60 + 30],
    ]);
    state.mode = 'charging';
    state.cast.charging = true;
    state.cast.power = 0.76;
    state.cast.rise = true;
    state.bobber.inWater = false;
    state.fight = null;
    state.input.down = true;
  }

  if (mode === 'log') {
    state.spot = 1;
    state.clock = 21 * 60 + 38;
    phaseNow(state);
    state.money = 412.85;
    state.gear = { rod: 1, lure: 2, bait: 2 };
    seedCatches(state, [
      ['snapper', 2.4, 17 * 60 + 6],
      ['wrasse', 1.7, 17 * 60 + 41],
      ['puffer', 2.1, 18 * 60 + 12],
      ['moray', 4.8, 19 * 60 + 33],
      ['glassfish', 0.52, 20 * 60 + 4],
      ['piper', 0.7, 20 * 60 + 48],
      ['snapper', 3.1, 21 * 60 + 22],
    ]);
    state.mode = 'idle';
    state.fight = null;
    state.overlay = 'ledger';
    state.ledgerTab = 'shop';
    state.bobber.inWater = true;
    state.bobber.x = 912;
    state.bobber.y = 438;
    state.bobber.plunge = 0;
    state.cast.t = 0.52;
    state.cast.landing = aimPoint(0.52);
    state.notice.text = '';
    state.notice.until = 0;
    state.input.down = false;
  }

  state.time = 21.5;
  state.ui.hover = '';
}
