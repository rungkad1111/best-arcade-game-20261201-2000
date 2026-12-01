// Scoring for NOVA HARVEST: one scorecard, four ways to earn.
// A mote pays 10 x the combo, the combo climbs one step per pickup and caps
// at x8; a graze pays 25; a dash-smash pays 50; clearing a wave pays
// 100 x the wave. A hull loss resets the combo to x1.

import { COMBO_MAX, GRAZE_POINTS, MOTE, SMASH_POINTS, WAVE_CLEAR_POINTS } from './config.js';

export function createScore() {
  return {
    score: 0,
    best: 0,
    combo: 1,
    maxCombo: 1,
    grazes: 0,
    smashed: 0,
    motesCollected: 0,
  };
}

// Harvest one sunmote: pay 10 x the current combo, then climb one step.
export function awardMote(score) {
  const points = MOTE.value * score.combo;
  score.score += points;
  score.motesCollected += 1;
  if (score.combo < COMBO_MAX) score.combo += 1;
  if (score.combo > score.maxCombo) score.maxCombo = score.combo;
  if (score.score > score.best) score.best = score.score;
  return points;
}

// Thread past a voidshard close enough to feel it, without touching it.
export function awardGraze(score) {
  score.score += GRAZE_POINTS;
  score.grazes += 1;
  if (score.score > score.best) score.best = score.score;
  return GRAZE_POINTS;
}

// Destroy a voidshard with the dash.
export function awardSmash(score) {
  score.score += SMASH_POINTS;
  score.smashed += 1;
  if (score.score > score.best) score.best = score.score;
  return SMASH_POINTS;
}

// Clear the wave's mote quota: 100 x the wave number.
export function awardWaveClear(score, wave) {
  const points = WAVE_CLEAR_POINTS * wave;
  score.score += points;
  if (score.score > score.best) score.best = score.score;
  return points;
}

// A hull loss breaks the chain: back to x1.
export function resetCombo(score) {
  score.combo = 1;
}
