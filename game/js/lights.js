// lights.js — everything that shines: sweeping searchlight beams, roaming
// glow-wisps and pulsing light rings. Light is the enemy: it is the only
// thing that drains the shadow meter, and every beam is drawn bright so the
// eye goes to the nearest threat first.

import {
  ARENA_BOTTOM, ARENA_LEFT, ARENA_RIGHT, ARENA_TOP, VIEW_H, VIEW_W,
} from './state.js';

export function spawnBeam(state, wave) {
  const rng = state.rng;
  // Emitters sit on an arena edge and sweep a cone across the field.
  const edge = Math.floor(rng() * 4);
  let x;
  let y;
  let base;
  if (edge === 0) { x = ARENA_LEFT + rng() * (ARENA_RIGHT - ARENA_LEFT); y = ARENA_TOP; base = Math.PI / 2; }
  else if (edge === 1) { x = ARENA_LEFT + rng() * (ARENA_RIGHT - ARENA_LEFT); y = ARENA_BOTTOM; base = -Math.PI / 2; }
  else if (edge === 2) { x = ARENA_LEFT; y = ARENA_TOP + rng() * (ARENA_BOTTOM - ARENA_TOP); base = 0; }
  else { x = ARENA_RIGHT; y = ARENA_TOP + rng() * (ARENA_BOTTOM - ARENA_TOP); base = Math.PI; }
  const speed = (0.55 + wave * 0.09 + rng() * 0.35) * (rng() < 0.5 ? 1 : -1);
  state.beams.push({
    kind: 'beam',
    x, y,
    angle: base + (rng() - 0.5) * 1.2,
    base,
    sweep: 0.7 + rng() * 0.5,
    speed,
    length: 620 + wave * 12,
    halfWidth: 0.16 + Math.min(0.1, wave * 0.006),
    phase: rng() * Math.PI * 2,
  });
}

export function spawnWisp(state) {
  const rng = state.rng;
  state.wisps.push({
    kind: 'wisp',
    x: rng() < 0.5 ? ARENA_LEFT + 40 : ARENA_RIGHT - 40,
    y: ARENA_TOP + rng() * (ARENA_BOTTOM - ARENA_TOP),
    vx: 0, vy: 0,
    r: 26,
    speed: 62 + state.wave * 5,
    wobble: rng() * Math.PI * 2,
  });
}

export function spawnRing(state) {
  const rng = state.rng;
  state.rings.push({
    kind: 'ring',
    x: ARENA_LEFT + 80 + rng() * (ARENA_RIGHT - ARENA_LEFT - 160),
    y: ARENA_TOP + 80 + rng() * (ARENA_BOTTOM - ARENA_TOP - 160),
    r: 10,
    maxR: 150 + state.wave * 8,
    grow: 95 + state.wave * 6,
    life: 2.6,
    max: 2.6,
  });
}

export function updateLights(state, dt) {
  for (const b of state.beams) {
    b.phase += b.speed * dt;
    b.angle = b.base + Math.sin(b.phase) * b.sweep;
  }
  // Wisps drift toward the player, slow enough to outrun, fast enough to fear.
  const p = state.player;
  for (const w of state.wisps) {
    w.wobble += dt * 2.2;
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    w.vx += ((dx / d) * w.speed - w.vx) * Math.min(1, 1.6 * dt);
    w.vy += ((dy / d) * w.speed - w.vy) * Math.min(1, 1.6 * dt);
    w.x += (w.vx + Math.cos(w.wobble) * 26) * dt;
    w.y += (w.vy + Math.sin(w.wobble) * 26) * dt;
    w.x = Math.max(ARENA_LEFT + w.r, Math.min(ARENA_RIGHT - w.r, w.x));
    w.y = Math.max(ARENA_TOP + w.r, Math.min(ARENA_BOTTOM - w.r, w.y));
  }
  for (const r of state.rings) {
    r.r += r.grow * dt;
    r.life -= dt;
  }
  state.rings = state.rings.filter((r) => r.life > 0 && r.r < r.maxR + 30);
}

// True when the point is inside any beam cone, any wisp glow or any ring band.
export function pointInLight(state, x, y) {
  for (const b of state.beams) {
    const dx = x - b.x;
    const dy = y - b.y;
    const d = Math.hypot(dx, dy);
    if (d > b.length || d < 4) continue;
    let diff = Math.atan2(dy, dx) - b.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) < b.halfWidth * (0.55 + 0.45 * (d / b.length))) return true;
  }
  for (const w of state.wisps) {
    if (Math.hypot(x - w.x, y - w.y) < w.r) return true;
  }
  for (const r of state.rings) {
    const d = Math.hypot(x - r.x, y - r.y);
    if (Math.abs(d - r.r) < 16) return true;
  }
  return false;
}

// How close the nearest light is, in pixels — used for the danger vignette
// and for pricing risk orbs.
export function nearestLightDistance(state, x, y) {
  let best = Infinity;
  for (const b of state.beams) {
    const dx = x - b.x;
    const dy = y - b.y;
    const d = Math.hypot(dx, dy);
    if (d > b.length) continue;
    let diff = Math.atan2(dy, dx) - b.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const edge = Math.abs(diff) - b.halfWidth;
    const gap = edge <= 0 ? 0 : edge * d;
    if (gap < best) best = gap;
  }
  for (const w of state.wisps) {
    const gap = Math.max(0, Math.hypot(x - w.x, y - w.y) - w.r);
    if (gap < best) best = gap;
  }
  for (const r of state.rings) {
    const gap = Math.max(0, Math.abs(Math.hypot(x - r.x, y - r.y) - r.r) - 16);
    if (gap < best) best = gap;
  }
  return best;
}
