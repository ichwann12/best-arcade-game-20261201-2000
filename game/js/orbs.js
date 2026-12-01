// orbs.js — shadow orbs: the points. Orbs drift in the dark; orbs that spawn
// close to a beam are RISK orbs, drawn gold and worth triple, because grabbing
// one means brushing the light. A quick chain of pickups builds a combo.

import {
  ARENA_BOTTOM, ARENA_LEFT, ARENA_RIGHT, ARENA_TOP, COMBO_WINDOW,
  ORB_DARK_POINTS, ORB_R, ORB_RISK_POINTS,
} from './state.js';
import { nearestLightDistance, pointInLight } from './lights.js';

export function spawnOrb(state, forceRisk) {
  const rng = state.rng;
  for (let tries = 0; tries < 24; tries++) {
    const x = ARENA_LEFT + 30 + rng() * (ARENA_RIGHT - ARENA_LEFT - 60);
    const y = ARENA_TOP + 30 + rng() * (ARENA_BOTTOM - ARENA_TOP - 60);
    if (pointInLight(state, x, y)) continue;
    const near = nearestLightDistance(state, x, y);
    const risk = forceRisk === true || (forceRisk !== false && near < 110);
    state.orbs.push({
      x, y,
      r: ORB_R,
      risk,
      bob: rng() * Math.PI * 2,
      born: state.time,
    });
    return;
  }
}

export function updateOrbs(state, dt) {
  for (const o of state.orbs) o.bob += dt * 3;
  state.comboTimer -= dt;
  if (state.comboTimer <= 0) state.combo = 0;
}

export function collectOrbs(state, onCollect) {
  const p = state.player;
  for (let i = state.orbs.length - 1; i >= 0; i--) {
    const o = state.orbs[i];
    const d = Math.hypot(p.x - o.x, p.y - o.y);
    if (d < p.r + o.r + 2) {
      state.orbs.splice(i, 1);
      state.combo += 1;
      state.comboTimer = COMBO_WINDOW;
      const base = o.risk ? ORB_RISK_POINTS : ORB_DARK_POINTS;
      const mult = 1 + Math.min(4, state.combo - 1) * 0.5;
      const gained = Math.round(base * mult);
      state.score += gained;
      state.orbsCollected += 1;
      state.collectedThisWave = (state.collectedThisWave || 0) + 1;
      state.floaters.push({
        x: o.x, y: o.y - 14,
        text: `+${gained}${o.risk ? ' RISK!' : ''}`,
        life: 0.9, max: 0.9,
        color: o.risk ? '#ffd94d' : '#b9a7ff',
      });
      for (let k = 0; k < (o.risk ? 14 : 8); k++) {
        state.sparks.push({
          x: o.x, y: o.y,
          vx: (state.rng() - 0.5) * 260, vy: (state.rng() - 0.5) * 260,
          life: 0.45, max: 0.45, size: 3,
          color: o.risk ? '#ffd94d' : '#8f7bff',
        });
      }
      onCollect(o, gained);
    }
  }
}
