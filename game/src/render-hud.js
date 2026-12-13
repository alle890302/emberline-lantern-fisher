// The interface that stays out of the water: top HUD bar, goal banner, tension
// meter, spot pills, and the right-hand ledger panel with its three tabs —
// catch log, shop, species almanac. Layout and hitboxes share one source here.

import { FONT, GOAL_BANNER, GOAL_SPECIES, INK, PANEL, SCENE, clamp, clockLabel } from './config.js';
import { GEAR, RARITY_COLOUR, SPECIES, SPOTS } from './species-catalog.js';
import { PHASE, unsoldValue } from './lake-world.js';
import { tensionBand } from './cast-and-reel.js';
import { drawFish } from './fish-art.js';

export const TABS = [
  { id: 'log', label: 'Catch Log' },
  { id: 'shop', label: 'Shop' },
  { id: 'almanac', label: 'Almanac' },
];

const TAB_Y = 56;
const TAB_H = 42;

export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panelCard(ctx, x, y, w, h, fill = INK.panel) {
  roundedRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK.panelEdge;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

/** Clickable regions for the current frame; input.js hit-tests against these. */
export function buildHitboxes(world) {
  const boxes = [];
  TABS.forEach((tab, i) => {
    boxes.push({ x: PANEL.x + 10 + i * 102, y: TAB_Y + 6, w: 96, h: 32,
      action: 'tab', tab: tab.id });
  });
  SPOTS.forEach((spot, i) => {
    boxes.push({ x: 18 + i * 196, y: 744, w: 186, h: 42, action: 'spot', spot: i });
  });
  if (world.panelTab === 'log' || world.panelTab === 'shop') {
    boxes.push({ x: PANEL.x + 18, y: 716, w: PANEL.width - 36, h: 52, action: 'sell' });
  }
  if (world.panelTab === 'shop') {
    GEAR.forEach((track, i) => {
      boxes.push({ x: PANEL.x + 196, y: 196 + i * 122, w: 106, h: 44,
        action: 'buy', gear: track.id });
    });
  }
  return boxes;
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#10182c';
  ctx.fillRect(0, 0, 1280, 56);
  ctx.fillStyle = INK.ember;
  ctx.fillRect(0, 55, 1280, 1.6);

  ctx.textAlign = 'left';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillStyle = INK.parchment;
  ctx.fillText('EMBERLINE', 18, 30);
  ctx.font = FONT.tiny;
  ctx.fillStyle = INK.parchmentDim;
  ctx.fillText('THE LANTERN FISHER', 19, 47);

  // Stat chips: clock, coins, catch counter, species ledger.
  const chips = [
    { label: '☀ ' + clockLabel(world.hour), x: 252, w: 168 },
    { label: `● ${world.coins} coins`, x: 432, w: 132, colour: INK.coin },
    { label: `Caught ${world.caughtCount}`, x: 576, w: 124 },
    { label: `Species ${world.speciesSeen.size}/${GOAL_SPECIES}`, x: 712, w: 150,
      colour: world.won ? INK.good : INK.parchment },
  ];
  for (const chip of chips) {
    roundedRect(ctx, chip.x, 10, chip.w, 36, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,110,0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.font = FONT.body;
    ctx.fillStyle = chip.colour || INK.parchment;
    ctx.textAlign = 'center';
    ctx.fillText(chip.label, chip.x + chip.w / 2, 34);
  }
  // Day progress: dawn to nightfall as a thin ember line.
  const dayT = clamp((world.hour - 6) / 16, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(252, 50, 610, 3);
  ctx.fillStyle = INK.ember;
  ctx.fillRect(252, 50, 610 * dayT, 3);

  ctx.font = FONT.small;
  ctx.fillStyle = INK.parchmentDim;
  ctx.textAlign = 'right';
  ctx.fillText(SPOTS[world.spotIndex].name, 1258, 26);
  ctx.font = FONT.tiny;
  ctx.fillText(`depth ${SPOTS[world.spotIndex].depth}`, 1258, 44);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, world) {
  ctx.font = FONT.heading;
  const w = ctx.measureText(GOAL_BANNER).width + 44;
  const x = (SCENE.width - w) / 2;
  panelCard(ctx, x, 68, w, 38, 'rgba(24,20,38,0.82)');
  ctx.fillStyle = INK.ember;
  ctx.beginPath(); ctx.arc(x + 22, 87, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK.parchment;
  ctx.textAlign = 'center';
  ctx.fillText(GOAL_BANNER, SCENE.width / 2 + 8, 94);
  ctx.textAlign = 'left';
  void world;
}

/** Tension + reel-in meters: the read-the-fight instrument, big and legible. */
function drawTensionMeter(ctx, world) {
  if (world.phase !== PHASE.REEL || !world.hooked) return;
  const x = 452;
  const y = 118;
  const w = 472;
  panelCard(ctx, x, y, w, 92);
  const band = tensionBand(world);
  ctx.font = FONT.small;
  ctx.fillStyle = INK.parchmentDim;
  ctx.fillText('LINE TENSION — hold to reel, ease off when it runs', x + 16, y + 22);
  ctx.font = FONT.body;
  ctx.fillStyle = INK.parchment;
  ctx.textAlign = 'right';
  ctx.fillText(world.hooked.species.name, x + w - 16, y + 22);
  ctx.textAlign = 'left';

  const barX = x + 16;
  const barW = w - 32;
  const barY = y + 32;
  roundedRect(ctx, barX, barY, barW, 20, 6);
  ctx.fillStyle = '#2a3350';
  ctx.fill();
  // Green band, red danger past it, slack zone at the left.
  ctx.fillStyle = 'rgba(127,224,138,0.75)';
  ctx.fillRect(barX + barW * band.low / 100, barY + 2, barW * (band.high - band.low) / 100, 16);
  ctx.fillStyle = 'rgba(255,107,94,0.65)';
  ctx.fillRect(barX + barW * band.high / 100, barY + 2, barW * (100 - band.high) / 100, 16);
  ctx.fillStyle = 'rgba(110,201,255,0.5)';
  ctx.fillRect(barX + 2, barY + 2, barW * band.low / 100 - 2, 16);
  // Needle.
  const needleX = barX + barW * world.tension / 100;
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  ctx.moveTo(needleX, barY + 23);
  ctx.lineTo(needleX - 6, barY + 31);
  ctx.lineTo(needleX + 6, barY + 31);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(needleX - 1.6, barY - 3, 3.2, 26);
  if (world.strain > 0.35) {
    ctx.font = FONT.small;
    ctx.fillStyle = INK.bad;
    ctx.fillText('LINE STRAINING!', barX + barW * band.high / 100 - 6, barY + 16);
  }

  // Reel-in progress.
  ctx.font = FONT.tiny;
  ctx.fillStyle = INK.parchmentDim;
  ctx.fillText(`REEL-IN ${Math.round(world.reelProgress)}%`, barX, y + 72);
  roundedRect(ctx, barX + 92, y + 62, barW - 92, 11, 5);
  ctx.fillStyle = '#2a3350';
  ctx.fill();
  roundedRect(ctx, barX + 92, y + 62, (barW - 92) * world.reelProgress / 100, 11, 5);
  ctx.fillStyle = INK.ember;
  ctx.fill();
}

function drawSpotPills(ctx, world) {
  SPOTS.forEach((spot, i) => {
    const x = 18 + i * 196;
    const active = i === world.spotIndex;
    roundedRect(ctx, x, 744, 186, 42, 10);
    ctx.fillStyle = active ? 'rgba(255,138,61,0.92)' : 'rgba(16,22,38,0.85)';
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd98a' : INK.panelEdge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = FONT.body;
    ctx.fillStyle = active ? '#2a1808' : INK.parchment;
    ctx.fillText(`${i + 1} · ${spot.name}`, x + 93, 764);
    ctx.font = FONT.tiny;
    ctx.fillStyle = active ? '#5f3a14' : INK.parchmentDim;
    ctx.fillText(spot.depth, x + 93, 779);
  });
  ctx.textAlign = 'left';
  ctx.font = FONT.small;
  ctx.fillStyle = 'rgba(246,231,200,0.85)';
  ctx.fillText('Mouse aim · Click cast/strike · Hold reel', 628, 770);
}

function drawMessage(ctx, world) {
  if (!world.message) return;
  ctx.font = FONT.body;
  const w = ctx.measureText(world.message).width + 40;
  const x = (SCENE.width - w) / 2;
  panelCard(ctx, x, 694, w, 36, 'rgba(16,22,38,0.82)');
  ctx.fillStyle = INK.parchment;
  ctx.textAlign = 'center';
  ctx.fillText(world.message, SCENE.width / 2, 718);
  ctx.textAlign = 'left';
}

/** The catch card: species portrait, weight, value, new-species flare. */
function drawCatchCard(ctx, world) {
  if (world.phase !== PHASE.CAUGHT || !world.lastCatch) return;
  const entry = world.lastCatch;
  const x = 258;
  const y = 196;
  const w = 444;
  const h = 316;
  ctx.fillStyle = 'rgba(6,10,22,0.45)';
  ctx.fillRect(0, 56, SCENE.width, 744);
  panelCard(ctx, x, y, w, h, 'rgba(26,24,44,0.97)');
  ctx.strokeStyle = RARITY_COLOUR[entry.species.rarity];
  ctx.lineWidth = 2.4;
  roundedRect(ctx, x, y, w, h, 12);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = FONT.small;
  ctx.fillStyle = entry.isNewSpecies ? INK.ember : INK.parchmentDim;
  ctx.fillText(entry.isNewSpecies ? '★ NEW SPECIES FOR THE LEDGER ★' : 'CAUGHT!', x + w / 2, y + 36);

  // Portrait water.
  const grad = ctx.createLinearGradient(0, y + 52, 0, y + 196);
  grad.addColorStop(0, '#2e6a7e');
  grad.addColorStop(1, '#10283e');
  roundedRect(ctx, x + 26, y + 52, w - 52, 144, 10);
  ctx.fillStyle = grad;
  ctx.fill();
  drawFish(ctx, entry.species, x + w / 2, y + 124,
    Math.min(300, entry.species.size * 2.4), 1, world.time * 6);

  ctx.font = FONT.title;
  ctx.fillStyle = INK.parchment;
  ctx.fillText(entry.species.name, x + w / 2, y + 234);
  ctx.font = FONT.body;
  ctx.fillStyle = RARITY_COLOUR[entry.species.rarity];
  ctx.fillText(entry.species.rarity, x + w / 2 - 108, y + 262);
  ctx.fillStyle = INK.parchment;
  ctx.fillText(`${entry.weightKg.toFixed(2)} kg`, x + w / 2, y + 262);
  ctx.fillStyle = INK.coin;
  ctx.fillText(`${entry.value} coins`, x + w / 2 + 108, y + 262);
  ctx.font = FONT.small;
  ctx.fillStyle = INK.parchmentDim;
  ctx.fillText(`Ledger ${world.speciesSeen.size}/${GOAL_SPECIES} species · Caught ${world.caughtCount} today · click to cast again`,
    x + w / 2, y + 292);
  ctx.textAlign = 'left';
}

function drawTabs(ctx, world) {
  ctx.fillStyle = '#141c30';
  ctx.fillRect(PANEL.x, TAB_Y, PANEL.width, 800 - TAB_Y);
  ctx.fillStyle = 'rgba(255,196,110,0.35)';
  ctx.fillRect(PANEL.x, TAB_Y, 1.6, 800 - TAB_Y);
  TABS.forEach((tab, i) => {
    const x = PANEL.x + 10 + i * 102;
    const active = world.panelTab === tab.id;
    roundedRect(ctx, x, TAB_Y + 6, 96, 32, 9);
    ctx.fillStyle = active ? INK.emberHot : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.font = FONT.small;
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#2a1808' : INK.parchment;
    ctx.fillText(tab.label, x + 48, TAB_Y + 27);
  });
  ctx.textAlign = 'left';
}

function drawSellButton(ctx, world) {
  const value = unsoldValue(world);
  const x = PANEL.x + 18;
  roundedRect(ctx, x, 716, PANEL.width - 36, 52, 11);
  ctx.fillStyle = value > 0 ? '#2e7a3e' : 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = value > 0 ? '#7fe08a' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = value > 0 ? '#eaffea' : INK.parchmentDim;
  ctx.fillText(value > 0 ? `Sell catch · +${value} coins` : 'Creel empty — catch something',
    PANEL.x + PANEL.width / 2, 749);
  ctx.textAlign = 'left';
}

function drawLogTab(ctx, world) {
  const x = PANEL.x + 18;
  ctx.font = FONT.heading;
  ctx.fillStyle = INK.parchment;
  ctx.fillText("Today's catch", x, 132);
  ctx.font = FONT.small;
  ctx.fillStyle = INK.parchmentDim;
  ctx.fillText(`${world.caughtCount} landed · ${world.speciesSeen.size}/${GOAL_SPECIES} species · creel worth ${unsoldValue(world)}c`, x, 154);

  if (world.catchLog.length === 0) {
    ctx.font = FONT.body;
    ctx.fillStyle = INK.parchmentDim;
    ctx.fillText('Nothing yet. The first cast', x, 210);
    ctx.fillText('is the hardest to wait for.', x, 234);
  }
  world.catchLog.slice(0, 7).forEach((entry, i) => {
    const y = 168 + i * 76;
    panelCard(ctx, x, y, PANEL.width - 36, 66, i === 0 ? 'rgba(58,44,30,0.92)' : 'rgba(255,255,255,0.05)');
    drawFish(ctx, entry.species, x + 52, y + 34, 84, 1, world.time * 4 + i * 2,
      { alpha: entry.sold ? 0.45 : 1 });
    ctx.font = FONT.body;
    ctx.fillStyle = INK.parchment;
    ctx.fillText(entry.species.name, x + 108, y + 27);
    ctx.font = FONT.small;
    ctx.fillStyle = INK.parchmentDim;
    ctx.fillText(`${entry.weightKg.toFixed(2)} kg · ${clockLabel(entry.hour).split(' ·')[0]}`, x + 108, y + 48);
    ctx.font = FONT.body;
    ctx.fillStyle = entry.sold ? INK.parchmentDim : INK.coin;
    ctx.textAlign = 'right';
    ctx.fillText(entry.sold ? 'sold' : `${entry.value}c`, x + PANEL.width - 52, y + 36);
    ctx.textAlign = 'left';
    if (entry.isNewSpecies) {
      ctx.font = FONT.tiny;
      ctx.fillStyle = INK.ember;
      ctx.fillText('★ NEW', x + 108, y + 62);
    }
  });
  drawSellButton(ctx, world);
}

function drawShopTab(ctx, world) {
  const x = PANEL.x + 18;
  ctx.font = FONT.heading;
  ctx.fillStyle = INK.parchment;
  ctx.fillText('Lantern shop', x, 132);
  ctx.font = FONT.small;
  ctx.fillStyle = INK.parchmentDim;
  ctx.fillText(`You hold ${world.coins} coins · creel worth ${unsoldValue(world)}c`, x, 154);
  ctx.fillText('Gear changes cast, fight and night.', x, 174);

  GEAR.forEach((track, i) => {
    const y = 188 + i * 122;
    const tier = world.gearTier[track.id];
    const maxed = tier >= track.tiers.length - 1;
    panelCard(ctx, x, y, PANEL.width - 36, 112, 'rgba(255,255,255,0.05)');
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillStyle = INK.ember;
    ctx.fillText(track.icon, x + 16, y + 40);
    ctx.font = FONT.body;
    ctx.fillStyle = INK.parchment;
    ctx.fillText(track.name, x + 52, y + 32);
    ctx.font = FONT.small;
    ctx.fillStyle = INK.parchmentDim;
    ctx.fillText(track.tiers[tier], x + 52, y + 52);
    ctx.fillText(track.effect, x + 16, y + 96);
    // Tier pips.
    for (let p = 0; p < 3; p += 1) {
      ctx.beginPath();
      ctx.arc(x + 58 + p * 18, y + 68, 6, 0, Math.PI * 2);
      ctx.fillStyle = p <= tier ? INK.ember : 'rgba(255,255,255,0.18)';
      ctx.fill();
    }
    // Buy button for the next tier.
    const bx = PANEL.x + 196;
    const by = 196 + i * 122;
    const cost = maxed ? 0 : track.costs[tier + 1];
    const afford = !maxed && world.coins >= cost;
    roundedRect(ctx, bx, by, 106, 44, 9);
    ctx.fillStyle = maxed ? 'rgba(255,255,255,0.08)' : afford ? INK.emberHot : 'rgba(255,138,61,0.35)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = FONT.small;
    ctx.fillStyle = maxed ? INK.parchmentDim : '#2a1808';
    ctx.fillText(maxed ? 'BEST' : `Buy · ${cost}c`, bx + 53, by + 20);
    ctx.font = FONT.tiny;
    if (!maxed) ctx.fillText(track.tiers[tier + 1], bx + 53, by + 36);
    ctx.textAlign = 'left';
  });
  drawSellButton(ctx, world);
}

function drawAlmanacTab(ctx, world) {
  const x = PANEL.x + 14;
  ctx.font = FONT.heading;
  ctx.fillStyle = INK.parchment;
  ctx.fillText('Species almanac', x + 4, 132);
  ctx.font = FONT.small;
  ctx.fillStyle = INK.parchmentDim;
  ctx.fillText(`${world.speciesSeen.size} of ${GOAL_SPECIES} in the ledger`, x + 4, 154);

  SPECIES.forEach((species, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = x + col * 98;
    const cy = 168 + row * 132;
    const seen = world.speciesSeen.has(species.id);
    panelCard(ctx, cx, cy, 92, 122, seen ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.025)');
    if (seen) {
      ctx.strokeStyle = RARITY_COLOUR[species.rarity];
      ctx.lineWidth = 1.6;
      roundedRect(ctx, cx, cy, 92, 122, 12);
      ctx.stroke();
    }
    drawFish(ctx, species, cx + 46, cy + 42, 72, 1, world.time * 3 + i,
      { silhouette: !seen, alpha: seen ? 1 : 0.8 });
    ctx.textAlign = 'center';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = seen ? INK.parchment : INK.parchmentDim;
    const words = seen ? species.name.split(' ') : ['? ? ?'];
    words.forEach((word, wi) => ctx.fillText(word, cx + 46, cy + 84 + wi * 14));
    ctx.font = FONT.tiny;
    ctx.fillStyle = RARITY_COLOUR[species.rarity];
    ctx.fillText(seen ? species.rarity : 'undiscovered', cx + 46, cy + 114);
    ctx.textAlign = 'left';
  });
}

function drawDayOver(ctx, world) {
  if (!world.dayOver) return;
  ctx.fillStyle = 'rgba(6,10,22,0.55)';
  ctx.fillRect(0, 56, SCENE.width, 744);
  const x = 238;
  const y = 250;
  panelCard(ctx, x, y, 484, 230, 'rgba(26,24,44,0.97)');
  ctx.textAlign = 'center';
  ctx.font = FONT.title;
  ctx.fillStyle = INK.parchment;
  ctx.fillText(world.won ? 'The ledger is full!' : 'Nightfall on Emberline', 480, y + 58);
  ctx.font = FONT.body;
  ctx.fillStyle = INK.parchmentDim;
  ctx.fillText(`Caught ${world.caughtCount} fish · ${world.speciesSeen.size}/${GOAL_SPECIES} species · ${world.coins} coins`, 480, y + 98);
  ctx.fillText(world.won
    ? 'All twelve species, one lantern, one day. Beautifully fished.'
    : 'The lake keeps its secrets a little longer.', 480, y + 128);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = INK.ember;
  ctx.fillText('Press R for a new day', 480, y + 182);
  ctx.textAlign = 'left';
}

/** Paint every interface layer over the lake. */
export function drawHud(ctx, world) {
  drawBanner(ctx, world);
  drawTensionMeter(ctx, world);
  drawMessage(ctx, world);
  drawSpotPills(ctx, world);
  drawCatchCard(ctx, world);
  drawDayOver(ctx, world);
  drawTabs(ctx, world);
  if (world.panelTab === 'shop') drawShopTab(ctx, world);
  else if (world.panelTab === 'almanac') drawAlmanacTab(ctx, world);
  else drawLogTab(ctx, world);
  drawTopBar(ctx, world);
}
