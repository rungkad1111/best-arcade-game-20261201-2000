// NOVA HARVEST — Ride the Starwind: tuning, patterns, palette and names.
// One job: every number the simulation and the renderer agree on lives here,
// so a balance change is a one-line edit and the headless test reads the same
// values the browser game plays with.

export const STEP = 1 / 60;

// The playfield is the whole 1280x720 canvas; the HUD floats on top of it.
export const PLAY = { x: 0, y: 0, w: 1280, h: 720 };

// The Starskiff "Kite", flown by pilot NOVA.
export const SHIP = {
  speed: 320, // px per second, same-frame steering
  radius: 14,
  dashDistance: 420, // px covered by one dash burst
  dashTime: 0.18, // seconds a dash lasts
  dashCooldown: 2, // seconds before the next dash
  invulnTime: 1.2, // seconds of protection after a hull loss
};

// Sunmotes: the amber pickups the skiff harvests.
export const MOTE = {
  radius: 8,
  value: 10, // base points, multiplied by the combo
  magnetBase: 70, // px: motes nearer than this drift toward the skiff
  magnetPerCombo: 10, // px added per combo level
};

// Voidshards: the magenta hazards drifting through the Shattered Belt.
export const SHARD = {
  minRadius: 12,
  maxRadius: 20,
  baseSpeed: 90, // px per second at wave 1
  speedPerWave: 12, // px per second added per wave
  grazeBand: 26, // px of clearance that still counts as a graze
};

export const COMBO_MAX = 8;
export const GRAZE_POINTS = 25;
export const SMASH_POINTS = 50;
export const WAVE_CLEAR_POINTS = 100; // multiplied by the wave number
export const BREATHER_SECONDS = 1.5; // pause between waves
export const HITSTOP_FRAMES = 3; // frozen frames on a hull loss

// Named wave patterns, bannered at the start of every wave. Wave 5 and
// beyond stay SWARM: faster, denser, mixed.
export const PATTERNS = ['DRIFT', 'CROSS', 'SPIRAL', 'RAIN', 'SWARM'];
export function wavePattern(wave) {
  return PATTERNS[Math.min(Math.max(wave, 1), PATTERNS.length) - 1];
}

// Motes to harvest before the wave clears: 12 + 4 per wave.
export function waveQuota(wave) {
  return 12 + wave * 4;
}

export function shardSpeed(wave) {
  return SHARD.baseSpeed + wave * SHARD.speedPerWave;
}

export function magnetRadius(combo) {
  return MOTE.magnetBase + MOTE.magnetPerCombo * combo;
}

// Art direction: deep indigo space, amber sunmotes, magenta voidshards,
// teal nebula dust. Three colours, high contrast, readable at a glance.
export const PALETTE = {
  spaceTop: '#0b1030',
  spaceBottom: '#1a0b2e',
  amber: '#ffb347',
  amberBright: '#ffd97a',
  magenta: '#ff5df2',
  magentaDeep: '#c22bb8',
  teal: '#3fd8c2',
  white: '#f4f6ff',
  dim: '#8a93b8',
  panel: 'rgba(10, 14, 40, 0.72)',
  panelEdge: 'rgba(140, 160, 255, 0.35)',
};

export const NAMES = {
  game: 'NOVA HARVEST',
  tagline: 'Ride the Starwind',
  pilot: 'NOVA',
  ship: 'Starskiff "Kite"',
  pickup: 'sunmote',
  hazard: 'voidshard',
  sun: 'Emberstar',
  world: 'the Shattered Belt',
};
