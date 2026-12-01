// The Starskiff "Kite": steering, the dash burst, hulls and invulnerability.
// One job: turn an input frame ({x, y, dash}) into a new ship position.
// The world calls stepPlayer once per fixed step and reads the result.

import { PLAY, SHIP } from './config.js';

export function createPlayer() {
  return {
    x: 640, // centre of the playfield
    y: 360,
    radius: SHIP.radius,
    hulls: 3,
    invuln: 0, // seconds of protection left after a hit
    dashCooldown: 0, // seconds until the next dash is ready
    dashTime: 0, // seconds of dash burst left
    dashX: 1, // dash direction, unit vector
    dashY: 0,
    faceX: 1, // last steering direction, for the ship's nose
    faceY: 0,
    afterimages: [], // fading copies left behind by a dash
  };
}

function clampPlayer(player) {
  const minX = PLAY.x + SHIP.radius;
  const maxX = PLAY.x + PLAY.w - SHIP.radius;
  const minY = PLAY.y + SHIP.radius;
  const maxY = PLAY.y + PLAY.h - SHIP.radius;
  if (player.x < minX) player.x = minX;
  if (player.x > maxX) player.x = maxX;
  if (player.y < minY) player.y = minY;
  if (player.y > maxY) player.y = maxY;
}

// Move the skiff one fixed step. Returns { dashStarted } so the world can
// score the dash event and play its sound. A dash is a 420 px burst over
// 0.18 s along the steering direction (or the last facing when still),
// invulnerable while it lasts, with a 2 s cooldown after.
export function stepPlayer(player, input, dt) {
  let dashStarted = false;
  const ix = input.x || 0;
  const iy = input.y || 0;

  if (ix !== 0 || iy !== 0) {
    const len = Math.hypot(ix, iy);
    player.faceX = ix / len;
    player.faceY = iy / len;
  }

  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.invuln > 0) player.invuln -= dt;

  if (input.dash && player.dashCooldown <= 0 && player.dashTime <= 0) {
    player.dashTime = SHIP.dashTime;
    player.dashCooldown = SHIP.dashCooldown;
    player.dashX = player.faceX;
    player.dashY = player.faceY;
    dashStarted = true;
  }

  if (player.dashTime > 0) {
    const dashSpeed = SHIP.dashDistance / SHIP.dashTime;
    player.x += player.dashX * dashSpeed * dt;
    player.y += player.dashY * dashSpeed * dt;
    player.dashTime -= dt;
    player.afterimages.push({ x: player.x, y: player.y, t: 0.25 });
    if (player.afterimages.length > 6) player.afterimages.shift();
  } else {
    player.x += ix * SHIP.speed * dt;
    player.y += iy * SHIP.speed * dt;
  }

  for (let i = player.afterimages.length - 1; i >= 0; i -= 1) {
    player.afterimages[i].t -= dt;
    if (player.afterimages[i].t <= 0) player.afterimages.splice(i, 1);
  }

  clampPlayer(player);
  return { dashStarted };
}
