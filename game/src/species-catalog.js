// The twelve original species of Emberline Lake, plus the three fishing spots and the
// shop's gear ladder. A species knows where it lives (spots), when it feeds (hours),
// how it is drawn (colours, pattern, body shape) and what the day's catch is worth.

export const SPOTS = [
  {
    id: 'shallows', name: 'The Shallows', depth: '0–3 m', tint: '#2e7f86',
    blurb: 'Sun-warmed gravel. Small fish, quick bites.',
    biteSeconds: [2.2, 4.5],
  },
  {
    id: 'reedbed', name: 'The Reedbed', depth: '2–6 m', tint: '#1f6a72',
    blurb: 'Reeds hide ambushers. Best at dawn and dusk.',
    biteSeconds: [3.0, 6.0],
  },
  {
    id: 'hollow', name: 'The Deep Hollow', depth: '6–14 m', tint: '#14455e',
    blurb: 'Cold dark water. Slow bites, heavy fish.',
    biteSeconds: [4.5, 8.5],
  },
];

// pattern: 'stripes' | 'spots' | 'band' | 'plain' | 'glow'
// shape: body height/length ratio and tail style, so silhouettes differ by species.
export const SPECIES = [
  { id: 'ember-minnow', name: 'Ember Minnow', rarity: 'Common', spots: [0, 1], hours: [6, 20],
    weightKg: [0.05, 0.3], value: 4, size: 34, shape: 0.30, pattern: 'band',
    body: '#e8a04c', belly: '#f7ddae', fin: '#c96f2e', mark: '#8a4a1d' },
  { id: 'pale-dace', name: 'Pale Dace', rarity: 'Common', spots: [0], hours: [6, 18],
    weightKg: [0.1, 0.5], value: 6, size: 42, shape: 0.32, pattern: 'plain',
    body: '#b9c9c4', belly: '#eef3ec', fin: '#7e979b', mark: '#5d7a80' },
  { id: 'reed-perch', name: 'Reed Perch', rarity: 'Common', spots: [0, 1], hours: [6, 21],
    weightKg: [0.2, 0.9], value: 10, size: 52, shape: 0.44, pattern: 'stripes',
    body: '#7fae4e', belly: '#e6e3ae', fin: '#d97b3f', mark: '#3f6128' },
  { id: 'copper-bream', name: 'Copper Bream', rarity: 'Common', spots: [0, 2], hours: [8, 20],
    weightKg: [0.4, 1.6], value: 14, size: 58, shape: 0.55, pattern: 'spots',
    body: '#c47b4a', belly: '#f0cf9e', fin: '#96522c', mark: '#7c3f1e' },
  { id: 'lantern-goby', name: 'Lantern Goby', rarity: 'Uncommon', spots: [1, 2], hours: [17, 22],
    weightKg: [0.1, 0.4], value: 22, size: 38, shape: 0.36, pattern: 'glow',
    body: '#4a5f8a', belly: '#93a7c9', fin: '#ffb454', mark: '#ffd94d' },
  { id: 'willow-pike', name: 'Willow Pike', rarity: 'Uncommon', spots: [1], hours: [6, 10],
    weightKg: [0.8, 3.2], value: 30, size: 88, shape: 0.24, pattern: 'spots',
    body: '#5d7a3a', belly: '#d8ddb0', fin: '#42591f', mark: '#e8e4b8' },
  { id: 'dusk-trout', name: 'Dusk Trout', rarity: 'Uncommon', spots: [1, 2], hours: [16, 21],
    weightKg: [0.5, 2.4], value: 34, size: 72, shape: 0.34, pattern: 'spots',
    body: '#8a6a8f', belly: '#e8c9c0', fin: '#5f4666', mark: '#ffb454' },
  { id: 'mirror-carp', name: 'Mirror Carp', rarity: 'Uncommon', spots: [0, 2], hours: [9, 19],
    weightKg: [1.2, 5.0], value: 38, size: 84, shape: 0.46, pattern: 'band',
    body: '#b08a3e', belly: '#ecd9a0', fin: '#7c5a24', mark: '#f7e8bb' },
  { id: 'silt-catfish', name: 'Silt Catfish', rarity: 'Rare', spots: [2], hours: [18, 22],
    weightKg: [1.5, 6.5], value: 55, size: 96, shape: 0.30, pattern: 'plain',
    body: '#5a5a6e', belly: '#a8a8b8', fin: '#3c3c4c', mark: '#2c2c38' },
  { id: 'glass-eel', name: 'Glass Eel', rarity: 'Rare', spots: [1, 2], hours: [19, 22],
    weightKg: [0.3, 1.1], value: 70, size: 104, shape: 0.16, pattern: 'glow',
    body: '#7fc9c4', belly: '#dff5ef', fin: '#4a9a94', mark: '#eafffb' },
  { id: 'kingfisher-bass', name: 'Kingfisher Bass', rarity: 'Rare', spots: [1], hours: [6, 9],
    weightKg: [1.0, 4.2], value: 80, size: 82, shape: 0.42, pattern: 'stripes',
    body: '#2e7f9e', belly: '#f2e3c2', fin: '#e8734a', mark: '#174a63' },
  { id: 'old-emberline', name: 'Old Emberline', rarity: 'Legendary', spots: [2], hours: [17, 22],
    weightKg: [6.0, 14.0], value: 240, size: 138, shape: 0.40, pattern: 'glow',
    body: '#8a3b2e', belly: '#f0b27a', fin: '#ff8a3d', mark: '#ffd94d' },
];

