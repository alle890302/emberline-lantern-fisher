// Painting the lake: dusk sky, layered hills, a reflective surface and the
// cross-section of water below it, so the judge sees fish, weeds and depth —
// not a blue rectangle. The palette is a function of the day clock alone.

import { FISHER, FONT, INK, SCENE, clamp, lerp, mixColour } from './config.js';
import { PHASE, rodTipUnderLoad } from './lake-world.js';
import { castRange } from './cast-and-reel.js';
import { drawFish } from './fish-art.js';

// Keyframe palettes: dawn, noon, dusk, night. Interpolated by the clock.
const PALETTES = [
  { hour: 6, skyTop: '#5a6fae', skyLow: '#f2b183', hillFar: '#5d6f8e', hillNear: '#33455e',
    waterTop: '#3d7f8c', waterDeep: '#173f52', sun: '#ffd9a0', glow: 0.55 },
  { hour: 12, skyTop: '#4a90c4', skyLow: '#bfe3ee', hillFar: '#6f9a8a', hillNear: '#3d6a52',
    waterTop: '#35a0a8', waterDeep: '#14506a', sun: '#fff3c4', glow: 0.25 },
  { hour: 18.4, skyTop: '#3a3a6e', skyLow: '#ff9a5c', hillFar: '#4a4470', hillNear: '#26264a',
    waterTop: '#2e6a7e', waterDeep: '#10283e', sun: '#ffb454', glow: 0.9 },
  { hour: 22, skyTop: '#0c1226', skyLow: '#27335c', hillFar: '#1c2745', hillNear: '#10182e',
    waterTop: '#16384e', waterDeep: '#081826', sun: '#e8ecf4', glow: 1 },
];

/** The interpolated palette for a given hour of the day. */
export function paletteForHour(hour) {
  let a = PALETTES[0];
  let b = PALETTES[PALETTES.length - 1];
  for (let i = 0; i < PALETTES.length - 1; i += 1) {
    if (hour >= PALETTES[i].hour && hour <= PALETTES[i + 1].hour) {
      a = PALETTES[i]; b = PALETTES[i + 1]; break;
    }
  }
  const t = clamp((hour - a.hour) / Math.max(0.001, b.hour - a.hour), 0, 1);
  const out = { glow: lerp(a.glow, b.glow, t) };
  for (const key of ['skyTop', 'skyLow', 'hillFar', 'hillNear', 'waterTop', 'waterDeep', 'sun']) {
    out[key] = mixColour(a[key], b[key], t);
  }
  return out;
}

function hillPath(ctx, baseY, amp, seed, width) {
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= width; x += 24) {
    const y = baseY - amp * (0.55 + 0.45 * Math.sin(x * 0.006 + seed) * Math.cos(x * 0.0021 + seed * 2));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, SCENE.surfaceY);
  ctx.lineTo(0, SCENE.surfaceY);
  ctx.closePath();
}

