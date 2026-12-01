// waves.js — the escalation. Each wave adds beams and speed, and every few
// waves a new hazard joins: roaming glow-wisps from wave 2, pulsing light
// rings from wave 4. Clearing a wave means collecting its orb quota; the
// bonus pays for speed, and the next wave starts at once.

import { spawnBeam, spawnRing, spawnWisp } from './lights.js';
import { spawnOrb } from './orbs.js';

export function waveQuota(wave) {
  return 5 + wave * 2;
}

export function startWave(state, wave) {
  state.wave = wave;
  state.beams = [];
  state.wisps = [];
  state.rings = [];
  state.orbs = [];
  state.waveTimer = 0;
  state.spawnTimer = 0;
  state.collectedThisWave = 0;
  const beamCount = Math.min(2 + wave, 9);
  for (let i = 0; i < beamCount; i++) spawnBeam(state, wave);
  if (wave >= 2) {
    const wisps = Math.min(wave - 1, 4);
    for (let i = 0; i < wisps; i++) spawnWisp(state);
  }
  const orbCount = Math.min(4 + wave, 12);
  for (let i = 0; i < orbCount; i++) spawnOrb(state, i === 0);
  state.message = `WAVE ${wave}`;
  state.messageTimer = 1.8;
}

export function updateWaves(state, dt, onWaveClear) {
  state.waveTimer += dt;
  // Keep the field stocked: orbs trickle back in as they are collected.
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.orbs.length < 12) {
    spawnOrb(state, false);
    state.spawnTimer = 1.6;
  }
  // Rings pulse in from wave 4, on a timer.
  if (state.wave >= 4) {
    state.ringTimer = (state.ringTimer || 4) - dt;
    if (state.ringTimer <= 0) {
      spawnRing(state);
      state.ringTimer = Math.max(2.2, 6 - state.wave * 0.3);
    }
  }
  // Wave clears when the quota is met: bonus, then the next wave at once.
  if ((state.collectedThisWave || 0) >= waveQuota(state.wave)) {
    const bonus = 50 * state.wave;
    state.score += bonus;
    state.floaters.push({
      x: 480, y: 300,
      text: `WAVE ${state.wave} CLEAR  +${bonus}`,
      life: 1.4, max: 1.4,
      color: '#7dffb0',
    });
    onWaveClear(state.wave, bonus);
    startWave(state, state.wave + 1);
  }
}
