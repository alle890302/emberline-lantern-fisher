// Screenshot scenes behind ?shot=cover|reel|log|shop&seed=1. Each scene seeds the
// real game state — ledger entries through recordCatch, a hooked fish mid-fight,
// gear bought tiers — then freezes the rules so the frame is deterministic.
// The cover must show water, line, fish on the line, catch counter and log at once.

import { SCENE } from './config.js';
import { SPECIES } from './species-catalog.js';
import { PHASE, recordCatch, seedSwimmers, splashAt } from './lake-world.js';

function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

/** A believable dusk ledger: seven fish landed, five species in the book. */
function seedLedger(world) {
  const landed = [
    ['reed-perch', 0.62, 11], ['ember-minnow', 0.18, 5], ['dusk-trout', 0.94, 22],
    ['reed-perch', 0.44, 9], ['dusk-trout', 1.86, 41], ['lantern-goby', 0.31, 26],
    ['willow-pike', 2.47, 38],
  ];
  world.hour = 15.2;
  for (const [id, weightKg, value] of landed) {
    recordCatch(world, { species: speciesById(id), weightKg, value });
    world.hour += 0.42;
  }
  world.catchLog.slice(2).forEach((entry) => { entry.isNewSpecies = false; });
  world.catchLog[4].sold = true;
  world.catchLog[5].sold = true;
  world.coins = 118;
  world.gearTier = { rod: 1, reel: 1, bait: 1, lantern: 1 };
}

/** Stage the named scene on a fresh world; returns true when a shot was staged. */
export function stageShot(name, world) {
  if (!['cover', 'reel', 'log', 'shop'].includes(name)) return false;
  seedLedger(world);
  world.spotIndex = 1; // the Reedbed, cattails and all
  seedSwimmers(world);
  world.time = 42.6;

  if (name === 'cover') {
    // Mid-reel at dusk: a Dusk Trout thrashing at the surface, line taut,
    // tension in the green, ledger open beside the water.
    world.hour = 18.41;
    world.panelTab = 'log';
    world.phase = PHASE.REEL;
    world.tension = 58;
    world.reelProgress = 72;
    world.bobber = { x: 742, y: SCENE.surfaceY, targetX: 742 };
    world.hooked = {
      species: speciesById('dusk-trout'), weightKg: 2.31, value: 46,
      x: 548, y: SCENE.surfaceY + 12, fightPhase: 1.2, runTimer: 2, running: 0,
    };
    world.message = 'It runs — ease off… now wind, keep it in the green!';
    splashAt(world, 548, SCENE.surfaceY, 30, 210);
    splashAt(world, 488, SCENE.surfaceY, 12, 120);
  } else if (name === 'reel') {
    // The bite moment: bobber dipped, ring spreading, fish at the bait below.
    world.hour = 17.6;
    world.panelTab = 'log';
    world.phase = PHASE.BITE;
    world.biteWindow = 0.8;
    world.bobber = { x: 688, y: SCENE.surfaceY, targetX: 688 };
    world.message = 'The bobber dips — strike now!';
    // A Reed Perch circling the glow grub, nose to the bait.
    world.swimmers[0] = {
      species: speciesById('reed-perch'), x: 636, y: SCENE.surfaceY + 62,
      dir: 1, speed: 0, phase: 2.1, scale: 1.15,
    };
    world.swimmers[1] = {
      species: speciesById('lantern-goby'), x: 764, y: SCENE.surfaceY + 96,
      dir: -1, speed: 0, phase: 0.6, scale: 1.0,
    };
    splashAt(world, 688, SCENE.surfaceY, 10, 80);
  } else if (name === 'log') {
    // Catch card over the water, almanac beside it: five species filled in.
    world.hour = 18.9;
    world.panelTab = 'almanac';
    world.phase = PHASE.CAUGHT;
    world.lastCatch = world.catchLog[0];
    world.message = 'New species! Willow Pike joins the ledger.';
    splashAt(world, 392, SCENE.surfaceY, 20, 160);
  } else if (name === 'shop') {
    // Night water, lantern lit, shop open with gear tiers and sell prices.
    world.hour = 20.7;
    world.panelTab = 'shop';
    world.phase = PHASE.AIM;
    world.aimX = 700;
    world.coins = 164;
    world.message = 'Night fish bite for lantern light and ember moths.';
  }
  return true;
}
