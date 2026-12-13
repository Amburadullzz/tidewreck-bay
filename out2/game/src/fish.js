// Fish: what swims under the float, how it reads the lure (approach, nibble, bite) and how
// every species is drawn — body, fins, tail, pattern and eye — from one shape vocabulary.

import { SPECIES, clamp, hash01, lerp, smooth } from './config.js';
import { speciesFor } from './config.js';
import { addRipple, drawSplash } from './water.js';
import { lureOf, note, phaseNow } from './state.js';

export function pickSpecies(state, t) {
  phaseNow(state);
  const pool = speciesFor(state.spot, state.phase).filter((s) => s.minT <= t + 0.001);
  const fallback = speciesFor(state.spot, state.phase);
  if (pool.length === 0) return fallback[0] ?? SPECIES[0];
  const rare = lureOf(state).rare;
  const weights = pool.map((s) => s.weight * (1 + rare * (1 - s.weight) * 1.6));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = state.rng() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollWeight(rng, species) {
  const [lo, hi] = species.kg;
  return lo + (hi - lo) * Math.pow(rng(), 1.7);
}

export function valueOf(species, kg) {
  return Math.round(kg * species.perKg * 100) / 100;
}

export function fishLength(species) {
  return 40 + Math.min(64, species.kg[1] * 5.2);
}

// ---- behaviour ----

export function startApproach(state) {
  const sp = pickSpecies(state, state.cast.t);
  const bob = state.bobber;
  const fromLeft = state.rng() < 0.5;
  const len = fishLength(sp);
  state.bite.species = sp;
  state.bite.shadow = {
    x: bob.x + (fromLeft ? -170 : 170),
    y: bob.y + 34 + state.rng() * 16,
    tx: bob.x + 10,
    ty: bob.y + 26,
    len,
    dir: fromLeft ? 1 : -1,
    t: 0,
    span: 1.1 + state.rng() * 1.3,
    wig: state.rng() * 6.28,
  };
  state.bite.stage = 'approach';
  state.bite.timer = 0;
}

export function updateWaiting(state, dt) {
  const bite = state.bite;
  const bob = state.bobber;
  if (!bob.inWater) return;

  // The float idles on the swell unless something is worrying it.
  const idle = Math.sin(state.time * 2.1) * 1.6 + Math.sin(state.time * 3.7) * 0.7;
  bob.dip = lerp(bob.dip, idle, Math.min(1, dt * 8));
  bob.plunge = Math.max(0, bob.plunge - dt * 1.6);

  if (state.mode === 'waiting') {
    if (bite.stage === 'wait') {
      bite.timer -= dt;
      if (bite.timer <= 0) startApproach(state);
      return;
    }

    if (bite.stage === 'approach' && bite.shadow) {
      const sh = bite.shadow;
      sh.t = clamp(sh.t + dt / sh.span, 0, 1);
      const k = smooth(sh.t);
      sh.x = lerp(sh.x, sh.tx, Math.min(1, dt * 3.4));
      sh.y = lerp(sh.y, sh.ty, Math.min(1, dt * 3.0)) + Math.sin(state.time * 3 + sh.wig) * 0.8;
      if (sh.t >= 1) {
        bite.stage = 'nibble';
        bite.nibbles = 1 + Math.floor(state.rng() * 3);
        bite.nibbleAt = 0.4 + state.rng() * 0.5;
        bite.timer = 0;
      }
      return;
    }

    if (bite.stage === 'nibble' && bite.shadow) {
      const sh = bite.shadow;
      sh.x = lerp(sh.x, sh.tx, Math.min(1, dt * 2.6));
      sh.y = lerp(sh.y, sh.ty, Math.min(1, dt * 2.4)) + Math.sin(state.time * 4.4 + sh.wig) * 1.2;
      bite.timer += dt;
      if (bite.nibbles > 0 && bite.timer >= bite.nibbleAt) {
        bite.nibbles -= 1;
        bite.nibbleAt = bite.timer + 0.34 + state.rng() * 0.62;
        bob.dip = 7;
        addRipple(bob.x, bob.y, 7, 0.7);
      }
      if (bite.nibbles === 0 && bite.timer > bite.nibbleAt + 0.15) {
        commitBite(state);
      }
    }
    return;
  }

  if (state.mode === 'bite') {
    bite.timer -= dt;
    bob.plunge = Math.min(1, bob.plunge + dt * 4);
    bob.dip = lerp(bob.dip, 16, Math.min(1, dt * 10));
    if (bite.timer <= 0) {
      missBite(state);
    }
  }
}

function commitBite(state) {
  const bob = state.bobber;
  state.mode = 'bite';
  state.bite.stage = 'bite';
  state.bite.timer = 0.45;
  bob.plunge = 1;
  addRipple(bob.x, bob.y, 14, 1);
  addRipple(bob.x, bob.y, 6, 0.8);
}

export function hookNow(state) {
  if (state.mode !== 'bite') return false;
  state.bite.hooked = true;
  return true;
}

export function spook(state) {
  const sh = state.bite.shadow;
  if (sh) sh.flee = true;
  state.bite.stage = 'none';
  state.bite.shadow = null;
  state.bobber.inWater = false;
  state.bobber.plunge = 0;
  state.mode = 'idle';
  note(state, 'Too early — the fish spooked and the water went quiet');
}

export function missBite(state) {
  state.bite.stage = 'none';
  state.bite.shadow = null;
  state.bobber.inWater = false;
  state.bobber.plunge = 0;
  state.mode = 'idle';
  note(state, 'Missed the bite — it took the bait and left');
}

export function drawFishShadow(ctx, state) {
  const sh = state.bite.shadow;
  if (!sh) return;
  const sp = state.bite.species;
  if (!sp) return;
  const deep = clamp((sh.y - 286) / 300, 0, 1);
  drawFish(ctx, sp, sh.x, sh.y, sh.len, {
    dir: sh.dir,
    alpha: 0.22 + (1 - deep) * 0.1,
    silhouette: true,
    angle: Math.sin(state.time * 2.2 + sh.wig) * 0.05,
  });

  // A soft glow of disturbed water around the shape.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(sh.x, sh.y, 2, sh.x, sh.y, sh.len * 0.9);
  g.addColorStop(0, 'rgba(160, 210, 235, 0.09)');
  g.addColorStop(1, 'rgba(160, 210, 235, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(sh.x, sh.y, sh.len * 0.9, sh.len * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The "!" over a committed bite: the one cue that has to read at a glance.
export function drawBiteCue(ctx, state) {
  if (state.mode !== 'bite') return;
  const bob = state.bobber;
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 18);
  const y = bob.y - 46;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 40px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = `rgba(8, 10, 16, ${0.55 * pulse})`;
  ctx.beginPath();
  ctx.arc(bob.x, y, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 226, 150, ${0.75 + 0.25 * pulse})`;
  ctx.fillText('!', bob.x, y + 14);
  ctx.font = '700 11px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255, 240, 214, 0.9)';
  ctx.fillText('CLICK', bob.x, y + 40);
  ctx.restore();
  drawSplash(ctx, bob.x, bob.y, 0.7, state.time);
}

// ---- drawing ----

function metrics(shape, len) {
  switch (shape) {
    case 'slender':
      return { h: len * 0.27, nose: 0.5, tailIn: 0.9, tailOut: 1.34, tailH: 0.5 };
    case 'torpedo':
      return { h: len * 0.3, nose: 0.5, tailIn: 0.9, tailOut: 1.36, tailH: 0.46 };
    case 'deep':
      return { h: len * 0.52, nose: 0.48, tailIn: 0.86, tailOut: 1.24, tailH: 0.42 };
    case 'round':
      return { h: len * 0.68, nose: 0.46, tailIn: 0.82, tailOut: 1.18, tailH: 0.36 };
    case 'flat':
      return { h: len * 0.46, nose: 0.5, tailIn: 0.88, tailOut: 1.3, tailH: 0.44 };
    case 'long':
    default:
      return { h: len * 0.17, nose: 0.5, tailIn: 0.9, tailOut: 1.4, tailH: 0.34 };
  }
}

function bodyPath(ctx, len, m) {
  const halfL = len * 0.5;
  const h = m.h * 0.5;
  ctx.beginPath();
  ctx.moveTo(-halfL, 0);
  ctx.bezierCurveTo(-halfL * 0.62, -h * 1.02, halfL * 0.28, -h, halfL * m.tailIn * 0.96, -h * 0.3);
  ctx.bezierCurveTo(halfL * m.tailIn * 1.02, -h * 0.14, halfL * m.tailIn * 1.02, h * 0.14, halfL * m.tailIn * 0.96, h * 0.3);
  ctx.bezierCurveTo(halfL * 0.28, h, -halfL * 0.62, h * 1.02, -halfL, 0);
  ctx.closePath();
}

function drawPattern(ctx, sp, len, m) {
  ctx.save();
  bodyPath(ctx, len, m);
  ctx.clip();
  const halfL = len * 0.5;
  const h = m.h * 0.5;
  if (sp.pattern === 'stripes') {
    ctx.strokeStyle = 'rgba(20, 30, 24, 0.3)';
    ctx.lineWidth = len * 0.035;
    for (let i = -2; i <= 2; i += 1) {
      const x = i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(x, -h);
      ctx.quadraticCurveTo(x + len * 0.03, 0, x, h);
      ctx.stroke();
    }
  } else if (sp.pattern === 'bands') {
    ctx.fillStyle = 'rgba(24, 18, 12, 0.24)';
    for (let i = -2; i <= 2; i += 2) {
      ctx.beginPath();
      ctx.ellipse(i * len * 0.15, 0, len * 0.045, h * 1.1, 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    for (let i = 0; i < 9; i += 1) {
      const px = (hash01(i * 4.1 + len) - 0.5) * len * 0.82;
      const py = (hash01(i * 7.3 + len) - 0.5) * h * 1.5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 246, 232, 0.24)' : 'rgba(24, 20, 16, 0.18)';
      ctx.beginPath();
      ctx.arc(px, py, len * (0.018 + hash01(i) * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    for (let i = 0; i < 7; i += 1) {
      const px = (hash01(i * 5.7 + len) - 0.5) * len * 0.8;
      const py = h * 0.35 + hash01(i * 2.9 + len) * h * 0.5;
      const g = ctx.createRadialGradient(px, py, 0, px, py, len * 0.09);
      g.addColorStop(0, 'rgba(190, 240, 255, 0.85)');
      g.addColorStop(1, 'rgba(120, 200, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, len * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A soft back-to-belly wash keeps the body from reading flat.
  const wash = ctx.createLinearGradient(0, -h, 0, h);
  wash.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
  wash.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
  wash.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
  ctx.fillStyle = wash;
  ctx.fillRect(-halfL, -h, len, h * 2);
  ctx.restore();
}

export function drawFish(ctx, sp, x, y, len, opts = {}) {
  const dir = opts.dir ?? 1;
  const alpha = opts.alpha ?? 1;
  const angle = opts.angle ?? 0;
  const m = metrics(sp.shape, len);
  const halfL = len * 0.5;
  const h = m.h * 0.5;
  const finColor = opts.silhouette ? 'rgba(6, 12, 20, 0.9)' : sp.fin;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(dir, 1);

  // Tail.
  ctx.fillStyle = finColor;
  ctx.beginPath();
  ctx.moveTo(halfL * m.tailIn * 0.96, 0);
  ctx.quadraticCurveTo(halfL * (m.tailOut - 0.1), -h * m.tailH, halfL * m.tailOut, -h * (m.tailH + 0.26));
  ctx.quadraticCurveTo(halfL * (m.tailOut - 0.06), 0, halfL * m.tailOut, h * (m.tailH + 0.26));
  ctx.quadraticCurveTo(halfL * (m.tailOut - 0.1), h * m.tailH, halfL * m.tailIn * 0.96, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-halfL * 0.34, -h * 0.86);
  ctx.quadraticCurveTo(-halfL * 0.02, -h * (sp.shape === 'round' ? 1.5 : 1.42), halfL * 0.34, -h * 0.82);
  ctx.quadraticCurveTo(halfL * 0.02, -h * 0.94, -halfL * 0.34, -h * 0.86);
  ctx.fill();

  // Belly fin.
  ctx.beginPath();
  ctx.moveTo(-halfL * 0.1, h * 0.78);
  ctx.quadraticCurveTo(halfL * 0.08, h * 1.28, halfL * 0.3, h * 0.7);
  ctx.quadraticCurveTo(halfL * 0.1, h * 0.86, -halfL * 0.1, h * 0.78);
  ctx.fill();

  // Body.
  if (opts.silhouette) {
    ctx.fillStyle = 'rgba(4, 10, 18, 0.92)';
    bodyPath(ctx, len, m);
    ctx.fill();
  } else {
    const grad = ctx.createLinearGradient(0, -h, 0, h);
    grad.addColorStop(0, sp.back);
    grad.addColorStop(0.52, sp.back);
    grad.addColorStop(0.68, sp.belly);
    grad.addColorStop(1, sp.belly);
    ctx.fillStyle = grad;
    bodyPath(ctx, len, m);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 16, 24, 0.35)';
    ctx.lineWidth = Math.max(0.8, len * 0.012);
    ctx.stroke();
    drawPattern(ctx, sp, len, m);
  }

  // Pectoral fin over the body.
  ctx.fillStyle = opts.silhouette ? 'rgba(4, 10, 18, 0.9)' : sp.fin;
  ctx.globalAlpha *= 0.85;
  ctx.beginPath();
  ctx.moveTo(-halfL * 0.02, h * 0.05);
  ctx.quadraticCurveTo(halfL * 0.2, h * 0.5, halfL * 0.3, h * 0.2);
  ctx.quadraticCurveTo(halfL * 0.14, h * 0.0, -halfL * 0.02, h * 0.05);
  ctx.fill();
  ctx.globalAlpha /= 0.85;

  if (!opts.silhouette) {
    // Gill line.
    ctx.strokeStyle = 'rgba(10, 16, 24, 0.3)';
    ctx.lineWidth = Math.max(0.8, len * 0.012);
    ctx.beginPath();
    ctx.moveTo(-halfL * 0.44, -h * 0.7);
    ctx.quadraticCurveTo(-halfL * 0.32, 0, -halfL * 0.44, h * 0.66);
    ctx.stroke();

    // Bill for the marlin.
    if (sp.bill) {
      ctx.fillStyle = sp.back;
      ctx.beginPath();
      ctx.moveTo(-halfL, -h * 0.1);
      ctx.lineTo(-halfL * 1.5, -h * 0.02);
      ctx.lineTo(-halfL, h * 0.14);
      ctx.closePath();
      ctx.fill();
    }

    // Eye: one clear dot on the head, a second high on a flatfish.
    const eyes = sp.shape === 'flat'
      ? [[-halfL * 0.55, -h * 0.3], [-halfL * 0.34, -h * 0.36]]
      : [[-halfL * 0.62, -h * 0.16]];
    for (const [ex, ey] of eyes) {
      ctx.fillStyle = 'rgba(250, 250, 245, 0.95)';
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(1.6, len * 0.05), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b1018';
      ctx.beginPath();
      ctx.arc(ex - len * 0.008, ey, Math.max(0.9, len * 0.026), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

// A fish on the line: drawn in the water, dimmed by depth, with the light catching its back.
export function drawHookedFish(ctx, state) {
  const fight = state.fight;
  if (!fight || !fight.species) return;
  const sp = fight.species;
  const len = fishLength(sp) * (1.15 + sp.pull * 0.5);
  const depth = clamp((fight.y - 286) / 320, 0, 1);
  const thrash = Math.sin(state.time * (6 + sp.pull * 6)) * (0.12 + fight.tension * 0.2);
  drawFish(ctx, sp, fight.x, fight.y, len, {
    dir: fight.dir,
    alpha: 0.42 + (1 - depth) * 0.22,
    angle: thrash * 0.5,
  });
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(fight.x, fight.y, 2, fight.x, fight.y, len * 0.85);
  g.addColorStop(0, `rgba(180, 225, 245, ${0.06 + fight.tension * 0.08})`);
  g.addColorStop(1, 'rgba(180, 225, 245, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(fight.x, fight.y, len * 0.85, len * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawSplash(ctx, fight.x, 300 + (fight.y - 286) * 0.02, 0.25 + fight.tension * 0.75, state.time);
}
