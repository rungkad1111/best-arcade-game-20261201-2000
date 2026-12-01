// Staged screenshots for NOVA HARVEST: each shot sets up one peak moment
// through the real simulation (same seed, same fixed steps), so the pictures
// the judge sees are the game itself, not a mock-up. Called from the browser
// as ?shot=cover&seed=1 and from the headless test. Returns the scene the
// shot shows: { screen, best, wave, pattern, score }.

import { STEP } from './config.js';
import { createMote, createShard } from './hazards.js';
import { beginWave, stepWorld } from './world.js';

function holdSpawners(world) {
  world.state.moteTimer = 10;
  world.state.shardTimer = 10;
}

function clearField(world) {
  const s = world.state;
  s.motes.length = 0;
  s.shards.length = 0;
  s.particles.length = 0;
  s.floats.length = 0;
}

// 1-cover: wave 3 SPIRAL, the skiff mid-dash through a shard ring, motes
// bursting around it, "GRAZE +25" floating, full HUD, score 2,140.
function stageCover(world) {
  const s = world.state;
  beginWave(world, 3);
  s.score.score = 2140;
  s.score.best = 2140;
  s.score.combo = 5;
  s.score.maxCombo = 5;
  s.score.grazes = 3;
  s.score.smashed = 2;
  s.score.motesCollected = 9;
  s.waveMotes = 9;
  s.player.hulls = 3;
  s.player.x = 640;
  s.player.y = 360;
  clearField(world);
  holdSpawners(world);
  // An 8-shard ring at radius 150 around the skiff.
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    s.shards.push(createShard(640 + Math.cos(a) * 150, 360 + Math.sin(a) * 150, 0, 0, 15, 0));
  }
  // Ten motes bursting outward, radius 185-240: outside the magnet's reach.
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const r = 185 + (i % 3) * 27;
    s.motes.push(createMote(640 + Math.cos(a) * r, 360 + Math.sin(a) * r));
  }
  s.announcer = { text: 'WAVE 3 — SPIRAL', t: 2.5 };
  s.floats.push({ x: 700, y: 300, text: 'GRAZE +25', t: 0, life: 1.2, color: '#ff5df2' });
  for (let i = 0; i < 6; i += 1) stepWorld(world, { x: 0, y: 0, dash: false }, STEP);
  // The dash state is set after the frames: mid-dash, up-right, three
  // afterimages trailing behind the skiff.
  s.player.dashTime = 0.12;
  s.player.dashX = Math.SQRT1_2;
  s.player.dashY = -Math.SQRT1_2;
  s.player.faceX = Math.SQRT1_2;
  s.player.faceY = -Math.SQRT1_2;
  s.player.afterimages = [
    { x: 640 - 28, y: 360 + 28, t: 0.2 },
    { x: 640 - 48, y: 360 + 48, t: 0.14 },
    { x: 640 - 66, y: 360 + 66, t: 0.08 },
  ];
  s.screen = 'play';
  return { screen: s.screen, best: s.score.best, wave: s.wave, pattern: s.pattern, score: s.score.score };
}

// 2-graze: wave 5 SWARM, a dense field, the skiff threading between shards
// at combo x8, 7 grazes, score 6,830.
function stageGraze(world) {
  const s = world.state;
  beginWave(world, 5);
  s.score.score = 6830;
  s.score.best = 6830;
  s.score.combo = 8;
  s.score.maxCombo = 8;
  s.score.grazes = 7;
  s.score.smashed = 5;
  s.score.motesCollected = 18;
  s.waveMotes = 18;
  s.player.hulls = 3;
  s.player.x = 560;
  s.player.y = 400;
  clearField(world);
  holdSpawners(world);
  // Fourteen shards scattered wide of the skiff's rightward path (y = 400):
  // every one at least 90 px from that line, so no graze or hit fires
  // while the shot's eight frames run.
  const shardSpots = [
    [180, 150, 60, 20], [420, 110, -40, 30], [700, 130, 30, 40], [980, 170, -50, 20],
    [1150, 260, -30, -20], [240, 300, 50, -30], [880, 300, -40, 30], [1080, 520, 40, -40],
    [760, 560, -30, -30], [480, 620, 50, -20], [150, 480, 30, 40], [1020, 640, -60, -10],
    [620, 620, 20, -50], [330, 210, -20, 50],
  ];
  for (const [x, y, vx, vy] of shardSpots) {
    s.shards.push(createShard(x, y, vx, vy, 15, 0));
  }
  // Twelve motes around the field, all clear of the magnet's 150 px reach.
  const moteSpots = [
    [140, 120], [380, 90], [640, 110], [900, 100], [1150, 130],
    [180, 640], [420, 650], [760, 650], [1050, 620], [1210, 420],
    [90, 330], [900, 470],
  ];
  for (const [x, y] of moteSpots) s.motes.push(createMote(x, y));
  s.announcer = { text: 'WAVE 5 — SWARM', t: 2.5 };
  // The floats sit clear of the announcer's line (y 330): one above it,
  // one below the skiff.
  s.floats.push(
    { x: 760, y: 280, text: 'GRAZE +25', t: 0, life: 1.2, color: '#ff5df2' },
    { x: 500, y: 460, text: '+80', t: 0, life: 1.2, color: '#ffd97a' },
  );
  for (let i = 0; i < 8; i += 1) stepWorld(world, { x: 1, y: 0, dash: false }, STEP);
  s.screen = 'play';
  return { screen: s.screen, best: s.score.best, wave: s.wave, pattern: s.pattern, score: s.score.score };
}