/** Pine silhouettes along the near shore. */
function drawPines(ctx, colour, baseY, count, seed) {
  ctx.fillStyle = colour;
  for (let i = 0; i < count; i += 1) {
    const x = 24 + ((i * 173 + seed * 97) % 900);
    const h = 34 + ((i * 37 + seed * 13) % 30);
    const y = baseY - ((i * 53) % 26);
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x - h * 0.22, y - h * 0.35);
    ctx.lineTo(x - h * 0.10, y - h * 0.35);
    ctx.lineTo(x - h * 0.26, y);
    ctx.lineTo(x + h * 0.26, y);
    ctx.lineTo(x + h * 0.10, y - h * 0.35);
    ctx.lineTo(x + h * 0.22, y - h * 0.35);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSky(ctx, world, pal) {
  const { width } = SCENE;
  const sky = ctx.createLinearGradient(0, 56, 0, SCENE.surfaceY);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 56, width, SCENE.surfaceY - 56);

  // Stars fade in as the lantern glow takes over.
  if (pal.glow > 0.45) {
    ctx.fillStyle = `rgba(255,248,230,${(pal.glow - 0.45) * 1.4})`;
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 137 + 41) % width;
      const y = 66 + ((i * 89) % 190);
      ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }

  // Sun by day, moon by night: one body arcing across, colour from the palette.
  const dayT = clamp((world.hour - 6) / 16, 0, 1);
  const night = world.hour > 19.6;
  const sunX = night ? 792 : lerp(150, 830, dayT);
  const sunY = night ? 138 : SCENE.surfaceY - 36 - Math.sin(dayT * Math.PI) * 168;
  const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 130);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.25, 'rgba(255,180,84,0.35)');
  halo.addColorStop(1, 'rgba(255,180,84,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(sunX, sunY, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, night ? 21 : 27, 0, Math.PI * 2); ctx.fill();
  if (night) { // moon bite
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(sunX + 11, sunY - 6, 18, 0, Math.PI * 2); ctx.fill();
  }

  // Slow clouds, lit from below by the low sun.
  ctx.fillStyle = 'rgba(255,235,220,0.20)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 263 + world.time * (4 + i)) % 1100) - 70;
    const cy = 96 + i * 34;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Birds heading home at dusk.
  ctx.strokeStyle = 'rgba(20,24,44,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const bx = 560 + i * 46 + Math.sin(world.time * 0.4 + i) * 8;
    const by = 118 + i * 17 + Math.sin(world.time * 2.2 + i * 2) * 3;
    const flap = Math.sin(world.time * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }

  ctx.fillStyle = pal.hillFar;
  hillPath(ctx, SCENE.surfaceY - 44, 74, 1.7, width);
  ctx.fill();
  ctx.fillStyle = pal.hillNear;
  hillPath(ctx, SCENE.surfaceY - 6, 40, 4.2, width);
  ctx.fill();
  drawPines(ctx, pal.hillNear, SCENE.surfaceY - 2, 26, 3);
}

