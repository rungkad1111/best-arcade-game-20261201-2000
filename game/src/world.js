// The world of NOVA HARVEST: the starfield, the wave spawner with its named
// patterns, and one fixed step of the whole simulation. The browser loop and
// the headless test both step through stepWorld, so what the test proves is
// what the player plays.

import {
  BREATHER_SECONDS, HITSTOP_FRAMES, PLAY, SHARD, STEP, magnetRadius,
  shardSpeed, wavePattern, waveQuota,
} from './config.js';
import { createMote, createShard } from './hazards.js';
import { createPlayer, stepPlayer } from './player.js';
import { range } from './random.js';
import {
  awardGraze, awardMote, awardSmash, awardWaveClear, createScore, resetCombo,
} from './scoring.js';

export const EVENT_NONE = 0;
export const EVENT_PICKUP = 1;
export const EVENT_GRAZE = 2;
export const EVENT_SMASH = 4;
export const EVENT_HIT = 8;
export const EVENT_DASH = 16;
export const EVENT_WAVE_CLEAR = 32;
export const EVENT_OVER = 64;

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng() * PLAY.w,
      y: rng() * PLAY.h,
      r: 0.6 + rng() * 1.7,
      layer: 0.25 + rng() * 0.75, // parallax depth
      phase: rng() * Math.PI * 2,
    });
  }
  return stars;
}

export function createWorld(rng) {
  return {
    rng,
    state: {
      screen: 'play', // title | play | over
      time: 0,
      player: createPlayer(),
      score: createScore(),
      wave: 1,
      pattern: 'DRIFT',
      waveMotes: 0,
      waveReached: 1,
      phase: 'play', // play | breather
      breather: 0,
      motes: [],
      shards: [],
      particles: [],
      floats: [],
      stars: makeStars(rng),
      announcer: { text: 'WAVE 1 — DRIFT', t: 2.5 },
      shake: 0,
      flash: 0,
      hitstop: 0,
      moteTimer: 0.6,
      shardTimer: 1.2,
      over: false,
      overCause: '',
      paused: false,
    },
  };
}

export function resetWorld(world) {
  const fresh = createWorld(world.rng);
  world.state = fresh.state;
}

// The title screen: the skiff idles over a drifting field. Called by the
// browser on load; the staged title shot sets its own field instead.
export function showTitle(world) {
  const s = world.state;
  s.screen = 'title';
  s.over = false;
  s.paused = false;
  s.motes.length = 0;
  s.shards.length = 0;
  s.particles.length = 0;
  s.floats.length = 0;
  s.announcer = { text: '', t: 0 };
  s.player.x = 600;
  s.player.y = 610; // below the call to action, clear of every text line
  s.player.hulls = 3;
  for (let i = 0; i < 6; i += 1) {
    s.motes.push(createMote(150 + world.rng() * 980, 120 + world.rng() * 480));
  }
  for (let i = 0; i < 3; i += 1) {
    s.shards.push(createShard(
      200 + world.rng() * 880, 150 + world.rng() * 420,
      15 + world.rng() * 20, 10, 15, 0,
    ));
  }
  s.moteTimer = 10;
  s.shardTimer = 10;
}

// Start wave n: name the pattern, banner it, reset the quota and deal the
// opening field for that pattern.
export function beginWave(world, wave) {
  const s = world.state;
  s.wave = wave;
  s.pattern = wavePattern(wave);
  s.waveMotes = 0;
  s.phase = 'play';
  s.breather = 0;
  s.moteTimer = 0.4;
  s.shardTimer = 0.9;
  s.announcer = { text: `WAVE ${wave} — ${s.pattern}`, t: 2.5 };
  if (wave > s.waveReached) s.waveReached = wave;
  spawnPattern(world, wave);
}