export const RARITY_COLOUR = {
  Common: '#b9c9c4', Uncommon: '#7fe08a', Rare: '#6ec9ff', Legendary: '#ffb454',
};

/**
 * Gear ladder: each track has 3 tiers. Rod lengthens the cast, reel widens the green
 * tension band, bait quickens bites and tempts rarer fish, lantern lights night water.
 */
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '⌒', tiers: ['Willow Switch', 'Split-Cane Rod', 'Emberglass Rod'],
    costs: [0, 60, 160], effect: 'Longer cast, farther spots' },
  { id: 'reel', name: 'Reel', icon: '◎', tiers: ['Hand Line', 'Brass Reel', 'Clockwork Reel'],
    costs: [0, 55, 150], effect: 'Wider green tension band' },
  { id: 'bait', name: 'Bait', icon: '✦', tiers: ['Bread Crumb', 'Glow Grub', 'Ember Moth'],
    costs: [0, 45, 130], effect: 'Faster bites, rarer fish' },
  { id: 'lantern', name: 'Lantern', icon: '☀', tiers: ['Candle Jar', 'Oil Lantern', 'Sun Lantern'],
    costs: [0, 50, 140], effect: 'Night fish bite; wider glow' },
];

/** Species that can bite at this spot and hour, weighted by rarity and bait tier. */
export function biteTable(spotIndex, hour, baitTier) {
  const rarityWeight = { Common: 10, Uncommon: 5, Rare: 2.2, Legendary: 0.55 };
  const table = [];
  for (const species of SPECIES) {
    if (!species.spots.includes(spotIndex)) continue;
    const [from, to] = species.hours;
    const feeding = hour >= from && hour <= to;
    let weight = rarityWeight[species.rarity] * (feeding ? 1 : 0.12);
    if (species.rarity !== 'Common') weight *= 1 + baitTier * 0.55;
    table.push({ species, weight });
  }
  return table;
}

/** Pick one species from a weighted bite table with the given rng. */
export function rollSpecies(table, rng) {
  const total = table.reduce((sum, row) => sum + row.weight, 0);
  let roll = rng() * total;
  for (const row of table) {
    roll -= row.weight;
    if (roll <= 0) return row.species;
  }
  return table[table.length - 1].species;
}

/** A caught fish's weight and coin value: heavier fish of a species are worth more. */
export function rollCatch(species, rng) {
  const [lo, hi] = species.weightKg;
  const weightKg = lo + (hi - lo) * Math.pow(rng(), 1.4);
  const value = Math.max(1, Math.round(species.value * (0.6 + (weightKg / hi) * 0.9)));
  return { species, weightKg, value };
}
