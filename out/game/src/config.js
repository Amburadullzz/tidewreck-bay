// Tidewreck Bay — palette, tunables and the species tables per spot and time of day.
// Every colour, weight, price and reach in the game is declared here so the rest of the
// source only draws and simulates; nothing else invents a number.

export const VIEW = { w: 1280, h: 720, horizon: 286 };

// Where the scene sits on the canvas: the rod in hand, the water the bobber can reach,
// the boat, and the pier's deck line.
export const LAYOUT = {
  rodHand: { x: 302, y: 424 },
  castNear: { x: 668, y: 556 },
  castFar: { x: 1136, y: 350 },
  boat: { x: 214, y: 474 },
  pier: { deckY: 452, endX: 386 },
};

export const SIM = {
  step: 1 / 60,
  secondsPerMinute: 0.42,
  chargeUp: 1.05,
  chargeDown: 0.9,
  flightBase: 0.42,
  flightPower: 0.34,
  hookWindow: 0.45,
};

// Tension fight: reeling closes the distance and lifts tension, letting go cools the line
// but the fish runs. The red band snaps the line, the slack band loses the hook.
export const TUNING = {
  tensionStart: 0.32,
  redFrom: 0.84,
  snapAt: 1.0,
  green: [0.24, 0.62],
  reelRise: 0.26,
  reelRisePull: 0.32,
  cool: 0.55,
  reelClose: 0.36,
  reelClosePull: 0.15,
  runGain: 0.045,
  runGainPull: 0.1,
  slackAt: 0.1,
  slackSeconds: 1.7,
  surgeEvery: [1.4, 3.1],
};

export const PHASE_ORDER = ['dawn', 'day', 'dusk', 'night'];

export const PHASES = {
  dawn: {
    label: 'DAWN',
    sky: ['#151635', '#3c2a56', '#a9556e', '#f2a878'],
    sun: '#ffe7bd',
    glow: '#ff9d6b',
    water: ['#7d7392', '#3c3f63', '#131726'],
    glint: '#ffcf9f',
    haze: 'rgba(255, 178, 140, 0.22)',
    ink: '#f7edde',
    star: 0.18,
  },
  day: {
    label: 'DAY',
    sky: ['#1c5f9c', '#3f92c6', '#88c5e3', '#dceff7'],
    sun: '#fff8d8',
    glow: '#ffeaa8',
    water: ['#4d95aa', '#1f5f7c', '#0a2a3c'],
    glint: '#f4fbff',
    haze: 'rgba(220, 239, 247, 0.32)',
    ink: '#f2f7fa',
    star: 0,
  },
  dusk: {
    label: 'DUSK',
    sky: ['#191330', '#4a2350', '#a83a5e', '#ff8f5e'],
    sun: '#ffd28a',
    glow: '#ff7a45',
    water: ['#6d4261', '#33203f', '#110b1b'],
    glint: '#ffb37a',
    haze: 'rgba(255, 140, 100, 0.2)',
    ink: '#f9eadd',
    star: 0.08,
  },
  night: {
    label: 'NIGHT',
    sky: ['#04060f', '#081026', '#10203c', '#1c3552'],
    sun: '#e8eeff',
    glow: '#7fa8e0',
    water: ['#1d3552', '#0a1526', '#03060c'],
    glint: '#a8c8f0',
    haze: 'rgba(90, 130, 190, 0.16)',
    ink: '#e2ecf8',
    star: 1,
  },
};

export const SPOTS = [
  {
    name: 'THE PIER',
    tag: 'shallow pilings, easy bites',
    accent: '#e9a86a',
    wash: 'rgba(255, 170, 120, 0.05)',
    reach: 1,
  },
  {
    name: 'THE REEF',
    tag: 'coral shelf, mid water',
    accent: '#5fd0b0',
    wash: 'rgba(90, 220, 190, 0.055)',
    reach: 1,
  },
  {
    name: 'DEEP WATER',
    tag: 'the drop-off, heavy fish',
    accent: '#93a8ff',
    wash: 'rgba(120, 150, 255, 0.065)',
    reach: 1,
  },
];

export const RODS = [
  { name: 'Bamboo Rod', price: 0, reach: 1, line: 1, blurb: 'Short reach, thin line. It is what you have.' },
  { name: 'Fibreglass Rod', price: 60, reach: 1.17, line: 1.2, blurb: 'Casts past the shelf; the line takes more strain.' },
  { name: 'Carbon Rod', price: 190, reach: 1.36, line: 1.45, blurb: 'Reaches the drop-off and holds a running tuna.' },
];