// The opening field for a wave, laid out by its named pattern.
function spawnPattern(world, wave) {
  const s = world.state;
  const rng = world.rng;
  const cx = PLAY.w / 2;
  const cy = PLAY.h / 2;
  const moteCount = 6 + wave;
  if (s.pattern === 'DRIFT') {
    for (let i = 0; i < moteCount; i += 1) {
      const a = (i / moteCount) * Math.PI * 2;
      s.motes.push(createMote(cx + Math.cos(a) * 200, cy + Math.sin(a) * 150));
    }
    for (let i = 0; i < 3; i += 1) {
      s.shards.push(createShard(120 + i * 520, 120, 0, shardSpeed(wave) * 0.6, 14, 1));
    }
  } else if (s.pattern === 'CROSS') {
    for (let i = 0; i < moteCount; i += 1) {
      const t = i / moteCount;
      const onFirst = i % 2 === 0;
      s.motes.push(createMote(
        onFirst ? 140 + t * 1000 : 1140 - t * 1000,
        140 + t * 440,
      ));
    }
    for (let i = 0; i < 4; i += 1) {
      s.shards.push(createShard(
        200 + i * 280, 60, i % 2 === 0 ? 40 : -40, shardSpeed(wave), 15, 2,
      ));
    }
  } else if (s.pattern === 'SPIRAL') {
    for (let i = 0; i < moteCount; i += 1) {
      const a = (i / moteCount) * Math.PI * 4;
      const r = 60 + (i / moteCount) * 220;
      s.motes.push(createMote(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7));
    }
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      s.shards.push(createShard(
        cx + Math.cos(a) * 320, cy + Math.sin(a) * 240,
        -Math.sin(a) * shardSpeed(wave), Math.cos(a) * shardSpeed(wave), 15, 3,
      ));
    }
  } else if (s.pattern === 'RAIN') {
    for (let i = 0; i < moteCount; i += 1) {
      s.motes.push(createMote(120 + (i % 6) * 200, 90 + Math.floor(i / 6) * 130));
    }
    for (let i = 0; i < 5; i += 1) {
      s.shards.push(createShard(160 + i * 240, 40, 0, shardSpeed(wave) * 1.2, 16, 4));
    }
  } else {
    // SWARM: scattered motes, shards from every edge.
    for (let i = 0; i < moteCount; i += 1) {
      s.motes.push(createMote(90 + rng() * 1100, 90 + rng() * 540));
    }
    for (let i = 0; i < 6; i += 1) {
      const edge = i % 4;
      const px = edge === 0 ? 40 : edge === 1 ? PLAY.w - 40 : 100 + rng() * 1080;
      const py = edge === 2 ? 40 : edge === 3 ? PLAY.h - 40 : 100 + rng() * 520;
      const vx = edge === 0 ? shardSpeed(wave) : edge === 1 ? -shardSpeed(wave) : range(rng, -40, 40);
      const vy = edge === 2 ? shardSpeed(wave) : edge === 3 ? -shardSpeed(wave) : range(rng, -40, 40);
      s.shards.push(createShard(px, py, vx, vy, 12 + rng() * 8, 5));
    }
  }
}

function spawnMote(world) {
  const s = world.state;
  const rng = world.rng;
  // Keep fresh motes off the skiff so a spawn is never a free pickup.
  for (let tries = 0; tries < 8; tries += 1) {
    const x = 60 + rng() * (PLAY.w - 120);
    const y = 90 + rng() * (PLAY.h - 180);
    if (Math.hypot(x - s.player.x, y - s.player.y) > 120) {
      s.motes.push(createMote(x, y));
      return;
    }
  }
}

function spawnShard(world) {
  const s = world.state;
  const rng = world.rng;
  const edge = Math.floor(rng() * 4);
  const speed = shardSpeed(s.wave);
  let x;
  let y;
  let vx;
  let vy;
  if (edge === 0) { x = -20; y = 80 + rng() * 560; vx = speed; vy = range(rng, -30, 30); }
  else if (edge === 1) { x = PLAY.w + 20; y = 80 + rng() * 560; vx = -speed; vy = range(rng, -30, 30); }
  else if (edge === 2) { x = 80 + rng() * 1120; y = -20; vx = range(rng, -30, 30); vy = speed; }
  else { x = 80 + rng() * 1120; y = PLAY.h + 20; vx = range(rng, -30, 30); vy = -speed; }
  s.shards.push(createShard(x, y, vx, vy, SHARD.minRadius + rng() * (SHARD.maxRadius - SHARD.minRadius), 0));
}

function addFloat(world, x, y, text, color) {
  world.state.floats.push({ x, y, text, t: 0, life: 1.1, color: color || '#ffd97a' });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const v = speed * (0.4 + world.rng() * 0.8);
    world.state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.5 + world.rng() * 0.4,
      maxLife: 0.9,
      color,
      size: 2 + world.rng() * 3,
    });
  }
}

// Stars twinkle, particles fly, floats rise, the announcer fades, shake and
// flash decay. Runs on every screen, even title and game over.
function updateAmbient(world, dt) {
  const s = world.state;
  s.time += dt;
  for (const star of s.stars) star.phase += dt * 1.5;
  for (let i = s.particles.length - 1; i >= 0; i -= 1) {
    const p = s.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) s.particles.splice(i, 1);
  }
  for (let i = s.floats.length - 1; i >= 0; i -= 1) {
    const f = s.floats[i];
    f.t += dt;
    f.y -= 34 * dt;
    if (f.t >= f.life) s.floats.splice(i, 1);
  }
  if (s.announcer.t > 0) s.announcer.t -= dt;
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 30);
  if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 4);
}

// The title screen's slow drift: motes sink, shards wander, everything wraps.
function updateAttract(world, dt) {
  const s = world.state;
  for (const mote of s.motes) {
    mote.y += 10 * dt;
    mote.x += Math.sin(s.time * 0.7 + mote.phase) * 6 * dt;
    if (mote.y > PLAY.h + 20) mote.y = -20;
    if (mote.x < -20) mote.x = PLAY.w + 20;
    if (mote.x > PLAY.w + 20) mote.x = -20;
  }
  for (const shard of s.shards) {
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.rot += shard.spin * dt;
    if (shard.x < -40) shard.x = PLAY.w + 40;
    if (shard.x > PLAY.w + 40) shard.x = -40;
    if (shard.y < -40) shard.y = PLAY.h + 40;
    if (shard.y > PLAY.h + 40) shard.y = -40;
  }
}

