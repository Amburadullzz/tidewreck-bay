// The pier, the boat, the angler, the rod, the line and the float — all of it silhouette
// work over the water, with the rod bending and the line bowing to the tension.

import { LAYOUT, PHASES, clamp, lerp } from './config.js';

function phaseOfState(state) {
  return PHASES[state.phase] ?? PHASES.day;
}

// The rod tip in canvas space: the butt sits in the angler's hands, the tip swings with the
// cast power and is dragged down and back by the fish on the line.
export function rodTip(state) {
  const hand = LAYOUT.rodHand;
  const fight = state.fight;
  const tension = fight ? fight.tension : 0;
  const charge = state.cast.charging ? state.cast.power : 0;
  const bend = clamp(tension * 0.85 + charge * 0.25, 0, 1);
  const len = 176;
  const baseAngle = -0.86 + charge * 0.16 + bend * 0.42;
  const tipX = hand.x + Math.cos(baseAngle) * len * (1 - bend * 0.06);
  const tipY = hand.y + Math.sin(baseAngle) * len * (1 - bend * 0.06);
  return { x: tipX, y: tipY, angle: baseAngle, bend, hand };
}

export function drawPier(ctx, state) {
  const phase = phaseOfState(state);
  const { deckY, endX } = LAYOUT.pier;
  const dark = state.phase === 'night' ? '#05070d' : '#0b0f18';
  const edge = state.phase === 'night' ? '#121a26' : '#1b2433';

  // Posts first, standing in the water behind the deck.
  for (let i = 0; i < 7; i += 1) {
    const x = -10 + i * 62;
    const h = 58 + (i % 3) * 14;
    ctx.fillStyle = dark;
    ctx.fillRect(x, deckY - 6, 11, h + 40);
    ctx.fillStyle = edge;
    ctx.fillRect(x, deckY - 6, 3, h + 40);
  }

  // The deck: a slab with planks and a rail.
  const deck = ctx.createLinearGradient(0, deckY - 16, 0, deckY + 16);
  deck.addColorStop(0, edge);
  deck.addColorStop(0.5, dark);
  deck.addColorStop(1, '#04060b');
  ctx.fillStyle = deck;
  ctx.beginPath();
  ctx.moveTo(-20, deckY - 12);
  ctx.lineTo(endX, deckY - 4);
  ctx.lineTo(endX, deckY + 12);
  ctx.lineTo(-20, deckY + 22);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i += 1) {
    const x = -10 + i * 34;
    ctx.beginPath();
    ctx.moveTo(x, deckY - 10 + i * 0.6);
    ctx.lineTo(x, deckY + 20 - i * 0.4);
    ctx.stroke();
  }

  // Railing: two posts and a top rail running to the end of the pier.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-10, deckY - 66);
  ctx.lineTo(endX - 26, deckY - 48);
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    const x = 6 + i * 62;
    ctx.beginPath();
    ctx.moveTo(x, deckY - 62 + i * 2.6);
    ctx.lineTo(x, deckY - 8);
    ctx.stroke();
  }

  // A lamp on the last post: the pier's own light, warm at dusk and night.
  const lampX = endX - 30;
  const lampY = deckY - 52;
  const warm = state.phase === 'dusk' || state.phase === 'night';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lampX, deckY - 6);
  ctx.lineTo(lampX, lampY);
  ctx.stroke();
  if (warm) {
    const glow = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 74);
    glow.addColorStop(0, 'rgba(255, 214, 150, 0.5)');
    glow.addColorStop(0.4, 'rgba(255, 180, 110, 0.12)');
    glow.addColorStop(1, 'rgba(255, 170, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - 74, lampY - 74, 148, 148);
  }
  ctx.fillStyle = warm ? '#ffe0a8' : 'rgba(230, 236, 244, 0.55)';
  ctx.beginPath();
  ctx.arc(lampX, lampY, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Reflection: the pier's dark mass in the water, broken by the wave rows.
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = dark;
  for (let i = 0; i < 5; i += 1) {
    const y = deckY + 26 + i * 12;
    const wob = Math.sin(state.time * 1.6 + i) * 4;
    ctx.fillRect(-10 + wob, y, endX - 40, 5 - i * 0.6);
  }
  ctx.restore();

  if (warm) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i += 1) {
      const y = deckY + 30 + i * 16;
      const w = 30 - i * 6 + Math.sin(state.time * 2 + i) * 6;
      ctx.fillStyle = `rgba(255, 200, 130, ${0.16 - i * 0.03})`;
      ctx.beginPath();
      ctx.ellipse(lampX + Math.sin(state.time * 1.4 + i) * 5, y, w, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function hullPath(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y);
  ctx.quadraticCurveTo(x - w * 0.34, y + h, x, y + h);
  ctx.quadraticCurveTo(x + w * 0.34, y + h, x + w * 0.5, y);
  ctx.quadraticCurveTo(x, y - h * 0.24, x - w * 0.5, y);
  ctx.closePath();
}

export function drawBoat(ctx, state) {
  const { x, y } = LAYOUT.boat;
  const bob = Math.sin(state.time * 1.25) * 2.4;
  const roll = Math.sin(state.time * 1.1 + 0.7) * 0.03;
  const dark = state.phase === 'night' ? '#05080e' : '#0a0e17';
  const trim = state.phase === 'night' ? '#141d2a' : '#212c3c';

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(roll);

  // Hull.
  hullPath(ctx, 0, 0, 210, 46);
  const hull = ctx.createLinearGradient(0, -14, 0, 46);
  hull.addColorStop(0, trim);
  hull.addColorStop(0.55, dark);
  hull.addColorStop(1, '#03050a');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-104, -2);
  ctx.quadraticCurveTo(0, -16, 104, -2);
  ctx.stroke();

  // Thwart and a coil of rope.
  ctx.fillStyle = trim;
  ctx.fillRect(-46, -8, 84, 5);
  ctx.strokeStyle = 'rgba(210, 190, 160, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(52, 4, 11, 4, 0, 0, Math.PI * 2);
  ctx.stroke();

  // The angler: a seated silhouette, hat brim and a bent back.
  ctx.fillStyle = '#070a11';
  ctx.beginPath();
  ctx.moveTo(-30, -10);
  ctx.quadraticCurveTo(-40, -44, -16, -58);
  ctx.quadraticCurveTo(2, -66, 8, -48);
  ctx.quadraticCurveTo(12, -24, 2, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-4, -66, 13, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-4, -72, 22, 4.5, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // A lantern at the bow, warm on the water at dusk and night.
  const lit = state.phase === 'dusk' || state.phase === 'night';
  if (lit) {
    const lx = -78;
    const ly = -26;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 92);
    glow.addColorStop(0, 'rgba(255, 206, 140, 0.55)');
    glow.addColorStop(0.35, 'rgba(255, 170, 100, 0.14)');
    glow.addColorStop(1, 'rgba(255, 160, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 92, ly - 92, 184, 184);
    ctx.fillStyle = '#ffdca6';
    ctx.beginPath();
    ctx.arc(lx, ly, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Reflection of the hull under the boat.
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = dark;
  for (let i = 0; i < 4; i += 1) {
    const wob = Math.sin(state.time * 1.8 + i * 1.3) * 6;
    ctx.fillRect(x - 96 + wob, y + bob + 24 + i * 10, 192 - i * 16, 4 - i * 0.5);
  }
  ctx.restore();
}

export function drawRod(ctx, state) {
  const tip = rodTip(state);
  const hand = tip.hand;
  const bend = tip.bend;

  // The blank: a quadratic curve pulled toward the water by the load.
  const midX = lerp(hand.x, tip.x, 0.55);
  const midY = lerp(hand.y, tip.y, 0.55) + bend * 26;

  ctx.lineCap = 'round';
  ctx.strokeStyle = '#04070d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();

  ctx.strokeStyle = state.phase === 'night' ? '#3a4256' : '#5b4a36';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();

  // Reel seat and handle at the butt.
  ctx.fillStyle = '#0b0f18';
  ctx.beginPath();
  ctx.ellipse(hand.x - 6, hand.y + 4, 9, 5, tip.angle, 0, Math.PI * 2);
  ctx.fill();

  // A guide ring near the tip, and the thread leaving it.
  ctx.strokeStyle = 'rgba(230, 236, 245, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, 3.4, 0, Math.PI * 2);
  ctx.stroke();
  return tip;
}

// The line: a slack curve when the float sits, a hard bright thread when the fish pulls.
export function drawLine(ctx, state, tip) {
  const bob = state.bobber;
  if (!bob.inWater && state.mode !== 'flying') return;
  const fight = state.fight;
  const tension = fight ? fight.tension : 0;
  const taut = fight ? clamp(0.35 + tension * 0.9, 0, 1) : 0;

  const sag = (1 - taut) * (28 + Math.abs(bob.x - tip.x) * 0.06);
  const midX = lerp(tip.x, bob.x, 0.5);
  const midY = lerp(tip.y, bob.y, 0.5) + sag;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(10, 14, 22, ${0.35 + taut * 0.2})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, bob.x, bob.y);
  ctx.stroke();

  const phase = phaseOfState(state);
  ctx.strokeStyle = fight ? `rgba(255, 245, 225, ${0.5 + taut * 0.45})` : 'rgba(232, 240, 250, 0.55)';
  ctx.lineWidth = fight ? 1.6 : 1.2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, bob.x, bob.y);
  ctx.stroke();

  if (fight && tension > 0.55) {
    ctx.strokeStyle = `rgba(${Math.round(255)}, ${Math.round(210 - tension * 90)}, ${Math.round(150 - tension * 90)}, ${0.12 + tension * 0.2})`;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX, midY, bob.x, bob.y);
    ctx.stroke();
  }
  ctx.restore();
}

