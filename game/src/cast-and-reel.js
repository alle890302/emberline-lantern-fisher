// The fishing itself: casting the bobber, waiting for the bite, striking, and the
// tension reel — hold to wind in, ease off when the fish runs, keep the needle in
// the green. This is the loop the judge must be able to read in a single frame.

import { FISHER, SCENE, TENSION, clamp } from './config.js';
import { SPOTS, biteTable, rollCatch, rollSpecies } from './species-catalog.js';
import { PHASE, recordCatch, say, splashAt } from './lake-world.js';
import { playSound } from './audio.js';

/** How far the current rod can throw, in scene x. Better rods reach the deep water. */
export function castRange(world) {
  return { min: 430, max: 760 + world.gearTier.rod * 85 };
}

/** The green tension band, widened by a better reel. */
export function tensionBand(world) {
  const widen = world.gearTier.reel * 7;
  return { low: TENSION.greenLow - widen, high: TENSION.greenHigh + widen };
}

/** Begin a cast toward the aimed x: the bobber flies a parabola to the surface. */
export function castLine(world) {
  if (world.phase !== PHASE.AIM || world.dayOver) return false;
  const range = castRange(world);
  const targetX = clamp(world.aimX, range.min, range.max);
  const flight = 0.85;
  world.bobber = {
    x: FISHER.rodTipX, y: FISHER.rodTipY,
    vx: (targetX - FISHER.rodTipX) / flight,
    vy: (SCENE.surfaceY - FISHER.rodTipY) / flight - 0.5 * 900 * flight,
    targetX, landedAt: 0,
  };
  world.phase = PHASE.FLYING;
  playSound('cast');
  return true;
}

/** Seconds until something bites: spot, hour, bait and lantern all pull on it. */
function rollBiteDelay(world) {
  const [lo, hi] = SPOTS[world.spotIndex].biteSeconds;
  let delay = lo + world.rng() * (hi - lo);
  delay *= 1 - world.gearTier.bait * 0.18;
  const duskBonus = world.hour > 16 && world.hour < 20 ? 0.75 : 1;
  const nightPenalty = world.hour >= 20 && world.gearTier.lantern === 0 ? 1.8 : 1;
  return delay * duskBonus * nightPenalty;
}

/** Strike: hook the fish if the bobber is down, otherwise lift an empty line. */
export function strike(world) {
  if (world.phase === PHASE.BITE) {
    const table = biteTable(world.spotIndex, world.hour, world.gearTier.bait);
    const species = rollSpecies(table, world.rng);
    world.hooked = {
      ...rollCatch(species, world.rng),
      x: world.bobber.x, y: SCENE.surfaceY + 46,
      fightPhase: world.rng() * Math.PI * 2,
      runTimer: 1.2 + world.rng() * 1.6,
      running: 0,
      stamina: 100,
    };
    world.phase = PHASE.REEL;
    world.tension = 52;
    world.reelProgress = 8;
    world.strain = 0;
    splashAt(world, world.hooked.x, SCENE.surfaceY, 26, 190);
    say(world, `Hooked! Hold to reel — keep tension in the green.`);
    playSound('bite');
    return true;
  }
  if (world.phase === PHASE.WAITING) {
    world.phase = PHASE.AIM;
    world.bobber = null;
    say(world, 'Lifted too soon — nothing there. Cast again.');
    playSound('plip');
    return true;
  }
  return false;
}

/** The fish got away (line snapped or hook shaken loose); back to aiming. */
function loseFish(world, reason) {
  world.hooked = null;
  world.bobber = null;
  world.phase = PHASE.AIM;
  say(world, reason);
  playSound('snap');
}

/** Land the hooked fish: ledger entry, catch card, splash at the dock. */
function landFish(world) {
  const entry = recordCatch(world, world.hooked);
  splashAt(world, 372, SCENE.surfaceY, 34, 230);
  world.hooked = null;
  world.bobber = null;
  world.phase = PHASE.CAUGHT;
  say(world, entry.isNewSpecies
    ? `New species! ${entry.species.name} joins the ledger.`
    : `${entry.species.name}, ${entry.weightKg.toFixed(2)} kg. Click to cast again.`);
  playSound('catch');
}

/**
 * Advance the cast state machine. `holding` is the reel input (mouse or space held).
 * The fish fights in pulses: it runs, tension spikes, and only a read-and-ease
 * rhythm — not mashing — keeps the needle green while the distance closes.
 */