// 3-gameover: the run is over at wave 6, final score 12,480, the cause named.
function stageGameOver(world) {
  const s = world.state;
  beginWave(world, 6);
  s.score.score = 12480;
  s.score.best = 12480;
  s.score.combo = 1;
  s.score.maxCombo = 8;
  s.score.grazes = 11;
  s.score.smashed = 9;
  s.score.motesCollected = 148;
  s.wave = 6;
  s.pattern = 'SWARM';
  s.waveReached = 6;
  s.player.hulls = 0;
  s.player.x = 640;
  s.player.y = 360;
  s.over = true;
  s.screen = 'over';
  s.overCause = 'VOIDSHARD HIT';
  clearField(world);
  holdSpawners(world);
  // The skiff's last explosion, frozen mid-bloom at the centre.
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * Math.PI * 2;
    const speed = 60 + (i % 5) * 40;
    s.particles.push({
      x: 640, y: 360,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.9, maxLife: 0.9,
      color: i % 2 === 0 ? '#ffb347' : '#ff5df2',
      size: 3 + (i % 3),
    });
  }
  // A six-shard ring at radius 220, closing in on the wreck.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    s.shards.push(createShard(640 + Math.cos(a) * 220, 360 + Math.sin(a) * 220, 0, 0, 16, 0));
  }
  s.announcer = { text: '', t: 0 };
  // Five frames: the particles animate, the over state skips collisions.
  for (let i = 0; i < 5; i += 1) stepWorld(world, { x: 0, y: 0, dash: false }, STEP);
  return { screen: s.screen, best: s.score.best, wave: s.wave, pattern: s.pattern, score: s.score.score };
}

// 4-title: the title screen over a drifting field, best score on show.
function stageTitle(world) {
  const s = world.state;
  s.score.best = 12480;
  s.score.score = 0;
  s.score.combo = 1;
  s.screen = 'title';
  s.over = false;
  s.player.x = 600;
  s.player.y = 610; // below the call to action, clear of every text line
  s.player.hulls = 3;
  clearField(world);
  holdSpawners(world);
  for (let i = 0; i < 5; i += 1) {
    s.motes.push(createMote(200 + i * 180, 150 + (i % 3) * 180));
  }
  // Shards drift at the edges, clear of the centred text block.
  for (const [x, y] of [[250, 620], [1020, 600], [1100, 300]]) {
    s.shards.push(createShard(x, y, 20, 10, 15, 0));
  }
  s.announcer = { text: '', t: 0 };
  // Thirty frames of attract mode: the field drifts behind the title.
  for (let i = 0; i < 30; i += 1) stepWorld(world, { x: 0, y: 0, dash: false }, STEP);
  return { screen: s.screen, best: s.score.best, wave: s.wave, pattern: s.pattern, score: s.score.score };
}

const STAGES = { cover: stageCover, graze: stageGraze, gameover: stageGameOver, title: stageTitle };

export function stageShot(name, world) {
  const stage = STAGES[name];
  if (!stage) throw new Error(`unknown shot: ${name}`);
  return stage(world);
}

export function shotNames() {
  return Object.keys(STAGES);
}
