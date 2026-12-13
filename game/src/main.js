// EMBERLINE — The Lantern Fisher. Entry point: canvas, fixed-step loop, day restart,
// and the ?shot= scenes the screenshots are taken from. All rules live in the
// lake-world / cast-and-reel modules; this file only wires them to the page.

import { STAGE, STEP } from './config.js';
import { advanceWorld, createWorld } from './lake-world.js';
import { advanceFishing } from './cast-and-reel.js';
import { drawLake } from './render-lake.js';
import { drawHud } from './render-hud.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 1;
const shotName = params.get('shot');

let world = createWorld(seed);
const staged = shotName ? stageShot(shotName, world) : false;

const input = createInput(canvas, world, {
  restartDay() {
    const fresh = createWorld(seed + Math.floor(Math.random() * 100000));
    Object.assign(world, fresh);
    status.textContent = 'A new day on Emberline Lake. Aim with the mouse, click to cast.';
  },
});

/** Fit the 1280x800 stage into the window, letterboxed, at device resolution. */
function resizeCanvas() {
  const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(STAGE.width * scale * dpr);
  canvas.height = Math.round(STAGE.height * scale * dpr);
  canvas.style.width = `${Math.round(STAGE.width * scale)}px`;
  canvas.style.height = `${Math.round(STAGE.height * scale)}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let lastTimestamp = performance.now();
let accumulator = 0;
let lastAnnounced = '';

function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    if (staged) {
      // Screenshot scenes: animate water and fish, freeze the rules and clock.
      const frozenHour = world.hour;
      advanceWorld(world, STEP);
      for (const drop of world.splashes) drop.age %= drop.life;
      for (const ripple of world.ripples) ripple.age %= ripple.life;
      world.hour = frozenHour;
      world.dayOver = false;
    } else {
      advanceWorld(world, STEP);
      advanceFishing(world, STEP, input.holding);
    }
    accumulator -= STEP;
  }

  ctx.setTransform(canvas.width / STAGE.width, 0, 0, canvas.height / STAGE.height, 0, 0);
  ctx.fillStyle = '#0c1226';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  drawLake(ctx, world);
  drawHud(ctx, world);

  if (world.message !== lastAnnounced) {
    lastAnnounced = world.message;
    status.textContent = world.message;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