function moveEntities(world, dt) {
  const s = world.state;
  const magnet = magnetRadius(s.score.combo);
  for (const mote of s.motes) {
    const dx = s.player.x - mote.x;
    const dy = s.player.y - mote.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01 && dist < magnet) {
      const pull = 260 * dt;
      mote.x += (dx / dist) * pull;
      mote.y += (dy / dist) * pull;
    }
    mote.phase += dt;
  }
  for (const shard of s.shards) {
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.rot += shard.spin * dt;
  }
}

// Pickups, grazes, smashes and hits. Returns the event bitmask.
function collide(world) {
  const s = world.state;
  const ship = s.player;
  let events = EVENT_NONE;
  const shipR = ship.radius;

  for (let i = s.motes.length - 1; i >= 0; i -= 1) {
    const mote = s.motes[i];
    if (Math.hypot(mote.x - ship.x, mote.y - ship.y) < shipR + mote.r) {
      const points = awardMote(s.score);
      s.waveMotes += 1;
      addFloat(world, mote.x, mote.y - 14, `+${points}`, '#ffd97a');
      burst(world, mote.x, mote.y, '#ffb347', 6, 120);
      s.motes.splice(i, 1);
      events |= EVENT_PICKUP;
    }
  }

  for (let i = s.shards.length - 1; i >= 0; i -= 1) {
    const shard = s.shards[i];
    const dist = Math.hypot(shard.x - ship.x, shard.y - ship.y);
    const touch = shipR + shard.radius;
    if (dist < touch) {
      if (ship.dashTime > 0) {
        // Dash-smash: the dashing skiff destroys the shard.
        awardSmash(s.score);
        addFloat(world, shard.x, shard.y - 14, '+50', '#ff5df2');
        burst(world, shard.x, shard.y, '#ff5df2', 10, 200);
        s.shards.splice(i, 1);
        events |= EVENT_SMASH;
      } else if (ship.invuln <= 0) {
        // A hull loss: clear reason, combo reset, shake, flash, hitstop.
        ship.hulls -= 1;
        resetCombo(s.score);
        ship.invuln = 1.2;
        s.hitstop = HITSTOP_FRAMES;
        s.shake = 6;
        s.flash = 1;
        burst(world, ship.x, ship.y, '#ff5df2', 18, 260);
        s.shards.splice(i, 1);
        if (ship.hulls <= 0) {
          s.over = true;
          s.screen = 'over';
          s.overCause = 'VOIDSHARD HIT';
          s.announcer = { text: '', t: 0 };
          if (s.score.score > s.score.best) s.score.best = s.score.score;
          events |= EVENT_OVER;
        } else {
          s.announcer = { text: 'HULL LOST — VOIDSHARD HIT', t: 1.6 };
          addFloat(world, ship.x, ship.y - 30, 'HULL LOST', '#ff5df2');
        }
        events |= EVENT_HIT;
      }
      // During invulnerability a shard passes straight through the skiff.
    } else if (!shard.grazed && dist - touch > 0 && dist - touch <= SHARD.grazeBand) {
      shard.grazed = true;
      awardGraze(s.score);
      addFloat(world, ship.x, ship.y - 30, 'GRAZE +25', '#ff5df2');
      events |= EVENT_GRAZE;
    }
  }
  return events;
}

// One fixed step of the game. Input is {x, y, dash}; dt defaults to 1/60.
// Returns a bitmask of EVENT_* for sounds and the test harness.
export function stepWorld(world, input, dt = STEP) {
  const s = world.state;
  let events = EVENT_NONE;
  updateAmbient(world, dt);
  if (s.over) return events; // game over: the field freezes, particles play on
  if (s.screen === 'title') {
    updateAttract(world, dt);
    return events;
  }
  if (s.paused) return events;
  if (s.hitstop > 0) {
    s.hitstop -= 1;
    return events; // hitstop: the world holds its breath for a few frames
  }

  const moved = stepPlayer(s.player, input, dt);
  if (moved.dashStarted) events |= EVENT_DASH;

  if (s.phase === 'breather') {
    s.breather -= dt;
    if (s.breather <= 0) beginWave(world, s.wave + 1);
    return events;
  }

  s.moteTimer -= dt;
  if (s.moteTimer <= 0) {
    spawnMote(world);
    s.moteTimer = 0.9;
  }
  s.shardTimer -= dt;
  if (s.shardTimer <= 0) {
    spawnShard(world);
    s.shardTimer = Math.max(0.55, 1.4 - s.wave * 0.08);
  }

  moveEntities(world, dt);
  events |= collide(world);

  if (s.waveMotes >= waveQuota(s.wave)) {
    const bonus = awardWaveClear(s.score, s.wave);
    s.phase = 'breather';
    s.breather = BREATHER_SECONDS;
    s.shards.length = 0; // a clean field for the breather
    s.announcer = { text: `WAVE ${s.wave} CLEARED  +${bonus}`, t: 2.5 };
    addFloat(world, s.player.x, s.player.y - 44, `+${bonus}`, '#ffd97a');
    events |= EVENT_WAVE_CLEAR;
  }
  return events;
}
