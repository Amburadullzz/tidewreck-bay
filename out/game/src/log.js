// The ledger: the day's catch log and the chandlery on one page, plus the card a landed fish
// gets. Everything is drawn on the canvas, so it sits in the same frame as the water.

import { BAIT, LURES, RODS, VIEW, clamp, money } from './config.js';
import { buyBait, buyLure, buyRod, clockText, dayWeight, dayWorth, lureOf, note, rodOf } from './state.js';
import { drawFish } from './fish.js';

const INK = 'rgba(246, 240, 228, 0.95)';
const DIM = 'rgba(246, 240, 228, 0.5)';
const FAINT = 'rgba(246, 240, 228, 0.24)';
const GOLD = '#f0cf8a';
const GREEN = 'rgba(150, 226, 178, 0.95)';

function font(size, weight = 600) {
  return `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
}

function overlayBackdrop(ctx) {
  ctx.fillStyle = 'rgba(4, 7, 12, 0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function panel(ctx, x, y, w, h, alpha = 0.86) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, `rgba(16, 23, 34, ${alpha})`);
  g.addColorStop(1, `rgba(9, 13, 20, ${alpha})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(246, 240, 228, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(246, 240, 228, 0.06)';
  ctx.beginPath();
  ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 11);
  ctx.stroke();
}

function header(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = font(13, 800);
  ctx.fillText('TIDEWRECK BAY', 126, 100);
  ctx.fillStyle = FAINT;
  ctx.font = font(10, 600);
  ctx.fillText('LEDGER', 126, 116);

  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = font(13, 700);
  ctx.fillText(`DAY ${state.day}  ·  ${clockText(state.clock)}  ·  ${state.catches.length} FISH`, VIEW.w - 126, 100);
  ctx.fillStyle = FAINT;
  ctx.font = font(10, 700);
  ctx.fillText('ESC OR L TO CLOSE', VIEW.w - 126, 116);
}

function drawLogColumn(ctx, state) {
  const x = 126;
  const y = 148;
  const w = 588;
  const h = 452;

  ctx.textAlign = 'left';
  ctx.fillStyle = state.ledgerTab === 'log' ? INK : DIM;
  ctx.font = font(12, 800);
  ctx.fillText('CATCH LOG — TODAY', x, y - 12);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();

  // Column heads.
  ctx.fillStyle = FAINT;
  ctx.font = font(9, 700);
  ctx.fillText('TIME', x + 16, y + 22);
  ctx.fillText('SPECIES', x + 84, y + 22);
  ctx.textAlign = 'right';
  ctx.fillText('WEIGHT', x + 400, y + 22);
  ctx.fillText('VALUE', x + w - 16, y + 22);
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(246, 240, 228, 0.1)';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 30);
  ctx.lineTo(x + w - 14, y + 30);
  ctx.stroke();

  const rows = state.catches.slice(-9).reverse();
  if (rows.length === 0) {
    ctx.fillStyle = DIM;
    ctx.font = font(13, 600);
    ctx.fillText('Nothing in the log yet. Cast, hook, and land one.', x + 18, y + 74);
  }
  for (let i = 0; i < rows.length; i += 1) {
    const c = rows[i];
    const ry = y + 58 + i * 38;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
      ctx.fillRect(x + 10, ry - 20, w - 20, 32);
    }
    ctx.fillStyle = FAINT;
    ctx.font = font(11, 600);
    ctx.fillText(clockText(c.clock), x + 16, ry);
    ctx.fillStyle = INK;
    ctx.font = font(13, 700);
    ctx.fillText(c.name, x + 84, ry);
    ctx.fillStyle = DIM;
    ctx.font = font(11, 600);
    ctx.fillText(c.species.shape.toUpperCase(), x + 84 + ctx.measureText(c.name).width + 74, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(220, 232, 240, 0.88)';
    ctx.font = font(13, 600);
    ctx.fillText(c.kg.toFixed(2) + ' kg', x + 400, ry);
    ctx.fillStyle = GREEN;
    ctx.font = font(13, 700);
    ctx.fillText(money(c.value), x + w - 16, ry);
    ctx.textAlign = 'left';
  }

  // The day's tally, in the panel's own footer.
  const fy = y + h - 66;
  ctx.strokeStyle = 'rgba(246, 240, 228, 0.12)';
  ctx.beginPath();
  ctx.moveTo(x + 14, fy - 18);
  ctx.lineTo(x + w - 14, fy - 18);
  ctx.stroke();
  ctx.fillStyle = DIM;
  ctx.font = font(11, 700);
  ctx.fillText(`${state.catches.length} FISH  ·  ${dayWeight(state).toFixed(2)} KG`, x + 18, fy + 4);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.font = font(26, 800);
  ctx.fillText(money(dayWorth(state)), x + w - 18, fy + 10);
  ctx.textAlign = 'left';
  ctx.fillStyle = FAINT;
  ctx.font = font(9, 700);
  ctx.fillText('DAY TOTAL', x + w - 18 - ctx.measureText(money(dayWorth(state))).width - 12, fy + 8);
}

