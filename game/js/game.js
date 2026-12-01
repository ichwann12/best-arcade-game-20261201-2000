// game.js — entry point: owns the loop, the mode machine and the screenshot
// mode. The rules live in the other files; this file wires them together.

import { ARENA_BOTTOM, ARENA_LEFT, ARENA_RIGHT, ARENA_TOP, makeState, shotParams, VIEW_H, VIEW_W } from './state.js';
import { makeInput } from './input.js';
import { applyLightExposure, loseLife, movePlayer, resetPlayer, startDash } from './player.js';
import { pointInLight, updateLights } from './lights.js';
import { collectOrbs, spawnOrb, updateOrbs } from './orbs.js';
import { startWave, updateWaves } from './waves.js';
import { ensureAudio, playDash, playGameOver, playHurt, playPickup, playStart, playWaveClear } from './audio.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const shot = shotParams();
let state = makeState(shot ? shot.seed : (Date.now() % 2147483647));
const input = makeInput(canvas);

function startGame() {
  state = makeState(Date.now() % 2147483647);
  state.mode = 'playing';
  resetPlayer(state);
  startWave(state, 1);
  ensureAudio();
  playStart();
}

function update(dt) {
  state.time += dt;
  state.flash = Math.max(0, state.flash - dt * 1.4);
  state.shake = Math.max(0, state.shake - dt * 22);
  state.messageTimer = Math.max(0, state.messageTimer - dt);

  if (state.mode !== 'playing') return;

  movePlayer(state, dt, input);
  updateLights(state, dt);
  updateOrbs(state, dt);
  updateWaves(state, dt, (wave, bonus) => {
    playWaveClear();
  });

  // Light exposure is checked at the player's centre and at four rim points,
  // so grazing a beam edge still counts.
  const p = state.player;
  const rim = [
    [p.x, p.y],
    [p.x + p.r * 0.7, p.y],
    [p.x - p.r * 0.7, p.y],
    [p.x, p.y + p.r * 0.7],
    [p.x, p.y - p.r * 0.7],
  ];
  const lit = rim.some(([x, y]) => pointInLight(state, x, y));
  const livesBefore = state.lives;
  applyLightExposure(state, dt, lit);
  if (state.lives < livesBefore) {
    if (state.mode === 'over') playGameOver();
    else playHurt();
  }

  collectOrbs(state, (orb, gained) => {
    playPickup(orb.risk, state.combo);
  });

  // Sparks and floaters age out.
  for (const s of state.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.92;
    s.vy *= 0.92;
    s.life -= dt;
  }
  state.sparks = state.sparks.filter((s) => s.life > 0);
  for (const f of state.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
}

function handleActions() {
  const { pressed, clicked } = input.consume();
  if (state.mode === 'title') {
    if (pressed === 'Enter' || pressed === 'Space' || clicked) startGame();
    return;
  }
  if (state.mode === 'over') {
    if (pressed === 'KeyR' || pressed === 'Enter' || pressed === 'Space' || clicked) startGame();
    return;
  }
  if (state.mode === 'paused') {
    if (pressed === 'KeyP' || pressed === 'Escape' || pressed === 'Enter') state.mode = 'playing';
    if (pressed === 'KeyR') startGame();
    return;
  }
  // playing
  if (pressed === 'KeyP' || pressed === 'Escape') {
    state.mode = 'paused';
    return;
  }
  if (pressed === 'KeyR') {
    startGame();
    return;
  }
  if (pressed === 'KeyM') {
    state.muted = !state.muted;
    return;
  }
  if (pressed === 'Space') {
    startDash(state);
    playDash();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleActions();
  update(dt);
  render(ctx, state);
  requestAnimationFrame(frame);
}

// ---- deterministic screenshot mode (?shot=title|play|gameover&seed=N) ----
// Runs the real game for a fixed number of ticks, then freezes the frame so
// headless Chromium captures a real render of the game's own code.
if (shot) {
  const FIXED_DT = 1 / 60;
  if (shot.shot === 'title') {
    state.mode = 'title';
    state.score = 0;
    state.wave = 1;
    state.lives = 3;
  } else if (shot.shot === 'play') {
    const wave = Number.parseInt(new URLSearchParams(window.location.search).get('wave') || '3', 10) || 3;
    state.mode = 'playing';
    resetPlayer(state);
    startWave(state, wave);
    // Pre-seed a busy mid-game scene: extra orbs near beams, a wisp close by.
    state.player.x = 430;
    state.player.y = 380;
    state.player.invulnerable = 0;
    spawnOrb(state, true);
    spawnOrb(state, true);
    state.score = 400 + wave * 280;
    state.combo = 4;
    state.comboTimer = 2.0;
    state.shadow = 72;
    for (let i = 0; i < 150; i++) update(FIXED_DT);
    state.message = '';
    state.messageTimer = 0;
  } else if (shot.shot === 'gameover') {
    state.mode = 'playing';
    resetPlayer(state);
    startWave(state, 2);
    state.score = 2430;
    state.orbsCollected = 27;
    state.lives = 1;
    state.shadow = 4;
    state.player.x = 470;
    state.player.y = 300;
    for (let i = 0; i < 60; i++) update(FIXED_DT);
    // Force the final hit so the game-over screen is the real end state.
    if (state.mode !== 'over') {
      loseLife(state, 'THE LIGHT GOT YOU');
      state.score = 2430;
      state.orbsCollected = 27;
    }
  }
  render(ctx, state);
  document.title = `UMBRA — shot ${shot.shot}`;
} else {
  requestAnimationFrame(frame);
}
