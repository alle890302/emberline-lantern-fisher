// Mouse and keyboard: aim, cast, strike, hold-to-reel, spot and tab switching.
// Input only translates gestures into world actions; the rules live elsewhere.

import { SCENE, STAGE, clamp } from './config.js';
import { PHASE, buyGear, changeSpot, sellCatch } from './lake-world.js';
import { castLine, dismissCatch, strike } from './cast-and-reel.js';
import { buildHitboxes } from './render-hud.js';
import { playSound, unlockAudio } from './audio.js';

export function createInput(canvas, world, hooks) {
  const input = { holding: false };

  /** Convert a pointer event to logical stage coordinates. */
  function toStage(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * STAGE.width,
      y: (event.clientY - rect.top) / rect.height * STAGE.height,
    };
  }

  function hitAction(point) {
    for (const box of buildHitboxes(world)) {
      if (point.x >= box.x && point.x <= box.x + box.w
        && point.y >= box.y && point.y <= box.y + box.h) return box;
    }
    return null;
  }

  function runAction(box) {
    if (box.action === 'tab') { world.panelTab = box.tab; playSound('reel'); return true; }
    if (box.action === 'spot') return changeSpot(world, box.spot);
    if (box.action === 'sell') {
      if (sellCatch(world) > 0) playSound('coin');
      return true;
    }
    if (box.action === 'buy') {
      if (buyGear(world, box.gear)) playSound('coin');
      return true;
    }
    return false;
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = toStage(event);
    if (point.x < SCENE.width) world.aimX = clamp(point.x, 400, 940);
  });

  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const point = toStage(event);
    const box = hitAction(point);
    if (box && runAction(box)) return;
    if (point.x >= SCENE.width) return; // panel clicks never cast
    input.holding = true;
    if (world.phase === PHASE.AIM) castLine(world);
    else if (world.phase === PHASE.WAITING || world.phase === PHASE.BITE) strike(world);
    else if (world.phase === PHASE.CAUGHT) dismissCatch(world);
  });

  const release = () => { input.holding = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (event) => {
    unlockAudio();
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      input.holding = true;
      if (world.phase === PHASE.AIM) castLine(world);
      else if (world.phase === PHASE.WAITING || world.phase === PHASE.BITE) strike(world);
      else if (world.phase === PHASE.CAUGHT) dismissCatch(world);
    } else if (key >= '1' && key <= '3') {
      changeSpot(world, Number(key) - 1);
    } else if (key === 'l') world.panelTab = 'log';
    else if (key === 'b') world.panelTab = 'shop';
    else if (key === 'a') world.panelTab = 'almanac';
    else if (key === 's') { if (sellCatch(world) > 0) playSound('coin'); }
    else if (key === 'r') hooks.restartDay();
    else if (key === 'arrowleft') world.aimX = clamp(world.aimX - 26, 400, 940);
    else if (key === 'arrowright') world.aimX = clamp(world.aimX + 26, 400, 940);
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.key === 'Enter') input.holding = false;
  });

  return input;
}
