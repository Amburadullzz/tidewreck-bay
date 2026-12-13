// Mouse and keyboard: the whole game is one button and eight keys. Every press is routed by
// the mode the game is in, so a click never does two things at once.

import { VIEW, clamp } from './config.js';
import { releaseCast, startCharge } from './cast.js';
import { hookNow, spook } from './fish.js';
import { beginFight } from './fight.js';
import { buyFromRects } from './log.js';
import { note, resetDay, useBait } from './state.js';

function pointer(state, canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * VIEW.w;
  const y = ((event.clientY - rect.top) / Math.max(1, rect.height)) * VIEW.h;
  state.input.mx = clamp(x, 0, VIEW.w);
  state.input.my = clamp(y, 0, VIEW.h);
  state.input.inside = x >= 0 && x <= VIEW.w && y >= 0 && y <= VIEW.h;
  return { x: state.input.mx, y: state.input.my };
}

function rectAt(state, x, y) {
  const rects = state.ui.rects ?? [];
  for (let i = rects.length - 1; i >= 0; i -= 1) {
    const r = rects[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

function setSpot(state, index) {
  if (state.spot === index) return;
  if (state.mode === 'fight' || state.mode === 'charging' || state.mode === 'flying') return;
  state.spot = index;
  state.bobber.inWater = false;
  state.bite.stage = 'none';
  state.bite.shadow = null;
  state.mode = 'idle';
  note(state, 'Moved to ' + ['the pier', 'the reef', 'deep water'][index]);
}

export function attachInput(canvas, state, actions) {
  canvas.addEventListener('mousemove', (event) => {
    pointer(state, canvas, event);
    const hit = rectAt(state, state.input.mx, state.input.my);
    state.ui.hover = hit ? hit.id : '';
  });

  canvas.addEventListener('mouseleave', () => {
    state.ui.hover = '';
    state.input.inside = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    pointer(state, canvas, event);
    state.input.down = true;
    press(state, actions);
  });

  window.addEventListener('mouseup', (event) => {
    if (event.button !== 0) return;
    state.input.down = false;
    release(state);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (event.code === 'Space') event.preventDefault();
      return;
    }
    keyDown(state, actions, event);
  });

  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') {
      state.input.down = false;
      release(state);
      event.preventDefault();
    }
  });

  window.addEventListener('blur', () => {
    state.input.down = false;
    if (state.cast.charging) releaseCast(state);
  });
}

function press(state, actions) {
  if (state.screen === 'title') {
    actions.start();
    return;
  }
  if (state.overlay) {
    const hit = rectAt(state, state.input.mx, state.input.my);
    if (!hit) return;
    if (hit.kind === 'close' || hit.kind === 'card') {
      state.overlay = null;
      return;
    }
    if (hit.kind === 'buy') buyFromRects(state, hit.id);
    if (hit.kind === 'spot') setSpot(state, hit.value);
    return;
  }
  if (state.paused) {
    actions.resume();
    return;
  }

  const hit = rectAt(state, state.input.mx, state.input.my);
  if (hit && hit.kind === 'spot') {
    setSpot(state, hit.value);
    return;
  }

  if (state.mode === 'landed') {
    state.card = null;
    state.mode = 'idle';
    return;
  }

  if (state.mode === 'bite') {
    if (hookNow(state)) {
      beginFight(state, state.bite.species);
      state.input.down = true;
    }
    return;
  }

  if (state.mode === 'waiting') {
    spook(state);
    return;
  }

  if (state.mode === 'idle') {
    startCharge(state);
    return;
  }

  if (state.mode === 'fight') {
    state.input.down = true;
  }
}

function release(state) {
  if (state.cast.charging) {
    releaseCast(state);
    useBait(state);
  }
}

function keyDown(state, actions, event) {
  const code = event.code;

  if (state.screen === 'title') {
    if (code === 'Enter' || code === 'Space') {
      event.preventDefault();
      actions.start();
    }
    return;
  }

  if (code === 'Escape') {
    event.preventDefault();
    if (state.overlay) {
      state.overlay = null;
    } else {
      actions.togglePause();
    }
    return;
  }

  if (state.paused) {
    if (code === 'KeyR') actions.restartDay();
    return;
  }

  if (code === 'KeyB' || code === 'KeyL') {
    const tab = code === 'KeyB' ? 'shop' : 'log';
    if (state.overlay) {
      if (state.ledgerTab === tab) state.overlay = null;
      else state.ledgerTab = tab;
    } else {
      state.overlay = 'ledger';
      state.ledgerTab = tab;
    }
    return;
  }

  if (code === 'KeyR') {
    if (!state.overlay) actions.restartDay();
    return;
  }

  if (state.overlay) return;

  if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
    setSpot(state, Number(code.slice(-1)) - 1);
    return;
  }

  if (code === 'Space' || code === 'Enter') {
    event.preventDefault();
    if (state.mode === 'landed') {
      state.card = null;
      state.mode = 'idle';
      return;
    }
    if (state.mode === 'bite') {
      if (hookNow(state)) {
        beginFight(state, state.bite.species);
        state.input.down = true;
      }
      return;
    }
    if (state.mode === 'waiting') {
      spook(state);
      return;
    }
    if (state.mode === 'idle') {
      startCharge(state);
      state.input.down = true;
      return;
    }
    state.input.down = true;
  }
}