function buyButton(ctx, state, id, x, y, w, h, label, price, owned, affordable) {
  const hover = state.ui.hover === id;
  ctx.fillStyle = owned
    ? 'rgba(120, 200, 160, 0.12)'
    : affordable
      ? hover
        ? 'rgba(240, 207, 138, 0.26)'
        : 'rgba(240, 207, 138, 0.14)'
      : 'rgba(255, 255, 255, 0.04)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = owned
    ? 'rgba(120, 200, 160, 0.35)'
    : affordable
      ? 'rgba(240, 207, 138, 0.45)'
      : 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = font(10, 800);
  ctx.fillStyle = owned ? 'rgba(150, 226, 178, 0.9)' : affordable ? GOLD : 'rgba(246, 240, 228, 0.3)';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 4);
  ctx.textAlign = 'left';
  state.ui.rects.push({ id, x, y, w, h, kind: 'buy', price });
}

function drawShopColumn(ctx, state) {
  const x = 738;
  const y = 148;
  const w = 416;
  const h = 452;

  ctx.textAlign = 'left';
  ctx.fillStyle = state.ledgerTab === 'shop' ? INK : DIM;
  ctx.font = font(12, 800);
  ctx.fillText('CHANDLERY', x, y - 12);
  ctx.fillStyle = FAINT;
  ctx.font = font(10, 600);
  ctx.fillText('CLICK TO BUY', x + 108, y - 12);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();

  const sections = [
    { label: 'ROD', items: RODS, owned: state.gear.rod, id: 'rod', current: rodOf(state) },
    { label: 'LURE', items: LURES, owned: state.gear.lure, id: 'lure', current: lureOf(state) },
  ];

  let cursor = y + 18;
  for (const section of sections) {
    ctx.fillStyle = FAINT;
    ctx.font = font(9, 800);
    ctx.fillText(section.label, x + 16, cursor + 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(x + 16, cursor + 16, w - 32, 1);
    cursor += 26;
    for (let i = 0; i < section.items.length; i += 1) {
      const item = section.items[i];
      const owned = i <= section.owned;
      const next = i === section.owned + 1;
      ctx.fillStyle = owned ? INK : next ? 'rgba(246, 240, 228, 0.8)' : 'rgba(246, 240, 228, 0.34)';
      ctx.font = font(12, 700);
      ctx.fillText(item.name, x + 16, cursor + 12);
      ctx.fillStyle = FAINT;
      ctx.font = font(9, 600);
      ctx.fillText(item.blurb, x + 16, cursor + 26);
      if (owned) {
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(150, 226, 178, 0.8)';
        ctx.font = font(9, 800);
        ctx.fillText('OWNED', x + w - 16, cursor + 12);
        ctx.textAlign = 'left';
      } else {
        const afford = state.money >= item.price;
        buyButton(ctx, state, section.id + i, x + w - 100, cursor - 4, 84, 26, money(item.price), item.price, false, afford);
        if (!afford) {
          ctx.textAlign = 'right';
          ctx.fillStyle = 'rgba(240, 130, 110, 0.6)';
          ctx.font = font(8, 700);
          ctx.fillText('SHORT', x + w - 16, cursor + 34);
          ctx.textAlign = 'left';
        }
      }
      cursor += 46;
    }
    cursor += 8;
  }

  // Bait, sold by the tin.
  ctx.fillStyle = FAINT;
  ctx.font = font(9, 800);
  ctx.fillText('BAIT', x + 16, cursor + 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(x + 16, cursor + 16, w - 32, 1);
  cursor += 26;
  ctx.fillStyle = INK;
  ctx.font = font(12, 700);
  ctx.fillText(`${BAIT.name}  ×${state.gear.bait}`, x + 16, cursor + 12);
  ctx.fillStyle = FAINT;
  ctx.font = font(9, 600);
  ctx.fillText(BAIT.blurb, x + 16, cursor + 26);
  buyButton(ctx, state, 'bait', x + w - 100, cursor - 4, 84, 26, money(BAIT.price), BAIT.price, false, state.money >= BAIT.price);

  // The purse, at the foot of the page.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.beginPath();
  ctx.roundRect(x + 12, y + h - 60, w - 24, 46, 8);
  ctx.fill();
  ctx.fillStyle = DIM;
  ctx.font = font(10, 700);
  ctx.fillText('MONEY', x + 26, y + h - 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.font = font(20, 800);
  ctx.fillText(money(state.money), x + w - 26, y + h - 28);
  ctx.textAlign = 'left';
}

export function drawLedger(ctx, state) {
  overlayBackdrop(ctx);
  panel(ctx, 96, 62, 1088, 596, 0.9);
  header(ctx, state);
  drawLogColumn(ctx, state);
  drawShopColumn(ctx, state);

  // The close button, for the mouse.
  const bx = VIEW.w - 168;
  const by = 596;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.beginPath();
  ctx.roundRect(bx, by, 90, 32, 8);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = DIM;
  ctx.font = font(10, 800);
  ctx.fillText('CLOSE', bx + 45, by + 21);
  ctx.textAlign = 'left';
  state.ui.rects.push({ id: 'close', x: bx, y: by, w: 90, h: 32, kind: 'close' });
}

export function buyFromRects(state, id) {
  let message = '';
  if (id === 'bait') message = buyBait(state);
  else if (id.startsWith('rod')) message = buyRod(state);
  else if (id.startsWith('lure')) message = buyLure(state);
  if (message) note(state, message);
}

// The landing card: the catch counted, weighed and priced before it joins the log.
export function drawCatchCard(ctx, state) {
  const card = state.card;
  if (!card) return;
  const w = 520;
  const h = 328;
  const x = VIEW.w * 0.5 - w * 0.5;
  const y = 196;
  const age = clamp((state.time - card.at) / 0.22, 0, 1);
  const lift = (1 - age) * 18;

  ctx.save();
  ctx.globalAlpha = 0.35 + age * 0.65;
  overlayBackdrop(ctx);
  ctx.restore();

  ctx.save();
  ctx.translate(0, lift);
  panel(ctx, x, y, w, h, 0.94);

  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = font(11, 800);
  ctx.fillText('LANDED', VIEW.w * 0.5, y + 34);

  ctx.fillStyle = INK;
  ctx.font = font(26, 800);
  ctx.fillText(card.species.name, VIEW.w * 0.5, y + 66);

  // The fish itself, at the size of the catch.
  drawFish(ctx, card.species, VIEW.w * 0.5, y + 140, 150 + clamp(card.kg, 0, 16) * 3.6, {
    dir: 1,
    angle: -0.04,
  });

  // Weight and value, side by side under the fish.
  const colY = y + 236;
  ctx.fillStyle = DIM;
  ctx.font = font(10, 700);
  ctx.fillText('WEIGHT', VIEW.w * 0.5 - 96, colY);
  ctx.fillText('VALUE', VIEW.w * 0.5 + 96, colY);
  ctx.fillStyle = INK;
  ctx.font = font(22, 800);
  ctx.fillText(card.kg.toFixed(2) + ' kg', VIEW.w * 0.5 - 96, colY + 26);
  ctx.fillStyle = GREEN;
  ctx.fillText(money(card.value), VIEW.w * 0.5 + 96, colY + 26);

  if (card.record) {
    ctx.fillStyle = GOLD;
    ctx.font = font(10, 800);
    ctx.fillText('BEST OF THE DAY', VIEW.w * 0.5, colY + 48);
  }

  ctx.strokeStyle = 'rgba(246, 240, 228, 0.12)';
  ctx.beginPath();
  ctx.moveTo(x + 32, y + h - 46);
  ctx.lineTo(x + w - 32, y + h - 46);
  ctx.stroke();
  ctx.fillStyle = DIM;
  ctx.font = font(10, 700);
  ctx.fillText('CLICK OR ENTER TO CAST AGAIN', VIEW.w * 0.5, y + h - 20);
  ctx.restore();

  state.ui.rects.push({ id: 'card', x, y, w, h, kind: 'card' });
}