export const LURES = [
  { name: 'Feather Rig', price: 0, reach: 1, rare: 0, blurb: 'Plain feathers. Common fish take it.' },
  { name: 'Glitter Spoon', price: 45, reach: 1.06, rare: 0.9, blurb: 'Flash in the water: rarer fish notice.' },
  { name: 'Deep Diver', price: 130, reach: 1.15, rare: 1.9, blurb: 'Sinks fast and fishes the deep column.' },
];

export const BAIT = { name: 'Bait tin', price: 9, count: 3, blurb: 'Three worms. Bites come twice as fast.' };

// The catch table. `minT` is how far a cast must reach (0 at the boat, 1 at the far marker)
// before the species can take the lure; `pull` is how hard it fights.
export const SPECIES = [
  // ---- The Pier: shallow, forgiving, cheap ----
  { id: 'sprat', name: 'Copper Sprat', spot: 0, phases: ['dawn', 'day', 'dusk'], minT: 0.05, kg: [0.18, 0.55], perKg: 9, pull: 0.22, weight: 1, shape: 'slender', back: '#b8763f', belly: '#f2ddbb', fin: '#8d4f2a', pattern: 'plain' },
  { id: 'bream', name: 'Dock Bream', spot: 0, phases: ['day', 'dusk'], minT: 0.18, kg: [0.6, 1.9], perKg: 7.5, pull: 0.38, weight: 0.9, shape: 'deep', back: '#6d7f52', belly: '#e9e3c2', fin: '#4a5a38', pattern: 'stripes' },
  { id: 'gurnard', name: 'Harbour Gurnard', spot: 0, phases: ['dawn', 'day'], minT: 0.3, kg: [0.4, 1.2], perKg: 11, pull: 0.34, weight: 0.7, shape: 'round', back: '#c65a45', belly: '#f6cbaa', fin: '#e07a5f', pattern: 'spots' },
  { id: 'sardine', name: 'Tin Sardine', spot: 0, phases: ['dawn', 'night'], minT: 0.1, kg: [0.1, 0.35], perKg: 6, pull: 0.18, weight: 1, shape: 'slender', back: '#7f93a8', belly: '#dde8f0', fin: '#5a6d80', pattern: 'plain' },
  { id: 'perch', name: 'Bell Perch', spot: 0, phases: ['dusk', 'night'], minT: 0.32, kg: [0.5, 1.4], perKg: 12, pull: 0.42, weight: 0.65, shape: 'deep', back: '#8a6bb0', belly: '#e5d8f2', fin: '#6a4f8c', pattern: 'bands' },
  { id: 'roach', name: 'Lantern Roach', spot: 0, phases: ['night'], minT: 0.22, kg: [0.2, 0.6], perKg: 16, pull: 0.26, weight: 0.55, shape: 'slender', back: '#2f4a63', belly: '#a6c8da', fin: '#244055', pattern: 'glow' },
  { id: 'gutter', name: 'Gutter Eel', spot: 0, phases: ['dusk', 'night'], minT: 0.4, kg: [1, 2.8], perKg: 10, pull: 0.55, weight: 0.5, shape: 'long', back: '#4a5b3a', belly: '#bccb9c', fin: '#35402a', pattern: 'plain' },

  // ---- The Reef: mid distance, brighter fish ----
  { id: 'snapper', name: 'Coral Snapper', spot: 1, phases: ['day', 'dusk'], minT: 0.28, kg: [1.2, 3.4], perKg: 14, pull: 0.5, weight: 0.85, shape: 'deep', back: '#d4645a', belly: '#f9dccb', fin: '#b04a44', pattern: 'spots' },
  { id: 'wrasse', name: 'Fanfin Wrasse', spot: 1, phases: ['day', 'dusk'], minT: 0.42, kg: [0.8, 2.2], perKg: 17, pull: 0.44, weight: 0.6, shape: 'deep', back: '#3f8f7a', belly: '#d1f0e4', fin: '#2f6f5f', pattern: 'stripes' },
  { id: 'piper', name: 'Reef Piper', spot: 1, phases: ['dawn', 'day'], minT: 0.2, kg: [0.3, 0.9], perKg: 9, pull: 0.28, weight: 1, shape: 'slender', back: '#4f7fa8', belly: '#d2e6f4', fin: '#3b5f80', pattern: 'plain' },
  { id: 'puffer', name: 'Prickle Puffer', spot: 1, phases: ['dusk', 'night'], minT: 0.5, kg: [0.9, 2.6], perKg: 19, pull: 0.6, weight: 0.5, shape: 'round', back: '#c9a24a', belly: '#f7e8c1', fin: '#a17d31', pattern: 'spots' },
  { id: 'drummer', name: 'Amber Drummer', spot: 1, phases: ['dusk'], minT: 0.55, kg: [1.8, 4.5], perKg: 13, pull: 0.62, weight: 0.55, shape: 'deep', back: '#b4762f', belly: '#f4d9a6', fin: '#8a5620', pattern: 'bands' },
  { id: 'glassfish', name: 'Night Glassfish', spot: 1, phases: ['night'], minT: 0.35, kg: [0.25, 0.7], perKg: 21, pull: 0.3, weight: 0.6, shape: 'slender', back: '#3a6a8a', belly: '#c4e8f4', fin: '#2a5068', pattern: 'glow' },
  { id: 'moray', name: 'Moray Widow', spot: 1, phases: ['night'], minT: 0.6, kg: [2.4, 6], perKg: 15, pull: 0.7, weight: 0.4, shape: 'long', back: '#2b2f4a', belly: '#727a9c', fin: '#1d2033', pattern: 'bands' },

  // ---- Deep Water: far casts, heavy money ----
  { id: 'cod', name: 'Abyss Cod', spot: 2, phases: ['night'], minT: 0.55, kg: [3, 8.5], perKg: 18, pull: 0.68, weight: 0.75, shape: 'deep', back: '#4b5f6e', belly: '#d2dfe8', fin: '#33424d', pattern: 'plain' },
  { id: 'marlin', name: 'Silver Marlin', spot: 2, phases: ['dawn', 'day'], minT: 0.7, kg: [6, 16], perKg: 22, pull: 0.9, weight: 0.35, shape: 'slender', back: '#2d5f8a', belly: '#ddeffb', fin: '#1f4568', pattern: 'plain', bill: true },
  { id: 'halibut', name: 'Ghost Halibut', spot: 2, phases: ['dusk', 'night'], minT: 0.62, kg: [4, 11], perKg: 20, pull: 0.75, weight: 0.45, shape: 'flat', back: '#7a8a92', belly: '#e8f0f4', fin: '#5c6a72', pattern: 'spots' },
  { id: 'lantern', name: 'Deep Lantern', spot: 2, phases: ['night'], minT: 0.75, kg: [2, 5.5], perKg: 26, pull: 0.72, weight: 0.35, shape: 'round', back: '#241f3a', belly: '#7f74b0', fin: '#191530', pattern: 'glow' },
  { id: 'grouper', name: 'Trench Grouper', spot: 2, phases: ['day', 'dusk'], minT: 0.66, kg: [5, 14], perKg: 17, pull: 0.85, weight: 0.45, shape: 'deep', back: '#5a4a3a', belly: '#cfc1aa', fin: '#3f3428', pattern: 'bands' },
  { id: 'tuna', name: 'Wire Tuna', spot: 2, phases: ['dawn', 'day'], minT: 0.58, kg: [4.5, 12], perKg: 19, pull: 0.88, weight: 0.5, shape: 'torpedo', back: '#35506b', belly: '#d1e2f0', fin: '#22374b', pattern: 'plain' },
  { id: 'gulper', name: 'Pale Gulper', spot: 2, phases: ['night'], minT: 0.8, kg: [3.5, 9], perKg: 24, pull: 0.78, weight: 0.3, shape: 'round', back: '#3d4b5c', belly: '#bccbd8', fin: '#2a3542', pattern: 'glow' },
];

export const SPECIES_BY_ID = new Map(SPECIES.map((s) => [s.id, s]));

export function phaseOf(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  if (m >= 300 && m < 480) return 'dawn';
  if (m >= 480 && m < 1020) return 'day';
  if (m >= 1020 && m < 1200) return 'dusk';
  return 'night';
}

export function speciesFor(spot, phase) {
  return SPECIES.filter((s) => s.spot === spot && s.phases.includes(phase));
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smooth(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

export function easeOut(t) {
  const c = clamp(t, 0, 1);
  return 1 - (1 - c) * (1 - c);
}

// Deterministic noise: the same index always gives the same fraction, so cosmetic motion
// (bubbles, shimmer, weed) never touches the run's random stream.
export function hash01(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  x -= Math.floor(x);
  return x;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function between(rng, lo, hi) {
  return lo + (hi - lo) * rng();
}

export function money(v) {
  return '$' + v.toFixed(2);
}

export function kg(v) {
  return v.toFixed(2) + ' kg';
}
