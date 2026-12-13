// EMBERLINE — The Lantern Fisher. Every tuning number and layout anchor in one place.
// The playfield is a fixed 1280x800 logical stage; the renderer scales it to the window,
// so no rule depends on the screen size. The lake scene owns the left 960px, the ledger
// panel (catch log / shop / almanac) owns the right 320px and never covers the water.

export const STAGE = { width: 1280, height: 800 };
export const SCENE = { width: 960, hudHeight: 56, surfaceY: 338, dockY: 338 };
export const PANEL = { x: 960, width: 320 };

/** Fixed simulation step: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** The fisher stands on the dock; the rod tip is where every cast and line begins. */
export const FISHER = { x: 196, feetY: SCENE.dockY, rodTipX: 392, rodTipY: 176 };

/** One fishing day runs 06:00 to 22:00, one game hour every 40 real seconds. */
export const DAY = { startHour: 6, endHour: 22, secondsPerHour: 40 };

/** The one rule of the game, shown on the banner and the cover. */
export const GOAL_SPECIES = 12;
export const GOAL_BANNER = 'Fill the lantern ledger — 12 species before nightfall';

/** Tension lives 0..100; the green band is where line and fish both survive. */
export const TENSION = { greenLow: 34, greenHigh: 76, snapAt: 97, slackAt: 9 };

export const FONT = {
  title: '700 30px Georgia, "Times New Roman", serif',
  heading: '700 19px Georgia, "Times New Roman", serif',
  body: '600 15px system-ui, "Segoe UI", sans-serif',
  small: '600 13px system-ui, "Segoe UI", sans-serif',
  tiny: '600 11.5px system-ui, "Segoe UI", sans-serif',
  big: '800 44px Georgia, "Times New Roman", serif',
};

export const INK = {
  panel: 'rgba(16, 22, 38, 0.88)',
  panelEdge: 'rgba(255, 196, 110, 0.35)',
  parchment: '#f6e7c8',
  parchmentDim: '#cdbb96',
  ember: '#ffb454',
  emberHot: '#ff8a3d',
  good: '#7fe08a',
  bad: '#ff6b5e',
  coin: '#ffd94d',
};

/** Deterministic RNG (mulberry32) so ?seed= frames and species rolls repeat exactly. */
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Blend two #rrggbb colours; t=0 gives a, t=1 gives b. Used for the day palette. */
export function mixColour(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(t, 0, 1))));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

/** "18:24 · Dusk" style clock label for the HUD. */
export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  const phase = hour < 9 ? 'Dawn' : hour < 16 ? 'Day' : hour < 19.5 ? 'Dusk' : 'Night';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} · ${phase}`;
}
