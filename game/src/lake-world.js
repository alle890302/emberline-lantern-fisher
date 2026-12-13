// The lake world: one day's state — clock, coins, ledger, gear, swimming fish — and
// the rules that advance it. Cast/reel mechanics live in cast-and-reel.js; this file
// owns everything that persists between casts and everything the panels report.

import { DAY, FISHER, GOAL_SPECIES, SCENE, makeRng } from './config.js';
import { GEAR, SPECIES, SPOTS } from './species-catalog.js';

/** Phases of one cast: aim → flying → waiting → bite → reel → caught (then aim again). */
export const PHASE = {
  AIM: 'aim', FLYING: 'flying', WAITING: 'waiting',
  BITE: 'bite', REEL: 'reel', CAUGHT: 'caught',
};

export function createWorld(seed = 1) {
  const rng = makeRng(seed * 7919 + 13);
  const world = {
    rng,
    time: 0,                    // seconds since the day began (drives all animation)
    hour: DAY.startHour + 0.5,  // the day clock
    spotIndex: 1,               // start at the Reedbed, the prettiest water
    panelTab: 'log',            // 'log' | 'shop' | 'almanac'
    coins: 25,
    caughtCount: 0,
    speciesSeen: new Set(),
    catchLog: [],               // newest first: {species, weightKg, value, hour, sold}
    gearTier: { rod: 0, reel: 0, bait: 0, lantern: 0 },
    phase: PHASE.AIM,
    aimX: 660,                  // where the next cast is aimed (scene x)
    bobber: null,               // {x, y, vx, vy, landedAt}
    biteTimer: 0,               // seconds until the next bite while waiting
    biteWindow: 0,              // seconds left to strike once the bobber dips
    hooked: null,               // the fish on the line during REEL
    tension: 0,                 // 0..100
    reelProgress: 0,            // 0..100, fish distance closed
    strain: 0,                  // accumulated over-tension; snaps the line at 1
    lastCatch: null,            // catch card contents during CAUGHT
    message: 'Aim with the mouse, click to cast.',
    messageAt: 0,
    dayOver: false,
    won: false,
    swimmers: [],
    splashes: [],
    ripples: [],
  };
  seedSwimmers(world);
  return world;
}

/** The ambient fish drifting under the surface, re-rolled whenever the spot changes. */
export function seedSwimmers(world) {
  const local = SPECIES.filter((s) => s.spots.includes(world.spotIndex));
  world.swimmers = [];
  for (let i = 0; i < 9; i += 1) {
    const species = local[Math.floor(world.rng() * local.length)] || SPECIES[0];
    const depthBand = world.spotIndex === 2 ? [430, 720] : [390, 660];
    world.swimmers.push({
      species,
      x: 380 + world.rng() * 540,
      y: depthBand[0] + world.rng() * (depthBand[1] - depthBand[0]),
      dir: world.rng() < 0.5 ? -1 : 1,
      speed: 14 + world.rng() * 30,
      phase: world.rng() * Math.PI * 2,
      scale: 0.55 + world.rng() * 0.6,
    });
  }
}

/** Switch fishing spot (only between casts); the water and its fish change with you. */
export function changeSpot(world, spotIndex) {
  if (world.phase !== PHASE.AIM && world.phase !== PHASE.CAUGHT) return false;
  world.spotIndex = spotIndex;
  world.phase = PHASE.AIM;
  seedSwimmers(world);
  say(world, `${SPOTS[spotIndex].name} — ${SPOTS[spotIndex].blurb}`);
  return true;
}

export function say(world, text) {
  world.message = text;
  world.messageAt = world.time;
}

/** Coins the unsold catch would fetch right now — the shop's sell button label. */
export function unsoldValue(world) {
  return world.catchLog.filter((c) => !c.sold).reduce((sum, c) => sum + c.value, 0);
}

/** Sell every unsold fish; returns the coins earned (0 when the creel is empty). */
export function sellCatch(world) {
  const earned = unsoldValue(world);
  if (earned <= 0) return 0;
  for (const entry of world.catchLog) entry.sold = true;
  world.coins += earned;
  say(world, `Sold the day's catch for ${earned} coins.`);
  return earned;
}

/** Buy the next tier of a gear track; returns true when the purchase went through. */
export function buyGear(world, gearId) {
  const track = GEAR.find((g) => g.id === gearId);
  const tier = world.gearTier[gearId];
  if (!track || tier >= track.tiers.length - 1) return false;
  const cost = track.costs[tier + 1];
  if (world.coins < cost) {
    say(world, `${track.tiers[tier + 1]} costs ${cost} coins — sell fish first.`);
    return false;
  }
  world.coins -= cost;
  world.gearTier[gearId] = tier + 1;
  say(world, `${track.tiers[tier + 1]} equipped. ${track.effect}.`);
  return true;
}

/** Record a landed fish in the ledger: counter, species set, log, win check. */
export function recordCatch(world, caught) {
  const isNewSpecies = !world.speciesSeen.has(caught.species.id);
  world.speciesSeen.add(caught.species.id);
  world.caughtCount += 1;
  const entry = { ...caught, hour: world.hour, sold: false, isNewSpecies };
  world.catchLog.unshift(entry);
  world.lastCatch = entry;
  if (world.speciesSeen.size >= GOAL_SPECIES) world.won = true;
  return entry;
}

/** Advance the day clock, the swimmers and the water effects by dt seconds. */
export function advanceWorld(world, dt) {
  world.time += dt;
  if (!world.dayOver) {
    world.hour += dt / DAY.secondsPerHour;
    if (world.hour >= DAY.endHour) {
      world.hour = DAY.endHour;
      world.dayOver = true;
      say(world, world.won
        ? 'The ledger is full. The lantern burns gold tonight.'
        : 'Nightfall. The ledger closes — press R for a new day.');
    }
  }
  for (const fish of world.swimmers) {
    fish.x += fish.dir * fish.speed * dt;
    fish.phase += dt * 3;
    if (fish.x < 350) { fish.x = 350; fish.dir = 1; }
    if (fish.x > 935) { fish.x = 935; fish.dir = -1; }
  }
  world.splashes = world.splashes.filter((s) => (s.age += dt) < s.life);
  world.ripples = world.ripples.filter((r) => (r.age += dt) < r.life);
}

/** A burst of droplets where a fish thrashes or a bobber lands. */
export function splashAt(world, x, y, count, power) {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (world.rng() - 0.5) * 1.7;
    const speed = power * (0.4 + world.rng() * 0.9);
    world.splashes.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      age: 0, life: 0.45 + world.rng() * 0.4, r: 1.1 + world.rng() * 1.7,
    });
  }
  world.ripples.push({ x, y: SCENE.surfaceY + 4, age: 0, life: 1.6, maxR: 46 + power * 0.25 });
}

/** Where the rod tip sits once it bends under tension (shared by line + fisher art). */
export function rodTipUnderLoad(world) {
  const bend = world.phase === PHASE.REEL ? world.tension / 100 : 0;
  return { x: FISHER.rodTipX - bend * 30, y: FISHER.rodTipY + bend * 40 };
}
