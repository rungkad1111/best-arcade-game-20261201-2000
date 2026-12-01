// NOVA HARVEST — the browser entry point. Fixed-timestep loop at 60 Hz,
// screens (title -> play -> pause -> game over), keyboard + mouse input,
// synth SFX on the world's events. With ?shot=cover&seed=1 in the URL it
// stages that screenshot through the real simulation and renders it once,
// which is how the four screenshots are taken.

import { STEP } from './config.js';
import { attachInput, consumeFlag, createInput, pollInput } from './input.js';
import { createRandom } from './random.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { beginWave, createWorld, resetWorld, showTitle, stepWorld } from './world.js';
import {
  ensureAudio, playDash, playGameOver, playGraze, playHit, playPickup,
  playSmash, playWaveClear, setMuted,
} from './audio.js';
import {
  EVENT_DASH, EVENT_GRAZE, EVENT_HIT, EVENT_OVER, EVENT_PICKUP,
  EVENT_SMASH, EVENT_WAVE_CLEAR,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 2147483647);
const world = createWorld(createRandom(seed));

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function playEvents(events) {
  const combo = world.state.score.combo;
  if (events & EVENT_PICKUP) playPickup(combo);
  if (events & EVENT_GRAZE) playGraze();
  if (events & EVENT_SMASH) playSmash();
  if (events & EVENT_DASH) playDash();
  if (events & EVENT_HIT) playHit();
  if (events & EVENT_WAVE_CLEAR) playWaveClear();
  if (events & EVENT_OVER) playGameOver();
}

// Staged screenshot mode: render the shot and stop. Headless Chrome takes
// the picture from the first painted frame.
const shot = params.get('shot');
if (shot) {
  const scene = stageShot(shot, world);
  document.title = `NOVA HARVEST — ${shot}`;
  window.__novaShot = scene;
  render(ctx, world);
  announce(`NOVA HARVEST ${shot}: wave ${scene.wave}, score ${scene.score}`);
} else {
  const input = createInput();
  attachInput(input, canvas);
  showTitle(world);
  announce('NOVA HARVEST: press Space or click to fly.');

  function startGame() {
    ensureAudio();
    resetWorld(world);
    world.state.screen = 'play';
    beginWave(world, 1);
    announce('Wave 1 — DRIFT. Harvest the sunmotes, dodge the voidshards.');
  }

  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, 0.1);
    last = now;
    accumulator += elapsed;

    if (consumeFlag(input, 'muteQueued')) {
      setMuted(document.body.classList.toggle('muted'));
    }

    const s = world.state;
    if (s.screen === 'title') {
      if (consumeFlag(input, 'startQueued')) startGame();
      while (accumulator >= STEP) {
        stepWorld(world, { x: 0, y: 0, dash: false }, STEP);
        accumulator -= STEP;
      }
      render(ctx, world);
      return;
    }

    if (consumeFlag(input, 'pauseQueued') && !s.over) {
      s.paused = !s.paused;
      announce(s.paused ? 'Paused.' : 'Resumed.');
    }
    if (consumeFlag(input, 'restartQueued')) {
      startGame();
      accumulator = 0;
      render(ctx, world);
      return;
    }

    if (!s.paused && !s.over) {
      while (accumulator >= STEP) {
        const frameInput = pollInput(input);
        const events = stepWorld(world, frameInput, STEP);
        playEvents(events);
        accumulator -= STEP;
        if (s.over) {
          announce(`Game over. Final score ${s.score.score}. Press R to fly again.`);
          break;
        }
      }
    } else {
      accumulator = 0;
      stepWorld(world, { x: 0, y: 0, dash: false }, STEP);
    }
    render(ctx, world);
  }

  requestAnimationFrame(frame);
}