// The float: a carved wooden body with a red cap and a feather antenna.
export function drawBobber(ctx, state) {
  const bob = state.bobber;
  if (!bob.inWater) return;
  const dip = bob.dip;
  const y = bob.y + dip;

  ctx.save();
  ctx.translate(bob.x, y);

  // Ring under the float, always there so it reads as floating.
  ctx.strokeStyle = `rgba(235, 245, 255, ${0.18 + bob.plunge * 0.3})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 2, 16 + bob.plunge * 8, 5 + bob.plunge * 3, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Body.
  const body = ctx.createLinearGradient(0, -14, 0, 10);
  body.addColorStop(0, '#f6ecd6');
  body.addColorStop(0.55, '#e2d2ae');
  body.addColorStop(1, '#8d7752');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, -2, 7.5, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Red cap and a dark waterline.
  ctx.fillStyle = '#c2413a';
  ctx.beginPath();
  ctx.ellipse(0, -9, 6.4, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 22, 14, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-7, 1.5);
  ctx.quadraticCurveTo(0, 4.5, 7, 1.5);
  ctx.stroke();

  // Antenna with a scrap of feather.
  ctx.strokeStyle = 'rgba(250, 244, 230, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(1.6, -24 - bob.plunge * 2);
  ctx.stroke();
  ctx.fillStyle = '#e8b24a';
  ctx.beginPath();
  ctx.moveTo(1.6, -24);
  ctx.lineTo(8, -21);
  ctx.lineTo(2, -18.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  if (bob.plunge > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255, 245, 230, ${bob.plunge * 0.5})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(bob.x, bob.y + 3, 22 + bob.plunge * 26, 7 + bob.plunge * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