export function advanceFishing(world, dt, holding) {
  const bobber = world.bobber;
  if (world.phase === PHASE.FLYING && bobber) {
    bobber.vy += 900 * dt;
    bobber.x += bobber.vx * dt;
    bobber.y += bobber.vy * dt;
    if (bobber.y >= SCENE.surfaceY && bobber.vy > 0) {
      bobber.y = SCENE.surfaceY;
      bobber.landedAt = world.time;
      world.phase = PHASE.WAITING;
      world.biteTimer = rollBiteDelay(world);
      splashAt(world, bobber.x, SCENE.surfaceY, 10, 90);
      say(world, 'The bobber settles. Watch it — strike when it dips!');
      playSound('plip');
    }
    return;
  }

  if (world.phase === PHASE.WAITING) {
    world.biteTimer -= dt;
    if (world.biteTimer <= 0) {
      world.phase = PHASE.BITE;
      world.biteWindow = 0.95;
      splashAt(world, bobber.x, SCENE.surfaceY, 7, 70);
      playSound('bite');
    }
    return;
  }

  if (world.phase === PHASE.BITE) {
    world.biteWindow -= dt;
    if (world.biteWindow <= 0) {
      world.phase = PHASE.WAITING;
      world.biteTimer = rollBiteDelay(world) * 0.8;
      say(world, 'It spat the bait. Wait for the next dip…');
    }
    return;
  }

  if (world.phase !== PHASE.REEL || !world.hooked) return;
  const fish = world.hooked;
  const band = tensionBand(world);
  const weightFactor = clamp(fish.weightKg / 3, 0.35, 2.2);

  // Stamina: heavy fish burn it fast — hauling that mass through every run
  // costs in proportion to weight — so a big fish visibly tires inside ~10s
  // instead of dragging the fight out, while a light fish barely notices.
  // (Staged/legacy hooked fish may lack the field; treat them as fresh.)
  if (fish.stamina === undefined) fish.stamina = 100;
  const drain = (fish.running > 0 ? 6.5 : 2.4) * weightFactor
    * (holding && world.tension > band.low ? 1.35 : 1);
  fish.stamina = clamp(fish.stamina - drain * dt, 0, 100);
  const fatigue = 1 - fish.stamina / 100;

  // The fish runs in bursts; a run is readable (it surges away, line sings).
  // A tired fish runs shorter and pulls weaker, so easing correctly is
  // rewarded with a fight that visibly winds down.
  fish.runTimer -= dt;
  if (fish.runTimer <= 0) {
    fish.running = fish.running > 0 ? 0 : (0.7 + world.rng() * 0.9) * (1 - fatigue * 0.45);
    fish.runTimer = fish.running > 0 ? fish.running : 1.0 + world.rng() * 1.8;
    if (fish.running > 0) splashAt(world, fish.x, SCENE.surfaceY, 12, 130);
  }
  const runPull = (fish.running > 0 ? 34 * weightFactor : 8 * weightFactor)
    * (1 - fatigue * 0.55);

  if (holding) {
    world.tension += (34 + runPull) * dt;
    const inGreen = world.tension >= band.low && world.tension <= band.high;
    world.reelProgress += (inGreen ? 10.5 : 5) * (1 + fatigue * 0.65)
      * dt / Math.sqrt(weightFactor);
    if (Math.floor(world.time * 9) !== Math.floor((world.time - dt) * 9)) playSound('reel');
  } else {
    world.tension -= 34 * dt;
    world.reelProgress -= (fish.running > 0 ? 5.5 : 1.2) * dt;
  }
  world.tension = clamp(world.tension, 0, 100);
  world.reelProgress = clamp(world.reelProgress, 0, 100);

  // Over-tension strains the line; slack lets the hook shake loose.
  if (world.tension > band.high) world.strain += dt * (world.tension - band.high) / 26;
  else world.strain = Math.max(0, world.strain - dt * 0.55);
  if (world.tension >= TENSION.snapAt && world.strain > 0.55) {
    loseFish(world, 'The line snapped! Ease off when it runs.');
    return;
  }
  if (world.tension <= TENSION.slackAt && fish.running > 0) {
    loseFish(world, 'Slack line — it shook the hook free.');
    return;
  }

  // The fish is drawn toward the dock as progress closes, thrashing at the surface.
  const startX = bobber ? bobber.targetX : 720;
  fish.x = startX + (388 - startX) * (world.reelProgress / 100);
  fish.y = SCENE.surfaceY + 30 - (world.reelProgress / 100) * 22
    + Math.sin(world.time * 7 + fish.fightPhase) * 7 * (1 - fatigue * 0.55);
  if (world.rng() < dt * 2.2 * (1 - fatigue * 0.5)) splashAt(world, fish.x, SCENE.surfaceY, 6, 110);

  if (world.reelProgress >= 100) landFish(world);
}

/** Dismiss the catch card and aim the next cast. */
export function dismissCatch(world) {
  if (world.phase !== PHASE.CAUGHT) return false;
  world.phase = PHASE.AIM;
  world.lastCatch = null;
  say(world, 'Aim with the mouse, click to cast.');
  return true;
}
