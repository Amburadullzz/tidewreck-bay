// The run: money, the day and its clock, the spot, the gear and the catch log.
// All of it is plain data so the shots can pose a frame by filling this object.

import { BAIT, LURES, PHASES, RODS, SPOTS, mulberry32, phaseOf } from './config.js';

export function createState(seed = 20261213) {
  return {
    screen: 'title',
    paused: false,
    overlay: null,
    ledgerTab: 'log',
    mode: 'idle',
    money: 0,
    day: 1,
    spot: 0,
    clock: 17 * 60 + 12,
    phase: 'dusk',
    catches: [],
    gear: { rod: 0, lure: 0, bait: 3 },
    cast: { power: 0, charging: false, t: 0, flight: 0, aim: 0, landing: null },
    bobber: { x: 0, y: 0, inWater: false, dip: 0, plunge: 0, vis: 0 },
    bite: { stage: 'none', timer: 0, nibbles: 0, nibbleAt: 0, shadow: null, species: null, hooked: false },
    fight: null,
    card: null,
    notice: { text: '', until: 0 },
    time: 0,
    rng: mulberry32(seed),
    input: { mx: 720, my: 400, down: false, inside: false },
    ui: { rects: [], hover: '' },
    stats: { casts: 0, landed: 0, lost: 0, best: 0 },
  };
}

export function rodOf(state) {
  return RODS[state.gear.rod] ?? RODS[0];
}

export function lureOf(state) {
  return LURES[state.gear.lure] ?? LURES[0];
}

export function reachFactor(state) {
  return rodOf(state).reach * lureOf(state).reach;
}

export function lineStrength(state) {
  return rodOf(state).line;
}

export function phaseNow(state) {
  state.phase = phaseOf(state.clock);
  return state.phase;
}

export function phaseLabel(state) {
  return (PHASES[state.phase] ?? PHASES.day).label;
}

export function advanceClock(state, dt) {
  state.clock += dt / 0.42;
  if (state.clock >= 1440) {
    state.clock -= 1440;
    state.day += 1;
    state.catches = [];
    state.stats.best = 0;
    note(state, 'A new day breaks over the bay');
  }
  phaseNow(state);
}

export function clockText(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = Math.floor(m % 60);
  return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

export function addCatch(state, catchRecord) {
  const entry = {
    species: catchRecord.species,
    name: catchRecord.species.name,
    kg: catchRecord.kg,
    value: catchRecord.value,
    clock: state.clock,
    day: state.day,
    spot: state.spot,
  };
  state.catches.push(entry);
  state.money += entry.value;
  state.stats.landed += 1;
  if (entry.kg > state.stats.best) state.stats.best = entry.kg;
  return entry;
}

export function dayWorth(state) {
  return state.catches.reduce((sum, c) => sum + c.value, 0);
}

export function dayWeight(state) {
  return state.catches.reduce((sum, c) => sum + c.kg, 0);
}

export function spend(state, amount) {
  if (state.money < amount) return false;
  state.money -= amount;
  return true;
}

export function note(state, text) {
  state.notice.text = text;
  state.notice.until = state.time + 2.6;
}

export function noticeText(state) {
  return state.time < state.notice.until ? state.notice.text : '';
}

export function buyRod(state) {
  const next = state.gear.rod + 1;
  if (next >= RODS.length) return 'Top rod already in the rack';
  const rod = RODS[next];
  if (!spend(state, rod.price)) return 'Not enough money for the ' + rod.name;
  state.gear.rod = next;
  return rod.name + ' bought';
}

export function buyLure(state) {
  const next = state.gear.lure + 1;
  if (next >= LURES.length) return 'Every lure in the box already';
  const lure = LURES[next];
  if (!spend(state, lure.price)) return 'Not enough money for the ' + lure.name;
  state.gear.lure = next;
  return lure.name + ' bought';
}

export function buyBait(state) {
  if (!spend(state, BAIT.price)) return 'Not enough money for a bait tin';
  state.gear.bait += BAIT.count;
  return 'Bait tin: ' + BAIT.count + ' worms';
}

export function useBait(state) {
  if (state.gear.bait > 0) {
    state.gear.bait -= 1;
    return true;
  }
  return false;
}

export function spotName(state) {
  return (SPOTS[state.spot] ?? SPOTS[0]).name;
}

export function resetDay(state) {
  state.clock = 5 * 60 + 20;
  phaseNow(state);
  state.catches = [];
  state.stats.best = 0;
  state.day += 1;
  state.mode = 'idle';
  state.card = null;
  state.fight = null;
  state.bobber.inWater = false;
  state.cast.charging = false;
  state.cast.power = 0;
  note(state, 'Day ' + state.day + ' — the bay is flat and the light is low');
}