/** Weeds, rocks and the lake bed, shaped by the spot being fished. */
function drawLakeBed(ctx, world, pal) {
  const { width } = SCENE;
  const bedY = 800;
  // Rocks along the bed, bigger and darker in the Deep Hollow.
  const rockCount = world.spotIndex === 2 ? 9 : 6;
  for (let i = 0; i < rockCount; i += 1) {
    const x = 360 + ((i * 211 + world.spotIndex * 67) % 580);
    const w = 60 + ((i * 47) % 70);
    const h = 26 + ((i * 31) % 40) + (world.spotIndex === 2 ? 22 : 0);
    ctx.fillStyle = i % 2 ? '#22384a' : '#2a4356';
    ctx.beginPath();
    ctx.ellipse(x, bedY - h * 0.3, w / 2, h / 2, 0, Math.PI, 0);
    ctx.lineTo(x + w / 2, bedY);
    ctx.lineTo(x - w / 2, bedY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath();
    ctx.ellipse(x - w * 0.14, bedY - h * 0.62, w * 0.26, h * 0.16, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Swaying weed blades; the Reedbed is thick with them, up through the surface.
  const weedCount = world.spotIndex === 1 ? 30 : world.spotIndex === 0 ? 18 : 12;
  ctx.lineCap = 'round';
  for (let i = 0; i < weedCount; i += 1) {
    const x = 355 + (((i * 618 + world.spotIndex * 137) % 1000) / 1000) * 585;
    const tall = world.spotIndex === 1 && i % 4 === 0;
    const topY = tall ? SCENE.surfaceY - 66 - ((i * 29) % 40) : 800 - 90 - ((i * 61) % 170);
    const sway = Math.sin(world.time * 1.1 + i * 1.3) * 9;
    ctx.strokeStyle = i % 3 ? 'rgba(46,120,84,0.75)' : 'rgba(74,150,96,0.8)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, 800);
    ctx.quadraticCurveTo(x + sway * 0.4, (800 + topY) / 2, x + sway, topY);
    ctx.stroke();
    if (tall) { // cattail head above the surface
      ctx.fillStyle = '#6e4a2a';
      ctx.beginPath();
      ctx.ellipse(x + sway, topY - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Rising bubbles.
  ctx.strokeStyle = 'rgba(220,245,255,0.5)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 16; i += 1) {
    const x = 380 + ((i * 167) % 550);
    const rise = (world.time * (14 + (i % 5) * 5) + i * 97) % 420;
    const y = 790 - rise;
    if (y < SCENE.surfaceY + 12) continue;
    ctx.beginPath(); ctx.arc(x + Math.sin(world.time * 2 + i) * 4, y, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
  void pal;
}

function drawWater(ctx, world, pal) {
  const { width } = SCENE;
  const water = ctx.createLinearGradient(0, SCENE.surfaceY, 0, 800);
  water.addColorStop(0, pal.waterTop);
  water.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, SCENE.surfaceY, width, 800 - SCENE.surfaceY);

  // Sun glitter path on the surface, and light rays slanting into the depths.
  const dayT = clamp((world.hour - 6) / 16, 0, 1);
  const sunX = lerp(150, 830, dayT);
  ctx.save();
  // Wide, feathered god-rays: each band fades in from both edges (horizontal
  // gradient) at roughly half the old alpha, so they read as light in water
  // rather than hard-edged stripes painted over the swimmers.
  ctx.globalAlpha = 0.028 + pal.glow * 0.02;
  for (let i = 0; i < 4; i += 1) {
    const x = sunX - 150 + i * 82;
    const band = ctx.createLinearGradient(x - 70, 0, x + 90, 0);
    band.addColorStop(0, 'rgba(255,200,120,0)');
    band.addColorStop(0.5, pal.sun);
    band.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = band;
    ctx.beginPath();
    ctx.moveTo(x, SCENE.surfaceY);
    ctx.lineTo(x + 72, SCENE.surfaceY);
    ctx.lineTo(x - 34, 800);
    ctx.lineTo(x - 150, 800);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  drawLakeBed(ctx, world, pal);

  // Ambient swimmers, dimmer with depth so the hooked fish owns the frame.
  for (const fish of world.swimmers) {
    const depthFade = clamp(1.15 - (fish.y - SCENE.surfaceY) / 520, 0.45, 1);
    drawFish(ctx, fish.species, fish.x, fish.y + Math.sin(fish.phase) * 6,
      fish.species.size * fish.scale, fish.dir, fish.phase * 2.2,
      { alpha: depthFade * 0.92 });
  }

  // Surface skin: bright line, ripple strokes, sun sparkle.
  ctx.fillStyle = 'rgba(255,240,210,0.85)';
  ctx.fillRect(0, SCENE.surfaceY - 1.5, width, 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i += 1) {
    const x = ((i * 173 + world.time * 22) % (width + 80)) - 40;
    const y = SCENE.surfaceY + 7 + ((i * 41) % 30);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 16, y - 3, x + 34, y);
    ctx.stroke();
  }
  for (const ripple of world.ripples) {
    const t = ripple.age / ripple.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.maxR * t, ripple.maxR * t * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Dock, lantern post and the fisher silhouette with a bending rod. */
function drawDockAndFisher(ctx, world, pal) {
  const dockTop = SCENE.dockY;
  // Posts down into the water.
  ctx.fillStyle = '#3d2c1e';
  for (const px of [36, 150, 264, 336]) ctx.fillRect(px, dockTop, 12, 148);
  // Planks.
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = i % 2 ? '#6e4f30' : '#7d5a36';
    ctx.fillRect(8 + i * 40, dockTop - 12, 37, 12);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(8, dockTop - 2, 356, 3);
  // Creel basket beside the fisher.
  ctx.fillStyle = '#8a6a3e';
  ctx.beginPath();
  ctx.moveTo(96, dockTop - 12); ctx.lineTo(140, dockTop - 12);
  ctx.lineTo(133, dockTop - 44); ctx.lineTo(103, dockTop - 44);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5f4525'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(99 + i * 3, dockTop - 20 - i * 8);
    ctx.lineTo(137 - i * 3, dockTop - 20 - i * 8);
    ctx.stroke();
  }

  // Lantern post: the glow the whole game is named for.
  const lanternX = 300;
  const lanternY = dockTop - 118;
  ctx.strokeStyle = '#2c2016';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(lanternX, dockTop - 10); ctx.lineTo(lanternX, lanternY - 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lanternX, lanternY - 16); ctx.lineTo(lanternX - 20, lanternY - 16); ctx.stroke();
  const glowR = (86 + world.gearTier.lantern * 44) * (0.35 + pal.glow * 0.85);
  const glow = ctx.createRadialGradient(lanternX - 20, lanternY, 0, lanternX - 20, lanternY, glowR);
  glow.addColorStop(0, 'rgba(255,196,96,0.72)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lanternX - 20, lanternY, glowR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2016';
  ctx.fillRect(lanternX - 31, lanternY - 15, 22, 30);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(lanternX - 27, lanternY - 10, 14, 20);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(lanternX - 20, lanternY, 4.5, 0, Math.PI * 2); ctx.fill();

  // The fisher: hat, coat, boots, arm to the rod butt. A silhouette rimmed by dusk.
  const fx = FISHER.x;
  const fy = dockTop - 12;
  const lean = world.phase === PHASE.REEL ? -world.tension * 0.06 : 0;
  ctx.fillStyle = '#1d2438';
  ctx.strokeStyle = '#1d2438';
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(fx - 4, fy - 62); ctx.lineTo(fx - 14, fy - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 8, fy - 62); ctx.lineTo(fx + 24, fy - 4); ctx.stroke();
  ctx.fillRect(fx - 26, fy - 8, 24, 8);
  ctx.fillRect(fx + 14, fy - 8, 26, 8);
  // Coat body, leaning back against a running fish.
  ctx.beginPath();
  ctx.moveTo(fx - 17, fy - 58);
  ctx.quadraticCurveTo(fx - 20 + lean, fy - 118, fx - 6 + lean, fy - 136);
  ctx.lineTo(fx + 18 + lean, fy - 132);
  ctx.quadraticCurveTo(fx + 24, fy - 96, fx + 19, fy - 58);
  ctx.closePath(); ctx.fill();
  // Scarf in ember orange — the one warm note on the silhouette.
  ctx.fillStyle = INK.emberHot;
  ctx.beginPath();
  ctx.ellipse(fx + 6 + lean, fy - 130, 15, 6, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(fx - 4 + lean, fy - 128);
  ctx.quadraticCurveTo(fx - 26 + lean, fy - 112 + Math.sin(world.time * 2.4) * 3, fx - 30 + lean, fy - 92);
  ctx.lineTo(fx - 16 + lean, fy - 90);
  ctx.quadraticCurveTo(fx - 12 + lean, fy - 110, fx + 4 + lean, fy - 122);
  ctx.closePath(); ctx.fill();
  // Head and wide hat.
  ctx.fillStyle = '#2a3350';
  ctx.beginPath(); ctx.arc(fx + 7 + lean, fy - 146, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#141b2e';
  ctx.beginPath(); ctx.ellipse(fx + 7 + lean, fy - 154, 26, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(fx - 8 + lean, fy - 154);
  ctx.quadraticCurveTo(fx + 7 + lean, fy - 176, fx + 22 + lean, fy - 154);
  ctx.closePath(); ctx.fill();

  // Arms to the rod butt, then the rod itself, bending under load.
  const tip = rodTipUnderLoad(world);
  const butt = { x: fx + 34, y: fy - 104 };
  ctx.strokeStyle = '#1d2438';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(fx + 12 + lean, fy - 122); ctx.lineTo(butt.x, butt.y); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(fx + 10 + lean, fy - 114); ctx.lineTo(butt.x + 22, butt.y - 12); ctx.stroke();
  const bendMid = {
    x: (butt.x + tip.x) / 2 + 14,
    y: (butt.y + tip.y) / 2 - 16 + (world.phase === PHASE.REEL ? world.tension * 0.22 : 0),
  };
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(butt.x - 16, butt.y + 8);
  ctx.quadraticCurveTo(bendMid.x, bendMid.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,196,110,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(butt.x - 16, butt.y + 6);
  ctx.quadraticCurveTo(bendMid.x, bendMid.y - 2, tip.x, tip.y - 1);
  ctx.stroke();
  // Reel drum at the butt.
  ctx.fillStyle = '#8a6a3e';
  ctx.beginPath(); ctx.arc(butt.x + 4, butt.y + 9, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5f4525';
  ctx.beginPath(); ctx.arc(butt.x + 4, butt.y + 9, 3.4, 0, Math.PI * 2); ctx.fill();
  return tip;
}

/** The line from rod tip to bobber or hooked fish, sagging slack, straight taut. */
function drawLineAndBobber(ctx, world, tip) {
  const bobber = world.bobber;
  ctx.strokeStyle = 'rgba(255,250,235,0.92)';
  ctx.lineWidth = 1.8;

  if (world.phase === PHASE.AIM) {
    // Dotted cast preview arc to the aimed splash point.
    const range = castRange(world);
    const targetX = clamp(world.aimX, range.min, range.max);
    ctx.save();
    ctx.setLineDash([2, 9]);
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = 'rgba(255,217,138,0.85)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + targetX) / 2, tip.y - 150, targetX, SCENE.surfaceY);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,217,138,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(targetX, SCENE.surfaceY + 3, 20 + Math.sin(world.time * 3) * 3, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    // The bobber waits at the rod tip.
    drawBobber(ctx, tip.x + 4, tip.y + 16 + Math.sin(world.time * 2) * 2, 0);
    return;
  }

  if (world.phase === PHASE.REEL && world.hooked) {
    const fish = world.hooked;
    const mouthX = fish.x - fish.species.size * 0.60;
    // Match the jump-arc lift in drawHookedFish so the taut line stays
    // pinned to the mouth while the fish breaches.
    const jump = Math.max(0, Math.sin(world.time * 9 + fish.fightPhase));
    const mouthY = fish.y - 4 - jump * jump * 26;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = (100 - world.tension) * 0.35;
    ctx.quadraticCurveTo((tip.x + mouthX) / 2, (tip.y + mouthY) / 2 + sag, mouthX, mouthY);
    ctx.stroke();
    return;
  }

  if (!bobber) return;
  const dip = world.phase === PHASE.BITE ? 13 : Math.sin(world.time * 2.6) * 2.5;
  const bobY = world.phase === PHASE.FLYING ? bobber.y : SCENE.surfaceY + dip;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bobber.x) / 2, Math.min(tip.y, bobY) + 60, bobber.x, bobY - 8);
  ctx.stroke();
  if (world.phase !== PHASE.FLYING) {
    // Leader down to the bait, and the glow grub when bait is upgraded.
    ctx.strokeStyle = 'rgba(255,250,235,0.45)';
    ctx.beginPath(); ctx.moveTo(bobber.x, bobY); ctx.lineTo(bobber.x, bobY + 52); ctx.stroke();
    if (world.gearTier.bait > 0) {
      const glow = ctx.createRadialGradient(bobber.x, bobY + 54, 0, bobber.x, bobY + 54, 26);
      glow.addColorStop(0, 'rgba(255,217,77,0.8)');
      glow.addColorStop(1, 'rgba(255,217,77,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(bobber.x, bobY + 54, 26, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.ellipse(bobber.x, bobY + 55, 5, 7, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  drawBobber(ctx, bobber.x, bobY, dip);

  if (world.phase === PHASE.BITE) {
    // The bite reads instantly: expanding ring, dipped bobber, big "!".
    const pulse = (world.time * 2.4) % 1;
    ctx.strokeStyle = `rgba(255,180,84,${1 - pulse})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(bobber.x, SCENE.surfaceY + 4, 18 + pulse * 52, (18 + pulse * 52) * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = INK.ember;
    ctx.beginPath(); ctx.arc(bobber.x, SCENE.surfaceY - 72, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.font = FONT.big;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2a1808';
    ctx.fillText('!', bobber.x, SCENE.surfaceY - 57);
    ctx.font = FONT.body;
    ctx.fillStyle = INK.parchment;
    ctx.fillText('STRIKE!', bobber.x, SCENE.surfaceY - 26);
  }
}

/** Red-and-cream bobber with a stem; dips under when a fish takes the bait. */
function drawBobber(ctx, x, y, dip) {
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x, y + 4); ctx.stroke();
  ctx.fillStyle = '#e84a3a';
  ctx.beginPath(); ctx.arc(x, y, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f6e7c8';
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(x, y - 17, 3.4, 0, Math.PI * 2); ctx.fill();
  if (dip > 6) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, SCENE.surfaceY + 3, 15, 4, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

/** The hooked fish, thrashing half out of the water at the end of the line. */
function drawHookedFish(ctx, world) {
  if (world.phase !== PHASE.REEL || !world.hooked) return;
  const fish = world.hooked;
  const thrash = Math.sin(world.time * 9 + fish.fightPhase);
  // Jump arc: on the rising half of each thrash the fish leaves the water
  // along a shallow parabola (lift peaks mid-thrash, nose tipping over as it
  // falls), so a heavy fish visibly breaches instead of sliding at surface.
  const jump = Math.max(0, thrash);
  const lift = jump * jump * 26;
  const jumpTilt = thrash * 0.38 - jump * 0.18;
  // Faint droplet trail tracing the arc it just travelled.
  ctx.fillStyle = 'rgba(220,242,255,0.55)';
  for (let i = 1; i <= 5; i += 1) {
    const back = i / 5;
    ctx.beginPath();
    ctx.arc(fish.x + back * 46, fish.y - lift * (1 - back * back) + back * 14,
      2.6 - back * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFish(ctx, fish.species, fish.x, fish.y - lift, fish.species.size * 1.9, -1,
    world.time * 11, { tilt: jumpTilt });
  // Spray crown where it breaks the surface: bigger, varied droplets that
  // swell with the jump so the breach reads at cover-thumbnail size.
  ctx.fillStyle = 'rgba(240,250,255,0.92)';
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * Math.PI;
    const r = 30 + jump * 16 + Math.sin(world.time * 13 + i * 2.1) * 10;
    ctx.beginPath();
    ctx.arc(fish.x + Math.cos(a) * r * 1.55, SCENE.surfaceY - Math.sin(a) * r * 0.62,
      2.4 + (i % 4) * 0.7 + jump * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSplashes(ctx, world) {
  for (const drop of world.splashes) {
    const t = drop.age / drop.life;
    const x = drop.x + drop.vx * drop.age;
    const y = drop.y + drop.vy * drop.age + 520 * drop.age * drop.age;
    ctx.fillStyle = `rgba(235,248,255,${0.95 * (1 - t)})`;
    ctx.beginPath(); ctx.arc(x, y, drop.r, 0, Math.PI * 2); ctx.fill();
  }
}

/** Paint the whole lake scene (everything left of the ledger panel). */
export function drawLake(ctx, world) {
  const pal = paletteForHour(world.hour);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 56, SCENE.width, 800 - 56);
  ctx.clip();
  drawSky(ctx, world, pal);
  drawWater(ctx, world, pal);
  drawHookedFish(ctx, world);
  const tip = drawDockAndFisher(ctx, world, pal);
  drawLineAndBobber(ctx, world, tip);
  drawSplashes(ctx, world);
  // Vignette to seat the scene.
  const vig = ctx.createRadialGradient(480, 430, 340, 480, 430, 780);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,8,20,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 56, SCENE.width, 744);
  ctx.restore();
}
