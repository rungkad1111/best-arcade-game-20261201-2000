// The two things that fill the belt: sunmotes to harvest and voidshards to
// dodge. Plain data, no behaviour: the world moves them and scores them.

import { MOTE } from './config.js';

// A sunmote: amber, drifting, pulled toward the skiff when it gets close.
export function createMote(x, y) {
  return { x, y, r: MOTE.radius, vx: 0, vy: 0, phase: 0, kind: 'mote' };
}

// A voidshard: magenta, flying on its velocity, spinning slowly.
// `kind` names the spawn pattern it came from (0 = placed by hand).
export function createShard(x, y, vx, vy, radius, kind = 0) {
  return {
    x,
    y,
    vx,
    vy,
    radius,
    kind,
    grazed: false, // a shard pays its graze bonus at most once
    spin: 0.6,
    rot: 0,
  };
}
